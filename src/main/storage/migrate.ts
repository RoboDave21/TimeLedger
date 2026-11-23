import { join } from 'node:path'
import { DATA_FORMAT_VERSION } from '@shared/types'
import { readJson, writeJsonAtomic } from './jsonFile'
import { migrateToSubPositions } from './migrateSubPositions'
import { isPlainObject } from './normalize'

/**
 * Data format versioning. meta.json in the data folder records the format
 * version the files were written with ({ "formatVersion": 1 }).
 *
 * To make a breaking change to a stored type: bump DATA_FORMAT_VERSION in
 * src/shared/types/appData.ts, add a step to MIGRATIONS below that rewrites the
 * files from version N to N+1, and note it in docs/history/data-storage.md.
 */

export const META_FILE = 'meta.json'

/** Migration from version `key` to `key + 1`. Receives the data folder. */
const MIGRATIONS: Record<number, (dataDir: string) => Promise<void>> = {
  // 1 -> 2: projects holding an AF number + ending become project + sub-position
  // (a backup of the folder is made first, see migrateSubPositions.ts).
  1: (dataDir) => migrateToSubPositions(dataDir)
}

export class NewerDataFormatError extends Error {
  constructor(found: number) {
    super(
      `The data folder was written by a newer TimeLedger version (data format ${found}, ` +
        `this version understands ${DATA_FORMAT_VERSION}). Please update TimeLedger.`
    )
    this.name = 'NewerDataFormatError'
  }
}

/** Format version stored in meta.json; a folder without meta.json counts as version 1. */
export async function readFormatVersion(dataDir: string): Promise<number> {
  const meta = await readJson(join(dataDir, META_FILE))
  if (isPlainObject(meta) && Number.isInteger(meta.formatVersion))
    return meta.formatVersion as number
  return 1
}

/** Throws a clear error for newer data; otherwise brings older data up to date. */
export async function checkAndMigrate(dataDir: string, version: number): Promise<void> {
  if (version > DATA_FORMAT_VERSION) throw new NewerDataFormatError(version)
  for (let v = version; v < DATA_FORMAT_VERSION; v++) {
    const step = MIGRATIONS[v]
    if (!step) throw new Error(`No migration from data format ${v} to ${v + 1}.`)
    await step(dataDir)
  }
}

export function writeMeta(dataDir: string): Promise<void> {
  return writeJsonAtomic(join(dataDir, META_FILE), { formatVersion: DATA_FORMAT_VERSION })
}
