import {
  applySapBookingsPlan,
  planSapBookings,
  withLearnedSpellings,
  type SapBookingsInput
} from '@shared/importers'
import type { Hc } from '@shared/types'
import { commit } from '../history'
import { useAppStore } from '../store'

/**
 * Takes over read SAP bookings files as ONE undo step: project changes (new
 * projects and sub-positions, the spellings of receivers SAP had, archived ones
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

/**
 * "Only learn the spellings" of read SAP bookings files, as ONE undo step:
 * which spelling of a receiver SAP had when (AG / MAG), learned into the
 * projects - no hour, booking, project or sub-position changes. Returns how
 * many projects got new spellings.
 */
export function learnSapSpellings(input: SapBookingsInput): number {
  const { today } = useAppStore.getState()
  let count = 0
  commit('learnSapSpellings', (data) => {
    const plan = planSapBookings(data, input, today)
    if (!plan.learnable) return data
    count = plan.changes.spellings.length
    return withLearnedSpellings(data, plan.changes.spellings)
  })
  return count
}

const pad = (n: number): string => String(n).padStart(2, '0')

/** "2026-11-23T16:05:00" (local time, like the booking records of the SAP Booking screen). */
function localTimestamp(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  return `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}
