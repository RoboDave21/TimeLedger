/**
 * The German dictionary. Typed against the English one (`Messages`): a missing
 * or extra key is a compile error. Wording follows the glossary in
 * docs/features/languages.md (Austrian usage, "du", no "Sie").
 */
import type { Messages } from '../types'
import { common } from './common'
import { day } from './day'
import { categories, days, errors, holidays, undo } from './domain'
import { shell } from './shell'
import { timesheet } from './timesheet'
import { ui } from './ui'

export const de: Messages = {
  common,
  shell,
  ui,
  days,
  holidays,
  categories,
  undo,
  errors,
  timesheet,
  day
}
