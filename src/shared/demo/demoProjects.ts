import { CATEGORY_IDS } from '../defaults'
import type { Project, ProjectStatus } from '../types'

/** Fictitious demo projects across all categories. Codes are made up. */

function project(
  id: string,
  name: string,
  code: string,
  categoryId: string,
  opts: { pinned?: boolean; status?: ProjectStatus; notes?: string } = {}
): Project {
  return {
    id,
    name,
    code,
    categoryId,
    status: opts.status ?? 'active',
    pinned: opts.pinned ?? false,
    ...(opts.notes ? { notes: opts.notes } : {}),
    createdAt: '2025-01-15T08:00:00.000Z'
  }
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
  fair: 'prj-demo-fair'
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
    project(P.fair, 'Trade Fair Support', 'OT900100.010', C.other, { status: 'archived' })
  ]
}

/** Weighted pool for the main project of a day (repeated ids = more likely). */
export const MAIN_PROJECT_POOL: string[] = [
  P.alpha,
  P.alpha,
  P.alpha,
  P.toolLib,
  P.toolLib,
  P.beta,
  P.gamma,
  P.simFramework,
  P.epsilon,
  P.omega
]

/** Pool for a second, smaller project of a day. */
export const SIDE_PROJECT_POOL: string[] = [P.sigma, P.omega, P.training, P.admin, P.workshop, P.beta]

/** Archived projects only appear in the older weeks. */
export const ARCHIVED_POOL: string[] = [P.delta, P.fair]
