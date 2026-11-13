import { isDocName } from '@shared/ipc'
import type { DocName } from '@shared/types'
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

/** Settings, projects, adjustments and bookings are objects; holidays too (keyed by year). */
export function expectDocValue(value: unknown, name: DocName): Record<string, unknown> {
  return expectObject(value, `Document "${name}"`)
}
