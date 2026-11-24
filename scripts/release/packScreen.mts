/**
 * Packs the screen files (the built UI, out/renderer) into the small update
 * package of a release (docs/RELEASING.md):
 *   node scripts/release/packScreen.mts <out/renderer> <out folder> <version> <fingerprint>
 * Writes TimeLedger-Screen-<version>.zip and screen.json (version, the program
 * it needs - this version and the program part's fingerprint -, size, SHA-512).
 * Refuses program files and anything that looks like a key.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { listFiles, sha512, zipFiles } from '../../src/main/updates/zip.ts'
import {
  cleanHash,
  SCREEN_MANIFEST,
  screenFileName
} from '../../src/shared/updates/releaseFiles.ts'

const [from, to, version, hashArg] = process.argv.slice(2)
const VERSION = /^\d+\.\d+\.\d+$/
const needsHash = cleanHash(hashArg)
if (!from || !to || !VERSION.test(version ?? '') || !needsHash) {
  console.log(
    'node scripts/release/packScreen.mts <out/renderer> <out folder> <version> <fingerprint>'
  )
  process.exit(1)
}

const root = resolve(from)
const names = listFiles(root)
if (!names.includes('index.html')) throw new Error('no index.html in ' + root)
if (names.some((n) => /\.(exe|dll|bat|cmd|ps1|msi|com|scr|vbs|node)$/i.test(n)))
  throw new Error('a program file in the screen files')
if (
  names.some(
    (n) => /update-key/i.test(n) || /github_pat_|ghp_/.test(readFileSync(join(root, n), 'latin1'))
  )
)
  throw new Error('something that looks like a key in the screen files')

const zip = zipFiles(root, names)
const file = screenFileName(version)
const manifest = {
  version,
  // Copies before 0.4 read only needsApp: it names this release, so they never take
  // the package (they install this release's installer instead).
  needsApp: version,
  needsHash,
  file,
  size: zip.length,
  sha512: sha512(zip),
  files: names.length
}
const outDir = resolve(to)
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, file), zip)
writeFileSync(join(outDir, SCREEN_MANIFEST), JSON.stringify(manifest, null, 2) + '\n')
console.log(
  `${file}: ${names.length} files, ${zip.length} bytes, needs the program part ${needsHash}`
)
