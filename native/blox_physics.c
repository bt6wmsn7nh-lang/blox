/*
 * blox_physics.c -- core physics for the Blox V1.32 native engine.
 *
 * Contents:
 *   - version + shared scratch buffer exported to JS
 *   - point-body integration (gravity, drag, floor bounce/friction)
 *   - AABB overlap test and minimum-translation-vector resolution
 *   - slab-method ray vs AABB (picking, line of sight, ground probes)
 *   - axis-separated character controller against a collider list,
 *     with step-up assist, coyote time and jump buffering
 *   - uniform spatial hash broadphase for static AABBs
 *
 * Everything is freestanding: no libc, no allocation.  All buffers are
 * fixed-size statics so the wasm module has a predictable memory
 * footprint and JS typed-array views never move.
 */
#include "blox_physics.h"

/* ------------------------------------------------------------------ */
/* Version + scratch                                                   */
/* ------------------------------------------------------------------ */

static const char kVersionString[] = "blox-native 1.32 (wasm32, freestanding)";

int32_t bx_version(void) { return 132; }
const char *bx_version_string_ptr(void) { return kVersionString; }

/* 4096 floats = 16 KiB of general-purpose out-parameter space.  The
 * engine itself never stores state here between calls, so JS is free
 * to carve it up however it likes (e.g. 512 float slots of 8). */
#define BX_SCRATCH_FLOATS 4096
static float g_scratch[BX_SCRATCH_FLOATS];

float *bx_scratch_ptr(void) { return g_scratch; }
int32_t bx_scratch_len(void) { return BX_SCRATCH_FLOATS; }

/* Resolve the "null out-pointer means scratch" convention. */
static float *out_or_scratch(float *out) { return out ? out : g_scratch; }

/* ------------------------------------------------------------------ */
/* Point body integration                                              */
/* ------------------------------------------------------------------ */

/*
 * Semi-implicit Euler with substeps.  A single step at 60 Hz with a
 * fast fall speed can tunnel several studs, so dt is split so no
 * substep exceeds 1/240 s; that keeps floor impacts stable without
 * making the common case slower (4 iterations worst case at 60 Hz).
 *
 * Order inside a substep matters for feel:
 *   1. gravity accelerates vy (gravity is passed as a positive number
 *      of studs/s^2 pulling down; Blox uses ~50 for a snappy arc).
 *   2. exponential drag scales the whole velocity -- frame-rate
 *      independent because it goes through bx_damp_factor().
 *   3. position integrates.
 *   4. floor contact: clamp y, reflect vy by restitution if the
 *      impact is fast enough to be a bounce, otherwise zero it and
 *      report "on ground".  Horizontal velocity loses `friction`
 *      fraction per second while in contact (also exponential).
 */
int32_t bx_phys_step_ex(float px, float py, float pz,
                        float vx, float vy, float vz,
                        float dt, float gravity, float floor_y,
                        float restitution, float friction, float drag,
                        float *out) {
    out = out_or_scratch(out);
    if (dt <= 0.0f) dt = 0.0f;
    if (dt > 0.25f) dt = 0.25f;            /* tab-switch guard */

    int32_t flags = 0;
    float impact = 0.0f;

    int substeps = 1;
    while (dt / (float)substeps > (1.0f / 240.0f) && substeps < 32) substeps++;
    float h = dt / (float)substeps;

    for (int i = 0; i < substeps; i++) {
        vy -= gravity * h;
        if (drag > 0.0f) {
            float d = bx_damp_factor(drag, h);
            vx *= d; vy *= d; vz *= d;
        }
        px += vx * h;
        py += vy * h;
        pz += vz * h;

        if (py <= floor_y) {
            py = floor_y;
            if (vy < 0.0f) {
                impact = -vy;
                /* Below ~1.5 studs/s a "bounce" is just jitter;
                 * settle onto the floor instead. */
                if (impact > 1.5f && restitution > 0.01f) {
                    vy = impact * restitution;
                    flags |= 2;
                } else {
                    vy = 0.0f;
                    flags |= 1;
                }
            } else {
                flags |= 1;
            }
            if (friction > 0.0f) {
                float f = bx_damp_factor(friction, h);
                vx *= f; vz *= f;
                /* Kill micro-sliding so resting bodies truly rest. */
                if (bx_fabsf(vx) < 0.01f) vx = 0.0f;
                if (bx_fabsf(vz) < 0.01f) vz = 0.0f;
            }
        }
    }

    out[0] = px; out[1] = py; out[2] = pz;
    out[3] = vx; out[4] = vy; out[5] = vz;
    out[6] = (flags & 1) ? 1.0f : 0.0f;
    out[7] = impact;
    return flags;
}

