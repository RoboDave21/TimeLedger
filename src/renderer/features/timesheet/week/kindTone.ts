/**
 * The CSS class that gives an element the colours of a kind of a day
 * (variables --kind-bg / -border / -fg / -dot, see kindTone.module.css).
 */
import { DAY_KIND_TONES, type DayKindTone } from '../logic/kindTones'
import type { DayKind } from '../logic/dayKinds'
import styles from './kindTone.module.css'

/** Class of a tone (also the holiday grey of a collapsed week). */
export function toneClass(tone: DayKindTone | 'holiday'): string {
  return styles[tone] ?? ''
}

/** Class of a kind's tone. */
export function kindClass(kind: DayKind): string {
  return toneClass(DAY_KIND_TONES[kind])
}

/** Class of a small dot in the kind's colour (use with kindClass). */
export const kindDotClass = styles.dot ?? ''
