/** The quiet tag of a holiday row: "gesetzlich", "frei laut Firma / KV" or "Arbeitstag", with a tooltip. */
import { Badge, Tooltip } from '@renderer/ui'
import { useT } from '@renderer/i18n'
import lists from '../../parts/lists.module.css'

export type HolidayKind = 'statutory' | 'company' | 'working'

export function HolidayKindTag({ kind }: { kind: HolidayKind }) {
  const t = useT()
  const text = t(`holidaySettings.${kind}`)
  if (kind === 'working')
    return (
      <span className={lists.tagWrap}>
        <Badge>{text}</Badge>
      </span>
    )
  const tip = t(
    kind === 'statutory' ? 'holidaySettings.statutoryTip' : 'holidaySettings.companyTip'
  )
  return (
    <Tooltip content={tip} describe={false}>
      <span className={lists.tagWrap} tabIndex={0} role="img" aria-label={`${text}: ${tip}`}>
        <Badge tone={kind === 'statutory' ? 'info' : 'neutral'}>{text}</Badge>
      </span>
    </Tooltip>
  )
}
