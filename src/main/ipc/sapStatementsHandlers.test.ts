import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { demoSapStatementText } from '@shared/demo'
import { useTempDirs } from '../storage/testDir'
import { MAX_SAP_STATEMENT_FILES } from '@shared/importers'
import {
  readSapStatementFiles,
  readSapStatementFolder,
  readSapStatementsLimited
} from './sapStatementsHandlers'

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

  it('reads a statement saved as UTF-16 (Notepad "Unicode"), with and without byte order mark', async () => {
    const dir = await tempDir()
    const text = demoSapStatementText(TODAY)
    const le = Buffer.from(text, 'utf16le')
    await writeFile(join(dir, 'bom.txt'), Buffer.concat([Buffer.from([0xff, 0xfe]), le]))
    await writeFile(join(dir, 'plain.txt'), le)
    const batch = await readSapStatementFiles([join(dir, 'bom.txt'), join(dir, 'plain.txt')])
    expect(batch.unreadable).toEqual([])
    expect(batch.files.map((f) => f.statement.periods[0]!.from)).toEqual([
      '2026-10-01',
      '2026-10-01'
    ])
    expect(batch.files[0]!.path).toBe(join(dir, 'bom.txt'))
  })

  it('names the picked files beyond the limit instead of dropping them silently', async () => {
    const dir = await tempDir()
    const paths = Array.from({ length: MAX_SAP_STATEMENT_FILES + 2 }, (_, i) =>
      join(dir, `f${String(i).padStart(3, '0')}.txt`)
    )
    const batch = await readSapStatementsLimited(paths)
    expect(batch.unreadable).toHaveLength(MAX_SAP_STATEMENT_FILES)
    expect(batch.tooMany).toEqual(['f400.txt', 'f401.txt'])
  })

  // Writes and reads 401 real files: on a busy machine that took over the default
  // 5 s now and then (a flaky "1 failed"), so this test gets more time.
  it('names the files of a folder beyond the limit as too many, not as "no statement"', async () => {
    const dir = await tempDir()
    await Promise.all(
      Array.from({ length: MAX_SAP_STATEMENT_FILES + 1 }, (_, i) =>
        writeFile(join(dir, `f${String(i).padStart(3, '0')}.txt`), 'x')
      )
    )
    const batch = await readSapStatementFolder(dir)
    expect(batch.tooMany).toEqual(['f400.txt'])
    expect(batch.unreadable).not.toContain('f400.txt')
  }, 30_000)
})
