/**
 * A project row of the "Whole month" card: its label (colour dot, name,
 * receiver - RowLabel), its hours in each week of the month (day hours of
 * the week's own days plus Whole week; read-only, a click opens that week
 * and lights up the project's Whole week cell) and the month total as the
 * one white input of the row. While a total is typed the row reports the
 * preview (where the hours would go); a total that would need lowering hours
 * on days is refused with the reason. Enter / leaving the field spreads it
 * (state/monthSpread.ts).
 */
import { useEffect, useMemo, useState } from 'react'
import { projectIdOfKey, resolveTarget } from '@shared/projects'
import { planMonthSpread, type MonthTargetHours } from '@shared/stats'
import type { Hc, IsoDate } from '@shared/types'
import { parseHoursInput } from '@shared/util'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useProjectsById } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, HoursInput } from '@renderer/ui'
import { previewText } from '../logic/monthCardText'
import { rowLabelParts } from '../logic/rowLabel'
import type { MonthModel } from '../month/useMonthModel'
import { spreadMonthTotal } from '../state/monthSpread'
import grid from '../week/WeekGrid.module.css'
import cellStyles from '../week/HoursCell.module.css'
import { RowLabel } from '../week/RowLabel'
import { MonthWeekCell } from './MonthWeekCell'
import type { MonthCardModel } from './useMonthCardModel'
import styles from './MonthCard.module.css'

/** A month total may be as large as the month (31 x 24 h). */
const MAX_MONTH_HC: Hc = 31 * 2400

export interface MonthCardRowProps {
  row: MonthTargetHours
  model: MonthModel
  card: MonthCardModel
  monthKey: string
  first: boolean
  weekOf: (start: IsoDate) => number
  onPreview: (text: string | null) => void
}

export function MonthCardRow({
  row,
  model,
  card,
  monthKey,
  first,
  weekOf,
  onPreview
}: MonthCardRowProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const projectsById = useProjectsById()
  const target = resolveTarget(projectsById, row.key)
  const parts = rowLabelParts(
    target?.project,
    target?.subPosition,
    t('common.unknownProject'),
    model.from
  )
  const name = parts.subName ? `${parts.name} · ${parts.subName}` : parts.name
  const weeks = useMemo(() => card.spreadWeeksFor(row), [card, row])
  const planFor = (hc: Hc) => planMonthSpread(weeks, row.totalHc, hc)

  // The typed text: the preview, and the reason when the total is refused.
  const [draft, setDraft] = useState<string | null>(null)
  const [lastTyped, setLastTyped] = useState<Hc | null>(null)
  const typed = draft === null ? null : parseHoursInput(draft.trim(), MAX_MONTH_HC)
  useEffect(() => {
    if (typed !== null) setLastTyped(typed)
  }, [typed])
  const preview = typed === null ? null : previewText(lang, planFor(typed), weekOf)
  useEffect(() => onPreview(preview), [preview, onPreview])
  useEffect(() => () => onPreview(null), [onPreview])
  const refused = lastTyped === null ? null : planFor(lastTyped)
  const refusalReason =
    refused?.kind === 'tooLow' ? (previewText(lang, refused, weekOf) ?? undefined) : undefined

  const commit = (hc: Hc | null): void => {
    void spreadMonthTotal({
      key: row.key,
      name,
      monthName: fmt.monthName(Number(model.from.slice(5, 7))),
      weeks,
      currentHc: row.totalHc,
      nextHc: hc ?? 0,
      weekNumberOf: weekOf
    })
  }

  return (
    <div role="row" className={cx(grid.row, grid.projectRow, first && grid.firstProject)}>
      <div role="rowheader" className={grid.label}>
        <RowLabel
          parts={parts}
          color={model.colors.get(projectIdOfKey(row.key)) ?? PROJECT_OTHER_COLOR}
          muted={target?.project.status === 'archived'}
        />
      </div>
      {model.segments.map((segment, i) => (
        <MonthWeekCell
          key={segment.range.from}
          segment={segment}
          targetKey={row.key}
          hc={row.segmentHc[i]}
          name={name}
          monthKey={monthKey}
        />
      ))}
      <div role="gridcell" className={cx(grid.cell, styles.monthCol)}>
        <div className={cellStyles.wrap}>
          <HoursInput
            size="sm"
            trimZeros
            value={row.totalHc > 0 ? row.totalHc : null}
            maxHc={MAX_MONTH_HC}
            allowEmpty={false}
            acceptValue={(hc) => planFor(hc).kind !== 'tooLow'}
            explainRefusal
            refusalReason={refusalReason}
            onDraft={setDraft}
            onCommit={commit}
            aria-label={t('monthCard.monthInput', { name })}
            data-month-input={row.key}
            className={cellStyles.input}
          />
        </div>
      </div>
    </div>
  )
}
