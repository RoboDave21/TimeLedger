import { describe, expect, it } from 'vitest'
import { testProject } from '../demo/fixtures'
import { hasMSpelling, isMergePair, mergePartners, pairInOrder, receiverMatchKey } from './mergePairs'
import { mergedSpellings } from './mergeSpellings'

/** AG / MAG pairs and the spellings of a merge. Fictitious receivers only. */

const ag = testProject('prj-ag', { code: 'AG100123' })
const mag = testProject('prj-mag', { code: 'MAG100123' })

describe('which projects are a pair', () => {
  it('matches the same number with and without the leading "M", case and spaces ignored', () => {
    expect(receiverMatchKey(' mag 100123 ')).toBe('AG100123')
    expect(isMergePair(ag, mag)).toBe(true)
    expect(isMergePair(ag, testProject('x', { code: 'mag 100123' }))).toBe(true)
    expect(isMergePair(testProject('f', { code: 'AF200456' }), testProject('m', { code: 'MAF200456' }))).toBe(true)
  })

  it('matches EN / MEN like AG / MAG (the same changeover), the M only before EN and a digit', () => {
    expect(receiverMatchKey('MEN 300 056')).toBe('EN300056')
    expect(hasMSpelling('MEN300056.010')).toBe(true)
    expect(isMergePair(testProject('e', { code: 'EN300056' }), testProject('m', { code: 'MEN300056' }))).toBe(true)
    // A code that merely starts with the letters M-E-N is left alone.
    expect(receiverMatchKey('MENX1')).toBe('MENX1')
    expect(hasMSpelling('MENX1')).toBe(false)
  })

  it('is no pair: the same spelling twice, another number, no receiver, other beginnings', () => {
    expect(isMergePair(ag, testProject('x', { code: 'ag100123' }))).toBe(false)
    expect(isMergePair(ag, testProject('x', { code: 'MAG100124' }))).toBe(false)
    expect(isMergePair(testProject('a', { code: '' }), testProject('b', { code: '' }))).toBe(false)
    // Only AG / AF / EN got the "M" (a cost center or other PSP elements did not).
    expect(isMergePair(testProject('a', { code: 'DE1' }), testProject('b', { code: 'MDE1' }))).toBe(false)
    expect(isMergePair(ag, ag)).toBe(false)
  })

  it('lists the partners of each project', () => {
    const other = testProject('prj-other', { code: 'AB1' })
    const second = testProject('prj-mag2', { code: 'mag100123' })
    const partners = mergePartners([ag, mag, other, second])
    expect(partners.get('prj-ag')?.map((p) => p.id)).toEqual(['prj-mag', 'prj-mag2'])
    expect(partners.get('prj-mag')?.map((p) => p.id)).toEqual(['prj-ag'])
    expect(partners.has('prj-other')).toBe(false)
  })

  it('orders a pair older, newer', () => {
    expect(hasMSpelling('MAF1')).toBe(true)
    expect(pairInOrder(mag, ag).map((p) => p.id)).toEqual(['prj-ag', 'prj-mag'])
    expect(pairInOrder(ag, mag).map((p) => p.id)).toEqual(['prj-ag', 'prj-mag'])
  })
})

const months = (...list: [string, number][]): Map<string, number> => new Map(list)

describe('the spellings of a merge', () => {
  it('the older spelling runs until the month before the newer one starts', () => {
    const r = mergedSpellings(ag, mag, months(['2024-01', 100], ['2025-03', 50]), months(['2025-04', 800]))
    expect(r.spellings).toEqual([{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }])
    expect(r.change).toBe('2025-04')
    expect(r.overlap).toEqual([])
  })

  it('overlap: the change comes where the newer one starts, the older months after it are named', () => {
    const r = mergedSpellings(
      ag,
      mag,
      months(['2025-02', 100], ['2025-04', 30], ['2025-05', 20]),
      months(['2025-04', 800])
    )
    expect(r.spellings).toEqual([{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }])
    expect(r.overlap).toEqual(['2025-04', '2025-05'])
    expect(r.overlapHc).toBe(50)
  })

  it('the newer one without months: the change comes after the older one', () => {
    const r = mergedSpellings(ag, mag, months(['2025-03', 100]), months())
    expect(r.spellings).toEqual([{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }])
  })

  it('the older one without months: it is the spelling before the newer one', () => {
    const r = mergedSpellings(ag, mag, months(), months(['2025-04', 1]))
    expect(r.spellings).toEqual([{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }])
  })

  it('neither with months: only the newer spelling', () => {
    const r = mergedSpellings(ag, mag, months(), months())
    expect(r.spellings).toEqual([{ code: 'MAG100123' }])
    expect(r.change).toBeUndefined()
  })

  it('keeps spellings a project already remembers on its side', () => {
    const newer = testProject('n', {
      code: 'MAG100123',
      spellings: [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-06' }]
    })
    // The newer project had hours under "AG" from 2025-04 on (learned before); no overlap then.
    const r = mergedSpellings(ag, newer, months(['2025-01', 10], ['2025-04', 5]), months(['2025-04', 10]))
    expect(r.spellings).toEqual([{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-06' }])
    expect(r.overlap).toEqual([])
  })
})
