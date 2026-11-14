import ExcelJS from 'exceljs'
import type { CellValue, Workbook, Worksheet } from 'exceljs'

/**
 * Test helper: a small fictitious workbook in the layout of the old Excel
 * file (only fictitious names, codes and times). Written to an xlsx buffer
 * and read back, so the tests see what exceljs returns for a real file.
 */

const day = (y: number, m: number, d: number): Date => new Date(Date.UTC(y, m - 1, d))
const time = (h: number, m: number): Date => new Date(Date.UTC(1899, 11, 30, h, m))

function put(ws: Worksheet, row: number, column: number, value: CellValue, numFmt?: string): void {
  const cell = ws.getRow(row).getCell(column)
  cell.value = value
  if (numFmt) cell.numFmt = numFmt
}

function projects(ws: Worksheet): void {
  put(ws, 3, 21, 12.5)
  put(ws, 3, 25, 'Training')
  put(ws, 4, 25, 4711)
  put(ws, 3, 26, 'Team   meeting')
  put(ws, 4, 26, 'Noch nicht vergeben')
  put(ws, 3, 43, 'Demo development')
  put(ws, 4, 43, 'DE-0001.010')
  ws.getColumn(43).hidden = true
  put(ws, 3, 107, 'Demo plant')
  put(ws, 4, 107, '  AB-1234.020 ')
  put(ws, 3, 227, { richText: [{ text: 'Demo ' }, { text: 'offer' }] })
  put(ws, 4, 227, 'OF-0042')
  put(ws, 3, 347, 'Misc')
  put(ws, 4, 347, { formula: 'CONCATENATE("MI-","0001")', result: 'MI-0001' })
}

function dayRows(ws: Worksheet): void {
  const d = (row: number, date: CellValue): void => put(ws, row, 3, date, 'dd.mm.yyyy')
  const t = (row: number, column: number, h: number, m: number): void =>
    put(ws, row, column, time(h, m), 'hh:mm')
  d(7, day(2026, 1, 1))
  // Formula text in a time-formatted cell: exceljs returns an invalid Date for it.
  put(ws, 7, 4, { formula: 'IF(TRUE,"FEI","")', result: 'FEI' }, 'hh:mm')
  d(8, day(2026, 1, 2))
  t(8, 4, 7, 30)
  t(8, 5, 12, 0)
  t(8, 6, 12, 30)
  t(8, 7, 16, 0)
  t(8, 8, 17, 0)
  put(ws, 8, 25, 2.5)
  put(ws, 8, 27, 1)
  put(ws, 8, 107, { formula: '2+2.25', result: 4.25 })
  put(ws, 8, 43, -1)
  put(ws, 8, 349, 'Workshop   day')
  d(9, day(2026, 1, 5))
  put(ws, 9, 4, 'URL')
  d(10, day(2026, 1, 7))
  put(ws, 10, 4, 'glz')
  d(11, day(2026, 1, 8))
  put(ws, 11, 4, 'KRK')
  d(12, day(2026, 1, 9))
  put(ws, 12, 4, 0.3125)
  put(ws, 12, 5, 0.5)
  t(12, 6, 15, 0)
  t(12, 7, 14, 0)
  t(12, 9, 16, 0)
  put(ws, 12, 27, 0.5)
  d(13, day(2026, 1, 12))
  d(14, { formula: 'C13+1', result: day(2026, 1, 13) })
  put(ws, 14, 349, { richText: [{ text: 'Rich ' }, { text: 'comment' }] })
  put(ws, 15, 3, 'Total')
  put(ws, 15, 25, 99)
  d(16, day(2025, 12, 31))
  put(ws, 16, 349, 'Old year')
}

function otherSheets(wb: Workbook): void {
  const gfos = wb.addWorksheet('GFOS')
  put(gfos, 5, 23, 'Jane')
  put(gfos, 5, 18, day(2026, 1, 2), 'dd.mm.yyyy')
  put(gfos, 5, 20, time(7, 30), 'hh:mm')
  put(gfos, 5, 25, 'Homeoffice')
  put(gfos, 6, 18, day(2026, 1, 2), 'dd.mm.yyyy')
  put(gfos, 6, 20, time(12, 30), 'hh:mm')
  put(gfos, 6, 25, 'Arztbesuch')

  const hol = wb.addWorksheet('Feiertage')
  put(hol, 4, 2, day(2026, 1, 1), 'dd.mm.yyyy')
  put(hol, 4, 4, 'Neujahr')
  put(hol, 5, 2, day(2026, 1, 6), 'dd.mm.yyyy')
  put(hol, 5, 4, 'Demo holiday')
  put(hol, 6, 2, day(2026, 1, 9), 'dd.mm.yyyy')

  const cfg = wb.addWorksheet('Config & SAP buchen')
  put(cfg, 3, 9, 'Doe')
  put(cfg, 4, 9, 1234)
  put(cfg, 5, 9, 4711)
}

export async function fictitiousWorkbook(withHoursSheet = true): Promise<Workbook> {
  const wb = new ExcelJS.Workbook()
  if (withHoursSheet) {
    const ws = wb.addWorksheet('Stunden')
    projects(ws)
    dayRows(ws)
  }
  otherSheets(wb)
  const buffer = await wb.xlsx.writeBuffer()
  const loaded = new ExcelJS.Workbook()
  await loaded.xlsx.load(buffer)
  return loaded
}
