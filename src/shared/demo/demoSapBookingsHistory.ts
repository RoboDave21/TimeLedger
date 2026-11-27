import { periodForMonth, periodForWeek, periodLabel } from '../booking/period'
import { addDays, toIsoDate, yearOf } from '../calendar/dates'
import { isoWeekOf, mondayOfIsoWeek } from '../calendar/isoWeek'
import type { IsoDate } from '../types'
import { sapBookingsText, type SapBookingsSampleRow } from './demoSapBookings'
import { createRng, type Rng } from './rng'

/**
 * Fictitious SAP booked-hours files of old years for the browser preview
 * (Import > SAP bookings with `?demoBookings`): one file per calendar week,
 * named like the owner's ("SAP_gebuchte_Stunden_2024-08_KW34_<document>.txt",
 * the month of the week's Thursday), with
 * - weeks 27-45 two years back (no worked hours there in the demo: spread by
 *   target), a week across two months, one week with two documents, one file
 *   whose name says another week than its booking texts;
 * - receivers the demo knows (sub-positions, an offer, a development
 *   project, meetings on the cost center) and some it does not know;
 * - a month file after the weeks with a week file at its edge (the switch
 *   from weekly to monthly booking: the week keeps its days in the month), and
 *   two recent weeks the demo has worked hours for (spread by them, hours
 *   already entered).
 * All numbers are made up.
 */

const SEED = 0x5ab0c4
const KNOWN = ['AF100700.3.00.07', 'AF100700.3.00.05.02', 'AF100800.3.00.07', 'OF300100.001']
const UNKNOWN = ['AG100940.001', 'EN500100.010', 'MAG100950.020', 'AF100977.3.00.07']

interface DemoFile {
  fileName: string
  text: string
}

/** Hours as SAP prints them ("12,500"). */
function sapHours(hc: number): string {
  return `${Math.floor(hc / 100)},${String(hc % 100).padStart(2, '0')}0`
}

/** `total` + 1.5 h meetings on a few receivers; `unknownShare` of the lines go to receivers the demo does not know. */
function weekRows(
  rng: Rng,
  text: string,
  unknownShare: number,
  total = 3850
): SapBookingsSampleRow[] {
  const rows: SapBookingsSampleRow[] = []
  let left = total
  const count = rng.int(3, 5)
  for (let i = 0; i < count && left > 0; i++) {
    const hc = i === count - 1 ? left : Math.min(left, rng.int(4, 14) * 50)
    left -= hc
    const code = rng.chance(unknownShare) ? rng.pick(UNKNOWN) : rng.pick(KNOWN)
    rows.push({ code, hours: sapHours(hc), text })
  }
  rows.push({ code: '4711', hours: '1,500', text: `${text} - Meetings` })
  return rows
}

let documentNo = 123456700

function weekFile(
  rng: Rng,
  year: number,
  week: number,
  textWeek = week,
  unknownShare = 0.3,
  total = 3850
): DemoFile {
  const monday = mondayOfIsoWeek(year, week)
  const month = addDays(monday, 3).slice(0, 7)
  const textMonday = mondayOfIsoWeek(year, textWeek)
  const text = `Doe: ${periodLabel(periodForWeek(textMonday), 'de')}`
  documentNo += rng.int(3, 40)
  return {
    fileName: `SAP_gebuchte_Stunden_${month}_KW${String(week).padStart(2, '0')}_${documentNo}.txt`,
    text: sapBookingsText(weekRows(rng, text, unknownShare, total))
  }
}

export function demoSapBookingsHistoryFiles(today: IsoDate): DemoFile[] {
  const rng = createRng(SEED)
  documentNo = 123456700
  const year = yearOf(today) - 2
  const files: DemoFile[] = []
  for (let week = 27; week <= 45; week++) {
    if (week === 38) continue
    // The file of week 37 says week 38 in its booking texts (they win).
    files.push(week === 37 ? weekFile(rng, year, 37, 38) : weekFile(rng, year, week))
    // A second document for week 40: the two files add up.
    if (week === 40) files.push(weekFile(rng, year, 40))
  }
  const december = toIsoDate(year, 12, 1)
  const monthText = `Doe: ${periodLabel(periodForMonth(december), 'de')}`
  documentNo += 977
  files.push({
    fileName: `SAP_gebuchte_Stunden_${december.slice(0, 7)}_${documentNo}.txt`,
    text: sapBookingsText(weekRows(rng, monthText, 0.5).map((r) => ({ ...r, text: monthText })))
  })
  // The week reaching into December (or, when 1 Dec is a Monday, out of it at its end).
  const edge = isoWeekOf(december)
  const edgeWeek =
    mondayOfIsoWeek(edge.year, edge.week) < december ? edge : isoWeekOf(toIsoDate(year, 12, 31))
  files.push(weekFile(rng, edgeWeek.year, edgeWeek.week))
  // Two recent weeks the demo has worked hours for (less than worked: "ok").
  for (const back of [11, 10]) {
    const { year: y, week } = isoWeekOf(addDays(today, -7 * back))
    files.push(weekFile(rng, y, week, week, 0, 2500))
  }
  return files
}
