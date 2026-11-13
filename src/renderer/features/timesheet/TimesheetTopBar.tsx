/** Timesheet control in the app's top bar: the Weekends switch (kept quiet; months are chosen in the year strip). */
import { updateUi, useSettings } from '@renderer/data'
import { TopBarActions } from '@renderer/common'
import { Switch, Tooltip } from '@renderer/ui'

export function TimesheetTopBar() {
  const showWeekends = useSettings().ui.showWeekends
  return (
    <TopBarActions>
      <Tooltip content="Show Saturday and Sunday columns even without data">
        <span>
          <Switch
            size="sm"
            checked={showWeekends}
            onChange={(on) => updateUi({ showWeekends: on })}
            label="Weekends"
          />
        </span>
      </Tooltip>
    </TopBarActions>
  )
}
