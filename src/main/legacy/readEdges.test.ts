import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { defaultAppData } from '@shared/defaults'
import { legacyProblems } from '@shared/importers'
import { applyLegacyPlan } from '@shared/importers/legacyApply'
import { defaultLegacyOptions, planLegacyImport } from '@shared/importers/legacyPlan'
import { endClockOf } from './cellValue'
import { readLegacyWorkbook } from './readWorkbook'

/**
 * Edges of the old Excel workbook (review findings of 0.5.2, package W3):
 * one date on two rows, formulas without a value, "24:00", a stray cell far
 * down. Fictitious workbook written and read back as real XLSX bytes.
 */

const TODAY = '2026-11-27'
const DAY = (d: number) => new Date(Date.UTC(2026, 10, d))
const TIME = (h: number, m = 0) => new Date(Date.UTC(1899, 11, 30, h, m))

interface Row {
  date: Date
  hours?: ExcelJS.CellValue
  start?: ExcelJS.CellValue
  end?: ExcelJS.CellValue
}

async function workbook(rows: Row[], extra?: (ws: ExcelJS.Worksheet) => void) {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Stunden')
  ws.getCell('Y3').value = 'Demo project'
  ws.getCell('Y4').value = 'AG100100.010'
  rows.forEach((r, i) => {
    const row = 7 + i
    ws.getCell(`C${row}`).value = r.date
    if (r.start !== undefined) ws.getCell(`D${row}`).value = r.start
    if (r.end !== undefined) ws.getCell(`E${row}`).value = r.end
    if (r.hours !== undefined) ws.getCell(`Y${row}`).value = r.hours
  })
  extra?.(ws)
  const loaded = new ExcelJS.Workbook()
  await loaded.xlsx.load(await wb.xlsx.writeBuffer())
  return readLegacyWorkbook(loaded, 'demo.xlsx')
}

function planAndApply(result: Awaited<ReturnType<typeof workbook>>) {
  const data = defaultAppData(TODAY)
  let n = 0
  const plan = planLegacyImport(data, result, defaultLegacyOptions(data, result), {
    newId: () => `prj-${++n}`,
    createdAt: '2026-11-27T10:00:00Z'
  })
  return { plan, after: applyLegacyPlan(data, plan) }
}

describe('one date on two rows', () => {
  it('different rows become one day: the preview counts what is written', async () => {
    const result = await workbook([
      { date: DAY(16), hours: 2, start: TIME(7), end: TIME(9) },
      { date: DAY(16), hours: 3, start: TIME(10), end: TIME(13) }
    ])
    expect(result.days).toHaveLength(1)
    expect(result.days[0]!.intervals.map((i) => [i.start, i.end])).toEqual([
      [420, 540],
      [600, 780]
    ])
    const { plan, after } = planAndApply(result)
    expect(plan).toMatchObject({ projectHc: 500, newDays: 1 })
    expect(after.days['2026']!['2026-11-16']!.allocations.map((a) => a.hc)).toEqual([500])
    expect(legacyProblems(result)).toContainEqual({
      file: 'demo.xlsx',
      date: '2026-11-16',
      column: 'C8',
      reason: 'duplicateDate',
      params: { other: 7 },
      consequence: 'rowsMerged'
    })
  })

  it('the same row twice is read once', async () => {
    const row = { date: DAY(16), hours: 2, start: TIME(7), end: TIME(9) }
    const result = await workbook([row, row])
    const { plan } = planAndApply(result)
    expect(plan.projectHc).toBe(200)
    expect(result.warnings).toMatchObject([{ code: 'duplicateDate', merged: false }])
    expect(legacyProblems(result)[0]!.consequence).toBe('countedOnce')
  })
})

describe('formulas without a value', () => {
  it('an error and a formula without a saved result are said with their cell', async () => {
    const result = await workbook([
      { date: DAY(16), hours: { formula: '1+2', result: 3 } as ExcelJS.CellFormulaValue },
      { date: DAY(17), hours: { formula: '1+2' } as ExcelJS.CellFormulaValue },
      {
        date: DAY(18),
        hours: { formula: '1/0', result: { error: '#DIV/0!' } } as ExcelJS.CellFormulaValue,
        start: TIME(8),
        end: { formula: 'D9+1', result: { error: '#REF!' } } as ExcelJS.CellFormulaValue
      }
    ])
    expect(result.days.map((d) => [d.date, d.allocations.map((a) => a.hc)])).toEqual([
      ['2026-11-16', [300]]
    ])
    expect(result.warnings).toEqual([
      { code: 'formulaWithoutResult', date: '2026-11-17', cell: 'Y8' },
      { code: 'formulaError', date: '2026-11-18', cell: 'E9', value: '#REF!' },
      { code: 'formulaError', date: '2026-11-18', cell: 'Y9', value: '#DIV/0!' }
    ])
    expect(legacyProblems(result).map((p) => [p.column, p.reason, p.consequence])).toEqual([
      ['Y8', 'formulaWithoutResult', 'cellSkipped'],
      ['E9', 'formulaError', 'cellSkipped'],
      ['Y9', 'formulaError', 'cellSkipped']
    ])
  })
})

describe('the end of the day', () => {
  it('reads 24:00 as the end of the day, typed or stored as one whole day', async () => {
    expect(endClockOf(1)).toBe(1440)
    expect(endClockOf('24:00')).toBe(1440)
    expect(endClockOf(new Date(Date.UTC(1899, 11, 31)))).toBe(1440)
    expect(endClockOf(TIME(0))).toBe(0)
    const result = await workbook([{ date: DAY(16), start: TIME(20), end: 1 }])
    expect(result.warnings).toEqual([])
    expect(result.days[0]!.intervals).toMatchObject([{ start: 1200, end: 1440 }])
  })
})

describe('a stray cell far down the sheet', () => {
  it('visits only rows that hold something', async () => {
    const started = Date.now()
    const result = await workbook([{ date: DAY(16), hours: 1 }], (ws) => {
      ws.getCell('A1000000').value = 'x'
    })
    expect(result.days).toHaveLength(1)
    expect(Date.now() - started).toBeLessThan(5000)
  })
})
