# Solstice Horizon

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/452827433-ui/solstice-horizon/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/452827433-ui/solstice-horizon/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original, zero-dependency WebGL 3D open-world exploration game built for the [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) bounty on [make.fun](https://make.fun).

## Features
- **3D Open World (Offline Desktop Chrome)**: Sunlit coastal cliffs, emerald highlands, turquoise cove, canyon river, alpine summit, and amber road network rendered with custom WebGL shaders and zero external network requests.
- **On Foot & Dune Rover Traversal**: Seamless switching (`F`) between exploring on foot (`WASD`, `Shift` sprint, `Space` jump) and driving an all-terrain Dune Rover (`Space` turbo boost, dust trails, slope-reactive chassis).
- **Five Horizon Landmarks**: Amber Relay Outpost, Solaris Lighthouse, Sunken Aqueduct, Windspire Mill, and Starwatch Observatory.
- **Navigation, Map & Tasks**: Restore all 4 Solstice Beacons, discover 6 Sunstone Relics, follow glowing road signposts, top compass bar, live minimap, and interactive full-screen world map (`M`) with clickable custom waypoints.
- **Procedural Web Audio**: Dynamic rover engine hum, footsteps, beacon restoration chords, and relic chimes.

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080 in Chrome
```

## Build Dossier Output
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License
MIT
