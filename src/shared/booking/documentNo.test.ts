import { describe, expect, it } from 'vitest'
import type { BookingsDoc } from '../types'
import { bookedDocumentNos, cleanDocumentNo } from './documentNo'

/** Fictitious document numbers only. */

const doc: BookingsDoc = {
  records: [
    {
      id: 'bkg-1',
      createdAt: '2026-11-23T10:00:00',
      from: '2026-09-28',
      to: '2026-10-04',
      periodLabel: 'KW40 Oktober 2026',
      documentNo: '123456789, 123456790',
      lines: [],
      items: [{ date: '2026-09-28', projectId: 'prj-a', hc: 400, scope: 'week' }]
    },
    {
      id: 'bkg-2',
      createdAt: '2026-11-23T10:00:00',
      from: '2026-10-05',
      to: '2026-10-05',
      periodLabel: '05.10.2026',
      lines: [],
      items: [{ date: '2026-10-05', projectId: 'prj-a', hc: 200 }]
    }
  ]
}

describe('document numbers of booked cells', () => {
  it('names the numbers of the records that booked a cell', () => {
    expect(bookedDocumentNos(doc, '2026-09-28', 'prj-a', 'week')).toBe('123456789, 123456790')
    expect(bookedDocumentNos(doc, '2026-09-28', 'prj-a')).toBe('')
    expect(bookedDocumentNos(doc, '2026-10-05', 'prj-a')).toBe('')
  })

  it('stores a typed number trimmed, an empty one not at all', () => {
    expect(cleanDocumentNo('  123456789 ')).toBe('123456789')
    expect(cleanDocumentNo('   ')).toBeUndefined()
    expect(cleanDocumentNo(undefined)).toBeUndefined()
  })
})
