/** One line of the workbook summary: label, value, optional quiet detail and a control. */
import type { ReactNode } from 'react'
import styles from './Excel.module.css'

interface Props {
  label: string
  children: ReactNode
  /** Quiet second line (lists, the current value). */
  detail?: ReactNode
  /** A choice that belongs to this line (keep / replace, a tick box). */
  extra?: ReactNode
}

export function SummaryRow({ label, children, detail, extra }: Props) {
  return (
    <div className={styles.row}>
      <dt className={styles.rowLabel}>{label}</dt>
      <dd className={styles.rowValue}>
        <div>{children}</div>
        {detail && <div className={styles.rowDetail}>{detail}</div>}
        {extra && <div className={styles.rowExtra}>{extra}</div>}
      </dd>
    </div>
  )
}
