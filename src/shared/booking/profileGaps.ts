import type { Profile, Settings } from '../types'

/**
 * Profile fields that end up in the SAP booking but are still empty: the names
 * the booking text template uses ({lastName}, {firstName}) and the profile
 * values of the columns "Copy for SAP" includes (personnel number, sending cost
 * center, activity type). In the order of the profile form. Only a hint for
 * the UI - booking stays possible.
 */
export function missingProfileFields(settings: Settings): (keyof Profile)[] {
  const { profile, booking } = settings
  const template = booking.textTemplate
  const columns = new Set(booking.copyColumns)
  const used: Record<keyof Profile, boolean> = {
    firstName: template.includes('{firstName}'),
    lastName: template.includes('{lastName}'),
    personnelNo: columns.has('personnelNo'),
    costCenter: columns.has('sendingCostCenter'),
    activityType: columns.has('activityType')
  }
  const order: (keyof Profile)[] = [
    'firstName',
    'lastName',
    'personnelNo',
    'costCenter',
    'activityType'
  ]
  return order.filter((field) => used[field] && profile[field].trim() === '')
}
