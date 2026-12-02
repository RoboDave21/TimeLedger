/**
 * The one small quiet mark of a day head, in the title line before the
 * weekday: a cup when only the break rule deducted time, a clock when time
 * outside the frame was not credited or the core time was not covered
 * (logic/dayMark.ts); the "SAP" mark when the day keeps SAP's value where it
 * differs from the rules (logic/sapMark.ts); the pencil when time was
 * credited by hand. Its tooltip has one line per item; while it is hovered
 * the day's own tooltip steps back (`onHover`).
 */
import { Clock3, Coffee } from 'lucide-react'
import { ManualMark, SapMark } from '@renderer/common'
import { Tooltip } from '@renderer/ui'
import { TipLines } from './HeadCell'
import cell from './DayHeadCell.module.css'

export interface DayMarkInfo {
  icon: 'break' | 'clock' | 'sap' | 'manual'
  lines: readonly string[]
}

export function DayMark({ mark, onHover }: { mark: DayMarkInfo; onHover: (on: boolean) => void }) {
  const Icon = mark.icon === 'break' ? Coffee : Clock3
  return (
    <Tooltip content={<TipLines lines={mark.lines} />} describe={false}>
      <span
        className={cell.ruleMark}
        data-mark={mark.icon}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
      >
        {mark.icon === 'sap' ? (
          <SapMark />
        ) : mark.icon === 'manual' ? (
          <ManualMark />
        ) : (
          <Icon size={12} aria-hidden />
        )}
      </span>
    </Tooltip>
  )
}
