import { describe, expect, it } from 'vitest'
import { parseProjectList, planProjectListImport } from '@shared/importers'
import { testProject } from '@shared/demo/fixtures'
import {
  allAnswered,
  newBySubPositionKind,
  newKinds,
  problemRows,
  subPositionQuestions
} from './projectListModel'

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

describe('newKinds and newBySubPositionKind', () => {
  it('names the kinds that get new projects and counts them per kind with sub-positions', () => {
    const p = plan([['l', 'AF200200_A\nAF300300_B\nMAF400400_D\nAG100100_010_C']], ['AG100100.010'])
    expect(newKinds(p)).toEqual(['execution'])
    const af = { id: 'k-af', prefixes: ['AF'], defaults: [] }
    const maf = { id: 'k-maf', prefixes: ['MAF'], defaults: [] }
    const counts = (kinds: (typeof af)[]) =>
      newBySubPositionKind(p, { kinds }).map((x) => [x.kind.id, x.count])
    expect(counts([af, maf])).toEqual([
      ['k-af', 2],
      ['k-maf', 1]
    ])
    expect(counts([af])).toEqual([['k-af', 2]])
    expect(counts([])).toEqual([])
  })
})

describe('subPositionQuestions', () => {
  it('asks once per list with entries that gets new projects, until answered', () => {
    const p = plan([['l', 'AF200200_A\nAF210200_E\nAF300300_B\nAG100100_010_C']], [])
    const entry = { id: 't', name: 'Design', ending: '.3.00.07' }
    const af = { id: 'k-af', prefixes: ['AF'], defaults: [entry] }
    const af3 = { id: 'k-af3', prefixes: ['AF3'], defaults: [] }
    const ag = { id: 'k-ag', prefixes: ['XX'], defaults: [entry] }
    const questions = subPositionQuestions(p, { kinds: [af, af3, ag] })
    // AF3 has no entries, XX gets no new projects: no question for them.
    expect(questions.map((q) => [q.kind.id, q.count])).toEqual([['k-af', 2]])
    expect(allAnswered(questions, {})).toBe(false)
    expect(allAnswered(questions, { 'k-af': false })).toBe(true)
    expect(allAnswered([], {})).toBe(true)
  })
})
