import { Settings } from 'lucide-react'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 6 builds the Settings screen. Replace this file. */
export function SettingsView() {
  return (
    <EmptyState
      icon={Settings}
      title="Settings"
      text="Your profile, weekly hours, time rules, balances, booking format, display and data folder."
    />
  )
}
