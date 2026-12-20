# Blox native engine (V1.32, WebAssembly)

Real C + C++ engine modules compiled to a single freestanding
`blox-native.wasm`. No libc, no libm, **zero imports** — JS only has
to instantiate it:

```js
const { instance } = await WebAssembly.instantiate(bytes, {});
const ex = instance.exports;          // 84 exports incl. memory
ex.bx_version();                      // 132
```

## Files

| File | Contents |
|---|---|
| `blox_physics.h` | Shared types, freestanding math (sin/cos/atan2/exp approximations, vec3, AABB), full public ABI |
| `blox_physics.c` | Point-body integration, AABB overlap/resolve, ray-AABB, character controller (axis-separated, step-up, coyote time, jump buffering), spatial hash broadphase, freestanding memset/memcpy/memmove/memcmp |
| `blox_rng.c` | xoshiro256** (seeded via splitmix64) + PCG32 cosmetic stream, distributions, weighted pick, shuffle |
| `blox_path.cpp` | A* (binary heap, octile/Manhattan, weighted cells, no corner-cutting, string-pull smoothing), multi-goal, Dijkstra distance field, grid LOS |
| `blox_steering.cpp` | Seek/flee/arrive/wander/avoid/pursue/evade, flocking (boids), follow-path |
| `blox_particles.cpp` | 8192-particle pool: burst/spray/ring/rate emitter, gravity/drag/wind/turbulence, floor bounce, compaction |
| `blox_terrain.cpp` | Value noise, fBm, ridged, domain-warped, terrain/island height, normals, slope, biome fields, heightmap fill |
| `blox_ball.cpp` | Ball with spin/Magnus/bounce friction/rolling, ball-ball collision, arcade car with boost/drift |
| `test_main.cpp` | Native assertion harness (137k checks) |
| `../native-test/wasm-smoke.js` | Node smoke test of the actual .wasm ABI |

## Build

```sh
# WASM (note -fvisibility=default: clang's wasm target defaults to
# hidden visibility, and without it --export-dynamic exports nothing
# and the module dead-strips to ~355 bytes)
clang --target=wasm32 -O3 -nostdlib -fvisibility=default \
  -fno-exceptions -fno-rtti \
  -Wl,--no-entry -Wl,--export-dynamic \
  -o ../blox-native.wasm \
  blox_physics.c blox_rng.c blox_path.cpp blox_steering.cpp \
  blox_particles.cpp blox_terrain.cpp blox_ball.cpp

# Native tests (C files as C11, C++ files as C++17)
gcc -O2 -std=c11   -Wall -Wextra -c blox_physics.c
gcc -O2 -std=c11   -Wall -Wextra -c blox_rng.c
for f in path steering particles terrain ball; do
  g++ -O2 -std=c++17 -Wall -Wextra -c blox_$f.cpp; done
g++ -O2 -std=c++17 -Wall -Wextra -c test_main.cpp
g++ *.o -lm -o blox-test && ./blox-test     # -lm only for the harness
node ../native-test/wasm-smoke.js
```

Initial linear memory is ~4.8 MiB (fixed static buffers: A* heap/
scores, particle pool, spatial hash). The .wasm file itself is ~50 KB.

## JS calling conventions / memory layout

- All pointers are **wasm32 byte offsets** into `ex.memory`.
  Float offsets for typed arrays: `ptr / 4`.
- Bulk data lives in fixed buffers; get the offset once, view it with
  a typed array, and **re-create views after any `memory.grow()`**
  (the old ArrayBuffer detaches). Nothing here grows memory itself.
- Multi-float results are written to a caller-supplied `float*`
  (usually `bx_scratch_ptr() + n*4`); the return value is a small
  flag/status word. Passing `0` as an out-pointer means "start of
  scratch". Scratch is 4096 floats of free space — the engine keeps
  no state there between calls.
- `uint32_t` returns (e.g. `bx_rng_next()`) arrive in JS as signed
  i32; use `>>> 0` for the unsigned value.
- Angles are radians; heading 0 faces +X, increasing heading turns
  toward +Z (`atan2(z, x)` convention). Distances are studs, times
  seconds, gravity is a positive number pulling down.

### Buffers

| Getter | Type / stride | Capacity | Layout |
|---|---|---|---|
| `bx_scratch_ptr()` | float | 4096 | free out-parameter space |
| `bx_colliders_ptr()` | float ×6 | 2048 boxes | `minX,minY,minZ, maxX,maxY,maxZ` per box |
| `bx_grid_ptr()` | uint8 | 256×256 | row-major `y*width+x`; 0 free (cost 1), 1 blocked, 2–255 cost |
| `bx_path_ptr()` | int32 ×2 | 65536 nodes | `x,y` pairs, start → goal |
| `bx_obstacles_ptr()` | float ×4 | 512 | `x,y,z,radius` (steering avoid) |
| `bx_particles_ptr()` | float ×12 | 8192 | `x,y,z, vx,vy,vz, life,maxLife, size, r,g,b`; `life<=0` = dead, alpha = `life/maxLife` |

### Key calls

