/**
 * Sentences of the year table of Import > SAP time statements: what was
 * skipped, how the rules calculate, the flextime step at a month boundary in
 * words ("Payout 20 h · Reset to 40 h -8.20 h"), a missing month - and the
 * notes the import stores (`SapImportTexts`). The language is the first
 * parameter. Doc: docs/features/sap-old-years-import.md.
 */
import type { DayCounts, FlexCorrectionPlan, MonthPreview, SapImportTexts } from '@shared/importers'
import type { Language } from '@shared/types'
import { formatFor, translatorFor } from '@renderer/i18n'
import { otherSkippedCount } from './sapImportModel'

const DASH = '–'

/** "2025-02" -> "February" (the year shows around it). */
export function monthNameOf(lang: Language, month: string): string {
  return formatFor(lang).monthName(Number(month.slice(5, 7)))
}

/** "2025-02" -> "February 2025" */
export function monthYearOf(lang: Language, month: string): string {
  return formatFor(lang).monthYear(Number(month.slice(0, 4)), Number(month.slice(5, 7)))
}

/** The months in a note: "February 2025", "February 2025 – March 2025". */
function monthsText(lang: Language, months: readonly string[]): string {
  const first = monthYearOf(lang, months[0] ?? '')
  if (months.length <= 1) return first
  return formatFor(lang).range(first, monthYearOf(lang, months[months.length - 1]!))
}

/** The note of a flextime correction the import writes ("Reset to 40 h", "February 2025 missing"). */
export function flexNoteText(lang: Language, c: FlexCorrectionPlan): string {
  const t = translatorFor(lang)
  switch (c.reason) {
    case 'resetTo40':
      return t('sapImport.notes.resetTo40')
    case 'missingMonth': {
      const months = c.months ?? []
      const key =
        months.length > 1 ? 'sapImport.notes.missingMonths' : 'sapImport.notes.missingMonth'
      return t(key, { months: monthsText(lang, months) })
    }
    case 'recalculation':
      return t('sapImport.notes.recalculation')
    case 'transfer':
      return c.text ?? ''
    case 'junction':
      return t('sapImport.notes.junction')
  }
}

/** Notes and holiday names the import stores, in the given language. */
export function sapImportTexts(lang: Language): SapImportTexts {
  const t = translatorFor(lang)
  return {
    flexNote: (c) => flexNoteText(lang, c),
    vacationExtraNote: () => t('sapImport.notes.vacationExtra'),
    holidayName: (_date, sapLabel) => {
      // "BetrMA nicht anwesend" -> "Betr": SAP's own short name of the day.
      const label = sapLabel.replace(/MA nicht anwesend$/i, '').trim()
      return label ? t('sapImport.notes.holidayLabel', { label }) : t('sapImport.notes.holiday')
    },
    sapLabelNote: (label) => t('sapImport.notes.sapLabel', { label })
  }
}

/** The "Skipped" cell of a year: "February missing · 4 provisional days", or a dash. */
export function skippedCellText(
  lang: Language,
  counts: DayCounts,
  missingMonths: readonly string[]
): string {
  const t = translatorFor(lang)
  const parts: string[] = []
  if (missingMonths.length === 1)
    parts.push(t('sapImport.skipped.missing', { month: monthNameOf(lang, missingMonths[0]!) }))
  else if (missingMonths.length > 1)
    parts.push(t('sapImport.skipped.missingMany', { count: missingMonths.length }))
  const provisional = counts.skipped.provisional
  if (provisional > 0)
    parts.push(
      provisional === 1
        ? t('sapImport.skipped.provisionalOne')
        : t('sapImport.skipped.provisional', { count: provisional })
    )
  const other = otherSkippedCount(counts)
  if (other > 0)
    parts.push(
      other === 1 ? t('sapImport.skipped.otherOne') : t('sapImport.skipped.other', { count: other })
    )
  return parts.length > 0 ? parts.join(' · ') : DASH
}

/** The total row's "Skipped": "9 days, 1 month". */
export function skippedTotalText(lang: Language, counts: DayCounts, missing: number): string {
  const t = translatorFor(lang)
  const days = counts.skipped.provisional + otherSkippedCount(counts)
  const parts: string[] = []
  if (days > 0)
    parts.push(
      days === 1 ? t('sapImport.skipped.daysOne') : t('sapImport.skipped.days', { count: days })
    )
  if (missing > 0)
    parts.push(
      missing === 1
        ? t('sapImport.skipped.monthsOne')
        : t('sapImport.skipped.months', { count: missing })
    )
  return parts.length > 0 ? parts.join(', ') : DASH
}

/** "all the same" / "3 days differ" for the imported days; '' when no clock times are imported. */
export function rulesText(lang: Language, counts: DayCounts): string {
  const t = translatorFor(lang)
  if (counts.timesDays === 0) return ''
  const n = counts.ruleDiffDays
  if (n === 0) return t('sapImport.rules.allSame')
  return n === 1 ? t('sapImport.rules.differOne') : t('sapImport.rules.differ', { count: n })
}

/** "compared: 2 days differ" for days already in TimeLedger; '' when there are none. */
export function comparedText(lang: Language, counts: DayCounts): string {
  const t = translatorFor(lang)
  if (counts.existingDays === 0) return ''
  const n = counts.existingDiffer
  if (n === 0) return t('sapImport.rules.comparedSame')
  return n === 1 ? t('sapImport.rules.comparedOne') : t('sapImport.rules.compared', { count: n })
}

/**
 * What happens at the month's end, in words: the payout, the corrections
 * dated in the month, and in September the vacation entitlement.
 */
export function monthStepText(lang: Language, m: MonthPreview, entitlementHc: number): string {
  const t = translatorFor(lang)
  const f = formatFor(lang)
  const parts: string[] = []
  const step = m.flex
  if (step && m.state !== 'missing') {
    if (step.payoutHc > 0)
      parts.push(
        t('sapImport.month.payout', { hours: f.hours(step.payoutHc, { trimZeros: true }) })
      )
    else if (step.skipped) parts.push(t('sapImport.month.noPayout'))
  }
  for (const c of step?.corrections ?? [])
    parts.push(
      t('sapImport.month.correction', { note: flexNoteText(lang, c), hours: f.signedHours(c.hc) })
    )
  const vy = m.vacationYear
  if (vy && vy.status === 'set') {
    const hours = f.hours(entitlementHc)
    parts.push(
      vy.extraHc > 0
        ? t('sapImport.month.entitlementExtra', { hours, extra: f.hours(vy.extraHc) })
        : t('sapImport.month.entitlement', { hours })
    )
  }
  return parts.join(' · ')
}

/**
 * The row of a missing month: the days stay empty; when the next month has
 * the correction that explains it, say where it goes.
 */
export function missingMonthText(lang: Language, m: MonthPreview, next?: MonthPreview): string {
  const t = translatorFor(lang)
  const c = next?.flex?.corrections.find(
    (x) => x.reason === 'missingMonth' && x.months?.includes(m.month)
  )
  if (!next || !c) return t('sapImport.month.missing')
  return t('sapImport.month.missingNext', {
    month: monthNameOf(lang, m.month),
    note: flexNoteText(lang, c),
    next: monthNameOf(lang, next.month)
  })
}
