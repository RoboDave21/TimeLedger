import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { APP_CSP } from '@shared/csp'

describe('Content Security Policy', () => {
  it('the meta tag in index.html is the policy main sends as a header', () => {
    const html = readFileSync(join(__dirname, '..', 'renderer', 'index.html'), 'utf8')
    const meta = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/.exec(html)
    expect(meta?.[1]).toBe(APP_CSP)
  })

  it('refuses plugins, <base> and form targets', () => {
    expect(APP_CSP).toContain("object-src 'none'")
    expect(APP_CSP).toContain("base-uri 'none'")
    expect(APP_CSP).toContain("form-action 'none'")
    expect(APP_CSP).toContain("script-src 'self'")
  })
})
