import { describe, expect, it } from 'vitest'
import type { Allocation } from '../types'
import { assignProjectColors, projectMonths, type ProjectColorInput } from './projectColors'

/** Builds the input from "date: project hours" lists. */
function input(
  projectIds: string[],
  dayHours: Record<string, Record<string, number>>,
  week: Record<string, Record<string, number>> = {}
): ProjectColorInput {
  const toList = (h: Record<string, number>): Allocation[] =>
    Object.entries(h).map(([projectId, hc]) => ({ projectId, hc }))
  const days: Record<string, Record<string, { allocations: Allocation[] }>> = {}
  for (const [date, h] of Object.entries(dayHours)) {
    const year = date.slice(0, 4)
    days[year] ??= {}
    days[year][date] = { allocations: toList(h) }
  }
  return {
    projects: projectIds.map((id, i) => ({ id, createdAt: `2026-01-0${(i % 9) + 1}T00:00:00` })),
    days,
    weekAllocations: Object.fromEntries(Object.entries(week).map(([d, h]) => [d, toList(h)]))
  }
}

describe('projectMonths', () => {
  it('collects the months of day and week-level hours, ignoring zero', () => {
    const m = projectMonths(
      input(['a', 'b'], { '2026-10-05': { a: 100, b: 0 } }, { '2026-11-02': { a: 50 } })
    )
    expect([...m.get('a')!]).toEqual(['2026-10', '2026-11'])
    expect(m.has('b')).toBe(false)
  })
})

describe('assignProjectColors', () => {
  it('gives projects of the same month different colours, in creation order', () => {
    const slots = assignProjectColors(
      input(['a', 'b', 'c'], { '2026-11-02': { c: 900, b: 500, a: 100 } })
    )
    expect([slots.get('a'), slots.get('b'), slots.get('c')]).toEqual([0, 1, 2])
  })

  it('does not depend on the hours (typing never recolours)', () => {
    const before = assignProjectColors(input(['a', 'b'], { '2026-11-02': { a: 100, b: 800 } }))
    const after = assignProjectColors(input(['a', 'b'], { '2026-11-02': { a: 900, b: 800 } }))
    expect(after).toEqual(before)
  })

  it('keeps a colour across months and reuses colours in other months', () => {
    const slots = assignProjectColors(
      input(['a', 'b', 'c'], {
        '2026-10-05': { a: 100, b: 100 },
        '2026-11-02': { a: 100, c: 100 }
      })
    )
    expect(slots.get('a')).toBe(0)
    expect(slots.get('b')).toBe(1)
    // c never meets b, so it may take b's colour; it avoids a.
    expect(slots.get('c')).toBe(1)
  })

  it('follows the creation date, not the stored order', () => {
    const data = input(['late', 'early'], { '2026-11-02': { late: 100, early: 100 } })
    data.projects = [
      { id: 'late', createdAt: '2026-05-01T00:00:00' },
      { id: 'early', createdAt: '2026-01-01T00:00:00' }
    ]
    const slots = assignProjectColors(data)
    expect(slots.get('early')).toBe(0)
    expect(slots.get('late')).toBe(1)
  })

  it('leaves out projects without hours and is unchanged by adding or deleting them', () => {
    const base = input(['a', 'b'], { '2026-11-02': { a: 100, b: 100 } })
    const slots = assignProjectColors(base)
    expect(slots.has('x')).toBe(false)
    const withUnused = {
      ...base,
      projects: [{ id: 'x', createdAt: '2025-01-01' }, ...base.projects]
    }
    expect(assignProjectColors(withUnused)).toEqual(slots)
  })

  it('with more projects than colours, repeats the colour shared in the fewest months', () => {
    const ids = ['p0', 'p1', 'p2', 'p3', 'p4']
    const slots = assignProjectColors(
      input(ids, {
        '2026-10-05': { p0: 1, p1: 1, p2: 1, p3: 1 },
        '2026-11-02': { p0: 1, p1: 1, p2: 1, p4: 1 },
        '2026-12-01': { p0: 1, p1: 1, p3: 1, p4: 1 }
      }),
      3
    )
    // p3 meets p0 and p1 in two months, p2 in one -> shares p2's colour.
    expect(slots.get('p3')).toBe(slots.get('p2'))
    expect(new Set(['p0', 'p1', 'p2'].map((id) => slots.get(id))).size).toBe(3)
  })
})
