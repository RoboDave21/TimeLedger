/**
 * One quiet, clickable line "Uncredited time 1.25 h" for a period (Timesheet
 * month panel, Insights). Shown only when the period has uncredited time (and
 * while its list is open, so crediting the last day does not close it); a
 * click opens the list of days (UncreditedDialog). Never a warning colour:
 * it is information the owner may take to HR, not an error.
 */
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { UncreditedSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { useSettings } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { HoursValue } from '../HoursValue/HoursValue'
import { UncreditedDialog } from './UncreditedDialog'
import { frameText } from './uncreditedText'
import styles from './UncreditedTime.module.css'

export interface UncreditedLinkProps {
  summary: UncreditedSummary
  /** The period in words ("November 2026"). */
  periodLabel: string
  onOpenDay: (date: IsoDate) => void
  /** 'line': label left, hours right (a panel line); 'inline': label and hours together. */
  layout?: 'line' | 'inline'
  className?: string
}

export function UncreditedLink({
  summary,
  periodLabel,
  onOpenDay,
  layout = 'line',
  className
}: UncreditedLinkProps) {
  const t = useT()
  const lang = useLanguage()
  const rules = useSettings().timeRules
  const [open, setOpen] = useState(false)
  // Days credited by hand stay in the list (to take it back), but alone they are no line.
  if (summary.totalMin === 0 && !open) return null
  return (
    <>
      <Tooltip
        content={t('uncredited.linkTip', { frame: frameText(lang, rules) })}
        describe={false}
      >
        <button
          type="button"
          className={cx(styles.link, layout === 'line' && styles.line, className)}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
        >
          <span className={styles.label}>{t('uncredited.term')}</span>
          <span className={styles.value}>
            <HoursValue hc={summary.totalHc} trimZeros unit dimZero={false} />
            <ChevronRight size={13} aria-hidden className={styles.chevron} />
          </span>
        </button>
      </Tooltip>
      <UncreditedDialog
        open={open}
        onClose={() => setOpen(false)}
        summary={summary}
        periodLabel={periodLabel}
        onOpenDay={onOpenDay}
      />
    </>
  )
}
