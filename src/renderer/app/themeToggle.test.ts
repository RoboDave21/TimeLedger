import { describe, expect, it } from 'vitest'
import { shownTheme, toggledTheme } from './themeToggle'

describe('shownTheme', () => {
  it('shows a fixed choice regardless of Windows', () => {
    expect(shownTheme('light', true)).toBe('light')
    expect(shownTheme('dark', false)).toBe('dark')
  })

  it('follows Windows for "system"', () => {
    expect(shownTheme('system', true)).toBe('dark')
    expect(shownTheme('system', false)).toBe('light')
  })
})

describe('toggledTheme', () => {
  it('flips light and dark', () => {
    expect(toggledTheme('light', true)).toBe('dark')
    expect(toggledTheme('dark', true)).toBe('light')
    expect(toggledTheme('light', false)).toBe('dark')
    expect(toggledTheme('dark', false)).toBe('light')
  })

  it('from "system" switches to the opposite of what Windows shows', () => {
    expect(toggledTheme('system', true)).toBe('light')
    expect(toggledTheme('system', false)).toBe('dark')
  })

  it('changes what is shown with every click (no invisible step)', () => {
    for (const systemIsDark of [true, false]) {
      let pref: 'system' | 'light' | 'dark' = 'system'
      for (let click = 0; click < 4; click++) {
        const before = shownTheme(pref, systemIsDark)
        pref = toggledTheme(pref, systemIsDark)
        expect(shownTheme(pref, systemIsDark)).not.toBe(before)
      }
    }
  })
})
