/**
 * One look for newer screen files: the release list, then for the newest
 * fitting release its screen.json and zip, checked (version, the program it
 * needs - fingerprint, else exact version -, size, SHA-512, every file's CRC)
 * and unpacked for the next start. The
 * download function is passed in, so this runs in tests without Electron.
 */
import type { UpdateLayerState } from '@shared/types'
import {
  manifestProblem,
  newerScreenReleases,
  parseManifest,
  type ProgramId,
  type ReleaseAsset
} from '@shared/updates'
import type { ScreenStore } from './screenStore'
import { sha512 } from './zip'

/** GET a URL into a buffer (`asset` = the file itself, else the JSON of the API). */
export type FetchBuffer = (url: string, accept: string) => Promise<Buffer>

export interface ScreenCheckOptions {
  /** e.g. "https://api.github.com/repos/<owner>/<repo>" */
  repoApi: string
  /** The running program (version and fingerprint, '' = unknown). */
  program: ProgramId
  /** The screen files running now (a package's version, or the program's own). */
  running: string
  store: ScreenStore
  fetch: FetchBuffer
  log: (message: unknown) => void
  onState: (s: UpdateLayerState) => void
}

const JSON_ACCEPT = 'application/vnd.github+json'
const FILE_ACCEPT = 'application/octet-stream'

const PROBLEM_TEXT = {
  mismatch: 'the manifest does not match its release',
  needsOtherApp: 'built for another program part (comes with that installer)',
  missingZip: 'the package is missing',
  wrongSize: 'the package has the wrong size'
} as const

/** Resolves to the final state of the screen layer: ready, none or error. */
export async function checkScreen(o: ScreenCheckOptions): Promise<UpdateLayerState> {
  const done = (s: UpdateLayerState): UpdateLayerState => {
    o.onState(s)
    return s
  }
  o.onState({ status: 'checking', version: '' })
  try {
    const have = o.store.newestVersion(o.running)
    const list = JSON.parse(
      (await o.fetch(`${o.repoApi}/releases?per_page=30`, JSON_ACCEPT)).toString('utf8')
    ) as unknown
    for (const rel of newerScreenReleases(list, have, o.store.bad())) {
      const manifest = parseManifest(
        JSON.parse((await o.fetch(rel.manifest.url, FILE_ACCEPT)).toString('utf8'))
      )
      if (!manifest) {
        o.log(`screen files ${rel.version}: unreadable manifest`)
        continue
      }
      const zip: ReleaseAsset | undefined = rel.assets.find((a) => a.name === manifest.file)
      const problem = manifestProblem(manifest, rel.version, o.program, zip)
      if (problem || !zip) {
        o.log(`screen files ${rel.version}: ${PROBLEM_TEXT[problem ?? 'missingZip']}`)
        continue
      }
      o.onState({ status: 'downloading', version: rel.version })
      o.log(`screen files ${rel.version}: downloading ${manifest.file} (${manifest.size} bytes)`)
      const buf = await o.fetch(zip.url, FILE_ACCEPT)
      if (buf.length !== manifest.size || sha512(buf) !== manifest.sha512)
        throw new Error(
          `screen files ${rel.version}: the download is incomplete or changed (SHA-512)`
        )
      o.store.install(buf, manifest)
      o.log(`screen files ${rel.version}: ready for the next start`)
      return done({ status: 'ready', version: rel.version })
    }
    return done({ status: 'none', version: '' })
  } catch (err) {
    o.log(err)
    return done({ status: 'error', version: '' })
  }
}
