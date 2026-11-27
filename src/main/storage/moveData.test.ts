import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { defaultAppData } from '@shared/defaults'
import { testProject } from '@shared/demo'
import { readStorageError } from '@shared/saving'
import { autoBackup } from './backup'
import { hasAppData, loadAll, saveDoc } from './dataStore'
import { moveDataDir } from './moveData'
import { POINTER_FILE, resolveDataDir, writeDataDirPointer } from './paths'
import { useTempDirs } from './testDir'

const tempDir = useTempDirs()
const TODAY = '2026-11-13'

const projectsDoc = (id: string) => ({ ...defaultAppData(TODAY).projects, projects: [testProject(id)] })

/** The storage error code of a rejected promise. */
async function codeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise
  } catch (err) {
    return readStorageError((err as Error).message)?.code
  }
  return undefined
}

async function pointerOf(userData: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(join(userData, POINTER_FILE), 'utf8'))
  } catch {
    return undefined
  }
}

describe('moveDataDir', () => {
  it('copies the data into an empty target, loads it and only then updates the pointer', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const target = join(await tempDir(), 'new-place')
    await saveDoc(current, 'projects', projectsDoc('mine'))
    await writeFile(join(current, 'notes.txt'), 'not ours')

    const result = await moveDataDir(current, target, userData, TODAY)
    expect(result.adopted).toBe(false)
    expect(result.data.projects.projects.map((p) => p.id)).toEqual(['mine'])
    expect((await readdir(target)).sort()).toEqual(['meta.json', 'projects.json'])
    expect((await readdir(current)).sort()).toEqual(['meta.json', 'notes.txt', 'projects.json'])
    expect((await resolveDataDir({ userDataDir: userData })).dataDir).toBe(target)
  })

  it('adopts a folder holding only projects (and meta.json) without overwriting it', async () => {
    // Review finding: a projects-only folder counted as empty and was overwritten.
    const userData = await tempDir()
    const current = await tempDir()
    const target = await tempDir()
    await saveDoc(current, 'projects', projectsDoc('source'))
    await saveDoc(target, 'projects', projectsDoc('target'))
    expect(await hasAppData(target)).toBe(true)
    expect(await autoBackup(target)).not.toBeNull()

    const result = await moveDataDir(current, target, userData, TODAY)
    expect(result.adopted).toBe(true)
    expect((await loadAll(target, TODAY)).projects.projects.map((p) => p.id)).toEqual(['target'])
  })

  it('refuses a newer-format folder before touching the pointer or the folder', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const target = await tempDir()
    await saveDoc(current, 'projects', projectsDoc('source'))
    await writeFile(join(target, 'meta.json'), JSON.stringify({ formatVersion: 99 }))
    await writeFile(join(target, 'days-2026.json'), '{"future":true}')

    expect(await codeOf(moveDataDir(current, target, userData, TODAY))).toBe('targetNewer')
    expect(await pointerOf(userData)).toBeUndefined()
    expect(await readFile(join(target, 'days-2026.json'), 'utf8')).toBe('{"future":true}')
    expect((await readdir(target)).sort()).toEqual(['days-2026.json', 'meta.json'])
  })

  it('refuses a partial folder (TimeLedger files without meta.json) and a foreign one', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const partial = await tempDir()
    const foreign = await tempDir()
    await writeFile(join(partial, 'settings.json'), '{}')
    await writeFile(join(foreign, 'holiday-photos.txt'), 'x')

    expect(await codeOf(moveDataDir(current, partial, userData, TODAY))).toBe('targetPartial')
    expect(await codeOf(moveDataDir(current, foreign, userData, TODAY))).toBe('targetForeign')
    expect(await readdir(foreign)).toEqual(['holiday-photos.txt'])
    expect(await pointerOf(userData)).toBeUndefined()
  })

  it('refuses a TimeLedger folder with an invalid document, naming file and place', async () => {
    const userData = await tempDir()
    const target = await tempDir()
    await writeFile(join(target, 'meta.json'), JSON.stringify({ formatVersion: 2 }))
    const day = { date: '2026-02-31', intervals: [], allocations: [] }
    await writeFile(join(target, 'days-2026.json'), JSON.stringify({ '2026-02-31': day }))
    try {
      await moveDataDir(null, target, userData, TODAY)
      expect.unreachable()
    } catch (err) {
      expect(readStorageError((err as Error).message)).toEqual({
        code: 'targetInvalid',
        params: { file: 'days-2026.json', place: 'days-2026.json › 2026-02-31' }
      })
    }
  })

  it('an empty folder is fine even with Windows desktop.ini; nothing is copied from an unusable folder', async () => {
    const userData = await tempDir()
    const target = await tempDir()
    await writeFile(join(target, 'desktop.ini'), '')
    const result = await moveDataDir(null, target, userData, TODAY)
    expect(result.adopted).toBe(false)
    expect(result.data).toEqual(defaultAppData(TODAY))
    expect(await readdir(target)).toEqual(['desktop.ini'])
  })

  it('copies our own data even when it fails the data check, and reports it', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const target = join(await tempDir(), 'new')
    await saveDoc(current, 'projects', projectsDoc('source'))
    await writeFile(join(current, 'days-2026.json'), '{"2026-13-01":{}}')
    const result = await moveDataDir(current, target, userData, TODAY)
    expect(result.problems).toEqual([{ file: 'days-2026.json', place: 'days-2026.json › 2026-13-01' }])
    expect((await resolveDataDir({ userDataDir: userData })).dataDir).toBe(target)
  })

  it('removes what it copied when the copy cannot be loaded, and keeps the old pointer', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const target = await tempDir()
    await saveDoc(current, 'projects', projectsDoc('source'))
    // The copy cannot load (here: a format marker of a newer version) - nothing may stay behind.
    await writeFile(join(current, 'meta.json'), JSON.stringify({ formatVersion: 99 }))
    await expect(moveDataDir(current, target, userData, TODAY)).rejects.toThrow(/newer/)
    expect(await readdir(target)).toEqual([])
    expect(await pointerOf(userData)).toBeUndefined()
  })
})

