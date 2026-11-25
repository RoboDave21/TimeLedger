import type { Settings } from '../../types'
import { balanceLines } from './reportBalances'
import { h, list } from './reportFormat'
import type { DiffReason, EdgeCount, HistoryReport, RuleStats } from './types'

/**
 * The analysis as plain text for the terminal: files, coverage and the rule
 * comparison (here), balances and counts (`reportBalances.ts`). Only counts,
 * hours, months and dates - never clock times of a day, names or label text.
 */

const REASON_TEXT: Record<DiffReason, string> = {
  breakDeduction: 'break deduction',
  beforeFrame: 'cut before the frame start',
  afterFrame: 'cut after the frame end',
  coreTime: 'core-time deduction',
  other: 'other'
}

const clock = (min: number | null): string =>
  min === null
    ? 'none'
    : `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/** The rule settings used (these are settings, not anybody's clock times). */
function rulesLine(settings: Settings, given: boolean): string {
  const r = settings.timeRules
  return (
    `Rules (${given ? 'from the settings file' : 'defaults'}): frame ${clock(r.frameStart)}-${clock(r.frameEnd)}, ` +
    `minimum break Mon-Sun ${r.minBreakByWeekday.join('/')} min after ${clock(r.breakAppliesAfter)} h, ` +
    `break window ${clock(r.breakWindowStart)}-${clock(r.breakWindowEnd)}`
  )
}

function fileLines(report: HistoryReport): string[] {
  const out = ['', '== Files (numbered in file-name order) ==']
  for (const f of report.files) {
    const periods = f.periods.map(
      (p) =>
        `${p.from}..${p.to} printed ${p.printed ?? '?'}, layout ${p.layout ?? '?'}: ` +
        `${p.days} days, ${p.stampedDays} stamped, ${p.provisionalDays} provisional`
    )
    const warnings = Object.entries(f.warnings).map(([code, n]) => `${code} ${n}`)
    out.push(`File ${f.index}:${periods.length > 0 ? '' : ' no period found'}`)
    for (const p of periods) out.push(`  ${p}`)
    out.push(`  warnings: ${list(warnings)}`)
  }
  return out
}

function coverageLines(report: HistoryReport): string[] {
  const c = report.coverage
  return [
    '',
    '== Coverage ==',
    `Months ${c.first ?? '-'} .. ${c.last ?? '-'}: ${c.present.length} present, ${c.missing.length} missing`,
    `Missing: ${list(c.missing)}`,
    ...c.duplicates.map(
      (d) =>
        `Same period ${d.from}..${d.to} in files ${d.files.join(', ')}: kept file ${d.kept} (${d.reason})`
    ),
    `Months in more than one kept period: ${list(c.overlapping)}`,
    `Months still with provisional (planned) days: ${list(c.withProvisional)}`
  ]
}

function edgeText(name: string, e: EdgeCount): string {
  return (
    `  ${name}: ${e.days} days - SAP cut nothing ${e.sapCutNothing}, same as TimeLedger ${e.sapCutSame}, ` +
    `SAP cut more ${e.sapCutMore}, other ${e.other}`
  )
}

function statsLines(s: RuleStats): string[] {
  const compared = s.stampedDays - s.skipped
  const out = [
    `${s.key}: ${s.stampedDays} stamped days, ${s.skipped} skipped (parser warning), ` +
      `${s.agree} of ${compared} agree, ${compared - s.agree} differ`
  ]
  for (const [reason, text] of Object.entries(REASON_TEXT) as [DiffReason, string][]) {
    const c = s.reasons[reason]
    if (c.sapMore.days + c.sapLess.days === 0) continue
    const extra =
      reason === 'other' && s.otherWithLabel > 0
        ? ` (${s.otherWithLabel} with a trip/travel/training label)`
        : ''
    out.push(
      `  ${text}: SAP more ${c.sapMore.days} days / ${h(c.sapMore.hc)} h, ` +
        `SAP less ${c.sapLess.days} days / ${h(c.sapLess.hc)} h${extra}`
    )
  }
  if (s.afterFrame.days > 0) out.push(edgeText('stamped after the frame end', s.afterFrame))
  if (s.beforeFrame.days > 0) out.push(edgeText('stamped before the frame start', s.beforeFrame))
  const l = s.lunch
  if (l.days > 0)
    out.push(
      `  through the break window with a short break (no frame cut): ${l.days} days - same ${l.same}, ` +
        `SAP deducted more ${l.sapDeductedMore.days} (${h(l.sapDeductedMore.hc)} h), ` +
        `less ${l.sapDeductedLess.days} (${h(l.sapDeductedLess.hc)} h)`
    )
  return out
}

export interface ReportOptions {
  settingsGiven: boolean
  byMonth: boolean
}

export function reportText(report: HistoryReport, settings: Settings, opts: ReportOptions): string {
  const rules = opts.byMonth ? report.rulesByMonth : report.rulesByYear
  return [
    'SAP history analysis (aggregates only)',
    rulesLine(settings, opts.settingsGiven),
    ...fileLines(report),
    ...coverageLines(report),
    '',
    `== TimeLedger rules vs SAP credited time, per ${opts.byMonth ? 'month' : 'year'} ==`,
    '(stamped final days; the reason is the first rule variant that makes the figures agree)',
    ...rules.flatMap(statsLines),
    ...balanceLines(report)
  ].join('\n')
}
