/**
 * The "All projects" table: filter by category and search words (name and
 * code, the same rule as the pickers), sort by any column, and add up the
 * visible rows for the total line.
 */
import { sharePct } from '@shared/stats'
import type { Hc } from '@shared/types'
import type { ProjectRow } from './insightsModel'

export type SortKey = 'name' | 'category' | 'code' | 'hours' | 'share' | 'days' | 'first' | 'last'
export type SortDir = 'asc' | 'desc'

export interface TableSort {
  key: SortKey
  dir: SortDir
}

export const DEFAULT_TABLE_SORT: TableSort = { key: 'hours', dir: 'desc' }

/** Numbers and dates start with the biggest / latest, text with A. */
export function defaultDir(key: SortKey): SortDir {
  return key === 'name' || key === 'category' || key === 'code' ? 'asc' : 'desc'
}

/** Clicking a column: the same column flips, another starts in its natural direction. */
export function nextSort(current: TableSort, key: SortKey): TableSort {
  if (current.key === key) return { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
  return { key, dir: defaultDir(key) }
}

export interface TableFilter {
  /** null = all categories */
  categoryId: string | null
  /** lower-case search words; every word must appear in name or code */
  words: readonly string[]
}

export function filterRows(rows: readonly ProjectRow[], filter: TableFilter): ProjectRow[] {
  return rows.filter((r) => {
    if (filter.categoryId !== null && r.categoryId !== filter.categoryId) return false
    if (filter.words.length === 0) return true
    const text = `${r.project?.name ?? ''} ${r.project?.code ?? ''}`.toLowerCase()
    return filter.words.every((w) => text.includes(w))
  })
}

/**
 * @param nameOf     display name of a row's project (also for unknown projects)
 * @param categoryRank position of a category in the user's order
 */
export function sortRows(
  rows: readonly ProjectRow[],
  sort: TableSort,
  nameOf: (r: ProjectRow) => string,
  categoryRank: (categoryId: string) => number
): ProjectRow[] {
  const byName = (a: ProjectRow, b: ProjectRow): number =>
    nameOf(a).localeCompare(nameOf(b), undefined, { sensitivity: 'base' })
  const compare = (a: ProjectRow, b: ProjectRow): number => {
    switch (sort.key) {
      case 'name':
        return byName(a, b)
      case 'category':
        return categoryRank(a.categoryId) - categoryRank(b.categoryId)
      case 'code':
        return (a.project?.code ?? '').localeCompare(b.project?.code ?? '')
      case 'hours':
      case 'share':
        return a.hc - b.hc
      case 'days':
        return a.days - b.days
      case 'first':
        return a.first.localeCompare(b.first)
      case 'last':
        return a.last.localeCompare(b.last)
    }
  }
  const sign = sort.dir === 'asc' ? 1 : -1
  // Ties: most hours first, then by name - stable whatever the direction.
  return [...rows].sort((a, b) => sign * compare(a, b) || b.hc - a.hc || byName(a, b))
}

export interface TableTotals {
  hc: Hc
  sharePct: number | null
}

/** Sum of the visible rows and its share of the worked hours. */
export function tableTotals(rows: readonly ProjectRow[], workedHc: Hc): TableTotals {
  const hc = rows.reduce((sum, r) => sum + r.hc, 0)
  return { hc, sharePct: sharePct(hc, workedHc) }
}
