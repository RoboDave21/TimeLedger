/**
 * The 12 months of a year as small squares: will be filled (solid), partly /
 * already in TimeLedger (half / outline), with provisional days (diagonal),
 * no statement (dashed). Months outside the statements keep their place
 * empty, so the columns line up from year to year; "from Oct" / "to Oct"
 * names the edges (inside the empty places when they have room). Every
 * square says its month and form as text (tooltip, screen readers); the
 * legend below the table names the forms.
 */
import type { CSSProperties } from 'react'
import type { YearPreview } from '@shared/importers'
import { useFormat, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { stripCells, type StripKind } from '../logic/sapImportModel'
import styles from './SapImport.module.css'

/** Empty places needed to hold "from Oct" inside the strip. */
const ROOM = 3

export function StripCell({ kind }: { kind: StripKind }) {
  return <span className={cx(styles.cell, styles[kind])} aria-hidden />
}

export function MonthStrip({ year }: { year: YearPreview }) {
  const t = useT()
  const fmt = useFormat()
  const cells = stripCells(year)
  const firstIndex = cells.findIndex((c) => c.kind !== null)
  const lastIndex = cells.length - 1 - [...cells].reverse().findIndex((c) => c.kind !== null)
  const short = (i: number) => fmt.monthShort(i + 1)
  const before = firstIndex > 0 ? t('sapImport.fromMonth', { month: short(firstIndex) }) : ''
  const after = lastIndex < 11 ? t('sapImport.toMonth', { month: short(lastIndex) }) : ''
  const span = (from: number, to: number): CSSProperties => ({
    gridRow: 1,
    gridColumn: `${from} / ${to}`
  })
  const beforeInside = before !== '' && firstIndex >= ROOM
  const afterInside = after !== '' && 11 - lastIndex >= ROOM
  const outside = [beforeInside ? '' : before, afterInside ? '' : after].filter((x) => x !== '')

  return (
    <span className={styles.strip}>
      <span className={styles.cells}>
        {beforeInside && (
          <span className={cx(styles.edge, styles.edgeBefore)} style={span(1, firstIndex + 1)}>
            {before}
          </span>
        )}
        {cells.map(({ month, kind }, i) => {
          if (!kind) return null
          const tip = t('sapImport.strip.tip', {
            month: fmt.monthYear(Number(month.slice(0, 4)), i + 1),
            state: t(`sapImport.strip.${kind}`)
          })
          return (
            <Tooltip key={month} content={tip}>
              <span
                className={cx(styles.cell, styles[kind])}
                style={span(i + 1, i + 2)}
                role="img"
                aria-label={tip}
              />
            </Tooltip>
          )
        })}
        {afterInside && (
          <span className={cx(styles.edge, styles.edgeAfter)} style={span(lastIndex + 2, 13)}>
            {after}
          </span>
        )}
      </span>
      {outside.length > 0 && <span className={styles.edge}>{outside.join(' · ')}</span>}
    </span>
  )
}
