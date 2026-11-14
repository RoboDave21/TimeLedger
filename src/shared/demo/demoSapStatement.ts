import { addDays, addMonths, eachDay, endOfMonth, startOfMonth } from '../calendar/dates'
import { getDayEntry, makeDayContext } from '../rules/context'
import { computeDay, type DayComputed } from '../rules/dayComputation'
import { flextimeBalance } from '../rules/flextime'
import { payoutsBetween } from '../rules/flextimePayout'
import { vacationRemainingAt } from '../rules/vacation'
import type {
  AppData,
  DayEntry,
  IntervalKind,
  IsoDate,
  SapStatement,
  StatementDay,
  StatementPeriod,
  StatementTransfer
} from '../types'
import { minutesToHc } from '../util/hc'
import { createDemoData } from './demoData'
import { writeSapStatement } from './statementWriter'

/**
 * A fictitious SAP time statement for the browser preview: the last complete
 * month of the demo data, written as SAP would, with a handful of deliberate
 * differences so the cross-check has something to show: one day credited
 * 0,25 h less, one day with an extra stamping 17:10-17:40, one flextime
 * transfer the app does not have, and one core-time violation. The flextime
 * balance at the end differs by exactly these. SAP's remaining vacation is one
 * day (8,50 h) higher - a carry-over TimeLedger does not have, so "Adjust
 * carry-over" has something to do. The month-end payout of the
 * demo settings is booked as SAP does ("Umbuchung: GLZ-Saldo 10,00-" on the
 * last day), so the check shows it as covered. Fictitious data only.
 */

/** SAP's remaining vacation is this much higher than TimeLedger's (one day of carry-over). */
const VACATION_GAP_HC = 850

const WEEKDAY_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const LABEL: Record<Exclude<IntervalKind, 'office'>, string> = {
  homeoffice: 'Homeoffice',
  paidAbsence: 'Arztbesuch',
  flextime: 'Zeitausgle'
}
const ABSENCE_LABEL = {
  vacation: 'Urlaub',
  sick: 'Krank',
  flextime: 'Zeitausgle',
  otherPaid: 'Sonderurl'
}

function statementDay(
  date: IsoDate,
  entry: DayEntry | undefined,
  day: DayComputed
): StatementDay | null {
  const base = { date, lineNo: 0, targetHc: day.scheduleHc, creditedAltHc: null }
  const closed = (entry?.intervals ?? []).filter((iv) => iv.end !== null && iv.end > iv.start)
  if (day.holiday && closed.length === 0) {
    if (day.scheduleHc === 0) return null
    const label = `${day.holiday.key === 'nationalDay' ? 'Nat.' : 'Feie'}MA nicht anwesend`
    return {
      ...base,
      stampings: [],
      dayLabel: label,
      wholeDay: 'holiday',
      creditedHc: day.scheduleHc,
      flexHc: 0
    }
  }
  if (!day.hasTimeData) return null
  const credited = day.workedHc + day.absenceCreditHc
  if (closed.length === 0 && entry?.absence) {
    const wholeDay = entry.absence.type === 'otherPaid' ? 'other' : entry.absence.type
    const dayLabel = ABSENCE_LABEL[entry.absence.type]
    return {
      ...base,
      stampings: [],
      dayLabel,
      wholeDay,
      creditedHc: credited,
      flexHc: day.flexDeltaHc
    }
  }
  const stampings = closed.map((iv, i) => ({
    start: iv.start,
    end: iv.end,
    kind: iv.kind,
    label: iv.kind === 'office' ? (i === 0 ? (WEEKDAY_DE[day.weekday] ?? '') : '') : LABEL[iv.kind]
  }))
  return {
    ...base,
    stampings,
    creditedHc: credited,
    creditedAltHc: day.workOnlyHc,
    flexHc: day.flexDeltaHc
  }
}

/** Plain two-interval office/home-office days, Mon-Thu: where the deliberate differences go. */
function plainDays(days: StatementDay[]): StatementDay[] {
  return days.filter(
    (d) =>
      d.stampings.length >= 2 &&
      d.targetHc === 850 &&
      d.stampings.every((s) => s.kind === 'office' || s.kind === 'homeoffice')
  )
}

