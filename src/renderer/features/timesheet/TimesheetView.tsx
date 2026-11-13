import { CalendarDays } from 'lucide-react'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 4 builds the Timesheet screen. Replace this file. */
export function TimesheetView() {
  return (
    <EmptyState
      icon={CalendarDays}
      title="Timesheet"
      text="Your week at a glance: clock times, worked hours and the hours per project for each day."
    />
  )
}
