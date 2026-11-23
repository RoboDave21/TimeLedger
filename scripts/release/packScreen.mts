/**
 * Packs the screen files (the built UI, out/renderer) into the small update
 * package of a release (docs/RELEASING.md):
 *   node scripts/release/packScreen.mts <out/renderer> <out folder> <version> <program version it needs>
 * Writes TimeLedger-Screen-<version>.zip and screen.json (version, size,
 * SHA-512, the program version it needs). Refuses program files and anything
 * that looks like a key.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { listFiles, sha512, zipFiles } from '../../src/main/updates/zip.ts'
import { SCREEN_MANIFEST, screenFileName } from '../../src/shared/updates/releaseFiles.ts'

const [from, to, version, needsApp] = process.argv.slice(2)
const VERSION = /^\d+\.\d+\.\d+$/
if (!from || !to || !VERSION.test(version ?? '') || !VERSION.test(needsApp ?? '')) {
  console.log('node scripts/release/packScreen.mts <out/renderer> <out folder> <version> <program version>')
  process.exit(1)
}

const root = resolve(from)
const names = listFiles(root)
if (!names.includes('index.html')) throw new Error('no index.html in ' + root)
if (names.some((n) => /\.(exe|dll|bat|cmd|ps1|msi|com|scr|vbs|node)$/i.test(n)))
  throw new Error('a program file in the screen files')
if (names.some((n) => /update-key/i.test(n) || /github_pat_|ghp_/.test(readFileSync(join(root, n), 'latin1'))))
  throw new Error('something that looks like a key in the screen files')

const zip = zipFiles(root, names)
const file = screenFileName(version)
const manifest = {
  version,
  needsApp,
  file,
  size: zip.length,
  sha512: sha512(zip),
  files: names.length
}
const outDir = resolve(to)
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, file), zip)
writeFileSync(join(outDir, SCREEN_MANIFEST), JSON.stringify(manifest, null, 2) + '\n')
console.log(`${file}: ${names.length} files, ${zip.length} bytes, needs the program ${needsApp}`)
