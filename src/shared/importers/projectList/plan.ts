import type { Project } from '../../types'
import type {
  ListDuplicate,
  ListNewProject,
  ListProject,
  ParsedProjectList,
  ProjectListPlan
} from './types'

/**
 * What importing the read lists would do, against the user's projects:
 * - a number seen before (in any of the files) creates nothing again; with
 *   another name, that name goes into the first one's notes;
 * - a number the user already has (with or without a leading "M", by the
 *   project number for projects with sub-positions) leaves that project
 *   exactly as it is;
 * - every other number becomes a new project.
 * Linear in the number of lines and projects (about 1000 each).
 */
export function planProjectListImport(
  lists: readonly ParsedProjectList[],
  projects: readonly Project[]
): ProjectListPlan {
  const byKey = new Map<string, Project>()
  for (const p of projects) {
    const key = matchKey(p.code)
    if (key !== '' && !byKey.has(key)) byKey.set(key, p)
  }

  const plan: ProjectListPlan = {
    files: lists.map((l) => ({ file: l.file, recognised: l.projects.length })),
    recognised: 0,
    newProjects: [],
    existing: [],
    tidied: [],
    skipped: lists.flatMap((l) => l.skipped),
    duplicates: []
  }
  /** First line per number, and the new project it created (if it did). */
  const firstByKey = new Map<string, { item: ListProject; created?: ListNewProject }>()

  for (const item of lists.flatMap((l) => l.projects)) {
    plan.recognised++
    if (item.tidied) plan.tidied.push(item)
    const key = matchKey(item.code)
    const first = firstByKey.get(key)
    if (first) {
      plan.duplicates.push(duplicateOf(item, first.item, first.created))
      continue
    }
    const project = byKey.get(key)
    if (project) {
      plan.existing.push({
        item,
        projectId: project.id,
        projectName: project.name,
        projectCode: project.code,
        viaM: hasM(project.code) !== hasM(item.code)
      })
      firstByKey.set(key, { item })
    } else {
      const created: ListNewProject = { item, otherNames: [] }
      plan.newProjects.push(created)
      firstByKey.set(key, { item, created })
    }
  }
  return plan
}

function duplicateOf(
  item: ListProject,
  first: ListProject,
  created?: ListNewProject
): ListDuplicate {
  const sameName = nameKey(item.name) === nameKey(first.name)
  if (created && !sameName && !created.otherNames.some((n) => nameKey(n) === nameKey(item.name)))
    created.otherNames.push(item.name)
  return {
    item,
    first: { file: first.file, line: first.line, name: first.name },
    sameName,
    firstExists: !created
  }
}

/**
 * The number a receiver stands for: spaces removed, upper case, and an "M"
 * in front of AG / AF dropped (old projects got an "M" at a changeover:
 * "MAG123456.010" is the same offer as "AG123456.010").
 */
export function matchKey(code: string): string {
  return code
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/^M(?=A[GF])/, '')
}

function hasM(code: string): boolean {
  return /^M(?=A[GF])/i.test(code.trim())
}

/** A name for comparing: case and spaces ignored, a trailing "- Kopie" / "- Copy" dropped. */
function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s*-\s*(kopie|copy)(\s*\(\d+\))?\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}
