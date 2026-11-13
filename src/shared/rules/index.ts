/** Public exports of the time rules (day computation, flextime, vacation). */
export {
  makeDayContext,
  getDayEntry,
  entriesInRange,
  getWeekAllocations,
  weekAllocationsInRange
} from './context'
export type { DayContext } from './context'
export { analyzeIntervals, isCreditedKind } from './intervals'
export type { IntervalAnalysis, IntervalIssue } from './intervals'
export { computeDay } from './dayComputation'
export type { DayComputed, DayIssue } from './dayComputation'
export { computeRange } from './range'
export { absenceByKind, sumAbsence, addAbsence, NO_ABSENCE } from './absenceFigures'
export type { AbsenceByKind } from './absenceFigures'
export { flextimeBalance, flextimeSeries } from './flextime'
export { vacationSummary } from './vacation'
export type { VacationSummary } from './vacation'
