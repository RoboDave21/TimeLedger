import type {
  BookingSettings,
  FlextimeSettings,
  Hc,
  PerWeekday,
  Profile,
  Settings,
  TimeRules,
  UiSettings,
  VacationSettings
} from '@shared/types'
import { commit } from '../history'
import { assertHc, sameJson } from './validate'

/**
 * Actions for settings.json. `updateSettings` is the general one; the helpers
 * below patch one section. A change that leaves the settings equal is a no-op.
 */

export function updateSettings(
  updater: (s: Settings) => Settings,
  label = 'Change settings'
): boolean {
  return commit(label, (data) => {
    const next = updater(data.settings)
    if (next === data.settings || sameJson(next, data.settings)) return data
    return { ...data, settings: next }
  })
}

export function updateProfile(patch: Partial<Profile>): boolean {
  return updateSettings((s) => ({ ...s, profile: { ...s.profile, ...patch } }), 'Edit profile')
}

export function updateUi(patch: Partial<UiSettings>): boolean {
  return updateSettings((s) => ({ ...s, ui: { ...s.ui, ...patch } }), 'Change display settings')
}

export function updateBookingSettings(patch: Partial<BookingSettings>): boolean {
  return updateSettings(
    (s) => ({ ...s, booking: { ...s.booking, ...patch } }),
    'Change booking settings'
  )
}

export function updateTimeRules(patch: Partial<TimeRules>): boolean {
  return updateSettings(
    (s) => ({ ...s, timeRules: { ...s.timeRules, ...patch } }),
    'Change time rules'
  )
}

export function updateFlextimeSettings(patch: Partial<FlextimeSettings>): boolean {
  if (patch.startBalanceHc !== undefined) assertHc(patch.startBalanceHc, 'Start balance', true)
  return updateSettings(
    (s) => ({ ...s, flextime: { ...s.flextime, ...patch } }),
    'Change flextime settings'
  )
}

export function updateVacationSettings(patch: Partial<VacationSettings>): boolean {
  if (patch.entitlementHcPerYear !== undefined)
    assertHc(patch.entitlementHcPerYear, 'Vacation entitlement')
  return updateSettings(
    (s) => ({ ...s, vacation: { ...s.vacation, ...patch } }),
    'Change vacation settings'
  )
}

/** Target hours per weekday, Monday first. */
export function setTargetHcByWeekday(targets: PerWeekday<Hc>): boolean {
  if (targets.length !== 7) throw new Error('Exactly 7 weekday targets are required.')
  targets.forEach((hc) => assertHc(hc, 'Target hours'))
  return updateSettings(
    (s) => ({ ...s, targetHcByWeekday: [...targets] as PerWeekday<Hc> }),
    'Change target hours'
  )
}
