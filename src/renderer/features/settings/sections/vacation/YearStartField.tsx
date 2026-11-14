/**
 * Settings > Vacation: "Vacation year starts on" - day and month (no year,
 * default 1 January; 29 February is not offered). When carry-over values are
 * stored, changing it asks first: the values stay under their year and should
 * be checked (there is no exact conversion).
 */
import { useId } from 'react'
import { daysInMonth } from '@shared/calendar'
import { vacationYearStart } from '@shared/rules'
import type { MonthDay } from '@shared/types'
import { updateVacationSettings, useSettings } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Select, confirm } from '@renderer/ui'
import styles from '../../parts/settings.module.css'

/** Days a start day may have in `month`: never 29 February (2025 is not a leap year). */
const maxDay = (month: number): number => daysInMonth(2025, month)

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1)

export function YearStartField() {
  const t = useT()
  const fmt = useFormat()
  const { vacation } = useSettings()
  const start = vacationYearStart(vacation)
  const labelId = useId()
  const hintId = useId()

  const change = async (next: MonthDay): Promise<void> => {
    if (next.month === start.month && next.day === start.day) return
    const hasCarryOver = Object.values(vacation.carryOverHcByYear).some((hc) => hc !== 0)
    if (hasCarryOver) {
      const ok = await confirm({
        title: t('settings.vacation.yearStartConfirmTitle'),
        message: t('settings.vacation.yearStartConfirmText'),
        confirmLabel: t('settings.vacation.yearStartConfirm')
      })
      if (!ok) return
    }
    updateVacationSettings({ yearStart: next })
  }

  return (
    <div className={styles.stack}>
      <span id={labelId} className={styles.label}>
        {t('settings.vacation.yearStart')}
      </span>
      <span
        role="group"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        className={styles.inlineRow}
      >
        <Select
          className={styles.dayField}
          aria-label={t('settings.vacation.yearStartDay')}
          value={String(start.day)}
          options={range(maxDay(start.month)).map((d) => ({ value: String(d), label: String(d) }))}
          onChange={(v) => void change({ month: start.month, day: Number(v) })}
        />
        <Select
          className={styles.monthField}
          aria-label={t('settings.vacation.yearStartMonth')}
          value={String(start.month)}
          options={range(12).map((m) => ({ value: String(m), label: fmt.monthName(m) }))}
          onChange={(v) => {
            const month = Number(v)
            void change({ month, day: Math.min(start.day, maxDay(month)) })
          }}
        />
      </span>
      <span id={hintId} className={styles.subtle}>
        {t('settings.vacation.yearStartHint')}
      </span>
    </div>
  )
}
