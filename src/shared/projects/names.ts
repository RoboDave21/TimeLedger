/**
 * A project needs a name **or** a receiver (code), not both: the SAP
 * bookings import creates projects with only their number, to be named
 * later. Wherever a name is shown, sorted or searched, a project without one
 * stands for itself by its receiver (`projectName`); the screens show it
 * muted so it is visibly "still to be named" (`isUnnamed`).
 * Doc: docs/features/projects.md ("Projects without a name").
 */

interface Named {
  name: string
  code: string
}

/** The name to show: the name, else the receiver. */
export function projectName(project: Named): string {
  return project.name.trim() || project.code.trim()
}

/** True for a project that has only its receiver (no name yet). */
export function isUnnamed(project: Named): boolean {
  return project.name.trim() === ''
}

/** True when the project has neither a name nor a receiver (not allowed). */
export function lacksNameAndCode(project: Named): boolean {
  return project.name.trim() === '' && project.code.trim() === ''
}
