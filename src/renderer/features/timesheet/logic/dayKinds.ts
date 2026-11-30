/**
 * The kinds of a day the owner works with - Office, Home office, Business
 * trip, Vacation, Flextime off, Short-time work, Doctor's visit, Sick - plus
 * Training and "Other absence", which old data and imports have but are no
 * longer chosen newly. Passive travel time (an interval
 * kind from GFOS / SAP imports, kept in the data for the SAP check) is shown
 * as a business trip and never offered as a choice. One place
 * for their names (dictionary keys `days.<kind>`), so no component spells
 * them out on its own; their colours are in logic/kindTones.ts. Like all
 * timesheet logic, functions that return text take the language as their
 * first parameter.
 */
import type { AbsenceByKind } from '@shared/rules'
import type { AbsenceType, DayEntry, IntervalKind, Language } from '@shared/types'
import { translate } from '@renderer/i18n'

export type DayKind =
  | 'office'
  | 'homeoffice'
  | 'businessTrip'
  | 'training'
  | 'vacation'
  | 'flextime'
  | 'shortTime'
  | 'doctor'
  | 'sick'
  | 'other'

/** "Office", "Home office", "Vacation", ... ("Büro", "Homeoffice", "Urlaub", ...). */
export function dayKindLabel(lang: Language, kind: DayKind): string {
  return translate(lang, `days.${kind}`)
}

/** Kind of a clock interval (passive travel time is shown as a business trip). */
export const INTERVAL_KIND: Record<IntervalKind, DayKind> = {
  office: 'office',
  homeoffice: 'homeoffice',
  businessTrip: 'businessTrip',
  passiveTravel: 'businessTrip',
  training: 'training',
  paidAbsence: 'doctor',
  flextime: 'flextime',
  vacation: 'vacation',
  sick: 'sick'
}

/** Kind of a whole-day (or partial) absence. */
export const ABSENCE_KIND: Record<AbsenceType, DayKind> = {
  vacation: 'vacation',
  sick: 'sick',
  flextime: 'flextime',
  otherPaid: 'other',
  shortTime: 'shortTime',
  training: 'training'
}

/** "Vacation", "Sick", "Flextime off", "Short-time work", "Training", "Other absence". */
export function absenceLabel(lang: Language, type: AbsenceType): string {
  return dayKindLabel(lang, ABSENCE_KIND[type])
}

/**
 * The places of work first, then the kinds of time away (part of a day as
 * flextime off, vacation, doctor's visit or sick leave). Training is no longer
 * offered (owner, 2026-11-30): an interval that has it (old data, imports)
 * still shows it as its value. Passive travel time is not offered (see
 * shownIntervalKind).
 */
const WORK_KIND_ORDER = ['office', 'homeoffice', 'businessTrip'] as const
const AWAY_KIND_ORDER = ['flextime', 'vacation', 'paidAbsence', 'sick'] as const

/**
 * Interval kinds offered in the day panel, in this order (a line between work
 * and time away). `current` is the interval's kind: training is listed (after
 * the places of work) only when it is the current one, so it shows but is
 * never newly picked.
 */
export function intervalKindOptions(
  lang: Language,
  current?: IntervalKind
): { value: IntervalKind; label: string; separatorBefore?: boolean }[] {
  const work: IntervalKind[] = [
    ...WORK_KIND_ORDER,
    ...(current === 'training' ? ['training' as const] : [])
  ]
  return [...work, ...AWAY_KIND_ORDER].map((value) => ({
    value,
    label: dayKindLabel(lang, INTERVAL_KIND[value]),
    ...(value === AWAY_KIND_ORDER[0] ? { separatorBefore: true } : {})
  }))
}

/**
 * The kind the day panel's drop-down shows for an interval: passive travel
 * time shows as "Business trip" (the stored kind stays until another is picked).
 */
export function shownIntervalKind(kind: IntervalKind): IntervalKind {
  return kind === 'passiveTravel' ? 'businessTrip' : kind
}

/** Absences that can be newly chosen ("Other absence" only stays when already set). */
export const CHOOSABLE_ABSENCES: readonly AbsenceType[] = ['vacation', 'sick', 'flextime']

/**
 * Rare whole-day choices behind "More" in the day panel: short-time work. A
 * whole day of training is no longer offered (owner, 2026-11-30); a day that
 * has one (old data, imports) still lists it there, so "More" shows its name.
 */
export function moreDayChoices(current: AbsenceType | 'worked'): AbsenceType[] {
  return current === 'training' ? ['training', 'shortTime'] : ['shortTime']
}

/** Order of the badges of a day. */
const BADGE_ORDER: readonly DayKind[] = [
  'homeoffice',
  'businessTrip',
  'training',
  'vacation',
  'sick',
  'flextime',
  'shortTime',
  'doctor',
  'other'
]

/**
 * Badges of a day: every kind that is not plain office work - home office,
 * business trip (passive travel too) and training intervals, the absence (a whole
 * day of training too), flextime, doctor's, vacation and sick intervals. A
 * plain office day (or a day without data) has none.
 */
export function dayBadges(entry: DayEntry | undefined): DayKind[] {
  if (!entry) return []
  const kinds = new Set<DayKind>()
  for (const iv of entry.intervals) kinds.add(INTERVAL_KIND[iv.kind])
  if (entry.absence) kinds.add(ABSENCE_KIND[entry.absence.type])
  return BADGE_ORDER.filter((k) => kinds.has(k))
}

/** Absence hours per kind as labelled lines ("Short-time work", "Other" only when present), for tooltips. */
export function absenceLines(
  lang: Language,
  a: AbsenceByKind
): { kind: DayKind; label: string; hc: number }[] {
  const line = (kind: DayKind, hc: number) => ({ kind, label: dayKindLabel(lang, kind), hc })
  const lines = [
    line('vacation', a.vacation),
    line('doctor', a.doctor),
    line('flextime', a.flextimeOff),
    line('sick', a.sick)
  ]
  if (a.shortTime > 0) lines.push(line('shortTime', a.shortTime))
  if (a.other > 0)
    lines.push({ kind: 'other', label: translate(lang, 'days.otherShort'), hc: a.other })
  return lines
}

/** The kinds of work intervals the day menu knows (its check mark), in this order. */
export const SWITCHABLE_WORK_KINDS = ['office', 'homeoffice', 'businessTrip', 'training'] as const
export type SwitchableWorkKind = (typeof SWITCHABLE_WORK_KINDS)[number]

/** The kinds the day menu offers for all work intervals of a day (training no longer, 2026-11-30). */
export const OFFERED_WORK_KINDS: readonly SwitchableWorkKind[] = [
  'office',
  'homeoffice',
  'businessTrip'
]

/**
 * Intervals the day menu switches: office, home office, business trip,
 * training - and passive travel time, which shows as a business trip.
 */
export function isWorkInterval(kind: IntervalKind): boolean {
  return (
    kind === 'passiveTravel' || (SWITCHABLE_WORK_KINDS as readonly IntervalKind[]).includes(kind)
  )
}

/**
 * The kind of a day's work intervals for the context menu check mark: that
 * kind when all work intervals have it, else null.
 */
export function workKindOf(entry: DayEntry | undefined): SwitchableWorkKind | null {
  const work = (entry?.intervals ?? []).filter((iv) => isWorkInterval(iv.kind))
  if (work.length === 0) return null
  const kinds = work.map((iv) => shownIntervalKind(iv.kind) as SwitchableWorkKind)
  return kinds.every((k) => k === kinds[0]) ? kinds[0] : null
}
