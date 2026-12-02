import { listNameForEnding } from '../../projects/subPositionLists'
import type { AppData, IsoDate } from '../../types'
import {
  lastHoursByProject,
  newestSpelling,
  receiverKey,
  resolver,
  split,
  type Split
} from './receivers'
import {
  addFact,
  newProjectSpellings,
  spellingChanges,
  spellingNote,
  type ProjectFacts
} from './spellings'
import type { SapProjectChanges, SapTarget, SapUnknownChoice, SapUnknownProject } from './types'

/**
 * Which project (and sub-position) each SAP receiver belongs to:
 * - a receiver of a kind with sub-positions ("AF100100.3.00.07", kinds from
 *   Settings > Sub-positions) by its project number (with or without a leading "M") and
 *   the sub-position by its ending; a missing sub-position is created (named
 *   like the list entry with that ending, else any list's, else the ending; a
 *   new project gets only the sub-positions booked);
 * - any other receiver (offer, cost center) by the whole code, with or
 *   without a leading "M";
 * - the spellings SAP wrote are learned per project with each file's month
 *   (spellings.ts): the newest file's spelling becomes the receiver as before
 *   (not when the project has hours after it), the old one is kept with its
 *   months;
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
  /** The month the file's spelling counts for ("YYYY-MM", '' = no period yet). */
  month: string
}

export interface SapMatching {
  /** Per receiver key. Skipped unknown receivers have none. */
  targets: Map<string, SapTarget>
  unknown: SapUnknownProject[]
  changes: SapProjectChanges
}

export function matchReceivers(
  data: AppData,
  seen: readonly SapReceiverSeen[],
  choices: Readonly<Record<string, SapUnknownChoice>>,
  /** The receivers whose spellings are learned (default `seen`; also files imported before). */
  learnFrom: readonly SapReceiverSeen[] = seen
): SapMatching {
  const settings = data.settings.subPositions
  const resolve = resolver(data)
  /** Name of a new sub-position: the list entry with that ending (see listNameForEnding). */
  const defaultName = (ending: string, receiver: string) =>
    listNameForEnding(settings, receiver, ending)

  const targets = new Map<string, SapTarget>()
  const unknown = new Map<string, SapUnknownProject>()
  const changes: SapProjectChanges = {
    newProjects: [],
    newSubPositions: [],
    spellings: [],
    activations: []
  }

  for (const [key, { code }] of newestSpelling(seen)) {
    const { project, parts, ending } = resolve(key, code)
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
  }

  // The spellings SAP wrote, per project (new ones by their project key), with each file's month.
  const facts = new Map<string, ProjectFacts>()
  for (const { key, code, periodEnd, month } of learnFrom) {
    if (month === '') continue
    const { project, parts, ending } = resolve(key, code)
    const number = ending || (!project && parts.ending) ? parts.number : code
    const id = project ? project.id : `new:${parts.ending ? receiverKey(parts.number) : key}`
    addFact(facts, id, { month, code: number }, periodEnd)
  }
  changes.spellings = spellingChanges(data.projects.projects, facts, lastHoursByProject(data))
  for (const change of changes.spellings) {
    const note = spellingNote(change)
    if (!note) continue
    for (const t of targets.values()) if (t.projectId === change.projectId) t.spelling = note
  }
  for (const t of targets.values())
    if (t.activates && t.projectId && !changes.activations.includes(t.projectId))
      changes.activations.push(t.projectId)

  for (const u of unknown.values()) {
    const spellings = newProjectSpellings(facts.get(`new:${u.key}`))
    if (spellings) {
      u.spellings = spellings
      u.code = spellings[spellings.length - 1].code
    }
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
