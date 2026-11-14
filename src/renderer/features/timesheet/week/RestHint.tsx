/**
 * What a focused empty hour cell shows: "[R] Rest 4.73" - the amount the R key
 * would fill, the word "Rest" and the R key cap. The three parts sit in one
 * line that wraps from the left: when the cell is narrow, first the key cap and
 * then the word drop out (they wrap onto a hidden second line), the amount
 * always stays. So nothing overlaps, whatever the column width or the number.
 * Decorative only: the input's placeholder carries the same text for screen
 * readers.
 */
import type { Hc } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import styles from './HoursCell.module.css'

export function RestHint({ hc }: { hc: Hc }) {
  const t = useT()
  const fmt = useFormat()
  return (
    <span className={styles.restHint} aria-hidden>
      <span className={styles.restAmount}>{fmt.hours(hc, { trimZeros: true })}</span>
      <span className={styles.restWord}>{t('timesheet.cell.restWord')}</span>
      <kbd className={styles.keyHint}>R</kbd>
    </span>
  )
}
