# Spec: one colour per kind of day (package V1, colours round 2)

Agreed with the owner on 2026-11-27 in the sketch chat V1. This is the brief for the
implementation package. Sketches in this folder (not committed by the sketch chat):

- `index.html` – the inventory (what clashes today), the colour proposal, Timesheet
  week and "The year in days" today vs. proposal, first home-office ideas A–D.
- `work-places.html`, `work-places-2.html` – rounds 2 and 3 for home office and
  business trip (E–H, I–K; all rejected, kept for reference).
- `work-places-3.html` – the final round; **variant J ("Hauch Grün") was chosen**.

## 1. The problem (inventory, short)

| Kind | Timesheet today | Insights "year in days" today | Finding |
| ---- | --------------- | ----------------------------- | ------- |
| Worked (office) | white (input cells) | grey fill (`--color-project-track`) | opposite of the Timesheet |
| Home office | grey `work` badge | not visible (only a count under "of which") | owner wants to see it |
| Business trip (+ passive travel) | grey `work` badge | only a count | owner wants to see it, prominently |
| Training | grey `work` badge | only a count | fine, stays |
| Vacation | blue | blue | fine |
| Flextime off (Zeitausgleich) | violet | violet | fine, but see colour blindness |
| **Short-time work (Kurzarbeit)** | **violet (= flextime)** | **violet (= flextime)** | **identical to Zeitausgleich** |
| Sick, doctor's visit | rosé | rosé | fine (same on purpose) |
| Other absence (old data) | grey | grey with edge | close to holiday / worked |
| Holiday (incl. 24 / 31 Dec) | grey column (`--color-holiday-bg`) | white with strong edge | grey vs. white |
| Weekend | grey column | not shown (`free`, transparent) | fine |

Colour blindness (simulated, Machado 2009, full severity): with today's marks,
vacation and flextime squares are almost identical for deuteranopia (ΔE 2.4);
the new marks below separate them by lightness (ΔE > 20).

Not affected: the year strip in the Timesheet (booked / open only), Insights charts
(project and category colours), the Check screen, StatTile / HoursValue / Badge uses
of `info` and `flextime` (vacation and flextime balances keep their colours).

## 2. The rule (for docs/DESIGN.md "Kinds of a day")

- **The colour of a day says which account pays it** (unchanged): blue vacation,
  violet flextime account, **olive short-time work (new, its own colour)**, rosé
  health (sick and doctor's visit share it), grey old "other absence".
- **Absences are strong:** in the year squares a clear fill with a darker edge; in the
  Timesheet a whole day off tints its column (unchanged).
- **Places of work are quiet, except travel:** an office day is white (as in the
  Timesheet); a home-office day is a **breath of green** (barely-there fill, no strong
  edge, it is only an info); a **business trip** is a clear **apricot** fill with edge
  (you are away, it should stand out). Training stays a grey badge, no colour.
- **A label (part of a day) has the same colour as a whole day of its kind:** the
  vacation badge = the vacation day, the home-office badge = the home-office square,
  and so on.
- **Holidays and weekends are the same grey everywhere** (Timesheet column, Insights
  square, collapsed week band).
- Home office and business trip never tint a Timesheet column (only absences do);
  only their badge carries the colour.
- **A day with both home office and a business trip shows the business trip;** the
  hover text names both.

## 3. Tokens (`src/renderer/ui/styles/tokens.css`)

Naming follows the existing `--color-kind-<tone>-{bg,border,fg,mark,dot}`:
bg = badge and whole-day tint, fg = text on bg, mark = square fill, dot = legend /
menu dot and the square's edge. Text on bg is AA (≥ 4.5) in both themes (measured:
home office 5.9 / 8.7, business trip 6.1 / 8.7, short-time 6.8 / 9.7).

### Changed

| Token | Light old → new | Dark old → new | Why |
| ----- | --------------- | -------------- | --- |
| `--color-kind-flextime-mark` | `#c9b5ee` → `#a48ad9` | `#5a4387` → `#7a60b5` | separate from vacation by lightness (colour blindness) |
| `--color-kind-flextime-dot` | `var(--color-flextime-solid)` → `var(--color-flextime-fg)` (`#6a3dae`) | unchanged (`#9b74e1`) | darker edge, light theme |
| `--color-kind-vacation-mark` | unchanged `#a9c8ee` | `#34598a` → `#2f5383` | dark: separate from flextime |
| `--color-kind-health-mark` | `#e4b5d2` → `#efc3dc` | `#713f63` → `#5a3150` | separate from flextime |
| `--color-kind-other-mark` | `#cfd5dc` → `#b4bcc5` | `#3a434c` → `#454e57` | not mistaken for a holiday |

