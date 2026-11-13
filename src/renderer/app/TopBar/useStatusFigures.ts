import { useMemo } from 'react'
import { yearOf } from '@shared/calendar'
import type { Hc } from '@shared/types'
import { useFlextimeBalance, useSettings, useToday, useVacationSummary } from '@renderer/data'

export interface StatusFigures {
  /** Flextime balance at the end of today. */
  flextimeHc: Hc
  /** Vacation left in the current year (after taken and planned). */
  vacationRemainingHc: Hc
  /** Hours of one vacation day = the Monday target (0 if Monday has no target). */
  vacationDayHc: Hc
}

/** The always-visible numbers of the top bar, from the data hooks. */
export function useStatusFigures(): StatusFigures {
  const today = useToday()
  const settings = useSettings()
  const flextimeHc = useFlextimeBalance()
  const vacation = useVacationSummary(yearOf(today))
  return useMemo(
    () => ({
      flextimeHc,
      vacationRemainingHc: vacation.remainingHc,
      vacationDayHc: settings.targetHcByWeekday[0]
    }),
    [flextimeHc, vacation.remainingHc, settings.targetHcByWeekday]
  )
}
