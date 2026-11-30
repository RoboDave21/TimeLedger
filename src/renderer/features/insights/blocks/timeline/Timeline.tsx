/**
 * "Verlauf" (Insights): everything that runs over time in one card - worked
 * hours by category with the target, the overtime and the flextime balance,
 * three panels over the same columns (months for a long period, weeks for
 * up to three months). One tooltip names every value of the hovered column;
 * a hidden table repeats them for screen readers.
 */
import { useMemo } from 'react'
import type { Category, Hc, Project } from '@shared/types'
import { categoryDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { ChartFrame } from '../../charts/ChartFrame'
import { ChartLegend } from '../../charts/ChartLegend'
import { ChartTooltip, hoveredRow, type TooltipLine } from '../../charts/ChartTooltip'
import { topOf } from '../../charts/TargetMarker'
import {
  bucketLabel,
  bucketTitle,
  categoryColor,
  CHART,
  MAX_LABELLED_BARS,
  overtimeColor,
  spansYears
} from '../../charts/chartTheme'
import { hoursByCategory, NO_CATEGORY } from '../../logic/categories'
import type { InsightsModel } from '../../logic/insightsModel'
import { largestFirst } from '../../logic/stackOrder'
import { Block } from '../../parts/Block'
import {
  balancePanel,
  hoursPanel,
  overtimePanel,
  PANEL_HEIGHTS,
  type Series,
  type TimelineRow
} from './panels'
import chartStyles from '../../charts/Charts.module.css'
import styles from './Timeline.module.css'

export interface TimelineProps {
  model: InsightsModel
  categories: Category[]
  categoriesById: Map<string, Category>
  projectsById: Map<string, Project>
}

export function Timeline({ model, categories, categoriesById, projectsById }: TimelineProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const { buckets, bucketKind } = model

  const rows = useMemo<TimelineRow[]>(() => {
    const withYear = spansYears(buckets)
    const order = [...categories.map((c) => c.id), NO_CATEGORY]
    return buckets.map((b) => {
      const byCategory: Record<string, Hc> = Object.fromEntries(
        hoursByCategory(b.summary.byProject, projectsById, categories)
      )
      return {
        key: b.key,
        label: bucketLabel(fmt, b, withYear),
        title: bucketTitle(fmt, b),
        totalHc: b.summary.workedHc,
        targetHc: b.summary.targetHc,
        topHc: topOf(b.summary.workedHc, b.summary.targetHc),
        restHc: b.summary.restHc,
        byCategory,
        stack: largestFirst(byCategory, order),
        overtimeHc: b.summary.overtimeHc,
        balanceHc: b.flextimeEndHc
      }
    })
  }, [buckets, fmt, projectsById, categories])

  // The categories with hours in the period (stable order), unknown ones last.
  const series = useMemo<Series[]>(() => {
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
  const signed = (hc: Hc): string => fmt.signedHours(hc, { trimZeros: true })
  const labelled = rows.length <= MAX_LABELLED_BARS
  const L = {
    rest: t('insights.timeline.rest'),
    worked: t('insights.timeline.worked'),
    target: t('insights.timeline.target'),
    overtime: t('insights.timeline.overtime'),
    balance: t('insights.timeline.balance')
  }

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const row = hoveredRow<TimelineRow>(props)
    if (!row) return null
    // The column's categories, largest first (as stacked from the bottom).
    const seriesById = new Map(series.map((s) => [s.id, s]))
    const lines: TooltipLine[] = row.stack.flatMap((id) => {
      const s = seriesById.get(id)
      return s
        ? [{ key: s.id, label: s.name, color: s.color, value: hours(row.byCategory[id]) }]
        : []
    })
    if (row.restHc > 0)
      lines.push({
        key: 'rest',
        label: L.rest,
        color: CHART.rest,
        value: hours(row.restHc)
      })
    lines.push(
      { key: 'worked', label: L.worked, value: hours(row.totalHc), strong: true },
      { key: 'target', label: L.target, value: hours(row.targetHc) },
      {
        key: 'ot',
        label: L.overtime,
        color: overtimeColor(row.overtimeHc),
        value: signed(row.overtimeHc),
        strong: true
      },
      { key: 'bal', label: L.balance, color: CHART.balance, value: signed(row.balanceHc) }
    )
    return <ChartTooltip title={row.title} lines={lines} />
  }

  const table = {
    caption: t('insights.timeline.tableCaption', { bucket: t(`insights.bucket.${bucketKind}`) }),
    headers: [
      t(`insights.bucket.${bucketKind}Header`),
      ...series.map((s) => s.name),
      L.rest,
      L.worked,
      L.target,
      L.overtime,
      L.balance
    ],
    rows: rows.map((r) => [
      r.title,
      ...series.map((s) => hours(r.byCategory[s.id] ?? 0)),
      hours(r.restHc),
      hours(r.totalHc),
      hours(r.targetHc),
      signed(r.overtimeHc),
      signed(r.balanceHc)
    ])
  }

  return (
    <Block
      title={t('insights.timeline.title')}
      subtitle={t(
        bucketKind === 'week' ? 'insights.timeline.perWeek' : 'insights.timeline.perMonth'
      )}
      info={t(
        bucketKind === 'week' ? 'insights.timeline.infoWeeks' : 'insights.timeline.infoMonths'
      )}
    >
      <div className={styles.top}>
        <span className={chartStyles.panelLabel} aria-hidden>
          {L.worked}
        </span>
        <ChartLegend
          entries={[
            ...series.map((s) => ({ key: s.id, label: s.name, color: s.color })),
            { key: 'rest', label: L.rest, color: CHART.rest },
            { key: 'target', label: L.target, color: CHART.target, kind: 'line' as const }
          ]}
        />
      </div>
      <ChartFrame table={table} heights={PANEL_HEIGHTS} labels={['', L.overtime, L.balance]}>
        {hoursPanel(rows, series, fmt, labelled, tooltip)}
        {overtimePanel(rows, fmt, labelled)}
        {balancePanel(rows, fmt)}
      </ChartFrame>
    </Block>
  )
}
