import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo'
import { duplicateHints } from './duplicateHints'

describe('duplicateHints', () => {
  it('finds the same code across categories and the same name within one', () => {
    const a = testProject('a', { name: 'Pump', code: 'AB1.010', categoryId: 'c1' })
    const b = testProject('b', { name: 'Valve', code: ' ab1.010 ', categoryId: 'c2' })
    const c = testProject('c', { name: 'pump ', code: '', categoryId: 'c1' })
    const d = testProject('d', { name: 'Pump', code: '', categoryId: 'c2' })
    const e = testProject('e', { name: 'Other', code: '', categoryId: 'c1' })
    const hints = duplicateHints([a, b, c, d, e])
    expect(hints.get('a')?.sameCode.map((p) => p.id)).toEqual(['b'])
    expect(hints.get('a')?.sameName.map((p) => p.id)).toEqual(['c'])
    expect(hints.get('b')?.sameName).toEqual([])
    expect(hints.get('c')?.sameCode).toEqual([])
    expect(hints.has('d')).toBe(false)
    expect(hints.has('e')).toBe(false)
  })

  it('does not flag several items booked to the own cost center', () => {
    const a = testProject('a', { name: 'Meetings', code: '4711', categoryId: 'c1' })
    const b = testProject('b', { name: 'Training', code: ' 4711', categoryId: 'c1' })
    expect(duplicateHints([a, b]).has('a')).toBe(true)
    expect(duplicateHints([a, b], '4711').size).toBe(0)
  })

  it('never calls two projects without a name duplicates', () => {
    const a = testProject('a', { name: '', code: 'AG100940.001', categoryId: 'c1' })
    const b = testProject('b', { name: ' ', code: 'AG100950.020', categoryId: 'c1' })
    expect(duplicateHints([a, b]).size).toBe(0)
  })
})

describe('merge hints (AG / MAG)', () => {
  it('offers to merge one number in two spellings instead of the same-name hint', () => {
    const ag = testProject('ag', { name: 'Pump', code: 'AG100123', categoryId: 'c1' })
    const mag = testProject('mag', { name: 'Pump', code: 'MAG100123', categoryId: 'c1' })
    const other = testProject('o', { name: 'Pump', code: 'AB1', categoryId: 'c1' })
    const hints = duplicateHints([ag, mag, other])
    expect(hints.get('ag')?.mergeWith.map((p) => p.id)).toEqual(['mag'])
    expect(hints.get('ag')?.sameName.map((p) => p.id)).toEqual(['o'])
    expect(hints.get('o')?.mergeWith).toEqual([])
    expect(hints.get('o')?.sameName.map((p) => p.id)).toEqual(['ag', 'mag'])
  })
})
