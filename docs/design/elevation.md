# Hills in the top-down game (1.8)

The first-person Lacuna had real elevation, and it made the world feel alive. This is how the top-down game gets
the same feeling without breaking anything that already works.

## What we chose: visual hills, same rules

The land rises and falls in the picture only. The simulation (`src/sim/`) stays a flat field: movement, collision,
line of sight, every attack's shape and every telegraph's reach are exactly what they were, on the server too.
Multiplayer, determinism, replays, the bots and every balance number are untouched.

How other top-down action games do it (research notes):

- **League of Legends, Dota 2:** the playable floor is effectively flat for gameplay; height is mostly art (raised
  jungle walls, river dips). Dota's "high ground" is a rule (vision), League has none. Both read as varied and alive
  because of shading and props, not because units climb.
- **Diablo III/IV, Path of Exile:** the camera looks down on terrain with real height, but combat is resolved on a
  2D navigation mesh. Units visually ride slopes; skills are 2D shapes "draped" on the ground.
- **The common trap:** making height a rule (slower uphill, blocked shots, high-ground bonuses) changes every fight,
  every boss, every number, and needs height on the server. We avoided it on purpose.

## How it works

`src/render/terrain.js`:

1. **One height field per map.** A grid a metre apart over a fixed 256 m square: a few long swells and shorter
   ripples per map (seeded by the map's id), shaped by the map's look (rolling hills, smooth ridges on cliffs and
   passes, leaning dunes in the desert). Amplitudes are a few metres, slopes kept under about 45 degrees.
2. **Level where things stand.** Portals, the Waygate, waystones, houses, wells, the Echo Ring, chests, signs and
   people each get a terrace at the land's own height there (blended so nearby terraces never make a step). Every
   town's square and houses are flat; an arena boss's middle is gentle; the Ring, rifts, delves, the Wishkeep and
   the sky maps are flat. Past the walkable edge the land rises a little: each map sits in a shallow bowl.
3. **Every material lifts itself.** three's `project_vertex` and `worldpos_vertex` shader chunks are patched once at
   start-up: each vertex is raised by the height under it (one shared half-float texture, sampled in the vertex
   shader). So the hero, foes, trees, houses, spells, shadows and the warnings on the ground all ride the land
   together, with nothing kept in step by hand. Full-screen passes (bloom, the colour grade) are untouched.
4. **The ground leans.** A ground mesh about 1.25 m apart (fine enough that ground warnings never sink into a hollow
   between its corners) whose normals follow the slope, so hills are lit like hills. Ground shapes (circles, cones,
   rings, beams) have rings of points inside them, so they lie over hills instead of cutting through.
5. **The camera, the mouse and the bars.** The camera rises and falls gently with the ground under the hero; a
   click finds the point on the drawn land (a few ray steps); health bars and floating numbers sit over the land.
6. **Settings › Hills** turns it all off (every map flat), for anyone who prefers it.

## Tests

`test/sim.test.mjs` (Hills): a forest rolls a few metres; every portal and every house in Haven is level; the arena
is flat; the setting lays maps flat; the simulation never imports the terrain.