/* Spec-signature wrapper with game-feel defaults. */
int32_t bx_phys_step(float px, float py, float pz,
                     float vx, float vy, float vz,
                     float dt, float gravity, float floor_y,
                     float *out) {
    return bx_phys_step_ex(px, py, pz, vx, vy, vz, dt, gravity, floor_y,
                           0.45f, 2.0f, 0.0f, out);
}

/* ------------------------------------------------------------------ */
/* AABB overlap + resolution                                           */
/* ------------------------------------------------------------------ */

/* Overlap depth per axis: positive when the projections overlap.
 * The minimum depth axis is the cheapest way out (MTV direction). */
static void aabb_penetration(bx_aabb a, bx_aabb b, float pen[3]) {
    pen[0] = bx_minf(a.max.x, b.max.x) - bx_maxf(a.min.x, b.min.x);
    pen[1] = bx_minf(a.max.y, b.max.y) - bx_maxf(a.min.y, b.min.y);
    pen[2] = bx_minf(a.max.z, b.max.z) - bx_maxf(a.min.z, b.min.z);
}

int32_t bx_aabb_overlap(float aminx, float aminy, float aminz,
                        float amaxx, float amaxy, float amaxz,
                        float bminx, float bminy, float bminz,
                        float bmaxx, float bmaxy, float bmaxz,
                        float *out) {
    bx_aabb a = {{aminx, aminy, aminz}, {amaxx, amaxy, amaxz}};
    bx_aabb b = {{bminx, bminy, bminz}, {bmaxx, bmaxy, bmaxz}};
    float pen[3];
    aabb_penetration(a, b, pen);
    int hit = (pen[0] >= 0.0f && pen[1] >= 0.0f && pen[2] >= 0.0f);
    if (out) {
        int axis = 0;
        if (pen[1] < pen[axis]) axis = 1;
        if (pen[2] < pen[axis]) axis = 2;
        out[0] = pen[0]; out[1] = pen[1]; out[2] = pen[2];
        out[3] = (float)axis;
    }
    return hit;
}

int32_t bx_aabb_resolve(float aminx, float aminy, float aminz,
                        float amaxx, float amaxy, float amaxz,
                        float bminx, float bminy, float bminz,
                        float bmaxx, float bmaxy, float bmaxz,
                        float *out) {
    out = out_or_scratch(out);
    bx_aabb a = {{aminx, aminy, aminz}, {amaxx, amaxy, amaxz}};
    bx_aabb b = {{bminx, bminy, bminz}, {bmaxx, bmaxy, bmaxz}};
    float pen[3];
    aabb_penetration(a, b, pen);
    bx_vec3 center = bx_aabb_center(a);

    if (pen[0] < 0.0f || pen[1] < 0.0f || pen[2] < 0.0f) {
        out[0] = center.x; out[1] = center.y; out[2] = center.z;
        out[3] = out[4] = out[5] = 0.0f;
        out[6] = 0.0f;
        return 0;
    }

    /* Smallest penetration axis wins; direction is away from B's
     * center so A exits on the side it came from.  A tiny epsilon
     * push prevents re-detecting the same contact next frame due to
     * float rounding (touching counts as overlap above). */
    int axis = 0;
    if (pen[1] < pen[axis]) axis = 1;
    if (pen[2] < pen[axis]) axis = 2;
    bx_vec3 bc = bx_aabb_center(b);
    float ac[3] = {center.x, center.y, center.z};
    float bcc[3] = {bc.x, bc.y, bc.z};
    float dir = (ac[axis] >= bcc[axis]) ? 1.0f : -1.0f;
    ac[axis] += dir * (pen[axis] + 0.001f);

    out[0] = ac[0]; out[1] = ac[1]; out[2] = ac[2];
    out[3] = (axis == 0) ? dir : 0.0f;
    out[4] = (axis == 1) ? dir : 0.0f;
    out[5] = (axis == 2) ? dir : 0.0f;
    out[6] = pen[axis];
    return 1;
}

