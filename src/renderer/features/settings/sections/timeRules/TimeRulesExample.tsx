/** The worked example under the time rules: one day computed with the current values. */
import type { TimeRules } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { workedExample } from '../../logic/workedExample'
import styles from '../../parts/settings.module.css'

export function TimeRulesExample({ rules }: { rules: TimeRules }) {
  const t = useT()
  const fmt = useFormat()
  const ex = workedExample(rules)
  const details = [
    t('settings.timeRules.exampleClocked', { duration: fmt.duration(ex.clockedMin) })
  ]
  if (ex.frameCutMin > 0)
    details.push(t('settings.timeRules.exampleFrameCut', { minutes: fmt.minutes(ex.frameCutMin) }))
  if (ex.breakDeductMin > 0)
    details.push(t('settings.timeRules.exampleBreak', { minutes: fmt.minutes(ex.breakDeductMin) }))
  if (ex.frameCutMin === 0 && ex.breakDeductMin === 0)
    details.push(t('settings.timeRules.exampleNothing'))
  return (
    <div className={styles.example} aria-live="polite">
      <p className={styles.exampleTitle}>{t('settings.timeRules.example')}</p>
      <p className={styles.exampleLine}>
        {t('settings.timeRules.exampleLine', {
          day: fmt.weekdayLong(ex.weekday),
          start: fmt.clock(ex.start),
          end: fmt.clock(ex.end),
          hours: fmt.hours(ex.creditedHc)
        })}
      </p>
      <p className={styles.exampleDetail}>{details.join(' · ')}</p>
    </div>
  )
}
