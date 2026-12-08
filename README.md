# UNDERDOG XI

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/iCapt/underdog-xi/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/iCapt/underdog-xi/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**UNDERDOG XI — 8 teams, 14 matchdays, 16 players: take the smallest club in the league to lift the cup.**

You are the manager-player of KOTA FC, the smallest club in an 8-team league. Play 14 league matchdays + the cup (QF/SF/F). Win the league or lift the cup — with a squad that remembers every win, every injury and every red card.

## The rule

The table never forgets: win 90-minute matches with your formation and your five set-piece routines — lose, and the title slips a matchday closer to someone else.

## How to play

- **Pick your formation** (6 formations, 4 tactics — each with a printed trade-off) before every match.
- **Play the 90 minutes** (30× clock — 3 minutes of play = 90 minutes of football). At every KOTA chance, choose: **Z shoot** (early), **X pass** (patient build-up), **C dribble** (work a better opening). At set pieces, pick a routine (1–5).
- **Substitutions (S):** 3 per match — the bench is a roster, not a decision. A sub refreshes one tired player's legs for the run-in; it does not change the outcome.
- **After every match:** the match report names what won or lost it, and the Season Ledger updates (position, points, goals, squad carry, form, top scorer, matches left).
- **The Board (MANDAT DEWAN):** each phase the Board issues a mandate; bad results lower TRUST. **TRUST 0% = sacked, a real game over.**
- **Training (spend layer):** prize points buy 3 training upgrades (Finishing, Fitness, Defensive Drill) — what you buy changes the optimal season plan.

## The carry

**SQUAD is the season ledger: 62 base, +2 per win, +1 per clean sheet, −2 per injury, −3 while a player is suspended (cap 90). Match strength is the starters' average rating; the ledger is the story of the season.** On the shot run the strip SQUAD moves 66 → 74 → 79 (after MD3, after the SF, at the final); the strip names the cause of each deduction (latest injury, active suspension). Injuries on the run: GILANG (MD6), ILHAM (cup final). Suspension on the run: RIZKY (MD6, served MD7).

## Verified from the real sim (seed 8, one consistent run)

- Cup run: QF 1–0, SF 1–0, FINAL 1–0 — **CUP WINNERS** (7th in the league, 13 PTS, 9–12, RIZKY 2 goals, TRUST 32%).
- Breadth: 90 counted elements (8 teams + 16 players + 6 formations + 4 tactics + 5 set-piece routines + 2 competitions + 12 feats + 14 matchdays + 8 stadiums + 5 match events + 3 trophies + 3 cup rounds + 4 roles).
- Deterministic: seeded RNG, zero `Math.random` / `Date.now` in the sim; run twice byte-identical.

## Play it

Open `game/index.html` in desktop Chrome. No network requests; keyboard + mouse. `node serve.ts` serves it at http://localhost:8080.

## Screenshots

Real renders of the game's own code (`?shot=cover|choice|table|ledger`, seed 8):

1. `1-cover.jpg` — MD4 away at PELITA, 87:00 — KOTA 1–0 on LUKMAN's 79' late winner, with the shoot/pass/dribble call, under the floodlights with the crowd on the pitch edges. The pitch shows numbered players with names, the KOTA ULTRAS banner, the enlarged chairman with the mandate letter, and a wide MANDAT DEWAN band carrying the live mandate ("avoid the bottom 2 by MD4") in large type. The strip shows the real state before MD4 (TRUST 61%, FORM L-W-D, 4 PTS, FATIGUE 67%).
2. `2-choice.jpg` — the formation screen before MD12 away at GARUDA — 8th in the league, TRUST 35%, the board's patience nearly gone: 5-3-2 + COUNTER + NEAR post, the proven choices (formation/tactics + set-piece routines); each formation card shows its dot-diagram, the selected shape has a gold border. The clock reads 00:00 at kickoff; the venue line names GILANG injured.
3. `3-table.jpg` — the MD14 final league table + cup bracket at the end of the season, with the roomier squad panel (all 16 players, name + live rating, in larger type) and the mandate line 'TITLE RACE: FAILED — the cup saved the season' below.
4. `4-ledger.jpg` — FINAL — CUP WINNERS + the final Season Ledger, the cup run (QF/SF/F all 1-0 vs PELITA/SINAR/OMBAK) and the training spend layer (28 PTS), gold cup emblem above the title, three players lifting the cup below the gold rule.

## License

MIT — see LICENSE.
