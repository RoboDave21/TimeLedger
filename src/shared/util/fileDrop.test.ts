import { describe, expect, it } from 'vitest'
import { FILE_DROP_RULES, MAX_SAP_STATEMENT_FILES, MAX_TEXT_FILES } from '../importers/droppedFiles'
import { MAX_DROPPED_FILES, dropProblem, fileExtension, isFileDrag } from './fileDrop'

describe('fileExtension', () => {
  it('reads the ending of names and paths, lower-case', () => {
    expect(fileExtension('Zeitnachweis.TXT')).toBe('txt')
    expect(fileExtension('C:\\Users\\jane\\AG.list.xls')).toBe('xls')
    expect(fileExtension('/home/jane/Stunden.xlsx')).toBe('xlsx')
    expect(fileExtension('README')).toBe('')
    expect(fileExtension('.hidden')).toBe('')
    expect(fileExtension('C:\\folder.d\\noending')).toBe('')
  })
})

describe('dropProblem', () => {
  const { sapStatement, textFiles, legacyExcel } = FILE_DROP_RULES

  it('takes fitting files', () => {
    expect(dropProblem(sapStatement, ['Zeitnachweis.txt'])).toBeNull()
    expect(dropProblem(textFiles, ['AG.txt', 'AF.TXT', 'SAP-Okt.XLS'])).toBeNull()
    expect(dropProblem(legacyExcel, ['Stunden 2026.xlsm'])).toBeNull()
  })

  it('names a wrong type (also when only one of several does not fit)', () => {
    expect(dropProblem(sapStatement, ['Stunden.xlsx'])).toBe('wrongType')
    expect(dropProblem(textFiles, ['AG.txt', 'photo.png'])).toBe('wrongType')
    expect(dropProblem(legacyExcel, ['Stunden.xls'])).toBe('wrongType')
    expect(dropProblem(textFiles, [])).toBe('wrongType')
  })

  it('names too many files where only one fits, and caps the rest', () => {
    expect(dropProblem(sapStatement, ['a.txt', 'b.txt'])).toBe('tooMany')
    expect(dropProblem(legacyExcel, ['a.xlsx', 'b.xlsx'])).toBe('tooMany')
    const many = Array.from({ length: MAX_DROPPED_FILES + 1 }, (_, i) => `${i}.xlsx`)
    expect(dropProblem({ ...legacyExcel, multiple: true }, many)).toBe('tooMany')
    expect(dropProblem({ ...legacyExcel, multiple: true }, many.slice(1))).toBeNull()
    // SAP bookings of old years: one file per calendar week.
    const weeks = Array.from({ length: MAX_TEXT_FILES + 1 }, (_, i) => `KW${i}.txt`)
    expect(dropProblem(textFiles, weeks)).toBe('tooMany')
    expect(dropProblem(textFiles, weeks.slice(1))).toBeNull()
  })

  it('takes a whole stack of statements for the import of old years', () => {
    const { sapStatements } = FILE_DROP_RULES
    const stack = Array.from({ length: MAX_SAP_STATEMENT_FILES }, (_, i) => `${i}.txt`)
    expect(dropProblem(sapStatements, stack)).toBeNull()
    expect(dropProblem(sapStatements, [...stack, 'one-more.txt'])).toBe('tooMany')
    expect(dropProblem(sapStatements, ['2019-03.txt', 'Stunden.xlsx'])).toBe('wrongType')
  })
})

describe('isFileDrag', () => {
  it('is true only when the drag carries files', () => {
    expect(isFileDrag(['Files'])).toBe(true)
    expect(isFileDrag(['text/plain', 'Files'])).toBe(true)
    expect(isFileDrag(['text/plain', 'text/uri-list'])).toBe(false)
    expect(isFileDrag(undefined)).toBe(false)
  })
})
