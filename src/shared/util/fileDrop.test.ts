import { describe, expect, it } from 'vitest'
import { FILE_DROP_RULES } from '../importers/droppedFiles'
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
    const many = Array.from({ length: MAX_DROPPED_FILES + 1 }, (_, i) => `${i}.txt`)
    expect(dropProblem(textFiles, many)).toBe('tooMany')
    expect(dropProblem(textFiles, many.slice(1))).toBeNull()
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
