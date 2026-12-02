/** Settings > Working time: target hours per weekday (Monday to Sunday) and the weekly total. */
import type { Hc, PerWeekday } from '@shared/types'
import { sumHc } from '@shared/util'
import { HoursValue } from '@renderer/common'
import { setTargetHcByWeekday, useSettings } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { HoursInput } from '@renderer/ui'
import { SettingsSection } from '../parts/SettingsSection'
import styles from '../parts/settings.module.css'

export function WorkingTimeSection() {
  const t = useT()
  const fmt = useFormat()
  const targets = useSettings().targetHcByWeekday

  const setDay = (index: number, hc: Hc | null): void => {
    const next = [...targets] as PerWeekday<Hc>
    next[index] = hc ?? 0
    setTargetHcByWeekday(next)
  }

  return (
    <SettingsSection
      title={t('settings.sections.workingTime')}
      intro={t('settings.workingTime.intro')}
    >
      <div className={styles.weekdays}>
        {targets.map((hc, i) => (
          <label key={i} className={styles.stack}>
            <span className={styles.subtle} aria-hidden>
              {fmt.weekdayShort(i)}
            </span>
            <HoursInput
              explainRefusal
              value={hc}
              trimZeros
              aria-label={t('settings.workingTime.targetOf', { day: fmt.weekdayLong(i) })}
              onCommit={(v) => setDay(i, v)}
            />
          </label>
        ))}
        <div className={styles.weekTotal}>
          <span className={styles.subtle}>{t('settings.workingTime.perWeek')}</span>
          <span className={styles.weekTotalValue}>
            <HoursValue hc={sumHc(targets)} trimZeros unit />
          </span>
        </div>
      </div>
    </SettingsSection>
  )
}
