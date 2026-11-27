import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defaultAppData } from '@shared/defaults'
import { createDemoData } from '@shared/demo'
import { DATA_FORMAT_VERSION } from '@shared/types'
import { hasAppData, loadAll, saveDays, saveDoc } from './dataStore'
import { NewerDataFormatError } from './migrate'
import { deepMerge } from './normalize'
import { useTempDirs } from './testDir'

const tempDir = useTempDirs()
const TODAY = '2026-11-13'

async function saveEverything(dir: string, data = createDemoData(TODAY)): Promise<void> {
  await saveDoc(dir, 'settings', data.settings)
  await saveDoc(dir, 'projects', data.projects)
  await saveDoc(dir, 'holidays', data.holidays)
  await saveDoc(dir, 'adjustments', data.adjustments)
  await saveDoc(dir, 'bookings', data.bookings)
  await saveDoc(dir, 'weekAllocations', data.weekAllocations)
  await saveDoc(dir, 'sapBalances', data.sapBalances)
  for (const [year, days] of Object.entries(data.days)) await saveDays(dir, year, days)
}

describe('dataStore', () => {
  it('loads defaults from an empty or missing folder without writing anything', async () => {
    const dir = await tempDir()
    expect(await loadAll(join(dir, 'missing'), TODAY)).toEqual(defaultAppData(TODAY))
    expect(await loadAll(dir, TODAY)).toEqual(defaultAppData(TODAY))
    expect(await readdir(dir)).toEqual([])
  })

  it('round-trips the whole data set', async () => {
    const dir = await tempDir()
    const data = createDemoData(TODAY)
    await saveEverything(dir, data)
    expect(await loadAll(dir, TODAY)).toEqual(data)
    const names = await readdir(dir)
    expect(names).toContain('meta.json')
    expect(names.some((n) => /^days-\d{4}\.json$/.test(n))).toBe(true)
    expect(JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8'))).toEqual({
      formatVersion: DATA_FORMAT_VERSION
    })
  })

  it('loads a folder written before week-level hours existed (no weekAllocations.json)', async () => {
    const dir = await tempDir()
    const data = createDemoData(TODAY)
    await saveEverything(dir, data)
    await rm(join(dir, 'weekAllocations.json'))
    const loaded = await loadAll(dir, TODAY)
    expect(loaded.weekAllocations).toEqual({})
    expect(loaded.days).toEqual(data.days)
  })

  it('removes the year file when a year becomes empty', async () => {
    const dir = await tempDir()
    await saveDays(dir, '2025', {
      '2025-01-02': { date: '2025-01-02', intervals: [], allocations: [], note: 'x' }
    })
    expect(await readdir(dir)).toContain('days-2025.json')
    await saveDays(dir, '2025', {})
    expect(await readdir(dir)).not.toContain('days-2025.json')
  })

  it('deep-merges settings over the defaults (new settings get defaults, arrays replace)', async () => {
    const dir = await tempDir()
    await writeFile(
      join(dir, 'settings.json'),
      JSON.stringify({
        profile: { lastName: 'Doe' },
        targetHcByWeekday: [800, 800, 800, 800, 800, 0, 0]
      })
    )
    const { settings } = await loadAll(dir, TODAY)
    const defaults = defaultAppData(TODAY).settings
    expect(settings.profile.lastName).toBe('Doe')
    expect(settings.profile.firstName).toBe('')
    expect(settings.targetHcByWeekday).toEqual([800, 800, 800, 800, 800, 0, 0])
    expect(settings.booking).toEqual(defaults.booking)
    expect(settings.timeRules).toEqual(defaults.timeRules)
  })

  it('time rules saved before core times existed get the default core times', async () => {
    const dir = await tempDir()
    const { coreTimeByWeekday: _dropped, ...oldRules } = {
      ...defaultAppData(TODAY).settings.timeRules,
      frameEnd: 18 * 60
    }
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ timeRules: oldRules }))
    const { settings } = await loadAll(dir, TODAY)
    expect(settings.timeRules.frameEnd).toBe(18 * 60)
    expect(settings.timeRules.coreTimeByWeekday).toEqual(
      defaultAppData(TODAY).settings.timeRules.coreTimeByWeekday
    )
  })

  it('vacation settings saved before the vacation year start existed start on 1 January', async () => {
    const dir = await tempDir()
    const vacation = { entitlementHcPerYear: 15000, carryOverHcByYear: { '2026': 400 } }
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ vacation }))
    const { settings } = await loadAll(dir, TODAY)
    expect(settings.vacation).toEqual({ ...vacation, yearStart: { month: 1, day: 1 } })
  })

  it('converts the 0.3.0 sub-position settings into one kind on load', async () => {
    const dir = await tempDir()
    const defaults = [{ id: 'tpl-1', name: 'Plant design', ending: '.3.00.07' }]
    const subPositions = { prefix: 'AF', defaults }
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ subPositions }))
    const { settings } = await loadAll(dir, TODAY)
    expect(settings.subPositions).toEqual({
      kinds: [{ id: 'kind-1', prefixes: ['AF', 'MAF'], defaults }]
    })
  })

  it('deepMerge keeps stored arrays whole and unknown keys', () => {
    expect(deepMerge({ a: [1, 2, 3], b: { c: 1, d: 2 } }, { a: [9], b: { c: 5, x: 1 } })).toEqual({
      a: [9],
      b: { c: 5, d: 2, x: 1 }
    })
  })

  it('treats a corrupt document as missing and reports it', async () => {
    const dir = await tempDir()
    await saveEverything(dir)
    await writeFile(join(dir, 'projects.json'), 'not json')
    const corrupt: string[] = []
    const data = await loadAll(dir, TODAY, (p) => corrupt.push(p))
    expect(data.projects).toEqual(defaultAppData(TODAY).projects)
    expect(corrupt).toHaveLength(1)
    expect(corrupt[0]).toContain('projects.json.corrupt-')
  })

  it('refuses data written by a newer version', async () => {
    const dir = await tempDir()
    await writeFile(
      join(dir, 'meta.json'),
      JSON.stringify({ formatVersion: DATA_FORMAT_VERSION + 1 })
    )
    await expect(loadAll(dir, TODAY)).rejects.toBeInstanceOf(NewerDataFormatError)
  })

  it('adds meta.json to an existing folder that has data but no meta', async () => {
    const dir = await tempDir()
    await writeFile(join(dir, 'settings.json'), '{}')
    await loadAll(dir, TODAY)
    expect(await readdir(dir)).toContain('meta.json')
  })

  it('opens a file with something TimeLedger never writes anyway and reports file and place', async () => {
    // The owner's own folder is never refused for this (only newer formats are).
    const dir = await tempDir()
    await saveDoc(dir, 'settings', defaultAppData(TODAY).settings)
    const day = { date: '2026-11-10', intervals: [{ start: 480, end: 600, kind: 'nap' }], allocations: [] }
    await writeFile(join(dir, 'days-2026.json'), JSON.stringify({ '2026-11-10': day }))
    const problems: unknown[] = []
    const data = await loadAll(dir, TODAY, undefined, (p) => problems.push(p))
    expect(data.days['2026']['2026-11-10']).toEqual(day)
    expect(problems).toEqual([
      { file: 'days-2026.json', place: 'days-2026.json › 2026-11-10 › intervals › 1 › kind' }
    ])
  })

  it('counts every TimeLedger document as data (meta.json, projects, week hours ...)', async () => {
    for (const name of ['meta.json', 'projects.json', 'weekAllocations.json', 'bookings.json']) {
      const dir = await tempDir()
      await writeFile(join(dir, name), '{}')
      expect(await hasAppData(dir)).toBe(true)
    }
    const other = await tempDir()
    await writeFile(join(other, 'notes.json'), '{}')
    expect(await hasAppData(other)).toBe(false)
  })
})
