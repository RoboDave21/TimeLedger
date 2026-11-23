/**
 * Projects are the things hours get booked to. In SAP terms each project has a
 * receiver: a PSP element (e.g. "AB123456.010") or a cost center (e.g. "1234").
 */

export interface Category {
  id: string
  name: string
  /** CSS color (hex) used for charts and row markers. */
  color: string
  /**
   * If true, the project name is appended to the SAP booking text
   * ("Doe: Oktober 2026 - Training"). Used for cost-center style items that
   * need an explanatory comment.
   */
  appendProjectNameToText: boolean
  sortIndex: number
}

export type ProjectStatus = 'active' | 'archived'

/**
 * A sub-position of a project's PSP element (only some projects have them,
 * e.g. execution projects "AF100001"). Hours are booked in SAP on the project
 * number + the ending ("AF100001" + ".3.00.07"); the full receiver is always
 * derived (`fullReceiver` in @shared/projects), never stored.
 */
export interface SubPosition {
  /** Stable id; allocations and booking records refer to it as `subPositionId`. */
  id: string
  /** Shown next to the project name ("Plant design"). */
  name: string
  /** Number ending after the project number, starting with a dot (".3.00.07"). */
  ending: string
}

export interface Project {
  id: string
  name: string
  /** SAP receiver: PSP element or cost center. May be empty while not yet assigned. */
  code: string
  categoryId: string
  /**
   * CSS colour (hex) the owner picked for this project. Omitted = the
   * category's colour (see projectColor in @shared/stats).
   */
  color?: string
  status: ProjectStatus
  /** Pinned projects are always offered first when adding rows. */
  pinned: boolean
  notes?: string
  /**
   * Sub-positions hours are booked on (in this order). Omitted or empty = the
   * project is booked on its own receiver, as before sub-positions existed.
   */
  subPositions?: SubPosition[]
  /** ISO timestamp. */
  createdAt: string
}

/** Stored as projects.json. */
export interface ProjectsDoc {
  categories: Category[]
  projects: Project[]
}
