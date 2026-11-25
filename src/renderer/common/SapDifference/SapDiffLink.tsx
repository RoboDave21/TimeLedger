/**
 * One quiet, clickable line "Credited differently by SAP +0.15 h" for a
 * period (Timesheet month panel, Insights), built like UncreditedLink and
 * placed right below it. Shown only when the period has days that keep
 * SAP's value where it differs from the rules; a click opens the list of
 * those days (SapDiffDialog). Information, never a warning colour.
 */
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { SapDifferenceSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { HoursValue } from '../HoursValue/HoursValue'
import { SapDiffDialog } from './SapDiffDialog'
import link from '../UncreditedTime/UncreditedTime.module.css'

export interface SapDiffLinkProps {
  summary: SapDifferenceSummary
  /** The period in words ("March 2019"). */
  periodLabel: string
  onOpenDay: (date: IsoDate) => void
  /** 'line': label left, hours right (a panel line); 'inline': label and hours together. */
  layout?: 'line' | 'inline'
  className?: string
}

export function SapDiffLink({
  summary,
  periodLabel,
  onOpenDay,
  layout = 'line',
  className
}: SapDiffLinkProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  if (summary.days.length === 0) return null
  return (
    <>
      <Tooltip content={t('sapDiff.linkTip')} describe={false}>
        <button
          type="button"
          className={cx(link.link, layout === 'line' && link.line, className)}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
        >
          <span className={link.label}>{t('sapDiff.term')}</span>
          <span className={link.value}>
            <HoursValue hc={summary.totalHc} showPlus unit dimZero={false} />
            <ChevronRight size={13} aria-hidden className={link.chevron} />
          </span>
        </button>
      </Tooltip>
      <SapDiffDialog
        open={open}
        onClose={() => setOpen(false)}
        summary={summary}
        periodLabel={periodLabel}
        onOpenDay={onOpenDay}
      />
    </>
  )
}
