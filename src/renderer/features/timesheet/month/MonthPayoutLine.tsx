/**
 * The month's flextime payout in the month panel, below the four figures:
 * "Payout at month end −10 h" when the payout setting takes hours off at the
 * end of this month, with a small action to mark the month as not paid out
 * (then the line shows the struck −10 h and 0 h) and back. Same data as
 * Settings > Flextime > Months without payout; each click is one undo step.
 * Nothing is shown for a month without a payout setting.
 */
import { monthPayout } from '@shared/rules'
import { HoursValue } from '@renderer/common'
import { setPayoutSkipped, useSettings } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { TipLabel } from './MonthTimeBlock'
import panel from './MonthPanel.module.css'
import styles from './MonthPayoutLine.module.css'

/** `month`: "YYYY-MM". */
export function MonthPayoutLine({ month }: { month: string }) {
  const t = useT()
  const fmt = useFormat()
  const payout = monthPayout(useSettings().flextime, month)
  if (!payout) return null
  const { hc, skipped } = payout
  const tip = skipped
    ? t('timesheet.month.payoutSkippedTip')
    : t('timesheet.month.payoutTip', { hours: fmt.hours(hc) })
  return (
    <div className={styles.payout}>
      <div className={panel.line}>
        <span className={styles.label}>
          <TipLabel label={t('timesheet.month.payout')} tip={tip} />
        </span>
        <span className={styles.value}>
          {skipped && (
            <s className={styles.struck}>
              <HoursValue hc={-hc} trimZeros unit dimZero={false} />
            </s>
          )}
          <HoursValue hc={skipped ? 0 : -hc} trimZeros unit dimZero={false} />
        </span>
      </div>
      <button
        type="button"
        className={styles.action}
        onClick={() => setPayoutSkipped(month, !skipped)}
      >
        {skipped ? t('timesheet.month.payoutUnskip') : t('timesheet.month.payoutSkip')}
      </button>
    </div>
  )
}
