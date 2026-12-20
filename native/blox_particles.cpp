/*
 * blox_particles.cpp -- pooled CPU particle system.
 *
 * Design choices that matter for a web game:
 *   - One fixed pool (8192 particles, stride 12 floats) living in
 *     wasm memory.  JS renders straight from a Float32Array view --
 *     no per-frame copying or GC churn.  Layout per particle:
 *       {x,y,z, vx,vy,vz, life, maxLife, size, r,g,b}
 *     life <= 0 marks a dead slot; alpha for rendering is life/maxLife
 *     (fade-out) which JS can compute, or use bx_particles_get().
 *   - Free-list allocation via a ring cursor: bursts scan forward
 *     from the last allocation point, so spawning is O(count) in the
 *     common case and old particles are recycled first when the pool
 *     is saturated (newest effects always win -- the right tradeoff
 *     for explosions).
 *   - Integration is semi-implicit Euler with exponential drag,
 *     gravity, a floor plane with bounce + friction, and optional
 *     wind.  Substepping is unnecessary at particle scale; a dt clamp
 *     guards tab-switch spikes.
 *   - Emitters: continuous rate-based spawning with fractional
 *     accumulation, so a 30/s emitter at 60 fps spawns every other
 *     frame instead of rounding to 0 or 60.
 */
#include "blox_physics.h"

namespace {

constexpr int kMaxParticles = 8192;
constexpr int kStride = 12;
float g_particles[kMaxParticles * kStride];
int32_t g_capacity = kMaxParticles;
int32_t g_cursor = 0;          /* ring allocation cursor */
int32_t g_alive = 0;
float g_gravity = 30.0f;
float g_drag = 0.4f;
float g_floor_y = 0.0f;
float g_bounce = 0.45f;
float g_wind_x = 0.0f, g_wind_y = 0.0f, g_wind_z = 0.0f;
float g_time = 0.0f;           /* for turbulence phase */

extern "C" float bx_rng_cosmetic_float(void);
extern "C" uint32_t bx_rng_cosmetic_next(void);

float rnd() { return bx_rng_cosmetic_float(); }
float rnd_range(float lo, float hi) { return lo + (hi - lo) * rnd(); }

/* Allocate one slot: scan from the cursor for a dead particle; if
 * the whole pool is alive, steal the cursor slot (oldest-ish). */
int32_t alloc_slot() {
    for (int32_t i = 0; i < g_capacity; i++) {
        int32_t idx = g_cursor + i;
        if (idx >= g_capacity) idx -= g_capacity;
        if (g_particles[idx * kStride + 6] <= 0.0f) {
            g_cursor = idx + 1;
            if (g_cursor >= g_capacity) g_cursor = 0;
            return idx;
        }
    }
    int32_t idx = g_cursor;
    g_cursor = (g_cursor + 1) % g_capacity;
    return idx;   /* steal */
}

void spawn(float x, float y, float z,
           float vx, float vy, float vz,
           float life, float size,
           float r, float g, float b) {
    int32_t idx = alloc_slot();
    float *p = &g_particles[idx * kStride];
    bool was_dead = p[6] <= 0.0f;
    p[0] = x; p[1] = y; p[2] = z;
    p[3] = vx; p[4] = vy; p[5] = vz;
    p[6] = life; p[7] = life;
    p[8] = size;
    p[9] = r; p[10] = g; p[11] = b;
    if (was_dead) g_alive++;
}

} /* namespace */

