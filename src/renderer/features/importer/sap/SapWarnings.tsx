/**
 * Lines of the statement that could not be read, at the end of the results:
 * behind a disclosure, with line number, reason and the line itself (only
 * lines of the day table and the lists - the page header is never kept).
 */
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { StatementWarning } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import styles from './Sap.module.css'

export function SapWarnings({ warnings }: { warnings: StatementWarning[] }) {
  const t = useT()
  const fmt = useFormat()
  const [open, setOpen] = useState(false)
  const count = warnings.length
  return (
    <section className={styles.warnings} aria-labelledby="sap-warnings-title">
      <h4 id="sap-warnings-title" className={styles.blockTitle}>
        {t('sapCheck.warnings.title')}
      </h4>
      <Button
        variant="ghost"
        size="sm"
        icon={open ? ChevronDown : ChevronRight}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open
          ? t('sapCheck.warnings.hide')
          : count === 1
            ? t('sapCheck.warnings.showOne')
            : t('sapCheck.warnings.show', { count })}
      </Button>
      {open && (
        <ul className={styles.warningList}>
          {warnings.map((w, i) => (
            <li key={`${w.lineNo}-${i}`} className={styles.warningItem}>
              <span className={styles.warningLine}>
                {t('sapCheck.warnings.line', { line: w.lineNo })}
              </span>
              <span className={styles.warningReason}>
                {t(`sapCheck.warnings.codes.${w.code}`)}
                {w.date && !w.text ? ` (${fmt.dateShort(w.date)})` : ''}
              </span>
              <code className={styles.warningText}>{w.text ?? ''}</code>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
