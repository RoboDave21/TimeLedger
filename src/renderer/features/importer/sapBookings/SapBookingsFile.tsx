/**
 * One period of the SAP bookings preview - one file, or several files for
 * the same period that add up: the file name(s) and size, "Booked for"
 * (period), receivers without a project, the hours already entered in the
 * period (replace / keep; here only when a single file is read - with more,
 * the choice is above for all), notes (corrections, another personnel
 * number, no worked hours yet; lines that are no booking lines are in the
 * problem list below the periods), then how the hours go into the
 * weeks. With several periods the head ends with the trash button that
 * takes the period's file(s) out of this import. Also the expanded detail
 * of a row of the many-files list.
 */
import type { SapFilePlan, SapPeriod } from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, SegmentedControl } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { setSapModeAll, type SapBookingsFile as FileInput } from '../state/sapBookingsUi'
import { SapBookingsPeriod } from './SapBookingsPeriod'
import { SapBookingsRemove } from './SapBookingsRemove'
import { SapBookingsTable } from './SapBookingsTable'
import { SapBookingsUnknown } from './SapBookingsUnknown'
import { useMonthSplitText } from './useMonthSplit'
import { useEdgeText } from './useEdgeText'
import excel from '../excel/Excel.module.css'
import styles from './SapBookings.module.css'

interface Props {
  file: SapFilePlan
  /** All read files (the period's are `file.sources`). */
  inputs: readonly FileInput[]
  /** Show "Replace with SAP / Keep" here (only one file is read). */
  showMode: boolean
  /** Inside a row of the many-files list: no heading of its own. */
  nested?: boolean
  /** The trash button in the head (more than one file is read). */
  removable?: boolean
  fileLabel: (file: string) => string
}

