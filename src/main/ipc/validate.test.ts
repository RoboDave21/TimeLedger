import { describe, expect, it } from 'vitest'
import { expectDroppedPaths } from './validate'

// Paths as Windows gives them; on another system the absolute check differs.
const ABS = process.platform === 'win32' ? 'C:\\Users\\jane\\Desktop\\' : '/home/jane/'

describe('expectDroppedPaths (files dropped onto Import / Check)', () => {
  it('takes absolute paths with the endings of the place', () => {
    expect(expectDroppedPaths([`${ABS}Zeitnachweis.TXT`], 'sapStatement')).toHaveLength(1)
    expect(expectDroppedPaths([`${ABS}AG.txt`, `${ABS}SAP.XLS`], 'textFiles')).toHaveLength(2)
    expect(expectDroppedPaths([`${ABS}Stunden.xlsx`], 'legacyExcel')).toHaveLength(1)
  })

  it('refuses other endings, too many files, relative or empty paths and non-strings', () => {
    expect(() => expectDroppedPaths([`${ABS}Stunden.xlsx`], 'sapStatement')).toThrow()
    expect(() => expectDroppedPaths([`${ABS}a.txt`, `${ABS}b.txt`], 'sapStatement')).toThrow()
    expect(() => expectDroppedPaths(['Zeitnachweis.txt'], 'sapStatement')).toThrow()
    expect(() => expectDroppedPaths([''], 'sapStatement')).toThrow()
    expect(() => expectDroppedPaths([], 'textFiles')).toThrow()
    expect(() => expectDroppedPaths('C:\\a.txt', 'textFiles')).toThrow()
    expect(() => expectDroppedPaths([42], 'textFiles')).toThrow()
  })
})
