import { describe, expect, it } from 'vitest'
import { testProject } from '../demo/fixtures'
import {
  fullReceiver,
  matchesSubPositionPrefix,
  normalizeEnding,
  projectsWithoutSubPositions,
  resolveTarget,
  splitTargetKey,
  targetKey,
  withDefaultSubPositions
} from './targets'

describe('target keys', () => {
  it('round-trips project and sub-position targets', () => {
    expect(targetKey({ projectId: 'prj-a' })).toBe('prj-a')
    expect(targetKey({ projectId: 'prj-a', subPositionId: 'sub-b' })).toBe('prj-a/sub-b')
    expect(splitTargetKey('prj-a')).toEqual({ projectId: 'prj-a' })
    expect(splitTargetKey('prj-a/sub-b')).toEqual({ projectId: 'prj-a', subPositionId: 'sub-b' })
  })

  it('resolves a key against the projects', () => {
    const p = testProject('prj-a', { subPositions: [{ id: 's1', name: 'Design', ending: '.3' }] })
    const byId = new Map([[p.id, p]])
    expect(resolveTarget(byId, 'prj-a/s1')?.subPosition?.name).toBe('Design')
    expect(resolveTarget(byId, 'prj-a/gone')?.known).toBe(false)
    expect(resolveTarget(byId, 'nope')).toBeUndefined()
  })
})

describe('receivers and prefixes', () => {
  it('derives the full receiver', () => {
    const p = testProject('a', { code: ' AF100001 ' })
    expect(fullReceiver(p)).toBe('AF100001')
    expect(fullReceiver(p, { id: 's', name: 'x', ending: '.3.00.07' })).toBe('AF100001.3.00.07')
  })

  it('normalizes typed endings', () => {
    expect(normalizeEnding(' 3.00.07 ')).toBe('.3.00.07')
    expect(normalizeEnding('.3. 00')).toBe('.3.00')
    expect(normalizeEnding('  ')).toBe('')
  })

  it('matches the prefix, also with a leading M, ignoring case', () => {
    expect(matchesSubPositionPrefix('AF100001', 'AF')).toBe(true)
    expect(matchesSubPositionPrefix('MAF100001', 'af')).toBe(true)
    expect(matchesSubPositionPrefix('AG100001.010', 'AF')).toBe(false)
    expect(matchesSubPositionPrefix('MAG100001.010', 'AF')).toBe(false)
    expect(matchesSubPositionPrefix('AF100001', '')).toBe(false)
  })

  it('gives matching projects without sub-positions the defaults', () => {
    const settings = { prefix: 'AF', defaults: [{ id: 't', name: 'Design', ending: '.3.00.07' }] }
    const af = withDefaultSubPositions(testProject('a', { code: 'AF100001' }), settings)
    expect(af.subPositions).toEqual([
      { id: expect.any(String), name: 'Design', ending: '.3.00.07' }
    ])
    const ag = testProject('b', { code: 'AG100001.010' })
    expect(withDefaultSubPositions(ag, settings)).toBe(ag)
    expect(withDefaultSubPositions(af, settings)).toBe(af)
    expect(withDefaultSubPositions(ag, { prefix: 'AF', defaults: [] })).toBe(ag)
    expect(
      projectsWithoutSubPositions([af, ag, testProject('c', { code: 'MAF1' })], settings).map(
        (p) => p.id
      )
    ).toEqual(['c'])
  })
})
