/**
 * The compact view of many SAP bookings files (old years: one file per
 * calendar week): one row per period - several files of one period are one
 * row - in date order, each expandable to the full block of that period
 * (period choice, receivers, spread table). Under the list: how many
 * periods have no working times yet, and the periods with more on projects
 * than worked (they are taken over anyway).
 */
import { useState } from 'react'
import type { SapBookingsPlan } from '@shared/importers'
import { useFormat, useT } from '@renderer/i18n'
import { noWorkedCount, overPeriods, periodOrder } from '../logic/sapBookingsMany'
import type { SapBookingsFile as FileInput } from '../state/sapBookingsUi'
import { SapBookingsPeriodRow, usePeriodName } from './SapBookingsPeriodRow'

export { usePeriodName }
import styles from './SapBookingsList.module.css'

interface Props {
  plan: SapBookingsPlan
  inputs: readonly FileInput[]
  fileLabel: (file: string) => string
}

/** A period's row key: its first file's id (stable while choosing its period or removing files). */
const rowKey = (inputs: readonly FileInput[], index: number) => `f${inputs[index]?.id ?? index}`

export function SapBookingsPeriodList({ plan, inputs, fileLabel }: Props) {
  const t = useT()
  const fmt = useFormat()
  const periodName = usePeriodName()
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const toggle = (key: string) => {
    const next = new Set(open)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setOpen(next)
  }
  const over = overPeriods(plan)
  const noWorked = noWorkedCount(plan)

  return (
    <>
      <div className={styles.card}>
        <table className={styles.table} aria-label={t('sapBookingsMany.tableLabel')}>
          <thead>
            <tr>
              <th scope="col" className={styles.chevronCol} />
              <th scope="col">{t('sapBookingsMany.columns.period')}</th>
              <th scope="col">{t('sapBookingsMany.columns.document')}</th>
              <th scope="col" className={styles.num}>
                {t('sapBookingsMany.columns.lines')}
              </th>
              <th scope="col" className={styles.num}>
                {t('sapBookingsMany.columns.hours')}
              </th>
              <th scope="col">{t('sapBookingsMany.columns.projects')}</th>
              <th scope="col" className={styles.num}>
                {t('sapBookingsMany.columns.worked')}
              </th>
              <th scope="col">{t('sapBookingsMany.columns.state')}</th>
              <th scope="col" className={styles.removeCol}>
                <span className="sr-only">{t('sapBookingsMany.removeColumn')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {periodOrder(plan.files).map((file) => {
              const key = rowKey(inputs, file.sources[0].index)
              return (
                <SapBookingsPeriodRow
                  key={key}
                  file={file}
                  inputs={inputs}
                  expanded={open.has(key)}
                  onToggle={() => toggle(key)}
                  fileLabel={fileLabel}
                />
              )
            })}
          </tbody>
        </table>
      </div>
      {noWorked > 0 && (
        <p className={styles.note}>
          {noWorked === 1
            ? t('sapBookingsMany.noWorked')
            : t('sapBookingsMany.noWorkedCount', { count: noWorked })}
        </p>
      )}
      {over.length > 0 && (
        <p className={styles.overNote}>
          {t('sapBookingsMany.overList', {
            periods: over
              .map(({ file, hc }) =>
                t('sapBookingsMany.overItem', {
                  period: periodName(file.period),
                  hours: fmt.hours(hc, { trimZeros: true })
                })
              )
              .join(', ')
          })}
        </p>
      )}
    </>
  )
}
