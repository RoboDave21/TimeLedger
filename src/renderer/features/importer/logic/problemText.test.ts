import { describe, expect, it } from 'vitest'
import { problemsByFile, type ImportProblem } from '@shared/importers'
import { problemReason, problemsPlainText, problemWhere } from './problemText'

const broken: ImportProblem = {
  file: '',
  line: 4,
  date: '2026-09-02',
  text: '02.09.2026   7:6O   16:50',
  reason: 'invalidClockTime',
  params: { value: '7:6O' },
  consequence: 'lineSkipped'
}

describe('problem texts', () => {
  it('says where, why (the user value untranslated) and what happened', () => {
    expect(problemWhere('de', broken)).toBe('Zeile 4 · 2. Sep 2026')
    expect(problemWhere('en', { ...broken, line: undefined, date: undefined })).toBe('Whole file')
    expect(problemReason('de', broken)).toBe('Uhrzeit „7:6O“ ist keine gültige Uhrzeit.')
    expect(
      problemReason('en', { ...broken, reason: 'unknownUnit', params: { value: 'MIN' } })
    ).toBe('Unit "MIN" is unknown - expected H or STD.')
  })

  it('copies the list as plain text, per file', () => {
    const text = problemsPlainText('de', problemsByFile([broken]))
    expect(text.split('\n')).toEqual([
      'Probleme beim Einlesen (1)',
      '',
      'Eingefügter Text',
      '- Zeile 4 · 2. Sep 2026: Uhrzeit „7:6O“ ist keine gültige Uhrzeit. Zeile nicht übernommen.',
      '    02.09.2026   7:6O   16:50'
    ])
  })
})
