/**
 * "What else happens" below the year table of Import > SAP time statements:
 * kinds of days, flextime, vacation and what is skipped, each as one main
 * sentence and quieter detail lines. The language is the first parameter.
 * Doc: docs/features/sap-old-years-import.md.
 */
import type { FlexCorrectionReason, SapImportPreview } from '@shared/importers'
import type { AbsenceType, Language, StatementLabelKind } from '@shared/types'
import { formatFor, translatorFor, type MessageKey } from '@renderer/i18n'
import { counted, skipped, vacation, type OtherSection } from './sapImportOtherParts'
import { flexNoteText } from './sapImportText'

export type { OtherSection }

const ABSENCE_KEY: Record<AbsenceType, MessageKey> = {
  vacation: 'days.vacation',
  sick: 'days.sick',
  flextime: 'days.flextime',
  shortTime: 'days.shortTime',
  training: 'days.training',
  otherPaid: 'days.other'
}
/** Kinds of days named in the summary; passive-travel days are counted under business trip. */
const LABEL_KEY: [StatementLabelKind, MessageKey][] = [
  ['businessTrip', 'days.businessTrip'],
  ['training', 'days.training']
]
/** Correction reasons in the order they are counted (the junction has its own sentence). */
const REASONS: FlexCorrectionReason[] = ['resetTo40', 'recalculation', 'missingMonth', 'transfer']

function kinds(lang: Language, p: SapImportPreview): OtherSection {
  const t = translatorFor(lang)
  const labels = LABEL_KEY.filter(([k]) => p.totals.labelDays[k] > 0).map(([k, key]) =>
    counted(lang, 'sapImport.other.labelDays', p.totals.labelDays[k], { kind: t(key) })
  )
  const whole = (Object.keys(ABSENCE_KEY) as AbsenceType[])
    .filter((k) => (p.totals.absenceDays[k] ?? 0) > 0)
    .map((k) =>
      t('sapImport.other.wholeDay', {
        kind: t(ABSENCE_KEY[k]),
        count: p.totals.absenceDays[k] ?? 0
      })
    )
  const { added, removed, removedDates } = p.holidays
  const f = formatFor(lang)
  return {
    key: 'kinds',
    main: [t('sapImport.other.kindsTimes'), ...labels].join(' · '),
    details: [
      ...(whole.length > 0 ? [t('sapImport.other.wholeDays', { list: whole.join(' · ') })] : []),
      added + removed > 0
        ? t('sapImport.other.holidaysChanged', { added, removed })
        : t('sapImport.other.holidays'),
      ...(removedDates.length > 0
        ? [
            t('sapImport.other.holidaysRemoved', {
              dates: removedDates.map((d) => f.dayMonthYear(d)).join(', ')
            })
          ]
        : [])
    ]
  }
}

function flextime(lang: Language, p: SapImportPreview): OtherSection {
  const t = translatorFor(lang)
  const f = formatFor(lang)
  const start = p.flextimeStart
  if (!start) return { key: 'flextime', main: t('sapImport.other.flexNone'), details: [] }
  const details: string[] = []
  // The amounts paid, each once in order ("5 h, 10 h"); a 0 h row stops the payout.
  const amounts = [...new Set(p.payoutAmounts.filter((hc) => hc > 0))].map(
    (hc) => `${f.hours(hc, { trimZeros: true })} h`
  )
  const payoutLine = [
    ...(amounts.length > 0 ? [t('sapImport.other.payouts', { amounts: amounts.join(', ') })] : []),
    ...(p.payoutSkips > 0 ? [counted(lang, 'sapImport.other.payoutSkips', p.payoutSkips)] : [])
  ]
  if (payoutLine.length > 0) details.push(payoutLine.join(' · '))
  const list = REASONS.filter((r) => p.flexCorrections[r] > 0).map((r) =>
    t('sapImport.other.correctionCount', {
      count: p.flexCorrections[r],
      reason: r === 'missingMonth' ? t('sapImport.other.monthMissing') : reasonName(lang, r)
    })
  )
  if (list.length > 0) details.push(t('sapImport.other.corrections', { list: list.join(' · ') }))
  if (p.junctionHc !== 0)
    details.push(
      t('sapImport.other.junction', {
        date: f.dayMonthYear(start.old.date),
        note: t('sapImport.notes.junction'),
        hours: f.signedHours(p.junctionHc)
      })
    )
  return {
    key: 'flextime',
    main: t('sapImport.other.flexStart', {
      date: f.dayMonthYear(start.new.date),
      hours: f.signedHours(start.new.balanceHc),
      oldDate: f.dayMonthYear(start.old.date),
      oldHours: f.signedHours(start.old.balanceHc)
    }),
    details
  }
}

function reasonName(lang: Language, reason: FlexCorrectionReason): string {
  const t = translatorFor(lang)
  if (reason === 'transfer') return t('sapImport.other.transferReason')
  return flexNoteText(lang, { date: '', hc: 0, reason })
}

export function otherSections(
  lang: Language,
  preview: SapImportPreview,
  labels: readonly string[],
  unreadable: readonly string[]
): OtherSection[] {
  return [
    kinds(lang, preview),
    flextime(lang, preview),
    vacation(lang, preview),
    skipped(lang, preview, labels, unreadable)
  ]
}
