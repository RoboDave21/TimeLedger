# History: foundation (stack, data model, repo layout)

## 2026-11-13 - Initial architecture

**Origin.** TimeLedger replaces an Excel workbook that recorded clock times copied
from the GFOS time system, let the user assign each day's hours to projects, and
produced a copy-paste table for SAP bookings. Only the workbook's *functions* were
carried over; the UI was designed from scratch.

**Stack: Electron + React + TypeScript (electron-vite).** The work PC only allows
per-user installs without admin rights, which Electron supports. TypeScript catches
mistakes early, important because the owner is not a programmer and relies on AI
assistants for changes.

**JSON files instead of a database.** The data set is tiny, a database would add a
native module (install problems on a locked-down PC) and hide the data. JSON files
are readable, easy to back up and can be synced with any file-sync tool.

**Integer units (`Hc`, `ClockMinutes`).** The Excel summed floating point hours and
needed ROUNDDOWN workarounds. The time system itself sums minutes and rounds to two
decimals; integers reproduce its numbers exactly.

**Rule-based credited hours with manual override.** In Excel the break deduction was
typed in by hand. Comparing clock times with the official SAP time statement showed
fixed rules (frame time 06:45-19:00, 30 min minimum break Mon-Thu, none on Friday,
only gaps around midday count as break). These are implemented as configurable
settings; `workedOverrideHc` covers the rare days where HR corrected the result.

**Weeks as cards with projects as rows.** The Excel had one column per project (about
350, mostly hidden). Showing only the projects used in a week as rows keeps the view
small while preserving what the owner liked: several weeks visible at once.

**Booking ledger.** Excel could not remember what had already been entered in SAP.
`BookingRecord` stores each exported booking so the app can show unbooked hours and
flag days changed after booking.

**No company data in the repository.** Projects and hours arrive via import from the
old workbook or manual entry and stay in the data folder.

**Documentation split.** `AGENTS.md` + `docs/CODEMAP.md` are the cheap entry points;
feature docs describe behaviour; `docs/history/` holds reasoning and is read on
demand only. Goal: any AI assistant can continue the project with few tokens.
