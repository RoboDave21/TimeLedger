import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { useTempDirs } from '../storage/testDir'
import { parseManifest, screenFileName } from '@shared/updates'
import { crc32, isSafeEntryName, listFiles, MAX_ENTRY_BYTES, unzipTo, zipFiles } from './zip'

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

  // The reproduction of the 0.5.2 review (KI-2, D-2): device names passed, a 10 GB manifest too.
  it('refuses Windows device names and a manifest of 10 GB (review D-2)', () => {
    expect(isSafeEntryName('../evil.js')).toBe(false)
    expect(isSafeEntryName('C:/evil.js')).toBe(false)
    expect(isSafeEntryName('sub\\evil.js')).toBe(false)
    expect(isSafeEntryName('/abs.js')).toBe(false)
    expect(isSafeEntryName('NUL.js')).toBe(false)
    expect(isSafeEntryName('CON/index.html')).toBe(false)
    for (const n of ['prn', 'Aux.txt', 'com1', 'COM9.js', 'lpt1.x', 'assets/nul', 'a.js.'])
      expect(isSafeEntryName(n)).toBe(false)
    // Only whole segments count: names that merely start like a device stay allowed.
    for (const n of ['console.js', 'assets/conf.js', 'nullish.js', 'com10.js', 'auxiliary.css'])
      expect(isSafeEntryName(n)).toBe(true)
    const huge = parseManifest({
      version: '0.5.3',
      needsApp: '0.5.2',
      needsHash: 'a'.repeat(64),
      file: screenFileName('0.5.3'),
      size: 10 * 1024 * 1024 * 1024,
      sha512: 'b'.repeat(128)
    })
    expect(huge).toBeNull()
  })

  /** The zip of one file of `bytes` zeros, plus where its directory entry starts. */
  async function zeroZip(bytes: number): Promise<{ zip: Buffer; cd: number; root: string }> {
    const root = await tempDir()
    writeFileSync(join(root, 'index.html'), Buffer.alloc(bytes))
    const zip = zipFiles(root, ['index.html'])
    return { zip, cd: zip.readUInt32LE(zip.length - 22 + 16), root }
  }

  it('inflates no more than the declared size (a zip bomb stops there)', async () => {
    const { zip, cd, root } = await zeroZip(4 * 1024 * 1024)
    zip.writeUInt32LE(10, cd + 24) // declared: 10 bytes
    expect(() => unzipTo(zip, join(root, 'out'))).toThrow('damaged file')
  })

  it('refuses a declared size above the limit before inflating', async () => {
    const { zip, cd, root } = await zeroZip(100)
    zip.writeUInt32LE(MAX_ENTRY_BYTES + 1, cd + 24)
    expect(() => unzipTo(zip, join(root, 'out'))).toThrow('too large')
  })

  it('refuses offsets and lengths outside the zip', async () => {
    const a = await zeroZip(100)
    a.zip.writeUInt32LE(0x7fffffff, a.cd + 20) // compressed length
    expect(() => unzipTo(a.zip, join(a.root, 'out'))).toThrow('broken package entry')
    const b = await zeroZip(100)
    b.zip.writeUInt16LE(60000, b.cd + 28) // name length
    expect(() => unzipTo(b.zip, join(b.root, 'out'))).toThrow('broken package directory')
    const c = await zeroZip(100)
    c.zip.writeUInt32LE(0x7fffffff, c.cd + 42) // local header offset
    expect(() => unzipTo(c.zip, join(c.root, 'out'))).toThrow('broken package entry')
  })

  it('computes the standard CRC-32', () => {
    expect(crc32(Buffer.from('123456789'))).toBe(0xcbf43926)
  })
})
