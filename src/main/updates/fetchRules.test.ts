import { describe, expect, it } from 'vitest'
import {
  isAllowedDownloadUrl,
  keyAllowedFor,
  MAX_DOWNLOAD_BYTES,
  redirectTarget,
  tooLarge
} from './fetchRules'

const API = 'https://api.github.com/repos/o/r/releases/assets/1'
const FEED = 'http://127.0.0.1:4567'

describe('update downloader rules', () => {
  it('fetches https: only; http: only from the local test feed', () => {
    expect(isAllowedDownloadUrl(API, '')).toBe(true)
    expect(isAllowedDownloadUrl('http://api.github.com/x', '')).toBe(false)
    expect(isAllowedDownloadUrl(`${FEED}/repos/o/r/releases`, FEED)).toBe(true)
    expect(isAllowedDownloadUrl('http://127.0.0.1:9999/x', FEED)).toBe(false)
    expect(isAllowedDownloadUrl(`${FEED}/x`, '')).toBe(false)
    expect(isAllowedDownloadUrl('file:///C:/x', FEED)).toBe(false)
    expect(isAllowedDownloadUrl('not a url', '')).toBe(false)
  })

  it('resolves a relative redirect against the request, never throws', () => {
    expect(redirectTarget(API, '/login', '')).toBe('https://api.github.com/login')
    expect(redirectTarget(API, 'https://objects.githubusercontent.com/a?b=1', '')).toBe(
      'https://objects.githubusercontent.com/a?b=1'
    )
    // A captive portal that sends the download to plain http: refused.
    expect(redirectTarget(API, 'http://portal.local/login', '')).toBeNull()
    expect(redirectTarget(API, 'http://[bad', '')).toBeNull()
    expect(redirectTarget(`${FEED}/a`, '/b', FEED)).toBe(`${FEED}/b`)
  })

  it('sends the key only to https://api.github.com', () => {
    expect(keyAllowedFor(API)).toBe(true)
    expect(keyAllowedFor('https://objects.githubusercontent.com/a')).toBe(false)
    expect(keyAllowedFor('https://release-assets.githubusercontent.com/a')).toBe(false)
    expect(keyAllowedFor('http://api.github.com/a')).toBe(false)
    expect(keyAllowedFor('https://api.github.com.evil.example/a')).toBe(false)
    expect(keyAllowedFor('https://api.github.com:8443/a')).toBe(false)
    expect(keyAllowedFor(`${FEED}/a`)).toBe(false)
  })

  it('refuses an announced size above the limit', () => {
    expect(tooLarge(undefined, MAX_DOWNLOAD_BYTES)).toBe(false)
    expect(tooLarge('1000', MAX_DOWNLOAD_BYTES)).toBe(false)
    expect(tooLarge(String(MAX_DOWNLOAD_BYTES + 1), MAX_DOWNLOAD_BYTES)).toBe(true)
    expect(tooLarge(['99999999999'], MAX_DOWNLOAD_BYTES)).toBe(true)
  })
})
