/**
 * Names that come from stored data but have built-in defaults. A built-in
 * holiday or category is shown translated while its stored name is still the
 * English default; once the user renamed it (or for anything the user added)
 * the stored name is shown as it is. User data is never translated otherwise.
 */
import { builtInHolidayKey } from '@shared/calendar'
import { CATEGORY_IDS, defaultCategories } from '@shared/defaults'
import type { Category, Holiday, Language, SubPositionKind } from '@shared/types'
import { translate } from './translate'

/** The holiday's name in `lang` ("Ostermontag") or its stored name when user-made. */
export function holidayDisplayName(holiday: Holiday, lang: Language): string {
  const key = builtInHolidayKey(holiday)
  return key ? translate(lang, `holidays.${key}`) : holiday.name
}

type CategoryKey = keyof typeof CATEGORY_IDS

const DEFAULT_NAMES = new Map(defaultCategories().map((c) => [c.id, c.name]))
const KEY_BY_ID = new Map(
  (Object.entries(CATEGORY_IDS) as [CategoryKey, string][]).map(([key, id]) => [id, key])
)

/** The category's name in `lang` ("Entwicklung") or its stored name when renamed or user-made. */
export function categoryDisplayName(category: Category, lang: Language): string {
  const key = KEY_BY_ID.get(category.id)
  if (!key || DEFAULT_NAMES.get(category.id) !== category.name) return category.name
  return translate(lang, `categories.${key}`)
}

/**
 * The projects of one list of Settings > Sub-positions (internally a "kind"),
 * from its first receiver beginning ("AF projects" / "AF-Projekte"); "New
 * list" while it has none. The beginning itself is user data and stays as it is.
 */
export function subPositionKindName(kind: SubPositionKind, lang: Language): string {
  const prefix = kind.prefixes[0]
  return prefix
    ? translate(lang, 'subPositions.settings.kindName', { prefix })
    : translate(lang, 'subPositions.settings.kindNameEmpty')
}

/**
 * The heading of one list in Settings > Sub-positions, from all its receiver
 * beginnings: "Sub-positions for AF / MAF" ("New list" while it has none).
 */
export function subPositionListTitle(kind: SubPositionKind, lang: Language): string {
  return kind.prefixes.length > 0
    ? translate(lang, 'subPositions.settings.listTitle', { prefixes: kind.prefixes.join(' / ') })
    : translate(lang, 'subPositions.settings.listTitleEmpty')
}
