import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { UpdateLayerState } from '@shared/types'
import { screenFileName } from '@shared/updates'
import { useTempDirs } from '../storage/testDir'
import { checkScreen, type FetchBuffer } from './screenCheck'
import { createScreenStore } from './screenStore'
import { listFiles, sha512, zipFiles } from './zip'

const tempDir = useTempDirs()
const API = 'http://feed/repos/o/r'

/** A built UI folder and its zip. */
async function packageOf(version: string): Promise<Buffer> {
  const root = await tempDir()
  mkdirSync(join(root, 'assets'))
  writeFileSync(join(root, 'index.html'), `<!doctype html><title>${version}</title>`)
  writeFileSync(join(root, 'assets', 'app.js'), `console.log(${JSON.stringify(version)})`)
  return zipFiles(root, listFiles(root))
}

interface FakeRelease {
  version: string
  zip: Buffer
  needsApp?: string
  sha?: string
}

/** A stand-in for GitHub: the release list, each manifest and zip by URL. */
function feed(releases: FakeRelease[]): FetchBuffer {
  const files = new Map<string, Buffer>()
  const list = releases.map((r) => {
    const name = screenFileName(r.version)
    const manifest = {
      version: r.version,
      needsApp: r.needsApp ?? '0.2.0',
      file: name,
      size: r.zip.length,
      sha512: r.sha ?? sha512(r.zip),
      files: 2
    }
    files.set(`${API}/m/${r.version}`, Buffer.from(JSON.stringify(manifest)))
    files.set(`${API}/z/${r.version}`, r.zip)
    return {
      tag_name: `v${r.version}`,
      draft: false,
      prerelease: false,
      assets: [
        { name: 'screen.json', url: `${API}/m/${r.version}`, size: 1 },
        { name, url: `${API}/z/${r.version}`, size: r.zip.length }
      ]
    }
  })
  files.set(`${API}/releases?per_page=30`, Buffer.from(JSON.stringify(list)))
  return async (url) => {
    const f = files.get(url)
    if (!f) throw new Error(`HTTP 404 ${url}`)
    return f
  }
}

async function setup() {
  const root = join(await tempDir(), 'screen')
  const bundledDir = await tempDir()
  const log: string[] = []
  const store = createScreenStore({
    root,
    appVersion: '0.2.0',
    bundledDir,
    log: (m) => log.push(String(m))
  })
  return { root, bundledDir, store, log }
}

async function run(store: ReturnType<typeof createScreenStore>, fetch: FetchBuffer) {
  const states: UpdateLayerState[] = []
  const final = await checkScreen({
    repoApi: API,
    appVersion: '0.2.0',
    running: '0.2.0',
    store,
    fetch,
    log: () => undefined,
    onState: (s) => states.push(s)
  })
  return { final, states }
}

describe('screen files: check, download, start', () => {
  it('downloads the newest fitting package and starts it next time', async () => {
    const { root, store } = await setup()
    const fetch = feed([
      { version: '0.2.1', zip: await packageOf('0.2.1') },
      { version: '0.2.2', zip: await packageOf('0.2.2') },
      { version: '0.3.1', zip: await packageOf('0.3.1'), needsApp: '0.3.0' }
    ])
    const { final, states } = await run(store, fetch)
    expect(final).toEqual({ status: 'ready', version: '0.2.2' })
    expect(states.map((s) => s.status)).toEqual(['checking', 'downloading', 'ready'])
    expect(readFileSync(join(root, '0.2.2', 'index.html'), 'utf8')).toContain('0.2.2')
    expect(store.candidates().map((c) => c.version)).toEqual(['0.2.2', '0.2.0'])
  })

  it('throws away a download whose SHA-512 does not match', async () => {
    const { store } = await setup()
    const fetch = feed([{ version: '0.2.1', zip: await packageOf('0.2.1'), sha: 'f'.repeat(128) }])
    expect((await run(store, fetch)).final.status).toBe('error')
    expect(store.candidates().map((c) => c.bundled)).toEqual([true])
  })

  it('says up to date when only packages for another program exist', async () => {
    const { store } = await setup()
    const fetch = feed([{ version: '0.3.1', zip: await packageOf('0.3.1'), needsApp: '0.3.0' }])
    expect((await run(store, fetch)).final.status).toBe('none')
  })

  it('never starts a package again that did not report ready', async () => {
    const { store, log } = await setup()
    await run(store, feed([{ version: '0.2.1', zip: await packageOf('0.2.1') }]))
    const first = store.candidates()[0]
    expect(first.version).toBe('0.2.1')
    store.trying(first)
    // The app ended while it tried: the next start counts it as broken.
    expect(store.candidates().map((c) => c.version)).toEqual(['0.2.0'])
    expect(store.bad()).toEqual(['0.2.1'])
    expect(log.join('\n')).toContain('never reported ready')
    // ... and a check does not download it again.
    const again = await run(store, feed([{ version: '0.2.1', zip: await packageOf('0.2.1') }]))
    expect(again.final.status).toBe('none')
  })

  it('falls back past a package that failed while starting', async () => {
    const { store } = await setup()
    await run(store, feed([{ version: '0.2.1', zip: await packageOf('0.2.1') }]))
    const [pkg, bundled] = store.candidates()
    store.trying(pkg)
    store.failed(pkg, 'no ready within 20 s')
    store.ready(bundled)
    expect(store.candidates().map((c) => c.bundled)).toEqual([true])
  })

  it('keeps the running package and the one before it', async () => {
    const { root, store } = await setup()
    for (const v of ['0.2.1', '0.2.2', '0.2.3'])
      await run(store, feed([{ version: v, zip: await packageOf(v) }]))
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