All other existing kind tokens stay as they are (vacation / flextime bg, border, fg
remain aliases of the info / flextime tokens).

### New

| Token | Light | Dark |
| ----- | ----- | ---- |
| `--color-kind-shortTime-bg` | `#f1f0dd` | `#23230f` |
| `--color-kind-shortTime-border` | `#d3ce9c` | `#4d4a20` |
| `--color-kind-shortTime-fg` | `#575418` | `#d3cd80` |
| `--color-kind-shortTime-mark` | `#c4bc6c` | `#7d7830` |
| `--color-kind-shortTime-dot` | `#8c872c` | `#aaa43e` |
| `--color-kind-homeoffice-bg` | `#eef7f1` | `#16261e` |
| `--color-kind-homeoffice-border` | `#c3e2cf` | `#2c5a45` |
| `--color-kind-homeoffice-fg` | `#1f6b47` | `#7fd1a8` |
| `--color-kind-homeoffice-mark` | `#eaf5ee` | `#1a2a22` |
| `--color-kind-homeoffice-dot` | `#c3e2cf` (square edge) | `#2a5340` |
| `--color-kind-businessTrip-bg` | `#fcefe2` | `#2a1d12` |
| `--color-kind-businessTrip-border` | `#efcda8` | `#5c3c22` |
| `--color-kind-businessTrip-fg` | `#8a4a12` | `#f0b07a` |
| `--color-kind-businessTrip-mark` | `#f8dcbf` | `#5c3c22` |
| `--color-kind-businessTrip-dot` | `#e0a970` (square edge) | `#9a6638` |
| `--color-holiday-mark` | `#e1e6eb` | `#2a3138` |
| `--color-kind-worked-mark` | `var(--color-surface)` | same |
| `--color-kind-worked-edge` | `var(--color-border-strong)` | same |

Note for menus and selects: `--color-kind-homeoffice-dot` / `-businessTrip-dot` are
pale on purpose (square edges). If the interval-kind select (`IntervalLine`) shows
dots for them, use the fg colour there (`#1f6b47` / `#8a4a12`, dark `#7fd1a8` /
`#f0b07a`), or keep work kinds without dot as today – implementer's call, say which.

Apricot is close in hue to the warning amber; acceptable because warning never fills a
day square or column (it is a dot and a word). Green is close to the success green;
acceptable because success is only text with an icon ("✓ Gebucht").

## 4. What changes where

**Timesheet**
- `features/timesheet/logic/kindTones.ts`: `DayKindTone` gains `shortTime`,
  `homeoffice`, `businessTrip`; mapping `shortTime → shortTime`, `homeoffice →
  homeoffice`, `businessTrip → businessTrip` (passive travel is shown as business trip,
  so the same); `training` stays `work`. `hasKindDot` / `kindDotColor` decide per the
  note above. `wholeDayOffKind` unchanged (home office / trip never tint a column).
  Update the header comment and `kindTones.test.ts`.
- `features/timesheet/week/kindTone.module.css`: classes `.shortTime`, `.homeoffice`,
  `.businessTrip` setting `--kind-bg/-border/-fg/-dot`.
- Effects that then follow automatically: day badges (`DayKindBadges`), whole-day
  column and name for short-time work (olive), collapsed-week band, month panel
  absence dots, day panel answer, day menu dots.

**Insights – "The year in days"** (`features/insights/`)
- `logic/periodDays.ts`: a worked day gets `place?: 'homeoffice' | 'businessTrip'`
  (business trip wins if both; home office = at least one home-office interval, as the
  existing `homeOfficeDays` count; business trip incl. passive travel, as
  `businessTripDays`). `counts` gain `office`, `homeoffice`, `businessTrip` (squares:
  office + homeoffice + businessTrip = working days). Weekend days shown in the grid
  (`free`) look like holidays.
