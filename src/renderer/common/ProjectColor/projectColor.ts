/**
 * Project colours for split bars, row dots and charts. The slot of each
 * project comes from `assignProjectColors` (@shared/stats); this maps a slot
 * to its design token, so the same project has the same colour everywhere
 * on a screen. Palette: --color-project-1..8 and --color-project-other.
 */
import { assignProjectColors, OTHER_COLOR_SLOT } from '@shared/stats'
import type { Hc } from '@shared/types'

export const PROJECT_OTHER_COLOR = 'var(--color-project-other)'

/** CSS colour of a slot (OTHER_COLOR_SLOT or unknown = the neutral "other" colour). */
export function projectColorVar(slot: number | undefined): string {
  if (slot === undefined || slot === OTHER_COLOR_SLOT) return PROJECT_OTHER_COLOR
  return `var(--color-project-${slot + 1})`
}

/** projectId -> CSS colour, ranked by `primary` hours, then `secondary` (see assignProjectColors). */
export function projectColorMap(
  primary: ReadonlyMap<string, Hc>,
  secondary?: ReadonlyMap<string, Hc>
): Map<string, string> {
  const out = new Map<string, string>()
  for (const [id, slot] of assignProjectColors(primary, secondary)) {
    out.set(id, projectColorVar(slot))
  }
  return out
}
