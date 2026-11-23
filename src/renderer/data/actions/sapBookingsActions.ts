import { applySapBookingsPlan, planSapBookings, type SapBookingsInput } from '@shared/importers'
import type { Hc } from '@shared/types'
import { commit } from '../history'
import { useAppStore } from '../store'

/**
 * Takes over read SAP bookings files as ONE undo step: project changes (new
 * projects and sub-positions, receivers in the SAP spelling, archived ones
 * made active), the hours of each period replaced or kept, SAP's hours as
 * week-level hours, and - when wanted - booking records so the SAP Booking
 * screen shows them as booked. Planned on the current data, exactly like the
 * preview shows it. Returns the hours taken over. Doc:
 * docs/features/sap-bookings-import.md.
 */
export function importSapBookings(input: SapBookingsInput, markBooked: boolean): Hc {
  const { today } = useAppStore.getState()
  let imported = 0
  commit('importSapBookings', (data) => {
    const plan = planSapBookings(data, input, today)
    imported = plan.importedHc
    return applySapBookingsPlan(data, plan, { markBooked, nowIso: localTimestamp(new Date()) })
  })
  return imported
}

const pad = (n: number): string => String(n).padStart(2, '0')

/** "2026-11-23T16:05:00" (local time, like the booking records of the SAP Booking screen). */
function localTimestamp(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  return `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}
