import { beforeEach, describe, expect, it } from 'vitest'
import { dayEntry, iv, testProject, withDays } from '@shared/demo'
import { redo, undo, useHistoryStore } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import {
  keysAfterMerge,
  mergeProjectPair,
  onProjectsMerged,
  type ProjectsMerged
} from './projectMergeActions'

/** Merging an AG / MAG pair as one undo step. Fictitious data only. */

function setup(): void {
  setupStore((data) => {
    data.projects.projects.push(
      testProject('prj-ag', { code: 'AG100123', name: 'Pump station' }),
      testProject('prj-mag', { code: 'MAG100123', name: 'Pump station' })
    )
    withDays(data, [
      dayEntry('2026-03-10', [iv('07:00', '15:30')], {
        allocations: [{ projectId: 'prj-ag', hc: 400 }]
      }),
      dayEntry('2026-04-14', [iv('07:00', '15:30')], {
        allocations: [{ projectId: 'prj-mag', hc: 300 }]
      })
    ])
    data.weekAllocations = { '2026-04-13': [{ projectId: 'prj-ag', hc: 50 }] }
    data.bookings.records.push({
      id: 'bkg-1',
      createdAt: '2026-04-01T10:00:00',
      from: '2026-03-01',
      to: '2026-03-31',
      periodLabel: 'March 2026',
      lines: [],
      items: [{ date: '2026-03-10', projectId: 'prj-ag', hc: 400 }]
    })
  })
}

const choices = { name: 'prj-mag', categoryId: 'prj-mag', color: 'prj-mag', notes: 'both' }

describe('mergeProjectPair', () => {
  beforeEach(setup)

  it('merges as one undo step; undo restores exactly, redo merges again', () => {
    const before = getData()
    const steps = useHistoryStore.getState().past.length
    expect(mergeProjectPair('prj-ag', 'prj-mag', choices)).toBe('prj-mag')
    const merged = getData()
    expect(merged.projects.projects.some((p) => p.id === 'prj-ag')).toBe(false)
    expect(merged.weekAllocations['2026-04-13']).toEqual([{ projectId: 'prj-mag', hc: 50 }])
    expect(merged.bookings.records[0].items[0].projectId).toBe('prj-mag')
    expect(merged.projects.projects.find((p) => p.id === 'prj-mag')?.spellings).toEqual([
      { code: 'AG100123' },
      { code: 'MAG100123', from: '2026-04' }
    ])
    expect(useHistoryStore.getState().past.length).toBe(steps + 1)
    expect(useHistoryStore.getState().past.at(-1)?.label).toBe('mergeProjects')
    undo()
    expect(getData()).toBe(before)
    redo()
    expect(getData()).toBe(merged)
  })

  it('tells the listeners which project stays', () => {
    const seen: ProjectsMerged[] = []
    const stop = onProjectsMerged((m) => seen.push(m))
    mergeProjectPair('prj-mag', 'prj-ag', choices)
    stop()
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ keptId: 'prj-mag', removedId: 'prj-ag' })
  })

  it('does nothing for an unknown project', () => {
    const before = getData()
    expect(mergeProjectPair('prj-ag', 'prj-gone', choices)).toBeNull()
    expect(getData()).toBe(before)
  })
})

describe('keysAfterMerge', () => {
  const merged: ProjectsMerged = {
    keptId: 'prj-k',
    removedId: 'prj-r',
    subIds: new Map([['s-r', 's-k']])
  }

  it('moves rows of the removed project to the kept one, each once', () => {
    expect(keysAfterMerge(['prj-r', 'prj-k', 'prj-r/s-r', 'prj-x', 'prj-r/s-other'], merged)).toEqual([
      'prj-k',
      'prj-k/s-k',
      'prj-x',
      'prj-k/s-other'
    ])
  })

  it('gives the same list back when nothing changes', () => {
    const keys = ['prj-a', 'prj-k/s-k']
    expect(keysAfterMerge(keys, merged)).toBe(keys)
  })
})
