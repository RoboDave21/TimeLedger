# TimeLedger - instructions for AI assistants

TimeLedger is a Windows desktop app (Electron + React + TypeScript) for recording
working hours, assigning them to projects and preparing SAP bookings. The owner is
not a programmer: explain changes in plain language and keep the code easy to follow.

## Read this first, and only this

1. This file.
2. `docs/CODEMAP.md` - tells you which files belong to which feature. Use it to open
   only the files your change touches.
3. The feature doc it points to (`docs/features/<feature>.md`) if you change behaviour.

Read `docs/ARCHITECTURE.md` and `docs/CONVENTIONS.md` when you add new files or new
kinds of logic. **Do not read `docs/history/` by default** - it is a decision log for
"why is it like this?" questions and costs tokens for no benefit otherwise.

If you are the chat that plans the work with the owner (not one that implements a
given task), also read `docs/OPEN-WORK.md`: what is still open, in which order, and how
the planning and review routine works.

## Hard rules

- **Languages:** the app is bilingual (English and German). Code, comments, docs and
  translation keys are English. Every user-visible text goes through the dictionaries
  (`src/renderer/i18n/en/` and `de/`, `useT()`), always in both languages; numbers and
  dates go through the formatters (`useFormat()`, `HoursValue`). User data is never
  translated. German wording follows the glossary in `docs/features/languages.md`.
  `npm test` fails on hard-coded UI text. (The owner chats in German; answer in the
  language you are addressed in.)
- **No company data in the repo.** Project names, PSP elements, personnel numbers,
  real clock times: these live only in the user's data folder. `private/` is
  git-ignored reference material; never copy its contents into tracked files. Use
  fictitious data (`src/shared/demo/`) for tests and examples.
- **Units:** never store hours as floating point. Use `Hc` (hundredths of an hour)
  and `ClockMinutes`. See `docs/CONVENTIONS.md`.
- **Small files:** one concern per file, aim for under ~200 lines. Split before a
  file grows large. Shared logic goes to `src/shared/` (pure TypeScript, no
  Electron/React/Node imports) or `src/renderer/ui/` (reusable components).
- **Keep the docs true.** When you change behaviour, update the feature doc. When you
  add/move/delete files, update `docs/CODEMAP.md`. When you make a non-obvious
  decision, add a dated entry to `docs/history/<feature>.md`.
- **Dependencies:** do not add npm packages without a clear need; say so when you do.

## Workflow for every change

```
npm run typecheck   # must pass
npm test            # must pass
npm run build       # must pass before committing
```

Then commit with a clear message and **push to `origin main`** - the owner wants every
finished change committed and pushed immediately.

## Commands

| Command             | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `npm run dev`       | Start the app in development mode (hot reload, uses `.dev-data/`) |
| `npm run dev:web`   | UI only in a browser with demo data (no Electron), port 5199      |
| `npm test`          | Run unit tests (Vitest)                                         |
| `npm run typecheck` | TypeScript check for all processes                              |
| `npm run build`     | Typecheck + production build into `out/`                        |
| `npm run dist`      | Build Windows installer + portable exe into `release/`          |
| `npm run analyze:sap -- <folder> [<settings.json>]` | Aggregates of old SAP time statements (developer tool, prints only; `docs/features/sap-history-analysis.md`) |
