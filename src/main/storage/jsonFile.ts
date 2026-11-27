import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { fileTimestamp } from './timestamp'

/**
 * Safe JSON file access. Writes go to a temp file first, which is flushed to
 * the disk (fsync) and then renamed over the target, so neither a crash nor a
 * power cut leaves a half-written or empty data file behind.
 */

/** Called whenever a corrupt file was moved aside (used to warn the user). */
export type CorruptFileListener = (renamedTo: string) => void

/**
 * Reads and parses a JSON file. Missing file -> undefined. A file that cannot be
 * parsed is renamed to `<name>.corrupt-<timestamp>` (kept for manual recovery)
 * and undefined is returned, so the app can start with defaults.
 */
export async function readJson(file: string, onCorrupt?: CorruptFileListener): Promise<unknown> {
  return (await readJsonFile(file, onCorrupt))?.value
}

/** Like readJson, with the text as read (for the disk stamps). undefined = missing or corrupt. */
export async function readJsonFile(
  file: string,
  onCorrupt?: CorruptFileListener
): Promise<{ value: unknown; text: string } | undefined> {
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch (err) {
    if (isErrno(err, 'ENOENT')) return undefined
    throw err
  }
  try {
    // Tolerate a UTF-8 byte order mark written by other editors.
    return { value: JSON.parse(text.replace(/^﻿/, '')), text }
  } catch {
    const target = join(dirname(file), `${basename(file)}.corrupt-${fileTimestamp(new Date())}`)
    await rename(file, target)
    console.warn(`[storage] ${file} is not valid JSON; moved to ${target}`)
    onCorrupt?.(target)
    return undefined
  }
}

/** The text written for a JSON value (pretty-printed, one value per line). */
export function jsonText(value: unknown): string {
  return JSON.stringify(value, null, 2) + '\n'
}

// One promise chain per file path: writes to the same file run strictly one after another.
const queues = new Map<string, Promise<void>>()
let tempCounter = 0

/** Writes pretty-printed JSON atomically (temp file + rename). Same-file writes are queued. */
export function writeJsonAtomic(file: string, value: unknown): Promise<void> {
  return writeTextAtomic(file, jsonText(value))
}

/** Writes text atomically (temp file, fsync, rename); for exported files too. Queued per file. */
export function writeTextAtomic(file: string, text: string): Promise<void> {
  return enqueue(file, () => writeAndRename(file, text))
}

/** Deletes a file if it exists. Queued with the writes of the same file. */
export function removeFile(file: string): Promise<void> {
  return enqueue(file, async () => {
    try {
      await unlink(file)
    } catch (err) {
      if (!isErrno(err, 'ENOENT')) throw err
    }
  })
}

/** Runs `task` after every earlier write / removal of the same file. */
export function enqueue(file: string, task: () => Promise<void>): Promise<void> {
  const previous = queues.get(file) ?? Promise.resolve()
  // Run after the previous task whether it failed or not; its caller got its own error.
  const next = previous.catch(() => undefined).then(task)
  queues.set(file, next)
  const cleanup = (): void => {
    if (queues.get(file) === next) queues.delete(file)
  }
  next.then(cleanup, cleanup)
  return next
}

async function writeAndRename(file: string, text: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  const temp = tempNameFor(file)
  try {
    await writeDurable(temp, text)
    await renameWithRetry(temp, file)
  } catch (err) {
    await unlink(temp).catch(() => undefined)
    throw err
  }
}

/** A temp file name next to `file` ("<file>.<pid>.<n>.tmp"). */
export function tempNameFor(file: string): string {
  return `${file}.${process.pid}.${++tempCounter}.tmp`
}

/** Writes the text and flushes it to the disk (fsync) before returning. */
export async function writeDurable(file: string, text: string): Promise<void> {
  const handle = await open(file, 'w')
  try {
    await handle.writeFile(text, 'utf8')
    await handle.sync()
  } finally {
    await handle.close()
  }
}

/**
 * On Windows a rename can fail briefly while a virus scanner or a sync client
 * (OneDrive) holds the target open. Retry a few times before giving up.
 */
export async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(from, to)
      return
    } catch (err) {
      const busy = isErrno(err, 'EPERM') || isErrno(err, 'EBUSY') || isErrno(err, 'EACCES')
      if (!busy || attempt >= 5) throw err
      await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)))
    }
  }
}

export function isErrno(err: unknown, code: string): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === code
}
