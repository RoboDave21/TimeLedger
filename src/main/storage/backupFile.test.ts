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
    expect(() => parseBackupFile({ app: 'TimeLedger', data: {} }, TODAY)).toThrow(
      backupErrorMessage('damaged')
    )
    expect(() =>
      parseBackupFile(
        { app: 'TimeLedger', formatVersion: DATA_FORMAT_VERSION + 1, data: {} },
        TODAY
      )
    ).toThrow(backupErrorMessage('newerVersion'))
  })

  it('refuses invalid content as a whole, naming the place (nothing half-accepted)', () => {
    // Review findings: a year map as a list was dropped silently, wrong inner types accepted.
    const file = JSON.parse(JSON.stringify(buildBackupFile(createDemoData(TODAY))))
    const bad = (change: (data: Record<string, any>) => void) => {
      const copy = structuredClone(file)
      change(copy.data)
      return () => parseBackupFile(copy, TODAY)
    }
    expect(bad((d) => (d.days['2026'] = []))).toThrow(backupErrorMessage('invalid', 'days › 2026'))
    expect(bad((d) => (d.projects.projects = 'not-an-array'))).toThrow(
      backupErrorMessage('invalid', 'projects › projects')
    )
    expect(bad((d) => (d.adjustments.flextime = 'corrupt'))).toThrow(
      backupErrorMessage('invalid', 'adjustments › flextime')
    )
    expect(bad((d) => (d.days = []))).toThrow(backupErrorMessage('invalid', 'days'))
  })

  it('fills missing documents with defaults', () => {
    const data = parseBackupFile({ app: 'TimeLedger', formatVersion: 1, data: {} }, TODAY)
    expect(data.projects.categories.length).toBeGreaterThan(0)
    expect(data.days).toEqual({})
    expect(data.weekAllocations).toEqual({})
    // Backups from before the import of old years have no SAP balances.
    expect(data.sapBalances).toEqual({})
  })

  it('keeps SAP balances of imported statements (and drops damaged ones)', () => {
    const balance = {
      month: '2019-03',
      flexStartHc: 1200,
      flexEndHc: 478,
      vacationRemainingHc: 16000,
      printed: '2019-03-22'
    }
    const data = createDemoData(TODAY)
    const file = buildBackupFile({ ...data, sapBalances: { '2019-03': balance } })
    const raw = JSON.parse(JSON.stringify(file))
    raw.data.sapBalances['2019-04'] = { flexStartHc: 'x' }
    expect(parseBackupFile(raw, TODAY).sapBalances).toEqual({ '2019-03': balance })
  })
})
