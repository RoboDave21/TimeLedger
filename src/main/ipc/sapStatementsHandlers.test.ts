import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { demoSapStatementText } from '@shared/demo'
import { useTempDirs } from '../storage/testDir'
import { readSapStatementFiles, readSapStatementFolder } from './sapStatementsHandlers'

// The dialogs need Electron; reading does not.
vi.mock('./dialogs', () => ({ askOpenPath: vi.fn(), askOpenPaths: vi.fn() }))

const TODAY = '2026-11-14'

describe('reading many SAP time statements', () => {
  const tempDir = useTempDirs()

  it('reads the .txt files directly in a folder; other files and subfolders are left alone', async () => {
    const dir = await tempDir()
    await writeFile(join(dir, 'Zeitnachweis_2026-10.txt'), demoSapStatementText(TODAY), 'utf8')
    await writeFile(join(dir, 'notes.txt'), 'shopping list', 'utf8')
    await writeFile(join(dir, 'photo.png'), 'not a statement', 'utf8')
    await mkdir(join(dir, 'older'))
    await writeFile(join(dir, 'older', 'Zeitnachweis_2026-09.txt'), demoSapStatementText(TODAY))
    const batch = await readSapStatementFolder(dir)
    expect(batch.files.map((f) => f.fileName)).toEqual(['Zeitnachweis_2026-10.txt'])
    expect(batch.files[0]!.statement.periods[0]!.from).toBe('2026-10-01')
    // A text file without an evaluation period is only named.
    expect(batch.unreadable).toEqual(['notes.txt'])
  })

  it('names a file that cannot be read instead of failing the whole batch', async () => {
    const dir = await tempDir()
    const good = join(dir, 'a.txt')
    await writeFile(good, demoSapStatementText(TODAY), 'utf8')
    const batch = await readSapStatementFiles([good, join(dir, 'gone.txt')])
    expect(batch.files).toHaveLength(1)
    expect(batch.unreadable).toEqual(['gone.txt'])
  })
})
