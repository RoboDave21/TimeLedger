import { describe, expect, it } from 'vitest'
import type { Hc } from '@shared/types'
import { largestFirst } from './stackOrder'

const hc = (n: number) => n as Hc

describe('largestFirst', () => {
  const order = ['dev', 'offers', 'exec', 'none']

  it('puts the largest amount first (bottom of the column) and the smallest last', () => {
    expect(largestFirst({ dev: hc(500), offers: hc(2000), exec: hc(1000) }, order)).toEqual([
      'offers',
      'exec',
      'dev'
    ])
  })

  it('sorts every column on its own, whatever the category order', () => {
    const month = largestFirst({ dev: hc(100), exec: hc(900) }, order)
    const year = largestFirst({ dev: hc(9000), exec: hc(300) }, order)
    expect(month).toEqual(['exec', 'dev'])
    expect(year).toEqual(['dev', 'exec'])
  })

  it('keeps the category order for equal amounts and leaves out empty categories', () => {
    expect(largestFirst({ exec: hc(400), dev: hc(400), offers: hc(0) }, order)).toEqual([
      'dev',
      'exec'
    ])
  })

  it('puts an id missing from the order after the known ones on a tie', () => {
    expect(largestFirst({ other: hc(200), dev: hc(200) }, order)).toEqual(['dev', 'other'])
  })
})
