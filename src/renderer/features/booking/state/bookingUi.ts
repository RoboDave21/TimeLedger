/**
 * UI state of the Booking screen (not saved to disk): the chosen period, the
 * "Only hours not booked yet" switch, the text override for this export,
 * which table rows / history records are expanded and the scroll position.
 * It stays in memory for the session, so the screen looks as it was left when
 * the user comes back (see BookingView); a link that asks for a period
 * (`goTo('booking', { date })`) starts that period with the default options.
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
  /** Scroll position of the content area to apply once the screen is drawn (null = none). */
  pendingScroll: number | null
}

/** How the screen was left, for Back / Forward (see navStore's useNavSnapshot). */
export interface BookingSnapshot {
  period: BookingPeriod
  onlyUnbooked: boolean
  textOverride: string
  expandedLines: string[]
  scrollTop: number
}

export const useBookingUi = create<BookingUiState>()(() => ({
  period: null,
  onlyUnbooked: true,
  textOverride: '',
  expandedLines: [],
  expandedRecords: [],
  pendingScroll: null
}))

/** Scroll position of the content area when the screen was last left. */
let scrollTop = 0
/** Reads the live scroll position while the screen is shown. */
let readScroll: (() => number) | null = null

/** The shown screen lends its scroll position; returns the function that ends it. */
export function trackScroll(read: () => number): () => void {
  readScroll = read
  return () => {
    if (readScroll === read) readScroll = null
  }
}

export function setPeriod(period: BookingPeriod): void {
  useBookingUi.setState({ period, expandedLines: [] })
}

/** A period asked for by a link: switch on, no text override, from the top. */
export function openPeriod(period: BookingPeriod): void {
  useBookingUi.setState({
    period,
    expandedLines: [],
    onlyUnbooked: true,
    textOverride: '',
    pendingScroll: 0
  })
}

/** Coming back without a request: everything as it was, scrolled where it was. */
export function reopen(): void {
  useBookingUi.setState({ pendingScroll: scrollTop })
}

/**
 * How the screen looks right now. navStore calls this whenever the screen is
 * left (any way), so it is also where the scroll position is remembered.
 */
export function snapshotBooking(): BookingSnapshot | null {
  if (readScroll) scrollTop = readScroll()
  const s = useBookingUi.getState()
  if (!s.period) return null
  const { period, onlyUnbooked, textOverride, expandedLines } = s
  return { period, onlyUnbooked, textOverride, expandedLines, scrollTop }
}

export function restoreBooking(snapshot: BookingSnapshot): void {
  const { scrollTop: top, ...rest } = snapshot
  useBookingUi.setState({ ...rest, pendingScroll: top })
}

export function scrollApplied(): void {
  useBookingUi.setState({ pendingScroll: null })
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
