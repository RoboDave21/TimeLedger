/**
 * Parts of "What else happens" (sapImportOther.ts): the vacation and the
 * skipped section, and the helper that picks the "...One" text for a count.
 * The language is the first parameter.
 */
import { toIsoDate } from '@shared/calendar'
import type { SapImportPreview } from '@shared/importers'
import type { Language } from '@shared/types'
import { formatFor, translatorFor, type MessageKey } from '@renderer/i18n'
import { monthYearOf } from './sapImportText'

export interface OtherSection {
  key: 'kinds' | 'flextime' | 'vacation' | 'skipped'
  main: string
  details: string[]
}

/** One sentence chosen by count: the "...One" key for 1. */
export function counted(
  lang: Language,
  key: MessageKey,
  count: number,
  params: Record<string, string> = {}
): string {
  const t = translatorFor(lang)
  return count === 1 ? t(`${key}One` as MessageKey, params) : t(key, { ...params, count })
}

/** "2024/25": a vacation year named by its start and end year. */
function vacationYearName(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`
}

export function vacation(lang: Language, p: SapImportPreview): OtherSection {
  const t = translatorFor(lang)
  const f = formatFor(lang)
  const v = p.vacation
  const dayText = (md: { month: number; day: number }) =>
    f.dayAndMonth(toIsoDate(2025, md.month, md.day))
  const main = v.yearStartChange
    ? t('sapImport.other.yearStartChange', {
        new: dayText(v.yearStartChange.new),
        old: dayText(v.yearStartChange.old)
      })
    : ''
  const hours = f.hours(v.entitlementHc)
  const details = [
    v.yearsSet > 0
      ? counted(lang, 'sapImport.other.entitlement', v.yearsSet, { hours })
      : t('sapImport.other.entitlementNone', { hours })
  ]
  if (v.extraCount > 0)
    details.push(
      counted(lang, 'sapImport.other.extra', v.extraCount, {
        hours: f.hours(v.extraHc),
        note: t('sapImport.notes.vacationExtra')
      })
    )
  if (v.otherEntitlementYears.length > 0)
    details.push(
      t('sapImport.other.otherEntitlement', {
        years: v.otherEntitlementYears.map(vacationYearName).join(', ')
      })
    )
  if (v.protectedWithDifferences > 0)
    details.push(counted(lang, 'sapImport.other.protectedYears', v.protectedWithDifferences))
  for (const r of v.lateReprints)
    details.push(
      t('sapImport.other.lateReprint', {
        date: f.dayMonthYear(r.printed),
        years:
          r.fromYear === r.toYear
            ? String(r.fromYear)
            : f.range(String(r.fromYear), String(r.toYear))
      })
    )
  return { key: 'vacation', main: main || details.shift()!, details }
}

export function skipped(
  lang: Language,
  p: SapImportPreview,
  labels: readonly string[],
  unreadable: readonly string[]
): OtherSection {
  const t = translatorFor(lang)
  const s = p.totals.skipped
  const days = [
    ...(s.provisional > 0 ? [counted(lang, 'sapImport.other.provisional', s.provisional)] : []),
    ...(s.warning > 0 ? [counted(lang, 'sapImport.other.warning', s.warning)] : []),
    ...(s.unknownLabel > 0
      ? [
          counted(lang, 'sapImport.other.unknownLabel', s.unknownLabel, {
            labels: labels.join(', ')
          })
        ]
      : []),
    ...(s.noLabel > 0 ? [counted(lang, 'sapImport.other.noLabel', s.noLabel)] : []),
    ...(p.missingMonths.length > 0
      ? [
          t('sapImport.other.missing', {
            months: p.missingMonths.map((m) => monthYearOf(lang, m)).join(', ')
          })
        ]
      : [])
  ]
  const details = [
    ...(p.duplicateMonths.length > 0
      ? [counted(lang, 'sapImport.other.duplicates', p.duplicateMonths.length)]
      : []),
    ...(unreadable.length > 0
      ? [
          counted(lang, 'sapImport.other.unreadable', unreadable.length, {
            names: unreadable.join(', ')
          })
        ]
      : [])
  ]
  const main =
    days.length > 0 ? days.join(' · ') : (details.shift() ?? t('sapImport.other.nothingSkipped'))
  return { key: 'skipped', main, details }
}
