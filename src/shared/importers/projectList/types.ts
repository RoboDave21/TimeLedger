/**
 * Types of the project list import: text files with one offer ("AG...") or
 * execution ("AF...") project per line. See docs/features/project-list-import.md.
 */

/** Offer projects ("AG123456.010") or execution projects ("AF123456"). */
export type ListKind = 'offer' | 'execution'

/** One recognised project line. */
export interface ListProject {
  kind: ListKind
  /** The receiver as SAP writes it: "AG123456.010" / "AF123456" (an "M" in front kept). */
  code: string
  /** The rest of the line, spaces tidied. */
  name: string
  /** File the line is in ('' = pasted text). */
  file: string
  /** Line number in that file, from 1. */
  line: number
  /** The line as written (without surrounding spaces). */
  text: string
  /** Read correctly despite small typos (a space instead of "_", double spaces). */
  tidied: boolean
}

/**
 * Why a line was skipped: the number has placeholders ("0xx", "XXX"), is too
 * short or too long, the line has no name, or it does not start with an AG / AF
 * number at all.
 */
export type ListSkipReason = 'placeholder' | 'incomplete' | 'tooLong' | 'noName' | 'unrecognised'

export interface ListSkippedLine {
  file: string
  line: number
  text: string
  reason: ListSkipReason
}

/** One file (or the pasted text) after reading. */
export interface ParsedProjectList {
  file: string
  /** Where it was read (desktop app only): keeps lists of the same name from different folders apart. */
  path?: string
  projects: ListProject[]
  skipped: ListSkippedLine[]
}

/** Where a number appeared first. */
export interface ListPlace {
  file: string
  line: number
  name: string
}

/**
 * A line whose number appeared before (in this or another file). It creates
 * nothing; with another name, that name goes into the notes of the project
 * the first line creates or names.
 */
export interface ListDuplicate {
  item: ListProject
  first: ListPlace
  /** Same name (case, spaces and a trailing "- Kopie" / "- Copy" ignored). */
  sameName: boolean
  /** The first line matched a project the user already has with a name (which stays as it is). */
  firstExists: boolean
}

/** A project that will be created. */
export interface ListNewProject {
  item: ListProject
  /** Other names the same number has in the list (go into the notes). */
  otherNames: string[]
}

/**
 * A list line that matched a project the user already has without a name
 * (only its receiver): it gets the list's name, nothing else changes.
 */
export interface ListNamed {
  item: ListProject
  projectId: string
  projectCode: string
  /** Found only with or without a leading "M" ("MAG..." = "AG..."). */
  viaM: boolean
  /** Other names the same number has in the list (go into the notes). */
  otherNames: string[]
}

/** A list line that matched a project the user already has with a name (which stays exactly as it is). */
export interface ListExisting {
  item: ListProject
  projectId: string
  projectName: string
  projectCode: string
  /** Found only with or without a leading "M" ("MAG..." = "AG..."). */
  viaM: boolean
}

export interface ProjectListPlan {
  /** Recognised lines per file, in the order the files were read. */
  files: { file: string; recognised: number }[]
  /** All recognised lines, duplicates included. */
  recognised: number
  newProjects: ListNewProject[]
  /** Projects the user has without a name: they get the list's name. */
  named: ListNamed[]
  existing: ListExisting[]
  /** Recognised lines read despite small typos. */
  tidied: ListProject[]
  skipped: ListSkippedLine[]
  duplicates: ListDuplicate[]
}
