/**
 * Project colours for split bars, row dots, charts and legends. The colour of
 * each project comes from `projectColorMap` (@shared/stats): the project's own
 * colour, else its category's colour. Projects without either (category
 * deleted) use PROJECT_OTHER_COLOR.
 */
import { useMemo, useRef } from 'react'
import { projectColorMap } from '@shared/stats'
import { useAppStore } from '@renderer/data'

export const PROJECT_OTHER_COLOR = 'var(--color-project-other)'

/**
 * projectId -> CSS colour for every project that has one (others: use
 * PROJECT_OTHER_COLOR). The map keeps its identity while no colour changes,
 * so memoised rows do not re-render on every keystroke.
 */
export function useProjectColors(): ReadonlyMap<string, string> {
  const projects = useAppStore((s) => s.data.projects.projects)
  const categories = useAppStore((s) => s.data.projects.categories)
  const fresh = useMemo(() => projectColorMap(projects, categories), [projects, categories])
  const kept = useRef(fresh)
  if (!sameMap(kept.current, fresh)) kept.current = fresh
  return kept.current
}

function sameMap(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  if (a.size !== b.size) return false
  for (const [k, v] of a) if (b.get(k) !== v) return false
  return true
}
