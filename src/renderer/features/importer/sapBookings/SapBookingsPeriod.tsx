/**
 * "Booked for": month + year or calendar week + year, always asked. Prefilled
 * from the file name or the booking text with "please check"; empty (and
 * nothing can be taken over) when nothing was recognised. When the file name
 * named another week than the booking texts, a line says the texts won.
 * A calendar week across two months says how much goes to which month.
 * Changes apply to every file of the period.
 */
import { isValidPeriod, periodKey, periodSegments, type SapPeriod } from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { NumberInput, SegmentedControl, Select } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { switchPeriodKind, yearOptions } from '../logic/sapBookingsModel'
import { updateSapBookingsFiles, type SapBookingsFile } from '../state/sapBookingsUi'
import styles from './SapBookings.module.css'

interface Props {
  /** The places of the period's files (they share the period). */
  indices: readonly number[]
  /** The first of them. */
  input: SapBookingsFile
  overlapsWith?: string
  /** A calendar week across two months: how much goes to which month (else null). */
  monthSplit?: string | null
  /** A month whose edge days belong to a week of this import: one line per week. */
  edgeLines?: readonly string[]
  fileLabel: (file: string) => string
}

export function SapBookingsPeriod(props: Props) {
  const { indices, input, overlapsWith, monthSplit, edgeLines = [], fileLabel } = props
  const t = useT()
  const fmt = useFormat()
  const thisYear = Number(useAppStore((s) => s.today).slice(0, 4))
  const { period, parsed } = input
  // While no period is chosen yet, kind and year are a draft of the file.
  const kind = period?.kind ?? input.draft?.kind ?? 'month'
  const year = period?.year ?? input.draft?.year ?? thisYear
  const set = (next: SapPeriod | null) =>
    updateSapBookingsFiles(indices, { period: next && isValidPeriod(next) ? next : null })

  const source = !period
    ? t('sapBookings.notRecognised')
    : parsed.guess?.source === 'fileName'
      ? t('sapBookings.fromFileName')
      : parsed.guess
        ? t('sapBookings.fromText')
        : undefined
  const split = period?.kind === 'week' && periodSegments(period).length > 1
  const nameSaid = parsed.guess?.nameSaid
  const textsWon =
    nameSaid?.kind === 'week' &&
    period !== null &&
    parsed.guess !== null &&
    periodKey(period) === periodKey(parsed.guess.period)

  return (
    <SummaryRow
      label={t('sapBookings.rows.period')}
      detail={
        overlapsWith !== undefined ? undefined : split ? (
          <>
            {t('sapBookings.weekSplit')}
            {monthSplit && <span className={styles.monthSplit}>{monthSplit}</span>}
          </>
        ) : (
          t('sapBookings.weekHint')
        )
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
              : updateSapBookingsFiles(indices, { draft: { kind: k, year } })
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
            else updateSapBookingsFiles(indices, { draft: { kind, year: y } })
          }}
          options={yearOptions(thisYear, period?.year).map((y) => ({
            value: String(y),
            label: String(y)
          }))}
        />
        {source && <span className={styles.muted}>{source}</span>}
      </div>
      {textsWon && nameSaid?.kind === 'week' && (
        <p className={styles.muted}>{t('sapBookingsMany.nameSaid', { week: nameSaid.week })}</p>
      )}
      {edgeLines.map((line) => (
        <p key={line} className={styles.muted}>
          {line}
        </p>
      ))}
      {overlapsWith !== undefined && (
        <p className={styles.danger}>
          {t('sapBookings.overlaps', { file: fileLabel(overlapsWith) })}
        </p>
      )}
    </SummaryRow>
  )
}
