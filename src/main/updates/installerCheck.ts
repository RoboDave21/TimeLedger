/**
 * The installer layer's first question (docs/features/updates.md): is the
 * program part of the newest release (the one marked "latest") the same as
 * this program's? Then only the screen files can be newer and the installer is
 * not downloaded. Different, unreadable or unknown = electron-updater decides as
 * before (the safe side). The download function is passed in, so this runs in
 * tests without Electron.
 */
import { cleanHash, compareProgram, INSTALLER_HASH_FILE, shortHash } from '@shared/updates'
import type { FetchBuffer } from './screenCheck'

export interface InstallerDecision {
  /** True = hand over to electron-updater; false = no installer needed. */
  useInstaller: boolean
  /** One line for update.log. */
  why: string
}

export interface InstallerCheckOptions {
  /** e.g. "https://api.github.com/repos/<owner>/<repo>" */
  repoApi: string
  /** This program's fingerprint ('' = unknown). */
  ownHash: string
  fetch: FetchBuffer
}

const JSON_ACCEPT = 'application/vnd.github+json'
const FILE_ACCEPT = 'application/octet-stream'

/** The release marked "latest" and the fingerprint stored in it (null = none or unreadable). */
async function latestRelease(
  o: InstallerCheckOptions
): Promise<{ tag: string; hash: string | null }> {
  const rel = JSON.parse(
    (await o.fetch(`${o.repoApi}/releases/latest`, JSON_ACCEPT)).toString('utf8')
  ) as { tag_name?: unknown; assets?: unknown }
  if (typeof rel.tag_name !== 'string') throw new Error('no release marked latest')
  const assets = Array.isArray(rel.assets) ? (rel.assets as Record<string, unknown>[]) : []
  const asset = assets.find((a) => a && a.name === INSTALLER_HASH_FILE)
  if (!asset || typeof asset.url !== 'string') return { tag: rel.tag_name, hash: null }
  const text = (await o.fetch(asset.url, FILE_ACCEPT)).toString('utf8')
  return { tag: rel.tag_name, hash: cleanHash(text) || null }
}

export async function decideInstaller(o: InstallerCheckOptions): Promise<InstallerDecision> {
  if (!cleanHash(o.ownHash))
    return {
      useInstaller: true,
      why: 'this copy does not know its program fingerprint: electron-updater decides by version'
    }
  let latest: { tag: string; hash: string | null }
  try {
    latest = await latestRelease(o)
  } catch (err) {
    const what = err instanceof Error ? err.message : String(err)
    return {
      useInstaller: true,
      why: `could not read the newest release's fingerprint (${what}): electron-updater decides by version`
    }
  }
  const c = compareProgram(o.ownHash, latest)
  return c.same
    ? {
        useInstaller: false,
        why: `${c.why} (${shortHash(o.ownHash)}): no installer download, only screen files can be newer`
      }
    : {
        useInstaller: true,
        why: `${c.why} (this copy ${shortHash(o.ownHash)}): electron-updater checks and downloads the installer`
      }
}
