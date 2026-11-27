/**
 * UI state of the SAP bookings import (not saved): the read files with the
 * period and the keep / replace choice of each, the choices for receivers
 * without a project, "mark as booked", and what was taken over last. Kept
 * while switching screens during a session.
 */
import { create } from 'zustand'
import { mergeReadFiles, originOf } from '@shared/importers'
import type {
  ParsedSapBookings,
  SapExistingMode,
  SapPeriod,
  SapUnknownChoice
} from '@shared/importers'
import type { AppData, Hc, IsoDate } from '@shared/types'

export interface SapBookingsFile {
  /** Stable while other files are removed or added (keys of list rows). */
  id: number
  parsed: ParsedSapBookings
  /** Prefilled from the suggestion; null until chosen when there is none. */
  period: SapPeriod | null
  mode: SapExistingMode
  /** Kind and year picked while no period is chosen yet. */
  draft?: { kind: SapPeriod['kind']; year: number }
  /** Where it was read (desktop app): files of the same name from other folders stay apart. */
  path?: string
}

export type SapBookingsState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      files: SapBookingsFile[]
      unknown: Record<string, SapUnknownChoice>
      markBooked: boolean
    }

/** What was taken over last (the note hides once it is undone). */
export interface SapBookingsDone {
  hc: Hc
  /** First day of the earliest period (where "Open in Timesheet" goes). */
  firstDate: IsoDate
  /** The week-level hours right after the take-over. */
  weekAllocations: AppData['weekAllocations']
}

interface SapBookingsUiState {
  state: SapBookingsState
  done: SapBookingsDone | null
}

export const useSapBookingsUi = create<SapBookingsUiState>()(() => ({
  state: { status: 'idle' },
  done: null
}))

export function setSapBookings(state: SapBookingsState): void {
  useSapBookingsUi.setState({ state })
}

export function setSapBookingsDone(done: SapBookingsDone | null): void {
  useSapBookingsUi.setState({ done })
}

/**
 * Changes files (by their places) of the read files - several at once for
 * the files of one period (they share it).
 */
export function updateSapBookingsFiles(
  indices: readonly number[],
  patch: Partial<SapBookingsFile>
): void {
  const { state } = useSapBookingsUi.getState()
  if (state.status !== 'ready') return
  const files = state.files.map((f, i) => (indices.includes(i) ? { ...f, ...patch } : f))
  setSapBookings({ ...state, files })
}

/** "Replace with SAP" / "Keep" for every file (the choice for all files). */
export function setSapModeAll(mode: SapExistingMode): void {
  const { state } = useSapBookingsUi.getState()
  if (state.status !== 'ready') return
  setSapBookings({ ...state, files: state.files.map((f) => ({ ...f, mode })) })
}

export function setSapUnknownChoice(key: string, choice: SapUnknownChoice): void {
  setSapUnknownChoices({ [key]: choice })
}

/** Several receivers' choices at once (e.g. "Skip all"). */
export function setSapUnknownChoices(choices: Record<string, SapUnknownChoice>): void {
  const { state } = useSapBookingsUi.getState()
  if (state.status !== 'ready') return
  setSapBookings({ ...state, unknown: { ...state.unknown, ...choices } })
}

export function setSapMarkBooked(markBooked: boolean): void {
  const { state } = useSapBookingsUi.getState()
  if (state.status === 'ready') setSapBookings({ ...state, markBooked })
}

let nextId = 1

/** A read file starts with its suggested period and "Replace with SAP". */
export function newSapBookingsFile(parsed: ParsedSapBookings, path?: string): SapBookingsFile {
  return {
    id: nextId++,
    parsed,
    period: parsed.guess?.period ?? null,
    mode: 'replace',
    ...(path ? { path } : {})
  }
}

/**
 * `added` after `before` (`mergeReadFiles`): a file from the same place is
 * read again in its place; one of the same name from another folder is kept
 * and both are named with their folder.
 */
export function mergeSapBookingsFiles(
  before: readonly SapBookingsFile[],
  added: readonly SapBookingsFile[]
): SapBookingsFile[] {
  return mergeReadFiles(
    before,
    added,
    (f) => originOf(f.parsed.file, f.path),
    (f, file) => (f.parsed.file === file ? f : { ...f, parsed: { ...f.parsed, file } })
  )
}

/**
 * Files added to the read ones (`mergeSapBookingsFiles`); they take the
 * replace / keep choice of the others (it is one choice for all files).
 */
export function addSapBookingsFiles(files: SapBookingsFile[]): void {
  const { state } = useSapBookingsUi.getState()
  if (state.status !== 'ready') return
  const mode = state.files[0]?.mode ?? 'replace'
  setSapBookings({
    ...state,
    files: mergeSapBookingsFiles(
      state.files,
      files.map((f) => ({ ...f, mode }))
    )
  })
}

/**
 * Files taken out of the preview (by their ids; the trash button of a period's row or block): the periods, choices and
 * the other files stay as they were. The last one gone: the entry again.
 */
export function removeSapBookingsFiles(ids: readonly number[]): void {
  const { state } = useSapBookingsUi.getState()
  if (state.status !== 'ready') return
  const files = state.files.filter((f) => !ids.includes(f.id))
  setSapBookings(files.length === 0 ? { status: 'idle' } : { ...state, files })
}
