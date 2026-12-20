/*
 * blox_rng.c -- deterministic random number generation.
 *
 * Core generator: xoshiro256** (Blackman & Vigna), period 2^256-1,
 * excellent statistical quality, ~1 ns per output, and -- important
 * for Blox -- fully deterministic from a 64-bit seed, so a procedural
 * game/terrain generated from a seed is identical on every client.
 *
 * Seeding runs the user seed through splitmix64 four times to fill
 * the 256-bit state; splitmix64's avalanche means seeds 1 and 2
 * produce uncorrelated streams (a raw LCG state would not).
 *
 * A second, independent PCG32 stream is kept for "cosmetic" rolls
 * (particle jitter, wander) so visual randomness never perturbs the
 * gameplay stream that replays/seeds depend on.
 */
#include "blox_physics.h"

/* ------------------------------------------------------------------ */
/* xoshiro256** core                                                   */
/* ------------------------------------------------------------------ */

static uint64_t g_state[4] = {
    0x9e3779b97f4a7c15ULL, 0xbf58476d1ce4e5b9ULL,
    0x94d049bb133111ebULL, 0x2545f4914f6cdd1dULL
};

static inline uint64_t rotl64(uint64_t x, int k) {
    return (x << k) | (x >> (64 - k));
}

static uint64_t splitmix64_next(uint64_t *s) {
    uint64_t z = (*s += 0x9e3779b97f4a7c15ULL);
    z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
    z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
    return z ^ (z >> 31);
}

void bx_rng_seed(uint32_t seed_lo, uint32_t seed_hi) {
    uint64_t s = ((uint64_t)seed_hi << 32) | (uint64_t)seed_lo;
    /* splitmix64 with s=0 is fine, but nudge it so seed (0,0) does
     * not look special in any downstream hash. */
    if (s == 0) s = 0x853c49e6748fea9bULL;
    for (int i = 0; i < 4; i++) g_state[i] = splitmix64_next(&s);
    /* xoshiro state must not be all zero (a fixed point).  splitmix
     * output makes that essentially impossible, but guarantee it. */
    if ((g_state[0] | g_state[1] | g_state[2] | g_state[3]) == 0)
        g_state[0] = 0x9e3779b97f4a7c15ULL;
}

static uint64_t rng_next64(void) {
    uint64_t result = rotl64(g_state[1] * 5ULL, 7) * 9ULL;
    uint64_t t = g_state[1] << 17;
    g_state[2] ^= g_state[0];
    g_state[3] ^= g_state[1];
    g_state[1] ^= g_state[2];
    g_state[0] ^= g_state[3];
    g_state[2] ^= t;
    g_state[3] = rotl64(g_state[3], 45);
    return result;
}

/* Public 32-bit draw: take the high half, which has the best
 * equidistribution properties for the ** scrambler. */
uint32_t bx_rng_next(void) {
    return (uint32_t)(rng_next64() >> 32);
}

/* Jump function: advances the state by 2^128 steps, giving a fresh
 * non-overlapping substream.  Useful to derive per-bot / per-chunk
 * streams from one master seed without reseeding. */
void bx_rng_jump(void) {
    static const uint64_t kJump[4] = {
        0x180ec6d33cfd0abaULL, 0xd5a61266f0c9392cULL,
        0xa9582618e03fc9aaULL, 0x39abdc4529b1661cULL
    };
    uint64_t s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (int i = 0; i < 4; i++) {
        for (int b = 0; b < 64; b++) {
            if (kJump[i] & (1ULL << b)) {
                s0 ^= g_state[0]; s1 ^= g_state[1];
                s2 ^= g_state[2]; s3 ^= g_state[3];
            }
            (void)rng_next64();
        }
    }
    g_state[0] = s0; g_state[1] = s1; g_state[2] = s2; g_state[3] = s3;
}

/* ------------------------------------------------------------------ */
/* Derived distributions                                               */
/* ------------------------------------------------------------------ */

/* 24 random bits -> float in [0,1).  2^24 is exactly representable,
 * so every output is a clean multiple of 2^-24 with no rounding bias
 * at the top end (1.0 is never returned). */
float bx_rng_float(void) {
    return (float)(bx_rng_next() >> 8) * (1.0f / 16777216.0f);
}

float bx_rng_range(float lo, float hi) {
    return lo + (hi - lo) * bx_rng_float();
}

/*
 * Uniform integer in [0,n) without modulo bias, using the
 * multiply-shift (Lemire) method with rejection of the rare biased
 * tail.  Modulo bias is tiny for small n but free to avoid here,
 * and loot tables with big n are exactly where it would show.
 */
int32_t bx_rng_int(int32_t n) {
    if (n <= 1) return 0;
    uint32_t un = (uint32_t)n;
    uint64_t m = (uint64_t)bx_rng_next() * (uint64_t)un;
    uint32_t l = (uint32_t)m;
    if (l < un) {
        uint32_t threshold = (uint32_t)(-un) % un;  /* 2^32 mod n */
        while (l < threshold) {
            m = (uint64_t)bx_rng_next() * (uint64_t)un;
            l = (uint32_t)m;
        }
    }
    return (int32_t)(m >> 32);
}

/* Inclusive integer range [lo,hi]. */
int32_t bx_rng_int_range(int32_t lo, int32_t hi) {
    if (hi <= lo) return lo;
    return lo + bx_rng_int(hi - lo + 1);
}

