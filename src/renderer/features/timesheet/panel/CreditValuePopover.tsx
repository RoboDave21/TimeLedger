/**
 * "Other value…" on a rule note: a small popover to credit only part of what
 * the rule took ("Credit [20] of 30 min"). Whole minutes from 0 to what the
 * rule took; Enter or "Credit" applies, 0 takes the credit back, Escape or a
 * click outside closes without change.
 */
import { useState } from 'react'
import type { Minutes } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Button, NumberInput, Popover } from '@renderer/ui'
import styles from './RuleNoteList.module.css'

export interface CreditValuePopoverProps {
  anchor: HTMLElement | null
  takenMin: Minutes
  creditedMin: Minutes
  onApply: (minutes: Minutes) => void
  onClose: () => void
}

export function CreditValuePopover(p: CreditValuePopoverProps) {
  const t = useT()
  const fmt = useFormat()
  const [value, setValue] = useState<Minutes>(p.creditedMin > 0 ? p.creditedMin : p.takenMin)
  const apply = (min: Minutes): void => {
    p.onApply(min)
    p.onClose()
  }
  return (
    <Popover
      open
      anchor={p.anchor}
      onClose={p.onClose}
      placement="bottom-end"
      aria-label={t('manualCredit.popover.title')}
    >
      <div className={styles.popover}>
        <p className={styles.popoverTitle}>{t('manualCredit.popover.title')}</p>
        <label className={styles.popoverRow}>
          <span>{t('manualCredit.popover.label')}</span>
          <NumberInput
            size="sm"
            className={styles.minutes}
            value={value}
            min={0}
            max={p.takenMin}
            explainRefusal
            onCommit={(v) => setValue(v ?? 0)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              const n = Number(e.currentTarget.value)
              if (Number.isInteger(n) && n >= 0 && n <= p.takenMin) apply(n)
            }}
            data-autofocus
          />
          <span>{t('manualCredit.popover.of', { minutes: fmt.minutes(p.takenMin) })}</span>
        </label>
        <p className={styles.popoverHint}>
          {t('manualCredit.popover.hint', { max: String(p.takenMin) })}
        </p>
        <div className={styles.popoverActions}>
          <Button size="sm" variant="ghost" onClick={p.onClose}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" variant="primary" onClick={() => apply(value)}>
            {t('manualCredit.popover.apply')}
          </Button>
        </div>
      </div>
    </Popover>
  )
}
