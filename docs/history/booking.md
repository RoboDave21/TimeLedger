# Booking - decision history

## 2026-11-13 - Custom whole-month periods shift by months

`shiftPeriod` on a custom range of whole calendar months (e.g. Oct-Nov) moves to the
next whole months (Dec-Jan) instead of by the day count (61 days), which would land
on odd dates. Other custom ranges shift by their own length.

## 2026-11-13 - Unknown projects are left out of the booking table

Allocations to a project id that no longer exists produce an `unknownProject` warning
and are excluded from lines and items (there is no receiver to book to). Lines with
an empty code are kept and warned as `missingCode`, so the user sees the hours.

## 2026-11-13 - "Booked more than allocated" only with onlyUnbooked

The warning is produced only in the "only unbooked" mode, where the subtraction
happens. In full mode the table simply shows the current allocations; the per-day
`changed` status (`dayBookingStatus`) shows the difference in both modes.

## 2026-11-13 - dayBookingStatus takes an optional date

The day status needs the date to look up bookings even when the day entry was
deleted after booking. Signature: `dayBookingStatus(entry, index, date = entry?.date)`.
A per-date view of the index is cached in a WeakMap per index object, so the index
must be treated as immutable (rebuild it with `bookedIndex` after changes).

## 2026-11-13 - Week labels use unpadded week numbers

`KW34`, `KW5` (not `KW05`), matching how the period is usually written in SAP texts.
Custom multi-week ranges across ISO years are labelled `KW52 2026-KW1 2027`.

## 2026-11-13 - Week-level hours are dated on the segment start

The owner wants to assign hours to a project for a whole week without choosing a
day, and such hours must not be spread over the days. They are stored per **week
segment** (the days of an ISO week inside one calendar month - a week spanning two
months has two segments) under the segment's first date. For bookings and
statistics they count as **dated on the segment start**: a booking period includes a
segment's week-level hours exactly when it contains that date. Booked items of
week-level hours carry `scope: 'week'`, so they are tracked apart from a day
allocation of the same project on the same date (old records without a scope are day
allocations). Unassigned hours of a booking period are computed per segment (worked
minus day allocations minus the segment's week-level hours), so week-level hours
fill the rest of the days they belong to. Considered: spreading them over the days
(rejected by the owner), dating them on the Thursday or the last day (rejected: the
start date is the stored key, and a month always contains the start of each of its
segments).