- `blocks/days/Days.module.css`:
  - `.worked`: `--color-kind-worked-mark` fill, inset 1 px `--color-kind-worked-edge`.
  - `.holiday` and `.free`: `--color-holiday-mark` fill, inset 1 px
    `--color-holiday-border`.
  - `.shortTime`: its own tokens (no longer shared with flextime); `.part-shortTime`
    likewise.
  - new `.homeoffice` (fill `-homeoffice-mark`, edge `-homeoffice-dot`) and
    `.businessTrip` (fill `-businessTrip-mark`, edge `-businessTrip-dot`).
  - `.part`: the worked half uses the place colour (`--w`, default worked mark), i.e.
    `linear-gradient(135deg, var(--part) 0 50%, var(--w) 50% 100%)`.
  - `.future` and `.noData` unchanged.
- `blocks/days/DayCells.tsx`: add the place class.
- `blocks/days/dayText.ts`: hover text adds the place: "Worked 8 h · Home office",
  "Worked 8 h · Business trip", both when both.
- `blocks/days/DayCounts.tsx` – the legend becomes two lines:
  1. **Working days N:** □ Office n · ▢ Home office n · ▢ Business trip n (place
     swatches; tips below).
  2. **Away:** Vacation · Flextime off · Short-time work (if any) · **Sick / doctor's
     visit** (one swatch, one entry; tooltip with both counts) · Other absence (if any)
     · Holidays · No data (if any) · "Half filled: part of the day".
  3. The quiet "of which" line keeps only Training (when > 0). Home office and
     business trip move into line 1.

**Gallery** (`features/gallery/`): kind swatches and badges for the three new tones.

**Docs** (same package): `docs/DESIGN.md` (colour meanings table: add olive / green /
apricot; "Kinds of a day" table and rule text; Charts: the year calendar), feature docs
for Timesheet and Insights, `docs/history/design.md` dated entry "2026-11-27 – One
colour per kind, places of work" (why: Kurzarbeit = Zeitausgleich; holiday grey vs.
white; home office quiet, trip prominent; colour-blind check; rejected: hatching –
means "absent / elsewhere" in Outlook and "other month" in the Timesheet; dots and
corners – look like "something to check"; frames and bars – make home office look more
important than office days; symbols – too busy). No new files, so CODEMAP only if the
implementer adds one.

## 5. Texts (dictionaries `i18n/en` and `de`)

| Key (suggestion) | English | German |
| ---------------- | ------- | ------ |
| `insights.days.workingDays` (existing label reused) | Working days | Arbeitstage |
| `insights.days.office` | Office | Büro |
| `insights.days.officeTip` | Worked days without home office or business trip | Gearbeitete Tage ohne Homeoffice und Dienstreise |
| `days.homeoffice` (existing) | Home office | Homeoffice |
| `insights.figures.homeOfficeDaysTip` (existing, extend) | Days with at least one home-office interval and no business trip | Tage mit mindestens einem Homeoffice-Zeitraum und ohne Dienstreise |
| `days.businessTrip` (existing) | Business trip | Dienstreise |
| `insights.days.businessTripTip` (existing, extend) | Days with a business trip; counted here even if part of the day was home office | Tage mit Dienstreise; zählen hier, auch wenn ein Teil des Tages Homeoffice war |
| `insights.days.away` | Away | Abwesend |
| `insights.days.sickOrDoctor` | Sick / doctor's visit | Krank / Arztbesuch |
| `insights.days.sickOrDoctorTip` | {sick} days sick, {doctor} days with a doctor's visit | {sick} Tage krank, {doctor} Tage mit Arztbesuch |
| `insights.days.withPlace` | {worked} · {place} | {worked} · {place} |

Existing and unchanged: `insights.days.holidays`, `insights.days.noData`,
`insights.days.partNote` ("Half filled: part of the day" / "Halb gefüllt: ein Teil des
Tages"), `days.shortTime` etc. Check German at 1100 × 700 (the legend wraps).

## 6. Open questions / to confirm

1. **Taken as agreed, not answered one by one:** short-time work in olive; Insights
   worked = white, holidays = grey (as in the Timesheet); sick and doctor's visit as one
   legend entry; home-office badge in the Timesheet in the quiet green. The owner said
   "otherwise I like it" and asked to implement J – the planning chat may confirm these
   four in one line before building.
2. The existing Insights figure "home-office days" (and its tile, if any) counts every
   day with home office; the legend now counts squares (trip wins). Keep both numbers
   as they are (figure = all home-office days, legend = squares) or align them? Proposal:
   align the legend's tooltip text (done above) and keep the figure unchanged.
3. Old "other absence" stays grey (old data only); no further change proposed.
4. Dark theme: the olive square (`#7d7830`) is the loudest of the dark marks – check it
   in the real app next to the others and darken a step if it jumps out.
