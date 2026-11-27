import { describe, expect, it } from 'vitest'
import { baseName, folderName, mergeReadFiles, originOf } from './fileNames'

/** Files of the same name from different folders (fictitious paths). */

interface F {
  fileName: string
  path?: string
  n: number
}
const merge = (kept: F[], added: F[]) =>
  mergeReadFiles(
    kept,
    added,
    (f) => originOf(f.fileName, f.path),
    (f, fileName) => ({ ...f, fileName })
  )
const at = (path: string, n: number): F => ({ fileName: baseName(path), path, n })

describe('files of the same name from different folders', () => {
  it('knows the folder and the own name of a path', () => {
    expect(folderName('C:\\data\\2024-01\\Zeitnachweis.txt')).toBe('2024-01')
    expect(baseName('C:\\data\\2024-01\\Zeitnachweis.txt')).toBe('Zeitnachweis.txt')
    expect(folderName('Zeitnachweis.txt')).toBe('')
  })

  it('keeps both and names them with their folder', () => {
    const one = merge([], [at('C:\\s\\2024-01\\Z.txt', 1)])
    expect(one.map((f) => f.fileName)).toEqual(['Z.txt'])
    const two = merge(one, [at('C:\\s\\2024-02\\Z.txt', 2)])
    expect(two.map((f) => [f.fileName, f.n])).toEqual([
      ['2024-01/Z.txt', 1],
      ['2024-02/Z.txt', 2]
    ])
    // In one batch too (dropped from a search result).
    const batch = merge([], [at('C:\\s\\a\\Z.txt', 1), at('C:\\s\\b\\Z.txt', 2)])
    expect(batch.map((f) => f.fileName)).toEqual(['a/Z.txt', 'b/Z.txt'])
  })

  it('reads a file from the same place again in its place', () => {
    const two = merge([], [at('C:\\s\\a\\Z.txt', 1), at('C:\\s\\b\\Z.txt', 2)])
    const again = merge(two, [at('C:\\s\\a\\Z.txt', 3)])
    expect(again.map((f) => [f.fileName, f.n])).toEqual([
      ['b/Z.txt', 2],
      ['a/Z.txt', 3]
    ])
  })

  it('without paths (browser preview) the name decides, as before', () => {
    const again = merge([{ fileName: 'Z.txt', n: 1 }], [{ fileName: 'Z.txt', n: 2 }])
    expect(again).toEqual([{ fileName: 'Z.txt', n: 2 }])
  })
})
