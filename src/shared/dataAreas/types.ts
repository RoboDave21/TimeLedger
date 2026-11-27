/**
 * The three areas of "Settings › Data › Your data" (projects, times, SAP
 * bookings) and the file each one is exported to. See
 * docs/features/data-areas.md.
 */
import type {
  BookingRecord,
  Hc,
  IsoDate,
  ProjectsDoc,
  WeekAllocationsDoc,
  YearDays
} from '../types'

export type AreaKind = 'projects' | 'times' | 'bookings'

export const AREA_KINDS: readonly AreaKind[] = ['projects', 'times', 'bookings']

/**
 * What the "times" area holds: everything of the Timesheet (days with clock
 * times, absences, taken-over values, notes, day project hours with their
 * notes, Whole week hours) plus the projects those hours refer to, so the file
 * can be imported where they are missing.
 */
export interface TimesContent {
  days: Record<string, YearDays>
  weekAllocations: WeekAllocationsDoc
  projects: ProjectsDoc
}

/** What the "bookings" area holds: the booking records plus the projects they refer to. */
export interface BookingsContent {
  records: BookingRecord[]
  projects: ProjectsDoc
}

export interface AreaContents {
  projects: ProjectsDoc
  times: TimesContent
  bookings: BookingsContent
}

/**
 * The file of one area. The content sits under `content` (not `data` like the
 * full backup), so the backup import does not mistake an area file for a
 * backup that would replace everything.
 */
export interface AreaFileOf<K extends AreaKind> {
  app: 'TimeLedger'
  area: K
  /** TimeLedger version that wrote the file ("0.5.1"). */
  appVersion: string
  /** DATA_FORMAT_VERSION of the writer. */
  formatVersion: number
  /** ISO timestamp. */
  exportedAt: string
  content: AreaContents[K]
}

export type AreaFile = { [K in AreaKind]: AreaFileOf<K> }[AreaKind]

/** Why a file cannot be imported into an area (the UI translates the code). */
export type AreaFileError =
  'notTimeLedger' | 'fullBackup' | 'otherArea' | 'newerVersion' | 'damaged'

export type ParsedAreaFile =
  | { ok: true; file: AreaFile }
  | {
      ok: false
      error: AreaFileError
      /** The file's area for 'otherArea'. */
      area?: AreaKind
      /** For 'damaged' content: where the first problem is ("days › 2026 › 2026-02-31"). */
      place?: string
    }

/** New / updated / unchanged / removed items of one kind in an import. */
export interface ImportCounts {
  added: number
  updated: number
  unchanged: number
  /** Only with "delete everything in this area first". */
  removed: number
}

/** What removing projects takes along: their hours and the SAP bookings of them. */
export interface ProjectImpact {
  /** Project hours on days and Whole week. */
  hoursHc: Hc
  /** Booking records removed completely. */
  recordsRemoved: number
  /** Booking records that keep items of other projects. */
  recordsChanged: number
}

/**
 * A file project whose receiver several projects here share and whose name
 * matches none of them: the user chooses which one it is, or a new project.
 */
export interface AmbiguousProject {
  /** The project's id in the file. */
  fileId: string
  name: string
  code: string
  /** The projects here with that receiver, not taken by another file project. */
  candidates: { id: string; name: string }[]
  /** The user's choice: a candidate's id, or '' for a new project; missing = not chosen yet. */
  choice?: string
}

/** File project id -> project id here, or '' = a new project (the preview's choices). */
export type ProjectChoices = Record<string, string>

export interface ImportPreview {
  area: AreaKind
  replace: boolean
  /** File projects to choose for (shared receiver); an unchosen one blocks the import. */
  ambiguous: AmbiguousProject[]
  /** Projects of a projects file, or the projects a times / bookings file carries. */
  projects: ImportCounts
  categoriesAdded: number
  /** Projects area with replace: what the removed projects take along. */
  removedImpact?: ProjectImpact
  days?: ImportCounts
  weeks?: ImportCounts
  records?: ImportCounts
}

/** What a file holds, for the preview's first lines. */
export interface AreaFileSummary {
  projects: number
  categories: number
  days: number
  firstDate: IsoDate | null
  lastDate: IsoDate | null
  weeks: number
  records: number
}
