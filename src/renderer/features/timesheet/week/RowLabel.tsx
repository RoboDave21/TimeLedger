/**
 * The visible label of a week row (owner's decisions 5A / 6A, 2026-11-26):
 * colour dot, the name left (normal text colour; "· Sub-position" muted, only
 * when its name says more than its number), the receiver right-aligned at the
 * end of the column, all grey and never cut - the name is cut first. In a
 * narrow column a sub-position's receiver shows only its ending (".3.00.07");
 * the full receiver is in the tooltip. Parts: logic/rowLabel.ts.
 */
import { CategoryDot } from '@renderer/common'
import { cx } from '@renderer/ui'
import type { RowLabelParts } from '../logic/rowLabel'
import styles from './ProjectRow.module.css'

export interface RowLabelProps {
  parts: RowLabelParts
  color: string
  /** Archived project: the name muted. */
  muted: boolean
}

export function RowLabel({ parts, color, muted }: RowLabelProps) {
  const { name, subName, base, ending } = parts
  return (
    <span className={styles.name}>
      <CategoryDot color={color} />
      <span className={styles.names}>
        <span className={cx(styles.projectName, (muted || parts.nameIsCode) && styles.archived)}>
          {name}
        </span>
        {subName && <span className={styles.subName}>· {subName}</span>}
      </span>
      {(base || ending) && (
        <span className={styles.receiver}>
          {ending ? <span className={styles.base}>{base}</span> : base}
          {ending}
        </span>
      )}
    </span>
  )
}
