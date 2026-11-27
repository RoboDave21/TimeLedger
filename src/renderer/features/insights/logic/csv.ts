/**
 * The "All projects" table as CSV for Excel: semicolon-separated (what a
 * German Excel expects), hours with the language's decimal separator and no
 * thousands separator, shares as whole numbers, dates as YYYY-MM-DD (Excel
 * reads them as dates in both languages), Windows line ends. The data
 * layer's save action adds the UTF-8 byte order mark, so umlauts survive.
 * Text that Excel would read as a formula gets a leading ' (`csvText`).
 */
import { formatFor, translate, type MessageKey } from '@renderer/i18n'
import type { Language } from '@shared/types'
import type { ProjectRow } from './insightsModel'

const SEPARATOR = ';'

/** Quotes a field when it holds the separator, a quote or a line break. */
export function csvField(value: string): string {
  return /[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/**
 * A text cell (a project name, a code, a category): one that starts with
 * = + - @, a tab or a carriage return would be a formula for Excel, so it gets
 * a leading ' and Excel shows it as text. Hours, counts and dates never pass here.
 */
export function csvText(value: string): string {
  return csvField(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value)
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
  // Text columns through csvText; the hours (negative ones start with "-"),
  // counts and dates stay numbers and dates for Excel.
  const lines = rows.map((r) => [
    csvText(nameOf(r)),
    csvText(categoryNameOf(r.categoryId)),
    csvText(r.project?.code ?? ''),
    csvField(f.hours(r.hc)),
    csvField(r.sharePct === null ? '' : String(r.sharePct)),
    csvField(String(r.days)),
    csvField(r.first),
    csvField(r.last),
    csvText(r.archived ? t('insights.csv.yes') : '')
  ])
  return [header.map(csvText), ...lines].map((l) => l.join(SEPARATOR)).join('\r\n') + '\r\n'
}
