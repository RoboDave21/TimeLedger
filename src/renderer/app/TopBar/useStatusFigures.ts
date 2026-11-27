import { useMemo } from 'react'
import type { Hc } from '@shared/types'
import { useFlextimeBalance, useVacationSummary } from '@renderer/data'

export interface StatusFigures {
  /** Flextime balance at the end of today. */
  flextimeHc: Hc
  /** Vacation left in the current vacation year in hours (after taken and planned). */
  vacationRemainingHc: Hc
}

/** The always-visible numbers of the top bar, from the data hooks. */
export function useStatusFigures(): StatusFigures {
  const flextimeHc = useFlextimeBalance()
  const vacation = useVacationSummary()
  return useMemo(
    () => ({ flextimeHc, vacationRemainingHc: vacation.remainingHc }),
    [flextimeHc, vacation.remainingHc]
  )
}
