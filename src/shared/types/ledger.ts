import type { DateRange, Hc, IsoDate } from './units'

/** A public or company holiday. Target hours are 0 on these days. */
/** Stable ids of the built-in Austrian holidays (the UI translates them). */
export type HolidayKey =
  | 'newYear'
  | 'epiphany'
  | 'easterMonday'
  | 'labourDay'
  | 'ascension'
  | 'whitMonday'
  | 'corpusChristi'
  | 'assumption'
  | 'nationalDay'
  | 'allSaints'
  | 'immaculateConception'
  | 'christmasEve'
  | 'christmas'
  | 'stStephen'
  | 'newYearsEve'

export interface Holiday {
  date: IsoDate
  name: string
  /**
   * Set on holidays generated from the built-in calendar (optional, older data
   * has none). The UI shows the translated name while `name` is unchanged.
   */
  key?: HolidayKey
}

/**
 * Stored as holidays.json. Holidays are kept as an explicit, editable list per
 * year (key "2026"). A year is generated from the built-in Austrian calendar
 * the first time it is needed.
 */
export type HolidaysDoc = Record<string, Holiday[]>

/**
 * Manual correction of a balance, e.g. a flextime payout ("Umbuchung GLZ-Saldo")
 * or a correction made by HR.
 */
export interface Adjustment {
  id: string
  date: IsoDate
  /** Positive adds to the balance, negative subtracts. */
  hc: Hc
  note: string
}

/** Stored as adjustments.json. */
export interface AdjustmentsDoc {
  flextime: Adjustment[]
  vacation: Adjustment[]
}

/**
 * Hours of one project on one day that were booked in SAP. Week-level hours
 * (see WeekAllocationsDoc) are dated on their segment start and carry
 * `scope: 'week'`, so they are tracked apart from a day allocation of the same
 * project on the same date. Items without a scope are day allocations.
 */
export interface BookedItem {
  date: IsoDate
  projectId: string
  /** Set for hours of a sub-position (booked on the full receiver). */
  subPositionId?: string
  hc: Hc
  scope?: 'week'
}

/** One row of the SAP booking table, already formatted for display/copy. */
export interface BookingLine {
  projectId: string
  /** Set for a line of a sub-position; `receiver` is then the full receiver. */
  subPositionId?: string
  /** The project's name. */
  name: string
  /** The sub-position's name at the time (shown after the project name). */
  subPositionName?: string
  sendingCostCenter: string
  activityType: string
  receiver: string
  hc: Hc
  unit: string
  personnelNo: string
  text: string
  /**
   * Set when the project's receiver had two spellings in the period (AG /
   * MAG, see `Project.spellings`): this line holds only these days, another
   * line of the same target the rest.
   */
  spellingRange?: DateRange
}

/**
 * A booking the user marked as "entered in SAP". The sum of all records' items
 * for a (date, target) pair is what counts as already booked.
 */
export interface BookingRecord {
  id: string
  /** ISO timestamp when the booking was marked as done. */
  createdAt: string
  from: IsoDate
  to: IsoDate
  /** Human readable period, e.g. "Oktober 2026". */
  periodLabel: string
  /**
   * SAP document number(s) (Belegnummer) of this booking, to look it up in
   * SAP later: typed when marking as booked, or from the file names of the
   * SAP bookings import ("123456789, 123456790"). Optional; older records
   * have none.
   */
  documentNo?: string
  /**
   * Only on a correcting record (all items negative): the ids of the records
   * whose booked hours it lowers ("Accept the current values", or the SAP
   * bookings import replacing what was booked before). Taking those back
   * takes this one back too. Records written up to 0.5.0 have none; then
   * the timestamps decide (`correctionLinks` in @shared/booking).
   */
  corrects?: string[]
  /** Snapshot of the exported table. */
  lines: BookingLine[]
  /** Per-day detail used to compute what is still unbooked. */
  items: BookedItem[]
}

/** Stored as bookings.json. */
export interface BookingsDoc {
  records: BookingRecord[]
}
