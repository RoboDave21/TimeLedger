import { useMemo } from 'react'
import { projectMonthHours } from '@shared/projects'
import { projectUsage, recentProjectIds, targetUsage, type ProjectUsage } from '@shared/stats'
import type { Category, Hc, IsoDate, Project } from '@shared/types'
import { useAppStore } from '../store'
import { activeProjectsSorted, byId, sortedCategories } from './selectors'

/**
 * Hooks for projects and categories. Where a shared function takes the whole
 * AppData, the memo lists only the parts it actually reads.
 */

/** All projects (active and archived), in stored order. */
export function useProjects(): Project[] {
  return useAppStore((s) => s.data.projects.projects)
}

/** Projects by id, for looking up names/codes in tables. */
export function useProjectsById(): Map<string, Project> {
  const projects = useProjects()
  return useMemo(() => byId(projects), [projects])
}

/** Categories in display order (sortIndex). */
export function useCategories(): Category[] {
  const categories = useAppStore((s) => s.data.projects.categories)
  return useMemo(() => sortedCategories(categories), [categories])
}

/** Categories by id. */
export function useCategoriesById(): Map<string, Category> {
  const categories = useAppStore((s) => s.data.projects.categories)
  return useMemo(() => byId(categories), [categories])
}

/** Active projects sorted by category order, then name (for pickers). */
export function useActiveProjects(): Project[] {
  const doc = useAppStore((s) => s.data.projects)
  return useMemo(() => activeProjectsSorted(doc), [doc])
}

/** Total hours, first/last use and day count per project id. */
export function useProjectUsage(): Map<string, ProjectUsage> {
  const data = useAppStore((s) => s.data)
  const { days, weekAllocations } = data
  return useMemo(() => projectUsage(data), [days, weekAllocations])
}

/** One shared result for all rows (many list rows ask at once). */
let monthHoursCache: { key: readonly unknown[]; value: Map<string, Map<string, Hc>> } | null = null

/** Per project: hours per month ("YYYY-MM"), for the hours of each spelling of a receiver. */
export function useProjectMonthHours(): Map<string, Map<string, Hc>> {
  const data = useAppStore((s) => s.data)
  const { days, weekAllocations } = data
  return useMemo(() => {
    const key = [days, weekAllocations]
    if (monthHoursCache?.key.every((k, i) => k === key[i])) return monthHoursCache.value
    monthHoursCache = { key, value: projectMonthHours(data) }
    return monthHoursCache.value
  }, [days, weekAllocations])
}

/** The same per target key: a project's own hours and each sub-position apart. */
export function useTargetUsage(): Map<string, ProjectUsage> {
  const data = useAppStore((s) => s.data)
  const { days, weekAllocations } = data
  return useMemo(() => targetUsage(data), [days, weekAllocations])
}

/** Active projects used in the `lookbackDays` before `before`, most recent first. */
export function useRecentProjectIds(before: IsoDate, lookbackDays: number): string[] {
  const data = useAppStore((s) => s.data)
  const { days, projects } = data
  return useMemo(
    () => recentProjectIds(data, before, lookbackDays),
    [days, projects, before, lookbackDays]
  )
}
