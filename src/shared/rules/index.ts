/** Public exports of the time rules (day computation, flextime, vacation). */
export {
  makeDayContext,
  getDayEntry,
  entriesInRange,
  getWeekAllocations,
  weekAllocationsInRange
} from './context'
export type { DayContext } from './context'
export { analyzeIntervals, isCreditedKind, isWorkKind } from './intervals'
export type { IntervalAnalysis, IntervalIssue } from './intervals'
export { computeDay } from './dayComputation'
export {
  MANUAL_CREDIT_RULES,
  NO_RULE_MINUTES,
  appliedCredit,
  creditedOfAmount,
  isCreditAmount,
  ruleTaken,
  sumRuleMinutes,
  withRuleCredit
} from './manualCredit'
export type { RuleMinutes } from './manualCredit'
export { coreTimeGaps } from './coreTime'
export type { CoreGapInput } from './coreTime'
export { joinTouching, outsideFrame, rangesMinutes, uncoveredParts } from './clockRanges'
export type { DayComputed, DayIssue } from './dayComputation'
export { computeRange } from './range'
export { absenceByKind, sumAbsence, addAbsence, NO_ABSENCE } from './absenceFigures'
export type { AbsenceByKind } from './absenceFigures'
export { flextimeBalance, flextimeSeries } from './flextime'
export {
  cleanPayouts,
  cleanPayoutSkips,
  isPayoutMonth,
  isValidPayout,
  monthPayout,
  withPayoutSkip,
  payoutOfMonth,
  payoutsBetween,
  MAX_PAYOUT_HC
} from './flextimePayout'
export type { MonthPayout, PayoutEvent } from './flextimePayout'
export {
  vacationSummary,
  vacationSummaryAt,
  vacationRemainingAt,
  MAX_VACATION_HC
} from './vacation'
export {
  DEFAULT_VACATION_YEAR_START,
  isValidYearStart,
  vacationYearStart,
  isCalendarVacationYear,
  vacationYearOf,
  vacationYearRange
} from './vacationYear'
export type { VacationSummary } from './vacation'
export { planAbsenceRange, hasWorkEntries } from './absenceRange'
export type { AbsenceRangePlan } from './absenceRange'
export { findCreditReason, creditedOf, creditedWith, REASON_TOLERANCE_HC } from './creditReason'
export type { CreditReason, CreditReasonInput } from './creditReason'
