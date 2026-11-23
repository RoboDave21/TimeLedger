/**
 * Which Settings section is shown. Kept in a small store so the choice
 * survives switching screens during a session (not saved to disk).
 */
import { create } from 'zustand'

export const SETTINGS_SECTIONS = [
  'profile',
  'workingTime',
  'timeRules',
  'flextime',
  'vacation',
  'holidays',
  'booking',
  'subPositions',
  'appearance',
  'data',
  'updates'
] as const

export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]

export const useSettingsUi = create<{ section: SettingsSectionId }>()(() => ({
  section: 'profile'
}))

export function showSection(section: SettingsSectionId): void {
  useSettingsUi.setState({ section })
}
