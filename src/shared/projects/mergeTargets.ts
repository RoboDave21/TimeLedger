import type { Allocation, BookingRecord, BookedItem, SubPosition } from '../types'
import { joinNotes } from './rowSwap'
import { normalizeEnding, targetKey, type TargetRef } from './targets'

/**
 * The pieces of merging one project into another (mergeProjects.ts): its
 * sub-positions join the kept project's by ending (like the format-2
 * conversion, convert.ts), and every row that points to it is rewritten to
 * the kept project; rows that then meet on one target are added up.
 */

/** Old target -> new target (undefined: the row stays as it is). */
export type Retarget = (ref: TargetRef) => TargetRef | undefined

/**
 * The kept project's sub-positions with the other's joined: one per ending
 * (the kept one's wins, keeping its id and name); an ending only the other
 * has is added with its id (a new one only if that id is taken). `subIds`
 * maps the other's sub-position ids to the kept project's.
 */
export function joinSubPositions(
  kept: readonly SubPosition[],
  other: readonly SubPosition[]
): { subs: SubPosition[]; subIds: Map<string, string> } {
  const subs = [...kept]
  const subIds = new Map<string, string>()
  for (const s of other) {
    const same = subs.find((k) => normalizeEnding(k.ending) === normalizeEnding(s.ending))
    if (same) {
      subIds.set(s.id, same.id)
      continue
    }
    let id = s.id
    while (subs.some((k) => k.id === id)) id = `${id}-m`
    subs.push({ ...s, id })
    subIds.set(s.id, id)
  }
  return { subs, subIds }
}

/** The retarget of a merge: rows of `otherId` go to `keptId` (sub-positions through `subIds`). */
export function mergeRetarget(
  otherId: string,
  keptId: string,
  subIds: ReadonlyMap<string, string>
): Retarget {
  return (ref) => {
    if (ref.projectId !== otherId) return undefined
    const sub = ref.subPositionId ? (subIds.get(ref.subPositionId) ?? ref.subPositionId) : undefined
    return sub ? { projectId: keptId, subPositionId: sub } : { projectId: keptId }
  }
}

/** A ref rewritten (its sub-position field dropped when the new target has none). */
function moved<T extends TargetRef>(x: T, to: TargetRef): T {
  const next = { ...x, projectId: to.projectId }
  if (to.subPositionId) next.subPositionId = to.subPositionId
  else delete next.subPositionId
  return next
}

/**
 * One cell list (a day's allocations or a segment's week-level rows)
 * rewritten; two rows on one target become one at the first one's place
 * (hours added, both notes kept). Same array when nothing moves.
 */
export function retargetAllocations(list: Allocation[], retarget: Retarget): Allocation[] {
  if (!list.some((a) => retarget(a))) return list
  const out: Allocation[] = []
  const at = new Map<string, number>()
  for (const a of list) {
    const to = retarget(a)
    const row = to ? moved(a, to) : a
    const i = at.get(targetKey(row))
    if (i === undefined) {
      at.set(targetKey(row), out.length)
      out.push(row)
      continue
    }
    const merged: Allocation = { ...out[i], hc: out[i].hc + row.hc }
    const note = joinNotes(out[i].note, row.note)
    if (note) merged.note = note
    else delete merged.note
    out[i] = merged
  }
  return out
}

const itemKey = (i: BookedItem): string => `${i.date}|${targetKey(i)}|${i.scope ?? 'day'}`

/**
 * A booking record rewritten: its items (what counts as booked) are added up
 * per date, target and scope; its lines (the snapshot of what was copied to
 * SAP, with the receiver and name of then) only change their project. Same
 * object when nothing moves.
 */
export function retargetRecord(record: BookingRecord, retarget: Retarget): BookingRecord {
  const hit = (x: TargetRef): boolean => retarget(x) !== undefined
  if (!record.items.some(hit) && !record.lines.some(hit)) return record
  const items: BookedItem[] = []
  const at = new Map<string, number>()
  for (const item of record.items) {
    const to = retarget(item)
    const row = to ? moved(item, to) : item
    const i = at.get(itemKey(row))
    if (i === undefined) {
      at.set(itemKey(row), items.length)
      items.push(row)
    } else items[i] = { ...items[i], hc: items[i].hc + row.hc }
  }
  const lines = record.lines.map((l) => {
    const to = retarget(l)
    return to ? moved(l, to) : l
  })
  return { ...record, items, lines }
}
