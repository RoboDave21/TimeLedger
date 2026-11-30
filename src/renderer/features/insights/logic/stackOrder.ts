import type { Hc } from '@shared/types'

/**
 * The order of the categories inside one stacked column of "Verlauf": the
 * largest amount first (drawn at the bottom), the smallest last (on top).
 * Each column is sorted on its own, so the order never depends on the period
 * or on the category list. Equal amounts keep the category order (`order`);
 * categories without hours are left out.
 */
export function largestFirst(byCategory: Record<string, Hc>, order: readonly string[]): string[] {
  const rank = (id: string): number => {
    const i = order.indexOf(id)
    return i === -1 ? order.length : i
  }
  return Object.keys(byCategory)
    .filter((id) => (byCategory[id] ?? 0) > 0)
    .sort((a, b) => (byCategory[b] ?? 0) - (byCategory[a] ?? 0) || rank(a) - rank(b))
}
