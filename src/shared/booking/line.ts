import { fullReceiver } from '../projects/targets'
import type { BookingLine, Category, Hc, Project, Settings, SubPosition } from '../types'
import { bookingText } from './text'
import { projectName } from '../projects/names'

/**
 * One row of the SAP booking table for a project or one of its sub-positions:
 * name, the profile's sending cost center / activity type / personnel number,
 * the receiver (project code, + the sub-position's ending), the hours and the
 * booking text.
 */
export function bookingLine(
  settings: Settings,
  periodLabel: string,
  project: Project,
  category: Category | undefined,
  hc: Hc,
  sub?: SubPosition
): BookingLine {
  const { profile } = settings
  return {
    projectId: project.id,
    ...(sub ? { subPositionId: sub.id, subPositionName: sub.name } : {}),
    name: projectName(project),
    sendingCostCenter: profile.costCenter,
    activityType: profile.activityType,
    receiver: fullReceiver(project, sub),
    hc,
    unit: 'h',
    personnelNo: profile.personnelNo,
    text: bookingText(settings, periodLabel, project, category)
  }
}