```js
const scratch = ex.bx_scratch_ptr();
const F = () => new Float32Array(ex.memory.buffer); // re-create after grow

// Point body: out[8] = x,y,z, vx,vy,vz, onGround, impactSpeed
// flags: 1 grounded, 2 bounced. _ex adds restitution/friction/drag.
ex.bx_phys_step(px,py,pz, vx,vy,vz, dt, gravity, floorY, scratch);

// Character: state[12] in scratch or any float slot:
// {x,y,z, vx,vy,vz, halfX,halfY,halfZ, onGround, coyote, jumpBuffer}
// Fill bx_colliders_ptr() first; pass the box count.
// flags: 1 ground, 2 head-bump, 4 wallX, 8 wallZ, 16 jumped
ex.bx_character_step(statePtr, colliderCount, wishX, wishZ,
                     dt, gravity, jumpVel, accel, stepHeight, jumpPressed);

// A*: fill bx_grid_ptr() (Uint8Array view), then:
const len = ex.bx_astar(w, h, sx, sy, gx, gy, allowDiagonal, smooth);
// len>0: nodes in bx_path_ptr() as Int32Array x,y pairs
// len=-1 no path, -2 bad args; ex.bx_astar_cost() = path cost

// Steering modes: 0 seek 1 flee 2 arrive 3 wander 4 seek+avoid
// 5 pursue 6 evade. out[6] = steerXYZ, desiredVelXYZ.
// wanderStatePtr: caller-kept float (wander heading).
ex.bx_steer(mode, px,py,pz, vx,vy,vz, tx,ty,tz, tvx,tvy,tvz,
            maxSpeed, maxForce, slowRadius, dt,
            wanderStatePtr, obstacleCount, scratch);

// Particles: render straight from bx_particles_ptr() view.
ex.bx_particles_init(8192, gravity, drag, floorY, bounce);
ex.bx_particles_burst(x,y,z, count, speed, life, size, spread, upBias, r,g,b);
const alive = ex.bx_particles_step(dt);
ex.bx_particles_count(); ex.bx_particles_get(i, scratch); // +alpha at [12]

// Terrain/noise: pure functions of (x, z, seed), output ~[-1,1]
ex.bx_noise2(x, y, seed);
ex.bx_fbm2(x, y, octaves, lacunarity, gain, seed);
ex.bx_terrain_height(x, z, seed, amplitude, frequency); // sea level = 0
ex.bx_terrain_normal(x, z, seed, amplitude, frequency, eps, scratch);

// Ball state[12] = {x,y,z, vx,vy,vz, spinX,spinY,spinZ, radius, invMass, drag}
// flags: 1 floor, 2 ceiling, 4 wallX, 8 wallZ
ex.bx_ball_step(statePtr, dt, gravity, restitution, floorFriction,
                minX,minY,minZ, maxX,maxY,maxZ);
ex.bx_ball_kick(statePtr, dvx,dvy,dvz, hitX,hitY,hitZ);

// Car state[16] = {x,y,z, vx,vy,vz, heading, steer, boost, wheelSpin,
//   grounded, drift, speed, yawRate, boostTimer, padCooldown}
// input[6] = {throttle, steer, handbrake, boost, jump, dt}
// flags: 1 grounded, 2 boosting, 4 drifting, 8 airborne
ex.bx_car_reset(statePtr, x, y, z, heading);
ex.bx_car_step(statePtr, inputPtr, floorY, slope,
               engineAccel, maxSpeed, grip, boostAccel);

// RNG: deterministic per seed; cosmetic stream is independent.
ex.bx_rng_seed(seedLo, seedHi);
ex.bx_rng_next() >>> 0;  ex.bx_rng_float();  ex.bx_rng_range(lo, hi);
ex.bx_rng_int(n);
```

### Other exports

`bx_version_string_ptr` (NUL-terminated ASCII in memory),
`bx_aabb_overlap` (out: penXYZ + min axis), `bx_aabb_resolve`
(out: new center, normal, depth), `bx_ray_aabb` (out: t, hit XYZ,
normal XYZ), `bx_hash_clear/insert/query/entry_count` (spatial hash;
query writes deduplicated int32 ids), `bx_rng_jump/gauss/direction/
disc/weighted/shuffle/chance/int_range`, `bx_rng_cosmetic_*`,
`bx_hash2_float`, `bx_astar_multi`, `bx_grid_distances`,
`bx_grid_los`, `bx_flock`, `bx_follow_path`,
`bx_particles_spray/ring/emit/clear/set_wind/compact`,
`bx_noise2_tiled`, `bx_ridged2`, `bx_warped_fbm2`,
`bx_island_height`, `bx_terrace`, `bx_terrain_slope`,
`bx_biome_fields`, `bx_terrain_fill`, `bx_noise1`, `bx_fbm1`,
`bx_ball_collide`, `bx_car_boost_pad`, plus capacity getters
(`bx_scratch_len`, `bx_colliders_max`, `bx_grid_max`,
`bx_obstacles_max`, `bx_particles_max`) and the freestanding
`memset/memcpy/memmove/memcmp`.
