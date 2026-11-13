import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readJson, removeFile, writeJsonAtomic } from './jsonFile'
import { useTempDirs } from './testDir'

const tempDir = useTempDirs()

describe('jsonFile', () => {
  it('returns undefined for a missing file', async () => {
    const dir = await tempDir()
    expect(await readJson(join(dir, 'nope.json'))).toBeUndefined()
  })

  it('round-trips pretty-printed JSON and creates the folder', async () => {
    const dir = await tempDir()
    const file = join(dir, 'sub', 'a.json')
    await writeJsonAtomic(file, { a: 1, list: [1, 2] })
    expect(await readJson(file)).toEqual({ a: 1, list: [1, 2] })
    expect(await readFile(file, 'utf8')).toContain('\n  "a": 1')
  })

  it('leaves no temp files behind', async () => {
    const dir = await tempDir()
    await writeJsonAtomic(join(dir, 'a.json'), { a: 1 })
    expect(await readdir(dir)).toEqual(['a.json'])
  })

  it('queues writes to the same file so the last one wins', async () => {
    const dir = await tempDir()
    const file = join(dir, 'a.json')
    await Promise.all(Array.from({ length: 20 }, (_, i) => writeJsonAtomic(file, { i })))
    expect(await readJson(file)).toEqual({ i: 19 })
    expect(await readdir(dir)).toEqual(['a.json'])
  })

  it('moves an unparsable file aside and reports it', async () => {
    const dir = await tempDir()
    const file = join(dir, 'settings.json')
    await writeFile(file, '{ broken', 'utf8')
    const reported: string[] = []
    expect(await readJson(file, (p) => reported.push(p))).toBeUndefined()
    const names = await readdir(dir)
    expect(names).toHaveLength(1)
    expect(names[0]).toMatch(/^settings\.json\.corrupt-\d{4}-\d{2}-\d{2}_\d{6}$/)
    expect(reported).toEqual([join(dir, names[0])])
  })

  it('accepts a byte order mark', async () => {
    const dir = await tempDir()
    const file = join(dir, 'a.json')
    await writeFile(file, '﻿{"a":1}', 'utf8')
    expect(await readJson(file)).toEqual({ a: 1 })
  })

  it('removeFile ignores missing files', async () => {
    const dir = await tempDir()
    await expect(removeFile(join(dir, 'x.json'))).resolves.toBeUndefined()
  })
})
