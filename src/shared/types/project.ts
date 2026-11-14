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
  /** ISO timestamp. */
  createdAt: string
}

/** Stored as projects.json. */
export interface ProjectsDoc {
  categories: Category[]
  projects: Project[]
}
