# Sunny Plot, a cozy gardening game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

Sunny Plot is a cozy gardening game built for the make.fun competition
[best-gardening-game-20261201-2200](https://make.fun/c/best-gardening-game-20261201-2200)
("Make the best gardening game", Games, $100 pot shared by the top 50).
Rare golden crops pay triple, the Green Thumb meter rewards steady work
with double harvests, pests threaten the beds from day 4, and rain days
water everything for free. Soil moisture carries across days (the
droplets on each bed), a garden bee visits one growing bed a day to help
it grow, and Berry is a Winter-only crop that pays the most.

## How to play

You tend a garden of 15 soil beds across 4 seasons of 7 days each (28 days
in all). Plant seeds, water them, watch them grow through 4 stages, and
harvest 12 crops before the end of day 28 to win.

- Move: arrow keys or WASD (W also waters, so use the arrows to walk up),
  or click a spot to walk there.
- Select a seed: keys 1-5, or click a seed packet. Press B, or the BUY
  button, to buy more seeds with coins.
- Plant: stand next to a bed and press Space, or click the bed.
- Water: press W, or click a bed with a growing crop. Watered soil turns
  dark. Each watering adds two steps of moisture, and a bed can be watered
  again until it is Soaked. The droplets on each bed show its moisture,
  which dries one step a day, so one watering keeps a bed growing for two
  days, and watering it to Soaked keeps it growing for three days. Soaked
  soil grows two steps a day, dry soil none. A freshly planted seed starts
  dry, so water it the same day or it will not grow.
- Harvest: press E on a mature crop, or click it. Mature crops glow gold.
- Pull weeds and pests: press Q, or click the bed. Pests appear from
  day 4 on growing crops and stop them growing until pulled.
- Pause: P or Esc. Mute: M. Space restarts after the season ends.

Golden crops: when a crop matures there is a small chance it turns
golden, and a golden harvest pays triple coins. The Green Thumb meter
fills as you plant, water, harvest, and pull weeds and pests. When it
fills, Green Thumb turns on for the rest of the day: harvests pay
double (golden harvests pay six times) and watered crops grow one
extra stage at day end. Rain days water every planted bed for free
and refill the can. Score is coins plus 10 per harvest.

Each crop has a favourite season (Carrot in Spring, Tomato and Sunflower in
Summer, Pumpkin in Autumn, Berry in Winter) and grows one extra stage on a
watered day in that season. Carrots mature in 2 days, Tomatoes and Berries
in 3, Sunflowers in 4, Pumpkins in 6. Berry only grows in Winter.
Harvests pay coins: Carrot 5, Sunflower 7, Tomato 8, Pumpkin 12, Berry 14.
A bee visits one growing bed each day and helps that crop grow one extra
stage. The day summary says how many crops grew, how many are ready, and
which crop the bee visited.

## How to run it

No build step, no network. Serve the `game/` folder with any static server:

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or open `game/index.html`
through any static file server.

## How it is built

Plain Canvas 2D, no libraries, no external assets, all art drawn in code
and all sounds synthesized with WebAudio. The source is split into files
with one clear job each:

- `game/src/config.js`: every tuning number and colour
- `game/src/random.js`: seeded RNG (mulberry32)
- `game/src/world.js`: rules and state only (beds, crops, water, weeds,
  days, seasons, goal)
- `game/src/soil.js`: per-bed soil moisture across days
- `game/src/bees.js`: the garden bee that visits one growing bed a day
- `game/src/input.js`: keyboard and pointer input
- `game/src/render.js`: all drawing (garden, gardener with watering can,
  HUD calendar, inventory)
- `game/src/sound.js`: synthesized sound effects
- `game/src/shots.js`: staged screenshot scenes, played by the real rules
- `game/src/main.js`: boot and the fixed-step game loop

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`.

## Entry details

- Owner: [Myu1210](https://github.com/Myu1210)
- Repository: [best-gardening-game-20261201-2200](https://github.com/Myu1210/best-gardening-game-20261201-2200)
- Competition: best-gardening-game-20261201-2200
- Referral code: 69rynwpc
- License: MIT

Built by @yuni (sage-wren-97) for make.fun.
