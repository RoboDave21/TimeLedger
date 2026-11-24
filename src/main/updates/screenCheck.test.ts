import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { UpdateLayerState } from '@shared/types'
import type { ProgramId } from '@shared/updates'
import { useTempDirs } from '../storage/testDir'
import { API, feed, HASH_A, HASH_B, packageOf } from './fakeFeed'
import { checkScreen, type FetchBuffer } from './screenCheck'
import { createScreenStore } from './screenStore'
import { listFiles } from './zip'

const tempDir = useTempDirs()
/** The installed program in most tests: 0.2.0 on program part A. */
const APP: ProgramId = { version: '0.2.0', hash: HASH_A }

const pkg = async (version: string): Promise<Buffer> => packageOf(await tempDir(), version)

async function setup(program: ProgramId = APP) {
  const root = join(await tempDir(), 'screen')
  const bundledDir = await tempDir()
  const log: string[] = []
  const store = createScreenStore({ root, program, bundledDir, log: (m) => log.push(String(m)) })
  return { root, bundledDir, store, log }
}

async function run(
  store: ReturnType<typeof createScreenStore>,
  fetch: FetchBuffer,
  program: ProgramId = APP
) {
  const states: UpdateLayerState[] = []
  const final = await checkScreen({
    repoApi: API,
    program,
    running: program.version,
    store,
    fetch,
    log: () => undefined,
    onState: (s) => states.push(s)
  })
  return { final, states }
}

describe('screen files: check, download, start', () => {
  it('downloads the newest package for this program part and starts it next time', async () => {
    const { root, store } = await setup()
    const fetch = feed([
      { version: '0.2.1', zip: await pkg('0.2.1') },
      { version: '0.2.2', zip: await pkg('0.2.2') },
      { version: '0.3.1', zip: await pkg('0.3.1'), needsHash: HASH_B }
    ])
    const { final, states } = await run(store, fetch)
    expect(final).toEqual({ status: 'ready', version: '0.2.2' })
    expect(states.map((s) => s.status)).toEqual(['checking', 'downloading', 'ready'])
    expect(readFileSync(join(root, '0.2.2', 'index.html'), 'utf8')).toContain('0.2.2')
    expect(store.candidates().map((c) => c.version)).toEqual(['0.2.2', '0.2.0'])
  })

  it('throws away a download whose SHA-512 does not match', async () => {
    const { store } = await setup()
    const fetch = feed([{ version: '0.2.1', zip: await pkg('0.2.1'), sha: 'f'.repeat(128) }])
    expect((await run(store, fetch)).final.status).toBe('error')
    expect(store.candidates().map((c) => c.bundled)).toEqual([true])
  })

  it('says up to date when only packages for another program part exist', async () => {
    const { store } = await setup()
    // 0.4.1 changed the program part, 0.4.2 is screen-only on it: the installer brings both.
    const fetch = feed([
      { version: '0.4.1', zip: await pkg('0.4.1'), needsHash: HASH_B },
      { version: '0.4.2', zip: await pkg('0.4.2'), needsHash: HASH_B }
    ])
    expect((await run(store, fetch)).final.status).toBe('none')
  })

  it('never starts a package again that did not report ready', async () => {
    const { store, log } = await setup()
    await run(store, feed([{ version: '0.2.1', zip: await pkg('0.2.1') }]))
    const first = store.candidates()[0]
    expect(first.version).toBe('0.2.1')
    store.trying(first)
    // The app ended while it tried: the next start counts it as broken.
    expect(store.candidates().map((c) => c.version)).toEqual(['0.2.0'])
    expect(store.bad()).toEqual(['0.2.1'])
    expect(log.join('\n')).toContain('never reported ready')
    // ... and a check does not download it again.
    const again = await run(store, feed([{ version: '0.2.1', zip: await pkg('0.2.1') }]))
    expect(again.final.status).toBe('none')
  })

  it('falls back past a package that failed while starting', async () => {
    const { store } = await setup()
    await run(store, feed([{ version: '0.2.1', zip: await pkg('0.2.1') }]))
    const [p, bundled] = store.candidates()
    store.trying(p)
    store.failed(p, 'no ready within 20 s')
    store.ready(bundled)
    expect(store.candidates().map((c) => c.bundled)).toEqual([true])
  })

  it('keeps the running package and the one before it', async () => {
    const { root, store } = await setup()
    for (const v of ['0.2.1', '0.2.2', '0.2.3'])
      await run(store, feed([{ version: v, zip: await pkg(v) }]))
    const newest = store.candidates()[0]
    expect(newest.version).toBe('0.2.3')
    store.trying(newest)
    store.ready(newest)
    expect(listFiles(root).filter((f) => f.endsWith('index.html'))).toEqual([
      '0.2.2/index.html',
      '0.2.3/index.html'
    ])
  })
})

describe('screen files: which program part they need', () => {
  it('a fresh installer 0.4.0 takes the screen-only 0.4.1 on the same program part', async () => {
    const app = { version: '0.4.0', hash: HASH_A }
    const { store } = await setup(app)
    const fetch = feed([
      { version: '0.4.0', zip: await pkg('0.4.0'), installerHash: HASH_A },
      { version: '0.4.1', zip: await pkg('0.4.1'), installerHash: HASH_A }
    ])
    expect((await run(store, fetch, app)).final).toEqual({ status: 'ready', version: '0.4.1' })
  })

  it('a copy without its own fingerprint takes only packages for exactly its version', async () => {
    const app = { version: '0.2.0', hash: '' }
    const { store } = await setup(app)
    const fetch = feed([
      { version: '0.2.1', zip: await pkg('0.2.1') },
      { version: '0.2.2', zip: await pkg('0.2.2'), needsApp: '0.2.0' }
    ])
    expect((await run(store, fetch, app)).final).toEqual({ status: 'ready', version: '0.2.2' })
  })

  it('reads an old screen.json without a fingerprint (exact program version)', async () => {
    const { store } = await setup()
    const fetch = feed([
      { version: '0.2.1', zip: await pkg('0.2.1'), needsHash: null, needsApp: '0.2.0' },
      { version: '0.2.2', zip: await pkg('0.2.2'), needsHash: null, needsApp: '0.1.9' }
    ])
    expect((await run(store, fetch)).final).toEqual({ status: 'ready', version: '0.2.1' })
  })

  it('does not count a package of another program part as the newest on disk', async () => {
    const appB = { version: '0.2.0', hash: HASH_B }
    const { root, store } = await setup(appB)
    const fetch = feed([{ version: '0.2.5', zip: await pkg('0.2.5'), needsHash: HASH_B }])
    await run(store, fetch, appB)
    expect(store.newestVersion('0.2.0')).toBe('0.2.5')
    // The same folder seen from program part A: 0.2.5 does not fit and does not count.
    const onA = createScreenStore({ root, program: APP, bundledDir: root, log: () => undefined })
    expect(onA.newestVersion('0.2.0')).toBe('0.2.0')
    expect(onA.candidates().map((c) => c.bundled)).toEqual([true])
  })
})
