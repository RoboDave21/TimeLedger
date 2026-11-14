import { isValidIsoDate, toIsoDate } from '../../calendar/dates'
import type {
  Hc,
  IsoDate,
  SapStatement,
  StatementDay,
  StatementPeriod,
  StatementWarning,
  StatementWarningCode
} from '../../types'
import {
  hasDayFigures,
  layoutFromHeader,
  parseDayTableLine,
  type ColumnLayout,
  type DayValues
} from './dayLine'
import {
  isDecorLine,
  periodRange,
  sectionTitle,
  summaryValues,
  transferLine,
  wageTypeLine,
  type SectionName
} from './sections'
import { stampingKind, wholeDayKind } from './tokens'

/**
 * Reads the SAP time statement ("Zeitnachweisliste") line by line. One file
 * holds several evaluation periods, each starting with a page header; a
 * period can run over several pages. The page header (name, personnel
 * number, cost center) is skipped entirely: only "Auswertungszeitraum" is
 * read from it. Lines that cannot be read become warnings, never errors.
 * See docs/features/sap-statement-check.md.
 */

/** Longest line text kept in a warning. */
const WARNING_TEXT_MAX = 140
const TOLERANCE_HC = 1

interface WeekSums {
  target: Hc
  credited: Hc
  flex: Hc
  last: IsoDate | null
}

class StatementReader {
  readonly periods: StatementPeriod[] = []
  readonly warnings: StatementWarning[] = []
  private section: SectionName | 'none' = 'none'
  private period: StatementPeriod | null = null
  private layout: ColumnLayout | null = null
  private headerWarned = false
  private day: StatementDay | null = null
  /** After a day number outside the period: its lines are skipped. */
  private skipping = false
  private cursor = { year: 0, month: 0, lastDay: 0 }
  private week: WeekSums = { target: 0, credited: 0, flex: 0, last: null }

  read(lines: string[]): void {
    lines.forEach((line, i) => this.readLine(line, i + 1))
    this.finishDay()
    for (const p of this.periods) p.days.sort((a, b) => (a.date < b.date ? -1 : 1))
    this.periods.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
  }

  private warn(code: StatementWarningCode, lineNo: number, line?: string, date?: IsoDate): void {
    const text = line?.trim().slice(0, WARNING_TEXT_MAX)
    this.warnings.push({ code, lineNo, ...(text ? { text } : {}), ...(date ? { date } : {}) })
  }

  private readLine(line: string, lineNo: number): void {
    const title = sectionTitle(line)
    if (title) {
      if (title !== 'header' && title !== 'days') this.finishDay()
      this.section = title
      return
    }
    if (this.section === 'header') {
      // Only the evaluation period is read; name and personnel number are never looked at.
      const range = periodRange(line)
      if (range) this.startPeriod(range.from, range.to)
      return
    }
    if (this.section === 'none' || this.section === 'end' || !this.period) return
    if (this.section === 'days') this.readDayLine(line, lineNo)
    else if (this.section === 'summary') this.readSummary(line)
    else if (!isDecorLine(line)) this.readListLine(line, lineNo)
  }

  private startPeriod(from: IsoDate, to: IsoDate): void {
    // The same period again = its next page.
    if (this.period && this.period.from === from && this.period.to === to) return
    this.finishDay()
    const existing = this.periods.find((p) => p.from === from && p.to === to)
    this.period = existing ?? {
      from,
      to,
      days: [],
      flexStartHc: null,
      flexEndHc: null,
      vacationRemainingHc: null,
      transfers: [],
      wageTypes: []
    }
    if (!existing) this.periods.push(this.period)
    this.layout = null
    this.headerWarned = false
    this.skipping = false
    this.cursor = { year: Number(from.slice(0, 4)), month: Number(from.slice(5, 7)), lastDay: 0 }
    this.week = { target: 0, credited: 0, flex: 0, last: null }
  }

  /** Day number -> date: the month of the period start, the next one once the numbers restart. */
  private dateOf(dayNo: number): IsoDate | null {
    const c = this.cursor
    if (dayNo < c.lastDay) {
      c.month = c.month === 12 ? 1 : c.month + 1
      if (c.month === 1) c.year++
    }
    c.lastDay = dayNo
    const date = toIsoDate(c.year, c.month, dayNo)
    const p = this.period!
    return isValidIsoDate(date) && date >= p.from && date <= p.to ? date : null
  }

