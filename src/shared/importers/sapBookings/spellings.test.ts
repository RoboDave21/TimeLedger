import { describe, expect, it } from 'vitest'
import type { AppData } from '../../types'
import { applySapBookingsPlan } from './apply'
import { planSapBookings } from './plan'
import { fileInput, sapData, TODAY } from './sapTestData'
import { periodMonth, withSpellings } from './spellings'
import type { SapBookingsFileInput, SapPeriod } from './types'

/** Spellings of receivers learned from SAP files (fictitious receivers and numbers only). */

const month = (year: number, m: number): SapPeriod => ({ kind: 'month', year, month: m })
const MARCH = month(2025, 3)
const APRIL = month(2025, 4)

function plan(data: AppData, files: SapBookingsFileInput[]) {
  return planSapBookings(data, { files, unknown: {} }, TODAY)
}

const projectOf = (data: AppData, id: string) => data.projects.projects.find((p) => p.id === id)!

describe('the month a file counts for', () => {
  it('is its month, or the month of its calendar week Thursday', () => {
    expect(periodMonth(MARCH)).toBe('2025-03')
    // KW 14 2025: Monday 31 March, Thursday 3 April.
    expect(periodMonth({ kind: 'week', year: 2025, week: 14 })).toBe('2025-04')
  })
})

describe('learning spellings in an import', () => {
  const files = [
    fileInput([{ code: 'AG100100.010', hours: '31,5' }], MARCH, 'replace', 'Buchungen_2025-03.TXT'),
    fileInput([{ code: 'MAG100100.010', hours: '14,5' }], APRIL, 'replace', 'Buchungen_2025-04.TXT')
  ]

  it('an older and a newer file: both spellings with their months, the newest is the receiver', () => {
    const p = plan(sapData(), files)
    expect(p.changes.spellings).toEqual([
      {
        projectId: 'prj-pump',
        before: [{ code: 'MAG100100.010' }],
        after: [{ code: 'AG100100.010' }, { code: 'MAG100100.010', from: '2025-04' }]
      }
    ])
    expect(p.files[0].rows[0].target.spelling).toEqual({
      kind: 'earlier',
      code: 'AG100100.010',
      until: '2025-03'
    })
  })

  it('the booking records use the spelling of their month', () => {
    const p = plan(sapData(), files)
    const after = applySapBookingsPlan(sapData(), p, { markBooked: true, nowIso: 'T1' })
    expect(projectOf(after, 'prj-pump')).toMatchObject({
      code: 'MAG100100.010',
      spellings: [{ code: 'AG100100.010' }, { code: 'MAG100100.010', from: '2025-04' }]
    })
    const receivers = after.bookings.records.map((r) => [r.periodLabel, r.lines[0].receiver])
    expect(receivers).toEqual([
      [expect.stringContaining('2025'), 'AG100100.010'],
      [expect.stringContaining('2025'), 'MAG100100.010']
    ])
    expect(after.bookings.records[0].from).toBe('2025-03-01')
  })

  it('sub-positions: the spelling of the project number', () => {
    const p = plan(sapData(), [
      fileInput([{ code: 'AF100400.3.00.07', hours: '8' }], MARCH, 'replace', 'B_2025-03.TXT'),
      fileInput([{ code: 'MAF100400.3.00.07', hours: '6' }], APRIL, 'replace', 'B_2025-04.TXT')
    ])
    expect(p.changes.spellings[0]).toMatchObject({
      projectId: 'prj-hall',
      after: [{ code: 'AF100400' }, { code: 'MAF100400', from: '2025-04' }]
    })
  })

  it('a new project from files with both spellings remembers them', () => {
    const p = plan(sapData(), [
      fileInput([{ code: 'AG100900', hours: '3' }], MARCH, 'replace', 'B_2025-03.TXT'),
      fileInput([{ code: 'MAG100900', hours: '2' }], APRIL, 'replace', 'B_2025-04.TXT')
    ])
    expect(p.changes.newProjects[0]).toMatchObject({
      code: 'MAG100900',
      spellings: [{ code: 'AG100900' }, { code: 'MAG100900', from: '2025-04' }]
    })
  })

  it('the same spelling learns nothing', () => {
    const p = plan(sapData(), [fileInput([{ code: 'MAG100100.010', hours: '5' }], APRIL)])
    expect(p.changes.spellings).toEqual([])
    expect(p.learnable).toBe(false)
  })
})

describe('only learning the spellings from files imported before', () => {
  const files = (mode: 'replace' | 'keep') => [
    fileInput([{ code: 'AG100100.010', hours: '31,5' }], MARCH, mode, 'SAP_2025-03_123456781.TXT'),
    fileInput([{ code: 'MAG100100.010', hours: '14,5' }], APRIL, mode, 'SAP_2025-04_123456782.TXT')
  ]
  // Imported before this feature: the project kept only its newest spelling.
  const imported = (() => {
    const first = applySapBookingsPlan(sapData(), plan(sapData(), files('replace')), {
      markBooked: true,
      nowIso: 'T1'
    })
    const pump = projectOf(first, 'prj-pump')
    delete pump.spellings
    return first
  })()

  it('recognises them as imported, still offers to learn the spellings', () => {
    const p = plan(imported, files('keep'))
    expect(p.files.every((f) => f.skipped)).toBe(true)
    expect(p.ready).toBe(false)
    expect(p.learnable).toBe(true)
    expect(p.changes.spellings[0].after).toEqual([
      { code: 'AG100100.010' },
      { code: 'MAG100100.010', from: '2025-04' }
    ])
  })

  it('learning changes no hour, booking or other project', () => {
    const p = plan(imported, files('keep'))
    const after = withSpellings(imported, p.changes.spellings)
    expect(after.days).toBe(imported.days)
    expect(after.weekAllocations).toBe(imported.weekAllocations)
    expect(after.bookings).toBe(imported.bookings)
    expect(after.projects.projects.filter((x) => x.id !== 'prj-pump')).toEqual(
      imported.projects.projects.filter((x) => x.id !== 'prj-pump')
    )
    expect(projectOf(after, 'prj-pump').spellings).toEqual(p.changes.spellings[0].after)
  })
})
