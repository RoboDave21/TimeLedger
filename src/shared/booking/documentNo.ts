import { targetKey } from '../projects/targets'
import type { BookingsDoc, IsoDate } from '../types'
import { bookedKey, type BookedScope } from './booked'

/**
 * The SAP document numbers (Belegnummer) of what was booked: per booked cell
 * (date, target, scope as in booked.ts) the numbers of the records that
 * booked hours there, for the tooltip of the "booked" dot ("Booked 4 h ·
 * Document 123456789"). Built once per bookings document. Also the stored
 * form of a typed number (`cleanDocumentNo`).
 */

type DocumentIndex = Map<string, string[]>
const cache = new WeakMap<BookingsDoc, DocumentIndex>()

function indexOf(doc: BookingsDoc): DocumentIndex {
  let index = cache.get(doc)
  if (index) return index
  index = new Map()
  for (const record of doc.records) {
    const number = record.documentNo?.trim()
    if (!number) continue
    for (const item of record.items) {
      if (item.hc <= 0) continue
      const key = bookedKey(item.date, targetKey(item), item.scope === 'week' ? 'week' : 'day')
      const list = index.get(key) ?? []
      if (!list.includes(number)) list.push(number)
      index.set(key, list)
    }
  }
  cache.set(doc, index)
  return index
}

/** The document numbers of one booked cell, "123456789, 123456790" ('' = none). */
export function bookedDocumentNos(
  doc: BookingsDoc,
  date: IsoDate,
  key: string,
  scope: BookedScope = 'day'
): string {
  return (indexOf(doc).get(bookedKey(date, key, scope)) ?? []).join(', ')
}

/** A typed document number as stored: spaces at the ends trimmed, undefined when empty. */
export function cleanDocumentNo(text: string | undefined): string | undefined {
  const value = (text ?? '').trim().replace(/\s+/g, ' ')
  return value === '' ? undefined : value.slice(0, 80)
}
