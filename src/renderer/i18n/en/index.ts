/**
 * The English dictionary - the source of truth for all keys. Each area lives
 * in its own file; add a text there first, then the same key in de/.
 */
import { balanceHistory } from './balanceHistory'
import { booking } from './booking'
import { common } from './common'
import { day } from './day'
import { importer } from './importer'
import { insights } from './insights'
import { projectList } from './projectList'
import { projects } from './projects'
import { sapBookings } from './sapBookings'
import { sapBookingsMany } from './sapBookingsMany'
import { sapCheck } from './sapCheck'
import { sapImport } from './sapImport'
import { importProblems } from './importProblems'
import { settings } from './settings'
import { subPositions } from './subPositions'
import { bookingColumns, categories, days, errors, holidays, undo } from './domain'
import { shell } from './shell'
import { timesheet } from './timesheet'
import { monthCard } from './monthCard'
import { rowMenu } from './rowMenu'
import { ui } from './ui'
import { sapDiff } from './sapDiff'
import { uncredited } from './uncredited'
import { manualCredit } from './manualCredit'
import { spellings } from './spellings'
import { updates } from './updates'
import { saving } from './saving'
import { dataAreas } from './dataAreas'
import { holidaySettings } from './holidaySettings'

export const en = {
  common,
  shell,
  ui,
  days,
  holidays,
  categories,
  bookingColumns,
  undo,
  errors,
  timesheet,
  monthCard,
  rowMenu,
  day,
  uncredited,
  manualCredit,
  spellings,
  sapDiff,
  projects,
  settings,
  subPositions,
  booking,
  insights,
  importer,
  projectList,
  sapBookings,
  sapBookingsMany,
  sapCheck,
  sapImport,
  importProblems,
  balanceHistory,
  updates,
  saving,
  dataAreas,
  holidaySettings
}
