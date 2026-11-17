/**
 * Settings > Flextime > Monthly payout: what the rows do, in plain words, one
 * sentence per row ("From March 2026, 10 h are taken off the flextime account
 * at the end of every month."). Nothing without rows.
 */
import { cleanPayouts } from '@shared/rules'
import { useSettings } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import lists from '../../parts/lists.module.css'

/** "2026-03" in words ("March 2026"). */
export function useMonthText(): (month: string) => string {
  const fmt = useFormat()
  return (month) => fmt.monthYear(Number(month.slice(0, 4)), Number(month.slice(5, 7)))
}

export function PayoutSummary() {
  const t = useT()
  const fmt = useFormat()
  const monthText = useMonthText()
  const rows = cleanPayouts(useSettings().flextime.payouts)
  if (rows.length === 0) return null
  return (
    <div>
      {rows.map((r) => (
        <p key={r.fromMonth} className={lists.summary}>
          {r.hcPerMonth > 0
            ? t('settings.flextime.payoutSummary', {
                month: monthText(r.fromMonth),
                hours: fmt.hours(r.hcPerMonth)
              })
            : t('settings.flextime.payoutSummaryStop', { month: monthText(r.fromMonth) })}
        </p>
      ))}
    </div>
  )
}
