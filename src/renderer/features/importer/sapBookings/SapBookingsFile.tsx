/**
 * One read SAP bookings file in the preview: its name and size, "Booked
 * for" (period), receivers without a project, the hours already entered in
 * the period (replace / keep), notes (corrections, unread lines, another
 * personnel number), then how the hours go into the weeks.
 */
import type { SapFilePlan, SapPeriod } from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, SegmentedControl } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { updateSapBookingsFile, type SapBookingsFile as FileInput } from '../state/sapBookingsUi'
import { SapBookingsPeriod } from './SapBookingsPeriod'
import { SapBookingsTable } from './SapBookingsTable'
import { SapBookingsUnknown } from './SapBookingsUnknown'
import excel from '../excel/Excel.module.css'
import styles from './SapBookings.module.css'

interface Props {
  index: number
  file: SapFilePlan
  input: FileInput
  fileLabel: (file: string) => string
}

export function SapBookingsFile({ index, file, input, fileLabel }: Props) {
  const t = useT()
  const fmt = useFormat()
  const own = useAppStore((s) => s.data.settings.profile.personnelNo.replace(/^0+(?=\d)/, ''))
  const { parsed } = input
  const count = parsed.lines.length
  const otherPersonnel = parsed.personnelNos.filter((n) => own !== '' && n !== own)
  const notes = [
    ...file.notEntered.map((n) =>
      t('sapBookings.notEntered', { receiver: n.receiver, hours: fmt.hours(n.hc) })
    ),
    ...(file.correctionLines === 1
      ? [t('sapBookings.correctionsOne')]
      : file.correctionLines > 1
        ? [t('sapBookings.corrections', { count: file.correctionLines })]
        : []),
    ...(parsed.unread.length > 0
      ? [t('sapBookings.unread', { lines: parsed.unread.map((u) => u.line).join(', ') })]
      : []),
    ...(otherPersonnel.length > 0
      ? [t('sapBookings.personnel', { numbers: parsed.personnelNos.join(', '), own })]
      : [])
  ]

  return (
    <section className={styles.file} aria-label={fileLabel(file.file)}>
      <div className={styles.fileHead}>
        <h2 className={styles.fileName}>{fileLabel(file.file)}</h2>
        <span className={styles.muted}>
          {count === 1
            ? t('sapBookings.fileSummaryOne', { hours: fmt.hours(parsed.totalHc) })
            : t('sapBookings.fileSummary', { count, hours: fmt.hours(parsed.totalHc) })}
        </span>
      </div>
      {count === 0 && <Banner tone="warning">{t('sapBookings.nothingRecognised')}</Banner>}
      <dl className={excel.summary}>
        <SapBookingsPeriod
          index={index}
          input={input}
          overlapsWith={file.overlapsWith}
          fileLabel={fileLabel}
        />
        {file.unknown.length > 0 && (
          <SummaryRow label={t('sapBookings.rows.unknown')}>
            <SapBookingsUnknown unknown={file.unknown} />
          </SummaryRow>
        )}
        {file.period && <ExistingRow index={index} file={file} period={file.period} />}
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
      <SapBookingsTable
        file={file}
        label={t('sapBookings.tableLabel', { file: fileLabel(file.file) })}
      />
    </section>
  )
}

function ExistingRow({
  index,
  file,
  period
}: {
  index: number
  file: SapFilePlan
  period: SapPeriod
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
        file.mode === 'replace'
          ? t('sapBookings.removed', { hours: fmt.hours(file.existingHc, { unit: true }) })
          : t('sapBookings.kept')
      }
      extra={
        <SegmentedControl
          size="sm"
          aria-label={t('sapBookings.modeLabel')}
          value={file.mode}
          onChange={(mode) => updateSapBookingsFile(index, { mode })}
          options={[
            { value: 'replace', label: t('sapBookings.modes.replace') },
            { value: 'keep', label: t('sapBookings.modes.keep') }
          ]}
        />
      }
    >
      {sentence('sapBookings.existingValue')}
    </SummaryRow>
  )
}
