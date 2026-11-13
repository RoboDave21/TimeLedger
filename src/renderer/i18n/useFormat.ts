/** `useFormat()`: number and date formatting in the UI language; re-renders on a language change. */
import { formatFor, type Format } from './format'
import { useLanguage } from './languageStore'

export function useFormat(): Format {
  return formatFor(useLanguage())
}
