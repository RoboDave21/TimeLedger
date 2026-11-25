/**
 * SAP history analysis (docs/features/sap-history-analysis.md):
 *   npm run analyze:sap -- <folder with statements> [<settings.json>] [--months]
 * Reads every .txt in the folder (not its subfolders), parses the SAP time
 * statements and prints aggregates only - counts, hours, months - to the
 * terminal. Writes nothing. --months: the rule comparison per month instead
 * of per year. The shared TypeScript code is loaded through Vite's module
 * runner (for the @shared paths), so no build step is needed.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { runnerImport } from 'vite'

type HistoryModule = typeof import('../../src/shared/importers/sapHistory/index.ts')

const root = resolve(import.meta.dirname, '..', '..')
const args = process.argv.slice(2)
const byMonth = args.includes('--months')
const [folder, settingsPath] = args.filter((a) => !a.startsWith('--'))

function fail(message: string): never {
  console.error(message)
  console.error(
    'Usage: npm run analyze:sap -- <folder with statements> [<settings.json>] [--months]'
  )
  process.exit(1)
}

if (!folder) fail('No folder given.')
const dir = resolve(folder)
if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) fail('The folder does not exist.')

const { module: history } = await runnerImport<HistoryModule>(
  resolve(root, 'src/shared/importers/sapHistory/index.ts'),
  {
    configFile: false,
    root,
    logLevel: 'silent',
    resolve: { alias: { '@shared': resolve(root, 'src/shared') } }
  }
)

let rawSettings: unknown = null
if (settingsPath) {
  try {
    rawSettings = JSON.parse(readFileSync(resolve(settingsPath), 'utf8').replace(/^﻿/, ''))
  } catch {
    fail('The settings file could not be read as JSON.')
  }
}

const files = readdirSync(dir)
  .filter((name) => name.toLowerCase().endsWith('.txt'))
  .map((name) => ({
    name,
    text: history.decodeStatementBytes(new Uint8Array(readFileSync(join(dir, name))))
  }))
if (files.length === 0) fail('The folder holds no .txt file.')

const settings = history.historySettings(rawSettings)
const report = history.analyzeSapHistory(files, settings)
console.log(history.reportText(report, settings, { settingsGiven: rawSettings !== null, byMonth }))
