import { afterEach, describe, expect, it } from 'vitest'
import { todayIso, yearOf } from '@shared/calendar'
import { createDemoData } from '@shared/demo'
import type { TimeLedgerApi } from '@shared/ipc'
import { defaultAppData } from '@shared/defaults'
import { useHistoryStore } from '../history'
import { flushNow } from '../persistence'
import { getData, useAppStore } from '../store'
import { setupStore } from '../testSetup'
import { holidayYearsNeeded, initStore, replaceAllData, resetInitForTests } from './dataActions'
import { setDayNote } from './dayActions'

function fakeApi(overrides: Partial<TimeLedgerApi> = {}): TimeLedgerApi & { saved: string[] } {
  const saved: string[] = []
  const notUsed = async (): Promise<never> => {
    throw new Error('not used')
  }
  return {
    saved,
    loadAll: async () => defaultAppData(todayIso()),
    saveChanges: async (changes) => {
      saved.push(...Object.keys(changes.docs))
      saved.push(...Object.keys(changes.days).map((y) => `days-${y}`))
    },
    getSystemInfo: async () => ({ appVersion: 'test', dataDir: '/tmp/x', isDev: true }),
    openDataFolder: notUsed,
    chooseDataFolder: notUsed,
    createBackup: notUsed,
    exportBackupFile: notUsed,
    importBackupFile: notUsed,
    readClipboardText: notUsed,
    writeClipboardText: notUsed,
    saveTextFile: notUsed,
    pickLegacyExcel: notUsed,
    pickSapStatement: notUsed,
    pickSapStatements: notUsed,
    pickSapStatementFolder: notUsed,
    pickTextFiles: notUsed,
    openDroppedLegacyExcel: notUsed,
    openDroppedSapStatement: notUsed,
    openDroppedSapStatements: notUsed,
    openDroppedTextFiles: notUsed,
    setWindowControlsColors: async () => undefined,
    onBeforeClose: () => () => undefined,
    onNavigate: () => () => undefined,
    getUpdateState: notUsed,
    checkForUpdates: notUsed,
    setUpdatePrefs: notUsed,
    restartForUpdate: notUsed,
    reportScreenReady: () => undefined,
    onUpdateState: () => () => undefined,
    ...overrides
  }
}

describe('data actions', () => {
  afterEach(() => resetInitForTests())

  it('holidayYearsNeeded covers stored years and today +-1', () => {
    const data = defaultAppData('2026-11-13')
    data.days['2019'] = {}
    data.days['2026'] = {}
    expect(holidayYearsNeeded(data, '2026-11-13')).toEqual([2019, 2025, 2026, 2027])
  })

  it('initStore loads, generates holiday years and saves them', async () => {
    const api = fakeApi()
    await initStore(api)
    const state = useAppStore.getState()
    expect(state.status).toBe('ready')
    expect(state.systemInfo?.dataDir).toBe('/tmp/x')
    const year = yearOf(todayIso())
    expect(Object.keys(state.data.holidays)).toEqual([year - 1, year, year + 1].map(String))
    await flushNow()
    expect(api.saved).toEqual(['holidays'])
    // A second call (React StrictMode) does not load again.
    await initStore(api)
  })

  it('initStore reports load errors', async () => {
    await initStore(fakeApi({ loadAll: () => Promise.reject(new Error('Newer data format')) }))
    expect(useAppStore.getState()).toMatchObject({
      status: 'error',
      errorMessage: 'Newer data format'
    })
  })

  it('replaceAllData swaps everything and clears the history', () => {
    setupStore()
    setDayNote('2026-11-10', 'x')
    expect(useHistoryStore.getState().past).toHaveLength(1)
    const imported = createDemoData('2026-11-13')
    replaceAllData(imported)
    expect(getData().days).toBe(imported.days)
    expect(useHistoryStore.getState().past).toHaveLength(0)
  })
})
