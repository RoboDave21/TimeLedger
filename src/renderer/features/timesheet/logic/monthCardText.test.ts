import { describe, expect, it } from 'vitest'
import type { MonthSpreadPlan } from '@shared/stats'
import {
  bookedNote,
  bookedSpreadQuestion,
  previewText as preview,
  spreadDoneText as done,
  weekListText
} from './monthCardText'

// Hours are written with a non-breaking space before "h".
const plain = (s: string | null): string | null => s && s.replace(/ /g, ' ')
const previewText = (...a: Parameters<typeof preview>) => plain(preview(...a))
const spreadDoneText = (...a: Parameters<typeof done>) => plain(done(...a))

const WEEKS: Record<string, number> = {
  '2026-10-01': 40,
  '2026-10-05': 41,
  '2026-10-12': 42,
  '2026-10-19': 43,
  '2026-10-26': 44
}
const week = (start: string): number => WEEKS[start]
const starts = Object.keys(WEEKS)

type RaisePlan = Extract<MonthSpreadPlan, { kind: 'raise' }>
const raise = (to: number[], over: Partial<RaisePlan> = {}): RaisePlan => ({
  kind: 'raise',
  changes: to.map((toHc, i) => ({ start: starts[i], fromHc: 0, toHc })),
  skipped: [],
  beyondRestHc: 0,
  restAfterHc: 800,
  basis: null,
  ...over
})

describe('weekListText', () => {
  it('names one week, two, a run and a list', () => {
    expect(weekListText('de', [40])).toBe('KW 40')
    expect(weekListText('de', [40, 41])).toBe('KW 40 und 41')
    expect(weekListText('de', [41, 42, 43, 44])).toBe('KW 41 – 44')
    expect(weekListText('de', [40, 42, 44])).toBe('KW 40, 42 und 44')
    expect(weekListText('en', [41, 42, 43])).toBe('Weeks 41 – 43')
  })
})

describe('bookedNote', () => {
  it('says which weeks are booked and where it spreads (sketch)', () => {
    expect(bookedNote('de', [40], [41, 42, 43, 44], 'Oktober')).toBe(
      'KW 40 ist schon in SAP gebucht – verteilt auf KW 41 – 44.'
    )
    expect(bookedNote('de', [40, 41], [42, 43, 44], 'Oktober')).toBe(
      'KW 40 und 41 sind schon in SAP gebucht – verteilt auf KW 42 – 44.'
    )
    expect(bookedNote('de', [40, 41], [], 'Oktober')).toBe(
      'Oktober ist schon in SAP gebucht – eine neue Monatssumme fragt zuerst.'
    )
    expect(bookedNote('de', [], [40], 'Oktober')).toBeNull()
  })
})

describe('previewText', () => {
  it('shows where 24 h go and the rest afterwards (sketch)', () => {
    expect(previewText('de', raise([330, 540, 289, 757, 484]), week)).toBe(
      '24 h nach dem offenen Rest der Wochen → KW 40 3,30 · KW 41 5,40 · KW 42 2,89 · KW 43 7,57 · KW 44 4,84 · danach bleiben 8 h Rest.'
    )
  })

  it('warns beyond the rest', () => {
    const text = previewText('de', raise([1000, 1000], { beyondRestHc: 800, restAfterHc: 0 }), week)
    expect(text).toContain('8 h mehr als der Rest des Monats – die Wochen zeigen dann „zu viel“.')
  })

  it('lowering shows from -> to, and says when days hold the hours', () => {
    const lower: MonthSpreadPlan = {
      kind: 'lower',
      changes: [{ start: '2026-10-01', fromHc: 330, toHc: 275 }],
      skipped: []
    }
    expect(previewText('de', lower, week)).toBe(
      '0,55 h weniger, nur aus „Ganze Woche“ → KW 40 3,30 → 2,75. Stunden an Tagen bleiben.'
    )
    expect(previewText('de', { kind: 'tooLow', weekHc: 600, dayHc: 400 }, week)).toBe(
      'Nur 6 h stehen in „Ganze Woche“ – die übrigen 4 h stehen an Tagen. Ändere sie dort.'
    )
    expect(previewText('en', { kind: 'same' }, week)).toBeNull()
  })
})

describe('spreadDoneText and the question', () => {
  it('names the hours, the project and the weeks', () => {
    expect(
      spreadDoneText('de', raise([330, 540, 289, 757, 484]).changes, 'Pumpenstation', week)
    ).toBe('24 h Pumpenstation auf 5 Wochen verteilt (Ganze Woche)')
    const one = [{ start: '2026-10-19', fromHc: 757, toHc: 600 }]
    expect(spreadDoneText('en', one, 'Pump', week)).toBe(
      '1.57 h Pump taken back out of Week 43 (Whole week)'
    )
  })

  it('asks with the month name', () => {
    expect(bookedSpreadQuestion('de', 'raise', 'Oktober').title).toBe(
      'Oktober ist schon in SAP gebucht'
    )
    expect(bookedSpreadQuestion('en', 'lower', 'October').confirmLabel).toBe('Change anyway')
  })
})
