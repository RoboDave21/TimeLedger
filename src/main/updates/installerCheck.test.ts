import { describe, expect, it } from 'vitest'
import { useTempDirs } from '../storage/testDir'
import { API, feed, HASH_A, HASH_B, packageOf } from './fakeFeed'
import { decideInstaller } from './installerCheck'
import type { FetchBuffer } from './screenCheck'

const tempDir = useTempDirs()
const pkg = async (version: string): Promise<Buffer> => packageOf(await tempDir(), version)

const decide = (ownHash: string, fetch: FetchBuffer) =>
  decideInstaller({ repoApi: API, ownHash, fetch })

describe('installer: needed or not, by the program fingerprint', () => {
  it('skips the installer when the newest release has the same program part', async () => {
    const fetch = feed([
      { version: '0.4.0', zip: await pkg('0.4.0'), installerHash: HASH_A + '\n' },
      { version: '0.4.1', zip: await pkg('0.4.1'), installerHash: HASH_A + '\r\n' }
    ])
    const d = await decide(HASH_A, fetch)
    expect(d.useInstaller).toBe(false)
    expect(d.why).toContain('the same as in v0.4.1')
  })

  it('hands over to electron-updater when the newest release has another program part', async () => {
    // A copy on A; 0.4.1 changed the program part, 0.4.2 is screen-only on it: installer 0.4.2.
    const fetch = feed([
      { version: '0.4.1', zip: await pkg('0.4.1'), installerHash: HASH_B },
      { version: '0.4.2', zip: await pkg('0.4.2'), installerHash: HASH_B }
    ])
    const d = await decide(HASH_A, fetch)
    expect(d.useInstaller).toBe(true)
    expect(d.why).toContain('differs from v0.4.2')
  })

  it('hands over when the fingerprint is missing or unreadable', async () => {
    const none = feed([{ version: '0.4.1', zip: await pkg('0.4.1') }])
    expect((await decide(HASH_A, none)).why).toContain('no readable installer-hash.txt')
    const junk = feed([{ version: '0.4.1', zip: await pkg('0.4.1'), installerHash: 'junk' }])
    expect((await decide(HASH_A, junk)).useInstaller).toBe(true)
  })

  it('hands over when GitHub cannot be read', async () => {
    const offline: FetchBuffer = async () => {
      throw new Error('net::ERR_INTERNET_DISCONNECTED')
    }
    const d = await decide(HASH_A, offline)
    expect(d.useInstaller).toBe(true)
    expect(d.why).toContain('ERR_INTERNET_DISCONNECTED')
    expect((await decide(HASH_A, feed([]))).useInstaller).toBe(true)
  })

  it('asks nothing and hands over when this copy does not know its own fingerprint', async () => {
    let asked = false
    const d = await decide('', async () => {
      asked = true
      return Buffer.from('{}')
    })
    expect(d.useInstaller).toBe(true)
    expect(asked).toBe(false)
  })
})
