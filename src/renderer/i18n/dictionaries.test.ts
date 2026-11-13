import { describe, expect, it } from 'vitest'
import { flatTable, translate } from './translate'

/**
 * Beyond the compile-time check (de is typed against en): both dictionaries
 * have exactly the same keys, no empty texts, and the same {placeholders}.
 */
const en = flatTable('en')
const de = flatTable('de')
const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('dictionaries', () => {
  it('have the same keys in English and German', () => {
    expect([...de.keys()].sort()).toEqual([...en.keys()].sort())
  })

  it('have no empty texts', () => {
    for (const [lang, table] of [
      ['en', en],
      ['de', de]
    ] as const) {
      for (const [key, text] of table) expect(text.trim(), `${lang}: ${key}`).not.toBe('')
    }
  })

  it('use the same placeholders in both languages', () => {
    for (const [key, text] of en) {
      expect(placeholders(de.get(key) ?? ''), key).toEqual(placeholders(text))
    }
  })
})

describe('translate', () => {
  it('fills placeholders', () => {
    expect(translate('en', 'shell.undoAction', { action: 'Edit times' })).toBe('Undo: Edit times')
    expect(translate('de', 'timesheet.month.bookMonth', { month: 'Oktober' })).toBe(
      'Oktober buchen'
    )
  })

  it('uses the glossary words', () => {
    expect(translate('de', 'shell.views.timesheet')).toBe('Stundenerfassung')
    expect(translate('de', 'shell.views.booking')).toBe('SAP-Buchung')
    expect(translate('de', 'timesheet.figures.wholeWeek')).toBe('Ganze Woche')
    expect(translate('de', 'timesheet.over.badge', { hours: '0,5' })).toBe('0,5 zu viel')
  })
})
