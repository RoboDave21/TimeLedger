import { describe, expect, it } from 'vitest'
import { hourTicks } from './ticks'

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
