import { describe, expect, it } from 'vitest'
import { bookingLine } from '../booking/line'
import { bookingText } from '../booking/text'
import { testData, testProject } from '../demo/fixtures'
import { CATEGORY_IDS } from '../defaults'
import { isUnnamed, lacksNameAndCode, projectName } from './names'
import { targetName } from './targets'

/** Projects with only a number (or only a name). Fictitious receivers only. */

const numberOnly = testProject('prj-n', { name: '', code: 'AG100940.001' })
const withSubs = testProject('prj-s', {
  name: ' ',
  code: 'AF100977',
  subPositions: [{ id: 'sub-1', name: 'Plant design', ending: '.3.00.07' }]
})

describe('projects without a name', () => {
  it('stand for themselves by their receiver', () => {
    expect(projectName(numberOnly)).toBe('AG100940.001')
    expect(isUnnamed(numberOnly)).toBe(true)
    expect(projectName(testProject('prj-x', { name: 'Pump', code: '' }))).toBe('Pump')
    expect(lacksNameAndCode(testProject('prj-y', { name: ' ', code: '' }))).toBe(true)
    expect(lacksNameAndCode(numberOnly)).toBe(false)
  })

  it('are named by their receiver in targets and booking lines', () => {
    const byId = new Map([numberOnly, withSubs].map((p) => [p.id, p]))
    expect(targetName(byId, { projectId: 'prj-n' })).toBe('AG100940.001')
    expect(targetName(byId, { projectId: 'prj-s', subPositionId: 'sub-1' })).toBe(
      'AF100977 · Plant design'
    )
    const data = testData('2026-11-23')
    const line = bookingLine(data.settings, 'Oktober 2026', numberOnly, undefined, 150)
    expect(line.name).toBe('AG100940.001')
    expect(line.receiver).toBe('AG100940.001')
  })

  it('add no name to the booking text of a cost-center category', () => {
    const data = testData('2026-11-23')
    const category = data.projects.categories.find((c) => c.id === CATEGORY_IDS.costCenter)!
    const withName = { ...category, appendProjectNameToText: true }
    const meetings = testProject('prj-m', { name: 'Meetings', code: '4711' })
    const bare = testProject('prj-b', { name: '', code: '4711' })
    expect(bookingText(data.settings, 'Oktober 2026', meetings, withName)).toMatch(/ - Meetings$/)
    expect(bookingText(data.settings, 'Oktober 2026', bare, withName)).not.toContain(' - ')
  })
})