/* ------------------------------------------------------------------ */
/* Ray vs AABB (slab method)                                           */
/* ------------------------------------------------------------------ */

/*
 * For each axis compute the t interval where the ray is inside that
 * axis' slab; the ray hits iff the three intervals overlap and the
 * overlap starts before max_t.  The axis that produces the largest
 * entry t owns the face normal.  Zero direction components are
 * handled by checking the origin against the slab directly instead
 * of dividing (which would produce inf/NaN in wasm just as in C).
 */
int32_t bx_ray_aabb(float ox, float oy, float oz,
                    float dx, float dy, float dz,
                    float minx, float miny, float minz,
                    float maxx, float maxy, float maxz,
                    float max_t, float *out) {
    out = out_or_scratch(out);
    float o[3] = {ox, oy, oz};
    float d[3] = {dx, dy, dz};
    float mn[3] = {minx, miny, minz};
    float mx[3] = {maxx, maxy, maxz};

    float t_near = 0.0f;
    float t_far = max_t > 0.0f ? max_t : 1.0e30f;
    int hit_axis = -1;
    float hit_sign = 0.0f;

    for (int i = 0; i < 3; i++) {
        if (bx_fabsf(d[i]) < 1.0e-12f) {
            if (o[i] < mn[i] || o[i] > mx[i]) return 0;  /* parallel, outside */
            continue;
        }
        float inv = 1.0f / d[i];
        float t0 = (mn[i] - o[i]) * inv;
        float t1 = (mx[i] - o[i]) * inv;
        float sign = -1.0f;                 /* entering through min face */
        if (t0 > t1) {
            float tmp = t0; t0 = t1; t1 = tmp;
            sign = 1.0f;                    /* entering through max face */
        }
        if (t0 > t_near) {
            t_near = t0;
            hit_axis = i;
            hit_sign = sign;
        }
        if (t1 < t_far) t_far = t1;
        if (t_near > t_far) return 0;
    }

    /* Origin inside the box: report t=0 with the normal opposing the
     * dominant direction component, which is the most useful answer
     * for depenetration-style callers. */
    float n[3] = {0.0f, 0.0f, 0.0f};
    if (hit_axis >= 0) {
        n[hit_axis] = hit_sign;
    } else {
        int axis = 0;
        if (bx_fabsf(d[1]) > bx_fabsf(d[axis])) axis = 1;
        if (bx_fabsf(d[2]) > bx_fabsf(d[axis])) axis = 2;
        n[axis] = d[axis] > 0.0f ? -1.0f : 1.0f;
        t_near = 0.0f;
    }

    out[0] = t_near;
    out[1] = ox + dx * t_near;
    out[2] = oy + dy * t_near;
    out[3] = oz + dz * t_near;
    out[4] = n[0]; out[5] = n[1]; out[6] = n[2];
    return 1;
}

/* ------------------------------------------------------------------ */
/* Character controller                                                */
/* ------------------------------------------------------------------ */

/* Collider list shared with JS: stride 6 floats (min xyz, max xyz).
 * 2048 colliders * 24 bytes = 48 KiB of static memory. */
#define BX_MAX_COLLIDERS 2048
static float g_colliders[BX_MAX_COLLIDERS * 6];

float *bx_colliders_ptr(void) { return g_colliders; }
int32_t bx_colliders_max(void) { return BX_MAX_COLLIDERS; }

static bx_aabb collider_at(int32_t i) {
    const float *c = &g_colliders[i * 6];
    bx_aabb b = {{c[0], c[1], c[2]}, {c[3], c[4], c[5]}};
    return b;
}

static int boxes_overlap(bx_aabb a, bx_aabb b) {
    return a.min.x < b.max.x && a.max.x > b.min.x &&
           a.min.y < b.max.y && a.max.y > b.min.y &&
           a.min.z < b.max.z && a.max.z > b.min.z;
}

