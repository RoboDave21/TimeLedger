import { describe, expect, it } from 'vitest'
import { wordGroups } from './headLabel'

describe('wordGroups', () => {
  it('keeps short abbreviations together', () => {
    expect(wordGroups('SL-ST-Art')).toEqual(['SL-ST-Art'])
  })
  it('breaks only after a long part', () => {
    expect(wordGroups('Empfänger-PSP-Element')).toEqual(['Empfänger-', 'PSP-Element'])
  })
  it('leaves a word without hyphen alone', () => {
    expect(wordGroups('Personalnummer')).toEqual(['Personalnummer'])
  })
})
