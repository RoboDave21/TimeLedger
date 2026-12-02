/**
 * The grid of the opened "Whole month" card. Columns: label | one per week
 * segment of the month (this month's part of a split week; read-only) |
 * Month (the white input column). Rows: the weeks' figures, one row per
 * project (most hours first, kept in place while the card stays open), the
 * rest, "Add project". Below, while a month total is typed: where the hours
 * would go (the preview; Enter spreads, Escape cancels).
 */
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react'
import { addDays } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { useToday } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { stableOrder } from '../logic/weekRows'
import type { MonthModel } from '../month/useMonthModel'
import { addMonthRow, useMonthCardUi } from '../state/monthCardUi'
import { AddProjectButton } from '../week/AddProjectButton'
import grid from '../week/WeekGrid.module.css'
import { MonthCardRow } from './MonthCardRow'
import { MonthHeadRow } from './MonthHeadRow'
import { MonthRestRow } from './MonthRestRow'
import type { MonthCardModel } from './useMonthCardModel'
import styles from './MonthCard.module.css'

export interface MonthGridProps {
  model: MonthModel
  card: MonthCardModel
  monthKey: string
}

/** Focuses the month field of a row once it is rendered. */
function focusMonthInputSoon(key: string, attempts = 10): void {
  window.setTimeout(() => {
    const el = document.querySelector<HTMLElement>(`[data-month-input="${CSS.escape(key)}"]`)
    if (el) el.focus()
    else if (attempts > 1) focusMonthInputSoon(key, attempts - 1)
  }, 30)
}

export function MonthGrid({ model, card, monthKey }: MonthGridProps) {
  const t = useT()
  const fmt = useFormat()
  const today = useToday()
  const [preview, setPreview] = useState<string | null>(null)
  const onPreview = useCallback((text: string | null) => setPreview(text), [])
  const weekOf = useMemo(() => {
    const byStart = new Map(model.segments.map((s) => [s.range.from, s.isoWeek]))
    return (start: IsoDate): number => byStart.get(start) ?? 0
  }, [model.segments])

  // Rows keep their place while the card stays open (no jumping after a spread);
  // a removed row comes back at its place with Undo.
  const order = useRef<string[]>([])
  const place = useMonthCardUi((s) => s.place[monthKey])
  const keys = useMemo(() => card.rows.map((r) => r.key), [card.rows])
  const rowKeys = useMemo(
    () => (order.current = stableOrder(order.current, keys, place)),
    [keys, place]
  )
  const byKey = new Map(card.rows.map((r) => [r.key, r]))

  const template = [
    'var(--ts-label-w)',
    ...model.segments.map(() => 'var(--ts-day-w)'),
    'minmax(var(--ts-pair-w), 1fr)'
  ].join(' ')

  return (
    <>
      <div
        role="grid"
        aria-label={t('monthCard.gridLabel', {
          month: fmt.monthYear(Number(model.from.slice(0, 4)), Number(model.from.slice(5, 7)))
        })}
        className={grid.grid}
        style={{ '--ts-cols': template } as CSSProperties}
      >
        <MonthHeadRow model={model} />
        {rowKeys.map((key, i) => {
          const row = byKey.get(key)
          if (!row) return null
          return (
            <MonthCardRow
              key={key}
              row={row}
              model={model}
              card={card}
              monthKey={monthKey}
              first={i === 0}
              rowKeys={rowKeys}
              weekOf={weekOf}
              onPreview={onPreview}
            />
          )
        })}
        <MonthRestRow model={model} />
        <AddProjectButton
          weekKey={model.segments[0].range.from}
          recentBefore={addDays(model.to, 1)}
          visible={[]}
          today={today}
          shownIds={rowKeys}
          onAdd={(key) => {
            addMonthRow(monthKey, key)
            focusMonthInputSoon(key)
          }}
        />
      </div>
      {preview && (
        <p className={styles.preview} role="status">
          {preview} <span className={styles.keys}>{t('monthCard.preview.keys')}</span>
        </p>
      )}
    </>
  )
}
