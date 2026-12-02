/**
 * Checks of the times: day entries (one year file or the days of a backup /
 * area file) and the week-level hours. See basics.ts.
 */
import {
  ABSENCE_TYPES,
  INTERVAL_KINDS,
  at,
  clock,
  count,
  date,
  fail,
  list,
  obj,
  oneOf,
  optCount,
  optStr,
  str,
  YEAR_RE,
  type Place
} from './basics'
import { isCreditAmount, MANUAL_CREDIT_RULES } from '../rules/manualCredit'

export function checkAllocation(v: unknown, place: Place): void {
  const a = obj(v, place)
  str(a.projectId, at(place, 'projectId'))
  optStr(a.subPositionId, at(place, 'subPositionId'))
  count(a.hc, at(place, 'hc'))
  optStr(a.note, at(place, 'note'))
}

function checkInterval(v: unknown, place: Place): void {
  const i = obj(v, place)
  clock(i.start, at(place, 'start'))
  // An end before the start is kept (the rules show it as an issue), so only the range is checked.
  if (i.end !== null) clock(i.end, at(place, 'end'))
  oneOf(i.kind, INTERVAL_KINDS, at(place, 'kind'))
  optStr(i.note, at(place, 'note'))
}

/** Time credited by hand: per rule 'all' or whole minutes above 0. */
function checkManualCredit(v: unknown, place: Place): void {
  for (const [rule, amount] of Object.entries(obj(v, place))) {
    const rulePlace = at(place, rule)
    oneOf(rule, MANUAL_CREDIT_RULES, rulePlace)
    if (!isCreditAmount(amount)) fail(rulePlace)
  }
}

/** One day stored under `key` (its date). */
export function checkDay(key: string, v: unknown, place: Place): void {
  const d = obj(v, place)
  if (d.date !== key) fail(at(place, 'date'))
  date(d.date, at(place, 'date'))
  list(d.intervals, at(place, 'intervals')).forEach((i, n) =>
    checkInterval(i, at(place, 'intervals', n))
  )
  list(d.allocations, at(place, 'allocations')).forEach((a, n) =>
    checkAllocation(a, at(place, 'allocations', n))
  )
  if (d.absence !== undefined) {
    const abs = obj(d.absence, at(place, 'absence'))
    oneOf(abs.type, ABSENCE_TYPES, at(place, 'absence', 'type'))
    optCount(abs.hc, at(place, 'absence', 'hc'))
  }
  optCount(d.workedOverrideHc, at(place, 'workedOverrideHc'))
  if (d.workedOverrideSource !== undefined)
    oneOf(d.workedOverrideSource, ['sapStatement', 'legacyExcel'], at(place, 'workedOverrideSource'))
  optCount(d.workedOverrideCoreTimeHc, at(place, 'workedOverrideCoreTimeHc'))
  if (d.manualCredit !== undefined) checkManualCredit(d.manualCredit, at(place, 'manualCredit'))
  optStr(d.note, at(place, 'note'))
}

/** The days of one year ("2026"): every key a real date of that year. */
export function checkYearDays(year: string, v: unknown, place: Place): void {
  if (!YEAR_RE.test(year)) fail(place)
  for (const [key, day] of Object.entries(obj(v, place))) {
    const dayPlace = at(place, key)
    date(key, dayPlace)
    if (!key.startsWith(`${year}-`)) fail(dayPlace)
    checkDay(key, day, dayPlace)
  }
}

/** All years: { "2026": { "2026-11-16": DayEntry } }. */
export function checkAllDays(v: unknown, place: Place): void {
  for (const [year, days] of Object.entries(obj(v, place))) checkYearDays(year, days, at(place, year))
}

/** weekAllocations: { "2026-11-09": Allocation[] } keyed by a real date. */
export function checkWeekAllocations(v: unknown, place: Place): void {
  for (const [key, rows] of Object.entries(obj(v, place))) {
    date(key, at(place, key))
    list(rows, at(place, key)).forEach((a, n) => checkAllocation(a, at(place, key, n)))
  }
}
