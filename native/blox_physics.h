/*
 * blox_physics.h -- shared types, freestanding math and the public C ABI
 * for the Blox V1.32 native engine (WebAssembly build).
 *
 * Freestanding contract
 * ---------------------
 * Every translation unit in native-src/ is written against no libc at
 * all: no malloc, no printf, no <math.h> calls.  The only headers used
 * are <stdint.h>/<stddef.h> (compiler-provided, freestanding-safe).
 * Transcendental helpers below are small polynomial approximations so
 * the wasm32 link (-nostdlib) never needs libm imports; sqrt/fabs lower
 * to single wasm instructions via the compiler builtins.
 *
 * JS calling convention (summary; see README.md for the full layout)
 * ------------------------------------------------------------------
 *  - All pointers crossing the boundary are wasm32 byte offsets into
 *    the module's linear memory (exported as `memory`).
 *  - Bulk data lives in fixed static buffers inside the module.  JS
 *    asks for a buffer's offset once (bx_scratch_ptr(), bx_grid_ptr(),
 *    bx_path_ptr(), bx_particles_ptr(), bx_colliders_ptr()) and then
 *    views it with a typed array.  Re-create the view after any
 *    memory.grow(), which detaches the old ArrayBuffer.
 *  - Functions that produce several floats write them to a caller
 *    supplied float* (usually bx_scratch_ptr() + n*4) and also return a
 *    small status/flag word, so hot paths need no allocation in JS.
 *  - Passing 0 as an out-pointer means "use the start of scratch".
 *    (Address 0 is technically writable in wasm; we reserve it as the
 *    null sentinel and never place a real buffer there.)
 */
#ifndef BLOX_PHYSICS_H
#define BLOX_PHYSICS_H

#include <stdint.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/* ------------------------------------------------------------------ */
/* Scalar helpers                                                      */
/* ------------------------------------------------------------------ */

#define BX_PI       3.14159265358979323846f
#define BX_TAU      6.28318530717958647692f
#define BX_HALF_PI  1.57079632679489661923f
#define BX_EPS      1.0e-6f

static inline float bx_fabsf(float x) { return __builtin_fabsf(x); }
static inline float bx_sqrtf(float x) { return x > 0.0f ? __builtin_sqrtf(x) : 0.0f; }
static inline float bx_minf(float a, float b) { return a < b ? a : b; }
static inline float bx_maxf(float a, float b) { return a > b ? a : b; }
static inline float bx_clampf(float x, float lo, float hi) {
    return x < lo ? lo : (x > hi ? hi : x);
}
static inline int bx_clampi(int x, int lo, int hi) {
    return x < lo ? lo : (x > hi ? hi : x);
}
static inline float bx_lerpf(float a, float b, float t) { return a + (b - a) * t; }
static inline float bx_signf(float x) { return (x > 0.0f) ? 1.0f : ((x < 0.0f) ? -1.0f : 0.0f); }

/* floor() without libm.  Exact for |x| < 2^31, which covers every
 * coordinate this engine will ever see (studs, cells, noise space). */
static inline float bx_floorf(float x) {
    if (x >= 2147483648.0f || x <= -2147483648.0f) return x;
    int32_t i = (int32_t)x;              /* truncates toward zero */
    float f = (float)i;
    return (x < f) ? f - 1.0f : f;
}
static inline float bx_ceilf(float x) { return -bx_floorf(-x); }
static inline float bx_fracf(float x) { return x - bx_floorf(x); }
static inline float bx_roundf(float x) { return bx_floorf(x + 0.5f); }

/* Smoothstep / smootherstep (Perlin) -- the easing used by terrain
 * noise interpolation and by steering arrival curves. */
static inline float bx_smoothstep(float t) {
    t = bx_clampf(t, 0.0f, 1.0f);
    return t * t * (3.0f - 2.0f * t);
}
static inline float bx_smootherstep(float t) {
    t = bx_clampf(t, 0.0f, 1.0f);
    return t * t * t * (t * (t * 6.0f - 15.0f) + 10.0f);
}

/* Sine via range reduction + Taylor polynomial to x^15.  After
 * reduction |x| <= pi, where the truncated series is accurate to
 * roughly 1e-6 -- plenty for steering wander and particle spread,
 * and it keeps the module import-free. */
