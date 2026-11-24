/**
 * The release build's fingerprint step (docs/RELEASING.md):
 *   node scripts/release/fingerprint.mts <out folder> [--local]
 * After `npm run build`. Computes the fingerprint of the program part
 * (src/main/updates/installerHash.ts) and writes it twice: into this build
 * (`out/installer-hash.txt`, so the installed program knows its own; outside of
 * what the fingerprint hashes) and into <out folder>/installer-hash.txt (the
 * release asset). Then, for the build log and the release notes only, compares
 * it with the release marked "latest" in RoboDave21/timeledger-releases (needs
 * GH_TOKEN for gh). Every release gets the installer either way.
 * --local: no comparison (no GitHub), e.g. for the local test feed.
 * Writes hash=<fingerprint> and same=true|false to $GITHUB_OUTPUT and
 * <out folder>/notes.md (the release notes).
 */
import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installerHash } from '../../src/main/updates/installerHash.ts'
import { compareProgram, INSTALLER_HASH_FILE } from '../../src/shared/updates/releaseFiles.ts'

const REPO = 'RoboDave21/timeledger-releases'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const args = process.argv.slice(2)
const local = args.includes('--local')
const outDir = resolve(args.find((a) => !a.startsWith('--')) ?? 'release-out')

const gh = (a: string[]): string =>
  execFileSync('gh', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const version = (
  JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string }
).version
const hash = installerHash(root)
writeFileSync(join(root, 'out', INSTALLER_HASH_FILE), hash + '\n')
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, INSTALLER_HASH_FILE), hash + '\n')
console.log(`The program part's fingerprint: ${hash} (written into out/${INSTALLER_HASH_FILE})`)

/** The release marked "latest" (the previous release) and its stored fingerprint. */
function previousRelease(): { tag: string; hash: string | null } | null {
  interface Listed {
    tagName: string
    isLatest: boolean
    isDraft: boolean
  }
  const list = JSON.parse(
    gh(['release', 'list', '-R', REPO, '--limit', '100', '--json', 'tagName,isLatest,isDraft'])
  ) as Listed[]
  const latest = list.find((r) => r.isLatest && !r.isDraft)
  if (!latest) return null
  try {
    const stored = gh([
      'release',
      'download',
      latest.tagName,
      '-R',
      REPO,
      '-p',
      INSTALLER_HASH_FILE,
      '-O',
      '-'
    ])
    return { tag: latest.tagName, hash: stored }
  } catch {
    return { tag: latest.tagName, hash: null }
  }
}

let same = false
let notes = `Installer and screen files of TimeLedger ${version}.`
if (local) {
  console.log('--local: not compared with GitHub')
} else {
  try {
    const previous = previousRelease()
    const c = compareProgram(hash, previous)
    same = c.same
    // Information only: every release carries the installer.
    console.log(`Compared with the previous release: ${c.why}`)
    notes += same
      ? `\n\nThe program part is the same as in ${previous?.tag}: installed copies with that program part download only the screen files (small update).`
      : `\n\nThe program part changed (${c.why}): installed copies download the installer.`
  } catch (err) {
    console.log(`Could not compare with the previous release (information only): ${String(err)}`)
  }
}
writeFileSync(join(outDir, 'notes.md'), notes + '\n')
if (process.env['GITHUB_OUTPUT'])
  appendFileSync(process.env['GITHUB_OUTPUT'], `hash=${hash}\nsame=${same}\n`)
