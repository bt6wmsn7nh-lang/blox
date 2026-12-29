/* Blox V1.48 - Deadbound and Turbo helper.
   Additive helper on the Games page and on the Deadbound Rails /
   Turbo Rocket Cars game pages. Nothing here touches Coins,
   prices, profile saving, Studio, or the games themselves: the
   Find buttons only type into the existing Games search box, so
   the app's own search handler does the filtering.

   Real DOM anchors (src-private index.html + js/blox-core.js):
   - Games page: #view-games with a .section-head, then the search
     box #gamesFilter62. The app listens for "input" on that box
     and re-renders the grid (renderGames62, debounced), so setting
     its value and dispatching an input event is the same as
     typing the title by hand.
   - Game page: #view-game with .detail-head and #detailTitle.
     The helper only shows there while the title is exactly
     "Deadbound Rails" or "Turbo Rocket Cars", and removes itself
     when the title is any other game.
   - Control tips are the games' own control lines (see
     games/deadbound-rails.js and games/turbo-rocket-cars.js),
     plus the double-tap W sprint from V1.46.

   The invite is plain text to send a friend. It does not promise
   a hosted server; it tells the friend how to find the game and
   to use a lobby code if one was sent. */
(function () {
  'use strict';
  if (window.__bloxGames148) return;
  window.__bloxGames148 = 1;

  var GAMES = ['Deadbound Rails', 'Turbo Rocket Cars'];
  var TIPS = {
    'Deadbound Rails':
      'WASD move \u00b7 on train W/S throttle & brake \u00b7 E loot/board \u00b7 ' +
      'Shift sprint \u00b7 Space jump. Tip: double-tap W and hold to sprint ' +
      '(or double-push the joystick forward on touch); release forward to stop.',
    'Turbo Rocket Cars':
      'WASD / arrows drive \u00b7 Shift boost \u00b7 Space jump, Space again flip \u00b7 ' +
      'X handbrake \u00b7 F ball cam'
  };

  function $(id) { return document.getElementById(id); }
  function isHelperGame(title) { return GAMES.indexOf(title) >= 0; }
  function detailTitle() {
    var t = $('detailTitle');
    return t ? (t.textContent || '').trim() : '';
  }

  function inviteText(title) {
    if (!isHelperGame(title)) return '';
    return 'Play ' + title + ' with me on Blox! Open Blox, go to Games, ' +
      'search ' + title + ' and hit Play. If I sent you a lobby code, ' +
      'use that code to join my lobby.';
  }

  /* ---------- Find buttons: use the app's own Games search ------- */
  function setFilter(value) {
    var input = $('gamesFilter62');
    if (!input) return false;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  function findGame(title) {
    if (!isHelperGame(title)) return false;
    var ok = setFilter(title);
    setStatus('games', ok
      ? 'Showing ' + title + ' in the Games search below.'
      : 'Games search is not on this page right now.');
    return ok;
  }
  function clearSearch() {
    var ok = setFilter('');
    setStatus('games', ok ? 'Search cleared - showing every game again.' : '');
    return ok;
  }

  /* ---------- per-panel helpers (variant: games | detail) -------- */
  function setStatus(variant, msg) {
    var s = $(variant + 'Helper148Status');
    if (s) s.textContent = msg;
  }
  function chosenGame(variant) {
    if (variant === 'detail') return detailTitle();
    var sel = $('gamesHelper148Pick');
    return sel ? sel.value : GAMES[0];
  }
  function fillInvite(variant) {
    var box = $(variant + 'Helper148Invite');
    var text = inviteText(chosenGame(variant));
    if (box) box.value = text;
    return text;
  }
  function copyInvite(variant, title) {
    variant = variant === 'detail' ? 'detail' : 'games';
    var text = title ? inviteText(title) : fillInvite(variant);
    if (!text) return '';
    var box = $(variant + 'Helper148Invite');
    if (box) { box.value = text; box.focus(); box.select(); }
    function done() { setStatus(variant, 'Invite copied - send it to a friend.'); }
    function manual() {
      setStatus(variant, 'Invite is in the box - copy it from there and send it to a friend.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, manual);
    } else {
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
      if (copied) done(); else manual();
    }
    return text;
  }
  function toggleTips(variant) {
    variant = variant === 'detail' ? 'detail' : 'games';
    var btn = $(variant + 'Helper148TipsBtn');
    var tips = $(variant + 'Helper148Tips');
    if (!btn || !tips) return false;
    var show = tips.hidden;
    tips.hidden = !show;
    btn.setAttribute('aria-expanded', show ? 'true' : 'false');
    btn.textContent = show ? 'Hide controls and tips' : 'Controls and quick tips';
    return show;
  }

  function tipsHtml(titles) {
    return titles.map(function (title) {
      return '<p style="margin:.4rem 0 0"><b>' + title + ':</b> ' +
        TIPS[title].replace(/&/g, '&amp;') + '</p>';
    }).join('');
  }
  function inviteHtml(variant, titles) {
    var pick = '';
    if (titles.length > 1) {
      pick = '<label for="' + variant + 'Helper148Pick">Invite for </label>' +
        '<select id="' + variant + 'Helper148Pick" style="min-height:44px">' +
        titles.map(function (t) {
          return '<option value="' + t + '">' + t + '</option>';
        }).join('') + '</select> ';
    }
    return '<div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.5rem">' +
        pick +
        '<button class="btn sm btn-blue" type="button" id="' + variant +
          'Helper148Copy">Copy invite</button>' +
      '</div>' +
      '<input type="text" readonly id="' + variant + 'Helper148Invite" ' +
        'aria-label="Invite text to send a friend" ' +
        'style="width:100%;box-sizing:border-box;min-height:44px;margin-top:.5rem">' +
      '<p class="tools78-note" id="' + variant + 'Helper148Status" ' +
        'aria-live="polite" style="margin:.5rem 0 0"></p>';
  }
  function wirePanel(variant) {
    var tipsBtn = $(variant + 'Helper148TipsBtn');
    if (tipsBtn) tipsBtn.addEventListener('click', function () { toggleTips(variant); });
    var copyBtn = $(variant + 'Helper148Copy');
    if (copyBtn) copyBtn.addEventListener('click', function () { copyInvite(variant); });
    var pick = $(variant + 'Helper148Pick');
    if (pick) pick.addEventListener('change', function () { fillInvite(variant); });
    fillInvite(variant);
  }

  /* ---------- injection (idempotent) ------------------------------ */
  function buildGamesPanel() {
    var view = $('view-games');
    if (!view || $('gamesHelper148')) return;
    var bar = document.createElement('div');
    bar.id = 'gamesHelper148';
    bar.className = 'panel';
    bar.style.cssText = 'margin:0 0 1rem;padding:.8rem 1rem';
    bar.innerHTML =
      '<h3 class="sub-head" style="margin-top:0">Deadbound and Turbo helper</h3>' +
      '<div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">' +
        '<button class="btn sm" type="button" id="findDeadbound148">Find Deadbound Rails</button>' +
        '<button class="btn sm" type="button" id="findTurbo148">Find Turbo Rocket Cars</button>' +
        '<button class="btn sm" type="button" id="clearSearch148">Clear search</button>' +
        '<button class="btn sm" type="button" id="gamesHelper148TipsBtn" ' +
          'aria-expanded="false" aria-controls="gamesHelper148Tips">Controls and quick tips</button>' +
      '</div>' +
      '<div id="gamesHelper148Tips" hidden>' + tipsHtml(GAMES) + '</div>' +
      inviteHtml('games', GAMES) +
      '<p class="tools78-note" style="margin:.5rem 0 0">Find uses the Games ' +
        'search box below. The invite is just text to send a friend.</p>';
    var head = view.querySelector('.section-head');
    if (head && head.nextSibling) view.insertBefore(bar, head.nextSibling);
    else view.insertBefore(bar, view.firstChild);
    $('findDeadbound148').addEventListener('click', function () { findGame(GAMES[0]); });
    $('findTurbo148').addEventListener('click', function () { findGame(GAMES[1]); });
    $('clearSearch148').addEventListener('click', clearSearch);
    wirePanel('games');
  }

  function buildDetailPanel() {
    var view = $('view-game');
    if (!view) return;
    var title = detailTitle();
    var existing = $('detailHelper148');
    if (!isHelperGame(title)) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing && existing.getAttribute('data-game') === title) return;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var bar = document.createElement('div');
    bar.id = 'detailHelper148';
    bar.className = 'panel';
    bar.setAttribute('data-game', title);
    bar.style.cssText = 'margin:0 0 1rem;padding:.8rem 1rem';
    bar.innerHTML =
      '<h3 class="sub-head" style="margin-top:0">' + title + ' helper</h3>' +
      '<div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">' +
        '<button class="btn sm" type="button" id="detailHelper148TipsBtn" ' +
          'aria-expanded="false" aria-controls="detailHelper148Tips">Controls and quick tips</button>' +
      '</div>' +
      '<div id="detailHelper148Tips" hidden>' + tipsHtml([title]) + '</div>' +
      inviteHtml('detail', [title]) +
      '<p class="tools78-note" style="margin:.5rem 0 0">The invite is just ' +
        'text to send a friend.</p>';
    var head = view.querySelector('.detail-head');
    if (head && head.nextSibling) view.insertBefore(bar, head.nextSibling);
    else view.insertBefore(bar, view.firstChild);
    wirePanel('detail');
  }

  function ensure() {
    try { buildGamesPanel(); } catch (e) {}
    try { buildDetailPanel(); } catch (e) {}
  }
  function init() {
    ensure();
    if (window.MutationObserver) {
      var obs = new MutationObserver(function () { ensure(); });
      [$('view-games'), $('view-game')].forEach(function (el) {
        if (el) obs.observe(el, { childList: true, subtree: true, characterData: true });
      });
    }
    setInterval(ensure, 700);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();

  window.BloxGames148 = {
    version: 'V1.48',
    refresh: ensure,
    findGame: findGame,
    clearSearch: clearSearch,
    inviteText: inviteText,
    copyInvite: copyInvite,
    toggleTips: toggleTips
  };
})();
