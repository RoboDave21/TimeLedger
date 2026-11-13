import type { Hc } from '../types'

/**
 * Colour slots for projects in charts and split bars. Categories are too
 * coarse (many projects share one), so each project gets a slot of a small
 * categorical palette (design tokens --color-project-1..N) by rank of hours:
 * the top projects get distinct colours, all further ones share "other".
 * The renderer maps a slot to its token; this file only decides the slots.
 */

/** Number of distinct project colours in the palette. */
export const PROJECT_COLOR_COUNT = 8

/** Slot of projects beyond the palette (rendered in the neutral "other" colour). */
export const OTHER_COLOR_SLOT = -1

/**
 * projectId -> slot 0..count-1 or OTHER_COLOR_SLOT. `primary` decides the
 * ranking (e.g. hours in the calendar month); projects only found in
 * `secondary` (e.g. days of a shown week outside the month) rank after them.
 * Ties are broken by id so the result is stable.
 */
export function assignProjectColors(
  primary: ReadonlyMap<string, Hc>,
  secondary: ReadonlyMap<string, Hc> = new Map(),
  count: number = PROJECT_COLOR_COUNT
): Map<string, number> {
  const rank = (m: ReadonlyMap<string, Hc>, skip?: ReadonlyMap<string, Hc>) =>
    [...m.entries()]
      .filter(([id, hc]) => hc > 0 && !skip?.has(id))
      .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
      .map(([id]) => id)
  const primaryIds = rank(primary)
  const ordered = [...primaryIds, ...rank(secondary, new Map(primaryIds.map((id) => [id, 1])))]
  const out = new Map<string, number>()
  ordered.forEach((id, i) => out.set(id, i < count ? i : OTHER_COLOR_SLOT))
  return out
}
