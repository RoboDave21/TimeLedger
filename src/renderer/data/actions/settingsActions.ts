import { MAX_PAYOUT_HC, isPayoutMonth, isValidYearStart, withPayoutSkip } from '@shared/rules'
import type {
  BookingSettings,
  FlextimePayout,
  FlextimeSettings,
  Hc,
  PerWeekday,
  Profile,
  Settings,
  TimeRules,
  UiSettings,
  VacationSettings
} from '@shared/types'
import { commit, type UndoLabel } from '../history'
import { assertHc, sameJson } from './validate'

/**
 * Actions for settings.json. `updateSettings` is the general one; the helpers
 * below patch one section. A change that leaves the settings equal is a no-op.
 */

export function updateSettings(
  updater: (s: Settings) => Settings,
  label: UndoLabel = 'changeSettings'
): boolean {
  return commit(label, (data) => {
    const next = updater(data.settings)
    if (next === data.settings || sameJson(next, data.settings)) return data
    return { ...data, settings: next }
  })
}

export function updateProfile(patch: Partial<Profile>): boolean {
  return updateSettings((s) => ({ ...s, profile: { ...s.profile, ...patch } }), 'editProfile')
}

export function updateUi(patch: Partial<UiSettings>): boolean {
  return updateSettings((s) => ({ ...s, ui: { ...s.ui, ...patch } }), 'changeDisplay')
}

export function updateBookingSettings(patch: Partial<BookingSettings>): boolean {
  return updateSettings((s) => ({ ...s, booking: { ...s.booking, ...patch } }), 'changeBooking')
}

export function updateTimeRules(patch: Partial<TimeRules>): boolean {
  return updateSettings(
    (s) => ({ ...s, timeRules: { ...s.timeRules, ...patch } }),
    'changeTimeRules'
  )
}

export function updateFlextimeSettings(patch: Partial<FlextimeSettings>): boolean {
  if (patch.startBalanceHc !== undefined) assertHc(patch.startBalanceHc, 'Start balance', true)
  return updateSettings((s) => ({ ...s, flextime: { ...s.flextime, ...patch } }), 'changeFlextime')
}

/**
 * Replaces the monthly payout rows (sorted by month). Each row needs a month
 * ("YYYY-MM"), hours from 0 to 200, and its own month.
 */
export function setFlextimePayouts(payouts: FlextimePayout[]): boolean {
  const months = new Set<string>()
  for (const p of payouts) {
    if (!isPayoutMonth(p.fromMonth)) throw new Error(`Invalid month: ${p.fromMonth}`)
    assertHc(p.hcPerMonth, 'Monthly payout')
    if (p.hcPerMonth > MAX_PAYOUT_HC) throw new Error(`Monthly payout too large: ${p.hcPerMonth}`)
    if (months.has(p.fromMonth)) throw new Error(`Two payout rows for ${p.fromMonth}`)
    months.add(p.fromMonth)
  }
  const sorted = payouts
    .map((p) => ({ fromMonth: p.fromMonth, hcPerMonth: p.hcPerMonth }))
    .sort((a, b) => (a.fromMonth < b.fromMonth ? -1 : 1))
  return updateFlextimeSettings({ payouts: sorted })
}

/**
 * Marks one month ("YYYY-MM") as not paid out (`skipped`: nothing is taken off
 * at its end) or as paid out again. One undo step.
 */
export function setPayoutSkipped(
  month: string,
  skipped: boolean,
  label: UndoLabel = skipped ? 'skipPayout' : 'unskipPayout'
): boolean {
  if (!isPayoutMonth(month)) throw new Error(`Invalid month: ${month}`)
  return updateSettings(
    (s) => ({
      ...s,
      flextime: {
        ...s.flextime,
        payoutSkips: withPayoutSkip(s.flextime.payoutSkips, month, skipped)
      }
    }),
    label
  )
}

export function updateVacationSettings(patch: Partial<VacationSettings>): boolean {
  if (patch.entitlementHcPerYear !== undefined)
    assertHc(patch.entitlementHcPerYear, 'Vacation entitlement')
  if (patch.yearStart !== undefined && !isValidYearStart(patch.yearStart))
    throw new Error(`Invalid vacation year start: ${JSON.stringify(patch.yearStart)}`)
  return updateSettings((s) => ({ ...s, vacation: { ...s.vacation, ...patch } }), 'changeVacation')
}

/** Target hours per weekday, Monday first. */
export function setTargetHcByWeekday(targets: PerWeekday<Hc>): boolean {
  if (targets.length !== 7) throw new Error('Exactly 7 weekday targets are required.')
  targets.forEach((hc) => assertHc(hc, 'Target hours'))
  return updateSettings(
    (s) => ({ ...s, targetHcByWeekday: [...targets] as PerWeekday<Hc> }),
    'changeTargets'
  )
}
