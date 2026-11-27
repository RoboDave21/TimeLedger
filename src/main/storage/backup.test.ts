import { mkdir, readdir, rmdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { autoBackup, createBackup, listBackups, pruneBackups } from './backup'
import { useTempDirs } from './testDir'

const tempDir = useTempDirs()

async function dataFolder(): Promise<string> {
  const dir = await tempDir()
  await writeFile(join(dir, 'settings.json'), '{}')
  await writeFile(join(dir, 'days-2026.json'), '{}')
  await writeFile(join(dir, 'notes.txt'), 'not copied')
  return dir
}

describe('backup', () => {
  it('copies every json file into a timestamped folder', async () => {
    const dir = await dataFolder()
    const path = await createBackup(dir, new Date(2026, 10, 13, 9, 5, 7))
    expect(path).toBe(join(dir, 'backups', '2026-11-13_090507'))
    expect((await readdir(path)).sort()).toEqual(['days-2026.json', 'settings.json'])
  })

  it('does not overwrite a backup made in the same second', async () => {
    const dir = await dataFolder()
    const now = new Date(2026, 10, 13, 9, 5, 7)
    await createBackup(dir, now)
    expect(await createBackup(dir, now)).toBe(join(dir, 'backups', '2026-11-13_090507-2'))
  })

  it('auto backup skips empty folders and recent backups', async () => {
    const empty = await tempDir()
    expect(await autoBackup(empty, new Date(2026, 10, 13, 8))).toBeNull()

    const dir = await dataFolder()
    expect(await autoBackup(dir, new Date(2026, 10, 13, 8))).not.toBeNull()
    // 19 hours later: still recent
    expect(await autoBackup(dir, new Date(2026, 10, 14, 3))).toBeNull()
    // 21 hours later: due
    expect(await autoBackup(dir, new Date(2026, 10, 14, 5))).not.toBeNull()
    expect(await listBackups(dir)).toHaveLength(2)
  })

  it('prunes to the newest 14 backups and ignores foreign folders', async () => {
    const dir = await dataFolder()
    for (let day = 1; day <= 16; day++) {
      await mkdir(join(dir, 'backups', `2026-10-${String(day).padStart(2, '0')}_080000`), {
        recursive: true
      })
    }
    await mkdir(join(dir, 'backups', 'keep-me'))
    await autoBackup(dir, new Date(2026, 10, 13, 8))
    const names = await listBackups(dir)
    expect(names).toHaveLength(14)
    expect(names[0]).toBe('2026-10-04_080000')
    expect(names[13]).toBe('2026-11-13_080000')
    expect(await readdir(join(dir, 'backups'))).toContain('keep-me')
  })

  it('pruneBackups keeps everything when there are few', async () => {
    const dir = await dataFolder()
    await createBackup(dir, new Date(2026, 0, 1))
    await pruneBackups(dir, 14)
    expect(await listBackups(dir)).toHaveLength(1)
  })

  it('is complete or not there: a failed copy leaves no backup and the next start makes one', async () => {
    // Review finding: a half-copied backup counted as the newest one and suppressed the next.
    const dir = await dataFolder()
    const obstruction = join(dir, 'sample.json')
    await mkdir(obstruction)
    const now = new Date(2026, 10, 27, 12, 0, 0)
    await expect(createBackup(dir, now)).rejects.toThrow()
    expect(await listBackups(dir)).toEqual([])
    expect(await readdir(join(dir, 'backups'))).toEqual([])
    await rmdir(obstruction)
    const next = await autoBackup(dir, new Date(now.getTime() + 3600_000))
    expect(next).not.toBeNull()
    expect((await readdir(next!)).sort()).toEqual(['days-2026.json', 'settings.json'])
  })

  it('backs up a folder holding only projects or week hours (every TimeLedger document counts)', async () => {
    const dir = await tempDir()
    await writeFile(join(dir, 'weekAllocations.json'), '{}')
    expect(await autoBackup(dir, new Date(2026, 10, 27))).not.toBeNull()
  })
})
