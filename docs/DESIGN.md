# Game Design — Romchyk: Happy Farm (Ромчик: Весела Ферма)

> These notes describe the first version (now in `v1/`). What changed in the second one is in the README.

Date: 2026-06-12

> **Update, 2026-12-24 (release 4).** Where the text below differs, this section wins.
>
> - **Helper.** The cart became a vehicle from the `VEHICLES` table; `Garage` counts the unlocked
>   ones (`rf_vehicle`). Small vehicles tow a trailer, the bus and the van have a roof rack.
>   Wheels turn by distance driven; mirrored drawings keep their numbers readable.
> - **Celebration** (~13 s): `game.scene` is `parade` (the vehicle leads, `game.fedList` follows it
>   along the `PARADE_WAY` curve and is counted), then `gift` (barn doors, new vehicle). Both run on
>   time only, so nothing can stall; a tap hurries the gift up. The unlock is saved at the start.
> - **Several pieces.** `request.need / got / owed`: every tap on the food owes one piece, the
>   vehicle loads one per 0.45 s. Extra taps are harmless, quick taps are not lost. The plan per
>   round is `planPieces`.
> - **Tasks with signs** (`putSigns`): `letter`, `number` (from round 3), `howMany` (from round 4).
>   They reveal themselves after 18 s like the rest.
> - **Voice.** `speechSynthesis` is gone for good. `Letters` is the only player of recordings:
>   `say()` answers a tap and interrupts, `queue()` waits for its turn (counting, questions, names).
> - **iPhone.** `audioSession` is `playback`; a suspended or interrupted context is resumed on every
>   touch and on every return to the page.
> - **Offline.** `sw.js`, cache `rf-vN`; it deletes only `rf-` caches, the sister games share the origin.

## Goal

A calm, logical farm game for Romchyk (4 years old). He already has a fast
side-scroller ("The Big Race"); this game deliberately goes the other way:
a static top-down farm where nothing rushes him, and the core verb is
*helping* — feeding hungry animals — instead of collecting at speed.
Distribution stays the same: parents open a link on any phone or laptop.
Controls must work for a small child: tap what you want, no fail state,
frequent rewards.

## Why top-down feeding instead of a side-scroller

- The previous game trains reaction (tap to jump in time). This one trains
  *deliberate choice*: listen to the request, find the right food among
  seven options, deliver it to the right animal. Two-step cause and effect.
- A static scene removes all time pressure. The world waits for the child
  indefinitely and escalates help instead of failing.
- Feeding animals is a nurturing fantasy a 4-year-old already plays out
  with toys; it needs no tutorial.

## Audience constraints → design decisions

| Constraint | Decision |
|---|---|
| 4-year-old motor skills | Everything is tap-to-act. Tap targets are 56–72 logical px circles; the cart drives itself. |
| Frustration tolerance | No game over. Wrong taps answer with the tapped thing's name and a gentle hint; the right target glows. |
| Attention span | One request on screen at a time; reward (sound + hearts + spoken count) on every delivery; celebration every 5 feedings (~2–3 min). |
| Reading ability: none | All feedback is voice (uk-UA TTS) + pictures; the text bubble exists for parents and for muted play. |
| Patience varies | Idle escalation: ~8 s spoken nudge + glow, ~15 s dotted path from cart to target, ~24 s big pulsing glow. Mini-tasks auto-reveal after 18 s. |
| Distribution: "send mom a link" | Single static `index.html`, GitHub Pages, no build, no assets. |

## Core loop

1. One animal gets hungry: a pulsing thought bubble with the wanted food
   appears over it, the voice names both: «Це зайчик. Зайчик хоче морквинку!»
2. The child taps the food spot → the cart drives there and picks it up
   (the food shows in the basket): «Несемо морквинку до зайчика!»
3. The child taps the hungry animal → the cart delivers, the food flies
   into the animal, hearts and sparkles burst, the voice counts: «Один!»
4. After `GOAL_FED = 5` deliveries: confetti celebration, fanfare, the five
   hearts are counted out loud one by one, then a new round starts with a
   reshuffled queue of hungry animals.

Forgiveness details:

- Proximity completes actions: if the cart ends up near the right food or
  the right animal for any reason (ground-tap strolling, keyboard driving),
  the pickup/delivery just happens.
- Tapping the ground simply walks the cart there — never a penalty.
- Tapping any non-target animal plays its sound (tap-toy), sometimes with
  its name spoken; tapping the wrong food or wrong animal during a request
  gets a naming correction («Це сіно. А треба кукурудзу!») plus a glow on
  the right target.

