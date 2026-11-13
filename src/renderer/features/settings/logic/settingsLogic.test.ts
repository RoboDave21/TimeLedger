import { describe, expect, it } from 'vitest'
import { dayEntry, testData, testProject, withDays } from '@shared/demo'
import { summarizeBackup } from './backupSummary'
import { previewCells, sampleBookingLine, toggleColumn } from './sapPreview'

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
  const settings = testData('2026-11-13').settings
  const line = sampleBookingLine(
    settings,
    { name: 'Plant Alpha', code: 'AB1.010', hc: 850 },
    'Doe: Oktober 2026'
  )

  it('builds the copied cells in SAP order with the decimal separator', () => {
    const cells = previewCells(settings, line)
    expect(cells.map((c) => c.value)).toEqual([
      'Plant Alpha',
      '4711',
      '4711',
      'AB1.010',
      '8,5',
      'h',
      '1234',
      'Doe: Oktober 2026'
    ])
    expect(cells[1].label).toBe('Sending cost center')
  })

  it('leaves out unselected columns', () => {
    const booking = {
      ...settings.booking,
      copyColumns: toggleColumn(settings.booking.copyColumns, 'unit', false),
      decimalSeparator: '.' as const
    }
    const s = { ...settings, booking }
    expect(previewCells(s, line).map((c) => c.value)).toEqual([
      'Plant Alpha',
      '4711',
      '4711',
      'AB1.010',
      '8.5',
      '1234',
      'Doe: Oktober 2026'
    ])
  })

  it('toggleColumn keeps SAP order and the last column', () => {
    expect(toggleColumn(['text', 'name'], 'hours', true)).toEqual(['name', 'hours', 'text'])
    expect(toggleColumn(['hours'], 'hours', false)).toEqual(['hours'])
  })
})
