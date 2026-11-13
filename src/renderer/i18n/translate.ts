/**
 * Looking up texts outside React: `translate(language, key, params?)` for
 * pure logic and tests, `currentT()` for event handlers and other non-React
 * code that runs in the app (uses the language currently shown).
 */
import type { Language } from '@shared/types'
import { de } from './de'
import { en } from './en'
import { getLanguage } from './languageStore'
import type { MessageKey, MessageParams, Messages, Translate } from './types'

export const DICTIONARIES: Record<Language, Messages> = { en, de }

const tables = new Map<Language, Map<string, string>>()

/** All texts of a dictionary by dotted key (built once per language). */
export function flatTable(lang: Language): Map<string, string> {
  let table = tables.get(lang)
  if (!table) {
    table = new Map()
    flatten(DICTIONARIES[lang], '', table)
    tables.set(lang, table)
  }
  return table
}

function flatten(node: unknown, prefix: string, out: Map<string, string>): void {
  if (typeof node === 'string') {
    out.set(prefix, node)
    return
  }
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    flatten(v, prefix ? `${prefix}.${k}` : k, out)
  }
}

/** Replaces `{name}` with `params.name`; unknown placeholders stay visible. */
function fill(text: string, params: MessageParams): string {
  return text.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in params ? String(params[name]) : m
  )
}

/** The text of `key` in `lang` (falls back to English, then to the key itself). */
export function translate(lang: Language, key: MessageKey, params?: MessageParams): string {
  const text = flatTable(lang).get(key) ?? flatTable('en').get(key) ?? key
  return params ? fill(text, params) : text
}

const translators = new Map<Language, Translate>()

/** A `t` function bound to one language (the same function each time). */
export function translatorFor(lang: Language): Translate {
  let t = translators.get(lang)
  if (!t) {
    t = (key, params) => translate(lang, key, params)
    translators.set(lang, t)
  }
  return t
}

/** `t` for the language shown right now (for code outside React components). */
export function currentT(): Translate {
  return translatorFor(getLanguage())
}
