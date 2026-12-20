/*
 * blox_steering.cpp -- Reynolds steering behaviours for Blox bots.
 *
 * One entry point (bx_steer) evaluates a single behaviour and returns
 * a steering acceleration: steer = clamp(desiredVelocity - velocity).
 * That formulation (rather than returning a raw force toward the
 * target) is what makes bots decelerate into turns instead of
 * orbiting their targets, and it composes: JS can sum weighted
 * outputs from several calls, or use mode 4 which already blends
 * seek with obstacle avoidance.
 *
 * Modes: 0 seek, 1 flee, 2 arrive, 3 wander, 4 seek+avoid,
 *        5 pursue (intercept a moving target), 6 evade.
 *
 * Extra exports: flocking (separation/alignment/cohesion over a
 * neighbour buffer), follow-path waypoint advancement, and a
 * "velocity obstacle"-lite avoidance used by crowds in tight maps.
 *
 * Planar note: behaviours are computed in full 3D, but arrive/flee
 * distances use the full vector; ground bots simply pass y equal to
 * their own y (or zero the returned y in JS) to stay on the floor.
 */
#include "blox_physics.h"

namespace {

constexpr int kMaxObstacles = 512;
float g_obstacles[kMaxObstacles * 4];   /* x,y,z,radius */

/* Desired velocity toward a point at max speed (seek core). */
bx_vec3 seek_desired(bx_vec3 pos, bx_vec3 target, float max_speed) {
    bx_vec3 to = bx_v3_sub(target, pos);
    float dist = bx_v3_len(to);
    if (dist < 1.0e-4f) return bx_v3(0, 0, 0);
    return bx_v3_scale(to, max_speed / dist);
}

/* Arrive: full speed outside slow_radius, linearly ramped inside,
 * with a dead zone so the bot actually stops instead of creeping. */
bx_vec3 arrive_desired(bx_vec3 pos, bx_vec3 target,
                       float max_speed, float slow_radius) {
    bx_vec3 to = bx_v3_sub(target, pos);
    float dist = bx_v3_len(to);
    if (dist < 0.05f) return bx_v3(0, 0, 0);
    float speed = max_speed;
    if (slow_radius > 0.01f && dist < slow_radius)
        speed = max_speed * (dist / slow_radius);
    return bx_v3_scale(to, speed / dist);
}

/* Flee: seek directly away; inside panic_radius the desired speed
 * scales up so a cornered bot bursts out instead of strolling. */
bx_vec3 flee_desired(bx_vec3 pos, bx_vec3 threat,
                     float max_speed, float panic_radius) {
    bx_vec3 away = bx_v3_sub(pos, threat);
    float dist = bx_v3_len(away);
    if (dist < 1.0e-4f) return bx_v3(max_speed, 0, 0);
    float speed = max_speed;
    if (panic_radius > 0.01f && dist < panic_radius)
        speed = max_speed * (1.0f + 0.5f * (1.0f - dist / panic_radius));
    return bx_v3_scale(away, speed / dist);
}

/*
 * Obstacle avoidance by feeler projection: look ahead along the
 * current velocity (length grows with speed), find the nearest
 * obstacle whose expanded sphere intersects that segment, and steer
 * laterally away from its center with strength proportional to how
 * head-on the collision course is.  This reads much better in game
 * than pure repulsion, which pushes bots backward off their route.
 */
bx_vec3 avoid_obstacles(bx_vec3 pos, bx_vec3 vel, float max_speed,
                        int32_t obstacle_count, float agent_radius) {
    float speed = bx_v3_len(vel);
    bx_vec3 forward = speed > 0.1f ? bx_v3_scale(vel, 1.0f / speed)
                                   : bx_v3(1, 0, 0);
    float lookahead = 2.0f + speed * 0.6f;   /* studs */
    bx_vec3 steer = bx_v3(0, 0, 0);
    float nearest_t = lookahead;

    int32_t count = bx_clampi(obstacle_count, 0, kMaxObstacles);
    for (int32_t i = 0; i < count; i++) {
        const float *o = &g_obstacles[i * 4];
        bx_vec3 center = bx_v3(o[0], o[1], o[2]);
        float radius = o[3] + agent_radius;
        bx_vec3 to_center = bx_v3_sub(center, pos);
        float along = bx_v3_dot(to_center, forward);
        if (along < -radius || along > lookahead) continue;
        bx_vec3 closest = bx_v3_add(pos, bx_v3_scale(forward, bx_maxf(along, 0.0f)));
        bx_vec3 offset = bx_v3_sub(closest, center);
        float dist2 = bx_v3_len2(offset);
        if (dist2 > radius * radius) continue;
        if (along > nearest_t) continue;     /* only the closest threat */
        nearest_t = bx_maxf(along, 0.0f);

        /* Lateral push: component of (pos-center) perpendicular to
         * forward.  If dead-center (offset ~ 0) pick the left side
         * consistently so the bot commits to one side. */
        bx_vec3 lateral = bx_v3_sub(offset,
            bx_v3_scale(forward, bx_v3_dot(offset, forward)));
        float lat_len = bx_v3_len(lateral);
        if (lat_len < 1.0e-4f) {
            lateral = bx_v3(-forward.z, 0.0f, forward.x);
            lat_len = bx_v3_len(lateral);
            if (lat_len < 1.0e-4f) lateral = bx_v3(1, 0, 0), lat_len = 1.0f;
        }
        float urgency = 1.0f - (nearest_t / lookahead);
        float penetration = 1.0f - bx_sqrtf(dist2) / radius;
        float strength = max_speed * (0.5f + urgency + penetration);
        steer = bx_v3_scale(lateral, strength / lat_len);
        /* Slight braking when very close prevents ramming. */
        if (nearest_t < radius) steer = bx_v3_sub(steer, bx_v3_scale(forward, max_speed * 0.4f));
    }
    return steer;
}

bx_vec3 clamp_steer(bx_vec3 desired, bx_vec3 vel, float max_force) {
    bx_vec3 steer = bx_v3_sub(desired, vel);
    return bx_v3_clamp_len(steer, max_force);
}

} /* namespace */

