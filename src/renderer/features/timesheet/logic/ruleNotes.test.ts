import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { computeDay, makeDayContext } from '@shared/rules'
import type { TimeInterval } from '@shared/types'
import { dayMark } from './dayMark'
import { breakNote, coreTimeNote, dayRuleNotes, frameCutNotes } from './ruleNotes'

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
      tone: 'info',
      credit: { rule: 'break', takenMin: 30, creditedMin: 0 }
    })
  })

  it('says when a break was too short', () => {
    expect(note(TUE, [iv('07:00', '11:30'), iv('11:52', '16:00')])).toEqual({
      text: 'Break of 22 min was too short - 8 min deducted (minimum 30 min)',
      tone: 'info',
      credit: { rule: 'break', takenMin: 8, creditedMin: 0 }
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
      'No break between 11:30 and 13:30 - 30 min deducted automatically'
    )
  })

  it('is null without clocked time', () => {
    expect(note(TUE, [])).toBeNull()
  })
})

describe('frameCutNotes', () => {
  it('splits the uncredited time into before the frame start and after the frame end', () => {
    const intervals = [iv('06:30', '11:30'), iv('12:00', '19:13')]
    const day = computeDay(TUE, dayEntry(TUE, intervals), ctx)
    expect(frameCutNotes('en', day, rules)).toEqual([
      {
        text: 'Uncredited time: 15 min before 06:45',
        tone: 'info',
        credit: { rule: 'frameStart', takenMin: 15, creditedMin: 0 }
      },
      {
        text: 'Uncredited time: 13 min after 19:00',
        tone: 'info',
        credit: { rule: 'frameEnd', takenMin: 13, creditedMin: 0 }
      }
    ])
    expect(frameCutNotes('de', day, rules).map((n) => n.text)).toEqual([
      'Gestrichene Zeit: 15 min vor 06:45',
      'Gestrichene Zeit: 13 min nach 19:00'
    ])
  })

  it('says that a day with a taken-over value is settled (source unknown)', () => {
    const intervals = [iv('06:30', '15:00')]
    const day = computeDay(TUE, dayEntry(TUE, intervals, { workedOverrideHc: 800 }), ctx)
    expect(frameCutNotes('en', day, rules).map((n) => n.text)).toEqual([
      'Uncredited time: 15 min before 06:45',
      'Settled: the value was taken over - not counted as uncredited time'
    ])
  })

  it('a SAP value that differs from the rules keeps only "settled" (the reason says what SAP cut)', () => {
    const intervals = [iv('07:30', '12:00'), iv('12:30', '19:24')]
    const sap = { workedOverrideSource: 'sapStatement' as const }
    const differs = computeDay(
      TUE,
      dayEntry(TUE, intervals, { workedOverrideHc: 1140, ...sap }),
      ctx
    )
    expect(frameCutNotes('en', differs, rules).map((n) => n.text)).toEqual([
      'Settled: the value was taken from the SAP time statement - not counted as uncredited time'
    ])
    const same = computeDay(TUE, dayEntry(TUE, intervals, { workedOverrideHc: 1100, ...sap }), ctx)
    expect(frameCutNotes('en', same, rules)).toHaveLength(2)
  })

  it('is empty when nothing was cut, and dayRuleNotes adds the break', () => {
    const intervals = [iv('07:00', '11:30'), iv('12:05', '16:00')]
    const day = computeDay(TUE, dayEntry(TUE, intervals), ctx)
    expect(frameCutNotes('en', day, rules)).toEqual([])
    expect(dayRuleNotes('en', day, rules, intervals).map((n) => n.text)).toEqual([
      'Break of 35 min - nothing deducted'
    ])
  })
})

