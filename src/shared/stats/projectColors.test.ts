import { describe, expect, it } from 'vitest'
import { projectColor, projectColorMap } from './projectColors'

const categories = [
  { id: 'c1', color: '#7c3aed' },
  { id: 'c2', color: '#0891b2' }
]
const byId = new Map(categories.map((c) => [c.id, c]))

describe('projectColor', () => {
  it('uses the category colour when the project has none', () => {
    expect(projectColor({ categoryId: 'c1' }, byId)).toBe('#7c3aed')
  })

  it('prefers the project own colour', () => {
    expect(projectColor({ categoryId: 'c1', color: '#d97706' }, byId)).toBe('#d97706')
  })

  it('treats an empty own colour as none (old or damaged data)', () => {
    expect(projectColor({ categoryId: 'c2', color: '  ' }, byId)).toBe('#0891b2')
  })

  it('gives null when the category no longer exists and there is no own colour', () => {
    expect(projectColor({ categoryId: 'gone' }, byId)).toBeNull()
    expect(projectColor({ categoryId: 'gone', color: '#be185d' }, byId)).toBe('#be185d')
  })
})

describe('projectColorMap', () => {
  it('maps every project with a colour; a category colour change recolours followers only', () => {
    const projects = [
      { id: 'a', categoryId: 'c1' },
      { id: 'b', categoryId: 'c1', color: '#d97706' },
      { id: 'x', categoryId: 'gone' }
    ]
    expect([...projectColorMap(projects, categories)]).toEqual([
      ['a', '#7c3aed'],
      ['b', '#d97706']
    ])
    const recoloured = [{ id: 'c1', color: '#64748b' }, categories[1]]
    expect(projectColorMap(projects, recoloured).get('a')).toBe('#64748b')
    expect(projectColorMap(projects, recoloured).get('b')).toBe('#d97706')
  })
})
