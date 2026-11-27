import { todayIso, yearOf } from '@shared/calendar'
import type { TimeLedgerApi } from '@shared/ipc'
import type { FolderSwitch } from '@shared/saving'
import type { AppData, IsoDate } from '@shared/types'
import { getApi } from '../api'
import { watchWindowClose } from '../closeGuard'
import { errorMessage } from '../errors'
import { clearHistory, commitSilently } from '../history'
import { markSaved, startPersistence, type Persistence } from '../persistence'
import { setData, useAppStore } from '../store'
import { withHolidayYears } from './holidayActions'

/**
 * Loading and replacing the whole data set, and keeping `today` current.
 * Loading or replacing all data clears the undo history.
 */

/**
 * Years whose holidays must exist: every year with day entries or "Whole
 * week" hours, plus today's year and its neighbours.
 */
export function holidayYearsNeeded(data: AppData, today: IsoDate): number[] {
  const year = yearOf(today)
  const years = new Set([
    year - 1,
    year,
    year + 1,
    ...Object.keys(data.days).map(Number),
    ...Object.keys(data.weekAllocations).map(yearOf)
  ])
  return [...years].filter((y) => Number.isInteger(y)).sort((a, b) => a - b)
}

let initPromise: Promise<void> | null = null
let api: TimeLedgerApi | null = null
let persistence: Persistence | null = null
let stopCloseWatch: (() => void) | null = null

/**
 * Loads all data and starts automatic saving. Safe to call more than once
 * (React StrictMode runs effects twice): later calls return the first promise.
 * Pass an `apiOverride` only in tests.
 */
export function initStore(apiOverride?: TimeLedgerApi): Promise<void> {
  initPromise ??= load(apiOverride ?? getApi())
  return initPromise
}

async function load(useApi: TimeLedgerApi): Promise<void> {
  api = useApi
  useAppStore.setState({ status: 'loading', errorMessage: undefined, today: todayIso() })
  try {
    const loaded = await useApi.loadAll()
    const systemInfo = await useApi.getSystemInfo()
    const today = todayIso()
    const data = withHolidayYears(loaded, holidayYearsNeeded(loaded, today))
    clearHistory()
    useAppStore.setState({ status: 'ready', data, systemInfo, today, saveState: 'saved' })
    // `loaded` is what is on disk; generated holiday years are saved right away.
    persistence = startPersistence(useApi, loaded)
    stopCloseWatch?.()
    stopCloseWatch = watchWindowClose(useApi)
    startTodayWatch()
  } catch (err) {
    useAppStore.setState({ status: 'error', errorMessage: errorMessage(err) })
    initPromise = null
  }
}

/**
 * Replaces everything (e.g. after "Import backup"). Saved like any change;
 * years missing in `data` are removed from disk. Clears the undo history.
 */
export function replaceAllData(data: AppData): void {
  const today = useAppStore.getState().today
  clearHistory()
  setData(withHolidayYears(data, holidayYearsNeeded(data, today)))
}

/**
 * Reads the data folder again ("Reload from disk" after a conflict). Changes
 * not saved yet are dropped, so the caller asks first.
 */
export async function reloadFromDisk(): Promise<void> {
  const useApi = api ?? getApi()
  const loaded = await useApi.loadAll()
  const systemInfo = await useApi.getSystemInfo()
  takeLoaded(loaded, systemInfo)
}

/** Uses the data of a newly chosen folder (main loaded it before switching). */
export function applyFolderSwitch(result: FolderSwitch): void {
  takeLoaded(result.data, result.info)
}

function takeLoaded(loaded: AppData, systemInfo: FolderSwitch['info']): void {
  clearHistory()
  markSaved(loaded)
  const today = useAppStore.getState().today
  useAppStore.setState({
    systemInfo,
    // A conflict or error was about the files that were just read again.
    saveState: 'saved',
    saveProblem: undefined,
    data: withHolidayYears(loaded, holidayYearsNeeded(loaded, today))
  })
}

// ---- today ------------------------------------------------------------------

let todayTimer: ReturnType<typeof setInterval> | undefined

/** Re-reads the date; when the day changed, updates `today` and the holiday years. */
export function refreshToday(): void {
  const today = todayIso()
  if (useAppStore.getState().today === today) return
  useAppStore.setState({ today })
  commitSilently((data) => withHolidayYears(data, holidayYearsNeeded(data, today)))
}

/** Checks the date once a minute and when the window gets focus, so the app survives midnight. */
function startTodayWatch(): void {
  if (todayTimer !== undefined) return
  todayTimer = setInterval(refreshToday, 60_000)
  if (typeof window !== 'undefined') window.addEventListener('focus', refreshToday)
}

/** Test helper: forget the init state so initStore can run again. */
export function resetInitForTests(): void {
  initPromise = null
  api = null
  persistence?.stop()
  persistence = null
  stopCloseWatch?.()
  stopCloseWatch = null
  if (todayTimer !== undefined) clearInterval(todayTimer)
  todayTimer = undefined
}

/** The API instance the store was initialised with (used by systemActions). */
export function storeApi(): TimeLedgerApi {
  return api ?? getApi()
}
