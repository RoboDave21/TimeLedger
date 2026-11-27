/**
 * The one check of incoming data: a whole data set as read from the data
 * folder, a full backup file or the browser preview's stored data. Each
 * document may be missing (it gets its default); one that is there must pass
 * completely, otherwise nothing of it is taken. Returns the place of the
 * first problem ("days › 2026 › 2026-02-31") or null.
 */
import type { DocName } from '../types'
import { DataCheckError, type Place } from './basics'
import { checkAllDays, checkWeekAllocations, checkYearDays } from './checkDays'
import {
  checkAdjustments,
  checkBookings,
  checkHolidays,
  checkProjectsDoc
} from './checkDocs'
import { checkSettings } from './checkSettings'

const DOC_CHECKS: Record<DocName, ((v: unknown, place: Place) => void) | null> = {
  settings: checkSettings,
  projects: checkProjectsDoc,
  holidays: checkHolidays,
  adjustments: checkAdjustments,
  bookings: checkBookings,
  weekAllocations: checkWeekAllocations,
  // Read-only SAP values: damaged entries are dropped on load (cleanSapBalances).
  sapBalances: null
}

/** Runs `check`; the place of the problem, or null when everything passed. */
export function problemOf(check: () => void): string | null {
  try {
    check()
    return null
  } catch (err) {
    if (err instanceof DataCheckError) return err.place
    throw err
  }
}

/** One named document (`value` undefined = missing, which is fine). */
export function docProblem(name: DocName, value: unknown, place: Place = [name]): string | null {
  const check = DOC_CHECKS[name]
  if (value === undefined || !check) return null
  return problemOf(() => check(value, place))
}

/** The days of one year file. */
export function yearProblem(year: string, value: unknown, place: Place): string | null {
  return problemOf(() => checkYearDays(year, value, place))
}

/** A whole data set: every document that is there, and `days` (all years). */
export function appDataProblem(raw: Record<string, unknown>): string | null {
  for (const name of Object.keys(DOC_CHECKS) as DocName[]) {
    const problem = docProblem(name, raw[name])
    if (problem) return problem
  }
  if (raw.days === undefined) return null
  return problemOf(() => checkAllDays(raw.days, ['days']))
}
