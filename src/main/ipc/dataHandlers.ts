import { todayIso } from '@shared/calendar'
import type { DocTypes, YearDays } from '@shared/types'
import type { MainContext } from '../mainContext'
import { loadAll, saveDays, saveDoc } from '../storage/dataStore'
import type { HandlerMap } from './types'
import { expectDocName, expectDocValue, expectObject, expectYear } from './validate'

/** Loading and saving the data documents. */
export function dataHandlers(
  ctx: MainContext
): Pick<HandlerMap, 'loadAll' | 'saveDoc' | 'saveDays'> {
  return {
    loadAll: async () => {
      ctx.corruptFiles = []
      return loadAll(ctx.dataDir, todayIso(), (path) => ctx.corruptFiles.push(path))
    },
    saveDoc: async (name, value) => {
      const doc = expectDocName(name)
      const checked = expectDocValue(value, doc)
      await saveDoc(ctx.dataDir, doc, checked as unknown as DocTypes[typeof doc])
    },
    saveDays: async (year, days) => {
      const checked = expectObject(days, 'Days')
      await saveDays(ctx.dataDir, expectYear(year), checked as YearDays)
    }
  }
}
