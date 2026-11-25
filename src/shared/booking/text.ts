import type { Category, Project, Settings } from '../types'

/** Builds the SAP "text" column from the template in settings.booking. */

/** Placeholders the booking text template knows. */
export const TEMPLATE_PLACEHOLDERS = ['lastName', 'firstName', 'period'] as const

/** Placeholders in a template that are not known, e.g. ["{unknown}"], each once. */
export function unknownPlaceholders(template: string): string[] {
  const known = new Set<string>(TEMPLATE_PLACEHOLDERS)
  const found = template.match(/\{[^{}]*\}/g) ?? []
  return [...new Set(found.filter((p) => !known.has(p.slice(1, -1))))]
}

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
  let text = settings.booking.textTemplate.replace(
    /\{(lastName|firstName|period)\}/g,
    (_, key: string) => values[key] ?? ''
  )
  // A project with only its number has no name to add.
  if (category?.appendProjectNameToText && project.name.trim() !== '')
    text += ` - ${oneLine(project.name)}`
  return text
}
