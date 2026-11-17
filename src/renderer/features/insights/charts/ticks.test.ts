import { describe, expect, it } from 'vitest'
import { hourTicks, rangeTicks } from './ticks'

describe('hourTicks', () => {
  it('uses round hours and starts at zero', () => {
    expect(hourTicks([8162, 16563, 13807])).toEqual({
      domain: [0, 20000],
      ticks: [0, 5000, 10000, 15000, 20000]
    })
    expect(hourTicks([865, 515]).ticks).toEqual([0, 200, 400, 600, 800, 1000])
  })

  it('covers negative values below zero', () => {
    expect(hourTicks([-300, 462, 1642])).toEqual({
      domain: [-500, 2000],
      ticks: [-500, 0, 500, 1000, 1500, 2000]
    })
  })

  it('has a sensible axis without data', () => {
    expect(hourTicks([])).toEqual({ domain: [0, 50], ticks: [0, 50] })
  })
})

describe('rangeTicks', () => {
  it('keeps zero when the values are near it', () => {
    expect(rangeTicks([500, 1500, 2500]).domain[0]).toBe(0)
    expect(rangeTicks([-300, 1200]).ticks).toContain(0)
  })

  it('leaves zero out when the values lie far from it', () => {
    expect(rangeTicks([15000, 16200, 19000])).toEqual({
      domain: [15000, 19000],
      ticks: [15000, 16000, 17000, 18000, 19000]
    })
  })

  it('handles negative balances and equal values', () => {
    const neg = rangeTicks([-9000, -8000])
    expect(neg.domain[1]).toBeLessThan(0)
    expect(neg.domain[0]).toBeLessThanOrEqual(-9000)
    expect(rangeTicks([15000, 15000]).domain).toEqual([14500, 15500])
  })

  it('spans at least 10 h, so a small move is not a cliff', () => {
    expect(rangeTicks([640, 745]).domain).toEqual([0, 800])
    const { domain } = rangeTicks([15040, 15160])
    expect(domain[1] - domain[0]).toBeGreaterThanOrEqual(1000)
    expect(domain[0]).toBeGreaterThan(0)
  })
})
