/**
 * "Like last week": gives every project the share of this week's worked hours
 * it had last week (see @shared/stats likeLastWeek). Visible on every expanded
 * week; disabled with an explaining tooltip when it cannot do anything.
 */
import { Copy } from 'lucide-react'
import { Button, Tooltip } from '@renderer/ui'
import { applyLikeLastWeek } from '../state/weekEdits'
import type { WeekModel } from './useWeekModel'
import styles from './WeekGrid.module.css'

export function LikeLastWeekButton({ model }: { model: WeekModel }) {
  const reason =
    model.previousByProject.size === 0
      ? 'Last week has no hours on active projects'
      : model.summary.workedHc === 0
        ? 'This week has no worked hours yet'
        : null
  const tip = reason ?? "Split this week's worked hours among projects like last week"
  const run = (): void =>
    void applyLikeLastWeek({
      monday: model.monday,
      days: model.days,
      previousByProject: model.previousByProject,
      previousWorkedHc: model.previousWorkedHc
    })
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
          aria-label={reason ? `Like last week (${reason})` : 'Like last week'}
        >
          Like last week
        </Button>
      </span>
    </Tooltip>
  )
}