  private readDayLine(line: string, lineNo: number): void {
    if (isDecorLine(line) || /mehrarbeit/i.test(line)) return
    const layout = layoutFromHeader(line)
    if (layout) {
      this.layout = layout
      return
    }
    const parsed = parseDayTableLine(line, this.layout)
    if (!parsed) return
    if (!this.layout && !this.headerWarned) {
      this.headerWarned = true
      this.warn('noColumnHeader', lineNo)
    }
    if (parsed.weekSum) {
      this.finishDay()
      this.checkWeekSum(parsed.values, lineNo, line)
      return
    }
    if (parsed.dayNo !== null) {
      const date = this.dateOf(parsed.dayNo)
      if (this.day?.date === date && date !== null) {
        // The same day continues (e.g. after a page break).
      } else {
        this.finishDay()
        this.skipping = date === null
        if (date === null) return this.warn('dayOutsidePeriod', lineNo, line)
        if (this.period!.days.some((d) => d.date === date)) {
          this.skipping = true
          return this.warn('duplicateDay', lineNo, line, date)
        }
        this.day = {
          date,
          lineNo,
          stampings: [],
          targetHc: null,
          creditedHc: null,
          creditedAltHc: null,
          flexHc: null
        }
      }
    } else if (this.skipping) {
      return
    }
    const day = this.day
    const onlyLabel = parsed.start === null && !parsed.badTime && !hasDayFigures(parsed.values)
    if (!day || (parsed.dayNo === null && onlyLabel && parsed.values.erf === undefined)) {
      return this.warn('unreadableLine', lineNo, line)
    }
    if (parsed.badTime) {
      this.warn('unreadableLine', lineNo, line, day.date)
    } else if (parsed.start !== null) {
      if (parsed.end !== null && parsed.end < parsed.start) {
        this.warn('endBeforeStart', lineNo, line, day.date)
      } else {
        const label = parsed.label.trim()
        day.stampings.push({
          start: parsed.start,
          end: parsed.end,
          label,
          kind: stampingKind(label)
        })
      }
    } else if (parsed.label.trim() !== '' && day.dayLabel === undefined) {
      day.dayLabel = parsed.label.trim()
    }
    const v = parsed.values
    if (v.target !== undefined) day.targetHc = v.target
    if (v.credited !== undefined) day.creditedHc = v.credited
    if (v.creditedAlt !== undefined) day.creditedAltHc = v.creditedAlt
    if (v.flex !== undefined) day.flexHc = v.flex
  }

  private finishDay(): void {
    const day = this.day
    this.day = null
    if (!day || !this.period) return
    if (day.stampings.length === 0 && day.dayLabel) {
      const kind = wholeDayKind(day.dayLabel)
      if (kind) day.wholeDay = kind
    }
    if (day.targetHc === null && day.creditedHc === null && day.flexHc === null)
      this.warn('noDayValues', day.lineNo, undefined, day.date)
    this.period.days.push(day)
    this.week.target += day.targetHc ?? 0
    this.week.credited += day.creditedHc ?? 0
    this.week.flex += day.flexHc ?? 0
    this.week.last = day.date
  }

  /** "Wochensumme": a self-check that the figures were read from the right columns. */
  private checkWeekSum(values: DayValues, lineNo: number, line: string): void {
    const w = this.week
    const off = (sum: Hc, printed: Hc | undefined): boolean =>
      printed !== undefined && Math.abs(sum - printed) > TOLERANCE_HC
    if (
      w.last !== null &&
      (off(w.target, values.target) || off(w.credited, values.credited) || off(w.flex, values.flex))
    )
      this.warn('weekSumMismatch', lineNo, line, w.last)
    this.week = { target: 0, credited: 0, flex: 0, last: null }
  }

  private readSummary(line: string): void {
    const v = summaryValues(line)
    const p = this.period!
    if (v.flexStartHc !== undefined) p.flexStartHc = v.flexStartHc
    if (v.flexEndHc !== undefined) p.flexEndHc = v.flexEndHc
    if (v.vacationRemainingHc !== undefined) p.vacationRemainingHc = v.vacationRemainingHc
  }

  private readListLine(line: string, lineNo: number): void {
    const p = this.period!
    if (this.section === 'transfers') {
      const t = transferLine(line)
      if (t) p.transfers.push(t)
      else this.warn('unreadableLine', lineNo, line)
    } else if (this.section === 'wageTypes') {
      const w = wageTypeLine(line)
      if (w) p.wageTypes.push(w)
      else this.warn('unreadableLine', lineNo, line)
    }
  }
}

export function parseSapStatement(text: string): SapStatement {
  const reader = new StatementReader()
  reader.read(text.replace(/^﻿/, '').split(/\r\n|\r|\n/))
  return { periods: reader.periods, warnings: reader.warnings }
}
