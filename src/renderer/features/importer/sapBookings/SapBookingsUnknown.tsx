/**
 * Receivers TimeLedger has no project for: per project number "Create
 * project" (with a name field; execution projects get the default
 * sub-positions + the endings booked) or "Skip" (then its hours do not go
 * into TimeLedger - said next to it). The choice holds for all files.
 */
import type { SapUnknownProject } from '@shared/importers'
import { useFormat, useT } from '@renderer/i18n'
import { SegmentedControl, TextInput } from '@renderer/ui'
import { setSapUnknownChoice } from '../state/sapBookingsUi'
import styles from './SapBookings.module.css'

export function SapBookingsUnknown({ unknown }: { unknown: SapUnknownProject[] }) {
  const t = useT()
  const fmt = useFormat()
  return (
    <ul className={styles.unknownList}>
      {unknown.map((u) => {
        const receivers = u.receivers.join(', ')
        const names = u.subPositionNames.join(', ')
        return (
          <li key={u.key} className={styles.unknownItem}>
            <code className={styles.code}>{receivers}</code>
            <span className={styles.unknownHours}>{fmt.hours(u.hc, { unit: true })}</span>
            <SegmentedControl
              size="sm"
              aria-label={t('sapBookings.unknownChoiceLabel', { receiver: receivers })}
              value={u.choice.create ? 'create' : 'skip'}
              onChange={(v) => setSapUnknownChoice(u.key, { ...u.choice, create: v === 'create' })}
              options={[
                { value: 'create', label: t('sapBookings.unknownCreate') },
                { value: 'skip', label: t('sapBookings.unknownSkip') }
              ]}
            />
            {u.choice.create ? (
              <>
                <TextInput
                  size="sm"
                  className={styles.unknownExtra}
                  aria-label={t('sapBookings.unknownNameLabel')}
                  placeholder={t('sapBookings.unknownNamePlaceholder', { code: u.code })}
                  value={u.choice.name}
                  onChange={(e) =>
                    setSapUnknownChoice(u.key, { ...u.choice, name: e.target.value })
                  }
                />
                <span className={`${styles.muted} ${styles.unknownExtra}`}>
                  {u.withSubPositions &&
                    (u.subPositionNames.length === 1
                      ? t('sapBookings.unknownWithSub', { names })
                      : t('sapBookings.unknownWithSubs', { names }))}
                </span>
              </>
            ) : (
              <span className={`${styles.muted} ${styles.unknownSkipped}`}>
                {t('sapBookings.unknownSkipped', { hours: fmt.hours(u.hc) })}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
