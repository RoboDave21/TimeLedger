import { describe, expect, it } from 'vitest'
import {
  planAreaImport,
  summarizeData,
  buildAreaFile,
  parseAreaFile,
  areaFileText
} from '@shared/dataAreas'
import { sampleData } from '@shared/dataAreas/dataAreasTestData'
import { testData } from '@shared/demo'
import {
  areaCountLine,
  deleteSentence,
  joinList,
  previewNotes,
  previewRows,
  unit
} from './areaText'

/** Hours come with a no-break space before "h". */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

describe('texts of "Your data"', () => {
  const s = summarizeData(sampleData())

  it('counts with singular and plural', () => {
    expect(unit('de', 'projects', 1)).toBe('1 Projekt')
    expect(unit('de', 'projects', 52)).toBe('52 Projekte')
    expect(joinList('de', ['a', 'b', 'c'])).toBe('a, b und c')
    expect(joinList('en', ['a'])).toBe('a')
  })

  it('row counts', () => {
    expect(areaCountLine('de', 'projects', s)).toBe('2 Projekte · 5 Kategorien')
    expect(areaCountLine('de', 'times', s)).toBe('4 Tage · 2025 – 2026')
    expect(areaCountLine('en', 'bookings', s)).toBe('3 SAP bookings')
    expect(areaCountLine('de', 'times', summarizeData(testData('2026-11-26')))).toBe(
      'Noch keine Zeiten'
    )
  })

  it('names exactly what a delete takes', () => {
    expect(plain(deleteSentence('de', 'projects', s))).toBe(
      '2 Projekte, 5 Kategorien, 25 h auf Projekten und 3 SAP-Buchungen dieser Projekte werden gelöscht.'
    )
    expect(deleteSentence('de', 'bookings', s)).toBe('3 SAP-Buchungen werden gelöscht.')
    expect(plain(deleteSentence('en', 'times', s))).toBe(
      '4 days (2025 – 2026), 25 h on projects and 1 week of Whole week hours are deleted.'
    )
    expect(deleteSentence('de', 'everything', s)).toContain('1 Gleitzeit- oder Urlaubskorrektur')
  })

  it('preview rows and notes of a times file into an empty TimeLedger', () => {
    const parsed = parseAreaFile(
      areaFileText(buildAreaFile(sampleData(), 'times', '0.5.1')),
      'times'
    )
    if (!parsed.ok) throw new Error(parsed.error)
    const { preview } = planAreaImport(testData('2026-11-26'), parsed.file, false)
    expect(previewRows('de', preview)).toEqual([
      ['Tage', '4 neu · 0 geändert · 0 unverändert'],
      ['Ganze Woche', '1 neu · 0 geändert · 0 unverändert']
    ])
    expect(previewNotes('de', preview)).toEqual([
      '2 Projekte, auf die sich die Zeiten beziehen, fehlen hier und werden angelegt.'
    ])
  })
})