## MVP scope

- 6 feedable animals (rabbit, cow, sheep, chicken, pig, goat), 2 ambient
  tap-toys (duck on the pond, horse), 7 food spots (carrot/cabbage/corn
  beds, apple tree, haystack, pumpkin and potato patches).
- 3 game states: `title`, `playing`, `celebration`. Inside `playing` a
  single discriminated `request` object (phases `needFood → goingToFood →
  carrying → goingToAnimal → feeding`) or a `miniTask` object is active —
  never both.
- 3 mini-task types, max ~2 per round, triggered after the 2nd and 4th
  feeding with 75 % probability: `sound` («Хто сказав му-у?»), `findFood`
  («Знайди морквинку!»), `findColor` («Знайди помаранчеву морквинку!»).
  Wrong answers name what was tapped and re-ask; after 9 s the prompt
  repeats and the target glows; after 18 s the task reveals itself with
  praise and the game moves on. Mini-tasks never block feeding progress.
- Number learning: spoken count on each feeding, a big popping digit, a
  5-heart HUD that fills, and the counting ceremony during celebration.

## Accessibility / mobile

- Logical coordinate system: the shorter screen side is always 540 units,
  so sizes are finger-friendly on any device; positions come from two
  fractional layout tables (landscape / portrait) chosen per orientation,
  re-evaluated live on resize/rotation.
- DPR-aware canvas capped at 2; `viewport-fit=cover` with safe-area insets
  for the mute button and speech bubble; `touch-action: manipulation`,
  no text selection, no tap highlight, `gesturestart`/`contextmenu`
  suppressed.
- Input: unified `pointerdown` (touch + mouse); optional keyboard
  (arrows/WASD drive the cart, proximity does the rest).
- Audio (WebAudio + speechSynthesis) initializes only on the PLAY tap (iOS
  autoplay policy); `visibilitychange` suspends/resumes the AudioContext.
  Muting silences music, SFX and voice; the text bubble always shows.

## Technical architecture

- **One file**, no dependencies, no build. Canvas 2D for the farm; HTML
  overlays only for the title screen, mute button and speech bubble.
- **Strings**: every Ukrainian user-facing phrase lives in one `UA`
  constant with explicit grammatical-case fields per entity (nominative /
  accusative / genitive, pronoun gender) so generated sentences stay
  correct. Code and comments are English.
- **Voice**: `speechSynthesis` with a uk-UA voice (prefers "Lesya" /
  enhanced variants), per-emotion rate/pitch presets (calm / warm /
  excited / fun). Policy is centralized in `Voice.say`: the bubble always
  shows; a busy voice drops the line unless `force` (interrupt) or `queue`
  is requested. Bubble display time scales with text length.
- **Music/SFX**: procedural WebAudio — a gentle 84 BPM pentatonic loop
  scheduled with the lookahead pattern, oscillator/noise SFX recipes per
  animal (vibrato saw moo, wobbly triangle bleat, square chicken beeps…).
  Music ducks under voice. One shared noise buffer.
- **Flow control**: a game-time scheduler (`after(sec, fn)` on `game.time`)
  instead of `setTimeout`, cleared on every big transition; a watchdog
  restarts the request loop if the game ever ends up idle. The main loop is
  one rAF with dt clamped to 50 ms; all state mutation lives in `update()`,
  never in draw code.
- **Testability**: a small `window.RF` debug API (state snapshot, synthetic
  taps by entity key, fixed-step simulation) drives headless smoke tests
  and is harmless in production.

## Future expansions

1. Path drawing: trace a line from the animal to the food with a finger,
   the animal walks the drawn path.
2. Planting / watering / harvesting cycle on the beds (the regrow moment is
   already visually hinted by the pickup pop).
3. Drag-and-drop food sorter: feed three animals at once from a tray.
4. Route deliveries: the cart takes 2–3 foods in one trip, child plans the
   order.
5. More animal voices and seasonal dressing (winter farm, rain, night with
   fireflies).
6. Parent panel: which animals/foods/colors the child recognizes, mirroring
   the adaptive-learning approach of The Big Race.
7. Pre-generated neural TTS clips (edge-tts pipeline from the previous game)
   replacing speechSynthesis for warmer voice lines.

## Explicitly out of scope

- Scores and records — pointless at this age.
- Third-party assets and network calls.
- Fail states of any kind — wrong answers are teaching moments, timeouts
  are reveals, and the celebration always happens.
