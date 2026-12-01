# Astro Angler

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Anuelss/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Anuelss/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Astro Angler** is a complete 2D arcade game that runs in a desktop browser from
static files — no build step, no network requests, no libraries. You are Pip,
a lone angler fishing the star-sea from a little lantern boat. Cast the hook,
catch comet-fish for points, chain catches into a combo up to x8, and dodge
the void mines that eat your hook and sink your boat. Three reels — then the
tide wins.

## How it plays

- **Move** mouse or A / D (arrow keys work too) · **Cast** click or Space ·
  **Pause** P · **Mute** M
- **Fish:** glimmer minnow 10, comet carp 25, star eel 50, golden koi 100.
  Every catch adds to the combo multiplier (up to x8); an empty cast, a mine
  on the hook, or a mine on the boat breaks it.
- **Waves:** each wave asks for a catch quota (6, then 7, 8 …). Clear it for a
  bonus and a faster, busier tide — more fish, more mines.
- **Power-ups:** drifting bubbles grant a magnet hook (15 s), a shield (one
  boat hit free), or a slow tide (8 s).
- **Lose:** a mine on the boat costs a life. Three lives gone and the game is
  over — the final score, wave, catches and best combo are on the screen.
  Space casts again, instantly.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

Screenshots are staged scenes (`?shot=start|play|wave|end`) played forward by
the game's own rules from a fixed seed — real renders of the game's own code.

---

<sub>Entered on [make.fun](https://make.fun/?ref=anuels&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
