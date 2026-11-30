import type { ClockMinutes, ClockRange, Hc, IsoDate, Minutes, PerWeekday } from './units'

/** Who is booking. Used for the SAP export. */
export interface Profile {
  firstName: string
  lastName: string
  /** SAP personnel number ("PersNr"). */
  personnelNo: string
  /** Own cost center = SAP sending cost center ("SendStelle"). */
  costCenter: string
  /** SAP activity type ("SLstArt"). Usually equal to the cost center. */
  activityType: string
}

/**
 * How the time system (GFOS) turns clock times into credited hours.
 * Derived from real statements, see docs/features/time-rules.md.
 */
export interface TimeRules {
  /** Work before this time is not credited. null = no limit. */
  frameStart: ClockMinutes | null
  /** Work after this time is not credited. null = no limit. */
  frameEnd: ClockMinutes | null
  /** Minimum unpaid break per weekday. 0 = no break rule on that weekday. */
  minBreakByWeekday: PerWeekday<Minutes>
  /** The break rule only applies to the part of the day worked beyond this duration. */
  breakAppliesAfter: Minutes
  /** Only gaps between intervals inside this window count as a taken break. */
  breakWindowStart: ClockMinutes
  breakWindowEnd: ClockMinutes
  /**
   * Core time windows per weekday, Monday first (empty = no core time that day).
   * Information only: a day whose clocked times leave part of a window open gets
   * a quiet hint; nothing is computed from it. Sorted, not overlapping.
   */
  coreTimeByWeekday: PerWeekday<ClockRange[]>
}

/**
 * One row of the monthly flextime payout: from `fromMonth` on (until the next
 * row's month) `hcPerMonth` is taken off the flextime balance at the end of
 * every month - like the "Umbuchung: GLZ-Saldo" on the SAP time statement.
 */
export interface FlextimePayout {
  /** First month the amount applies to, "YYYY-MM". */
  fromMonth: string
  /** Hours deducted at each month end (positive; 0 = the payout stops from this month). */
  hcPerMonth: Hc
}

export interface FlextimeSettings {
  /** Flextime ("GLZ") balance at the start of `startDate`, before that day is counted. */
  startBalanceHc: Hc
  /** Days before this date are ignored for the flextime balance. */
  startDate: IsoDate
  /** Monthly payout rows (empty = no payout). Differs per employee. */
  payouts: FlextimePayout[]
  /** Months ("YYYY-MM") whose month-end payout was not booked (paid out): no deduction then. */
  payoutSkips: string[]
}

/** A day of the year without the year: month 1-12, day 1-31 (29 Feb not allowed). */
export interface MonthDay {
  month: number
  day: number
}

export interface VacationSettings {
  /** Yearly entitlement in hours (e.g. 192.5 h = 19250), granted in full on `yearStart`. */
  entitlementHcPerYear: Hc
  /**
   * Hours carried over INTO the vacation year that starts in the given year,
   * keyed by that year ("2026"). With the default start (1 Jan) this is the
   * calendar year.
   */
  carryOverHcByYear: Record<string, Hc>
  /**
   * First day of the vacation year (default 1 January). Differs per employee,
   * usually the anniversary of the entry date. Never 29 February.
   */
  yearStart: MonthDay
}

/**
 * Columns of the booking table: the project name (shown, never copied), then
 * the seven columns of SAP's entry grid in SAP order (`SapColumn`).
 */
export type BookingColumn = 'name' | SapColumn

/** The columns of SAP's entry grid that "Copy for SAP" fills, in SAP order. */
export type SapColumn =
  'sendingCostCenter' | 'activityType' | 'receiver' | 'hours' | 'unit' | 'personnelNo' | 'text'

export interface BookingSettings {
  /**
   * Template for the SAP text column. Placeholders: {lastName} {firstName} {period}.
   * The project name is appended as " - <name>" for categories that request it.
   */
  textTemplate: string
  /** Language used for month names inside {period}. */
  periodLanguage: 'de' | 'en'
  decimalSeparator: ',' | '.'
  /**
   * SAP columns "Copy for SAP" fills, in SAP order. The copy always has all
   * seven SAP columns; one that is not listed stays an empty cell, so the
   * paste lines up with SAP's grid. Never "name" (see `normalizeCopyColumns`).
   */
  copyColumns: SapColumn[]
  includeHeaderRow: boolean
}

/** One of the user's default sub-positions (name + number ending). */
export interface SubPositionTemplate {
  id: string
  name: string
  /** ".3.00.07" */
  ending: string
}

/**
 * A kind of project that is booked on sub-positions ("AF projects"): which
 * receivers belong to it and the sub-positions every new such project gets.
 */
export interface SubPositionKind {
  id: string
  /**
   * Receiver beginnings, upper case ("AF", "MAF"). A receiver belongs to the
   * kind when it starts with one of them (case ignored); when beginnings of
   * several kinds fit, the longest wins. Each beginning is in one kind only.
   * Empty = the kind matches no project (yet).
   */
  prefixes: string[]
  /** In this order; may be empty. */
  defaults: SubPositionTemplate[]
}

/**
 * Which projects get sub-positions automatically and which ones, per kind of
 * project. Stored files of 0.3.0 have `{ prefix, defaults }` instead; they are
 * converted on load (normalizeSubPositionSettings). See docs/features/projects.md.
 */
export interface SubPositionSettings {
  kinds: SubPositionKind[]
}

/** A language the user interface is available in. */
export type Language = 'en' | 'de'

/** Language preference: 'system' follows the operating system (German if it is German). */
export type LanguageSetting = 'system' | Language

export interface UiSettings {
  theme: 'system' | 'light' | 'dark'
  /** Language of the user interface (not of the SAP booking text, see BookingSettings). */
  language: LanguageSetting
  /** Show Saturday/Sunday columns even when they hold no data. */
  showWeekends: boolean
}

/** The two days off that are not statutory: 24 and 31 December. */
export type CompanyDayKey = 'christmasEve' | 'newYearsEve'

/**
 * One year in which 24 or 31 December is set on its own: `free` is what that
 * year is, whatever the switch says. `fromSap`: the import of old SAP time
 * statements set it (the screen says "laut SAP").
 */
export interface CompanyDayException {
  date: IsoDate
  free: boolean
  fromSap: boolean
}

/**
 * 24 / 31 December: by law normal working days, but most collective
 * agreements and companies give them off. The switches apply to every year;
 * `exceptions` keeps single years set on their own. The holiday list
 * (holidays.json) always follows these. See docs/features/settings.md.
 */
export interface CompanyDaySettings {
  christmasEve: boolean
  newYearsEve: boolean
  exceptions: CompanyDayException[]
}

/** Stored as settings.json. */
export interface Settings {
  profile: Profile
  /** Target ("Soll") hours per weekday, Monday first. */
  targetHcByWeekday: PerWeekday<Hc>
  timeRules: TimeRules
  flextime: FlextimeSettings
  vacation: VacationSettings
  /** 24 / 31 December off. Files from before have none: both on, no exceptions (as before). */
  companyDays: CompanyDaySettings
  booking: BookingSettings
  subPositions: SubPositionSettings
  ui: UiSettings
}
