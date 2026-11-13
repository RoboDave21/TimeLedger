import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import type { TimeInterval } from '@shared/types'
import { breakNote, dayRuleNotes, frameCutNotes } from './ruleNotes'

const data = testData('2026-11-13')
const ctx = makeDayContext(data, '2026-11-13')
const rules = data.settings.timeRules
const TUE = '2026-11-10'
const FRI = '2026-11-13'

function note(date: string, intervals: TimeInterval[]) {
  const day = computeDay(date, dayEntry(date, intervals), ctx)
  return breakNote('en', day, rules, intervals)
}

describe('breakNote in German', () => {
  it('uses the German sentences and weekday names', () => {
    const intervals = [iv('07:00', '16:00')]
    const day = computeDay(TUE, dayEntry(TUE, intervals), ctx)
    expect(breakNote('de', day, rules, intervals)?.text).toBe(
      'Keine Pause gestempelt - 30 min automatisch abgezogen'
    )
    const fri = [iv('07:00', '15:00')]
    const friday = computeDay(FRI, dayEntry(FRI, fri), ctx)
    expect(breakNote('de', friday, rules, fri)?.text).toBe('Keine Pausenregel am Freitag')
  })
})

describe('breakNote', () => {
  it('says when no break was clocked and the minimum was deducted', () => {
    expect(note(TUE, [iv('07:00', '16:18')])).toEqual({
      text: 'No break clocked - 30 min deducted automatically',
      tone: 'info'
    })
  })

  it('says when a break was too short', () => {
    expect(note(TUE, [iv('07:00', '11:30'), iv('11:52', '16:00')])).toEqual({
      text: 'Break of 22 min was too short - 8 min deducted (minimum 30 min)',
      tone: 'info'
    })
  })

  it('says when the break was long enough', () => {
    expect(note(TUE, [iv('07:00', '11:30'), iv('12:05', '16:00')])).toEqual({
      text: 'Break of 35 min - nothing deducted',
      tone: 'quiet'
    })
  })

  it('names weekdays without a break rule', () => {
    expect(note(FRI, [iv('07:00', '15:00')])?.text).toBe('No break rule on Fridays')
  })

  it('says when the day is too short for the rule', () => {
    expect(note(TUE, [iv('08:00', '13:00')])).toEqual({
      text: 'Under 6 h - no break deducted',
      tone: 'quiet'
    })
  })

  it('explains a partial deduction just over 6 hours', () => {
    expect(note(TUE, [iv('08:00', '14:10')])?.text).toBe(
      'No break clocked - 10 min deducted automatically (only the time over 6 h)'
    )
  })

  it('names the break window when a gap lies outside it', () => {
    expect(note(TUE, [iv('07:00', '10:00'), iv('10:30', '16:00')])?.text).toBe(
      'No break between 11:00 and 14:00 - 30 min deducted automatically'
    )
  })

  it('is null without clocked time', () => {
    expect(note(TUE, [])).toBeNull()
  })
})

describe('frameCutNotes', () => {
  it('splits the cut time into before the frame start and after the frame end', () => {
    const intervals = [iv('06:30', '11:30'), iv('12:00', '19:13')]
    const day = computeDay(TUE, dayEntry(TUE, intervals), ctx)
    expect(frameCutNotes('en', day, rules, intervals)).toEqual([
      { text: '15 min before 06:45 not credited', tone: 'info' },
      { text: '13 min after 19:00 not credited', tone: 'info' }
    ])
  })

  it('is empty when nothing was cut, and dayRuleNotes adds the break', () => {
    const intervals = [iv('07:00', '11:30'), iv('12:05', '16:00')]
    const day = computeDay(TUE, dayEntry(TUE, intervals), ctx)
    expect(frameCutNotes('en', day, rules, intervals)).toEqual([])
    expect(dayRuleNotes('en', day, rules, intervals).map((n) => n.text)).toEqual([
      'Break of 35 min - nothing deducted'
    ])
  })
})
