/**
 * The German dictionary. Typed against the English one (`Messages`): a missing
 * or extra key is a compile error. Wording follows the glossary in
 * docs/features/languages.md (Austrian usage, "du", no "Sie").
 */
import type { Messages } from '../types'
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

export const de: Messages = {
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
