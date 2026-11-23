import { CATEGORY_IDS } from '../defaults'
import { targetKey } from '../projects/targets'
import type { Project, ProjectStatus, SubPosition, SubPositionTemplate } from '../types'

/**
 * Fictitious demo projects across all categories. Codes are made up. Three
 * "AF" projects have sub-positions (one of them archived, to try the picker's
 * search for archived projects).
 */

function project(
  id: string,
  name: string,
  code: string,
  categoryId: string,
  opts: {
    pinned?: boolean
    status?: ProjectStatus
    notes?: string
    subPositions?: SubPosition[]
  } = {}
): Project {
  return {
    id,
    name,
    code,
    categoryId,
    status: opts.status ?? 'active',
    pinned: opts.pinned ?? false,
    ...(opts.notes ? { notes: opts.notes } : {}),
    ...(opts.subPositions ? { subPositions: opts.subPositions } : {}),
    createdAt: '2025-01-15T08:00:00.000Z'
  }
}

/** The demo user's default sub-positions (Settings > Sub-positions). */
export const DEMO_SUB_POSITION_DEFAULTS: SubPositionTemplate[] = [
  { id: 'sub-demo-tpl-design', name: 'Plant design', ending: '.3.00.07' },
  { id: 'sub-demo-tpl-layout', name: 'Layout planning', ending: '.3.00.05.02' }
]

/** Sub-positions of one demo project: the defaults (own ids) plus extra ones. */
function subs(projectKey: string, extra: Omit<SubPosition, 'id'>[] = []): SubPosition[] {
  return [...DEMO_SUB_POSITION_DEFAULTS, ...extra].map((s, i) => ({
    id: `sub-demo-${projectKey}-${i + 1}`,
    name: s.name,
    ending: s.ending
  }))
}

/** Target key of a demo sub-position (n = its place, from 1). */
function sub(projectId: string, projectKey: string, n: number): string {
  return targetKey({ projectId, subPositionId: `sub-demo-${projectKey}-${n}` })
}

const C = CATEGORY_IDS

export const DEMO_PROJECT_IDS = {
  meetings: 'prj-demo-meetings',
  training: 'prj-demo-training',
  admin: 'prj-demo-admin',
  toolLib: 'prj-demo-toollib',
  simFramework: 'prj-demo-simfw',
  alpha: 'prj-demo-alpha',
  beta: 'prj-demo-beta',
  gamma: 'prj-demo-gamma',
  epsilon: 'prj-demo-epsilon',
  delta: 'prj-demo-delta',
  omega: 'prj-demo-omega',
  sigma: 'prj-demo-sigma',
  workshop: 'prj-demo-workshop',
  fair: 'prj-demo-fair',
  coolingNorth: 'prj-demo-coolnorth',
  hall7: 'prj-demo-hall7',
  coolingTower: 'prj-demo-cooltower'
} as const

const P = DEMO_PROJECT_IDS

export function demoProjects(): Project[] {
  return [
    project(P.meetings, 'Meetings', '4711', C.costCenter, { pinned: true }),
    project(P.training, 'Training', '4711', C.costCenter),
    project(P.admin, 'Administration', '4711', C.costCenter),
    project(P.toolLib, 'Tool Library Upgrade', 'DE200300.010', C.development, { pinned: true }),
    project(P.simFramework, 'Simulation Framework', 'DE200300.020', C.development),
    project(P.alpha, 'Plant Alpha', 'AB100200.010', C.execution, {
      pinned: true,
      notes: 'Commissioning phase'
    }),
    project(P.beta, 'Plant Beta', 'AB100300.010', C.execution),
    project(P.gamma, 'Line Gamma Retrofit', 'AB100400.020', C.execution),
    project(P.epsilon, 'Plant Epsilon', 'AB100600.010', C.execution),
    project(P.delta, 'Plant Delta', 'AB100500.010', C.execution, { status: 'archived' }),
    project(P.omega, 'Offer Omega', 'OF300100.001', C.offer),
    project(P.sigma, 'Offer Sigma', 'OF300200.001', C.offer),
    // No code yet: shows the "missing code" warning in the booking view.
    project(P.workshop, 'Internal Workshop', '', C.other),
    project(P.fair, 'Trade Fair Support', 'OT900100.010', C.other, { status: 'archived' }),
    project(P.coolingNorth, 'Cooling Water North', 'AF100700', C.execution, {
      subPositions: subs('coolnorth', [{ name: 'Commissioning', ending: '.3.00.09' }])
    }),
    project(P.hall7, 'Hall 7 Extension', 'AF100800', C.execution, {
      subPositions: subs('hall7')
    }),
    project(P.coolingTower, 'Cooling Tower East', 'MAF100900', C.execution, {
      status: 'archived',
      subPositions: subs('cooltower')
    })
  ]
}

/** Target keys of demo sub-positions that get hours. */
export const DEMO_SUB_TARGETS = {
  northDesign: sub(P.coolingNorth, 'coolnorth', 1),
  northLayout: sub(P.coolingNorth, 'coolnorth', 2),
  hall7Design: sub(P.hall7, 'hall7', 1)
} as const

/**
 * Weighted pool for the main project of a day (repeated ids = more likely).
 * Entries are target keys: a project, or a project's sub-position.
 */
export const MAIN_PROJECT_POOL: string[] = [
  P.alpha,
  P.alpha,
  DEMO_SUB_TARGETS.northDesign,
  DEMO_SUB_TARGETS.hall7Design,
  P.toolLib,
  P.toolLib,
  P.beta,
  P.gamma,
  P.simFramework,
  P.epsilon,
  P.omega
]

/** Pool for a second, smaller project of a day. */
export const SIDE_PROJECT_POOL: string[] = [
  P.sigma,
  P.omega,
  P.training,
  DEMO_SUB_TARGETS.northLayout,
  P.workshop,
  P.beta
]

/** Archived projects only appear in the older weeks. */
export const ARCHIVED_POOL: string[] = [P.delta, P.fair]
