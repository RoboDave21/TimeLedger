/**
 * One quiet, clickable line "Credited by you +0.66 h" for a period (Timesheet
 * month panel), built like UncreditedLink / SapDiffLink and placed below
 * them. Shown only when the period has time credited by hand (and while its
 * list is open, so taking back the last day does not close it abruptly); a
 * click opens the list of days (ManualCreditDialog).
 */
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { ManualCreditSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { HoursValue } from '../HoursValue/HoursValue'
import { ManualCreditDialog } from './ManualCreditDialog'
import link from '../UncreditedTime/UncreditedTime.module.css'

export interface ManualCreditLinkProps {
  summary: ManualCreditSummary
  /** The period in words ("October 2026"). */
  periodLabel: string
  onOpenDay: (date: IsoDate) => void
  className?: string
}

export function ManualCreditLink({
  summary,
  periodLabel,
  onOpenDay,
  className
}: ManualCreditLinkProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  if (summary.days.length === 0 && !open) return null
  return (
    <>
      <Tooltip content={t('manualCredit.linkTip')} describe={false}>
        <button
          type="button"
          className={cx(link.link, link.line, className)}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
        >
          <span className={link.label}>{t('manualCredit.term')}</span>
          <span className={link.value}>
            <HoursValue hc={summary.totalHc} showPlus unit dimZero={false} />
            <ChevronRight size={13} aria-hidden className={link.chevron} />
          </span>
        </button>
      </Tooltip>
      <ManualCreditDialog
        open={open}
        onClose={() => setOpen(false)}
        summary={summary}
        periodLabel={periodLabel}
        onOpenDay={onOpenDay}
      />
    </>
  )
}
