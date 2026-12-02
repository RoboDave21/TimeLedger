/**
 * The icon of each kind of a day, for a badge in a column too narrow for its
 * name (round AA3): the badge keeps its colour and shows the icon; the name is
 * in the day's tooltip and for screen readers. The same icons as Settings uses
 * for vacation (palm) and flextime (hourglass).
 */
import {
  Briefcase,
  Building2,
  CalendarOff,
  ClockArrowDown,
  GraduationCap,
  Hourglass,
  House,
  Palmtree,
  Stethoscope,
  Thermometer,
  type LucideIcon
} from 'lucide-react'
import type { DayKind } from '../logic/dayKinds'

export const KIND_ICONS: Record<DayKind, LucideIcon> = {
  office: Building2,
  homeoffice: House,
  businessTrip: Briefcase,
  training: GraduationCap,
  vacation: Palmtree,
  flextime: Hourglass,
  shortTime: ClockArrowDown,
  doctor: Stethoscope,
  sick: Thermometer,
  other: CalendarOff
}
