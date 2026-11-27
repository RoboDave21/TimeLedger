import { mkdir, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { storageError } from '@shared/saving'
import { changedOnDisk, forgetFile, noteFile } from './diskStamps'
import {
  enqueue,
  isErrno,
  readJson,
  renameWithRetry,
  tempNameFor,
  writeDurable,
  writeJsonAtomic
} from './jsonFile'
import { isPlainObject } from './normalize'
import { fileTimestamp } from './timestamp'

/**
 * One change = one save (docs/features/data-storage.md "One change, one
 * save"). All files of a change are first written to temp files and flushed
 * to the disk; then a small journal lists them; then each temp file is
 * renamed over its file in the given order; then the journal goes. A crash
 * before the journal changes nothing; a crash after it is finished at the next
 * load or save (`finishJournal`), so a change is never left half on disk.
 */

export const JOURNAL_FILE = 'save-journal.json'

/** Queue key of the batches of one folder (not a file; the journal file has its own queue). */
const batchLock = (dataDir: string): string => join(dataDir, '<batch>')

/** One file of a change: its name in the data folder and its text (null = remove the file). */
export interface BatchFile {
  name: string
  text: string | null
}

interface JournalEntry {
  name: string
  /** Temp file holding the new text; missing = remove `name`. */
  temp?: string
}

export interface BatchOptions {
  /** Write even over files that changed on disk ("keep my version"). */
  overwrite?: boolean
}

/** Writes the files of one change in the given order (see above). Runs one batch per folder at a time. */
export function writeBatch(
  dataDir: string,
  files: readonly BatchFile[],
  options: BatchOptions = {}
): Promise<void> {
  return enqueue(batchLock(dataDir), () => runBatch(dataDir, files, options))
}

async function runBatch(
  dataDir: string,
  files: readonly BatchFile[],
  options: BatchOptions
): Promise<void> {
  await finishJournalNow(dataDir)
  if (files.length === 0) return
  await mkdir(dataDir, { recursive: true })
  if (!options.overwrite) await stopOnConflict(dataDir, files)

  const entries: JournalEntry[] = []
  try {
    for (const file of files) {
      if (file.text === null) {
        entries.push({ name: file.name })
        continue
      }
      const temp = tempNameFor(join(dataDir, file.name))
      entries.push({ name: file.name, temp: temp.slice(dataDir.length + 1) })
      await writeDurable(temp, file.text)
    }
    await writeJsonAtomic(join(dataDir, JOURNAL_FILE), { entries })
  } catch (err) {
    // Nothing was renamed yet: the files on disk are unchanged; drop the temp files.
    for (const e of entries) if (e.temp) await unlink(join(dataDir, e.temp)).catch(() => undefined)
    throw err
  }
  const texts = new Map(files.map((f) => [f.name, f.text]))
  await applyEntries(dataDir, entries, texts)
  await unlink(join(dataDir, JOURNAL_FILE))
}

/**
 * Files changed on disk since TimeLedger read or wrote them: write nothing,
 * keep our version of each next to it ("<name>.conflict-<time>.json") and stop.
 */
async function stopOnConflict(dataDir: string, files: readonly BatchFile[]): Promise<void> {
  const changed = []
  for (const f of files) if (await changedOnDisk(join(dataDir, f.name))) changed.push(f)
  if (changed.length === 0) return
  const stamp = fileTimestamp(new Date())
  const copies: string[] = []
  for (const f of changed) {
    if (f.text === null) continue
    const copy = f.name.replace(/\.json$/i, '') + `.conflict-${stamp}.json`
    await writeDurable(join(dataDir, copy), f.text)
    copies.push(copy)
  }
  throw storageError('conflict', {
    files: changed.map((f) => f.name).join(', '),
    copies: copies.join(', ')
  })
}

async function applyEntries(
  dataDir: string,
  entries: readonly JournalEntry[],
  texts?: ReadonlyMap<string, string | null>
): Promise<void> {
  for (const e of entries) {
    const target = join(dataDir, e.name)
    if (!e.temp) {
      try {
        await unlink(target)
      } catch (err) {
        if (!isErrno(err, 'ENOENT')) throw err
      }
      forgetFile(target)
      continue
    }
    try {
      await renameWithRetry(join(dataDir, e.temp), target)
    } catch (err) {
      // Already renamed by an earlier, interrupted run: nothing left to do for this file.
      if (!isErrno(err, 'ENOENT')) throw err
    }
    const text = texts?.get(e.name) ?? (await readFile(target, 'utf8').catch(() => null))
    if (text !== null && text !== undefined) await noteFile(target, text)
  }
}

/** Finishes a change interrupted after its journal was written (at load and before every save). */
export function finishJournal(dataDir: string): Promise<void> {
  return enqueue(batchLock(dataDir), () => finishJournalNow(dataDir))
}

async function finishJournalNow(dataDir: string): Promise<void> {
  const journal = await readJson(join(dataDir, JOURNAL_FILE))
  if (journal === undefined) return
  const entries = isPlainObject(journal) && Array.isArray(journal.entries) ? journal.entries : []
  const valid = entries.filter(
    (e): e is JournalEntry =>
      isPlainObject(e) &&
      typeof e.name === 'string' &&
      !/[\\/]/.test(e.name) &&
      (e.temp === undefined || (typeof e.temp === 'string' && !/[\\/]/.test(e.temp)))
  )
  await applyEntries(dataDir, valid)
  await unlink(join(dataDir, JOURNAL_FILE)).catch(() => undefined)
}
