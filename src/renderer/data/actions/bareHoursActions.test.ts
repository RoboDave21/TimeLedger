import { beforeEach, describe, expect, it } from 'vitest'
import { dayEntry, testProject } from '@shared/demo'
import { undo } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { giveDefaultSubPositions, updateProjectMovingBareHours } from './bareHoursActions'

/** First sub-positions for a project that already has hours on itself (fictitious data). */

const DAY = '2026-11-02'
const allocations = () => getData().days['2026']![DAY]!.allocations
const project = () => getData().projects.projects.find((p) => p.id === 'prj-af')!

describe('hours on the project itself when it gets sub-positions', () => {
  beforeEach(() => {
    setupStore((d) => {
      d.settings.subPositions = {
        kinds: [
          {
            id: 'k-af',
            prefixes: ['AF'],
            defaults: [
              { id: 't1', name: 'Plant design', ending: '.3.00.07' },
              { id: 't2', name: 'Commissioning', ending: '.3.00.09' }
            ]
          }
        ]
      }
      d.projects.projects.push(testProject('prj-af', { code: 'AF100500' }))
      d.days['2026'] = {
        [DAY]: dayEntry(DAY, [], { allocations: [{ projectId: 'prj-af', hc: 500 }] })
      }
    })
  })

  it('project dialog: saving and moving to the chosen sub-position are one undo step', () => {
    const subs = [{ id: 's1', name: 'Plant design', ending: '.3.00.07' }]
    updateProjectMovingBareHours('prj-af', { subPositions: subs }, 's1')
    expect(project().subPositions).toEqual(subs)
    expect(allocations()).toEqual([{ projectId: 'prj-af', subPositionId: 's1', hc: 500 }])
    undo()
    expect(project().subPositions).toBeUndefined()
    expect(allocations()).toEqual([{ projectId: 'prj-af', hc: 500 }])
  })

  it('project dialog: "keep" leaves the hours on the project itself', () => {
    updateProjectMovingBareHours(
      'prj-af',
      { subPositions: [{ id: 's1', name: 'A', ending: '.1' }] },
      null
    )
    expect(allocations()).toEqual([{ projectId: 'prj-af', hc: 500 }])
  })

  it('"Add all" moves each project\'s own hours to the chosen ending, or leaves them', () => {
    expect(giveDefaultSubPositions('k-af', '.3.00.09')).toBe(1)
    const sub = project().subPositions!.find((s) => s.ending === '.3.00.09')!
    expect(allocations()).toEqual([{ projectId: 'prj-af', subPositionId: sub.id, hc: 500 }])
    undo()
    expect(project().subPositions).toBeUndefined()
    expect(allocations()).toEqual([{ projectId: 'prj-af', hc: 500 }])
    expect(giveDefaultSubPositions('k-af')).toBe(1)
    expect(allocations()).toEqual([{ projectId: 'prj-af', hc: 500 }])
  })
})
