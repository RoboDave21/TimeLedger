/**
 * Value-axis ticks on round hours (0, 50, 100, 150 h rather than 45, 90,
 * 135): picks the smallest "nice" step that covers the data in at most
 * `maxSteps` steps. Values are Hc; the axis always includes zero, so bars
 * start at zero.
 */
import type { Hc } from '@shared/types'

/** Nice steps in Hc: 0.5 h, 1 h, 2 h, 2.5 h, 5 h, 10 h ... 500 h. */
const STEPS: Hc[] = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000]

export interface AxisScale {
  domain: [number, number]
  ticks: number[]
}

export function hourTicks(values: readonly Hc[], maxSteps = 5): AxisScale {
  const max = Math.max(0, ...values)
  const min = Math.min(0, ...values)
  const step =
    STEPS.find((s) => Math.ceil(max / s) + Math.ceil(-min / s) <= maxSteps) ??
    STEPS[STEPS.length - 1]
  const low = Math.floor(min / step) * step
  const high = Math.max(step, Math.ceil(max / step) * step)
  const ticks: number[] = []
  for (let v = low; v <= high; v += step) ticks.push(v)
  return { domain: [low, high], ticks }
}
