import { describe, expect, it } from 'vitest'
import { testProject } from '../demo/fixtures'
import type { BookingRecord, Project } from '../types'
import { convertSubPositionCodes, type SubPositionDocs } from './convert'

/** Fictitious numbers only. */

function docs(projects: Project[], extra: Partial<SubPositionDocs> = {}): SubPositionDocs {
  return {
    projects: { categories: [], projects },
    days: {},
    weekAllocations: {},
    bookings: { records: [] },
    ...extra
  }
}

const record = (items: BookingRecord['items']): BookingRecord => ({
  id: 'bkg-1',
  createdAt: '2026-10-31T10:00:00.000Z',
  from: '2026-10-01',
  to: '2026-10-31',
  periodLabel: 'Oktober 2026',
  lines: items.map((i) => ({
    projectId: i.projectId,
    name: 'Old name',
    sendingCostCenter: '4711',
    activityType: '4711',
    receiver: 'AF100001.3.00.07',
    hc: i.hc,
    unit: 'h',
    personnelNo: '1234',
    text: 'Doe: Oktober 2026'
  })),
  items
})

describe('convertSubPositionCodes', () => {
  it('leaves data without AF receivers + endings alone (same objects)', () => {
    const input = docs([
      testProject('a', { code: 'AG100100.010' }),
      testProject('b', { code: 'AF100001' }),
      testProject('c', { code: '4711' })
    ])
    const out = convertSubPositionCodes(input)
    expect(out.converted).toEqual([])
    expect(out.docs).toBe(input)
    expect(out.changed).toEqual({
      projects: false,
      years: [],
      weekAllocations: false,
      bookings: false
    })
  })

  it('turns one project with a full receiver into project + sub-position, keeping everything', () => {
    const p = testProject('p1', {
      name: 'Cooling North design',
      code: 'AF100001.3.00.07',
      color: '#123456',
      notes: 'Note',
      status: 'archived'
    })
    const input = docs([p], {
      days: {
        '2026': {
          '2026-10-05': {
            date: '2026-10-05',
            intervals: [],
            allocations: [
              { projectId: 'p1', hc: 300, note: 'n' },
              { projectId: 'x', hc: 100 }
            ]
          }
        }
      },
      weekAllocations: { '2026-10-05': [{ projectId: 'p1', hc: 200 }] },
      bookings: { records: [record([{ date: '2026-10-05', projectId: 'p1', hc: 300 }])] }
    })
    const out = convertSubPositionCodes(input)
    const [project] = out.docs.projects.projects
    expect(project).toMatchObject({
      id: 'p1',
      name: 'Cooling North design',
      code: 'AF100001',
      color: '#123456',
      notes: 'Note',
      status: 'archived',
      subPositions: [{ id: 'sub-p1', name: 'Cooling North design', ending: '.3.00.07' }]
    })
    expect(out.docs.days['2026']['2026-10-05'].allocations).toEqual([
      { projectId: 'p1', subPositionId: 'sub-p1', hc: 300, note: 'n' },
      { projectId: 'x', hc: 100 }
    ])
    expect(out.docs.weekAllocations['2026-10-05']).toEqual([
      { projectId: 'p1', subPositionId: 'sub-p1', hc: 200 }
    ])
    const r = out.docs.bookings.records[0]
    expect(r.items[0]).toEqual({
      date: '2026-10-05',
      projectId: 'p1',
      subPositionId: 'sub-p1',
      hc: 300
    })
    expect(r.lines[0]).toMatchObject({
      projectId: 'p1',
      subPositionId: 'sub-p1',
      receiver: 'AF100001.3.00.07'
    })
    expect(out.changed).toEqual({
      projects: true,
      years: ['2026'],
      weekAllocations: true,
      bookings: true
    })
  })

  it('merges two projects of the same AF number into one project with two sub-positions', () => {
    const input = docs(
      [
        testProject('p1', { name: 'Hall 7 design', code: 'AF100002.3.00.07', color: '#111111' }),
        testProject('other', { code: 'AG100100.010' }),
        testProject('p2', {
          name: 'Hall 7 layout',
          code: 'AF100002.3.00.05.02',
          pinned: true,
          notes: 'Second',
          createdAt: '2025-05-01T08:00:00.000Z'
        })
      ],
      {
        days: {
          '2026': {
            '2026-10-06': {
              date: '2026-10-06',
              intervals: [],
              allocations: [
                { projectId: 'p2', hc: 100 },
                { projectId: 'p1', hc: 200 }
              ]
            }
          }
        }
      }
    )
    const out = convertSubPositionCodes(input, [
      { id: 't1', name: 'Layout planning', ending: '.3.00.05.02' }
    ])
    expect(out.docs.projects.projects.map((p) => p.id)).toEqual(['p1', 'other'])
    expect(out.docs.projects.projects[0]).toMatchObject({
      name: 'Hall 7 design',
      code: 'AF100002',
      color: '#111111',
      pinned: true,
      notes: 'Second',
      createdAt: '2025-05-01T08:00:00.000Z',
      subPositions: [
        { id: 'sub-p1', name: 'Hall 7 design', ending: '.3.00.07' },
        // The ending matches a default sub-position: its name is taken.
        { id: 'sub-p2', name: 'Layout planning', ending: '.3.00.05.02' }
      ]
    })
    expect(out.docs.days['2026']['2026-10-06'].allocations).toEqual([
      { projectId: 'p1', subPositionId: 'sub-p2', hc: 100 },
      { projectId: 'p1', subPositionId: 'sub-p1', hc: 200 }
    ])
  })

  it('uses an existing project holding just the number, and matches with and without M', () => {
    const input = docs([
      testProject('ending', { code: 'MAF100003.3.00.07', name: 'Old design' }),
      testProject('bare', { code: 'AF100003', name: 'Pump station', status: 'archived' })
    ])
    const out = convertSubPositionCodes(input)
    expect(out.docs.projects.projects).toHaveLength(1)
    expect(out.docs.projects.projects[0]).toMatchObject({
      id: 'bare',
      code: 'AF100003',
      name: 'Pump station',
      status: 'active',
      subPositions: [{ id: 'sub-ending', name: 'Old design', ending: '.3.00.07' }]
    })
  })

  it('gives projects with the same full receiver one sub-position and merges their rows', () => {
    const input = docs(
      [
        testProject('p1', { code: 'AF100004.3.00.07' }),
        testProject('p2', { code: 'af100004.3.00.07' })
      ],
      {
        weekAllocations: {
          '2026-10-12': [
            { projectId: 'p1', hc: 100, note: 'a' },
            { projectId: 'p2', hc: 50, note: 'b' }
          ]
        }
      }
    )
    const out = convertSubPositionCodes(input)
    expect(out.docs.projects.projects[0].subPositions).toEqual([
      { id: 'sub-p1', name: 'p1', ending: '.3.00.07' }
    ])
    expect(out.docs.weekAllocations['2026-10-12']).toEqual([
      { projectId: 'p1', subPositionId: 'sub-p1', hc: 150, note: 'a; b' }
    ])
  })

  it('gives the same result when run again on half-converted data', () => {
    const projects = [testProject('p1', { code: 'AF100005.3.00.07' })]
    const once = convertSubPositionCodes(
      docs(projects, { weekAllocations: { '2026-10-12': [{ projectId: 'p1', hc: 100 }] } })
    )
    // Hours were written, projects.json was not yet: convert again.
    const again = convertSubPositionCodes(
      docs(projects, { weekAllocations: once.docs.weekAllocations })
    )
    expect(again.docs.weekAllocations).toEqual(once.docs.weekAllocations)
    expect(again.docs.projects).toEqual(once.docs.projects)
  })
})