/*
 * Move the character box along one axis by `delta`, then push it back
 * out of every collider it now intersects, clamping exactly to the
 * contact face.  Axis separation is what makes walls slide instead
 * of stick: X is resolved while Y/Z are still at their old values,
 * so a diagonal run into a wall keeps its tangential component.
 *
 * Returns 1 if any contact clamped the motion.  `hit_dir` receives
 * the sign of the blocking face (+1 blocked moving negative, etc.).
 */
static int move_axis(bx_vec3 *pos, bx_vec3 half, int axis, float delta,
                     int32_t count, float *hit_dir) {
    float p[3] = {pos->x, pos->y, pos->z};
    float h[3] = {half.x, half.y, half.z};
    p[axis] += delta;
    int blocked = 0;
    *hit_dir = 0.0f;

    for (int32_t i = 0; i < count; i++) {
        bx_aabb c = collider_at(i);
        bx_aabb me = {{p[0] - h[0], p[1] - h[1], p[2] - h[2]},
                      {p[0] + h[0], p[1] + h[1], p[2] + h[2]}};
        if (!boxes_overlap(me, c)) continue;
        float cmin[3] = {c.min.x, c.min.y, c.min.z};
        float cmax[3] = {c.max.x, c.max.y, c.max.z};
        if (delta > 0.0f) {
            float clamped = cmin[axis] - h[axis] - 0.001f;
            if (clamped < p[axis]) { p[axis] = clamped; blocked = 1; *hit_dir = -1.0f; }
        } else if (delta < 0.0f) {
            float clamped = cmax[axis] + h[axis] + 0.001f;
            if (clamped > p[axis]) { p[axis] = clamped; blocked = 1; *hit_dir = 1.0f; }
        } else {
            /* No motion on this axis but overlapping (spawned inside
             * geometry, or another axis pushed us in): exit along
             * this axis by the shorter route. */
            float push_down = (p[axis] + h[axis]) - cmin[axis];
            float push_up = cmax[axis] - (p[axis] - h[axis]);
            if (push_up < push_down) { p[axis] += push_up + 0.001f; *hit_dir = 1.0f; }
            else { p[axis] -= push_down + 0.001f; *hit_dir = -1.0f; }
            blocked = 1;
        }
    }
    pos->x = p[0]; pos->y = p[1]; pos->z = p[2];
    return blocked;
}

/*
 * Full character step.  Feel features, in order:
 *   - Horizontal velocity exponentially approaches the wish velocity.
 *     Ground accel is snappy; air control is weaker so jumps keep
 *     their arc (accel is scaled by 0.35 while airborne).
 *   - Coyote time (0.1 s) + jump buffering (0.12 s): pressing jump
 *     slightly before landing or just after leaving a ledge still
 *     jumps.  Both timers live in the state block so JS can inspect.
 *   - Gravity is stronger while falling (1.6x) and weaker near the
 *     apex, the classic platformer trick that makes arcs feel
 *     floaty at the top and decisive on the way down.
 *   - Step-up assist: if a horizontal move is blocked while grounded,
 *     retry it lifted by step_height and settle back down; this is
 *     what lets avatars walk up one-stud ledges and stairs.
 *   - Terminal velocity clamp so long falls stay collidable.
 */
