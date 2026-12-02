import { addMonths, endOfMonth, startOfMonth, toIsoDate, yearOf } from '../calendar/dates'
import { austrianHolidays } from '../calendar/holidaysAT'
import { holidayMap } from '../calendar/holidayLookup'
import { buildBooking, createBookingRecord } from '../booking/aggregate'
import { periodForMonth } from '../booking/period'
import { defaultAppData } from '../defaults'
import { computeDay } from '../rules/dayComputation'
import type { AppData, DayEntry, IsoDate } from '../types'
import { demoAllocations } from './demoAllocations'
import { demoDays } from './demoDays'
import { demoSapBalances } from './demoSapBalances'
import { addDemoWeekAllocations } from './demoWeekAllocations'
import { DEMO_PROJECT_IDS, DEMO_SUB_POSITION_DEFAULTS, demoProjects } from './demoProjects'
import { createRng } from './rng'
import { addDemoSpellingPair } from './demoSpellingPair'

/**
 * Fictitious data set for development, screenshots and the browser preview.
 * Must never contain real company data. Deterministic: the same `today`
 * always produces the same data (seeded generator, no Math.random).
 */

const SEED = 0x7e1ed6e5
/** The most recent working days are left (partly) unassigned to show the warnings. */
const UNASSIGNED_DAYS = 3
const PARTIAL_DAYS = 5

export function createDemoData(today: IsoDate): AppData {
  const rng = createRng(SEED)
  const data = defaultAppData(today)
  const year = yearOf(today)

  data.settings.profile = {
    firstName: 'Jane',
    lastName: 'Doe',
    personnelNo: '1234',
    costCenter: '4711',
    activityType: '4711'
  }
  data.settings.vacation.carryOverHcByYear = { [String(year)]: 1500 }
  data.projects.projects = demoProjects()
  // One project got an "M" in front at the start of last month: SAP had two spellings (Projects screen).
  const hall7 = data.projects.projects.find((p) => p.id === DEMO_PROJECT_IDS.hall7)!
  hall7.code = 'MAF100800'
  hall7.spellings = [
    { code: 'AF100800' },
    { code: 'MAF100800', from: addMonths(startOfMonth(today), -1).slice(0, 7) }
  ]
  data.settings.subPositions = {
    kinds: [{ id: 'kind-1', prefixes: ['AF', 'MAF'], defaults: DEMO_SUB_POSITION_DEFAULTS }]
  }
  for (const y of [year - 1, year, year + 1]) data.holidays[String(y)] = austrianHolidays(y)

  const plan = demoDays(today, holidayMap(data.holidays), rng)
  const earliest = plan.entries.reduce((min, e) => (e.date < min ? e.date : min), today)
  // A monthly payout of 10 h from last month on (SAP books it as "Umbuchung: GLZ-Saldo").
  data.settings.flextime = {
    startBalanceHc: 1250,
    startDate: toIsoDate(yearOf(earliest), 1, 1),
    payouts: [{ fromMonth: addMonths(startOfMonth(today), -1).slice(0, 7), hcPerMonth: 1000 }],
    payoutSkips: []
  }

  // Allocations: full for older days, partial / none for the most recent ones,
  // a few weeks as week-level hours.
  const ctx = { settings: data.settings, holidays: holidayMap(data.holidays), today }
  const recent = plan.workDates.slice(-(UNASSIGNED_DAYS + PARTIAL_DAYS))
  const unassigned = new Set(recent.slice(PARTIAL_DAYS))
  const partial = new Set(recent.slice(0, PARTIAL_DAYS))
  const byDate = new Map(plan.entries.map((e) => [e.date, e]))
  for (const date of plan.workDates) {
    const entry = byDate.get(date) as DayEntry
    if (unassigned.has(date)) continue
    const worked = computeDay(date, entry, ctx).workOnlyHc
    entry.allocations = demoAllocations(date, today, worked, rng, partial.has(date))
  }
  addDemoWeekAllocations(data, plan.workDates, new Set(recent), byDate, ctx, today, rng)

  for (const entry of plan.entries) {
    const key = entry.date.slice(0, 4)
    data.days[key] = { ...(data.days[key] ?? {}), [entry.date]: entry }
  }
  // An offer kept as two projects, AG and MAG (Projects screen: "Same number as ... · Merge…").
  addDemoSpellingPair(data, plan.workDates, today)

  data.adjustments.flextime.push({
    id: 'adj-demo-1',
    date: startOfMonth(addMonths(today, -2)),
    hc: -1000,
    note: 'Flextime payout (demo)'
  })

  // The last complete calendar month is already booked in SAP.
  const lastMonth = periodForMonth(addMonths(startOfMonth(today), -1))
  const preview = buildBooking(data, lastMonth, { onlyUnbooked: false }, today)
  const createdAt = `${endOfMonth(lastMonth.range.from)}T16:00:00`
  data.bookings.records.push({ ...createBookingRecord(preview, createdAt), id: 'bkg-demo-1' })

  // SAP's monthly balances, as an import of old statements would store them (Check > Flextime and vacation).
  data.sapBalances = demoSapBalances(data, today)

  return data
}
