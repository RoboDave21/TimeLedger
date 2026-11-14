/**
 * Settings > Public holidays: one year at a time (year switcher), the list
 * with rename and remove, a row to add a holiday, and "Reset this year to the
 * Austrian calendar". Built-in names follow the language until renamed.
 */
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Trash2 } from 'lucide-react'
import { yearOf } from '@shared/calendar'
import type { Holiday } from '@shared/types'
import {
  addHoliday,
  ensureHolidayYears,
  regenerateHolidayYear,
  removeHoliday,
  useAppStore,
  useToday
} from '@renderer/data'
import { holidayDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, CommitTextInput, IconButton, confirm } from '@renderer/ui'
import { SettingsSection } from '../parts/SettingsSection'
import { HolidayAddRow } from './holidays/HolidayAddRow'
import lists from '../parts/lists.module.css'
import styles from '../parts/settings.module.css'

const NO_HOLIDAYS: Holiday[] = []

export function HolidaysSection() {
  const t = useT()
  const fmt = useFormat()
  const language = useLanguage()
  const today = useToday()
  const [year, setYear] = useState(yearOf(today))
  const list = useAppStore((s) => s.data.holidays[String(year)] ?? NO_HOLIDAYS)

  useEffect(() => {
    ensureHolidayYears([year])
  }, [year])

  const reset = async (): Promise<void> => {
    const ok = await confirm({
      title: t('settings.holidays.resetTitle', { year }),
      message: t('settings.holidays.resetMessage', { year }),
      confirmLabel: t('settings.holidays.resetConfirm')
    })
    if (ok) regenerateHolidayYear(year)
  }

  return (
    <SettingsSection title={t('settings.sections.holidays')} intro={t('settings.holidays.intro')}>
      <div className={styles.inlineRow} role="group" aria-label={t('settings.holidays.year')}>
        <IconButton
          size="sm"
          icon={ChevronLeft}
          label={t('settings.holidays.previousYear')}
          onClick={() => setYear((y) => y - 1)}
        />
        <span className={lists.yearTitle} aria-live="polite">
          {year}
        </span>
        <IconButton
          size="sm"
          icon={ChevronRight}
          label={t('settings.holidays.nextYear')}
          onClick={() => setYear((y) => y + 1)}
        />
      </div>
      <ul className={lists.list}>
        {list.length > 0 && (
          <li className={`${lists.listHead} ${lists.holidayGrid}`} aria-hidden>
            <span>{t('settings.holidays.date')}</span>
            <span>{t('settings.holidays.name')}</span>
            <span />
          </li>
        )}
        {list.length === 0 && (
          <li className={lists.listEmpty}>{t('settings.holidays.empty', { year })}</li>
        )}
        {list.map((h) => (
          <li key={h.date} className={`${lists.listRow} ${lists.holidayGrid}`}>
            <span className={lists.dateText}>{fmt.dateShort(h.date)}</span>
            <CommitTextInput
              size="sm"
              value={holidayDisplayName(h, language)}
              allowEmpty={false}
              refusedReason={t('settings.holidays.nameMissing')}
              aria-label={t('settings.holidays.nameOf', { date: fmt.dateLong(h.date) })}
              onCommit={(name) => addHoliday({ date: h.date, name })}
            />
            <IconButton
              size="sm"
              icon={Trash2}
              label={t('settings.holidays.remove')}
              onClick={() => removeHoliday(h.date)}
            />
          </li>
        ))}
        {/* key: a new year starts with an empty add row (no note from the year before) */}
        <HolidayAddRow key={year} year={year} />
      </ul>
      <div>
        <Button size="sm" icon={RotateCcw} onClick={() => void reset()}>
          {t('settings.holidays.reset', { year })}
        </Button>
      </div>
    </SettingsSection>
  )
}
