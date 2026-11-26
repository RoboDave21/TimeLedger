/**
 * The problem list of imports in words (@shared/importers ImportProblem):
 * where ("Line 12 · 9 Nov 2026"), why plus what the app did, and the whole
 * list as plain text for "Copy list". Pure; the user's own text (line,
 * values) is never translated. Doc: docs/features/import-problems.md.
 */
import type { ImportProblem, ProblemFile } from '@shared/importers'
import type { Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'

/** "Line 12 · Mon 9 Nov 2026", "Cell F12 · …", "9 – 13 Nov 2026", or "Whole file". */
export function problemWhere(lang: Language, p: ImportProblem): string {
  const fmt = formatFor(lang)
  const parts: string[] = []
  if (p.line !== undefined) parts.push(translate(lang, 'importProblems.line', { line: p.line }))
  if (p.column !== undefined) parts.push(translate(lang, 'importProblems.cell', { cell: p.column }))
  if (p.date !== undefined)
    parts.push(
      p.dateTo !== undefined && p.dateTo !== p.date
        ? fmt.dateRange(p.date, p.dateTo)
        : fmt.dayMonthYear(p.date)
    )
  return parts.length > 0 ? parts.join(' · ') : translate(lang, 'importProblems.wholeFile')
}

/** Why it was not read, in one sentence. */
export function problemReason(lang: Language, p: ImportProblem): string {
  return translate(lang, `importProblems.reasons.${p.reason}`, p.params ?? {})
}

/** What the app did about it. */
export function problemConsequence(lang: Language, p: ImportProblem): string {
  return translate(lang, `importProblems.consequences.${p.consequence}`)
}

/** The file's name as shown ('' = the pasted text). */
export function problemFileLabel(lang: Language, file: string): string {
  return file || translate(lang, 'importProblems.pasted')
}

/** The whole list as plain text, to keep while repairing the file. */
export function problemsPlainText(lang: Language, groups: readonly ProblemFile[]): string {
  const count = groups.reduce((n, g) => n + g.problems.length, 0)
  const out = [translate(lang, 'importProblems.title', { count })]
  for (const g of groups) {
    out.push('', problemFileLabel(lang, g.file))
    for (const p of g.problems) {
      out.push(
        `- ${problemWhere(lang, p)}: ${problemReason(lang, p)} ${problemConsequence(lang, p)}`
      )
      if (p.text) out.push(`    ${p.text}`)
    }
  }
  return out.join('\n')
}
