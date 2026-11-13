import { describe, expect, it } from 'vitest'
import {
  customPeriod,
  periodForDay,
  periodForMonth,
  periodForWeek,
  periodLabel,
  shiftPeriod
} from './period'

describe('period constructors', () => {
  it('builds ranges', () => {
    expect(periodForDay('2026-08-21').range).toEqual({ from: '2026-08-21', to: '2026-08-21' })
    expect(periodForWeek('2026-08-21').range).toEqual({ from: '2026-08-17', to: '2026-08-23' })
    expect(periodForMonth('2024-02-10').range).toEqual({ from: '2024-02-01', to: '2024-02-29' })
    expect(customPeriod('2026-08-25', '2026-08-21').range).toEqual({ from: '2026-08-21', to: '2026-08-25' })
  })
})

describe('shiftPeriod', () => {
  it('shifts each kind', () => {
    expect(shiftPeriod(periodForDay('2026-12-31'), 1).range.from).toBe('2027-01-01')
    expect(shiftPeriod(periodForWeek('2026-12-31'), 1).range).toEqual({ from: '2027-01-04', to: '2027-01-10' })
    expect(shiftPeriod(periodForMonth('2026-01-31'), -1).range).toEqual({ from: '2025-12-01', to: '2025-12-31' })
    expect(shiftPeriod(periodForMonth('2026-01-15'), 1).range).toEqual({ from: '2026-02-01', to: '2026-02-28' })
  })
  it('shifts custom ranges by their own length', () => {
    const p = shiftPeriod(customPeriod('2026-08-21', '2026-08-25'), 1)
    expect(p).toEqual({ kind: 'custom', range: { from: '2026-08-26', to: '2026-08-30' } })
    expect(shiftPeriod(p, -1).range).toEqual({ from: '2026-08-21', to: '2026-08-25' })
  })
  it('shifts whole-month custom ranges by months', () => {
    const p = shiftPeriod(customPeriod('2026-10-01', '2026-11-30'), 1)
    expect(p.range).toEqual({ from: '2026-12-01', to: '2027-01-31' })
    expect(shiftPeriod(customPeriod('2026-01-01', '2026-02-28'), -1).range).toEqual({
      from: '2025-11-01',
      to: '2025-12-31'
    })
  })
})

describe('periodLabel', () => {
  it('labels days, weeks and months', () => {
    expect(periodLabel(periodForDay('2026-08-21'), 'de')).toBe('21.08.2026')
    expect(periodLabel(periodForWeek('2026-08-21'), 'de')).toBe('KW34 August 2026')
    expect(periodLabel(periodForMonth('2026-10-05'), 'de')).toBe('Oktober 2026')
    expect(periodLabel(periodForMonth('2026-10-05'), 'en')).toBe('October 2026')
    expect(periodLabel(periodForMonth('2026-03-05'), 'de')).toBe('März 2026')
  })
  it('takes the week month/year from the Thursday', () => {
    expect(periodLabel(periodForWeek('2026-09-28'), 'de')).toBe('KW40 Oktober 2026')
    expect(periodLabel(periodForWeek('2025-12-29'), 'de')).toBe('KW1 Januar 2026')
    expect(periodLabel(periodForWeek('2027-01-02'), 'en')).toBe('KW53 December 2026')
  })
  it('labels custom ranges', () => {
    expect(periodLabel(customPeriod('2026-10-01', '2026-11-30'), 'de')).toBe('Oktober-November 2026')
    expect(periodLabel(customPeriod('2026-12-01', '2027-01-31'), 'de')).toBe('Dezember 2026-Januar 2027')
    expect(periodLabel(customPeriod('2026-08-17', '2026-09-04'), 'de')).toBe('KW34-36 2026')
    expect(periodLabel(customPeriod('2026-08-17', '2026-09-06'), 'de')).toBe('KW34-36 2026')
    expect(periodLabel(customPeriod('2026-12-21', '2027-01-08'), 'de')).toBe('KW52 2026-KW1 2027')
    expect(periodLabel(customPeriod('2026-08-21', '2026-08-25'), 'de')).toBe('21.08.2026-25.08.2026')
    // Mon-Fri of a single week is not a full week
    expect(periodLabel(customPeriod('2026-08-17', '2026-08-21'), 'de')).toBe('17.08.2026-21.08.2026')
  })
  it('uses the simple label when a custom range equals a day/week/month', () => {
    expect(periodLabel(customPeriod('2026-08-21', '2026-08-21'), 'de')).toBe('21.08.2026')
    expect(periodLabel(customPeriod('2026-08-17', '2026-08-23'), 'de')).toBe('KW34 August 2026')
    expect(periodLabel(customPeriod('2026-02-01', '2026-02-28'), 'de')).toBe('Februar 2026')
  })
})
