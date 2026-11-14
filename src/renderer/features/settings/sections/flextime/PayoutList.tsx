/**
 * Settings > Flextime > Monthly payout: rows of "from <month> <year>" and
 * "<hours> per month". A row applies from its month until the next row's
 * month; 0 h stops the payout. One row per month: months already used by
 * another row cannot be chosen. Every change is one undo step.
 */
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { addMonths } from '@shared/calendar'
import { MAX_PAYOUT_HC } from '@shared/rules'
import type { FlextimePayout } from '@shared/types'
import { setFlextimePayouts, useSettings, useToday } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, HoursInput, IconButton, Select } from '@renderer/ui'
import lists from '../../parts/lists.module.css'

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))

/** The month after the last row (or this month), skipping months already used. */
function nextFreeMonth(rows: FlextimePayout[], today: string): string {
  const used = new Set(rows.map((r) => r.fromMonth))
  const last = rows[rows.length - 1]
  let month = last ? addMonths(`${last.fromMonth}-01`, 1).slice(0, 7) : today.slice(0, 7)
  while (used.has(month)) month = addMonths(`${month}-01`, 1).slice(0, 7)
  return month
}

export function PayoutList() {
  const t = useT()
  const fmt = useFormat()
  const today = useToday()
  const rows = useSettings().flextime.payouts
  const [addedMonth, setAddedMonth] = useState<string | null>(null)

  const thisYear = Number(today.slice(0, 4))
  const firstYear = Math.min(thisYear - 3, ...rows.map((r) => Number(r.fromMonth.slice(0, 4))))
  const years = Array.from({ length: thisYear + 2 - firstYear + 1 }, (_, i) =>
    String(firstYear + i)
  )

  const replace = (index: number, row: FlextimePayout): void => {
    setFlextimePayouts(rows.map((r, i) => (i === index ? row : r)))
  }
  const usedByOther = (index: number, month: string): boolean =>
    rows.some((r, i) => i !== index && r.fromMonth === month)

  return (
    <>
      <ul className={lists.list}>
        {rows.length > 0 && (
          <li className={`${lists.listHead} ${lists.payoutGrid}`} aria-hidden>
            <span>{t('settings.flextime.payoutFrom')}</span>
            <span />
            <span className={lists.numHead}>{t('settings.flextime.payoutHours')}</span>
            <span />
            <span />
          </li>
        )}
        {rows.length === 0 && (
          <li className={lists.listEmpty}>{t('settings.flextime.payoutsEmpty')}</li>
        )}
        {rows.map((row, index) => {
          const [year, month] = row.fromMonth.split('-') as [string, string]
          return (
            <li key={row.fromMonth} className={`${lists.listRow} ${lists.payoutGrid}`}>
              <Select
                size="sm"
                value={month}
                aria-label={t('settings.flextime.payoutMonthOf')}
                options={MONTHS.map((m) => ({
                  value: m,
                  label: fmt.monthName(Number(m)),
                  disabled: usedByOther(index, `${year}-${m}`)
                }))}
                onChange={(m) => replace(index, { ...row, fromMonth: `${year}-${m}` })}
              />
              <Select
                size="sm"
                value={year}
                aria-label={t('settings.flextime.payoutYearOf')}
                options={years.map((y) => ({
                  value: y,
                  label: y,
                  disabled: usedByOther(index, `${y}-${month}`)
                }))}
                onChange={(y) => replace(index, { ...row, fromMonth: `${y}-${month}` })}
              />
              <HoursInput
                explainRefusal
                size="sm"
                value={row.hcPerMonth}
                allowEmpty={false}
                maxHc={MAX_PAYOUT_HC}
                aria-label={t('settings.flextime.payoutHoursOf')}
                autoFocus={row.fromMonth === addedMonth}
                onCommit={(hc) => hc !== null && replace(index, { ...row, hcPerMonth: hc })}
              />
              <span className={lists.muted}>{t('settings.flextime.payoutPerMonth')}</span>
              <IconButton
                size="sm"
                icon={Trash2}
                label={t('settings.flextime.payoutRemove')}
                onClick={() => setFlextimePayouts(rows.filter((_, i) => i !== index))}
              />
            </li>
          )
        })}
      </ul>
      <div>
        <Button
          size="sm"
          icon={Plus}
          onClick={() => {
            const fromMonth = nextFreeMonth(rows, today)
            const hcPerMonth = rows[rows.length - 1]?.hcPerMonth ?? 0
            if (setFlextimePayouts([...rows, { fromMonth, hcPerMonth }])) setAddedMonth(fromMonth)
          }}
        >
          {t('settings.flextime.payoutAdd')}
        </Button>
      </div>
    </>
  )
}
