import { net } from 'electron'
import {
  isAllowedDownloadUrl,
  keyAllowedFor,
  MAX_DOWNLOAD_BYTES,
  redirectTarget,
  tooLarge
} from './fetchRules'
import { TEST_FEED } from './updateConfig'

/**
 * Downloads with Electron's `net` (it uses the PC's proxy settings, like
 * electron-updater). The rules are in fetchRules.ts: https: only (plain http:
 * only to the local test feed), a redirect is resolved against the address
 * that sent it and checked again, the key goes only to api.github.com (GitHub
 * sends files from its storage hosts, which get none), at most
 * MAX_DOWNLOAD_BYTES. No answer for 60 s ends the download. Every failure ends
 * as a rejected promise, never as an error thrown in the main process.
 */

const IDLE_MS = 60_000
const MAX_HOPS = 5

export function fetchBuffer(url: string, accept: string, token: string, hops = 0): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (!isAllowedDownloadUrl(url, TEST_FEED)) {
      reject(new Error('refused address (https only)'))
      return
    }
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
    if (token && keyAllowedFor(url)) req.setHeader('Authorization', `token ${token}`)
    req.on('redirect', (_status, _method, to) => {
      try {
        req.abort()
        if (hops >= MAX_HOPS) return finish(new Error('too many redirects'))
        const next = redirectTarget(url, to, TEST_FEED)
        if (!next) return finish(new Error('refused redirect (https only)'))
        fetchBuffer(next, accept, token, hops + 1).then(
          (b) => finish(null, b),
          (e: Error) => finish(e)
        )
      } catch (e) {
        finish(e instanceof Error ? e : new Error(String(e)))
      }
    })
    req.on('response', (res) => {
      if (res.statusCode !== 200) {
        finish(new Error(`HTTP ${res.statusCode} for ${new URL(url).host}`))
        req.abort()
        return
      }
      if (tooLarge(res.headers['content-length'], MAX_DOWNLOAD_BYTES)) {
        finish(new Error('the download is too large'))
        req.abort()
        return
      }
      const parts: Buffer[] = []
      let bytes = 0
      res.on('data', (chunk) => {
        bytes += chunk.length
        if (bytes > MAX_DOWNLOAD_BYTES) {
          finish(new Error('the download is too large'))
          req.abort()
          return
        }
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
