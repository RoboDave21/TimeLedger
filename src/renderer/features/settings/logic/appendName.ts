/**
 * Settings > SAP booking format, "Project name in the booking text": which
 * project the example line uses. The first ticked category (in category
 * order) and its first active project with a name; without such a project a
 * sample name. Nothing ticked: no example (no booking text gets a name).
 */
import { isUnnamed } from '@shared/projects'
import type { Category, Project } from '@shared/types'

export function appendNameExampleProject(
  categories: readonly Category[],
  projects: readonly Project[],
  sampleName: string
): string | null {
  const category = categories.find((c) => c.appendProjectNameToText)
  if (!category) return null
  const project = projects.find(
    (p) => p.categoryId === category.id && p.status === 'active' && !isUnnamed(p)
  )
  return project?.name ?? sampleName
}
