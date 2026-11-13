import { describe, expect, it } from 'vitest'
import { austrianHolidays } from '@shared/calendar'
import { CATEGORY_IDS, defaultCategories } from '@shared/defaults'
import { categoryDisplayName, holidayDisplayName } from './displayNames'

describe('holidayDisplayName', () => {
  const easterMonday = austrianHolidays(2026).find((h) => h.key === 'easterMonday')!

  it('translates a generated holiday', () => {
    expect(holidayDisplayName(easterMonday, 'de')).toBe('Ostermontag')
    expect(holidayDisplayName(easterMonday, 'en')).toBe('Easter Monday')
    const may1 = { date: '2026-05-01', name: 'Labour Day', key: 'labourDay' as const }
    expect(holidayDisplayName(may1, 'de')).toBe('Staatsfeiertag')
  })

  it('recognises an older stored holiday without a key', () => {
    expect(holidayDisplayName({ date: '2026-12-26', name: "St. Stephen's Day" }, 'de')).toBe(
      'Stefanitag'
    )
  })

  it('keeps names the user changed or added', () => {
    expect(holidayDisplayName({ ...easterMonday, name: 'Ostermontag (frei)' }, 'en')).toBe(
      'Ostermontag (frei)'
    )
    expect(holidayDisplayName({ date: '2026-07-03', name: 'Company day' }, 'de')).toBe(
      'Company day'
    )
  })
})

describe('categoryDisplayName', () => {
  const byId = new Map(defaultCategories().map((c) => [c.id, c]))

  it('translates built-in categories with their default name', () => {
    expect(categoryDisplayName(byId.get(CATEGORY_IDS.development)!, 'de')).toBe('Entwicklung')
    expect(categoryDisplayName(byId.get(CATEGORY_IDS.costCenter)!, 'de')).toBe('Kostenstelle')
    expect(categoryDisplayName(byId.get(CATEGORY_IDS.offer)!, 'en')).toBe('Offers')
  })

  it('keeps renamed and user-made categories as stored', () => {
    const renamed = { ...byId.get(CATEGORY_IDS.execution)!, name: 'Montage' }
    expect(categoryDisplayName(renamed, 'en')).toBe('Montage')
    const own = { ...byId.get(CATEGORY_IDS.other)!, id: 'cat-own', name: 'Other' }
    expect(categoryDisplayName(own, 'de')).toBe('Other')
  })
})
