/**
 * The header row of the opened "Whole month" card, on the read-only tint
 * like a week's header: per week "KW 40" (tooltip: its range - only this
 * month's part of a split week; a small check when it is booked in SAP), its worked hours and share on projects;
 * in the Month column "Month" (tooltip: how typing a total works) with the
 * month's worked hours and share.
 */
import { Check } from 'lucide-react'
import { HoursValue } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import type { MonthModel } from '../month/useMonthModel'
import grid from '../week/WeekGrid.module.css'
import styles from './MonthCard.module.css'

interface HeadCellProps {
  name: string
  tip: string
  workedHc: number
  share: number | null
  /** A week with hours booked in SAP: a small check after its name (a new total leaves it out). */
  booked?: boolean
}

function HeadCell(p: HeadCellProps) {
  const fmt = useFormat()
  return (
    <div role="columnheader" className={cx(grid.cell, styles.colHead)}>
      <Tooltip content={p.tip} describe={false}>
        <span className={styles.colName} tabIndex={0}>
          {p.booked && <Check size={12} className={styles.bookedMark} aria-hidden />}
          {p.name}
        </span>
      </Tooltip>
      <span className={styles.headValue}>
        {p.workedHc > 0 && <HoursValue hc={p.workedHc} trimZeros dimZero={false} />}
      </span>
      <span className={styles.headShare}>{p.share !== null && fmt.percent(p.share)}</span>
    </div>
  )
}

export function MonthHeadRow({ model }: { model: MonthModel }) {
  const t = useT()
  const lang = useLanguage()
  return (
    <div role="row" className={cx(grid.row, styles.headRow)}>
      <div role="rowheader" className={cx(styles.captions, grid.sticky)}>
        <span />
        <span>{t('timesheet.figures.worked')}</span>
        <span>{t('timesheet.figures.onProjects')}</span>
      </div>
      {model.segmentSummaries.map((s) => {
        const name = weekTitle(lang, s.segment.monday)
        const booked = s.booking !== 'none'
        const tip = t('monthCard.weekColTip', {
          week: name,
          range: segmentRangeLabel(lang, s.segment)
        })
        return (
          <HeadCell
            key={s.segment.range.from}
            name={name}
            booked={booked}
            tip={booked ? `${tip} ${t('monthCard.weekBookedTip')}` : tip}
            workedHc={s.workedHc}
            share={s.sharePct}
          />
        )
      })}
      <HeadCell
        name={t('monthCard.monthCol')}
        tip={t('monthCard.monthColTip')}
        workedHc={model.summary.workedHc}
        share={model.summary.sharePct}
      />
    </div>
  )
}
