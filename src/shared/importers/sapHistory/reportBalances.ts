import { h, hOrDash, list } from './reportFormat'
import type { FlexMonth, HistoryReport } from './types'

/** The balance part of the analysis text: flextime chain, vacation, short-time work, labels. */

const STEP_TEXT = { continues: 'continues', resetTo40: 'reset to 40', other: 'other' } as const

function flexRow(m: FlexMonth): string {
  const transfers = m.transfers.map(
    (t) => `${t.date} ${h(t.hc)} -> ${hOrDash(t.balanceAfterHc)} (${t.kind})`
  )
  const step = m.next
    ? `next start ${h(m.next.gapHc)} (${STEP_TEXT[m.next.kind]})`
    : 'next month not in the files'
  const own =
    m.ownMismatchHc !== null && m.ownMismatchHc !== 0
      ? `, own chain off by ${h(m.ownMismatchHc)}`
      : ''
  return `${m.month}: start ${hOrDash(m.startHc)}, end ${hOrDash(m.endHc)}${own}; transfers ${list(transfers)}; ${step}`
}

function flexLines(report: HistoryReport): string[] {
  const months = report.flex
  const notable = months.filter(
    (m) =>
      m.transfers.length > 0 ||
      (m.ownMismatchHc ?? 0) !== 0 ||
      (m.next !== null && m.next.kind !== 'continues')
  )
  const count = (k: keyof typeof STEP_TEXT): number =>
    months.filter((m) => m.next?.kind === k).length
  const kinds = { payout: 0, resetTo40: 0, other: 0 }
  for (const m of months) for (const t of m.transfers) kinds[t.kind]++
  return [
    '',
    '== Flextime chain (SAP balances) ==',
    `${months.length} months; next month's start: continues ${count('continues')}, reset to 40 ${count('resetTo40')}, ` +
      `other ${count('other')}, next month missing ${months.filter((m) => m.next === null).length}`,
    `Transfers: monthly payout ${kinds.payout}, reset to 40 ${kinds.resetTo40}, other ${kinds.other}`,
    `Months with transfers, a chain gap or a step (the others just continue):`,
    ...notable.map((m) => `  ${flexRow(m)}`)
  ]
}

function vacationLines(report: HistoryReport): string[] {
  const byYear = new Map<string, string[]>()
  for (const v of report.vacation) {
    const y = v.month.slice(0, 4)
    byYear.set(y, [...(byYear.get(y) ?? []), `${v.month.slice(5)}: ${hOrDash(v.remainingHc)}`])
  }
  const jumps = report.vacation
    .filter((v) => v.jumpHc !== null)
    .map((v) => `${v.month} +${h(v.jumpHc!)}`)
  return [
    '',
    '== Remaining vacation at the end of each month (SAP, hours) ==',
    ...[...byYear].map(([y, values]) => `${y}  ${values.join('  ')}`),
    `Rises (new entitlement): ${list(jumps)}`
  ]
}

function countLines(report: HistoryReport): string[] {
  const short = Object.entries(report.shortTimeByMonth).map(
    ([m, v]) => `${m}: ${v.days} days${v.kuaHc !== null ? `, KUA STD. ${h(v.kuaHc)} h` : ''}`
  )
  return [
    '',
    '== Short-time work (Kurzarbeit) ==',
    `Status "KUA Kurzarbeit" since: ${report.shortTimeSince ?? 'not in the files'}`,
    ...(short.length > 0 ? short.map((s) => `  ${s}`) : ['  no short-time days']),
    '',
    '== Days with a recognised label, per year ==',
    ...report.years.map(
      (y) =>
        `${y.year}: business trip ${y.labelDays.businessTrip}, passive travel ${y.labelDays.passiveTravel}, ` +
        `training ${y.labelDays.training}, short-time ${y.shortTimeDays}`
    )
  ]
}

export function balanceLines(report: HistoryReport): string[] {
  return [...flexLines(report), ...vacationLines(report), ...countLines(report)]
}
