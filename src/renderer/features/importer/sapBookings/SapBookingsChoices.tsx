/**
 * The choices for all files of an import with more than one file, above the
 * periods: how many files, periods and hours; what happens with every
 * receiver TimeLedger does not know (default: create it with its number
 * only - named later in Projects - or skip all; single receivers can still
 * be chosen in a period's details); and "Replace with SAP" / "Keep" for the
 * hours already entered, in every period.
 */
import type { SapBookingsPlan, SapUnknownChoice } from '@shared/importers'
import { useFormat, useT } from '@renderer/i18n'
import { SegmentedControl } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { allUnknown, existingSummary, unknownChoiceOfAll } from '../logic/sapBookingsMany'
import { setSapModeAll, setSapUnknownChoices, type SapBookingsFile } from '../state/sapBookingsUi'
import excel from '../excel/Excel.module.css'
import styles from './SapBookings.module.css'

interface Props {
  plan: SapBookingsPlan
  files: readonly SapBookingsFile[]
}

export function SapBookingsChoices({ plan, files }: Props) {
  const t = useT()
  const fmt = useFormat()
  const unknown = allUnknown(plan)
  const unknownHc = unknown.reduce((s, u) => s + u.hc, 0)
  const choice = unknownChoiceOfAll(unknown)
  const existing = existingSummary(plan)
  const mode = files[0]?.mode ?? 'replace'
  // A copy of another file (same document) or a conflicting one adds nothing (documents.ts).
  const repeated = new Set(plan.documents.map((d) => d.index))
  const sapHc = files.reduce((s, f, i) => (repeated.has(i) ? s : s + f.parsed.totalHc), 0)
  const setAll = (create: boolean) => {
    const next: Record<string, SapUnknownChoice> = {}
    for (const u of unknown) next[u.key] = { ...u.choice, create }
    setSapUnknownChoices(next)
  }

  return (
    <section className={styles.choices} aria-label={t('sapBookingsMany.choicesLabel')}>
      <p className={styles.choicesHead}>
        <strong>{t('sapBookingsMany.choicesLabel')}</strong>{' '}
        <span className={styles.muted}>
          {t('sapBookingsMany.summary', {
            files: files.length,
            periods: plan.files.length,
            hours: fmt.hours(sapHc)
          })}
        </span>
      </p>
      <dl className={excel.summary}>
        <SummaryRow
          label={t('sapBookings.rows.unknown')}
          detail={
            unknown.length === 0
              ? undefined
              : choice === 'mixed'
                ? t('sapBookingsMany.unknownMixed')
                : choice === 'create'
                  ? t('sapBookingsMany.unknownCreateHint')
                  : t('sapBookings.unknownSkipped', { hours: fmt.hours(unknownHc) })
          }
          extra={
            unknown.length > 0 && (
              <SegmentedControl<'create' | 'skip'>
                size="sm"
                aria-label={t('sapBookingsMany.unknownChoiceLabel')}
                value={choice === 'skip' ? 'skip' : 'create'}
                onChange={(v) => setAll(v === 'create')}
                options={[
                  { value: 'create', label: t('sapBookingsMany.unknownAll.create') },
                  { value: 'skip', label: t('sapBookingsMany.unknownAll.skip') }
                ]}
              />
            )
          }
        >
          {unknown.length === 0
            ? t('sapBookingsMany.unknownNone')
            : unknown.length === 1
              ? t('sapBookingsMany.unknownCountOne', { hours: fmt.hours(unknownHc) })
              : t('sapBookingsMany.unknownCount', {
                  count: unknown.length,
                  hours: fmt.hours(unknownHc)
                })}
        </SummaryRow>
        <SummaryRow
          label={t('sapBookings.rows.existing')}
          detail={
            existing.periods === 0
              ? undefined
              : mode === 'replace'
                ? t('sapBookings.removed', { hours: fmt.hours(existing.hc, { unit: true }) })
                : t('sapBookings.kept')
          }
          extra={
            existing.periods > 0 && (
              <SegmentedControl
                size="sm"
                aria-label={t('sapBookingsMany.modeLabel')}
                value={mode}
                onChange={setSapModeAll}
                options={[
                  { value: 'replace', label: t('sapBookings.modes.replace') },
                  { value: 'keep', label: t('sapBookings.modes.keep') }
                ]}
              />
            )
          }
        >
          {existing.periods === 0
            ? t('sapBookingsMany.existingNone')
            : existing.periods === 1
              ? t('sapBookingsMany.existingCountOne', { hours: fmt.hours(existing.hc) })
              : t('sapBookingsMany.existingCount', {
                  count: existing.periods,
                  hours: fmt.hours(existing.hc)
                })}
        </SummaryRow>
      </dl>
    </section>
  )
}
