/**
 * Language switch in the sidebar footer: a small button that opens a menu
 * with System / English / Deutsch (the current choice is checked). Changing
 * it is a normal settings change (`updateUi`, one undo step) and switches
 * the whole UI at once. Language names are always shown in their own language.
 */
import { Languages } from 'lucide-react'
import type { LanguageSetting } from '@shared/types'
import { updateUi, useSettings } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import { DropdownMenu, IconButton, type MenuEntry, type Placement } from '@renderer/ui'

const OPTIONS: readonly LanguageSetting[] = ['system', 'en', 'de']

export function LanguageMenu({ tooltipPlacement }: { tooltipPlacement: Placement }) {
  const setting = useSettings().ui.language
  const language = useLanguage()
  const t = useT()
  const name = (s: LanguageSetting): string =>
    s === 'system'
      ? t('shell.languageSystem', { language: t(`common.languageNames.${language}`) })
      : t(`common.languageNames.${s}`)
  const items: MenuEntry[] = OPTIONS.map((s) => ({
    label: s === setting ? `${name(s)} ✓` : name(s),
    onSelect: () => updateUi({ language: s })
  }))
  const label = t('shell.languageLabel', { current: name(setting) })
  return (
    <DropdownMenu
      items={items}
      placement={tooltipPlacement === 'right' ? 'right-end' : 'top-start'}
      aria-label={label}
      trigger={(p) => (
        <IconButton
          {...p}
          icon={Languages}
          label={label}
          size="sm"
          tooltipPlacement={tooltipPlacement}
        />
      )}
    />
  )
}
