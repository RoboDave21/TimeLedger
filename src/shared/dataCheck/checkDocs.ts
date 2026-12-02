/**
 * Checks of the named documents other than settings: projects, holidays,
 * adjustments, booking records. Fields TimeLedger always writes but that an
 * older file may lack are optional here (the readers fill them in); a field
 * that is there must have the right type. See basics.ts.
 */
import {
  at,
  date,
  fail,
  int,
  list,
  obj,
  oneOf,
  optBool,
  optColor,
  optStr,
  str,
  YEAR_RE,
  type Place
} from './basics'
import { isMonthKey } from '../projects/spellings'

function checkCategory(v: unknown, place: Place): void {
  const c = obj(v, place)
  str(c.id, at(place, 'id'))
  str(c.name, at(place, 'name'))
  optColor(c.color, at(place, 'color'))
  optBool(c.appendProjectNameToText, at(place, 'appendProjectNameToText'))
  if (c.sortIndex !== undefined) int(c.sortIndex, at(place, 'sortIndex'))
}

function checkSubPosition(v: unknown, place: Place): void {
  const s = obj(v, place)
  str(s.id, at(place, 'id'))
  str(s.name, at(place, 'name'))
  str(s.ending, at(place, 'ending'))
}

/** A spelling of the receiver: { code, from? } with from "YYYY-MM". */
function checkSpelling(v: unknown, place: Place): void {
  const s = obj(v, place)
  str(s.code, at(place, 'code'))
  if (s.from !== undefined && !isMonthKey(s.from)) fail(at(place, 'from'))
}

function checkProject(v: unknown, place: Place): void {
  const p = obj(v, place)
  str(p.id, at(place, 'id'))
  str(p.name, at(place, 'name'))
  str(p.categoryId, at(place, 'categoryId'))
  optStr(p.code, at(place, 'code'))
  optColor(p.color, at(place, 'color'))
  optStr(p.notes, at(place, 'notes'))
  if (p.status !== undefined) oneOf(p.status, ['active', 'archived'], at(place, 'status'))
  optBool(p.pinned, at(place, 'pinned'))
  optStr(p.createdAt, at(place, 'createdAt'))
  if (p.subPositions !== undefined)
    list(p.subPositions, at(place, 'subPositions')).forEach((s, n) =>
      checkSubPosition(s, at(place, 'subPositions', n))
    )
  if (p.spellings !== undefined)
    list(p.spellings, at(place, 'spellings')).forEach((s, n) =>
      checkSpelling(s, at(place, 'spellings', n))
    )
}

/** projects.json: { categories, projects }. */
export function checkProjectsDoc(v: unknown, place: Place): void {
  const doc = obj(v, place)
  list(doc.categories, at(place, 'categories')).forEach((c, n) =>
    checkCategory(c, at(place, 'categories', n))
  )
  list(doc.projects, at(place, 'projects')).forEach((p, n) =>
    checkProject(p, at(place, 'projects', n))
  )
}

/** holidays.json: { "2026": [{ date, name, key? }] }. */
export function checkHolidays(v: unknown, place: Place): void {
  for (const [year, rows] of Object.entries(obj(v, place))) {
    if (!YEAR_RE.test(year)) fail(at(place, year))
    list(rows, at(place, year)).forEach((h, n) => {
      const hp = at(place, year, n)
      const holiday = obj(h, hp)
      date(holiday.date, at(hp, 'date'))
      str(holiday.name, at(hp, 'name'))
      optStr(holiday.key, at(hp, 'key'))
    })
  }
}

function checkAdjustment(v: unknown, place: Place): void {
  const a = obj(v, place)
  str(a.id, at(place, 'id'))
  date(a.date, at(place, 'date'))
  // Corrections and payouts may be negative.
  int(a.hc, at(place, 'hc'))
  optStr(a.note, at(place, 'note'))
}

/** adjustments.json: { flextime: [...], vacation: [...] }. */
export function checkAdjustments(v: unknown, place: Place): void {
  const doc = obj(v, place)
  for (const key of ['flextime', 'vacation'] as const) {
    if (doc[key] === undefined) continue
    list(doc[key], at(place, key)).forEach((a, n) => checkAdjustment(a, at(place, key, n)))
  }
}

function checkBookedItem(v: unknown, place: Place): void {
  const i = obj(v, place)
  date(i.date, at(place, 'date'))
  str(i.projectId, at(place, 'projectId'))
  optStr(i.subPositionId, at(place, 'subPositionId'))
  // A correcting record holds negative hours.
  int(i.hc, at(place, 'hc'))
  if (i.scope !== undefined) oneOf(i.scope, ['week'], at(place, 'scope'))
}

function checkBookingLine(v: unknown, place: Place): void {
  const l = obj(v, place)
  str(l.projectId, at(place, 'projectId'))
  optStr(l.subPositionId, at(place, 'subPositionId'))
  int(l.hc, at(place, 'hc'))
  for (const key of ['name', 'subPositionName', 'sendingCostCenter', 'activityType'] as const)
    optStr(l[key], at(place, key))
  for (const key of ['receiver', 'unit', 'personnelNo', 'text'] as const)
    optStr(l[key], at(place, key))
}

export function checkBookingRecord(v: unknown, place: Place): void {
  const r = obj(v, place)
  str(r.id, at(place, 'id'))
  date(r.from, at(place, 'from'))
  date(r.to, at(place, 'to'))
  optStr(r.createdAt, at(place, 'createdAt'))
  optStr(r.periodLabel, at(place, 'periodLabel'))
  optStr(r.documentNo, at(place, 'documentNo'))
  if (r.corrects !== undefined)
    list(r.corrects, at(place, 'corrects')).forEach((c, n) => str(c, at(place, 'corrects', n)))
  list(r.items, at(place, 'items')).forEach((i, n) => checkBookedItem(i, at(place, 'items', n)))
  if (r.lines !== undefined)
    list(r.lines, at(place, 'lines')).forEach((l, n) => checkBookingLine(l, at(place, 'lines', n)))
}

/** bookings.json: { records: [...] }. */
export function checkBookings(v: unknown, place: Place): void {
  const doc = obj(v, place)
  if (doc.records === undefined) return
  list(doc.records, at(place, 'records')).forEach((r, n) =>
    checkBookingRecord(r, at(place, 'records', n))
  )
}
