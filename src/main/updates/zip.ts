/**
 * The zip of the screen package, written and read here without a dependency
 * (the same approach as the Drafting Tool's toolpack.js): every file deflated
 * with zlib, a fixed date so the same files give the same zip, every entry
 * checked against its CRC-32 when unpacked. Only plain Node imports on purpose:
 * the release script (scripts/release/packScreen.mts) runs this file directly.
 * Unpacking never trusts the zip: every offset is checked before it is read,
 * sizes are capped (one file, all files, the zip itself) and inflating stops at
 * the size the zip declares, names must be plain relative paths without
 * Windows device names.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { deflateRawSync, inflateRawSync } from 'node:zlib'

const CRC_TABLE = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

export function crc32(buf: Uint8Array): number {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

export function sha512(buf: Uint8Array): string {
  return createHash('sha512').update(buf).digest('hex')
}

/** Every file under `root`, as '/'-separated relative paths, sorted. */
export function listFiles(root: string): string[] {
  const out: string[] = []
  const walk = (rel: string): void => {
    const abs = rel ? join(root, rel) : root
    if (statSync(abs).isDirectory()) {
      for (const name of readdirSync(abs).sort()) walk(rel ? `${rel}/${name}` : name)
    } else out.push(rel)
  }
  walk('')
  return out
}

/** The largest zip unpacked (the screen package is about 1 MB today). */
export const MAX_ZIP_BYTES = 32 * 1024 * 1024
/** The largest single file inside, and all files together, unpacked. */
export const MAX_ENTRY_BYTES = 64 * 1024 * 1024
export const MAX_UNZIPPED_BYTES = 128 * 1024 * 1024

/** CON, PRN, AUX, NUL, COM1-9, LPT1-9: Windows opens a device instead of a file, with or without an extension. */
const DEVICE_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i

/**
 * Only plain relative paths inside a package: no "..", no drive letters, no
 * backslashes, no Windows device names, no segment ending in "." (Windows
 * drops it, so "a.js." would become "a.js").
 */
export function isSafeEntryName(name: string): boolean {
  return (
    /^[A-Za-z0-9._@+-]+(\/[A-Za-z0-9._@+-]+)*$/.test(name) &&
    !name.split('/').some((s) => s === '..' || s === '.' || s.endsWith('.') || DEVICE_NAME.test(s))
  )
}

const DOS_DATE = 0x5c21 // 2026-01-01
const UTF8_FLAG = 0x0800

/** The zip of the given files under `root`. */
export function zipFiles(root: string, names: readonly string[]): Buffer {
  const parts: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const name of names) {
    if (!isSafeEntryName(name)) throw new Error(`unexpected file name: ${name}`)
    const data = readFileSync(join(root, name))
    const comp = deflateRawSync(data, { level: 9 })
    const n = Buffer.from(name, 'utf8')
    const crc = crc32(data)
    const h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0)
    h.writeUInt16LE(20, 4)
    h.writeUInt16LE(UTF8_FLAG, 6)
    h.writeUInt16LE(8, 8)
    h.writeUInt16LE(0, 10)
    h.writeUInt16LE(DOS_DATE, 12)
    h.writeUInt32LE(crc, 14)
    h.writeUInt32LE(comp.length, 18)
    h.writeUInt32LE(data.length, 22)
    h.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0)
    c.writeUInt16LE(20, 4)
    c.writeUInt16LE(20, 6)
    c.writeUInt16LE(UTF8_FLAG, 8)
    c.writeUInt16LE(8, 10)
    c.writeUInt16LE(0, 12)
    c.writeUInt16LE(DOS_DATE, 14)
    c.writeUInt32LE(crc, 16)
    c.writeUInt32LE(comp.length, 20)
    c.writeUInt32LE(data.length, 24)
    c.writeUInt16LE(n.length, 28)
    c.writeUInt32LE(offset, 42)
    parts.push(h, n, comp)
    central.push(c, n)
    offset += 30 + n.length + comp.length
  }
  const cd = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(names.length, 8)
  end.writeUInt16LE(names.length, 10)
  end.writeUInt32LE(cd.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, cd, end])
}

/**
 * Unpacks a zip made by zipFiles() into `dest`, which must not exist yet.
 * Throws on anything unexpected (unknown layout, unsafe name, damaged file,
 * no index.html); the caller then deletes the half-written folder.
 */
export function unzipTo(buf: Buffer, dest: string): number {
  const e = buf.length - 22
  if (e < 0 || buf.readUInt32LE(e) !== 0x06054b50) throw new Error('not a screen package')
  if (buf.length > MAX_ZIP_BYTES) throw new Error('the screen package is too large')
  const count = buf.readUInt16LE(e + 10)
  let p = buf.readUInt32LE(e + 16)
  let total = 0
  mkdirSync(dest, { recursive: false })
  for (let i = 0; i < count; i++) {
    // The directory lies before the end record; every field is read only inside it.
    if (p + 46 > e || buf.readUInt32LE(p) !== 0x02014b50)
      throw new Error('broken package directory')
    const method = buf.readUInt16LE(p + 10)
    const crc = buf.readUInt32LE(p + 16)
    const clen = buf.readUInt32LE(p + 20)
    const size = buf.readUInt32LE(p + 24)
    const nlen = buf.readUInt16LE(p + 28)
    const xlen = buf.readUInt16LE(p + 30)
    const klen = buf.readUInt16LE(p + 32)
    const at = buf.readUInt32LE(p + 42)
    if (p + 46 + nlen > e) throw new Error('broken package directory')
    const name = buf.toString('utf8', p + 46, p + 46 + nlen)
    p += 46 + nlen + xlen + klen
    if (!isSafeEntryName(name)) throw new Error(`unexpected name in package: ${name}`)
    if (size > MAX_ENTRY_BYTES || (total += size) > MAX_UNZIPPED_BYTES)
      throw new Error(`the screen package is too large: ${name}`)
    if (at + 30 > e || buf.readUInt32LE(at) !== 0x04034b50) throw new Error('broken package entry')
    const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28)
    if (start + clen > e) throw new Error(`broken package entry: ${name}`)
    const raw = buf.subarray(start, start + clen)
    const data = method === 8 ? inflate(raw, size) : method === 0 ? raw : null
    if (!data || data.length !== size || crc32(data) !== crc)
      throw new Error(`damaged file in package: ${name}`)
    const out = join(dest, ...name.split('/'))
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, data)
  }
  if (!existsSync(join(dest, 'index.html'))) throw new Error('package without index.html')
  return count
}

/** Inflates at most the declared size (a "zip bomb" stops there); null = damaged. */
function inflate(raw: Buffer, size: number): Buffer | null {
  try {
    return inflateRawSync(raw, { maxOutputLength: Math.max(size, 1) })
  } catch {
    return null
  }
}
