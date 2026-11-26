import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../demo/fixtures'
import { applyGfosDay, diffGfosImport } from './gfosDiff'
import { kindFromNote, parseGfosPaste } from './gfosPaste'

const row = (cells: string[]): string => cells.join('\t')

const SAMPLE = [
  'ui-button',
  'Datum\tNr\tTyp\tPersNr\tDatum\tNr\tKommen\tGehen\tName\tVorname\tTag\tBemerkung\tLfd',
  row([
    '01.09.2026',
    '1',
    '30T',
    '1234',
    '01.09.2026',
    '1',
    '07:38',
    '16:50',
    'Doe',
    'Jane',
    'Dienstag',
    '',
    '1'
  ]),
  row([
    '01.09.2026',
    '2',
    '30T',
    '1234',
    '01.09.2026',
    '2',
    '17:15',
    '19:13',
    'Doe',
    'Jane',
    'Dienstag',
    'Homeoffice',
    '2'
  ]),
  '',
  row([
    '02.09.2026',
    '1',
    '30T',
    '1234',
    '02.09.2026',
    '1',
    '07:05',
    '08:00',
    'Doe',
    'Jane',
    'Mittwoch',
    '',
    '1'
  ]),
  row([
    '02.09.2026',
    '2',
    '30T',
    '1234',
    '02.09.2026',
    '2',
    '08:00',
    '08:30',
    'Doe',
    'Jane',
    'Mittwoch',
    'Arztbesuch',
    '2'
  ]),
  row([
    '02.09.2026',
    '3',
    '30T',
    '1234',
    '02.09.2026',
    '3',
    '08:30',
    '',
    'Doe',
    'Jane',
    'Mittwoch',
    '',
    '3'
  ]),
  row([
    '02.09.2026',
    '2',
    '30T',
    '1234',
    '02.09.2026',
    '2',
    '08:00',
    '08:30',
    'Doe',
    'Jane',
    'Mittwoch',
    'Arztbesuch',
    '2'
  ])
].join('\r\n')

describe('kindFromNote', () => {
  it('maps keywords', () => {
    expect(kindFromNote('Homeoffice')).toBe('homeoffice')
    expect(kindFromNote('home office')).toBe('homeoffice')
    expect(kindFromNote('Arztbesuch')).toBe('paidAbsence')
    expect(kindFromNote('Behörde')).toBe('paidAbsence')
    expect(kindFromNote('Doctor')).toBe('paidAbsence')
    expect(kindFromNote('Zeitausgleich')).toBe('flextime')
    expect(kindFromNote('GLZ')).toBe('flextime')
    expect(kindFromNote('GLZX')).toBe('office')
    expect(kindFromNote('')).toBe('office')
    expect(kindFromNote('Dienstreise')).toBe('businessTrip')
    expect(kindFromNote('Passive Reisezeit')).toBe('passiveTravel')
    expect(kindFromNote('Passive RZ Dienstreise')).toBe('passiveTravel')
    expect(kindFromNote('Schulung')).toBe('training')
    expect(kindFromNote('Seminar Excel')).toBe('training')
  })
})

describe('parseGfosPaste', () => {
  it('parses tab-separated rows', () => {
    const r = parseGfosPaste(SAMPLE)
    expect(r.days.map((d) => d.date)).toEqual(['2026-09-01', '2026-09-02'])
    expect(r.days[0]!.intervals).toEqual([
      { start: 458, end: 1010, kind: 'office' },
      { start: 1035, end: 1153, kind: 'homeoffice' }
    ])
    expect(r.days[1]!.intervals).toEqual([
      { start: 425, end: 480, kind: 'office' },
      { start: 480, end: 510, kind: 'paidAbsence', note: 'Arztbesuch' },
      { start: 510, end: null, kind: 'office' }
    ])
    // "ui-button" and the heading have neither a date nor a clock time: left out silently.
    expect(r.skipped).toEqual([])
  })
  it('handles space-separated variants with keyword fallback', () => {
    const text = [
      '03.09.2026 1 30T 1234 03.09.2026 1 12:30 07:15 Doe Jane Donnerstag 1',
      '03.09.2026 2 30T 1234 03.09.2026 2 07:00 Doe Jane Donnerstag Zeitausgleich 2',
      '03.09.2026 3 30T 1234 03.09.2026 3 13:00 16:00 Doe Jane Donnerstag Home Office 3'
    ].join('\n')
    const r = parseGfosPaste(text)
    expect(r.days[0]!.intervals).toEqual([
      { start: 420, end: null, kind: 'flextime', note: 'Zeitausgleich' },
      { start: 750, end: 435, kind: 'office' },
      { start: 780, end: 960, kind: 'homeoffice' }
    ])
  })
  it('skips lines without time and invalid values', () => {
    const r = parseGfosPaste(
      '04.09.2026 nothing here\n31.02.2026 07:00 08:00\n05.09.2026 25:00 26:00\n   \n'
    )
    expect(r.days).toEqual([])
    expect(r.skipped.map((s) => s.reason)).toEqual([
      'noClockTime',
      'invalidDate',
      'invalidClockTime'
    ])
    expect(r.skipped.map((s) => s.value)).toEqual([undefined, '31.02.2026', '25:00'])
    expect(r.skipped[0]!.lineNo).toBe(1)
  })
  it('handles empty input', () => {
    expect(parseGfosPaste('')).toEqual({ days: [], skipped: [] })
  })
  it('keeps non-homeoffice notes from short tab rows via fallback', () => {
    const r = parseGfosPaste('07.09.2026\t07:00\t09:00\tBehördenweg')
    expect(r.days[0]!.intervals[0]).toEqual({
      start: 420,
      end: 540,
      kind: 'paidAbsence',
      note: 'Behördenweg'
    })
  })
})

describe('diff and apply', () => {
  it('classifies days as new, same or changed', () => {
    const data = withDays(testData('2026-09-10'), [
      dayEntry('2026-09-01', [iv('07:38', '16:50'), iv('17:15', '19:13', 'homeoffice')]),
      dayEntry('2026-09-02', [iv('07:05', '08:00')]),
      dayEntry('2026-09-03', [], { absence: { type: 'vacation' } })
    ])
    const parsed = parseGfosPaste(SAMPLE)
    parsed.days.push({ date: '2026-09-03', intervals: [iv('07:00', '08:00')] })
    const rows = diffGfosImport(data, parsed)
    expect(rows.map((r) => [r.date, r.status])).toEqual([
      ['2026-09-01', 'same'],
      ['2026-09-02', 'changed'],
      ['2026-09-03', 'new']
    ])
    expect(rows[1]!.before).toHaveLength(1)
    expect(rows[1]!.after).toHaveLength(3)
  })
  it('replaces intervals only', () => {
    const entry = dayEntry('2026-09-02', [iv('07:05', '08:00')], {
      note: 'workshop',
      workedOverrideHc: 800,
      absence: { type: 'vacation', hc: 100 },
      allocations: [{ projectId: 'p', hc: 800 }]
    })
    const day = { date: '2026-09-02', intervals: [iv('08:00', '12:00')] }
    const next = applyGfosDay(entry, day)
    expect(next).toEqual({ ...entry, intervals: [iv('08:00', '12:00')] })
    expect(next.intervals[0]).not.toBe(day.intervals[0])
    expect(applyGfosDay(undefined, day)).toEqual({
      date: '2026-09-02',
      intervals: day.intervals,
      allocations: []
    })
  })
})
