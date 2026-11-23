/**
 * The SAP bookings flow (Import > SAP bookings): the entry until files are
 * read, then the preview. After a take-over a note says where the hours are
 * (gone after undo, back after redo). Doc: docs/features/sap-bookings-import.md.
 */
import { goTo } from '@renderer/app/navStore'
import { useAppStore, useHistoryStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { sapImportInEffect } from '../logic/sapBookingsModel'
import { setSapBookingsDone, useSapBookingsUi } from '../state/sapBookingsUi'
import { SapBookingsEntry } from './SapBookingsEntry'
import { SapBookingsPreview } from './SapBookingsPreview'

export function SapBookingsFlow() {
  const state = useSapBookingsUi((s) => s.state)
  if (state.status === 'ready') return <SapBookingsPreview state={state} />
  return (
    <>
      <DoneNote />
      <SapBookingsEntry />
    </>
  )
}

function DoneNote() {
  const t = useT()
  const fmt = useFormat()
  const done = useSapBookingsUi((s) => s.done)
  const current = useAppStore((s) => s.data.weekAllocations)
  const past = useHistoryStore((s) => s.past)
  if (!done || !sapImportInEffect(done.weekAllocations, current, past)) return null
  return (
    <Banner
      tone="success"
      onDismiss={() => setSapBookingsDone(null)}
      action={
        <Button
          size="sm"
          variant="secondary"
          onClick={() => goTo('timesheet', { date: done.firstDate })}
        >
          {t('importer.openTimesheet')}
        </Button>
      }
    >
      {t('sapBookings.doneBanner', { hours: fmt.hours(done.hc) })}
    </Banner>
  )
}
