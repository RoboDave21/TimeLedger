# TimeLedger

Desktop app for recording working hours, assigning them to projects and preparing
SAP bookings. Windows, Electron, no administrator rights needed.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Built for people who clock in and out in one system (for example GFOS), book their hours
onto projects in SAP, and are tired of doing the arithmetic between the two by hand.

## What it does

- Records clock-in / clock-out times per day (typed in or pasted from the time system).
- Calculates credited hours the way the time system does (frame time, break rules).
- Lets you assign each day's hours to projects, several weeks at a glance.
- Tracks flextime balance and remaining vacation.
- Produces the SAP booking table for a day, week, month or any period, ready to
  copy and paste, and remembers what has already been booked.
- Shows statistics about where the time went.

## Getting started (development)

Requires [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev        # start the app
```

Other commands are listed in `AGENTS.md`.

To try the real window next to an already running development instance (which owns
`.dev-data`), give the second one its own folders with the development-only sandbox
switch (see `docs/features/data-storage.md`):

```
npm run build
$env:TIMELEDGER_SANDBOX = "$env:TEMP\timeledger-sandbox"; npx electron .
```

## Building the installer

```
npm run dist
```

Creates `release/TimeLedger-Setup-<version>.exe` (per-user installer) and
`release/TimeLedger-Portable-<version>.exe` (no installation at all). Nothing is
uploaded and such a copy never looks for updates. Releases with automatic updates:
`docs/RELEASING.md`.

The app icon is drawn as SVG in `build/`. After changing it, regenerate the icon
files (see `docs/DESIGN.md`, "App icon"):

```
npm run icons
```

## Documentation

- `AGENTS.md` - entry point for AI assistants working on the code
- `docs/CODEMAP.md` - which file does what
- `docs/ARCHITECTURE.md` - how the parts fit together
- `docs/CONVENTIONS.md` - coding rules
- `docs/features/` - one document per feature
- `docs/history/` - why things were decided the way they were

## Your data

All data is stored as plain JSON files in one folder (see Settings -> Data in the
app). Nothing is sent anywhere. Back up or sync that folder as you like.

## Contributing

Bug reports, ideas and pull requests are welcome. Please open an issue first for larger changes.

## License

[MIT](LICENSE)
