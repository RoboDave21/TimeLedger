/**
 * "Only learn the spellings" (sketch round Y, A3): when the files show a
 * receiver in another spelling than the project has for that month (AG /
 * MAG), TimeLedger can remember from them which spelling SAP had when -
 * without changing any hour. Files that were all imported before say so
 * ("These 27 files are imported already (Jan 2024 – Oct 2026)") and the
 * button is the main one; otherwise a quiet line with a secondary button.
 * Not shown when nothing would be learned (`plan.learnable`).
 */
import { monthKeyOf } from '@shared/projects'
import type { SapBookingsInput, SapBookingsPlan } from '@shared/importers'
import { monthText } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { useSapBookingsCommands } from '../useSapBookingsCommands'

export interface SapLearnSpellingsProps {
  plan: SapBookingsPlan
  input: SapBookingsInput
}

export function SapLearnSpellings({ plan, input }: SapLearnSpellingsProps) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapBookingsCommands()
  const ranges = plan.files.flatMap((f) => (f.range ? [f.range] : []))
  if (!plan.learnable || ranges.length === 0) return null
  const allKnown = plan.files.every((f) => f.idle || f.skipped || f.earlierImports.length > 0)
  const from = ranges.map((r) => r.from).sort()[0]
  const to = ranges.map((r) => r.to).sort()[ranges.length - 1]
  const range = fmt.range(
    monthText(fmt, monthKeyOf(from), 'short'),
    monthText(fmt, monthKeyOf(to), 'short')
  )
  const count = plan.changes.spellings.length
  const files = input.files.length
  const projects = count === 1 ? t('spellings.learnCountOne') : t('spellings.learnCount', { count })
  return (
    <Banner
      tone="info"
      title={
        allKnown
          ? files === 1
            ? t('spellings.learnAllKnownOne', { range })
            : t('spellings.learnAllKnown', { count: files, range })
          : undefined
      }
      action={
        <Button
          size="sm"
          variant={allKnown ? 'primary' : 'secondary'}
          onClick={() => commands.learnSpellings(input)}
        >
          {t('spellings.learnButton')}
        </Button>
      }
    >
      {allKnown ? projects : `${t('spellings.learnHint')} ${projects}`}
    </Banner>
  )
}
