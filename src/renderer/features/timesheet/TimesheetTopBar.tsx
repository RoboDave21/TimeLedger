/** Timesheet control in the app's top bar: the Weekends switch (kept quiet; months are chosen in the year strip). */
import { updateUi, useSettings } from '@renderer/data'
import { TopBarActions } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Switch, Tooltip } from '@renderer/ui'

export function TimesheetTopBar() {
  const showWeekends = useSettings().ui.showWeekends
  const t = useT()
  return (
    <TopBarActions>
      <Tooltip content={t('timesheet.weekendsTip')}>
        <span>
          <Switch
            size="sm"
            checked={showWeekends}
            onChange={(on) => updateUi({ showWeekends: on })}
            label={t('timesheet.weekends')}
          />
        </span>
      </Tooltip>
    </TopBarActions>
  )
}
