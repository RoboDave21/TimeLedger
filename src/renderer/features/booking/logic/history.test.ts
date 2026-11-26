import { describe, expect, it } from 'vitest'
import type { BookingRecord } from '@shared/types'
import { historyEntries, localTimestamp, timestampParts } from './history'

function rec(id: string, createdAt: string, hcs: number[]): BookingRecord {
  return {
    id,
    createdAt,
    from: '2026-10-01',
    to: '2026-10-31',
    periodLabel: 'Oktober 2026',
    lines: hcs.map((hc, i) => ({
      projectId: `p${i}`,
      name: `P${i}`,
      sendingCostCenter: '',
      activityType: '',
      receiver: '',
      hc,
      unit: 'h',
      personnelNo: '',
      text: ''
    })),
    items: hcs.map((hc, i) => ({ date: '2026-10-05', projectId: `p${i}`, hc }))
  }
}

describe('historyEntries', () => {
  it('sorts newest first with line count, total and correction flag', () => {
    const list = historyEntries([
      rec('old', '2026-10-31T16:00:00', [100, 250]),
      rec('new', '2026-11-02T09:00:00', [-50])
    ])
    expect(list.map((e) => [e.record.id, e.lineCount, e.totalHc, e.correction])).toEqual([
      ['new', 1, -50, true],
      ['old', 2, 350, false]
    ])
  })

  it("sorts by the period's end, then start, then when it was marked", () => {
    const at = (id: string, from: string, to: string, createdAt: string) => ({
      ...rec(id, createdAt, [100]),
      from,
      to
    })
    const list = historyEntries([
      // Old weeks imported today, in any order.
      at('kw34', '2022-08-22', '2022-08-28', '2026-11-26T10:00:00'),
      at('oct', '2026-10-01', '2026-10-31', '2026-11-02T09:00:00'),
      at('kw35', '2022-08-29', '2022-09-04', '2026-11-26T10:00:00'),
      at('oct-week', '2026-10-26', '2026-10-31', '2026-11-03T09:00:00'),
      at('oct-later', '2026-10-01', '2026-10-31', '2026-11-05T09:00:00')
    ])
    expect(list.map((e) => e.record.id)).toEqual(['oct-week', 'oct-later', 'oct', 'kw35', 'kw34'])
  })
})

describe('timestamps', () => {
  it('writes and reads local timestamps', () => {
    const ts = localTimestamp(new Date(2026, 10, 13, 9, 5, 7))
    expect(ts).toBe('2026-11-13T09:05:07')
    expect(timestampParts(ts)).toEqual({ date: '2026-11-13', time: 545 })
    expect(timestampParts('2026-10-31')).toEqual({ date: '2026-10-31', time: 0 })
    expect(timestampParts('nonsense')).toBeNull()
    expect(timestampParts('2026-11-13T09:05:00.000Z')?.date).toMatch(/^2026-11-1[34]$/)
  })
})
