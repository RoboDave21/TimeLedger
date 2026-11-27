import { beforeEach, describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '@shared/defaults'
import { testProject } from '@shared/demo'
import { UserError } from '../errors'
import { undo } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { addProject } from './projectActions'
import {
  addDefaultSubPosition,
  addSubPositionKind,
  addSubPositionPrefix,
  removeSubPositionKind,
  removeSubPositionPrefix
} from './subPositionKindActions'
import { addEntryToProjects, repairSubPositionNames } from './subPositionActions'
import { giveDefaultSubPositions } from './bareHoursActions'

const kinds = () => getData().settings.subPositions.kinds
const project = (id: string) => getData().projects.projects.find((p) => p.id === id)

describe('kinds of projects with sub-positions', () => {
  beforeEach(() => {
    setupStore((d) => {
      d.settings.subPositions = {
        kinds: [{ id: 'k-af', prefixes: ['AF', 'MAF'], defaults: [] }]
      }
      d.projects.projects.push(
        testProject('prj-af', { code: 'AF100' }),
        testProject('prj-en', { code: 'MEN200' })
      )
    })
  })

  it('adds a kind and beginnings, upper case', () => {
    const id = addSubPositionKind(' en ')
    addSubPositionPrefix(id, 'men')
    expect(kinds().map((k) => k.prefixes)).toEqual([
      ['AF', 'MAF'],
      ['EN', 'MEN']
    ])
    removeSubPositionPrefix(id, 'EN')
    expect(kinds()[1]!.prefixes).toEqual(['MEN'])
  })

  it('refuses a beginning that is empty or already in a kind', () => {
    const id = addSubPositionKind('EN')
    expect(() => addSubPositionPrefix(id, 'af')).toThrow(UserError)
    expect(() => addSubPositionPrefix(id, 'EN')).toThrow(UserError)
    expect(() => addSubPositionPrefix(id, '  ')).toThrow(UserError)
    expect(() => addSubPositionKind('MAF')).toThrow(UserError)
    expect(kinds()).toHaveLength(2)
  })

  it("gives new projects their kind's defaults and fills each kind separately", () => {
    const en = addSubPositionKind('EN')
    addSubPositionPrefix(en, 'MEN')
    addDefaultSubPosition('k-af', 'Plant design', '3.00.07')
    addDefaultSubPosition(en, 'Development', '.1.00.02')
    const newEn = addProject({ name: 'New EN', code: 'EN300', categoryId: CATEGORY_IDS.other })
    expect(project(newEn)!.subPositions?.map((s) => s.ending)).toEqual(['.1.00.02'])

    expect(giveDefaultSubPositions(en)).toBe(1)
    expect(project('prj-en')!.subPositions?.map((s) => s.name)).toEqual(['Development'])
    expect(project('prj-af')!.subPositions).toBeUndefined()
    expect(giveDefaultSubPositions('k-af')).toBe(1)
    expect(project('prj-af')!.subPositions?.map((s) => s.ending)).toEqual(['.3.00.07'])
  })

  it('removes a kind in one undo step', () => {
    addDefaultSubPosition('k-af', 'Plant design', '.3.00.07')
    expect(removeSubPositionKind('k-af')).toBe(true)
    expect(kinds()).toEqual([])
    undo()
    expect(kinds()[0]!.defaults.map((d) => d.name)).toEqual(['Plant design'])
  })
})

describe('list entries and existing projects', () => {
  beforeEach(() => {
    setupStore((d) => {
      d.settings.subPositions = {
        kinds: [{ id: 'k-af', prefixes: ['AF', 'MAF'], defaults: [] }]
      }
      const sub = (id: string, name: string, ending: string) => ({ id, name, ending })
      d.projects.projects.push(
        testProject('prj-1', { code: 'AF100', subPositions: [sub('a', '.3.00.05', '.3.00.05')] }),
        testProject('prj-2', {
          code: 'MAF200',
          status: 'archived',
          subPositions: [sub('b', 'Design', '.3.00.07')]
        }),
        testProject('prj-3', { code: 'AF300' })
      )
    })
  })

  it('adds a new entry to the projects that lack it, in one undo step', () => {
    const id = addDefaultSubPosition('k-af', 'Construction', '.3.00.05')
    expect(addEntryToProjects('k-af', id)).toBe(1)
    expect(project('prj-2')!.subPositions!.map((s) => s.name)).toEqual(['Design', 'Construction'])
    // prj-1 has the ending (kept as it is), prj-3 has no sub-positions at all.
    expect(project('prj-1')!.subPositions!.map((s) => s.name)).toEqual(['.3.00.05'])
    expect(project('prj-3')!.subPositions).toBeUndefined()
    undo()
    expect(project('prj-2')!.subPositions).toHaveLength(1)
    expect(kinds()[0]!.defaults).toHaveLength(1)
  })

  it('names sub-positions that have only their number, in one undo step', () => {
    const id = addDefaultSubPosition('k-af', 'Construction', '.3.00.05')
    expect(repairSubPositionNames('k-af', id)).toBe(1)
    expect(project('prj-1')!.subPositions![0]!.name).toBe('Construction')
    expect(repairSubPositionNames('k-af', id)).toBe(0)
    undo()
    expect(project('prj-1')!.subPositions![0]!.name).toBe('.3.00.05')
  })
})
