# History: foundation (stack, data model, repo layout)

## 2026-11-27 - Hardening of the window, IPC and the exe (W4)

Two independent reviews of 0.5.2 found the window trusting its page too broadly. Now:
links only `https:` (the app has no external links today; `mailto:` not needed), all
browser permissions refused (the clipboard already went through IPC), every IPC call
checked for the main frame of the main window showing the loaded screen files
(`ipc/sender.ts`; a frame inside the page, another window or a foreign page gets a
refused call), no DevTools when packaged (`devTools: false`; the default menu stays, so
zoom / reload shortcuts are unchanged), the CSP tightened (`object-src`, `base-uri`,
`form-action 'none'`) and also sent as a header by main for `file:` pages: Electron 45
applies `webRequest.onHeadersReceived` to `file:` pages (tried: an inline script was
blocked without any meta tag), so a screen package cannot drop the policy by leaving
out the meta tag. Considered: refusing packages whose `index.html` lacks the exact meta
tag - weaker (the page could still change it later) and the header needs no parsing.
The header is not added to the dev server's page (Vite's dev page keeps its meta tag).

Electron fuses: no run-as-Node, no `NODE_OPTIONS`, no `--inspect`, code only from
`app.asar`, and **asar integrity on**. electron-builder 26 writes the integrity
resource into the Windows exe itself; tried: the unpacked exe starts, a copy with one
changed byte in `app.asar` stops with "ASAR Integrity Violation". It does not get in
the way of updates: electron-updater installs exe and `app.asar` together; screen
packages are outside `app.asar` (checked by SHA-512 instead); the key and the
fingerprint are written into `out/` before packing. `grantFileProtocolExtraPrivileges`
stays on: the app runs from `file:` pages. `TIMELEDGER_SANDBOX` is read by the app from
the environment (not a Node option) and only in development, so the fuses do not touch
it; the unpacked exe counts as installed and is tried with `--user-data-dir` instead.
Signed update manifests were left out on purpose (the owner decides later).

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