int32_t bx_character_step(float *state, int32_t collider_count,
                          float wish_x, float wish_z,
                          float dt, float gravity, float jump_vel,
                          float accel, float step_height,
                          int32_t jump_pressed) {
    if (!state) return 0;
    if (dt <= 0.0f) return (state[9] > 0.5f) ? 1 : 0;
    if (dt > 0.1f) dt = 0.1f;
    collider_count = bx_clampi(collider_count, 0, BX_MAX_COLLIDERS);

    bx_vec3 pos = bx_v3(state[0], state[1], state[2]);
    bx_vec3 vel = bx_v3(state[3], state[4], state[5]);
    bx_vec3 half = bx_v3(bx_maxf(state[6], 0.05f),
                         bx_maxf(state[7], 0.05f),
                         bx_maxf(state[8], 0.05f));
    int was_grounded = state[9] > 0.5f;
    float coyote = state[10];
    float buffer = state[11];
    int32_t flags = 0;

    /* Timers. */
    if (was_grounded) coyote = 0.10f;
    else coyote = bx_maxf(coyote - dt, 0.0f);
    if (jump_pressed) buffer = 0.12f;
    else buffer = bx_maxf(buffer - dt, 0.0f);

    /* Horizontal approach toward wish velocity. */
    float rate = accel * (was_grounded ? 1.0f : 0.35f);
    float blend = 1.0f - bx_damp_factor(rate, dt);
    vel.x += (wish_x - vel.x) * blend;
    vel.z += (wish_z - vel.z) * blend;
    if (was_grounded && wish_x == 0.0f && bx_fabsf(vel.x) < 0.02f) vel.x = 0.0f;
    if (was_grounded && wish_z == 0.0f && bx_fabsf(vel.z) < 0.02f) vel.z = 0.0f;

    /* Jump (buffered + coyote). */
    if (buffer > 0.0f && (was_grounded || coyote > 0.0f)) {
        vel.y = jump_vel;
        buffer = 0.0f;
        coyote = 0.0f;
        was_grounded = 0;
        flags |= 16;
    }

    /* Gravity with fall multiplier and apex hang. */
    float g = gravity;
    if (vel.y < 0.0f) g *= 1.6f;
    else if (vel.y < jump_vel * 0.25f && !was_grounded) g *= 0.55f;
    if (!was_grounded || vel.y > 0.0f) vel.y -= g * dt;
    else vel.y = -2.0f;   /* sticky ground velocity: without a small
                           * downward push each frame, contact (and
                           * therefore grounded) flickers on/off while
                           * standing still.  The Y resolve zeroes it
                           * again, so state never reports -2 at rest. */
    if (vel.y < -120.0f) vel.y = -120.0f; /* terminal velocity */

    /* Substep fast motion so a sprinting/falling character cannot
     * tunnel through a one-stud wall in a single frame. */
    float speed = bx_v3_len(vel);
    int substeps = 1;
    while (speed * dt / (float)substeps > 0.4f && substeps < 16) substeps++;
    float h = dt / (float)substeps;
    int grounded = 0;

    for (int s = 0; s < substeps; s++) {
        /* X axis, with step-up retry. */
        bx_vec3 before = pos;
        float hit_dir = 0.0f;
        if (move_axis(&pos, half, 0, vel.x * h, collider_count, &hit_dir)) {
            int stepped = 0;
            if ((was_grounded || grounded) && step_height > 0.0f && vel.y <= 0.5f) {
                bx_vec3 lifted = before;
                lifted.y += step_height;
                bx_vec3 trial = lifted;
                float dummy = 0.0f;
                if (!move_axis(&trial, half, 0, vel.x * h, collider_count, &dummy)) {
                    /* Settle back down onto the step. */
                    move_axis(&trial, half, 1, -step_height, collider_count, &dummy);
                    pos = trial;
                    stepped = 1;
                }
            }
            if (!stepped) { vel.x = 0.0f; flags |= 4; }
        }
        /* Z axis, same treatment. */
        before = pos;
        if (move_axis(&pos, half, 2, vel.z * h, collider_count, &hit_dir)) {
            int stepped = 0;
            if ((was_grounded || grounded) && step_height > 0.0f && vel.y <= 0.5f) {
                bx_vec3 lifted = before;
                lifted.y += step_height;
                bx_vec3 trial = lifted;
                float dummy = 0.0f;
                if (!move_axis(&trial, half, 2, vel.z * h, collider_count, &dummy)) {
                    move_axis(&trial, half, 1, -step_height, collider_count, &dummy);
                    pos = trial;
                    stepped = 1;
                }
            }
            if (!stepped) { vel.z = 0.0f; flags |= 8; }
        }
        /* Y axis last: landing/head-bump decides grounded state. */
        if (move_axis(&pos, half, 1, vel.y * h, collider_count, &hit_dir)) {
            if (hit_dir > 0.0f && vel.y <= 0.0f) {
                grounded = 1;
                vel.y = 0.0f;
            } else if (hit_dir < 0.0f && vel.y > 0.0f) {
                vel.y = 0.0f;
                flags |= 2;               /* head bump */
            }
        }
    }

    if (grounded) flags |= 1;
    state[0] = pos.x; state[1] = pos.y; state[2] = pos.z;
    state[3] = vel.x; state[4] = vel.y; state[5] = vel.z;
    state[9] = grounded ? 1.0f : 0.0f;
    state[10] = coyote;
    state[11] = buffer;
    return flags;
}

