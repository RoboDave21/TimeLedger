import { describe, expect, it } from 'vitest'
import { decimalSeparator, formatPercent, resolveLanguage } from './language'

describe('resolveLanguage', () => {
  it('uses an explicit choice', () => {
    expect(resolveLanguage('en', 'de-AT')).toBe('en')
    expect(resolveLanguage('de', 'en-US')).toBe('de')
  })
  it('follows a German system language', () => {
    expect(resolveLanguage('system', 'de')).toBe('de')
    expect(resolveLanguage('system', 'de-AT')).toBe('de')
    expect(resolveLanguage('system', 'DE-de')).toBe('de')
  })
  it('falls back to English for every other system language', () => {
    expect(resolveLanguage('system', 'en-GB')).toBe('en')
    expect(resolveLanguage('system', 'fr-FR')).toBe('en')
    expect(resolveLanguage('system', '')).toBe('en')
  })
})

describe('number formatting by language', () => {
  it('has the decimal separator of the language', () => {
    expect(decimalSeparator('de')).toBe(',')
    expect(decimalSeparator('en')).toBe('.')
  })
  it('writes percentages', () => {
    expect(formatPercent(42, 'en')).toBe('42%')
    expect(formatPercent(42.4, 'de')).toBe('42 %')
  })
})
