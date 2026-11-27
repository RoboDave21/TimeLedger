import { describe, expect, it } from 'vitest'
import type { UpdateState } from '../types'
import {
  compareVersions,
  manifestProblem,
  newerScreenReleases,
  MAX_SCREEN_PACKAGE_BYTES,
  parseManifest,
  screenCandidates,
  screenFileName,
  screenFoldersToKeep,
  summarizeUpdates,
  updateIsReady
} from './index'

const SHA = 'a'.repeat(128)
const HASH_A = 'a'.repeat(64)
const HASH_B = 'b'.repeat(64)
/** A program that knows its fingerprint, and one that does not (a local build). */
const appA = { version: '0.2.0', hash: HASH_A }
const unknown = (version: string) => ({ version, hash: '' })

describe('versions', () => {
  it('compares x.y.z numerically', () => {
    expect(compareVersions('1.0.10', '1.0.9')).toBe(1)
    expect(compareVersions('0.2.0', '0.10.0')).toBe(-1)
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0)
  })
  it('treats anything else as 0.0.0', () => {
    expect(compareVersions('v1.0.0', '0.0.1')).toBe(-1)
    expect(compareVersions('junk', '0.0.0')).toBe(0)
  })
})

describe('screen manifest', () => {
  const good = {
    version: '0.2.1',
    needsApp: '0.2.1',
    needsHash: HASH_A,
    file: screenFileName('0.2.1'),
    size: 100,
    sha512: SHA,
    files: 3
  }
  /** A package from before 0.4: no fingerprint, built for exactly 0.2.0. */
  const oldRaw = {
    version: '0.2.1',
    needsApp: '0.2.0',
    file: screenFileName('0.2.1'),
    size: 100,
    sha512: SHA,
    files: 3
  }
  const old = { ...oldRaw, needsHash: '' }
  it('reads a complete manifest', () => {
    expect(parseManifest(good)).toEqual(good)
  })
  it('reads an old manifest without a fingerprint', () => {
    expect(parseManifest(oldRaw)).toEqual(old)
  })
  it('refuses a broken fingerprint', () => {
    expect(parseManifest({ ...good, needsHash: 'short' })).toBeNull()
  })
  it('refuses missing or wrong fields', () => {
    expect(parseManifest(null)).toBeNull()
    expect(parseManifest({ ...good, needsApp: 'x' })).toBeNull()
    expect(parseManifest({ ...good, size: -1 })).toBeNull()
    expect(parseManifest({ ...good, sha512: 'short' })).toBeNull()
  })
  it('refuses a package larger than the limit', () => {
    expect(parseManifest({ ...good, size: MAX_SCREEN_PACKAGE_BYTES })).not.toBeNull()
    expect(parseManifest({ ...good, size: MAX_SCREEN_PACKAGE_BYTES + 1 })).toBeNull()
  })
  it('fits its own release and a program with the same fingerprint, whatever its version', () => {
    expect(manifestProblem(good, '0.2.1', appA, { size: 100 })).toBeNull()
    expect(manifestProblem(good, '0.2.1', { ...appA, version: '0.1.0' }, { size: 100 })).toBeNull()
    expect(manifestProblem(good, '0.2.2', appA, { size: 100 })).toBe('mismatch')
    expect(manifestProblem(good, '0.2.1', { ...appA, hash: HASH_B }, { size: 100 })).toBe(
      'needsOtherApp'
    )
    expect(manifestProblem(good, '0.2.1', appA, undefined)).toBe('missingZip')
    expect(manifestProblem(good, '0.2.1', appA, { size: 99 })).toBe('wrongSize')
  })
  it('needs exactly the program version when a fingerprint is missing on either side', () => {
    // A program without its own fingerprint (a local build): the release's own version only.
    expect(manifestProblem(good, '0.2.1', unknown('0.2.0'), { size: 100 })).toBe('needsOtherApp')
    expect(manifestProblem(good, '0.2.1', unknown('0.2.1'), { size: 100 })).toBeNull()
    // An old package on a new program.
    expect(manifestProblem(old, '0.2.1', appA, { size: 100 })).toBeNull()
    expect(manifestProblem(old, '0.2.1', { ...appA, version: '0.2.1' }, { size: 100 })).toBe(
      'needsOtherApp'
    )
  })
})

