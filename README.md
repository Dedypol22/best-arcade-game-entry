[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Dedypol22/best-arcade-game-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Dedypol22/best-arcade-game-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# PRISM HARVEST — Neon Orchard Siege

A single-screen twin-stick arcade defender. You are **Warden Lumen**, keeper of a neon crystal orchard. Shard-moths pour through glowing gates to eat the five prism-fruit trees — or to shatter you. One rule, learned in ten seconds: move, aim, hold fire — and every risky graze builds the GRAZE CHAIN: five grazes feed your combo toward x12, and a chain of ten calls a Gilded Elite down on you.

## How to run

```bash
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

The game is plain static files under `game/` — no build step, no network requests, no libraries. To hand the entry in (copies `game/` and `screenshots/` to the output directory and writes `dossier.json`):

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Mouse | Aim |
| Hold left mouse (or J) | Fire prism shards |
| Space / Shift | Dash (brief invulnerability, light trail) |
| E / right mouse | Starfall Nova bomb |
| 1–3 / mouse click | Choose an upgrade card |
| P | Pause |
| M | Mute |
| R | Instant restart |
| Enter | Start / confirm |

## What's inside

- **12 enemy species**, each with its own silhouette, colour and behaviour: Sprout Mite, Dartwing, Bulwark Beetle, Splitter Pod, Spitter Moth, Orbiter Wasp, Ember Kamikaze, Weaver, Shieldbearer, Bloom Mender, Burrower and the Gilded Elite.
- **9 weapons**: Prism Bolt, Twin Prism, Tri-Fan, Piercing Lance, Ricochet Shard, Orbit Blades, Frost Prism, Ember Scatter and the Starfall Nova bomb. Timed pickups drop from elites and bosses and announce themselves on screen.
- **12 permanent upgrades** drafted 1-of-3 between waves: damage, fire rate, move speed, dash charge, gem magnet, max HP, crit chance, multishot, Nova bombs, tree regrowth, slower combo decay and gem value.
- **30 named wave patterns** — First Flutter, Crossfire, Bulwark Line, Splitter Swarm, Spitter Ring, Burrow Ambush, Weaver Webs, Elite Rush and more — with readable escalation and glowing spawn gates.
- **5 bosses**, one every fifth wave: Shardmother (radial bursts + mite summons), Glass Leviathan (sweeping charges + shard walls), Prism Tyrant (spiral fire + shield phases), Hollow Moth King (teleports + web traps) and Starfall Matriarch (meteor markers + elite escorts). Each has an HP bar and an enrage phase at 50% HP.
- **Scoring that pays for risk — GRAZE CHAIN**: combo multiplier x1–x12, plus a named GRAZE CHAIN meter in the HUD. Each near-miss graze scores more than the last (+5 per chain step, capped), every 5 grazes adds +1 combo, and the chain breaks the moment you are hit. Chain-kill bonuses, no-hit wave bonuses, tree-preserved bonuses, boss speed bonuses and gem streaks stack on top. Score popups float at every kill.
- **Gilded Surge event**: reach a graze chain of 10 and a Gilded Elite crashes through a spawn gate hunting you — banner, gold ring and "GILDED!" popup included. Kill it for a weapon drop; let it live and it eats your orchard.
- **Starfall Nova hitstop**: the Nova bomb (and every boss kill) freezes the siege for a heartbeat — enemies crawl at 8% speed while shard particles keep flying, with a white hitstop ring at the Warden.
- **Arcade structure**: score at the top, lantern lives counted in the top-left corner, wave number top-right, 3 difficulties (Sprout / Guardian / Tempest), an extra life every 25,000 points, a game-over screen with the final score and the named cause of death, an "ORCHARD SAVED" victory at Wave 30, then endless mode.
- **Procedural sound**: WebAudio chirps, shatters, explosions, pickup arpeggios, boss alarms and a looping synth arpeggio. No audio files.
- **Deterministic screenshot states** via `?shot=cover|boss|upgrade|gameover&seed=7`.

## Source layout

One clear job per file under `game/src/`: `config.js` (constants and palette), `random.js` (seeded RNG), `enemies.js` (the 12-species table and behaviours), `weapons.js` (9 weapons and the 12-upgrade draft), `waves.js` (30 wave patterns and 5 bosses), `particles.js` (shard bursts, popups, shake), `audio.js` (procedural WebAudio), `input.js` (keyboard + mouse), `render.js` (arena, sprites, HUD, screens), `game.js` (state machine and scoring), `shots.js` (screenshot states), `main.js` (bootstrap and the `window.__game` debug hook).

## License

MIT — see `LICENSE`. The game, its art, names and sounds are original.
