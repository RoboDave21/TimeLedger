/**
 * Preview of the read SAP bookings files. One file: its block (period,
 * receivers without a project, hours already entered, the spread over the
 * weeks). More files: first the choices for all files (unknown receivers,
 * replace / keep), then one block per period for up to three periods, or
 * the compact list (one row per period, expandable) for more - old years
 * come as one file per calendar week. Files of the same period add up.
 * With several files each period's row or block ends with a trash button
 * that takes its file(s) out of this import.
 * Then the lines that are no booking lines (per file), "Only learn the
 * spellings" when the files show receivers in another spelling (AG / MAG),
 * "Mark as booked in SAP" and one button that takes everything over.
 * Planned on the current data, exactly like the take-over does
 * (@shared/importers).
 */
import { useMemo } from 'react'
import {
  planSapBookings,
  sapBookingsImportProblems,
  type SapBookingsInput
} from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Checkbox } from '@renderer/ui'
import { showCompactList } from '../logic/sapBookingsMany'
import { ImportProblems } from '../parts/ImportProblems'
import { setSapMarkBooked, type SapBookingsState } from '../state/sapBookingsUi'
import { useSapBookingsCommands } from '../useSapBookingsCommands'
import { SapBookingsChoices } from './SapBookingsChoices'
import { SapBookingsFile } from './SapBookingsFile'
import { SapBookingsPeriodList } from './SapBookingsPeriodList'
import { SapLearnSpellings } from './SapLearnSpellings'
import excel from '../excel/Excel.module.css'
import styles from './SapBookings.module.css'

type Ready = Extract<SapBookingsState, { status: 'ready' }>

export function SapBookingsPreview({ state }: { state: Ready }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapBookingsCommands()
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const input: SapBookingsInput = useMemo(
    () => ({ files: state.files, unknown: state.unknown }),
    [state.files, state.unknown]
  )
  const plan = useMemo(() => planSapBookings(data, input, today), [data, input, today])
  const fileLabel = (file: string) => file || t('sapBookings.pasted')
  const several = state.files.length > 1
  const problems = useMemo(() => sapBookingsImportProblems(state.files, plan), [state.files, plan])

  return (
    <section className={excel.flow} aria-label={t('sapBookings.title')}>
      <header className={styles.actionsRow}>
        <Button variant="ghost" size="sm" onClick={() => void commands.addFiles()}>
          {t('importProblems.files.add')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void commands.pickFiles()}>
          {t('sapBookings.chooseOther')}
        </Button>
        <Button variant="ghost" size="sm" onClick={commands.cancel}>
          {t('sapBookings.cancel')}
        </Button>
      </header>
      {several && <SapBookingsChoices plan={plan} files={state.files} />}
      {showCompactList(plan) ? (
        <SapBookingsPeriodList plan={plan} inputs={state.files} fileLabel={fileLabel} />
      ) : (
        plan.files.map((file) => (
          <SapBookingsFile
            key={file.sources[0].index}
            file={file}
            inputs={state.files}
            showMode={!several}
            removable={several}
            fileLabel={fileLabel}
          />
        ))
      )}
      <ImportProblems problems={problems} files={state.files.map((f) => f.parsed.file)} />
      <SapLearnSpellings plan={plan} input={input} />
      <div className={excel.footer}>
        <Checkbox
          checked={state.markBooked}
          onChange={setSapMarkBooked}
          label={
            <>
              {t('sapBookings.markBooked')}{' '}
              <span className={excel.muted}>{t('sapBookings.markBookedHint')}</span>
            </>
          }
        />
        <span className={styles.spacer} />
        <Button
          variant="primary"
          disabled={!plan.ready}
          onClick={() => commands.apply(input, state.markBooked)}
        >
          {plan.importedHc > 0
            ? t('sapBookings.apply', { hours: fmt.hours(plan.importedHc) })
            : t('sapBookings.applyNothing')}
        </Button>
      </div>
    </section>
  )
}
