/**
 * What the project list preview shows, from the plan (@shared/importers):
 * the lines to look at with what happens to them, and the new projects per
 * kind. Pure; the components translate. Doc: docs/features/project-list-import.md.
 */
import { matchesSubPositionPrefix } from '@shared/projects'
import type { ListKind, ProjectListPlan } from '@shared/importers'
import type { SubPositionSettings } from '@shared/types'

export type ProblemOutcome = 'skipped' | 'unrecognised' | 'notTwice' | 'nameInNotes'

export type ProblemReason =
  | 'placeholder'
  | 'incomplete'
  | 'tooLong'
  | 'noName'
  | 'unrecognised'
  | 'sameNumber'
  | 'sameNumberExists'
  | 'sameNumberOtherName'

export interface ProblemRow {
  key: string
  file: string
  line: number
  text: string
  outcome: ProblemOutcome
  reason: ProblemReason
  /** For duplicates: where the number appeared first. */
  first?: { file: string; line: number; name: string; sameFile: boolean }
}

/** Skipped and duplicate lines, in file order and line order. */
export function problemRows(plan: ProjectListPlan): ProblemRow[] {
  const rows: ProblemRow[] = plan.skipped.map((s) => ({
    key: `${s.file}|${s.line}`,
    file: s.file,
    line: s.line,
    text: s.text,
    outcome: s.reason === 'unrecognised' ? 'unrecognised' : 'skipped',
    reason: s.reason
  }))
  for (const d of plan.duplicates) {
    const otherName = !d.sameName && !d.firstExists
    rows.push({
      key: `${d.item.file}|${d.item.line}`,
      file: d.item.file,
      line: d.item.line,
      text: d.item.text,
      outcome: otherName ? 'nameInNotes' : 'notTwice',
      reason: d.firstExists ? 'sameNumberExists' : otherName ? 'sameNumberOtherName' : 'sameNumber',
      first: { ...d.first, sameFile: d.first.file === d.item.file }
    })
  }
  const order = new Map(plan.files.map((f, i) => [f.file, i]))
  return rows.sort((a, b) => (order.get(a.file) ?? 0) - (order.get(b.file) ?? 0) || a.line - b.line)
}

/** The kinds that get new projects (so only those get a category picker). */
export function newKinds(plan: ProjectListPlan): ListKind[] {
  const kinds = new Set(plan.newProjects.map((n) => n.item.kind))
  return (['offer', 'execution'] as const).filter((k) => kinds.has(k))
}

/** How many new projects match the sub-position prefix (and so get the defaults). */
export function newWithSubPositions(plan: ProjectListPlan, settings: SubPositionSettings): number {
  return plan.newProjects.filter((n) => matchesSubPositionPrefix(n.item.code, settings.prefix))
    .length
}
