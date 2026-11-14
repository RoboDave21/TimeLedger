import { describe, expect, it } from 'vitest'
import { createDemoData } from '@shared/demo'
import { backupErrorMessage } from '@shared/importers'
import { DATA_FORMAT_VERSION } from '@shared/types'
import { buildBackupFile, parseBackupFile } from './backupFile'

const TODAY = '2026-11-13'

describe('backup file', () => {
  it('round-trips through JSON', () => {
    const data = createDemoData(TODAY)
    const file = JSON.parse(JSON.stringify(buildBackupFile(data, new Date(Date.UTC(2026, 10, 13)))))
    expect(file.app).toBe('TimeLedger')
    expect(file.exportedAt).toBe('2026-11-13T00:00:00.000Z')
    expect(parseBackupFile(file, TODAY)).toEqual(data)
  })

  it('rejects foreign files and newer formats', () => {
    expect(() => parseBackupFile({ hello: 1 }, TODAY)).toThrow(backupErrorMessage('notABackup'))
    expect(() => parseBackupFile({ app: 'TimeLedger', data: {} }, TODAY)).toThrow(backupErrorMessage('damaged'))
    expect(() =>
      parseBackupFile(
        { app: 'TimeLedger', formatVersion: DATA_FORMAT_VERSION + 1, data: {} },
        TODAY
      )
    ).toThrow(backupErrorMessage('newerVersion'))
  })

  it('fills missing documents with defaults', () => {
    const data = parseBackupFile({ app: 'TimeLedger', formatVersion: 1, data: {} }, TODAY)
    expect(data.projects.categories.length).toBeGreaterThan(0)
    expect(data.days).toEqual({})
    expect(data.weekAllocations).toEqual({})
  })
})
