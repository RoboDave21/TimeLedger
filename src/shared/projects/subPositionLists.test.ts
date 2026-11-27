import { describe, expect, it } from 'vitest'
import { testProject } from '../demo/fixtures'
import type { SubPositionKind, SubPositionSettings } from '../types'
import {
  hasUnnamedSubPositions,
  isUnnamedSubPosition,
  listNameForEnding,
  nameRepairs,
  projectsLackingEnding,
  withEntryAdded,
  withNamesRepaired
} from './subPositionLists'

const design = { id: 't1', name: 'Plant design', ending: '.3.00.07' }
const build = { id: 't2', name: 'Construction', ending: '.3.00.05' }
const dev = { id: 't3', name: 'Development', ending: '.1.00.02' }
const af: SubPositionKind = { id: 'k-af', prefixes: ['AF', 'MAF'], defaults: [design, build] }
const en: SubPositionKind = { id: 'k-en', prefixes: ['EN'], defaults: [dev] }
const settings: SubPositionSettings = { kinds: [af, en] }

const sub = (id: string, name: string, ending: string) => ({ id, name, ending })

describe('sub-positions without a real name', () => {
  const p = testProject('p', { code: 'AF100001' })
  it('counts empty names and names that are only the number', () => {
    expect(isUnnamedSubPosition(p, sub('s', '', '.3.00.05'))).toBe(true)
    expect(isUnnamedSubPosition(p, sub('s', ' .3.00.05 ', '.3.00.05'))).toBe(true)
    expect(isUnnamedSubPosition(p, sub('s', '3.00.05', '.3.00.05'))).toBe(true)
    expect(isUnnamedSubPosition(p, sub('s', 'AF100001.3.00.05', '.3.00.05'))).toBe(true)
    expect(isUnnamedSubPosition(p, sub('s', 'maf100001.3.00.05', '.3.00.05'))).toBe(true)
  })
  it('keeps real names, also ones with digits', () => {
    expect(isUnnamedSubPosition(p, sub('s', 'Construction', '.3.00.05'))).toBe(false)
    expect(isUnnamedSubPosition(p, sub('s', 'Phase 2', '.3.00.05'))).toBe(false)
    expect(isUnnamedSubPosition(p, sub('s', '.3.00.07', '.3.00.05'))).toBe(false)
  })
  it('tells which projects have such a sub-position', () => {
    expect(hasUnnamedSubPositions({ ...p, subPositions: [sub('a', '.3.00.05', '.3.00.05')] })).toBe(
      true
    )
    expect(hasUnnamedSubPositions({ ...p, subPositions: [sub('a', 'X', '.3.00.05')] })).toBe(false)
    expect(hasUnnamedSubPositions(p)).toBe(false)
  })
})

describe('a new list entry for existing projects', () => {
  const projects = [
    testProject('has', { code: 'AF1', subPositions: [sub('a', 'Plant design', '.3.00.07')] }),
    testProject('already', { code: 'MAF2', subPositions: [sub('b', 'Own name', '.3.00.05')] }),
    testProject('archived', {
      code: 'AF3',
      status: 'archived',
      subPositions: [sub('c', 'Plant design', '.3.00.07')]
    }),
    testProject('none', { code: 'AF4' }),
    testProject('other', { code: 'EN5', subPositions: [sub('d', 'Development', '.1.00.02')] })
  ]

  it('skips projects that have the ending, have no sub-positions or are of another list', () => {
    const ids = projectsLackingEnding(projects, settings, 'k-af', ' .3.00.05').map((p) => p.id)
    expect(ids).toEqual(['has', 'archived'])
  })

  it('adds the entry at the end, only to the given projects', () => {
    const after = withEntryAdded(projects, new Set(['has', 'already']), build)
    expect(after[0]!.subPositions!.map((s) => s.name)).toEqual(['Plant design', 'Construction'])
    expect(after[0]!.subPositions![1]!.ending).toBe('.3.00.05')
    // Has that ending already: unchanged (the same object).
    expect(after[1]).toBe(projects[1])
    expect(after[2]).toBe(projects[2])
  })
})

describe('name repair', () => {
  const projects = [
    testProject('n1', {
      code: 'AF1',
      subPositions: [sub('a', '.3.00.05', '.3.00.05'), sub('b', '.3.00.07', '.3.00.07')]
    }),
    testProject('n2', { code: 'MAF2', subPositions: [sub('c', 'MAF2.3.00.05', '.3.00.05')] }),
    testProject('named', { code: 'AF3', subPositions: [sub('d', 'My own', '.3.00.05')] }),
    testProject('en', { code: 'EN4', subPositions: [sub('e', '.3.00.05', '.3.00.05')] })
  ]

  it('finds the projects per named list entry', () => {
    const repairs = nameRepairs(projects, settings, 'k-af')
    expect(repairs.map((r) => [r.entry.name, r.projectIds])).toEqual([
      ['Plant design', ['n1']],
      ['Construction', ['n1', 'n2']]
    ])
  })

  it('offers nothing for an entry that has no real name itself', () => {
    const unnamedEntry: SubPositionKind = {
      ...af,
      defaults: [{ id: 'x', name: '3.00.05', ending: '.3.00.05' }]
    }
    expect(nameRepairs(projects, { kinds: [unnamedEntry] }, 'k-af')).toEqual([])
  })

  it('names only the unnamed sub-positions of that ending, never a real name', () => {
    const after = withNamesRepaired(projects, new Set(['n1', 'n2', 'named']), build)
    expect(after[0]!.subPositions!.map((s) => s.name)).toEqual(['Construction', '.3.00.07'])
    expect(after[1]!.subPositions![0]!.name).toBe('Construction')
    expect(after[2]).toBe(projects[2])
    expect(after[3]).toBe(projects[3])
  })
})

describe('the name a booked ending gets', () => {
  it('takes the receiver list entry, else any list, else the ending', () => {
    expect(listNameForEnding(settings, 'AF1.3.00.05', '.3.00.05')).toBe('Construction')
    expect(listNameForEnding(settings, 'EN1.3.00.07', '.3.00.07')).toBe('Plant design')
    expect(listNameForEnding(settings, 'AF1.9.99', '.9.99')).toBe('.9.99')
  })
})
