/**
 * The small update package of the screen files (docs/features/updates.md): the
 * built UI (`out/renderer`) as a zip, with `screen.json` beside it. These pure
 * rules decide which releases are worth downloading, whether a manifest fits,
 * which unpacked packages may start and which are kept on disk.
 */
import { fitsProgram, type ProgramId } from './program'
import { cleanHash, SCREEN_MANIFEST, screenFileName } from './releaseFiles'
import { compareVersions, isVersion, versionOfTag } from './version'

export interface ScreenManifest {
  /** The version of these screen files (= the release). */
  version: string
  /** The program version (installer) they were built with (= the release since 0.4). */
  needsApp: string
  /**
   * The fingerprint of the program part they were built with ('' in packages
   * before 0.4). They run only on a program with this fingerprint (`fitsProgram`).
   */
  needsHash: string
  /** The zip's file name (`screenFileName(version)`). */
  file: string
  /** The zip's size in bytes. */
  size: number
  /** SHA-512 of the zip, hex. */
  sha512: string
  /** Number of files inside (information only). */
  files: number
}

/**
 * The largest screen package accepted (the zip is about 1 MB today). The same
 * limit as the downloader's (src/main/updates/fetchRules.ts).
 */
export const MAX_SCREEN_PACKAGE_BYTES = 32 * 1024 * 1024

/** A manifest read from a file or a download; null when anything is missing or of the wrong type. */
export function parseManifest(raw: unknown): ScreenManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const m = raw as Record<string, unknown>
  if (!isVersion(m.version) || !isVersion(m.needsApp)) return null
  if (typeof m.file !== 'string' || typeof m.sha512 !== 'string') return null
  if (typeof m.size !== 'number' || !Number.isInteger(m.size) || m.size <= 0) return null
  if (m.size > MAX_SCREEN_PACKAGE_BYTES) return null
  if (!/^[0-9a-f]{128}$/.test(m.sha512)) return null
  // Absent = an old package (exact program version); present but broken = refused.
  const needsHash = m.needsHash === undefined ? '' : cleanHash(m.needsHash)
  if (m.needsHash !== undefined && !needsHash) return null
  return {
    version: m.version,
    needsApp: m.needsApp,
    needsHash,
    file: m.file,
    size: m.size,
    sha512: m.sha512,
    files: typeof m.files === 'number' ? m.files : 0
  }
}

/** Why a release's package cannot be used here (null = it can). */
export type ManifestProblem = 'mismatch' | 'needsOtherApp' | 'missingZip' | 'wrongSize'

export function manifestProblem(
  m: ScreenManifest,
  releaseVersion: string,
  program: ProgramId,
  zip: { size: number } | undefined
): ManifestProblem | null {
  if (m.version !== releaseVersion || m.file !== screenFileName(releaseVersion)) return 'mismatch'
  // A package must never run against a program part (main, preload) it was not built with.
  if (!fitsProgram(m, program)) return 'needsOtherApp'
  if (!zip) return 'missingZip'
  if (zip.size !== m.size) return 'wrongSize'
  return null
}

export interface ReleaseAsset {
  name: string
  /** The API address of the asset (downloaded with Accept: application/octet-stream). */
  url: string
  size: number
}

export interface ScreenRelease {
  version: string
  manifest: ReleaseAsset
  assets: ReleaseAsset[]
}

function asAssets(raw: unknown): ReleaseAsset[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((a: unknown) => {
    if (!a || typeof a !== 'object') return []
    const x = a as Record<string, unknown>
    return typeof x.name === 'string' && typeof x.url === 'string' && typeof x.size === 'number'
      ? [{ name: x.name, url: x.url, size: x.size }]
      : []
  })
}

/**
 * From GitHub's release list: the published releases with a screen package that
 * are newer than `have` and not known as broken, newest first, at most `max`.
 */
export function newerScreenReleases(
  releases: unknown,
  have: string,
  bad: readonly string[],
  max = 5
): ScreenRelease[] {
  if (!Array.isArray(releases)) return []
  const found: ScreenRelease[] = []
  for (const r of releases) {
    if (!r || typeof r !== 'object') continue
    const rel = r as Record<string, unknown>
    const version = versionOfTag(rel.tag_name)
    if (rel.draft || rel.prerelease || !isVersion(version)) continue
    if (compareVersions(version, have) <= 0 || bad.includes(version)) continue
    const assets = asAssets(rel.assets)
    const manifest = assets.find((a) => a.name === SCREEN_MANIFEST)
    if (manifest) found.push({ version, manifest, assets })
  }
  return found.sort((a, b) => compareVersions(b.version, a.version)).slice(0, max)
}

/** An unpacked package on this PC. */
export interface ScreenFolder {
  version: string
  needsApp: string
  needsHash: string
}

/**
 * The packages to try at start, newest first: not broken, built for this
 * program (`fitsProgram`) and newer than the screen files inside it. (The copy inside
 * the program always comes last; the caller adds it.)
 */
export function screenCandidates(
  folders: readonly ScreenFolder[],
  bad: readonly string[],
  program: ProgramId
): string[] {
  return folders
    .filter(
      (f) =>
        !bad.includes(f.version) &&
        fitsProgram(f, program) &&
        compareVersions(f.version, program.version) > 0
    )
    .map((f) => f.version)
    .sort((a, b) => compareVersions(b, a))
}

/**
 * Once `running` reported ready: the packages to keep (it and the one before it,
 * as a fallback). Everything else on disk may go.
 */
export function screenFoldersToKeep(
  folders: readonly ScreenFolder[],
  bad: readonly string[],
  program: ProgramId,
  running: string
): string[] {
  return screenCandidates(folders, bad, program)
    .filter((v) => compareVersions(v, running) <= 0)
    .slice(0, 2)
}
