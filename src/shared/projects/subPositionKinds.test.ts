import { describe, expect, it } from 'vitest'
import { testProject } from '../demo/fixtures'
import type { SubPositionKind, SubPositionSettings } from '../types'
import {
  allDefaultTemplates,
  kindForReceiver,
  kindWithPrefix,
  normalizeSubPositionSettings,
  projectsWithoutSubPositions,
  withDefaultSubPositions
} from './subPositionKinds'

const design = { id: 't1', name: 'Plant design', ending: '.3.00.07' }
const dev = { id: 't2', name: 'Development', ending: '.1.00.02' }
const af: SubPositionKind = { id: 'k-af', prefixes: ['AF', 'MAF'], defaults: [design] }
const en: SubPositionKind = { id: 'k-en', prefixes: ['EN', 'MEN'], defaults: [dev] }
const settings: SubPositionSettings = { kinds: [af, en] }

describe('kinds of projects with sub-positions', () => {
  it('matches any of several beginnings, ignoring case and spaces around', () => {
    expect(kindForReceiver('AF100001', settings)?.id).toBe('k-af')
    expect(kindForReceiver(' maf100001 ', settings)?.id).toBe('k-af')
    expect(kindForReceiver('EN200', settings)?.id).toBe('k-en')
    expect(kindForReceiver('MEN200', settings)?.id).toBe('k-en')
    expect(kindForReceiver('AG100001.010', settings)).toBeUndefined()
    expect(kindForReceiver('', settings)).toBeUndefined()
    // No hidden M rule any more: "MAG" is not "AG".
    expect(kindForReceiver('MAG1', { kinds: [{ id: 'x', prefixes: ['AG'], defaults: [] }] })).toBe(
      undefined
    )
  })

  it('lets the longest beginning win', () => {
    const af1: SubPositionKind = { id: 'k-af1', prefixes: ['AF1'], defaults: [] }
    expect(kindForReceiver('AF100001', { kinds: [af, af1] })?.id).toBe('k-af1')
    expect(kindForReceiver('AF200001', { kinds: [af, af1] })?.id).toBe('k-af')
    expect(kindForReceiver('AF100001', { kinds: [af1, af] })?.id).toBe('k-af1')
  })

  it('finds the kind that already has a beginning', () => {
    expect(kindWithPrefix(settings, ' men ')?.id).toBe('k-en')
    expect(kindWithPrefix(settings, 'EN', 'k-en')).toBeUndefined()
    expect(kindWithPrefix(settings, 'XY')).toBeUndefined()
  })

  it("gives a new project its own kind's defaults", () => {
    const a = withDefaultSubPositions(testProject('a', { code: 'MAF100001' }), settings)
    expect(a.subPositions?.map((s) => s.name)).toEqual(['Plant design'])
    const e = withDefaultSubPositions(testProject('e', { code: 'EN300' }), settings)
    expect(e.subPositions?.map((s) => s.ending)).toEqual(['.1.00.02'])
    const ag = testProject('g', { code: 'AG100001.010' })
    expect(withDefaultSubPositions(ag, settings)).toBe(ag)
    expect(withDefaultSubPositions(a, settings)).toBe(a)
    const empty = { kinds: [{ ...af, defaults: [] }] }
    const b = testProject('b', { code: 'AF2' })
    expect(withDefaultSubPositions(b, empty)).toBe(b)
  })

  it('counts the projects without sub-positions per kind', () => {
    const projects = [
      testProject('a', { code: 'AF1' }),
      testProject('b', { code: 'MAF2' }),
      testProject('c', { code: 'AF3', subPositions: [{ id: 's', name: 'x', ending: '.1' }] }),
      testProject('d', { code: 'EN4' }),
      testProject('g', { code: 'AG5' })
    ]
    const ids = (kindId: string) =>
      projectsWithoutSubPositions(projects, settings, kindId).map((p) => p.id)
    expect(ids('k-af')).toEqual(['a', 'b'])
    expect(ids('k-en')).toEqual(['d'])
  })

  it('lists every default ending once across kinds', () => {
    const twice = { kinds: [af, { ...en, defaults: [dev, { ...design, name: 'Other name' }] }] }
    expect(allDefaultTemplates(twice).map((t) => t.name)).toEqual(['Plant design', 'Development'])
  })
})

describe('normalizeSubPositionSettings', () => {
  /** The 0.3.0 rule, to check the conversion matches exactly the same receivers. */
  const oldMatch = (code: string, prefix: string): boolean => {
    const p = prefix.trim().toUpperCase()
    if (p === '') return false
    const c = code.trim().toUpperCase()
    return c.startsWith(p) || (c.startsWith('M') && c.slice(1).startsWith(p))
  }

  it('turns the 0.3.0 shape into one kind without losing anything', () => {
    const old = { prefix: 'AF', defaults: [design, dev] }
    expect(normalizeSubPositionSettings(old)).toEqual({
      kinds: [{ id: 'kind-1', prefixes: ['AF', 'MAF'], defaults: [design, dev] }]
    })
    const converted = normalizeSubPositionSettings({ prefix: ' af ', defaults: [] })
    for (const code of ['AF1', 'af1', 'MAF1', 'MMAF1', 'AG1', 'MAG1', 'XAF1', 'M', ''])
      expect(kindForReceiver(code, converted) !== undefined, code).toBe(oldMatch(code, 'af'))
  })

  it('converts an old empty prefix to no kind, or a kind without beginnings that keeps the defaults', () => {
    expect(normalizeSubPositionSettings({ prefix: '', defaults: [] })).toEqual({ kinds: [] })
    expect(normalizeSubPositionSettings({ prefix: ' ', defaults: [design] })).toEqual({
      kinds: [{ id: 'kind-1', prefixes: [], defaults: [design] }]
    })
  })

  it('reads a missing old prefix as "AF" (the old default) and nothing stored as the new default', () => {
    expect(normalizeSubPositionSettings({ defaults: [design] }).kinds[0]!.prefixes).toEqual([
      'AF',
      'MAF'
    ])
    expect(normalizeSubPositionSettings(undefined)).toEqual({
      kinds: [{ id: 'kind-1', prefixes: ['AF', 'MAF'], defaults: [] }]
    })
  })

  it('cleans stored kinds: upper case, each beginning once, stale keys gone', () => {
    const stored = {
      prefix: 'AF',
      defaults: [],
      kinds: [
        { id: 'k1', prefixes: ['af', ' maf ', 'AF', ''], defaults: [design, { bad: true }] },
        { id: 'k2', prefixes: ['MAF', 'en', 3], defaults: 'x' },
        'nonsense'
      ]
    }
    expect(normalizeSubPositionSettings(stored)).toEqual({
      kinds: [
        { id: 'k1', prefixes: ['AF', 'MAF'], defaults: [design] },
        { id: 'k2', prefixes: ['EN'], defaults: [] }
      ]
    })
  })
})
