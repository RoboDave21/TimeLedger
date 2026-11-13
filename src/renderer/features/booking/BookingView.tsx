import { Receipt } from 'lucide-react'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 5 builds the Booking screen. Replace this file. */
export function BookingView() {
  return (
    <EmptyState
      icon={Receipt}
      title="Booking"
      text="Prepare the SAP booking for a period, copy it in SAP format and mark it as entered."
    />
  )
}
