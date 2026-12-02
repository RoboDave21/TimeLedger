import { CATEGORY_IDS } from '../defaults'
import { addMonths, startOfMonth, weekdayIndex } from '../calendar/dates'
import type { AppData, IsoDate, Project } from '../types'

/**
 * A fictitious offer that is one SAP project in two spellings, kept as two
 * projects as older data has them (before 0.5.13 remembered spellings): the
 * Projects screen offers to merge them ("Same number as MAG100150.010 ·
 * Merge…"; the names differ a little, so the dialog offers a choice). The
 * AG one has hours four to two months back, the MAG one from last month on;
 * one AG day in last month shows the overlap note of the merge dialog. The hours are taken from the day's largest row (Tuesdays and
 * Thursdays), so the days' totals do not change.
 */

export const DEMO_PAIR_IDS = { older: 'prj-demo-pump-ag', newer: 'prj-demo-pump-mag' } as const

const HC = 150

function pairProject(id: string, name: string, code: string, notes?: string): Project {
  return {
    id,
    name,
    code,
    categoryId: CATEGORY_IDS.offer,
    status: 'active',
    pinned: false,
    ...(notes ? { notes } : {}),
    createdAt: '2025-01-15T08:00:00.000Z'
  }
}

/** Moves 1.5 h of the day's largest row to the project (when that row has enough); true when done. */
function takeHours(data: AppData, date: IsoDate, projectId: string): boolean {
  const entry = data.days[date.slice(0, 4)]?.[date]
  const rows = entry?.allocations ?? []
  const largest = rows.reduce<number>((at, a, i) => (at < 0 || a.hc > rows[at].hc ? i : at), -1)
  if (!entry || largest < 0 || rows[largest].hc < HC + 100) return false
  entry.allocations = [
    ...rows.map((a, i) => (i === largest ? { ...a, hc: a.hc - HC } : a)),
    { projectId, hc: HC }
  ]
  return true
}

/** Adds the pair and its hours (call after the days are in `data.days`). */
export function addDemoSpellingPair(data: AppData, workDates: readonly IsoDate[], today: IsoDate): void {
  data.projects.projects.push(
    pairProject(DEMO_PAIR_IDS.older, 'Pump Station', 'AG100150.010', 'Offer phase'),
    pairProject(DEMO_PAIR_IDS.newer, 'Pump Station Offer', 'MAG100150.010')
  )
  const from = startOfMonth(addMonths(today, -4))
  const change = startOfMonth(addMonths(today, -1))
  let overlapDone = false
  for (const date of workDates) {
    if (date < from) continue
    const weekday = weekdayIndex(date)
    if (date < change) {
      if (weekday === 1 || weekday === 3) takeHours(data, date, DEMO_PAIR_IDS.older)
    } else if (!overlapDone && weekday === 0) {
      overlapDone = takeHours(data, date, DEMO_PAIR_IDS.older)
    } else if (weekday === 1 || weekday === 3) takeHours(data, date, DEMO_PAIR_IDS.newer)
  }
}
