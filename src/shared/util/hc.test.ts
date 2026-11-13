import { describe, expect, it } from 'vitest'
import { formatHc, hcToHours, minutesToHc, parseHoursInput, sumHc } from './hc'

describe('minutesToHc', () => {
  it('converts and rounds half up', () => {
    expect(minutesToHc(0)).toBe(0)
    expect(minutesToHc(60)).toBe(100)
    expect(minutesToHc(30)).toBe(50)
    expect(minutesToHc(1)).toBe(2) // 1.67
    expect(minutesToHc(508)).toBe(847) // 846.67
    expect(minutesToHc(518)).toBe(863) // 863.33
  })
})

describe('hcToHours / sumHc', () => {
  it('works', () => {
    expect(hcToHours(850)).toBe(8.5)
    expect(sumHc([])).toBe(0)
    expect(sumHc([850, 450, -100])).toBe(1200)
  })
})

describe('formatHc', () => {
  it('defaults to 2 decimals with a dot', () => {
    expect(formatHc(850)).toBe('8.50')
    expect(formatHc(5)).toBe('0.05')
    expect(formatHc(0)).toBe('0.00')
    expect(formatHc(123456)).toBe('1234.56')
  })
  it('supports separator, trimZeros, decimals and plus', () => {
    expect(formatHc(850, { separator: ',' })).toBe('8,50')
    expect(formatHc(850, { trimZeros: true })).toBe('8.5')
    expect(formatHc(700, { trimZeros: true })).toBe('7')
    expect(formatHc(833, { trimZeros: true, separator: ',' })).toBe('8,33')
    expect(formatHc(5050, { trimZeros: true, separator: ',' })).toBe('50,5')
    expect(formatHc(845, { decimals: 1 })).toBe('8.5')
    expect(formatHc(844, { decimals: 1 })).toBe('8.4')
    expect(formatHc(850, { showPlus: true })).toBe('+8.50')
    expect(formatHc(0, { showPlus: true })).toBe('0.00')
  })
  it('formats negatives with a minus and avoids -0', () => {
    expect(formatHc(-850)).toBe('-8.50')
    expect(formatHc(-5, { trimZeros: true })).toBe('-0.05')
    expect(formatHc(-4, { decimals: 1 })).toBe('0.0')
    expect(formatHc(-850, { showPlus: true })).toBe('-8.50')
  })
})

describe('parseHoursInput', () => {
  it('parses decimals and h:mm', () => {
    expect(parseHoursInput('8')).toBe(800)
    expect(parseHoursInput('8,5')).toBe(850)
    expect(parseHoursInput('8.5')).toBe(850)
    expect(parseHoursInput('.5')).toBe(50)
    expect(parseHoursInput('8.')).toBe(800)
    expect(parseHoursInput('8.25')).toBe(825)
    expect(parseHoursInput('8.255')).toBe(826)
    expect(parseHoursInput('8:30')).toBe(850)
    expect(parseHoursInput('0:20')).toBe(33)
    expect(parseHoursInput('  7,75 ')).toBe(775)
    expect(parseHoursInput('24')).toBe(2400)
  })
  it('rejects empty, invalid, negative and > 24 h', () => {
    expect(parseHoursInput('')).toBeNull()
    expect(parseHoursInput('   ')).toBeNull()
    expect(parseHoursInput('.')).toBeNull()
    expect(parseHoursInput('abc')).toBeNull()
    expect(parseHoursInput('-1')).toBeNull()
    expect(parseHoursInput('24.01')).toBeNull()
    expect(parseHoursInput('25')).toBeNull()
    expect(parseHoursInput('8:60')).toBeNull()
    expect(parseHoursInput('8,5,5')).toBeNull()
  })
  it('accepts a higher limit when given (week totals)', () => {
    expect(parseHoursInput('39.5', 16800)).toBe(3950)
    expect(parseHoursInput('40:30', 16800)).toBe(4050)
    expect(parseHoursInput('169', 16800)).toBeNull()
  })
  it('accepts a sign only when allowed', () => {
    expect(parseHoursInput('-2,5')).toBeNull()
    expect(parseHoursInput('+2,5')).toBe(250)
    expect(parseHoursInput('-2,5', 2400, true)).toBe(-250)
    expect(parseHoursInput('−1:30', 2400, true)).toBe(-150)
    expect(parseHoursInput('- 3', 2400, true)).toBe(-300)
    expect(parseHoursInput('-0', 2400, true)).toBe(0)
    expect(parseHoursInput('-25', 2400, true)).toBeNull()
    expect(parseHoursInput('-', 2400, true)).toBeNull()
    expect(parseHoursInput('--1', 2400, true)).toBeNull()
  })
})
