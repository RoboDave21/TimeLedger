import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DocName, YearDays } from '@shared/types'
import { setDayNote } from './actions/dayActions'
import { updateProfile } from './actions/settingsActions'
import { undo } from './history'
import {
  flushNow,
  SAVE_DELAY_MS,
  startPersistence,
  type Persistence,
  type PersistenceApi
} from './persistence'
import { getData, useAppStore } from './store'
import { setupStore } from './testSetup'

interface FakeApi extends PersistenceApi {
  calls: string[]
  fail: boolean
  /** Resolves pending saves when set to a deferred gate. */
  gate?: Promise<void>
}

function fakeApi(): FakeApi {
  const api: FakeApi = {
    calls: [],
    fail: false,
    saveDoc: async (name: DocName) => {
      if (api.gate) await api.gate
      if (api.fail) throw new Error('disk full')
      api.calls.push(`doc:${name}`)
    },
    saveDays: async (year: string, days: YearDays) => {
      if (api.gate) await api.gate
      if (api.fail) throw new Error('disk full')
      api.calls.push(`days:${year}:${Object.keys(days).length}`)
    }
  }
  return api
}

const saveState = () => useAppStore.getState().saveState

describe('persistence', () => {
  let api: FakeApi
  let persistence: Persistence

  beforeEach(() => {
    vi.useFakeTimers()
    setupStore()
    api = fakeApi()
    persistence = startPersistence(api, getData())
  })

  afterEach(() => {
    persistence.stop()
    vi.useRealTimers()
  })

  it('saves only the changed year after the delay', async () => {
    setDayNote('2026-11-10', 'x')
    expect(saveState()).toBe('pending')
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1)
    expect(api.calls).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(api.calls).toEqual(['days:2026:1'])
    expect(saveState()).toBe('saved')
  })

  it('debounces several quick changes into one save', async () => {
    setDayNote('2026-11-10', 'a')
    await vi.advanceTimersByTimeAsync(200)
    setDayNote('2026-11-11', 'b')
    updateProfile({ firstName: 'Max' })
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS)
    expect(api.calls).toEqual(['doc:settings', 'days:2026:2'])
  })

  it('flushNow saves immediately', async () => {
    updateProfile({ lastName: 'Roe' })
    await flushNow()
    expect(api.calls).toEqual(['doc:settings'])
    expect(saveState()).toBe('saved')
  })

  it('undo back to the saved state needs no save', async () => {
    setDayNote('2026-11-10', 'a')
    undo()
    expect(saveState()).toBe('saved')
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS)
    expect(api.calls).toEqual([])
  })

  it('an emptied year is saved as empty (the file is removed by main)', async () => {
    setDayNote('2026-11-10', 'a')
    await flushNow()
    setDayNote('2026-11-10', '')
    await flushNow()
    expect(api.calls).toEqual(['days:2026:1', 'days:2026:0'])
  })

  it('reports errors and retries on the next change', async () => {
    api.fail = true
    setDayNote('2026-11-10', 'a')
    await flushNow()
    expect(saveState()).toBe('error')
    api.fail = false
    setDayNote('2026-11-11', 'b')
    expect(saveState()).toBe('pending')
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS)
    expect(api.calls).toEqual(['days:2026:2'])
    expect(saveState()).toBe('saved')
  })

  it('never runs two saves at once and saves changes made during a save', async () => {
    let open!: () => void
    api.gate = new Promise((resolve) => (open = resolve))
    setDayNote('2026-11-10', 'a')
    const first = flushNow()
    expect(saveState()).toBe('saving')
    updateProfile({ firstName: 'Max' })
    const second = flushNow()
    expect(api.calls).toEqual([])
    open()
    api.gate = undefined
    await Promise.all([first, second])
    expect(api.calls).toEqual(['days:2026:1', 'doc:settings'])
    expect(saveState()).toBe('saved')
  })

  it('flushes when the window is about to close', async () => {
    let handler: (() => Promise<void>) | undefined
    persistence.stop()
    persistence = startPersistence(
      { ...api, onBeforeClose: (h) => ((handler = h), () => (handler = undefined)) },
      getData()
    )
    setDayNote('2026-11-10', 'a')
    await handler?.()
    expect(api.calls).toEqual(['days:2026:1'])
    persistence.stop()
    expect(handler).toBeUndefined()
  })
})
