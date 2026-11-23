import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { useTempDirs } from '../storage/testDir'
import { crc32, isSafeEntryName, listFiles, unzipTo, zipFiles } from './zip'

const tempDir = useTempDirs()

async function sampleFolder(): Promise<string> {
  const root = await tempDir()
  mkdirSync(join(root, 'assets'))
  writeFileSync(join(root, 'index.html'), '<!doctype html><title>x</title>')
  writeFileSync(join(root, 'assets', 'app.js'), 'console.log("ä ö ü")\n'.repeat(200))
  writeFileSync(join(root, 'assets', 'logo.svg'), '<svg/>')
  return root
}

describe('screen package zip', () => {
  it('round-trips every file', async () => {
    const root = await sampleFolder()
    const names = listFiles(root)
    expect(names).toEqual(['assets/app.js', 'assets/logo.svg', 'index.html'])
    const zip = zipFiles(root, names)
    const dest = join(await tempDir(), 'out')
    expect(unzipTo(zip, dest)).toBe(3)
    for (const n of names)
      expect(readFileSync(join(dest, n)).equals(readFileSync(join(root, n)))).toBe(true)
  })

  it('gives the same zip for the same files', async () => {
    const root = await sampleFolder()
    expect(zipFiles(root, listFiles(root)).equals(zipFiles(root, listFiles(root)))).toBe(true)
  })

  it('refuses a damaged file', async () => {
    const root = await sampleFolder()
    const zip = zipFiles(root, listFiles(root))
    // A byte inside the first deflated file (after its 30-byte header and name).
    zip[30 + 'assets/app.js'.length + 2] ^= 0xff
    expect(() => unzipTo(zip, join(root, 'bad'))).toThrow()
  })

  it('refuses something that is not a package', async () => {
    const root = await tempDir()
    expect(() => unzipTo(Buffer.from('hello'), join(root, 'x'))).toThrow('not a screen package')
  })

  it('refuses a package without index.html', async () => {
    const root = await sampleFolder()
    const zip = zipFiles(root, ['assets/app.js'])
    const dest = join(root, 'out')
    expect(() => unzipTo(zip, dest)).toThrow('index.html')
    expect(existsSync(join(dest, 'assets', 'app.js'))).toBe(true)
  })

  it('allows only plain relative names', () => {
    expect(isSafeEntryName('assets/index-AB12.js')).toBe(true)
    expect(isSafeEntryName('../evil.js')).toBe(false)
    expect(isSafeEntryName('C:/Windows/x')).toBe(false)
    expect(isSafeEntryName('a\\b')).toBe(false)
    expect(isSafeEntryName('/abs')).toBe(false)
  })

  it('computes the standard CRC-32', () => {
    expect(crc32(Buffer.from('123456789'))).toBe(0xcbf43926)
  })
})
