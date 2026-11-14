import type { Allocation, IsoDate } from '../types'

/**
 * Colour slots for projects in charts and split bars. Categories are too
 * coarse (many projects share one), so each project gets a slot of a small
 * categorical palette (design tokens --color-project-1..N). The renderer maps
 * a slot to its token; this file only decides the slots.
 *
 * The rule is stable: a project's slot depends only on the order the
 * projects were created in and on which calendar months they have hours in -
 * never on how many hours. So typing hours never recolours a project that
 * already has hours in that month, and a project has the same colour in every
 * month and on every screen.
 *
 * Projects are coloured one after another in creation order. Each takes the
 * first palette colour that no earlier project uses in a month they share, so
 * projects of one month get different colours as far as the palette allows.
 * When all colours are taken (more than N projects share months with it), it
 * takes the colour it shares the fewest months with.
 *
 * Known limit: a project that gets its first hours in a month together with
 * an older project of the same colour (they never met before) can make the
 * newer one change colour once.
 */

/** Number of distinct project colours in the palette. */
export const PROJECT_COLOR_COUNT = 8

/** Slot of projects without any hours (rendered in the neutral "other" colour). */
export const OTHER_COLOR_SLOT = -1

/** What the colour rule needs to know about a project. */
export interface ColorProject {
  id: string
  /** ISO timestamp; ties keep the given order. */
  createdAt: string
}

export interface ProjectColorInput {
  /** All projects (active and archived) in stored order. */
  projects: readonly ColorProject[]
  /** Days by year, then by date (only `allocations` is read), as in AppData. */
  days: Readonly<Record<string, Readonly<Record<IsoDate, { allocations: readonly Allocation[] }>>>>
  /** Week-level hours by segment start (the segment's month counts). */
  weekAllocations: Readonly<Record<IsoDate, readonly Allocation[] | undefined>>
}

/** projectId -> the calendar months ("2026-11") with hours on it. */
export function projectMonths(input: ProjectColorInput): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>()
  const add = (date: string, list: readonly Allocation[] | undefined) => {
    for (const a of list ?? []) {
      if (a.hc <= 0) continue
      let months = out.get(a.projectId)
      if (!months) out.set(a.projectId, (months = new Set()))
      months.add(date.slice(0, 7))
    }
  }
  for (const year of Object.values(input.days)) {
    for (const [date, entry] of Object.entries(year)) add(date, entry.allocations)
  }
  for (const [start, list] of Object.entries(input.weekAllocations)) add(start, list)
  return out
}

/**
 * projectId -> slot 0..count-1 for every project with hours; projects
 * without hours are left out (they show the "other" colour).
 */
export function assignProjectColors(
  input: ProjectColorInput,
  count: number = PROJECT_COLOR_COUNT
): Map<string, number> {
  const months = projectMonths(input)
  const ordered = input.projects
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => months.has(p.id))
    .sort((a, b) => a.p.createdAt.localeCompare(b.p.createdAt) || a.index - b.index)

  const out = new Map<string, number>()
  /** month -> slots already used there, with how often. */
  const usedIn = new Map<string, number[]>()
  for (const { p } of ordered) {
    const own = months.get(p.id)!
    // For each slot: in how many of this project's months it is already used.
    const clash = new Array<number>(count).fill(0)
    for (const month of own) {
      const used = usedIn.get(month)
      if (used) used.forEach((n, slot) => (clash[slot] += n > 0 ? 1 : 0))
    }
    let slot = 0
    for (let s = 1; s < count; s++) if (clash[s] < clash[slot]) slot = s
    out.set(p.id, slot)
    for (const month of own) {
      let used = usedIn.get(month)
      if (!used) usedIn.set(month, (used = new Array<number>(count).fill(0)))
      used[slot]++
    }
  }
  return out
}
