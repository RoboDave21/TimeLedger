import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo/fixtures'
import { rowLabelParts, subNameSaysMore } from './rowLabel'

/** Fictitious projects and receivers only. */
const design = { id: 's1', name: 'Plant design', ending: '.3.00.07' }
const numberOnly = { id: 's2', name: '.3.00.05', ending: '.3.00.05' }

describe('subNameSaysMore', () => {
  it('is false for a sub-position named only by its number', () => {
    expect(subNameSaysMore(design)).toBe(true)
    expect(subNameSaysMore(numberOnly)).toBe(false)
    expect(subNameSaysMore({ id: 's', name: '3.00.05', ending: '.3.00.05' })).toBe(false)
    expect(subNameSaysMore({ id: 's', name: ' ', ending: '.3.00.05' })).toBe(false)
    expect(subNameSaysMore({ id: 's', name: '4.1', ending: '.3.00.05' })).toBe(false)
    expect(subNameSaysMore({ id: 's', name: 'Phase 2', ending: '.3.00.05' })).toBe(true)
  })
})

describe('rowLabelParts', () => {
  const af = testProject('af', {
    name: 'Cooling Water North',
    code: 'AF100700',
    subPositions: [design, numberOnly]
  })

  it('puts the name left and the receiver right', () => {
    expect(rowLabelParts(testProject('a', { name: 'Plant Alpha' }), undefined, '?')).toEqual({
      name: 'Plant Alpha',
      nameIsCode: false,
      subName: null,
      base: 'AB100200.010',
      ending: ''
    })
    expect(rowLabelParts(af, design, '?')).toMatchObject({
      name: 'Cooling Water North',
      subName: 'Plant design',
      base: 'AF100700',
      ending: '.3.00.07'
    })
  })

  it('shows the number of a number-only sub-position once', () => {
    expect(rowLabelParts(af, numberOnly, '?')).toMatchObject({ subName: null, ending: '.3.00.05' })
  })

  it('shows the receiver of a project without a name once, in the name place', () => {
    const unnamed = testProject('u', { name: '', code: 'AG100940.001' })
    expect(rowLabelParts(unnamed, undefined, '?')).toEqual({
      name: 'AG100940.001',
      nameIsCode: true,
      subName: null,
      base: '',
      ending: ''
    })
  })

  it('names an unknown project', () => {
    expect(rowLabelParts(undefined, undefined, 'Unknown')).toMatchObject({ name: 'Unknown' })
  })
})
