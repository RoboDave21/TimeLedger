import type { BookingLine, Category, Hc, Project, Settings } from '../types'
import { bookingText } from './text'

/**
 * One row of the SAP booking table for a project: name, the profile's
 * sending cost center / activity type / personnel number, the project code as
 * receiver, the hours and the booking text.
 */
export function bookingLine(
  settings: Settings,
  periodLabel: string,
  project: Project,
  category: Category | undefined,
  hc: Hc
): BookingLine {
  const { profile } = settings
  return {
    projectId: project.id,
    name: project.name,
    sendingCostCenter: profile.costCenter,
    activityType: profile.activityType,
    receiver: project.code.trim(),
    hc,
    unit: 'h',
    personnelNo: profile.personnelNo,
    text: bookingText(settings, periodLabel, project, category)
  }
}
