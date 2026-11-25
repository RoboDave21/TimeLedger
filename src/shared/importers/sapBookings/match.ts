import { allDefaultTemplates, kindForReceiver } from '../../projects/subPositionKinds'
import type { AppData, IsoDate, SubPositionSettings } from '../../types'
import {
  lastHoursByProject,
  newestSpelling,
  projectsByKey,
  PROJECT_MARK,
  receiverKey
} from './receivers'
import type { SapProjectChanges, SapTarget, SapUnknownChoice, SapUnknownProject } from './types'

/**
 * Which project (and sub-position) each SAP receiver belongs to:
 * - a receiver of a kind with sub-positions ("AF100100.3.00.07", kinds from
 *   Settings > Sub-positions) by its project number (with or without a leading "M") and
 *   the sub-position by its ending; a missing sub-position is created (named
 *   like the kind's default with that ending, else any kind's, else the ending);
 * - any other receiver (offer, cost center) by the whole code, with or
 *   without a leading "M";
 * - the spelling of the newest file wins: a project stored as "MAG..." gets
 *   "AG..." when SAP writes it so now (and vice versa) - unless it has hours
 *   after that file's period, which were booked with its current spelling;
 * - an archived project becomes active;
 * - unknown receivers become new projects - with only their number unless the
 *   user types a name - or are skipped (the user's choice).
 */

export interface SapReceiverSeen {
  /** `lineKey` of the line(s). */
  key: string
  code: string
  /** Last day of the file's period ('' = not chosen yet: counts as oldest). */
  periodEnd: IsoDate | ''
}

export interface SapMatching {
  /** Per receiver key. Skipped unknown receivers have none. */
  targets: Map<string, SapTarget>
  unknown: SapUnknownProject[]
  changes: SapProjectChanges
}

interface Split {
  /** The project number ("AF100100") or the whole code. */
  number: string
  /** ".3.00.07" for a sub-position, else ''. */
  ending: string
}

function split(code: string, settings: SubPositionSettings): Split {
  const dot = code.indexOf('.')
  if (dot < 0 || !kindForReceiver(code, settings)) return { number: code, ending: '' }
  return { number: code.slice(0, dot), ending: code.slice(dot) }
}

export function matchReceivers(
  data: AppData,
  seen: readonly SapReceiverSeen[],
  choices: Readonly<Record<string, SapUnknownChoice>>
): SapMatching {
  const settings = data.settings.subPositions
  const anyKind = allDefaultTemplates(settings)
  const byKey = projectsByKey(data.projects.projects)
  const newest = newestSpelling(seen)
  const lastHours = lastHoursByProject(data)
  /** Name of a new sub-position: the receiver kind's default with that ending, else any kind's. */
  const defaultName = (ending: string, receiver: string) =>
    (kindForReceiver(receiver, settings)?.defaults ?? []).find((d) => d.ending === ending)?.name ??
    anyKind.find((d) => d.ending === ending)?.name ??
    ending

  const targets = new Map<string, SapTarget>()
  const unknown = new Map<string, SapUnknownProject>()
  const changes: SapProjectChanges = {
    newProjects: [],
    newSubPositions: [],
    codeChanges: [],
    activations: []
  }
  /** Per project: the receiver spelling and period end that decide its code. */
  const spellingOf = new Map<string, { number: string; periodEnd: string }>()

  for (const [key, { code, periodEnd }] of newest) {
    const mark = key.indexOf(PROJECT_MARK)
    const parts = mark < 0 ? split(code, settings) : { number: code, ending: '' }
    let project =
      mark < 0
        ? byKey.get(receiverKey(parts.number))
        : data.projects.projects.find((p) => p.id === key.slice(mark + 1))
    let ending = parts.ending
    if (!project && ending !== '') {
      // An old project that still holds the full receiver: booked on itself.
      project = byKey.get(key)
      if (project) ending = ''
    }
    if (!project) {
      addUnknown(unknown, key, code, parts, choices, defaultName)
      continue
    }
    const sub = ending ? project.subPositions?.find((s) => s.ending === ending) : undefined
    const target: SapTarget = {
      key,
      receiver: code,
      projectId: project.id,
      projectKey: receiverKey(parts.number),
      projectName: project.name,
      newProject: false,
      newSubPosition: ending !== '' && !sub,
      activates: project.status === 'archived'
    }
    if (ending) {
      target.ending = ending
      target.subPositionName = sub?.name ?? defaultName(ending, code)
      if (sub) target.subPositionId = sub.id
      else
        changes.newSubPositions.push({
          projectId: project.id,
          ending,
          name: defaultName(ending, code)
        })
    }
    targets.set(key, target)
    const number = ending ? parts.number : code
    const before = spellingOf.get(project.id)
    if (!before || periodEnd >= before.periodEnd) spellingOf.set(project.id, { number, periodEnd })
  }

  // The newest spelling per project, unless the project has hours after it.
  for (const [projectId, { number, periodEnd }] of spellingOf) {
    const project = data.projects.projects.find((p) => p.id === projectId)!
    if (project.code.trim().toUpperCase() === number) continue
    // Without a period yet the file counts as oldest: then any later hours keep the code.
    const later = (lastHours.get(projectId) ?? '') > periodEnd
    for (const t of targets.values()) {
      if (t.projectId !== projectId) continue
      if (later) t.codeKept = { sap: number }
      else t.codeChange = { from: project.code, to: number }
    }
    if (!later) changes.codeChanges.push({ projectId, from: project.code, to: number })
  }
  for (const t of targets.values())
    if (t.activates && t.projectId && !changes.activations.includes(t.projectId))
      changes.activations.push(t.projectId)

  for (const u of unknown.values()) {
    if (!u.choice.create) continue
    changes.newProjects.push(u)
    for (const receiver of u.receivers) {
      const key = receiverKey(receiver)
      const parts = split(receiver, settings)
      targets.set(key, {
        key,
        receiver,
        projectKey: u.key,
        projectName: u.choice.name.trim(),
        newProject: true,
        newSubPosition: parts.ending !== '',
        activates: false,
        ...(parts.ending
          ? { ending: parts.ending, subPositionName: defaultName(parts.ending, receiver) }
          : {})
      })
    }
  }
  return { targets, unknown: [...unknown.values()], changes }
}

function addUnknown(
  unknown: Map<string, SapUnknownProject>,
  key: string,
  code: string,
  parts: Split,
  choices: Readonly<Record<string, SapUnknownChoice>>,
  defaultName: (ending: string, receiver: string) => string
): void {
  const projectKey = parts.ending ? receiverKey(parts.number) : key
  let u = unknown.get(projectKey)
  if (!u) {
    u = {
      key: projectKey,
      code: parts.ending ? parts.number : code,
      receivers: [],
      hc: 0,
      withSubPositions: parts.ending !== '',
      subPositionNames: [],
      choice: choices[projectKey] ?? { create: true, name: '' }
    }
    unknown.set(projectKey, u)
  }
  u.receivers.push(code)
  if (parts.ending) u.subPositionNames.push(defaultName(parts.ending, code))
}