export function SapBookingsFile({ file, inputs, showMode, nested, removable, fileLabel }: Props) {
  const t = useT()
  const fmt = useFormat()
  const monthSplitText = useMonthSplitText()
  const edgeText = useEdgeText()
  const own = useAppStore((s) => s.data.settings.profile.personnelNo.replace(/^0+(?=\d)/, ''))
  // What counts: no copy of another file, no conflicting document (`documentIssues`).
  const counted = file.sources.filter((s) => !s.copyOf && !s.conflictWith)
  const members = counted.map((s) => inputs[s.index])
  const withLines = members.filter((m) => m.parsed.lines.length > 0)
  const count = members.reduce((n, m) => n + m.parsed.lines.length, 0)
  const totalHc = members.reduce((n, m) => n + m.parsed.totalHc, 0)
  const personnelNos = [...new Set(members.flatMap((m) => m.parsed.personnelNos))]
  const otherPersonnel = personnelNos.filter((n) => own !== '' && n !== own)
  const documents = [...new Set(counted.flatMap((s) => (s.documentNo ? [s.documentNo] : [])))]
  const known = file.sources.filter((s) => s.known)
  const notes = [
    ...file.sources.flatMap((s) =>
      s.copyOf ? [t('sapBookings.copyOf', { file: fileLabel(s.file), other: s.copyOf })] : []
    ),
    ...(known.length > 0 && !file.skipped
      ? [t('sapBookings.knownKept', { files: known.map((s) => fileLabel(s.file)).join(', ') })]
      : []),
    ...(file.skipped
      ? [t('sapBookings.earlierKeep')]
      : file.earlierImports.length > 0
        ? [t('sapBookings.earlierReplace')]
        : []),
    ...(file.period && file.basis !== 'worked' ? [t('sapBookingsMany.noWorked')] : []),
    ...(withLines.length > 1 ? [t('sapBookingsMany.twoFiles', { count: withLines.length })] : []),
    ...(documents.length > 0
      ? [t('sapBookingsMany.documents', { numbers: documents.join(', ') })]
      : []),
    ...file.notEntered.map((n) =>
      t('sapBookings.notEntered', { receiver: n.receiver, hours: fmt.hours(n.hc) })
    ),
    ...(file.correctionLines === 1
      ? [t('sapBookings.correctionsOne')]
      : file.correctionLines > 1
        ? [t('sapBookings.corrections', { count: file.correctionLines })]
        : []),
    ...(otherPersonnel.length > 0
      ? [t('sapBookings.personnel', { numbers: personnelNos.join(', '), own })]
      : [])
  ]
  const label = file.sources.map((s) => fileLabel(s.file)).join(', ')

  return (
    <section className={nested ? styles.nested : styles.file} aria-label={label}>
      {!nested && (
        <div className={styles.fileHead}>
          <h2 className={styles.fileName}>{label}</h2>
          <span className={styles.muted}>
            {count === 1
              ? t('sapBookings.fileSummaryOne', { hours: fmt.hours(totalHc) })
              : t('sapBookings.fileSummary', { count, hours: fmt.hours(totalHc) })}
          </span>
          {removable && (
            <span className={styles.fileRemove}>
              <SapBookingsRemove file={file} inputs={inputs} fileLabel={fileLabel} />
            </span>
          )}
        </div>
      )}
      {nested && <p className={styles.muted}>{t('sapBookingsMany.sources', { files: label })}</p>}
      {count === 0 && file.noBookingLines && (
        <Banner tone="warning">{t('sapBookings.nothingRecognised')}</Banner>
      )}
      {file.sources.map(
        (s) =>
          s.conflictWith && (
            <Banner key={s.index} tone="danger">
              {t('sapBookings.conflict', {
                file: fileLabel(s.file),
                other: s.conflictWith,
                documentNo: s.documentNo ?? ''
              })}
            </Banner>
          )
      )}
      <dl className={excel.summary}>
        <SapBookingsPeriod
          indices={file.sources.map((s) => s.index)}
          input={members[0]}
          overlapsWith={file.overlapsWith}
          monthSplit={monthSplitText(file)}
          edgeLines={edgeText(file)}
          fileLabel={fileLabel}
        />
        {file.unknown.length > 0 && (
          <SummaryRow label={t('sapBookings.rows.unknown')}>
            <SapBookingsUnknown unknown={file.unknown} />
          </SummaryRow>
        )}
        {file.period && <ExistingRow file={file} period={file.period} showMode={showMode} />}
        {notes.length > 0 && (
          <SummaryRow label={t('sapBookings.rows.notes')}>
            <ul className={styles.notes}>
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </SummaryRow>
        )}
      </dl>
      <SapBookingsTable file={file} label={t('sapBookings.tableLabel', { file: label })} />
    </section>
  )
}

function ExistingRow({
  file,
  period,
  showMode
}: {
  file: SapFilePlan
  period: SapPeriod
  showMode: boolean
}) {
  const t = useT()
  const fmt = useFormat()
  const periodIn =
    period.kind === 'month'
      ? t('sapBookings.periodIn.month', { name: fmt.monthYear(period.year, period.month) })
      : t('sapBookings.periodIn.week', { week: period.week, year: period.year })
  const sentence = (key: 'sapBookings.existingValue' | 'sapBookings.existingNone') => {
    const text = t(key, { periodIn, hours: fmt.hours(file.existingHc, { unit: true }) })
    return text.charAt(0).toUpperCase() + text.slice(1)
  }
  if (file.existingHc === 0)
    return (
      <SummaryRow label={t('sapBookings.rows.existing')}>
        {sentence('sapBookings.existingNone')}
      </SummaryRow>
    )
  return (
    <SummaryRow
      label={t('sapBookings.rows.existing')}
      detail={
        file.idle
          ? t('sapBookings.idleKept')
          : file.mode === 'replace'
            ? t('sapBookings.removed', { hours: fmt.hours(file.existingHc, { unit: true }) })
            : t('sapBookings.kept')
      }
      extra={
        showMode && (
          <SegmentedControl
            size="sm"
            aria-label={t('sapBookings.modeLabel')}
            value={file.mode}
            onChange={setSapModeAll}
            options={[
              { value: 'replace', label: t('sapBookings.modes.replace') },
              { value: 'keep', label: t('sapBookings.modes.keep') }
            ]}
          />
        )
      }
    >
      {sentence('sapBookings.existingValue')}
    </SummaryRow>
  )
}
