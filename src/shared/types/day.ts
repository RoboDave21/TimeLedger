import type { ClockMinutes, Hc, IsoDate, Minutes } from './units'

/**
 * What a clocked interval counts as.
 *  - office / homeoffice: normal work, subject to frame time and break rules
 *  - businessTrip / passiveTravel / training: work on a business trip, passive
 *    travel time (on the train, as a passenger) and training. They count exactly
 *    like office (credited, frame time and break rule apply, assignable); their
 *    own kind only shows where the time was spent (SAP labels these stampings
 *    "Dienstreise", "Passive RZ", "Seminar/Ku").
 *  - paidAbsence: paid non-work time inside the day (e.g. doctor's visit); counts as credited time
 *  - flextime: partial-day time off in lieu; does NOT count as credited time
 *  - vacation: part of a day as vacation ("12:00-16:15 Urlaub"); credited like a
 *    partial vacation absence (fills the target, consumes vacation), not worked time
 *  - sick: part of a day as sick leave; credited like a partial sick absence, not worked time
 * See docs/features/time-rules.md.
 */
export type IntervalKind =
  | 'office'
  | 'homeoffice'
  | 'businessTrip'
  | 'passiveTravel'
  | 'training'
  | 'paidAbsence'
  | 'flextime'
  | 'vacation'
  | 'sick'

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
 * Whole-day absence types (the day's answer to "What was this day?").
 *  - vacation: consumes vacation entitlement; flextime neutral
 *  - sick / otherPaid: flextime neutral, consumes nothing
 *  - flextime: day off in lieu; flextime balance decreases by the day's target
 *  - shortTime: short-time work ("Kurzarbeit"); counts like a flextime day off:
 *    nothing credited, the flextime balance decreases by the day's target
 *  - training: a whole day of training ("Schulung"). Not an absence for the
 *    figures: the covered hours count as worked (Worked = target, flextime
 *    neutral) and can be assigned to projects. Stored here because it is a
 *    whole-day choice like the others (same switching, same "several days").
 * Public holidays are NOT stored here - they come from the holiday calendar.
 */
export type AbsenceType = 'vacation' | 'sick' | 'flextime' | 'otherPaid' | 'shortTime' | 'training'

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
 * A time rule that can take minutes from a day: work before the frame start,
 * work after the frame end, the break deduction.
 */
export type ManualCreditRule = 'frameStart' | 'frameEnd' | 'break'

/**
 * How much of what a rule took the owner credits by hand ("Credit anyway"):
 * 'all' = everything that rule takes that day (follows later clock edits), or
 * a number of whole minutes ("Other value…": 20 of the 30 min). Never more
 * than the rule takes: the day computation caps it.
 */
export type ManualCreditAmount = 'all' | Minutes

/**
 * Time credited by hand per rule, set by the owner in the day panel or the
 * month's list of uncredited time. Separate from workedOverrideHc (the time
 * system's value): a taken-over value wins, and taking SAP's value removes
 * this. See docs/features/time-rules.md ("Credited by you").
 */
export type ManualCredit = Partial<Record<ManualCreditRule, ManualCreditAmount>>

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
  /**
   * SAP's core-time violation of this day in hours, kept with a value taken
   * from the SAP time statement when it explains why SAP credited less (the
   * reason cannot be found from the rules alone). Only stored together with
   * workedOverrideHc.
   */
  workedOverrideCoreTimeHc?: Hc
  /**
   * Minutes the rules took that the owner credits anyway ("Credited by you").
   * Ignored while workedOverrideHc is set.
   */
  manualCredit?: ManualCredit
  /** Free comment for the day ("Bemerkung"). */
  note?: string
  allocations: Allocation[]
}

/** All day entries of one calendar year, keyed by date. Stored as days-<year>.json. */
export type YearDays = Record<IsoDate, DayEntry>
