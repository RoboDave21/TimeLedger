/**
 * Quiet hints for projects that look like duplicates: the same SAP code on
 * several projects, or the same name twice inside one category. Not errors -
 * the owner really has such cases (e.g. two offers booked to one PSP element).
 * Two projects that are one SAP project in two spellings (AG100123 /
 * MAG100123, @shared/projects mergePairs.ts) get the merge hint instead of
 * the same-name hint.
 */
import { mergePartners } from '@shared/projects'
import type { Project } from '@shared/types'

export interface DuplicateHint {
  /** Other projects with the same code (case and spaces ignored). */
  sameCode: Project[]
  /** Other projects of the same category with the same name (merge partners left out). */
  sameName: Project[]
  /** Projects with the same number in the other spelling (with / without the "M"): merge them. */
  mergeWith: Project[]
}

const norm = (text: string): string => text.trim().replace(/\s+/g, ' ').toLowerCase()

function groupBy(projects: Project[], key: (p: Project) => string | null): Map<string, Project[]> {
  const map = new Map<string, Project[]>()
  for (const p of projects) {
    const k = key(p)
    if (k === null) continue
    map.set(k, [...(map.get(k) ?? []), p])
  }
  return map
}

const codeKey = (p: Project): string | null => (p.code.trim() ? norm(p.code) : null)
/** Projects without a name (only their receiver) never share a name. */
const nameKey = (p: Project): string | null =>
  p.name.trim() ? `${p.categoryId}|${norm(p.name)}` : null

/**
 * Hints per project id; projects without a hint are not in the map.
 * Several items booked to the own cost center (meetings, training, ...) are
 * normal, so that code never counts as a duplicate.
 */
export function duplicateHints(
  projects: Project[],
  ownCostCenter = ''
): Map<string, DuplicateHint> {
  const own = ownCostCenter.trim() ? norm(ownCostCenter) : null
  const byCode = groupBy(projects, (p) => (codeKey(p) === own ? null : codeKey(p)))
  const byName = groupBy(projects, nameKey)
  const partners = mergePartners(projects)
  const out = new Map<string, DuplicateHint>()
  for (const p of projects) {
    const others = (list: Project[] | undefined): Project[] =>
      (list ?? []).filter((o) => o.id !== p.id)
    const code = codeKey(p)
    const sameCode = code === null || code === own ? [] : others(byCode.get(code))
    const name = nameKey(p)
    const mergeWith = partners.get(p.id) ?? []
    const sameName = (name === null ? [] : others(byName.get(name))).filter(
      (o) => !mergeWith.includes(o)
    )
    if (sameCode.length || sameName.length || mergeWith.length)
      out.set(p.id, { sameCode, sameName, mergeWith })
  }
  return out
}
