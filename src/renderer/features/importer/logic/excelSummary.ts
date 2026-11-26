/**
 * Figures of the Excel preview that are not in the plan itself: projects per
 * category and the profile field names. Pure; the
 * plan comes from @shared/importers (docs/features/legacy-import.md).
 */
import type { LegacyImportPlan } from '@shared/importers'
import type { AppData, Category, Language, LegacyImportResult, Profile } from '@shared/types'
import { translate } from '@renderer/i18n'

export interface CategoryCount {
  category: Category
  newCount: number
  existingCount: number
}

/** New / already-there projects per category, in category order. */
export function projectsByCategory(
  data: AppData,
  result: LegacyImportResult,
  plan: LegacyImportPlan
): CategoryCount[] {
  const categories = [...data.projects.categories, ...plan.projects.recreatedCategories]
  const all = [...data.projects.projects, ...plan.projects.newProjects]
  const newIds = new Set(plan.projects.newProjects.map((p) => p.id))
  const counts = new Map<string, { newIds: Set<string>; existingIds: Set<string> }>()
  for (const item of result.projects) {
    const id = plan.projects.idByKey[item.key]
    const project = all.find((p) => p.id === id)
    if (!id || !project) continue
    let c = counts.get(project.categoryId)
    if (!c) counts.set(project.categoryId, (c = { newIds: new Set(), existingIds: new Set() }))
    ;(newIds.has(id) ? c.newIds : c.existingIds).add(id)
  }
  return categories
    .filter((cat) => counts.has(cat.id))
    .sort((a, b) => a.sortIndex - b.sortIndex)
    .map((category) => {
      const c = counts.get(category.id)!
      return { category, newCount: c.newIds.size, existingCount: c.existingIds.size }
    })
}

/** Distinct existing projects the workbook's projects were matched to. */
export function existingProjectCount(plan: LegacyImportPlan): number {
  return new Set(plan.projects.matchedKeys.map((k) => plan.projects.idByKey[k])).size
}

/** "Last name, Personnel number" in the UI language. */
export function profileFieldNames(lang: Language, fields: (keyof Profile)[]): string {
  return fields.map((f) => translate(lang, `importer.excel.profileFields.${f}`)).join(', ')
}
