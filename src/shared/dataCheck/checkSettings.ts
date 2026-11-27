/**
 * Check of settings.json. Settings are deep-merged over the defaults on load,
 * so every key may be missing; a key that is there must have the type of its
 * default (a number where the default has a number, a list where it has a
 * list, ...). Numbers in settings are always whole numbers (hundredths,
 * minutes, month / day). `subPositions` is converted on its own
 * (normalizeSubPositionSettings). See basics.ts.
 */
import { defaultSettings } from '../defaults'
import { at, date, fail, int, isObj, list, obj, str, type Place } from './basics'

/** Settings that may be null although their default is a number (no frame time). */
const NULLABLE = new Set(['timeRules › frameStart', 'timeRules › frameEnd'])
/** Settings checked by their own rule below (or by their own converter). */
const OWN_RULE = new Set(['subPositions', 'flextime › startDate', 'flextime › payouts'])

function checkLike(def: unknown, v: unknown, path: Place, place: Place): void {
  if (v === undefined) return
  const key = path.join(' › ')
  if (OWN_RULE.has(key)) return
  if (v === null && (def === null || NULLABLE.has(key))) return
  if (def === null || typeof def === 'number') {
    int(v, place)
  } else if (typeof def === 'string') {
    str(v, place)
  } else if (typeof def === 'boolean') {
    if (typeof v !== 'boolean') fail(place)
  } else if (Array.isArray(def)) {
    const items = list(v, place)
    // A list default with an example element: every stored element looks like it.
    if (def.length > 0) items.forEach((item, n) => checkLike(def[0], item, path, at(place, n)))
  } else if (isObj(def)) {
    const stored = obj(v, place)
    for (const [k, d] of Object.entries(def)) checkLike(d, stored[k], [...path, k], at(place, k))
  }
}

export function checkSettings(v: unknown, place: Place): void {
  const settings = obj(v, place)
  checkLike(defaultSettings('2000-01-01'), settings, [], place)
  const flextime = settings.flextime
  if (!isObj(flextime)) return
  if (flextime.startDate !== undefined) date(flextime.startDate, at(place, 'flextime', 'startDate'))
  if (flextime.payouts !== undefined) {
    list(flextime.payouts, at(place, 'flextime', 'payouts')).forEach((p, n) => {
      const pp = at(place, 'flextime', 'payouts', n)
      const row = obj(p, pp)
      str(row.fromMonth, at(pp, 'fromMonth'))
      int(row.hcPerMonth, at(pp, 'hcPerMonth'))
    })
  }
  const company = settings.companyDays
  if (isObj(company) && company.exceptions !== undefined) {
    const ex = at(place, 'companyDays', 'exceptions')
    list(company.exceptions, ex).forEach((e, n) => date(obj(e, at(ex, n)).date, at(ex, n, 'date')))
  }
  const vacation = settings.vacation
  if (isObj(vacation) && vacation.carryOverHcByYear !== undefined) {
    const carry = at(place, 'vacation', 'carryOverHcByYear')
    for (const [year, hc] of Object.entries(obj(vacation.carryOverHcByYear, carry)))
      int(hc, at(carry, year))
  }
}
