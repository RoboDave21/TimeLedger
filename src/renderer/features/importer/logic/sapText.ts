/**
 * Plain sentences for the SAP time statement check: what differs on a day
 * ("SAP credited 0.25 h less", "SAP has another interval 17:10-17:40") and
 * why no fix is offered. The language is the first parameter.
 * See docs/features/sap-statement-check.md.
 */
import type { DayCheck, DayDiff, DayKindName, Span } from '@shared/importers'
import type { AbsenceType, IntervalKind, Language } from '@shared/types'
import { sapReasonCheck } from '@renderer/common/SapDifference/sapDiffText'
import { formatFor, translatorFor } from '@renderer/i18n'

const INTERVAL_KIND_KEY = {
  office: 'days.office',
  homeoffice: 'days.homeoffice',
  businessTrip: 'days.businessTrip',
  passiveTravel: 'days.passiveTravel',
  training: 'days.training',
  paidAbsence: 'days.doctor',
  flextime: 'days.flextime',
  vacation: 'days.vacation',
  sick: 'days.sick'
} as const

/** The SAP check's name of a TimeLedger absence type ("other paid" = "other absence"). */
export function absenceKindName(
  type: AbsenceType
): Exclude<DayKindName, 'work' | 'holiday' | 'none'> {
  return type === 'otherPaid' ? 'other' : type
}

function spanText(lang: Language, s: Span): string {
  const f = formatFor(lang)
  const end = s.end === null ? translatorFor(lang)('importer.gfos.open') : f.clock(s.end)
  return `${f.clock(s.start)}-${end}`
}

function kindText(lang: Language, kind: IntervalKind): string {
  return translatorFor(lang)(INTERVAL_KIND_KEY[kind])
}

function dayKindText(lang: Language, kind: DayKindName, label?: string): string {
  if (kind === 'other' && label) return label
  return translatorFor(lang)(`sapCheck.kinds.${kind}`)
}

export function diffText(lang: Language, diff: DayDiff): string {
  const t = translatorFor(lang)
  const f = formatFor(lang)
  const span = (s: Span): string => spanText(lang, s)
  switch (diff.kind) {
    case 'extraInSap': {
      const kind =
        diff.sapKind === null
          ? diff.label
          : diff.sapKind === 'office'
            ? ''
            : kindText(lang, diff.sapKind)
      return kind
        ? t('sapCheck.diffs.extraInSapKind', { range: span(diff.range), kind })
        : t('sapCheck.diffs.extraInSap', { range: span(diff.range) })
    }
    case 'extraInApp':
      return t('sapCheck.diffs.extraInApp', { range: span(diff.range) })
    case 'times':
      return t('sapCheck.diffs.times', { app: span(diff.app), sap: span(diff.sap) })
    case 'intervalKind':
      return t('sapCheck.diffs.intervalKind', {
        range: span(diff.range),
        sap: kindText(lang, diff.sapKind),
        app: kindText(lang, diff.appKind)
      })
    case 'missingTimes':
      return t('sapCheck.diffs.missingTimes', { ranges: diff.ranges.map(span).join(', ') })
    case 'notInSap':
      return t('sapCheck.diffs.notInSap', { ranges: diff.ranges.map(span).join(', ') })
    case 'emptyInApp':
      return t('sapCheck.diffs.emptyInApp')
    case 'dayKind':
      return t('sapCheck.diffs.dayKind', {
        sap: dayKindText(lang, diff.sap, diff.sapLabel),
        app: dayKindText(lang, diff.app)
      })
    case 'credited': {
      const gap = diff.sapHc - diff.appHc
      const hours = f.hours(Math.abs(gap))
      if (diff.manualMin !== undefined) {
        const minutes = f.minutes(diff.manualMin)
        const key =
          gap < 0 ? 'sapCheck.diffs.creditedManualLess' : 'sapCheck.diffs.creditedManualMore'
        return t(key, { minutes, hours })
      }
      const key = gap < 0 ? 'sapCheck.diffs.creditedLess' : 'sapCheck.diffs.creditedMore'
      return t(key, { hours })
    }
    case 'flextime': {
      const gap = diff.sapHc - diff.appHc
      const key = gap < 0 ? 'sapCheck.diffs.flextimeLower' : 'sapCheck.diffs.flextimeHigher'
      const text = t(key, { hours: f.hours(Math.abs(gap)) })
      if (diff.transferHc === 0) return text
      return `${text} ${t('sapCheck.diffs.transferNote', { hours: f.signedHours(diff.transferHc) })}`
    }
    case 'target':
      return t('sapCheck.diffs.target', { sap: f.hours(diff.sapHc), app: f.hours(diff.appHc) })
    case 'coreTime':
      return t('sapCheck.diffs.coreTime', { hours: f.hours(diff.hc) })
  }
}

/** A kind-only day in one line: "13:30-16:30: Home office in SAP instead of Office". */
export function kindOnlyText(lang: Language, diffs: readonly DayDiff[]): string {
  const t = translatorFor(lang)
  return diffs
    .flatMap((d) =>
      d.kind === 'intervalKind'
        ? [
            t('sapCheck.kindOnly.item', {
              range: spanText(lang, d.range),
              sap: kindText(lang, d.sapKind),
              app: kindText(lang, d.appKind)
            })
          ]
        : []
    )
    .join(', ')
}

/** One sentence of a row; `reason` = the quieter second sentence naming why. */
export interface Sentence {
  text: string
  reason?: boolean
}

/**
 * The sentences of one difference: a credited difference with a known reason
 * gets it as a second sentence ("Reason: SAP did not cut after 19:00 - your
 * rules cut 24 min", the same reason as in the Timesheet).
 */
export function diffSentences(lang: Language, diff: DayDiff): Sentence[] {
  const main = { text: diffText(lang, diff) }
  if (diff.kind !== 'credited' || !diff.reason) return [main]
  return [main, { text: sapReasonCheck(lang, diff.reason, diff.sapHc - diff.appHc), reason: true }]
}

/** SAP's core time already named: as a difference or as the reason of the credited gap. */
const namesCoreTime = (diffs: readonly DayDiff[]): boolean =>
  diffs.some(
    (d) => d.kind === 'coreTime' || (d.kind === 'credited' && d.reason?.kind === 'coreTime')
  )

/** The sentences of a list of differences, plus SAP's core-time note when not already named. */
export function sentencesOf(
  lang: Language,
  diffs: readonly DayDiff[],
  coreViolationHc: number
): Sentence[] {
  const out = diffs.flatMap((d) => diffSentences(lang, d))
  if (coreViolationHc > 0 && !namesCoreTime(diffs)) {
    const hours = formatFor(lang).hours(coreViolationHc)
    out.push({ text: translatorFor(lang)('sapCheck.diffs.coreViolation', { hours }) })
  }
  return out
}

/** Every sentence of a day as text. */
export function daySentences(lang: Language, day: DayCheck): string[] {
  return sentencesOf(lang, day.diffs, day.coreViolationHc).map((s) => s.text)
}
