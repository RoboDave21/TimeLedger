/**
 * How a file's hours go into the weeks: one row per project / sub-position
 * (with its receiver and what happens to the project), one column per week
 * part of the period, the SAP total set apart; with "Keep" the hours already
 * entered as quiet rows; then On projects / Worked / Rest. A week part with
 * more on projects than worked gets the strong red badge and a sentence why
 * (not while the period has no worked hours at all: spread by target).
 */
import { CircleAlert } from 'lucide-react'
import type { SapFilePlan } from '@shared/importers'
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, Tooltip } from '@renderer/ui'
import { overParts, overReason } from '../logic/sapBookingsModel'
import { SapExistingRows, SapTargetRows } from './SapBookingsRows'
import styles from './SapBookingsTable.module.css'

export function SapBookingsTable({ file, label }: { file: SapFilePlan; label: string }) {
  const t = useT()
  const fmt = useFormat()
  if (!file.period) {
    return (
      <div className={styles.card}>
        <p className={styles.empty}>{t('sapBookings.noPeriodYet')}</p>
      </div>
    )
  }
  const keep = file.mode === 'keep'
  const sum = (list: Hc[]) => list.reduce((s, v) => s + v, 0)
  const onProjects = sum(file.onProjectsHc)
  const worked = sum(file.istHc)
  const rest = file.onProjectsHc.map((hc, i) => Math.max(0, file.istHc[i] - hc))
  // Without worked hours everything would be "over": the hint above says why instead.
  const showOver = file.basis === 'worked'
  const reason = showOver ? overReason(file) : null
  // A week split by the month end has two parts: name it once.
  const weeks = [
    ...new Set(
      overParts(file).map((i) => t('sapBookings.columns.week', { week: file.segments[i].isoWeek }))
    )
  ].join(', ')

  return (
    <>
      <div className={styles.card}>
        <div className={styles.head}>
          <h3 className={styles.title}>{t('sapBookings.tableTitle')}</h3>
          <span className={styles.hint}>{t(`sapBookings.tableHint.${file.basis}`)}</span>
        </div>
        <div className={styles.scroll}>
          <table className={styles.table} aria-label={label}>
            <thead>
              <tr>
                <th scope="col">{t('sapBookings.columns.project')}</th>
                {file.segments.map((s) => (
                  <th key={s.range.from} scope="col" className={styles.num}>
                    {t('sapBookings.columns.week', { week: s.isoWeek })}
                    <div className={styles.dates}>
                      {fmt.dateRange(s.range.from, s.range.to, { year: false })}
                    </div>
                  </th>
                ))}
                <th scope="col" className={`${styles.num} ${styles.sap}`}>
                  {t('sapBookings.columns.sap')}
                </th>
              </tr>
            </thead>
            <tbody>
              <SapTargetRows rows={file.rows} />
              {keep && <SapExistingRows rows={file.existing} />}
              <tr className={`${styles.sum} ${styles.sumFirst}`}>
                <td className={styles.sumLabel}>{t('sapBookings.sums.onProjects')}</td>
                {file.onProjectsHc.map((hc, i) => (
                  <td key={i} className={styles.num}>
                    <span className={styles.overCell}>
                      <HoursValue hc={hc} />
                      {showOver && file.overHc[i] > 0 && <OverBadge hc={file.overHc[i]} />}
                    </span>
                  </td>
                ))}
                <td className={`${styles.num} ${styles.sap} ${styles.total}`}>
                  <HoursValue hc={onProjects} />
                </td>
              </tr>
              <tr className={styles.sum}>
                <td className={styles.sumLabel}>{t('sapBookings.sums.worked')}</td>
                {file.istHc.map((hc, i) => (
                  <td key={i} className={styles.num}>
                    <HoursValue hc={hc} />
                  </td>
                ))}
                <td className={`${styles.num} ${styles.sap}`}>
                  <HoursValue hc={worked} />
                </td>
              </tr>
              <tr className={`${styles.sum} ${styles.rest}`}>
                <td className={styles.sumLabel}>{t('sapBookings.sums.rest')}</td>
                {rest.map((hc, i) => (
                  <td key={i} className={styles.num}>
                    <HoursValue hc={hc} zeroText="–" />
                  </td>
                ))}
                <td className={`${styles.num} ${styles.sap}`}>
                  <HoursValue hc={sum(rest)} zeroText="–" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      {reason && (
        <p className={styles.why}>
          {reason === 'keep'
            ? t('sapBookings.overWhyKeep', { weeks })
            : t('sapBookings.overWhySap', { weeks })}
        </p>
      )}
    </>
  )
}

/** The filled red badge of the Timesheet: more on projects than worked. */
export function OverBadge({ hc }: { hc: Hc }) {
  const t = useT()
  const fmt = useFormat()
  const text = t('sapBookings.over', { hours: fmt.hours(hc, { trimZeros: true }) })
  return (
    <Tooltip content={t('sapBookings.overTip')} describe={false}>
      <span role="img" aria-label={`${text}: ${t('sapBookings.overTip')}`}>
        <Badge tone="danger" solid icon={CircleAlert}>
          {text}
        </Badge>
      </span>
    </Tooltip>
  )
}
