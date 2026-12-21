# Bloxnite: Top Secret — Render host

Original spy-season game (Chapter 2 Season 2-*inspired*, all assets/code
original — no Epic Games files) hosted as a free Render web service:
season page + lobby presence, matchmaking queue, room codes, state sync
and stats/leaderboard API. Zero npm dependencies, Node ≥ 20 stdlib only.

## Deploy on Render (free)

**Option A — Blueprint (easiest):**
1. Push this `render-host/` folder to a GitHub repo (its own repo, or a
   folder inside an existing one).
2. Render Dashboard → **New → Blueprint** → connect the repo.
   Render reads `render.yaml` and creates the free web service
   `bloxnite-top-secret`. If the folder is inside a bigger repo, open the
   service → **Settings → Root Directory** and set it to this folder's
   path (e.g. `render-host`), then redeploy.
3. Wait for **Live**, open `https://bloxnite-top-secret.onrender.com`
   (your exact URL is shown on the service page).

**Option B — manual web service:**
1. Render Dashboard → **New → Web Service** → connect the repo.
2. Settings: **Runtime** Node · **Plan** Free ·
   **Root Directory** = this folder (leave blank if it is the repo root) ·
   **Build Command** `npm install --ignore-scripts` ·
   **Start Command** `node server.js` ·
   **Health Check Path** `/health`.
3. Create Web Service → wait for Live → open the URL.

Do **not** set `PORT` — Render injects it. Optional env vars
(`QUEUE_FILL_MS`, `CORS_ORIGIN`) are in `.env.example`; set them under
the service's **Environment** tab.

Docker also works: New Web Service → Runtime **Docker** (uses `Dockerfile`).

## Free-tier limits (honest)

- The free service **sleeps after ~15 minutes** with no traffic; the next
  visit takes up to ~a minute to wake. 750 free instance-hours/month.
- Filesystem is ephemeral and this server keeps lobby/rooms/stats
  **in memory** — they reset on sleep/restart/redeploy. Locker/Battle Pass
  progress still saves in the player's browser (and Blox account in the
  Lumiblox launcher).
- One instance, shared CPU: fine for a lobby + API. Matches themselves
  run in each player's browser vs labelled BOTs — this is **not** a real
  dedicated game server, and there is no Epic build/backend involved.

## API

| Route | What |
|---|---|
| `GET /` | Season page |
| `GET /health` | Health check (Render pings this) |
| `GET /api/lobby` | Online players, queue, rooms |
| `GET /api/events` | SSE live lobby/match events |
| `POST /api/presence` `{name}` | Join lobby → `{id}` |
| `POST /api/presence/heartbeat` `{id}` | Stay online |
| `POST /api/presence/leave` `{id}` | Leave |
| `POST /api/queue/join` / `leave` `{id}` | Matchmaking queue; match auto-starts after `QUEUE_FILL_MS`, empty slots = labelled BOTs, room code pushed over SSE |
| `POST /api/rooms` `{id, private}` | Create room → 6-char code |
| `POST /api/rooms/:code/join` `{id}` | Join by code |
| `POST /api/rooms/:code/start` | Start match |
| `POST /api/rooms/:code/state` `{id,x,y,z,hp,alive,elims}` | State sync → room view |
| `POST /api/rooms/:code/feed` `{text}` | Kill-feed line |
| `POST /api/rooms/:code/finish` `{winner}` | Record result |
| `POST /api/stats/report` `{name,win,elims,xp,coins}` | Save result |
| `GET /api/leaderboard`, `GET /api/stats/:name` | Stats |

## Run locally

```sh
node server.js          # http://localhost:3000
npm test                # smoke test: boots server, hits every endpoint
```