/* ------------------------------------------------------------------ */
/* Spatial hash broadphase                                             */
/* ------------------------------------------------------------------ */

/*
 * Uniform grid hash: each inserted AABB is registered in every cell
 * it overlaps (capped, so a huge floor slab cannot flood the pool --
 * oversized boxes go to a small always-tested overflow list).
 * Buckets are open-addressed by cell coordinate hash with chaining
 * through the entry pool.  Queries deduplicate ids with a stamp
 * array, so an object spanning 4 cells is still reported once.
 *
 * Capacities: 8192 cell-entries, 4096 buckets, ids 0..65535.
 * That comfortably covers a Blox place's static parts; dynamic
 * objects are expected to query, not insert, each frame.
 */
#define BX_HASH_BUCKETS 4096
#define BX_HASH_ENTRIES 8192
#define BX_HASH_OVERFLOW 256
#define BX_HASH_MAX_IDS 65536

typedef struct {
    int32_t id;
    int32_t cell_x, cell_y, cell_z;
    int32_t next;                          /* next entry in bucket, -1 end */
} bx_hash_entry;

static bx_hash_entry g_hash_entries[BX_HASH_ENTRIES];
static int32_t g_hash_buckets[BX_HASH_BUCKETS];
static int32_t g_hash_count = 0;
static int32_t g_hash_overflow[BX_HASH_OVERFLOW];
static int32_t g_hash_overflow_count = 0;
static float g_hash_cell = 8.0f;
static int32_t g_hash_stamp[BX_HASH_MAX_IDS];
static int32_t g_hash_query_token = 0;

static uint32_t hash_cell(int32_t x, int32_t y, int32_t z) {
    /* Integer avalanche mix (splitmix-style finalizer on combined
     * coordinates) -- good enough that neighbouring cells scatter. */
    uint32_t h = (uint32_t)x * 0x8da6b343u;
    h ^= (uint32_t)y * 0xd8163841u;
    h ^= (uint32_t)z * 0xcb1ab31fu;
    h ^= h >> 16; h *= 0x7feb352du;
    h ^= h >> 15; h *= 0x846ca68bu;
    h ^= h >> 16;
    return h;
}

void bx_hash_clear(float cell_size) {
    g_hash_cell = cell_size > 0.25f ? cell_size : 8.0f;
    g_hash_count = 0;
    g_hash_overflow_count = 0;
    for (int i = 0; i < BX_HASH_BUCKETS; i++) g_hash_buckets[i] = -1;
    /* Stamps are left alone; the query token keeps increasing and
     * wraps safely by clearing when it gets large (see query). */
}

static int32_t cell_coord(float v) {
    return (int32_t)bx_floorf(v / g_hash_cell);
}

int32_t bx_hash_insert(int32_t id, float minx, float miny, float minz,
                       float maxx, float maxy, float maxz) {
    if (id < 0 || id >= BX_HASH_MAX_IDS) return -1;
    int32_t x0 = cell_coord(minx), x1 = cell_coord(maxx);
    int32_t y0 = cell_coord(miny), y1 = cell_coord(maxy);
    int32_t z0 = cell_coord(minz), z1 = cell_coord(maxz);
    int64_t cells = (int64_t)(x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1);

    /* Giant boxes (baseplates, sky walls) would eat the whole pool;
     * park them in the overflow list that every query also scans. */
    if (cells > 64) {
        if (g_hash_overflow_count < BX_HASH_OVERFLOW) {
            g_hash_overflow[g_hash_overflow_count++] = id;
            return 1;
        }
        return -2;
    }
    if (g_hash_count + cells > BX_HASH_ENTRIES) return -2;

    for (int32_t cx = x0; cx <= x1; cx++)
    for (int32_t cy = y0; cy <= y1; cy++)
    for (int32_t cz = z0; cz <= z1; cz++) {
        uint32_t bucket = hash_cell(cx, cy, cz) & (BX_HASH_BUCKETS - 1);
        bx_hash_entry *e = &g_hash_entries[g_hash_count];
        e->id = id;
        e->cell_x = cx; e->cell_y = cy; e->cell_z = cz;
        e->next = g_hash_buckets[bucket];
        g_hash_buckets[bucket] = g_hash_count;
        g_hash_count++;
    }
    return (int32_t)cells;
}

