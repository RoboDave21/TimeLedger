import type { HandlerMap } from './types'

/** Import of the old Excel workbook. Built by a later work package. */
export function legacyHandlers(): Pick<HandlerMap, 'pickLegacyExcel'> {
  return {
    pickLegacyExcel: async () => {
      throw new Error('Legacy Excel import is not available yet.')
    }
  }
}
