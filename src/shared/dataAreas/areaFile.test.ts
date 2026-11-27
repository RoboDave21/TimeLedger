import { describe, expect, it } from 'vitest'
import { DATA_FORMAT_VERSION } from '../types'
import {
  areaFileName,
  areaFileText,
  buildAreaFile,
  parseAreaFile,
  summarizeAreaFile
} from './areaFile'
import { sampleData } from './dataAreasTestData'
import type { AreaKind } from './types'

const NOW = new Date('2026-11-26T10:00:00.000Z')

function textOf(area: AreaKind): string {
  return areaFileText(buildAreaFile(sampleData(), area, '0.5.1', NOW))
}

describe('area files', () => {
  it('reads back what it writes, for every area', () => {
    for (const area of ['projects', 'times', 'bookings'] as const) {
      const parsed = parseAreaFile('﻿' + textOf(area), area)
      expect(parsed.ok).toBe(true)
      if (!parsed.ok) continue
      expect(parsed.file.area).toBe(area)
      expect(parsed.file.appVersion).toBe('0.5.1')
      expect(parsed.file.formatVersion).toBe(DATA_FORMAT_VERSION)
      expect(parsed.file.exportedAt).toBe(NOW.toISOString())
    }
  })

  it('carries only the projects the times or bookings refer to', () => {
    const data = sampleData()
    data.projects.projects.push({ ...data.projects.projects[0], id: 'prj-unused', name: 'Unused' })
    const times = buildAreaFile(data, 'times', '0.5.1', NOW)
    if (times.area !== 'times') throw new Error('area')
    expect(times.content.projects.projects.map((p) => p.id)).toEqual(['prj-a', 'prj-b'])
    expect(times.content.projects.categories.map((c) => c.id)).toEqual(['cat-execution'])
  })

  it('summarizes what a file holds', () => {
    const parsed = parseAreaFile(textOf('times'), 'times')
    if (!parsed.ok) throw new Error('not ok')
    expect(summarizeAreaFile(parsed.file)).toMatchObject({
      projects: 2,
      days: 4,
      firstDate: '2025-12-30',
      lastDate: '2026-10-07',
      weeks: 1
    })
  })

  it('names the file after the area and the day', () => {
    expect(areaFileName('Projekte', '2026-11-26')).toBe('TimeLedger-Projekte-2026-11-26.json')
    expect(areaFileName('SAP bookings', '2026-11-26')).toBe(
      'TimeLedger-SAP-bookings-2026-11-26.json'
    )
  })

  it('refuses wrong files with a code', () => {
    const file = JSON.parse(textOf('projects')) as Record<string, unknown>
    const variant = (over: Record<string, unknown>) => JSON.stringify({ ...file, ...over })
    expect(parseAreaFile('hello', 'projects')).toEqual({ ok: false, error: 'notTimeLedger' })
    expect(parseAreaFile('{"a":1}', 'projects')).toEqual({ ok: false, error: 'notTimeLedger' })
    expect(parseAreaFile(textOf('projects').slice(0, 200), 'projects')).toEqual({
      ok: false,
      error: 'damaged'
    })
    const backup = JSON.stringify({ app: 'TimeLedger', formatVersion: 2, data: sampleData() })
    expect(parseAreaFile(backup, 'projects')).toEqual({ ok: false, error: 'fullBackup' })
    expect(parseAreaFile(textOf('times'), 'projects')).toEqual({
      ok: false,
      error: 'otherArea',
      area: 'times'
    })
    expect(parseAreaFile(variant({ formatVersion: DATA_FORMAT_VERSION + 1 }), 'projects')).toEqual({
      ok: false,
      error: 'newerVersion'
    })
    expect(parseAreaFile(variant({ formatVersion: 'x' }), 'projects').ok).toBe(false)
    expect(parseAreaFile(variant({ content: { projects: 'x' } }), 'projects')).toEqual({
      ok: false,
      error: 'damaged',
      place: 'content › categories'
    })
  })

  it('calls a times file damaged when hours are fractional or a project is missing', () => {
    const file = JSON.parse(textOf('times')) as {
      content: {
        days: Record<string, Record<string, { allocations: { hc: number }[] }>>
        projects: { projects: unknown[] }
      }
    }
    const fractional = structuredClone(file)
    fractional.content.days['2026']['2026-10-05'].allocations[0].hc = 4.5
    expect(parseAreaFile(JSON.stringify(fractional), 'times')).toEqual({
      ok: false,
      error: 'damaged',
      place: 'days › 2026 › 2026-10-05 › allocations › 1 › hc'
    })
    const missing = structuredClone(file)
    missing.content.projects.projects = []
    expect(parseAreaFile(JSON.stringify(missing), 'times')).toMatchObject({
      ok: false,
      error: 'damaged'
    })
  })

  it('refuses a times file with negative absence hours, an impossible date or a CSS colour', () => {
    // Review findings: such files were accepted (NaN balances, url(...) as a colour).
    const file = JSON.parse(textOf('times')) as {
      content: { days: Record<string, Record<string, Record<string, unknown>>> }
    }
    const negative = structuredClone(file)
    negative.content.days['2026']['2026-10-05'].absence = { type: 'vacation', hc: -200 }
    expect(parseAreaFile(JSON.stringify(negative), 'times')).toEqual({
      ok: false,
      error: 'damaged',
      place: 'days › 2026 › 2026-10-05 › absence › hc'
    })
    const impossible = structuredClone(file)
    impossible.content.days['2026']['2026-02-30'] = { date: '2026-02-30', intervals: [], allocations: [] }
    expect(parseAreaFile(JSON.stringify(impossible), 'times')).toMatchObject({
      place: 'days › 2026 › 2026-02-30'
    })
    const projectsFile = JSON.parse(textOf('projects')) as {
      content: { categories: { color: string }[] }
    }
    projectsFile.content.categories[0].color = 'url(file://127.0.0.1/test/x.png)'
    expect(parseAreaFile(JSON.stringify(projectsFile), 'projects')).toEqual({
      ok: false,
      error: 'damaged',
      place: 'content › categories › 1 › color'
    })
  })
})
