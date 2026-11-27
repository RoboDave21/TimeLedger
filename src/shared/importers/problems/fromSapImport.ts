import type { IsoDate, SapStatementFile, StatementPeriod } from '../../types'
import { importSource } from '../sapImport/source'
import type { SapImportPlan } from '../sapImport/types'
import { statementProblems } from './fromParsers'
import type { ImportProblem } from './types'

/**
 * Everything of an import of old years that is not taken over, per file:
 * files that are no statements, the parser's warnings (a warned day is
 * skipped by the import, so it says "day skipped"), planned ("vorläufige")
 * days as one entry per period, days with an unknown label or without one,
 * and a period printed in two files (the earlier print is not used - only
 * its remaining vacation when the later one is a late reprint without it).
 * Days already in TimeLedger are compared, not skipped: no entry.
 */
export function sapImportProblems(
  files: readonly SapStatementFile[],
  unreadable: readonly string[],
  plan: Pick<SapImportPlan, 'days' | 'duplicates'>
): ImportProblem[] {
  const out: ImportProblem[] = unreadable.map((file) => ({
    file,
    reason: 'noStatement',
    consequence: 'fileSkipped'
  }))
  const fileOf = new Map<StatementPeriod, string>()
  for (const f of files) for (const p of f.statement.periods) fileOf.set(p, f.fileName)
  const source = importSource(files)
  const skipped = new Map(
    plan.days.flatMap((d) => (d.kind === 'skipped' ? [[d.date, d] as const] : []))
  )
  const keptFile = (date: IsoDate) => {
    const period = source.days.get(date)?.period
    return period ? fileOf.get(period) : undefined
  }

  for (const f of files) {
    for (const p of statementProblems(f.fileName, f.statement.warnings)) {
      const day = p.date ? skipped.get(p.date) : undefined
      const own = p.date !== undefined && keptFile(p.date) === f.fileName
      out.push(day?.reason === 'warning' && own ? { ...p, consequence: 'daySkipped' } : p)
    }
  }

  const provisional = new Map<StatementPeriod, IsoDate[]>()
  for (const [date, src] of source.days) {
    const day = skipped.get(date)
    const file = fileOf.get(src.period)
    if (!day || file === undefined) continue
    if (day.reason === 'provisional') {
      const list = provisional.get(src.period) ?? []
      list.push(date)
      provisional.set(src.period, list)
    } else if (day.reason === 'unknownLabel' || day.reason === 'noLabel') {
      out.push({
        file,
        date,
        reason: day.reason,
        ...(day.label ? { params: { label: day.label } } : {}),
        consequence: 'daySkipped'
      })
    }
  }
  for (const [period, dates] of provisional) {
    out.push({
      file: fileOf.get(period)!,
      date: dates[0]!,
      dateTo: dates[dates.length - 1]!,
      reason: 'provisionalDays',
      params: { count: dates.length },
      consequence: 'daysSkipped'
    })
  }

  // collectStatements numbers the files from 1 in file-name order.
  const byName = [...files].map((f) => f.fileName).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const periodOf = (file: string, from: IsoDate, to: IsoDate) =>
    files
      .find((f) => f.fileName === file)
      ?.statement.periods.find((p) => p.from === from && p.to === to)
  for (const d of plan.duplicates) {
    const kept = byName[d.kept - 1] ?? ''
    const keptPeriod = source.periods.find((p) => p.from === d.from && p.to === d.to)
    for (const index of d.files) {
      if (index === d.kept) continue
      const file = byName[index - 1] ?? ''
      const printed = periodOf(file, d.from, d.to)?.printed
      const vacationOnly = printed !== undefined && keptPeriod?.vacationPrinted === printed
      out.push({
        file,
        date: d.from,
        dateTo: d.to,
        reason: 'periodInOtherFile',
        params: { other: kept },
        consequence: vacationOnly ? 'onlyVacationUsed' : 'periodNotUsed'
      })
    }
  }
  return out
}
