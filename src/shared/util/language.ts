import type { Language, LanguageSetting } from '../types'

/**
 * Language basics that pure code needs: which UI language a setting means,
 * and how numbers are written in it (German decimal comma, "42 %").
 */

/**
 * The UI language for a setting: an explicit 'en' / 'de' wins; 'system'
 * means German when the system language starts with "de" (de, de-AT, de-DE,
 * ...), otherwise English.
 */
export function resolveLanguage(setting: LanguageSetting, systemLanguage: string): Language {
  if (setting === 'en' || setting === 'de') return setting
  return systemLanguage.trim().toLowerCase().startsWith('de') ? 'de' : 'en'
}

/** Decimal separator of a language: "8,5" in German, "8.5" in English. */
export function decimalSeparator(lang: Language): ',' | '.' {
  return lang === 'de' ? ',' : '.'
}

/** A whole percentage: "42%" in English, "42 %" (non-breaking space) in German. */
export function formatPercent(pct: number, lang: Language): string {
  const n = Math.round(pct)
  return lang === 'de' ? `${n} %` : `${n}%`
}
