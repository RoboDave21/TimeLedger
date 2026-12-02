import { describe, expect, it } from 'vitest'
import { testData, testProject } from '../demo/fixtures'
import { learnSpellings } from './spellingFacts'
import {
  codeInMonth,
  receiverOn,
  spellingParts,
  spellingsOf,
  storedSpellings,
  suggestedEarlierSpelling,
  withEarlierSpelling,
  withoutSpelling,
  withSpellingMonth
} from './spellings'
import { projectMonthHours, spellingUsage } from './spellingUsage'

/** Spellings of a receiver over time (AG / MAG). Fictitious receivers only. */

const offer = testProject('prj-o', {
  code: 'MAG100123',
  spellings: [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }]
})

describe('which spelling applies', () => {
  it('takes the one whose month has begun, the first from the beginning', () => {
    expect(codeInMonth(offer, '2019-01')).toBe('AG100123')
    expect(codeInMonth(offer, '2025-03')).toBe('AG100123')
    expect(codeInMonth(offer, '2025-04')).toBe('MAG100123')
    expect(codeInMonth(offer, '2026-11')).toBe('MAG100123')
  })

  it('adds the ending of a sub-position', () => {
    const af = testProject('prj-f', {
      code: 'MAF200456',
      spellings: [{ code: 'AF200456' }, { code: 'MAF200456', from: '2025-04' }],
      subPositions: [{ id: 'sub-1', name: 'Design', ending: '.3.00.07' }]
    })
    const sub = af.subPositions![0]
    expect(receiverOn(af, sub, '2025-03-31')).toBe('AF200456.3.00.07')
    expect(receiverOn(af, sub, '2025-04-01')).toBe('MAF200456.3.00.07')
  })

  it('splits a range that spans a change', () => {
    expect(spellingParts(offer, { from: '2025-03-01', to: '2025-04-30' })).toEqual([
      { code: 'AG100123', range: { from: '2025-03-01', to: '2025-03-31' } },
      { code: 'MAG100123', range: { from: '2025-04-01', to: '2025-04-30' } }
    ])
    expect(spellingParts(offer, { from: '2025-04-01', to: '2025-04-30' })).toEqual([
      { code: 'MAG100123', range: { from: '2025-04-01', to: '2025-04-30' } }
    ])
  })

  it('a project without a history has one spelling: its receiver', () => {
    const plain = testProject('prj-p', { code: ' AG100789 ' })
    expect(spellingsOf(plain)).toEqual([{ code: 'AG100789' }])
    expect(codeInMonth(plain, '2020-01')).toBe('AG100789')
    expect(storedSpellings(plain)).toBeUndefined()
  })
})

describe('the stored list is kept clean', () => {
  it('sorts, joins neighbours, keeps the last one the receiver', () => {
    const messy = testProject('prj-m', {
      code: 'MAG100124',
      spellings: [
        { code: 'MAG100123', from: '2025-04' },
        { code: 'AG100123', from: '2024-01' },
        { code: 'AG100123', from: '2024-06' },
        { code: ' ', from: '2023-01' },
        { code: 'X', from: 'April' }
      ]
    })
    // "X" has no valid month: it counts as the first; "AG100123" from 2024-01 follows it.
    expect(spellingsOf(messy)).toEqual([
      { code: 'X' },
      { code: 'AG100123', from: '2024-01' },
      { code: 'MAG100124', from: '2025-04' }
    ])
  })

  it('drops a history that says only the receiver', () => {
    const same = testProject('prj-s', {
      code: 'MAG100123',
      spellings: [{ code: 'mag100123' }, { code: 'MAG100123', from: '2025-04' }]
    })
    expect(storedSpellings(same)).toBeUndefined()
  })
})

describe('the owner edits the list in the project dialog', () => {
  const list = spellingsOf(offer)

  it('changes the month a spelling applies from', () => {
    const next = withSpellingMonth(list, 1, '2025-05')
    expect(spellingsOf({ code: 'MAG100123', spellings: next })[1]).toEqual({
      code: 'MAG100123',
      from: '2025-05'
    })
    // The first one stays "from the beginning".
    expect(withSpellingMonth(list, 0, '2020-01')).toEqual(list)
  })

  it('adds an earlier spelling; the former first one gets a month', () => {
    const plain = spellingsOf(testProject('prj-p', { code: 'MAG100555' }))
    expect(suggestedEarlierSpelling(plain)).toBe('AG100555')
    expect(withEarlierSpelling(plain, 'AG100555', '2025-04')).toEqual([
      { code: 'AG100555' },
      { code: 'MAG100555', from: '2025-04' }
    ])
    expect(suggestedEarlierSpelling([{ code: 'AG100555' }])).toBe('')
  })

  it('deletes a spelling; its months go to the one before (never the receiver itself)', () => {
    expect(withoutSpelling(list, 0)).toEqual([{ code: 'MAG100123' }])
    expect(withoutSpelling(list, 1)).toEqual(list)
    const three = [{ code: 'A' }, { code: 'B', from: '2024-01' }, { code: 'C', from: '2025-01' }]
    expect(withoutSpelling(three, 1)).toEqual([{ code: 'A' }, { code: 'C', from: '2025-01' }])
  })
})

