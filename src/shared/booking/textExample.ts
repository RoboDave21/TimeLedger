import type { Category, Project, Settings } from '../types'
import { bookingText } from './text'

/**
 * An example of the SAP booking text for explanations in the UI (the category
 * option "add the project name", the template preview in Settings, the
 * placeholder on SAP Booking). Uses the real template, profile and
 * `bookingText`, so the example always matches what a booking would produce -
 * also when profile fields are still empty (then the example shows the gap,
 * e.g. ": Oktober 2026"; `missingProfileFields` explains it).
 */

export interface BookingTextExample {
  /** Period as it would appear in the text, e.g. "Oktober 2026". */
  periodLabel: string
  projectName: string
  /** Whether the category appends the project name. */
  appendProjectName: boolean
}

export function exampleBookingText(settings: Settings, example: BookingTextExample): string {
  const project: Project = {
    id: 'example',
    name: example.projectName,
    code: '',
    categoryId: 'example',
    status: 'active',
    pinned: false,
    createdAt: ''
  }
  const category: Category = {
    id: 'example',
    name: '',
    color: '',
    appendProjectNameToText: example.appendProjectName,
    sortIndex: 0
  }
  return bookingText(settings, example.periodLabel, project, category)
}
