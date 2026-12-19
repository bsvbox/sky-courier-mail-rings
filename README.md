# sky-courier-mail-rings

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/bsvbox/sky-courier-mail-rings/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/bsvbox/sky-courier-mail-rings/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Sky Courier: Ring Run is a chase-view flight game over a patchwork island.
Take off from the runway, thread every glowing mail ring in order, manage
throttle, fuel, stall and crosswind, then land gently back home. Four
missions rise from a calm morning post run to a storm courier route at dusk,
with a full instrument panel: airspeed, altimeter, throttle, compass tape,
fuel and hull gauges, a next-ring guide arrow and a live minimap.

Controls: Shift and Ctrl change throttle, arrow keys or the mouse steer,
B brakes, R restarts, and 1 to 4 choose an unlocked mission.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain
static files under `game/` with no network requests and no dependencies;
`main.ts` hands `game/` and `screenshots/` to the grader with the vendored
make.fun dossier library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4eqvbahr&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
