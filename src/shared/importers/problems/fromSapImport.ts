import type { IsoDate, SapStatementFile } from '../../types'
import { MAX_SAP_STATEMENT_FILES } from '../droppedFiles'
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
 * Days already in TimeLedger are compared, not skipped: no entry. A day
 * belongs to the file of the print that was kept (`SourceDay.fileIndex`) -
 * also when the month is in two prints and the kept one was merged with
 * the other's balances. Files beyond the limit of one import are named.
 */
export function sapImportProblems(
  files: readonly SapStatementFile[],
  unreadable: readonly string[],
  plan: Pick<SapImportPlan, 'days' | 'duplicates'>,
  tooMany: readonly string[] = []
): ImportProblem[] {
  const out: ImportProblem[] = unreadable.map((file) => ({
    file,
    reason: 'noStatement',
    consequence: 'fileSkipped'
  }))
  for (const file of tooMany)
    out.push({
      file,
      reason: 'tooManyFiles',
      params: { max: MAX_SAP_STATEMENT_FILES },
      consequence: 'fileSkipped'
    })
  // collectStatements numbers the files from 1 in file-name order.
  const byName = [...files].map((f) => f.fileName).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const fileAt = (index: number): string | undefined => byName[index - 1]
  const source = importSource(files)
  const skipped = new Map(
    plan.days.flatMap((d) => (d.kind === 'skipped' ? [[d.date, d] as const] : []))
  )
  const keptFile = (date: IsoDate) => {
    const src = source.days.get(date)
    return src ? fileAt(src.fileIndex) : undefined
  }

  for (const f of files) {
    for (const p of statementProblems(f.fileName, f.statement.warnings)) {
      const day = p.date ? skipped.get(p.date) : undefined
      const own = p.date !== undefined && keptFile(p.date) === f.fileName
      out.push(day?.reason === 'warning' && own ? { ...p, consequence: 'daySkipped' } : p)
    }
  }

  // Planned days: one entry per kept print (file and period).
  const provisional = new Map<string, { file: string; dates: IsoDate[] }>()
  for (const [date, src] of source.days) {
    const day = skipped.get(date)
    const file = fileAt(src.fileIndex)
    if (!day || file === undefined) continue
    if (day.reason === 'provisional') {
      const key = `${src.fileIndex}|${src.period.from}|${src.period.to}`
      const entry = provisional.get(key) ?? { file, dates: [] }
      entry.dates.push(date)
      provisional.set(key, entry)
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
  for (const { file, dates } of provisional.values()) {
    out.push({
      file,
      date: dates[0]!,
      dateTo: dates[dates.length - 1]!,
      reason: 'provisionalDays',
      params: { count: dates.length },
      consequence: 'daysSkipped'
    })
  }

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
