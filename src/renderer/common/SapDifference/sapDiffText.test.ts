import { describe, expect, it } from 'vitest'
import type { CreditReason } from '@shared/rules'
import { sapDiffPlainText, sapReasonCheck, sapReasonShort, sapReasonWithDelta } from './sapDiffText'

/** Non-breaking spaces and the minus sign as plain characters, for readable expectations. */
const plain = (s: string): string => s.replace(/\u00a0/g, ' ').replace(/\u2212/g, '-')

const after: CreditReason = { kind: 'frameEnd', edge: 1140, sapCutMin: 0, rulesCutMin: 24 }
const before: CreditReason = { kind: 'frameStart', edge: 405, sapCutMin: 0, rulesCutMin: 5 }
const brk: CreditReason = { kind: 'break', sapMin: 30, rulesMin: 15 }

describe('why SAP credited differently, in words', () => {
  it('day panel and tooltip: the sentence with the difference', () => {
    expect(plain(sapReasonWithDelta('de', after, 40))).toBe(
      'SAP hat nach 19:00 nicht gestrichen: +0,40 h'
    )
    expect(plain(sapReasonWithDelta('de', before, 8))).toBe(
      'SAP hat vor 06:45 nicht gestrichen: +0,08 h'
    )
    expect(plain(sapReasonWithDelta('de', brk, -25))).toBe(
      'SAP hat 30 min Pause abgezogen, die Regeln nur 15 min: -0,25 h'
    )
    expect(
      plain(sapReasonWithDelta('de', { ...after, sapCutMin: 49, rulesCutMin: 24 }, -25))
    ).toMatch(/^SAP hat nach 19:00 mehr gestrichen: /)
    expect(plain(sapReasonWithDelta('de', { kind: 'coreTime', hc: 18 }, -18))).toBe(
      'SAP hat 0,18 h wegen einer Kernzeitverletzung abgezogen'
    )
    expect(plain(sapReasonWithDelta('de', { kind: 'unknown' }, 25))).toBe(
      'SAP hat 0,25 h mehr angerechnet - der Grund ist nicht erkennbar'
    )
    expect(plain(sapReasonWithDelta('en', after, 40))).toBe('SAP did not cut after 19:00: +0.40 h')
  })

  it('the Check screen names what the rules cut', () => {
    expect(sapReasonCheck('de', after, 40)).toBe(
      'Grund: SAP hat nach 19:00 nicht gestrichen - deine Regeln streichen 24 min'
    )
    expect(sapReasonCheck('de', brk, -25)).toBe(
      'Grund: SAP hat 30 min Pause abgezogen, die Regeln nur 15 min'
    )
    expect(sapReasonCheck('en', { kind: 'unknown' }, 25)).toBe('The reason cannot be seen')
  })

  it('short words and the plain text of the list', () => {
    expect(sapReasonShort('de', after, 40)).toBe('nach 19:00 nicht gestrichen')
    const text = sapDiffPlainText(
      'de',
      {
        days: [
          {
            date: '2019-03-11',
            clocked: [
              { start: 418, end: 721 },
              { start: 751, end: 1164 }
            ],
            rulesHc: 1153,
            sapHc: 1193,
            diffHc: 40,
            reason: after
          }
        ],
        totalHc: 40
      },
      'März 2019'
    )
    expect(plain(text).split('\n')).toEqual([
      'Von SAP anders angerechnet März 2019',
      'Mo, 11. Mär 2019: gestempelt 06:58-12:01, 12:31-19:24; nach 19:00 nicht gestrichen; Regeln 11,53 h, SAP 11,93 h, Unterschied +0,40 h',
      'Zusammen: +0,40 h'
    ])
  })
})
