/*
 * blox_path.cpp -- A* grid pathfinding for Blox bots/NPCs.
 *
 * The grid lives in a fixed 256x256 byte buffer that JS fills directly
 * through a Uint8Array view (no copying per query).  Cell encoding:
 *   0      free, traversal cost 1
 *   1      blocked
 *   2..255 free, traversal cost = value (mud, shallow water, ...)
 *
 * Search details:
 *   - Binary-heap open list keyed by f = g + h, with lazy deletion
 *     (stale heap entries are skipped via a generation stamp instead
 *     of decrease-key surgery).
 *   - Octile heuristic when diagonals are allowed, Manhattan when
 *     not; both are admissible with unit minimum cell cost, so the
 *     returned path is optimal on the grid.
 *   - Diagonal moves may not cut corners: both orthogonal neighbours
 *     must be free, otherwise bots clip through wall corners.
 *   - Optional string-pulling smoothing: greedily replace runs of
 *     grid steps with straight line-of-sight segments (supercover
 *     Bresenham), which turns staircase paths into natural routes.
 *
 * All scratch (g-scores, came-from, stamps, heap) is static and sized
 * for the max grid, so a query performs zero allocation.
 */
#include "blox_physics.h"

namespace {

constexpr int kMaxDim = 256;
constexpr int kMaxCells = kMaxDim * kMaxDim;

uint8_t g_grid[kMaxCells];
int32_t g_path[kMaxCells * 2];       /* x,y pairs */
int32_t g_raw_path[kMaxCells * 2];   /* smoothing / multi-goal stash */
float g_gscore[kMaxCells];
int32_t g_came[kMaxCells];           /* predecessor cell index, -1 none */
uint32_t g_stamp[kMaxCells];         /* visitation generation */
uint8_t g_closed[kMaxCells];
uint32_t g_generation = 0;
float g_last_cost = 0.0f;

/* Binary heap of (fScore, cellIndex) in parallel arrays.  Capacity
 * is generous: lazy deletion can push a cell several times, but in
 * practice pushes stay well under 4x the cell count. */
constexpr int kHeapCap = kMaxCells * 4;
float g_heap_f[kHeapCap];
int32_t g_heap_cell[kHeapCap];
int g_heap_size = 0;

void heap_push(float f, int32_t cell) {
    if (g_heap_size >= kHeapCap) return;
    int i = g_heap_size++;
    g_heap_f[i] = f;
    g_heap_cell[i] = cell;
    while (i > 0) {
        int parent = (i - 1) >> 1;
        if (g_heap_f[parent] <= g_heap_f[i]) break;
        float tf = g_heap_f[parent]; g_heap_f[parent] = g_heap_f[i]; g_heap_f[i] = tf;
        int32_t tc = g_heap_cell[parent]; g_heap_cell[parent] = g_heap_cell[i]; g_heap_cell[i] = tc;
        i = parent;
    }
}

int32_t heap_pop(float *f_out) {
    if (g_heap_size == 0) return -1;
    int32_t top = g_heap_cell[0];
    *f_out = g_heap_f[0];
    g_heap_size--;
    if (g_heap_size > 0) {
        g_heap_f[0] = g_heap_f[g_heap_size];
        g_heap_cell[0] = g_heap_cell[g_heap_size];
        int i = 0;
        for (;;) {
            int left = i * 2 + 1, right = left + 1, smallest = i;
            if (left < g_heap_size && g_heap_f[left] < g_heap_f[smallest]) smallest = left;
            if (right < g_heap_size && g_heap_f[right] < g_heap_f[smallest]) smallest = right;
            if (smallest == i) break;
            float tf = g_heap_f[smallest]; g_heap_f[smallest] = g_heap_f[i]; g_heap_f[i] = tf;
            int32_t tc = g_heap_cell[smallest]; g_heap_cell[smallest] = g_heap_cell[i]; g_heap_cell[i] = tc;
            i = smallest;
        }
    }
    return top;
}

inline bool cell_blocked(int32_t idx) { return g_grid[idx] == 1; }
inline float cell_cost(int32_t idx) {
    uint8_t v = g_grid[idx];
    return v == 0 ? 1.0f : (float)v;
}

/* Octile distance: exact cost of an unobstructed diagonal walk. */
inline float heuristic(int32_t x, int32_t y, int32_t gx, int32_t gy, bool diagonal) {
    float dx = (float)(x > gx ? x - gx : gx - x);
    float dy = (float)(y > gy ? y - gy : gy - y);
    if (!diagonal) return dx + dy;
    float mn = dx < dy ? dx : dy;
    float mx = dx < dy ? dy : dx;
    return mx + (1.41421356f - 1.0f) * mn;
}

/* Supercover line walk: visits every cell the segment between cell
 * centers passes through (Amanatides & Woo voxel traversal in 2D).
 * Used for smoothing so a shortcut is only taken when the whole
 * straight line is genuinely clear, not just its endpoints. */
bool line_clear(int32_t width, int32_t height,
                int32_t x0, int32_t y0, int32_t x1, int32_t y1) {
    if (x0 < 0 || y0 < 0 || x1 < 0 || y1 < 0 ||
        x0 >= width || y0 >= height || x1 >= width || y1 >= height)
        return false;
    int32_t dx = x1 - x0, dy = y1 - y0;
    int32_t step_x = dx > 0 ? 1 : -1;
    int32_t step_y = dy > 0 ? 1 : -1;
    float adx = (float)(dx > 0 ? dx : -dx);
    float ady = (float)(dy > 0 ? dy : -dy);
    /* Distance (in t, 0..1 along segment) to first grid boundary and
     * between successive boundaries, per axis. */
    float t_delta_x = adx > 0.0f ? 1.0f / adx : 1.0e30f;
    float t_delta_y = ady > 0.0f ? 1.0f / ady : 1.0e30f;
    float t_max_x = 0.5f * t_delta_x;
    float t_max_y = 0.5f * t_delta_y;
    int32_t x = x0, y = y0;
    /* Guard bound: a supercover walk visits at most |dx|+|dy|+1 cells. */
    int32_t guard = (dx > 0 ? dx : -dx) + (dy > 0 ? dy : -dy) + 2;
    while (guard-- > 0) {
        if (cell_blocked(y * width + x)) return false;
        if (x == x1 && y == y1) return true;
        if (t_max_x < t_max_y) {
            x += step_x;
            t_max_x += t_delta_x;
        } else if (t_max_y < t_max_x) {
            y += step_y;
            t_max_y += t_delta_y;
        } else {
            /* Exact corner crossing: both side cells are grazed, so
             * require them free too (no corner cutting in shortcuts). */
            if (cell_blocked(y * width + (x + step_x))) return false;
            if (cell_blocked((y + step_y) * width + x)) return false;
            x += step_x;
            y += step_y;
            t_max_x += t_delta_x;
            t_max_y += t_delta_y;
        }
        if (x < 0 || y < 0 || x >= width || y >= height) return false;
    }
    return x == x1 && y == y1;
}

/* String-pulling: from the current anchor, jump to the farthest
 * later path node still visible, repeat.  O(n^2) worst case on raw
 * node count, but n is at most a few hundred for game maps and each
 * visibility test is a short grid walk; the result is the familiar
 * "few long straight segments" NPC route.  Compacts in place. */
int32_t smooth_path(int32_t width, int32_t height, int32_t count) {
    if (count <= 2) return count;
    /* Stash the raw path, then compact the smoothed one into
     * g_path.  A dedicated buffer is required: a maze path can
     * visit most cells, so count*2 can exceed the came-from array. */
    for (int32_t i = 0; i < count * 2; i++) g_raw_path[i] = g_path[i];
    int32_t out = 0;
    int32_t anchor = 0;
    g_path[out * 2] = g_raw_path[0];
    g_path[out * 2 + 1] = g_raw_path[1];
    out++;
    while (anchor < count - 1) {
        int32_t ax = g_raw_path[anchor * 2], ay = g_raw_path[anchor * 2 + 1];
        int32_t farthest = anchor + 1;
        for (int32_t j = count - 1; j > anchor + 1; j--) {
            if (line_clear(width, height, ax, ay,
                           g_raw_path[j * 2], g_raw_path[j * 2 + 1])) {
                farthest = j;
                break;
            }
        }
        g_path[out * 2] = g_raw_path[farthest * 2];
        g_path[out * 2 + 1] = g_raw_path[farthest * 2 + 1];
        out++;
        anchor = farthest;
    }
    return out;
}

} /* namespace */

