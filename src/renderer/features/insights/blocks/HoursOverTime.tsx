/**
 * "Hours over time": worked hours per month (per week for short periods),
 * stacked by category with the rest on the own cost center on top in the
 * neutral tone, and each bucket's target as a quiet line across the bar.
 * Hover shows the bucket's numbers; a hidden table repeats them.
 */
import { useMemo } from 'react'
import { Bar, ComposedChart, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import type { Category, Hc, Project } from '@shared/types'
import { categoryDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { ChartFrame } from '../charts/ChartFrame'
import { ChartLegend } from '../charts/ChartLegend'
import { ChartTooltip, hoveredRow, type TooltipLine } from '../charts/ChartTooltip'
import { makeTargetMarker, TARGET_MARKER_Z, topOf, type MarkedRow } from '../charts/TargetMarker'
import {
  bucketLabel,
  bucketTitle,
  categoryColor,
  CHART,
  GRID,
  MAX_BAR_SIZE,
  MAX_LABELLED_BARS,
  spansYears,
  X_AXIS,
  yAxisProps
} from '../charts/chartTheme'
import { hoursByCategory, NO_CATEGORY } from '../logic/categories'
import type { InsightsModel } from '../logic/insightsModel'
import { Block } from '../parts/Block'

interface Row extends MarkedRow {
  key: string
  label: string
  title: string
  restHc: Hc
  byCategory: Record<string, Hc>
}

export interface HoursOverTimeProps {
  model: InsightsModel
  categories: Category[]
  categoriesById: Map<string, Category>
  projectsById: Map<string, Project>
}

export function HoursOverTime({
  model,
  categories,
  categoriesById,
  projectsById
}: HoursOverTimeProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const { buckets, bucketKind } = model

  const rows = useMemo<Row[]>(() => {
    const withYear = spansYears(buckets)
    return buckets.map((b) => {
      const cats = hoursByCategory(b.summary.byProject, projectsById, categories)
      return {
        key: b.key,
        label: bucketLabel(fmt, b, withYear),
        title: bucketTitle(fmt, b),
        totalHc: b.summary.workedHc,
        targetHc: b.summary.targetHc,
        topHc: topOf(b.summary.workedHc, b.summary.targetHc),
        restHc: b.summary.restHc,
        byCategory: Object.fromEntries(cats)
      }
    })
  }, [buckets, fmt, projectsById, categories])

  // Series: the categories with hours in the period (stable order), unknown ones last.
  const series = useMemo(() => {
    const ids = [...categories.map((c) => c.id), NO_CATEGORY]
    return ids
      .filter((id) => rows.some((r) => (r.byCategory[id] ?? 0) > 0))
      .map((id) => {
        const c = categoriesById.get(id)
        return {
          id,
          name: c ? categoryDisplayName(c, lang) : t('insights.noCategory'),
          color: categoryColor(id, categoriesById)
        }
      })
  }, [rows, categories, categoriesById, lang, t])

  const hours = (hc: Hc): string => fmt.hours(hc, { trimZeros: true })
  const marker = useMemo(
    () => makeTargetMarker(rows.length <= MAX_LABELLED_BARS ? (r) => hours(r.totalHc) : null),
    [rows.length, fmt]
  )
  const restLabel = t('insights.hoursOverTime.rest')

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const row = hoveredRow<Row>(props)
    if (!row) return null
    const lines: TooltipLine[] = series
      .filter((s) => (row.byCategory[s.id] ?? 0) > 0)
      .map((s) => ({
        key: s.id,
        label: s.name,
        color: s.color,
        value: hours(row.byCategory[s.id])
      }))
    if (row.restHc > 0)
      lines.push({
        key: 'rest',
        label: restLabel,
        color: CHART.rest,
        outline: CHART.restLine,
        value: hours(row.restHc)
      })
    lines.push({
      key: 'worked',
      label: t('insights.hoursOverTime.worked'),
      value: hours(row.totalHc),
      strong: true
    })
    lines.push({
      key: 'target',
      label: t('insights.hoursOverTime.target'),
      value: hours(row.targetHc)
    })
    return <ChartTooltip title={row.title} lines={lines} />
  }

  const table = {
    caption: t('insights.hoursOverTime.tableCaption', {
      bucket: t(`insights.bucket.${bucketKind}`)
    }),
    headers: [
      t(`insights.bucket.${bucketKind}Header`),
      ...series.map((s) => s.name),
      restLabel,
      t('insights.hoursOverTime.worked'),
      t('insights.hoursOverTime.target')
    ],
    rows: rows.map((r) => [
      r.title,
      ...series.map((s) => hours(r.byCategory[s.id] ?? 0)),
      hours(r.restHc),
      hours(r.totalHc),
      hours(r.targetHc)
    ])
  }

  return (
    <Block
      title={t('insights.hoursOverTime.title')}
      lead={t(
        bucketKind === 'week'
          ? 'insights.hoursOverTime.subtitleWeeks'
          : 'insights.hoursOverTime.subtitleMonths'
      )}
    >
      <ChartFrame table={table} height={260}>
        <ComposedChart
          data={rows}
          margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
          barCategoryGap="22%"
        >
          <CartesianGrid {...GRID} />
          <XAxis {...X_AXIS} dataKey="label" />
          <XAxis xAxisId="marker" dataKey="label" hide />
          <YAxis
            {...yAxisProps(
              fmt,
              rows.map((r) => r.topHc)
            )}
          />
          <Tooltip content={tooltip} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
          {series.map((s) => (
            <Bar
              maxBarSize={MAX_BAR_SIZE}
              key={s.id}
              dataKey={(r: Row) => r.byCategory[s.id] ?? 0}
              stackId="worked"
              fill={s.color}
              isAnimationActive={false}
            />
          ))}
          <Bar
            maxBarSize={MAX_BAR_SIZE}
            dataKey="restHc"
            stackId="worked"
            fill={CHART.rest}
            stroke={CHART.restLine}
            isAnimationActive={false}
          />
          <Bar
            maxBarSize={MAX_BAR_SIZE}
            xAxisId="marker"
            dataKey="topHc"
            shape={marker}
            zIndex={TARGET_MARKER_Z}
            isAnimationActive={false}
            activeBar={false}
          />
        </ComposedChart>
      </ChartFrame>
      <ChartLegend
        entries={[
          ...series.map((s) => ({ key: s.id, label: s.name, color: s.color })),
          { key: 'rest', label: restLabel, color: CHART.rest, outline: CHART.restLine },
          {
            key: 'target',
            label: t('insights.hoursOverTime.target'),
            color: CHART.target,
            kind: 'line' as const
          }
        ]}
      />
    </Block>
  )
}
