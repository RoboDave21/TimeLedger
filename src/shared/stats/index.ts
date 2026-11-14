/** Public exports of the statistics logic. */
export { summarizeRange } from './totals'
export type { RangeSummary } from './totals'
export { seriesByBucket } from './series'
export type { BucketKind, BucketSummary } from './series'
export { projectUsage, recentProjectIds } from './projectUsage'
export type { ProjectUsage } from './projectUsage'
export { timeFigures, addTimeFigures } from './timeFigures'
export type { TimeFigures } from './timeFigures'
export { summarizeSegment, summarizeSegmentDays, sharePct } from './segmentSummary'
export type { SegmentSummary, SegmentDaysInput, SegmentProjectHours } from './segmentSummary'
export { combineSegments, summarizeMonth, monthMark } from './allocationSummary'
export type { PeriodSummary, MonthSummary, MonthMark } from './allocationSummary'
export { planLikeLastWeek, likeLastWeekSource, roundToStep, STEP_HC } from './likeLastWeek'
export type { LikeLastWeekInput, LikeLastWeekSource } from './likeLastWeek'
export { fillDayAmount, fillWeekAmount } from './fill'
export {
  assignProjectColors,
  projectMonths,
  PROJECT_COLOR_COUNT,
  OTHER_COLOR_SLOT
} from './projectColors'
export type { ColorProject, ProjectColorInput } from './projectColors'
export { segmentsInRange, summarizeRangeSegments } from './rangeSegments'
export type { RangeSegments } from './rangeSegments'
export { weekdayAverages } from './weekdayAverages'
export type { WeekdayAverage } from './weekdayAverages'
export { collectUncredited, uncreditedOf, NO_UNCREDITED } from './uncreditedTime'
export type { UncreditedDay, UncreditedSummary } from './uncreditedTime'
