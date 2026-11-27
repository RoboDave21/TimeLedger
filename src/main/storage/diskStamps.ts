import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { isErrno } from './jsonFile'

/**
 * "Changed on disk?" (docs/features/data-storage.md "Changed on disk"): for
 * every data file TimeLedger read or wrote, its modification time, size and a
 * hash of its text. Before a save overwrites a file, the file on disk must
 * still be what TimeLedger last saw - otherwise someone else wrote it (the
 * other PC through OneDrive, an editor) and the save stops instead of
 * overwriting it silently. In memory only: a new start reads everything again.
 */

interface Stamp {
  mtimeMs: number
  size: number
  hash: string
}

const stamps = new Map<string, Stamp>()

const key = (file: string): string => resolve(file).toLowerCase()

export function textHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/** Remembers `file` as TimeLedger knows it now (just read or just written with `text`). */
export async function noteFile(file: string, text: string): Promise<void> {
  try {
    const s = await stat(file)
    stamps.set(key(file), { mtimeMs: s.mtimeMs, size: s.size, hash: textHash(text) })
  } catch (err) {
    if (!isErrno(err, 'ENOENT')) throw err
    stamps.delete(key(file))
  }
}

/** The file was removed by TimeLedger (an emptied year). */
export function forgetFile(file: string): void {
  stamps.delete(key(file))
}

/**
 * True when the file on disk is not what TimeLedger last read or wrote:
 *  - known file whose content differs (time / size changed and the text too);
 *  - a file TimeLedger never saw that has appeared since (e.g. a new year file synced in).
 * A missing file is never a conflict (nothing on disk to lose).
 */
export async function changedOnDisk(file: string): Promise<boolean> {
  let s
  try {
    s = await stat(file)
  } catch (err) {
    if (isErrno(err, 'ENOENT')) return false
    throw err
  }
  const known = stamps.get(key(file))
  if (!known) return true
  if (known.mtimeMs === s.mtimeMs && known.size === s.size) return false
  // A sync client may touch the time without changing anything: compare the text.
  const text = await readFile(file, 'utf8')
  if (textHash(text) !== known.hash) return true
  stamps.set(key(file), { ...known, mtimeMs: s.mtimeMs, size: s.size })
  return false
}

/** Tests: forget everything. */
export function clearDiskStamps(): void {
  stamps.clear()
}
