/** Public exports of the statistics logic. */
export { summarizeRange } from './totals'
export type { RangeSummary } from './totals'
export { seriesByBucket } from './series'
export type { BucketKind, BucketSummary } from './series'
export { projectUsage, recentProjectIds, recentTargetKeys, targetUsage } from './projectUsage'
export type { ProjectUsage } from './projectUsage'
export { timeFigures, addTimeFigures } from './timeFigures'
export type { TimeFigures } from './timeFigures'
export { summarizeSegment, summarizeSegmentDays, sharePct } from './segmentSummary'
export type { SegmentSummary, SegmentDaysInput, SegmentProjectHours } from './segmentSummary'
export { combineSegments, summarizeMonth, monthMark } from './allocationSummary'
export type { PeriodSummary, MonthSummary, MonthMark } from './allocationSummary'
export { fillDayAmount, fillWeekAmount } from './fill'
export { dayCoverOf, weekCover, weekHcOf } from './weekCover'
export type { CoverDay, DayCover, WeekCover } from './weekCover'
export { projectColor, projectColorMap } from './projectColors'
export type { ColorProject } from './projectColors'
export { segmentsInRange, summarizeRangeSegments } from './rangeSegments'
export type { RangeSegments } from './rangeSegments'
export { weekdayAverages } from './weekdayAverages'
export type { WeekdayAverage } from './weekdayAverages'
export { collectUncredited, uncreditedOf, NO_UNCREDITED } from './uncreditedTime'
export type { UncreditedDay, UncreditedSummary } from './uncreditedTime'
export { collectManualCredits, NO_MANUAL_CREDITS } from './manualCredits'
export type { ManualCreditDay, ManualCreditSummary } from './manualCredits'
export {
  collectSapDifferences,
  sapDifferenceOf,
  sapDifferencesOf,
  NO_SAP_DIFFERENCES
} from './sapDifferences'
export type { SapDifferenceDay, SapDifferenceSummary } from './sapDifferences'
export { flexChain, chainMonths } from './flexChain'
export { sapMonthEnd, readSapMonthEnd } from './flexChainSap'
export type { SapMonthEndReading } from './flexChainSap'
export { vacationChain } from './vacationChain'
export { CHAIN_TOLERANCE_HC } from './chainTypes'
export type {
  ChainCause,
  FlexChain,
  FlexChainMonth,
  FlexChainYear,
  VacationChainYear
} from './chainTypes'
export { planMonthSpread } from './monthSpread'
export type {
  ExcessBasis,
  MonthSpreadOptions,
  MonthSpreadPlan,
  SpreadWeek,
  WeekChange
} from './monthSpread'
export { monthTargetHours } from './monthRows'
export type { MonthRowsSegment, MonthTargetHours } from './monthRows'
