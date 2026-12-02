/**
 * What the merge dialog shows of each project and of the result: its hours,
 * first and last month with hours, what is booked in SAP, and which fields
 * differ (only those are offered as a choice). The merge itself:
 * @shared/projects mergeProjects.ts.
 */
import type { MergeChoices } from '@shared/projects'
import type { BookingsDoc, Hc, Project } from '@shared/types'

export interface SideFacts {
  /** All hours (days and Whole week). */
  hc: Hc
  /** First / last month with hours ("YYYY-MM"); undefined without hours. */
  firstMonth?: string
  lastMonth?: string
  /** Net hours booked in SAP (corrections included). */
  bookedHc: Hc
}

/** Facts of one side; `months` from the plan (booked-only months count 0 hours). */
export function sideFacts(
  projectId: string,
  months: ReadonlyMap<string, Hc>,
  bookings: BookingsDoc
): SideFacts {
  const used = [...months].filter(([, hc]) => hc > 0).map(([m]) => m).sort()
  let bookedHc = 0
  for (const r of bookings.records)
    for (const i of r.items) if (i.projectId === projectId) bookedHc += i.hc
  return {
    hc: [...months.values()].reduce((s, hc) => s + hc, 0),
    firstMonth: used[0],
    lastMonth: used[used.length - 1],
    bookedHc
  }
}

const norm = (text: string | undefined): string => (text ?? '').trim().replace(/\s+/g, ' ')

/** The fields of the two projects that differ - the dialog offers a choice only for these. */
export function differingFields(a: Project, b: Project): (keyof MergeChoices)[] {
  const out: (keyof MergeChoices)[] = []
  if (norm(a.name).toLowerCase() !== norm(b.name).toLowerCase()) out.push('name')
  if (a.categoryId !== b.categoryId) out.push('categoryId')
  if ((a.color ?? '').toLowerCase() !== (b.color ?? '').toLowerCase()) out.push('color')
  if (norm(a.notes) && norm(b.notes) && norm(a.notes) !== norm(b.notes)) out.push('notes')
  return out
}
