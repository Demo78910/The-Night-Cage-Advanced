# THE NIGHT CAGE — Master Game Specification & Delivery Plan

Status: Research baseline / implementation plan (not a declaration of feature completion)
Repository: Demo78910/The-Night-Cage-Advanced
Target branch: main
Scope: iPhone-first physical-board companion, 1–4 human players controlling the four Prisoners.

## Non-negotiable development rules

1. The physical board, physical tiles and physical draw stack are authoritative. The app is the Game Master/controller, not a replacement digital randomizer.
2. A setup profile must describe the exact components the group physically placed in the box/stack. The app's remaining counts and prompts must follow that profile.
3. Keep Standard, Advanced, Boss Monster variants, and Shrieking Hollow expansion rules distinct. Allow combinations only where the official setup rules permit them.
4. Never implement an unverified rule by guessing. Mark it UNVERIFIED and keep it out of executable game logic until the publisher's Dized rule page or supplied rulebook confirms it.
5. Do not claim Production Ready until real iPhone acceptance tests and full-game win/loss runs pass.
6. Preserve existing saves. Any state schema change requires a tested migration and backup/restore behavior.
7. Every UI action must be legal in the current engine state; the engine remains the source of truth.
8. Keep the UI touch-first: large board cells, large controls, immediate tile preview, tap selected board cell to rotate, and preview artwork exactly matching the placed tile.

## Official rule-source index (Dized)

These are publisher-maintained Dized rules pages. The linked pages are the rule authority for this project; page-specific rules must be read before implementation.

### Core / Standard
- Setup: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/S7FswN8ORGq0cM4W84OBdQ/setup
- Turn Progression: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/LjOyBiB0TYG8UqoghKO98w/turn-progression
- Moving: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/eRe8PL4QQoivvKLC-4GPyg/moving
- Wax Eaters / Monsters: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/PgT1BbRwQR6KFe7RfiLK6w/wax-eatersmonsters
- Triggering Monsters: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/ac6Z0OoaRmCCBfpgd4tzKw/triggering-monsters
- Falling: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/l8NnIjifSZCitCl7HWouhw/falling
- Lights Out: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/2-RUOhrkSTuzMx0xXL2rgg/U0mmkrW_T1yfht1GypYMvA/lights-out
- Penalties: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/wIvIPVZEQnSPPS3-M9IiHw/penalties
- FAQ: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/faq

### Advanced Game
- Advanced Game setup: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/aiCFvgvMT76IZ8DVHG2hxQ/advanced-game
- Keeper: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/YgBeu66pRSWe8LMSUKELfQ/keeper
- Pit Fiend: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/fCQDE0GSSv2P4_3cYxuXkQ/pit-fiend
- Advanced tile removal: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/rEx4CyW6SpCkgXJXr_Z48g/1-remove-advanced-tiles

### Boss monsters / optional difficulty
- Pathless: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/Q9z8MMgsSjixrQZLASA9FQ/the-pathless
- Dirge: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/sR_TGUjiT8WRNg2-y6KUXQ/the-dirge
- Endbringer: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/wgGmnPvuTTQ3G2fdpTsAQKOA/the-endbringer
- Dized FAQ (boss interactions): https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/faq

### Shrieking Hollow expansion (separate optional module)
- Overview: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/U6XCfzCjQcCfPoxcIkIUQw/null
- Expansion setup: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/Pz2pzU67QFuTBHodZatgBg/expanion-set-up
- The Other in the Hollow: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/1h_UJmQrR8mI7W46HCIwFQ/the-other-in-the-hollow
- The Other on the Main Board: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/GlK8avpmS5OLmiZYaAL-dQ/the-other-on-the-main-board
- Shrieks: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/7S3ivbsUQkeHNpO-TB0DpA/the-first-two-shrieks
- Placing a Shriek: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/vVPcHM0rTrSJWPUFgr65jg/placing-a-shriek
- Calling to The Other: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/ibrjE31TS4yKhzP6UBw1ow/calling-to-the-other
- Pathbreakers: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/x-zRICxSS8S67QaieGB-ig/pathbreakers
- Light Eaters: https://rules.dized.com/game/q9XiaNOwTECchKRb8oszag/8VMsw7gpTTy_6SXq1U7SPA/light-eaters

## Confirmed facts gathered from Dized pages during this research pass

### Standard setup
- The base board uses the 6×6 side.
- Four Prisoners are used for 1–4 players; one player controls all four, two players control two each, three players rotate control of the fourth marker, and four players control one each.
- Setup says remove 2 Keys from the pool so the tile count contains 6 Keys and 12 Wax Eaters.
- Set aside passageway tiles equal to 2× the number of players, selected from straight, T and four-way tiles; shuffle and place these on top of the remaining tile stack after the rest is loaded.
- Four Start Tiles / player boards are part of player setup. Exact tile inventory and any edition-specific counts must be reconciled against the user's physical edition before treating a fixed total as authoritative.
- Turn flow: falling resolution; Stay or Move; pits form; falling; trigger monsters; resolve hits; darkness then light; optional Nerve Move Again; Final Flickers when active.
- A falling prisoner chooses an empty unlit space on the selected row/column, draws and places a tile, then continues their turn. If no empty spaces exist, choose an existing space. If the stack is empty while falling, the game is lost.

