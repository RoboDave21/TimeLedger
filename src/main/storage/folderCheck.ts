import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { docProblem, yearProblem } from '@shared/dataCheck'
import { isDocName } from '@shared/ipc'
import { storageError } from '@shared/saving'
import { DATA_FORMAT_VERSION } from '@shared/types'
import { DAYS_FILE_RE, isTimeLedgerFile, listFiles } from './dataFiles'
import { META_FILE } from './migrate'
import { isPlainObject } from './normalize'

/**
 * What a folder chosen as the new data folder holds, checked WITHOUT changing
 * anything in it (docs/features/data-storage.md "Moving the data folder"):
 *  - 'empty': nothing (or only Windows' own desktop.ini / Thumbs.db) -> our data is copied there;
 *  - 'timeledger': a complete TimeLedger data folder (meta.json of a format this
 *    version reads, every document readable and valid) -> adopted as it is.
 * Everything else throws a storage error and nothing happens:
 * targetNewer, targetInvalid (file, place), targetPartial (TimeLedger files
 * without meta.json), targetForeign (other files, no TimeLedger data).
 */

export type FolderKind = 'empty' | 'timeledger'

/** Files Windows (or a sync client) puts into any folder; they do not make it "foreign". */
const IGNORED = new Set(['desktop.ini', 'thumbs.db', '.ds_store'])

async function readJsonOrNull(file: string): Promise<{ value: unknown } | null> {
  try {
    return { value: JSON.parse((await readFile(file, 'utf8')).replace(/^﻿/, '')) }
  } catch {
    return null
  }
}

export async function checkTargetFolder(dir: string): Promise<FolderKind> {
  const names = (await listFiles(dir)).filter((n) => !IGNORED.has(n.toLowerCase()))
  const ours = names.filter(isTimeLedgerFile)
  if (ours.length === 0) {
    if (names.length > 0) throw storageError('targetForeign')
    return 'empty'
  }
  if (!ours.includes(META_FILE)) throw storageError('targetPartial')

  const meta = await readJsonOrNull(join(dir, META_FILE))
  const version = meta && isPlainObject(meta.value) ? meta.value.formatVersion : undefined
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
    throw storageError('targetInvalid', { file: META_FILE, place: 'formatVersion' })
  if (version > DATA_FORMAT_VERSION) throw storageError('targetNewer')

  for (const name of ours) {
    if (name === META_FILE) continue
    const read = await readJsonOrNull(join(dir, name))
    if (!read) throw storageError('targetInvalid', { file: name, place: '' })
    const doc = name.replace(/\.json$/, '')
    const year = DAYS_FILE_RE.exec(name)?.[1]
    const place = year
      ? yearProblem(year, read.value, [name])
      : isDocName(doc)
        ? docProblem(doc, read.value, [name])
        : null
    if (place) throw storageError('targetInvalid', { file: name, place })
  }
  return 'timeledger'
}
