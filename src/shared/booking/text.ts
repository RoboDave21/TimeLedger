import type { Category, Project, Settings } from '../types'

/** Builds the SAP "text" column from the template in settings.booking. */

function oneLine(text: string): string {
  return text.replace(/\s*[\r\n]+\s*/g, ' ').trim()
}

export function bookingText(
  settings: Settings,
  periodLabel: string,
  project: Project,
  category: Category | undefined
): string {
  const { firstName, lastName } = settings.profile
  const values: Record<string, string> = {
    lastName: oneLine(lastName),
    firstName: oneLine(firstName),
    period: periodLabel
  }
  let text = settings.booking.textTemplate.replace(/\{(lastName|firstName|period)\}/g, (_, key: string) => values[key] ?? '')
  if (category?.appendProjectNameToText) text += ` - ${oneLine(project.name)}`
  return text
}
