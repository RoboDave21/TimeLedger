import type { AppData, Hc, Project, ReceiverSpelling } from '../types'
import {
  monthKeyOf,
  sameSpelling,
  shiftMonthKey,
  spellingIn,
  spellingsOf,
  tidySpellings
} from './spellings'

/**
 * The spelling history of two projects merged into one (AG100123 and
 * MAG100123, mergePairs.ts), derived from the months each one was used in -
 * its hours and its SAP bookings:
 *  - the older spelling runs until the month before the newer one's first
 *    month (AG100123 until 03/2025, MAG100123 since 04/2025);
 *  - when the ranges overlap (the older one also has months from then on)
 *    the change still comes where the newer spelling starts, and `overlap`
 *    names those months (the dialog says so; the owner can move the change
 *    in the project dialog's "Spellings in SAP");
 *  - the newer one without any months: the change comes after the older
 *    one's last month; neither with months: only the newer spelling stays;
 *  - spellings a project already remembers are kept on its side of the change.
 * The last spelling is always the newer project's receiver.
 */

export interface MergedSpellings {
  spellings: ReceiverSpelling[]
  /** First month of the newer spelling ("YYYY-MM"); undefined when nothing tells. */
  change?: string
  /** Months of the older project from the change on (they are booked with the newer spelling then). */
  overlap: string[]
  /** The older project's hours in those months. */
  overlapHc: Hc
}

/** Per project: the months ("YYYY-MM") with hours or booked hours, with their hours. */
export function projectActivity(data: AppData, projectId: string): Map<string, Hc> {
  const out = new Map<string, Hc>()
  const add = (date: string, hc: Hc) => {
    if (hc === 0) return
    const month = monthKeyOf(date)
    out.set(month, (out.get(month) ?? 0) + hc)
  }
  for (const year of Object.values(data.days))
    for (const entry of Object.values(year))
      for (const a of entry.allocations) if (a.projectId === projectId) add(entry.date, a.hc)
  for (const [date, list] of Object.entries(data.weekAllocations))
    for (const a of list) if (a.projectId === projectId) add(date, a.hc)
  // Booked months count even when their hours were changed later (the booking says SAP had it then).
  const booked = new Map<string, Hc>()
  for (const r of data.bookings.records)
    for (const i of r.items)
      if (i.projectId === projectId)
        booked.set(monthKeyOf(i.date), (booked.get(monthKeyOf(i.date)) ?? 0) + i.hc)
  for (const [month, hc] of booked) if (hc > 0 && !out.has(month)) out.set(month, 0)
  return out
}

const sortedMonths = (months: ReadonlyMap<string, Hc>): string[] => [...months.keys()].sort()

export function mergedSpellings(
  older: Pick<Project, 'code' | 'spellings'>,
  newer: Pick<Project, 'code' | 'spellings'>,
  olderMonths: ReadonlyMap<string, Hc>,
  newerMonths: ReadonlyMap<string, Hc>
): MergedSpellings {
  const olderList = spellingsOf(older)
  const newerList = spellingsOf(newer)
  const o = sortedMonths(olderMonths)
  const n = sortedMonths(newerMonths)
  const change = n.length > 0 ? n[0] : o.length > 0 ? shiftMonthKey(o[o.length - 1], 1) : undefined
  if (change === undefined) return { spellings: newerList, overlap: [], overlapHc: 0 }
  const spellings = tidySpellings([
    ...olderList.filter((s) => (s.from ?? '') < change),
    { code: spellingIn(newerList, change), from: change },
    ...newerList.filter((s) => s.from !== undefined && s.from > change)
  ])
  // The last one is the receiver of the merged project (`newer.code`).
  spellings[spellings.length - 1] = { ...spellings[spellings.length - 1], code: newer.code.trim() }
  const result = tidySpellings(spellings)
  // The older project's months that get another spelling than it had (from the change on).
  const overlap = o.filter(
    (m) => m >= change && !sameSpelling(spellingIn(result, m), spellingIn(olderList, m))
  )
  const overlapHc = overlap.reduce((sum, m) => sum + (olderMonths.get(m) ?? 0), 0)
  return { spellings: result, change, overlap, overlapHc }
}
