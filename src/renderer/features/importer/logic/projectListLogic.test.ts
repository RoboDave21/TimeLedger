import { describe, expect, it } from 'vitest'
import { parseProjectList, planProjectListImport } from '@shared/importers'
import { testProject } from '@shared/demo/fixtures'
import { newKinds, newWithSubPositions, problemRows } from './projectListModel'

/** Fictitious lists only. */

function plan(files: [string, string][], codes: string[] = []) {
  const lists = files.map(([name, text]) => parseProjectList(text, name))
  const projects = codes.map((code, i) => testProject(`prj-${i}`, { code }))
  return planProjectListImport(lists, projects)
}

describe('problemRows', () => {
  it('lists skipped and duplicate lines in file and line order with what happens', () => {
    const p = plan(
      [
        ['AG.txt', 'AG100100_010_Alpha\nAG1001XX_020_Beta\nAG100100_010_Alpha West'],
        ['AF.txt', 'Execution projects\nAF200200_Gamma\nAG100100_010_Alpha\nAF300300_D\nAF300300_E']
      ],
      ['MAF300300']
    )
    expect(
      problemRows(p).map((r) => [r.file, r.line, r.outcome, r.reason, r.first?.sameFile])
    ).toEqual([
      ['AG.txt', 2, 'skipped', 'placeholder', undefined],
      ['AG.txt', 3, 'nameInNotes', 'sameNumberOtherName', true],
      ['AF.txt', 1, 'unrecognised', 'unrecognised', undefined],
      ['AF.txt', 3, 'notTwice', 'sameNumber', false],
      ['AF.txt', 5, 'notTwice', 'sameNumberExists', true]
    ])
  })
})

describe('newKinds and newWithSubPositions', () => {
  it('names the kinds that get new projects and counts the AF ones', () => {
    const p = plan([['l', 'AF200200_A\nAF300300_B\nAG100100_010_C']], ['AG100100.010'])
    expect(newKinds(p)).toEqual(['execution'])
    expect(newWithSubPositions(p, { prefix: 'AF', defaults: [] })).toBe(2)
    expect(newWithSubPositions(p, { prefix: '', defaults: [] })).toBe(0)
  })
})
