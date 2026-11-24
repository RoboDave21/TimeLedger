import { describe, expect, it } from 'vitest'
import {
  cleanHash,
  compareProgram,
  releaseAssetNames,
  releaseAssetProblems,
  screenFileName
} from './index'

const A = 'a'.repeat(64)
const B = 'b'.repeat(64)

describe('the files of a release', () => {
  it('always holds the installer, the fingerprint and the screen package', () => {
    expect(releaseAssetNames('0.4.0').sort()).toEqual(
      [
        'TimeLedger-Setup-0.4.0.exe',
        'TimeLedger-Setup-0.4.0.exe.blockmap',
        'latest.yml',
        'installer-hash.txt',
        screenFileName('0.4.0'),
        'screen.json'
      ].sort()
    )
  })
  it('names what is missing or too much', () => {
    const all = releaseAssetNames('0.4.0')
    expect(releaseAssetProblems('0.4.0', all)).toEqual({ missing: [], extra: [] })
    expect(releaseAssetProblems('0.4.0', [...all.slice(1), 'notes.md'])).toEqual({
      missing: ['TimeLedger-Setup-0.4.0.exe'],
      extra: ['notes.md']
    })
    // A file of another version counts as missing and too much.
    expect(releaseAssetProblems('0.4.1', all).missing).toContain(screenFileName('0.4.1'))
  })
})

describe('the program part: the same or not', () => {
  it('reads a fingerprint with a line end, refuses anything else', () => {
    expect(cleanHash(A + '\r\n')).toBe(A)
    expect(cleanHash('A'.repeat(64))).toBe('')
    expect(cleanHash(undefined)).toBe('')
  })
  it('is the same only when both are known and equal', () => {
    expect(compareProgram(A, { tag: 'v0.4.0', hash: A + '\n' })).toMatchObject({ same: true })
    expect(compareProgram(A, { tag: 'v0.4.0', hash: B })).toMatchObject({
      same: false,
      why: 'the program part differs from v0.4.0'
    })
  })
  it('counts anything unknown as different (the installer is the safe side)', () => {
    expect(compareProgram(A, { tag: 'v0.4.0', hash: null }).same).toBe(false)
    expect(compareProgram(A, { tag: 'v0.4.0', hash: 'junk' }).same).toBe(false)
    expect(compareProgram(A, null)).toMatchObject({ same: false, why: 'there is no release yet' })
    expect(compareProgram('', { tag: 'v0.4.0', hash: A }).same).toBe(false)
  })
})
