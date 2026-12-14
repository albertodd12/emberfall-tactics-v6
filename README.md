# emberfall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/albertodd12/emberfall-tactics-v6/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/albertodd12/emberfall-tactics-v6/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Campaign — Six Missions, Two Bridges, One Boat, One Tyrant.**
A turn-based tactics campaign on a 12×9 grid split by a 2-tile-wide river in
every mission: two bridges and a little boat that any hero can board, sail
once per turn, and land from to flank the enemy. Choose your mode on the
title screen or the HUD chips in every battle: **▶ Campaign** (6 missions in
order), **⚔ Skirmish** (any mission), or **☠ Boss Finale** (straight to the
Ember Tyrant). Each mission has one tegas objective shown in the command
deck with live progress: kill the Warden and ring the Bell, rout the Ashen
Guard, hold the river 6 turns, smash all 5 barricades, night-crossing bell
run, and the boss finale. Destructible barricade cover gives adjacent units
-25 to be hit until you click it in range and smash it — flanking negates
it outright. Eight heroes with war-banner silhouettes — Defender, Mage,
Support (Stone Wall raised below her blocks movement and stops flanking),
Archer, Fighter, two Spear users (range 1–2 Pierce), and an Assassin whose
Shadowstep teleports beside an enemy for a flanked ambush (+6 damage, no
counter) — against ash-spiked Husks, Spitters, Brutes, twin-axe Raiders,
one-eyed Cinder Oracles, Bell Wardens and the winged Ember Tyrant (92 HP).
Blue move tiles, red attack ranges, a speed-order turn ribbon, terrain that
changes the plan (forest/ruin cover, high ground, a healing shrine, the
objective bell), flanking for +20% hit and +3 damage building Momentum, an
enemy AI that uses both bridges, seeks cover and focuses the wounded, sudden
death from turn 25, and an attack preview that shows the exact hit breakdown
— so every miss explains itself. Pseudo-3D board: extruded tiles, rope-railed
bridges, foam-banked river, a bobbing sailboat, and living figures with
banners, legs, weapons and team glow. Mouse + keyboard, synthesized sound,
no network, no build step. v9 readability pass: a live HUD truth panel
(BOSS hp · SUDDEN DEATH 25 · OBJ · MOMENTUM · COVER -25) over every battle,
an 8-hero strip with Stone Wall / Shadowstep readiness chips, outlined
silhouettes with contact shadows and HP plates, numbered bridge labels, a
dashed boat-flank arrow to the east bank, cracked barricades with health
pips, darker river water, and an ember/vignette atmosphere pass.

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