function transfer(date: IsoDate): Omit<StatementTransfer, 'hc'> {
  return { from: date, to: date, code: '0005', text: 'Umbuchung: GLZ-Saldo' }
}

export function demoSapPeriod(
  data: AppData,
  from: IsoDate,
  to: IsoDate,
  today: IsoDate
): StatementPeriod {
  const ctx = makeDayContext(data, today)
  const days: StatementDay[] = []
  let coreDay: { date: IsoDate; hc: number } | null = null
  for (const date of eachDay({ from, to })) {
    const entry = getDayEntry(data, date)
    const day = computeDay(date, entry, ctx)
    const sd = statementDay(date, entry, day)
    if (sd) days.push(sd)
    if (!coreDay && day.coreGaps.length > 0) {
      const min = day.coreGaps.reduce((s, g) => s + g.end - g.start, 0)
      coreDay = { date, hc: minutesToHc(min) }
    }
  }
  const plain = plainDays(days)
  const transfers: StatementPeriod['transfers'] = []
  const less = plain[2]
  if (less) {
    less.creditedHc! -= 25
    less.creditedAltHc! -= 25
    less.flexHc! -= 25
  }
  const transferDay = plain[Math.floor(plain.length / 2) + 1]
  if (transferDay) {
    transfers.push({ ...transfer(transferDay.date), hc: -500 })
    transferDay.flexHc! -= 500
  }
  // The monthly payout, on the month end (a weekend month end has no day line).
  for (const payout of payoutsBetween(data.settings.flextime, from, to)) {
    transfers.push({ ...transfer(payout.date), hc: -payout.hc })
    const day = days.find((d) => d.date === payout.date)
    if (day) day.flexHc = (day.flexHc ?? 0) - payout.hc
  }
  const lastEnd = (d: StatementDay): number => d.stampings[d.stampings.length - 1]!.end ?? 0
  const extra = plain.find((d) => d !== less && d !== transferDay && lastEnd(d) <= 16 * 60 + 55)
  if (extra) {
    const added = { start: 17 * 60 + 10, end: 17 * 60 + 40, kind: 'office' as const }
    const entry = getDayEntry(data, extra.date)!
    const day = computeDay(extra.date, { ...entry, intervals: [...entry.intervals, added] }, ctx)
    extra.stampings.push({ ...added, label: '' })
    extra.creditedHc = day.workedHc
    extra.creditedAltHc = day.workOnlyHc
    extra.flexHc = day.flexDeltaHc
  }
  const core =
    coreDay ?? (plain.length > 0 ? { date: plain[plain.length - 1]!.date, hc: 25 } : null)

  const flexStartHc = flextimeBalance(data, addDays(from, -1), today)
  const listed = new Set(days.map((d) => d.date))
  const offTable = transfers.filter((t) => !listed.has(t.from)).reduce((s, t) => s + t.hc, 0)
  return {
    from,
    to,
    days,
    flexStartHc,
    flexEndHc: days.reduce((s, d) => s + (d.flexHc ?? 0), flexStartHc + offTable),
    vacationRemainingHc: vacationRemainingAt(data, to, today) + VACATION_GAP_HC,
    transfers,
    wageTypes: core
      ? [{ code: '0KZV', text: 'Kernzeitverletzung', date: core.date, hc: core.hc }]
      : []
  }
}

/** The statement of the month before `today`'s month, as the browser preview's example. */
export function demoSapStatement(today: IsoDate): SapStatement {
  const data = createDemoData(today)
  const from = addMonths(startOfMonth(today), -1)
  return { periods: [demoSapPeriod(data, from, endOfMonth(from), today)], warnings: [] }
}

/** The example as text (what the file dialog would read). Fictitious: Jane Doe, 1234. */
export function demoSapStatementText(today: IsoDate): string {
  const printed = addDays(endOfMonth(addMonths(startOfMonth(today), -1)), 5)
  return writeSapStatement(demoSapStatement(today), {
    printed: `${printed.slice(8)}.${printed.slice(5, 7)}.${printed.slice(0, 4)}`,
    name: 'Doe Jane',
    personnelNo: '00001234',
    costCenter: '4711'
  })
}