extern "C" {

uint8_t *bx_grid_ptr(void) { return g_grid; }
int32_t *bx_path_ptr(void) { return g_path; }
int32_t bx_grid_max(void) { return kMaxDim; }
float bx_astar_cost(void) { return g_last_cost; }

int32_t bx_grid_los(int32_t width, int32_t height,
                    int32_t x0, int32_t y0, int32_t x1, int32_t y1) {
    if (width <= 0 || height <= 0 || width > kMaxDim || height > kMaxDim)
        return 0;
    return line_clear(width, height, x0, y0, x1, y1) ? 1 : 0;
}

int32_t bx_astar(int32_t width, int32_t height,
                 int32_t sx, int32_t sy, int32_t gx, int32_t gy,
                 int32_t allow_diagonal, int32_t smooth) {
    g_last_cost = 0.0f;
    if (width <= 0 || height <= 0 || width > kMaxDim || height > kMaxDim)
        return -2;
    if (sx < 0 || sy < 0 || gx < 0 || gy < 0 ||
        sx >= width || sy >= height || gx >= width || gy >= height)
        return -2;

    const int32_t start = sy * width + sx;
    const int32_t goal = gy * width + gx;
    if (cell_blocked(start) || cell_blocked(goal)) return -1;

    if (start == goal) {
        g_path[0] = sx; g_path[1] = sy;
        return 1;
    }

    /* Generation stamps avoid clearing 65k-entry arrays per query;
     * only cells actually touched carry the current generation. */
    if (++g_generation == 0xFFFFFFFFu) {
        for (int i = 0; i < kMaxCells; i++) g_stamp[i] = 0;
        g_generation = 1;
    }
    g_heap_size = 0;

    g_stamp[start] = g_generation;
    g_closed[start] = 0;
    g_gscore[start] = 0.0f;
    g_came[start] = -1;
    heap_push(heuristic(sx, sy, gx, gy, allow_diagonal != 0), start);

    static const int32_t kDirX[8] = {1, -1, 0, 0, 1, 1, -1, -1};
    static const int32_t kDirY[8] = {0, 0, 1, -1, 1, -1, 1, -1};
    const int dir_count = allow_diagonal ? 8 : 4;
    bool found = false;

    while (g_heap_size > 0) {
        float f = 0.0f;
        int32_t cur = heap_pop(&f);
        if (cur < 0) break;
        if (g_closed[cur]) continue;      /* stale lazy-deletion entry */
        /* A stale entry also has f greater than the cell's current
         * best f; the closed check plus g comparison below covers
         * the practical cases, and re-expanding is harmless. */
        g_closed[cur] = 1;
        if (cur == goal) { found = true; break; }

        const int32_t cx = cur % width;
        const int32_t cy = cur / width;
        const float cur_g = g_gscore[cur];

        for (int d = 0; d < dir_count; d++) {
            int32_t nx = cx + kDirX[d];
            int32_t ny = cy + kDirY[d];
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            int32_t nidx = ny * width + nx;
            if (cell_blocked(nidx)) continue;

            bool diagonal = d >= 4;
            if (diagonal) {
                /* No corner cutting through wall corners. */
                if (cell_blocked(cy * width + nx)) continue;
                if (cell_blocked(ny * width + cx)) continue;
            }
            float step = (diagonal ? 1.41421356f : 1.0f) * cell_cost(nidx);
            float tentative = cur_g + step;

            if (g_stamp[nidx] != g_generation) {
                g_stamp[nidx] = g_generation;
                g_closed[nidx] = 0;
                g_gscore[nidx] = 1.0e30f;
                g_came[nidx] = -1;
            }
            if (tentative < g_gscore[nidx] - 1.0e-6f) {
                g_gscore[nidx] = tentative;
                g_came[nidx] = cur;
                g_closed[nidx] = 0;       /* reopen if improved */
                float h = heuristic(nx, ny, gx, gy, allow_diagonal != 0);
                heap_push(tentative + h, nidx);
            }
        }
    }

    if (!found) return -1;
    g_last_cost = g_gscore[goal];

    /* Reconstruct goal->start via came-from, then reverse in place. */
    int32_t count = 0;
    int32_t cur = goal;
    while (cur != -1 && count < kMaxCells) {
        g_path[count * 2] = cur % width;
        g_path[count * 2 + 1] = cur / width;
        count++;
        cur = g_came[cur];
    }
    for (int32_t i = 0, j = count - 1; i < j; i++, j--) {
        int32_t tx = g_path[i * 2], ty = g_path[i * 2 + 1];
        g_path[i * 2] = g_path[j * 2]; g_path[i * 2 + 1] = g_path[j * 2 + 1];
        g_path[j * 2] = tx; g_path[j * 2 + 1] = ty;
    }

    if (smooth && count > 2) count = smooth_path(width, height, count);
    return count;
}

/*
 * Multi-goal variant used by "run to nearest pickup" bots: A* toward
 * a set of goal cells stored as int32 x,y pairs at `goals`.  The
 * heuristic is the min octile distance to any goal (still admissible).
 * Returns path length like bx_astar; bx_astar_cost() holds the cost,
 * and the final path node identifies which goal was reached.
 */
int32_t bx_astar_multi(int32_t width, int32_t height,
                       int32_t sx, int32_t sy,
                       const int32_t *goals, int32_t goal_count,
                       int32_t allow_diagonal) {
    if (!goals || goal_count <= 0) return -2;
    /* Simple approach with identical semantics: try each goal and
     * keep the cheapest complete path.  Goal counts are small
     * (pickups on a map), and each run reuses the same buffers; the
     * winning path is copied aside between runs.  A true multi-goal
     * search would be faster asymptotically but this stays obviously
     * correct with weighted cells, where nearest-by-heuristic is not
     * necessarily cheapest-by-cost. */
    int32_t *best_path = g_raw_path;   /* file-scope stash, no init guard */
    int32_t best_len = -1;
    float best_cost = 1.0e30f;
    for (int32_t i = 0; i < goal_count; i++) {
        int32_t len = bx_astar(width, height, sx, sy,
                               goals[i * 2], goals[i * 2 + 1],
                               allow_diagonal, 0);
        if (len > 0 && g_last_cost < best_cost) {
            best_cost = g_last_cost;
            best_len = len;
            for (int32_t j = 0; j < len * 2; j++) best_path[j] = g_path[j];
        }
    }
    if (best_len < 0) return -1;
    for (int32_t j = 0; j < best_len * 2; j++) g_path[j] = best_path[j];
    g_last_cost = best_cost;
    return best_len;
}

/* Flood-fill reachability / distance field (Dijkstra from a source).
 * Writes per-cell distance into `out_dist` (width*height floats,
 * -1 = unreachable).  Bots use this for "how far is every tile from
 * the player" heat maps and for fleeing toward high-distance cells. */
int32_t bx_grid_distances(int32_t width, int32_t height,
                          int32_t sx, int32_t sy, float *out_dist) {
    if (!out_dist || width <= 0 || height <= 0 ||
        width > kMaxDim || height > kMaxDim) return -2;
    if (sx < 0 || sy < 0 || sx >= width || sy >= height) return -2;
    const int32_t cells = width * height;
    for (int32_t i = 0; i < cells; i++) out_dist[i] = -1.0f;
    if (cell_blocked(sy * width + sx)) return 0;

    if (++g_generation == 0xFFFFFFFFu) {
        for (int i = 0; i < kMaxCells; i++) g_stamp[i] = 0;
        g_generation = 1;
    }
    g_heap_size = 0;
    int32_t start = sy * width + sx;
    g_stamp[start] = g_generation;
    g_closed[start] = 0;
    g_gscore[start] = 0.0f;
    heap_push(0.0f, start);
    int32_t reached = 0;

    static const int32_t kDirX[4] = {1, -1, 0, 0};
    static const int32_t kDirY[4] = {0, 0, 1, -1};
    while (g_heap_size > 0) {
        float f = 0.0f;
        int32_t cur = heap_pop(&f);
        if (cur < 0 || g_closed[cur]) continue;
        g_closed[cur] = 1;
        out_dist[cur] = g_gscore[cur];
        reached++;
        int32_t cx = cur % width, cy = cur / width;
        for (int d = 0; d < 4; d++) {
            int32_t nx = cx + kDirX[d], ny = cy + kDirY[d];
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
            int32_t nidx = ny * width + nx;
            if (cell_blocked(nidx)) continue;
            if (g_stamp[nidx] != g_generation) {
                g_stamp[nidx] = g_generation;
                g_closed[nidx] = 0;
                g_gscore[nidx] = 1.0e30f;
            }
            float tentative = g_gscore[cur] + cell_cost(nidx);
            if (tentative < g_gscore[nidx]) {
                g_gscore[nidx] = tentative;
                heap_push(tentative, nidx);
            }
        }
    }
    return reached;
}

} /* extern "C" */
