/** Timesheet controls in the app's top bar: week navigation, Today, jump to a date, weekends. */
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { IsoDate } from '@shared/types'
import { updateUi, useSettings } from '@renderer/data'
import { TopBarActions } from '@renderer/common'
import { Button, DateInput, IconButton, Switch, Tooltip } from '@renderer/ui'
import styles from './TimesheetView.module.css'

const MIN_DATE = '2000-01-01'
const MAX_DATE = '2099-12-31'

export interface TimesheetTopBarProps {
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onJump: (date: IsoDate) => void
}

export function TimesheetTopBar({ onPrev, onNext, onToday, onJump }: TimesheetTopBarProps) {
  const showWeekends = useSettings().ui.showWeekends
  const [jumpDate, setJumpDate] = useState<IsoDate | null>(null)
  const toggleWeekends = (on: boolean): void => {
    updateUi({ showWeekends: on })
  }
  return (
    <TopBarActions>
      <div className={styles.topBar}>
        <IconButton icon={ChevronUp} size="sm" label="Previous week" onClick={onPrev} />
        <IconButton icon={ChevronDown} size="sm" label="Next week" onClick={onNext} />
        <Button size="sm" onClick={onToday}>
          Today
        </Button>
        <DateInput
          size="sm"
          value={jumpDate}
          onChange={(d) => {
            setJumpDate(d)
            // While the year is being typed the field reports years like 0002; wait for a real one.
            if (d && d >= MIN_DATE && d <= MAX_DATE) onJump(d)
          }}
          min={MIN_DATE}
          max={MAX_DATE}
          aria-label="Go to date"
          title="Go to the week of a date"
          className={styles.jump}
        />
        {/* Narrow windows get the switch without its text (CSS shows one of the two). */}
        <span className={styles.wide}>
          <Switch size="sm" checked={showWeekends} onChange={toggleWeekends} label="Weekends" />
        </span>
        <Tooltip content="Weekends">
          <span className={styles.narrow}>
            <Switch
              size="sm"
              checked={showWeekends}
              onChange={toggleWeekends}
              aria-label="Weekends"
            />
          </span>
        </Tooltip>
      </div>
    </TopBarActions>
  )
}
