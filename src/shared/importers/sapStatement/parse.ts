import type {
  IsoDate,
  SapStatement,
  StatementDay,
  StatementPeriod,
  StatementWarning
} from '../../types'
import { addLabelOnly, addStamping, applyFigures, completeDay, newDay } from './dayBuild'
import {
  hasDayFigures,
  layoutFromHeader,
  layoutKind,
  parseDayTableLine,
  type ColumnLayout
} from './dayLine'
import { DayCursor, finishPeriods, newPeriod, readListLine, readSummaryLine } from './periodBuild'
import {
  isDecorLine,
  isOvertimeSubheader,
  periodLabelText,
  periodRange,
  printedDate,
  sectionTitle,
  type SectionName
} from './sections'
import {
  addDayToWeek,
  emptyWeek,
  weekSumMismatch,
  type PendingWeekSum,
  type WeekSums
} from './weekSums'
import { statementWarning } from './warnings'

/**
 * Reads the SAP time statement ("Zeitnachweisliste") line by line. One file
 * holds several evaluation periods, each starting with a page header; a
 * period can run over several pages. Of the page header only
 * "Auswertungszeitraum" and the print date are read (name, personnel number
 * and cost center are never looked at). Days of "Vorläufige Einzelergebnisse"
 * (a statement printed before the month end) are read but marked
 * provisional. A page header repeating the current period continues the
 * section it interrupted. A period without any day line (a cut-off print)
 * is warned about. Lines that cannot be read become warnings, never errors.
 * See docs/features/sap-statement-check.md.
 */

type Section = Exclude<SectionName, 'provisional'> | 'none'

class StatementReader {
  readonly periods: StatementPeriod[] = []
  readonly warnings: StatementWarning[] = []
  private section: Section = 'none'
  /** The section a page header interrupted: it continues on the next page of the same period. */
  private resume: Section = 'none'
  private period: StatementPeriod | null = null
  /** The line of each period's "Auswertungszeitraum". */
  private periodLines = new Map<StatementPeriod, number>()
  private layout: ColumnLayout | null = null
  private headerWarned = false
  private noPeriodWarned = false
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
    // A period without any day line: the print was cut off (or its day table is unreadable).
    for (const p of this.periods)
      if (p.days.length === 0) this.warn('noDayTable', this.periodLines.get(p) ?? 0, periodText(p))
    finishPeriods(this.periods)
  }

  private warn(...args: Parameters<typeof statementWarning>): void {
    this.warnings.push(statementWarning(...args))
  }

  private readLine(line: string, lineNo: number): void {
    const title = sectionTitle(line)
    if (title === 'provisional') return this.startProvisional()
    if (title) {
      if (title !== 'header' && title !== 'days') this.finishDay()
      if (title === 'header' && this.section !== 'header') this.resume = this.section
      this.section = title
      return
    }
    if (this.section === 'header') return this.readHeaderLine(line, lineNo)
    if (this.section === 'none' || this.section === 'end') return
    if (!this.period) {
      // A day table before any readable period: its days cannot get a date.
      if (this.section === 'days' && !isDecorLine(line) && !this.noPeriodWarned) {
        this.noPeriodWarned = true
        this.warn('noPeriod', lineNo, line)
      }
      return
    }
    if (this.section === 'days') this.readDayLine(line, lineNo)
    else if (this.section === 'summary') {
      for (const label of readSummaryLine(this.period, line))
        this.warn('unreadableFigure', lineNo, line, undefined, label)
    } else if (!isDecorLine(line)) this.readListLine(line, lineNo)
  }

  /** Only the print date and the evaluation period are read; name and personnel number never. */
  private readHeaderLine(line: string, lineNo: number): void {
    this.printed = printedDate(line) ?? this.printed
    const range = periodRange(line)
    if (range) return this.startPeriod(range.from, range.to, lineNo)
    // Only "Auswertungszeitraum" and its dates are kept of a header line.
    const label = periodLabelText(line)
    if (!label) return
    this.warn('unreadablePeriod', lineNo, label)
    // Its pages must not run into the period before; they are left out (said once).
    this.finishDay()
    this.period = null
    this.noPeriodWarned = true
  }

  private startPeriod(from: IsoDate, to: IsoDate, lineNo: number): void {
    // The same period again = its next page: the interrupted section goes on.
    if (this.period && this.period.from === from && this.period.to === to) {
      this.section = this.resume
      return
    }
    this.finishDay()
    const existing = this.periods.find((p) => p.from === from && p.to === to)
    this.period = existing ?? newPeriod(from, to, this.printed)
    if (!existing) {
      this.periods.push(this.period)
      this.periodLines.set(this.period, lineNo)
    }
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
    if (isDecorLine(line) || isOvertimeSubheader(line)) return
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
      this.warn('invalidClockTime', lineNo, line, day.date, parsed.badTimeText)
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
    if (!readListLine(this.period!, section, line))
      this.warn(
        'unreadableListLine',
        lineNo,
        line,
        undefined,
        section === 'transfers' ? 'Zeitumbuchungen' : 'Zeitlohnarten'
      )
  }
}

/** "Auswertungszeitraum 01.10.2026 31.10.2026", built from the dates (never the header line itself). */
function periodText(p: StatementPeriod): string {
  const dots = (d: IsoDate) => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`
  return `Auswertungszeitraum ${dots(p.from)} ${dots(p.to)}`
}

export function parseSapStatement(text: string): SapStatement {
  const reader = new StatementReader()
  reader.read(text.replace(/^﻿/, '').split(/\r\n|\r|\n/))
  return { periods: reader.periods, warnings: reader.warnings }
}
