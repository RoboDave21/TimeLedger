import { testData, testProject } from '@shared/demo'
import type { AppData, IsoDate } from '@shared/types'
import { clearHistory } from './history'
import { resetStoreForTests } from './store'

/** Test helper (only used by *.test.ts): a ready store with two projects and 2026 holidays. */

export const TEST_TODAY: IsoDate = '2026-11-13'

export function setupStore(mutate?: (data: AppData) => void): AppData {
  const data = testData(TEST_TODAY, [2026])
  data.projects.projects = [testProject('prj-a'), testProject('prj-b', { name: 'Beta' })]
  mutate?.(data)
  resetStoreForTests(data, TEST_TODAY)
  clearHistory()
  return data
}
