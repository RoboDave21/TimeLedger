import { net } from 'electron'

/**
 * Downloads with Electron's `net` (it uses the PC's proxy settings, like
 * electron-updater). The key goes only to the address it was meant for: a
 * redirect to another host (GitHub sends files from its storage) is followed
 * without it. No answer for 60 s ends the download.
 */

const IDLE_MS = 60_000
const MAX_HOPS = 5

export function fetchBuffer(url: string, accept: string, token: string, hops = 0): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let done = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const finish = (err: Error | null, value?: Buffer): void => {
      if (done) return
      done = true
      clearTimeout(timer)
      if (err) reject(err)
      else resolve(value ?? Buffer.alloc(0))
    }
    const req = net.request({ url, redirect: 'manual', useSessionCookies: false })
    const idle = (): void => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        req.abort()
        finish(new Error('no answer for 60 s'))
      }, IDLE_MS)
    }
    req.setHeader('User-Agent', 'TimeLedger')
    req.setHeader('Accept', accept)
    if (token) req.setHeader('Authorization', `token ${token}`)
    req.on('redirect', (_status, _method, to) => {
      req.abort()
      if (hops >= MAX_HOPS) return finish(new Error('too many redirects'))
      const same = new URL(to).origin === new URL(url).origin
      fetchBuffer(to, accept, same ? token : '', hops + 1).then(
        (b) => finish(null, b),
        (e: Error) => finish(e)
      )
    })
    req.on('response', (res) => {
      if (res.statusCode !== 200) {
        finish(new Error(`HTTP ${res.statusCode} for ${new URL(url).host}`))
        req.abort()
        return
      }
      const parts: Buffer[] = []
      res.on('data', (chunk) => {
        parts.push(chunk)
        idle()
      })
      res.on('end', () => finish(null, Buffer.concat(parts)))
      res.on('error', (e: Error) => finish(e))
    })
    req.on('error', (e) => finish(e))
    idle()
    req.end()
  })
}
