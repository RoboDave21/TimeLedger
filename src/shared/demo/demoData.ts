import { defaultAppData } from '../defaults'
import type { AppData, IsoDate } from '../types'

/**
 * Fictitious data set for development, screenshots and the browser preview.
 * Must never contain real company data.
 *
 * STUB: returns an empty data set until the demo generator is implemented.
 */
export function createDemoData(today: IsoDate): AppData {
  return defaultAppData(today)
}