static inline float bx_sinf(float x) {
    float k = bx_roundf(x / BX_TAU);
    x -= k * BX_TAU;
    float x2 = x * x;
    float poly = 1.0f + x2 * (-1.0f / 6.0f + x2 * (1.0f / 120.0f +
                 x2 * (-1.0f / 5040.0f + x2 * (1.0f / 362880.0f +
                 x2 * (-1.0f / 39916800.0f + x2 * (1.0f / 6227020800.0f -
                 x2 * (1.0f / 1307674368000.0f)))))));
    return x * poly;
}
static inline float bx_cosf(float x) { return bx_sinf(x + BX_HALF_PI); }

/* atan() rational approximation (max error ~0.005 rad) plus the
 * usual quadrant logic for atan2.  Used for heading angles where
 * a fraction of a degree is invisible. */
static inline float bx_atanf(float x) {
    float ax = bx_fabsf(x);
    float a;
    if (ax > 1.0f) {
        float inv = 1.0f / ax;
        a = BX_HALF_PI - inv / (1.0f + 0.28125f * inv * inv);
    } else {
        a = x / (1.0f + 0.28125f * x * x);
        return a;
    }
    return x < 0.0f ? -a : a;
}
static inline float bx_atan2f(float y, float x) {
    if (x > 0.0f) return bx_atanf(y / x);
    if (x < 0.0f) return bx_atanf(y / x) + (y >= 0.0f ? BX_PI : -BX_PI);
    if (y > 0.0f) return BX_HALF_PI;
    if (y < 0.0f) return -BX_HALF_PI;
    return 0.0f;
}

/* exp() via 2^k scaling: exp(x) = 2^k * exp(r), |r| <= ln2/2, with a
 * degree-6 polynomial for exp(r).  Used for exponential drag/damping
 * so frame-rate independence does not need pow(). */
static inline float bx_expf(float x) {
    x = bx_clampf(x, -60.0f, 60.0f);
    float k = bx_roundf(x * 1.4426950408889634f);   /* x / ln2 */
    float r = x - k * 0.6931471805599453f;
    float poly = 1.0f + r * (1.0f + r * (0.5f + r * (1.0f / 6.0f +
                 r * (1.0f / 24.0f + r * (1.0f / 120.0f + r * (1.0f / 720.0f))))));
    int32_t ki = (int32_t)k;
    float scale = 1.0f;
    while (ki > 0) { scale *= 2.0f; ki--; }
    while (ki < 0) { scale *= 0.5f; ki++; }
    return poly * scale;
}

/* Frame-rate independent damping factor: returns the multiplier to
 * apply to a velocity so it decays with the given half-life-ish rate
 * regardless of dt.  rate is "per second" (higher = stops faster). */
static inline float bx_damp_factor(float rate, float dt) {
    return bx_expf(-rate * dt);
}

/* Wrap an angle to [-pi, pi]. */
static inline float bx_wrap_angle(float a) {
    a = a - BX_TAU * bx_floorf((a + BX_PI) / BX_TAU);
    return a;
}

/* ------------------------------------------------------------------ */
/* vec3                                                                */
/* ------------------------------------------------------------------ */

typedef struct { float x, y, z; } bx_vec3;

