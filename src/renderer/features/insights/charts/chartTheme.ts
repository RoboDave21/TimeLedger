/**
 * The one place for chart colours, axis, grid and bucket labels, so every
 * chart on the screen looks the same (rules: docs/DESIGN.md, "Charts").
 * Colours are CSS variables from the design tokens: the browser resolves
 * them at paint time, so both themes work without re-rendering.
 */
import type { Category, Hc } from '@shared/types'
import type { Format } from '@renderer/i18n'
import type { InsightsBucket } from '../logic/buckets'
import { NO_CATEGORY } from '../logic/categories'
import { type AxisScale, hourTicks } from './ticks'

export const CHART = {
  worked: 'var(--color-chart-worked)',
  /** The rest is drawn as an outlined neutral box, so it never looks like a category. */
  rest: 'var(--color-chart-rest)',
  restLine: 'var(--color-chart-rest-line)',
  target: 'var(--color-chart-target)',
  /** Thin outline in the card colour around the target line, so it reads on any bar. */
  targetHalo: 'var(--color-surface)',
  balance: 'var(--color-chart-balance)',
  grid: 'var(--color-chart-grid)',
  axis: 'var(--color-chart-axis)',
  cursor: 'var(--color-chart-cursor)',
  positive: 'var(--color-success-fg)',
  negative: 'var(--color-danger-fg)',
  /** Projects whose category no longer exists. */
  unknownCategory: 'var(--color-text-disabled)'
} as const

/** Colour of a category: its stored colour, everywhere on the screen. */
export function categoryColor(
  categoryId: string,
  categoriesById: ReadonlyMap<string, Category>
): string {
  if (categoryId === NO_CATEGORY) return CHART.unknownCategory
  return categoriesById.get(categoryId)?.color ?? CHART.unknownCategory
}

/**
 * Colour of a project: its own or its category's colour (`useProjectColors`,
 * the same map the Timesheet uses), so a project looks the same on every screen.
 */
export function projectChartColor(
  projectId: string,
  projectColors: ReadonlyMap<string, string>
): string {
  return projectColors.get(projectId) ?? CHART.unknownCategory
}

/** Overtime bars: green when positive, red when negative (zero stays neutral). */
export function overtimeColor(hc: Hc): string {
  if (hc > 0) return CHART.positive
  if (hc < 0) return CHART.negative
  return CHART.axis
}

/** Direct value labels only where there is room for them. */
export const MAX_LABELLED_BARS = 14

/** Widest bar in px, so a period with few buckets does not get slabs. */
export const MAX_BAR_SIZE = 56

/** Chart height in px (the frame stretches the width). */
export const CHART_HEIGHT = 240

/** Width of the value axis in px; stacked panels share it so their columns line up. */
export const Y_AXIS_WIDTH = 44

/** Shared props of the category (x) axis. */
export const X_AXIS = {
  tickLine: false,
  axisLine: { stroke: 'var(--color-chart-grid)' },
  tick: { fill: 'var(--color-chart-axis)' },
  tickMargin: 6,
  minTickGap: 4
} as const

/**
 * Shared props of the value (y) axis: round hours, zero included, no trailing
 * zeros. A chart may pass its own scale (e.g. `rangeTicks`, or a domain with
 * room for labels beyond the last tick).
 */
export function yAxisProps(fmt: Format, values: readonly Hc[], scale?: AxisScale) {
  const { domain, ticks } = scale ?? hourTicks(values)
  return {
    tickLine: false,
    axisLine: false,
    tick: { fill: 'var(--color-chart-axis)' },
    width: Y_AXIS_WIDTH,
    domain,
    ticks,
    interval: 0,
    tickFormatter: (hc: number) => fmt.hours(hc, { trimZeros: true })
  } as const
}

/** Thin horizontal hairlines only. */
export const GRID = { vertical: false, stroke: 'var(--color-chart-grid)' } as const

/** "Okt" / "Okt 25" (when the period spans years) or "KW 46". */
export function bucketLabel(fmt: Format, b: InsightsBucket, withYear: boolean): string {
  if (b.kind === 'week') return fmt.weekLabel(b.index)
  const month = fmt.monthShort(b.index)
  return withYear ? `${month} ${String(b.year).slice(2)}` : month
}

/** Long label for tooltips and tables: "October 2026" or "KW 46 (9. – 13. Nov)". */
export function bucketTitle(fmt: Format, b: InsightsBucket): string {
  if (b.kind === 'month') return fmt.monthYear(b.year, b.index)
  return `${fmt.weekLabel(b.index)} (${fmt.dateRange(b.range.from, b.range.to, { year: false })})`
}

/** True when the buckets cover more than one calendar year. */
export function spansYears(buckets: readonly InsightsBucket[]): boolean {
  return (
    buckets.length > 0 && buckets[0].range.from.slice(0, 4) !== buckets.at(-1)!.range.to.slice(0, 4)
  )
}
