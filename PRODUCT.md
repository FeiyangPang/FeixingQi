# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two adults playing together in person around a shared phone, tablet, or laptop screen—ranging from first-time offline meetups breaking the ice, to familiar friends looking for fresh playful mischief, to couples raising the temperature at home.

## Product Purpose

TK is a local-only, zero-login collection of five interactive two-player tickle/icebreaker mini-games designed to act as a playful, fair, easy-to-explain social catalyst. Instead of awkward negotiation or dry rule lists, the game decides who plays which role, what playful challenge or tickle action happens next, with which tool, and for how long—making every session immediately fun, intuitive, and consensual. Success means both players feel they opened an expensive, artful, delightfully interactive collector's game rather than a generic web utility.

## Positioning

Unlike rigid quiz apps, ad-heavy party templates, or abstract number-chasing AI web games, TK pairs five familiar, instant-to-grasp tabletop/party mechanics (Ludo board, Minesweeper, Scratch Card, Hot/Cold Treasure Hunt, Laugh Meter) with a shared biomechanical task roulette that silently enforces physical/anatomy logic (never pairing incompatible postures, tools, or blocked zones), scales smoothly across three relationship tiers (`初识` / `熟人` / `情侣`), and keeps a zero-penalty instant `暂停` safety valve one tap away.

## Operating Context

Used face-to-face on a single shared device (desktop browser on laptop/monitor or portrait mobile browser passed between hands), often in relaxed evening or indoor lounge settings. Players first glance at the lobby, optionally adjust shared `玩家设置` (player names, roles, relationship tier, blocked zones, custom tools with `轻 / 中 / 狠` intensity, optional foot massager / spank toggles, and audio), pick a game, skim three concise rule lines, and dive straight into play.

## Capabilities and Constraints

- Static client-side HTML/CSS/JS site hosted on GitHub Pages (`https://feiyangpang.github.io/FeixingQi/`), zero backend, all preferences persisted solely in local browser storage (`shared/profile-store.js`).
- Must preserve all five core games and their complete mechanics, rules, data banks, and shared engine (`shared/biomech-engine.js`, `shared/audio-fx.js`):
  1. `games/feixingqi/` — 飞行棋 (3-tier board progression, dice, penalty/challenge/truth/mini-game/back/shield tiles, biomechanical roulette, custom bank modal).
  2. `games/minesweeper/` — 扫雷 (9×9 board, solo or turn-taking, mine roulette + 6-tile foot-massager lock).
  3. `games/scratch-card/` — 刮刮乐 (alternating foil scratching, tickle triggers, first to 3 crowns wins).
  4. `games/treasure-hunt/` — 暗棋寻宝 (one hides treasures & traps, the other probes via hot/warm/cool/cold signals).
  5. `games/laugh-meter/` — 憋笑挑战 (60s hold-your-laugh challenge with +10s penalties and live sound/tap tracking).
- Must retain mouse/touch trail and click/tap interactive visual feedback (`shared/tk-cursor.js`), restyled to match the new visual world.
- Must remain genuinely adaptive across desktop (mouse + keyboard) and mobile (one-handed touch, safe-area insets, zero horizontal overflow).
- Must avoid awkward, preachy, overly rigid, or banned cliché wording (`秘境`, `丝绒`, `鎏金`, `典藏`, `高定`, `司刑官`, `执骰`, `受试`, `肉偿`, `刑期`, `处刑`, `行刑`, `执刑`, `极刑`, `残忍`).
- Previous `v1` release is archived at git tag `v1` and branch `backup/v1` for instant rollback if needed.

## Brand Commitments

- Site name: **TK** (compact, tasteful logo mark—never oversized).
- Core positioning copy direction: 「破冰 · 升温 / 双人趣味小游戏合集」(natural, relaxed, playful, never awkward or overly explicit on the landing screen).
- Primary language: Simplified Chinese (`zh-CN`).
- Feel commitment: Expensive, artful, game-like luxury with high interactivity and tactile delight—explicitly NOT a plain utility site, SaaS form, or AI-template look.

## Evidence on Hand

- Live working implementations of all five games, shared profile store (`shared/profile-store.js`), biomechanical roulette & timer (`shared/biomech-engine.js`), Web Audio sound engine (`shared/audio-fx.js`), game metadata manifest (`games-manifest.js`), and cursor VFX (`shared/tk-cursor.js`).
- No external backend, no user accounts, no commercial claims or external testimonials (do not fabricate any).

## Product Principles

1. **Instant Playability Over Complexity**: Every game must be explainable in three plain sentences and playable on the first try without reading a manual.
2. **Tactile Game Craft, Never Utility Chrome**: Controls, feedback, sound, and cursor/tap physics should feel like handling a prized physical-digital game object.
3. **Consent and Comfort First**: Relationship tiers (`初识 / 熟人 / 情侣`), body-part exclusions, private local-only storage, and instant zero-penalty `暂停` are always visible, effortless, and respected.
4. **Adaptive Across Couch and Desk**: Desktop enjoys rich spatial staging and pointer/keyboard play; mobile feels purpose-built for comfortable single-hand touch.

## Accessibility & Inclusion

- High-contrast legible Chinese typography across all interactive states, clear keyboard focus indicators on desktop, ≥44px touch targets on mobile, and respectful degradation under `prefers-reduced-motion: reduce`.
