import { describe, expect, it } from 'vitest'
import type { UpdateState } from '../types'
import {
  compareVersions,
  decideReleaseKind,
  manifestProblem,
  newerScreenReleases,
  parseManifest,
  screenCandidates,
  screenFileName,
  screenFoldersToKeep,
  summarizeUpdates,
  updateIsReady
} from './index'

const SHA = 'a'.repeat(128)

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
    needsApp: '0.2.0',
    file: screenFileName('0.2.1'),
    size: 100,
    sha512: SHA,
    files: 3
  }
  it('reads a complete manifest', () => {
    expect(parseManifest(good)).toEqual(good)
  })
  it('refuses missing or wrong fields', () => {
    expect(parseManifest(null)).toBeNull()
    expect(parseManifest({ ...good, needsApp: 'x' })).toBeNull()
    expect(parseManifest({ ...good, size: -1 })).toBeNull()
    expect(parseManifest({ ...good, sha512: 'short' })).toBeNull()
  })
  it('fits only its own release and exactly the running program', () => {
    expect(manifestProblem(good, '0.2.1', '0.2.0', { size: 100 })).toBeNull()
    expect(manifestProblem(good, '0.2.2', '0.2.0', { size: 100 })).toBe('mismatch')
    expect(manifestProblem(good, '0.2.1', '0.2.1', { size: 100 })).toBe('needsOtherApp')
    expect(manifestProblem(good, '0.2.1', '0.1.9', { size: 100 })).toBe('needsOtherApp')
    expect(manifestProblem(good, '0.2.1', '0.2.0', undefined)).toBe('missingZip')
    expect(manifestProblem(good, '0.2.1', '0.2.0', { size: 99 })).toBe('wrongSize')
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
    { version: '0.2.1', needsApp: '0.2.0' },
    { version: '0.2.3', needsApp: '0.2.0' },
    { version: '0.2.2', needsApp: '0.2.0' },
    { version: '0.3.1', needsApp: '0.3.0' },
    { version: '0.2.0', needsApp: '0.2.0' }
  ]
  it('tries the newest working package built for exactly this program', () => {
    expect(screenCandidates(folders, ['0.2.3'], '0.2.0')).toEqual(['0.2.2', '0.2.1'])
  })
  it('keeps the running package and the one before it', () => {
    expect(screenFoldersToKeep(folders, [], '0.2.0', '0.2.2')).toEqual(['0.2.2', '0.2.1'])
    expect(screenFoldersToKeep(folders, [], '0.2.0', '0.2.0')).toEqual([])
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

describe('installer or screen files only', () => {
  const hash = 'b'.repeat(64)
  it('needs the installer for the first release', () => {
    expect(decideReleaseKind({ version: '0.2.0', hash, latest: null })).toMatchObject({
      installer: true,
      needsApp: '0.2.0'
    })
  })
  it('needs the installer when the program part changed or is unknown', () => {
    const other = 'c'.repeat(64)
    expect(
      decideReleaseKind({ version: '0.2.1', hash, latest: { tag: 'v0.2.0', hash: other } })
    ).toMatchObject({ installer: true, needsApp: '0.2.1' })
    expect(
      decideReleaseKind({ version: '0.2.1', hash, latest: { tag: 'v0.2.0', hash: null } })
    ).toMatchObject({ installer: true })
  })
  it('sends only the screen files when the program part is the same', () => {
    expect(
      decideReleaseKind({ version: '0.2.1', hash, latest: { tag: 'v0.2.0', hash: hash + '\n' } })
    ).toMatchObject({ installer: false, needsApp: '0.2.0' })
  })
})
