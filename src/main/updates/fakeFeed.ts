/**
 * Test helper (only imported by *.test.ts): a stand-in for GitHub's release
 * API with releases built like the release workflow builds them - a screen
 * package (zip + screen.json) and, when given, installer-hash.txt.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compareVersions, screenFileName, versionOfTag } from '@shared/updates'
import type { FetchBuffer } from './screenCheck'
import { listFiles, sha512, zipFiles } from './zip'

export const API = 'http://feed/repos/o/r'
export const HASH_A = 'a'.repeat(64)
export const HASH_B = 'b'.repeat(64)

/** A built UI folder (made in `root`) and its zip. */
export function packageOf(root: string, version: string): Buffer {
  mkdirSync(join(root, 'assets'), { recursive: true })
  writeFileSync(join(root, 'index.html'), `<!doctype html><title>${version}</title>`)
  writeFileSync(join(root, 'assets', 'app.js'), `console.log(${JSON.stringify(version)})`)
  return zipFiles(root, listFiles(root))
}

export interface FakeRelease {
  version: string
  zip: Buffer
  /** Default: the release's own version (as the workflow writes it). */
  needsApp?: string
  /** Default HASH_A; null = an old manifest without a fingerprint. */
  needsHash?: string | null
  /** The stored installer-hash.txt (text); undefined = none in this release. */
  installerHash?: string
  sha?: string
}

/**
 * The release list, `/releases/latest` (the highest version, as every release
 * is marked latest), each manifest, zip and installer-hash.txt by URL.
 */
export function feed(releases: FakeRelease[]): FetchBuffer {
  const files = new Map<string, Buffer>()
  const list = releases.map((r) => {
    const name = screenFileName(r.version)
    const manifest: Record<string, unknown> = {
      version: r.version,
      needsApp: r.needsApp ?? r.version,
      file: name,
      size: r.zip.length,
      sha512: r.sha ?? sha512(r.zip),
      files: 2
    }
    if (r.needsHash !== null) manifest.needsHash = r.needsHash ?? HASH_A
    files.set(`${API}/m/${r.version}`, Buffer.from(JSON.stringify(manifest)))
    files.set(`${API}/z/${r.version}`, r.zip)
    const assets = [
      { name: 'screen.json', url: `${API}/m/${r.version}`, size: 1 },
      { name, url: `${API}/z/${r.version}`, size: r.zip.length }
    ]
    if (r.installerHash !== undefined) {
      files.set(`${API}/h/${r.version}`, Buffer.from(r.installerHash))
      assets.push({ name: 'installer-hash.txt', url: `${API}/h/${r.version}`, size: 65 })
    }
    return { tag_name: `v${r.version}`, draft: false, prerelease: false, assets }
  })
  files.set(`${API}/releases?per_page=30`, Buffer.from(JSON.stringify(list)))
  const latest = [...list].sort((a, b) =>
    compareVersions(versionOfTag(b.tag_name), versionOfTag(a.tag_name))
  )[0]
  if (latest) files.set(`${API}/releases/latest`, Buffer.from(JSON.stringify(latest)))
  return async (url) => {
    const f = files.get(url)
    if (!f) throw new Error(`HTTP 404 ${url}`)
    return f
  }
}
