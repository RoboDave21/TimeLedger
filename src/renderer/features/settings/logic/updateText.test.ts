import { describe, expect, it } from 'vitest'
import { lastCheckedText, updateStateText } from './updateText'

const at = (y: number, m: number, d: number, h: number, min: number): number =>
  new Date(y, m - 1, d, h, min).getTime()

describe('Settings > Updates in words', () => {
  const now = at(2026, 11, 23, 15, 0)
  it('says when the last check was', () => {
    expect(lastCheckedText('en', 0, now)).toBe('Not checked yet')
    expect(lastCheckedText('en', at(2026, 11, 23, 9, 5), now)).toBe('Last checked today at 09:05')
    expect(lastCheckedText('de', at(2026, 11, 22, 18, 30), now)).toBe(
      'Zuletzt gesucht gestern um 18:30'
    )
    expect(lastCheckedText('en', at(2026, 11, 2, 7, 0), now)).toBe(
      'Last checked on 2 Nov 2026 at 07:00'
    )
  })
  it('names the version that is ready', () => {
    expect(updateStateText('en', { kind: 'ready', version: '0.2.1', action: 'restart' })).toBe(
      'Version 0.2.1 is ready'
    )
    expect(updateStateText('de', { kind: 'upToDate' })).toBe('Aktuell')
  })
})
