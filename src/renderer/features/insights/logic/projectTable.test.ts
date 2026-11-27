import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo/fixtures'
import { csvField, csvText, projectsCsv } from './csv'
import type { ProjectRow } from './insightsModel'
import { filterRows, nextSort, sortRows, tableTotals } from './projectTable'

function row(id: string, name: string, over: Partial<ProjectRow> = {}): ProjectRow {
  return {
    projectId: id,
    project: testProject(id, { name, code: `C-${id}` }),
    categoryId: 'cat-a',
    hc: 100,
    sharePct: 10,
    days: 1,
    first: '2026-01-05',
    last: '2026-01-05',
    archived: false,
    ...over
  }
}

const rows = [
  row('1', 'Beta', { hc: 500, categoryId: 'cat-b', days: 3, last: '2026-03-01' }),
  row('2', 'alpha', { hc: 200, first: '2026-02-01' }),
  row('3', 'Gamma; "x"', { hc: 1250, archived: true, categoryId: 'cat-b', sharePct: null })
]
const nameOf = (r: ProjectRow) => r.project?.name ?? '?'
const rank = (id: string) => ['cat-a', 'cat-b'].indexOf(id)

describe('project table', () => {
  it('filters by category and by every search word in name or code', () => {
    expect(filterRows(rows, { categoryId: 'cat-b', words: [] }).map((r) => r.projectId)).toEqual([
      '1',
      '3'
    ])
    expect(filterRows(rows, { categoryId: null, words: ['c-2'] }).map((r) => r.projectId)).toEqual([
      '2'
    ])
    expect(filterRows(rows, { categoryId: null, words: ['gam', 'x'] })).toHaveLength(1)
  })

  it('sorts by any column, ties by hours then name', () => {
    const ids = (key: Parameters<typeof nextSort>[1], dir: 'asc' | 'desc') =>
      sortRows(rows, { key, dir }, nameOf, rank).map((r) => r.projectId)
    expect(ids('hours', 'desc')).toEqual(['3', '1', '2'])
    expect(ids('name', 'asc')).toEqual(['2', '1', '3'])
    expect(ids('category', 'asc')).toEqual(['2', '3', '1'])
    expect(ids('last', 'desc')).toEqual(['1', '3', '2'])
    expect(ids('days', 'desc')).toEqual(['1', '3', '2'])
  })

  it('flips the direction on the same column and starts text columns with A', () => {
    expect(nextSort({ key: 'hours', dir: 'desc' }, 'hours')).toEqual({ key: 'hours', dir: 'asc' })
    expect(nextSort({ key: 'hours', dir: 'desc' }, 'name')).toEqual({ key: 'name', dir: 'asc' })
    expect(nextSort({ key: 'name', dir: 'asc' }, 'first')).toEqual({ key: 'first', dir: 'desc' })
  })

  it('adds up the visible rows', () => {
    expect(tableTotals(rows, 2000)).toEqual({ hc: 1950, sharePct: 98 })
    expect(tableTotals([], 0)).toEqual({ hc: 0, sharePct: null })
  })
})

describe('projects CSV', () => {
  it('quotes fields with separators or quotes', () => {
    expect(csvField('plain')).toBe('plain')
    expect(csvField('a;b')).toBe('"a;b"')
    expect(csvField('say "hi"')).toBe('"say ""hi"""')
  })

  it('writes semicolon rows with the decimal separator of the language', () => {
    const csv = projectsCsv('de', rows.slice(2), nameOf, () => 'Angebote')
    const lines = csv.split('\r\n')
    expect(lines[0]).toBe(
      'Projekt;Kategorie;Empfänger;Stunden;Anteil (%);Tage mit Stunden;Erster Tag;Letzter Tag;Archiviert'
    )
    expect(lines[1]).toBe('"Gamma; ""x""";Angebote;C-3;12,50;;1;2026-01-05;2026-01-05;ja')
    expect(lines[2]).toBe('')
    const en = projectsCsv('en', rows.slice(0, 1), nameOf, () => 'Offers').split('\r\n')[1]
    expect(en).toBe('Beta;Offers;C-1;5.00;10;3;2026-01-05;2026-03-01;')
  })

  it('shows text that looks like a formula as text, numbers stay numbers', () => {
    for (const v of ['=1+1', '+49 123', '-x', '@SUM(A1)', '\tx']) expect(csvText(v)).toBe(`'${v}`)
    expect(csvText('\rx')).toBe(`"'\rx"`)
    expect(csvText('=a;b')).toBe(`"'=a;b"`)
    expect(csvText('Plain = fine')).toBe('Plain = fine')
    expect(csvText('')).toBe('')
    const evil = row('4', '=HYPERLINK("http://x","y")', { hc: -150 })
    const line = projectsCsv('de', [evil], nameOf, () => '+Kat').split('\r\n')[1]
    expect(line.split(';')[0]).toBe(`"'=HYPERLINK(""http://x"",""y"")"`)
    // The negative hours stay a number; the category is text.
    expect(line).toContain(";'+Kat;")
    expect(line).toContain(';-1,50;')
  })
})
