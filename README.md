# emberfall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/albertodd12/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/albertodd12/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics — Two Bridges, One Boat.** A turn-based tactics game on a
12×9 grid split by a 2-tile-wide river: two bridges (top and middle) and a
little boat below that any hero can board, sail once per turn, and land from
to flank the enemy. Eight heroes — Defender, Mage, Support (Stone Wall raised
on the tiles below her blocks movement and stops flanking), Archer, Fighter,
two Spear users (range 1–2 Pierce), and an Assassin whose Shadowstep
teleports beside an enemy for a flanked ambush (+6 damage, no counter) — blue move tiles, red attack ranges,
a speed-order turn ribbon, terrain that changes the plan (forest/ruin cover,
high ground, a healing shrine, the objective bell), flanking for +20% hit and
+3 damage, an enemy AI that seeks cover and focuses the wounded, and an attack
preview that shows the exact hit breakdown — so every miss explains itself.
Pseudo-3D board: extruded tiles, rope-railed bridges, foam-banked river, a
bobbing sailboat, and living figures with legs, weapons and team glow.
Three maps, mouse + keyboard, synthesized sound, no network, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
