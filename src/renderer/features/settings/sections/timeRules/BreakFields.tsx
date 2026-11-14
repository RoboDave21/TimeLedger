/** Break rules: minimum break per weekday, "applies after ... hours", and the break window. */
import type { Minutes, PerWeekday } from '@shared/types'
import { minutesToHc } from '@shared/util'
import { useFormat, useT } from '@renderer/i18n'
import { ClockInput, Field, HoursInput, NumberInput } from '@renderer/ui'
import { MAX_BREAK_AFTER_MIN, MAX_BREAK_MIN } from '../../logic/timeRulesCheck'
import type { TimeRulesEditor } from './useTimeRulesEditor'
import styles from '../../parts/settings.module.css'

export function BreakFields({ editor }: { editor: TimeRulesEditor }) {
  const t = useT()
  const fmt = useFormat()
  const { rules, problem, apply } = editor

  const setBreak = (index: number, min: number | null): void => {
    const next = [...rules.minBreakByWeekday] as PerWeekday<Minutes>
    next[index] = min ?? 0
    apply({ minBreakByWeekday: next })
  }

  return (
    <>
      <div className={styles.fields}>
        <div className={styles.stack}>
          <span className={styles.label}>{t('settings.timeRules.minBreak')}</span>
          <div className={styles.weekdays}>
            {rules.minBreakByWeekday.map((min, i) => (
              <label key={i} className={styles.stack}>
                <span className={styles.subtle} aria-hidden>
                  {fmt.weekdayShort(i)}
                </span>
                <NumberInput
                  explainRefusal
                  value={min}
                  min={0}
                  max={MAX_BREAK_MIN}
                  aria-label={t('settings.timeRules.minBreakOf', { day: fmt.weekdayLong(i) })}
                  onCommit={(v) => setBreak(i, v)}
                />
              </label>
            ))}
          </div>
          <span className={styles.subtle}>{t('settings.timeRules.minBreakHint')}</span>
        </div>
        <Field
          label={t('settings.timeRules.breakAfter')}
          hint={t('settings.timeRules.breakAfterHint')}
        >
          <HoursInput
            explainRefusal
            className={styles.hoursField}
            value={minutesToHc(rules.breakAppliesAfter)}
            trimZeros
            maxHc={minutesToHc(MAX_BREAK_AFTER_MIN)}
            allowEmpty={false}
            invalid={problem === 'breakAfterRange'}
            onCommit={(hc) =>
              hc !== null && apply({ breakAppliesAfter: Math.round((hc * 60) / 100) })
            }
          />
        </Field>
        <div className={styles.stack}>
          <span className={styles.label}>{t('settings.timeRules.window')}</span>
          <div className={styles.inlineRow}>
            <ClockInput
              explainRefusal
              className={styles.clock}
              value={rules.breakWindowStart}
              allowEmpty={false}
              invalid={problem === 'windowOrder'}
              aria-label={t('settings.timeRules.windowFrom')}
              onCommit={(v) => v !== null && apply({ breakWindowStart: v })}
            />
            <span aria-hidden>–</span>
            <ClockInput
              explainRefusal
              className={styles.clock}
              value={rules.breakWindowEnd}
              allowEmpty={false}
              invalid={problem === 'windowOrder'}
              aria-label={t('settings.timeRules.windowTo')}
              onCommit={(v) => v !== null && apply({ breakWindowEnd: v })}
            />
          </div>
          <span className={styles.subtle}>{t('settings.timeRules.windowHint')}</span>
        </div>
      </div>
    </>
  )
}
