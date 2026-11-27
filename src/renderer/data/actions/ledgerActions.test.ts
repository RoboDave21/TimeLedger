import { beforeEach, describe, expect, it } from 'vitest'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import {
  addAdjustment,
  addBookingRecord,
  removeAdjustment,
  removeBookingRecord,
  updateAdjustment
} from './ledgerActions'
import { setTargetHcByWeekday, updateProfile, updateSettings, updateUi } from './settingsActions'

describe('ledger actions', () => {
  beforeEach(() => {
    setupStore()
  })

  it('manages adjustments', () => {
    const id = addAdjustment('flextime', { date: '2026-06-30', hc: -500, note: 'Payout' })
    updateAdjustment('flextime', id, { hc: -600 })
    expect(getData().adjustments.flextime).toEqual([
      { id, date: '2026-06-30', hc: -600, note: 'Payout' }
    ])
    expect(() => addAdjustment('vacation', { date: '2026-06-30', hc: 1.5, note: '' })).toThrow()
    removeAdjustment('flextime', id)
    expect(getData().adjustments.flextime).toEqual([])
  })

  it('adds and removes booking records', () => {
    const record = {
      id: 'bkg-1',
      createdAt: '2026-11-01T10:00:00',
      from: '2026-10-01',
      to: '2026-10-31',
      periodLabel: 'Oktober 2026',
      lines: [],
      items: []
    }
    expect(addBookingRecord(record)).toBe(true)
    expect(addBookingRecord(record)).toBe(false)
    expect(removeBookingRecord('bkg-1')).toBe(true)
    expect(getData().bookings.records).toEqual([])
  })
})

describe('settings actions', () => {
  beforeEach(() => {
    setupStore()
  })

  it('patches sections and skips equal settings', () => {
    const before = getData().settings
    expect(updateProfile({ firstName: 'Jane' })).toBe(false) // already Jane
    expect(getData().settings).toBe(before)
    updateUi({ theme: 'dark' })
    expect(getData().settings.ui.theme).toBe('dark')
    expect(getData().settings.profile).toBe(before.profile)
    expect(updateSettings((s) => ({ ...s }))).toBe(false)
  })

  it('validates weekday targets', () => {
    setTargetHcByWeekday([800, 800, 800, 800, 800, 0, 0])
    expect(getData().settings.targetHcByWeekday).toEqual([800, 800, 800, 800, 800, 0, 0])
    expect(() => setTargetHcByWeekday([800, 800, 800, 800, 800.5, 0, 0])).toThrow()
  })
})
