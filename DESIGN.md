---
name: "TK — Risograph Game Folio"
description: "Warm cotton-paper Risograph tabletop folio with overprint cobalt, fluorescent coral, and chartreuse spot inks for two-player local party games."
colors:
  cotton-paper: "#f7efe7"
  cotton-card: "#faf4ed"
  cotton-deep: "#ede4d8"
  paper-white: "#ffffff"
  carbon-ink: "#15161c"
  ink-secondary: "#383942"
  ink-muted: "#57575e"
  electric-cobalt: "#193cd6"
  cobalt-deep: "#132fa8"
  fluorescent-coral: "#f24c3d"
  coral-deep: "#d63a2c"
  chartreuse-lime: "#c8e832"
  emerald-spot: "#178459"
typography:
  display:
    fontFamily: '"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "clamp(2.375rem, 6vw, 4rem)"
    fontWeight: 900
    lineHeight: 1.05
    letterSpacing: "0.015em"
  headline:
    fontFamily: '"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "0.06em"
  title:
    fontFamily: '"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "0.04em"
  body:
    fontFamily: '"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0em"
  label:
    fontFamily: '"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.04em"
  mono:
    fontFamily: '"Victor Mono", ui-monospace, "Cascadia Mono", Consolas, monospace'
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.08em"
    fontFeature: '"tnum" 1, "lnum" 1'
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  sheet: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  touch: "44px"
components:
  button-primary:
    backgroundColor: "{colors.fluorescent-coral}"
    textColor: "{colors.paper-white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.coral-deep}"
    textColor: "{colors.paper-white}"
  button-secondary:
    backgroundColor: "{colors.electric-cobalt}"
    textColor: "{colors.paper-white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.cobalt-deep}"
    textColor: "{colors.paper-white}"
  button-outline:
    backgroundColor: "{colors.cotton-card}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.chartreuse-lime}"
    textColor: "{colors.carbon-ink}"
  card-plate:
    backgroundColor: "{colors.cotton-card}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.md}"
    padding: "16px 18px"
  nav-player-kit:
    backgroundColor: "{colors.cotton-card}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "44px"
  nav-player-kit-hover:
    backgroundColor: "{colors.electric-cobalt}"
    textColor: "{colors.paper-white}"
  control-segmented:
    backgroundColor: "{colors.cotton-deep}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "4px"
    height: "52px"
  control-segmented-active:
    backgroundColor: "{colors.electric-cobalt}"
    textColor: "{colors.paper-white}"
  control-segmented-couple:
    backgroundColor: "{colors.fluorescent-coral}"
    textColor: "{colors.paper-white}"
  button-pause:
    backgroundColor: "{colors.fluorescent-coral}"
    textColor: "{colors.paper-white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-pause-hover:
    backgroundColor: "{colors.coral-deep}"
    textColor: "{colors.paper-white}"
  input-toggle:
    backgroundColor: "{colors.cotton-deep}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.pill}"
    width: "50px"
    height: "30px"
  input-toggle-checked:
    backgroundColor: "{colors.chartreuse-lime}"
    textColor: "{colors.carbon-ink}"
---

# Design System: TK — Risograph Game Folio

## Overview

**Creative North Star: "The Collector's Risograph Game Folio"**

TK rejects both the near-black neon glass bento lobby of party-app clichés and sterile SaaS form chrome. Instead, the interface opens like an indie museum-shop collector's Risograph print folio: a warm, uncoated cotton sheet bound by hairline printer registration marks, printed in high-saturation overprint spot inks (fluorescent coral, electric cobalt, chartreuse lime, and carbon ink) with true scalloped die-cut tabletop game plates and stippled halftone screening.

Every screen honors the physical-digital tabletop contract—two adults sharing one laptop or phone screen in person. Controls feel inked and die-cut rather than glazed or glowing: crisp 1.5px–2px carbon borders hold geometry, flat spot-ink fills communicate state instantly across warm evening light, primary coral stamps carry inner white press-crop brackets over soft paper elevation, and tactile halftone cursor physics leave brief cobalt-and-coral misregistered ink trails on pointer movement and registration-ring stamps on click or tap.

Across desktop and mobile, the system balances theatrical print craft with zero-friction playability. Desktop renders the full proportional 1344:756 press sheet with outer calibration chrome (9-step grayscale strip, 8-step vertical CMYK+spot bars, and double-ring corner bullseyes) and a split hero-to-plate spread; narrow viewports shed outer press-sheet chrome completely while preserving true scalloped die-cut cards, the chamfered glanceable player-kit control, bottom-docked rule sheets, and an always-reachable zero-penalty pause stamp.

