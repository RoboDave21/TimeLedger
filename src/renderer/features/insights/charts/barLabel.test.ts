import { describe, expect, it } from 'vitest'
import { barLabelY } from './barLabel'

// A positive bar of 2000 Hc (20 h) from y=200 (zero) up to y=100: 0.05 px per Hc.
describe('barLabelY', () => {
  it('puts the label just above a positive bar when the line point is elsewhere', () => {
    expect(barLabelY(100, 200, 2000, 0)).toBe(95) // point on the zero line
    expect(barLabelY(100, 200, 2000, 4000)).toBe(95) // point far above (y=0)
  })

  it('moves the label above the line point when the point sits on it', () => {
    // Point at 2100 Hc -> y=95, right where the label would be.
    expect(barLabelY(100, 200, 2000, 2100)).toBe(87)
  })

  it('puts the label below the point when there is no room above it', () => {
    // Bar 20 h from y=200 up to y=10; point at 21 h -> y = 0.5.
    expect(barLabelY(10, 200, 2000, 2100)).toBeGreaterThan(10)
  })

  it('puts the label below a negative bar, or below the point sitting there', () => {
    // Negative bar of -1000 Hc from y=100 (zero) down to y=150.
    expect(barLabelY(100, 150, -1000, 0)).toBe(162)
    // Point at -1200 Hc -> y=160, on the label.
    expect(barLabelY(100, 150, -1000, -1200)).toBe(178)
  })
})