describe('core time note and the day mark', () => {
  it('names the uncovered core time, quietly, after the break', () => {
    const intervals = [iv('07:40', '11:45'), iv('13:52', '16:40')]
    const day = computeDay(TUE, dayEntry(TUE, intervals), ctx)
    expect(coreTimeNote('de', day)).toEqual({
      text: 'Kernzeit nicht abgedeckt: 13:30-13:52',
      tone: 'quiet'
    })
    expect(dayRuleNotes('en', day, rules, intervals).map((n) => n.text)).toEqual([
      'Break of 1 h 45 min - nothing deducted',
      'Core time not covered: 13:30-13:52'
    ])
  })

  it('is a cup for the break alone, a clock with uncredited or core time', () => {
    const brk = [iv('07:00', '16:18')]
    const brkDay = computeDay(TUE, dayEntry(TUE, brk), ctx)
    expect(dayMark('en', brkDay, rules, brk)).toEqual({
      icon: 'break',
      lines: ['No break clocked - 30 min deducted automatically']
    })
    const both = [iv('06:20', '11:30'), iv('12:00', '13:00'), iv('14:00', '16:30')]
    const bothDay = computeDay(TUE, dayEntry(TUE, both), ctx)
    expect(dayMark('de', bothDay, rules, both)).toEqual({
      icon: 'clock',
      lines: [
        '0,42 h außerhalb der Rahmenzeit nicht angerechnet',
        'Kernzeit nicht abgedeckt: 13:30-14:00'
      ]
    })
  })

  it('is null on a plain day and on a settled day without other notes', () => {
    const plain = [iv('08:00', '11:30'), iv('12:05', '16:30')]
    expect(dayMark('en', computeDay(TUE, dayEntry(TUE, plain), ctx), rules, plain)).toBeNull()
    const settled = [iv('06:30', '11:30'), iv('12:05', '16:30')]
    const day = computeDay(TUE, dayEntry(TUE, settled, { workedOverrideHc: 850 }), ctx)
    expect(dayMark('en', day, rules, settled)).toBeNull()
  })
})

describe('time credited by hand', () => {
  const early = [iv('06:15', '12:00'), iv('12:30', '15:30')]
  const shortBreak = [iv('07:10', '12:00'), iv('12:20', '16:05')]
  const credited = (intervals: TimeInterval[], credit: object) =>
    computeDay(TUE, dayEntry(TUE, intervals, { manualCredit: credit }), ctx)

  it('the frame note says what was credited, all or part', () => {
    const all = frameCutNotes('en', credited(early, { frameStart: 'all' }), rules)
    expect(all).toEqual([
      {
        text: '30 min before 06:45 - credited by you',
        tone: 'credited',
        credit: { rule: 'frameStart', takenMin: 30, creditedMin: 30 }
      }
    ])
    const part = frameCutNotes('de', credited(early, { frameStart: 20 }), rules)
    expect(part[0]?.text).toBe('20 min von 30 min vor 06:45 - von dir angerechnet')
  })

  it('the break note says what was credited', () => {
    const all = credited(shortBreak, { break: 'all' })
    expect(breakNote('en', all, rules, shortBreak)).toMatchObject({
      text: 'Break deduction of 10 min credited by you - nothing deducted',
      tone: 'credited'
    })
    const part = credited(shortBreak, { break: 5 })
    expect(breakNote('de', part, rules, shortBreak)?.text).toBe(
      '5 min von 10 min Pausenabzug von dir angerechnet'
    )
  })

  it('a day with a taken-over value offers no credit', () => {
    const day = computeDay(TUE, dayEntry(TUE, early, { workedOverrideHc: 850 }), ctx)
    expect(frameCutNotes('en', day, rules)[0]).not.toHaveProperty('credit')
  })

  it('the day head shows the pencil instead of the clock', () => {
    const mark = dayMark('en', credited(early, { frameStart: 20 }), rules, early)
    expect(mark?.icon).toBe('manual')
    expect(mark?.lines[0]).toBe('Credited by you: + 20 min')
    expect(mark?.lines).toContain('0.17 h outside the frame time not credited')
    expect(dayMark('en', credited(early, {}), rules, early)?.icon).toBe('clock')
  })
})
