import { describe, expect, it } from 'vitest'
import { testProject } from '../demo/fixtures'
import { fullReceiver, normalizeEnding, resolveTarget, splitTargetKey, targetKey } from './targets'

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

describe('receivers and endings', () => {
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
})
