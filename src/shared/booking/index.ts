/** Public exports of the SAP booking logic. */
export {
  periodForDay,
  periodForWeek,
  periodForMonth,
  customPeriod,
  shiftPeriod,
  periodLabel,
  effectiveKind,
  wholeMonthCount,
  customRangeShape
} from './period'
export type { PeriodKind, BookingPeriod, CustomRangeShape } from './period'
export { bookingText, unknownPlaceholders, TEMPLATE_PLACEHOLDERS } from './text'
export { missingProfileFields } from './profileGaps'
export { exampleBookingText } from './textExample'
export type { BookingTextExample } from './textExample'
export {
  bookedKey,
  bookedIndex,
  bookedHc,
  bookedOnDate,
  sumByTarget,
  allocatedByTarget,
  compareBooked,
  dayBookingStatus,
  weekLevelBookingStatus
} from './booked'
export type { BookedIndex, BookedScope, DayBookingStatus } from './booked'
export { bookedDocumentNos, cleanDocumentNo } from './documentNo'
export {
  combineBookingStatuses,
  segmentBookingStatusOf,
  segmentBookingStatus
} from './segmentStatus'
export { buildBooking, createBookingRecord } from './aggregate'
export type { BookingWarning, BookingPreview } from './aggregate'
export { collectBookingItems } from './items'
export { periodTotals, periodTotalsOf } from './periodTotals'
export type { PeriodTotals } from './periodTotals'
export {
  BOOKING_COLUMNS,
  BOOKING_COLUMN_LABELS,
  SAP_COLUMNS,
  SAP_COLUMN_TITLES,
  normalizeCopyColumns,
  isSapColumn,
  sapCell,
  bookingCell,
  bookingLineName,
  bookingToTsv,
  bookingColumnToText
} from './clipboard'
export { bookingLine } from './line'
export { targetLines, lineKeyOf } from './spellingLines'
export {
  bookingDifferences,
  createCorrectionRecord,
  isCorrectionRecord,
  dependentCorrections
} from './correction'
export type { BookingDifference } from './correction'
export { correctionLinks, correctedRecordIds } from './links'
export { takeBackRecords, periodTakeBackIds, bookedInRange } from './takeBack'
export type { TakeBackResult, BookedInRange } from './takeBack'
export { repairBookingRecords } from './repair'
export { latestUnbookedDate, defaultBookingPeriod } from './defaultPeriod'
export { cutSegmentsWithWeekHours } from './segmentCuts'
export type { CutSegment } from './segmentCuts'
