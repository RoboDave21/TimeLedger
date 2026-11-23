/**
 * "Booked for": month + year or calendar week + year, always asked. Prefilled
 * from the file name or the booking text with "please check"; empty (and
 * nothing can be taken over) when nothing was recognised.
 */
import { isValidPeriod, periodSegments, type SapPeriod } from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { NumberInput, SegmentedControl, Select } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { switchPeriodKind, yearOptions } from '../logic/sapBookingsModel'
import { updateSapBookingsFile, type SapBookingsFile } from '../state/sapBookingsUi'
import styles from './SapBookings.module.css'

interface Props {
  index: number
  input: SapBookingsFile
  overlapsWith?: string
  fileLabel: (file: string) => string
}

export function SapBookingsPeriod({ index, input, overlapsWith, fileLabel }: Props) {
  const t = useT()
  const fmt = useFormat()
  const thisYear = Number(useAppStore((s) => s.today).slice(0, 4))
  const { period, parsed } = input
  // While no period is chosen yet, kind and year are a draft of the file.
  const kind = period?.kind ?? input.draft?.kind ?? 'month'
  const year = period?.year ?? input.draft?.year ?? thisYear
  const set = (next: SapPeriod | null) =>
    updateSapBookingsFile(index, { period: next && isValidPeriod(next) ? next : null })

  const source = !period
    ? t('sapBookings.notRecognised')
    : parsed.guess?.source === 'fileName'
      ? t('sapBookings.fromFileName')
      : parsed.guess
        ? t('sapBookings.fromText')
        : undefined
  const split = period?.kind === 'week' && periodSegments(period).length > 1

  return (
    <SummaryRow
      label={t('sapBookings.rows.period')}
      detail={
        overlapsWith !== undefined
          ? undefined
          : split
            ? t('sapBookings.weekSplit')
            : t('sapBookings.weekHint')
      }
    >
      <div className={styles.controls}>
        <SegmentedControl
          size="sm"
          aria-label={t('sapBookings.periodKindLabel')}
          value={kind}
          onChange={(k) =>
            period
              ? set(switchPeriodKind(period, k))
              : updateSapBookingsFile(index, { draft: { kind: k, year } })
          }
          options={[
            { value: 'month', label: t('sapBookings.periodKinds.month') },
            { value: 'week', label: t('sapBookings.periodKinds.week') }
          ]}
        />
        {kind === 'month' ? (
          <Select
            size="sm"
            className={styles.monthSelect}
            aria-label={t('sapBookings.monthLabel')}
            value={period?.kind === 'month' ? String(period.month) : ''}
            onChange={(v) => set(v === '' ? null : { kind: 'month', year, month: Number(v) })}
            options={[
              ...(period ? [] : [{ value: '', label: t('sapBookings.chooseMonth') }]),
              ...Array.from({ length: 12 }, (_, i) => ({
                value: String(i + 1),
                label: fmt.monthName(i + 1)
              }))
            ]}
          />
        ) : (
          <NumberInput
            size="sm"
            className={styles.weekInput}
            aria-label={t('sapBookings.weekLabel')}
            value={period?.kind === 'week' ? period.week : null}
            min={1}
            max={53}
            allowEmpty
            onCommit={(week) => set(week === null ? null : { kind: 'week', year, week })}
          />
        )}
        <Select
          size="sm"
          className={styles.yearSelect}
          aria-label={t('sapBookings.yearLabel')}
          value={String(year)}
          onChange={(v) => {
            const y = Number(v)
            if (period) set({ ...period, year: y })
            else updateSapBookingsFile(index, { draft: { kind, year: y } })
          }}
          options={yearOptions(thisYear, period?.year).map((y) => ({
            value: String(y),
            label: String(y)
          }))}
        />
        {source && <span className={styles.muted}>{source}</span>}
      </div>
      {overlapsWith !== undefined && (
        <p className={styles.danger}>
          {t('sapBookings.overlaps', { file: fileLabel(overlapsWith) })}
        </p>
      )}
    </SummaryRow>
  )
}
