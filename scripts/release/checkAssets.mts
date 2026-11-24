/**
 * The release build's last check before publishing (docs/RELEASING.md): does
 * the draft hold exactly the files of a release?
 *   node scripts/release/checkAssets.mts <version> <file with one asset name per line>
 * (the list from `gh release view --json assets --jq '.assets[].name'`).
 * Exits with 1 and names what is missing or too much.
 */
import { readFileSync } from 'node:fs'
import { releaseAssetProblems } from '../../src/shared/updates/releaseFiles.ts'

const [version, listFile] = process.argv.slice(2)
if (!version || !listFile) {
  console.log('node scripts/release/checkAssets.mts <version> <asset list file>')
  process.exit(1)
}
const names = readFileSync(listFile, 'utf8')
  .split(/\r?\n/)
  .map((n) => n.trim())
  .filter(Boolean)
const { missing, extra } = releaseAssetProblems(version, names)
if (missing.length || extra.length) {
  if (missing.length) console.log(`Missing in the release: ${missing.join(', ')}`)
  if (extra.length) console.log(`Not expected in the release: ${extra.join(', ')}`)
  process.exit(1)
}
console.log(`The release holds all ${names.length} files.`)
