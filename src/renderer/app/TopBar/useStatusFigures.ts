import { useMemo } from 'react'
import { addDays, yearOf } from '@shared/calendar'
import type { Hc, IsoDate } from '@shared/types'
import {
  useFlextimeBalance,
  useRangeComputed,
  useSettings,
  useToday,
  useVacationSummary
} from '@renderer/data'

/** How many days back (including today) the "To assign" chip looks. */
export const TO_ASSIGN_WINDOW_DAYS = 60

export interface StatusFigures {
  /** Flextime balance at the end of today. */
  flextimeHc: Hc
  /** Vacation left in the current year (after taken and planned). */
  vacationRemainingHc: Hc
  /** Hours of one vacation day = the Monday target (0 if Monday has no target). */
  vacationDayHc: Hc
  /** Sum of unassigned hours over the window. */
  toAssignHc: Hc
  /** Oldest day in the window that still has unassigned hours. */
  oldestUnassigned?: IsoDate
}

/** The three always-visible numbers of the top bar, from the data hooks. */
export function useStatusFigures(): StatusFigures {
  const today = useToday()
  const settings = useSettings()
  const flextimeHc = useFlextimeBalance()
  const vacation = useVacationSummary(yearOf(today))
  const range = useMemo(
    () => ({ from: addDays(today, -(TO_ASSIGN_WINDOW_DAYS - 1)), to: today }),
    [today]
  )
  const days = useRangeComputed(range)
  return useMemo(() => {
    let toAssignHc = 0
    let oldestUnassigned: IsoDate | undefined
    for (const d of days) {
      if (d.unassignedHc <= 0) continue
      toAssignHc += d.unassignedHc
      if (!oldestUnassigned || d.date < oldestUnassigned) oldestUnassigned = d.date
    }
    return {
      flextimeHc,
      vacationRemainingHc: vacation.remainingHc,
      vacationDayHc: settings.targetHcByWeekday[0],
      toAssignHc,
      oldestUnassigned
    }
  }, [days, flextimeHc, vacation.remainingHc, settings.targetHcByWeekday])
}