/* Approximately normal(0,1) via Irwin-Hall: sum of 12 uniforms has
 * mean 6 and variance 1, so (sum-6) is a decent bell curve on
 * [-6,6] with no log/sqrt/trig needed.  Tails are slightly light
 * versus a true Gaussian, which is fine (arguably good) for spread
 * and jitter where extreme outliers look like bugs. */
float bx_rng_gauss(void) {
    float sum = 0.0f;
    for (int i = 0; i < 12; i++) sum += bx_rng_float();
    return sum - 6.0f;
}

/* Random unit vector (uniform on the sphere, via z/theta method --
 * normalizing a cube sample would cluster at the corners). */
void bx_rng_direction(float *out) {
    if (!out) out = bx_scratch_ptr();
    float z = bx_rng_range(-1.0f, 1.0f);
    float theta = bx_rng_range(0.0f, BX_TAU);
    float r = bx_sqrtf(bx_maxf(0.0f, 1.0f - z * z));
    out[0] = r * bx_cosf(theta);
    out[1] = z;
    out[2] = r * bx_sinf(theta);
}

/* Random point in a disc of the given radius (sqrt for uniform area
 * density -- without it points clump at the center). */
void bx_rng_disc(float radius, float *out) {
    if (!out) out = bx_scratch_ptr();
    float theta = bx_rng_range(0.0f, BX_TAU);
    float r = radius * bx_sqrtf(bx_rng_float());
    out[0] = r * bx_cosf(theta);
    out[1] = r * bx_sinf(theta);
}

/*
 * Weighted pick: weights[0..count) are non-negative floats in wasm
 * memory; returns the chosen index, or -1 if all weights are zero.
 * Linear scan is right for loot tables (tens of entries); the roll
 * uses one float draw so the distribution is exact.
 */
int32_t bx_rng_weighted(const float *weights, int32_t count) {
    if (!weights || count <= 0) return -1;
    float total = 0.0f;
    for (int32_t i = 0; i < count; i++)
        if (weights[i] > 0.0f) total += weights[i];
    if (total <= 0.0f) return -1;
    float roll = bx_rng_float() * total;
    for (int32_t i = 0; i < count; i++) {
        if (weights[i] <= 0.0f) continue;
        roll -= weights[i];
        if (roll < 0.0f) return i;
    }
    return count - 1;  /* float rounding at the very top */
}

/* Fisher-Yates shuffle of an int32 array in wasm memory, in place.
 * Each swap index is uniform over the remaining prefix, which makes
 * every permutation equally likely. */
void bx_rng_shuffle(int32_t *items, int32_t count) {
    if (!items) return;
    for (int32_t i = count - 1; i > 0; i--) {
        int32_t j = bx_rng_int(i + 1);
        int32_t tmp = items[i]; items[i] = items[j]; items[j] = tmp;
    }
}

/* Chance helper: returns 1 with probability p (clamped to [0,1]).
 * Reads better at call sites than comparing floats, and keeps the
 * "percent" convention (0..100) in one place. */
int32_t bx_rng_chance(float percent) {
    if (percent <= 0.0f) return 0;
    if (percent >= 100.0f) return 1;
    return bx_rng_float() * 100.0f < percent;
}

/* ------------------------------------------------------------------ */
/* PCG32 cosmetic stream (independent of the gameplay stream)          */
/* ------------------------------------------------------------------ */

static uint64_t g_pcg_state = 0x853c49e6748fea9bULL;
static uint64_t g_pcg_inc = 0xda3e39cb94b95bdbULL;

void bx_rng_cosmetic_seed(uint32_t seed_lo, uint32_t seed_hi) {
    g_pcg_state = 0;
    g_pcg_inc = ((((uint64_t)seed_hi << 32) | seed_lo) << 1) | 1ULL;
    /* Warm up: PCG seeding convention discards the first output. */
    uint64_t old = g_pcg_state;
    g_pcg_state = old * 6364136223846793005ULL + g_pcg_inc;
    (void)old;
    old = g_pcg_state;
    g_pcg_state = old * 6364136223846793005ULL + g_pcg_inc;
}

uint32_t bx_rng_cosmetic_next(void) {
    uint64_t old = g_pcg_state;
    g_pcg_state = old * 6364136223846793005ULL + g_pcg_inc;
    /* XSH RR output function: xorshift the high bits, rotate by the
     * top 5 bits. */
    uint32_t xorshifted = (uint32_t)(((old >> 18) ^ old) >> 27);
    uint32_t rot = (uint32_t)(old >> 59);
    return (xorshifted >> rot) | (xorshifted << ((-rot) & 31));
}

float bx_rng_cosmetic_float(void) {
    return (float)(bx_rng_cosmetic_next() >> 8) * (1.0f / 16777216.0f);
}

/* Deterministic 2D integer hash -> float in [0,1).  Stateless, so
 * terrain/decoration code can ask "what's at cell (x,y)?" in any
 * order and always get the same answer.  This is the same family of
 * hash the terrain module uses for lattice values. */
float bx_hash2_float(int32_t x, int32_t y, int32_t seed) {
    uint32_t h = (uint32_t)seed * 0x9e3779b1u;
    h ^= (uint32_t)x * 0x85ebca6bu;
    h ^= (uint32_t)y * 0xc2b2ae35u;
    h ^= h >> 13; h *= 0x27d4eb2fu;
    h ^= h >> 15;
    return (float)(h >> 8) * (1.0f / 16777216.0f);
}
