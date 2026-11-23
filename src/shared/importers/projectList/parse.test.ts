import { describe, expect, it } from 'vitest'
import { decodeTextBytes } from '../decodeText'
import { parseProjectList } from './parse'

/** Fictitious lines only (no real projects). */

function one(line: string) {
  const parsed = parseProjectList(line, 'list.txt')
  return { project: parsed.projects[0], skipped: parsed.skipped[0] }
}

describe('parseProjectList', () => {
  it('reads clean offer and execution lines', () => {
    const parsed = parseProjectList(
      'AG100100_010_Pump station South\r\n\r\nAF200200_Hall 7 extension\r\n',
      'list.txt'
    )
    expect(parsed.skipped).toEqual([])
    expect(parsed.projects).toEqual([
      {
        kind: 'offer',
        code: 'AG100100.010',
        name: 'Pump station South',
        file: 'list.txt',
        line: 1,
        text: 'AG100100_010_Pump station South',
        tidied: false
      },
      {
        kind: 'execution',
        code: 'AF200200',
        name: 'Hall 7 extension',
        file: 'list.txt',
        line: 3,
        text: 'AF200200_Hall 7 extension',
        tidied: false
      }
    ])
  })

  it.each([
    ['AG100100 010_Pump station', 'a space instead of the first "_"'],
    ['AG100100_010 Pump station', 'a space instead of the second "_"'],
    ['AG100100 010 Pump station', 'spaces only'],
    ['AG100100  010_Pump  station', 'double spaces'],
    ['AG100100 _010_Pump station', 'a space before "_"'],
    ['AG100100_ 010 _ Pump station', 'spaces around "_"'],
    ['AG100100.010_Pump station', 'the PSP form with a dot'],
    ['ag100100_010_Pump station', 'a lower-case prefix']
  ])('tolerates %s (%s)', (line) => {
    const { project, skipped } = one(line)
    expect(skipped).toBeUndefined()
    expect(project).toMatchObject({ code: 'AG100100.010', name: 'Pump station', tidied: true })
  })

  it('tidies execution lines too and keeps an "M" in front', () => {
    expect(one('AF200200 Hall  7').project).toMatchObject({
      code: 'AF200200',
      name: 'Hall 7',
      tidied: true
    })
    expect(one('MAG100100_010_Old offer').project).toMatchObject({
      kind: 'offer',
      code: 'MAG100100.010',
      tidied: false
    })
    expect(one('MAF200200_Old execution').project).toMatchObject({ code: 'MAF200200' })
  })

  it('keeps digits and dashes that belong to the name', () => {
    expect(one('AF200200_2nd stage - Kopie').project?.name).toBe('2nd stage - Kopie')
    expect(one('AG100100_010_3 pumps').project?.name).toBe('3 pumps')
    expect(one('AG100100_010_Xylene tank').project?.name).toBe('Xylene tank')
  })

  it.each([
    ['AG100100_0xx_Placeholder', 'placeholder'],
    ['AG100100_XXX_Placeholder', 'placeholder'],
    ['AG1001XX_007_Placeholder', 'placeholder'],
    ['AG1001_08_Short', 'incomplete'],
    ['AG100100_01_Short position', 'incomplete'],
    ['AG100100_Without position', 'incomplete'],
    ['AF20020_Short', 'incomplete'],
    ['AF2002000_Long', 'tooLong'],
    ['AG100100_0100_Long position', 'tooLong'],
    ['AG100100_010', 'noName'],
    ['AF200200_  ', 'noName'],
    ['Offers 2024', 'unrecognised'],
    ['Africa hall', 'unrecognised'],
    ['EN300300_Other kind', 'unrecognised']
  ])('skips %s (%s)', (line, reason) => {
    const { project, skipped } = one(line)
    expect(project).toBeUndefined()
    expect(skipped).toEqual({ file: 'list.txt', line: 1, text: line.trim(), reason })
  })

  it('counts lines from 1 with blank lines and a byte order mark', () => {
    const parsed = parseProjectList('﻿AG100100_010_A\n\n\nnot a project\nAF200200_B', '')
    expect(parsed.projects.map((p) => p.line)).toEqual([1, 5])
    expect(parsed.skipped.map((s) => s.line)).toEqual([4])
  })
})

describe('decodeTextBytes', () => {
  const text = 'AG100100_010_Kläranlage Süd\r\nAF200200_Straße'

  function utf16le(s: string, bom: boolean): Uint8Array {
    const bytes = bom ? [0xff, 0xfe] : []
    for (const ch of s) {
      const c = ch.charCodeAt(0)
      bytes.push(c & 0xff, c >> 8)
    }
    return new Uint8Array(bytes)
  }

  it('reads UTF-16 little endian with and without byte order mark', () => {
    expect(decodeTextBytes(utf16le(text, true))).toBe(text)
    expect(decodeTextBytes(utf16le(text, false))).toBe(text)
  })

  it('reads UTF-16 big endian with byte order mark', () => {
    const le = utf16le(text, false)
    const be = new Uint8Array(le.length + 2)
    be.set([0xfe, 0xff])
    for (let i = 0; i < le.length; i += 2) be.set([le[i + 1]!, le[i]!], i + 2)
    expect(decodeTextBytes(be)).toBe(text)
  })

  it('reads UTF-8 with and without byte order mark, else Windows-1252', () => {
    const utf8 = new TextEncoder().encode(text)
    expect(decodeTextBytes(utf8)).toBe(text)
    expect(decodeTextBytes(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8]))).toBe(text)
    expect(decodeTextBytes(new Uint8Array([0x4b, 0x6c, 0xe4, 0x72]))).toBe('Klär')
  })

  it('reads a decoded UTF-16 file into projects with umlauts', () => {
    const parsed = parseProjectList(decodeTextBytes(utf16le(text, true)), 'AG.txt')
    expect(parsed.projects.map((p) => p.name)).toEqual(['Kläranlage Süd', 'Straße'])
  })
})
