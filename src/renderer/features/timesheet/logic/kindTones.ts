/**
 * The colour of each kind of a day: it says which account pays the day -
 * blue the vacation account, violet the flextime account (flextime off and
 * short-time work), rosé "health, no account" (sick, doctor's visit). Kinds of
 * work stay quiet; old "other absence" is neutral. One tone per kind, the
 * same in badges, the tinted column of a whole day off, the day panel, the
 * month panel and the day menu (tokens `--color-kind-<tone>-*`; mapping in
 * docs/DESIGN.md "Kinds of a day"). Also: which days count as a whole day off
 * (their column is tinted) and the tone of a collapsed week that is all off.
 */
import type { DayComputed } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import { ABSENCE_KIND, type DayKind } from './dayKinds'
import type { OffKind } from './weekSummary'

export type DayKindTone = 'work' | 'vacation' | 'flextime' | 'health' | 'other'

/** One fixed tone per kind. */
export const DAY_KIND_TONES: Record<DayKind, DayKindTone> = {
  office: 'work',
  homeoffice: 'work',
  businessTrip: 'work',
  passiveTravel: 'work',
  training: 'work',
  vacation: 'vacation',
  flextime: 'flextime',
  // Short-time work costs flextime like a flextime day off.
  shortTime: 'flextime',
  doctor: 'health',
  sick: 'health',
  other: 'other'
}

/** Tones of time away: they get a colour dot (kinds of work get none). */
export function hasKindDot(kind: DayKind): boolean {
  return DAY_KIND_TONES[kind] !== 'work'
}

/** "var(--color-kind-vacation-dot)" for a menu dot, or undefined for a kind of work. */
export function kindDotColor(kind: DayKind): string | undefined {
  return hasKindDot(kind) ? `var(--color-kind-${DAY_KIND_TONES[kind]}-dot)` : undefined
}

/**
 * The kind of a whole day off (vacation, sick, flextime off, short-time work,
 * other absence) on a working day without worked hours, else null. A whole
 * day of training is work (its hours stay); weekends and public holidays keep
 * their own grey (no account pays them); old data with a whole-day absence
 * and worked hours shows its hours.
 */
export function wholeDayOffKind(day: DayComputed, entry: DayEntry | undefined): DayKind | null {
  const absence = entry?.absence
  if (!absence || absence.hc !== undefined || absence.type === 'training') return null
  if (day.workOnlyHc > 0 || day.isWeekend || day.holiday) return null
  return ABSENCE_KIND[absence.type]
}

/** Tone of what covers a day off in a collapsed week: a kind's tone, or the holiday grey. */
export function offKindTone(kind: OffKind): DayKindTone | 'holiday' {
  return kind === 'holiday' ? 'holiday' : DAY_KIND_TONES[kind]
}
