/*
 * test_main.cpp -- native assertion harness for the Blox native engine.
 * Build (from native-src/):
 *   g++ -O2 -std=c++17 -Wall -Wextra -o /tmp/blox-test \
 *       test_main.cpp blox_physics.c blox_rng.c blox_path.cpp \
 *       blox_steering.cpp blox_particles.cpp blox_terrain.cpp \
 *       blox_ball.cpp -lm && /tmp/blox-test
 * (The .c files compile as C++ here for a one-command build; they are
 * also compiled as C in the wasm build.  -lm is only for this harness's
 * own fabs/sqrt checks -- the engine itself needs no libm.)
 * Exits non-zero and prints the failing check on any failure.
 */
#include "blox_physics.h"
#include <stdio.h>
#include <math.h>
#include <string.h>

extern "C" {
int32_t bx_rng_int_range(int32_t, int32_t);
int32_t bx_rng_chance(float);
void bx_rng_shuffle(int32_t *, int32_t);
int32_t bx_rng_weighted(const float *, int32_t);
void bx_rng_jump(void);
float bx_ridged2(float, float, int32_t, int32_t);
float bx_terrace(float, float, float);
float bx_island_height(float, float, int32_t, float, float, float, float);
int32_t bx_terrain_fill(float*,int32_t,int32_t,float,float,float,int32_t,float,float);
int32_t bx_particles_spray(float,float,float,float,float,float,int32_t,float,float,float,float,float,float,float);
int32_t bx_particles_ring(float,float,float,int32_t,float,float,float,float,float,float);
int32_t bx_particles_compact(void);
int32_t bx_particles_emit(float*,float,float,float,float,float,float,float,float,float,float,float,float,float);
int32_t bx_flock(float,float,float,float,float,float,const float*,int32_t,float,float,float,float,float,float,float,float*);
int32_t bx_follow_path(float,float,float,float,float,float,const float*,int32_t,int32_t*,float,float,float,float*);
int32_t bx_astar_multi(int32_t,int32_t,int32_t,int32_t,const int32_t*,int32_t,int32_t);
int32_t bx_grid_distances(int32_t,int32_t,int32_t,int32_t,float*);
int32_t bx_ball_collide(float*,float*,float);
int32_t bx_car_boost_pad(float*,float);
void bx_car_reset(float*,float,float,float,float);
}

static int g_checks = 0, g_failures = 0;
#define CHECK(cond, msg) do { \
    g_checks++; \
    if (!(cond)) { g_failures++; printf("FAIL %s:%d %s\n", __FILE__, __LINE__, msg); } \
} while (0)
#define CHECK_NEAR(a, b, tol, msg) CHECK(fabsf((a)-(b)) <= (tol), msg)

