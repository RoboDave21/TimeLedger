import { hasMSpelling, isUnnamed, receiverMatchKey } from '../../projects'
import type { Project } from '../../types'
import type {
  ListDuplicate,
  ListNamed,
  ListNewProject,
  ListProject,
  ParsedProjectList,
  ProjectListPlan
} from './types'

/**
 * What importing the read lists would do, against the user's projects:
 * - a number seen before (in any of the files) creates nothing again; with
 *   another name, that name goes into the notes of the project the first
 *   line creates or names;
 * - a number the user already has (with or without a leading "M", by the
 *   project number for projects with sub-positions) leaves that project
 *   exactly as it is - unless it has no name yet (only its receiver, e.g.
 *   from the SAP bookings import): then it gets the list's name, nothing else;
 * - every other number becomes a new project.
 * Never the other way round (a receiver filled in by matching names): names
 * are not unique, a wrong match would book hours to the wrong receiver.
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
    named: [],
    existing: [],
    tidied: [],
    skipped: lists.flatMap((l) => l.skipped),
    duplicates: []
  }
  /** First line per number, and the project it creates or names (if it does). */
  const firstByKey = new Map<string, { item: ListProject; target?: NoteTarget }>()

  for (const item of lists.flatMap((l) => l.projects)) {
    plan.recognised++
    if (item.tidied) plan.tidied.push(item)
    const key = matchKey(item.code)
    const first = firstByKey.get(key)
    if (first) {
      plan.duplicates.push(duplicateOf(item, first.item, first.target))
      continue
    }
    const project = byKey.get(key)
    if (project && isUnnamed(project)) {
      const named: ListNamed = {
        item,
        projectId: project.id,
        projectCode: project.code,
        viaM: hasM(project.code) !== hasM(item.code),
        otherNames: []
      }
      plan.named.push(named)
      firstByKey.set(key, { item, target: named })
    } else if (project) {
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
      firstByKey.set(key, { item, target: created })
    }
  }
  return plan
}

/** The project the first line of a number creates or names: other names go into its notes. */
type NoteTarget = ListNewProject | ListNamed

function duplicateOf(item: ListProject, first: ListProject, target?: NoteTarget): ListDuplicate {
  const sameName = nameKey(item.name) === nameKey(first.name)
  if (target && !sameName && !target.otherNames.some((n) => nameKey(n) === nameKey(item.name)))
    target.otherNames.push(item.name)
  return {
    item,
    first: { file: first.file, line: first.line, name: first.name },
    sameName,
    firstExists: !target
  }
}

/**
 * The number a receiver stands for: spaces removed, upper case, and an "M"
 * in front of AG / AF / EN dropped (old projects got an "M" at a changeover:
 * "MAG123456.010" is the same offer as "AG123456.010").
 */
export function matchKey(code: string): string {
  // One rule with the merge of AG / MAG projects (@shared/projects mergePairs.ts).
  return receiverMatchKey(code)
}

function hasM(code: string): boolean {
  return hasMSpelling(code)
}

/** A name for comparing: case and spaces ignored, a trailing "- Kopie" / "- Copy" dropped. */
function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s*-\s*(kopie|copy)(\s*\(\d+\))?\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}
