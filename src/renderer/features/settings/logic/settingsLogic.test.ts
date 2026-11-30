import { describe, expect, it } from 'vitest'
import { dayEntry, testData, testProject, withDays } from '@shared/demo'
import { summarizeBackup } from './backupSummary'
import { bookingLine, bookingToTsv } from '@shared/booking'
import { previewCells, sampleBookingLine, sampleProject, toggleColumn } from './sapPreview'

describe('summarizeBackup', () => {
  it('counts projects, days and the period', () => {
    const data = withDays(testData('2026-11-13'), [
      dayEntry('2026-03-02', []),
      dayEntry('2025-12-01', []),
      dayEntry('2026-11-02', [])
    ])
    data.projects.projects = [testProject('a'), testProject('b', { status: 'archived' })]
    expect(summarizeBackup(data)).toEqual({
      name: 'Jane Doe',
      projects: 2,
      archivedProjects: 1,
      days: 3,
      firstDate: '2025-12-01',
      lastDate: '2026-11-02',
      bookings: 0
    })
  })

  it('handles empty data', () => {
    const data = testData('2026-11-13')
    data.settings.profile.firstName = ''
    data.settings.profile.lastName = ''
    expect(summarizeBackup(data)).toMatchObject({ name: '', days: 0, firstDate: null })
  })
})

describe('SAP preview', () => {
  const data = testData('2026-11-13')
  const settings = data.settings
  const project = testProject('p1', { name: 'Plant Alpha', code: 'AB1.010' })
  const sample = {
    project,
    category: { ...data.projects.categories[0], appendProjectNameToText: false }
  }
  const line = sampleBookingLine(settings, 'Oktober 2026', sample)

  it('builds the copied cells in SAP order with the decimal separator', () => {
    const cells = previewCells(settings, line)
    expect(cells.map((c) => c.value)).toEqual([
      '4711',
      '4711',
      'AB1.010',
      '8,5',
      'h',
      '1234',
      'Doe: Oktober 2026'
    ])
    expect(cells.map((c) => c.label)).toEqual([
      'Sendestelle',
      'SL-ST-Art',
      'Empfänger-PSP-Element',
      'Menge gesamt',
      'ME',
      'Personalnummer',
      'Text'
    ])
  })

  it('keeps a column switched off as an empty cell', () => {
    const booking = {
      ...settings.booking,
      copyColumns: toggleColumn(settings.booking.copyColumns, 'unit', false),
      decimalSeparator: '.' as const
    }
    const s = { ...settings, booking }
    const cells = previewCells(s, line)
    expect(cells.map((c) => c.value)).toEqual([
      '4711',
      '4711',
      'AB1.010',
      '8.5',
      '',
      '1234',
      'Doe: Oktober 2026'
    ])
    expect(cells.filter((c) => c.off).map((c) => c.column)).toEqual(['unit'])
  })

  it('shows exactly what "Copy for SAP" copies, " - project" suffix included', () => {
    const category = { ...data.projects.categories[0], appendProjectNameToText: true }
    const admin = testProject('p2', {
      name: 'Administration',
      code: '4711',
      categoryId: category.id
    })
    const picked = sampleProject([testProject('x', { code: '' }), admin], [category], 'Sample')
    expect(picked.project).toBe(admin)
    const cells = previewCells(settings, sampleBookingLine(settings, 'November 2026', picked))
    const copied = bookingToTsv([bookingLine(settings, 'November 2026', admin, category, 850)], {
      ...settings.booking,
      includeHeaderRow: false
    })
    expect(cells.map((c) => c.value).join('	')).toBe(copied)
    expect(cells.at(-1)?.value).toBe('Doe: November 2026 - Administration')
  })

  it('falls back to a sample project without a code', () => {
    const picked = sampleProject([], [], 'Sample')
    expect(picked.project).toMatchObject({ name: 'Sample', code: '' })
    expect(picked.category).toBeUndefined()
  })

  it('toggleColumn keeps SAP order and the last column', () => {
    expect(toggleColumn(['text', 'receiver'], 'hours', true)).toEqual(['receiver', 'hours', 'text'])
    expect(toggleColumn(['hours'], 'hours', false)).toEqual(['hours'])
  })
})
