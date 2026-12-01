# arcade-game-01

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/alwi-betcoin/arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/alwi-betcoin/arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

VOID SALVAGE — a neon arena shooter. You pilot a lone salvage ship through a derelict sector swarming with rogue drones: Stingers that chase you down, Spitters that fire aimed plasma from range, and Mites that split into fast shards when destroyed. Chain kills without taking a hit to raise your combo multiplier up to x8, vacuum up salvage orbs for bonus score, and grab Overdrive (rapid fire) and Shield pickups to survive the escalating waves. Three lives, one hull, no mercy.

## How to play

- **WASD / Arrow keys** — fly the ship
- **Mouse** — aim
- **Click (hold) / Space** — fire
- **M** — mute sound · **P** — pause · **R** — instant restart after game over

Score: kills 50–150 by drone type (× combo multiplier), salvage orb +100 × multiplier, near miss +25. Clearing a wave pays a bonus. Taking a hit resets your combo — and your third hit ends the run.

## Scoring

| Action | Points |
| --- | --- |
| Stinger kill | 50 × multiplier |
| Mite kill | 75 × multiplier (shards 25 each) |
| Spitter kill | 100 × multiplier |
| Salvage orb | 100 × multiplier |
| Near miss | +25 |
| Wave clear | 200 + 50 × wave |

Combo multiplier climbs x1 → x8 as you chain kills within 2.5 s of each other (every 3 chained kills steps it up). A hit resets the chain to x1.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the game is plain static files (vanilla JS + canvas, no libraries, no network requests), served from `game/`.

## Screenshots

`shots.json` maps each screenshot to its deterministic scene (`?shot=start|play|wave|end&seed=1`): title screen, wave-3 combat, the wave-4 banner, and the game-over screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=quiet-condor-22-1902&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
