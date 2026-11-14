/**
 * Where the value label of an overtime bar goes, so it never sits on the
 * flextime line's point of the same bucket (Insights, "Overtime and
 * flextime"). Pure: works on pixel positions recharts gives the label.
 */
import type { Hc } from '@shared/types'

/** Height of a bar label's text in px (font-size xs plus a little air). */
export const BAR_LABEL_H = 12

/**
 * Baseline of a bar's value label: above a positive bar, below a negative
 * one - unless the flextime line's point of the same bucket sits there; then
 * the label moves past the point (or to its other side when there is no room).
 * The point's position follows from the bar: px per hour = bar height / value.
 */
export function barLabelY(top: number, bottom: number, hc: Hc, balanceHc: Hc): number {
  const zero = hc > 0 ? bottom : top
  const pxPerHc = (bottom - top) / Math.abs(hc)
  const point = zero - balanceHc * pxPerHc
  if (hc > 0) {
    const y = top - 5
    if (point < y - BAR_LABEL_H - 4 || point > y + 6) return y
    return point - 8 - BAR_LABEL_H < 0 ? point + BAR_LABEL_H + 6 : point - 8
  }
  const y = bottom + BAR_LABEL_H
  if (point < y - BAR_LABEL_H - 6 || point > y + 6) return y
  return point + BAR_LABEL_H + 6
}
