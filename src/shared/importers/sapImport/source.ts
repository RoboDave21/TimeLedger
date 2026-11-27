import type { Hc, IsoDate, SapStatementFile, StatementDay, StatementPeriod } from '../../types'
import { collectStatements, coverage } from '../sapHistory/collect'
import type { DuplicatePeriod, KeptPeriod } from '../sapHistory/types'
import { isCoreTimeViolation } from '../sapStatement/sections'

/**
 * The statements of an import, collected like the history analysis does
 * (`sapHistory/collect.ts`): one print per evaluation period (the later
 * print wins), the months missing in between, and every day with what the
 * other steps need about it (its period, a parser warning, SAP's transfers
 * and core-time violation of that date).
 */

export interface SourceDay {
  day: StatementDay
  period: StatementPeriod
  /** The file of the kept print, numbered from 1 in file-name order (`collectStatements`). */
  fileIndex: number
  /** The parser warned about this date. */
  warned: boolean
  /** Sum of SAP's flextime transfers dated on this day. */
  transferHc: Hc
  /** SAP's core-time violation of this day (0 = none). */
  coreViolationHc: Hc
}

export interface ImportSource {
  /** The kept periods, sorted by their first day. */
  periods: StatementPeriod[]
  /** Every day of the kept periods by date (a later print wins where periods overlap). */
  days: Map<IsoDate, SourceDay>
  missingMonths: string[]
  duplicates: DuplicatePeriod[]
  /** Late reprints that show no remaining vacation, per print date (`sapStatement/reprints.ts`). */
  lateReprints: LateReprint[]
}

/** Prints of one date that showed "Resturlaub 0,00" for old months (counted as unknown). */
export interface LateReprint {
  printed: IsoDate
  /** The years of those months. */
  fromYear: number
  toYear: number
}

function lateReprintsOf(files: readonly SapStatementFile[]): LateReprint[] {
  const byPrint = new Map<IsoDate, LateReprint>()
  for (const p of files.flatMap((f) => f.statement.periods)) {
    if (!p.vacationNotReprinted || !p.printed) continue
    const year = Number(p.from.slice(0, 4))
    const known = byPrint.get(p.printed)
    if (known) {
      known.fromYear = Math.min(known.fromYear, year)
      known.toYear = Math.max(known.toYear, year)
    } else byPrint.set(p.printed, { printed: p.printed, fromYear: year, toYear: year })
  }
  return [...byPrint.values()].sort((a, b) => (a.printed < b.printed ? -1 : 1))
}

function sumByDate<T>(items: readonly T[], date: (x: T) => IsoDate, hc: (x: T) => Hc) {
  const map = new Map<IsoDate, Hc>()
  for (const x of items) map.set(date(x), (map.get(date(x)) ?? 0) + hc(x))
  return map
}

function addDays(out: Map<IsoDate, SourceDay>, kept: KeptPeriod): void {
  const { period, warnedDates, fileIndex } = kept
  const transfers = sumByDate(
    period.transfers,
    (t) => t.from,
    (t) => t.hc
  )
  const violations = sumByDate(
    period.wageTypes.filter(isCoreTimeViolation),
    (w) => w.date,
    (w) => w.hc
  )
  for (const day of period.days) {
    out.set(day.date, {
      day,
      period,
      fileIndex,
      warned: warnedDates.has(day.date),
      transferHc: transfers.get(day.date) ?? 0,
      coreViolationHc: violations.get(day.date) ?? 0
    })
  }
}

export function importSource(files: readonly SapStatementFile[]): ImportSource {
  const { kept, duplicates } = collectStatements(files)
  const days = new Map<IsoDate, SourceDay>()
  // Earlier prints first, so a later print of an overlapping period wins.
  const byPrint = [...kept].sort((a, b) =>
    (a.period.printed ?? '') < (b.period.printed ?? '') ? -1 : 1
  )
  for (const k of byPrint) addDays(days, k)
  return {
    periods: kept.map((k) => k.period),
    days: new Map([...days].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    missingMonths: coverage(kept, duplicates).missing,
    duplicates,
    lateReprints: lateReprintsOf(files)
  }
}