describe('the data folder pointer (config.json)', () => {
  it('uses the default until a pointer exists', async () => {
    const userData = await tempDir()
    expect(await resolveDataDir({ userDataDir: userData })).toEqual({
      dataDir: join(userData, 'data')
    })
    expect(await resolveDataDir({ userDataDir: userData, defaultDataDir: '/dev/data' })).toEqual({
      dataDir: '/dev/data'
    })
  })

  it('keeps other keys of the pointer file when it is written', async () => {
    const userData = await tempDir()
    await writeFile(join(userData, POINTER_FILE), JSON.stringify({ other: 1 }))
    expect((await resolveDataDir({ userDataDir: userData })).dataDir).toBe(join(userData, 'data'))
    const elsewhere = await tempDir()
    await writeDataDirPointer(userData, elsewhere)
    expect(JSON.parse(await readFile(join(userData, POINTER_FILE), 'utf8'))).toEqual({
      other: 1,
      dataDir: elsewhere
    })
    expect(await resolveDataDir({ userDataDir: userData })).toEqual({ dataDir: elsewhere })
  })

  it('reports a damaged pointer instead of starting empty, and leaves the file as it is', async () => {
    const userData = await tempDir()
    await writeFile(join(userData, POINTER_FILE), '{"dataDir": ')
    const resolved = await resolveDataDir({ userDataDir: userData })
    expect(resolved.problem).toEqual({
      code: 'pointerDamaged',
      path: join(userData, POINTER_FILE)
    })
    expect(await readdir(userData)).toEqual([POINTER_FILE])
  })

  it('reports a configured folder that does not exist (drive unplugged, not synced yet)', async () => {
    const userData = await tempDir()
    const gone = join(await tempDir(), 'OneDrive', 'TimeLedger')
    await writeFile(join(userData, POINTER_FILE), JSON.stringify({ dataDir: gone }))
    expect(await resolveDataDir({ userDataDir: userData })).toEqual({
      dataDir: gone,
      problem: { code: 'folderMissing', path: gone }
    })
    await mkdir(gone, { recursive: true })
    expect(await resolveDataDir({ userDataDir: userData })).toEqual({ dataDir: gone })
  })
})
