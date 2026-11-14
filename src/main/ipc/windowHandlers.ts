import { applyWindowControlsColors, expectWindowControlsColors } from '../titleBar'
import { getMainWindow } from '../window'
import type { HandlerMap } from './types'

/** The window itself: colours of the native window controls. */
export function windowHandlers(): Pick<HandlerMap, 'setWindowControlsColors'> {
  return {
    setWindowControlsColors: (colors) => {
      const win = getMainWindow()
      if (win) applyWindowControlsColors(win, expectWindowControlsColors(colors))
    }
  }
}
