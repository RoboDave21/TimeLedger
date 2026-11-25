/**
 * The kinds of a day the owner works with - Office, Home office, Business
 * trip, Passive travel time, Training, Vacation, Flextime off, Short-time
 * work, Doctor's visit, Sick - plus "Other absence" for old data. One place for their names (dictionary keys `days.<kind>`) and their
 * fixed badge tones, so no component spells them out on its own (mapping
 * documented in docs/DESIGN.md). Like all timesheet logic, functions that
 * return text take the language as their first parameter.
 */
import type { AbsenceByKind } from '@shared/rules'
import type { AbsenceType, DayEntry, IntervalKind, Language } from '@shared/types'
import { translate } from '@renderer/i18n'

export type DayKind =
  | 'office'
  | 'homeoffice'
  | 'businessTrip'
  | 'passiveTravel'
  | 'training'
  | 'vacation'
  | 'flextime'
  | 'shortTime'
  | 'doctor'
  | 'sick'
  | 'other'

/** Badge tones used for the kinds (a subset of the ui `Tone`). */
export type DayKindTone = 'neutral' | 'info' | 'flextime'

/** "Office", "Home office", "Vacation", ... ("Büro", "Homeoffice", "Urlaub", ...). */
export function dayKindLabel(lang: Language, kind: DayKind): string {
  return translate(lang, `days.${kind}`)
}

/** One fixed tone per kind, the same in badges, the day panel and the month panel. */
export const DAY_KIND_TONES: Record<DayKind, DayKindTone> = {
  office: 'neutral',
  homeoffice: 'neutral',
  businessTrip: 'neutral',
  passiveTravel: 'neutral',
  training: 'neutral',
  vacation: 'info',
  flextime: 'flextime',
  // Short-time work costs flextime like a flextime day off.
  shortTime: 'flextime',
  doctor: 'neutral',
  sick: 'neutral',
  other: 'neutral'
}

/** Kind of a clock interval. */
export const INTERVAL_KIND: Record<IntervalKind, DayKind> = {
  office: 'office',
  homeoffice: 'homeoffice',
  businessTrip: 'businessTrip',
  passiveTravel: 'passiveTravel',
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

/** Work first, then the kinds of time away (part of a day as vacation or sick leave). */
const INTERVAL_KIND_ORDER = [
  'office',
  'homeoffice',
  'businessTrip',
  'passiveTravel',
  'training',
  'paidAbsence',
  'flextime',
  'vacation',
  'sick'
] as const

/** Interval kinds offered in the day panel, in this order (a line between work and time away). */
export function intervalKindOptions(
  lang: Language
): { value: IntervalKind; label: string; separatorBefore?: boolean }[] {
  return INTERVAL_KIND_ORDER.map((value) => ({
    value,
    label: dayKindLabel(lang, INTERVAL_KIND[value]),
    ...(value === 'paidAbsence' ? { separatorBefore: true } : {})
  }))
}

/** Absences that can be newly chosen ("Other absence" only stays when already set). */
export const CHOOSABLE_ABSENCES: readonly AbsenceType[] = ['vacation', 'sick', 'flextime']

/** Rare whole-day choices behind "More" in the day panel: a whole day of training, short-time work. */
export const MORE_DAY_CHOICES: readonly AbsenceType[] = ['training', 'shortTime']

/** Order of the badges of a day. */
const BADGE_ORDER: readonly DayKind[] = [
  'homeoffice',
  'businessTrip',
  'passiveTravel',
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
 * business trip, passive travel and training intervals, the absence (a whole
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

/** The kinds the day menu offers for all work intervals of a day, in this order. */
export const SWITCHABLE_WORK_KINDS = ['office', 'homeoffice', 'businessTrip', 'training'] as const
export type SwitchableWorkKind = (typeof SWITCHABLE_WORK_KINDS)[number]

/**
 * Intervals the day menu switches: office, home office, business trip,
 * training. Passive travel time stays as it is (it says how the owner
 * travelled, not where he worked).
 */
export function isWorkInterval(kind: IntervalKind): boolean {
  return (SWITCHABLE_WORK_KINDS as readonly IntervalKind[]).includes(kind)
}

/**
 * The kind of a day's work intervals for the context menu check mark: that
 * kind when all work intervals have it, else null.
 */
export function workKindOf(entry: DayEntry | undefined): SwitchableWorkKind | null {
  const work = (entry?.intervals ?? []).filter((iv) => isWorkInterval(iv.kind))
  if (work.length === 0) return null
  const first = work[0].kind as SwitchableWorkKind
  return work.every((iv) => iv.kind === first) ? first : null
}
