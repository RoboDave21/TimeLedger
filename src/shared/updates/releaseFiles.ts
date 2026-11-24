/**
 * Names of the files in a release, and the one comparison both the release
 * build and the installed program make: is the program part (the fingerprint
 * in `installer-hash.txt`) the same? (docs/RELEASING.md,
 * docs/features/updates.md). No imports on purpose: the release scripts in
 * scripts/release/ run this file directly with Node.
 */

/** The manifest of the screen package, as a release asset and inside every unpacked package. */
export const SCREEN_MANIFEST = 'screen.json'

/** The screen package's zip in a release. */
export function screenFileName(version: string): string {
  return `TimeLedger-Screen-${version}.zip`
}

/**
 * The fingerprint of the program part: a release asset, and the same file
 * inside the installed program (`out/installer-hash.txt`, written by the
 * release build; it is not part of what the fingerprint hashes).
 */
export const INSTALLER_HASH_FILE = 'installer-hash.txt'

/** The installer's files, as electron-builder uploads them. */
export function installerFileName(version: string): string {
  return `TimeLedger-Setup-${version}.exe`
}

/** Every file a published release holds, in no particular order. */
export function releaseAssetNames(version: string): string[] {
  return [
    installerFileName(version),
    `${installerFileName(version)}.blockmap`,
    'latest.yml',
    INSTALLER_HASH_FILE,
    screenFileName(version),
    SCREEN_MANIFEST
  ]
}

/** What is missing from or too much in a release (empty lists = complete). */
export function releaseAssetProblems(
  version: string,
  names: readonly string[]
): { missing: string[]; extra: string[] } {
  const want = releaseAssetNames(version)
  return {
    missing: want.filter((n) => !names.includes(n)),
    extra: names.filter((n) => !want.includes(n))
  }
}

/** A fingerprint as read from a file or a download: 64 hex characters, else ''. */
export function cleanHash(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : ''
  return /^[0-9a-f]{64}$/.test(s) ? s : ''
}

/** The first characters of a fingerprint, for log lines. */
export function shortHash(hash: string): string {
  return hash ? hash.slice(0, 12) : 'unknown'
}

export interface ProgramCompare {
  /** True only when both fingerprints are known and equal. */
  same: boolean
  /** One line for a log. */
  why: string
}

/**
 * Is `own` (a program part's fingerprint, '' = unknown) the same as the one
 * stored in `other` (a release; hash null = none stored or unreadable; null =
 * no release)? Anything unknown counts as different: the safe side is always
 * the installer.
 */
export function compareProgram(
  own: string,
  other: { tag: string; hash: string | null } | null
): ProgramCompare {
  if (!cleanHash(own)) return { same: false, why: 'the own fingerprint is unknown' }
  if (!other) return { same: false, why: 'there is no release yet' }
  const theirs = cleanHash(other.hash)
  if (!theirs) return { same: false, why: `${other.tag} has no readable ${INSTALLER_HASH_FILE}` }
  return theirs === cleanHash(own)
    ? { same: true, why: `the program part is the same as in ${other.tag}` }
    : { same: false, why: `the program part differs from ${other.tag}` }
}
