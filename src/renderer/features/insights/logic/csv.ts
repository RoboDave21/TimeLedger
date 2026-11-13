/**
 * The "All projects" table as CSV for Excel: semicolon-separated (what a
 * German Excel expects), hours with the language's decimal separator and no
 * thousands separator, shares as whole numbers, dates as YYYY-MM-DD (Excel
 * reads them as dates in both languages), Windows line ends. The data
 * layer's save action adds the UTF-8 byte order mark, so umlauts survive.
 */
import { formatFor, translate, type MessageKey } from '@renderer/i18n'
import type { Language } from '@shared/types'
import type { ProjectRow } from './insightsModel'

const SEPARATOR = ';'

/** Quotes a field when it holds the separator, a quote or a line break. */
export function csvField(value: string): string {
  return /[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function projectsCsv(
  lang: Language,
  rows: readonly ProjectRow[],
  nameOf: (r: ProjectRow) => string,
  categoryNameOf: (categoryId: string) => string
): string {
  const f = formatFor(lang)
  const t = (key: MessageKey): string => translate(lang, key)
  const header = [
    t('insights.table.project'),
    t('insights.table.category'),
    t('insights.table.code'),
    t('insights.csv.hours'),
    t('insights.csv.share'),
    t('insights.table.days'),
    t('insights.table.first'),
    t('insights.table.last'),
    t('insights.csv.archived')
  ]
  const lines = rows.map((r) => [
    nameOf(r),
    categoryNameOf(r.categoryId),
    r.project?.code ?? '',
    f.hours(r.hc),
    r.sharePct === null ? '' : String(r.sharePct),
    String(r.days),
    r.first,
    r.last,
    r.archived ? t('insights.csv.yes') : ''
  ])
  return [header, ...lines].map((l) => l.map(csvField).join(SEPARATOR)).join('\r\n') + '\r\n'
}
