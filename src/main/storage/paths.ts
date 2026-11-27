import { readFile, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { StorageErrorCode } from '@shared/saving'
import { isErrno, readJson, writeJsonAtomic } from './jsonFile'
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

/**
 * The data folder to use, or why it cannot be used. A damaged pointer file or
 * a configured folder that does not exist (unplugged drive, OneDrive not
 * synced yet) is reported - never silently replaced by the default folder,
 * where the app would start empty and write new files.
 */
export interface ResolvedDataDir {
  dataDir: string
  problem?: { code: Extract<StorageErrorCode, 'pointerDamaged' | 'folderMissing'>; path: string }
}

export function defaultDataDir(inputs: DataDirInputs): string {
  return inputs.defaultDataDir ?? join(inputs.userDataDir, 'data')
}

export async function resolveDataDir(inputs: DataDirInputs): Promise<ResolvedDataDir> {
  const file = join(inputs.userDataDir, POINTER_FILE)
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch (err) {
    if (isErrno(err, 'ENOENT')) return { dataDir: defaultDataDir(inputs) }
    throw err
  }
  let pointer: unknown
  try {
    pointer = JSON.parse(text.replace(/^﻿/, ''))
  } catch {
    pointer = undefined
  }
  if (!isPlainObject(pointer)) return damaged(inputs, file)
  // A pointer file without dataDir (e.g. only other keys) means the default folder.
  if (pointer.dataDir === undefined) return { dataDir: defaultDataDir(inputs) }
  if (typeof pointer.dataDir !== 'string' || pointer.dataDir.trim() === '')
    return damaged(inputs, file)
  const dataDir = resolve(pointer.dataDir)
  if (!(await isFolder(dataDir))) return { dataDir, problem: { code: 'folderMissing', path: dataDir } }
  return { dataDir }
}

function damaged(inputs: DataDirInputs, file: string): ResolvedDataDir {
  return { dataDir: defaultDataDir(inputs), problem: { code: 'pointerDamaged', path: file } }
}

export async function isFolder(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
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
