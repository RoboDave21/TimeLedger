/**
 * UI state of the Booking screen (not saved to disk): the chosen period, the
 * "Only hours not booked yet" switch, the text override for this export and
 * which table rows / history records are expanded. Period, switch and text
 * start anew each time the screen opens (see BookingView); expanded history
 * records survive switching screens during a session.
 */
import { create } from 'zustand'
import type { BookingPeriod } from '@shared/booking'

interface BookingUiState {
  /** null until the screen has picked its first period. */
  period: BookingPeriod | null
  onlyUnbooked: boolean
  textOverride: string
  /** Project ids whose source days are shown. */
  expandedLines: string[]
  /** Booking record ids whose lines are shown in the history. */
  expandedRecords: string[]
}

export const useBookingUi = create<BookingUiState>()(() => ({
  period: null,
  onlyUnbooked: true,
  textOverride: '',
  expandedLines: [],
  expandedRecords: []
}))

export function setPeriod(period: BookingPeriod): void {
  useBookingUi.setState({ period, expandedLines: [] })
}

/** Switch on, no text override: the defaults whenever the screen opens. */
export function resetOptions(): void {
  useBookingUi.setState({ onlyUnbooked: true, textOverride: '' })
}

export function setOnlyUnbooked(onlyUnbooked: boolean): void {
  useBookingUi.setState({ onlyUnbooked })
}

export function setTextOverride(textOverride: string): void {
  useBookingUi.setState({ textOverride })
}

function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

export function toggleLine(projectId: string): void {
  useBookingUi.setState((s) => ({ expandedLines: toggle(s.expandedLines, projectId) }))
}

export function toggleRecord(recordId: string): void {
  useBookingUi.setState((s) => ({ expandedRecords: toggle(s.expandedRecords, recordId) }))
}
