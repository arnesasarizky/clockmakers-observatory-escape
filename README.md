# The Clockmaker's Observatory — 1 Room, 3 Locks, 12-Clue Chain, Keypad + Symbol Dials + Orrery, 2 Endings

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/arnesarizky/clockmakers-observatory-escape/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/arnesarizky/clockmakers-observatory-escape/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

Midnight. A clockmaker has locked you in her observatory-study and left **three locks** on the
door: a brass **keypad**, three **symbol dials**, and an honest **brass keyhole**. Everything you
need is already in this one room, hiding in plain sight — a painting of four ringed stars, three
mobiles hanging in her order, a telescope missing its lens, a clock that has run down, and an
orrery missing its gear.

![The room, mid-escape](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in any desktop browser — fully offline, no build step, no assets to load.
Everything is drawn procedurally on canvas and every sound is synthesized with WebAudio.

- **Click** whatever glows under your cursor; hovering names it first.
- **Inventory bar** (bottom): click an item to hold it, then click where it belongs.
  Double-click / right-click inspects it; select one item and click another to combine
  (the silver gear mounts on the crank).
- **Keyboard**: `Tab` / arrows cycle the room's hotspots, `Enter` interacts, `Esc` closes
  panels, `I` inventory, `J` clue journal, `H` hint, `P` pause, `M` mute. Digits work on the keypad.
- The **objective banner** always names your next thread; the **journal** logs every clue.
- **Hints** unlock only once you're truly stalled (40 s without progress or 3 failed
  attempts) and cost 50 score. Wrong codes buzz and shake; nothing is ever a dead end.
- Timer, move counter and score run throughout; progress **auto-saves** (localStorage) and
  the title screen offers Continue.

## The puzzle chain

1. Search the **desk drawer** → brass winding key + a torn note: *"first the wanderer,
   then the watcher, then the spark."*
2. **Wind the grandfather clock** → it chimes, and a compartment opens: a **silver gear**.
3. The **telescope lens** is buried in the fern pot. Fit it, look through the telescope:
   four bright stars, each ringed — count the rings left to right (the painting on the
   wall shows the same constellation, in plain sight).
4. **Lock 1 — keypad**: enter the four-digit star code.
5. **Lock 2 — symbol dials**: repeat the order she hung the mobiles (comet, moon, star).
6. The **crank handle** hides behind the fireplace tools. Gear + crank into the
   **orrery**, turn until the planets align → a drawer sighs open: the **brass door key**
   and her signed **star chart**.
7. **Lock 3 — brass key**: step into the dawn. Carry the star chart out after looking
   through her telescope, and the night ends differently: *Keeper of the Observatory*.

Two endings, a rank title, and a score that rewards speed, few moves and no hints.

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page, panel markup and styling (keypad, dials, journal, endings) |
| `game/src/rooms.js` | The one room: hotspots, clue texts, objectives, hint ladder |
| `game/src/puzzles.js` | The chain: desk → clock → lens → keypad → dials → orrery → key |
| `game/src/inventory.js` | Items, inspection texts, combinations, inventory geometry |
| `game/src/render.js` | Procedural canvas art: window, clock, mobiles, orrery, 3-lock door, HUD |
| `game/src/input.js` | Mouse + keyboard: hover labels, item use, hotspot cycling |
| `game/src/audio.js` | WebAudio synthesis: tick, wind, chimes, clunks, keypad beeps |
| `game/src/save.js` | localStorage autosave / continue / preferences |
| `game/src/main.js` | State, panels, render loop, timer and scoring |
| `main.ts` | Harness entry: copies `game/` + `screenshots/`, writes the dossier |

Classic scripts (no ES modules), so it runs from `file://` exactly as it runs hosted.
No external requests, no copyrighted assets — all art and audio are generated in code.

## License

MIT — see `LICENSE`.
