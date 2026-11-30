/**
 * The colour of each kind of a day. An absence's colour says which account
 * pays it - leaf green the vacation account, violet the flextime account, olive
 * short-time work, rosé "health, no account" (sick, doctor's visit); old
 * "other absence" is neutral. Places of work are quiet except travel: office
 * and training the neutral badge, home office a quiet pale blue, a business
 * trip (also passive travel) apricot. One tone per kind, the same in badges,
 * the tinted column of a whole day off, the day panel, the month panel and the
 * day menu (tokens `--color-kind-<tone>-*`; mapping in docs/DESIGN.md "Kinds
 * of a day"). Also: which days count as a whole day off (their column is
 * tinted; never home office or a trip) and the tone of a collapsed week that
 * is all off.
 */
import type { DayComputed } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import { ABSENCE_KIND, type DayKind } from './dayKinds'
import type { OffKind } from './weekSummary'

export type DayKindTone =
  | 'work'
  | 'homeoffice'
  | 'businessTrip'
  | 'vacation'
  | 'flextime'
  | 'shortTime'
  | 'health'
  | 'other'

/** One fixed tone per kind. */
export const DAY_KIND_TONES: Record<DayKind, DayKindTone> = {
  office: 'work',
  homeoffice: 'homeoffice',
  businessTrip: 'businessTrip',
  training: 'work',
  vacation: 'vacation',
  flextime: 'flextime',
  // Its own olive: it used to share the flextime violet and could not be told apart.
  shortTime: 'shortTime',
  doctor: 'health',
  sick: 'health',
  other: 'other'
}

/**
 * The colour mark of a kind before its name in selects and menus: a dot in
 * the kind's colour (`dot`), and for the places of work, whose colours are
 * pale on purpose, also an edge (`dotEdge`) - drawn like the legend swatches
 * of Insights' "The year in days": office (and training) white with the
 * worked edge, home office pale blue, a business trip apricot.
 */
export interface KindMark {
  dot: string
  dotEdge?: string
}

const OFFICE_MARK: KindMark = {
  dot: 'var(--color-kind-worked-mark)',
  dotEdge: 'var(--color-kind-worked-edge)'
}

const WORK_MARKS: Partial<Record<DayKind, KindMark>> = {
  office: OFFICE_MARK,
  training: OFFICE_MARK,
  homeoffice: {
    dot: 'var(--color-kind-homeoffice-dot)',
    dotEdge: 'var(--color-kind-homeoffice-edge)'
  },
  businessTrip: {
    dot: 'var(--color-kind-businessTrip-mark)',
    dotEdge: 'var(--color-kind-businessTrip-dot)'
  }
}

/** The mark of a kind: { dot: "var(--color-kind-vacation-dot)" }, or fill and edge for a place of work. */
export function kindMark(kind: DayKind): KindMark {
  return WORK_MARKS[kind] ?? { dot: `var(--color-kind-${DAY_KIND_TONES[kind]}-dot)` }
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
