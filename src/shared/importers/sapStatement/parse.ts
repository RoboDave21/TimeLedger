import type {
  IsoDate,
  SapStatement,
  StatementDay,
  StatementPeriod,
  StatementWarning,
  StatementWarningCode
} from '../../types'
import { addLabelOnly, addStamping, applyFigures, completeDay, newDay } from './dayBuild'
import {
  hasDayFigures,
  layoutFromHeader,
  layoutKind,
  parseDayTableLine,
  type ColumnLayout
} from './dayLine'
import { DayCursor, newPeriod, readListLine, readSummaryLine } from './periodBuild'
import { isDecorLine, periodRange, printedDate, sectionTitle, type SectionName } from './sections'
import {
  addDayToWeek,
  emptyWeek,
  weekSumMismatch,
  type PendingWeekSum,
  type WeekSums
} from './weekSums'

/**
 * Reads the SAP time statement ("Zeitnachweisliste") line by line. One file
 * holds several evaluation periods, each starting with a page header; a
 * period can run over several pages. Of the page header only
 * "Auswertungszeitraum" and the print date are read (name, personnel number
 * and cost center are never looked at). Days of "Vorläufige Einzelergebnisse"
 * (a statement printed before the month end) are read but marked
 * provisional. Lines that cannot be read become warnings, never errors.
 * See docs/features/sap-statement-check.md.
 */

/** Longest line text kept in a warning. */
const WARNING_TEXT_MAX = 140

type Section = Exclude<SectionName, 'provisional'> | 'none'

class StatementReader {
  readonly periods: StatementPeriod[] = []
  readonly warnings: StatementWarning[] = []
  private section: Section = 'none'
  private period: StatementPeriod | null = null
  private layout: ColumnLayout | null = null
  private headerWarned = false
  private day: StatementDay | null = null
  /** After a day number outside the period: its lines are skipped. */
  private skipping = false
  /** Inside "Vorläufige Einzelergebnisse": the rest of the period's days are planned. */
  private provisional = false
  private printed: IsoDate | null = null
  private cursor: DayCursor | null = null
  private week: WeekSums = emptyWeek()
  /** Week totals are checked at the end: the transfers come after the day table. */
  private weekSums: PendingWeekSum[] = []

  read(lines: string[]): void {
    lines.forEach((line, i) => this.readLine(line, i + 1))
    this.finishDay()
    for (const w of this.weekSums) {
      if (weekSumMismatch(w)) this.warn('weekSumMismatch', w.lineNo, w.line, w.sums.last!)
    }
    for (const p of this.periods) p.days.sort((a, b) => (a.date < b.date ? -1 : 1))
    this.periods.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
  }

  private warn(code: StatementWarningCode, lineNo: number, line?: string, date?: IsoDate): void {
    const text = line?.trim().slice(0, WARNING_TEXT_MAX)
    this.warnings.push({ code, lineNo, ...(text ? { text } : {}), ...(date ? { date } : {}) })
  }

  private readLine(line: string, lineNo: number): void {
    const title = sectionTitle(line)
    if (title === 'provisional') return this.startProvisional()
    if (title) {
      if (title !== 'header' && title !== 'days') this.finishDay()
      this.section = title
      return
    }
    if (this.section === 'header') {
      // Only the print date and the evaluation period are read; name and personnel number never.
      this.printed = printedDate(line) ?? this.printed
      const range = periodRange(line)
      if (range) this.startPeriod(range.from, range.to)
      return
    }
    if (this.section === 'none' || this.section === 'end' || !this.period) return
    if (this.section === 'days') this.readDayLine(line, lineNo)
    else if (this.section === 'summary') readSummaryLine(this.period, line)
    else if (!isDecorLine(line)) this.readListLine(line, lineNo)
  }

  private startPeriod(from: IsoDate, to: IsoDate): void {
    // The same period again = its next page.
    if (this.period && this.period.from === from && this.period.to === to) return
    this.finishDay()
    const existing = this.periods.find((p) => p.from === from && p.to === to)
    this.period = existing ?? newPeriod(from, to, this.printed)
    if (!existing) this.periods.push(this.period)
    this.layout = null
    this.headerWarned = false
    this.skipping = false
    this.provisional = false
    this.cursor = new DayCursor(this.period)
    this.week = emptyWeek()
  }

  /** "Vorläufige Einzelergebnisse": its own column header follows; its week totals are not checked. */
  private startProvisional(): void {
    this.section = 'days'
    if (this.provisional) return
    this.finishDay()
    this.provisional = true
    this.layout = null
    this.week = emptyWeek()
  }

  private readDayLine(line: string, lineNo: number): void {
    if (isDecorLine(line) || /mehrarbeit/i.test(line)) return
    const layout = layoutFromHeader(line)
    if (layout) {
      this.layout = layout
      if (!this.provisional) this.period!.layout ??= layoutKind(layout)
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
      // Planned days: SAP's totals mix them with figures not shown, so they are not checked.
      if (!this.provisional)
        this.weekSums.push({
          period: this.period!,
          lineNo,
          line,
          sums: this.week,
          printed: parsed.values
        })
      this.week = emptyWeek()
      return
    }
    if (parsed.dayNo !== null) {
      const date = this.cursor!.dateOf(parsed.dayNo)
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
        this.day = newDay(date, lineNo, this.provisional)
      }
    } else if (this.skipping) {
      return
    }
    const day = this.day
    const onlyLabel = parsed.start === null && !parsed.badTime && !hasDayFigures(parsed.values)
    if (day && parsed.dayNo === null && onlyLabel && addLabelOnly(day, parsed.label)) return
    if (!day || (parsed.dayNo === null && onlyLabel && parsed.values.erf === undefined)) {
      return this.warn('unreadableLine', lineNo, line)
    }
    if (parsed.badTime) {
      this.warn('unreadableLine', lineNo, line, day.date)
    } else if (parsed.start !== null) {
      // An end before the start (a forgotten clock-out over midnight): warned, the rest is read.
      if (parsed.end !== null && parsed.end < parsed.start)
        this.warn('endBeforeStart', lineNo, line, day.date)
      else addStamping(day, parsed)
    } else if (parsed.label.trim() !== '' && day.dayLabel === undefined) {
      day.dayLabel = parsed.label.trim()
    }
    applyFigures(day, parsed.values)
  }

  private finishDay(): void {
    const day = this.day
    this.day = null
    if (!day || !this.period) return
    completeDay(day)
    if (day.targetHc === null && day.creditedHc === null && day.flexHc === null)
      this.warn('noDayValues', day.lineNo, undefined, day.date)
    this.period.days.push(day)
    addDayToWeek(this.week, day)
  }

  private readListLine(line: string, lineNo: number): void {
    const section = this.section
    if (section !== 'transfers' && section !== 'wageTypes') return
    if (!readListLine(this.period!, section, line)) this.warn('unreadableLine', lineNo, line)
  }
}

export function parseSapStatement(text: string): SapStatement {
  const reader = new StatementReader()
  reader.read(text.replace(/^﻿/, '').split(/\r\n|\r|\n/))
  return { periods: reader.periods, warnings: reader.warnings }
}