int32_t bx_hash_query(float minx, float miny, float minz,
                      float maxx, float maxy, float maxz,
                      int32_t *out_ids, int32_t max_out) {
    if (!out_ids || max_out <= 0) return 0;
    if (++g_hash_query_token > 1000000000) {
        for (int i = 0; i < BX_HASH_MAX_IDS; i++) g_hash_stamp[i] = 0;
        g_hash_query_token = 1;
    }
    int32_t found = 0;

    for (int32_t i = 0; i < g_hash_overflow_count && found < max_out; i++) {
        int32_t id = g_hash_overflow[i];
        if (g_hash_stamp[id] != g_hash_query_token) {
            g_hash_stamp[id] = g_hash_query_token;
            out_ids[found++] = id;
        }
    }

    int32_t x0 = cell_coord(minx), x1 = cell_coord(maxx);
    int32_t y0 = cell_coord(miny), y1 = cell_coord(maxy);
    int32_t z0 = cell_coord(minz), z1 = cell_coord(maxz);
    /* A query spanning a huge volume degenerates to "everything";
     * clamp the cell range so a bad call cannot hang the frame. */
    if (x1 - x0 > 64) x1 = x0 + 64;
    if (y1 - y0 > 64) y1 = y0 + 64;
    if (z1 - z0 > 64) z1 = z0 + 64;

    for (int32_t cx = x0; cx <= x1 && found < max_out; cx++)
    for (int32_t cy = y0; cy <= y1 && found < max_out; cy++)
    for (int32_t cz = z0; cz <= z1 && found < max_out; cz++) {
        uint32_t bucket = hash_cell(cx, cy, cz) & (BX_HASH_BUCKETS - 1);
        for (int32_t e = g_hash_buckets[bucket]; e != -1; e = g_hash_entries[e].next) {
            const bx_hash_entry *entry = &g_hash_entries[e];
            if (entry->cell_x != cx || entry->cell_y != cy || entry->cell_z != cz)
                continue;                  /* hash collision, other cell */
            if (g_hash_stamp[entry->id] == g_hash_query_token) continue;
            g_hash_stamp[entry->id] = g_hash_query_token;
            out_ids[found++] = entry->id;
            if (found >= max_out) break;
        }
    }
    return found;
}

int32_t bx_hash_entry_count(void) { return g_hash_count; }

/* ------------------------------------------------------------------ */
/* Freestanding memory primitives                                      */
/* ------------------------------------------------------------------ */

/*
 * Even with -nostdlib, the compiler is allowed to emit calls to
 * memset/memcpy/memmove/memcmp (struct copies, array zeroing, loop
 * idiom recognition).  Providing them here keeps the wasm module
 * import-free.  Byte loops through volatile pointers prevent the
 * optimizer from recognizing the loop idiom and replacing it with a
 * call to itself.  These are also exported in the wasm build, which
 * is harmless -- JS may use them, but need not.
 */
void *memset(void *dst, int value, size_t count) {
    volatile unsigned char *d = (volatile unsigned char *)dst;
    for (size_t i = 0; i < count; i++) d[i] = (unsigned char)value;
    return dst;
}

void *memcpy(void *dst, const void *src, size_t count) {
    volatile unsigned char *d = (volatile unsigned char *)dst;
    const volatile unsigned char *s = (const volatile unsigned char *)src;
    for (size_t i = 0; i < count; i++) d[i] = s[i];
    return dst;
}

void *memmove(void *dst, const void *src, size_t count) {
    volatile unsigned char *d = (volatile unsigned char *)dst;
    const volatile unsigned char *s = (const volatile unsigned char *)src;
    if (d < s) {
        for (size_t i = 0; i < count; i++) d[i] = s[i];
    } else {
        for (size_t i = count; i > 0; i--) d[i - 1] = s[i - 1];
    }
    return dst;
}

int memcmp(const void *a, const void *b, size_t count) {
    const volatile unsigned char *x = (const volatile unsigned char *)a;
    const volatile unsigned char *y = (const volatile unsigned char *)b;
    for (size_t i = 0; i < count; i++) {
        if (x[i] != y[i]) return (int)x[i] - (int)y[i];
    }
    return 0;
}
