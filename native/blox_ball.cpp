/*
 * blox_ball.cpp -- ball sports physics + arcade car with boost.
 *
 * Ball: sphere with spin.  The details that make it feel right:
 *   - Magnus effect: a spinning ball curves in flight
 *     (F = k * (omega x v)), so banana kicks / slice shots work.
 *   - Bounce friction couples linear and angular velocity: a ball
 *     with backspin checks up on landing, topspin kicks forward.
 *     Implemented by computing contact-point velocity and applying
 *     a friction impulse limited by the normal impulse (Coulomb).
 *   - Rolling resistance + spin decay on the ground, air drag in
 *     flight, restitution with a settle threshold so the ball can
 *     actually come to rest instead of micro-bouncing forever.
 *   - Substepping based on speed so fast shots don't tunnel through
 *     arena walls.
 *
 * Car: arcade model (not a tire simulator) tuned for Blox racing:
 * velocity is decomposed into forward/lateral parts in car space,
 * lateral velocity is killed by grip (less with handbrake = drift),
 * steering authority scales with speed, boost is a meter that fills
 * from pads/drift and drains while boosting, with FOV-kick friendly
 * state (boostTimer) exported for the renderer.
 */
#include "blox_physics.h"

namespace {

/* Ball state indices (see header for the layout contract). */
enum {
    B_PX = 0, B_PY, B_PZ, B_VX, B_VY, B_VZ,
    B_WX, B_WY, B_WZ, B_RADIUS, B_INVMASS, B_DRAG
};

bx_vec3 ball_pos(const float *s) { return bx_v3(s[B_PX], s[B_PY], s[B_PZ]); }
bx_vec3 ball_vel(const float *s) { return bx_v3(s[B_VX], s[B_VY], s[B_VZ]); }
bx_vec3 ball_spin(const float *s) { return bx_v3(s[B_WX], s[B_WY], s[B_WZ]); }
void set_ball_vel(float *s, bx_vec3 v) { s[B_VX] = v.x; s[B_VY] = v.y; s[B_VZ] = v.z; }
void set_ball_spin(float *s, bx_vec3 w) { s[B_WX] = w.x; s[B_WY] = w.y; s[B_WZ] = w.z; }

/*
 * Contact response against a plane with unit normal n at the ball
 * surface.  Normal impulse reflects velocity by restitution (or
 * zeroes it below the settle speed).  Friction impulse acts on the
 * tangential contact-point velocity vc = v + omega x r, where
 * r = -n*radius; it is clamped by mu * normalImpulse (Coulomb) and
 * split between linear and angular change using the solid-sphere
 * inertia factor (2/5 m r^2), which is why a spinning ball's bounce
 * direction changes the way players expect.
 */
void ball_contact(float *s, bx_vec3 n, float restitution, float mu,
                  float settle_speed) {
    bx_vec3 v = ball_vel(s);
    bx_vec3 w = ball_spin(s);
    float radius = bx_maxf(s[B_RADIUS], 0.05f);
    float vn = bx_v3_dot(v, n);
    if (vn >= 0.0f) return;               /* already separating */

    float bounce_vn = -vn * restitution;
    if (bounce_vn < settle_speed) bounce_vn = 0.0f;
    float normal_impulse = bounce_vn - vn;   /* per unit mass */
    v = bx_v3_add(v, bx_v3_scale(n, normal_impulse));

    /* Tangential contact velocity (surface slip). */
    bx_vec3 r = bx_v3_scale(n, -radius);
    bx_vec3 vc = bx_v3_add(v, bx_v3_cross(w, r));
    bx_vec3 vt = bx_v3_sub(vc, bx_v3_scale(n, bx_v3_dot(vc, n)));
    float vt_len = bx_v3_len(vt);
    if (vt_len > 1.0e-4f) {
        /* Impulse that would fully stop the slip, accounting for
         * rotational inertia: dv = J/m, dw = (r x J)/I with
         * I = 2/5 m r^2 gives slip change of (7/2) J/m for a sphere,
         * hence the 2/7 factor. */
        float j = vt_len * (2.0f / 7.0f);
        float max_j = mu * normal_impulse;
        if (j > max_j) j = max_j;
        bx_vec3 impulse = bx_v3_scale(vt, -j / vt_len);
        v = bx_v3_add(v, impulse);
        /* dw = (r x impulse) / (2/5 r^2) per unit mass. */
        bx_vec3 dw = bx_v3_scale(bx_v3_cross(r, impulse),
                                 2.5f / (radius * radius));
        w = bx_v3_add(w, dw);
    }
    set_ball_vel(s, v);
    set_ball_spin(s, w);
}

} /* namespace */

