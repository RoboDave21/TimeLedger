import { describe, expect, it } from 'vitest'
import { weekSegmentOf } from '@shared/calendar'
import type { RowSwapPlan } from '@shared/projects'
import {
  bookedQuestion as question,
  movedDaysText,
  swapDoneText as doneText,
  swapFooter as footer
} from './rowSwapText'

// Hours are written with a non-breaking space before "h".
const plain = (s: string): string => s.replace(/ /g, ' ')
const swapFooter = (...a: Parameters<typeof footer>) => plain(footer(...a))
const swapDoneText = (...a: Parameters<typeof doneText>) => plain(doneText(...a))
const bookedQuestion = (...a: Parameters<typeof question>) => {
  const q = question(...a)
  return { title: q.title, message: plain(q.message) }
}

const plan = (over: Partial<RowSwapPlan> = {}): RowSwapPlan => ({
  dates: ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12'],
  dayHc: 2150,
  weekHc: 200,
  movedHc: 2350,
  hasNotes: true,
  bookedHc: 0,
  targetHc: 0,
  staysOn: [],
  ...over
})
const kw46 = weekSegmentOf('2026-11-09')
const names = { from: 'Plant Alpha', to: 'Plant Beta' }

describe('movedDaysText', () => {
  it('joins consecutive days into ranges', () => {
    expect(movedDaysText('de', ['2026-11-09', '2026-11-10', '2026-11-11'], false)).toBe('Mo – Mi')
    expect(movedDaysText('de', ['2026-11-09', '2026-11-11', '2026-11-12'], false)).toBe(
      'Mo, Mi – Do'
    )
  })
})

describe('swapFooter', () => {
  it('says what moves, in which week, and that notes go along', () => {
    expect(swapFooter('de', plan(), kw46, names)).toBe(
      'Verschiebt 23,5 h: Mo – Do und Ganze Woche in KW 46. Notizen gehen mit.'
    )
    expect(swapFooter('en', plan({ hasNotes: false, weekHc: 0 }), kw46, names)).toMatch(
      /^Moves 23\.5 h: Mon – Thu in Week 46\.$/
    )
  })

  it('adds up into a target that has hours this week', () => {
    const text = swapFooter('de', plan({ targetHc: 460, hasNotes: false }), kw46, names)
    expect(text).toBe(
      'Legt die Stunden zu Plant Beta dazu: 23,5 h + 4,6 h = 28,1 h. Die Zeile Plant Alpha verschwindet.'
    )
  })

  it('names the other month days that stay in a split week', () => {
    const october = weekSegmentOf('2026-10-01')
    const split = plan({
      dates: ['2026-10-01', '2026-10-02'],
      weekHc: 0,
      movedHc: 1450,
      hasNotes: false,
      staysOn: ['2026-09-28', '2026-09-30']
    })
    const text = swapFooter('de', split, october, names)
    expect(text).toContain('Verschiebt 14,5 h: 1. – 2. Okt in KW 40.')
    expect(text).toContain('Die Tage im September (28. – 30. Sep) bleiben bei Plant Alpha')
  })
})

describe('booked question and toast', () => {
  it('names the booked hours and the rebooking', () => {
    const q = bookedQuestion('de', plan({ bookedHc: 600 }), kw46, names)
    expect(q.title).toBe('Schon gebuchte Stunden tauschen?')
    expect(q.message).toContain('6 h von Plant Alpha in KW 46 sind schon in SAP gebucht')
    expect(q.message).toContain('Plant Alpha −6 h, Plant Beta +6 h')
  })
  it('says what moved', () => {
    expect(swapDoneText('de', plan(), names)).toBe('Plant Alpha → Plant Beta · 23,5 h verschoben')
  })
})
