/**
 * Figures that span all loaded weeks, computed once per change instead of per
 * card: the flextime balance at the end of each week (one flextimeSeries over
 * the whole window) and whether any loaded weekend holds data (the list then
 * reserves room for narrow weekend columns so the days still line up).
 */
import { useMemo } from 'react'
import { isWeekend } from '@shared/calendar'
import { entriesInRange, flextimeSeries } from '@shared/rules'
import type { Hc, IsoDate } from '@shared/types'
import { useAppStore, useToday } from '@renderer/data'
import { weekEndBalances } from '../logic/weekSummary'
import { windowEnd, type WeekWindow } from '../logic/weekWindow'

export interface WindowFigures {
  /** Monday -> flextime balance at the end of that week. */
  balances: Map<IsoDate, Hc>
  anyWeekendData: boolean
}

export function useWindowFigures(win: WeekWindow): WindowFigures {
  const data = useAppStore((s) => s.data)
  const today = useToday()
  const { days, settings, holidays, adjustments } = data
  const to = windowEnd(win)
  return useMemo(() => {
    const range = { from: win.first, to }
    return {
      balances: weekEndBalances(flextimeSeries(data, range, today)),
      anyWeekendData: entriesInRange(data, win.first, to).some((e) => isWeekend(e.date))
    }
    // Only the parts of AppData the calculation reads.
  }, [days, settings, holidays, adjustments, win.first, to, today])
}
