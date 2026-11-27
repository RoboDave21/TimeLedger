/**
 * Settings > Public holidays: which days are free in Austria in two plain
 * sentences, the switches for 24 / 31 December (all years), then one year at
 * a time (year switcher): the list with why each day is free, a row to add an
 * own day off, and "Reset this year to the Austrian calendar".
 */
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { yearOf } from '@shared/calendar'
import { ensureHolidayYears, regenerateHolidayYear, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, IconButton, confirm } from '@renderer/ui'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { CompanyDaySwitches } from './holidays/CompanyDaySwitches'
import { HolidayYearList } from './holidays/HolidayYearList'
import lists from '../parts/lists.module.css'
import styles from '../parts/settings.module.css'

export function HolidaysSection() {
  const t = useT()
  const today = useToday()
  const [year, setYear] = useState(yearOf(today))

  useEffect(() => {
    ensureHolidayYears([year])
  }, [year])

  const reset = async (): Promise<void> => {
    const ok = await confirm({
      title: t('holidaySettings.resetTitle', { year }),
      message: t('holidaySettings.resetMessage', { year }),
      confirmLabel: t('holidaySettings.resetConfirm')
    })
    if (ok) regenerateHolidayYear(year)
  }

  return (
    <SettingsSection title={t('settings.sections.holidays')} intro={t('holidaySettings.intro')}>
      <CompanyDaySwitches />
      <SettingsGroup>
        <div className={styles.inlineRow} role="group" aria-label={t('holidaySettings.year')}>
          <IconButton
            size="sm"
            icon={ChevronLeft}
            label={t('holidaySettings.previousYear')}
            onClick={() => setYear((y) => y - 1)}
          />
          <span className={lists.yearTitle} aria-live="polite">
            {year}
          </span>
          <IconButton
            size="sm"
            icon={ChevronRight}
            label={t('holidaySettings.nextYear')}
            onClick={() => setYear((y) => y + 1)}
          />
        </div>
        <HolidayYearList year={year} />
        <p className={styles.muted}>{t('holidaySettings.addHint')}</p>
        <div>
          <Button size="sm" icon={RotateCcw} onClick={() => void reset()}>
            {t('holidaySettings.reset', { year })}
          </Button>
        </div>
      </SettingsGroup>
    </SettingsSection>
  )
}
