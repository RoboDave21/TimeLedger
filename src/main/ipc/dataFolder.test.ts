import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { defaultAppData } from '@shared/defaults'
import type { SystemInfo } from '@shared/ipc'
import type { AppData } from '@shared/types'
import { dayEntry } from '@shared/demo'
import { readStorageError, type FolderSwitch, type SaveChanges } from '@shared/saving'
import { createMainContext, type MainContext } from '../mainContext'
import { saveDays } from '../storage/dataStore'
import { useTempDirs } from '../storage/testDir'
import { dataHandlers } from './dataHandlers'
import { systemHandlers } from './systemHandlers'

const dialog = vi.hoisted(() => ({ chosen: '' }))
vi.mock('./dialogs', () => ({ askOpenPath: async () => dialog.chosen }))
vi.mock('electron', () => ({ app: { getVersion: () => 'test' }, clipboard: {}, shell: {} }))

const tempDir = useTempDirs()
const DAY = '2026-11-16'

function handlers(ctx: MainContext) {
  const all = { ...dataHandlers(ctx), ...systemHandlers(ctx) }
  return {
    loadAll: () => all.loadAll() as Promise<AppData>,
    save: (changes: SaveChanges) => all.saveChanges(changes) as Promise<void>,
    choose: () => all.chooseDataFolder() as Promise<FolderSwitch | null>
  }
}

async function codeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise
  } catch (err) {
    return readStorageError((err as Error).message)?.code
  }
  return undefined
}

const noteChange = (note: string): SaveChanges => ({
  docs: {},
  days: { '2026': { [DAY]: dayEntry(DAY, [], { note }) } }
})

describe('choosing another data folder (IPC)', () => {
  it('a refused newer folder never receives writes; the app stays on the old folder', async () => {
    // Review finding: the pointer and the active folder changed before the check.
    const userData = await tempDir()
    const source = await tempDir()
    const target = await tempDir()
    await saveDays(source, '2026', { [DAY]: dayEntry(DAY, [], { note: 'Source' }) })
    await writeFile(join(target, 'meta.json'), JSON.stringify({ formatVersion: 99 }))
    const future = JSON.stringify({ [DAY]: { note: 'Future data' } })
    await writeFile(join(target, 'days-2026.json'), future)
    const ctx = createMainContext(userData, source, false)
    const api = handlers(ctx)
    await api.loadAll()

    dialog.chosen = target
    expect(await codeOf(api.choose())).toBe('targetNewer')
    expect(ctx.dataDir).toBe(source)
    await api.save(noteChange('Next source edit'))
    expect(await readFile(join(target, 'days-2026.json'), 'utf8')).toBe(future)
    const sourceDays = JSON.parse(await readFile(join(source, 'days-2026.json'), 'utf8'))
    expect(sourceDays[DAY].note).toBe('Next source edit')
    expect(await readdir(userData)).toEqual([])
  })

  it('a successful switch returns the new folder data and writes there from then on', async () => {
    const userData = await tempDir()
    const source = await tempDir()
    const target = join(await tempDir(), 'OneDrive')
    await saveDays(source, '2026', { [DAY]: dayEntry(DAY, [], { note: 'Source' }) })
    const ctx = createMainContext(userData, source, false)
    const api = handlers(ctx)
    await api.loadAll()
    dialog.chosen = target
    const result = await api.choose()
    expect(result?.adopted).toBe(false)
    expect(result?.data.days['2026'][DAY].note).toBe('Source')
    expect(ctx.dataDir).toBe(target)
    await api.save(noteChange('After the move'))
    const moved = JSON.parse(await readFile(join(target, 'days-2026.json'), 'utf8'))
    expect(moved[DAY].note).toBe('After the move')
  })
})

describe('own data that fails the data check (IPC)', () => {
  it('is opened anyway, reported, and backed up once before the first save', async () => {
    const userData = await tempDir()
    const dir = await tempDir()
    await saveDays(dir, '2026', {})
    const odd = { [DAY]: { ...dayEntry(DAY, []), absence: { type: 'holiday' } } }
    await writeFile(join(dir, 'days-2026.json'), JSON.stringify(odd))
    const ctx = createMainContext(userData, dir, false)
    const api = handlers(ctx)
    const all = systemHandlers(ctx)
    expect((await api.loadAll()).days['2026'][DAY].absence).toEqual({ type: 'holiday' })
    expect(((await all.getSystemInfo()) as SystemInfo).dataProblems).toEqual([
      { file: 'days-2026.json', place: `days-2026.json › ${DAY} › absence › type` }
    ])
    expect(await readdir(dir)).not.toContain('backups')
    await api.save(noteChange('first save'))
    const backups = await readdir(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    // The backup holds the folder as it was before the save.
    const saved = JSON.parse(await readFile(join(dir, 'backups', backups[0], 'days-2026.json'), 'utf8'))
    expect(saved).toEqual(odd)
    await api.save(noteChange('second save'))
    expect(await readdir(join(dir, 'backups'))).toHaveLength(1)
  })
})

describe('a data folder that cannot be used (IPC)', () => {
  it('a missing configured folder is reported, nothing is created; it works once it is back', async () => {
    const userData = await tempDir()
    const gone = join(await tempDir(), 'D-drive', 'TimeLedger')
    const ctx = createMainContext(userData, gone, false, { code: 'folderMissing', path: gone })
    const api = handlers(ctx)
    expect(await codeOf(api.loadAll())).toBe('folderMissing')
    expect(await codeOf(api.save(noteChange('x')))).toBe('folderMissing')
    await mkdir(gone, { recursive: true })
    expect((await api.loadAll()).days).toEqual({})
  })

  it('a folder that disappears while the app runs is not created again by a save', async () => {
    const userData = await tempDir()
    const dir = join(await tempDir(), 'data')
    await saveDays(dir, '2026', {})
    await writeFile(join(dir, 'settings.json'), JSON.stringify(defaultAppData(DAY).settings))
    const ctx = createMainContext(userData, dir, false)
    const api = handlers(ctx)
    await api.loadAll()
    await rm(dir, { recursive: true })
    expect(await codeOf(api.save(noteChange('x')))).toBe('folderGone')
    expect(await readdir(join(dir, '..'))).toEqual([])
  })

  it('a fresh installation (no folder yet) may create its folder with the first save', async () => {
    const dir = join(await tempDir(), 'data')
    const ctx = createMainContext(await tempDir(), dir, false)
    const api = handlers(ctx)
    await api.loadAll()
    await api.save(noteChange('first'))
    expect((await readdir(dir)).sort()).toEqual(['days-2026.json', 'meta.json'])
  })

  it('choosing a folder from the load error screen copies nothing from the unusable one', async () => {
    const userData = await tempDir()
    const fallback = await tempDir()
    await saveDays(fallback, '2026', { [DAY]: dayEntry(DAY, [], { note: 'Old default folder' }) })
    const ctx = createMainContext(userData, fallback, false, {
      code: 'pointerDamaged',
      path: join(userData, 'config.json')
    })
    const api = handlers(ctx)
    expect(await codeOf(api.loadAll())).toBe('pointerDamaged')
    dialog.chosen = await tempDir()
    const result = await api.choose()
    expect(result?.data.days).toEqual({})
    expect(await readdir(dialog.chosen)).toEqual([])
    expect((await api.loadAll()).days).toEqual({})
  })
})
