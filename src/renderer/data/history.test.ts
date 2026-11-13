import { beforeEach, describe, expect, it } from 'vitest'
import { setDayNote } from './actions/dayActions'
import { ensureHolidayYears } from './actions/ledgerActions'
import { batch, commit, MAX_HISTORY, redo, selectUndoLabel, undo, useHistoryStore } from './history'
import { getData } from './store'
import { setupStore } from './testSetup'

describe('history', () => {
  beforeEach(() => {
    setupStore()
  })

  it('undoes and redoes a change by swapping the data reference', () => {
    const before = getData()
    setDayNote('2026-11-10', 'hello')
    const after = getData()
    expect(after).not.toBe(before)
    expect(selectUndoLabel(useHistoryStore.getState())).toBe('Edit note')

    expect(undo()).toBe(true)
    expect(getData()).toBe(before)
    expect(redo()).toBe(true)
    expect(getData()).toBe(after)
    expect(redo()).toBe(false)
  })

  it('records nothing for a no-op', () => {
    expect(commit('noop', (d) => d)).toBe(false)
    expect(useHistoryStore.getState().past).toHaveLength(0)
  })

  it('a new change clears the redo stack', () => {
    setDayNote('2026-11-10', 'a')
    undo()
    setDayNote('2026-11-10', 'b')
    expect(useHistoryStore.getState().future).toHaveLength(0)
  })

  it('batch makes one step out of many actions', () => {
    const before = getData()
    batch('Several notes', () => {
      setDayNote('2026-11-10', 'a')
      setDayNote('2026-11-11', 'b')
      batch('inner', () => setDayNote('2026-11-12', 'c'))
    })
    expect(useHistoryStore.getState().past).toHaveLength(1)
    expect(selectUndoLabel(useHistoryStore.getState())).toBe('Several notes')
    undo()
    expect(getData()).toBe(before)
  })

  it(`keeps at most ${MAX_HISTORY} steps`, () => {
    for (let i = 0; i < MAX_HISTORY + 5; i++) setDayNote('2026-11-10', `note ${i}`)
    expect(useHistoryStore.getState().past).toHaveLength(MAX_HISTORY)
  })

  it('silent holiday generation survives undo', () => {
    setDayNote('2026-11-10', 'a')
    ensureHolidayYears([2030])
    expect(getData().holidays['2030']).toBeDefined()
    expect(useHistoryStore.getState().past).toHaveLength(1)
    undo()
    expect(getData().holidays['2030']).toBeDefined()
    expect(getData().days['2026']).toBeUndefined()
  })
})
