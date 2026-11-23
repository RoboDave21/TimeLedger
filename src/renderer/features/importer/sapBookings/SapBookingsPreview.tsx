/**
 * Preview of the read SAP bookings files: one block per file (period, receivers
 * without a project, hours already entered, the spread over the weeks), then
 * "Mark as booked in SAP" and one button that takes everything over. Planned
 * on the current data, exactly like the take-over does (@shared/importers).
 */
import { useMemo } from 'react'
import { planSapBookings, type SapBookingsInput } from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Checkbox } from '@renderer/ui'
import { setSapMarkBooked, type SapBookingsState } from '../state/sapBookingsUi'
import { useSapBookingsCommands } from '../useSapBookingsCommands'
import { SapBookingsFile } from './SapBookingsFile'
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

  return (
    <section className={excel.flow} aria-label={t('sapBookings.title')}>
      <header className={styles.actionsRow}>
        <Button variant="ghost" size="sm" onClick={() => void commands.pickFiles()}>
          {t('sapBookings.chooseOther')}
        </Button>
        <Button variant="ghost" size="sm" onClick={commands.cancel}>
          {t('sapBookings.cancel')}
        </Button>
      </header>
      {plan.files.map((file, i) => (
        <SapBookingsFile
          key={i}
          index={i}
          file={file}
          input={state.files[i]}
          fileLabel={fileLabel}
        />
      ))}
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
