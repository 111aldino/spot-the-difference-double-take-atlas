# Double Take Atlas

Entry for the Make Fun bounty **"Make the best spot the difference game"**
(`best-spot-the-difference-game-20261216-0400`), reward **$100**, deadline
**17 December 2026, 11:00 WIB**. Free entry, built fresh for this bounty.

## The game

Four illustrated places, each drawn twice side by side — ORIGINAL and ALTERED.
Twelve quiet changes hide in every pair: a pink sun over the Dawn Market, an
owl closing its eyes in the Clockmaker's Bench, a fountain stopping in the
Glasshouse, a lighthouse beam switching off at the Harbor at Dusk. Find them
all: gold rings and green checks mark every difference found on both pictures,
and the giant counter always shows how many are LEFT.

- **Mouse:** click a difference on either picture. Wrong clicks shake the
  frame, flash a red ✕ and cost 25 points.
- **Keyboard:** arrows / WASD aim the crosshair, Enter or Space guesses,
  **H** hint (pulsing ring, −50), **Z** magnifier lens (2.2×), **P** pause,
  **R** restart, **N** next place, **1–4** jump to a place.
- Score rewards streaks and fast, mistake-free scenes; procedural WebAudio
  blips mark good clicks, bad clicks, hints and wins. No assets, no network,
  no libraries — every scene is deterministic canvas vector art
  (`game/src/scenes.js`), so both panels share identical texture and only the
  twelve listed differences change.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in check (Node 22), exactly as the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json`
via the vendored `vendor/makefun-game.ts`. Screenshot states are reproducible
with `game/index.html?shot=1` … `?shot=4` (see `shots.json`).

## Layout

- `main.ts` — entry program; writes the dossier.
- `vendor/makefun-game.ts` — make.fun kit library, unchanged.
- `game/index.html`, `game/src/main.js` — UI, input, scoring, sound.
- `game/src/scenes.js` — the four scenes and their 48 differences as data.
- `screenshots/` — four real 1280×720 renders of the game mid-play.
- `LICENSE` — MIT.
