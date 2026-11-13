/**
 * Types of the dictionaries. English (`en/`) is the source of truth: its shape
 * defines every key, the German dictionary is typed against it, and
 * `MessageKey` is the union of all dotted key paths ("timesheet.week.wholeWeek"),
 * so a typo in a key is a compile error.
 */
import type { Language } from '@shared/types'
import type { en } from './en'

/** The dictionary shape with every text widened to `string`. */
type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> }

export type Messages = Widen<typeof en>

/** All dotted paths to a text: "common.cancel" | "timesheet.week.wholeWeek" | ... */
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>
}[keyof T & string]

export type MessageKey = Leaves<Messages>

/** Values for `{name}` placeholders. */
export type MessageParams = Record<string, string | number>

/** `t(key, params?)`: the text of a key in one language, placeholders filled in. */
export type Translate = (key: MessageKey, params?: MessageParams) => string

export type { Language }