extern "C" {

float *bx_particles_ptr(void) { return g_particles; }
int32_t bx_particles_max(void) { return kMaxParticles; }
int32_t bx_particles_count(void) { return g_alive; }

void bx_particles_init(int32_t capacity, float gravity, float drag,
                       float floor_y, float bounce) {
    g_capacity = bx_clampi(capacity, 1, kMaxParticles);
    g_gravity = gravity;
    g_drag = drag;
    g_floor_y = floor_y;
    g_bounce = bx_clampf(bounce, 0.0f, 1.0f);
    g_cursor = 0;
    g_alive = 0;
    g_time = 0.0f;
    for (int i = 0; i < kMaxParticles * kStride; i++) g_particles[i] = 0.0f;
}

void bx_particles_clear(void) {
    for (int32_t i = 0; i < g_capacity; i++)
        g_particles[i * kStride + 6] = 0.0f;
    g_alive = 0;
    g_cursor = 0;
}

/* Wind + turbulence controls (kept separate from init so weather
 * systems can change them without resetting the pool). */
void bx_particles_set_wind(float wx, float wy, float wz) {
    g_wind_x = wx; g_wind_y = wy; g_wind_z = wz;
}

/*
 * Burst spawn: `count` particles from a point.
 *   speed    -- mean ejection speed (studs/s)
 *   spread   -- 0 = all straight up (+up_bias direction), 1 = full
 *               sphere; intermediate values cone around +Y
 *   up_bias  -- extra upward velocity added to every particle
 *   life/size-- mean values, jittered +/-40% per particle so bursts
 *               don't die in a single visible pop
 * Colour is jittered slightly in brightness for texture.
 * Returns how many were spawned (always count; pool steals if full).
 */
int32_t bx_particles_burst(float x, float y, float z, int32_t count,
                           float speed, float life, float size,
                           float spread, float up_bias,
                           float r, float g, float b) {
    if (count <= 0) return 0;
    spread = bx_clampf(spread, 0.0f, 1.0f);
    for (int32_t i = 0; i < count; i++) {
        /* Direction: random unit vector biased toward +Y by spread.
         * z is uniform in [1-spread*2, 1] mapped through the sphere
         * method, giving an even cone distribution. */
        float zc = 1.0f - rnd() * 2.0f * spread;
        float theta = rnd() * BX_TAU;
        float ring = bx_sqrtf(bx_maxf(0.0f, 1.0f - zc * zc));
        float sp = speed * rnd_range(0.35f, 1.15f);
        float vx = ring * bx_cosf(theta) * sp;
        float vy = zc * sp + up_bias;
        float vz = ring * bx_sinf(theta) * sp;
        float brightness = rnd_range(0.75f, 1.15f);
        spawn(x, y, z, vx, vy, vz,
              life * rnd_range(0.6f, 1.4f),
              size * rnd_range(0.6f, 1.4f),
              bx_clampf(r * brightness, 0.0f, 1.0f),
              bx_clampf(g * brightness, 0.0f, 1.0f),
              bx_clampf(b * brightness, 0.0f, 1.0f));
    }
    return count;
}

/*
 * Directed spray (flamethrower, fountain, thruster): particles leave
 * along (dx,dy,dz) inside a cone of half-angle cone_rad.
 */
int32_t bx_particles_spray(float x, float y, float z,
                           float dx, float dy, float dz,
                           int32_t count, float speed, float cone_rad,
                           float life, float size,
                           float r, float g, float b) {
    if (count <= 0) return 0;
    bx_vec3 dir = bx_v3_norm(bx_v3(dx, dy, dz));
    if (bx_v3_len2(dir) < 0.5f) dir = bx_v3(0, 1, 0);
    /* Orthonormal basis around dir for cone sampling. */
    bx_vec3 helper = bx_fabsf(dir.y) < 0.9f ? bx_v3(0, 1, 0) : bx_v3(1, 0, 0);
    bx_vec3 tangent = bx_v3_norm(bx_v3_cross(helper, dir));
    bx_vec3 bitangent = bx_v3_cross(dir, tangent);

    for (int32_t i = 0; i < count; i++) {
        float angle = cone_rad * bx_sqrtf(rnd());   /* uniform in cone */
        float theta = rnd() * BX_TAU;
        float ca = bx_cosf(angle), sa = bx_sinf(angle);
        bx_vec3 d = bx_v3_add(
            bx_v3_scale(dir, ca),
            bx_v3_add(bx_v3_scale(tangent, sa * bx_cosf(theta)),
                      bx_v3_scale(bitangent, sa * bx_sinf(theta))));
        float sp = speed * rnd_range(0.7f, 1.2f);
        float brightness = rnd_range(0.8f, 1.1f);
        spawn(x, y, z, d.x * sp, d.y * sp, d.z * sp,
              life * rnd_range(0.7f, 1.3f),
              size * rnd_range(0.7f, 1.3f),
              bx_clampf(r * brightness, 0.0f, 1.0f),
              bx_clampf(g * brightness, 0.0f, 1.0f),
              bx_clampf(b * brightness, 0.0f, 1.0f));
    }
    return count;
}

/*
 * Ring shockwave: particles ejected horizontally in a circle --
 * ground-pound / landing dust / explosion base ring.
 */
int32_t bx_particles_ring(float x, float y, float z, int32_t count,
                          float speed, float life, float size,
                          float r, float g, float b) {
    if (count <= 0) return 0;
    for (int32_t i = 0; i < count; i++) {
        float theta = (BX_TAU * (float)i / (float)count) + rnd_range(-0.1f, 0.1f);
        float sp = speed * rnd_range(0.8f, 1.2f);
        spawn(x, y, z,
              bx_cosf(theta) * sp, rnd_range(0.5f, 2.5f), bx_sinf(theta) * sp,
              life * rnd_range(0.7f, 1.3f),
              size * rnd_range(0.7f, 1.3f), r, g, b);
    }
    return count;
}

/*
 * Continuous emitter state lives in caller memory (float[4]:
 * {accumulator, x, y, z} is not needed -- position is passed each
 * call so emitters can follow moving objects).  state[0] is the
 * fractional spawn accumulator.  Returns particles spawned.
 */
int32_t bx_particles_emit(float *state, float dt, float rate,
                          float x, float y, float z,
                          float speed, float life, float size,
                          float spread, float up_bias,
                          float r, float g, float b) {
    if (!state || dt <= 0.0f || rate <= 0.0f) return 0;
    state[0] += rate * dt;
    int32_t count = (int32_t)state[0];
    if (count <= 0) return 0;
    state[0] -= (float)count;
    if (count > 512) count = 512;   /* spike guard */
    return bx_particles_burst(x, y, z, count, speed, life, size,
                              spread, up_bias, r, g, b);
}

/*
 * Advance every alive particle.  Returns the alive count after the
 * step.  Dead slots keep their last position (JS skips life<=0).
 *
 * Turbulence: a cheap sinusoidal swirl based on position + time
 * gives smoke/fire a living wobble without a noise texture lookup.
 * It is scaled by (1 - life/maxLife) so young particles fly true
 * and old ones drift -- exactly how smoke behaves.
 */
int32_t bx_particles_step(float dt) {
    if (dt <= 0.0f) return g_alive;
    if (dt > 0.1f) dt = 0.1f;
    g_time += dt;
    float drag_factor = g_drag > 0.0f ? bx_damp_factor(g_drag, dt) : 1.0f;
    int32_t alive = 0;

    for (int32_t i = 0; i < g_capacity; i++) {
        float *p = &g_particles[i * kStride];
        if (p[6] <= 0.0f) continue;
        p[6] -= dt;
        if (p[6] <= 0.0f) { p[6] = 0.0f; continue; }
        alive++;

        float age_frac = p[7] > 0.0f ? 1.0f - p[6] / p[7] : 1.0f;

        /* Forces: gravity, wind (stronger on old/light particles),
         * turbulence swirl. */
        p[4] -= g_gravity * dt;
        float wind_k = dt * (0.3f + 0.7f * age_frac);
        p[3] += g_wind_x * wind_k;
        p[4] += g_wind_y * wind_k;
        p[5] += g_wind_z * wind_k;
        float turb = 1.5f * age_frac * dt;
        p[3] += bx_sinf(p[1] * 0.8f + g_time * 3.1f + (float)(i & 31)) * turb;
        p[5] += bx_cosf(p[0] * 0.8f + g_time * 2.7f + (float)(i & 31)) * turb;

        /* Drag then integrate (semi-implicit). */
        p[3] *= drag_factor;
        p[4] *= drag_factor;
        p[5] *= drag_factor;
        p[0] += p[3] * dt;
        p[1] += p[4] * dt;
        p[2] += p[5] * dt;

        /* Floor bounce with friction; tiny bounces settle and roll
         * out their remaining life on the ground (debris look). */
        if (p[1] < g_floor_y) {
            p[1] = g_floor_y;
            if (p[4] < -1.0f) {
                p[4] = -p[4] * g_bounce;
                p[3] *= 0.75f;
                p[5] *= 0.75f;
            } else {
                p[4] = 0.0f;
                float roll = bx_damp_factor(4.0f, dt);
                p[3] *= roll;
                p[5] *= roll;
            }
        }
    }
    g_alive = alive;
    return alive;
}

/* Copy one particle (12 floats) to out; returns 1 if alive.
 * out[12] additionally receives alpha = life/maxLife when the caller
 * provides room -- we always write it; scratch has space. */
int32_t bx_particles_get(int32_t index, float *out) {
    if (!out) out = bx_scratch_ptr();
    if (index < 0 || index >= g_capacity) return 0;
    const float *p = &g_particles[index * kStride];
    for (int i = 0; i < kStride; i++) out[i] = p[i];
    out[12] = (p[7] > 0.0f && p[6] > 0.0f) ? p[6] / p[7] : 0.0f;
    return p[6] > 0.0f ? 1 : 0;
}

/* Compact alive particles to the front of the pool and return the
 * count.  Renderers that draw with a single instanced call prefer a
 * dense prefix over scanning for holes; call this after step() if
 * the JS side wants that layout.  Order is not preserved. */
int32_t bx_particles_compact(void) {
    int32_t write = 0;
    for (int32_t read = 0; read < g_capacity; read++) {
        float *src = &g_particles[read * kStride];
        if (src[6] <= 0.0f) continue;
        if (write != read) {
            float *dst = &g_particles[write * kStride];
            for (int i = 0; i < kStride; i++) dst[i] = src[i];
            src[6] = 0.0f;
        }
        write++;
    }
    g_alive = write;
    g_cursor = write < g_capacity ? write : 0;
    return write;
}

} /* extern "C" */
