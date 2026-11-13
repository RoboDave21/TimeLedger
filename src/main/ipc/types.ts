import type { ApiInvokeMethod } from '@shared/ipc'

/** A main-process implementation of one API method; arguments arrive unchecked. */
export type IpcHandler = (...args: unknown[]) => unknown

/** One handler per request/response method of TimeLedgerApi. */
export type HandlerMap = Record<ApiInvokeMethod, IpcHandler>