describe('learning spellings from SAP files', () => {
  const months = (from: number, to: number, year: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => `${year}-${String(from + i).padStart(2, '0')}`)
  const facts = (code: string, list: string[]) => list.map((month) => ({ month, code }))
  const allFiles = [
    ...facts('AG100123', [...months(1, 12, 2024), ...months(1, 3, 2025)]),
    ...facts('MAG100123', [...months(4, 12, 2025), ...months(1, 10, 2026)])
  ]
  const expected = [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-04' }]

  it('re-learning all old files gives the past back (in any order)', () => {
    for (const newest of [true, false]) {
      expect(learnSpellings([{ code: 'MAG100123' }], allFiles, newest)).toEqual(expected)
      expect(learnSpellings([{ code: 'MAG100123' }], [...allFiles].reverse(), newest)).toEqual(
        expected
      )
    }
  })

  it('the newest file with "M": new receiver from its month, the old one stays before', () => {
    expect(learnSpellings([{ code: 'AG100123' }], facts('MAG100123', ['2025-04']), true)).toEqual(
      expected
    )
  })

  it('an older file (hours after it) keeps the receiver after it, as before', () => {
    expect(learnSpellings([{ code: 'MAG100123' }], facts('AG100123', ['2022-11']), false)).toEqual([
      { code: 'AG100123' },
      { code: 'MAG100123', from: '2022-12' }
    ])
    // SAP shows the "M" spelling, but later hours keep "AG": both are remembered.
    expect(learnSpellings([{ code: 'AG100123' }], facts('MAG100123', ['2025-04']), false)).toEqual([
      ...expected,
      { code: 'AG100123', from: '2025-05' }
    ])
  })

  it('the newest file wins as before, its old spelling is kept', () => {
    expect(learnSpellings([{ code: 'MAG100100' }], facts('AG100100', ['2026-10']), true)).toEqual([
      { code: 'MAG100100' },
      { code: 'AG100100', from: '2026-10' }
    ])
  })

  it('the same spelling changes nothing; a history keeps its months outside the files', () => {
    expect(learnSpellings([{ code: 'AG100789' }], facts('AG100789', ['2026-10']), true)).toEqual([
      { code: 'AG100789' }
    ])
    for (const newest of [true, false])
      expect(learnSpellings(expected, facts('AG100123', ['2022-01', '2022-02']), newest)).toEqual(
        expected
      )
    expect(learnSpellings(expected, facts('MAG100123', ['2026-11']), true)).toEqual(expected)
  })

  it('files move a change set by hand to where SAP shows it', () => {
    const byHand = [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-06' }]
    expect(learnSpellings(byHand, facts('MAG100123', ['2025-04', '2025-05']), false)).toEqual(
      expected
    )
    const tooEarly = [{ code: 'AG100123' }, { code: 'MAG100123', from: '2025-02' }]
    expect(learnSpellings(tooEarly, facts('AG100123', ['2025-02', '2025-03']), false)).toEqual(
      expected
    )
  })

  it('in one month the later fact wins; a project without receiver takes the newest', () => {
    const sameMonth = [
      { month: '2025-04', code: 'AF200456' },
      { month: '2025-04', code: 'MAF200456' }
    ]
    expect(learnSpellings([{ code: 'AF200456' }], sameMonth, true)).toEqual([
      { code: 'AF200456' },
      { code: 'MAF200456', from: '2025-04' }
    ])
    expect(learnSpellings([{ code: '' }], facts('MAG100999', ['2026-01']), false)).toEqual([
      { code: 'MAG100999' }
    ])
  })
})

describe('hours per spelling', () => {
  it('adds up the months each spelling applies', () => {
    const data = testData('2026-11-30')
    data.projects.projects = [offer]
    data.weekAllocations = {
      '2025-03-24': [{ projectId: 'prj-o', hc: 3150 }],
      '2025-04-07': [{ projectId: 'prj-o', hc: 1450 }],
      '2024-01-08': [{ projectId: 'prj-o', hc: 800 }]
    }
    const usage = spellingUsage(spellingsOf(offer), projectMonthHours(data).get('prj-o'))
    expect(usage.map((u) => [u.hc, u.firstMonth, u.lastMonth])).toEqual([
      [3950, '2024-01', '2025-03'],
      [1450, '2025-04', '2025-04']
    ])
  })
})
