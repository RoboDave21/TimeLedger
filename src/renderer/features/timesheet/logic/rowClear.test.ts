import { describe, expect, it } from 'vitest'
import type { RowPlanAcross } from '@shared/projects'
import { clearNeedsAsking, clearQuestion } from './rowClear'
import { removeQuestion } from './rowRemove'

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
const week = { kind: 'week', label: 'KW 46' } as const
const month = { kind: 'month', label: 'November' } as const

describe('clearNeedsAsking', () => {
  it('clears plain hours at once and asks when some are booked in SAP', () => {
    expect(clearNeedsAsking(plan())).toBe(false)
    expect(clearNeedsAsking(plan({ bookedHc: 300 }))).toBe(true)
  })

  it('does not ask for a row with nothing to clear', () => {
    const empty = plan({ dates: [], dayHc: 0, weekHc: 0, movedHc: 0, weeks: [] })
    expect(clearNeedsAsking(empty)).toBe(false)
  })
})

describe('clearQuestion', () => {
  it('names the hours and the booked ones in a week, in German and English', () => {
    const q = clearQuestion('de', plan({ bookedHc: 300 }), 'Plant Alpha', week)
    expect(q.title).toBe('Zeile Plant Alpha in KW 46 leeren?')
    expect(plain(q.message)).toBe(
      'Achtung: In dieser Zeile sind 8 h verbucht. Beim Leeren werden diese Stunden gelöscht. ' +
        'Davon sind 3 h schon in SAP gebucht. Danach zeigt die Woche „Nach dem Buchen geändert“ - dann buchst du in SAP um.'
    )
    const en = clearQuestion('en', plan({ bookedHc: 300 }), 'Plant Alpha', {
      kind: 'week',
      label: 'Week 46'
    })
    expect(en.title).toBe('Clear the row Plant Alpha in Week 46?')
    expect(plain(en.message)).toContain(
      'Attention: 8 h are entered in this row. Clearing it deletes these hours. 3 h of them are already booked in SAP.'
    )
  })

  it('follows the pattern of "Remove row" (same booked sentence)', () => {
    const p = plan({ bookedHc: 300 })
    const clear = clearQuestion('de', p, 'A', week).message
    const remove = removeQuestion('de', p, 'A', week).message
    const booked = 'Davon sind 3 h schon in SAP gebucht.'
    expect(plain(clear)).toContain(booked)
    expect(plain(remove)).toContain(booked)
  })

  it('says that the other month of a split week keeps its hours', () => {
    const q = clearQuestion(
      'de',
      plan({ bookedHc: 300, staysOn: ['2026-09-29', '2026-09-30'] }),
      'Plant Alpha',
      week
    )
    expect(plain(q.message)).toContain('Die Tage im September (')
    expect(plain(q.message)).toContain('behalten ihre Stunden - sie zählen dort.')
  })

  it('names the month for a row of the month card', () => {
    const q = clearQuestion('de', plan({ bookedHc: 200 }), 'Plant Alpha', month)
    expect(q.title).toBe('Zeile Plant Alpha im November leeren?')
    expect(plain(q.message)).toContain('Danach zeigen diese Wochen')
  })
})
