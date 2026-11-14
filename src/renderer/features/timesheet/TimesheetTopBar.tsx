/**
 * Timesheet controls in the app's top bar: the quiet "Back to ..." link after a
 * link from another screen, and the Weekends switch (kept quiet; months are
 * chosen in the year strip).
 */
import { updateUi, useSettings } from '@renderer/data'
import { TopBarActions } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Switch, Tooltip } from '@renderer/ui'
import { BackLink } from './BackLink'

export function TimesheetTopBar() {
  const showWeekends = useSettings().ui.showWeekends
  const t = useT()
  return (
    <TopBarActions>
      <BackLink />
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
