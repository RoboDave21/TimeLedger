/**
 * What the project list preview shows, from the plan (@shared/importers):
 * the lines to look at with what happens to them, and the new projects per
 * kind. Pure; the components translate. Doc: docs/features/project-list-import.md.
 */
import { kindForReceiver } from '@shared/projects'
import type { ListKind, ProjectListPlan } from '@shared/importers'
import type { SubPositionKind, SubPositionSettings } from '@shared/types'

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

/**
 * The kinds with sub-positions the new projects belong to (in Settings
 * order), each with how many new projects get its default sub-positions.
 */
export function newBySubPositionKind(
  plan: ProjectListPlan,
  settings: SubPositionSettings
): { kind: SubPositionKind; count: number }[] {
  const counts = new Map<string, number>()
  for (const n of plan.newProjects) {
    const kind = kindForReceiver(n.item.code, settings)
    if (kind) counts.set(kind.id, (counts.get(kind.id) ?? 0) + 1)
  }
  return settings.kinds.flatMap((kind) => {
    const count = counts.get(kind.id) ?? 0
    return count > 0 ? [{ kind, count }] : []
  })
}

/**
 * The questions of the preview "Should the 23 new AF projects get these
 * sub-positions: ...?" - one per list (kind) of Settings > Sub-positions that
 * gets new projects and has entries. A list without entries asks nothing.
 */
export function subPositionQuestions(
  plan: ProjectListPlan,
  settings: SubPositionSettings
): { kind: SubPositionKind; count: number }[] {
  return newBySubPositionKind(plan, settings).filter((x) => x.kind.defaults.length > 0)
}

/** True when every question has a Yes or No (nothing is preselected). */
export function allAnswered(
  questions: readonly { kind: SubPositionKind }[],
  answers: Readonly<Record<string, boolean>>
): boolean {
  return questions.every((q) => answers[q.kind.id] !== undefined)
}
