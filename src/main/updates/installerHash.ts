/**
 * The fingerprint of the program part (docs/RELEASING.md, "The program
 * fingerprint"): one SHA-256 over everything a screen package must match exactly -
 * the built main process and preload (`out/main`, `out/preload`), the runtime
 * dependencies as installed (package-lock.json without the dev-only packages,
 * plus Electron's version), package.json without its version, scripts and dev
 * tools, the packaging config and the icons in build/ (not the SVG drawings,
 * which only the screen files use). The release build writes it into the build
 * (`out/installer-hash.txt`, not hashed itself) and into every release; the
 * installed program compares its own with the newest release's. Only plain Node
 * imports on purpose: scripts/release/fingerprint.mts runs this file directly.
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

interface Part {
  name: string
  data: string | Buffer
}

function filesUnder(root: string, prefix: string, skip: (rel: string) => boolean): Part[] {
  const out: Part[] = []
  const walk = (rel: string): void => {
    const abs = join(root, rel)
    if (statSync(abs).isDirectory()) {
      for (const n of readdirSync(abs).sort()) walk(rel ? `${rel}/${n}` : n)
    } else if (!skip(rel)) out.push({ name: `${prefix}/${rel}`, data: readFileSync(abs) })
  }
  if (existsSync(root)) walk('')
  return out
}

/** package.json without what does not reach the installed program. */
export function plainPackageJson(text: string): string {
  const j = JSON.parse(text) as Record<string, unknown>
  delete j.version
  delete j.scripts
  delete j.devDependencies
  return JSON.stringify(j)
}

/** package-lock.json reduced to the packages the installed program carries, plus Electron. */
export function runtimeLock(text: string): string {
  const lock = JSON.parse(text) as { packages?: Record<string, Record<string, unknown>> }
  const packages = lock.packages ?? {}
  const kept: Record<string, unknown> = {}
  for (const key of Object.keys(packages).sort()) {
    const p = packages[key]
    if (key === '' || p.dev === true) continue
    kept[key] = { version: p.version, integrity: p.integrity }
  }
  kept['node_modules/electron'] = packages['node_modules/electron']?.version ?? null
  return JSON.stringify(kept)
}

/** The parts that count, in a fixed order (exported for the tests). */
export function installerParts(root: string): Part[] {
  const out = join(root, 'out')
  if (!existsSync(join(out, 'main')) || !existsSync(join(out, 'preload')))
    throw new Error('out/main or out/preload is missing: run npm run build first')
  return [
    ...filesUnder(join(out, 'main'), 'out/main', () => false),
    ...filesUnder(join(out, 'preload'), 'out/preload', () => false),
    {
      name: 'package.json',
      data: plainPackageJson(readFileSync(join(root, 'package.json'), 'utf8'))
    },
    {
      name: 'package-lock.json',
      data: runtimeLock(readFileSync(join(root, 'package-lock.json'), 'utf8'))
    },
    { name: 'electron-builder.yml', data: readFileSync(join(root, 'electron-builder.yml')) },
    ...filesUnder(join(root, 'build'), 'build', (rel) => rel.endsWith('.svg'))
  ]
}

/** The fingerprint (64 hex characters) of the project at `root`, after `npm run build`. */
export function installerHash(root: string): string {
  const all = createHash('sha256')
  for (const part of installerParts(root)) {
    // Line endings do not count (a checkout with CRLF must give the same answer).
    const data = Buffer.isBuffer(part.data) ? part.data : Buffer.from(part.data, 'utf8')
    const text = part.name.endsWith('.ico') || part.name.endsWith('.png') ? data : unixLines(data)
    all.update(`${part.name}\n${createHash('sha256').update(text).digest('hex')}\n`)
  }
  return all.digest('hex')
}

function unixLines(data: Buffer): Buffer {
  return Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n'), 'utf8')
}
