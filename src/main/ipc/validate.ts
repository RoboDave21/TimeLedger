import { isAbsolute } from 'node:path'
import { FILE_DROP_RULES, type FileDropKind } from '@shared/importers'
import { isDocName } from '@shared/ipc'
import type { DocName } from '@shared/types'
import { dropProblem } from '@shared/util'
import { isPlainObject } from '../storage/normalize'

/**
 * Argument checks at the IPC boundary. The renderer is our own code, but a bug
 * there must never be able to write a file with an odd name or a non-object.
 */

export function expectString(value: unknown, what: string): string {
  if (typeof value !== 'string') throw new TypeError(`${what} must be a string.`)
  return value
}

export function expectDocName(value: unknown): DocName {
  if (!isDocName(value)) throw new TypeError(`Unknown document name: ${String(value)}`)
  return value
}

export function expectYear(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}$/.test(value)) {
    throw new TypeError(`Year must look like "2026", got ${String(value)}`)
  }
  return value
}

export function expectObject(value: unknown, what: string): Record<string, unknown> {
  if (!isPlainObject(value)) throw new TypeError(`${what} must be an object.`)
  return value
}

/** Every document is an object (holidays keyed by year, week allocations keyed by date). */
export function expectDocValue(value: unknown, name: DocName): Record<string, unknown> {
  return expectObject(value, `Document "${name}"`)
}

/**
 * Paths of dropped files: strings, absolute (a file without a path on disk
 * arrives as ""), with the endings and count the place takes (FILE_DROP_RULES).
 */
export function expectDroppedPaths(value: unknown, kind: FileDropKind): string[] {
  if (!Array.isArray(value) || !value.every((p) => typeof p === 'string' && isAbsolute(p))) {
    throw new TypeError('Dropped files must be absolute paths.')
  }
  const problem = dropProblem(FILE_DROP_RULES[kind], value)
  if (problem) throw new TypeError(`Dropped files do not fit (${problem}).`)
  return value
}
