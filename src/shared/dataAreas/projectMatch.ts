/**
 * Which project here a project of an area file is (projectMerge.ts), in
 * steps, each claiming a project here at most once:
 *  1. the same id;
 *  2. the same receiver (with / without the leading "M") and the same name;
 *  3. the same receiver when it is unique: only one project here has it and
 *     only one still unmatched project of the file;
 *  4. the same name, when one of the two has no receiver.
 * A receiver several projects share (meetings and training on one cost
 * center) is never guessed: such a file project is ambiguous - the preview
 * lists the projects here it could be and the user chooses one or "new
 * project" (`ProjectChoices`). Until then it counts as a new project.
 * Doc: docs/features/data-areas.md ("Which project is which").
 */
import { matchKey } from '../importers/projectList/plan'
import type { Project } from '../types'
import type { AmbiguousProject, ProjectChoices } from './types'

export const nameKey = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, ' ')

export interface ProjectPair {
  p: Project
  hit?: Project
  ambiguous?: AmbiguousProject
}

export function matchProjects(
  local: readonly Project[],
  incoming: readonly Project[],
  choices: ProjectChoices = {}
): ProjectPair[] {
  const free = [...local]
  const pairs: ProjectPair[] = incoming.map((p) => ({ p }))
  const claim = (pair: ProjectPair, hit: Project | undefined) => {
    if (!hit || !free.includes(hit)) return
    free.splice(free.indexOf(hit), 1)
    pair.hit = hit
  }
  const open = () => pairs.filter((x) => !x.hit)
  const code = (p: Project) => matchKey(p.code)

  for (const pair of pairs)
    claim(
      pair,
      free.find((l) => l.id === pair.p.id)
    )
  for (const pair of open()) {
    if (!code(pair.p)) continue
    const named = free.filter(
      (l) => code(l) === code(pair.p) && nameKey(l.name) === nameKey(pair.p.name)
    )
    if (named.length === 1) claim(pair, named[0])
  }
  for (const pair of open()) {
    const c = code(pair.p)
    if (!c) continue
    const here = local.filter((l) => code(l) === c)
    const candidates = free.filter((l) => code(l) === c)
    const fileSame = open().filter((x) => code(x.p) === c)
    if (here.length === 1 && fileSame.length === 1) {
      claim(pair, candidates[0])
      continue
    }
    if (candidates.length === 0) continue
    const choice = choices[pair.p.id]
    pair.ambiguous = {
      fileId: pair.p.id,
      name: pair.p.name,
      code: pair.p.code,
      candidates: candidates.map((l) => ({ id: l.id, name: l.name })),
      ...(choice !== undefined ? { choice } : {})
    }
  }
  // The choices, after the steps above (a chosen project is claimed once).
  for (const pair of pairs) {
    const choice = pair.ambiguous?.choice
    if (choice)
      claim(
        pair,
        free.find((l) => l.id === choice)
      )
  }
  for (const pair of open()) {
    if (pair.ambiguous) continue
    const name = nameKey(pair.p.name)
    if (!name) continue
    const c = code(pair.p)
    claim(
      pair,
      free.find((l) => nameKey(l.name) === name && (!c || !code(l)))
    )
  }
  return pairs
}
