import { addMonths } from '../../calendar/dates'
import type { IsoDate, SapStatement, SapStatementFile, StatementPeriod } from '../../types'
import { parseSapStatement } from '../sapStatement/parse'
import { withBalancesOfOtherPrints } from '../sapStatement/reprints'
import type { Coverage, DuplicatePeriod, FileSummary, HistoryFile, KeptPeriod } from './types'

/**
 * Reads every statement file, sums up each file, keeps one period per
 * evaluation period (the same month in two files: the later print, with the
 * balances it lacks from the other print - `sapStatement/reprints.ts`) and
 * works out which months are there, missing or doubled.
 */

interface Candidate extends KeptPeriod {
  provisionalDays: number
}

function summarize(index: number, statement: SapStatement): FileSummary {
  const warnings: FileSummary['warnings'] = {}
  for (const w of statement.warnings) warnings[w.code] = (warnings[w.code] ?? 0) + 1
  return {
    index,
    warnings,
    periods: statement.periods.map((p) => ({
      from: p.from,
      to: p.to,
      printed: p.printed ?? null,
      layout: p.layout ?? null,
      days: p.days.length,
      stampedDays: p.days.filter((d) => d.stampings.length > 0).length,
      provisionalDays: p.days.filter((d) => d.provisional).length
    }))
  }
}

/**
 * Which of two prints of the same period to keep, and why. A print without
 * any day (cut off) never wins over one with days, however new it is.
 */
function better(
  a: Candidate,
  b: Candidate
): { keep: Candidate; reason: DuplicatePeriod['reason'] } {
  const da = a.period.days.length > 0
  const db = b.period.days.length > 0
  if (da !== db) return { keep: da ? a : b, reason: 'withDays' }
  const pa = a.period.printed ?? ''
  const pb = b.period.printed ?? ''
  if (pa !== pb) return { keep: pa > pb ? a : b, reason: 'laterPrint' }
  if (a.provisionalDays !== b.provisionalDays)
    return { keep: a.provisionalDays < b.provisionalDays ? a : b, reason: 'fewerProvisional' }
  return { keep: a.fileIndex > b.fileIndex ? a : b, reason: 'laterFile' }
}

/** "2019-03" for every month a period touches. */
export function monthsOf(p: Pick<StatementPeriod, 'from' | 'to'>): string[] {
  const out: string[] = []
  for (let m = `${p.from.slice(0, 7)}-01`; m <= p.to; m = addMonths(m, 1)) out.push(m.slice(0, 7))
  return out
}

export interface Collected {
  files: FileSummary[]
  kept: KeptPeriod[]
  duplicates: DuplicatePeriod[]
}

export function collectFiles(files: readonly HistoryFile[]): Collected {
  return collectStatements(
    files.map((f) => ({ fileName: f.name, statement: parseSapStatement(f.text) }))
  )
}

/**
 * The same for statements already parsed (the import of old years: the main
 * process parses the files). Files are numbered in file-name order.
 */
export function collectStatements(files: readonly SapStatementFile[]): Collected {
  const sorted = [...files].sort((a, b) =>
    a.fileName < b.fileName ? -1 : a.fileName > b.fileName ? 1 : 0
  )
  const summaries: FileSummary[] = []
  const byKey = new Map<string, Candidate[]>()
  sorted.forEach(({ statement }, i) => {
    summaries.push(summarize(i + 1, statement))
    const warnedDates = new Set<IsoDate>()
    for (const w of statement.warnings) if (w.date) warnedDates.add(w.date)
    for (const period of statement.periods) {
      const key = `${period.from}|${period.to}`
      const list = byKey.get(key) ?? []
      list.push({
        fileIndex: i + 1,
        period,
        warnedDates,
        provisionalDays: period.days.filter((d) => d.provisional).length
      })
      byKey.set(key, list)
    }
  })
  const kept: KeptPeriod[] = []
  const duplicates: DuplicatePeriod[] = []
  for (const list of byKey.values()) {
    let keep = list[0]!
    let reason: DuplicatePeriod['reason'] = 'laterPrint'
    for (const c of list.slice(1)) ({ keep, reason } = better(keep, c))
    // A balance the kept print lacks (a late reprint's remaining vacation) comes from another print.
    const others = list.filter((c) => c !== keep).map((c) => c.period)
    kept.push({
      fileIndex: keep.fileIndex,
      period: withBalancesOfOtherPrints(keep.period, others),
      warnedDates: keep.warnedDates
    })
    if (list.length > 1)
      duplicates.push({
        from: keep.period.from,
        to: keep.period.to,
        files: list.map((c) => c.fileIndex),
        kept: keep.fileIndex,
        reason
      })
  }
  kept.sort((a, b) => (a.period.from < b.period.from ? -1 : a.period.from > b.period.from ? 1 : 0))
  return { files: summaries, kept, duplicates }
}

export function coverage(kept: readonly KeptPeriod[], duplicates: DuplicatePeriod[]): Coverage {
  const count = new Map<string, number>()
  const withProvisional = new Set<string>()
  for (const k of kept) {
    for (const m of monthsOf(k.period)) count.set(m, (count.get(m) ?? 0) + 1)
    for (const d of k.period.days) if (d.provisional) withProvisional.add(d.date.slice(0, 7))
  }
  const present = [...count.keys()].sort()
  const first = present[0] ?? null
  const last = present[present.length - 1] ?? null
  const missing: string[] = []
  if (first && last) {
    for (let m = `${first}-01`; m.slice(0, 7) <= last; m = addMonths(m, 1))
      if (!count.has(m.slice(0, 7))) missing.push(m.slice(0, 7))
  }
  return {
    first,
    last,
    present,
    missing,
    overlapping: present.filter((m) => (count.get(m) ?? 0) > 1),
    duplicates,
    withProvisional: [...withProvisional].sort()
  }
}
