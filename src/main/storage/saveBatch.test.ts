import { mkdir, readdir, readFile, rm, rmdir, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defaultAppData } from '@shared/defaults'
import { dayEntry, testProject } from '@shared/demo'
import { readStorageError } from '@shared/saving'
import { changeFiles, loadAll, saveChanges, saveDays, saveDoc } from './dataStore'
import { JOURNAL_FILE } from './saveBatch'
import { useTempDirs } from './testDir'

const tempDir = useTempDirs()
const TODAY = '2026-11-16'
const DAY = '2026-11-16'

const projects = (id: string) => ({ ...defaultAppData(TODAY).projects, projects: [testProject(id)] })

async function codeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise
  } catch (err) {
    return readStorageError((err as Error).message)?.code
  }
  return undefined
}

describe('one change, one save', () => {
  it('writes days first, the projects next, settings and bookings last', () => {
    const data = defaultAppData(TODAY)
    const files = changeFiles({
      docs: {
        bookings: data.bookings,
        settings: data.settings,
        projects: data.projects,
        holidays: data.holidays
      },
      days: { '2026': { [DAY]: dayEntry(DAY, []) }, '2025': {} }
    })
    expect(files.map((f) => f.name)).toEqual([
      'days-2025.json',
      'days-2026.json',
      'projects.json',
      'holidays.json',
      'settings.json',
      'bookings.json'
    ])
    expect(files[0].text).toBeNull()
  })

  it('a change cut off after its journal is finished at the next load (never a mixed ledger)', async () => {
    // Review finding: new projects on disk next to old hours pointing at a removed project.
    const dir = await tempDir()
    await saveDoc(dir, 'projects', projects('old'))
    await saveDays(dir, '2026', { [DAY]: dayEntry(DAY, [], { allocations: [{ projectId: 'old', hc: 225 }] }) })
    // projects.json cannot be replaced for a moment (here: a folder in its way).
    const blocked = join(dir, 'projects.json')
    await rm(blocked)
    await mkdir(blocked)
    const change = { docs: { projects: projects('new') }, days: { '2026': {} } }
    await expect(saveChanges(dir, change, { overwrite: true })).rejects.toThrow()
    expect(await readdir(dir)).toContain(JOURNAL_FILE)
    // The obstacle is gone again; the next start finishes the change.
    await rmdir(blocked)
    const reopened = await loadAll(dir, TODAY)
    expect(reopened.projects.projects.map((p) => p.id)).toEqual(['new'])
    expect(reopened.days['2026']).toBeUndefined()
    expect(await readdir(dir)).not.toContain(JOURNAL_FILE)
  })

  it('finishes a journal left by a crash (temp files complete, journal written)', async () => {
    const dir = await tempDir()
    await saveDoc(dir, 'projects', projects('old'))
    await writeFile(join(dir, 'projects.json.1.1.tmp'), JSON.stringify(projects('new')))
    await writeFile(
      join(dir, JOURNAL_FILE),
      JSON.stringify({ entries: [{ name: 'projects.json', temp: 'projects.json.1.1.tmp' }] })
    )
    expect((await loadAll(dir, TODAY)).projects.projects.map((p) => p.id)).toEqual(['new'])
    expect((await readdir(dir)).sort()).toEqual(['meta.json', 'projects.json'])
  })
})

describe('changed on disk (OneDrive, the other PC)', () => {
  it('does not overwrite a file changed since it was read: keeps both and stops', async () => {
    const dir = await tempDir()
    await saveDays(dir, '2026', { '2026-11-02': dayEntry('2026-11-02', [], { note: 'First' }) })
    await loadAll(dir, TODAY)
    // The other PC's version arrives through the sync.
    const theirs = JSON.stringify({ '2026-11-02': dayEntry('2026-11-02', [], { note: 'Other PC' }) })
    await writeFile(join(dir, 'days-2026.json'), theirs)
    const mine = { [DAY]: dayEntry(DAY, [], { note: 'Mine' }) }

    expect(await codeOf(saveDays(dir, '2026', mine))).toBe('conflict')
    expect(await readFile(join(dir, 'days-2026.json'), 'utf8')).toBe(theirs)
    const copy = (await readdir(dir)).find((n) => n.startsWith('days-2026.conflict-'))
    expect(copy).toBeDefined()
    expect(JSON.parse(await readFile(join(dir, copy!), 'utf8'))[DAY].note).toBe('Mine')
    // The copy is never read as data.
    expect(Object.keys((await loadAll(dir, TODAY)).days['2026'])).toEqual(['2026-11-02'])
  })

  it('"keep my version" overwrites; a new read makes the next save normal again', async () => {
    const dir = await tempDir()
    await saveDays(dir, '2026', {})
    await saveDoc(dir, 'settings', defaultAppData(TODAY).settings)
    await writeFile(join(dir, 'settings.json'), '{"changed":"elsewhere"}')
    const settings = defaultAppData(TODAY).settings
    expect(await codeOf(saveDoc(dir, 'settings', settings))).toBe('conflict')
    await saveChanges(dir, { docs: { settings }, days: {} }, { overwrite: true })
    expect(JSON.parse(await readFile(join(dir, 'settings.json'), 'utf8'))).toEqual(settings)
    await saveDoc(dir, 'settings', settings)
  })

  it('a year file that appeared since the start (synced in) is not overwritten either', async () => {
    const dir = await tempDir()
    await loadAll(dir, TODAY)
    await writeFile(join(dir, 'days-2027.json'), '{}')
    expect(await codeOf(saveDays(dir, '2027', { '2027-01-04': dayEntry('2027-01-04', []) }))).toBe(
      'conflict'
    )
  })

  it('a file only touched (same text, new time) is no conflict', async () => {
    const dir = await tempDir()
    await saveDays(dir, '2026', { [DAY]: dayEntry(DAY, [], { note: 'a' }) })
    const later = new Date(Date.now() + 60_000)
    await utimes(join(dir, 'days-2026.json'), later, later)
    await saveDays(dir, '2026', { [DAY]: dayEntry(DAY, [], { note: 'b' }) })
    expect((await loadAll(dir, TODAY)).days['2026'][DAY].note).toBe('b')
  })
})
