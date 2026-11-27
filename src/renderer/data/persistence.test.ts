import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SaveChanges } from '@shared/saving'
import { storageErrorMessage } from '@shared/saving'
import { setDayNote } from './actions/dayActions'
import { updateProfile } from './actions/settingsActions'
import { undo } from './history'
import {
  flushNow,
  keepMyVersion,
  SAVE_DELAY_MS,
  startPersistence,
  type Persistence,
  type PersistenceApi
} from './persistence'
import { getData, useAppStore } from './store'
import { setupStore } from './testSetup'

interface FakeApi extends PersistenceApi {
  calls: string[]
  /** One entry per saveChanges call (one batch). */
  batches: number
  fail: boolean
  /** Throw a "changed on disk" conflict unless the save says overwrite. */
  conflict?: boolean
  /** Resolves pending saves when set to a deferred gate. */
  gate?: Promise<void>
}

function fakeApi(): FakeApi {
  const api: FakeApi = {
    calls: [],
    batches: 0,
    fail: false,
    saveChanges: async (changes: SaveChanges, options) => {
      if (api.gate) await api.gate
      if (api.fail) throw new Error('disk full')
      if (api.conflict && !options?.overwrite)
        throw new Error(storageErrorMessage('conflict', { files: 'days-2026.json' }))
      api.batches++
      for (const name of Object.keys(changes.docs)) api.calls.push(`doc:${name}`)
      for (const [year, days] of Object.entries(changes.days))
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
    expect(api.batches).toBe(1)
  })

  it('flushNow saves immediately and says it worked', async () => {
    updateProfile({ lastName: 'Roe' })
    expect(await flushNow()).toBe(true)
    expect(api.calls).toEqual(['doc:settings'])
    expect(saveState()).toBe('saved')
  })

  it('sends one change as one batch (documents and years together)', async () => {
    setDayNote('2026-11-10', 'a')
    updateProfile({ firstName: 'Max' })
    await flushNow()
    expect(api.batches).toBe(1)
    expect(api.calls).toEqual(['doc:settings', 'days:2026:1'])
  })

  it('flushNow says false when saving failed (never resolves as if it had worked)', async () => {
    api.fail = true
    setDayNote('2026-11-10', 'a')
    expect(await flushNow()).toBe(false)
    expect(saveState()).toBe('error')
    expect(useAppStore.getState().saveProblem).toBe('disk full')
  })

  it('stops saving on a conflict until "keep my version"', async () => {
    api.conflict = true
    setDayNote('2026-11-10', 'a')
    expect(await flushNow()).toBe(false)
    expect(saveState()).toBe('conflict')
    // Further changes do not try again by themselves (each try would conflict again).
    setDayNote('2026-11-11', 'b')
    expect(saveState()).toBe('conflict')
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS * 2)
    expect(api.calls).toEqual([])
    expect(await keepMyVersion()).toBe(true)
    expect(api.calls).toEqual(['days:2026:2'])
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
})
