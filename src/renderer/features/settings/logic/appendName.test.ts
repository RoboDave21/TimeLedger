import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo'
import { CATEGORY_IDS, defaultCategories } from '@shared/defaults'
import { appendNameExampleProject } from './appendName'

const C = CATEGORY_IDS
const categories = defaultCategories() // only "Cost center" appends the name

describe('appendNameExampleProject', () => {
  it('takes the first active named project of the first ticked category', () => {
    const projects = [
      testProject('o', { name: 'Offer', categoryId: C.offer }),
      testProject('n', { name: '', code: '4711', categoryId: C.costCenter }),
      testProject('a', { name: 'Old', categoryId: C.costCenter, status: 'archived' }),
      testProject('m', { name: 'Meetings', categoryId: C.costCenter })
    ]
    expect(appendNameExampleProject(categories, projects, 'Sample')).toBe('Meetings')
  })

  it('falls back to the sample name when the category has no such project', () => {
    expect(appendNameExampleProject(categories, [], 'Sample')).toBe('Sample')
  })

  it('gives no example when no category is ticked', () => {
    const none = categories.map((c) => ({ ...c, appendProjectNameToText: false }))
    expect(appendNameExampleProject(none, [], 'Sample')).toBeNull()
  })
})
