/**
 * Project colours for split bars, row dots and charts. The slot of each
 * project comes from `assignProjectColors` (@shared/stats): a stable rule
 * from creation order and the months a project has hours in, so a project has
 * the same colour in every month and on every screen and does not change
 * while hours are typed. This maps a slot to its design token.
 * Palette: --color-project-1..8 and --color-project-other.
 */
import { useMemo, useRef } from 'react'
import { assignProjectColors, OTHER_COLOR_SLOT } from '@shared/stats'
import { useAppStore } from '@renderer/data'

export const PROJECT_OTHER_COLOR = 'var(--color-project-other)'

/** CSS colour of a slot (OTHER_COLOR_SLOT or unknown = the neutral "other" colour). */
export function projectColorVar(slot: number | undefined): string {
  if (slot === undefined || slot === OTHER_COLOR_SLOT) return PROJECT_OTHER_COLOR
  return `var(--color-project-${slot + 1})`
}

/**
 * projectId -> CSS colour for every project with hours (others: use
 * PROJECT_OTHER_COLOR). The map keeps its identity while no colour changes,
 * so memoised rows do not re-render on every keystroke.
 */
export function useProjectColors(): ReadonlyMap<string, string> {
  const projects = useAppStore((s) => s.data.projects.projects)
  const days = useAppStore((s) => s.data.days)
  const weekAllocations = useAppStore((s) => s.data.weekAllocations)
  const fresh = useMemo(() => {
    const out = new Map<string, string>()
    for (const [id, slot] of assignProjectColors({ projects, days, weekAllocations })) {
      out.set(id, projectColorVar(slot))
    }
    return out
  }, [projects, days, weekAllocations])
  const kept = useRef(fresh)
  if (!sameMap(kept.current, fresh)) kept.current = fresh
  return kept.current
}

function sameMap(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  if (a.size !== b.size) return false
  for (const [k, v] of a) if (b.get(k) !== v) return false
  return true
}