describe('which releases to look at', () => {
  const rel = (tag: string, extra: Record<string, unknown> = {}) => ({
    tag_name: tag,
    draft: false,
    prerelease: false,
    assets: [
      { name: 'screen.json', url: `u/${tag}/m`, size: 10 },
      { name: screenFileName(tag.slice(1)), url: `u/${tag}/z`, size: 99 }
    ],
    ...extra
  })
  it('keeps newer published releases with a package, newest first', () => {
    const list = [
      rel('v0.2.0'),
      rel('v0.2.3'),
      rel('v0.2.2', { draft: true }),
      rel('v0.2.4', { prerelease: true }),
      rel('v0.2.1'),
      { tag_name: 'v0.2.5', assets: [] },
      rel('v0.2.6')
    ]
    expect(newerScreenReleases(list, '0.2.0', ['0.2.6']).map((r) => r.version)).toEqual([
      '0.2.3',
      '0.2.1'
    ])
  })
  it('survives an unexpected answer', () => {
    expect(newerScreenReleases({ message: 'Bad credentials' }, '0.1.0', [])).toEqual([])
  })
})

describe('which screen files start', () => {
  const folders = [
    { version: '0.2.1', needsApp: '0.2.0', needsHash: '' },
    { version: '0.2.3', needsApp: '0.2.3', needsHash: HASH_A },
    { version: '0.2.2', needsApp: '0.2.2', needsHash: HASH_A },
    { version: '0.2.4', needsApp: '0.2.4', needsHash: HASH_B },
    { version: '0.3.1', needsApp: '0.3.0', needsHash: '' },
    { version: '0.2.0', needsApp: '0.2.0', needsHash: HASH_A }
  ]
  it('tries the newest working package built for this program part', () => {
    expect(screenCandidates(folders, ['0.2.3'], appA)).toEqual(['0.2.2', '0.2.1'])
    expect(screenCandidates(folders, [], { version: '0.2.0', hash: HASH_B })).toEqual([
      '0.2.4',
      '0.2.1'
    ])
  })
  it('takes only packages for exactly this version when the program has no fingerprint', () => {
    expect(screenCandidates(folders, [], unknown('0.2.0'))).toEqual(['0.2.1'])
  })
  it('keeps the running package and the one before it', () => {
    expect(screenFoldersToKeep(folders, [], appA, '0.2.2')).toEqual(['0.2.2', '0.2.1'])
    expect(screenFoldersToKeep(folders, [], appA, '0.2.0')).toEqual([])
  })
})

describe('the update state in one answer', () => {
  const base: UpdateState = {
    enabled: true,
    app: { status: 'none', version: '' },
    screen: { status: 'none', version: '' },
    appVersion: '0.2.0',
    screenVersion: '',
    checking: false,
    lastCheck: 1,
    autoCheck: true
  }
  it('puts the installer first', () => {
    const s = {
      ...base,
      app: { status: 'ready' as const, version: '0.3.0' },
      screen: { status: 'ready' as const, version: '0.2.1' }
    }
    expect(summarizeUpdates(s)).toEqual({ kind: 'ready', version: '0.3.0', action: 'install' })
    expect(updateIsReady(s)).toBe(true)
  })
  it('says restart for new screen files', () => {
    const s = { ...base, screen: { status: 'ready' as const, version: '0.2.1' } }
    expect(summarizeUpdates(s)).toEqual({ kind: 'ready', version: '0.2.1', action: 'restart' })
  })
  it('names each other state', () => {
    expect(summarizeUpdates({ ...base, enabled: false }).kind).toBe('notSetUp')
    expect(summarizeUpdates({ ...base, checking: true }).kind).toBe('checking')
    expect(summarizeUpdates({ ...base, app: { status: 'error', version: '' } }).kind).toBe('error')
    expect(summarizeUpdates(base).kind).toBe('upToDate')
    const idle = { status: 'idle' as const, version: '' }
    expect(summarizeUpdates({ ...base, app: idle, screen: idle }).kind).toBe('notChecked')
    expect(updateIsReady(null)).toBe(false)
  })
})
