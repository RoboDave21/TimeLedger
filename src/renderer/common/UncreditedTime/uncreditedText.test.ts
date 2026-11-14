import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '@shared/demo'
import { computeRange } from '@shared/rules'
import { uncreditedOf } from '@shared/stats'
import { frameText, uncreditedPlainText } from './uncreditedText'

const TODAY = '2026-11-30'
const data = withDays(testData(TODAY), [
  dayEntry('2026-11-03', [iv('06:20', '11:45'), iv('12:15', '16:10')]),
  dayEntry('2026-11-05', [iv('07:00', '12:00'), iv('12:30', '19:25')])
])
const rules = data.settings.timeRules
const summary = uncreditedOf(data, computeRange(data, { from: '2026-11-01', to: TODAY }, TODAY))

describe('uncredited time as plain text', () => {
  it('writes one line per day and the total, in German', () => {
    expect(uncreditedPlainText('de', summary, rules, 'November 2026')).toBe(
      [
        'Gestrichene Zeit November 2026 (außerhalb der Rahmenzeit 06:45-19:00 gearbeitet, nicht angerechnet)',
        'Di, 3. Nov 2026: gestempelt 06:20-11:45, 12:15-16:10; gestrichen 06:20-06:45 = 25 min',
        'Do, 5. Nov 2026: gestempelt 07:00-12:00, 12:30-19:25; gestrichen 19:00-19:25 = 25 min',
        'Summe: 50 min (0,84 h)'
      ].join('\n')
    )
  })

  it('in English', () => {
    const text = uncreditedPlainText('en', summary, rules, 'November 2026').split('\n')
    expect(text[1]).toBe(
      'Tue, 3 Nov 2026: clocked 06:20-11:45, 12:15-16:10; uncredited 06:20-06:45 = 25 min'
    )
    expect(text[3]).toBe('Total: 50 min (0.84 h)')
  })

  it('names a frame with one open side', () => {
    expect(frameText('en', { frameStart: null, frameEnd: 19 * 60 })).toBe('until 19:00')
    expect(frameText('de', { frameStart: 405, frameEnd: null })).toBe('ab 06:45')
  })
})
