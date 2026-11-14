/** Expandable list of the pasted lines that were skipped, with line number and reason. */
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { GfosSkippedLine } from '@shared/importers'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import styles from './Gfos.module.css'
import skippedStyles from './GfosSkipped.module.css'

export function GfosSkipped({ skipped }: { skipped: GfosSkippedLine[] }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.disclosure}>
      <Button
        variant="ghost"
        size="sm"
        icon={open ? ChevronDown : ChevronRight}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? t('importer.gfos.hideSkipped') : t('importer.gfos.showSkipped')}
      </Button>
      {open && (
        <ul className={skippedStyles.skippedList}>
          {skipped.map((s) => (
            <li key={s.lineNo} className={skippedStyles.skippedItem}>
              <span className={skippedStyles.skippedLine}>
                {t('importer.gfos.skippedLine', { line: s.lineNo })}
              </span>
              <span className={skippedStyles.skippedReason}>
                {t(`importer.gfos.skipReasons.${s.reason}`)}
              </span>
              <code className={skippedStyles.skippedText}>{s.text}</code>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
