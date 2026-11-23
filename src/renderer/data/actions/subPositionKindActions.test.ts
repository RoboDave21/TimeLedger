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
import { giveDefaultSubPositions } from './subPositionActions'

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
