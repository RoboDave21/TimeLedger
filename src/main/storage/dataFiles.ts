import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { DOC_NAMES } from '@shared/ipc'
import type { DocName } from '@shared/types'
import { isErrno } from './jsonFile'
import { META_FILE } from './migrate'

/**
 * The files of a data folder: names, paths, which files are TimeLedger's.
 * File layout: docs/features/data-storage.md.
 */

export const DAYS_FILE_RE = /^days-(\d{4})\.json$/

export function docFile(dataDir: string, name: DocName): string {
  return join(dataDir, `${name}.json`)
}

export function daysFile(dataDir: string, year: string): string {
  return join(dataDir, `days-${year}.json`)
}

/** File names in a folder; empty when the folder does not exist. */
export async function listFiles(dir: string): Promise<string[]> {
  try {
    return await readdir(dir)
  } catch (err) {
    if (isErrno(err, 'ENOENT')) return []
    throw err
  }
}

/** Years that have a days-<year>.json file, ascending. */
export async function listDayYears(dataDir: string): Promise<string[]> {
  const years: string[] = []
  for (const name of await listFiles(dataDir)) {
    const m = DAYS_FILE_RE.exec(name)
    if (m) years.push(m[1])
  }
  return years.sort()
}

const DOC_FILE_NAMES = new Set<string>(DOC_NAMES.map((n) => `${n}.json`))

/** A TimeLedger document: a named document, a year of days, or meta.json (case as written). */
export function isTimeLedgerFile(name: string): boolean {
  return DOC_FILE_NAMES.has(name) || DAYS_FILE_RE.test(name) || name === META_FILE
}

/** True when the folder holds any TimeLedger document (every named document, any year, meta.json). */
export async function hasAppData(dir: string): Promise<boolean> {
  return (await listFiles(dir)).some(isTimeLedgerFile)
}

/**
 * The order the files of one change are written in: days first, then the
 * projects and the other documents, settings and bookings last - so a change
 * cut off half-way never leaves settings (e.g. a new flextime start) ahead of
 * the days they belong to. (The journal finishes such a change anyway.)
 */
const LAST = ['settings.json', 'bookings.json']

export function saveOrder(a: string, b: string): number {
  const rank = (n: string): number =>
    DAYS_FILE_RE.test(n) ? 0 : n === 'projects.json' ? 1 : LAST.includes(n) ? 3 + LAST.indexOf(n) : 2
  return rank(a) - rank(b) || a.localeCompare(b)
}
