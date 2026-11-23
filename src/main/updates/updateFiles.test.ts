import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { useTempDirs } from '../storage/testDir'
import { cleanAppSettings, openAppSettings } from './appSettings'
import { plainPackageJson, runtimeLock } from './installerHash'
import { initUpdateLog, logUpdate, redactKeys } from './updateLog'

const tempDir = useTempDirs()

describe('the program’s own settings file', () => {
  it('defaults to the automatic check on', () => {
    expect(cleanAppSettings(undefined)).toEqual({ autoCheck: true, lastCheck: 0 })
    expect(cleanAppSettings({ autoCheck: false, lastCheck: 'x' })).toEqual({
      autoCheck: false,
      lastCheck: 0
    })
  })
  it('keeps a change for the next start', async () => {
    const dir = await tempDir()
    openAppSettings(dir).set({ autoCheck: false, lastCheck: 123 })
    expect(openAppSettings(dir).get()).toEqual({ autoCheck: false, lastCheck: 123 })
  })
  it('starts from the defaults when the file is broken', async () => {
    const dir = await tempDir()
    writeFileSync(join(dir, 'app-settings.json'), '{ broken')
    expect(openAppSettings(dir).get().autoCheck).toBe(true)
  })
})

describe('update log', () => {
  it('never writes a key', async () => {
    expect(redactKeys('token github_pat_11ABCdef_xyz and ghp_abc123')).toBe(
      'token github_pat_… and ghp_…'
    )
    const dir = await tempDir()
    initUpdateLog(dir)
    logUpdate(new Error('HTTP 401 with github_pat_SECRET123'))
    const text = readFileSync(join(dir, 'update.log'), 'utf8')
    expect(text).toContain('HTTP 401')
    expect(text).not.toContain('SECRET123')
  })
})

describe('installer fingerprint inputs', () => {
  it('ignores the version, scripts and dev tools of package.json', () => {
    const a = { name: 'x', version: '0.1.0', scripts: { a: '1' }, dependencies: { z: '^1' } }
    const b = { ...a, version: '0.2.0', scripts: {}, devDependencies: { vitest: '5' } }
    expect(plainPackageJson(JSON.stringify(a))).toBe(plainPackageJson(JSON.stringify(b)))
    const c = { ...a, dependencies: { z: '^2' } }
    expect(plainPackageJson(JSON.stringify(c))).not.toBe(plainPackageJson(JSON.stringify(a)))
  })
  it('counts runtime packages and Electron, not other dev packages', () => {
    const lock = (devVersion: string, electron: string, zod: string) =>
      JSON.stringify({
        packages: {
          '': { version: '0.1.0' },
          'node_modules/vitest': { version: devVersion, dev: true },
          'node_modules/electron': { version: electron, dev: true },
          'node_modules/zod': { version: zod }
        }
      })
    expect(runtimeLock(lock('5.0.0', '45.0.0', '1.0.0'))).toBe(
      runtimeLock(lock('5.1.0', '45.0.0', '1.0.0'))
    )
    expect(runtimeLock(lock('5.0.0', '45.1.0', '1.0.0'))).not.toBe(
      runtimeLock(lock('5.0.0', '45.0.0', '1.0.0'))
    )
    expect(runtimeLock(lock('5.0.0', '45.0.0', '1.1.0'))).not.toBe(
      runtimeLock(lock('5.0.0', '45.0.0', '1.0.0'))
    )
  })
})
