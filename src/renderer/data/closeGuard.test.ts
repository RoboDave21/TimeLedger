import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CloseAnswer, SaveChanges } from '@shared/saving'
import type { AppData } from '@shared/types'
import { setDayNote } from './actions/dayActions'
import {
  closeAnyway,
  closeRescue,
  closeRetry,
  keepWorking,
  SLOW_CLOSE_MS,
  useCloseGuard,
  watchWindowClose
} from './closeGuard'
import { startPersistence, type Persistence } from './persistence'
import { getData } from './store'
import { setupStore } from './testSetup'

/** A fake desktop: saving can fail or hang; the close handler is captured. */
function fakeDesktop() {
  const fake = {
    fail: false,
    gate: undefined as Promise<void> | undefined,
    saved: [] as SaveChanges[],
    exported: [] as { data: AppData; name: string }[],
    handler: undefined as (() => Promise<CloseAnswer>) | undefined,
    saveChanges: async (changes: SaveChanges) => {
      if (fake.gate) await fake.gate
      if (fake.fail) throw new Error('disk full')
      fake.saved.push(changes)
    },
    exportBackupFile: async (data: AppData, name: string) => {
      fake.exported.push({ data, name })
      return `C:\\rescue\\${name}`
    },
    onBeforeClose: (h: () => Promise<CloseAnswer>) => {
      fake.handler = h
      return () => (fake.handler = undefined)
    }
  }
  return fake
}

describe('closing the window (save on close)', () => {
  let desktop: ReturnType<typeof fakeDesktop>
  let persistence: Persistence
  let stop: () => void

  beforeEach(() => {
    setupStore()
    desktop = fakeDesktop()
    persistence = startPersistence(desktop, getData(), 10_000)
    stop = watchWindowClose(desktop)
  })

  afterEach(() => {
    stop()
    persistence.stop()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('closes once everything is saved', async () => {
    setDayNote('2026-11-10', 'typed')
    expect(await desktop.handler!()).toBe('close')
    expect(desktop.saved).toHaveLength(1)
    expect(useCloseGuard.getState().phase).toBe('idle')
  })

  it('stays open when the last save failed, until the user decides', async () => {
    desktop.fail = true
    setDayNote('2026-11-10', 'typed')
    const answer = desktop.handler!()
    await vi.waitFor(() => expect(useCloseGuard.getState().phase).toBe('failed'))
    keepWorking()
    expect(await answer).toBe('stay')
  })

  it('Retry closes when saving works again', async () => {
    desktop.fail = true
    setDayNote('2026-11-10', 'typed')
    const answer = desktop.handler!()
    await vi.waitFor(() => expect(useCloseGuard.getState().phase).toBe('failed'))
    await closeRetry()
    expect(useCloseGuard.getState().phase).toBe('failed')
    desktop.fail = false
    await closeRetry()
    expect(await answer).toBe('close')
    expect(desktop.saved).toHaveLength(1)
  })

  it('the rescue copy holds the unsaved changes (from memory); Close anyway then closes', async () => {
    desktop.fail = true
    setDayNote('2026-11-10', 'only in memory')
    const answer = desktop.handler!()
    await vi.waitFor(() => expect(useCloseGuard.getState().phase).toBe('failed'))
    await closeRescue('TimeLedger-rescue-copy-2026-11-13.json')
    expect(desktop.exported[0].data.days['2026']['2026-11-10'].note).toBe('only in memory')
    expect(useCloseGuard.getState().rescuedTo).toContain('rescue-copy')
    closeAnyway()
    expect(await answer).toBe('close')
  })

  it('a slow save is never cut off: "Still saving..." and then it closes', async () => {
    vi.useFakeTimers()
    let open!: () => void
    desktop.gate = new Promise((resolve) => (open = resolve))
    setDayNote('2026-11-10', 'typed')
    const answer = desktop.handler!()
    let settled = false
    void answer.then(() => (settled = true))
    await vi.advanceTimersByTimeAsync(SLOW_CLOSE_MS + 10_000)
    expect(settled).toBe(false)
    expect(useCloseGuard.getState().phase).toBe('saving')
    open()
    expect(await answer).toBe('close')
    expect(desktop.saved).toHaveLength(1)
  })

  it('commits the input being typed in (blur) before saving', async () => {
    class FakeElement {
      blur = () => setDayNote('2026-11-12', 'draft in the note field')
    }
    vi.stubGlobal('HTMLElement', FakeElement)
    vi.stubGlobal('document', { activeElement: new FakeElement(), body: {} })
    expect(await desktop.handler!()).toBe('close')
    expect(desktop.saved[0].days['2026']['2026-11-12'].note).toBe('draft in the note field')
  })
})
