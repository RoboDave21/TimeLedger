/**
 * Swapping the project of a week row ("Change project"): the hours of one
 * target in a week segment - the segment's own days (this month's part of a
 * split week) and its week-level hours - move to another target, cell by
 * cell, notes included. The other month's days of a split week stay (like
 * "Clear row": that month may already be booked). When the new target already
 * has hours in a cell, both are added up and both notes are kept (joined on a
 * new line). Booking records are never touched: what was booked for the old
 * target then shows as "changed after booking" and the new target's hours as
 * not booked yet - the same as clearing the row and typing the hours in again.
 */
import { bookedHc, type BookedIndex } from '../booking/booked'
import { addDays } from '../calendar/dates'
import type { WeekSegment } from '../calendar/monthSegments'
import { getDayEntry, getWeekAllocations } from '../rules/context'
import type { Allocation, AppData, Hc, IsoDate } from '../types'
import { splitTargetKey, subPositionPart, targetKey } from './targets'

/** Both notes of two merged cells: one when they are equal or one is empty, else on two lines. */
export function joinNotes(first?: string, second?: string): string | undefined {
  const a = first?.trim()
  const b = second?.trim()
  if (!a) return b || undefined
  if (!b || a === b) return a
  return `${a}\n${b}`
}

const sumHc = (rows: readonly Allocation[]): Hc => rows.reduce((s, a) => s + a.hc, 0)
const notesOf = (rows: readonly Allocation[]): string | undefined =>
  rows.reduce<string | undefined>((n, a) => joinNotes(n, a.note), undefined)

/**
 * One cell list (a day's allocations or a segment's week-level rows) with the
 * rows of `from` moved to `to`: added to `to`'s row if there is one (at its
 * place, its note first), else at `from`'s place. Same array when `from` has
 * no row (or both keys are equal).
 */
export function swapInList(list: readonly Allocation[], from: string, to: string): Allocation[] {
  const isFrom = (a: Allocation): boolean => targetKey(a) === from
  const isTo = (a: Allocation): boolean => targetKey(a) === to
  const fromRows = list.filter(isFrom)
  if (from === to || fromRows.length === 0) return list as Allocation[]
  const toRows = list.filter(isTo)
  const hc = sumHc(toRows) + sumHc(fromRows)
  const note = joinNotes(notesOf(toRows), notesOf(fromRows))
  const ref = splitTargetKey(to)
  const row: Allocation = { projectId: ref.projectId, ...subPositionPart(ref), hc }
  if (note) row.note = note
  const at = toRows.length > 0 ? list.findIndex(isTo) : list.findIndex(isFrom)
  const out: Allocation[] = []
  list.forEach((a, i) => {
    if (i === at) {
      if (hc > 0) out.push(row)
    } else if (!isFrom(a) && !isTo(a)) out.push(a)
  })
  return out
}

/** What a swap of one week row would move (for the picker's footer and the booked question). */
export interface RowSwapPlan {
  /** This segment's days on which the old target has hours (they move). */
  dates: IsoDate[]
  /** Day hours that move. */
  dayHc: Hc
  /** Week-level hours that move (the Whole week cell). */
  weekHc: Hc
  /** dayHc + weekHc */
  movedHc: Hc
  /** A moved cell has a note (it goes with the hours). */
  hasNotes: boolean
  /** Hours the old target has booked in SAP in the moved cells. */
  bookedHc: Hc
  /** Hours the new target already has in the segment (days + week-level); the moved ones are added. */
  targetHc: Hc
  /** Days of the neighbouring month (split week) on which the old target keeps its hours. */
  staysOn: IsoDate[]
}

const hcOf = (rows: readonly Allocation[] | undefined, key: string): Hc =>
  sumHc((rows ?? []).filter((a) => targetKey(a) === key))
const hasNote = (rows: readonly Allocation[] | undefined, key: string): boolean =>
  (rows ?? []).some((a) => targetKey(a) === key && !!a.note?.trim())

/** The plan of swapping `from` to `to` in a week segment (`to` may be unknown yet: targetHc 0). */
export function planRowSwap(
  data: AppData,
  segment: WeekSegment,
  from: string,
  to: string | null,
  booked: BookedIndex
): RowSwapPlan {
  const start = segment.range.from
  const plan: RowSwapPlan = {
    dates: [],
    dayHc: 0,
    weekHc: 0,
    movedHc: 0,
    hasNotes: false,
    bookedHc: 0,
    targetHc: 0,
    staysOn: []
  }
  for (const date of segment.dates) {
    const rows = getDayEntry(data, date)?.allocations
    const hc = hcOf(rows, from)
    if (to) plan.targetHc += hcOf(rows, to)
    if (hc <= 0) continue
    plan.dates.push(date)
    plan.dayHc += hc
    plan.hasNotes ||= hasNote(rows, from)
    plan.bookedHc += bookedHc(booked, date, from)
  }
  const week = getWeekAllocations(data, start)
  plan.weekHc = hcOf(week, from)
  if (to) plan.targetHc += hcOf(week, to)
  if (plan.weekHc > 0) {
    plan.hasNotes ||= hasNote(week, from)
    plan.bookedHc += bookedHc(booked, start, from, 'week')
  }
  plan.movedHc = plan.dayHc + plan.weekHc
  for (let i = 0; i < 7; i++) {
    const date = addDays(segment.monday, i)
    if (segment.dates.includes(date)) continue
    if (hcOf(getDayEntry(data, date)?.allocations, from) > 0) plan.staysOn.push(date)
  }
  return plan
}