extern "C" {

int32_t bx_ball_step(float *state, float dt, float gravity,
                     float restitution, float floor_friction,
                     float minx, float miny, float minz,
                     float maxx, float maxy, float maxz) {
    if (!state || dt <= 0.0f) return 0;
    if (dt > 0.1f) dt = 0.1f;
    float radius = bx_maxf(state[B_RADIUS], 0.05f);
    restitution = bx_clampf(restitution, 0.0f, 1.0f);
    int32_t flags = 0;

    /* Substep so the ball moves at most ~half a radius per step:
     * at 60 studs/s and r=1 that is 2 substeps at 60 fps. */
    float speed = bx_v3_len(ball_vel(state));
    int substeps = 1;
    while (speed * dt / (float)substeps > radius * 0.5f && substeps < 32)
        substeps++;
    float h = dt / (float)substeps;

    for (int i = 0; i < substeps; i++) {
        bx_vec3 v = ball_vel(state);
        bx_vec3 w = ball_spin(state);

        /* Gravity + Magnus curve + drag.  Magnus coefficient is
         * scaled by radius so big beach balls curve more than dense
         * small balls at the same spin. */
        v.y -= gravity * h;
        bx_vec3 magnus = bx_v3_cross(w, v);
        v = bx_v3_add(v, bx_v3_scale(magnus, 0.012f * radius * h));
        float drag = state[B_DRAG];
        if (drag > 0.0f) v = bx_v3_scale(v, bx_damp_factor(drag, h));
        /* Spin decays slowly in air (bearing friction). */
        w = bx_v3_scale(w, bx_damp_factor(0.08f, h));
        set_ball_vel(state, v);
        set_ball_spin(state, w);

        state[B_PX] += v.x * h;
        state[B_PY] += v.y * h;
        state[B_PZ] += v.z * h;

        /* Arena box: floor, ceiling, four walls.  Position is
         * clamped to the surface, then contact response runs. */
        if (state[B_PY] < miny + radius) {
            state[B_PY] = miny + radius;
            ball_contact(state, bx_v3(0, 1, 0), restitution,
                         floor_friction, 1.2f);
            flags |= 1;
        } else if (state[B_PY] > maxy - radius) {
            state[B_PY] = maxy - radius;
            ball_contact(state, bx_v3(0, -1, 0), restitution, 0.3f, 1.2f);
            flags |= 2;
        }
        if (state[B_PX] < minx + radius) {
            state[B_PX] = minx + radius;
            ball_contact(state, bx_v3(1, 0, 0), restitution, 0.35f, 1.2f);
            flags |= 4;
        } else if (state[B_PX] > maxx - radius) {
            state[B_PX] = maxx - radius;
            ball_contact(state, bx_v3(-1, 0, 0), restitution, 0.35f, 1.2f);
            flags |= 4;
        }
        if (state[B_PZ] < minz + radius) {
            state[B_PZ] = minz + radius;
            ball_contact(state, bx_v3(0, 0, 1), restitution, 0.35f, 1.2f);
            flags |= 8;
        } else if (state[B_PZ] > maxz - radius) {
            state[B_PZ] = maxz - radius;
            ball_contact(state, bx_v3(0, 0, -1), restitution, 0.35f, 1.2f);
            flags |= 8;
        }

        /* Rolling on the floor: if in contact and not bouncing,
         * enforce rolling without slipping gradually -- spin about
         * the horizontal axis perpendicular to travel converges to
         * v/r, vertical spin (english) decays faster, and rolling
         * resistance bleeds speed. */
        bool on_floor = state[B_PY] <= miny + radius + 0.001f &&
                        bx_fabsf(state[B_VY]) < 0.5f;
        if (on_floor) {
            bx_vec3 vel = ball_vel(state);
            bx_vec3 spin = ball_spin(state);
            bx_vec3 ideal_spin = bx_v3(vel.z / radius, 0.0f, -vel.x / radius);
            float blend = 1.0f - bx_damp_factor(6.0f, h);
            spin.x += (ideal_spin.x - spin.x) * blend;
            spin.z += (ideal_spin.z - spin.z) * blend;
            spin.y *= bx_damp_factor(2.5f, h);
            set_ball_spin(state, spin);
            float roll = bx_damp_factor(0.35f, h);
            state[B_VX] *= roll;
            state[B_VZ] *= roll;
            if (bx_fabsf(state[B_VX]) < 0.02f) state[B_VX] = 0.0f;
            if (bx_fabsf(state[B_VZ]) < 0.02f) state[B_VZ] = 0.0f;
        }
    }
    return flags;
}

/*
 * Kick: apply a velocity change plus spin from an off-center hit.
 * hit_* is the contact point relative to the ball center (studs);
 * hitting below center adds backspin/lift, hitting the side adds
 * curve.  Spin change follows dw = (r x dv) * 2.5 / r^2 (solid
 * sphere), clamped so a wild hit can't produce absurd RPM.
 */
void bx_ball_kick(float *state, float dvx, float dvy, float dvz,
                  float hit_x, float hit_y, float hit_z) {
    if (!state) return;
    float radius = bx_maxf(state[B_RADIUS], 0.05f);
    bx_vec3 dv = bx_v3(dvx, dvy, dvz);
    bx_vec3 v = bx_v3_add(ball_vel(state), dv);
    set_ball_vel(state, v);
    bx_vec3 r = bx_v3(hit_x, hit_y, hit_z);
    if (bx_v3_len2(r) > 1.0e-6f) {
        bx_vec3 dw = bx_v3_scale(bx_v3_cross(r, dv),
                                 2.5f / (radius * radius));
        bx_vec3 w = bx_v3_add(ball_spin(state), dw);
        w = bx_v3_clamp_len(w, 60.0f);    /* rad/s cap */
        set_ball_spin(state, w);
    }
}

/* Sphere vs sphere elastic-ish collision (two balls, or ball vs a
 * round bumper treated as infinite mass via invMass 0).  Positional
 * separation is split by inverse mass; impulse includes restitution.
 * Returns 1 if they collided. */
int32_t bx_ball_collide(float *a, float *b, float restitution) {
    if (!a || !b) return 0;
    bx_vec3 pa = ball_pos(a), pb = ball_pos(b);
    bx_vec3 delta = bx_v3_sub(pb, pa);
    float ra = bx_maxf(a[B_RADIUS], 0.05f);
    float rb = bx_maxf(b[B_RADIUS], 0.05f);
    float dist = bx_v3_len(delta);
    float min_dist = ra + rb;
    if (dist >= min_dist || dist < 1.0e-6f) return 0;
    bx_vec3 n = bx_v3_scale(delta, 1.0f / dist);
    float ima = bx_maxf(a[B_INVMASS], 0.0f);
    float imb = bx_maxf(b[B_INVMASS], 0.0f);
    float total_im = ima + imb;
    if (total_im <= 0.0f) return 0;

    float penetration = min_dist - dist;
    pa = bx_v3_sub(pa, bx_v3_scale(n, penetration * ima / total_im));
    pb = bx_v3_add(pb, bx_v3_scale(n, penetration * imb / total_im));
    a[B_PX] = pa.x; a[B_PY] = pa.y; a[B_PZ] = pa.z;
    b[B_PX] = pb.x; b[B_PY] = pb.y; b[B_PZ] = pb.z;

    bx_vec3 va = ball_vel(a), vb = ball_vel(b);
    float rel = bx_v3_dot(bx_v3_sub(vb, va), n);
    if (rel < 0.0f) {
        float j = -(1.0f + bx_clampf(restitution, 0.0f, 1.0f)) * rel / total_im;
        set_ball_vel(a, bx_v3_sub(va, bx_v3_scale(n, j * ima)));
        set_ball_vel(b, bx_v3_add(vb, bx_v3_scale(n, j * imb)));
    }
    return 1;
}

/* ------------------------------------------------------------------ */
/* Arcade car                                                          */
/* ------------------------------------------------------------------ */

/* Car state indices (layout contract in the header). */
enum {
    C_PX = 0, C_PY, C_PZ, C_VX, C_VY, C_VZ,
    C_HEADING, C_STEER, C_BOOST, C_WHEEL_SPIN,
    C_GROUNDED, C_DRIFT, C_SPEED, C_YAW_RATE,
    C_BOOST_TIMER, C_PAD_COOLDOWN
};

int32_t bx_car_step(float *state, const float *input,
                    float floor_y, float slope,
                    float engine_accel, float max_speed,
                    float grip, float boost_accel) {
    if (!state || !input) return 0;
    float throttle = bx_clampf(input[0], -1.0f, 1.0f);
    float steer_input = bx_clampf(input[1], -1.0f, 1.0f);
    bool handbrake = input[2] > 0.5f;
    bool want_boost = input[3] > 0.5f;
    bool jump = input[4] > 0.5f;
    float dt = bx_clampf(input[5], 0.0f, 0.1f);
    if (dt <= 0.0f) return 0;

    float heading = state[C_HEADING];
    bx_vec3 vel = bx_v3(state[C_VX], state[C_VY], state[C_VZ]);
    bool grounded = state[C_GROUNDED] > 0.5f;
    int32_t flags = 0;

    /* Steering smoothing: the wheel angle approaches the input with
     * a speed-dependent rate (twitchy at low speed is fun, at high
     * speed it spins the car). */
    float speed = bx_sqrtf(vel.x * vel.x + vel.z * vel.z);
    float steer_rate = bx_lerpf(10.0f, 4.5f,
                                bx_clampf(speed / bx_maxf(max_speed, 1.0f), 0.0f, 1.0f));
    float steer = state[C_STEER];
    steer += (steer_input - steer) * (1.0f - bx_damp_factor(steer_rate, dt));
    state[C_STEER] = steer;

    /* Forward/right in world space.  Heading 0 faces +X, increasing
     * heading turns left (toward +Z) to match atan2(z,x) convention. */
    bx_vec3 forward = bx_v3(bx_cosf(heading), 0.0f, bx_sinf(heading));
    bx_vec3 right = bx_v3(-forward.z, 0.0f, forward.x);
    float forward_speed = bx_v3_dot(vel, forward);
    float lateral_speed = bx_v3_dot(vel, right);

    /* Yaw: bicycle-model flavour -- yaw rate proportional to steer
     * and forward speed, saturating at high speed, and reversed in
     * reverse gear like a real car.  Airborne cars keep most of
     * their yaw but gain slight air control. */
    float max_yaw = 2.4f;                       /* rad/s */
    float speed_factor = bx_clampf(bx_fabsf(forward_speed) / 18.0f, 0.0f, 1.0f);
    float yaw_rate = steer * max_yaw * speed_factor *
                     (forward_speed < -0.5f ? -1.0f : 1.0f);
    if (!grounded) yaw_rate *= 0.35f;
    if (handbrake && grounded) yaw_rate *= 1.45f;   /* drift rotation */
    state[C_YAW_RATE] = yaw_rate;
    heading = bx_wrap_angle(heading + yaw_rate * dt);
    state[C_HEADING] = heading;
    forward = bx_v3(bx_cosf(heading), 0.0f, bx_sinf(heading));
    right = bx_v3(-forward.z, 0.0f, forward.x);
    /* Re-decompose velocity in the new car frame: this is what
     * generates drift -- velocity keeps its world direction while
     * the car rotates under it, creating lateral slip. */
    forward_speed = bx_v3_dot(vel, forward);
    lateral_speed = bx_v3_dot(vel, right);

    /* Boost meter: drains while boosting, small passive regen,
     * drift charging below.  Boost raises both acceleration and the
     * effective top speed. */
    float boost = bx_clampf(state[C_BOOST], 0.0f, 1.0f);
    bool boosting = want_boost && boost > 0.01f && throttle > -0.1f;
    if (boosting) {
        boost -= dt * 0.32f;                    /* ~3.1 s full tank */
        state[C_BOOST_TIMER] += dt;
        flags |= 2;
    } else {
        state[C_BOOST_TIMER] = 0.0f;
        boost += dt * 0.02f;                    /* slow passive regen */
    }
    float top_speed = max_speed * (boosting ? 1.45f : 1.0f);

    /* Engine: force fades near top speed (power curve), reverse is
     * capped at 40% of forward top speed.  Slope adds a gravity
     * component along the car so hills matter. */
    if (grounded) {
        float drive = 0.0f;
        if (throttle > 0.0f) {
            float headroom = bx_clampf(1.0f - forward_speed / bx_maxf(top_speed, 1.0f),
                                       0.0f, 1.0f);
            drive = throttle * engine_accel * (0.35f + 0.65f * headroom);
        } else if (throttle < 0.0f) {
            if (forward_speed > 1.0f) {
                drive = throttle * engine_accel * 1.6f;   /* braking */
            } else {
                float headroom = bx_clampf(1.0f + forward_speed / (0.4f * bx_maxf(max_speed, 1.0f)),
                                           0.0f, 1.0f);
                drive = throttle * engine_accel * 0.7f * headroom;
            }
        }
        if (boosting) drive += boost_accel;
        drive -= slope * 30.0f;                 /* gravity on a grade */
        forward_speed += drive * dt;

        /* Rolling resistance + aero drag (quadratic at speed). */
        float drag = 0.25f * forward_speed +
                     0.004f * forward_speed * bx_fabsf(forward_speed);
        forward_speed -= drag * dt * (throttle == 0.0f ? 1.6f : 0.6f);
        if (handbrake) forward_speed *= bx_damp_factor(1.2f, dt);
    }

    /* Lateral grip: kill sideways velocity exponentially.  Handbrake
     * (or very low grip parameter) lets it persist = drift.  Drift
     * state is the slip angle magnitude, exported for tire smoke /
     * score popups, and sustained drift charges boost. */
    float effective_grip = handbrake ? grip * 0.22f : grip;
    if (!grounded) effective_grip *= 0.05f;
    lateral_speed *= bx_damp_factor(effective_grip, dt);
    float slip = bx_fabsf(lateral_speed);
    float drift = state[C_DRIFT];
    drift += ((slip > 4.0f && grounded ? bx_minf(slip / 14.0f, 1.0f) : 0.0f) - drift) *
             (1.0f - bx_damp_factor(6.0f, dt));
    state[C_DRIFT] = drift;
    if (drift > 0.25f) {
        flags |= 4;
        boost += dt * 0.10f * drift;            /* drift charges boost */
    }
    state[C_BOOST] = bx_clampf(boost, 0.0f, 1.0f);
    if (state[C_PAD_COOLDOWN] > 0.0f) state[C_PAD_COOLDOWN] -= dt;

    /* Recompose world velocity and integrate position. */
    vel.x = forward.x * forward_speed + right.x * lateral_speed;
    vel.z = forward.z * forward_speed + right.z * lateral_speed;

    if (grounded && jump) {
        vel.y = 13.0f;                          /* arcade hop */
        grounded = false;
    }
    if (!grounded) {
        vel.y -= 42.0f * dt;                    /* car gravity */
        flags |= 8;
    }

    state[C_PX] += vel.x * dt;
    state[C_PY] += vel.y * dt;
    state[C_PZ] += vel.z * dt;

    /* Floor contact (flat plane + caller-supplied slope handled in
     * drive force; full terrain following is JS's job via floor_y
     * sampled from bx_terrain_height). */
    if (state[C_PY] <= floor_y) {
        state[C_PY] = floor_y;
        if (vel.y < -18.0f) {
            /* Hard landing: scrub speed, small bounce. */
            forward_speed *= 0.82f;
            vel.y = -vel.y * 0.18f;
            grounded = false;
        } else {
            vel.y = 0.0f;
            grounded = true;
        }
    } else if (state[C_PY] > floor_y + 0.05f) {
        grounded = false;
    }
    if (grounded) flags |= 1;

    state[C_VX] = vel.x; state[C_VY] = vel.y; state[C_VZ] = vel.z;
    state[C_GROUNDED] = grounded ? 1.0f : 0.0f;
    state[C_SPEED] = forward_speed;
    state[C_WHEEL_SPIN] += forward_speed * dt / 0.55f;  /* wheel radius */
    return flags;
}

/* Boost pad pickup: refill boost (respecting a cooldown so one pad
 * can't be farmed by sitting on it).  Returns 1 if collected. */
int32_t bx_car_boost_pad(float *state, float amount) {
    if (!state) return 0;
    if (state[C_PAD_COOLDOWN] > 0.0f) return 0;
    state[C_BOOST] = bx_clampf(state[C_BOOST] + amount, 0.0f, 1.0f);
    state[C_PAD_COOLDOWN] = 1.5f;
    return 1;
}

/* Reset a car to a spawn pose with zeroed dynamics. */
void bx_car_reset(float *state, float x, float y, float z, float heading) {
    if (!state) return;
    for (int i = 0; i < 16; i++) state[i] = 0.0f;
    state[C_PX] = x; state[C_PY] = y; state[C_PZ] = z;
    state[C_HEADING] = heading;
    state[C_GROUNDED] = 1.0f;
    state[C_BOOST] = 0.5f;                      /* start half full */
}

} /* extern "C" */
