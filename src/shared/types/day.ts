import type { ClockMinutes, Hc, IsoDate } from './units'

/**
 * What a clocked interval counts as.
 *  - office / homeoffice: normal work, subject to frame time and break rules
 *  - paidAbsence: paid non-work time inside the day (e.g. doctor's visit); counts as credited time
 *  - flextime: partial-day time off in lieu; does NOT count as credited time
 *  - vacation: part of a day as vacation ("12:00-16:15 Urlaub"); credited like a
 *    partial vacation absence (fills the target, consumes vacation), not worked time
 *  - sick: part of a day as sick leave; credited like a partial sick absence, not worked time
 * See docs/features/time-rules.md.
 */
export type IntervalKind =
  'office' | 'homeoffice' | 'paidAbsence' | 'flextime' | 'vacation' | 'sick'

/** One clock-in / clock-out pair ("Kommen" / "Gehen" in GFOS). */
export interface TimeInterval {
  start: ClockMinutes
  /** null while the interval is still open (clocked in, not yet out). */
  end: ClockMinutes | null
  kind: IntervalKind
  /** Free text from the time system, e.g. "Arztbesuch". */
  note?: string
}

/**
 * Whole-day absence types.
 *  - vacation: consumes vacation entitlement; flextime neutral
 *  - sick / otherPaid: flextime neutral, consumes nothing
 *  - flextime: day off in lieu; flextime balance decreases by the day's target
 * Public holidays are NOT stored here - they come from the holiday calendar.
 */
export type AbsenceType = 'vacation' | 'sick' | 'flextime' | 'otherPaid'

export interface Absence {
  type: AbsenceType
  /**
   * Hours covered by the absence. Omit for a full day (= the day's target hours).
   * Set for partial absences (e.g. half a vacation day) in combination with intervals.
   */
  hc?: Hc
}

/**
 * Hours of one day (or one week segment, see WeekAllocationsDoc) assigned to
 * one project - or to one of its sub-positions. A project + sub-position pair
 * is a "target" (see `targetKey` in @shared/projects); at most one row per
 * target.
 */
export interface Allocation {
  projectId: string
  /** Set when the hours belong to a sub-position of the project (Project.subPositions). */
  subPositionId?: string
  hc: Hc
  note?: string
}

/**
 * Who set a day's taken-over worked hours: the SAP time statement check's
 * "Take SAP value" or the import of the old Excel workbook.
 */
export type WorkedOverrideSource = 'sapStatement' | 'legacyExcel'

/**
 * Everything the user recorded for one calendar day.
 * Days without any data are simply absent from storage.
 */
export interface DayEntry {
  date: IsoDate
  intervals: TimeInterval[]
  absence?: Absence
  /**
   * Manual override of the rule-computed worked hours, used when the time system
   * credited something different (e.g. approved work outside the frame time).
   */
  workedOverrideHc?: Hc
  /**
   * Where workedOverrideHc came from, so the screens can name it. Only stored
   * together with workedOverrideHc; missing = not known (values stored before
   * this field existed).
   */
  workedOverrideSource?: WorkedOverrideSource
  /** Free comment for the day ("Bemerkung"). */
  note?: string
  allocations: Allocation[]
}

/** All day entries of one calendar year, keyed by date. Stored as days-<year>.json. */
export type YearDays = Record<IsoDate, DayEntry>
