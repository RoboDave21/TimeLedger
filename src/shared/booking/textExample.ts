import type { Category, Project, Settings } from '../types'
import { bookingText } from './text'

/**
 * An example of the SAP booking text for explanations in the UI (the category
 * option "add the project name", the template preview in Settings). Uses the
 * real template and `bookingText`, so the example always matches what a
 * booking would produce. Empty profile names are replaced by sample names.
 */

export interface BookingTextExample {
  /** Period as it would appear in the text, e.g. "Oktober 2026". */
  periodLabel: string
  projectName: string
  /** Whether the category appends the project name. */
  appendProjectName: boolean
  /** Used while the profile has no last / first name yet ("Doe", "Jane"). */
  sampleLastName: string
  sampleFirstName: string
}

export function exampleBookingText(settings: Settings, example: BookingTextExample): string {
  const { profile } = settings
  const withNames: Settings = {
    ...settings,
    profile: {
      ...profile,
      lastName: profile.lastName.trim() || example.sampleLastName,
      firstName: profile.firstName.trim() || example.sampleFirstName
    }
  }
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
  return bookingText(withNames, example.periodLabel, project, category)
}
