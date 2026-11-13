# Code map

Where to find what. Open only the rows your change touches.
Keep this file up to date whenever files are added, moved or removed.

## Foundation

| Area                      | Files                                                         | Doc                     |
| ------------------------- | ------------------------------------------------------------- | ----------------------- |
| Data model (types)        | `src/shared/types/*.ts` (start at `index.ts`)                 | `docs/ARCHITECTURE.md`  |
| Factory defaults          | `src/shared/defaults.ts`                                      | -                       |
| Main <-> UI API contract  | `src/shared/ipc.ts`, `src/preload/index.ts`, `src/preload/api.d.ts` | `docs/ARCHITECTURE.md` |
| App window / startup      | `src/main/index.ts`                                           | -                       |
| UI entry                  | `src/renderer/index.html`, `src/renderer/main.tsx`, `src/renderer/app/App.tsx` | -      |
| Demo data                 | `src/shared/demo/demoData.ts`                                 | -                       |
| Build / tooling config    | `electron.vite.config.ts`, `vite.web.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `electron-builder.yml` | `README.md` |

## Features

_(filled in as features are built)_

| Feature | UI | Logic | Doc | History |
| ------- | -- | ----- | --- | ------- |