static inline bx_vec3 bx_v3(float x, float y, float z) {
    bx_vec3 v; v.x = x; v.y = y; v.z = z; return v;
}
static inline bx_vec3 bx_v3_add(bx_vec3 a, bx_vec3 b) { return bx_v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline bx_vec3 bx_v3_sub(bx_vec3 a, bx_vec3 b) { return bx_v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline bx_vec3 bx_v3_scale(bx_vec3 a, float s) { return bx_v3(a.x * s, a.y * s, a.z * s); }
static inline bx_vec3 bx_v3_neg(bx_vec3 a) { return bx_v3(-a.x, -a.y, -a.z); }
static inline float bx_v3_dot(bx_vec3 a, bx_vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline bx_vec3 bx_v3_cross(bx_vec3 a, bx_vec3 b) {
    return bx_v3(a.y * b.z - a.z * b.y,
                 a.z * b.x - a.x * b.z,
                 a.x * b.y - a.y * b.x);
}
static inline float bx_v3_len2(bx_vec3 a) { return bx_v3_dot(a, a); }
static inline float bx_v3_len(bx_vec3 a) { return bx_sqrtf(bx_v3_len2(a)); }
static inline bx_vec3 bx_v3_norm(bx_vec3 a) {
    float l = bx_v3_len(a);
    return l > BX_EPS ? bx_v3_scale(a, 1.0f / l) : bx_v3(0.0f, 0.0f, 0.0f);
}
static inline bx_vec3 bx_v3_lerp(bx_vec3 a, bx_vec3 b, float t) {
    return bx_v3(bx_lerpf(a.x, b.x, t), bx_lerpf(a.y, b.y, t), bx_lerpf(a.z, b.z, t));
}
/* Reflect v about unit normal n, scaled by restitution (0..1). */
static inline bx_vec3 bx_v3_reflect(bx_vec3 v, bx_vec3 n, float restitution) {
    float d = bx_v3_dot(v, n);
    return bx_v3_sub(v, bx_v3_scale(n, (1.0f + restitution) * d));
}
/* Component-wise clamp of the length (velocity caps). */
static inline bx_vec3 bx_v3_clamp_len(bx_vec3 a, float max_len) {
    float l2 = bx_v3_len2(a);
    if (l2 > max_len * max_len && l2 > BX_EPS) {
        return bx_v3_scale(a, max_len / bx_sqrtf(l2));
    }
    return a;
}

/* ------------------------------------------------------------------ */
/* AABB                                                                */
/* ------------------------------------------------------------------ */

typedef struct { bx_vec3 min, max; } bx_aabb;

static inline bx_aabb bx_aabb_from_center_half(bx_vec3 c, bx_vec3 h) {
    bx_aabb b; b.min = bx_v3_sub(c, h); b.max = bx_v3_add(c, h); return b;
}
static inline bx_vec3 bx_aabb_center(bx_aabb b) {
    return bx_v3_scale(bx_v3_add(b.min, b.max), 0.5f);
}
static inline bx_vec3 bx_aabb_half(bx_aabb b) {
    return bx_v3_scale(bx_v3_sub(b.max, b.min), 0.5f);
}
static inline bx_aabb bx_aabb_expand(bx_aabb b, float m) {
    b.min = bx_v3(b.min.x - m, b.min.y - m, b.min.z - m);
    b.max = bx_v3(b.max.x + m, b.max.y + m, b.max.z + m);
    return b;
}
static inline bx_aabb bx_aabb_union(bx_aabb a, bx_aabb b) {
    bx_aabb u;
    u.min = bx_v3(bx_minf(a.min.x, b.min.x), bx_minf(a.min.y, b.min.y), bx_minf(a.min.z, b.min.z));
    u.max = bx_v3(bx_maxf(a.max.x, b.max.x), bx_maxf(a.max.y, b.max.y), bx_maxf(a.max.z, b.max.z));
    return u;
}
static inline int bx_aabb_contains_point(bx_aabb b, bx_vec3 p) {
    return p.x >= b.min.x && p.x <= b.max.x &&
           p.y >= b.min.y && p.y <= b.max.y &&
           p.z >= b.min.z && p.z <= b.max.z;
}
static inline bx_vec3 bx_aabb_closest_point(bx_aabb b, bx_vec3 p) {
    return bx_v3(bx_clampf(p.x, b.min.x, b.max.x),
                 bx_clampf(p.y, b.min.y, b.max.y),
                 bx_clampf(p.z, b.min.z, b.max.z));
}

/* ------------------------------------------------------------------ */
/* Public ABI                                                          */
/* ------------------------------------------------------------------ */

/* Version: 132 == Blox V1.32.  bx_version_string_ptr() points at a
 * NUL-terminated ASCII string in linear memory. */
int32_t bx_version(void);
const char *bx_version_string_ptr(void);

/* Shared scratch: 4096 floats.  JS may use any of it as out-parameter
 * space; the engine only writes where a call tells it to. */
float *bx_scratch_ptr(void);
int32_t bx_scratch_len(void);

/* --- physics (blox_physics.c) --- */
/* Integrate one point body under gravity against a floor plane.
 * out[8] = {x,y,z, vx,vy,vz, onGround(0/1), impactSpeed}.
 * Returns flag bits: 1 = landed/on ground, 2 = bounced. */
int32_t bx_phys_step(float px, float py, float pz,
                     float vx, float vy, float vz,
                     float dt, float gravity, float floor_y,
                     float *out);
/* Full version with explicit restitution/friction/drag;
 * bx_phys_step uses restitution 0.45, friction 2.0/s, drag 0. */
int32_t bx_phys_step_ex(float px, float py, float pz,
                        float vx, float vy, float vz,
                        float dt, float gravity, float floor_y,
                        float restitution, float friction, float drag,
                        float *out);

/* 1 if the two boxes overlap (touching counts), else 0.  If out is
 * non-null, out[4] = {penX, penY, penZ, minAxis(0/1/2)} where pen* is
 * the overlap depth per axis (negative when separated on that axis). */
int32_t bx_aabb_overlap(float aminx, float aminy, float aminz,
                        float amaxx, float amaxy, float amaxz,
                        float bminx, float bminy, float bminz,
                        float bmaxx, float bmaxy, float bmaxz,
                        float *out);

/* Push box A out of box B along the smallest-penetration axis.
 * out[7] = {newCenterX/Y/Z, normalX/Y/Z, depth}.  Returns 1 if a
 * resolution happened, 0 if the boxes were already separated. */
int32_t bx_aabb_resolve(float aminx, float aminy, float aminz,
                        float amaxx, float amaxy, float amaxz,
                        float bminx, float bminy, float bminz,
                        float bmaxx, float bmaxy, float bmaxz,
                        float *out);

/* Slab-method ray vs AABB.  Direction need not be normalized; t is in
 * units of |dir|.  out[7] = {tHit, hitX/Y/Z, normalX/Y/Z}.
 * Returns 1 on hit (with t in [0, max_t]), else 0. */
int32_t bx_ray_aabb(float ox, float oy, float oz,
                    float dx, float dy, float dz,
                    float minx, float miny, float minz,
                    float maxx, float maxy, float maxz,
                    float max_t, float *out);

/* Character controller: axis-separated move-and-collide against the
 * collider list in bx_colliders_ptr() (stride 6 floats: min xyz,
 * max xyz; at most bx_colliders_max() entries).
 * state[12] in/out = {x,y,z, vx,vy,vz, halfX,halfY,halfZ,
 *                     onGround, coyoteTimer, jumpBufferTimer}.
 * wishX/wishZ are the desired horizontal velocity (studs/s); accel
 * and ground/air friction shape how fast velocity approaches it.
 * jumpPressed is 1 on the frame the jump key goes down.
 * Returns flags: 1 ground, 2 head-bump, 4 wall X, 8 wall Z, 16 jumped. */
float *bx_colliders_ptr(void);
int32_t bx_colliders_max(void);
int32_t bx_character_step(float *state, int32_t collider_count,
                          float wish_x, float wish_z,
                          float dt, float gravity, float jump_vel,
                          float accel, float step_height,
                          int32_t jump_pressed);

/* Spatial hash of static AABBs (broadphase for colliders/pickups).
 * bx_hash_clear(cell_size) resets; insert ids 0..65535; query writes
 * candidate ids (deduplicated) to out_ids and returns the count. */
void bx_hash_clear(float cell_size);
int32_t bx_hash_insert(int32_t id, float minx, float miny, float minz,
                       float maxx, float maxy, float maxz);
int32_t bx_hash_query(float minx, float miny, float minz,
                      float maxx, float maxy, float maxz,
                      int32_t *out_ids, int32_t max_out);
int32_t bx_hash_entry_count(void);

/* --- RNG (blox_rng.c) --- */
void bx_rng_seed(uint32_t seed_lo, uint32_t seed_hi);
uint32_t bx_rng_next(void);              /* xoshiro256** high 32 bits */
float bx_rng_float(void);                /* [0,1) */
float bx_rng_range(float lo, float hi);  /* [lo,hi) */
int32_t bx_rng_int(int32_t n);           /* [0,n), unbiased-ish */
float bx_rng_gauss(void);                /* approx N(0,1), Irwin-Hall */

/* --- pathfinding (blox_path.cpp) --- */
/* Grid buffer: width*height bytes, row-major (index = y*width + x).
 * Cell value 0 = free (cost 1), 1 = blocked, 2..255 = free with that
 * traversal cost multiplier.  Max grid 256x256.
 * bx_astar returns the number of nodes in the path (start..goal
 * inclusive) or -1 (no path) / -2 (bad arguments).  Nodes are written
 * to bx_path_ptr() as int32 x,y pairs.  With smooth=1 the raw grid
 * path is string-pulled (line-of-sight shortcutting) before return. */
uint8_t *bx_grid_ptr(void);
int32_t *bx_path_ptr(void);
int32_t bx_grid_max(void);               /* 256 */
int32_t bx_astar(int32_t width, int32_t height,
                 int32_t sx, int32_t sy, int32_t gx, int32_t gy,
                 int32_t allow_diagonal, int32_t smooth);
float bx_astar_cost(void);               /* cost of last found path */
int32_t bx_grid_los(int32_t width, int32_t height,
                    int32_t x0, int32_t y0, int32_t x1, int32_t y1);

/* --- steering (blox_steering.cpp) --- */
/* One steering evaluation.  mode: 0 seek, 1 flee, 2 arrive,
 * 3 wander, 4 seek+obstacle-avoid, 5 pursue (target velocity given),
 * 6 evade.  Obstacles for mode 4 live in bx_obstacles_ptr()
 * (stride 4 floats: x,y,z,radius; count passed in).
 * out[6] = {steerX/Y/Z (acceleration), desiredVelX/Y/Z}.
 * wander_state is a float* the caller keeps between calls (the
 * wander heading); pass scratch space for it. */
float *bx_obstacles_ptr(void);
int32_t bx_obstacles_max(void);
int32_t bx_steer(int32_t mode,
                 float px, float py, float pz,
                 float vx, float vy, float vz,
                 float tx, float ty, float tz,
                 float tvx, float tvy, float tvz,
                 float max_speed, float max_force,
                 float slow_radius, float dt,
                 float *wander_state, int32_t obstacle_count,
                 float *out);

/* --- particles (blox_particles.cpp) --- */
/* Fixed pool, stride 12 floats per particle in bx_particles_ptr():
 * {x,y,z, vx,vy,vz, life, maxLife, size, r,g,b}.  life<=0 = dead.
 * JS can read positions straight out of memory for rendering. */
float *bx_particles_ptr(void);
int32_t bx_particles_max(void);
void bx_particles_init(int32_t capacity, float gravity, float drag,
                       float floor_y, float bounce);
int32_t bx_particles_burst(float x, float y, float z, int32_t count,
                           float speed, float life, float size,
                           float spread, float up_bias,
                           float r, float g, float b);
int32_t bx_particles_step(float dt);     /* returns alive count */
int32_t bx_particles_count(void);
int32_t bx_particles_get(int32_t index, float *out); /* copies 12 floats */
void bx_particles_clear(void);

/* --- terrain / noise (blox_terrain.cpp) --- */
float bx_noise2(float x, float y, int32_t seed);          /* [-1,1] */
float bx_fbm2(float x, float y, int32_t octaves,
              float lacunarity, float gain, int32_t seed); /* ~[-1,1] */
float bx_terrain_height(float x, float z, int32_t seed,
                        float amplitude, float frequency);
int32_t bx_terrain_normal(float x, float z, int32_t seed,
                          float amplitude, float frequency,
                          float eps, float *out); /* out[3] unit normal */

/* --- ball + car (blox_ball.cpp) --- */
/* Ball state[12] in/out = {x,y,z, vx,vy,vz, spinX,spinY,spinZ,
 *                          radius, invMass, drag}.
 * Room bounds are an AABB the ball bounces inside of.
 * Returns flags: 1 floor, 2 ceiling, 4 wall X, 8 wall Z. */
int32_t bx_ball_step(float *state, float dt, float gravity,
                     float restitution, float floor_friction,
                     float minx, float miny, float minz,
                     float maxx, float maxy, float maxz);
/* Impulse a ball (kick): adds dv and spin from an off-center hit. */
void bx_ball_kick(float *state, float dvx, float dvy, float dvz,
                  float hit_x, float hit_y, float hit_z);
/* Arcade car.  state[16] in/out = {x,y,z, vx,vy,vz, heading, steer,
 *   boost(0..1), wheelSpin, grounded, drift, speed, yawRate,
 *   boostTimer, padCooldown}.
 * input[6] = {throttle(-1..1), steer(-1..1), handbrake(0/1),
 *             boost(0/1), jump(0/1), dt}.  Floor is y=floor_y with an
 * optional ramp slope along heading supplied via slope (rise/run).
 * Returns flags: 1 grounded, 2 boosting, 4 drifting, 8 airborne. */
int32_t bx_car_step(float *state, const float *input,
                    float floor_y, float slope,
                    float engine_accel, float max_speed,
                    float grip, float boost_accel);

#ifdef __cplusplus
} /* extern "C" */
#endif

#endif /* BLOX_PHYSICS_H */
