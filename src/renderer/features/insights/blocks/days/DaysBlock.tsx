/**
 * "The year in days" (for a month "The month in days", for a custom range
 * "The period in days"): one square per working day in the colour of what
 * the day was - the kind colours of the Timesheet - with the counts beside
 * them. Hover names the date and the kind; a click opens the day in the
 * Timesheet (with "Back to Insights").
 */
import { useMemo, useRef, useState } from 'react'
import type { IsoDate } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import { useToday } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import chartStyles from '../../charts/Charts.module.css'
import type { InsightsModel } from '../../logic/insightsModel'
import type { InsightsPeriod } from '../../logic/period'
import { Block } from '../../parts/Block'
import { canOpen, cellMap, DayCells } from './DayCells'
import { DayCounts } from './DayCounts'
import { dayHoverText } from './dayText'
import styles from './Days.module.css'

/** Half the usual width of the hover text (px), its distance from the block's edges. */
const EDGE = 100

interface Hover {
  date: IsoDate
  left: number
  top: number
}

export function DaysBlock({ model, period }: { model: InsightsModel; period: InsightsPeriod }) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const today = useToday()
  const days = model.calendar
  const cells = useMemo(() => cellMap(days), [days])
  const wrap = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<Hover | null>(null)

  const onHover = (date: IsoDate | null, el: HTMLElement | null): void => {
    const box = wrap.current?.getBoundingClientRect()
    if (!date || !el || !box) return setHover(null)
    if (hover?.date === date) return
    const r = el.getBoundingClientRect()
    // Keep the text inside the block near its edges.
    const left = Math.min(Math.max(r.left + r.width / 2 - box.left, EDGE), box.width - EDGE)
    setHover({ date, left, top: r.bottom - box.top + 6 })
  }
  const onOpen = (date: IsoDate): void => {
    const cell = cells.get(date)
    if (cell && canOpen(cell)) goTo('timesheet', { date, from: 'insights' })
  }

  const hovered = hover ? cells.get(hover.date) : undefined
  const text = hovered ? dayHoverText(t, fmt, lang, hovered) : null
  const first = days.rows[0]
  const last = days.rows[days.rows.length - 1]

  return (
    <Block
      title={t(`insights.days.title.${period.kind}`)}
      subtitle={fmt.range(fmt.weekdayShort(first), fmt.weekdayShort(last))}
      info={t('insights.days.info')}
    >
      <div className={styles.body}>
        <div ref={wrap} className={styles.cells}>
          <DayCells days={days} today={today} onHover={onHover} onOpen={onOpen} />
          {hover && text && (
            <div
              className={`${chartStyles.tooltip} ${styles.hover}`}
              style={{ left: hover.left, top: hover.top }}
              role="presentation"
            >
              <div className={chartStyles.tooltipTitle}>{text.title}</div>
              <div className={chartStyles.tooltipLabel}>{text.text}</div>
            </div>
          )}
        </div>
        <DayCounts model={model} />
      </div>
    </Block>
  )
}
