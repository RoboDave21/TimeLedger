import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '../demo/fixtures'
import type { DayEntry, TimeInterval } from '../types'
import { joinTouching, outsideFrame, uncoveredParts } from './clockRanges'
import { makeDayContext } from './context'
import { computeDay } from './dayComputation'

const MON = '2026-11-09'
const FRI = '2026-11-13'
const SAT = '2026-11-14'
const HOLIDAY = '2026-12-08'
const TODAY = '2026-12-20'
const ctx = makeDayContext(testData(TODAY), TODAY)

function run(date: string, intervals: TimeInterval[], extra: Partial<DayEntry> = {}) {
  return computeDay(date, dayEntry(date, intervals, extra), ctx)
}

const clock = (h: number, m = 0): number => h * 60 + m

describe('clock range helpers', () => {
  it('cuts the parts outside the frame', () => {
    expect(outsideFrame(clock(6, 20), clock(19, 40), clock(6, 45), clock(19))).toEqual([
      { start: clock(6, 20), end: clock(6, 45) },
      { start: clock(19), end: clock(19, 40) }
    ])
    expect(outsideFrame(clock(7), clock(16), clock(6, 45), clock(19))).toEqual([])
    expect(outsideFrame(clock(5), clock(6), clock(6, 45), null)).toEqual([
      { start: clock(5), end: clock(6) }
    ])
  })

  it('joins touching pieces only', () => {
    const joined = joinTouching([
      { start: 390, end: 405 },
      { start: 360, end: 390 },
      { start: 1150, end: 1160 },
      { start: 1155, end: 1170 }
    ])
    expect(joined).toEqual([
      { start: 360, end: 405 },
      { start: 1150, end: 1160 },
      { start: 1155, end: 1170 }
    ])
  })

  it('finds the uncovered parts of a window', () => {
    const w = { start: clock(13, 30), end: clock(16) }
    expect(uncoveredParts(w, [{ start: clock(13, 52), end: clock(17) }])).toEqual([
      { start: clock(13, 30), end: clock(13, 52) }
    ])
    expect(
      uncoveredParts(w, [
        { start: clock(13), end: clock(14) },
        { start: clock(14, 30), end: clock(15) }
      ])
    ).toEqual([
      { start: clock(14), end: clock(14, 30) },
      { start: clock(15), end: clock(16) }
    ])
    expect(uncoveredParts(w, [{ start: clock(8), end: clock(17) }])).toEqual([])
    expect(uncoveredParts(w, [])).toEqual([w])
  })
})

describe('frame cut pieces and uncredited time', () => {
  it('keeps the pieces cut before and after the frame', () => {
    const d = run(MON, [iv('06:20', '11:45'), iv('12:15', '19:40')])
    expect(d.frameCutPieces).toEqual([
      { start: clock(6, 20), end: clock(6, 45) },
      { start: clock(19), end: clock(19, 40) }
    ])
    expect(d.frameCutMin).toBe(65)
    expect(d.uncreditedMin).toBe(65)
  })

  it('a day with hours entered by hand is settled', () => {
    const d = run(MON, [iv('06:20', '16:00')], { workedOverrideHc: 900 })
    expect(d.frameCutMin).toBe(25)
    expect(d.uncreditedMin).toBe(0)
  })

  it('flextime intervals are never cut (they are not credited)', () => {
    const d = run(MON, [iv('06:00', '07:00', 'flextime'), iv('07:00', '16:00')])
    expect(d.frameCutPieces).toEqual([])
  })
})

describe('core time gaps', () => {
  it('a day covering the core time has no gap', () => {
    expect(run(MON, [iv('08:00', '12:00'), iv('12:30', '16:30')]).coreGaps).toEqual([])
  })

  it('names the uncovered piece after a long lunch', () => {
    expect(run(MON, [iv('07:40', '11:45'), iv('13:52', '16:40')]).coreGaps).toEqual([
      { start: clock(13, 30), end: clock(13, 52) }
    ])
  })

  it('every interval kind covers, a flextime interval too', () => {
    const d = run(MON, [
      iv('08:00', '09:00', 'paidAbsence'),
      iv('09:00', '12:00', 'homeoffice'),
      iv('13:00', '14:00'),
      iv('14:00', '16:00', 'flextime')
    ])
    expect(d.coreGaps).toEqual([])
  })

  it('Friday has one window until 12:00', () => {
    expect(run(FRI, [iv('07:00', '11:30')]).coreGaps).toEqual([
      { start: clock(11, 30), end: clock(12) }
    ])
  })

  it('no hint without times, with an absence, on holidays and weekends, or while open', () => {
    expect(computeDay(MON, undefined, ctx).coreGaps).toEqual([])
    expect(run(MON, []).coreGaps).toEqual([])
    expect(
      run(MON, [iv('07:00', '10:00')], { absence: { type: 'vacation', hc: 400 } }).coreGaps
    ).toEqual([])
    expect(run(MON, [iv('07:00', '10:00')], { absence: { type: 'flextime' } }).coreGaps).toEqual([])
    expect(run(HOLIDAY, [iv('09:00', '10:00')]).coreGaps).toEqual([])
    expect(run(SAT, [iv('09:00', '10:00')]).coreGaps).toEqual([])
    expect(run(MON, [iv('07:00', '10:00'), iv('10:30', null)]).coreGaps).toEqual([])
  })

  it('changes no figure', () => {
    const a = run(MON, [iv('07:40', '11:45'), iv('13:52', '16:40')])
    const noCore = makeDayContext(testData(TODAY), TODAY)
    noCore.settings = {
      ...noCore.settings,
      timeRules: { ...noCore.settings.timeRules, coreTimeByWeekday: [[], [], [], [], [], [], []] }
    }
    const b = computeDay(MON, dayEntry(MON, [iv('07:40', '11:45'), iv('13:52', '16:40')]), noCore)
    expect(b.coreGaps).toEqual([])
    expect({ ...a, coreGaps: [] }).toEqual(b)
  })
})
