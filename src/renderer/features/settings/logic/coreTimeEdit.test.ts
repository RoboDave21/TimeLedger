import { describe, expect, it } from 'vitest'
import { defaultCoreTime, defaultSettings } from '@shared/defaults'
import { addCoreWindow, nextCoreWindow, removeCoreWindow, setCoreWindow } from './coreTimeEdit'
import { checkTimeRules } from './timeRulesCheck'

const rules = () => defaultSettings('2026-11-14').timeRules
const h = (hh: number, mm = 0): number => hh * 60 + mm

describe('core time editing', () => {
  it('the defaults are valid: Mon-Thu two windows, Fri one, weekend none', () => {
    const core = defaultCoreTime()
    expect(core[0]).toEqual([
      { start: h(8, 30), end: h(11, 30) },
      { start: h(13, 30), end: h(16) }
    ])
    expect(core[4]).toEqual([{ start: h(8, 30), end: h(12) }])
    expect(core[5]).toEqual([])
    expect(checkTimeRules(rules())).toEqual([])
  })

  it('keeps the windows sorted after a change', () => {
    const next = setCoreWindow(defaultCoreTime(), 0, 1, { start: h(7), end: h(8) })
    expect(next[0].map((w) => w.start)).toEqual([h(7), h(8, 30)])
    expect(next[1]).toEqual(defaultCoreTime()[1])
  })

  it('adds a window after the last one, or 08:30-11:30 on an empty day', () => {
    expect(nextCoreWindow([])).toEqual({ start: h(8, 30), end: h(11, 30) })
    expect(nextCoreWindow(defaultCoreTime()[0])).toEqual({ start: h(17), end: h(18) })
    expect(nextCoreWindow([{ start: h(20), end: h(22, 30) }])).toBeNull()
    const three = addCoreWindow(defaultCoreTime(), 0)!
    expect(three[0]).toHaveLength(3)
    expect(addCoreWindow(three, 0)).toBeNull()
    expect(removeCoreWindow(three, 0, 2)[0]).toEqual(defaultCoreTime()[0])
  })

  it('refuses a window that ends before it starts, and overlapping windows', () => {
    const order = setCoreWindow(defaultCoreTime(), 4, 0, { end: h(8) })
    expect(checkTimeRules({ ...rules(), coreTimeByWeekday: order })).toEqual(['coreOrder'])
    const overlap = setCoreWindow(defaultCoreTime(), 0, 0, { end: h(14) })
    expect(checkTimeRules({ ...rules(), coreTimeByWeekday: overlap })).toEqual(['coreOverlap'])
  })
})
