/**
 * The project dialog's state for the hours on the project itself when an edit
 * gives it its first sub-positions: how many there are, whether the dialog
 * asks, the choice, and what saving does with it (BareHoursChoice).
 */
import { useMemo, useState } from 'react'
import { bareHoursOf, hasSubPositions, type BareHours } from '@shared/projects'
import type { Project, SubPosition } from '@shared/types'
import { getData, useBookedIndex } from '@renderer/data'
import { KEEP_BARE, validBareChoice } from './BareHoursChoice'

export interface BareHoursState {
  /** Hours on the project itself (null for a new project or one that had sub-positions). */
  bare: BareHours | null
  /** The dialog asks where they go. */
  asks: boolean
  choice: string
  setChoice: (value: string) => void
  /** On save: 'missing' when the dialog asks and nothing is chosen, else the sub-position id or null (keep). */
  moveTo: () => string | null | 'missing'
}

export function useBareHours(
  project: Project | undefined,
  showSubs: boolean,
  subs: SubPosition[]
): BareHoursState {
  const booked = useBookedIndex()
  const bare = useMemo(
    () =>
      project && !hasSubPositions(project) ? bareHoursOf(getData(), project.id, booked) : null,
    [project, booked]
  )
  const [choice, setChoice] = useState('')
  const asks = showSubs && subs.length > 0 && bare !== null && bare.hc > 0
  const moveTo = (): string | null | 'missing' => {
    if (!asks) return null
    const valid = validBareChoice(choice, subs)
    if (valid === '') return 'missing'
    return valid === KEEP_BARE ? null : valid
  }
  return { bare, asks, choice: validBareChoice(choice, subs), setChoice, moveTo }
}
