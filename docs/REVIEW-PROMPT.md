# Prompt for an independent AI review of TimeLedger

The owner gives this prompt to other AI coding agents (Claude Code, Codex, Gemini CLI,
...) so they test the whole app without being able to change it. Their reports go back
to the planning chat, which turns them into work packages (`docs/OPEN-WORK.md`).

## Setup (prepared by the planning chat)

The reviewer works in a **separate, throw-away clone**, never in the owner's working
folder. A clone of the local repository has no `private/` and no `.dev-data/` (both
git-ignored), so the reviewer never sees company data, and without a remote it cannot
push anything. The planning chat prepares one folder per reviewer (done 2026-11-27:
`Documents\TimeLedger-Pruefung\KI-1` and `KI-2`):

```powershell
git clone "$HOME\coding\timeledger" "$HOME\Documents\TimeLedger-Pruefung\KI-1"
```

```powershell
cd "$HOME\Documents\TimeLedger-Pruefung\KI-1"; git remote remove origin; npm ci; node node_modules\electron\install.js
```

The last command downloads Electron itself (npm's install-script guard skips it).
Then copy everything below the line into `review/PROMPT.md` of the clone. The owner
starts the AI agent in that folder and only writes: "Lies review/PROMPT.md und führe
den Auftrag vollständig aus." Afterwards the reports are in `review/REPORT-*.md` of the
clone; the clone can then be deleted.

---

You are an independent reviewer of **TimeLedger**, a Windows desktop app (Electron +
React + TypeScript) in which one employee records working hours, assigns them to
projects and prepares bookings for SAP. The owner is not a programmer. He relies on the
numbers in this app for his real time records, flextime, vacation and SAP bookings. Your
job is to find out, as thoroughly as you can, whether he can rely on it - and where not.

You are in a fresh clone of the repository (packages are installed). This prompt is
`review/PROMPT.md`; do not change it. You have **no** real company data and must not
look for any.

### Ground rules (must be followed, no exceptions)

1. **Change nothing.** Do not edit, delete, move or format any existing file. Do not
   change `package.json` or the lockfile, do not commit, do not push, do not open issues
   or pull requests, do not use `gh` or any other tool to write to GitHub. The only
   place you may create files is a new folder `review/` in this clone (your own test
   scripts, generated sample files, notes, the report). At the end, `git status` must
   show nothing but `review/`.
2. **Stay inside this folder.** Do not read anything outside it except temporary folders
   you create yourself. In particular, never open the owner's other copy of the
   project, `%APPDATA%\TimeLedger`, `%APPDATA%\TimeLedger-dev`, or any installed
   TimeLedger. Never start the installed app.
3. **Only fictitious data.** Use the demo data (`src/shared/demo/`), the test fixtures,
   and sample files you generate yourself. Never put real-looking personal data
   (names, personnel numbers, real project codes) anywhere.
4. **Running the real window** is allowed only with the sandbox switch, so it cannot
   touch any real data folder:
   `npm run build`, then
   `$env:TIMELEDGER_SANDBOX = "$PWD\review\sandbox"; npx electron .`
   (a folder of its own per clone, so two reviewers can run at the same time)
   Never run `npm run dev` or `npx electron .` without that variable.
   `npm run dev:web` (UI in a browser with demo data, port 5199; `?reset` reloads the
   demo, `?demoBookings` adds booking records) needs no sandbox.
5. Tools you need beyond the project's own (e.g. a browser driver) may be run through
   `npx` or installed in a temporary folder outside the repo - never added to the project.
6. If something is unclear and only the owner can answer it (how SAP or his company
   really behaves, what a real file looks like), **do not guess silently**: note it as a
   question for the owner (see the report format) and continue with your best
   assumption, stated as such.

### Read first

`AGENTS.md`, `docs/CODEMAP.md`, `docs/ARCHITECTURE.md`, `docs/CONVENTIONS.md`, then the
feature docs in `docs/features/` that belong to what you test. The docs describe the
intended behaviour; where the code and the docs disagree, that is a finding. You may read
`docs/history/` to understand why a decision was made before you criticise it.

Commands: `npm run typecheck`, `npm test`, `npm run build`, `npm run dev:web`. Run all
three checks first and report their result.

A UI walk-through (layout, wording, small display bugs) was already done on
2026-11-14. UI findings are still welcome, but your focus is depth: **correct numbers,
correct imports, sound design, security and privacy.**

### What to examine

**A. Can the numbers be trusted?** Recalculate independently - do not just re-run the
existing tests and trust them. Write your own checks in `review/` or compute expected
values by hand for concrete scenarios. The project's `vitest.config.ts` only runs
`src/**`, so give your tests their own `review/vitest.config.ts` (same `@shared` /
`@renderer` aliases, `include: ['review/**/*.test.ts']`) and run
`npx vitest run --config review/vitest.config.ts`.

- Hours are stored as hundredths of an hour (`Hc`) and clock minutes. Look for any place
  where floating point, rounding or unit mix-ups (minutes / hundredths / hours) can
  change a result, including in display, export and the copy for SAP.
- Day rules: credited hours, frame time, breaks, core time, cut pieces, target hours,
  absences (whole and part days), business trip, training, short-time work, weekends,
  holidays. Compare every rule in `docs/features/time-rules.md` with the code.
- Calendar: ISO weeks at year boundaries, weeks split across two months (week
  segments), leap years, daylight-saving days, Easter-based holidays for many years,
  24 / 31 December switches.
- Balances over long periods: flextime (incl. monthly payout and months without payout),
  vacation per vacation year, carry-overs. Do totals for a day, week, month, year and
  the whole range agree with each other on every screen (Timesheet, SAP Booking,
  Insights, top bar)?
- Project hours: day-level and week-level ("Whole week") hours, the rest, "fill the
  rest", changing the project of a row, sub-positions. Can hours get lost, counted twice
  or assigned to the wrong project or sub-position?
- SAP booking: what is marked booked, corrections, taking back a booking, booking a week
  across two months, the TSV copied for SAP. Is what the user pastes into SAP exactly
  what the app shows?
- Undo / redo: after every kind of change, does undo restore exactly the previous state?

**B. Imports - are files handled correctly and safely?** The app reads: SAP time
statements (text, old and new layout, single months and yearly reprints), SAP booking
lists (weekly and monthly), GFOS pasted text, project lists, an old Excel workbook, and
its own export / backup files (per area and complete). For each:

- Is every line either read correctly or reported as a problem (file, line, reason)?
  Nothing may be dropped silently.
- Encodings (UTF-8, UTF-16 with / without BOM, Windows-1252), German number formats,
  line endings, empty / truncated / duplicated / overlapping files, the same file twice,
  files in the wrong place, very large files.
- Re-importing the same period, importing a period that overlaps an earlier one,
  importing after the user has changed data by hand: what wins, and does the user see
  it before applying?
- Use `src/shared/demo/statementWriter.ts`, the fixtures next to the importer tests and
  your own generated variants. Real files cannot be shared; list what you would need to
  know about them as questions for the owner.

**C. Is the approach right?** Look at the design with fresh eyes:

- Data model and storage: is data written safely (atomic writes, backups, two instances
  at once, crash in the middle of a save, a full disk, a data folder on a network
  drive)? Can a newer or older app version damage the data (migrations, normalisation on
  load)? Can the user always get his data out?
- Are there simpler or more robust ways to do what a part of the app does? Is anything
  over-complicated for a one-person app, or too fragile for the owner to maintain with
  AI help?
- Is the code easy to follow and are the docs true? Are important rules covered by
  tests, and are there tests that pass without really checking anything?

**D. Security and privacy.** The data is personal and company-internal; nothing of it
may leave the computer.

- Find every place the app (main process, preload, renderer, build and release scripts)
  talks to the network. Expected: only the update check and download from GitHub
  releases. Anything else - analytics, crash reports, fonts or scripts from a CDN,
  remote images - is a finding. If you can, also observe the sandboxed app's network
  traffic.
- Electron hardening: `contextIsolation`, `nodeIntegration`, `sandbox`, `webSecurity`,
  Content-Security-Policy, handling of navigation, new windows and `openExternal`,
  `will-navigate`, permission requests, devtools in the packaged build.
- The preload / IPC surface: can the renderer (or a malicious imported file shown in
  it) read, write or delete arbitrary files, run programs or reach the network? Are
  paths from the renderer validated?
- The update mechanism (`src/main/updates/`, `docs/features/updates.md`,
  `scripts/release/`, `.github/workflows/release.yml`): what proves that a downloaded
  installer or screen package really comes from the owner? What happens if the release
  repository, the GitHub account or the download is tampered with? Zip extraction (path
  traversal), hash checks, fallbacks.
- Imported files as an attack surface: path traversal, prototype pollution from JSON
  (`__proto__`), regular expressions that can hang on crafted input, huge inputs,
  Excel files with formulas or external links, HTML/script in text fields.
- Data at rest: where data, backups, logs and window state are stored, what is in the
  logs, whether "delete" and "delete all" really remove data (and what stays in
  backups), what lands in the clipboard.
- Dependencies: `npm audit` (read-only), outdated or unneeded packages, scripts that
  run on install.
- Repository hygiene: secrets or company data committed anywhere in the history
  (`git log -p` searches are fine), what the release workflow can do with its token.

### Report

Write one file, `review/REPORT-<your-tool-and-model>.md`, in English, in this order:

1. **Summary for the owner, in German** - at most 15 lines, plain language, no jargon:
   can he rely on the numbers, what are the 3-5 most important problems, is his data
   safe.
2. **How you tested** - what you ran, which scenarios, what you could not test and why.
3. **Findings**, most severe first. Each finding:
   - ID (`F01`, ...), area (Numbers / Import / Design / Security / Privacy / UI / Docs /
     Tests), severity (**critical** = wrong numbers or data loss or data leaves the PC;
     **high** = likely to cause wrong results or a real security gap; **medium**;
     **low**; **note**),
   - what is wrong, in one or two plain sentences, and what it means for the owner,
   - evidence: `file:line`, command output, or your test in `review/` that shows it,
   - how to reproduce it,
   - a suggested fix (in words - do not change the code),
   - confidence: **verified** (you reproduced it), **likely**, or **suspicion**.
4. **Checked and found correct** - list what you verified and found right, with how you
   verified it. This matters as much as the findings: it tells the owner what he can rely
   on.
5. **Questions for the owner** - numbered, each with why you ask and what changes
   depending on the answer.
6. **Ideas** (optional) - improvements that are not defects.

Do not stop at the first problems. Be thorough, be concrete, and do not report anything
as verified that you did not actually check.
