import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { isFileUrlInside } from './fileUrl'

const dir = resolve('screen-test', 'PROGRA~1', '0.5.4')
const page = pathToFileURL(join(dir, 'index.html')).href

describe('screen file addresses', () => {
  it('finds a page inside the folder, whatever the spelling of the address', () => {
    expect(isFileUrlInside(page, dir)).toBe(true)
    // Chromium keeps "~" where Node writes "%7E"; Windows ignores case.
    expect(isFileUrlInside(page.replace(/%7E/gi, '~'), dir)).toBe(true)
    expect(isFileUrlInside(page.toUpperCase().replace('FILE:', 'file:'), dir)).toBe(true)
    expect(isFileUrlInside(`${page}#/settings`, dir)).toBe(true)
  })

  it('refuses everything outside it', () => {
    expect(isFileUrlInside(pathToFileURL(join(dir, '..', 'index.html')).href, dir)).toBe(false)
    expect(isFileUrlInside(pathToFileURL(`${dir}-other/index.html`).href, dir)).toBe(false)
    expect(isFileUrlInside(pathToFileURL(dir).href, dir)).toBe(false)
    expect(isFileUrlInside('https://example.com/index.html', dir)).toBe(false)
    expect(isFileUrlInside('', dir)).toBe(false)
    expect(isFileUrlInside(undefined, dir)).toBe(false)
  })
})