### Advanced Game
- Remove all Key tiles and 8 Wax Eater tiles, leaving 4 Wax Eaters.
- Add 6 Keeper tiles for 1–4 players (7 for 5 players) and 2 Pit Fiends.
- Keeper replaces Key tiles as the source of keys. A Keeper faces the player placing it; its rear is its unprotected side. It persists even when not illuminated until its key is collected.
- Keeper attacks in three directions (not behind); ranged attack discards 1 tile and cannot be blocked. Moving/falling onto it from a direction other than the rear causes Lights Out and 3-tile penalty (can be blocked); the prisoner obtains its Key and it becomes a Pit.
- Pit Fiend turns every tile in diagonal lines from it into Pits, including Key/Gate/Monster tiles, even across gaps; its own tile becomes a Pit. Its rays stop at board edges and do not wrap. Prisoners whose tile becomes a Pit immediately Fall out of turn. No tile-discard penalty is applied to affected prisoners per FAQ.

### Boss / optional threats
- Pathless: 3 tiles exist; shuffle 2 into the draw stack (third is optional harder difficulty). Triggered like Wax Eater. Attack passes through walls, gaps and Pits along its intersecting row/column; hit discards 5 tiles and cannot be blocked.
- Omens are NOT monsters. Dirge setup uses 2 Omens; first Omen is set aside and replaced, second is placed as a tile and anchors the Dirge. The Dirge is a 3×3 footprint (9 spaces) and must fit fully within board boundaries. FAQ describes interactions with The Other and Shriek.
- Endbringer is a separate boss option: shuffle 5 Omens into the stack; each revealed Omen is set aside; on the fifth, Endbringer arrives. At each prisoner's turn end, discard one tile from the top until Final Flickers begins. If combined with Dirge, use 5 Omens; Dirge still activates after the second Omen.
- Difficulty can be adjusted and combinations of advanced/boss monsters are permitted by FAQ, but exact menu presets and all component quantities must be verified against the complete setup pages and physical edition.

### Shrieking Hollow expansion (do not merge into base Advanced setup)
- This expansion adds a Hollow board, The Other (three sections), Watched Keys, Shrieks, cracked passage tiles and its own discard board / player aids.
- The Other rises through the Hollow when Pits form on the Main Board, subject to lit Prisoner presence in the Hollow; later it moves onto the Main Board and smothers Prisoners in its path.
- Shrieks persist as obstacles; the third Shriek calls The Other and changes the turn sequence.
- Pathbreakers and Light Eaters are expansion threats with distinct effects; they are not synonyms for Pathless or Wax Eater.
- Expansion setup distributes special tiles in multiple piles; it is not equivalent to a single generic Advanced deck list.

## Terminology corrections

Do not conflate these:
- Wax Eater: Core monster.
- Keeper and Pit Fiend: Advanced Game monsters.
- Pathless: Optional boss/advanced threat.
- Omens: Countdown tiles, not monsters.
- Dirge: Boss monster summoned by the second Omen.
- Endbringer: Separate boss threat summoned by the fifth Omen.
- The Other: Shrieking Hollow expansion monster, not a base-game tile.
- Shriek: Shrieking Hollow expansion tile / herald, not a monster.
- Pathbreaker: Shrieking Hollow expansion threat; distinct from Pathless.
- Light Eater: Shrieking Hollow expansion threat; distinct from Wax Eater.

## Current repository audit — known risks to re-verify against current main

The current implementation has been extended after the original handoff. The following must be checked against current code and tests, not assumed fixed:
- Physical deck composition currently appears hard-coded to a custom Standard count set in the UI/engine. Reconcile it against the exact physical edition and Dized setup. Do not silently reset counts.
- The app currently has a Custom deck count setup, but no complete mode-specific setup model for Advanced, Boss variants, or Shrieking Hollow.
- Engine code currently contains Wax Eater logic; no confirmed engine implementation for Keeper, Pit Fiend, Pathless, Dirge, Endbringer, The Other, Shriek, Pathbreaker, or Light Eater was found in the last code scan.
- The prior audit listed verified risks B-01 through B-05 and rules mismatches R-01, R-03, R-04, R-05, plus Physical Draw Mode gap R-02. Reproduce each on current main before fixing.
- Save version and migrations: current saves are version 3. Preserve and test before schema changes.
- Existing CI workflow appears to run only tests/game-engine.test.js. Extend it when adding simulation and UI integration tests.

