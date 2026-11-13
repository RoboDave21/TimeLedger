import type { Allocation } from './day'
import type { IsoDate } from './units'

/**
 * Hours assigned to projects for a week segment as a whole, without a day,
 * keyed by the segment start date (the first date of a week within one
 * calendar month, see calendar/monthSegments.ts). Stored as
 * weekAllocations.json. Such hours are never spread over the days; for SAP
 * bookings and statistics they count as dated on the segment start.
 */
export type WeekAllocationsDoc = Record<IsoDate, Allocation[]>
