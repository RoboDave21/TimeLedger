/**
 * The language the UI is shown in. `settings.ui.language` ('system' | 'en' |
 * 'de') is resolved with the system language (navigator.language) and kept
 * in a tiny store, so every component using `useT()` / `useFormat()`
 * re-renders when it changes. Like the theme, the last preference is cached
 * in localStorage and applied in main.tsx before the first paint; it also
 * sets <html lang>.
 */
import { useEffect } from 'react'
import { create } from 'zustand'
import type { Language, LanguageSetting } from '@shared/types'
import { resolveLanguage } from '@shared/util'

const STORAGE_KEY = 'timeledger.language'

export const useLanguageStore = create<{ language: Language }>()(() => ({ language: 'en' }))

/** The language shown right now (outside React). */
export function getLanguage(): Language {
  return useLanguageStore.getState().language
}

/** The language shown right now; re-renders the component when it changes. */
export function useLanguage(): Language {
  return useLanguageStore((s) => s.language)
}

function isSetting(v: unknown): v is LanguageSetting {
  return v === 'system' || v === 'en' || v === 'de'
}

export function systemLanguage(): string {
  return typeof navigator === 'undefined' ? '' : (navigator.language ?? '')
}

export function readCachedLanguage(): LanguageSetting {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return isSetting(v) ? v : 'system'
  } catch {
    return 'system'
  }
}

/** Shows the UI in the language of `pref` and remembers the preference. */
export function applyLanguage(pref: LanguageSetting): Language {
  const language = resolveLanguage(pref, systemLanguage())
  if (typeof document !== 'undefined') document.documentElement.lang = language
  if (getLanguage() !== language) useLanguageStore.setState({ language })
  try {
    localStorage.setItem(STORAGE_KEY, pref)
  } catch {
    // Storage may be unavailable; the language still applies for this session.
  }
  return language
}

/** Keeps the UI language in sync with `pref` (null = data not loaded yet, keep the cached one). */
export function useApplyLanguage(pref: LanguageSetting | null): void {
  useEffect(() => {
    if (pref === null) return
    applyLanguage(pref)
    if (pref !== 'system') return
    const onChange = (): void => void applyLanguage('system')
    window.addEventListener('languagechange', onChange)
    return () => window.removeEventListener('languagechange', onChange)
  }, [pref])
}
