/**
 * A local stand-in for GitHub's release API, to try updates without publishing
 * (docs/features/updates.md, "Testing without publishing"):
 *   node scripts/release/testFeed.mts <folder> [port, default 47811]
 * <folder> holds one subfolder per release, named like its version (0.3.2),
 * with that release's files (the output of packScreen.mts, installer-hash.txt).
 * Answers the release list, /releases/latest (the highest version: every release
 * is marked "latest") and each file through a redirect, as GitHub does. Prints
 * every request and whether it carried a key (it never should).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { compareVersions, isVersion } from '../../src/shared/updates/version.ts'

const REPO = '/repos/RoboDave21/timeledger-releases'
const [folder, portArg] = process.argv.slice(2)
if (!folder) {
  console.log('node scripts/release/testFeed.mts <folder> [port]')
  process.exit(1)
}
const root = resolve(folder)
const port = Number(portArg ?? 47811)
const base = `http://127.0.0.1:${port}`

const isDir = (p: string): boolean => existsSync(p) && statSync(p).isDirectory()

function releases(): unknown[] {
  return readdirSync(root)
    .filter((v) => isVersion(v) && isDir(join(root, v)))
    .sort((a, b) => compareVersions(b, a))
    .map((v) => ({
      tag_name: `v${v}`,
      draft: false,
      prerelease: false,
      assets: readdirSync(join(root, v))
        .filter((name) => !isDir(join(root, v, name)))
        .map((name) => ({
          name,
          size: statSync(join(root, v, name)).size,
          url: `${base}${REPO}/releases/assets/${v}/${encodeURIComponent(name)}`
        }))
    }))
}

createServer((req, res) => {
  const path = new URL(req.url ?? '/', base).pathname
  console.log(`${req.method} ${path}${req.headers.authorization ? '  (WITH A KEY!)' : ''}`)
  const send = (code: number, body: string | Buffer, type = 'application/json'): void => {
    res.writeHead(code, { 'Content-Type': type })
    res.end(body)
  }
  if (path === `${REPO}/releases`) return send(200, JSON.stringify(releases()))
  if (path === `${REPO}/releases/latest`) {
    const [latest] = releases()
    return latest ? send(200, JSON.stringify(latest)) : send(404, '{"message":"Not Found"}')
  }
  const asset = /\/releases\/assets\/([^/]+)\/([^/]+)$/.exec(path)
  if (path.startsWith(REPO) && asset) {
    res.writeHead(302, { Location: `${base}/files/${asset[1]}/${asset[2]}` })
    return res.end()
  }
  const file = /^\/files\/([^/]+)\/([^/]+)$/.exec(path)
  const name = file ? decodeURIComponent(file[2]) : ''
  if (file && isVersion(file[1]) && !/[\\/]|\.\./.test(name)) {
    const p = join(root, file[1], name)
    if (existsSync(p)) return send(200, readFileSync(p), 'application/octet-stream')
  }
  send(404, '{"message":"Not Found"}')
}).listen(port, '127.0.0.1', () => console.log(`Test feed for ${root} on ${base}`))
