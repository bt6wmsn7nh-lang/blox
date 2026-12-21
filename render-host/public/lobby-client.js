'use strict';
/* Render lobby client: presence + queue + room codes over the host API.
   The match itself runs in the pack vs labelled BOTs; this syncs who is
   online, queue/match codes and results. Fails silently on static hosting. */
(function () {
  var el = document.getElementById('presence');
  var name = localStorage.getItem('bloxnite.name') ||
    ('Agent' + Math.floor(1000 + Math.random() * 9000));
  localStorage.setItem('bloxnite.name', name);
  var me = null;
  function show(lobby) {
    if (!el || !lobby) return;
    el.textContent = 'Online: ' + lobby.online + ' · In queue: ' + lobby.queued +
      ' · Rooms: ' + lobby.rooms + ' · You: ' + name +
      ' — matches fill with labelled BOTs.';
  }
  function post(path, body) {
    return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); });
  }
  window.BloxniteHost = {
    joinQueue: function () { return me && post('/api/queue/join', { id: me }); },
    createRoom: function (priv) { return me && post('/api/rooms', { id: me, private: !!priv }); },
    joinRoom: function (code) { return me && post('/api/rooms/' + encodeURIComponent(code) + '/join', { id: me }); },
    report: function (r) { r = r || {}; r.name = name; return post('/api/stats/report', r); },
    get id() { return me; }, get name() { return name; }
  };
  post('/api/presence', { name: name }).then(function (r) {
    me = r.id; show(r.lobby);
    setInterval(function () {
      post('/api/presence/heartbeat', { id: me }).then(function (h) { show(h.lobby); }).catch(function () {});
    }, 20000);
    try {
      var es = new EventSource('/api/events');
      es.addEventListener('lobby', function (e) { show(JSON.parse(e.data)); });
      es.addEventListener('match', function (e) {
        var m = JSON.parse(e.data);
        if (el) el.textContent = 'Match ready! Room ' + m.code + ' — ' +
          m.players.length + ' player(s) + ' + m.bots + ' labelled BOTs.';
      });
    } catch (e) {}
  }).catch(function () { /* static hosting: local lobby message stays */ });
  window.addEventListener('beforeunload', function () {
    if (me && navigator.sendBeacon)
      navigator.sendBeacon('/api/presence/leave', JSON.stringify({ id: me }));
  });
})();
