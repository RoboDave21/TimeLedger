import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { moveDataDir } from './moveData'
import { POINTER_FILE, resolveDataDir, writeDataDirPointer } from './paths'
import { useTempDirs } from './testDir'

const tempDir = useTempDirs()

describe('moveDataDir', () => {
  it('copies the data into an empty target and updates the pointer, keeping the old folder', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const target = join(await tempDir(), 'new-place')
    await writeFile(join(current, 'settings.json'), '{"a":1}')
    await writeFile(join(current, 'days-2026.json'), '{}')

    const result = await moveDataDir(current, target, userData)
    expect(result).toEqual({ dataDir: target, adopted: false })
    expect((await readdir(target)).sort()).toEqual(['days-2026.json', 'settings.json'])
    expect((await readdir(current)).sort()).toEqual(['days-2026.json', 'settings.json'])
    expect(await resolveDataDir({ userDataDir: userData })).toBe(target)
  })

  it('adopts a target that already holds TimeLedger data without overwriting it', async () => {
    const userData = await tempDir()
    const current = await tempDir()
    const target = await tempDir()
    await writeFile(join(current, 'settings.json'), '{"mine":true}')
    await writeFile(join(target, 'days-2025.json'), '{}')

    const result = await moveDataDir(current, target, userData)
    expect(result.adopted).toBe(true)
    expect(await readdir(target)).toEqual(['days-2025.json'])
  })
})

describe('paths', () => {
  it('uses the default until a pointer exists, and keeps other pointer keys', async () => {
    const userData = await tempDir()
    expect(await resolveDataDir({ userDataDir: userData })).toBe(join(userData, 'data'))
    expect(await resolveDataDir({ userDataDir: userData, defaultDataDir: '/dev/data' })).toBe(
      '/dev/data'
    )

    await writeFile(join(userData, POINTER_FILE), JSON.stringify({ other: 1 }))
    await writeDataDirPointer(userData, join(userData, 'elsewhere'))
    expect(JSON.parse(await readFile(join(userData, POINTER_FILE), 'utf8'))).toEqual({
      other: 1,
      dataDir: join(userData, 'elsewhere')
    })
    expect(await resolveDataDir({ userDataDir: userData })).toBe(join(userData, 'elsewhere'))
  })
})
