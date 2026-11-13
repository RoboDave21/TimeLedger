import { join, resolve } from 'node:path'
import { readJson, writeJsonAtomic } from './jsonFile'
import { isPlainObject } from './normalize'

/**
 * Where the data folder is. Pure file logic; the Electron-specific inputs
 * (userData folder, packaged or not) come from src/main/appPaths.ts.
 *
 * Default: <userData>/data. In development: <project root>/.dev-data.
 * A pointer file <userData>/config.json { "dataDir": "..." } overrides the
 * default; it is written when the user moves the data folder.
 */

export const POINTER_FILE = 'config.json'

export interface DataDirInputs {
  userDataDir: string
  /** Used instead of <userData>/data when set (development). */
  defaultDataDir?: string
}

export function defaultDataDir(inputs: DataDirInputs): string {
  return inputs.defaultDataDir ?? join(inputs.userDataDir, 'data')
}

/** The configured data folder: pointer file if valid, otherwise the default. */
export async function resolveDataDir(inputs: DataDirInputs): Promise<string> {
  const pointer = await readJson(join(inputs.userDataDir, POINTER_FILE))
  if (
    isPlainObject(pointer) &&
    typeof pointer.dataDir === 'string' &&
    pointer.dataDir.trim() !== ''
  ) {
    return resolve(pointer.dataDir)
  }
  return defaultDataDir(inputs)
}

/** Remembers a new data folder in the pointer file (other keys of the file are kept). */
export async function writeDataDirPointer(userDataDir: string, dataDir: string): Promise<void> {
  const file = join(userDataDir, POINTER_FILE)
  const current = await readJson(file)
  await writeJsonAtomic(file, {
    ...(isPlainObject(current) ? current : {}),
    dataDir: resolve(dataDir)
  })
}