int main(void) {
    /* ---- version / scratch ---- */
    CHECK(bx_version() == 132, "version is 132");
    CHECK(strstr(bx_version_string_ptr(), "1.32") != NULL, "version string");
    CHECK(bx_scratch_ptr() != NULL && bx_scratch_len() == 4096, "scratch");

    /* ---- freestanding math vs libm ---- */
    for (float a = -20.0f; a < 20.0f; a += 0.37f) {
        CHECK_NEAR(bx_sinf(a), sinf(a), 2e-4f, "sin approx");
        CHECK_NEAR(bx_cosf(a), cosf(a), 2e-4f, "cos approx");
    }
    CHECK_NEAR(bx_expf(1.0f), 2.71828f, 1e-3f, "exp(1)");
    CHECK_NEAR(bx_expf(-3.0f), expf(-3.0f), 1e-4f, "exp(-3)");
    CHECK_NEAR(bx_floorf(-1.5f), -2.0f, 0.0f, "floor negative");
    CHECK_NEAR(bx_atan2f(1.0f, 1.0f), 0.785398f, 0.01f, "atan2 diag");
    CHECK_NEAR(bx_atan2f(0.0f, -1.0f), 3.14159f, 0.01f, "atan2 pi");

    /* ---- RNG: determinism, range, distribution sanity ---- */
    bx_rng_seed(12345, 6789);
    uint32_t first[8];
    for (int i = 0; i < 8; i++) first[i] = bx_rng_next();
    bx_rng_seed(12345, 6789);
    for (int i = 0; i < 8; i++) CHECK(bx_rng_next() == first[i], "rng deterministic");
    bx_rng_seed(999, 1);
    CHECK(bx_rng_next() != first[0], "rng seed matters");
    bx_rng_seed(42, 42);
    double mean = 0.0; int buckets[10] = {0};
    for (int i = 0; i < 100000; i++) {
        float f = bx_rng_float();
        CHECK(f >= 0.0f && f < 1.0f, "rng float range");
        mean += f; buckets[(int)(f * 10.0f)]++;
    }
    mean /= 100000.0;
    CHECK(mean > 0.49 && mean < 0.51, "rng float mean ~0.5");
    for (int i = 0; i < 10; i++)
        CHECK(buckets[i] > 9000 && buckets[i] < 11000, "rng buckets uniform");
    for (int i = 0; i < 10000; i++) {
        int32_t v = bx_rng_int(7);
        CHECK(v >= 0 && v < 7, "rng int range");
        int32_t r = bx_rng_int_range(5, 9);
        CHECK(r >= 5 && r <= 9, "rng int_range");
    }
    CHECK(bx_rng_int(1) == 0 && bx_rng_int(0) == 0, "rng int degenerate");
    CHECK(bx_rng_chance(0.0f) == 0 && bx_rng_chance(100.0f) == 1, "rng chance ends");
    {
        int32_t items[52]; for (int i = 0; i < 52; i++) items[i] = i;
        bx_rng_seed(7, 7); bx_rng_shuffle(items, 52);
        int seen[52] = {0};
        for (int i = 0; i < 52; i++) seen[items[i]]++;
        for (int i = 0; i < 52; i++) CHECK(seen[i] == 1, "shuffle is permutation");
        float w[3] = {0.0f, 1.0f, 0.0f};
        CHECK(bx_rng_weighted(w, 3) == 1, "weighted picks only nonzero");
        float wz[2] = {0.0f, 0.0f};
        CHECK(bx_rng_weighted(wz, 2) == -1, "weighted all zero");
    }
    {
        double gmean = 0.0, gvar = 0.0;
        bx_rng_seed(31337, 5);
        for (int i = 0; i < 20000; i++) { float g = bx_rng_gauss(); gmean += g; gvar += g * g; }
        gmean /= 20000.0; gvar = gvar / 20000.0 - gmean * gmean;
        CHECK(fabs(gmean) < 0.05 && gvar > 0.9 && gvar < 1.1, "gauss mean/var");
    }
    bx_rng_seed(1, 2); uint32_t before_jump = bx_rng_next();
    bx_rng_seed(1, 2); bx_rng_jump();
    CHECK(bx_rng_next() != before_jump, "rng jump changes stream");

    /* ---- point physics: fall, bounce, settle, friction ---- */
    {
        float out[8];
        /* Free fall 1s from y=100, g=50: y = 100 - 25 = 75 (semi-implicit ~). */
        float px=0, py=100, pz=0, vx=0, vy=0, vz=0;
        for (int i = 0; i < 60; i++) {
            bx_phys_step_ex(px,py,pz,vx,vy,vz,1.0f/60.0f,50.0f,0.0f,0.5f,2.0f,0.0f,out);
            px=out[0]; py=out[1]; pz=out[2]; vx=out[3]; vy=out[4]; vz=out[5];
        }
        CHECK_NEAR(py, 75.0f, 1.0f, "free fall distance");
        CHECK_NEAR(vy, -50.0f, 1.0f, "free fall velocity");
        /* Drop from 10 with restitution 0.5: bounces, then settles. */
        px=0; py=10; pz=0; vx=8; vy=0; vz=0;
        int bounces = 0; int32_t flags = 0;
        for (int i = 0; i < 60*6; i++) {
            flags = bx_phys_step_ex(px,py,pz,vx,vy,vz,1.0f/60.0f,50.0f,0.0f,0.5f,3.0f,0.0f,out);
            if (flags & 2) bounces++;
            px=out[0]; py=out[1]; pz=out[2]; vx=out[3]; vy=out[4]; vz=out[5];
            CHECK(py >= 0.0f, "never below floor");
        }
        CHECK(bounces >= 2, "ball bounces multiple times");
        CHECK((flags & 1) && py == 0.0f && vy == 0.0f, "settles on floor");
        CHECK(fabsf(vx) < 0.5f, "friction stops sliding");
        /* Null out-pointer writes to scratch. */
        bx_phys_step(1,2,3,0,0,0,0.016f,50.0f,0.0f,NULL);
        CHECK_NEAR(bx_scratch_ptr()[0], 1.0f, 1e-4f, "null out -> scratch");
    }

    /* ---- AABB overlap / resolve / ray ---- */
    {
        float out[7];
        CHECK(bx_aabb_overlap(0,0,0,2,2,2, 1,1,1,3,3,3, out) == 1, "aabb overlap yes");
        CHECK_NEAR(out[0], 1.0f, 1e-5f, "pen x");
        CHECK(bx_aabb_overlap(0,0,0,1,1,1, 2,0,0,3,1,1, out) == 0, "aabb overlap no");
        CHECK(out[0] < 0.0f, "separated pen negative");
        /* A sits mostly above B: resolution should push A up (+Y). */
        CHECK(bx_aabb_resolve(0,1.8f,0,2,3.8f,2, 0,0,0,2,2,2, out) == 1, "resolve hit");
        CHECK(out[4] == 1.0f && out[1] > 2.9f, "resolve pushes up");
        CHECK(bx_aabb_resolve(0,5,0,1,6,1, 0,0,0,2,2,2, out) == 0, "resolve separated");

        CHECK(bx_ray_aabb(0,0.5f,0.5f, 1,0,0, 2,0,0, 4,1,1, 100.0f, out) == 1, "ray hit");
        CHECK_NEAR(out[0], 2.0f, 1e-5f, "ray t");
        CHECK(out[4] == -1.0f, "ray normal -x");
        CHECK(bx_ray_aabb(0,5,0.5f, 1,0,0, 2,0,0, 4,1,1, 100.0f, out) == 0, "ray miss above");
        CHECK(bx_ray_aabb(0,0.5f,0.5f, -1,0,0, 2,0,0, 4,1,1, 100.0f, out) == 0, "ray away");
        CHECK(bx_ray_aabb(0,0.5f,0.5f, 1,0,0, 2,0,0, 4,1,1, 1.0f, out) == 0, "ray max_t");
        CHECK(bx_ray_aabb(3,0.5f,0.5f, 1,0,0, 2,0,0, 4,1,1, 100.0f, out) == 1 && out[0] == 0.0f,
              "ray origin inside");
        /* Diagonal ray into top face. */
        CHECK(bx_ray_aabb(0,4,0.5f, 1,-1,0, 2,0,0, 4,1,1, 100.0f, out) == 1, "ray diag hit");
    }

    /* ---- spatial hash ---- */
    {
        bx_hash_clear(8.0f);
        CHECK(bx_hash_insert(10, 0,0,0, 4,4,4) > 0, "hash insert small");
        CHECK(bx_hash_insert(11, 100,0,100, 104,4,104) > 0, "hash insert far");
        CHECK(bx_hash_insert(12, -500,0,-500, 500,10,500) == 1, "hash giant -> overflow");
        CHECK(bx_hash_insert(-1, 0,0,0, 1,1,1) == -1, "hash bad id");
        int32_t ids[64];
        int32_t n = bx_hash_query(-2,-2,-2, 6,6,6, ids, 64);
        bool has10 = false, has11 = false, has12 = false;
        for (int i = 0; i < n; i++) {
            if (ids[i] == 10) has10 = true;
            if (ids[i] == 11) has11 = true;
            if (ids[i] == 12) has12 = true;
        }
        CHECK(has10 && has12 && !has11, "hash query candidates");
        /* Dedupe: box spanning many cells reported once. */
        bx_hash_clear(4.0f);
        bx_hash_insert(5, 0,0,0, 15,15,15);
        n = bx_hash_query(0,0,0, 15,15,15, ids, 64);
        CHECK(n == 1 && ids[0] == 5, "hash query dedupes");
    }

    /* ---- character controller: land, walk, wall, step-up, jump ---- */
    {
        float *col = bx_colliders_ptr();
        /* Floor slab y in [-2,0], a wall at x in [10,12] height 6,
         * a 1-stud step at x in [4,6]. */
        float boxes[][6] = {
            {-50,-2,-50, 50,0,50},
            {10,0,-5, 12,6,5},
            {4,0,-5, 6,1,5},
        };
        memcpy(col, boxes, sizeof(boxes));
        float st[12] = {0, 5, 0, 0,0,0, 0.9f, 1.9f, 0.9f, 0,0,0};
        int32_t flags = 0;
        for (int i = 0; i < 120; i++)
            flags = bx_character_step(st, 3, 0, 0, 1.0f/60.0f, 50.0f, 22.0f, 12.0f, 1.2f, 0);
        CHECK(flags & 1, "character lands");
        CHECK_NEAR(st[1], 1.9f, 0.05f, "character rest height");
        /* Walk +X: should step up onto the 1-stud step, then be
         * stopped by the wall (center x <= 10 - 0.9). */
        float max_y = st[1];
        for (int i = 0; i < 60*4; i++) {
            bx_character_step(st, 3, 16, 0, 1.0f/60.0f, 50.0f, 22.0f, 12.0f, 1.2f, 0);
            if (st[1] > max_y) max_y = st[1];
        }
        CHECK(max_y > 2.7f, "character steps up 1-stud ledge");
        CHECK(st[0] <= 9.15f && st[0] > 8.0f, "character blocked by wall");
        /* Jump: rises, then lands again.  Coyote/buffer via press. */
        st[0] = 0; st[1] = 1.9f; st[3] = st[4] = st[5] = 0;
        bx_character_step(st, 3, 0, 0, 1.0f/60.0f, 50.0f, 22.0f, 12.0f, 1.2f, 0);
        flags = bx_character_step(st, 3, 0, 0, 1.0f/60.0f, 50.0f, 22.0f, 12.0f, 1.2f, 1);
        CHECK(flags & 16, "jump fires");
        float apex = st[1];
        for (int i = 0; i < 180; i++) {
            flags = bx_character_step(st, 3, 0, 0, 1.0f/60.0f, 50.0f, 22.0f, 12.0f, 1.2f, 0);
            if (st[1] > apex) apex = st[1];
        }
        CHECK(apex > 5.0f, "jump apex reasonable");
        CHECK((flags & 1) && fabsf(st[1] - 1.9f) < 0.05f, "lands after jump");
    }

    /* ---- A* ---- */
    {
        uint8_t *grid = bx_grid_ptr();
        int32_t *path = bx_path_ptr();
        /* Open 16x16 diagonal: optimal cost 15*sqrt2, 16 nodes. */
        memset(grid, 0, 16*16);
        int32_t len = bx_astar(16,16, 0,0, 15,15, 1, 0);
        CHECK(len == 16, "astar open diagonal length");
        CHECK_NEAR(bx_astar_cost(), 15.0f*1.41421356f, 0.01f, "astar diagonal cost");
        CHECK(path[0]==0 && path[1]==0 && path[(len-1)*2]==15 && path[(len-1)*2+1]==15,
              "astar endpoints");
        /* Manhattan (no diagonals): cost 30. */
        len = bx_astar(16,16, 0,0, 15,15, 0, 0);
        CHECK(len == 31, "astar manhattan length");
        CHECK_NEAR(bx_astar_cost(), 30.0f, 0.01f, "astar manhattan cost");
        /* Wall with one gap: path must go through the gap. */
        memset(grid, 0, 20*20);
        for (int y = 0; y < 20; y++) if (y != 10) grid[y*20+10] = 1;
        len = bx_astar(20,20, 0,0, 19,0, 1, 0);
        CHECK(len > 0, "astar through gap found");
        bool through_gap = false;
        for (int i = 0; i < len; i++)
            if (path[i*2] == 10 && path[i*2+1] == 10) through_gap = true;
        CHECK(through_gap, "astar routes through gap");
        /* No corner cutting: diagonal squeeze between two walls. */
        memset(grid, 0, 3*3);
        grid[0*3+1] = 1; grid[1*3+0] = 1;
        len = bx_astar(3,3, 0,0, 1,1, 1, 0);
        CHECK(len == -1, "astar no corner cutting (sealed)");
        /* Fully walled goal. */
        memset(grid, 0, 10*10);
        for (int y = 0; y < 10; y++) grid[y*10+5] = 1;
        CHECK(bx_astar(10,10, 0,0, 9,9, 1, 0) == -1, "astar unreachable");
        CHECK(bx_astar(10,10, -1,0, 9,9, 1, 0) == -2, "astar bad args");
        CHECK(bx_astar(10,10, 3,3, 3,3, 1, 0) == 1, "astar start==goal");
        /* Weighted cells: expensive middle row avoided. */
        memset(grid, 0, 10*3);
        for (int x = 1; x < 9; x++) grid[1*10+x] = 50;
        len = bx_astar(10,3, 0,1, 9,1, 0, 0);
        CHECK(len > 0 && bx_astar_cost() < 20.0f, "astar avoids high cost");
        /* Smoothing collapses an open-field path to 2 nodes. */
        memset(grid, 0, 32*32);
        len = bx_astar(32,32, 0,0, 31,20, 1, 1);
        CHECK(len == 2, "astar smoothed to straight line");
        CHECK(bx_grid_los(32,32, 0,0, 31,20) == 1, "los clear");
        grid[10*32+15] = 1;
        CHECK(bx_grid_los(32,32, 0,10, 31,10) == 0, "los blocked");
        /* Multi-goal picks the nearer reachable goal. */
        memset(grid, 0, 20*20);
        int32_t goals[4] = {18,18, 3,0};
        len = bx_astar_multi(20,20, 0,0, goals, 2, 1);
        CHECK(len > 0 && path[(len-1)*2] == 3, "astar multi nearest");
        /* Distance field. */
        float dist[100];
        memset(grid, 0, 10*10);
        int32_t reached = bx_grid_distances(10,10, 0,0, dist);
        CHECK(reached == 100, "distances reach all");
        CHECK_NEAR(dist[9*10+9], 18.0f, 0.01f, "distance manhattan");
    }

    /* ---- steering ---- */
    {
        float out[6]; float wander = 0.0f;
        bx_steer(0, 0,0,0, 0,0,0, 10,0,0, 0,0,0, 10,100, 5,0.016f, &wander, 0, out);
        CHECK(out[3] > 9.9f && out[0] > 9.9f, "seek desired +x at max speed");
        bx_steer(1, 0,0,0, 0,0,0, 10,0,0, 0,0,0, 10,100, 5,0.016f, &wander, 0, out);
        CHECK(out[3] < -9.9f, "flee desired -x");
        bx_steer(2, 0,0,0, 0,0,0, 2.5f,0,0, 0,0,0, 10,100, 5,0.016f, &wander, 0, out);
        CHECK_NEAR(out[3], 5.0f, 0.1f, "arrive ramps inside slow radius");
        int32_t fl = bx_steer(2, 0,0,0, 0,0,0, 0.1f,0,0, 0,0,0, 10,100, 5,0.016f, &wander, 0, out);
        CHECK(fl & 1, "arrive reports arrived");
        /* Wander keeps speed and changes heading over time. */
        bx_rng_seed(5,5);
        float px=0,pz=0,vx=5,vz=0; bool turned = false;
        for (int i = 0; i < 300; i++) {
            bx_steer(3, px,0,pz, vx,0,vz, 0,0,0, 0,0,0, 8,40, 2.5f,1.0f/60.0f, &wander, 0, out);
            vx += out[0]/60.0f; vz += out[2]/60.0f;
            px += vx/60.0f; pz += vz/60.0f;
            if (fabsf(vz) > 1.0f) turned = true;
        }
        CHECK(turned, "wander turns");
        /* Avoid: obstacle dead ahead produces lateral steer. */
        float *obs = bx_obstacles_ptr();
        obs[0]=5; obs[1]=0; obs[2]=0; obs[3]=2.0f;
        fl = bx_steer(4, 0,0,0, 8,0,0, 30,0,0, 0,0,0, 10,100, 5,0.016f, &wander, 1, out);
        CHECK((fl & 2) && fabsf(out[5]) > 0.5f, "avoid swerves laterally");
        /* Pursue leads a crossing target. */
        bx_steer(5, 0,0,0, 10,0,0, 20,0,0, 0,0,8, 12,100, 5,0.016f, &wander, 0, out);
        CHECK(out[5] > 0.5f, "pursue leads target (+z)");
        CHECK(bx_steer(99, 0,0,0, 0,0,0, 1,0,0, 0,0,0, 10,100, 5,0.016f, &wander, 0, out) == -1,
              "steer bad mode");
        /* Flock separation pushes away from a close neighbour. */
        float nb[6] = {1,0,0, 0,0,0};
        float fout[3];
        int32_t seen = bx_flock(0,0,0, 0,0,0, nb, 1, 10, 3, 10, 50,
                                1.0f, 0.0f, 0.0f, fout);
        CHECK(seen == 1 && fout[0] < 0.0f, "flock separation");
        /* Follow path advances and finishes. */
        float wp[9] = {5,0,0, 10,0,0, 15,0,0};
        int32_t idx = 0;
        px=0; vx=0;
        int done = 0;
        for (int i = 0; i < 60*10 && !done; i++) {
            done = bx_follow_path(px,0,0, vx,0,0, wp, 3, &idx, 1.5f, 10, 40, out);
            vx += out[0]/60.0f; px += vx/60.0f;
        }
        CHECK(done == 1 && px > 13.0f, "follow path completes");
    }

    /* ---- particles ---- */
    {
        bx_particles_init(1024, 30.0f, 0.4f, 0.0f, 0.45f);
        CHECK(bx_particles_count() == 0, "particles start empty");
        int32_t spawned = bx_particles_burst(0,5,0, 200, 12.0f, 1.0f, 0.5f, 1.0f, 4.0f, 1,0.5f,0);
        CHECK(spawned == 200 && bx_particles_count() == 200, "burst spawns");
        int32_t alive = bx_particles_step(1.0f/60.0f);
        CHECK(alive == 200, "particles alive after step");
        float p[13];
        bool found_alive = false;
        for (int i = 0; i < 1024 && !found_alive; i++)
            if (bx_particles_get(i, p)) { found_alive = true;
                CHECK(p[12] > 0.0f && p[12] <= 1.0f, "particle alpha");
                CHECK(p[9] >= 0.0f && p[9] <= 1.0f, "particle colour clamped"); }
        CHECK(found_alive, "particle get finds alive");
        for (int i = 0; i < 60*3; i++) alive = bx_particles_step(1.0f/60.0f);
        CHECK(alive == 0 && bx_particles_count() == 0, "particles die out");
        /* Floor: particles never go below floor_y while alive. */
        bx_particles_burst(0,1,0, 100, 5.0f, 5.0f, 0.5f, 1.0f, 0.0f, 0,1,0);
        float *pool = bx_particles_ptr();
        for (int s = 0; s < 120; s++) {
            bx_particles_step(1.0f/60.0f);
            for (int i = 0; i < 1024; i++)
                if (pool[i*12+6] > 0.0f) CHECK(pool[i*12+1] >= -1e-4f, "particle above floor");
        }
        /* Spray + ring + emit + compact. */
        bx_particles_clear();
        CHECK(bx_particles_spray(0,2,0, 0,1,0, 50, 10, 0.3f, 1, 0.4f, 1,1,0) == 50, "spray");
        CHECK(bx_particles_ring(0,0.5f,0, 40, 8, 1, 0.4f, 0,0,1) == 40, "ring");
        float emit_state[1] = {0.0f};
        int32_t emitted = 0;
        for (int i = 0; i < 60; i++)
            emitted += bx_particles_emit(emit_state, 1.0f/60.0f, 30.0f,
                                         0,3,0, 4,2,0.4f, 0.5f,2, 1,1,1);
        CHECK(emitted >= 28 && emitted <= 32, "emitter rate ~30/s over 1s");
        bx_particles_step(0.5f);
        int32_t dense = bx_particles_compact();
        CHECK(dense == bx_particles_count(), "compact count matches");
        for (int i = 0; i < dense; i++) CHECK(pool[i*12+6] > 0.0f, "compact dense prefix");
        /* Pool saturation steals instead of failing. */
        bx_particles_init(64, 30.0f, 0.0f, 0.0f, 0.5f);
        bx_particles_burst(0,5,0, 500, 10, 5, 1, 1, 0, 1,1,1);
        CHECK(bx_particles_count() == 64, "pool caps at capacity");
    }

    /* ---- terrain / noise ---- */
    {
        CHECK(bx_noise2(3.7f, 9.1f, 42) == bx_noise2(3.7f, 9.1f, 42), "noise deterministic");
        CHECK(bx_noise2(3.7f, 9.1f, 42) != bx_noise2(3.7f, 9.1f, 43), "noise seed matters");
        for (float x = -50; x < 50; x += 3.1f)
            for (float y = -50; y < 50; y += 2.7f) {
                float n = bx_noise2(x, y, 7);
                CHECK(n >= -1.0f && n <= 1.0f, "noise range");
                float f = bx_fbm2(x*0.1f, y*0.1f, 6, 2.0f, 0.5f, 7);
                CHECK(f >= -1.0f && f <= 1.0f, "fbm range");
                float r = bx_ridged2(x*0.1f, y*0.1f, 5, 7);
                CHECK(r >= 0.0f && r <= 1.0f, "ridged range");
            }
        /* Continuity: small step, small change (no hash pops). */
        float a = bx_fbm2(10.0f, 10.0f, 5, 2.0f, 0.5f, 3);
        float b = bx_fbm2(10.01f, 10.0f, 5, 2.0f, 0.5f, 3);
        CHECK(fabsf(a-b) < 0.05f, "fbm continuous");
        float h1 = bx_terrain_height(100, 200, 1234, 40.0f, 0.01f);
        CHECK(h1 == bx_terrain_height(100, 200, 1234, 40.0f, 0.01f), "terrain deterministic");
        float nrm[3];
        bx_terrain_normal(100, 200, 1234, 40.0f, 0.01f, 2.0f, nrm);
        float nl = sqrtf(nrm[0]*nrm[0] + nrm[1]*nrm[1] + nrm[2]*nrm[2]);
        CHECK_NEAR(nl, 1.0f, 1e-4f, "terrain normal unit");
        CHECK(nrm[1] > 0.0f, "terrain normal up");
        /* Island rim is below sea level, center usually above seabed. */
        float rim = bx_island_height(400, 0, 99, 40.0f, 0.01f, 400.0f, 1.0f);
        CHECK(rim < 0.0f, "island rim underwater");
        CHECK_NEAR(bx_terrace(7.3f, 2.0f, 0.0f), 6.0f, 1e-5f, "terrace hard step");
        float grid_h[16*16];
        CHECK(bx_terrain_fill(grid_h, 16, 16, 0, 0, 4.0f, 5, 40.0f, 0.01f) == 256, "terrain fill");
        CHECK_NEAR(grid_h[0], bx_terrain_height(0,0,5,40.0f,0.01f), 1e-5f, "fill matches height");
    }

    /* ---- ball ---- */
    {
        float ball[12] = {0,10,0, 0,0,0, 0,0,0, 1.0f, 1.0f, 0.0f};
        int32_t flags = 0;
        for (int i = 0; i < 60*8; i++) {
            flags = bx_ball_step(ball, 1.0f/60.0f, 50.0f, 0.7f, 0.6f,
                                 -30,0,-30, 30,40,30);
            CHECK(ball[1] >= 1.0f - 1e-3f, "ball above floor");
        }
        CHECK_NEAR(ball[1], 1.0f, 0.01f, "ball rests at radius height");
        CHECK(fabsf(ball[4]) < 0.5f, "ball settles vertically");
        (void)flags;
        /* Kick with backspin: hitting low (hit_y<0) while kicking +x
         * should produce spin about +z? r=(0,-1,0), dv=(10,5,0):
         * r x dv = (-1*0-0*5, 0*10-0*0, 0*5-(-1)*10) = (0,0,10) +z.
         * Rolling forward is -z spin, so +z is backspin. */
        float ball2[12] = {0,1,0, 0,0,0, 0,0,0, 1.0f, 1.0f, 0.0f};
        bx_ball_kick(ball2, 10, 5, 0, 0, -1, 0);
        CHECK(ball2[3] == 10.0f && ball2[8] > 1.0f, "kick adds backspin");
        /* Magnus: strong sidespin curves the flight in z. */
        float ball3[12] = {0,20,0, 30,0,0, 0,20,0, 1.0f, 1.0f, 0.0f};
        for (int i = 0; i < 60; i++)
            bx_ball_step(ball3, 1.0f/60.0f, 0.0f, 0.7f, 0.6f, -100,0,-100, 100,100,100);
        /* omega=(0,20,0), v=(30,0,0): omega x v = (0,0,-600) -> -z curve. */
        CHECK(ball3[2] < -0.5f, "magnus curves ball");
        /* Wall bounce reverses x velocity. */
        float ball4[12] = {28.5f,5,0, 20,0,0, 0,0,0, 1.0f, 1.0f, 0.0f};
        for (int i = 0; i < 30; i++)
            bx_ball_step(ball4, 1.0f/60.0f, 0.0f, 0.8f, 0.5f, -30,0,-30, 30,40,30);
        CHECK(ball4[3] < 0.0f && ball4[0] <= 29.0f, "ball bounces off wall");
        /* Ball-ball collision separates and exchanges velocity. */
        float ba[12] = {0,5,0, 10,0,0, 0,0,0, 1,1,0};
        float bb[12] = {1.8f,5,0, -10,0,0, 0,0,0, 1,1,0};
        CHECK(bx_ball_collide(ba, bb, 0.9f) == 1, "ball collide hit");
        CHECK(ba[3] < 0.0f && bb[3] > 0.0f, "ball collide exchanges velocity");
        CHECK(bb[0] - ba[0] >= 1.99f, "ball collide separates");
    }

    /* ---- car ---- */
    {
        float car[16]; bx_car_reset(car, 0, 0, 0, 0.0f);
        float input[6] = {1,0,0,0,0, 1.0f/60.0f};
        for (int i = 0; i < 60*5; i++)
            bx_car_step(car, input, 0.0f, 0.0f, 28.0f, 55.0f, 9.0f, 30.0f);
        CHECK(car[12] > 30.0f, "car accelerates");
        CHECK(car[0] > 50.0f, "car moves forward (+x at heading 0)");
        CHECK(fabsf(car[2]) < 1.0f, "car goes straight");
        /* Boost drains meter and raises speed beyond cruise. */
        float cruise = car[12];
        car[8] = 1.0f;
        input[3] = 1.0f;
        int32_t flags = 0;
        for (int i = 0; i < 60*2; i++)
            flags = bx_car_step(car, input, 0.0f, 0.0f, 28.0f, 55.0f, 9.0f, 30.0f);
        CHECK(flags & 2, "car boosting flag");
        CHECK(car[8] < 0.6f, "boost meter drains");
        CHECK(car[12] > cruise, "boost raises speed");
        /* Steering turns the car. */
        bx_car_reset(car, 0, 0, 0, 0.0f);
        input[3] = 0.0f; input[1] = 1.0f;
        for (int i = 0; i < 90; i++)   /* 1.5 s: turned, not yet wrapped past pi */
            bx_car_step(car, input, 0.0f, 0.0f, 28.0f, 55.0f, 9.0f, 30.0f);
        CHECK(car[6] > 0.5f && car[6] < 3.14f, "car heading turns left");
        /* Handbrake drift: lateral slip appears. */
        bx_car_reset(car, 0, 0, 0, 0.0f);
        input[1] = 0.0f;
        for (int i = 0; i < 60*3; i++)
            bx_car_step(car, input, 0.0f, 0.0f, 28.0f, 55.0f, 9.0f, 30.0f);
        input[1] = 1.0f; input[2] = 1.0f;
        float max_drift = 0.0f;
        for (int i = 0; i < 90; i++) {
            bx_car_step(car, input, 0.0f, 0.0f, 28.0f, 55.0f, 9.0f, 30.0f);
            if (car[11] > max_drift) max_drift = car[11];
        }
        CHECK(max_drift > 0.1f, "handbrake produces drift");
        /* Boost pad + cooldown. */
        bx_car_reset(car, 0, 0, 0, 0.0f);
        car[8] = 0.1f;
        CHECK(bx_car_boost_pad(car, 0.5f) == 1 && car[8] > 0.55f, "boost pad fills");
        CHECK(bx_car_boost_pad(car, 0.5f) == 0, "boost pad cooldown");
        /* Reverse. */
        bx_car_reset(car, 0, 0, 0, 0.0f);
        float rev[6] = {-1,0,0,0,0, 1.0f/60.0f};
        for (int i = 0; i < 120; i++)
            bx_car_step(car, rev, 0.0f, 0.0f, 28.0f, 55.0f, 9.0f, 30.0f);
        CHECK(car[12] < -5.0f && car[12] > -30.0f, "car reverses capped");
    }

    printf("%d checks, %d failures\n", g_checks, g_failures);
    if (g_failures == 0) printf("ALL TESTS PASSED\n");
    return g_failures ? 1 : 0;
}
