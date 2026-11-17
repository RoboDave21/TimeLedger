/**
 * Settings > Flextime > Months without payout: the months in which nothing was
 * paid out, so nothing is taken off at their end (`payoutSkips`). Each can be
 * removed ("paid out after all"); a month is added with month + year selects.
 * The Timesheet's month panel switches the same list. One undo step each.
 */
import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { addMonths } from '@shared/calendar'
import { cleanPayouts, cleanPayoutSkips, monthPayout } from '@shared/rules'
import { setPayoutSkipped, useSettings, useToday } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, IconButton, Select } from '@renderer/ui'
import lists from '../../parts/lists.module.css'
import { useMonthText } from './PayoutSummary'

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))

export function PayoutSkips() {
  const t = useT()
  const fmt = useFormat()
  const monthText = useMonthText()
  const today = useToday()
  const flextime = useSettings().flextime
  const skips = cleanPayoutSkips(flextime.payoutSkips)
  // A missing payout is noticed after the month end: offer last month first.
  const [draft, setDraft] = useState(() => addMonths(`${today.slice(0, 7)}-01`, -1).slice(0, 7))
  const [draftYear, draftMonth] = draft.split('-') as [string, string]

  const thisYear = Number(today.slice(0, 4))
  const firstYear = Math.min(
    thisYear - 3,
    ...[...cleanPayouts(flextime.payouts).map((r) => r.fromMonth), ...skips].map((m) =>
      Number(m.slice(0, 4))
    )
  )
  const years = Array.from({ length: thisYear + 1 - firstYear + 1 }, (_, i) =>
    String(firstYear + i)
  )

  return (
    <>
      <ul className={lists.list}>
        {skips.length === 0 && (
          <li className={lists.listEmpty}>{t('settings.flextime.skipsEmpty')}</li>
        )}
        {skips.map((month) => {
          const payout = monthPayout(flextime, month)
          return (
            <li key={month} className={`${lists.listRow} ${lists.skipGrid}`}>
              <span>{monthText(month)}</span>
              <span className={lists.muted}>
                {payout
                  ? t('settings.flextime.skipNotDeducted', { hours: fmt.hours(payout.hc) })
                  : t('settings.flextime.skipNoPayout')}
              </span>
              <IconButton
                size="sm"
                icon={X}
                label={t('settings.flextime.skipRemove', { month: monthText(month) })}
                onClick={() => setPayoutSkipped(month, false)}
              />
            </li>
          )
        })}
      </ul>
      <div className={lists.addRow}>
        <Select
          size="sm"
          value={draftMonth}
          aria-label={t('settings.flextime.skipMonthOf')}
          options={MONTHS.map((m) => ({ value: m, label: fmt.monthName(Number(m)) }))}
          onChange={(m) => setDraft(`${draftYear}-${m}`)}
        />
        <Select
          size="sm"
          value={draftYear}
          aria-label={t('settings.flextime.skipYearOf')}
          options={years.map((y) => ({ value: y, label: y }))}
          onChange={(y) => setDraft(`${y}-${draftMonth}`)}
        />
        <Button
          size="sm"
          icon={Plus}
          disabled={skips.includes(draft)}
          onClick={() => setPayoutSkipped(draft, true)}
        >
          {t('settings.flextime.skipAdd')}
        </Button>
      </div>
    </>
  )
}
