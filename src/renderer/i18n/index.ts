/**
 * Public exports of the language layer: dictionaries (en/, de/), `useT()` and
 * `useFormat()` for components, `translate()` / `formatFor()` for pure code,
 * the language store, and display names of built-in holidays and categories.
 * See docs/features/languages.md.
 */
export { useT } from './useT'
export { useFormat } from './useFormat'
export { formatFor, type Format, type HoursFormatOptions } from './format'
export { translate, translatorFor, currentT, DICTIONARIES } from './translate'
export {
  useLanguage,
  getLanguage,
  applyLanguage,
  readCachedLanguage,
  useApplyLanguage,
  systemLanguage
} from './languageStore'
export {
  holidayDisplayName,
  categoryDisplayName,
  subPositionKindName,
  subPositionListTitle
} from './displayNames'
export type { Language, MessageKey, MessageParams, Messages, Translate } from './types'
