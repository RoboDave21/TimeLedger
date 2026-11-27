import type { LegacyImportDay, LegacyImportWarning } from '@shared/types'

/**
 * Two rows of the "Stunden" sheet with the same date. The import stores one
 * day per date, so the rows become one - and the preview counts exactly
 * that one day: a row with the same content as the first is read once; a
 * row with other content is merged into it (clock times side by side, hours
 * per project added, the first marker, both comments). Each second row is
 * said (`duplicateDate`) with its date cell and the first row. Doc:
 * docs/features/legacy-import.md ("Same date twice").
 */
export function mergeSameDates(
  rows: readonly { day: LegacyImportDay; row: number }[],
  dateColumn: string
): { days: LegacyImportDay[]; warnings: LegacyImportWarning[] } {
  const first = new Map<string, { day: LegacyImportDay; row: number }>()
  const order: string[] = []
  const warnings: LegacyImportWarning[] = []
  for (const { day, row } of rows) {
    const known = first.get(day.date)
    if (!known) {
      first.set(day.date, { day, row })
      order.push(day.date)
      continue
    }
    const same = JSON.stringify(known.day) === JSON.stringify(day)
    if (!same) known.day = merged(known.day, day)
    warnings.push({
      code: 'duplicateDate',
      date: day.date,
      cell: `${dateColumn}${row}`,
      otherRow: known.row,
      merged: !same
    })
  }
  return { days: order.map((d) => first.get(d)!.day), warnings }
}

function merged(a: LegacyImportDay, b: LegacyImportDay): LegacyImportDay {
  const intervals = [...a.intervals]
  for (const iv of b.intervals)
    if (!intervals.some((x) => x.start === iv.start && x.end === iv.end)) intervals.push(iv)
  intervals.sort((x, y) => x.start - y.start)
  const hours = new Map<string, number>()
  for (const al of [...a.allocations, ...b.allocations])
    hours.set(al.projectKey, (hours.get(al.projectKey) ?? 0) + al.hc)
  const notes = [...new Set([a.note, b.note].filter((n): n is string => !!n))]
  const absence = a.absence ?? b.absence
  return {
    date: a.date,
    intervals,
    allocations: [...hours].map(([projectKey, hc]) => ({ projectKey, hc })),
    ...(absence ? { absence } : {}),
    ...(notes.length > 0 ? { note: notes.join(' / ') } : {})
  }
}
