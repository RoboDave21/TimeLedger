/**
 * Core time per weekday: one compact line per day with its windows
 * ("08:30 – 11:30", "13:30 – 16:00"), a remove button per window and an add
 * button (at most MAX_CORE_WINDOWS per day). Each change goes through the
 * time-rules editor, so a window that ends before it starts or overlaps
 * another is not saved and the section says why.
 */
import { Plus, X } from 'lucide-react'
import { formatClockRanges } from '@shared/util'
import { useFormat, useT } from '@renderer/i18n'
import { ClockInput, IconButton } from '@renderer/ui'
import {
  addCoreWindow,
  nextCoreWindow,
  removeCoreWindow,
  setCoreWindow
} from '../../logic/coreTimeEdit'
import type { TimeRulesEditor } from './useTimeRulesEditor'
import shared from '../../parts/settings.module.css'
import styles from './CoreTimeFields.module.css'

export function CoreTimeFields({ editor }: { editor: TimeRulesEditor }) {
  const t = useT()
  const fmt = useFormat()
  const { rules, apply } = editor
  const all = rules.coreTimeByWeekday

  return (
    <div className={styles.coreDays}>
      {all.map((windows, day) => {
        const dayName = fmt.weekdayLong(day)
        const add = addCoreWindow(all, day)
        const next = nextCoreWindow(windows)
        return (
          <div key={day} className={styles.coreDay} role="group" aria-label={dayName}>
            <span className={styles.coreWeekday} aria-hidden>
              {fmt.weekdayShort(day)}
            </span>
            <div className={styles.coreWindows}>
              {windows.length === 0 && (
                <span className={shared.subtle}>{t('settings.timeRules.coreNone')}</span>
              )}
              {windows.map((w, i) => {
                const label = { day: dayName, window: formatClockRanges([w]) }
                return (
                  <span key={i} className={styles.coreWindow}>
                    <ClockInput
                      explainRefusal
                      size="sm"
                      className={shared.clock}
                      value={w.start}
                      allowEmpty={false}
                      aria-label={t('settings.timeRules.coreFrom', label)}
                      onCommit={(v) =>
                        v !== null &&
                        apply({ coreTimeByWeekday: setCoreWindow(all, day, i, { start: v }) })
                      }
                    />
                    <span aria-hidden>–</span>
                    <ClockInput
                      explainRefusal
                      size="sm"
                      className={shared.clock}
                      value={w.end}
                      allowEmpty={false}
                      aria-label={t('settings.timeRules.coreTo', label)}
                      onCommit={(v) =>
                        v !== null &&
                        apply({ coreTimeByWeekday: setCoreWindow(all, day, i, { end: v }) })
                      }
                    />
                    <IconButton
                      icon={X}
                      size="sm"
                      label={t('settings.timeRules.coreRemove', label)}
                      onClick={() => apply({ coreTimeByWeekday: removeCoreWindow(all, day, i) })}
                    />
                  </span>
                )
              })}
              <IconButton
                icon={Plus}
                size="sm"
                label={
                  next
                    ? t('settings.timeRules.coreAdd', {
                        day: dayName,
                        window: formatClockRanges([next])
                      })
                    : t('settings.timeRules.coreFull', { day: dayName })
                }
                disabled={add === null}
                onClick={() => add && apply({ coreTimeByWeekday: add })}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
