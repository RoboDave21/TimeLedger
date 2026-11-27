import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import type { DayEntry } from '@shared/types'
import {
  dayChoiceOf,
  missingHoursChoices,
  missingHoursHc,
  switchSentence,
  workEntriesOf,
  workEntriesSentence
} from './dayChoice'

const TODAY = '2026-11-13'
const ctx = makeDayContext(testData(TODAY), TODAY)
const DAY = '2026-11-10' // Tuesday, target 8.5 h
const day = (e: DayEntry) => computeDay(e.date, e, ctx)
const missing = (e: DayEntry) => missingHoursHc(day(e), e, TODAY)

describe('dayChoiceOf', () => {
  it('is the absence kind only for a whole-day absence', () => {
    expect(dayChoiceOf(undefined)).toBe('worked')
    expect(dayChoiceOf(dayEntry(DAY, [], { absence: { type: 'sick' } }))).toBe('sick')
    expect(dayChoiceOf(dayEntry(DAY, [], { absence: { type: 'vacation', hc: 200 } }))).toBe(
      'worked'
    )
  })
})

describe('missingHoursHc', () => {
  it('is the gap to the target of a day left at noon', () => {
    expect(missing(dayEntry(DAY, [iv('07:45', '12:00')]))).toBe(850 - 425)
  })

  it('shrinks with a part-day absence and is 0 once it is covered', () => {
    expect(
      missing(dayEntry(DAY, [iv('07:45', '12:00')], { absence: { type: 'vacation', hc: 200 } }))
    ).toBe(850 - 425 - 200)
    expect(
      missing(dayEntry(DAY, [iv('07:45', '12:00')], { absence: { type: 'vacation', hc: 425 } }))
    ).toBe(0)
  })

  it('counts doctor visits and flextime intervals as covering', () => {
    const e = dayEntry(DAY, [iv('07:00', '12:00'), iv('12:00', '15:30', 'flextime')])
    expect(missing(e)).toBe(0)
  })

  it('stays quiet for running, broken, future, whole-day and full days', () => {
    expect(missing(dayEntry(DAY, [iv('07:45', null)]))).toBe(0)
    expect(missing(dayEntry('2026-11-17', [iv('07:45', '12:00')]))).toBe(0)
    expect(missing(dayEntry(DAY, []))).toBe(0)
    expect(missing(dayEntry(DAY, [iv('07:00', '12:00')], { absence: { type: 'vacation' } }))).toBe(
      0
    )
    expect(missing(dayEntry(DAY, [iv('07:00', '16:30')]))).toBe(0)
  })

  it('is shown for today too', () => {
    expect(missing(dayEntry(TODAY, [iv('07:00', '09:00')]))).toBe(450 - 200)
  })
})

describe('missingHoursChoices', () => {
  it('offers both without an absence, else only the stored kind', () => {
    expect(missingHoursChoices(undefined)).toEqual(['vacation', 'sick'])
    const partial = (type: 'vacation' | 'flextime') =>
      dayEntry(DAY, [], { absence: { type, hc: 100 } })
    expect(missingHoursChoices(partial('vacation'))).toEqual(['vacation'])
    expect(missingHoursChoices(partial('flextime'))).toEqual([])
  })
})

describe('workEntriesOf', () => {
  it('names times and project hours', () => {
    const e = dayEntry(DAY, [iv('07:12', '16:15')], { allocations: [{ projectId: 'p', hc: 400 }] })
    const work = workEntriesOf('de', e)
    expect(work).toEqual({ times: '07:12-16:15', projectHc: 400, takenHc: null })
    expect(workEntriesSentence('de', work)).toBe(
      'An diesem Tag sind Zeiten (07:12-16:15) und 4,00 h auf Projekten eingetragen.'
    )
    expect(workEntriesSentence('en', { times: null, projectHc: 150, takenHc: null })).toBe(
      '1.50 h on projects are entered on this day.'
    )
  })

  it('a whole day of training keeps the project hours: only times are named', () => {
    const e = dayEntry(DAY, [iv('07:12', '16:15')], { allocations: [{ projectId: 'p', hc: 400 }] })
    expect(workEntriesOf('de', e, 'training')).toEqual({
      times: '07:12-16:15',
      projectHc: 0,
      takenHc: null
    })
  })

  it('says in one sentence what a whole-day absence deletes', () => {
    const both = { times: '07:12-16:15', projectHc: 400, takenHc: null }
    expect(switchSentence('de', 'vacation', both)).toBe(
      'Ganzer Tag Urlaub: Die Zeiten 07:12-16:15 und 4,00 h auf Projekten werden gelöscht.'
    )
    expect(
      switchSentence('en', 'sick', { times: '07:12-16:15', projectHc: 0, takenHc: null })
    ).toBe('Whole day Sick: the times 07:12-16:15 will be deleted.')
    expect(switchSentence('de', 'flextime', { times: null, projectHc: 150, takenHc: null })).toBe(
      'Ganzer Tag Zeitausgleich: 1,50 h auf Projekten werden gelöscht.'
    )
  })

  it('names worked hours taken over on a day without clock times', () => {
    const e = dayEntry(DAY, [], { workedOverrideHc: 850, workedOverrideSource: 'legacyExcel' })
    const work = workEntriesOf('de', e, 'vacation')
    expect(work).toEqual({ times: null, projectHc: 0, takenHc: 850 })
    expect(switchSentence('de', 'vacation', work)).toBe(
      'Ganzer Tag Urlaub: Der übernommene Ist-Wert von 8,50 h wird gelöscht.'
    )
    expect(workEntriesSentence('en', work)).toBe('8.50 h worked are taken over on this day.')
  })
})
