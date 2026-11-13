import { describe, expect, it } from 'vitest'
import { matchesAllWords, queryWords } from './matchWords'

describe('matchWords', () => {
  it('splits the query into lower-case words', () => {
    expect(queryWords('  Alpha  010 ')).toEqual(['alpha', '010'])
    expect(queryWords('')).toEqual([])
  })

  it('requires every word, in any order, case-insensitive', () => {
    const text = 'Alpha migration AB123.010'
    expect(matchesAllWords(text, queryWords('alp 010'))).toBe(true)
    expect(matchesAllWords(text, queryWords('010 MIGR'))).toBe(true)
    expect(matchesAllWords(text, queryWords('alpha beta'))).toBe(false)
  })

  it('matches everything for an empty query', () => {
    expect(matchesAllWords('anything', [])).toBe(true)
  })
})
