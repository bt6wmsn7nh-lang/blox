/*
 * blox_terrain.cpp -- procedural terrain heightfield math.
 *
 * Value noise with smootherstep interpolation, layered into fBm
 * (fractional Brownian motion).  Value noise is chosen over Perlin
 * gradient noise deliberately: it is stateless (hash the lattice
 * point, no permutation table to seed or ship), trivially tileable
 * by wrapping lattice coordinates, and its slightly blobby character
 * suits Blox's chunky low-poly terrain.
 *
 * Everything is a pure function of (x, z, seed): the same seed makes
 * the same world on every client and in the editor, heights can be
 * sampled in any order (chunk streaming, physics ground probes,
 * minimap), and there is no state to desync.
 *
 * Extra shaping tools beyond raw fBm:
 *   - ridged noise (mountain crests): 1 - |noise|, squared
 *   - domain warping (organic coastlines): sample noise at
 *     noise-offset coordinates
 *   - terracing (blocky stepped hills that match Blox building)
 *   - island falloff (radial mask so terrain meets the ocean)
 *   - analytic-ish normals via central differences
 *   - moisture/temperature fields for biome colouring
 */
#include "blox_physics.h"

namespace {

/* Integer lattice hash -> [0,1).  Two multiply-xorshift rounds give
 * good avalanche; adjacent lattice points are uncorrelated, which is
 * what makes the interpolation (not the hash) define the smoothness. */
inline float lattice_value(int32_t x, int32_t y, int32_t seed) {
    uint32_t h = (uint32_t)seed * 0x9e3779b1u;
    h ^= (uint32_t)x * 0x85ebca6bu;
    h ^= (uint32_t)y * 0xc2b2ae35u;
    h ^= h >> 13;
    h *= 0x27d4eb2fu;
    h ^= h >> 15;
    return (float)(h >> 8) * (1.0f / 16777216.0f);
}

/* Wrap a lattice coordinate into [0, period) for tileable noise.
 * Handles negative coordinates (world extends past origin). */
inline int32_t wrap_coord(int32_t v, int32_t period) {
    int32_t m = v % period;
    return m < 0 ? m + period : m;
}

float value_noise(float x, float y, int32_t seed, int32_t period) {
    float fx = bx_floorf(x);
    float fy = bx_floorf(y);
    int32_t ix = (int32_t)fx;
    int32_t iy = (int32_t)fy;
    float tx = x - fx;
    float ty = y - fy;
    /* Smootherstep: zero 1st and 2nd derivatives at lattice points,
     * so normals don't show a grid pattern. */
    float ux = bx_smootherstep(tx);
    float uy = bx_smootherstep(ty);

    int32_t x0 = ix, x1 = ix + 1, y0 = iy, y1 = iy + 1;
    if (period > 0) {
        x0 = wrap_coord(x0, period); x1 = wrap_coord(x1, period);
        y0 = wrap_coord(y0, period); y1 = wrap_coord(y1, period);
    }
    float v00 = lattice_value(x0, y0, seed);
    float v10 = lattice_value(x1, y0, seed);
    float v01 = lattice_value(x0, y1, seed);
    float v11 = lattice_value(x1, y1, seed);
    float top = bx_lerpf(v00, v10, ux);
    float bottom = bx_lerpf(v01, v11, ux);
    return bx_lerpf(top, bottom, uy);          /* [0,1) */
}

} /* namespace */

