/**
 * Names of the files in a release, and the release build's one decision: does
 * this release need the installer, or only the small package of the screen files?
 * (docs/RELEASING.md). No imports on purpose: the release scripts in
 * scripts/release/ run this file directly with Node.
 */

/** The manifest of the screen package, as a release asset and inside every unpacked package. */
export const SCREEN_MANIFEST = 'screen.json'

/** The screen package's zip in a release. */
export function screenFileName(version: string): string {
  return `TimeLedger-Screen-${version}.zip`
}

/** The fingerprint of the program part, stored in every installer release. */
export const INSTALLER_HASH_FILE = 'installer-hash.txt'

export interface ReleaseKindInput {
  /** The version being released (package.json). */
  version: string
  /** The fingerprint of this build's program part (scripts/release/installerHash). */
  hash: string
  /** The release marked "latest" (the newest installer), with its fingerprint (null = none stored). */
  latest: { tag: string; hash: string | null } | null
}

export interface ReleaseKind {
  installer: boolean
  /** The program version the screen package of this release needs (runs only there). */
  needsApp: string
  /** One line for the build log. */
  why: string
}

/**
 * The installer is needed when the program part (main, preload, runtime
 * dependencies, packaging config, icons) differs from the one of the newest
 * installer release. Otherwise the screen files are enough, and they need that
 * installer's version. Unknown = installer (the safe side).
 */
export function decideReleaseKind({ version, hash, latest }: ReleaseKindInput): ReleaseKind {
  if (!latest) return { installer: true, needsApp: version, why: 'no installer release yet' }
  const latestVersion = latest.tag.replace(/^v/, '')
  const clean = (latest.hash ?? '').trim()
  if (!/^[0-9a-f]{64}$/.test(clean))
    return {
      installer: true,
      needsApp: version,
      why: `${latest.tag} has no readable ${INSTALLER_HASH_FILE}`
    }
  if (clean !== hash)
    return {
      installer: true,
      needsApp: version,
      why: `the program part changed since ${latest.tag}`
    }
  return {
    installer: false,
    needsApp: latestVersion,
    why: `the program part is the same as in ${latest.tag}`
  }
}
