/**
 * Checking incoming data: the data folder on load, full backup files, area
 * files and the browser preview's stored data all use these checks.
 * docs/features/data-storage.md "Checking incoming data".
 */
export {
  ABSENCE_TYPES,
  DataCheckError,
  HEX_COLOR_RE,
  INTERVAL_KINDS,
  type Place
} from './basics'
export { checkAllocation, checkAllDays, checkWeekAllocations } from './checkDays'
export { checkBookingRecord, checkProjectsDoc } from './checkDocs'
export { appDataProblem, docProblem, problemOf, yearProblem } from './checkAppData'
