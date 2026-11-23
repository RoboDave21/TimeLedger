import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { testProject } from '@shared/demo/fixtures'
import { DATA_FORMAT_VERSION } from '@shared/types'
import { buildBackupFile, parseBackupFile } from './backupFile'
import { loadAll } from './dataStore'
import { MIGRATION_BACKUP_PREFIX } from './migrateSubPositions'
import { useTempDirs } from './testDir'

/** Format 1 -> 2 on a data folder written by hand (fictitious numbers). */

const tempDir = useTempDirs()
const TODAY = '2026-11-23'

async function write(dir: string, name: string, value: unknown): Promise<void> {
  await writeFile(join(dir, name), JSON.stringify(value), 'utf8')
}

async function oldFolder(projects: unknown[]): Promise<string> {
  const dir = await tempDir()
  await write(dir, 'meta.json', { formatVersion: 1 })
  await write(dir, 'settings.json', {})
  await write(dir, 'projects.json', { categories: [], projects })
  await write(dir, 'days-2026.json', {
    '2026-10-05': {
      date: '2026-10-05',
      intervals: [],
      allocations: [{ projectId: 'p1', hc: 300 }]
    }
  })
  await write(dir, 'bookings.json', {
    records: [
      {
        id: 'bkg-1',
        createdAt: '2026-10-31T10:00:00.000Z',
        from: '2026-10-01',
        to: '2026-10-31',
        periodLabel: 'Oktober 2026',
        lines: [],
        items: [{ date: '2026-10-05', projectId: 'p1', hc: 300 }]
      }
    ]
  })
  return dir
}

describe('migration to format 2 (sub-positions)', () => {
  it('converts AF receivers with an ending, after a backup that pruning never deletes', async () => {
    const dir = await oldFolder([testProject('p1', { code: 'AF100001.3.00.07', name: 'Design' })])
    const data = await loadAll(dir, TODAY)

    expect(data.projects.projects[0]).toMatchObject({
      id: 'p1',
      code: 'AF100001',
      subPositions: [{ id: 'sub-p1', name: 'Design', ending: '.3.00.07' }]
    })
    expect(data.days['2026']['2026-10-05'].allocations).toEqual([
      { projectId: 'p1', subPositionId: 'sub-p1', hc: 300 }
    ])
    expect(data.bookings.records[0].items[0].subPositionId).toBe('sub-p1')

    const backups = await readdir(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0].startsWith(MIGRATION_BACKUP_PREFIX)).toBe(true)
    const saved = JSON.parse(
      await readFile(join(dir, 'backups', backups[0], 'projects.json'), 'utf8')
    )
    expect(saved.projects[0].code).toBe('AF100001.3.00.07')

    const meta = JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8'))
    expect(meta.formatVersion).toBe(DATA_FORMAT_VERSION)
    // A second start changes nothing more.
    expect(await loadAll(dir, TODAY)).toEqual(data)
    expect(await readdir(join(dir, 'backups'))).toHaveLength(1)
  })

  it('makes no backup and changes nothing when there is nothing to convert', async () => {
    const dir = await oldFolder([testProject('p1', { code: 'AG100100.010' })])
    const data = await loadAll(dir, TODAY)
    expect(data.projects.projects[0].code).toBe('AG100100.010')
    expect(data.projects.projects[0].subPositions).toBeUndefined()
    expect(await readdir(dir)).not.toContain('backups')
  })

  it('converts an imported backup file of format 1 the same way', async () => {
    const dir = await oldFolder([testProject('p1', { code: 'AF100001.3.00.07' })])
    const data = await loadAll(dir, TODAY)
    const oldFile = {
      ...buildBackupFile(data),
      formatVersion: 1,
      data: {
        ...data,
        projects: { categories: [], projects: [testProject('p1', { code: 'AF100001.3.00.07' })] },
        days: {
          '2026': {
            '2026-10-05': {
              date: '2026-10-05',
              intervals: [],
              allocations: [{ projectId: 'p1', hc: 300 }]
            }
          }
        }
      }
    }
    const parsed = parseBackupFile(JSON.parse(JSON.stringify(oldFile)), TODAY)
    expect(parsed.projects.projects[0].code).toBe('AF100001')
    expect(parsed.days['2026']['2026-10-05'].allocations[0].subPositionId).toBe('sub-p1')
  })
})
