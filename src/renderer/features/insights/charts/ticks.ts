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

/**
 * Axis of a balance line (it need not start at zero): round hours around the
 * values. The axis always spans at least `minSpanHc` (10 h), so a balance
 * that moves by 1 h does not look like a cliff. Zero stays on the axis when
 * the values cross it or lie near it - no farther from zero than that span,
 * so at most about half the height is empty; otherwise a balance of
 * 150-190 h would be squeezed into the top fifth.
 */
export function rangeTicks(values: readonly Hc[], maxSteps = 4, minSpanHc = 1000): AxisScale {
  if (values.length === 0) return hourTicks(values, maxSteps)
  let min = Math.min(...values)
  let max = Math.max(...values)
  const gapToZero = min > 0 ? min : max < 0 ? -max : 0
  if (gapToZero <= Math.max(max - min, minSpanHc)) return hourTicks(values, maxSteps)
  if (max - min < minSpanHc) {
    const middle = (min + max) / 2
    min = middle - minSpanHc / 2
    max = middle + minSpanHc / 2
  }
  const step =
    STEPS.find((s) => Math.ceil(max / s) - Math.floor(min / s) <= maxSteps) ??
    STEPS[STEPS.length - 1]
  const low = Math.floor(min / step) * step
  const high = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = low; v <= high; v += step) ticks.push(v)
  return { domain: [low, high], ticks }
}
