'use strict';
/* Bloxnite: Top Secret — Render host (original game, zero dependencies).
   Serves the season page + lobby presence / queue / room-code / stats API.
   State is in-memory: Render free tier sleeps and restarts, so lobby/stats
   reset on restart. No Epic assets, no real dedicated game servers —
   matches run client-side vs labelled BOTs; this server syncs lobby,
   queue, room state and results between real players who join. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC = path.join(__dirname, 'public');
const QUEUE_FILL_MS = +(process.env.QUEUE_FILL_MS || 8000);
const MAX_PLAYERS = 50;
const VERSION = '1.0.0';
const startedAt = Date.now();

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

/* ---------------- state ---------------- */
const players = new Map();   // id -> {id,name,seen,room,queue}
const queue = [];            // player ids waiting
let queueTimer = null;
const rooms = new Map();     // code -> room
const stats = new Map();     // name -> {name,matches,wins,elims,xp,coins}
const sseClients = new Set();
let matchesPlayed = 0;

const now = () => Date.now();
const id = () => crypto.randomBytes(9).toString('hex');
const roomCode = () => Array.from({ length: 6 }, () =>
  'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[crypto.randomInt(31)]).join('');
const cleanName = n => String(n || 'Agent').replace(/[^\w \-]/g, '').trim().slice(0, 24) || 'Agent';
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;

function lobbyView() {
  return { online: players.size,
    players: [...players.values()].map(p => ({ name: p.name, inQueue: queue.includes(p.id), room: p.room || null })),
    queued: queue.length, rooms: rooms.size, matchesPlayed,
    botsPerMatch: 'labelled BOTs fill empty slots' };
}
function broadcast(type, data) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) { try { res.write(msg); } catch (e) { sseClients.delete(res); } }
}
const broadcastLobby = () => broadcast('lobby', lobbyView());

function makeRoom(hostId, isPrivate) {
  let code; do { code = roomCode(); } while (rooms.has(code));
  const room = { code, private: !!isPrivate, created: now(), state: 'lobby',
    members: [], feed: [], results: null };
  rooms.set(code, room);
  if (hostId) joinRoom(room, hostId);
  return room;
}
function joinRoom(room, pid) {
  const p = players.get(pid); if (!p) return false;
  if (!room.members.find(m => m.id === pid))
    room.members.push({ id: pid, name: p.name, x: 0, y: 0, z: 0, hp: 100, alive: true, elims: 0, seen: now() });
  p.room = room.code;
  return true;
}
function roomView(room) {
  return { code: room.code, private: room.private, state: room.state,
    players: room.members.map(m => ({ name: m.name, x: m.x, y: m.y, z: m.z, hp: m.hp, alive: m.alive, elims: m.elims })),
    bots: Math.max(0, MAX_PLAYERS - room.members.length),
    feed: room.feed.slice(-20), results: room.results };
}
function startQueuedMatch() {
  queueTimer = null;
  const ids = queue.splice(0, MAX_PLAYERS).filter(pid => players.has(pid));
  if (!ids.length) return;
  const room = makeRoom(null, false);
  ids.forEach(pid => joinRoom(room, pid));
  room.state = 'playing'; matchesPlayed++;
  broadcast('match', { code: room.code, players: room.members.map(m => m.name),
    bots: Math.max(0, MAX_PLAYERS - room.members.length) });
  broadcastLobby();
}
function scheduleQueue() {
  if (queue.length && !queueTimer) queueTimer = setTimeout(startQueuedMatch, QUEUE_FILL_MS);
  if (!queue.length && queueTimer) { clearTimeout(queueTimer); queueTimer = null; }
}

/* prune stale presence/rooms */
setInterval(() => {
  const t = now(); let changed = false;
  for (const [pid, p] of players) if (t - p.seen > 45000) {
    players.delete(pid);
    const qi = queue.indexOf(pid); if (qi >= 0) queue.splice(qi, 1);
    changed = true;
  }
  for (const [code, room] of rooms)
    if (t - room.created > 2 * 3600e3 || (!room.members.length && t - room.created > 10 * 60e3)) rooms.delete(code);
  scheduleQueue();
  if (changed) broadcastLobby();
}, 15000).unref();

