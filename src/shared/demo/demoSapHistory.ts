import { addDays, addMonths, eachDay, endOfMonth, startOfMonth, yearOf } from '../calendar/dates'
import { holidayMap } from '../calendar/holidayLookup'
import { austrianHolidays } from '../calendar/holidaysAT'
import { defaultAppData } from '../defaults'
import { parseSapStatement } from '../importers/sapStatement/parse'
import { getDayEntry, makeDayContext } from '../rules/context'
import { computeDay } from '../rules/dayComputation'
import type { Hc, IsoDate, SapStatementFile, StatementDay, StatementPeriod } from '../types'
import { createDemoData } from './demoData'
import { historyDays, LATE_EVENING_END } from './demoHistoryDays'
import { statementDay } from './demoSapDay'
import { createRng } from './rng'
import { writeSapStatement } from './statementWriter'

/**
 * The browser preview's example for Import > SAP time statements: one
 * fictitious statement per month from October three years before the demo
 * data's own flextime period up to the month before it, written as text and
 * read back like main does. What real old statements hold is all there:
 * monthly payouts SAP does not print (5 h, later 10 h; printed each
 * September), one month without payout, a missing month, a reset to 40 h, a
 * month printed twice (the later print counts), a month only printed early
 * (its last days planned), long evenings SAP credited past 19:00, short-time
 * work, and one September where SAP granted 12 h of vacation beyond the
 * entitlement. Fictitious data only (Jane Doe, 1234).
 */

const SEED = 0x5a9_2017
const FIRST_PAYOUT_HC = 500
const LATER_PAYOUT_HC = 1000
/** Month indexes (0 = the first October) with something special. */
const SPECIAL = {
  payoutChange: 9,
  earlyPrintToo: 7,
  noPayout: 10,
  vacationExtra: 11,
  missing: 16,
  resetAfter: 17,
  onlyEarlyPrint: 20
}

const transfer = (date: IsoDate, hc: Hc) => ({
  from: date,
  to: date,
  code: '0005',
  text: 'Umbuchung: GLZ-Saldo',
  hc
})

const dots = (d: IsoDate): string => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`

function statementText(period: StatementPeriod): string {
  return writeSapStatement(
    { periods: [period], warnings: [] },
    {
      printed: dots(period.printed!),
      name: 'Doe Jane',
      personnelNo: '00001234',
      costCenter: '4711'
    }
  )
}

/** The same month printed on `day`: the days after it are planned, SAP's figures stop there. */
function earlyPrint(period: StatementPeriod, day: number): StatementPeriod {
  const printed = `${period.from.slice(0, 8)}${String(day).padStart(2, '0')}`
  const days = period.days.map((d) => (d.date > printed ? { ...d, provisional: true as const } : d))
  const finalFlex = days.filter((d) => !d.provisional).reduce((s, d) => s + (d.flexHc ?? 0), 0)
  return { ...period, days, printed, transfers: [], flexEndHc: period.flexStartHc! + finalFlex }
}

export function demoSapHistoryFiles(today: IsoDate): SapStatementFile[] {
  const ownStart = createDemoData(today).settings.flextime.startDate
  const startYear = yearOf(ownStart)
  const first = `${startYear - 3}-10-01`
  const last = addMonths(startOfMonth(ownStart), -1)
  const data = defaultAppData(today)
  for (let y = startYear - 3; y <= startYear; y++) data.holidays[String(y)] = austrianHolidays(y)
  const generated = historyDays(
    first,
    endOfMonth(last),
    holidayMap(data.holidays),
    createRng(SEED),
    String(startYear - 2)
  )
  for (const entry of generated.entries) {
    const key = entry.date.slice(0, 4)
    data.days[key] = { ...(data.days[key] ?? {}), [entry.date]: entry }
  }
  const ctx = makeDayContext(data, today)
  const late = new Set(generated.lateDays)

  const texts: { fileName: string; text: string }[] = []
  let flexStart: Hc = 1240
  let vacation: Hc = 10050
  for (let i = 0, from = first; from <= last; i++, from = addMonths(from, 1)) {
    const to = endOfMonth(from)
    const days: StatementDay[] = []
    for (const date of eachDay({ from, to })) {
      const entry = getDayEntry(data, date)
      const day = computeDay(date, entry, ctx)
      const sd = statementDay(date, entry, day)
      if (!sd) continue
      if (late.has(date)) {
        // SAP credited the evening past 19:00 that the rules cut.
        const cut = Math.round(((LATE_EVENING_END - 19 * 60) * 100) / 60)
        sd.creditedHc! += cut
        sd.flexHc! += cut
      }
      if (entry?.absence?.type === 'vacation') vacation -= day.absenceCreditHc
      days.push(sd)
    }
    if (from.slice(5, 7) === '09') vacation += 19250 + (i === SPECIAL.vacationExtra ? 1200 : 0)
    const payout =
      i === SPECIAL.noPayout ? 0 : i < SPECIAL.payoutChange ? FIRST_PAYOUT_HC : LATER_PAYOUT_HC
    // Each September SAP prints the payout as a transfer on the last day.
    const printed = from.slice(5, 7) === '09' && payout > 0
    const transfers = printed ? [transfer(to, -payout)] : []
    const lastDay = days.find((d) => d.date === to)
    if (printed && lastDay) lastDay.flexHc = (lastDay.flexHc ?? 0) - payout
    const offTable = printed && !lastDay ? -payout : 0
    const flexEnd = days.reduce((s, d) => s + (d.flexHc ?? 0), flexStart + offTable)
    const period: StatementPeriod = {
      from,
      to,
      days,
      flexStartHc: flexStart,
      flexEndHc: flexEnd,
      vacationRemainingHc: vacation,
      transfers,
      wageTypes: [],
      layout: 'new',
      printed: addDays(to, 5)
    }
    const name = `Zeitnachweisliste_${from.slice(0, 7)}`
    if (i === SPECIAL.onlyEarlyPrint)
      texts.push({ fileName: `${name}.txt`, text: statementText(earlyPrint(period, 20)) })
    else if (i !== SPECIAL.missing) {
      if (i === SPECIAL.earlyPrintToo)
        texts.push({ fileName: `${name}_vorab.txt`, text: statementText(earlyPrint(period, 15)) })
      texts.push({ fileName: `${name}.txt`, text: statementText(period) })
    }
    flexStart = i === SPECIAL.resetAfter ? 4000 : printed ? flexEnd : flexEnd - payout
  }
  return texts.map((f) => ({ fileName: f.fileName, statement: parseSapStatement(f.text) }))
}
