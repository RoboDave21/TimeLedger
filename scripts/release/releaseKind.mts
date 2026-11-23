/**
 * The release build asks (docs/RELEASING.md): does this release need the
 * installer, or only the small package of the screen files?
 *   node scripts/release/releaseKind.mts <out folder>
 * After `npm run build`. Computes the fingerprint of the program part
 * (src/main/updates/installerHash.ts), reads the one stored in the release
 * marked "latest" in RoboDave21/timeledger-releases (needs GH_TOKEN, the write
 * key, for gh), decides (src/shared/updates/releaseFiles.ts), writes
 * installer=true|false and needsApp=<version> to $GITHUB_OUTPUT and the
 * fingerprint to <out folder>/installer-hash.txt (uploaded with an installer).
 */
import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installerHash } from '../../src/main/updates/installerHash.ts'
import { decideReleaseKind, INSTALLER_HASH_FILE } from '../../src/shared/updates/releaseFiles.ts'

const REPO = 'RoboDave21/timeledger-releases'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const outDir = resolve(process.argv[2] ?? 'release-out')

const gh = (args: string[]): string =>
  execFileSync('gh', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const version = (JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string })
  .version
const hash = installerHash(root)

interface Listed {
  tagName: string
  isLatest: boolean
  isDraft: boolean
}
const releases = JSON.parse(
  gh(['release', 'list', '-R', REPO, '--limit', '100', '--json', 'tagName,isLatest,isDraft'])
) as Listed[]
const latestRelease = releases.find((r) => r.isLatest && !r.isDraft)

let latest: { tag: string; hash: string | null } | null = null
if (latestRelease) {
  let stored: string | null = null
  try {
    stored = gh(['release', 'download', latestRelease.tagName, '-R', REPO, '-p', INSTALLER_HASH_FILE, '-O', '-'])
  } catch {
    stored = null
  }
  latest = { tag: latestRelease.tagName, hash: stored }
}

const kind = decideReleaseKind({ version, hash, latest })
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, INSTALLER_HASH_FILE), hash + '\n')
console.log(
  `${kind.installer ? 'Installer and screen files' : 'Screen files only'} (${kind.why}); ` +
    `the screen files need the program ${kind.needsApp}`
)
if (process.env['GITHUB_OUTPUT'])
  appendFileSync(
    process.env['GITHUB_OUTPUT'],
    `installer=${kind.installer}\nneedsApp=${kind.needsApp}\n`
  )
