# Design system

Read this before building or changing a screen. Code: `src/renderer/ui/` (generic
components, tokens) and `src/renderer/common/` (components that know hours and
projects). Live catalogue: the **UI gallery** view (sidebar, only in `npm run dev`
and `npm run dev:web`). Decisions: `docs/history/design.md`.

## Principles

- **A well-made ledger, not a dashboard.** Calm neutral surfaces, hairline borders,
  numbers are the heroes. No decoration that does not carry information.
- **Dense desktop feel.** Base text 13 px, controls 26/30 px high, 4 px grid, small
  radii (4-8 px). Design for 1440 x 900; 1100 x 700 must still work (min 1024 x 640).
- **Numbers:** always tabular digits, right-aligned in tables, shown via `HoursValue`
  (never format `Hc` by hand in a component). Values must not shift layout when they
  change.
- **One accent** (deep teal "ledger ink") only for the primary action, selection and
  focus. One `primary` button per area.
- **Colour has fixed meaning** (table below). Never use a semantic colour just for
  decoration, and never put meaning in colour alone - add text or an icon.
- **Keyboard first:** everything reachable with Tab, arrows inside groups, visible
  focus ring, Escape closes the top-most layer. Every clickable thing has a hover state.
- **Motion** 120-180 ms, only for feedback (fades, slide-ins). Respects
  `prefers-reduced-motion` (durations become 0).
- **Light and dark are equal.** Check every change in both (gallery has a switch).

## Tokens (`ui/styles/tokens.css`)

Feature CSS uses only these variables - never raw colours, font sizes or z-indexes.