## Delivery plan (ordered; every phase requires tests)

### Phase 0 — Baseline / protect data
- Record current main commit and file hashes.
- Run current tests and workflow; record exact output.
- Preserve existing v3 saves and add backup/migration tests before schema edits.
- Reproduce known audit bugs against current main.

### Phase 1 — Rulebook / component specification
- Read every relevant Dized page linked above, including all setup, boss, expansion, fall, crumbling, lights, penalties and turn progression pages.
- Produce a source-traceable component inventory and rule matrix by mode.
- Confirm exact physical component counts against the user's edition. Mark any conflict unresolved; do not guess.
- Lock the supported modes and combination rules.

### Phase 2 — Setup profiles
- Standard profile.
- Advanced profile (Keeper + Pit Fiend; Key tiles removed; Wax Eater count adjusted).
- Boss options (Pathless, Dirge, Endbringer, adjustable difficulty and allowed combinations).
- Optional Shrieking Hollow expansion profile (separate board, deck, Hollow, The Other, Shrieks, Watched Keys, Pathbreakers, Light Eaters).
- Physical count editor and validation. Every field changes the actual remaining-count model, not merely display text.
- Preview setup summary before start; preserve old save until user confirms new game.

### Phase 3 — Engine rules
- Fix reproduced audit defects B-01…B-05 and R-01…R-05.
- Add mode-aware tile/monster types with exact effects, direction/facing, range, trigger windows, chain reactions, penalties, pit/fall interactions and persistence.
- Add pending physical-draw decision queues for every draw/discard event, not only illumination draws.
- Keep seeded auto mode for automated tests only.
- Implement expansion board and The Other only behind the expansion profile.
- Add explicit state migration and backward-compatibility tests.

### Phase 4 — Game Master UI
- One action at a time with legal actions only.
- Physical draw prompt for each actual draw/discard; user selects type and exact destination.
- Board-cell tap to select/rotate; preview and placed tile must use identical tile data and artwork renderer.
- Mode-specific monster panels, Omen countdown, Dirge footprint, Hollow / The Other tracker, and discard counters.
- Accessible iPhone tap targets, stable board zoom, no scrolling between selection and confirmation.

### Phase 5 — Test and simulation
- Unit tests for each mode and every special monster.
- UI integration tests for all prompts and controls.
- Scripted legal-action wins and losses for Standard, Advanced, each boss option and Shrieking Hollow.
- Fuzz at least 500 seeds per player count (1–4) per supported profile; assert zero stuck states, exceptions and invariant violations.
- Save/load/refresh/undo replay tests, including pending physical draw and pending monster effects.
- Test every supported combination of advanced/boss monsters and expansion only if the official setup permits it.

### Phase 6 — Visual implementation
- Replace placeholder symbols with a consistent, original visual asset set matching the supplied UI concept.
- Distinct tile art for each tile type and monster, with direction/facing and cracked/pit states.
- Same renderer for chooser, board preview, and placed tile.
- Do not use AI-generated reference images as if they were official card art.

### Phase 7 — iPhone acceptance and release
- Test on user's actual iPhone viewport, touch behavior, orientation, Safari/PWA refresh and local storage.
- Run full start-to-finish sessions for every supported profile.
- Confirm save recovery, undo, physical counts and no dead-end UI.
- Only then mark Production Ready.

## Acceptance criteria
- All official rules used by supported modes are linked to source pages in this document or a more detailed rule matrix.
- No UNVERIFIED rule is active in code.
- All physical tile counts match the user's selected setup.
- All game-changing actions are represented in the engine and logged.
- All automated tests pass; full-game scripts produce genuine wins and losses using public actions only.
- Fuzz: zero stuck games, zero exceptions, zero invariant violations at the agreed run volume.
- iPhone manual acceptance complete.
- A release report lists completed, incomplete and unsupported items honestly.

## Rulebook monster geometry implementation note (2020 PDF, pp.12, 16–19)
- The engine now exposes a read-only `monsterThreat(state, index)` preview model for Wax Eater, Keeper, Pathless, Pit Fiend and Dirge. It returns attack rays / footprint / pit cells and affected Prisoner indices without mutating game state.
- Wax Eater: connected four-direction rays; gaps and Pits stop the ray; board wraps.
- Keeper: connected rays in three directions; the rear direction is safe. Facing is stored as `tile.facing` when supplied, otherwise `tile.rot`.
- Pathless: full row and column across the board, including gaps; it ignores passage connectivity.
- Pit Fiend: all four diagonal rays through spaces, bounded by the board edge; includes its own space.
- Dirge: 3×3 footprint; edge placements report an incomplete footprint and are invalid.
- Important limitation: this is a geometry/preview layer only. It does not yet activate Keeper/Pit Fiend/Pathless/Dirge during gameplay or apply their penalties/pit transformations. Do not mark those modes playable until the event-resolution layer and full-game tests are complete.
