import { describe, expect, it } from 'vitest'
import { formatClock, formatDuration, parseClockInput } from './clock'
import { newId } from './id'

describe('formatClock', () => {
  it('pads hours and minutes', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(450)).toBe('07:30')
    expect(formatClock(1439)).toBe('23:59')
  })
})

describe('parseClockInput', () => {
  it('accepts the supported forms', () => {
    expect(parseClockInput('7:30')).toBe(450)
    expect(parseClockInput('07:30')).toBe(450)
    expect(parseClockInput('730')).toBe(450)
    expect(parseClockInput('0730')).toBe(450)
    expect(parseClockInput('7')).toBe(420)
    expect(parseClockInput('7.30')).toBe(450)
    expect(parseClockInput('7,30')).toBe(450)
    expect(parseClockInput(' 16:05 ')).toBe(965)
    expect(parseClockInput('0')).toBe(0)
    expect(parseClockInput('23:59')).toBe(1439)
  })
  it('rejects invalid input', () => {
    for (const t of ['', 'x', '24:00', '7:60', '7:5', '12345', '-7', '7.5', '2460']) {
      expect(parseClockInput(t)).toBeNull()
    }
  })
})

describe('formatDuration', () => {
  it('formats h:mm', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(600)).toBe('10:00')
    expect(formatDuration(-5)).toBe('-0:05')
  })
})

describe('newId', () => {
  it('uses the prefix and is unique', () => {
    const a = newId('prj')
    const b = newId('prj')
    expect(a).toMatch(/^prj-[0-9a-z]{8,}$/)
    expect(a).not.toBe(b)
  })
})
