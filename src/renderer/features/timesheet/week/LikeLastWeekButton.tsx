/**
 * "Like last week": gives every project the share of this week's worked hours
 * it had last week, as week-level hours (see @shared/stats likeLastWeek).
 * Visible on every expanded week; disabled with an explaining tooltip when it
 * cannot do anything.
 */
import { Copy } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Button, Tooltip } from '@renderer/ui'
import { runLikeLastWeek } from '../state/weekEdits'
import type { WeekModel } from './useWeekModel'
import styles from './WeekGrid.module.css'

export function LikeLastWeekButton({ model }: { model: WeekModel }) {
  const t = useT()
  const reason = !model.previousHasHours
    ? t('timesheet.week.noLastWeekHours')
    : model.summary.workedHc === 0
      ? t('timesheet.week.noWorkedHours')
      : null
  const tip = reason ?? t('timesheet.week.likeLastWeekTip')
  const run = (): void => void runLikeLastWeek(model.segment, model.summary.weekAssignedHc)
  return (
    <Tooltip content={tip} describe={false}>
      {/* The wrapper gets the hover even while the button is disabled. */}
      <span className={styles.tipWrap}>
        <Button
          size="sm"
          variant="ghost"
          icon={Copy}
          disabled={reason !== null}
          onClick={run}
          aria-label={
            reason
              ? t('timesheet.week.likeLastWeekReason', { reason })
              : t('timesheet.week.likeLastWeek')
          }
        >
          {t('timesheet.week.likeLastWeek')}
        </Button>
      </span>
    </Tooltip>
  )
}
