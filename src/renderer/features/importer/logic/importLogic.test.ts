import { describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '@shared/defaults'
import { dayEntry, iv, testData, testProject, withDays } from '@shared/demo'
import { diffGfosImport, parseGfosPaste, planLegacyImport } from '@shared/importers'
import type { LegacyImportResult } from '@shared/types'
import { existingProjectCount, profileFieldNames, projectsByCategory } from './excelSummary'
import { gfosEntries, gfosModel, selectionState } from './gfosModel'
import { importInEffect, writtenDates, type DaysDoc } from './appliedNote'

const row = (date: string, start: string, end: string, note = ''): string =>
  [date, '1', '30T', '1234', date, '1', start, end, 'Doe', 'Jane', 'Montag', note, '1'].join('\t')

describe('gfosModel', () => {
  const data = withDays(testData('2026-09-10'), [
    dayEntry('2026-09-07', [iv('07:00', '15:00')], { note: 'kept' }),
    dayEntry('2026-09-08', [iv('07:00', '15:00')])
  ])
  const text = [
    'header line',
    '12.09.2026 no clock time',
    row('07.09.2026', '07:30', '15:00'),
    row('08.09.2026', '07:00', '15:00'),
    row('09.09.2026', '07:00', '16:00', 'Homeoffice'),
    row('10.09.2026', '12:00', '08:00'),
    row('11.09.2026', '07:00', '')
  ].join('\n')
  const parsed = parseGfosPaste(text)
  const diff = diffGfosImport(data, parsed)

  it('sorts days into new, changed, unchanged and invalid', () => {
    const m = gfosModel(diff, parsed.skipped.length, new Set())
    expect(m.counts).toEqual({
      days: 5,
      new: 2,
      changed: 1,
      same: 1,
      invalid: 1,
      conflict: 0,
      skipped: 1
    })
    expect(m.rows.map((r) => [r.date, r.status, r.selected])).toEqual([
      ['2026-09-07', 'changed', true],
      ['2026-09-09', 'new', true],
      ['2026-09-10', 'invalid', false],
      ['2026-09-11', 'new', true]
    ])
    expect(m.sameRows.map((r) => r.date)).toEqual(['2026-09-08'])
    expect(m.rows[3]!.after).toEqual([{ start: 420, end: null, kind: 'office' }])
  })

  it('honours unticked days and the select-all state', () => {
    const m = gfosModel(diff, 0, new Set(['2026-09-07']))
    expect(m.selectedDates).toEqual(['2026-09-09', '2026-09-11'])
    expect(selectionState(m.rows)).toBe('some')
    expect(selectionState(gfosModel(diff, 0, new Set()).rows)).toBe('all')
  })

  it('a day with a whole-day absence is a conflict: unticked until the user ticks it', () => {
    const withVacation = withDays(testData('2026-09-10'), [
      dayEntry('2026-09-09', [], { absence: { type: 'vacation' } })
    ])
    const d = diffGfosImport(withVacation, parsed)
    const m = gfosModel(d, 0, new Set())
    const row = m.rows.find((r) => r.date === '2026-09-09')!
    expect(row).toMatchObject({ status: 'conflict', selectable: true, selected: false })
    expect(m.counts.conflict).toBe(1)
    expect(m.selectedDates).not.toContain('2026-09-09')
    const ticked = gfosModel(d, 0, new Set(['2026-09-09']))
    expect(ticked.selectedDates).toContain('2026-09-09')
    const [entry] = gfosEntries(withVacation, parsed, ['2026-09-09'])
    expect(entry).toEqual({
      date: '2026-09-09',
      intervals: [iv('07:00', '16:00', 'homeoffice')],
      allocations: []
    })
  })

  it('builds entries that keep everything but the intervals', () => {
    const entries = gfosEntries(data, parsed, ['2026-09-07', '2026-09-09'])
    expect(entries[0]).toMatchObject({
      date: '2026-09-07',
      note: 'kept',
      intervals: [iv('07:30', '15:00')]
    })
    expect(entries[1]!.intervals).toEqual([iv('07:00', '16:00', 'homeoffice')])
  })
})

describe('excel summary', () => {
  it('counts projects per category', () => {
    const data = testData('2026-11-14')
    data.projects.projects = [testProject('alpha', { name: 'Plant Alpha', code: 'AB-1' })]
    const result: LegacyImportResult = {
      fileName: 'Demo.xlsx',
      year: 2026,
      profile: {},
      projects: [
        { key: 'a', name: 'Plant Alpha', code: 'AB-1', categoryKey: 'execution', archived: false },
        { key: 'b', name: 'Plant Beta', code: 'AB-2', categoryKey: 'execution', archived: false },
        { key: 'c', name: 'Training', code: '', categoryKey: 'costCenter', archived: false }
      ],
      days: [],
      holidays: [],
      warnings: []
    }
    const ids = {
      newId: (() => {
        let n = 0
        return () => `n${++n}`
      })(),
      createdAt: ''
    }
    const plan = planLegacyImport(
      data,
      result,
      { replaceExistingDays: false, replaceProfile: false, applyFlextimeStart: false },
      ids
    )
    const counts = projectsByCategory(data, result, plan)
    expect(counts.map((c) => [c.category.id, c.newCount, c.existingCount])).toEqual([
      [CATEGORY_IDS.costCenter, 1, 0],
      [CATEGORY_IDS.execution, 1, 1]
    ])
    expect(existingProjectCount(plan)).toBe(1)
    expect(profileFieldNames('de', ['lastName', 'personnelNo'])).toBe('Nachname, Personalnummer')
  })
})

describe('importInEffect (the "written" note)', () => {
  const before: DaysDoc = {}
  const written: DaysDoc = { '2026': {} }
  const later: DaysDoc = { '2026': {} }
  const step = (days: DaysDoc) => ({ data: { days } })

  it('is in effect right after the import and after later edits', () => {
    expect(importInEffect(written, written, [step(before)])).toBe(true)
    expect(importInEffect(written, later, [step(before), step(written)])).toBe(true)
  })

  it('is not in effect after undo or when all data was replaced', () => {
    expect(importInEffect(written, before, [])).toBe(false)
    expect(importInEffect(written, { '2026': {} }, [])).toBe(false)
  })

  it('sorts the written days and drops duplicates', () => {
    expect(writtenDates(['2026-11-19', '2026-11-09', '2026-11-19'])).toEqual([
      '2026-11-09',
      '2026-11-19'
    ])
  })
})