extern "C" {

/* Single-octave value noise in [-1,1]. */
float bx_noise2(float x, float y, int32_t seed) {
    return value_noise(x, y, seed, 0) * 2.0f - 1.0f;
}

/* Tileable variant: repeats every `period` lattice units in both
 * axes (for textures / repeating ground detail). */
float bx_noise2_tiled(float x, float y, int32_t seed, int32_t period) {
    if (period <= 0) return bx_noise2(x, y, seed);
    return value_noise(x, y, seed, period) * 2.0f - 1.0f;
}

/*
 * fBm: sum octaves of noise at doubling frequency / shrinking
 * amplitude.  Each octave gets a decorrelated seed offset and a
 * slight rotation of the sampling domain -- without rotation, value
 * noise octaves align on the axes and terrain shows cross-shaped
 * artifacts.  The result is normalized by total amplitude so the
 * output stays in roughly [-1,1] for any octave count.
 */
float bx_fbm2(float x, float y, int32_t octaves,
              float lacunarity, float gain, int32_t seed) {
    octaves = bx_clampi(octaves, 1, 12);
    if (lacunarity <= 0.0f) lacunarity = 2.0f;
    if (gain <= 0.0f || gain >= 1.0f) gain = 0.5f;

    /* Rotation by ~37 degrees: cos/sin constants, applied per octave
     * so successive octaves sample at different orientations. */
    const float kCos = 0.8f, kSin = 0.6f;
    float sum = 0.0f;
    float amplitude = 1.0f;
    float total = 0.0f;
    float fx = x, fy = y;
    for (int32_t i = 0; i < octaves; i++) {
        sum += amplitude * (value_noise(fx, fy, seed + i * 1013, 0) * 2.0f - 1.0f);
        total += amplitude;
        float rx = (fx * kCos - fy * kSin) * lacunarity;
        float ry = (fx * kSin + fy * kCos) * lacunarity;
        fx = rx; fy = ry;
        amplitude *= gain;
    }
    return total > 0.0f ? sum / total : 0.0f;
}

/* Ridged fBm for mountain ranges: each octave contributes
 * (1 - |noise|)^2, creating sharp crests where noise crosses zero.
 * Output in [0,1]; multiply by amplitude and add a base height. */
float bx_ridged2(float x, float y, int32_t octaves, int32_t seed) {
    octaves = bx_clampi(octaves, 1, 10);
    float sum = 0.0f, amplitude = 0.5f, total = 0.0f;
    float fx = x, fy = y;
    float weight = 1.0f;
    for (int32_t i = 0; i < octaves; i++) {
        float n = value_noise(fx, fy, seed + i * 733, 0) * 2.0f - 1.0f;
        float ridge = 1.0f - bx_fabsf(n);
        ridge *= ridge;
        /* Higher octaves only add detail near existing crests
         * (weight feedback) -- this is what makes ridges look like
         * connected ranges instead of noise bumps. */
        sum += ridge * amplitude * weight;
        total += amplitude;
        weight = bx_clampf(ridge * 2.0f, 0.0f, 1.0f);
        fx = fx * 2.03f + 11.7f;
        fy = fy * 2.03f - 5.3f;
        amplitude *= 0.5f;
    }
    return total > 0.0f ? bx_clampf(sum / total, 0.0f, 1.0f) : 0.0f;
}

/* Domain-warped fBm: offset the sample point by two more fBm fields.
 * Produces swirly, eroded-looking coastlines and valleys that plain
 * fBm cannot.  warp_strength is in noise-space units (try 1.5-4). */
float bx_warped_fbm2(float x, float y, int32_t seed, float warp_strength) {
    float qx = bx_fbm2(x, y, 4, 2.0f, 0.5f, seed);
    float qy = bx_fbm2(x + 5.2f, y + 1.3f, 4, 2.0f, 0.5f, seed + 77);
    float rx = bx_fbm2(x + warp_strength * qx + 1.7f,
                       y + warp_strength * qy + 9.2f, 4, 2.0f, 0.5f, seed + 131);
    float ry = bx_fbm2(x + warp_strength * qx + 8.3f,
                       y + warp_strength * qy + 2.8f, 4, 2.0f, 0.5f, seed + 197);
    return bx_fbm2(x + warp_strength * rx, y + warp_strength * ry,
                   5, 2.0f, 0.5f, seed + 251);
}

/*
 * Standard Blox terrain height: continents (low-frequency fBm) plus
 * hills (mid-frequency) plus a touch of ridged mountains where the
 * continent field is high, so ranges sit inland instead of in the
 * ocean.  Returns height in studs; sea level is 0 by convention,
 * so negative heights are seabed.
 */
float bx_terrain_height(float x, float z, int32_t seed,
                        float amplitude, float frequency) {
    if (frequency <= 0.0f) frequency = 0.01f;
    float nx = x * frequency;
    float nz = z * frequency;
    float continent = bx_fbm2(nx, nz, 5, 2.0f, 0.5f, seed);
    float hills = bx_fbm2(nx * 4.0f, nz * 4.0f, 4, 2.0f, 0.5f, seed + 1000);
    float mountain_mask = bx_smoothstep((continent - 0.15f) / 0.45f);
    float mountains = bx_ridged2(nx * 2.0f, nz * 2.0f, 5, seed + 2000);
    float h = continent * 0.65f
            + hills * 0.18f
            + mountains * mountain_mask * 0.55f;
    /* Soften the seabed: compress negative heights so oceans have
     * gentle floors instead of deep trenches everywhere. */
    if (h < 0.0f) h *= 0.45f;
    return h * amplitude;
}

/* Island height: terrain height multiplied by a radial falloff so
 * the landmass is guaranteed to sink below sea level at `radius`.
 * falloff_power > 1 keeps the interior flat and drops the coast
 * steeply; < 1 makes a gentle atoll shelf. */
float bx_island_height(float x, float z, int32_t seed,
                       float amplitude, float frequency,
                       float radius, float falloff_power) {
    float h = bx_terrain_height(x, z, seed, amplitude, frequency);
    if (radius <= 0.0f) return h;
    float dist = bx_sqrtf(x * x + z * z) / radius;   /* 0 center, 1 rim */
    float mask = 1.0f - bx_smoothstep((dist - 0.55f) / 0.45f);
    if (falloff_power > 0.0f && falloff_power != 1.0f) {
        /* Cheap pow via exp/log would need log; use repeated
         * multiplication for the common integer-ish cases and a
         * sqrt blend otherwise.  mask is in [0,1]. */
        if (falloff_power >= 2.0f) mask *= mask;
        if (falloff_power >= 3.0f) mask *= mask;
        if (falloff_power < 1.0f) mask = bx_sqrtf(mask);
    }
    /* Blend toward a seabed depth of -0.25*amplitude at the rim. */
    return bx_lerpf(-0.25f * amplitude, h + 0.18f * amplitude, mask);
}

/* Terrace a height into flat steps (blocky hills / rice terraces).
 * blend 0 = hard steps, 1 = smooth; intermediate keeps a flat tread
 * with a soft riser, which reads well with flat-shaded rendering. */
float bx_terrace(float height, float step, float blend) {
    if (step <= 0.0f) return height;
    float scaled = height / step;
    float base = bx_floorf(scaled);
    float frac = scaled - base;
    float shaped = bx_smoothstep(bx_clampf((frac - (1.0f - blend) * 0.5f) /
                                           bx_maxf(blend, 0.001f), 0.0f, 1.0f));
    if (blend <= 0.001f) shaped = 0.0f;
    return (base + shaped) * step;
}

/* Surface normal via central differences.  eps should roughly match
 * the terrain mesh vertex spacing (too small = noisy normals from
 * high-frequency octaves, too large = washed-out lighting). */
int32_t bx_terrain_normal(float x, float z, int32_t seed,
                          float amplitude, float frequency,
                          float eps, float *out) {
    if (!out) out = bx_scratch_ptr();
    if (eps <= 0.0f) eps = 1.0f;
    float hl = bx_terrain_height(x - eps, z, seed, amplitude, frequency);
    float hr = bx_terrain_height(x + eps, z, seed, amplitude, frequency);
    float hd = bx_terrain_height(x, z - eps, seed, amplitude, frequency);
    float hu = bx_terrain_height(x, z + eps, seed, amplitude, frequency);
    /* Tangent vectors (2eps, hr-hl, 0) and (0, hu-hd, 2eps); their
     * cross product, normalized, is the normal.  Written directly
     * in the simplified form below. */
    bx_vec3 n = bx_v3(hl - hr, 2.0f * eps, hd - hu);
    n = bx_v3_norm(n);
    out[0] = n.x; out[1] = n.y; out[2] = n.z;
    return 1;
}

/* Slope in [0,1]: 0 flat, 1 vertical.  Drives rock-vs-grass
 * colouring and "can the player climb this" checks. */
float bx_terrain_slope(float x, float z, int32_t seed,
                       float amplitude, float frequency, float eps) {
    float n[3];
    bx_terrain_normal(x, z, seed, amplitude, frequency, eps, n);
    return 1.0f - bx_clampf(n[1], 0.0f, 1.0f);
}

/*
 * Biome fields: moisture and temperature as independent low-frequency
 * fBm, returned in [0,1] via out[2].  Temperature also drops with
 * altitude (lapse rate), so mountaintops go snowy regardless of the
 * base climate.  JS maps (height, slope, moisture, temperature) to
 * a surface colour/material.
 */
int32_t bx_biome_fields(float x, float z, float height,
                        int32_t seed, float frequency, float *out) {
    if (!out) out = bx_scratch_ptr();
    if (frequency <= 0.0f) frequency = 0.004f;
    float moisture = bx_fbm2(x * frequency, z * frequency,
                             4, 2.0f, 0.5f, seed + 5000) * 0.5f + 0.5f;
    float temperature = bx_fbm2(x * frequency + 31.7f, z * frequency - 17.3f,
                                4, 2.0f, 0.5f, seed + 6000) * 0.5f + 0.5f;
    temperature -= bx_maxf(height, 0.0f) * 0.006f;   /* lapse rate */
    out[0] = bx_clampf(moisture, 0.0f, 1.0f);
    out[1] = bx_clampf(temperature, 0.0f, 1.0f);
    return 1;
}

/*
 * Fill a heightmap grid into caller memory (row-major floats,
 * width*height) in one call -- far cheaper than width*height JS->wasm
 * crossings when generating a chunk.  origin/step are in studs.
 * Returns the number of samples written.
 */
int32_t bx_terrain_fill(float *out, int32_t width, int32_t height,
                        float origin_x, float origin_z, float step,
                        int32_t seed, float amplitude, float frequency) {
    if (!out || width <= 0 || height <= 0) return 0;
    if (width > 1024) width = 1024;
    if (height > 1024) height = 1024;
    for (int32_t j = 0; j < height; j++) {
        float z = origin_z + (float)j * step;
        for (int32_t i = 0; i < width; i++) {
            float x = origin_x + (float)i * step;
            out[j * width + i] = bx_terrain_height(x, z, seed, amplitude, frequency);
        }
    }
    return width * height;
}

/* 1D noise for roads/rivers/camera shake: value noise along a line,
 * plus an fBm variant.  Implemented via the 2D field at y=seed so
 * the hash quality matches the rest of the module. */
float bx_noise1(float x, int32_t seed) {
    return value_noise(x, (float)(seed & 1023) * 0.5f, seed, 0) * 2.0f - 1.0f;
}
float bx_fbm1(float x, int32_t octaves, int32_t seed) {
    octaves = bx_clampi(octaves, 1, 10);
    float sum = 0.0f, amplitude = 1.0f, total = 0.0f, fx = x;
    for (int32_t i = 0; i < octaves; i++) {
        sum += amplitude * bx_noise1(fx, seed + i * 389);
        total += amplitude;
        fx *= 2.0f;
        amplitude *= 0.5f;
    }
    return total > 0.0f ? sum / total : 0.0f;
}

} /* extern "C" */