**Key Characteristics:**
- Uncoated cotton stock (#f7efe7) paired with unified cotton-card surfaces (#faf4ed) and repeating physical paper grain replaces dark glass and cold white grounds.
- Overprint spot-ink hierarchy: fluorescent coral (#f24c3d) commits and pauses, electric cobalt (#193cd6) structures and selects, chartreuse lime (#c8e832) signals tactile hover and active toggles.
- True scalloped mask-image die-cut game plates with contour-following drop-shadow elevation across both desktop and mobile, diagonal spot-ink corner tabs, and stippled radial halftone screening (featured-halftone.png).
- Fully self-hosted bilingual variable typography pairing variable Noto Sans SC (400–900) with variable Victor Mono (100–700) for indices, timers, and print colophons across the lobby and all five games.
- Geometric overprint TK emblem (diagonal carbon-black and cobalt clip-path split) paired with a 45° chamfered two-tier player-kit control that stays glanceable on mobile.
- Interactive Risograph pointer canvas (shared/tk-cursor.js) adding duotone halftone trails, damped registration reticles, and click ink-ring bursts without obstructing controls.

## Colors

A disciplined Risograph overprint palette of warm uncoated cotton stocks, deep carbon ink, and four saturated spot inks—cobalt, coral, chartreuse lime, and emerald—each tied to one clear functional role across the lobby and all five games.

### Primary
- **Fluorescent Coral** (`#f24c3d`): Primary commitment and safety ink—featured `开始` stamp CTA, primary action stamps with inner white press-crop brackets, fixed in-game `暂停` safety stamp, active `情侣` relationship tier, mine hits, penalty tiles, and urgent timer arcs.
- **Coral Deep** (`#d63a2c`): Border, pressed, and hover ink for coral stamps, plus accessible high-contrast danger and blocked-zone copy over cotton paper or pale coral washes.

### Secondary
- **Electric Cobalt** (`#193cd6`): Structural spot ink—the diagonal overprint ink across the geometric `TK` emblem, game plate numerals (`01–05`), active radio and segmented control states, secondary action buttons, text links, keyboard focus rings (`2.5px solid`), and canvas roulette rims.
- **Cobalt Deep** (`#132fa8`): Border, hover, and pressed state for cobalt actions, deep contrast marks inside mine bursts, and active tier accents.

### Tertiary
- **Chartreuse Lime** (`#c8e832`): High-energy tactile highlight—hover fill on neutral outlined controls and sound toggles, active toggle switch track, diagonal corner tabs on game plates, Minesweeper flagged tiles, victory plaques, and reward tiles. Always paired with carbon ink (`#15161c`).
- **Emerald Spot** (`#178459`): Positive feedback ink across games, Minesweeper `2` numeral, Ludo reward icon ink, and easy-tier accents.

### Neutral
- **Cotton Paper** (`#f7efe7`): Unified canonical page ground (`--paper`) across `lobby.css` and `shared/theme.css`, layered with tiled `paper-texture.png` (`320px × 124px`). Shifts subtly warmer by relationship tier (`#f6ede2` / `#f6ede1` for `熟人`, `#f7ebe4` / `#f7eae3` for `情侣`).
- **Cotton Card** (`#faf4ed`): Unified raised card stock (`--paper-card`) shared across both `lobby.css` and `shared/theme.css` for die-cut game plates, setup cards, drawer headers, player-kit controls, and outlined buttons.
- **Cotton Deep** (`#ede4d8`): Recessed stock (`--paper-deep`) used for segmented-control wells, unchecked toggle tracks, revealed safe Minesweeper tiles, and secondary status pills.
- **Paper White** (`#ffffff`): Crisp high-contrast ink on solid cobalt and coral stamps, unchecked toggle thumbs, and inner press-crop brackets inside coral primary buttons (text inputs sit on warm `#fffcf8` stock).
- **Carbon Ink** (`#15161c`): Primary ink for headlines, body prose, `1.5px–2px` structural borders, diagonal `TK` emblem overprint, toast grounds, and hairline press-sheet rules (`rgba(21, 22, 28, 0.22)` to `0.58`).
- **Ink Secondary** (`#383942`): Secondary body copy, card subtitles, setup helper copy, and colophon lines.
- **Ink Muted** (`#57575e`): Quiet metadata, safety reminders, muted audio state, and secondary hints.

### Named Rules
**The Uncoated Cotton Ground Rule.** Every screen rests on unified warm uncoated cotton paper (#f7efe7) paired with unified cotton-card surfaces (#faf4ed) and repeating physical grain (paper-texture.png), shifting only a breath warmer across relationship tiers (#f6ede2 for 熟人, #f7ebe4 for 情侣)—never stark pure white canvases or dark neon backdrops.

**The Overprint Spot-Ink Rule.** Fluorescent coral (#f24c3d) is reserved for commitment, safety, and intense states (开始, 暂停, 情侣 active state, mine or penalty triggers); electric cobalt (#193cd6) carries structure, indices, focus rings, and active selections; chartreuse lime (#c8e832) acts strictly as a tactile hover or checked highlight and must always carry carbon ink (#15161c), never white text.

## Typography

**Display & Body Font:** Self-hosted variable `"Noto Sans SC"` (`400 900`, four Unicode-ranged WOFF2 subsets `assets/fonts/noto-sans-sc-1.woff2` through `noto-sans-sc-4.woff2` covering all site CJK and UI glyphs; fallback stack `"Source Han Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif`) — heavy, balanced Simplified Chinese geometric sans delivering deterministic display weight (`900` on lobby hero, `800` on game mastheads and cards) without falling back to platform system display faces (`text-wrap: balance` on headings, `text-wrap: pretty` on body copy).

**Label & Mono Font:** Self-hosted variable `"Victor Mono"` (`100 700`, `assets/fonts/victor-mono-latin.woff2` and `assets/fonts/victor-mono-latin-ext.woff2`, fallback `ui-monospace, "Cascadia Mono", Consolas, monospace`) — crisp technical print voice reserved strictly for indices, tabular timers, mine counters, brand metadata, colophon specs, and calibration readouts.

### Hierarchy
- **Display** (`900` lobby hero / `800` shared game mastheads, `clamp(2.375rem, 6vw, 4rem)` in shared game mastheads and `6.32cqw` on the `1344×756` desktop lobby stage / `clamp(36px, 11vw, 52px)` mobile, line-height `1.0–1.1`, tracking `0.015em` on lobby hero / `0.08em` on game titles): Primary landing statement (`破冰 · 升温`) and per-game setup mastheads.
- **Headline** (`800`, `1.75rem` / `28px`, line-height `1.25`, tracking `0.06em`): Modal titles, pause-sheet headings, and intro briefing headers (lobby hero subtitle scales at `2.52cqw` on desktop, `clamp(16.5px, 4.6vw, 22px)` on mobile, weight `700`).
- **Title** (`800`, `1.25rem` / `20px`, line-height `1.3`, tracking `0.04em`): Setup card headers, settings drawer header (`24px`), featured plate title (`2.32cqw` desktop / `24px` mobile), and in-game top-bar game title (`18px`).
- **Body** (`400`, `0.9375rem` / `15px` shared base and `16px` lobby base, line-height `1.7`, tracking `0em`, max measure ~34em in centered briefings): Three-line rule steps, modal task instructions (`16px`, line-height `1.8`), and drawer helper descriptions (`13px–14px`).
- **Label** (`700`, `0.875rem` / `14px`–`15px`, line-height `1.25`, tracking `0.04em`, primary coral stamps widened to `0.16em`): Stamp buttons, segmented controls, player-kit pills, and form field labels.
- **Mono** (`700`, `0.75rem` / `12px` base up to `56px` inside the stopwatch dial, line-height `1.2`, tracking `0.08em`, `tabular-nums lining-nums`): Briefing and setup indices, stopwatch and penalty counters, header player roster subline, brand `TABLETOP KIT` metadata, colophon spec strip, and keyboard hint keys.

## Layout

Desktop lobby opens as a single proportional print sheet (`.folio-shell` capped at `1600px`, `.folio-stage` locked to `aspect-ratio: 1344 / 756` with `container-type: inline-size`) framed by outer press-sheet chrome: four hairline frame rules, four corner registration assemblies (shaded press disc, dual double-ring filled-dot bullseyes, and corner crop marks), a centered 9-step grayscale density strip at top, 8-step vertical CMYK+spot calibration bars along left and right edges, and twin 4-swatch ink blocks flanking the bottom colophon. Inside the sheet, the header aligns the geometric `TK` emblem and `TABLETOP KIT` subtext on the left with the sound toggle and chamfered two-tier player-kit box on the right above a full-width carbon rule; below sits the split upper spread (crosshair-framed hero display type on the left, featured 4-sided perforated `01 飞行棋` plate on the right) over the four-column row of corner-tabbed perforated plates (`02`–`05`).

At `900px` and below, the lobby sheds outer press-sheet chrome and hero crosshairs to flow vertically (`16px` horizontal gutter, `14px` stack gap): the header keeps the compact `52×28px` `TK` emblem, `44×44px` sound button, and compact glanceable two-tier `player-kit-box` (`30px` chamfered roster bar + `22px` `玩家设置` tab, hiding `.r-brand-subtext` only at `440px` and below), while the featured scalloped plate stacks full-width above a 2×2 grid of scalloped mini plates.

Shared game setup screens use a `1120px` two-column grid (`minmax(0, 1fr) 340px`, `28px` gap) pairing configuration cards on the left with a sticky roster summary and start actions on the right, collapsing at `959px` and below to a single column with a fixed bottom action dock (`padding: 12px 16px`, `50px` buttons) and compact mobile status ribbon. Active gameplay screens occupy `100dvh` with a sticky translucent paper header (`62px` desktop / `56px` mobile, padded right to clear the fixed `暂停` stamp) and zero horizontal overflow (`overflow-x: clip`).

Spacing follows an 8px print rhythm (`4px` tight control inset, `8px` chip/row gap, `16px` card/mobile padding, `24px` container/modal padding, `32px` briefing horizontal padding), with `44px` enforced as the minimum interactive touch target across buttons, icon toggles, chips, and segmented options.

### Named Rules
**The Press-Sheet Chrome Restraint Rule.** Printer registration targets (double-ring corner bullseyes and crop marks), the top 9-step grayscale density strip, and left/right 8-step vertical CMYK+spot calibration bars stay confined to the outer margin of the desktop 16:9 folio sheet (pointer-events: none) and disappear at 900px and below so portrait touch layouts devote full width to die-cut playable plates, the glanceable player-kit control, and 44px+ touch targets.

## Elevation & Depth

TK uses restrained, paper-authentic elevation with zero hard 0-blur block drop shadows (`0 Npx 0`) and zero dark frosted glass. Perforated lobby plates rely on contour-following `filter: drop-shadow` on `.stamp-card` so shadows hug every scalloped notch cleanly against the cotton sheet; buttons, panels, and dialogs pair crisp `1.5px–2px` inked borders with soft, low-opacity warm-charcoal shadows. Translucent paper (`rgba(247, 239, 231, 0.94)` with `blur(8px)`) is reserved strictly for sticky gameplay toolbars.

### Shadow Vocabulary
- **Die-Cut Stamp Plate Rest** (`filter: drop-shadow(0 6px 12px rgba(21, 22, 28, 0.14)) drop-shadow(0 1px 2px rgba(21, 22, 28, 0.09))`): Contour-following resting lift for `.stamp-card` plates across both desktop and mobile.
- **Die-Cut Stamp Plate Hover** (`filter: drop-shadow(2px 3px 0 rgba(25, 60, 214, 0.16)) drop-shadow(0 12px 20px rgba(21, 22, 28, 0.18))`): Lifted `translate(-1.5px, -2.5px)` hover state pairing a faint 16%-opacity cobalt overprint registration whisper with deeper contour paper shadow.
- **Primary Coral Stamp CTA** (`0 8px 18px -6px rgba(21, 22, 28, 0.28)` resting, `0 12px 24px -8px rgba(21, 22, 28, 0.34)` hovered, `0 4px 10px -4px rgba(21, 22, 28, 0.22)` active; featured plate `开始` uses `0 6px 14px -6px rgba(21, 22, 28, 0.28)` resting / `0 10px 20px -6px rgba(21, 22, 28, 0.36)` hovered): Soft grounded elevation under fluorescent-coral commitment stamps.
- **Secondary Cobalt & Pause Stamps** (`0 6px 16px -6px rgba(21, 22, 28, 0.24)` on cobalt buttons and `0 6px 16px -6px rgba(21, 22, 28, 0.3)` on `#safe-pause`): Restrained soft lift separating interactive stamps from the cotton ground.
- **Panel & Setup Card** (`0 10px 26px -14px rgba(21, 22, 28, 0.18)`): Shared `.tk-panel` and `.atelier-card` containers.
- **Modal & Drawer Sheet** (`0 28px 64px -18px rgba(21, 22, 28, 0.42)` over `rgba(21, 22, 28, 0.52)` scrim): Intro briefing sheet, slide-over player settings drawer, and pause confirmation sheet.
- **Toast Float** (`0 14px 32px -12px rgba(21, 22, 28, 0.45)`): Floating carbon-ink notification pill centered near the bottom edge.

### Named Rules
**The Tactile Stamp Elevation Rule.** Communicate elevation once through contour-following drop-shadow filters on scalloped die-cut plates (drop-shadow(0 6px 12px rgba(21, 22, 28, 0.14))) and crisp inked outlines paired with soft diffused paper shadows (0 8px 18px -6px rgba(21, 22, 28, 0.28) on primary stamps and 0 28px 64px -18px rgba(21, 22, 28, 0.42) on dialogs)—never hard 0-blur block drop shadows, one-sided accent bars, glowing zero-offset halos, or dark frosted glass cards.

## Shapes

Form language comes directly from die-cut tabletop print stationery:
- **Radii scale:** Crisp `6px` (`--r-1`) for compact badges, keycaps, and player-kit sub-tabs; `10px` (`--r-2`) for buttons, inputs, icon toggles, and game cards; `14px` (`--r-3`) for setup cards; `16px` for centered modal sheets (switching to `20px 20px 0 0` bottom-sheet top corners at `640px` and below); and `999px` (`--r-pill`) for segmented toggles, status badges, and tool chips.
- **Ink rules:** Continuous `1.5px solid #15161c` outlines govern outlined buttons, panels, segmented wells, and headers (`1.5px solid #d63a2c` on coral stamps, `1.5px solid #132fa8` on cobalt secondary buttons); `2px solid #15161c` frames dialogs, drawers, stopwatch dials, and playable boards; `1px dashed rgba(21, 22, 28, 0.22)` divides rule steps and drawer sections like tear-off coupons.
- **True die-cut scalloped geometry:** Every lobby game plate applies CSS `mask-image` + `mask-composite` circular notch cutouts on `.stamp-paper` across both desktop (`--perf-r: 0.30cqw`, `--perf-step: 1.12cqw`) and mobile (`--perf-r: 3.6px–3.8px`, `--perf-step: 14px–15px`). Featured `01 飞行棋` carries four-sided collector perforations; plates `02–05` carry left/right perforations guarded at the top-left and bottom-right corners (`--tab-guard`) so diagonal `45°` spot-ink corner tabs (`3.1cqw` desktop, `28px` mobile) remain crisp and uncut.
- **Chamfer & press-crop details:** The `player-kit-box` carries a crisp `45°` top-right clipped chamfer (`linear-gradient(225deg, ...)`) echoing ticket-stub stationery; primary coral buttons carry inset white press-crop corner brackets (`7px–8px × 1px`); the `TK` brand mark is a geometric inline SVG split diagonally in carbon ink and cobalt via `<clipPath>`.

## Components

### Primary Coral Stamp Button
Unmistakable press-stamped commitment action for launching a game (`开始`, `开始游戏`, `保存好了`).
- **Anatomy & Shape:** `10px` radius (or `0.44cqw` on the scaled lobby plate), `48px–54px` height, `0 22px` horizontal padding, inset white `7px–8px × 1px` press-crop corner brackets (`inset: 6px`).
- **Colors:** Fluorescent coral (`#f24c3d`) fill, `1.5px solid #d63a2c` (`coral-deep`) border on standalone buttons, paper white (`#ffffff`) bold label (`700`, widened `0.16em` tracking), and soft paper elevation (`0 8px 18px -6px rgba(21, 22, 28, 0.28)`).
- **States:** Hover deepens to coral-deep (`#d63a2c`) with `-2px` lift and deeper soft shadow (`0 12px 24px -8px rgba(21, 22, 28, 0.34)`); active compresses gently (`translateY(1px)` / `scale(0.98)`) with softened shadow; keyboard focus displays a `2.5px solid #193cd6` ring at `3px` offset; disabled drops to `0.42` opacity with `not-allowed` cursor.

### Secondary Cobalt Action Button
Confident structural action for secondary confirmations, turn commits, and active in-game prompts.
- **Anatomy & Shape:** `10px` radius, `44px` minimum height, `0 20px` padding, `1.5px solid #132fa8` (`cobalt-deep`) border.
- **Colors:** Electric cobalt (`#193cd6`) fill with paper white (`#ffffff`) bold text and soft shadow (`0 6px 16px -6px rgba(21, 22, 28, 0.24)`). Neutral sibling `.btn-outline` uses cotton card (`#faf4ed`) with carbon ink (`#15161c`) and `1.5px solid #15161c` border.
- **States:** Cobalt hover deepens to cobalt-deep (`#132fa8`) with `-1px` lift and `0 10px 22px -8px rgba(21, 22, 28, 0.3)` shadow; neutral outline hover floods with chartreuse lime (`#c8e832`) keeping carbon ink legible; active compresses `1px`; focus-visible shows `2.5px solid #193cd6` ring.

### Perforated Game Plate Card
Signature collector's die-cut tabletop game plate used across the lobby (`01 飞行棋` featured plate and `02–05` bottom row) on both desktop and mobile.
- **Anatomy & Shape:** Outer `.stamp-card` holds contour-following `filter: drop-shadow` elevation; inner `.stamp-paper` sits on cotton card (`#faf4ed`) with true transparent scalloped `mask-image` cutouts (four-sided on `01`, left/right with corner-tab guards on `02–05`), diagonal spot-ink corner tabs (`lime`/`coral`, `cobalt`/`lime`, `coral`/`cobalt`) on `02–05`, authentic stippled radial halftone raster (`assets/plates/featured-halftone.png`) on `01`, centered artwork plate, cobalt tabular index, bold Chinese title, and concise tagline.
- **States:** Hover translates `(-1.5px, -2.5px)` with a faint 16%-alpha cobalt overprint shift (`drop-shadow(2px 3px 0 rgba(25, 60, 214, 0.16))`), deeper contour lift, and subtle artwork zoom (`1.025–1.06`); focus-visible applies `2.5px solid #193cd6` outline at `4px` offset; mobile (`<=900px`) keeps true scalloped perforations at pixel dimensions (`3.6px–3.8px` notches) rather than degrading to plain bordered boxes.

### 1:1 Player Kit Control & Audio Toggle
Top-right lobby control cluster surfacing shared local session state cleanly across desktop and mobile.
- **Anatomy & Shape:** Left `44×44px` (`10px` radius on mobile, `0.55cqw` on desktop) sound toggle button with inline SVG speaker paths, paired with the chamfered two-tier `player-kit-box`: upper bar (`kit-main`, `1.7px solid #15161c` with a `45°` top-right cut corner) displays `玩家1 · 玩家2 · 初识`, joined seamlessly at the bottom right to the `玩家设置` tab (`kit-tab`).
- **States:** Sound button floods chartreuse lime (`#c8e832`) on hover and switches to a dashed border with muted ink (`#57575e`) when muted; player kit hover shifts borders to electric cobalt (`#193cd6`) and fills `玩家设置` solid cobalt with white ink; at `900px` and below, both tiers compact (`30px` chamfered roster bar + `22px` tab) so the current roster and relationship tier remain glanceable without opening the drawer.

### Relationship Segmented Control
Three-way consent and intensity switcher (`初识` / `熟人` / `情侣`, also reused for `轻 / 中 / 狠` tool tiers).
- **Anatomy & Shape:** Recessed cotton-deep (`#ede4d8`) track with `1.5px solid #15161c` border, `12px` outer radius, `4px` inner padding, containing equal-width `44px` radio buttons (`8px` radius).
- **States:** Unselected segments show ink-secondary (`#383942`) darkening to carbon ink on hover; selected `初识` and `熟人` segments stamp in electric cobalt (`#193cd6`) with white text and `1.5px solid #15161c` border; selected `情侣` (and `狠` tool tier) switches to fluorescent coral (`#f24c3d`) with white text and subtly warms page stock.

### Zero-Penalty Pause Stamp
Always-reachable consent safety valve fixed at top-right (`top: 9px; right: 14px`) during every active game.
- **Anatomy & Shape:** `44px` height, `0 16px 0 14px` padding, `10px` radius, `1.5px solid #d63a2c` (`coral-deep`) border, leading dual pause bars paired with bold `暂停` copy (`letter-spacing: 0.12em`).
- **Colors & States:** Fluorescent coral (`#f24c3d`) fill with paper white (`#ffffff`) label and soft paper shadow (`0 6px 16px -6px rgba(21, 22, 28, 0.3)`); hover darkens to coral-deep (`#d63a2c`) with `-1px` lift (`0 8px 20px -6px rgba(21, 22, 28, 0.36)`); active presses cleanly; clicking immediately freezes timers and opens the cotton-paper pause sheet with zero score penalty.

### Risograph Toggle Switch
Tactile hardware-style boolean toggle for optional physical props (`脚心按摩仪`, `打脚心`) and sound effects.
- **Anatomy & Shape:** Two-column row (`min-height: 54px–62px`, dashed bottom divider) pairing bold title and muted helper copy on the left with a `50×30px` pill track (`1.5px solid #15161c`) and `22×22px` outlined circular thumb on the right.
- **States:** Off uses cotton-deep (`#ede4d8`) track with white thumb; checked floods chartreuse lime (`#c8e832`), slides thumb `19px` right, and inks the thumb solid carbon (`#15161c`); keyboard focus wraps the track in `2.5px solid #193cd6`; disabled fades to `0.48` opacity.

### Interactive Risograph Pointer Canvas (Signature Component)
Fullscreen non-blocking multiply-blended `<canvas>` (`shared/tk-cursor.js`) unifying lobby and all five games.
- **Behavior:** Emits a 260ms tapered cobalt ribbon with a `1.8px / -1.2px` misregistered coral overprint pass and scattered halftone droplets on movement; desktop fine pointers trail a spring-damped registration crosshair (`#193cd6` idle, `#f24c3d` hovering interactive controls); click/tap stamps expanding coral + cobalt registration rings with four tick marks. Fully disabled when `prefers-reduced-motion: reduce` is active.

## Do's and Don'ts

### Do:
- **Do** ground every view on unified cotton-paper (`#f7efe7`) with `paper-texture.png` grain and reserve unified cotton-card (`#faf4ed`) for raised plates, drawers, and panels.
- **Do** pair chartreuse-lime (`#c8e832`) backgrounds exclusively with carbon-ink (`#15161c`) text and icons to maintain maximum print contrast.
- **Do** load self-hosted variable `Noto Sans SC` (`400 900`) for Chinese display/UI copy and self-hosted variable `Victor Mono` (`100 700`) with tabular lining figures (`font-variant-numeric: tabular-nums`) for indices, timers, mine counts, and colophon specs.
- **Do** build lobby game plates with true scalloped `mask-image` die-cut edges on `.stamp-paper` and contour-following `filter: drop-shadow` on `.stamp-card` across both desktop and mobile, using `featured-halftone.png` for authentic stippled halftone screening.
- **Do** keep `44px` minimum hit targets, `2.5px` electric-cobalt (`#193cd6`) `:focus-visible` rings with `3px` offset, the glanceable chamfered `player-kit-box`, and complete motion shutdown under `prefers-reduced-motion: reduce`.
- **Do** draw the `TK` brand mark and every UI icon as crisp geometric inline SVGs, equip primary coral stamps with inner white press-crop brackets and soft paper elevation, and keep the zero-penalty coral `暂停` stamp fixed at top-right during active play.
- **Do** drop outer press-sheet calibration bars and registration marks at `900px` and below, docking modals and drawers as `20px` top-rounded bottom sheets at `640px` and below.

### Don't:
- **Don't** reintroduce dark obsidian backgrounds, neon cyan/violet glows, gradient chrome text, or frosted dark glass cards from v1.
- **Don't** place white or muted gray text on chartreuse-lime (`#c8e832`) or small body copy in fluorescent-coral (`#f24c3d`) over cotton paper (use coral-deep `#d63a2c` or carbon-ink `#15161c` for legible small text).
- **Don't** add kickers or uppercase eyebrow tags above headings, one-sided thick accent stripes on rounded boxes, or hard 0-blur block drop shadows (`box-shadow: 0 5px 0 #15161c`) anywhere in the system.
- **Don't** fall back to platform system display faces like `Microsoft YaHei`, use Unicode emojis or system glyphs as interface icons, or set multi-line Chinese body prose in `Victor Mono`.
- **Don't** strip scalloped perforations back to plain rectangular borders on mobile, hide the current player-kit summary at `900px`, allow horizontal overflow, or let press-sheet margin chrome intercept pointer input.
