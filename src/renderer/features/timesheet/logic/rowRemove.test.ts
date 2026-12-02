import { describe, expect, it } from 'vitest'
import type { RowPlanAcross } from '@shared/projects'
import { monthBookedQuestion, monthSwapFooter } from './monthRowSwapText'
import { removedText, removeKind, removeQuestion, withKeyAt, withoutKey } from './rowRemove'

// Hours are written with a non-breaking space before "h".
const plain = (s: string): string => s.replace(/ /g, ' ')

const plan = (over: Partial<RowPlanAcross> = {}): RowPlanAcross => ({
  dates: ['2026-11-09', '2026-11-10'],
  dayHc: 600,
  weekHc: 200,
  movedHc: 800,
  hasNotes: false,
  bookedHc: 0,
  targetHc: 0,
  staysOn: [],
  weeks: ['2026-11-09'],
  ...over
})
const empty = plan({ dates: [], dayHc: 0, weekHc: 0, movedHc: 0, weeks: [] })
const week = { kind: 'week', label: 'KW 46' } as const
const month = { kind: 'month', label: 'November' } as const

describe('removeKind', () => {
  it('asks for a row with hours, removes an empty row at once', () => {
    expect(removeKind(plan())).toBe('ask')
    expect(removeKind(empty)).toBe('empty')
  })

  it('cannot remove a row shown only for the other month of a split week', () => {
    expect(removeKind({ ...empty, staysOn: ['2026-09-29'] })).toBeNull()
    expect(removeKind(plan({ staysOn: ['2026-09-29'] }))).toBe('ask')
  })
})

describe('added rows: removing and undo', () => {
  it('takes the key out and puts it back at its place', () => {
    const removed = withoutKey(['a', 'b', 'c'], 'b')
    expect(removed).toEqual({ list: ['a', 'c'], at: 1 })
    expect(withKeyAt(removed.list, 'b', removed.at)).toEqual(['a', 'b', 'c'])
  })

  it('a key that was not there is left out; one already back is not doubled', () => {
    expect(withoutKey(['a'], 'x')).toEqual({ list: ['a'], at: -1 })
    expect(withKeyAt(['a'], 'a', 0)).toEqual(['a'])
    expect(withKeyAt([], 'b', 5)).toEqual(['b'])
  })
})

describe('removeQuestion', () => {
  it('names the hours in a week, in German and English', () => {
    const q = removeQuestion('de', plan(), 'Plant Alpha', week)
    expect(q.title).toBe('Zeile Plant Alpha aus KW 46 entfernen?')
    expect(plain(q.message)).toBe(
      'Achtung: In dieser Zeile sind 8 h verbucht. Beim Entfernen werden diese Stunden gelöscht.'
    )
    const en = removeQuestion('en', plan(), 'Plant Alpha', { kind: 'week', label: 'Week 46' })
    expect(plain(en.message)).toBe(
      'Attention: 8 h are entered in this row. Removing it deletes these hours.'
    )
  })

  it('adds the booked hours and the days of the other month that stay', () => {
    const q = removeQuestion(
      'de',
      plan({ bookedHc: 600, staysOn: ['2026-09-29', '2026-09-30'] }),
      'Plant Alpha',
      week
    )
    expect(plain(q.message)).toContain('Davon sind 6 h schon in SAP gebucht.')
    expect(plain(q.message)).toContain('Die Tage im September (')
  })

  it('names the month for a row of the month card', () => {
    const q = removeQuestion('de', plan({ bookedHc: 200 }), 'Plant Alpha', month)
    expect(q.title).toBe('Zeile Plant Alpha aus dem November entfernen?')
    expect(plain(q.message)).toContain('Danach zeigen diese Wochen')
  })
})

describe('removedText', () => {
  it('says what was deleted', () => {
    expect(removedText('de', 'Plant Alpha', 0)).toBe('Zeile Plant Alpha entfernt')
    expect(plain(removedText('de', 'Plant Alpha', 850))).toBe(
      'Zeile Plant Alpha entfernt · 8,5 h gelöscht'
    )
  })
})

describe('month "Change project" sentences', () => {
  const weekOf = (start: string) => (start === '2026-11-02' ? 45 : start === '2026-11-09' ? 46 : 47)
  const across = plan({ weeks: ['2026-11-02', '2026-11-09', '2026-11-16'], movedHc: 4000 })

  it('names the weeks that move', () => {
    expect(plain(monthSwapFooter('de', across, { from: 'A', to: 'B' }, weekOf))).toBe(
      'Verschiebt 40 h in KW 45 – 47.'
    )
  })

  it('adds up into a target with hours this month', () => {
    const text = monthSwapFooter('de', { ...across, targetHc: 500 }, { from: 'A', to: 'B' }, weekOf)
    expect(plain(text)).toBe(
      'Legt die Stunden zu B dazu: 40 h + 5 h = 45 h. Die Zeile A verschwindet.'
    )
  })

  it('asks before booked hours move', () => {
    const q = monthBookedQuestion(
      'de',
      { ...across, bookedHc: 800 },
      { from: 'A', to: 'B' },
      weekOf
    )
    expect(q.title).toBe('Schon gebuchte Stunden tauschen?')
    expect(plain(q.message)).toContain('8 h von A in KW 45 – 47 sind schon in SAP gebucht.')
  })
})
