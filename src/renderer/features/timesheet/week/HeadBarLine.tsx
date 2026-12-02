/**
 * The "On projects" line of a column head: a small split bar by project and
 * the share on projects to its right ("92 %"). Used by every day of a week
 * and every week of the "Whole month" card, so all bars look alike: a small,
 * deliberate element of one fixed length at most, right-aligned with the
 * numbers above, with clear room to the column's left edge
 * (HeadBarLine.module.css). Nothing on the line without worked or project
 * hours (it keeps its place, so the lines stay steady).
 */
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useFormat } from '@renderer/i18n'
import { cx, SplitBar } from '@renderer/ui'
import styles from './DayHeaderRow.module.css'
import css from './HeadBarLine.module.css'

export interface BarPart {
  projectId: string
  hc: number
}

/** The bar's parts in the project colours. */
export function barSegments(parts: readonly BarPart[], colors: ReadonlyMap<string, string>) {
  return parts.map((p) => ({
    key: p.projectId,
    value: p.hc,
    color: colors.get(p.projectId) ?? PROJECT_OTHER_COLOR
  }))
}

export interface HeadBarLineProps {
  /** Worked hours: the bar's full length. */
  totalHc: number
  segments: ReturnType<typeof barSegments>
  /** Share on projects in percent (null: none, the line stays empty). */
  share: number | null
  /** Nothing to show (no worked and no project hours). */
  hidden: boolean
}

export function HeadBarLine({ totalHc, segments, share, hidden }: HeadBarLineProps) {
  const fmt = useFormat()
  return (
    <span className={cx(styles.lineBar, css.barLine, hidden && css.hidden)}>
      <span className={css.barBox}>
        <SplitBar size="xs" total={totalHc} segments={segments} className={css.bar} />
      </span>
      {/* Always there (also empty): it keeps the room of "100 %", so all bars end alike. */}
      <span className={css.share} data-max={fmt.percent(100)}>
        <span>{share !== null ? fmt.percent(share) : ''}</span>
      </span>
    </span>
  )
}
