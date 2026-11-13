/** `useT()`: the `t(key, params?)` function for components; re-renders on a language change. */
import { useLanguage } from './languageStore'
import { translatorFor } from './translate'
import type { Translate } from './types'

export function useT(): Translate {
  return translatorFor(useLanguage())
}