extern "C" {

float *bx_obstacles_ptr(void) { return g_obstacles; }
int32_t bx_obstacles_max(void) { return kMaxObstacles; }

int32_t bx_steer(int32_t mode,
                 float px, float py, float pz,
                 float vx, float vy, float vz,
                 float tx, float ty, float tz,
                 float tvx, float tvy, float tvz,
                 float max_speed, float max_force,
                 float slow_radius, float dt,
                 float *wander_state, int32_t obstacle_count,
                 float *out) {
    if (!out) out = bx_scratch_ptr();
    bx_vec3 pos = bx_v3(px, py, pz);
    bx_vec3 vel = bx_v3(vx, vy, vz);
    bx_vec3 target = bx_v3(tx, ty, tz);
    bx_vec3 target_vel = bx_v3(tvx, tvy, tvz);
    if (max_speed < 0.0f) max_speed = 0.0f;
    if (max_force < 0.0f) max_force = 0.0f;
    if (dt < 0.0f) dt = 0.0f;

    bx_vec3 desired = bx_v3(0, 0, 0);
    int32_t flags = 0;

    switch (mode) {
    case 0: /* seek */
        desired = seek_desired(pos, target, max_speed);
        break;
    case 1: /* flee (slow_radius reused as panic radius) */
        desired = flee_desired(pos, target, max_speed, slow_radius);
        break;
    case 2: /* arrive */
        desired = arrive_desired(pos, target, max_speed, slow_radius);
        if (bx_v3_len(bx_v3_sub(target, pos)) < 0.25f) flags |= 1; /* arrived */
        break;
    case 3: { /* wander: jitter a heading angle, project a point
               * ahead of the bot, seek it.  The heading persists in
               * caller-owned state so motion is smooth, not jittery.
               * slow_radius is reused as wander turn rate (rad/s). */
        float heading = wander_state ? *wander_state
                                     : bx_atan2f(vz, vx);
        float turn_rate = slow_radius > 0.01f ? slow_radius : 2.5f;
        /* Deterministic-ish jitter from the cosmetic RNG stream so
         * wander never perturbs gameplay randomness. */
        extern float bx_rng_cosmetic_float(void);
        heading += (bx_rng_cosmetic_float() * 2.0f - 1.0f) * turn_rate * dt;
        heading = bx_wrap_angle(heading);
        if (wander_state) *wander_state = heading;
        float speed = bx_v3_len(vel);
        bx_vec3 forward = speed > 0.1f ? bx_v3_scale(vel, 1.0f / speed)
                                       : bx_v3(bx_cosf(heading), 0, bx_sinf(heading));
        bx_vec3 circle_center = bx_v3_add(pos, bx_v3_scale(forward, 4.0f));
        bx_vec3 wander_target = bx_v3(
            circle_center.x + bx_cosf(heading) * 2.5f,
            pos.y,
            circle_center.z + bx_sinf(heading) * 2.5f);
        desired = seek_desired(pos, wander_target, max_speed);
        break;
    }
    case 4: { /* seek + obstacle avoidance (avoidance wins ties) */
        bx_vec3 seek = seek_desired(pos, target, max_speed);
        bx_vec3 avoid = avoid_obstacles(pos, vel, max_speed,
                                        obstacle_count, 0.9f);
        /* Blend: avoidance is added to desired velocity, then the
         * total is capped so the bot swerves rather than speeds up. */
        desired = bx_v3_clamp_len(bx_v3_add(seek, avoid), max_speed * 1.15f);
        if (bx_v3_len2(avoid) > 0.01f) flags |= 2;  /* avoiding */
        break;
    }
    case 5: { /* pursue: aim where the target will be.  Prediction
               * horizon scales with distance/relative speed and is
               * capped so far targets don't cause wild leads. */
        float dist = bx_v3_len(bx_v3_sub(target, pos));
        float rel_speed = bx_v3_len(bx_v3_sub(target_vel, vel));
        float horizon = bx_clampf(dist / bx_maxf(max_speed + rel_speed, 1.0f),
                                  0.0f, 1.5f);
        /* If the target is heading straight at us, don't lead. */
        bx_vec3 to_target = bx_v3_norm(bx_v3_sub(target, pos));
        bx_vec3 my_forward = bx_v3_norm(vel);
        float facing = bx_v3_dot(my_forward, to_target);
        float target_facing = bx_v3_dot(bx_v3_norm(target_vel), bx_v3_neg(to_target));
        if (facing > 0.9f && target_facing > 0.9f) horizon = 0.0f;
        bx_vec3 predicted = bx_v3_add(target, bx_v3_scale(target_vel, horizon));
        desired = seek_desired(pos, predicted, max_speed);
        break;
    }
    case 6: { /* evade: flee the pursuer's predicted position */
        float dist = bx_v3_len(bx_v3_sub(target, pos));
        float horizon = bx_clampf(dist / bx_maxf(max_speed, 1.0f), 0.0f, 1.0f);
        bx_vec3 predicted = bx_v3_add(target, bx_v3_scale(target_vel, horizon));
        desired = flee_desired(pos, predicted, max_speed, slow_radius);
        break;
    }
    default:
        return -1;
    }

    bx_vec3 steer = clamp_steer(desired, vel, max_force);
    out[0] = steer.x; out[1] = steer.y; out[2] = steer.z;
    out[3] = desired.x; out[4] = desired.y; out[5] = desired.z;
    return flags;
}

/*
 * Flocking over a neighbour buffer: neighbours are stride-6 floats
 * {x,y,z, vx,vy,vz} in wasm memory (typically bx_scratch_ptr()).
 * Classic boids three rules with distance falloff:
 *   separation -- push away from neighbours inside sep_radius,
 *                 weighted 1/d so close neighbours dominate;
 *   alignment  -- match average neighbour velocity;
 *   cohesion   -- steer toward the neighbour centroid.
 * Weights are parameters so the same code makes tight fish schools
 * (high cohesion) or loose zombie hordes (separation only).
 * out[3] receives the combined steering acceleration.
 * Returns the number of neighbours inside perception_radius.
 */
int32_t bx_flock(float px, float py, float pz,
                 float vx, float vy, float vz,
                 const float *neighbours, int32_t neighbour_count,
                 float perception_radius, float separation_radius,
                 float max_speed, float max_force,
                 float w_separation, float w_alignment, float w_cohesion,
                 float *out) {
    if (!out) out = bx_scratch_ptr();
    out[0] = out[1] = out[2] = 0.0f;
    if (!neighbours || neighbour_count <= 0) return 0;
    bx_vec3 pos = bx_v3(px, py, pz);
    bx_vec3 vel = bx_v3(vx, vy, vz);
    bx_vec3 separation = bx_v3(0, 0, 0);
    bx_vec3 align_sum = bx_v3(0, 0, 0);
    bx_vec3 centroid = bx_v3(0, 0, 0);
    int32_t seen = 0;
    float perc2 = perception_radius * perception_radius;

    for (int32_t i = 0; i < neighbour_count; i++) {
        const float *n = &neighbours[i * 6];
        bx_vec3 npos = bx_v3(n[0], n[1], n[2]);
        bx_vec3 diff = bx_v3_sub(pos, npos);
        float dist2 = bx_v3_len2(diff);
        if (dist2 > perc2 || dist2 < 1.0e-8f) continue;
        float dist = bx_sqrtf(dist2);
        seen++;
        align_sum = bx_v3_add(align_sum, bx_v3(n[3], n[4], n[5]));
        centroid = bx_v3_add(centroid, npos);
        if (dist < separation_radius) {
            /* 1/d weighting, capped to avoid explosions on overlap. */
            float w = 1.0f / bx_maxf(dist, 0.1f);
            separation = bx_v3_add(separation, bx_v3_scale(diff, w / dist));
        }
    }
    if (seen == 0) return 0;

    bx_vec3 steer = bx_v3(0, 0, 0);
    if (bx_v3_len2(separation) > 1.0e-8f) {
        bx_vec3 desired = bx_v3_scale(bx_v3_norm(separation), max_speed);
        steer = bx_v3_add(steer,
            bx_v3_scale(clamp_steer(desired, vel, max_force), w_separation));
    }
    bx_vec3 avg_vel = bx_v3_scale(align_sum, 1.0f / (float)seen);
    if (bx_v3_len2(avg_vel) > 1.0e-8f) {
        bx_vec3 desired = bx_v3_scale(bx_v3_norm(avg_vel), max_speed);
        steer = bx_v3_add(steer,
            bx_v3_scale(clamp_steer(desired, vel, max_force), w_alignment));
    }
    centroid = bx_v3_scale(centroid, 1.0f / (float)seen);
    {
        bx_vec3 desired = seek_desired(pos, centroid, max_speed);
        steer = bx_v3_add(steer,
            bx_v3_scale(clamp_steer(desired, vel, max_force), w_cohesion));
    }
    steer = bx_v3_clamp_len(steer, max_force);
    out[0] = steer.x; out[1] = steer.y; out[2] = steer.z;
    return seen;
}

/*
 * Follow a waypoint list (stride-3 floats, typically converted from
 * an A* path).  `index_state` is a caller-owned int32 holding the
 * current waypoint; it advances when the bot gets within
 * arrive_radius of the waypoint (or passes it, judged by the dot
 * product with velocity, so fast bots don't circle a missed point).
 * The final waypoint uses arrive behaviour; earlier ones use seek
 * so the bot flows through corners.  Returns 1 when the path is
 * finished, else 0.  out[6] matches bx_steer's layout.
 */
int32_t bx_follow_path(float px, float py, float pz,
                       float vx, float vy, float vz,
                       const float *waypoints, int32_t waypoint_count,
                       int32_t *index_state, float arrive_radius,
                       float max_speed, float max_force, float *out) {
    if (!out) out = bx_scratch_ptr();
    if (!waypoints || !index_state || waypoint_count <= 0) {
        out[0] = out[1] = out[2] = out[3] = out[4] = out[5] = 0.0f;
        return 1;
    }
    int32_t idx = bx_clampi(*index_state, 0, waypoint_count - 1);
    bx_vec3 pos = bx_v3(px, py, pz);
    bx_vec3 vel = bx_v3(vx, vy, vz);

    while (idx < waypoint_count - 1) {
        const float *w = &waypoints[idx * 3];
        bx_vec3 to = bx_v3(w[0] - px, w[1] - py, w[2] - pz);
        float dist = bx_v3_len(to);
        bool passed = bx_v3_dot(to, vel) < 0.0f && dist < arrive_radius * 2.0f;
        if (dist < arrive_radius || passed) idx++;
        else break;
    }
    *index_state = idx;

    const float *w = &waypoints[idx * 3];
    bx_vec3 target = bx_v3(w[0], w[1], w[2]);
    bool last = idx == waypoint_count - 1;
    bx_vec3 desired = last ? arrive_desired(pos, target, max_speed, arrive_radius * 2.0f)
                           : seek_desired(pos, target, max_speed);
    bx_vec3 steer = clamp_steer(desired, vel, max_force);
    out[0] = steer.x; out[1] = steer.y; out[2] = steer.z;
    out[3] = desired.x; out[4] = desired.y; out[5] = desired.z;
    return (last && bx_v3_len(bx_v3_sub(target, pos)) < 0.3f) ? 1 : 0;
}

} /* extern "C" */