/* ---------------- http helpers ---------------- */
function send(res, code, body, type = 'application/json') {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': buf.length,
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
  res.end(buf);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 65536) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch (e) { resolve({}); } });
    req.on('error', reject);
  });
}
const hits = new Map();
function rateLimited(req) {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '?';
  const t = now(); const h = (hits.get(ip) || []).filter(x => t - x < 60000);
  h.push(t); hits.set(ip, h);
  return h.length > 240;
}

/* ---------------- routes ---------------- */
async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api',...]
  const body = req.method === 'POST' ? await readBody(req).catch(() => ({})) : {};
  const me = () => players.get(body.id || url.searchParams.get('id') || '');

  if (url.pathname === '/api/version') return send(res, 200, { game: 'Bloxnite: Top Secret', version: VERSION, season: 'Chapter 2 Season 2 (inspired, original assets)' });
  if (url.pathname === '/api/lobby') return send(res, 200, lobbyView());

  if (url.pathname === '/api/events') { // SSE live lobby
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: lobby\ndata: ${JSON.stringify(lobbyView())}\n\n`);
    sseClients.add(res);
    const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 25000);
    req.on('close', () => { clearInterval(ping); sseClients.delete(res); });
    return;
  }

  if (url.pathname === '/api/presence' && req.method === 'POST') {
    const pid = id();
    players.set(pid, { id: pid, name: cleanName(body.name), seen: now(), room: null });
    broadcastLobby();
    return send(res, 200, { id: pid, name: players.get(pid).name, lobby: lobbyView() });
  }
  if (url.pathname === '/api/presence/heartbeat' && req.method === 'POST') {
    const p = me(); if (!p) return send(res, 404, { error: 'unknown player, rejoin presence' });
    p.seen = now(); if (body.name) p.name = cleanName(body.name);
    return send(res, 200, { ok: true, lobby: lobbyView() });
  }
  if (url.pathname === '/api/presence/leave' && req.method === 'POST') {
    const p = me();
    if (p) { players.delete(p.id); const qi = queue.indexOf(p.id); if (qi >= 0) queue.splice(qi, 1); scheduleQueue(); broadcastLobby(); }
    return send(res, 200, { ok: true });
  }

  if (url.pathname === '/api/queue' && req.method === 'GET')
    return send(res, 200, { queued: queue.length, fillMs: QUEUE_FILL_MS, maxPlayers: MAX_PLAYERS });
  if (url.pathname === '/api/queue/join' && req.method === 'POST') {
    const p = me(); if (!p) return send(res, 404, { error: 'join presence first' });
    p.seen = now();
    if (!queue.includes(p.id)) queue.push(p.id);
    scheduleQueue(); broadcastLobby();
    return send(res, 200, { ok: true, position: queue.indexOf(p.id) + 1, queued: queue.length,
      note: 'Match starts when the queue timer fills; empty slots are labelled BOTs.' });
  }
  if (url.pathname === '/api/queue/leave' && req.method === 'POST') {
    const p = me(); const qi = p ? queue.indexOf(p.id) : -1;
    if (qi >= 0) queue.splice(qi, 1);
    scheduleQueue(); broadcastLobby();
    return send(res, 200, { ok: true, queued: queue.length });
  }

  if (url.pathname === '/api/rooms' && req.method === 'POST') {
    const p = me(); if (!p) return send(res, 404, { error: 'join presence first' });
    const room = makeRoom(p.id, body.private);
    broadcastLobby();
    return send(res, 200, roomView(room));
  }
  if (parts[1] === 'rooms' && parts[2]) {
    const room = rooms.get(parts[2].toUpperCase());
    if (!room) return send(res, 404, { error: 'room not found (codes expire; server restarts clear rooms)' });
    const action = parts[3] || '';
    if (!action && req.method === 'GET') return send(res, 200, roomView(room));
    if (action === 'join' && req.method === 'POST') {
      const p = me(); if (!p) return send(res, 404, { error: 'join presence first' });
      if (room.members.length >= MAX_PLAYERS) return send(res, 409, { error: 'room full' });
      joinRoom(room, p.id); broadcast('room', roomView(room)); broadcastLobby();
      return send(res, 200, roomView(room));
    }
    if (action === 'start' && req.method === 'POST') {
      room.state = 'playing'; matchesPlayed++;
      broadcast('match', { code: room.code, players: room.members.map(m => m.name) });
      return send(res, 200, roomView(room));
    }
    if (action === 'state' && req.method === 'POST') { // client state sync
      const m = room.members.find(x => x.id === body.id);
      if (!m) return send(res, 403, { error: 'not in room' });
      m.x = num(body.x); m.y = num(body.y); m.z = num(body.z);
      m.hp = Math.max(0, Math.min(200, num(body.hp, 100)));
      m.alive = body.alive !== false; m.elims = Math.max(0, num(body.elims)); m.seen = now();
      const p = players.get(body.id); if (p) p.seen = now();
      return send(res, 200, roomView(room));
    }
    if (action === 'feed' && req.method === 'POST') {
      room.feed.push({ text: String(body.text || '').slice(0, 140), at: now() });
      broadcast('room', roomView(room));
      return send(res, 200, { ok: true, feed: roomView(room).feed });
    }
    if (action === 'finish' && req.method === 'POST') {
      room.state = 'finished';
      room.results = { winner: cleanName(body.winner), at: now() };
      broadcast('room', roomView(room));
      return send(res, 200, roomView(room));
    }
  }

  if (url.pathname === '/api/stats/report' && req.method === 'POST') {
    const name = cleanName(body.name);
    const s = stats.get(name) || { name, matches: 0, wins: 0, elims: 0, xp: 0, coins: 0 };
    s.matches++; s.wins += body.win ? 1 : 0;
    s.elims += Math.max(0, num(body.elims)); s.xp += Math.max(0, num(body.xp));
    s.coins += Math.max(0, num(body.coins));
    stats.set(name, s);
    return send(res, 200, s);
  }
  if (url.pathname === '/api/leaderboard')
    return send(res, 200, { leaders: [...stats.values()].sort((a, b) => b.wins - a.wins || b.elims - a.elims).slice(0, 25),
      note: 'In-memory on free Render; resets when the service restarts/sleeps.' });
  if (parts[1] === 'stats' && parts[2])
    return send(res, 200, stats.get(cleanName(decodeURIComponent(parts[2]))) ||
      { name: cleanName(decodeURIComponent(parts[2])), matches: 0, wins: 0, elims: 0, xp: 0, coins: 0 });

  return send(res, 404, { error: 'not found' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '/bloxnite-ch2s2.html') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: 'forbidden' });
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    const type = MIME[path.extname(file)] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': rel === '/index.html' ? 'no-cache' : 'public, max-age=3600' };
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && /text|javascript|json|svg/.test(type)) {
      zlib.gzip(data, (e, gz) => {
        if (e) { res.writeHead(200, headers); return res.end(data); }
        res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': gz.length });
        res.end(gz);
      });
    } else { headers['Content-Length'] = data.length; res.writeHead(200, headers); res.end(data); }
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (process.env.CORS_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  }
  if (url.pathname === '/health')
    return send(res, 200, { ok: true, game: 'Bloxnite: Top Secret', version: VERSION,
      uptimeSec: Math.floor((now() - startedAt) / 1000), online: players.size, rooms: rooms.size });
  if (url.pathname.startsWith('/api/')) {
    if (rateLimited(req)) return send(res, 429, { error: 'slow down' });
    return api(req, res, url).catch(e => send(res, 500, { error: String(e && e.message || e) }));
  }
  serveStatic(req, res, url);
});

if (require.main === module)
  server.listen(PORT, HOST, () => console.log(`Bloxnite Top Secret host on http://${HOST}:${PORT}`));
module.exports = server;
