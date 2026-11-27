import { describe, expect, it, vi } from 'vitest'
import { fileNameOnly } from './fileHandlers'

vi.mock('electron', () => ({ app: {}, dialog: {}, BrowserWindow: {} }))

describe('suggested file names', () => {
  it('keeps only the name, never a folder', () => {
    expect(fileNameOnly('projects.csv', 'f')).toBe('projects.csv')
    expect(fileNameOnly('..\\..\\Windows\\evil.csv', 'f')).toBe('evil.csv')
    expect(fileNameOnly('../../evil.csv', 'f')).toBe('evil.csv')
    expect(fileNameOnly('C:\\Temp\\a.json', 'f')).toBe('a.json')
    expect(fileNameOnly('\\\\server\\share\\a.csv', 'f')).toBe('a.csv')
    expect(fileNameOnly('', 'f')).toBe('f')
    expect(fileNameOnly('..', 'f')).toBe('f')
    expect(fileNameOnly('dir/', 'f')).toBe('dir')
  })
})