| Group | Variables |
| ----- | --------- |
| Surfaces | `--color-bg` (behind cards, sidebar), `--color-surface` (cards, inputs), `--color-surface-raised` (floating), `--color-surface-muted` (table header), `--color-surface-sunken` (wells, tracks), `--color-hover`, `--color-pressed` (overlays for hover/press), `--color-backdrop` |
| Lines | `--color-border` (hairlines), `--color-border-strong` (input borders), `--border-hairline` (shorthand) |
| Text | `--color-text`, `--color-text-muted` (secondary), `--color-text-subtle` (captions, placeholders), `--color-text-disabled` |
| Accent | `--color-accent` (+ `-hover`, `-pressed`), `--color-accent-contrast` (text on accent), `--color-accent-fg` (accent text/icons), `--color-accent-bg` (selected rows, active nav), `--color-accent-border`, `--color-focus` |
| Semantic | `--color-{warning,danger,success,info,flextime}-{fg,bg,border,solid}`, `--color-holiday-{fg,bg,border}`, `--color-danger-solid-hover`, `--color-danger-contrast`, `--color-warning-contrast` (text on solid fills), `--color-dot-ring` |
| Type | `--font-sans`, `--font-mono`; sizes `--text-xs` 11, `-sm` 12, `-base` 13, `-md` 14, `-lg` 16, `-xl` 20, `-2xl` 26; `--weight-regular/medium/semibold`; `--leading-tight/normal` |
| Space | `--space-0-5` 2, `-1` 4, `-1-5` 6, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-8` 32, `-10` 40, `-12` 48 |
| Sizes | `--control-h-sm` 26, `--control-h-md` 30, `--icon-sm/md/lg`, `--sidebar-w`, `--sidebar-w-collapsed`, `--topbar-h` |
| Shape | `--radius-sm` 4, `-md` 6, `-lg` 8, `-full` |
| Elevation | `--shadow-popover`, `--shadow-modal`, `--shadow-drawer` (floating layers only) |
| Layers | `--z-sticky` < `--z-sidebar` < `--z-drawer` < `--z-modal` < `--z-popover` < `--z-toast` < `--z-tooltip` |
| Motion | `--duration-fast` 120 ms, `--duration-normal` 180 ms, `--ease-standard` |

Global helpers from `base.css`: class `num` (tabular digits), class `sr-only`
(screen-reader-only text), headings `h1`-`h4` pre-styled (h4 = small caps label).

## Colour meanings

| Tone | Means | Typical use |
| ---- | ----- | ----------- |
| `accent` | selected, primary | active nav item, selected row, primary button |
| `warning` (amber) | hours still to assign, needs attention | "To assign" chip, unassigned day |
| `danger` (red) | over-allocated, invalid, destructive | over-allocated day, input error, Delete |
| `success` (green) | complete, booked, positive balance | all assigned, booked in SAP, +flextime |
| `info` (blue) | vacation | vacation days and balance |
| `flextime` (violet) | flextime / time off in lieu | flextime days, flextime absence |
| `holiday` (quiet neutral) | holidays and weekends | calendar cells (backgrounds via `--color-holiday-bg`) |
| `neutral` | no special meaning | counts, archived, everything else |

Category colours come from the user's data (`Category.color`): only as small dots
or thin bars (`CategoryDot`), never as backgrounds or text colour.

## Components - `@renderer/ui`

| Component | For | Key props | Not for |
| --------- | --- | --------- | ------- |
| `Button` | actions | `variant` primary/secondary/ghost/danger, `size` sm/md, `icon`, `iconEnd`, `loading`, `block` | navigation links in text |
| `IconButton` | toolbar/row actions with only an icon | `icon`, `label` (required, = tooltip + aria), `shortcut`, `variant`, `pressed` | actions users won't recognise from the icon - use Button with text |
| `TextInput` | single-line text | `size`, `invalid`, `numeric`, `icon` | hours/times (use HoursInput/ClockInput) |
| `TextArea` | notes | `rows`, `invalid` | |
| `Select` | short fixed lists (<15) | `value`, `onChange(value)`, `options` | projects (ProjectPicker), 2-4 visible options (SegmentedControl) |
| `DateInput` | one date as `IsoDate` | `value`, `onChange(iso or null)`, `min`, `max` | |
| `HoursInput` | entering `Hc` | `value`, `onCommit(hc or null)`, `decimals`, `allowEmpty`, `size`, `invalid`; forwards `ref`, `onKeyDown`; while focused and untouched it follows outside value changes (undo) | display only (HoursValue) |
| `ClockInput` | entering a clock time (`ClockMinutes`) | same as HoursInput | durations |
| `Checkbox` | on/off inside forms and lists | `checked`, `onChange(bool)`, `label`, `indeterminate` | settings that apply at once (Switch) |
| `Switch` | settings that apply immediately | `checked`, `onChange`, `label` | choices confirmed by a Save button |
| `SegmentedControl` | 2-5 exclusive options, all visible | `value`, `onChange`, `options` (`icon`, `iconOnly`), `aria-label` | navigation between sections (Tabs) |
| `Tabs` | sections within one screen | `value`, `onChange`, `tabs` (`badge`), `idPrefix` | switching screens (sidebar) |
| `Field` | label + one control + hint/error | `label`, `hint`, `error`, `optional`, `inline` | groups of controls (use a heading) |
| `Combobox` | searchable picker in a popover | `getGroups(query)`, `getKey`, `renderItem`, `onSelect`, `trigger`, `footerAction` | projects (ProjectPicker does it) |
| `ComboboxPanel` | the same list inline (drawer, modal) | as Combobox without trigger | |
| `Badge` | small status label | `tone`, `icon`, `solid` | clickable things |
| `Card` | groups related content on a surface | `title`, `subtitle`, `actions`, `padding` none/sm/md | nesting cards; full-width page wrappers |
| `Divider` | separate groups | `orientation`, `label`, `spacing` | |
| `EmptyState` | nothing here yet / no results | `icon`, `title`, `text`, `action`, `size` | errors that need attention (Banner) |
| `Spinner` | something is loading | `size`, `label` | progress that takes > 5 s with known steps |
| `Kbd` | shortcut hint | `keys` "Ctrl+Z" | |
| `Table`, `Th`, `Td`, `Tr` | data tables | Table `maxHeight` (sticky header), `density`; Th/Td `numeric`; Td `muted`; Tr `selected`, `total`, `onClick` | layout grids |
| `Banner` | persistent inline message | `tone` info/warning/danger/success, `title`, `action`, `onDismiss` | feedback after an action (toast) |
| `StatTile` | KPI in a summary row | `label`, `value` (use HoursValue), `sub`, `tone`, `icon` | long lists of figures (Table) |
| `Tooltip` | short hint on hover/focus | `content`, `shortcut`, `placement`, `describe` | essential info (not seen on touch/SR) |
| `Popover` | small anchored panel | `open`, `onClose`, `anchor` (element or point), `placement`, `initialFocus` | forms with many fields (Modal/Drawer) |
| `Menu`, `DropdownMenu`, `useContextMenu` | command lists | items: `label`, `icon`, `shortcut`, `tone: 'danger'`, `disabled`, `{ type: 'separator' }` | choosing a value (Select/Combobox) |
| `Modal` | blocking dialog | `open`, `onClose`, `title`, `description`, `footer`, `size` sm/md/lg; mark first field `data-autofocus` | yes/no questions (`confirm`), side editing (Drawer) |
| `Drawer` | side panel next to a list | `open`, `onClose`, `title`, `subtitle`, `footer`, `width`, `modal` (default false) | |
| `confirm()` | yes/no question, returns `Promise<boolean>` | `title`, `message`, `confirmLabel`, `cancelLabel`, `tone: 'danger'` | when undo exists - prefer acting + toast with Undo |
| `toast.*` | short feedback after an action | `toast.success/error/info(text, { action, duration })` | errors the user must fix (Banner/Field error) |

Helpers also exported: `cx(...)` (class names), `matchesAllWords`/`queryWords`
(search rule of all pickers), `hasModalLayer()`, types `Tone`, `Placement`,
`PopupTriggerProps` (props for custom triggers: spread onto your button).

## Components - `@renderer/common`

| Component | For | Key props |
| --------- | --- | --------- |
| `HoursValue` | every displayed `Hc` | `hc`, `decimals`, `trimZeros`, `showPlus`, `unit`, `toneBySign`, `tone`, `dimZero`, `zeroText` |
| `CategoryDot` | category marker | `category` or `color`, `size` |
| `ProjectLabel` | a project anywhere in the UI | `project`, `category?`, `showCode`, `hideDot` (archived = muted + icon) |
| `ProjectPicker` / `ProjectPickerPanel` | choosing a project | `onSelect(id)`, `recentIds`, `excludeIds`, `includeArchived`, `onCreate(query)`, `trigger` |
| `ProjectFormDialog` | create a project (e.g. from the picker's "Create project") or edit one: name, SAP code, category, pinned | `onClose`, `project` (edit mode), `initialName`, `initialCategoryId`, `onSaved(id)`; mount only while open |
| `SaveIndicator` | save status | `compact` |
| `TopBarActions` | put view controls into the top bar | children |

## Writing a screen - checklist

1. Layout with plain CSS Modules using tokens; the content area already has page
   padding (see `docs/features/app-shell.md`).
2. Hours: `HoursInput` to edit, `HoursValue` to show. Clock times: `ClockInput`.
3. Projects: `ProjectLabel` to show, `ProjectPicker` to choose.
4. Destructive action: `confirm({ tone: 'danger' })`, or do it and offer Undo in a toast.
5. Empty and loading states: `EmptyState`, `Spinner`.
6. Check the screen in light and dark, at 1440 x 900 and 1100 x 700, keyboard only.
