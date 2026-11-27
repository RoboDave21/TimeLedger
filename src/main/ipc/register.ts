import { ipcMain } from 'electron'
import { API_METHODS, channelFor } from '@shared/ipc'
import type { MainContext } from '../mainContext'
import { dataHandlers } from './dataHandlers'
import { registerDropHandlers } from './dropHandlers'
import { fileHandlers } from './fileHandlers'
import { legacyHandlers } from './legacyHandlers'
import { expectAppPage } from './sender'
import { sapStatementHandlers } from './sapStatementHandlers'
import { sapStatementsHandlers } from './sapStatementsHandlers'
import { systemHandlers } from './systemHandlers'
import { textFileHandlers } from './textFileHandlers'
import type { HandlerMap } from './types'
import { updateHandlers } from './updateHandlers'
import { windowHandlers } from './windowHandlers'

/**
 * Registers one ipcMain handler per API method. HandlerMap makes this fail to
 * compile when a method of TimeLedgerApi has no implementation. Every handler
 * first checks that the call comes from the app's own page (sender.ts).
 */
export function registerIpcHandlers(ctx: MainContext): void {
  const handlers: HandlerMap = {
    ...dataHandlers(ctx),
    ...systemHandlers(ctx),
    ...fileHandlers(),
    ...legacyHandlers(),
    ...sapStatementHandlers(),
    ...sapStatementsHandlers(),
    ...textFileHandlers(),
    ...windowHandlers(),
    ...updateHandlers()
  }
  for (const method of API_METHODS) {
    const handler = handlers[method]
    ipcMain.handle(channelFor(method), (event, ...args: unknown[]) => {
      expectAppPage(event)
      return handler(...args)
    })
  }
  // Dropped files arrive as paths on their own channels (not API methods).
  registerDropHandlers()
}
