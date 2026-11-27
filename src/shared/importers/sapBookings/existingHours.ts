import { eachDay } from '../../calendar/dates'
import { targetKey } from '../../projects/targets'
import { getDayEntry, weekAllocationsInRange } from '../../rules/context'
import type { AppData, Hc, IsoDate } from '../../types'
import type { SapExistingRow } from './types'

/**
 * Hours on projects in the period, per target and week part: day hours of
 * every day in the range, and the week-level hours of the parts starting in
 * it. For a month these are exactly its days and its week parts (the other
 * month's part of a split week is not touched); for a week its seven days
 * and its one or two parts.
 */
export function existingRows(
  data: AppData,
  range: { from: IsoDate; to: IsoDate },
  segments: readonly { dates: IsoDate[]; range: { from: IsoDate } }[]
): SapExistingRow[] {
  const per = new Map<string, Hc[]>()
  const add = (key: string, index: number, hc: Hc) => {
    if (hc === 0 || index < 0) return
    let list = per.get(key)
    if (!list) per.set(key, (list = segments.map(() => 0)))
    list[index] += hc
  }
  for (const date of eachDay(range)) {
    const index = segments.findIndex((s) => s.dates.includes(date))
    for (const a of getDayEntry(data, date)?.allocations ?? []) add(targetKey(a), index, a.hc)
  }
  for (const { date, allocations } of weekAllocationsInRange(data, range.from, range.to)) {
    const index = segments.findIndex((s) => s.range.from === date)
    for (const a of allocations) add(targetKey(a), index, a.hc)
  }
  return [...per.entries()]
    .map(([key, perSegmentHc]) => ({
      key,
      perSegmentHc,
      totalHc: perSegmentHc.reduce((s, v) => s + v, 0)
    }))
    .filter((r) => r.totalHc !== 0)
}
