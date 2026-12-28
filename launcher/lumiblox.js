/* Lumiblox v2.5.80 - (c) Jeffery. Original code and art. Build 078433293cbfd08b */
/* Lumiblox v2.5.80 - original shell, games and art. */
(function () {
'use strict';
var LOGO = '<svg viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="lbBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e2042"/><stop offset="1" stop-color="#090b1c"/></linearGradient><radialGradient id="lbGlow"><stop offset="0" stop-color="#7c5cff" stop-opacity="0.55"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient><linearGradient id="lbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset="1" stop-color="#f5aa36"/></linearGradient><linearGradient id="lbTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8be9ff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient><linearGradient id="lbLeft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient><linearGradient id="lbRight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6d28d9"/></linearGradient><mask id="lbMoon"><circle cx="196" cy="218" r="128" fill="#fff"/><circle cx="258" cy="168" r="106" fill="#000"/></mask><clipPath id="lbTile"><rect x="16" y="16" width="480" height="480" rx="112"/></clipPath></defs><rect x="16" y="16" width="480" height="480" rx="112" fill="url(#lbBg)"/><g clip-path="url(#lbTile)"><circle cx="470" cy="30" r="190" fill="url(#lbGlow)"/><circle cx="196" cy="218" r="128" fill="url(#lbGold)" mask="url(#lbMoon)"/><g stroke="#0a0c1e" stroke-width="7" stroke-linejoin="round"><polygon points="300,196 412,261 300,326 188,261" fill="url(#lbTop)"/><polygon points="188,261 300,326 300,444 188,379" fill="url(#lbLeft)"/><polygon points="412,261 412,379 300,444 300,326" fill="url(#lbRight)"/></g><polygon points="432,88 438,110 460,116 438,122 432,144 426,122 404,116 426,110" fill="#fff"/></g><rect x="16" y="16" width="480" height="480" rx="112" fill="none" stroke="#9482ff" stroke-opacity="0.65" stroke-width="4"/></svg>';
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(id) { return document.getElementById(id); }
function store(k, d) { try { var v = localStorage.getItem('lumiblox28.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem('lumiblox28.' + k, JSON.stringify(v)); } catch (e) {} }
function cover(g) {
var c = g.colors, title = g.name.toUpperCase().split(' ');
var lines = [], cur = '';
title.forEach(function (w) { if ((cur + ' ' + w).trim().length > 11) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; });
if (cur.trim()) lines.push(cur.trim());
var text = lines.map(function (l, i) { return '<text x="150" y="' + (318 + i * 34) + '" text-anchor="middle" font-family="Arial Black,Arial" font-size="30" font-weight="900" fill="#fff" stroke="rgba(0,0,0,.35)" stroke-width="1">' + esc(l) + '</text>'; }).join('');
var art = {
blox: '<rect x="95" y="120" width="110" height="110" rx="14" fill="#0b7fd4" transform="rotate(-8 150 175)"/><rect x="128" y="152" width="20" height="20" fill="#fff"/><rect x="164" y="152" width="20" height="20" fill="#fff"/><rect x="128" y="196" width="56" height="12" rx="6" fill="#fff"/>',
lumilox: '<defs><mask id="lumiMoon29"><circle cx="118" cy="168" r="82" fill="#fff"/><circle cx="158" cy="136" r="68" fill="#000"/></mask></defs><circle cx="118" cy="168" r="82" fill="#f5b942" mask="url(#lumiMoon29)"/><g stroke="#0a0c1e" stroke-width="5" stroke-linejoin="round"><polygon points="178,150 240,186 178,222 116,186" fill="#38bdf8"/><polygon points="116,186 178,222 178,288 116,252" fill="#2563eb"/><polygon points="240,186 240,252 178,288 178,222" fill="#7c3aed"/></g><polygon points="248,84 252,98 266,102 252,106 248,120 244,106 230,102 244,98" fill="#fff"/>',
bloxnite: '<path d="M40 280 L120 130 L175 215 L225 105 L272 280z" fill="#14532d"/><circle cx="225" cy="78" r="34" fill="#f59e0b"/><rect x="132" y="205" width="38" height="62" rx="10" fill="#7c3aed"/><circle cx="151" cy="190" r="19" fill="#fbbf24"/><rect x="164" y="218" width="58" height="13" rx="6" fill="#1f2937" transform="rotate(-18 164 218)"/>',
bloxnite_ch2s2: '<rect x="70" y="90" width="160" height="190" rx="8" fill="#e5e7eb"/><rect x="58" y="70" width="184" height="26" rx="6" fill="#111827"/><g fill="#38bdf8"><rect x="88" y="112" width="26" height="30"/><rect x="137" y="112" width="26" height="30"/><rect x="186" y="112" width="26" height="30"/><rect x="88" y="160" width="26" height="30"/><rect x="186" y="160" width="26" height="30"/></g><rect x="132" y="205" width="36" height="75" fill="#111827"/><circle cx="150" cy="185" r="17" fill="#facc15"/><path d="M35 300 L110 235 L150 275 L205 220 L268 300z" fill="#14532d"/>',
turbo: '<ellipse cx="150" cy="245" rx="118" ry="42" fill="#14532d"/><circle cx="150" cy="185" r="42" fill="#fff"/><path d="M118 158l32 24 32-24-12 38h-40z" fill="#111827"/><path d="M55 255l38-62h76l38 62-24 18H79z" fill="#dc2626"/><rect x="105" y="205" width="58" height="30" rx="8" fill="#93c5fd"/><circle cx="82" cy="272" r="17" fill="#111"/><circle cx="190" cy="272" r="17" fill="#111"/><path d="M30 120l70-55M270 120l-70-55" stroke="#38bdf8" stroke-width="9" stroke-linecap="round"/>',
summit: '<path d="M20 285 L115 95 L170 190 L215 70 L285 285z" fill="#334155"/><path d="M215 70l-22 44h44zM115 95l-18 36h36z" fill="#e2e8f0"/><circle cx="150" cy="205" r="30" fill="#f59e0b"/><rect x="126" y="230" width="48" height="58" rx="12" fill="#0f766e"/><rect x="168" y="240" width="64" height="12" rx="6" fill="#111827"/>',
ember: '<path d="M150 55c55 45 78 82 62 132-12 38-42 58-62 58s-50-20-62-58C72 137 95 100 150 55z" fill="#b91c1c"/><path d="M88 150L25 95l18 82zM212 150l63-55-18 82z" fill="#7f1d1d"/><circle cx="128" cy="165" r="9" fill="#fde68a"/><circle cx="174" cy="165" r="9" fill="#fde68a"/><path d="M118 220q32 22 64 0" stroke="#fde68a" stroke-width="8" fill="none" stroke-linecap="round"/>',
breakout: '<rect x="55" y="90" width="190" height="175" rx="12" fill="#1f2937"/><rect x="80" y="120" width="46" height="46" fill="#374151"/><rect x="175" y="120" width="46" height="46" fill="#374151"/><circle cx="150" cy="215" r="34" fill="#111827"/><rect x="116" y="205" width="68" height="18" rx="9" fill="#4b5563"/><circle cx="138" cy="213" r="6" fill="#f8fafc"/><rect x="178" y="232" width="72" height="13" rx="6" fill="#0f172a" transform="rotate(24 178 232)"/>',
astra: '<circle cx="105" cy="150" r="48" fill="#312e81"/><circle cx="105" cy="138" r="30" fill="#fde68a"/><path d="M62 120l-18-42 42 22M148 120l18-42-42 22" fill="#7c3aed"/><circle cx="205" cy="205" r="42" fill="#831843"/><circle cx="205" cy="194" r="26" fill="#fbcfe8"/><path d="M172 176l-14-36 36 18M238 176l14-36-36 18" fill="#f59e0b"/><path d="M40 285q110-55 220 0" stroke="#38bdf8" stroke-width="10" fill="none"/>',
drift: '<circle cx="150" cy="180" r="82" fill="#e2e8f0"/><circle cx="150" cy="180" r="58" fill="#93c5fd"/><rect x="112" y="205" width="76" height="62" rx="18" fill="#dc2626"/><circle cx="150" cy="170" r="24" fill="#fbbf24"/><path d="M35 95q115-70 230 0" stroke="#38bdf8" stroke-width="7" fill="none"/><circle cx="52" cy="70" r="5" fill="#fff"/><circle cx="248" cy="58" r="6" fill="#fff"/><circle cx="225" cy="105" r="4" fill="#fff"/>',
lumicode: '<rect x="70" y="95" width="160" height="150" rx="16" fill="#141830" stroke="#7c5cff" stroke-width="6"/><text x="150" y="185" text-anchor="middle" font-family="monospace" font-size="44" font-weight="900" fill="#7dd3fc">&lt;/&gt;</text><rect x="92" y="205" width="116" height="10" rx="5" fill="#4ade80"/>',
crosshair: '<circle cx="150" cy="180" r="82" fill="#0f172a"/><circle cx="150" cy="180" r="58" fill="none" stroke="#fff" stroke-width="20" stroke-dasharray="72 20"/><circle cx="150" cy="180" r="12" fill="#38bdf8"/><path d="M150 55v55M150 250v55M25 180h55M220 180h55" stroke="#22c55e" stroke-width="10" stroke-linecap="round"/>',
tumble: '<ellipse cx="150" cy="205" rx="72" ry="92" fill="#f472b6"/><ellipse cx="150" cy="168" rx="46" ry="40" fill="#ffe4e6"/><circle cx="134" cy="162" r="7" fill="#111827"/><circle cx="166" cy="162" r="7" fill="#111827"/><path d="M134 186q16 12 32 0" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M105 105l14-34 20 24 12-38 14 38 20-24 12 34z" fill="#facc15"/><ellipse cx="72" cy="225" rx="24" ry="42" fill="#ec4899" transform="rotate(24 72 225)"/><ellipse cx="228" cy="225" rx="24" ry="42" fill="#ec4899" transform="rotate(-24 228 225)"/>',
deadbound: '<rect x="35" y="205" width="230" height="58" rx="10" fill="#292524"/><rect x="60" y="165" width="150" height="48" rx="8" fill="#44403c"/><rect x="78" y="178" width="28" height="24" fill="#f59e0b"/><rect x="120" y="178" width="28" height="24" fill="#f59e0b"/><circle cx="82" cy="272" r="18" fill="#111"/><circle cx="150" cy="272" r="18" fill="#111"/><circle cx="218" cy="272" r="18" fill="#111"/><path d="M20 300h260" stroke="#78716c" stroke-width="8"/><circle cx="242" cy="92" r="38" fill="#e7e5e4"/><circle cx="228" cy="84" r="7" fill="#292524"/><circle cx="256" cy="84" r="7" fill="#292524"/>',
valor: '<path d="M60 260 L150 80 L240 260z" fill="#7f1d1d"/><circle cx="150" cy="185" r="34" fill="#f8fafc"/><path d="M150 120v130M85 185h130" stroke="#dc2626" stroke-width="10"/>',
star: '<polygon points="150,60 178,150 272,150 196,205 224,295 150,240 76,295 104,205 28,150 122,150" fill="#facc15"/><circle cx="150" cy="185" r="30" fill="#312e81"/>',
apex: '<path d="M30 280 L130 90 L190 190 L230 110 L285 280z" fill="#9a3412"/><path d="M60 240 q90-90 180-20" stroke="#38bdf8" stroke-width="10" fill="none"/>',
realm: '<ellipse cx="150" cy="250" rx="115" ry="45" fill="#14532d"/><rect x="80" y="185" width="140" height="55" rx="22" fill="#dc2626"/><circle cx="105" cy="248" r="24" fill="#111"/><circle cx="200" cy="248" r="24" fill="#111"/><circle cx="150" cy="160" r="30" fill="#fbbf24"/>',
delvers: '<rect x="70" y="90" width="160" height="190" fill="#1f2937"/><path d="M110 280v-90a40 40 0 0 1 80 0v90z" fill="#f59e0b"/><circle cx="150" cy="150" r="18" fill="#e2e8f0"/>',
mech: '<rect x="95" y="110" width="110" height="110" rx="16" fill="#334155"/><rect x="120" y="135" width="60" height="28" fill="#38bdf8"/><rect x="60" y="130" width="32" height="90" fill="#475569"/><rect x="208" y="130" width="32" height="90" fill="#475569"/><rect x="110" y="225" width="28" height="70" fill="#1e293b"/><rect x="165" y="225" width="28" height="70" fill="#1e293b"/>',
pirate: '<path d="M60 250h180l-30 45H95z" fill="#92400e"/><rect x="145" y="90" width="10" height="165" fill="#78350f"/><path d="M155 95l75 55h-75zM145 110l-60 45h60z" fill="#f8fafc"/><path d="M20 310q40-25 80 0t80 0 80 0" stroke="#38bdf8" stroke-width="10" fill="none"/>',
zombie: '<circle cx="150" cy="150" r="62" fill="#84cc16"/><circle cx="128" cy="140" r="10" fill="#111"/><circle cx="174" cy="140" r="10" fill="#111"/><path d="M118 195q32 18 64 0" stroke="#365314" stroke-width="9" fill="none"/><rect x="95" y="220" width="110" height="70" rx="14" fill="#3f6212"/>',
exile: '<path d="M150 55 L215 150 L195 300 L105 300 L85 150z" fill="#1c1917"/><circle cx="150" cy="140" r="38" fill="#292524"/><circle cx="136" cy="136" r="6" fill="#f59e0b"/><circle cx="164" cy="136" r="6" fill="#f59e0b"/><path d="M105 300 L150 205 L195 300z" fill="#44403c"/><polygon points="150,215 172,248 150,285 128,248" fill="#dc2626"/><circle cx="72" cy="105" r="16" fill="#7c3aed"/><circle cx="232" cy="92" r="13" fill="#0891b2"/><circle cx="238" cy="205" r="15" fill="#65a30d"/><path d="M72 105 L128 238 M232 92 L168 232 M238 205 L172 250" stroke="rgba(255,255,255,.45)" stroke-width="4"/>',
floodrise: '<path d="M20 250q45-35 90 0t90 0 80 0v70H20z" fill="#0284c7"/><path d="M55 250l35-70 45 45 40-85 55 110z" fill="#e7c873"/><path d="M95 275q25-18 50 0t50 0" stroke="#bae6fd" stroke-width="9" fill="none"/><path d="M185 120q35-28 70 0l-18 12q-17-14-34 0z" fill="#64748b"/><circle cx="238" cy="112" r="5" fill="#111"/>',
generic: '<rect x="80" y="105" width="140" height="140" rx="24" fill="rgba(255,255,255,.22)"/><path d="M130 145l70 35-70 35z" fill="#fff"/>'
};
return '<svg viewBox="0 0 300 400" role="img" aria-label="' + esc(g.name) + ' cover art"><defs><linearGradient id="g' + esc(g.id) + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs><rect width="300" height="400" fill="url(#g' + esc(g.id) + ')"/><circle cx="255" cy="48" r="70" fill="rgba(255,255,255,.14)"/><circle cx="30" cy="330" r="85" fill="rgba(0,0,0,.18)"/>' + (art[g.art] || art.generic) + text + '</svg>';
}
var CATALOG = [
{ id: 'blox', name: 'Blox', genre: 'Platform', kind: 'game', art: 'blox', colors: ['#12315e', '#0b7fd4'], desc: 'Your Blox games, avatar, friends and Coins. Download Blox first, then Play opens it.', action: 'blox' },
{ id: 'lumilox', name: 'Lumilox', genre: 'Platform', kind: 'game', art: 'lumilox', colors: ['#1e1b4b', '#7c3aed'], desc: 'Lumilox with the same Blox account, Coins, avatar and friends. Download the Lumilox pack, then Play opens it in its own window.', action: 'lumilox' },
{ id: 'bloxnite', price: 150, name: 'Bloxnite', genre: 'Battle Royale', kind: 'game', art: 'bloxnite', colors: ['#7c2d12', '#db2777'], desc: '3D battle royale in Lumiblox. Download to play: glide in, loot chests, harvest mats, build walls/ramps (F/G), 3 weapons, storm, Victory Royale vs labelled BOTs.', action: 'mini' },
{ id: 'bloxnite-ch2s2', price: 250, name: 'Bloxnite: Top Secret', genre: 'Battle Royale Season', kind: 'game', art: 'bloxnite_ch2s2', colors: ['#0b1026', '#b45309'], desc: 'Chapter 2 Season 2-inspired spy season. Download the season pack to play: 5 spy bases, bosses + keycards + vaults, henchmen, disguise booths, helicopters, Mythic weapons, free 100-tier Battle Pass, locker and stats vs labelled BOTs.', action: 'mini' },
{ id: 'bloxnite-floodrise', price: 250, name: 'Bloxnite: Floodrise', genre: 'Battle Royale Season', kind: 'game', art: 'floodrise', colors: ['#082f49', '#0e7490'], desc: 'Original flooded-island season. Download to play: water recedes all match, 9 flooded zones, boats, rideable loot sharks, whirlpools, floating loot, charge scattergun, flare marks, marauder BOTs, build + edit (F/G/V), storm phases vs 49 labelled BOTs.', action: 'mini' },
{ id: 'turbo-rocket-cars', name: 'Turbo Rocket Cars', genre: 'Car Soccer', kind: 'game', art: 'turbo', colors: ['#172554', '#2563eb'], desc: '3D rocket car soccer. Download to play: kickoff countdown, boost pads + gauge, flips, demolitions, ball cam, 3:00 + overtime vs BOT car.', action: 'mini' },
{ id: 'summit-legends-arena', price: 100, name: 'Summit Legends Arena', genre: 'Hero Battle Royale', kind: 'game', art: 'summit', colors: ['#042f2e', '#0d9488'], desc: '3D hero battle royale. Download to play: legend abilities (Q/Z), BOT squad, ping, EVO shield, ring — last squad wins.', action: 'mini' },
{ id: 'emberfall-online', price: 100, name: 'Emberfall Online', genre: 'Fantasy MMO', kind: 'game', art: 'ember', colors: ['#450a0a', '#b45309'], desc: '3D fantasy MMO. Download to play: isometric gathering/crafting, abilities 1-3, mount, destiny board, silver, slime camps.', action: 'mini' },
{ id: 'breakout-zone', price: 75, name: 'Breakout Zone', genre: 'Extraction Shooter', kind: 'game', art: 'breakout', colors: ['#111827', '#365314'], desc: '3D extraction shooter. Download to play: search crates for loot value, stamina/bleeding/bandage, raid timer, extract green.', action: 'mini' },
{ id: 'astra-frontier', price: 75, name: 'Astra Frontier', genre: 'Anime RPG', kind: 'game', art: 'astra', colors: ['#2e1065', '#db2777'], desc: '3D anime RPG. Download to play: party of 4 (1-4 switch), shared SP, stagger + finisher, ultimate, factory boss fight.', action: 'mini' },
{ id: 'driftbreath', name: 'Driftbreath', genre: 'Space Survival', kind: 'game', art: 'drift', colors: ['#020617', '#0369a1'], desc: '3D space survival. Download to play: O2/food/water, craft O2 candles, radiation zone, space hen, repair + board pod.', action: 'mini' },
{ id: 'deadbound-rails', name: 'Deadbound Rails', genre: 'Survival', kind: 'game', art: 'deadbound', colors: ['#1c1917', '#92400e'], desc: '3D train survival. Download to play: throttle the train (T), day/night, towns, cash/bonds, fuel, 10,000m vs BOT ghouls.', action: 'mini' },
{ id: 'tumble-beans', name: 'Tumble Beans', genre: 'Obstacle Race', kind: 'game', art: 'tumble', colors: ['#831843', '#ec4899'], desc: '3D obstacle race party game. Download to play: bean racers vs 23 labelled BOTs, spinning bars, swinging hammers, fans, slime and bounce pads. Round 1 top 12 qualify, round 2 top 6, crown final wins 500 Coins.', action: 'mini' },
{ id: 'valor-arena', name: 'Valor Arena', genre: 'Tactical Shooter', kind: 'game', art: 'valor', colors: ['#450a0a', '#dc2626'], desc: 'Free 5v5 tactical shooter. Download to play: agents + abilities, buy rounds + economy, spike plant/defuse, BOT teams, first to 5.', action: 'mini' },
{ id: 'star-dungeon', name: 'Star Dungeon', genre: 'Action RPG', kind: 'game', art: 'star', colors: ['#1e1b4b', '#f59e0b'], desc: 'Free co-op action RPG. Download to play: party of 4, elemental reactions, domains, chests, boss phases, wish-free unlocks, BOT companions.', action: 'mini' },
{ id: 'apex-drift', name: 'Apex Drift', genre: 'Hero Battle Royale', kind: 'game', art: 'apex', colors: ['#431407', '#ea580c'], desc: 'Free hero battle royale. Download to play: slide, ziplines, climb, legend abilities, respawn beacons, ring, BOT squads.', action: 'mini' },
{ id: 'realm-racers', name: 'Realm Racers', genre: 'Kart Racing', kind: 'game', art: 'realm', colors: ['#052e16', '#16a34a'], desc: 'Free kart racing. Download to play: drift boost, items, 3 laps vs 7 BOT racers, cups, ghost laps.', action: 'mini' },
{ id: 'dungeon-delvers', name: 'Dungeon Delvers', genre: 'Roguelite', kind: 'game', art: 'delvers', colors: ['#111827', '#7c3aed'], desc: 'Free roguelite dungeon crawler. Download to play: rooms, loot rarity, traps, potions, boss floor vs BOT Gloom King.', action: 'mini' },
{ id: 'mech-league', name: 'Mech League', genre: 'Mech Arena', kind: 'game', art: 'mech', colors: ['#0f172a', '#0284c7'], desc: 'Free mech arena. Download to play: parts/loadout, energy + heat, boost jump, 4v4 team deathmatch vs BOT mechs.', action: 'mini' },
{ id: 'pirate-tides', name: 'Pirate Tides', genre: 'Sea Adventure', kind: 'game', art: 'pirate', colors: ['#082f49', '#0891b2'], desc: 'Free sea adventure. Download to play: sail, cannons, treasure, storms, island quests, BOT enemy ships.', action: 'mini' },
{ id: 'zombie-outbreak', name: 'Zombie Outbreak', genre: 'Wave Shooter', kind: 'game', art: 'zombie', colors: ['#1a2e05', '#65a30d'], desc: 'Free co-op wave shooter. Download to play: barricades, perks, mystery crate, BOT teammates, survive wave 5.', action: 'mini' },
{ id: 'exile-realms', name: 'Exile Realms', genre: 'Dark Action RPG', kind: 'game', art: 'exile', colors: ['#0c0a09', '#7c2d12'], desc: 'Free dark action-RPG with a full story campaign. Download to play: 3 acts / 9 zones, story quests + NPC dialogue, M world map with waypoints and fast travel, top tabs for Skills/Inventory/Passives/Quests/Character, 6 classes + ascendancies, 160+ node passive tree, skill gems + supports, spirit auras, dodge roll, flasks, rarity loot, 3 act bosses and endgame Atlas tiers vs labelled BOTs.', action: 'mini' },
{ id: 'lumicode', name: 'Lumicode', genre: 'App', kind: 'app', art: 'lumicode', colors: ['#141830', '#7c5cff'], desc: 'VS Code-style code editor in Lumiblox: file explorer, tabs, syntax highlighting, terminal, preview, themes. Download to use.', action: 'lumicode' },
{ id: 'crosshair-studio', name: 'Crosshair Studio', genre: 'App', kind: 'app', art: 'crosshair', colors: ['#172554', '#0284c7'], desc: 'Design your own crosshair and pin it as a click-through overlay on your screen.', action: 'crosshair' },
{ id: 'code-practice', name: 'Code Practice', genre: 'App', kind: 'app', art: 'generic', colors: ['#0b1026', '#facc15'], desc: 'You edit real code — no multiple choice. 5 minutes per challenge. EXPERT levels 5-7: multi-bug hunts and build-a-game-from-scratch, ONE hint, hidden tests. Plus a free editor. Download to use.', action: 'mini' },
{ id: 'bloxnite-launcher', name: 'Bloxnite Launcher', genre: 'App', kind: 'app', art: 'bloxnite', colors: ['#1e1b4b', '#db2777'], desc: 'Retrac-style launcher for Bloxnite: seasons/builds, locker, item shop, drag-and-drop uploads (games/apps/packs/cosmetics), Bloxnite Server accounts/matchmaking/lobby codes, news, settings, Discord login. Original only - no Epic files. Download to use.', action: 'mini' },
{ id: 'playforge', name: 'PlayForge', genre: 'App', kind: 'app', art: 'generic', colors: ['#141830', '#00d4ff'], desc: 'No-code 2D + smooth rounded 3D game maker with Make Anything: describe the game and map and it builds what you said - a racing track with a river through the middle and a castle on the right, farm fields in rows with 5 pink pigs in a row, no enemies if you say no enemies. Positions (left/right/center), arrangements (circle/row/grid), colors, sizes and behaviors all come from your words, with a prompt-match checklist in the preview. Complete multi-level games, bigger maps, terrain brush, keyframe animation, playtest, export files + Windows .exe. Templates + maintenance bot included. Download to use.', action: 'mini' },
{ id: 'codequest', name: 'CodeQuest', genre: 'App', kind: 'app', art: 'generic', colors: ['#0b1220', '#38bdf8'], desc: 'Learn to code step by step: websites, Python, games, chess and 3D games. 400+ free lessons with hints and solutions, goal form that builds your lesson path, VS Code-style Files, host your projects with their own links, profiles, AI support and a glitched Level 100 with 200 more lessons. Free - download to use.', action: 'mini' },
{ id: 'hexfall-ragdoll', name: 'Hexfall Ragdoll Sandbox', genre: 'Sandbox', kind: 'game', art: 'generic', colors: ['#17113d', '#a855f7'], desc: 'Free original ragdoll sandbox with blocky anime-sorcerer characters. Download to play: Z/X/C/V tap-or-hold abilities, Q dash, M/N menus, coins/XP/levels unlocking 6 characters, 4 weapons and 6 maps, missions + daily, destructible buildings/trees, fighter NPCs, raids, chests/gifts, freeze/low-gravity tools, orbit-camera 3D.', action: 'mini' }
];
var state = { tab: 'library', sub: 'games', query: '', sort: 'name', filter: 'all', dense: store('dense', false),
favs: store('favs', []), collections: store('collections', {}), lgGames: [], friends: [], history: [], downloads: [],
added45: store('addedLibrary45', []), me: null, socialTab: 'social', groups: [], groupsNote: '', groupDetail: null, groupTab: 'discover', groupQuery: '', groupCreating: false,
friendState: { incoming: [], outgoing: [], blocked: [] }, friendResults: null, current: null, serverCode: null, packs: {}, packProgress: {},
autoFullscreen: store('autoFullscreen', true) !== false, graphicsQuality56: (['low','medium','high','ultra'].indexOf(store('graphicsQuality56','high'))!==-1?store('graphicsQuality56','high'):'high'), ownership: { coins: null, owned: [], owner: false, signedIn: false, plus: null, transactions: [] } };
function isFav(id) { return state.favs.indexOf(id) >= 0; }
function toggleFav(id) { var i = state.favs.indexOf(id); if (i >= 0) state.favs.splice(i, 1); else state.favs.push(id); save('favs', state.favs); renderGrid(); }
function allEntries() {
var out = CATALOG.slice();
state.lgGames.forEach(function (g) {
if (!g || !g.id || out.some(function (x) { return x.id === g.id; })) return;
out.push({ id: g.id, name: g.name || 'Launcher game', genre: g.genre || 'Launcher game', kind: 'game', art: 'generic',
colors: ['#1e293b', '#7c3aed'], desc: g.description || 'A free launcher game.', action: 'lg', image: g.image || '', downloaded: !!g.downloaded, inLibrary: g.inLibrary !== false });
});
return out;
}


/* ---- v2.5.44: Store = ALL launcher-native games/apps only ----
   Jeffery reversed the Blox catalog import: no Blox/Lumilox
   catalog games in the launcher. Store shows launcher packs
   (incl. Top Secret + Tumble Beans), Lumicode/Crosshair apps,
   Blox + Lumilox themselves as apps, community launcher games
   and Creator Studio uploads. Search / genre / sort. */
var store40 = { q: '', sort: 'name' }; /* 2.5.60: no genre/category split */
/* Code Practice release: Dec 22, 2026 5:07 PM MST (= 2026-12-23T00:07:00Z).
   Coming Soon + trailer + countdown until then; unlocks automatically. */
var CODE_PRACTICE_RELEASE_MS = Date.UTC(2026, 11, 23, 0, 7, 0);
function codePracticeReleaseMs() {
return (typeof window !== 'undefined' && window.__CODE_PRACTICE_RELEASE_MS) || CODE_PRACTICE_RELEASE_MS;
}
function codePracticeLocked() { return Date.now() < codePracticeReleaseMs(); }
function codePracticeCountdown() {
var ms = Math.max(0, codePracticeReleaseMs() - Date.now());
var sec = Math.floor(ms / 1000);
var d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600),
    m = Math.floor(sec % 3600 / 60), ss = sec % 60;
function pad(n) { return (n < 10 ? '0' : '') + n; }
return (d ? d + 'd ' : '') + pad(h) + ':' + pad(m) + ':' + pad(ss);
}
var codePracticeTimer = null;
function codePracticeTick() {
if (!codePracticeLocked()) {
  if (codePracticeTimer) { clearInterval(codePracticeTimer); codePracticeTimer = null; }
  renderStore40(); renderGrid();
  var el = $('lbCodePracticeCountdown');
  if (el) el.textContent = '🎉 Code Practice is out now — download and play!';
  return;
}
var el2 = $('lbCodePracticeCountdown');
if (el2) el2.textContent = '⏳ Coming Soon — releases Dec 22, 2026 at 5:07 PM MST · unlocks in ' + codePracticeCountdown();
if (document.querySelector('[data-store40="code-practice"]')) renderStore40();
}
function codePracticeWatch() {
if (codePracticeTimer || !codePracticeLocked()) return;
codePracticeTimer = setInterval(codePracticeTick, 1000);
}
/* Animated trailer preview (canvas, no video file needed in-app;
   full MP4 trailer ships as code-practice-trailer.mp4). */
function startCodePracticeTrailer() {
var cv = $('lbCodePracticeTrailer'); if (!cv || !cv.getContext) return;
var ctx = cv.getContext('2d'); if (!ctx) return;
var start = performance.now();
function frame(now) {
  if (!document.body.contains(cv)) return;
  var t = ((now - start) / 1000) % 12, scene = Math.floor(t / 2), lt = t - scene * 2;
  var W = cv.width, H = cv.height;
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b1026'); g.addColorStop(1, '#1b1440');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  function txt(str, y, size, color, bold) {
    ctx.fillStyle = color; ctx.font = (bold ? '900 ' : '') + size + 'px Arial';
    ctx.fillText(str, W / 2, y);
  }
  if (scene === 0) {
    txt('CODE PRACTICE', 120, 44, '#facc15', true);
    txt('Learn complicated code. Fix it under pressure.', 170, 19, '#e2e8f0');
    txt('JavaScript · C · C++', 215, 20, '#38bdf8', true);
  } else if (scene === 1) {
    txt('1. READ THE LESSON', 60, 28, '#facc15', true);
    txt('var shares ONE variable. let fixes it.', 140, 20, '#fef9c3');
    txt('28 challenges · EXPERT multi-bug + build from scratch · 5:00 each', 200, 19, '#a5b4fc');
  } else if (scene === 2) {
    txt('2. 5:00 ON THE CLOCK', 55, 28, '#facc15', true);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(60, 80, W - 120, 16);
    ctx.fillStyle = lt < 1 ? '#22c55e' : '#ef4444';
    ctx.fillRect(60, 80, (W - 120) * Math.max(0.05, 1 - lt / 2), 16);
    ctx.textAlign = 'left'; ctx.font = 'bold 17px Consolas,monospace'; ctx.fillStyle = '#e2e8f0';
    ctx.fillText('for (var i = 0; i < 3; i++)', 90, 145);
    ctx.fillText('  setTimeout(() => log(i), 100);', 90, 175);
    ctx.fillStyle = '#94a3b8'; ctx.fillText('// prints 3 3 3 — wanted 0 1 2', 90, 205);
    ctx.textAlign = 'center'; txt('Type the fix yourself. Run it. Pass the tests.', 255, 21, '#facc15', true);
  } else if (scene === 3) {
    txt('3. EDIT · RUN · CHECK TESTS', 55, 28, '#facc15', true);
    var opts = ['for (let i = 0; i < 3; i++)', '▶ Run  →  0  1  2', '✓ PASS prints "0"', '✓ PASS prints "1"  ✓ PASS prints "2"'];
    opts.forEach(function (o, i) {
      ctx.fillStyle = (i === 0 && lt > 0.8) ? '#14532d' : '#1e293b';
      ctx.fillRect(110, 85 + i * 46, W - 220, 38);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'left';
      ctx.fillText(o, 135, 110 + i * 46); ctx.textAlign = 'center';
    });
    if (lt > 0.8) txt('ALL TESTS PASS! +points', 285, 20, '#4ade80', true);
  } else if (scene === 4) {
    txt('POINTERS · ASYNC · RAII · UB', 80, 28, '#38bdf8', true);
    txt('use-after-free · dangling refs · overflow', 150, 19, '#e2e8f0');
    txt('✎ Free editor: make your own code too', 220, 21, '#facc15', true);
  } else {
    txt('CODE PRACTICE', 110, 42, '#facc15', true);
    txt('Releases Dec 22, 2026 · 5:07 PM MST', 170, 20, '#e2e8f0', true);
    txt(codePracticeLocked() ? 'COMING SOON · ' + codePracticeCountdown() : 'OUT NOW — FREE IN LUMIBLOX', 230, 22, '#4ade80', true);
  }
  ctx.textAlign = 'left';
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}

function creatorUploads40() {
try {
var d = JSON.parse(localStorage.getItem('lumiblox.creatorStudio.v1') || 'null');
if (!d || !Array.isArray(d.published)) return [];
return d.published.map(function (p, i) {
return { id: 'creator-upload-' + i, name: p.title || 'Creator game', genre: p.genre || 'Creator',
kind: 'game', art: 'generic', colors: [p.color1 || '#0b7fd4', p.color2 || '#22c55e'],
desc: (p.desc || 'Published from Creator Studio.') + ' (Creator upload · in your Library)',
action: 'creator40', image: p.cover || '' };
});
} catch (e) { return []; }
}
function storeEntries40() {
var out = allEntries().slice();
creatorUploads40().forEach(function (g) {
if (!out.some(function (x) { return x.id === g.id; })) out.push(g);
});
return out;
}
function buildStore40() {
var view = $('storeView'); if (!view || $('lbStoreAll40')) return;
var sec = document.createElement('section'); sec.id = 'lbStoreAll40';
/* 2.5.60 (Jeffery: games not separated in the Store): ONE unified
   grid — every launcher game/app, Blox + Lumilox apps, community
   launcher games and Creator uploads together. The old second
   Store grid/toolbar below (duplicate Blox/Bloxnite cards +
   community list) is hidden; its data already flows into this
   grid via state.lgGames/allEntries. Search + sort stay; no
   genre/category sections or filter. */
['storeToolbar18','storeNoMatch18','storeList','storeErr','storeRefreshBtn'].forEach(function (id) {
var el = $(id); if (el) el.style.display = 'none';
});
var oldNote = view.querySelector('.view-note');
if (oldNote) oldNote.innerHTML = '<b>Every game and app in one place.</b> Blox and Lumilox are here as apps; their games stay inside them. Some premium launcher games cost Coins (earn Coins playing free games — no real money), the rest are free. Owned games stay yours if you undownload them. Click Add to Library, then download and play it from your Library.';
sec.innerHTML =
'<div class="lb-toolbar"><input class="lb-search" id="lbStoreQ40" type="search" placeholder="Search games and apps…" aria-label="Search games and apps">' +
'<select class="lb-tool" id="lbStoreSort40" aria-label="Sort"><option value="name">Sort: Name</option><option value="price">Sort: Price</option></select>' +
'<span class="lb-note" id="lbStoreCount40"></span></div>' +
'<div class="lb-grid" id="lbStoreGrid40"></div>';
var tb=$('storeToolbar18'); if (tb && tb.parentNode===view) view.insertBefore(sec,tb); else view.appendChild(sec);
var deb = null;
$('lbStoreQ40').addEventListener('input', function (e) { clearTimeout(deb); deb = setTimeout(function () { store40.q = e.target.value; renderStore40(); }, 100); });
$('lbStoreSort40').addEventListener('change', function (e) { store40.sort = e.target.value; renderStore40(); });
renderStore40();
}
function renderStore40() {
var grid = $('lbStoreGrid40'); if (!grid) return;
var all = storeEntries40();
var q = store40.q.toLowerCase();
var list = all.filter(function (g) {
if (q && (g.name + ' ' + g.genre).toLowerCase().indexOf(q) < 0) return false;
return true;
});
if (store40.sort === 'price') list.sort(function (a, b) { return priceOf(a) - priceOf(b) || a.name.localeCompare(b.name); });
else list.sort(function (a, b) { return a.name.localeCompare(b.name); });
grid.innerHTML = list.length ? list.map(function (g) {
var inLib = g.action === 'creator40' || g.action === 'lg' ? g.inLibrary !== false : true;
return '<div class="lb-card" data-store40="' + esc(g.id) + '"><div class="lb-cover">' +
(g.image ? '<img src="' + esc(g.image) + '" alt="">' : cover(g)) +
'<span class="lb-badge">' + esc(g.id === 'code-practice' && codePracticeLocked() ? 'COMING SOON' : (g.kind === 'app' ? 'APP' : g.genre).toUpperCase()) + '</span>' +
(isPack(g) ? '<span class="lb-dlbadge ' + (packOf(g).downloaded ? 'ok' : 'no') + '">' + (packOf(g).downloaded ? 'DOWNLOADED' : 'NOT DOWNLOADED') + '</span>' : '') +
'</div><div class="lb-cardname">' + esc(g.name) + '</div>' +
'<div class="lb-cardsub">' + (g.id === 'code-practice' && codePracticeLocked() ? '⏳ Releases Dec 22, 5:07 PM MST · ' + codePracticeCountdown() : esc(g.genre) + ' · <b class="lb-price">' + esc(priceLabel(g)) + '</b>') + '</div>' +
'<div class="lb-row" style="margin-top:8px"><button class="lb-play" data-open40="' + esc(g.id) + '">' +
(inLibrary45(g) ? 'In Library ✓' : '＋ Add to Library') + '</button></div></div>';
}).join('') : '<div class="lb-empty">No games match that search.</div>';
grid.querySelectorAll('[data-open40]').forEach(function (b) {
b.addEventListener('click', function () {
var g = storeEntries40().filter(function (x) { return x.id === b.dataset.open40; })[0];
if (!g) return;
if (g.action === 'creator40') { setTab('library'); return; }
if (!inLibrary45(g)) { addToLibrary45(g); return; }
openDetail(g);
});
});
var c = $('lbStoreCount40');
if (c) c.textContent = list.length + ' games & apps';
codePracticeWatch();
}

var PACK_IDS = ['bloxnite','bloxnite-ch2s2','bloxnite-floodrise','turbo-rocket-cars','summit-legends-arena','emberfall-online','breakout-zone','astra-frontier','driftbreath','deadbound-rails','tumble-beans','valor-arena','star-dungeon','apex-drift','realm-racers','dungeon-delvers','mech-league','pirate-tides','zombie-outbreak','exile-realms','lumilox','lumicode','code-practice','bloxnite-launcher','playforge','hexfall-ragdoll','codequest'];
function isPack(g) { return PACK_IDS.indexOf(g.id) >= 0; }
function packOf(g) { return state.packs[g.id] || { downloaded: false, size: null }; }
/* v2.5.38 premium launcher games (Coins). Free games price 0. */
function priceOf(g) { var p = g.price || 0; return (p && state.ownership.plus && state.ownership.plus.active && !state.ownership.owner) ? Math.round(p * 0.75) : p; }
function listPriceOf(g) { return g.price || 0; }
function ownedGame(g) { return !priceOf(g) || state.ownership.owner || state.ownership.owned.indexOf(g.id) >= 0 || packOf(g).downloaded; }
function priceLabel(g) { return !listPriceOf(g) ? 'FREE' : ownedGame(g) ? 'OWNED' : priceOf(g) + ' Coins' + (priceOf(g) < listPriceOf(g) ? ' (Plus -25%)' : ''); }
function plusActive() { return !!(state.ownership.plus && state.ownership.plus.active); }
/* v2.5.39: ✦ PLUS badge beside usernames (Jeffery). Own profile
   follows lumibloxPlus active; other people show it when their
   data carries plusActive / lumibloxPlus. Owner pays like
   everyone — no badge until Plus is actually active. */
function personPlus39(p) {
if (!p) return false;
if (state.me && p.uid && state.me.uid && p.uid === state.me.uid) return plusActive();
if (p.local) return plusActive();
if (p.plusActive === true) return true;
var lp = p.lumibloxPlus || p.plus;
return !!(lp && lp.active === true && (typeof lp.renewsAt !== 'number' || lp.renewsAt > Date.now()));
}
/* Icon-only Plus badge (Jeffery): Lumiblox logo (gold crescent +
   isometric block) + plus symbol, no words. Tooltip/aria carry
   the name. */
var PLUS_ICON45 = '<svg viewBox="0 0 64 40" aria-hidden="true" focusable="false"><rect x="1" y="3" width="62" height="34" rx="10" fill="#1e2042" stroke="#9482ff" stroke-opacity=".65"/><path d="M27 8a12 12 0 1 0 7 21A14 14 0 0 1 27 8z" fill="#f5b942"/><g stroke="#0a0c1e" stroke-width="1.6" stroke-linejoin="round"><polygon points="34,13 46,20 34,27 22,20" fill="#38bdf8"/><polygon points="22,20 34,27 34,35 22,28" fill="#2563eb"/><polygon points="46,20 46,28 34,35 34,27" fill="#7c3aed"/></g><path d="M52 9v12M46 15h12" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg>';
function plusBadgeHtml45() { return '<span class="lb-plus-badge" title="Lumiblox Plus" role="img" aria-label="Lumiblox Plus">' + PLUS_ICON45 + '</span>'; }
function plusBadge39(p) { return personPlus39(p) ? ' ' + plusBadgeHtml45() : ''; }
function ownBadge39(id, afterEl) {
var b = $(id);
if (plusActive() && afterEl && !b) { b = document.createElement('span'); b.id = id; b.className = 'lb-plus-badge'; var anch54 = afterEl; if (anch54.nextSibling && anch54.nextSibling.classList && anch54.nextSibling.classList.contains('lb-owner-badge')) anch54 = anch54.nextSibling; anch54.parentNode.insertBefore(b, anch54.nextSibling); }
if (plusActive() && b) { b.title = 'Lumiblox Plus'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Lumiblox Plus'); if (!b.querySelector('svg')) b.innerHTML = PLUS_ICON45; }
if (!plusActive() && b) b.remove();
}
/* v2.5.54: platform-owner tag beside username is the Blox logo
   icon only (Jeffery) — white rounded square rotated 12deg with a
   dark navy inner square, no visible words; tooltip/aria "Owner".
   Order beside a name: name + owner logo + Plus badge. Group role
   "Owner" (any group creator) and Creator Studio "OWNER ONLY"
   feature labels are unchanged. */
var OWNER_UID54 = 'EXv0LjIOjJXGydYtXxMyJLDYda42';
var OWNER_ICON54 = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g transform="rotate(12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4" fill="#fff" stroke="#cfd6e4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.8" fill="#0a0f1e"/></g></svg>';
function ownerBadgeHtml54() { return '<span class="lb-owner-badge" title="Owner" role="img" aria-label="Owner">' + OWNER_ICON54 + '</span>'; }
function personOwner54(p) { return !!(p && p.uid && p.uid === OWNER_UID54); }
function ownerBadge54(p) { return personOwner54(p) ? ' ' + ownerBadgeHtml54() : ''; }
function iAmOwner54() { return !!(state.ownership.owner || (state.me && state.me.uid === OWNER_UID54)); }
function ownOwnerBadge54(id, afterEl) {
var b = $(id);
if (iAmOwner54() && afterEl && !b) { b = document.createElement('span'); b.id = id; b.className = 'lb-owner-badge'; afterEl.parentNode.insertBefore(b, afterEl.nextSibling); }
if (iAmOwner54() && b) { b.title = 'Owner'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Owner'); if (!b.querySelector('svg')) b.innerHTML = OWNER_ICON54; }
if (!iAmOwner54() && b) b.remove();
}
/* Added-to-Library set (Jeffery): the 21 launcher games/apps are
   in the Store by default; once added they stay in the Library.
   Persisted in localStorage AND launcher-settings.json (userData)
   so restart/update/undownload never lose the entry. Blox +
   Lumilox apps, downloaded packs, owned premium games, community
   games already in the library and Creator uploads are always in. */
function inLibrary45(g) {
if (!g) return false;
if (g.action === 'creator40') return true;
if (g.id === 'blox' || g.id === 'lumilox') return true;
if (state.added45.indexOf(g.id) >= 0) return true;
if (g.action === 'lg') return g.inLibrary !== false;
if (isPack(g) && packOf(g).downloaded) return true;
if (state.ownership.owned.indexOf(g.id) >= 0) return true;
return false;
}
function persistAdded45() {
save('addedLibrary45', state.added45);
if (window.launcher && window.launcher.setSettings) window.launcher.setSettings({ addedLibrary45: state.added45.slice() }).catch(function () {});
}
function addToLibrary45(g) {
if (!g) return;
if (state.added45.indexOf(g.id) < 0) state.added45.push(g.id);
persistAdded45();
if (g.action === 'lg' && window.launcher && window.launcher.lgAddToLibrary) window.launcher.lgAddToLibrary({ id: g.id }).then(function () { loadLibraryData(true); }).catch(function () {});
if (g.id === 'blox' && window.launcher && window.launcher.builtinAddToLibrary) window.launcher.builtinAddToLibrary({ id: 'blox' }).catch(function () {});
renderGrid(); renderStore40();
}
function loadAdded45() {
if (!window.launcher || !window.launcher.getSettings) return;
window.launcher.getSettings().then(function (r) {
var fromFile = (r && r.settings && Array.isArray(r.settings.addedLibrary45)) ? r.settings.addedLibrary45 : [];
var merged = state.added45.slice();
fromFile.forEach(function (id) { if (typeof id === 'string' && merged.indexOf(id) < 0) merged.push(id); });
if (merged.length !== state.added45.length || fromFile.length !== merged.length) { state.added45 = merged; persistAdded45(); }
renderGrid(); renderStore40();
}).catch(function () {});
}
function applyPlusTheme() {
var themes = { violet: '#7c5cff', gold: '#f5b942', ocean: '#0ea5e9', rose: '#f43f5e', mint: '#10b981' };
var t = plusActive() && state.ownership.plus.theme;
document.documentElement.style.setProperty('--lb-accent', themes[t] || themes.violet);
window.__lbPlus39 = plusActive();
var me = $('lbMe'); if (me) me.title = (state.me && state.me.username || '') + (plusActive() ? ' · Lumiblox Plus' : '');
var meName = $('lbMeName'); if (meName && state.me && state.me.username) meName.textContent = state.me.username;
syncCode59(); /* owner-only Code in Settings (2.5.59) */
ownOwnerBadge54('lbOwnerBadge54', meName || me); /* social header owner logo */
ownBadge39('lbPlusBadge', meName || me); /* social header, beside my username */
ownOwnerBadge54('userOwnerBadge54', $('userName'));
ownBadge39('userPlusBadge39', $('userName')); /* top header: Signed in as <name> */
ownOwnerBadge54('acctOwnerBadge54', $('acctName'));
ownBadge39('acctPlusBadge39', $('acctName')); /* Settings profile name */
var meta = $('avatarMeta27'); var metaName = meta && meta.querySelector('b');
ownOwnerBadge54('avatarOwnerBadge54', metaName);
ownBadge39('avatarPlusBadge39', metaName); /* Avatar page name */
}
function renderPlus() { var el = $('lbPlus'); if (el) el.remove(); } /* Plus controls live in Settings -> Lumiblox Plus + gear menu only, not Library (2.5.47) */
function plusAction(which) {
if (!window.launcher || !window.launcher[which]) return;
window.launcher[which]().then(function (r) {
if (r && typeof r.coins === 'number') state.ownership.coins = r.coins;
if (r && r.plus) state.ownership.plus = r.plus;
renderGrid(); renderPlus(); applyPlusTheme();
var n = $('lbPlusNote42'); if (n) n.textContent = (r && (r.message || r.error)) || '';
}).catch(function () { var n = $('lbPlusNote42'); if (n) n.textContent = 'That did not finish — you have not been charged.'; });
}
function loadOwnership() {
if (!window.launcher || !window.launcher.gameOwnership) return Promise.resolve();
return window.launcher.gameOwnership().then(function (r) {
if (r) { state.ownership = { coins: (typeof r.coins === 'number' ? r.coins : null), owned: r.owned || [], owner: !!r.owner, signedIn: !!r.signedIn, plus: r.plus || null, transactions: r.transactions || [] }; renderGrid(); renderStore40(); renderPlus(); applyPlusTheme(); renderTx42(); renderPlusSettings42(); }
}).catch(function () {});
}
function buyGame(g) {
if (!window.launcher || !window.launcher.buyGame) { detailNote('Sign in to buy with Coins.'); return; }
detailNote('Buying ' + g.name + ' for ' + priceOf(g) + ' Coins…');
window.launcher.buyGame({ id: g.id, name: g.name }).then(function (r) {
if (r && r.ok) { state.ownership.owned = r.owned || state.ownership.owned; if (typeof r.coins === 'number') state.ownership.coins = r.coins; renderGrid(); openDetail(g); detailNote(r.message || 'Owned. Download and play.'); }
else { if (r && typeof r.coins === 'number') state.ownership.coins = r.coins; detailNote((r && r.error) || 'Purchase did not finish — you have not been charged.'); }
}).catch(function () { detailNote('Purchase did not finish — you have not been charged.'); });
}
function fmtSize(n) { if (!n) return ''; return n >= 1048576 ? (n/1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n/1024)) + ' KB'; }
function loadPacks() {
if (!window.launcher || !window.launcher.packStates) return Promise.resolve();
return window.launcher.packStates().then(function (r) { if (r && r.ok) { state.packs = r.packs || {}; renderGrid(); renderStore40(); } }).catch(function () {});
}
function navClick(id) { var n = $(id); if (n) n.click(); }
function setTab(tab) {
state.tab = tab;
document.querySelectorAll('.lb-navbtn').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
var lib = $('lbLibrary'); if (lib) lib.style.display = tab === 'library' ? '' : 'none';
var grp = $('lbGroups'); if (grp) grp.style.display = tab === 'groups' ? '' : 'none';
if (tab === 'library') { navClick('navLibrary'); var lv = $('libraryView'); if (lv) lv.classList.remove('on'); if (lib) lib.style.display = ''; loadLibraryData(); }
else if (tab === 'store') navClick('navStore');
else if (tab === 'develop') navClick('navCreate');
else if (tab === 'avatar') navClick('navAvatar27');
else if (tab === 'settings') navClick('navSettings');
else if (tab === 'downloads') navClick('navDownloads');
else if (tab === 'news') navClick('navNews');
else if (tab === 'groups') { ['libraryView','storeView','friendsView','newsView','createView','avatarView','downloadsView','settingsView'].forEach(function (id) { var v = $(id); if (v) v.classList.remove('on'); }); if (grp) grp.style.display = ''; loadGroups34(); }
reportPresence();
}

/* ---- v2.5.44: gear menu (Account/Settings/Transactions/Plus/Logout) ----
   Jeffery: settings icon pulls up a menu; old Account/Sign out
   buttons removed; Logout goes to the login/sign-up page. */
function openSettings42(sec) {
setTab('settings');
setTimeout(function () { var b = document.querySelector('[data-sec23="' + sec + '"]'); if (b) b.click(); }, 30);
if (sec === 'transactions' || sec === 'plus') loadOwnership();
}
function renderTx42() {
var el = $('lbTx42'); if (!el) return;
var tx = state.ownership.transactions || [], coins = state.ownership.coins;
var head = '<p class="sub">' + (typeof coins === 'number' ? 'Balance: <b>' + coins + ' Coins</b>. ' : '') + 'Newest first.</p>';
if (!tx.length) { el.innerHTML = head + '<p class="sub">No transactions yet — buying a launcher game or Lumiblox Plus will show up here.</p>'; return; }
el.innerHTML = head + tx.map(function (t) {
return '<div class="lb-tx42"><span><b>' + esc(t.name) + '</b>' + (t.at ? '<small>' + esc(new Date(t.at).toLocaleString()) + '</small>' : '') + '</span><b class="lb-tx-price42">-' + esc(t.price) + ' Coins</b></div>';
}).join('');
}
function renderPlusSettings42() {
var el = $('lbPlusSettings42'); if (!el) return;
var plus = state.ownership.plus, coins = state.ownership.coins;
var when = plus && plus.renewsAt ? new Date(plus.renewsAt).toLocaleDateString() : '';
var name = (state.me && state.me.username) || 'Your username';
var feats = [
['25% off launcher games', 'Premium packs cost 25% fewer Coins while Plus is active (Top Secret 250 → 188, Bloxnite 150 → 113, Summit/Emberfall 100 → 75, Astra/Breakout 75 → 56).'],
['+100 Coins monthly grant', '100 Coins land in your account every month you renew, on top of what you earn playing.'],
['Free private servers', 'Create a private lobby with a join code and share it — friends Join from your presence. Lobbies, not a dedicated server.'],
['Extra customization', 'Plus themes and a profile colour that sync with your account.'],
['Plus badge', 'The Lumiblox logo + plus icon shows beside your username in the launcher, Blox and Lumilox.'],
['Cancel anytime', 'Plus stays active until the month ends, then stops. No more charges. The owner pays for Plus too — no exemption.']
];
el.innerHTML =
'<p class="sub"><b>' + esc(name) + '</b> ' + plusBadgeHtml45() + ' <span class="lb-note">badge preview — this icon (no words) sits beside your username while Plus is active.</span></p>' +
(plusActive()
? '<p class="sub">' + (plus.cancelled ? 'Active until ' + when + ', then stops. No more charges.' : 'Active — renews ' + when + ' for 1,000 Coins (+100 grant).') + (typeof coins === 'number' ? ' You have ' + coins + ' Coins.' : '') + '</p>'
: '<p class="sub">Not subscribed yet — 1,000 Coins/month.' + (typeof coins === 'number' ? ' You have ' + coins + ' Coins.' : ' Sign in first.') + '</p>') +
'<div class="lb-plus-feats45">' + feats.map(function (f) { return '<div class="lb-plus-feat45"><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>'; }).join('') + '</div>' +
'<div class="lb-row">' +
(plusActive()
  ? (plus.cancelled ? '<button class="lb-ghost" id="lbPlusSub42">Restart Plus</button>' : '<button class="lb-ghost" id="lbPlusCancel42">Cancel Plus</button>')
  : '<button class="lb-play" id="lbPlusSub42">Get Plus — 1,000 Coins/month</button>') +
'<button class="lb-ghost" id="lbPlusGo42">Open Plus in Library</button></div>' +
'<h4 class="lb-plus-h45">Private servers</h4>' +
(plusActive()
  ? '<div class="lb-row"><button class="lb-ghost" id="lbPlusLobby42">Create private server (lobby)</button><button class="lb-ghost" id="lbPlusJoin42">Join with code</button></div>'
  : '<p class="sub">Subscribe to create free private-server lobbies with a join code.</p>') +
'<h4 class="lb-plus-h45">Customization</h4>' +
(plusActive()
  ? '<div class="lb-row"><label>Theme <select id="lbPlusTheme42">' + ['violet','gold','ocean','rose','mint'].map(function (t) { return '<option value="' + t + '"' + (plus.theme === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
    '<label>Profile colour <input type="range" id="lbPlusHue42" min="0" max="359" value="' + (plus.profileHue || 262) + '"></label>' +
    '<button class="lb-ghost" id="lbPlusSaveCustom42">Save customization</button></div>'
  : '<p class="sub">Subscribe to unlock Plus themes and profile colour.</p>') +
'<div class="lb-note" id="lbPlusNote42"></div>';
var go = $('lbPlusGo42'); if (go) go.addEventListener('click', function () { setTab('library'); setTimeout(function () { var p = $('lbPlus'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); });
var sub = $('lbPlusSub42'); if (sub) sub.addEventListener('click', function () { plusAction('subscribePlus'); setTimeout(loadOwnership, 400); });
var can = $('lbPlusCancel42'); if (can) can.addEventListener('click', function () { if (window.confirm('Cancel Lumiblox Plus? It stays active until ' + when + '.')) { plusAction('cancelPlus'); setTimeout(loadOwnership, 400); } });
var lob = $('lbPlusLobby42'); if (lob) lob.addEventListener('click', function () {
state.serverCode = Math.random().toString(36).slice(2, 8).toUpperCase(); reportPresence();
var n = $('lbPlusNote42'); if (n) n.textContent = 'Private server (lobby) code: ' + state.serverCode + ' — share it with friends, then Play a game and they can Join you. (Lobby, not a dedicated server.)';
});
var join = $('lbPlusJoin42'); if (join) join.addEventListener('click', function () {
var code = window.prompt('Private server (lobby) code'); if (!code) return;
state.serverCode = code.trim().toUpperCase().slice(0, 24); reportPresence();
var n = $('lbPlusNote42'); if (n) n.textContent = 'Joined lobby ' + state.serverCode + ' — play the same game as the host to squad up.';
});
var saveC = $('lbPlusSaveCustom42'); if (saveC) saveC.addEventListener('click', function () {
if (!window.launcher.savePlusCustom) return;
window.launcher.savePlusCustom({ theme: $('lbPlusTheme42').value, profileHue: Number($('lbPlusHue42').value) }).then(function (r) {
var n = $('lbPlusNote42'); if (r && r.ok) { state.ownership.plus = r.plus; applyPlusTheme(); renderPlusSettings42(); var n2 = $('lbPlusNote42'); if (n2) n2.textContent = r.message; }
else if (n) n.textContent = (r && r.error) || 'Customization could not save.';
}).catch(function () {});
});
}
function closeGearMenu42() { var m = $('lbGearMenu'); if (m) m.classList.remove('on'); var g = $('lbSettings'); if (g) g.setAttribute('aria-expanded', 'false'); }
function toggleGearMenu42() {
var m = $('lbGearMenu'); if (!m) return;
var open = !m.classList.contains('on');
if (open) {
var name = (state.me && state.me.username) || ($('userName') && $('userName').textContent) || 'Account';
var coins = state.ownership.coins;
var h = $('lbGearHead42');
if (h) h.innerHTML = '<b>' + esc(name) + '</b>' + (iAmOwner54() ? ' ' + ownerBadgeHtml54() : '') + (plusActive() ? ' ' + plusBadgeHtml45() : '') +
'<small>' + (typeof coins === 'number' ? coins + ' Coins' : 'Coins') + (plusActive() ? ' · Plus active' : '') + '</small>';
loadOwnership();
}
m.classList.toggle('on', open);
var g = $('lbSettings'); if (g) g.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function logout42() {
closeGearMenu42();
var done = function () {
state.me = null; state.ownership = { coins: null, owned: [], owner: false, signedIn: false, plus: null, transactions: [] };
var lib = $('lbLibrary'); if (lib) lib.style.display = 'none';
var grp = $('lbGroups'); if (grp) grp.style.display = 'none';
['libraryView','storeView','friendsView','newsView','createView','avatarView','downloadsView','settingsView'].forEach(function (id) { var v = $(id); if (v) v.classList.remove('on'); });
var lv = $('loginView'); if (lv) lv.classList.add('on');
var tb = $('topBar'); if (tb) tb.classList.remove('on');
var mn = $('lbMeName'); if (mn) mn.textContent = '';
var soc = $('lbSocList'); if (soc) soc.innerHTML = '<div class="lb-empty">Sign in to see your real friends here.</div>';
renderPlus(); applyPlusTheme();
window.scrollTo(0, 0);
};
if (window.launcher && window.launcher.signOut) window.launcher.signOut().then(done).catch(done);
else done();
}
function buildGearMenu42() {
if ($('lbGearMenu')) return;
var g = $('lbSettings'); if (g) { g.title = 'Account & settings'; g.setAttribute('aria-haspopup', 'menu'); g.setAttribute('aria-expanded', 'false'); }
var m = document.createElement('div'); m.id = 'lbGearMenu'; m.setAttribute('role', 'menu');
m.innerHTML = '<div class="lb-gear-head42" id="lbGearHead42"><b>Account</b></div>' +
[['account','👤','Account'],['settings','⚙','Settings'],['transactions','🧾','Transactions'],['plus','✦','Lumiblox Plus'],['avatar','☻','Avatar'],['downloads','⬇','Downloads'],['security','🛡','Security'],['changelog','📋','News / Update log'],['about','ℹ','About'],['uninstall','🗑','Uninstall Lumiblox']].map(function (x) {
return '<button type="button" role="menuitem" class="lb-gear-item42" data-gear42="' + x[0] + '"><span>' + x[1] + '</span>' + x[2] + '</button>';
}).join('') +
'<div class="lb-gear-sep42"></div>' +
'<button type="button" role="menuitem" class="lb-gear-item42 danger" data-gear42="logout"><span>⎋</span>Log out</button>';
document.body.appendChild(m);
m.addEventListener('click', function (e) {
var b = e.target.closest ? e.target.closest('[data-gear42]') : null; if (!b) return;
var act = b.getAttribute('data-gear42'); closeGearMenu42();
if (act === 'logout') logout42();
else if (act === 'account') {
if (window.launcher && window.launcher.openAccountWebsite) window.launcher.openAccountWebsite();
else openSettings42('account');
}
else if (act === 'settings') openSettings42('appearance');
else if (act === 'transactions') openSettings42('transactions');
else if (act === 'plus') openSettings42('plus');
else if (act === 'security') openSettings42('security');
else if (act === 'changelog') openChangelog47();
else if (act === 'about') openSettings42('about');
else if (act === 'avatar') setTab('avatar');
else if (act === 'downloads') setTab('downloads');
else if (act === 'uninstall') openUninstall54();
});
document.addEventListener('click', function (e) { if (!m.contains(e.target) && e.target !== g) closeGearMenu42(); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeGearMenu42(); });
renderTx42(); renderPlusSettings42();
}

function groupCards47(list) {
return list.map(function (g) {
return '<article class="lb-grp-card" data-group="' + esc(g.id) + '" tabindex="0">' +
'<div class="lb-grp-banner" style="background:' + hueBg34(g.bannerHue, g.iconHue) + '"></div>' +
'<div class="lb-grp-cardbody">' + groupIcon34(g) +
'<div class="lb-grp-cardmain"><h3>' + esc(g.name) + (g.joined ? ' <span class="lb-grp-joined">Joined</span>' : '') + '</h3>' +
'<div class="lb-note">👥 ' + Number(g.memberCount || 0).toLocaleString() + ' members · by ' + esc(g.ownerName || 'Blox') + ownerBadge54({ uid: g.ownerUid }) + '</div>' +
'<p>' + esc(g.description || '') + '</p>' +
(g.shout ? '<div class="lb-grp-shout">📣 ' + esc(g.shout) + '</div>' : '') +
'</div></div></article>';
}).join('');
}
function wireGroupCards47(root) {
(root || document).querySelectorAll('[data-group]').forEach(function (card) {
card.addEventListener('click', function () { openGroup34(card.dataset.group); });
card.addEventListener('keydown', function (e) { if (e.key === 'Enter') openGroup34(card.dataset.group); });
});
}
/* ---- News / Update log: every update, 2.5.28 -> current ---- */
var CHANGELOG47 = [
['2.5.80','CodeQuest app',['New free app CodeQuest: the Coding Platform in Lumiblox - learn to code step by step (websites, Python, games, chess, 3D games) with 400+ free lessons, hints and solutions','Goal form builds your personal lesson path to make your site or game; VS Code-style Files; host projects with their own links; profiles; AI support','80 XP per lesson, 30,000 XP per level, level-up animation every level, glitched version with 200 new lessons after Level 100','Download the CodeQuest pack in the Store to use it']],
['2.5.79','Renamed to Lumiblox + startup fix',['The launcher is now Lumiblox everywhere: Lumiblox.exe, Lumiblox folder and Lumiblox installer - no more Blox Launcher name','Fixed the ICU startup error (Invalid file descriptor to ICU data received): the full download now checks icudtl.dat and language files are included before it ships - if you saw that error, download the full Lumiblox zip/installer again and unzip ALL of it, do not run the .exe on its own','Your account, Coins, Library, owned packs and settings carry over - updates keep working as before']],
['2.5.78','Double-tap to sprint in Blox + Lumilox',['Blox V1.46 and Lumilox V3.25: double-tap W to sprint in every game, including Deadbound Rails','On touch controls, double-push the joystick forward to sprint','Sprint ends when you let go, press S, or press Shift - holding Shift to sprint still works too']],
['2.5.77','Discord in Settings + mobile controls',['The Discord, Tutorials and Daily Game dock buttons are gone - the Discord button is now at the bottom of Settings in Lumiblox, Blox and Lumilox (tutorials and the Daily Game are in its tabs)','Cross-play button removed in Blox and Lumilox - friends and lobbies still work as before','Mobile controls everywhere: PlayForge gets a joystick plus Jump, Sprint and Interact buttons in the editor, playtest and exported games (files and .exe) - Auto/On/Off, size and see-through sliders, left or right side, show or hide buttons, and drag them anywhere with Move controls, saved with your project','Blox and Lumilox: Settings - Mobile controls turns touch controls Auto, On or Off, changes size and opacity, swaps them for left-handed play, shows or hides Jump/Sprint/Interact, and Move controls drags them anywhere, saved on your device','Download the PlayForge pack update (v2.5.0)']],
['2.5.76','Discord, tutorial videos, Daily Game',['Discord first: join the official Blox Discord server (discord.gg/RPfG3xEUyz) from the new Discord button in the launcher, Blox and Lumilox - updates, help, friends and the new game of the day','Tutorial videos: watch how to play, create a game, use PlayForge prompts, style your avatar, add friends/groups and play the Daily Game - animated step-by-step videos you can pause, restart and download','Daily Game: a brand-new playable game every day with its own drawn icon and animated trailer, the same game in Blox, Lumilox and Lumiblox','Download the icon, download the trailer, or copy the Discord post - the daily game is posted to the Discord server every day with its trailer and icon attached']],
['2.5.75','PlayForge maps match your prompt',['Make Anything now builds the game AND the map like your prompt said: say river through the middle, bridge, castle on the right, forest on the left and that is where they go, in 2D and 3D','Genres look and play like themselves: racing gets a track loop with start line, checkpoints and rival cars; farming gets crop rows and a barn; soccer gets a field with goals and a ball; maze, tower climb, obby and horror get their own layouts','Positions and arrangements work: 3 purple dragons in a circle near the castle, 5 pink pigs in a row, golden keys near the flag - and no coins or no enemies really means none','The preview shows a prompt-match checklist so you can see exactly what was understood before you Keep it. Prompt-made things show their name labels in 2D','Download the PlayForge pack update (v2.4.0)']],
['2.5.74','PlayForge Make Anything: prompt makes anything',['PlayForge AI is now Make Anything: ask for ANY game genre (racing, obby, RPG, survival, maze, farming, horror, boss battle, collectathon), object, character, enemy, item, map, UI or animation and it builds it from your prompt, in 2D or 3D','Say it how you want it: a giant purple dragon that chases me and says Roar, 3 rockets, a golden key worth 200 points, a bouncing rainbow unicorn, hero is a knight with a crown, UI says Harvest time, win at 500 points, collect everything, 60 seconds','Even made-up things work: ask for a wobblefrump and it appears in your game, named and collectible. Colors, sizes (giant/tiny), behaviors and animation (spinning, bouncing, floating, rainbow, dancing) all come from your words','Preview first, Keep or Revert, Another version, Undo AI change - same as before. It all runs on your device: no account, no key, nothing sent anywhere','Download the PlayForge pack update (v2.3.0)']],
['2.5.73','PlayForge export .exe + bigger maps + AI complete games',['Export now gives you the game FILES and a Windows .exe in one zip: unzip, double-click the .exe and your game runs in its own window (the game is packed inside the .exe, so it works on its own too)','Inside the zip: the .exe, index.html + game.js for browsers, project.json to import back into PlayForge, assets/icon.svg and a README with controls. HTML-only export is still there. The .exe is unsigned, so SmartScreen may warn once','Bigger maps: 2D width/height sliders + Small/Medium/Large/Huge presets (up to 80x32 tiles) with a camera that follows your hero, pan by dragging empty space or scrolling; 3D world size up to 40x40','AI Map Helper can now make a COMPLETE game from one prompt - ask for "a complete game with 3 levels" and it builds levels that get harder, enemies, collectibles, score/health/timer UI, win/lose rules and a boss on the last level (2D and 3D)','Download the PlayForge pack update (v2.2.0)']],
['2.5.72','Hexfall blocky sorcerer characters',['Hexfall characters redrawn chunky and blocky with original anime-sorcerer style: square heads, spiky/swept/messy/long/topknot hair, headbands and faces','High-collar uniform jackets with belts, chest emblems, baggy pants and blocky shoes, plus glowing energy auras that flare while charging abilities','Every character has their own look (Void Adept white spiky hair, Storm Monk gold, Shadow Weaver black, Ember Ronin topknot, Frost Oracle long ice hair, Solar Paladin sunfire) and the M menu now shows a drawn preview of each','Fighter NPCs and ragdoll dummies wear their own sorcerer uniforms too — no more plain stick figures','Download the Hexfall pack update (v2.1.0)']],
['2.5.71','Hexfall Ragdoll Sandbox v2 — abilities, progression, raids',['Hexfall upgraded from gameplay research: Z/X/C/V abilities tap or hold to charge (hold X for a vortex pull), Q dash, E opens chests/gifts, R reset, G cycles weapons','M character menu and N sandbox tools: spawn dummies/fighters/buildings/trees/chests/gifts, clear, freeze, low gravity, heal, slow-mo','Coins, XP and levels saved on your device — level up to unlock 6 characters, 4 weapons (Hex Blade, Void Staff, Nova Cannon) and 6 maps','Missions plus a daily mission with claimable coin/XP rewards','Destructible 3D buildings and trees, fighter NPCs that chase, punch and shoot back, 3-wave raids with a boss, chests and gift drops','More 3D: orbit camera (arrow keys / right-drag), thicker arena, skyline ring, window-lit buildings','Download the Hexfall pack update (v2.0.0)']],
['2.5.70','PlayForge AI Map Helper + smooth 3D + terrain brush',['New ✨ AI Map Helper in PlayForge (2D and 3D): describe the game you want - "snowy forest with 12 coins, chasing enemies, a bridge and a timer", "3D pirate island with a castle" - and it builds or edits the map for you: theme, layout, objects, terrain, UI and behaviors','Preview first with a summary, then Keep, Revert, Another version, or Undo the AI change; example prompts built in; runs on your device, no account or key','PlayForge 3D is smooth and rounded now, not blocky: capsule characters with sphere heads, sphere trees, cone-roof round houses, cylinder coins, soft shading and rounded terrain','More depth: soft blob shadows, height-shaded layered terrain on a floating-island strata base, animated water, distant snow mountains, props sit on hills, camera View presets (orbit/top/close/far/low) and smooth playtest camera follow','Terrain brush: Paint / Raise / Lower / Smooth - click-hold and drag, brush size + strength sliders, smooth falloff under the cursor','Undo/Redo buttons + Ctrl+Z / Ctrl+Y for terrain and edits in 3D; 2D painting got a brush-size slider with soft edges','Download the PlayForge pack update']],
['2.5.69','Hexfall Ragdoll Sandbox',['New free game Hexfall Ragdoll Sandbox: original cursed-energy sandbox - Q Crimson Repulsion, E Azure Pull, R Violet Nova, F Domain Arena','Ragdoll dummies with real joint physics: launch, grab and throw them, spawn up to 60, giant dummies unlock at milestones','4 maps (Neon Dojo, Sky Ruins, Void Arena, City Rooftops), 4 characters/techniques, milestones, barrels/trampolines/walls, gravity and launch-power sliders, slow-mo','Download the Hexfall pack in the Store to play; standalone page too']],
['2.5.68','PlayForge 3D game maker',['PlayForge is now a 3D game maker too - tap 3D Maker for a real 3D editor: drag to orbit, scroll to zoom, click objects to select, Move Object and Paint Ground tools','Add 18 kinds of 3D things (characters, enemies, blocks, platforms, ramps, trees, houses, castles, cars, coins, gems, springs, portals, goal flags), paint terrain tiles and raise/lower hills, change the sky','Tell any 3D object what to do in plain English (chase the player, follow me, spin and bounce, collect for 50 points, say Hi) or with behavior blocks - parsed on your device, no code','Customize characters (colors, hats, faces, quick looks, size), add score/health/timer/text/button UI, keyframe animation with Bounce/Spin/Float/Slide presets','Third-person playtest: WASD move, drag to look, Space jump, Shift run, collect coins, springs, portals and goal flag; export a standalone 3D HTML game anyone can open','2D maker unchanged, templates (3D Coin World, Treasure Island) and Maintenance Bot included; download the PlayForge pack update']],
['2.5.67','PlayForge no-code game maker',['New app PlayForge: make your own games without code - add heroes, enemies, coins, blocks, trees and portals, paint tile maps (grass/brick/ice/water/lava), customize your character and add score/health/timer UI','Tell any object what to do in plain English (move left and right, follow the player, spin and bounce, say Boo) or with behavior blocks - parsed on your device, no account or API key','Easy animation: keyframe timeline with Bounce/Float/Spin/Pop presets, 4 playable templates, playtest instantly, export a standalone HTML game anyone can open','Maintenance Bot built in: bug checker and diagnostics with one-click safe fixes, update checker, copy/download auto-report']],
['2.5.66','Bloxnite: Floodrise season',['New original flooded-island season: the island starts flooded and the water recedes in 4 stages all match, exposing land and loot','9 original flooded zones, driveable boats, rideable loot sharks (E), whirlpool launches, floating loot and chests','Charge scattergun (hold to charge), signal flare marks BOTs, 8 marauder BOTs guarding zones, build walls/ramps and edit them (F/G/V), storm phases, 49 labelled BOTs','8 new Floodrise cosmetics in Bloxnite Launcher Locker/Shop and a Floodrise season card; standalone web build too','Flooded-map themes only: original names, map, art and cosmetics - no Epic assets']],
['2.5.65','Bloxnite Launcher Retrac-style look + detailed cosmetics',['Dark-purple sidebar, character hero, season/locker/match widgets and friends rail inspired by Retrac launcher layout, with original Bloxnite branding','30 original cosmetics: outfits, back bling, gliders, pickaxes, emotes, wraps, contrails and lobby track with sets, styles, descriptions and reactive notes','Locker loadout slots, search/type filter/sort and detail previews; Item Shop Featured + Daily sections, refresh countdown, search and rarity/type filters','Fortnite-style presentation only: no copied Epic assets or cosmetic names']],
['2.5.65','Bloxnite Launcher uploads + server',['Drag-and-drop upload in Bloxnite Launcher: your own games, apps (exe/zip/html), packs, cosmetics and images with name/icon, library, preview and storage on your device','HTML games/apps play sandboxed, zip packs play their index.html, exe apps download to launch on Windows (browsers cannot run exe)','New free Bloxnite Server (server/ files): accounts, locker sync, item shop, matchmaking queue and lobby codes - Epic-backend-style for Bloxnite, honest limits in README','Original only: no Epic game files, no backend bypass, Fortnite builds never run']],
['2.5.63','Bloxnite Launcher',['New app Bloxnite Launcher: a Retrac-style home for Bloxnite in the Store - Play, Locker, Item Shop, News and Settings','Seasons/builds list (Top Secret, classic Bloxnite, Lumiblox packs) with Verify files, original cosmetics locker and daily item shop','Discord login option (identify only, your own Client ID) or guest - never a password','Original only: no Epic game files, no backend bypass, not made by Retrac','Standalone bloxnite-launcher.html file too']],
['2.5.62','Code Practice EXPERT: harder challenges',['Code Practice is harder: 12 new EXPERT challenges (levels 5-7), 28 total','Multi-bug hunts: three or four bugs hiding in one program — cart math, heap safety, iterators, async pile-ups, inventory, linked lists','Build-a-game-from-scratch: grid mover with walls and coins, BFS pathfinding, combat class, a full platformer engine tick, clamp + RAII','Less help: ONE hint per challenge (expert hint costs 100 points) and expert test details are hidden','Still 5:00 per challenge, still edit the code yourself; expert passes pay bonus points; finish all 28 to earn 250 Coins']],
['2.5.61','Code Practice: edit the code, 5 minutes, make your own',['Code Practice rebuilt the right way: no multiple choice — you edit the broken code yourself in a real editor with line numbers and Tab indent','5 minutes per challenge: lesson first, then fix JavaScript, C and C++ code, press Run to see output, Check tests to pass','JavaScript really runs; C/C++ is checked by code tests (no compiler in the browser)','New free editor: make your own code with JavaScript/C/C++ templates, run it, save it on this device','16 challenges, hints, score, streaks, lives; finish all 16 to earn 100 Coins; trailer updated']],
['2.5.60','Store together + Code Practice code trainer',['Every game and app is now in one Store grid together — no separate sections or categories; search and sort (Name / Price) stay','New app Code Practice: learn complicated code under pressure — 18 timed debugging challenges in JavaScript, C and C++ across 6 levels, with lessons, hints, score, streaks and lives','Code Practice trailer on its Store page; Coming Soon with countdown until Dec 22, 2026 5:07 PM MST, then it unlocks automatically; standalone file too; finish all 18 to earn 100 Coins','Blox and Lumilox are still apps in the Store and their games stay inside them; premium Coin prices and Add to Library unchanged']],
['2.5.59','News backfilled + owner Code in Settings',['News now records every Lumiblox update: 2.5.48 to 2.5.59 backfilled in the News tab and news feed, and the gear menu item is renamed News / Update log','Every future update is recorded in News automatically from this update log — packaging now fails if a version has no News entry','Owner-only Code in Settings: view/edit launcher and pack code files, preview a diff (sandboxed render for HTML/CSS) before submitting','Code submit saves a local override + draft on this computer with a backup and can export the file — it never overwrites the installed app and does not push to GitHub (no token)','Code viewer explains files in plain English: what the file is for, its sections/functions, click/hover a line for an auto-generated explanation, and search to jump to a function','Code is invisible to every other account']],
['2.5.58','Launcher update fixed',['Fixed the launcher update failing since 2.5.54 — the update patch contained installer files the updater does not allow, so it refused to install and you stayed on 2.5.53','This update installs normally and includes everything from 2.5.54 to 2.5.57: owner Blox logo, custom installer/uninstall popup, quality pass, realistic graphics, animated characters and the Exile organic map','The custom installer still comes with the full download','Crosshair Studio: move the crosshair up/down/left/right with sliders or arrow keys — position saved, pinned overlay moves live','Library: click a game to download it if it is not downloaded, or play/open it if it is — right-click for details']],
['2.5.57','Animated characters in every game + Exile organic map',['Every launcher game now animates its characters: walk/run/sprint cycles with planted feet and bending knees, jump/fall/land, crouch, dodge, attack, shooting recoil, reload, interact, idle breathing, head look and leaning into turns','Animation follows each character\'s real movement and actions — gameplay, Coins and wins unchanged','Exile Realms: zones and world map redrawn as organic landmasses with irregular coasts/cliffs, terrain shading and winding paths instead of rectangles','Download the pack update for each game']],
['2.5.56','Realistic graphics in every game',['Every launcher game got a realistic-graphics upgrade: PBR-style materials, dynamic sun lighting, soft shadows, sky/clouds/haze, fog, reflections and gloss, detailed terrain and characters','Post effects: bloom-style glow, colour grade/tonemap and vignette','New Settings → Appearance → Graphics quality: Low / Medium / High (default) / Ultra — Ultra looks best, Low runs fastest','Gameplay, Coins and wins unchanged — download the pack update for each game']],
['2.5.55','Quality pass on every launcher game',['Every launcher game got a visual quality pass: lighting/fog/color grade, particles, animation, HUD glow/readability, terrain/scene and character detail','Astra/Breakout/Deadbound/Driftbreath/Emberfall/Summit/Turbo v2.1.1, Top Secret v1.1.1, Dungeon/Mech/Pirate/Realm/Zombie v1.0.2, Valor/Tumble/Apex/Star v1.0.3, Bloxnite v2.1.2; Exile verified','Gameplay, Coins and wins unchanged — download the pack update for each game']],
['2.5.54','Owner tag is the Blox logo',['The owner tag beside the owner username is now the Blox logo icon only — no OWNER words (hover/tap shows Owner)','Shows beside the owner name in the header, gear menu, Settings, Avatar, friends, groups and chat, and on the Lumiblox website account/profile','Group Owner roles and Creator Studio OWNER ONLY labels stay as they are','Custom Lumiblox installer: pick folder + desktop/Start Menu shortcuts, installs for your account only (no admin password)','Uninstall popup in the gear menu + custom uninstaller that asks keep or delete downloaded games/settings; account/Coins stay online','Honest: the installer is unsigned, so Windows SmartScreen may still warn — a signing certificate costs money; no fake bypass']],
['2.5.53','Email is the first-choice 2FA',['Email is now the first choice for 2FA: when security settings are locked, a sign-in link is emailed to your account email automatically — open it to unlock','Authenticator app is the second choice, SMS text is third (still pending a texting provider, no texts sent or faked)','Resend button on the lock screen if the email does not arrive']],
['2.5.52','Account tabs + email/SMS 2FA options',['Your account page on the Lumiblox website is split into separate tabs — Overview, Profile, Privacy, Plus, Library, Transactions, Recovery, Security and Danger each show on their own','Email can be a 2FA method: Firebase emails a real sign-in link to unlock security settings','SMS 2FA: save your mobile number now — sending texts is pending a texting provider (no free SMS sender), so no texts are sent or faked yet','Authenticator 2FA still works as before']],
['2.5.51','Plus saving fixed + organized account page',['Fixed Lumiblox Plus saving failing with an invalid huge number error — corrupt Coins/Plus/transaction values are now repaired and clamped when saving, in the launcher and on the account page','Your account page on the Lumiblox website is organized into sections (Overview, Profile, Privacy, Plus, Library, Transactions, Recovery, Security, Danger) with a sticky section menu']],
['2.5.50','Account page: everything changeable + 2FA-gated security changes',['Your account page on the Lumiblox website now lets you change everything on your account','Changing your email or password, or your 2FA settings, asks for your 2FA code first when 2FA is enabled']],
['2.5.49','Account opens on the Lumiblox website',['Gear menu Account now opens your account page on the Lumiblox website in your browser','Sign in there with the same Blox account: profile, Coins, Lumiblox Plus, transactions and owned library games','Settings, Transactions and Plus controls stay in the launcher too','Exile Realms v3.1.0 fidelity pass: PoE2-style HUD (life/ES + mana/spirit orbs, XP bar, skill bar, charms, quest tracker, boss stun bar), Tab overlay map, Esc pause, dodge/sprint + red-flash unblockable rules, loot labels (Alt/Z), uncut gems + engraving + socket orbs, passive-tree search, inventory paper doll + tooltips, character attributes/resistances']],
['2.5.48','Exile Realms: story, terrain and worlds like PoE2',['Campaign rebuilt in the PoE2 shape: 6 acts / 18 connected zones — wreck-beach opening, town camp per act (Wrecklight Camp, Gullrock Harbour, Gatehouse Refuge...), gated boss arenas','New worlds: Shattered Isles, Ashen Capital, Gilded Catacombs, Solar Basilica, Dreaming Expanse, Mirror of Sorrows, Nexus of the Hollow Crown','Biome terrain: mud pools, desert dunes, jungle, city cobbles, crypt tiles, dream veins, shore waterlines, wrecks/tents/statues/crystals/palms/cacti, distant ruins and spires','NPC story arcs continue (Mara, Ilse, Wren, Corvane, the Last Lantern); 6 act bosses ending with the Hollow Sovereign; Atlas after Act VI','World map + quests panel now show all 18 zones']],
['2.5.47','Exile Realms full campaign + Groups typing fix + update log',['Exile Realms story mode: 3 acts / 9 connected zones, story quests, NPC dialogue + cutscene cards, act bosses (Vaelith, Sister Vane, Kaelith)','M opens the world map: waypoints, free fast travel, quest markers, endgame Atlas tiers 1-5 after the campaign','Top tab bar in Exile Realms: Map / Quests / Skills / Inventory / Passives / Character (also M/J/G/I/P/U)','Death respawns at the zone waypoint (-10% gold) instead of ending the run; campaign progress saves','Groups typing hardened: search no longer rebuilds the input per keystroke, async loads never rebuild under a focused text field, game keys ignore text fields','Visual polish: Exile vignette/fog/embers + flagship pack quality pass','This update log (gear menu + version button) lists every update']],
['2.5.46','Plus controls removed from Library',['Lumiblox Plus panel removed from Library; Plus lives in Settings → Lumiblox Plus + gear menu']],
['2.5.45','Icon-only Plus badge + Store/Library persistence + Plus settings tab',['Plus badge is the Lumiblox logo + plus icon, no words, beside usernames','All 21 launcher games/apps in Store by default; added games stay in Library through undownload/restart/update','Lumiblox Plus tab in Settings: features, status, subscribe/cancel/restart, private servers, customization']],
['2.5.44','Exile terrain + dark-block fix in all games',['Exile Realms rolling terrain, path, cliffs, scatter in all zones','Fixed dark navy block hiding gameplay in 10 WebGL games (transparent HUD canvas)','Games no longer bleed into each other when switching']],
['2.5.43','Exile Realms free pack',['Dark action-RPG: 6 classes + ascendancies, 160+ node passive tree, skill gems + supports, spirit auras, dodge roll, flasks, rarity loot, boss']],
['2.5.42','Gear menu + Transactions/Plus pages + Logout',['Settings gear opens menu: Account, Settings, Transactions, Lumiblox Plus, Avatar, Downloads, Security, About, Log out','Logout lands on login/sign-up page; old Account/Sign out buttons removed','Transactions page shows Coins purchases']],
['2.5.41','All 8 free-game packs',['Valor Arena, Star Dungeon, Apex Drift, Realm Racers, Dungeon Delvers, Mech League, Pirate Tides, Zombie Outbreak — free, 3D, download-to-play']],
['2.5.40','Store = launcher-native only + Tumble Beans',['Store shows launcher games/apps only (no Blox games); Blox/Lumilox stay as apps','Tumble Beans obstacle race: 23 BOT beans, qualifying rounds, crown final']],
['2.5.39','Plus badge by username + owner pays for Plus',['Plus badge beside username in launcher, Blox and Lumilox','Owner pays 1,000 Coins/month for Plus like everyone; owner games stay free']],
['2.5.38','Premium games cost Coins + Lumiblox Plus',['Some premium launcher packs cost 75-250 Coins; rest free; undownload keeps owned','Lumiblox Plus: 1,000 Coins/month, +100 monthly grant, 25% off games, private-server lobbies, customization, badge','Groups typing draft/focus restore']],
['2.5.37','Creator Studio in Create tab + Blox install/play fix',['Owner-only Creator Studio moved into Create tab','Fixed Blox install/play blocked after multi-file update; Play installs first','Pack download cancel; uninstall removes files and re-locks Play']],
['2.5.36','Black chat fix + owner Creator Studio',['Chat pop-out files missing from patches fixed; error + Try again instead of blank','Owner-only Creator Studio: upload packs, edit page/sections/character, publish to Library, export']],
['2.5.35','Bloxnite: Top Secret season',['Original spy-season battle royale pack + web page, true WebGL 3D, vaults/keycards/mythics, free 100-tier pass']],
['2.5.34','Groups + cross-app friends sync',['Roblox-style Groups: roles/ranks, shout, wall, members, group games/store, create 100 Coins','Friends sync with Blox/Lumilox: requests, presence, Join, DMs']],
['2.5.33','Auto-fullscreen + all-3D packs + native code',['Games auto-fullscreen (Settings toggle), packs v2.1.0','Real C/C++ compiled to WebAssembly doing steering/friction/zone work']],
['2.5.32','Launcher games rebuilt to match their genres',['Bloxnite building/storm, Turbo boost/flip, Summit abilities, Emberfall, Breakout, Astra, Driftbreath, Deadbound mechanics/HUDs']],
['2.5.31','Update pop-ups + Lumicode',['Launcher/pack updates pop up: Update Now / Remind in 1 hour / Later, progress, Restart — no silent updates','Lumicode VS Code-style editor app, download-to-use']],
['2.5.30','Download each game first',['Games start NOT DOWNLOADED; download with progress/size, uninstall re-locks Play']],
['2.5.29','Lumiblox logo redesign',['Gold crescent cradling isometric block logo + icons']],
['2.5.28','Lumiblox rename + Epic-style library',['Launcher renamed Lumiblox, Epic-style Store/Library, pop-out chat window, original versions of Epic-photo games']]
];


/* ---- v2.5.59 News: every update in the News tab too ----
   CHANGELOG47 is the single source: the News view merges these
   entries (ids launcher-<version>) with the live/bundled news.json
   feed, deduped by id, so an update can never be missing from News
   as long as it is in the update log. Dates only where RECORD.md
   gives them (2.5.35-2.5.47 Dec 21, 2.5.48-2.5.54 Dec 21,
   2.5.55-2.5.59 Dec 22); older entries show no date rather than a
   made-up one. Packaging runs check-news.js, which fails the build
   if the current version has no entry here and in news.json. */
var NEWS_DATES59 = { '2.5.80':'2026-12-28', '2.5.79':'2026-12-23', '2.5.78':'2026-12-23', '2.5.77':'2026-12-23', '2.5.76':'2026-12-22', '2.5.35':'2026-12-21','2.5.36':'2026-12-21','2.5.37':'2026-12-21','2.5.38':'2026-12-21','2.5.39':'2026-12-21','2.5.40':'2026-12-21','2.5.41':'2026-12-21','2.5.42':'2026-12-21','2.5.43':'2026-12-21','2.5.44':'2026-12-21','2.5.45':'2026-12-21','2.5.46':'2026-12-21','2.5.47':'2026-12-21','2.5.48':'2026-12-21','2.5.49':'2026-12-21','2.5.50':'2026-12-21','2.5.51':'2026-12-21','2.5.52':'2026-12-21','2.5.53':'2026-12-21','2.5.54':'2026-12-21','2.5.55':'2026-12-22','2.5.56':'2026-12-22','2.5.57':'2026-12-22','2.5.58':'2026-12-22','2.5.59':'2026-12-22','2.5.60':'2026-12-22','2.5.61':'2026-12-22','2.5.62':'2026-12-22','2.5.63':'2026-12-22','2.5.65':'2026-12-22','2.5.66':'2026-12-22','2.5.67':'2026-12-22','2.5.68':'2026-12-22','2.5.69':'2026-12-22','2.5.70':'2026-12-22','2.5.71':'2026-12-22','2.5.72':'2026-12-22','2.5.73':'2026-12-22','2.5.74':'2026-12-22','2.5.75':'2026-12-22' };
window.LUMIBLOX_NEWS59 = CHANGELOG47.map(function (e) {
return { id: 'launcher-' + e[0], title: 'Lumiblox ' + e[0] + ' — ' + e[1],
  body: e[2].join(' • '), date: NEWS_DATES59[e[0]] || '', tag: 'Lumiblox', link: '', image: '' };
});

/* ---- v2.5.59 owner-only Code in Settings ----
   Same owner gate as Creator Studio (owner UID only, via
   iAmOwner54; main.js re-checks authState.uid on every IPC call).
   The section is injected only for the owner and removed for
   everyone else, so other accounts never see it. Submit writes a
   local override + draft under userData (code-overrides/ and
   code-drafts/) with a backup of any previous override — it never
   overwrites the installed app, and nothing is pushed to GitHub
   (that needs a token; export the file to ship it in an update). */
var code59 = { file: '', original: '' };
function codeNote59(t) { var n = $('lbCodeNote59'); if (n) n.textContent = t; }
function codeDraftKey59(f) { return 'lumiblox28.codeDraft59.' + f; }
function syncCode59() {
var side = document.querySelector('.set-side23'), panels = document.querySelector('.set-panels23');
if (!side || !panels) return;
var btn = $('lbCodeBtn59'), panel = $('lbCodePanel59');
if (!iAmOwner54()) { if (btn) btn.remove(); if (panel) panel.remove(); return; }
if (btn && panel) return;
btn = document.createElement('button');
btn.type = 'button'; btn.className = 'set-side-btn23'; btn.id = 'lbCodeBtn59';
btn.setAttribute('data-sec23', 'code'); btn.setAttribute('role', 'tab'); btn.setAttribute('aria-selected', 'false');
btn.innerHTML = '<span class="ico" aria-hidden="true">💻</span>Code (owner)';
side.appendChild(btn);
panel = document.createElement('section');
panel.className = 'set-panel23'; panel.id = 'lbCodePanel59';
panel.setAttribute('data-panel23', 'code'); panel.setAttribute('aria-label', 'Code (owner)');
panel.innerHTML = '<h3 class="set-panel-title23">💻 Code (owner only)</h3>' +
'<p class="set-panel-sub23">View and edit launcher and pack code files. Preview shows a diff (and a sandboxed render for HTML/CSS) before you submit. Submit saves a local override + draft on this computer with a backup — it does <b>not</b> overwrite the installed app and does <b>not</b> push to GitHub (no token). Export the file to ship it in an update. Secrets/tokens are never listed.</p>' +
'<div class="acct-card">' +
'<div class="lb-row"><label>File <select id="lbCodeFile59"></select></label>' +
'<button class="lb-ghost" id="lbCodeReload59" type="button">Reload file</button></div>' +
'<textarea id="lbCodeEdit59" class="lb-code-edit59" spellcheck="false" aria-label="Code editor"></textarea>' +
'<div class="lb-note" id="lbCodePurpose59"></div>' +
'<div class="lb-row"><label>Search functions/sections <input id="lbCodeSearch59" type="search" placeholder="e.g. loadNews"></label></div>' +
'<div id="lbCodeOutline59" class="lb-code-outline59"></div>' +
'<div class="lb-note" id="lbCodeExplain59">Click or hover a line in the code for a plain-English explanation (auto-generated, may be wrong — the code is the truth).</div>' +
'<div class="lb-row">' +
'<button class="lb-ghost" id="lbCodePreview59" type="button">Preview</button>' +
'<button class="lb-ghost" id="lbCodeDraft59" type="button">Save draft</button>' +
'<button class="lb-play" id="lbCodeSubmit59" type="button">Submit (local override)</button>' +
'<button class="lb-ghost" id="lbCodeExport59" type="button">Export file</button></div>' +
'<div class="lb-note" id="lbCodeNote59"></div>' +
'<pre id="lbCodeDiff59" class="lb-code-diff59" style="display:none"></pre>' +
'<iframe id="lbCodeFrame59" class="lb-code-frame59" sandbox="" title="Sandboxed preview" style="display:none"></iframe>' +
'</div>';
panels.appendChild(panel);
btn.addEventListener('click', function () {
document.querySelectorAll('.set-side-btn23').forEach(function (b) {
var on = b === btn; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
document.querySelectorAll('.set-panel23').forEach(function (p) {
p.classList.toggle('on', p === panel); });
});
$('lbCodeFile59').addEventListener('change', function () { loadCodeFile59(this.value); });
$('lbCodeReload59').addEventListener('click', function () { if (code59.file) loadCodeFile59(code59.file, true); });
$('lbCodeEdit59').addEventListener('input', function () {
if (code59.file) { try { localStorage.setItem(codeDraftKey59(code59.file), this.value); } catch (e) {} } });
$('lbCodeSearch59').addEventListener('input', function () { renderCodeOutline59(this.value); });
$('lbCodeSearch59').addEventListener('keydown', function (e) {
if (e.key === 'Enter') { var first = document.querySelector('#lbCodeOutline59 [data-code-jump59]');
if (first) first.click(); } });
var editEl59 = $('lbCodeEdit59');
var explainAt59 = function () { explainCodeLine59(editEl59.selectionStart || 0); };
editEl59.addEventListener('click', explainAt59);
editEl59.addEventListener('keyup', explainAt59);
editEl59.addEventListener('mousemove', function (e) {
var lh = 19.4, rect = editEl59.getBoundingClientRect();
var line = Math.floor((e.clientY - rect.top - 12 + editEl59.scrollTop) / lh);
if (line >= 0 && line !== code59.hoverLine) { code59.hoverLine = line; explainCodeLine59(null, line); } });
$('lbCodePreview59').addEventListener('click', previewCode59);
$('lbCodeDraft59').addEventListener('click', function () {
if (!code59.file) return;
try { localStorage.setItem(codeDraftKey59(code59.file), $('lbCodeEdit59').value);
codeNote59('Draft saved on this computer for ' + code59.file + '.'); }
catch (e) { codeNote59('Draft could not save (storage full?).'); } });
$('lbCodeSubmit59').addEventListener('click', submitCode59);
$('lbCodeExport59').addEventListener('click', exportCode59);
loadCodeFiles59();
}
function loadCodeFiles59() {
var sel = $('lbCodeFile59'); if (!sel) return;
var fallback = ['lumiblox.js','launcher.html','lumiblox.css','main.js','launcher-preload.js','news.json','package.json','packs/packs.json'];
var fill = function (files) {
sel.innerHTML = files.map(function (f) {
var p = typeof f === 'string' ? f : f.path;
var sz = (f && f.size) ? ' (' + fmtSize(f.size) + ')' : '';
return '<option value="' + esc(p) + '">' + esc(p + sz) + '</option>'; }).join('');
if (files.length) loadCodeFile59(typeof files[0] === 'string' ? files[0] : files[0].path);
};
if (window.launcher && window.launcher.codeList) {
window.launcher.codeList().then(function (r) {
if (r && r.ok && r.files && r.files.length) fill(r.files);
else { codeNote59((r && r.error) || 'Could not list code files.'); fill(fallback); }
}).catch(function () { fill(fallback); });
} else fill(fallback);
}
function loadCodeFile59(file, fresh) {
if (!file) return;
code59.file = file;
var sel = $('lbCodeFile59'); if (sel) sel.value = file;
var done = function (content, note) {
code59.original = content;
var draft = null;
if (!fresh) { try { draft = localStorage.getItem(codeDraftKey59(file)); } catch (e) {} }
$('lbCodeEdit59').value = (draft != null && draft !== content) ? draft : content;
var d = $('lbCodeDiff59'); if (d) { d.style.display = 'none'; d.textContent = ''; }
var fr = $('lbCodeFrame59'); if (fr) { fr.style.display = 'none'; fr.removeAttribute('srcdoc'); }
analyzeCode59(file, content);
codeNote59(note || (draft != null && draft !== content
? 'Loaded ' + file + ' — your saved draft is in the editor (Reload file discards it).'
: 'Loaded ' + file + '.'));
};
if (window.launcher && window.launcher.codeRead) {
codeNote59('Loading ' + file + '…');
window.launcher.codeRead({ path: file }).then(function (r) {
if (r && r.ok && typeof r.content === 'string') done(r.content);
else codeNote59((r && r.error) || ('Could not read ' + file + '.'));
}).catch(function () { codeNote59('Could not read ' + file + '.'); });
} else codeNote59('Code files can only be read inside the Lumiblox app.');
}

/* Plain-English Code viewer (2.5.59): heuristic only — purpose
   from the file name + its own header comment, sections/functions
   found by pattern matching, line explanations generated from
   simple rules. Labelled auto-generated; the code is the truth. */
var CODE_PURPOSE59 = {
'lumiblox.js': 'The Lumiblox shell: Store/Library/Groups/News screens, gear menu, Plus, update log and this Code viewer.',
'launcher.html': 'The launcher page itself: login, Store, Friends, News, Create, Avatar, Downloads and Settings screens and their logic.',
'main.js': 'The Electron main process: windows, sign-in, downloads, updates, packs and every IPC handler the page calls.',
'launcher-preload.js': 'The bridge between the page and main.js: the list of window.launcher calls the page is allowed to make.',
'lumiblox.css': 'Lumiblox styling: colours, layout and components for the shell screens.',
'news.json': 'The News feed data: headline items shown in the News tab (bundled copy; the live copy is in the repo).',
'package.json': 'App name/version and packaging settings. The version here is what updates compare against.',
'check-news.js': 'Packaging gate: fails the build if the current version has no News / Update log entry.',
'creator-studio.js': 'Owner-only Creator Studio: upload and publish your own launcher games.',
'social.js': 'Friends, groups, chat, Coins/Plus ownership and launcher-game data against the Blox backend.',
'auth.js': 'Sign-in/session handling against the Blox account backend.',
'selfupdate.js': 'Launcher self-update: validates and applies update patches safely with backup/rollback.',
'builtin-games.js': 'Built-in game definitions shipped with the launcher.',
'chat.html': 'The pop-out chat window page.',
'update.js': 'Update checking/download logic.',
'update-popup.js': 'The update pop-up (Update Now / Remind in 1 hour / Later).'
};
function codePurpose59(file, content) {
var base = file.split('/').pop();
var purpose = CODE_PURPOSE59[file] || CODE_PURPOSE59[base] ||
(/^packs\//.test(file) ? 'A launcher game pack: the game code that runs when this pack is downloaded and played.' :
 /^lumicode\//.test(file) ? 'Part of Lumicode, the built-in code editor app.' :
 'A Lumiblox code file.');
var head = content.split('\n').slice(0, 12).join(' ');
var m = head.match(/\/\*+([\s\S]*?)\*\//) || head.match(/<!--([\s\S]*?)-->/);
var header = m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 220) : '';
return purpose + (header ? ' File header says: “' + header + '”' : '');
}
function plainName59(name) {
var verbs = { load:'loads', render:'draws/shows', open:'opens', close:'closes', save:'saves',
show:'shows', hide:'hides', build:'builds', create:'creates', update:'updates', check:'checks',
get:'gets', set:'sets', handle:'handles', wire:'connects up', sync:'keeps in sync',
apply:'applies', fetch:'fetches', send:'sends', play:'plays', buy:'buys', add:'adds',
remove:'removes', delete:'deletes', start:'starts', stop:'stops', init:'sets up',
explain:'explains', preview:'previews', submit:'submits', export:'exports', diff:'compares',
analyze:'analyses', jump:'jumps to', search:'searches', list:'lists', read:'reads', write:'writes' };
var words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ')
.toLowerCase().replace(/\d+$/, '').trim().split(' ').filter(Boolean);
if (!words.length) return '';
var first = verbs[words[0]];
return first ? (first + (words.length > 1 ? ' ' + words.slice(1).join(' ') : ''))
: ('does “' + words.join(' ') + '”');
}
function analyzeCode59(file, content) {
code59.analysis = { sections: [], functions: [] };
var lines = content.split('\n');
for (var i = 0; i < lines.length; i++) {
var line = lines[i];
var sec = line.match(/\/\*\s*-{2,}\s*(.+?)\s*-{0,}\s*\*\//) ||
line.match(/^\s*\/\/\s*-{2,}\s*(.+?)\s*-{2,}\s*$/) ||
line.match(/<!--\s*-{0,}\s*(.+?)\s*-{0,}\s*-->/);
if (sec && sec[1].length > 3 && sec[1].length < 120)
code59.analysis.sections.push({ name: sec[1].trim(), line: i });
var fn = line.match(/^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/) ||
line.match(/^\s*(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\s*)?\(([^)]*)\)\s*(?:=>|\{)/);
if (fn) {
var desc = '';
for (var j = i - 1; j >= Math.max(0, i - 4); j--) {
var c = lines[j].match(/^\s*\/\/\s*(.+)$/) || lines[j].match(/\/\*\s*(.+?)\s*\*\//);
if (c && c[1].length > 8) { desc = c[1].trim().slice(0, 160); break; }
if (lines[j].trim()) break;
}
code59.analysis.functions.push({ name: fn[1], args: fn[2].trim(), line: i,
desc: desc || ('Auto-guess from the name: ' + plainName59(fn[1]) + '.') });
}
}
var p = $('lbCodePurpose59');
if (p) p.textContent = 'What this file is for: ' + codePurpose59(file, content);
renderCodeOutline59(($('lbCodeSearch59') || {}).value || '');
}
function renderCodeOutline59(q) {
var el = $('lbCodeOutline59'); if (!el || !code59.analysis) return;
q = (q || '').trim().toLowerCase();
var secs = code59.analysis.sections.filter(function (s) { return !q || s.name.toLowerCase().indexOf(q) !== -1; });
var fns = code59.analysis.functions.filter(function (f) {
return !q || f.name.toLowerCase().indexOf(q) !== -1 || f.desc.toLowerCase().indexOf(q) !== -1; });
var row = function (kind, name, line, desc) {
return '<button type="button" class="lb-code-jump59" data-code-jump59="' + line + '">' +
'<b>' + esc(kind) + ' ' + esc(name) + '</b> <small>line ' + (line + 1) + '</small><span>' + esc(desc) + '</span></button>'; };
el.innerHTML =
'<div class="lb-note">Sections (' + secs.length + ') and functions (' + fns.length +
') — click to jump. Auto-generated outline, may miss some.</div>' +
secs.slice(0, 60).map(function (s) { return row('§', s.name, s.line, 'Section heading in the code.'); }).join('') +
fns.slice(0, 120).map(function (f) {
return row('ƒ', f.name + '(' + f.args + ')', f.line, f.desc); }).join('') +
((secs.length > 60 || fns.length > 120) ? '<div class="lb-note">Showing first matches — search to narrow down.</div>' : '');
el.querySelectorAll('[data-code-jump59]').forEach(function (b) {
b.addEventListener('click', function () { jumpCodeLine59(Number(b.getAttribute('data-code-jump59'))); }); });
}
function jumpCodeLine59(line) {
var ta = $('lbCodeEdit59'); if (!ta) return;
var lines = ta.value.split('\n'), pos = 0;
for (var i = 0; i < Math.min(line, lines.length); i++) pos += lines[i].length + 1;
ta.focus(); ta.setSelectionRange(pos, pos + (lines[line] || '').length);
ta.scrollTop = Math.max(0, line * 19.4 - 80);
explainCodeLine59(null, line);
}
function explainLine59(raw) {
var line = raw.trim();
if (!line) return 'Blank line — spacing for readability.';
if (/^(\/\/|\/\*|\*|<!--)/.test(line)) return 'A comment for humans reading the code; it does not run.';
var m;
if ((m = line.match(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/)))
return 'Defines the function ' + m[1] + '(' + m[2] + ') — auto-guess: it ' + plainName59(m[1]) +
'. It only runs when something calls it.';
if ((m = line.match(/^(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+)/)))
return 'Creates the variable ' + m[1] + ' and sets it to: ' + m[2].slice(0, 90);
if (/^if\s*\(/.test(line)) return 'A check: the code inside only runs when this is true — ' + line.slice(0, 110);
if (/^else\b/.test(line)) return 'Otherwise-branch: runs when the check above was not true.';
if (/^(for|while)\b/.test(line)) return 'A loop: repeats the code inside — ' + line.slice(0, 110);
if (/^return\b/.test(line)) return 'Hands a value back to whoever called this function and stops here: ' + line.slice(0, 100);
if (/addEventListener\(/.test(line)) return 'Connects a click/key/etc. event to code that runs when it happens.';
if (/ipcRenderer\.invoke|window\.launcher\./.test(line)) return 'Asks the main process (main.js) to do something and waits for its answer.';
if (/safeHandle\(|ipcMain\./.test(line)) return 'Registers a handler in main.js for a call from the page.';
if (/fetch\(/.test(line)) return 'Downloads/loads something over the network.';
if (/localStorage\.(getItem|setItem|removeItem)/.test(line)) return 'Reads or saves a small setting/draft on this computer.';
if (/getElementById|querySelector/.test(line)) return 'Finds an element on the page so the code can change or read it.';
if (/\.innerHTML\s*=/.test(line)) return 'Puts HTML content into a page element (what the user sees).';
if (/classList\.(add|remove|toggle)/.test(line)) return 'Shows/hides or restyles a page element by changing its CSS class.';
if (/^try\s*\{/.test(line)) return 'Starts a block that is allowed to fail safely — errors go to the catch below.';
if (/^catch\b/.test(line)) return 'Runs only if the try block above hit an error.';
if (/^throw\b/.test(line)) return 'Stops with an error on purpose: ' + line.slice(0, 100);
if (/await\s/.test(line)) return 'Waits for something slow (network/disk) to finish before continuing.';
if (/\.then\(/.test(line)) return 'Runs this code when an earlier slow job finishes.';
if (/^}/.test(line)) return 'Ends a block of code (function, check or loop) started above.';
if (/=>/.test(line)) return 'A short inline function (arrow function).';
if (/^</.test(line)) return 'HTML markup — part of what the page shows.';
if (/^[.#][\w-]+\s*\{/.test(line) || /:\s*[^;]+;/.test(line)) return 'CSS styling rule — controls how something looks.';
if ((m = line.match(/^([A-Za-z_$][\w$.]*)\s*\(/)))
return 'Calls ' + m[1] + '(…) — auto-guess: it ' + plainName59(m[1].split('.').pop()) + '.';
return 'Auto-generated guess: this line is part of the surrounding block — read the lines above/below for context.';
}
function explainCodeLine59(pos, lineNo) {
var ta = $('lbCodeEdit59'), el = $('lbCodeExplain59'); if (!ta || !el) return;
var lines = ta.value.split('\n');
if (lineNo == null) {
lineNo = ta.value.slice(0, pos || 0).split('\n').length - 1; }
if (lineNo < 0 || lineNo >= lines.length) return;
el.textContent = 'Line ' + (lineNo + 1) + ': ' + explainLine59(lines[lineNo]) +
' (Auto-generated explanation — may be wrong; the code is the truth.)';
}

function diffCode59(a, b) {
var A = a.split('\n'), B = b.split('\n'), pre = 0, suf = 0;
while (pre < A.length && pre < B.length && A[pre] === B[pre]) pre++;
while (suf < A.length - pre && suf < B.length - pre && A[A.length - 1 - suf] === B[B.length - 1 - suf]) suf++;
var removed = A.slice(pre, A.length - suf), added = B.slice(pre, B.length - suf);
var cap = function (lines, sign) {
var out = lines.slice(0, 200).map(function (l) { return sign + ' ' + l; });
if (lines.length > 200) out.push(sign + ' … ' + (lines.length - 200) + ' more lines');
return out; };
return { removed: removed.length, added: added.length,
text: cap(removed, '-').concat(cap(added, '+')).join('\n') };
}
function previewCode59() {
if (!code59.file) return;
var content = $('lbCodeEdit59').value;
var d = diffCode59(code59.original, content);
var pre = $('lbCodeDiff59');
pre.style.display = '';
pre.textContent = (d.removed || d.added)
? ('Diff vs loaded file: -' + d.removed + ' / +' + d.added + ' lines\n' + d.text)
: 'No changes vs the loaded file.';
var fr = $('lbCodeFrame59'), note = '';
if (/\.html$/i.test(code59.file)) { fr.style.display = ''; fr.srcdoc = content; note = 'Sandboxed HTML render below (scripts disabled).'; }
else if (/\.css$/i.test(code59.file)) { fr.style.display = '';
fr.srcdoc = '<style>' + content.replace(/<\/style/gi, '<\\/style') + '</style><div class="lb-note">CSS preview sample</div><button>Sample button</button>';
note = 'Sandboxed CSS render below.'; }
else { fr.style.display = 'none'; fr.removeAttribute('srcdoc'); }
if (/\.js$/i.test(code59.file)) {
try { new Function(content); note = (note ? note + ' ' : '') + 'JavaScript parses OK (checked, not run).'; }
catch (e) { note = 'JavaScript syntax error: ' + e.message; } }
if (/\.json$/i.test(code59.file)) {
try { JSON.parse(content); note = 'JSON parses OK.'; }
catch (e) { note = 'JSON error: ' + e.message; } }
codeNote59('Preview of ' + code59.file + ' — nothing submitted yet. ' + note);
}
function submitCode59() {
if (!code59.file) return;
var content = $('lbCodeEdit59').value;
if (!window.confirm('Submit ' + code59.file + ' as a local override on this computer?\n\nThe installed app is not overwritten and nothing is pushed to GitHub. Export the file to ship it in an update.')) return;
try { localStorage.setItem(codeDraftKey59(code59.file), content); } catch (e) {}
if (!window.launcher || !window.launcher.codeSubmit) {
codeNote59('Draft saved on this computer. Local override needs the Lumiblox app.'); return; }
window.launcher.codeSubmit({ path: code59.file, content: content }).then(function (r) {
if (r && r.ok) codeNote59('Submitted locally: override saved to ' + r.overridePath +
(r.backupPath ? ' (previous override backed up to ' + r.backupPath + ')' : '') +
'. Draft saved too. Not pushed to GitHub — export to ship it in an update.');
else codeNote59((r && r.error) || 'Submit did not finish.');
}).catch(function () { codeNote59('Submit did not finish.'); });
}
function exportCode59() {
if (!code59.file) return;
var content = $('lbCodeEdit59').value;
if (window.launcher && window.launcher.codeExport) {
window.launcher.codeExport({ path: code59.file, content: content }).then(function (r) {
if (r && r.ok) codeNote59('Exported to ' + r.exportPath + ' on this computer.');
else codeNote59((r && r.error) || 'Export did not finish.');
}).catch(function () { codeNote59('Export did not finish.'); });
return; }
var a = document.createElement('a');
a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
a.download = code59.file.split('/').pop();
document.body.appendChild(a); a.click(); a.remove();
codeNote59('Exported ' + a.download + ' (download).');
}

/* ---- v2.5.54: uninstall popup (gear menu) ---- */
function openUninstall54() {
var modal = $('lbModal'); if (!modal) return;
modal.innerHTML = '<div class="lb-sheet" role="alertdialog" aria-labelledby="lbUnTitle54"><div style="flex:1;min-width:0">' +
'<h2 id="lbUnTitle54">🗑 Uninstall Lumiblox?</h2>' +
'<p class="lb-note">This removes the Lumiblox launcher from this computer. Your Blox account, Coins, friends and owned games are saved <b>online</b> and are <b>not</b> deleted — sign in again any time to get them back.</p>' +
'<label class="lb-note" style="display:block;margin:12px 0"><input type="checkbox" id="lbUnDelete54"> Also delete downloaded games, settings and sign-in on this PC</label>' +
'<p class="lb-note" id="lbUnNote54"></p>' +
'<div class="lb-row"><button class="lb-ghost" id="lbUnCancel54">Keep Lumiblox</button>' +
'<button class="lb-play" id="lbUnGo54" style="background:#dc2626">Uninstall</button></div>' +
'</div></div>';
modal.classList.add('on');
$('lbUnCancel54').addEventListener('click', function () { modal.classList.remove('on'); });
$('lbUnGo54').addEventListener('click', function () {
var del = $('lbUnDelete54').checked, note = $('lbUnNote54');
if (!window.launcher || !window.launcher.uninstallApp) { note.textContent = 'Open Windows Settings → Apps → Lumiblox → Uninstall, or delete the Lumiblox folder.'; return; }
note.textContent = 'Opening the Lumiblox uninstaller…';
window.launcher.uninstallApp({ deleteData: del }).then(function (r) {
if (r && r.ok) { note.textContent = r.message || 'Uninstaller opened — Lumiblox will close.'; }
else note.textContent = (r && r.error) || 'Could not open the uninstaller. Use Windows Settings → Apps → Lumiblox → Uninstall.';
}).catch(function () { note.textContent = 'Could not open the uninstaller. Use Windows Settings → Apps → Lumiblox → Uninstall.'; });
});
}

function openChangelog47() {
var modal = $('lbModal'); if (!modal) return;
modal.innerHTML = '<div class="lb-sheet lb-changelog47"><div style="flex:1;min-width:0">' +
'<h2>📋 News / Update log — every Lumiblox update</h2>' +
'<p class="lb-note">Newest first. You are on v2.5.80. The News tab shows these updates too.</p>' +
'<div class="lb-changelog-list47">' +
CHANGELOG47.map(function (e) {
return '<section class="lb-changelog-entry47"><h3>v' + esc(e[0]) + ' — ' + esc(e[1]) + '</h3><ul>' +
e[2].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
}).join('') + '</div>' +
'<div class="lb-row"><button class="lb-play" id="lbChangelogClose47">Close</button></div>' +
'</div></div>';
modal.classList.add('on');
var c = $('lbChangelogClose47');
if (c) c.addEventListener('click', function () { modal.classList.remove('on'); });
}
function buildShell() {
document.body.classList.add('lb28'); document.title = 'Lumiblox';
var side = document.querySelector('.side'), main = document.querySelector('.main');
var top = document.createElement('div'); top.id = 'lbTop';
top.innerHTML = '<div class="lb-logo">' + LOGO + '<span>Lumiblox<small>FORMERLY BLOX LAUNCHER</small></span></div>' +
'<button class="lb-iconbtn" id="lbBack" title="Back">&#8249;</button><button class="lb-iconbtn" id="lbFwd" title="Forward">&#8250;</button>' +
'<button class="lb-navbtn" data-tab="store">Store</button><button class="lb-navbtn on" data-tab="library">Library</button>' +
'<button class="lb-navbtn" data-tab="groups">Groups</button><button class="lb-navbtn" data-tab="develop">Develop</button><button class="lb-navbtn" data-tab="avatar">Avatar</button>' +
'<button class="lb-navbtn" data-tab="news">News</button><div class="lb-spacer"></div>' +
'<button class="lb-iconbtn" id="lbSettings" title="Settings">&#9881;</button>' +
'<button class="lb-iconbtn" id="lbMin" title="Minimize">&#8722;</button><button class="lb-iconbtn" id="lbMax" title="Maximize">&#9634;</button>' +
'<button class="lb-iconbtn" id="lbClose" title="Close">&#10005;</button>';
var content = document.createElement('div'); content.id = 'lbContent';
var social = document.createElement('aside'); social.id = 'lbSocial';
social.innerHTML = '<div class="lb-soc-head"><button class="lb-soc-tab on" data-soc="social">Social</button>' +
'<button class="lb-soc-tab" data-soc="chats">Chats</button><span class="lb-me-name" id="lbMeName"></span><div class="lb-me" id="lbMe">?<span class="lb-dot"></span></div></div>' +
'<div class="lb-soc-list" id="lbSocList"><div class="lb-empty">Sign in to see your real friends here.</div></div>';
var bottom = document.createElement('div'); bottom.id = 'lbBottom';
bottom.innerHTML = '<button id="lbRecent">Recent</button><span id="lbRecentText">Nothing played yet</span><div class="lb-spacer"></div>' +
'<span id="lbUpdateText"></span><button id="lbDownloads">Downloads</button><button id="lbVersion47" title="News / Update log — every update">Lumiblox v2.5.75 📋</button>';
document.body.insertBefore(top, document.body.firstChild);
document.body.appendChild(content); document.body.appendChild(bottom);
content.appendChild(main); content.appendChild(social);
var lib = document.createElement('section'); lib.id = 'lbLibrary';
lib.innerHTML = '<div class="lb-lib-head">' +
['games|Games', 'apps|Apps and editors', 'favorites|Favorites', 'collections|Collections'].map(function (s) {
var p = s.split('|'); return '<button class="lb-subtab' + (p[0] === 'games' ? ' on' : '') + '" data-sub="' + p[0] + '">' + p[1] + '</button>';
}).join('') + '</div>' +
'<div class="lb-toolbar"><input class="lb-search" id="lbSearch" type="search" placeholder="Search library" aria-label="Search library">' +
'<button class="lb-tool" id="lbRefresh" title="Refresh">&#8635;</button>' +
'<button class="lb-tool" id="lbDensity" title="Grid size">&#9783;</button>' +
'<select class="lb-tool" id="lbFilter" aria-label="Filter"><option value="all">Filter: All</option><option value="game">Games</option><option value="app">Apps</option><option value="mini">3D games</option><option value="lg">Launcher games</option></select>' +
'<select class="lb-tool" id="lbSort" aria-label="Sort"><option value="name">Sort: Name</option><option value="recent">Sort: Recent</option><option value="genre">Sort: Genre</option></select></div>' +
'<div id="lbGrid" class="lb-grid"></div><div id="lbLibNote" class="lb-note" style="margin-top:16px"></div>';
main.insertBefore(lib, main.children[2] || null);
var groupsSec = document.createElement('section'); groupsSec.id = 'lbGroups'; groupsSec.style.display = 'none';
groupsSec.innerHTML = '<div class="lb-empty">Loading groups…</div>';
main.insertBefore(groupsSec, lib.nextSibling);
var modal = document.createElement('div'); modal.id = 'lbModal'; modal.className = 'lb-modal'; document.body.appendChild(modal);
var game = document.createElement('div'); game.id = 'lbGame';
game.innerHTML = '<div id="lbGameBar"><b id="lbGameTitle"></b><span id="lbGameHud"></span>' +
'<button class="lb-ghost" id="lbGameRestart">Restart</button>' +
'<button class="lb-ghost" id="lbGameFs" title="Toggle fullscreen (F11)" aria-pressed="false">&#9974; Fullscreen</button>' +
'<button class="lb-ghost" id="lbGameLeave">Leave</button></div>' +
'<div id="lbCanvasWrap"><canvas id="lbCanvas" width="960" height="600"></canvas></div>';
document.body.appendChild(game);
var chatFb = document.createElement('div'); chatFb.id = 'lbChatFb'; chatFb.className = 'lb-chat-fallback'; document.body.appendChild(chatFb);
initUpdatePopups31();
/* rename visible branding, keep account wording honest */
var foot = document.querySelector('.foot'); if (foot) foot.innerHTML = 'Lumiblox v2.5.80<br>Some launcher games cost Coins.';
document.querySelectorAll('.brand .name').forEach(function (n) { n.innerHTML = 'LUMIBLOX<small>FORMERLY BLOX LAUNCHER</small>'; });
var h1 = document.querySelector('#loginView h1'); if (h1) h1.textContent = 'Sign in to Lumiblox';
/* events */
top.querySelectorAll('.lb-navbtn').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
$('lbBack').addEventListener('click', function () { setTab('library'); });
$('lbFwd').addEventListener('click', function () { setTab('store'); });
$('lbSettings').addEventListener('click', function (e) { e.stopPropagation(); toggleGearMenu42(); }); buildGearMenu42();
$('lbDownloads').addEventListener('click', function () { setTab('downloads'); });
var vb47 = $('lbVersion47'); if (vb47) vb47.addEventListener('click', openChangelog47);
$('lbRecent').addEventListener('click', function () { state.sort = 'recent'; $('lbSort').value = 'recent'; setTab('library'); });
function winCtl(a) { if (window.launcher && window.launcher.windowControl) window.launcher.windowControl(a); }
$('lbMin').addEventListener('click', function () { winCtl('minimize'); });
$('lbMax').addEventListener('click', function () { winCtl('maximize'); });
$('lbClose').addEventListener('click', function () { winCtl('close'); });
social.querySelectorAll('.lb-soc-tab').forEach(function (b) { b.addEventListener('click', function () {
state.socialTab = b.dataset.soc;
social.querySelectorAll('.lb-soc-tab').forEach(function (x) { x.classList.toggle('on', x === b); });
renderSocial();
}); });
lib.querySelectorAll('.lb-subtab').forEach(function (b) { b.addEventListener('click', function () {
state.sub = b.dataset.sub;
lib.querySelectorAll('.lb-subtab').forEach(function (x) { x.classList.toggle('on', x === b); });
renderGrid();
}); });
$('lbSearch').addEventListener('input', function (e) { state.query = e.target.value.toLowerCase(); renderGrid(); });
$('lbFilter').addEventListener('change', function (e) { state.filter = e.target.value; renderGrid(); });
$('lbSort').addEventListener('change', function (e) { state.sort = e.target.value; renderGrid(); });
$('lbDensity').addEventListener('click', function () { state.dense = !state.dense; save('dense', state.dense); renderGrid(); });
$('lbRefresh').addEventListener('click', function () { loadLibraryData(true); loadSocial(true); });
modal.addEventListener('click', function (e) { if (e.target === modal) modal.classList.remove('on'); });
$('lbGameLeave').addEventListener('click', stopMini);
$('lbGameFs').addEventListener('click', function () { toggleGameFs33(); });
$('lbGameRestart').addEventListener('click', function () { if (mini.game) startMini(mini.game); });
/* mirror the real self-update status into the bottom bar */
var upd = $('launcherUpdateStatus');
if (upd && window.MutationObserver) new MutationObserver(function () { $('lbUpdateText').textContent = upd.textContent || ''; }).observe(upd, { childList: true, characterData: true, subtree: true });
/* keep our library on top when the old library view is shown signed-in */
setInterval(function () {
var lv = $('libraryView');
if (state.tab === 'library' && lv && lv.classList.contains('on')) { lv.classList.remove('on'); lib.style.display = ''; }
var signed = document.querySelector('.nav-auth') && document.querySelector('.nav-auth').style.display !== 'none';
if (signed && !state.me) refreshMe();
}, 900);
buildStore40(); renderGrid(); refreshMe(); loadLibraryData(); loadSocial(); loadPacks(); loadOwnership(); syncAutoFs33();
if (window.launcher && window.launcher.onPackProgress) window.launcher.onPackProgress(function (d) {
state.packProgress[d.id] = d;
var bar = $('lbPackBar'), txt = $('lbPackText');
if (bar) bar.style.width = d.percent + '%';
if (txt) txt.textContent = d.message + ' ' + d.percent + '%';
var bt = $('lbBottomDl'); if (bt) bt.textContent = d.percent >= 100 ? '' : ('Downloading ' + d.id + ' ' + d.percent + '%');
});
setInterval(function () { loadSocial(); reportPresence(); }, 45000);
}
function refreshMe() {
loadAdded45();
if (!window.launcher || !window.launcher.getAuthState) return;
window.launcher.getAuthState().then(function (a) {
if (a && a.signedIn) { state.me = a; loadOwnership(); var meEl = $('lbMe'); if (meEl && meEl.firstChild) { meEl.firstChild.textContent = (a.username || '?').slice(0, 1).toUpperCase(); meEl.title = a.username || ''; } var mn = $('lbMeName'); if (mn) mn.textContent = a.username || ''; applyPlusTheme(); }
}).catch(function () {});
}
function loadLibraryData(force) {
if (!window.launcher) return;
if (window.launcher.lgLibrary) window.launcher.lgLibrary(force ? {} : { cachedOnly: true }).then(function (r) {
if (r && r.ok && Array.isArray(r.games)) { state.lgGames = r.games; renderGrid(); renderStore40(); }
if (force || !r || r.noCache) return window.launcher.lgLibrary({}).then(function (r2) {
if (r2 && r2.ok && Array.isArray(r2.games)) { state.lgGames = r2.games; renderGrid(); renderStore40(); }
});
}).catch(function () {});
if (window.launcher.getPlayHistory) window.launcher.getPlayHistory().then(function (r) {
if (r && r.ok) { state.history = r.games || []; renderRecent(); }
}).catch(function () {});
if (window.launcher.getDownloads) window.launcher.getDownloads().then(function (r) {
if (r && r.ok) state.downloads = r.downloads || [];
}).catch(function () {});
}
function renderRecent() {
var h = state.history[0], el = $('lbRecentText');
if (el) el.textContent = h ? ('Last played: ' + h.name) : 'Nothing played yet';
}
function visibleEntries() {
var list = allEntries().filter(function (g) {
if ((state.sub === 'games' || state.sub === 'apps') && !inLibrary45(g)) return false;
if (state.sub === 'games' && g.kind !== 'game') return false;
if (state.sub === 'apps' && g.kind !== 'app') return false;
if (state.sub === 'favorites' && !isFav(g.id)) return false;
if (state.sub === 'collections' && !Object.keys(state.collections).some(function (k) { return state.collections[k].indexOf(g.id) >= 0; })) return false;
if (state.filter === 'game' && g.kind !== 'game') return false;
if (state.filter === 'app' && g.kind !== 'app') return false;
if (state.filter === 'mini' && g.action !== 'mini') return false;
if (state.filter === 'lg' && g.action !== 'lg') return false;
if (state.query && (g.name + ' ' + g.genre).toLowerCase().indexOf(state.query) < 0) return false;
return true;
});
var recentAt = {}; state.history.forEach(function (h) { recentAt[h.id] = h.lastPlayedAtMs || 0; });
list.sort(function (a, b) {
if (state.sort === 'recent') return (recentAt[b.id] || 0) - (recentAt[a.id] || 0) || a.name.localeCompare(b.name);
if (state.sort === 'genre') return a.genre.localeCompare(b.genre) || a.name.localeCompare(b.name);
return a.name.localeCompare(b.name);
});
return list;
}
/* v2.5.58 Library click: not downloaded -> download it (detail
   sheet shows progress); downloaded -> open/play straight away.
   Premium games you do not own yet open the detail sheet to buy —
   a click never spends Coins. Right-click / long-press still gets
   the detail sheet via the card context menu below. */
function libraryClick58(g) {
if (g.action === 'crosshair') { openCrosshairStudio(); return; }
if (!ownedGame(g)) { openDetail(g); detailNote(g.name + ' costs ' + priceOf(g) + ' Coins — buy it first, then click to download and play.'); return; }
if (isPack(g) && !packOf(g).downloaded) { openDetail(g); downloadEntry(g); return; }
if (g.action === 'lg' && !g.downloaded) { openDetail(g); downloadEntry(g); return; }
playEntry(g);
}
function renderGrid() {
var grid = $('lbGrid'); if (!grid) return;
grid.className = 'lb-grid' + (state.dense ? ' dense' : '');
var list = visibleEntries();
if (!list.length) {
grid.innerHTML = '<div class="lb-empty">' + (state.sub === 'favorites' ? 'No favorites yet. Tap the star on any game to pin it here.' :
state.sub === 'collections' ? 'No collections yet. Open a game and add it to a collection.' : 'Nothing here yet — add games from the Store and they stay in your Library.') + '</div>';
} else {
grid.innerHTML = list.map(function (g) {
var cols = Object.keys(state.collections).filter(function (k) { return state.collections[k].indexOf(g.id) >= 0; });
return '<div class="lb-card" data-id="' + esc(g.id) + '" role="button" tabindex="0"><div class="lb-cover">' +
(g.image ? '<img src="' + esc(g.image) + '" alt="">' : cover(g)) +
'<span class="lb-badge">' + esc(g.kind === 'app' ? 'APP' : g.genre.toUpperCase()) + '</span>' +
(isPack(g) ? '<span class="lb-dlbadge ' + (packOf(g).downloaded ? (packOf(g).updateAvailable ? 'upd' : 'ok') : 'no') + '">' + (packOf(g).downloaded ? (packOf(g).updateAvailable ? 'UPDATE' : 'DOWNLOADED') : 'NOT DOWNLOADED') + '</span>' : '') +
'<button class="lb-fav" data-fav="' + esc(g.id) + '" title="Favorite">' + (isFav(g.id) ? '&#9733;' : '&#9734;') + '</button></div>' +
'<div class="lb-cardname">' + esc(g.name) + '</div><div class="lb-cardsub">' + esc(g.genre) + ' · <b class="lb-price">' + esc(priceLabel(g)) + '</b>' +
(cols.length ? ' · ' + esc(cols.join(', ')) : '') + '</div></div>';
}).join('');
}
grid.querySelectorAll('.lb-card').forEach(function (card) {
card.addEventListener('click', function (e) {
if (e.target.dataset && e.target.dataset.fav) { toggleFav(e.target.dataset.fav); return; }
var g = allEntries().filter(function (x) { return x.id === card.dataset.id; })[0];
if (g) libraryClick58(g);
});
});
grid.querySelectorAll('.lb-card').forEach(function (card) {
card.addEventListener('contextmenu', function (e) {
e.preventDefault();
var g = allEntries().filter(function (x) { return x.id === card.dataset.id; })[0];
if (g) openDetail(g);
});
card.addEventListener('keydown', function (e) {
if (e.key !== 'Enter' && e.key !== ' ') return;
e.preventDefault();
var g = allEntries().filter(function (x) { return x.id === card.dataset.id; })[0];
if (g) libraryClick58(g);
});
});
var note = $('lbLibNote');
if (note) note.textContent = 'Click a game: if it is not downloaded it downloads, if it is downloaded it plays. Right-click a game for details, updates and uninstall. Every game must be downloaded before you can play it. Some premium launcher games cost Coins (earn them playing free games); the rest are free. Owned games stay yours if you undownload them.' + (typeof state.ownership.coins === 'number' ? ' You have ' + state.ownership.coins + ' Coins.' : '');
}
function openDetail(g) {
var modal = $('lbModal');
var inCol = Object.keys(state.collections).filter(function (k) { return state.collections[k].indexOf(g.id) >= 0; });
modal.innerHTML = '<div class="lb-sheet"><div class="lb-cover">' + (g.image ? '<img src="' + esc(g.image) + '" alt="">' : cover(g)) + '</div>' +
 '<div style="flex:1;min-width:240px"><h2>' + esc(g.name) + '</h2>' +
(g.id === 'code-practice' ? '<div class="lb-trailer"><canvas id="lbCodePracticeTrailer" width="640" height="300" style="width:100%;max-width:640px;border-radius:12px;background:#0b1026"></canvas>' +
'<div class="lb-note" id="lbCodePracticeCountdown">' + (codePracticeLocked() ? '⏳ Coming Soon — releases Dec 22, 2026 at 5:07 PM MST · unlocks in ' + codePracticeCountdown() : '🎉 Code Practice is out now — download and play!') + '</div>' +
'<div class="lb-note">Trailer: lesson first, then 5 minutes to edit broken JavaScript / C / C++ code, run it and pass the tests — plus a free editor for your own code. Full trailer file: code-practice-trailer.mp4.</div></div>' : '') + '<div class="lb-note">' + esc(g.genre) + ' · ' + esc(priceLabel(g)) + (priceOf(g) && !ownedGame(g) && typeof state.ownership.coins === 'number' ? ' · You have ' + state.ownership.coins + ' Coins' : '') + '</div><p>' + esc(g.desc) + '</p>' +
'<div class="lb-row">' + (priceOf(g) && !ownedGame(g) ? '<button class="lb-play" id="lbBuyBtn">Buy for ' + priceOf(g) + ' Coins</button>' : '') +  '<button class="lb-play" id="lbPlayBtn"' + (g.id === 'code-practice' && codePracticeLocked() ? ' disabled title="Coming Soon — releases Dec 22, 2026 at 5:07 PM MST"' : ((isPack(g) && !packOf(g).downloaded) || !ownedGame(g) ? ' disabled title="' + (!ownedGame(g) ? 'Buy this game first' : 'Download this game first') + '"' : '')) + '>' + (g.id === 'code-practice' && codePracticeLocked() ? '⏳ Coming Soon' : (g.action === 'crosshair' || g.action === 'lumicode' ? 'Open' : (!ownedGame(g) ? 'Buy to Play' : (isPack(g) && !packOf(g).downloaded ? 'Download to Play' : 'Play')))) + '</button>' +
'<button class="lb-ghost" id="lbAddLib45">' + (inLibrary45(g) ? 'In Library ✓' : '＋ Add to Library') + '</button>' +
'<button class="lb-ghost" id="lbFavBtn">' + (isFav(g.id) ? 'Favorited' : 'Favorite') + '</button>' +
'<button class="lb-ghost" id="lbColBtn">Add to collection</button>' +
(isPack(g) ? '<button class="lb-ghost" id="lbDlBtn"' + (g.id === 'code-practice' && codePracticeLocked() ? ' disabled title="Coming Soon"' : (!ownedGame(g) ? ' disabled title="Buy this game first"' : '')) + '>' + (packOf(g).downloaded ? (packOf(g).updateAvailable ? 'Update' : 'Re-download') : 'Download' + (packOf(g).size ? ' (' + fmtSize(packOf(g).size) + ')' : '')) + '</button>' + (packOf(g).downloaded ? '<button class="lb-ghost" id="lbUnBtn">Uninstall</button>' : '') : '') +
(g.action === 'lg' || g.id === 'blox' ? '<button class="lb-ghost" id="lbDlBtn">Download / Update</button><button class="lb-ghost" id="lbUnBtn">Uninstall</button>' : '') +
'<button class="lb-ghost" id="lbCloseBtn">Close</button></div>' +
(isPack(g) ? '<div class="lb-packwrap"><div class="lb-packbar"><div id="lbPackBar" style="width:' + ((state.packProgress[g.id] || {}).percent || (packOf(g).downloaded ? 100 : 0)) + '%"></div></div><div class="lb-note" id="lbPackText">' + (packOf(g).downloaded ? ('Downloaded' + (packOf(g).installedSize ? ' · ' + fmtSize(packOf(g).installedSize) : '') + (packOf(g).updateAvailable ? ' · Update available - tap Update to re-download.' : ' · Ready to play.')) : 'Not downloaded yet. Download this game to play it.') + '</div></div>' : '') +
'<p class="lb-note" id="lbDetailNote">' + (inCol.length ? 'In collections: ' + esc(inCol.join(', ')) + '. ' : '') +
(g.action === 'mini' ? g.id === 'code-practice' ? 'Edit real code: 5 minutes per challenge, Run (Ctrl+Enter), Check tests. EXPERT: multi-bug, build from scratch, one hint, hidden tests. Finish all 28 to earn 250 Coins when signed in.' : '3D game inside Lumiblox. WASD move, Q/E or drag mouse to look, click to shoot. Win to earn Coins when signed in.' : '') + '</p></div></div>';
modal.classList.add('on');
if (g.id === 'code-practice') { startCodePracticeTrailer(); codePracticeWatch(); }
$('lbCloseBtn').addEventListener('click', function () { modal.classList.remove('on'); });
$('lbFavBtn').addEventListener('click', function () { toggleFav(g.id); openDetail(g); });
var addLib45 = $('lbAddLib45'); if (addLib45) addLib45.addEventListener('click', function () { addToLibrary45(g); openDetail(g); });
$('lbColBtn').addEventListener('click', function () {
var name = window.prompt('Collection name (for example: Weekend)', 'Weekend');
if (!name) return; name = name.trim().slice(0, 32); if (!name) return;
if (!state.collections[name]) state.collections[name] = [];
if (state.collections[name].indexOf(g.id) < 0) state.collections[name].push(g.id);
save('collections', state.collections); renderGrid(); openDetail(g);
});
$('lbPlayBtn').addEventListener('click', function () { modal.classList.remove('on'); playEntry(g); });
var buyBtn = $('lbBuyBtn'); if (buyBtn) buyBtn.addEventListener('click', function () { buyGame(g); });
var dl = $('lbDlBtn'), un = $('lbUnBtn');
if (dl) dl.addEventListener('click', function () { downloadEntry(g); });
if (un) un.addEventListener('click', function () { uninstallEntry(g); });
}
function detailNote(t) { var n = $('lbDetailNote'); if (n) n.textContent = t; }
function downloadEntry(g) {
if (g.id === 'code-practice' && codePracticeLocked()) { openDetail(g); detailNote('Coming Soon — Code Practice releases Dec 22, 2026 at 5:07 PM MST. Unlocks in ' + codePracticeCountdown() + '.'); return; }
addToLibrary45(g);
if (!ownedGame(g)) { openDetail(g); detailNote(g.name + ' costs ' + priceOf(g) + ' Coins — buy it first, then download.'); return; }
if (!window.launcher) return;
if (isPack(g)) {
detailNote('Downloading ' + g.name + '…');
var cb = $('lbCancelBtn'); if (cb) { cb.style.display = ''; cb.onclick = function () { if (window.launcher.packCancel) window.launcher.packCancel({ id: g.id }); detailNote('Cancelling…'); }; }
window.launcher.packDownload({ id: g.id }).then(function (r) {
if (r && r.ok) { state.packs[g.id] = r.pack; detailNote('Downloaded. Play is ready.'); }
else detailNote((r && r.error) || 'Download did not finish. Tap Download to retry.');
renderGrid(); openDetail(g);
}).catch(function () { detailNote('Download did not finish.'); });
return;
}
if (g.id === 'blox') { window.launcher.builtinAddToLibrary({ id: 'blox' }).then(function () { window.launcher.download(); detailNote('Downloading Blox. Watch Downloads at the bottom.'); }); return; }
if (g.action === 'lg') window.launcher.lgAddToLibrary({ id: g.id }).then(function () {
return window.launcher.lgDownload({ id: g.id });
}).then(function (r) { detailNote(r && r.ok ? 'Downloaded. Play runs the downloaded copy.' : ((r && r.error) || 'Download did not finish.')); loadLibraryData(true); });
}
function uninstallEntry(g) {
addToLibrary45(g); /* undownload keeps the Library entry */
if (!window.launcher || !window.confirm('Uninstall ' + g.name + ' from this computer? Your account and progress stay.')) return;
var p = isPack(g) ? window.launcher.packUninstall({ id: g.id }) : g.id === 'blox' ? window.launcher.uninstallBlox() :
window.launcher.lgUninstall({ id: g.id });
Promise.resolve(p).then(function (r) { if (r && r.ok && r.pack) state.packs[g.id] = r.pack; detailNote(r && r.ok ? 'Uninstalled from this computer. Download it again to play.' : ((r && r.error) || 'Uninstall did not finish.')); renderGrid(); loadLibraryData(true); if (isPack(g)) openDetail(g); });
}
function playEntry(g, join) {
if (g && g.id === 'code-practice' && codePracticeLocked()) { openDetail(g); detailNote('Coming Soon — Code Practice releases Dec 22, 2026 at 5:07 PM MST. Unlocks in ' + codePracticeCountdown() + '.'); return; }
state.current = g;
if (!state.serverCode) state.serverCode = Math.random().toString(36).slice(2, 8).toUpperCase();
reportPresence();
if (g.action === 'mini') {
if (!ownedGame(g)) { openDetail(g); detailNote(g.name + ' costs ' + priceOf(g) + ' Coins — buy it first, then download and play.'); return; }
if (!packOf(g).downloaded) { openDetail(g); detailNote('Download ' + g.name + ' first, then Play.'); return; }
startMini(g); return;
}
/* Tools are never forced fullscreen: Lumicode and Crosshair Studio open windowed. */
if (g.action === 'lumicode') { if (!packOf(g).downloaded) { openDetail(g); detailNote('Download Lumicode first, then Open.'); return; } if (window.openLumicode) window.openLumicode(); return; }
if (g.action === 'crosshair') { openCrosshairStudio(); return; }
if (!window.launcher) return;
if (g.id === 'blox') {
window.launcher.builtinAddToLibrary({ id: 'blox' }).then(function () { window.launcher.play(); });
} else if (g.id === 'lumilox') {
if (!packOf(g).downloaded) { openDetail(g); detailNote('Download Lumilox first, then Play.'); return; }
if (window.launcher.openLumilox) window.launcher.openLumilox(join || {});
} else if (g.action === 'lg') {
window.launcher.lgPlay({ id: g.id, downloadedOnly: true }).then(function (r) {
if (r && !r.ok) window.alert(r.error || 'That game needs downloading first. Open its card and tap Download / Update.');
});
}
}
function reportPresence() {
if (!window.launcher || !window.launcher.reportPresence) return;
var g = state.current;
window.launcher.reportPresence({ gameId: g ? g.id : '', gameName: g ? g.name : '', serverCode: g ? (state.serverCode || '') : '', joinable: !!g }).catch(function () {});
}
/* ---- v2.5.34 Groups + Friends sync UI ----
Same groups/friendRequests/presence/chats collections as Blox and
Lumilox. Local mirror only carries what cloud rules refused, and
the UI says so — never presented as synced. */
function mirror34() {
var m = store('groupsFriends34', null) || {};
m.joined = m.joined || {}; m.created = m.created || []; m.wall = m.wall || {};
m.shout = m.shout || {}; m.roles = m.roles || {}; m.lists = m.lists || {};
m.blocked = m.blocked || {}; m.removed = m.removed || {};
m.requestsOut = m.requestsOut || []; m.handledIn = m.handledIn || {};
return m;
}
function saveMirror34(m) { save('groupsFriends34', m); }
function hueBg34(h, h2) { return 'linear-gradient(120deg,hsl(' + h + ',72%,42%),hsl(' + (h2 == null ? (h + 40) % 360 : h2) + ',78%,30%))'; }
function groupIcon34(g, cls) {
return '<div class="' + (cls || 'lb-grp-icon') + '" style="background:' + hueBg34(g.iconHue, g.bannerHue) + '">' +
esc(String(g.name || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase()) + '</div>';
}
function applyMirrorGroups34(groups) {
var m = mirror34(), out = (groups || []).slice();
m.created.forEach(function (g) { if (!out.some(function (x) { return x.id === g.id; })) out.unshift(g); });
out.forEach(function (g) {
if (m.joined[g.id]) { g.joined = true; if (!g.myRole) { g.myRole = m.joined[g.id].role || 'Member'; g.myRank = m.joined[g.id].rank || 1; } }
if (m.shout[g.id]) { g.shout = m.shout[g.id].text; g.shoutBy = m.shout[g.id].by; }
if (m.lists[g.id]) { g.gameIds = m.lists[g.id].gameIds || g.gameIds; g.storeItemIds = m.lists[g.id].storeItemIds || g.storeItemIds; }
});
return out;
}
function loadGroups34() {
var el = $('lbGroups'); if (!el) return;
if (!state.groups.length) el.innerHTML = '<div class="lb-empty">Loading groups…</div>';
var done = function (r) {
if (r && r.ok && Array.isArray(r.groups)) { state.groups = applyMirrorGroups34(r.groups); state.groupsNote = r.note || ''; }
else if (!state.groups.length) { state.groups = applyMirrorGroups34(SEED_GROUPS_UI34); state.groupsNote = 'Showing starter groups — sign in and check your connection for cloud groups.'; }
if (!state.groups.length) state.groups = applyMirrorGroups34(SEED_GROUPS_UI34);
renderGroupsSafe47();
};
if (window.launcher && window.launcher.groupsList) window.launcher.groupsList().then(done).catch(function () { done(null); });
else done(null);
}
var SEED_GROUPS_UI34 = [
{ id: 'seed-obby-legends', name: 'Obby Legends', description: 'For players who live for obbies, towers and impossible jumps.', iconHue: 210, bannerHue: 222, ownerUid: '', ownerName: 'Blox', memberCount: 0, shout: 'Welcome to Obby Legends — post your fastest tower time on the wall!', shoutBy: 'Blox', gameIds: [], storeItemIds: [], seed: true },
{ id: 'seed-tycoon-builders', name: 'Tycoon Builders', description: 'Tycoon fans and builders. Show off your empire and find co-builders.', iconHue: 38, bannerHue: 24, ownerUid: '', ownerName: 'Blox', memberCount: 0, shout: 'Build big, earn bigger. Share your tycoon screenshots!', shoutBy: 'Blox', gameIds: [], storeItemIds: [], seed: true },
{ id: 'seed-bloxnite-squad', name: 'Bloxnite Squad', description: 'Squad up for Bloxnite. Find teammates and share Victory Royales.', iconHue: 278, bannerHue: 262, ownerUid: '', ownerName: 'Blox', memberCount: 0, shout: 'Squad up! Drop together, win together.', shoutBy: 'Blox', gameIds: ['bloxnite'], storeItemIds: [], seed: true },
{ id: 'seed-avatar-creators', name: 'Avatar Creators', description: 'Avatar designers and fashion fans. Share outfits and creator tips.', iconHue: 330, bannerHue: 308, ownerUid: '', ownerName: 'Blox', memberCount: 0, shout: 'New outfit? Post it on the wall for the group to rate!', shoutBy: 'Blox', gameIds: [], storeItemIds: [], seed: true }
];
/* Typing fix: re-renders (search, async loads, 45s social refresh)
   wiped group/chat drafts + focus. Snapshot + restore around renders. */
function snapType34() {
var snap = { vals: {}, focus: '', start: null, end: null };
document.querySelectorAll('#lbGroups input, #lbGroups textarea, #lbSocList input, #lbChatInput').forEach(function (i) {
if (i.id) snap.vals[i.id] = i.value;
});
var a = document.activeElement;
if (a && a.id && snap.vals.hasOwnProperty(a.id)) {
snap.focus = a.id;
try { snap.start = a.selectionStart; snap.end = a.selectionEnd; } catch (e) {}
}
return snap;
}
function restoreType34(snap) {
if (!snap) return;
Object.keys(snap.vals).forEach(function (id) {
var i = $(id); if (i && i.value !== snap.vals[id]) i.value = snap.vals[id];
});
if (snap.focus) {
var f = $(snap.focus);
if (f && document.activeElement !== f) {
f.focus();
try { f.setSelectionRange(snap.start, snap.end); } catch (e) {}
}
}
}
/* 2.5.47 typing hardening: async group loads must never rebuild the
   DOM under a focused text field (live report: typing blocked). */
var pendingGroupsRender47 = false;
function typingInGroups47() {
var a = document.activeElement;
return !!(a && a.closest && a.closest('#lbGroups') &&
  (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') &&
  a.type !== 'range' && a.type !== 'checkbox');
}
function renderGroupsSafe47() {
if (typingInGroups47()) { pendingGroupsRender47 = true; return; }
pendingGroupsRender47 = false; renderGroups34();
}
document.addEventListener('focusout', function () {
if (pendingGroupsRender47) setTimeout(renderGroupsSafe47, 60);
});
document.addEventListener('click', function (e) {
var t = e.target && e.target.closest ?
  e.target.closest('#lbGroups input, #lbGroups textarea') : null;
if (t && t.type !== 'range' && t.type !== 'checkbox' &&
  document.activeElement !== t) t.focus();
});
function renderGroups34() {
var el = $('lbGroups'); if (!el) return;
var snap = snapType34();
if (state.groupDetail) { renderGroupDetail34(); return; }
var q = (state.groupQuery || '').toLowerCase();
var list = state.groups.filter(function (g) {
if (state.groupTab === 'mine' && !g.joined) return false;
return !q || (g.name + ' ' + g.description + ' ' + g.ownerName).toLowerCase().indexOf(q) >= 0;
});
var html = '<div class="lb-grp-head"><div><h1>Groups</h1><p>Same groups as Blox and Lumilox — join, post on walls, squad up.</p></div>' +
'<button class="lb-play" id="lbGrpCreateBtn">+ Create Group</button></div>' +
'<div class="lb-grp-tools"><div class="lb-grp-tabs">' +
'<button data-gtab="discover" class="' + (state.groupTab !== 'mine' ? 'on' : '') + '">Discover</button>' +
'<button data-gtab="mine" class="' + (state.groupTab === 'mine' ? 'on' : '') + '">My Groups (' + state.groups.filter(function (g) { return g.joined; }).length + ')</button></div>' +
'<input class="lb-search" id="lbGrpSearch" type="search" placeholder="Search groups…" value="' + esc(state.groupQuery || '') + '">' +
'<button class="lb-tool" id="lbGrpRefresh">↻ Refresh</button></div>';
if (state.groupsNote) html += '<div class="lb-grp-note">' + esc(state.groupsNote) + '</div>';
if (state.groupCreating) {
html += '<div class="lb-grp-create"><h2>Create your group</h2>' +
'<label>Group name<input id="lbGrpName" maxlength="60" placeholder="e.g. Tower Racers"></label>' +
'<label>Description<textarea id="lbGrpDesc" rows="3" maxlength="600" placeholder="What is your group about?"></textarea></label>' +
'<div class="lb-row"><label>Icon colour <input type="range" id="lbGrpIconHue" min="0" max="359" value="210"></label>' +
'<label>Banner colour <input type="range" id="lbGrpBannerHue" min="0" max="359" value="262"></label>' +
'<span id="lbGrpPreview"></span></div>' +
'<div class="lb-row"><button class="lb-play" id="lbGrpCreateGo">Create group — free</button>' +
'<button class="lb-ghost" id="lbGrpCreateCancel">Cancel</button></div><div class="lb-note" id="lbGrpCreateNote"></div></div>';
}
html += '<div class="lb-grp-grid" id="lbGrpGrid47">' +
(!list.length ? '<div class="lb-empty">' + (state.groupTab === 'mine' ? 'You have not joined any groups yet — Discover has starter groups to join, or create your own.' : 'No groups match that search.') + '</div>' : '') +
list.map(function (g) {
return '<article class="lb-grp-card" data-group="' + esc(g.id) + '" tabindex="0">' +
'<div class="lb-grp-banner" style="background:' + hueBg34(g.bannerHue, g.iconHue) + '"></div>' +
'<div class="lb-grp-cardbody">' + groupIcon34(g) +
'<div class="lb-grp-cardmain"><h3>' + esc(g.name) + (g.joined ? ' <span class="lb-grp-joined">Joined</span>' : '') + '</h3>' +
'<div class="lb-note">👥 ' + Number(g.memberCount || 0).toLocaleString() + ' members · by ' + esc(g.ownerName || 'Blox') + ownerBadge54({ uid: g.ownerUid }) + '</div>' +
'<p>' + esc(g.description || '') + '</p>' +
(g.shout ? '<div class="lb-grp-shout">📣 ' + esc(g.shout) + '</div>' : '') +
'</div></div></article>';
}).join('') + '</div>';
el.innerHTML = html;
el.querySelectorAll('[data-gtab]').forEach(function (b) { b.addEventListener('click', function () { state.groupTab = b.dataset.gtab; renderGroups34(); }); });
var s = $('lbGrpSearch'); if (s) s.addEventListener('input', function () {
state.groupQuery = s.value;
var grid = $('lbGrpGrid47'); if (!grid) { renderGroups34(); return; }
var q2 = (state.groupQuery || '').toLowerCase();
var list2 = state.groups.filter(function (g) {
if (state.groupTab === 'mine' && !g.joined) return false;
return !q2 || (g.name + ' ' + g.description + ' ' + g.ownerName).toLowerCase().indexOf(q2) >= 0;
});
grid.innerHTML = list2.length ? groupCards47(list2)
: '<div class="lb-empty">No groups match that search.</div>';
wireGroupCards47(grid);
});
var rb = $('lbGrpRefresh'); if (rb) rb.addEventListener('click', loadGroups34);
var cb = $('lbGrpCreateBtn'); if (cb) cb.addEventListener('click', function () { state.groupCreating = !state.groupCreating; renderGroups34(); });
var cc = $('lbGrpCreateCancel'); if (cc) cc.addEventListener('click', function () { state.groupCreating = false; renderGroups34(); });
var cg = $('lbGrpCreateGo'); if (cg) cg.addEventListener('click', createGroup34);
function preview34() { var p = $('lbGrpPreview'); if (p) p.innerHTML = groupIcon34({ name: ($('lbGrpName').value || 'My Group'), iconHue: Number($('lbGrpIconHue').value), bannerHue: Number($('lbGrpBannerHue').value) }); }
['lbGrpName', 'lbGrpIconHue', 'lbGrpBannerHue'].forEach(function (id) { var n = $(id); if (n) n.addEventListener('input', preview34); });
if (state.groupCreating) preview34();
el.querySelectorAll('[data-group]').forEach(function (card) {
card.addEventListener('click', function () { openGroup34(card.dataset.group); });
card.addEventListener('keydown', function (e) { if (e.key === 'Enter') openGroup34(card.dataset.group); });
});
restoreType34(snap);
}
function createGroup34() {
var name = ($('lbGrpName') || {}).value || '', note = $('lbGrpCreateNote');
var fields = { name: name.trim(), description: (($('lbGrpDesc') || {}).value || '').trim(),
iconHue: Number(($('lbGrpIconHue') || {}).value || 210), bannerHue: Number(($('lbGrpBannerHue') || {}).value || 262) };
if (fields.name.length < 3) { if (note) note.textContent = 'Give your group a name (at least 3 characters).'; return; }
var finish = function (r) {
if (!r || !r.ok) { if (note) note.textContent = (r && r.error) || 'Sign in to create a group.'; return; }
if (!r.cloud) { var m = mirror34(); m.created = [r.group].concat(m.created.filter(function (g) { return g.id !== r.group.id; })); m.joined[r.group.id] = { role: 'Owner', rank: 255 }; saveMirror34(m); }
state.groupCreating = false; state.groupTab = 'mine';
window.alert(r.message || 'Group created.');
loadGroups34(); openGroup34(r.group.id);
};
if (window.launcher && window.launcher.groupCreate) window.launcher.groupCreate(fields).then(finish).catch(function () { finish(null); });
else finish({ ok: false, error: 'Sign in to create a group.' });
}
function openGroup34(id) {
state.groupDetail = { loading: true, group: state.groups.filter(function (g) { return g.id === id; })[0] || { id: id, name: 'Group' }, members: [], wall: [] };
renderGroups34();
var done = function (r) {
if (r && r.ok) {
var m = mirror34(), g = r.group;
if (m.joined[g.id]) { g.joined = true; if (!g.myRole) { g.myRole = m.joined[g.id].role || 'Member'; g.myRank = m.joined[g.id].rank || 1; } }
if (m.shout[g.id]) { g.shout = m.shout[g.id].text; g.shoutBy = m.shout[g.id].by; }
if (m.lists[g.id]) { g.gameIds = m.lists[g.id].gameIds; g.storeItemIds = m.lists[g.id].storeItemIds; }
var members = r.members || [];
if (g.joined && state.me && !members.some(function (x) { return x.uid === (state.me.uid || 'me'); })) {
members = members.concat([{ uid: state.me.uid || 'me', username: state.me.username || 'You', role: g.myRole || 'Member', rank: g.myRank || 1, online: true, platform: 'launcher', gameName: '', local: true }]);
}
members.forEach(function (x) { var role = m.roles[g.id + ':' + x.uid]; if (role) { x.role = role; x.rank = { Owner: 255, Admin: 200, Mod: 100, Member: 1 }[role]; } });
var wall = (m.wall[g.id] || []).concat(r.wall || []);
var seen = {}; wall = wall.filter(function (p) { var k = p.id || (p.at + p.text); if (seen[k]) return false; seen[k] = 1; return true; }).sort(function (a, b) { return b.at - a.at; });
state.groupDetail = { group: g, members: members, wall: wall, note: r.note || '' };
} else {
var g0 = state.groups.filter(function (x) { return x.id === id; })[0];
if (g0) { var mm = mirror34(); state.groupDetail = { group: g0, members: [], wall: mm.wall[id] || [], note: (r && r.error) || '' }; }
else state.groupDetail = null;
}
renderGroups34();
};
if (window.launcher && window.launcher.groupGet) window.launcher.groupGet({ id: id }).then(done).catch(function () { done(null); });
else done(null);
}
function platformLabel34(p) { return { blox: 'Blox', lumilox: 'Lumilox', launcher: 'Lumiblox' }[p] || ''; }
function renderGroupDetail34() {
var snap = snapType34();
var el = $('lbGroups'), d = state.groupDetail, g = d.group;
var online = (d.members || []).filter(function (m) { return m.online; });
var privileged = ['Owner', 'Admin', 'Mod'].indexOf(g.myRole) >= 0;
var canRole = ['Owner', 'Admin'].indexOf(g.myRole) >= 0;
var games = (g.gameIds || []).map(function (id) { return CATALOG.filter(function (x) { return x.id === id; })[0] || { id: id, name: id }; });
var html = '<button class="lb-ghost" id="lbGrpBack">← Groups</button>' +
'<div class="lb-grp-hero"><div class="lb-grp-herobanner" style="background:' + hueBg34(g.bannerHue, g.iconHue) + '"></div>' +
'<div class="lb-grp-herobody">' + groupIcon34(g, 'lb-grp-icon big') +
'<div class="lb-grp-heromain"><h1>' + esc(g.name) + '</h1>' +
'<div class="lb-note">by <b>' + esc(g.ownerName || 'Blox') + '</b>' + ownerBadge54({ uid: g.ownerUid }) + ' · 👥 ' + Number(g.memberCount || (d.members || []).length).toLocaleString() + ' members · <span class="lb-grp-online-dot"></span>' + online.length + ' online</div>' +
'<p>' + esc(g.description || '') + '</p></div>' +
'<div class="lb-grp-heroactions">' + (g.joined
? '<span class="lb-grp-joined big">' + esc(g.myRole || 'Member') + ' · Rank ' + Number(g.myRank || 1) + '</span>' + (g.myRole !== 'Owner' ? '<button class="lb-ghost" id="lbGrpLeave">Leave Group</button>' : '')
: '<button class="lb-play" id="lbGrpJoin">Join Group</button>') + '</div></div></div>';
if (d.note) html += '<div class="lb-grp-note">' + esc(d.note) + '</div>';
if (d.loading) html += '<div class="lb-empty">Loading members and wall…</div>';
html += '<section class="lb-grp-section lb-grp-shoutbox"><h2>📣 Group Shout</h2>' +
'<p class="lb-grp-shouttext">' + esc(g.shout || 'No shout yet.') + (g.shoutBy ? ' <span class="lb-note">— ' + esc(g.shoutBy) + '</span>' : '') + '</p>' +
(privileged ? '<div class="lb-row"><input class="lb-search" id="lbGrpShoutInput" maxlength="280" placeholder="New shout for the whole group…" value="' + esc(g.shout || '') + '"><button class="lb-play" id="lbGrpShoutGo">Shout</button></div>' : '') +
'</section>';
html += '<div class="lb-grp-cols"><div>' +
'<section class="lb-grp-section"><h2>Wall</h2>' +
(g.joined ? '<div class="lb-row"><input class="lb-search" id="lbGrpWallInput" maxlength="500" placeholder="Post to the group wall…"><button class="lb-play" id="lbGrpWallGo">Post</button></div>'
: '<p class="lb-note">Join the group to post on the wall.</p>') +
((d.wall || []).length ? d.wall.map(function (p) {
return '<div class="lb-grp-post"><div class="lb-ava" style="background:' + avaColor(p.username) + '">' + esc(String(p.username || '?')[0].toUpperCase()) + '</div>' +
'<div><b>' + esc(p.username) + '</b>' + ownerBadge54(p) + plusBadge39(p) + ' <span class="lb-note">' + esc(new Date(p.at || Date.now()).toLocaleString()) + '</span><div>' + esc(p.text) + '</div></div></div>';
}).join('') : '<p class="lb-note">No wall posts yet — be the first.</p>') + '</section>' +
'<section class="lb-grp-section"><h2>Games</h2>' +
(games.length ? '<div class="lb-grp-chips">' + games.map(function (x) { return '<button class="lb-grp-chip" data-grp-game="' + esc(x.id) + '">▶ ' + esc(x.name) + '</button>'; }).join('') + '</div>' : '<p class="lb-note">No group games yet.</p>') +
(privileged ? '<div class="lb-row"><input class="lb-search" id="lbGrpGameInput" placeholder="Add game id (e.g. bloxnite)"><button class="lb-ghost" id="lbGrpGameAdd">Add game</button></div>' : '') +
'</section>' +
'<section class="lb-grp-section"><h2>Store</h2>' +
((g.storeItemIds || []).length ? '<div class="lb-grp-chips">' + g.storeItemIds.map(function (id) { return '<span class="lb-grp-chip">🛍 ' + esc(id) + '</span>'; }).join('') + '</div>' : '<p class="lb-note">No group store items yet. Avatar items you publish can be added here by the Owner/Admins/Mods.</p>') +
(privileged ? '<div class="lb-row"><input class="lb-search" id="lbGrpStoreInput" placeholder="Add store item id"><button class="lb-ghost" id="lbGrpStoreAdd">Add item</button></div>' : '') +
'</section></div>' +
'<div><section class="lb-grp-section"><h2>Members <span class="lb-note">(' + (d.members || []).length + ' shown · ' + online.length + ' online)</span></h2>' +
'<div class="lb-grp-roles">' + ['Owner|255', 'Admin|200', 'Mod|100', 'Member|1'].map(function (s) { var p = s.split('|'); return '<span><b>' + p[0] + '</b> rank ' + p[1] + '</span>'; }).join('') + '</div>' +
((d.members || []).length ? d.members.map(function (m) {
var status = m.online ? (platformLabel34(m.platform) + (m.gameName ? ' · ' + m.gameName : ' · Online')) : (m.away ? 'Away' : 'Offline');
return '<div class="lb-grp-member"><div class="lb-ava ' + (m.online ? '' : 'away') + '" style="background:' + avaColor(m.username) + '">' + esc(String(m.username || '?')[0].toUpperCase()) + '<span class="lb-dot"></span></div>' +
'<div class="lb-grp-membermain"><b>' + esc(m.username) + '</b>' + ownerBadge54(m) + plusBadge39(m) + '<div class="lb-note">' + esc(status) + '</div></div>' +
'<span class="lb-grp-role role-' + esc(m.role) + '">' + esc(m.role) + ' · ' + Number(m.rank) + '</span>' +
(m.joinable && !m.local ? '<button class="lb-mini join" data-grp-join="' + esc(m.uid) + '">Join</button>' : '') +
(canRole && m.role !== 'Owner' && !m.local ? '<select class="lb-tool lb-grp-rolesel" data-grp-role="' + esc(m.uid) + '">' +
['Member', 'Mod', 'Admin'].map(function (r) { return '<option' + (r === m.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>' : '') +
'</div>';
}).join('') : '<p class="lb-note">No cloud members listed yet — join to be the first member shown here. Roles: Owner 255 · Admin 200 · Mod 100 · Member 1.</p>') +
'</section></div></div>';
el.innerHTML = html;
$('lbGrpBack').addEventListener('click', function () { state.groupDetail = null; renderGroups34(); });
var join = $('lbGrpJoin'); if (join) join.addEventListener('click', function () { groupJoinLeave34(true); });
var leave = $('lbGrpLeave'); if (leave) leave.addEventListener('click', function () { if (window.confirm('Leave ' + g.name + '?')) groupJoinLeave34(false); });
var wallGo = $('lbGrpWallGo'); if (wallGo) wallGo.addEventListener('click', groupWall34);
var wallIn = $('lbGrpWallInput'); if (wallIn) wallIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') groupWall34(); });
var shoutGo = $('lbGrpShoutGo'); if (shoutGo) shoutGo.addEventListener('click', groupShoutUi34);
el.querySelectorAll('[data-grp-game]').forEach(function (b) { b.addEventListener('click', function () {
var entry = CATALOG.filter(function (x) { return x.id === b.dataset.grpGame; })[0];
if (entry) playEntry(entry); else window.alert('That group game opens in Blox/Lumilox — game id: ' + b.dataset.grpGame);
}); });
el.querySelectorAll('[data-grp-join]').forEach(function (b) { b.addEventListener('click', function () {
var m = d.members.filter(function (x) { return x.uid === b.dataset.grpJoin; })[0];
if (m) joinFriend({ uid: m.uid, username: m.username, presence: { platform: m.platform, online: true, gameId: m.gameId, gameName: m.gameName, serverCode: m.serverCode, joinable: true } });
}); });
el.querySelectorAll('[data-grp-role]').forEach(function (sel) { sel.addEventListener('change', function () { groupRoleUi34(sel.dataset.grpRole, sel.value); }); });
var ga = $('lbGrpGameAdd'); if (ga) ga.addEventListener('click', function () { groupListAdd34('gameIds', ($('lbGrpGameInput') || {}).value); });
var sa = $('lbGrpStoreAdd'); if (sa) sa.addEventListener('click', function () { groupListAdd34('storeItemIds', ($('lbGrpStoreInput') || {}).value); });
restoreType34(snap);
}
function groupJoinLeave34(joining) {
var g = state.groupDetail.group;
var call = joining ? 'groupJoin' : 'groupLeave';
var finish = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'Sign in first.'); return; }
var m = mirror34();
if (joining) { if (!r.cloud) m.joined[g.id] = { role: 'Member', rank: 1 }; }
else delete m.joined[g.id];
saveMirror34(m);
window.alert(r.message || (joining ? 'Joined.' : 'Left.'));
state.groups = []; loadGroups34(); openGroup34(g.id);
};
if (window.launcher && window.launcher[call]) window.launcher[call]({ id: g.id }).then(finish).catch(function () { finish(null); });
else finish({ ok: false, error: 'Sign in first.' });
}
function groupWall34() {
var g = state.groupDetail.group, inp = $('lbGrpWallInput'), text = inp ? inp.value.trim() : '';
if (!text) return;
var finish = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'Sign in to post.'); return; }
if (!r.cloud && r.post) { var m = mirror34(); m.wall[g.id] = [r.post].concat(m.wall[g.id] || []); saveMirror34(m); }
if (r.message && !r.cloud) window.alert(r.message);
if (inp) inp.value = '';
openGroup34(g.id);
};
if (window.launcher && window.launcher.groupWall) window.launcher.groupWall({ id: g.id, text: text }).then(finish).catch(function () { finish(null); });
else finish(null);
}
function groupShoutUi34() {
var g = state.groupDetail.group, text = (($('lbGrpShoutInput') || {}).value || '').trim();
var finish = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'Shout could not save.'); return; }
if (!r.cloud) { var m = mirror34(); m.shout[g.id] = { text: text, by: (state.me && state.me.username) || 'You' }; saveMirror34(m); }
window.alert(r.message || 'Shout updated.'); openGroup34(g.id);
};
if (window.launcher && window.launcher.groupShout) window.launcher.groupShout({ id: g.id, text: text }).then(finish).catch(function () { finish(null); });
else finish(null);
}
function groupRoleUi34(targetUid, role) {
var g = state.groupDetail.group;
var finish = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'Role could not save.'); openGroup34(g.id); return; }
if (!r.cloud) { var m = mirror34(); m.roles[g.id + ':' + targetUid] = role; saveMirror34(m); }
window.alert(r.message || 'Role updated.'); openGroup34(g.id);
};
if (window.launcher && window.launcher.groupRole) window.launcher.groupRole({ id: g.id, targetUid: targetUid, role: role }).then(finish).catch(function () { finish(null); });
else finish(null);
}
function groupListAdd34(field, value) {
var g = state.groupDetail.group, v = String(value || '').trim(); if (!v) return;
var next = { gameIds: (g.gameIds || []).slice(), storeItemIds: (g.storeItemIds || []).slice() };
if (next[field].indexOf(v) < 0) next[field].push(v);
var finish = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'Could not save.'); return; }
if (!r.cloud) { var m = mirror34(); m.lists[g.id] = next; saveMirror34(m); }
window.alert(r.message || 'Saved.'); openGroup34(g.id);
};
if (window.launcher && window.launcher.groupLists) window.launcher.groupLists({ id: g.id, gameIds: next.gameIds, storeItemIds: next.storeItemIds }).then(finish).catch(function () { finish(null); });
else finish(null);
}
/* Social panel extras: requests / add / remove / block */
function loadFriendState34() {
if (!window.launcher || !window.launcher.friendState) return;
window.launcher.friendState().then(function (r) {
if (r && r.ok) {
var m = mirror34();
state.friendState = {
incoming: (r.incoming || []).filter(function (x) { return !m.handledIn[x.fromUid]; }),
outgoing: (r.outgoing || []).concat(m.requestsOut.filter(function (x) { return !(r.outgoing || []).some(function (y) { return y.toUid === x.toUid; }); })),
blocked: (r.blocked || []).concat(Object.keys(m.blocked).filter(function (u) { return !(r.blocked || []).some(function (b) { return b.uid === u; }); }).map(function (u) { return { uid: u, username: m.blocked[u] }; })),
rulesPending: !!r.rulesPending
};
renderSocial();
}
}).catch(function () {});
}
function friendAction34(call, fields, after) {
var finish = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'That could not save right now.'); return; }
if (r.message) window.alert(r.message);
if (after) after(r);
loadSocial(true); loadFriendState34();
};
if (window.launcher && window.launcher[call]) window.launcher[call](fields).then(finish).catch(function () { finish(null); });
else finish(null);
}

var AVA_COLORS = ['#7c3aed', '#db2777', '#ea580c', '#0d9488', '#2563eb', '#65a30d'];
function avaColor(name) { var h = 0; String(name || '?').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; }); return AVA_COLORS[h % AVA_COLORS.length]; }
function friendStatus(f) {
var p = f.presence || {};
if (f.bot) return { group: 'away', label: 'BOT - plays in Blox only', joinable: false };
if (p.platform && p.online) return { group: 'online', label: platformLabel34(p.platform) + (p.gameName ? ' · ' + p.gameName : ' · Online'), joinable: !!p.joinable, gameId: p.gameId, gameName: p.gameName, serverCode: p.serverCode, platform: p.platform };
if (p.kind === 'playing' || p.kind === 'playing-bloxnite' || p.kind === 'online') return { group: 'online', label: p.label || 'Online', joinable: !!p.gameId, gameId: p.gameId, gameName: p.gameName, platform: p.kind === 'playing-bloxnite' ? 'launcher' : 'blox' };
if (p.away) return { group: 'away', label: 'Away' + (p.platform ? ' · ' + platformLabel34(p.platform) : ''), joinable: false };
return { group: 'away', label: p.label || 'Away', joinable: false };
}
function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
function loadSocial(force) {
loadFriendState34();
if (!window.launcher || !window.launcher.getFriends) return;
window.launcher.getFriends(force ? {} : { cachedOnly: true }).then(function (r) {
if (r && r.ok && Array.isArray(r.friends)) { state.friends = r.friends; renderSocial(); }
if (force || !r || r.noCache) return window.launcher.getFriends({}).then(function (r2) {
if (r2 && r2.ok && Array.isArray(r2.friends)) { state.friends = r2.friends; renderSocial(); }
else if (r2 && !r2.ok && !state.friends.length) renderSocial(r2.error);
});
}).catch(function () {});
}
function renderSocial(err) {
var list = $('lbSocList'); if (!list) return;
var snap = snapType34();
var m34 = mirror34();
var friends = state.friends.filter(function (f) { return !m34.blocked[f.uid] && !m34.removed[f.uid]; });
var fs = state.friendState || { incoming: [], outgoing: [], blocked: [] };
var html = '';
if (state.socialTab === 'social') {
html += '<div class="lb-soc-add"><input class="lb-search" id="lbFriendSearch" placeholder="Add friend — search username" autocomplete="off">' +
'<button class="lb-mini join" id="lbFriendSearchGo">Search</button></div><div id="lbFriendResults">';
if (state.friendResults) {
if (!state.friendResults.length) html += '<div class="lb-empty">No players match. Usernames are case-sensitive — try the exact start of their name.</div>';
else html += state.friendResults.map(function (r) {
var already = friends.some(function (f) { return f.uid === r.uid; });
var sent = (fs.outgoing || []).some(function (x) { return x.toUid === r.uid; });
return '<div class="lb-friend"><div class="lb-ava" style="background:' + avaColor(r.username) + '">' + esc(String(r.username || '?')[0].toUpperCase()) + '</div>' +
'<div class="lb-fname">' + esc(r.username) + ownerBadge54(r) + plusBadge39(r) + '</div><div class="lb-fbtns">' +
(already ? '<span class="lb-note">Friends</span>' : sent ? '<span class="lb-note">Request sent</span>'
: '<button class="lb-mini join" data-add-friend="' + esc(r.uid) + '" data-add-name="' + esc(r.username) + '">Add</button>') + '</div></div>';
}).join('');
}
html += '</div>';
if ((fs.incoming || []).length) {
html += '<div class="lb-soc-group">Friend requests (' + fs.incoming.length + ')</div>' + fs.incoming.map(function (r) {
return '<div class="lb-friend"><div class="lb-ava" style="background:' + avaColor(r.fromName) + '">' + esc(String(r.fromName || '?')[0].toUpperCase()) + '</div>' +
'<div style="min-width:0"><div class="lb-fname">' + esc(r.fromName) + ownerBadge54({ uid: r.fromUid }) + '</div><div class="lb-fsub">wants to be friends</div></div>' +
'<div class="lb-fbtns"><button class="lb-mini join" data-accept="' + esc(r.fromUid) + '">Accept</button>' +
'<button class="lb-mini" data-decline="' + esc(r.fromUid) + '">Decline</button></div></div>';
}).join('');
}
if ((fs.outgoing || []).length) {
html += '<div class="lb-soc-group">Sent requests</div>' + fs.outgoing.map(function (r) {
return '<div class="lb-friend"><div class="lb-ava away" style="background:' + avaColor(r.toName) + '">' + esc(String(r.toName || '?')[0].toUpperCase()) + '<span class="lb-dot"></span></div>' +
'<div style="min-width:0"><div class="lb-fname">' + esc(r.toName) + ownerBadge54({ uid: r.toUid }) + '</div><div class="lb-fsub">Request pending</div></div></div>';
}).join('');
}
}
if (err && !friends.length) html += '<div class="lb-empty">' + esc(err) + '</div>';
else if (!friends.length) html += '<div class="lb-empty">No friends yet. Search a username above to add friends — the same list shows in Blox and Lumilox, with where they are playing.</div>';
else {
var rows = friends.map(function (f) { return { f: f, s: friendStatus(f) }; });
rows.sort(function (a, b) { return (a.s.group === b.s.group ? 0 : a.s.group === 'online' ? -1 : 1) || String(a.f.username).localeCompare(String(b.f.username)); });
var lastGroup = '';
rows.forEach(function (row) {
var f = row.f, s = row.s;
if (state.socialTab === 'social' && s.group !== lastGroup) { lastGroup = s.group; html += '<div class="lb-soc-group">' + (s.group === 'online' ? 'Online' : 'Away / Offline') + '</div>'; }
html += '<div class="lb-friend"><div class="lb-ava ' + (s.group === 'online' ? '' : 'away') + '" style="background:' + avaColor(f.username) + '">' +
esc(String(f.username || '?').slice(0, 1).toUpperCase()) + '<span class="lb-dot"></span></div>' +
'<div style="min-width:0"><div class="lb-fname">' + esc(f.username) + ownerBadge54(f) + plusBadge39(f) + (f.bot ? ' <span class="lb-note">BOT</span>' : '') + '</div>' +
'<div class="lb-fsub">' + esc(s.label) + '</div></div><div class="lb-fbtns">' +
(s.joinable ? '<button class="lb-mini join" data-join="' + esc(f.uid) + '">Join</button>' : '') +
(f.bot ? '' : '<button class="lb-mini" data-chat="' + esc(f.uid) + '" title="DM pop-out — same chats as Blox/Lumilox">Chat</button>' +
'<button class="lb-mini" data-friend-menu="' + esc(f.uid) + '" title="Remove or block">•••</button>') + '</div></div>' +
(f.bot ? '' : '<div class="lb-friend-actions" id="lbFa-' + esc(f.uid) + '" style="display:none">' +
'<button class="lb-mini" data-remove-friend="' + esc(f.uid) + '" data-name="' + esc(f.username) + '">Remove friend</button>' +
'<button class="lb-mini danger" data-block-friend="' + esc(f.uid) + '" data-name="' + esc(f.username) + '">Block</button></div>');
});
}
if (state.socialTab === 'social' && (fs.blocked || []).length) {
html += '<div class="lb-soc-group">Blocked</div>' + fs.blocked.map(function (b) {
return '<div class="lb-friend"><div class="lb-ava away" style="background:#3f3f46">' + esc(String(b.username || '?')[0].toUpperCase()) + '<span class="lb-dot"></span></div>' +
'<div class="lb-fname">' + esc(b.username) + '</div><div class="lb-fbtns"><button class="lb-mini" data-unblock="' + esc(b.uid) + '" data-name="' + esc(b.username) + '">Unblock</button></div></div>';
}).join('');
}
list.innerHTML = html;
function on(sel, fn) { list.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function () { fn(b); }); }); }
on('[data-chat]', function (b) { var f = state.friends.filter(function (x) { return x.uid === b.dataset.chat; })[0]; if (f) openChat(f); });
on('[data-join]', function (b) { var f = state.friends.filter(function (x) { return x.uid === b.dataset.join; })[0]; if (f) joinFriend(f); });
on('[data-friend-menu]', function (b) { var el = $('lbFa-' + b.dataset.friendMenu); if (el) el.style.display = el.style.display === 'none' ? 'flex' : 'none'; });
on('[data-accept]', function (b) { friendAction34('friendRespond', { fromUid: b.dataset.accept, accept: true }, function () { var mm = mirror34(); mm.handledIn[b.dataset.accept] = 1; saveMirror34(mm); }); });
on('[data-decline]', function (b) { friendAction34('friendRespond', { fromUid: b.dataset.decline, accept: false }, function () { var mm = mirror34(); mm.handledIn[b.dataset.decline] = 1; saveMirror34(mm); }); });
on('[data-add-friend]', function (b) { friendAction34('friendRequest', { toUid: b.dataset.addFriend, toName: b.dataset.addName }, function (r) { if (!r.cloud) { var mm = mirror34(); mm.requestsOut.push(r.request); saveMirror34(mm); } }); });
on('[data-remove-friend]', function (b) { if (window.confirm('Remove ' + b.dataset.name + ' from your friends?')) friendAction34('friendRemove', { uid: b.dataset.removeFriend, username: b.dataset.name }, function (r) { if (r.partial || !r.cloud) { var mm = mirror34(); mm.removed[b.dataset.removeFriend] = 1; saveMirror34(mm); } }); });
on('[data-block-friend]', function (b) { if (window.confirm('Block ' + b.dataset.name + '? They will be removed from your friends and cannot DM you.')) friendAction34('friendBlock', { uid: b.dataset.blockFriend, username: b.dataset.name }, function () { var mm = mirror34(); mm.blocked[b.dataset.blockFriend] = b.dataset.name; saveMirror34(mm); }); });
on('[data-unblock]', function (b) { friendAction34('friendBlock', { uid: b.dataset.unblock, username: b.dataset.name, unblock: true }, function () { var mm = mirror34(); delete mm.blocked[b.dataset.unblock]; delete mm.removed[b.dataset.unblock]; saveMirror34(mm); }); });
var go = $('lbFriendSearchGo'), inp = $('lbFriendSearch');
function search34() {
var q = inp ? inp.value.trim() : ''; if (!q) return;
var done = function (r) {
if (!r || !r.ok) { window.alert((r && r.error) || 'Player search could not run.'); return; }
state.friendResults = r.results || []; renderSocial();
};
if (window.launcher && window.launcher.friendSearch) window.launcher.friendSearch({ query: q }).then(done).catch(function () { done(null); });
else done(null);
}
if (go) go.addEventListener('click', search34);
if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') search34(); });
restoreType34(snap);
}
function joinFriend(f) {
var s = friendStatus(f);
if (window.launcher && window.launcher.joinFriend) {
window.launcher.joinFriend({ uid: f.uid, platform: s.platform || '', gameId: s.gameId || '', gameName: s.gameName || '', serverCode: s.serverCode || '' }).then(function (r) {
if (r && r.ok && r.launch) { var g = CATALOG.filter(function (x) { return x.id === r.launch; })[0]; if (g) { state.serverCode = s.serverCode || state.serverCode; playEntry(g); } }
else if (r && !r.ok) window.alert(r.error || 'Could not join right now.');
}).catch(function () { window.alert('Could not join right now.'); });
}
}
function openChat(f) {
if (window.launcher && window.launcher.openChatWindow) {
window.launcher.openChatWindow({ uid: f.uid, username: f.username, plusActive: personPlus39(f) }).then(function (r) {
if (!r || !r.ok) chatFallback(f);
}).catch(function () { chatFallback(f); });
} else chatFallback(f);
}
function chatFallback(f) {
var box = $('lbChatFb'); box.classList.add('on');
box.innerHTML = '<div style="padding:13px 16px;border-bottom:1px solid #2e2e38;display:flex;align-items:center"><b style="flex:1">' + esc(f.username) + ownerBadge54(f) + plusBadge39(f) + '</b>' +
'<button class="lb-mini" id="lbChatClose">Close</button></div><div id="lbChatMsgs" style="flex:1;overflow:auto;padding:14px" class="lb-note">Loading messages...</div>' +
'<div style="display:flex;gap:8px;padding:12px"><input id="lbChatInput" class="lb-search" style="min-width:0" placeholder="Message ' + esc(f.username) + '">' +
'<button class="lb-play" id="lbChatSend" style="padding:10px 18px">Send</button></div>';
$('lbChatClose').addEventListener('click', function () { box.classList.remove('on'); });
function load() {
if (!window.launcher || !window.launcher.getChatMessages) { var m0 = $('lbChatMsgs'); if (m0) m0.textContent = 'Messages are unavailable right now.'; return; }
window.launcher.getChatMessages(f.uid, {}).then(function (r) {
var el = $('lbChatMsgs'); if (!el) return;
if (!r || !r.ok) { el.textContent = (r && r.error) || 'Messages could not load.'; return; }
el.innerHTML = (r.messages || []).map(function (m) {
return '<div style="margin:0 0 10px"><b style="color:#fff">' + esc(m.senderUsername || '') + '</b><div>' + esc(m.text || '') + '</div></div>';
}).join('') || 'No messages yet. Say hi.';
el.scrollTop = el.scrollHeight;
});
}
function send() {
var inp = $('lbChatInput'); if (!inp) return;
var v = inp.value.trim(); if (!v) return; inp.value = '';
if (window.launcher && window.launcher.sendDm) window.launcher.sendDm(f.uid, v).then(load).catch(function () {});
}
$('lbChatSend').addEventListener('click', send);
$('lbChatInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
load();
}
function openCrosshairStudio() {
var s = Object.assign({ color: '#22c55e', size: 26, gap: 8, thick: 3, dot: true, shape: 'cross', offsetX: 0, offsetY: 0 }, store('crosshair', {}));
var modal = $('lbModal');
modal.innerHTML = '<div class="lb-sheet"><div style="flex:1"><h2>Crosshair Studio</h2>' +
'<p>Design a crosshair, then pin it over your screen. The overlay is click-through, so games still get every click. Close it any time from here.</p>' +
'<div id="lbChPreview" style="height:190px;background:linear-gradient(135deg,#172554,#365314);border-radius:12px;position:relative;overflow:hidden"></div>' +
'<div class="lb-row"><label>Color <input type="color" id="lbChColor" value="' + esc(s.color) + '"></label>' +
'<label>Size <input type="range" id="lbChSize" min="10" max="60" value="' + s.size + '"></label>' +
'<label>Gap <input type="range" id="lbChGap" min="0" max="30" value="' + s.gap + '"></label>' +
'<label>Thickness <input type="range" id="lbChThick" min="1" max="8" value="' + s.thick + '"></label>' +
'<label>Shape <select id="lbChShape" class="lb-tool"><option value="cross">Cross</option><option value="circle">Circle</option><option value="dot">Dot</option></select></label>' +
'<label><input type="checkbox" id="lbChDot" ' + (s.dot ? 'checked' : '') + '> Center dot</label></div>' +
'<div class="lb-row"><label>Move left/right <input type="range" id="lbChOffX" min="-400" max="400" step="1" value="' + s.offsetX + '"> <span id="lbChOffXVal">' + s.offsetX + 'px</span></label>' +
'<label>Move up/down <input type="range" id="lbChOffY" min="-400" max="400" step="1" value="' + s.offsetY + '"> <span id="lbChOffYVal">' + s.offsetY + 'px</span></label>' +
'<button class="lb-ghost" id="lbChCenter">Back to center</button></div>' +
'<p class="lb-note">Move the crosshair up, down, left or right with the sliders, or press the arrow keys here (Shift = 10px). Position is saved and the pinned overlay moves with it.</p>' +
'<div class="lb-row"><button class="lb-play" id="lbChPin">Pin overlay</button><button class="lb-ghost" id="lbChUnpin">Remove overlay</button>' +
'<button class="lb-ghost" id="lbChClose">Close</button></div><p class="lb-note" id="lbChNote"></p></div></div>';
modal.classList.add('on'); $('lbChShape').value = s.shape;
function read() { return { color: $('lbChColor').value, size: +$('lbChSize').value, gap: +$('lbChGap').value, thick: +$('lbChThick').value, dot: $('lbChDot').checked, shape: $('lbChShape').value, offsetX: Math.max(-400, Math.min(400, Math.round(+$('lbChOffX').value || 0))), offsetY: Math.max(-400, Math.min(400, Math.round(+$('lbChOffY').value || 0))) }; }
var pinned58 = false, pinTimer58 = 0;
function draw() {
var v = read(); save('crosshair', v);
$('lbChOffXVal').textContent = v.offsetX + 'px';
$('lbChOffYVal').textContent = v.offsetY + 'px';
$('lbChPreview').innerHTML = crosshairSvg(v, 400, 190);
if (pinned58) $('lbChNote').textContent = 'Overlay pinned' + (v.offsetX || v.offsetY ? ' at ' + v.offsetX + 'px, ' + v.offsetY + 'px from center.' : ' in the center of your screen.');
if (pinned58 && window.launcher && window.launcher.crosshairOverlay) {
clearTimeout(pinTimer58);
pinTimer58 = setTimeout(function () { window.launcher.crosshairOverlay({ show: true, settings: read() }).catch(function () {}); }, 120);
}
}
['lbChColor', 'lbChSize', 'lbChGap', 'lbChThick', 'lbChDot', 'lbChShape', 'lbChOffX', 'lbChOffY'].forEach(function (id) { $(id).addEventListener('input', draw); });
$('lbChCenter').addEventListener('click', function () { $('lbChOffX').value = 0; $('lbChOffY').value = 0; draw(); });
modal.addEventListener('keydown', function (e) {
var step = e.shiftKey ? 10 : 1, used = true;
if (e.key === 'ArrowLeft') $('lbChOffX').value = Math.max(-400, (+$('lbChOffX').value || 0) - step);
else if (e.key === 'ArrowRight') $('lbChOffX').value = Math.min(400, (+$('lbChOffX').value || 0) + step);
else if (e.key === 'ArrowUp') $('lbChOffY').value = Math.max(-400, (+$('lbChOffY').value || 0) - step);
else if (e.key === 'ArrowDown') $('lbChOffY').value = Math.min(400, (+$('lbChOffY').value || 0) + step);
else used = false;
if (used) { e.preventDefault(); draw(); }
});
draw();
$('lbChClose').addEventListener('click', function () { modal.classList.remove('on'); });
$('lbChPin').addEventListener('click', function () {
if (!window.launcher || !window.launcher.crosshairOverlay) { $('lbChNote').textContent = 'Update Lumiblox to pin the overlay.'; return; }
window.launcher.crosshairOverlay({ show: true, settings: read() }).then(function (r) { pinned58 = !!(r && r.ok);
$('lbChNote').textContent = r && r.ok ? 'Overlay pinned' + (read().offsetX || read().offsetY ? ' at ' + read().offsetX + 'px, ' + read().offsetY + 'px from center.' : ' in the center of your screen.') : ((r && r.error) || 'Overlay could not open.');
});
});
$('lbChUnpin').addEventListener('click', function () {
pinned58 = false; if (window.launcher && window.launcher.crosshairOverlay) window.launcher.crosshairOverlay({ show: false });
$('lbChNote').textContent = 'Overlay removed.';
});
}
function crosshairSvg(v, w, h) {
var cx = Math.max(8, Math.min(w - 8, w / 2 + (v.offsetX || 0) / 4)), cy = Math.max(8, Math.min(h - 8, h / 2 + (v.offsetY || 0) / 4)), s = v.size, g = v.gap, t = v.thick, c = v.color, out = '';
if (v.shape === 'circle') out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + s + '" fill="none" stroke="' + c + '" stroke-width="' + t + '"/>';
else if (v.shape === 'cross') out += '<path d="M' + cx + ' ' + (cy - g - s) + 'v' + s + 'M' + cx + ' ' + (cy + g) + 'v' + s + 'M' + (cx - g - s) + ' ' + cy + 'h' + s + 'M' + (cx + g) + ' ' + cy + 'h' + s + '" stroke="' + c + '" stroke-width="' + t + '" stroke-linecap="round"/>';
if (v.dot || v.shape === 'dot') out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.max(2, t) + '" fill="' + c + '"/>';
return '<svg width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '">' + out + '</svg>';
}
var mini = { game: null, raf: 0, keys: {}, mouse: { x: 480, y: 300, down: false }, s: null, awarded: false, gen: 0, fsViaIpc: false };
function hud(t) { var el = $('lbGameHud'); if (el) el.textContent = t; }
function clearInput33() { /* in place: packs hold the api.keys reference */
for (var k in mini.keys) mini.keys[k] = false; mini.mouse.down = false; mini.mouse.right = false; mini.mouse.down2 = false; }
/* ---- v2.5.34 auto-fullscreen games (default ON) ----
   Setting lives in localStorage (lumiblox28.autoFullscreen) and is
   mirrored to main-process settings (autoFullscreenGames) so the
   separate Blox / Lumilox / launcher-game windows obey it too.
   Settings -> Appearance toggles it; F11 / the game-bar button
   toggles fullscreen for the current game only. Leaving a game
   always exits fullscreen. Tools (Lumicode, Crosshair) never do. */
function autoFsOn33() { return state.autoFullscreen !== false; }
/* v2.5.56 realistic graphics: one quality contract for every pack. */
function graphics56() {
var map = { low: { quality: 'low', renderScale: 0.75, shadows: false, post: false, particles: 0.35 }, medium: { quality: 'medium', renderScale: 1, shadows: true, post: true, particles: 0.65 }, high: { quality: 'high', renderScale: 1.25, shadows: true, post: true, particles: 1 }, ultra: { quality: 'ultra', renderScale: 1.5, shadows: true, post: true, particles: 1.5 } };
var g = map[state.graphicsQuality56] || map.high;
try { localStorage.setItem('lumibloxGraphics56', JSON.stringify(g)); } catch (e) {}
return g;
}
function setGraphicsQuality56(q, persistMain) {
if (['low','medium','high','ultra'].indexOf(q) === -1) q = 'high';
state.graphicsQuality56 = q; save('graphicsQuality56', q); graphics56();
var btns = document.querySelectorAll('#graphicsQuality56 button');
for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-graphics56') === q);
if (persistMain !== false && window.launcher && window.launcher.setSettings) {
try { var p = window.launcher.setSettings({ graphicsQuality56: q }); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
}
function syncAutoFsUi33() {
var sw = $('autoFullscreen33'); if (sw) sw.setAttribute('aria-checked', autoFsOn33() ? 'true' : 'false');
var b = $('lbGameFs');
if (b) { var on = !!(document.fullscreenElement || mini.fsViaIpc);
b.setAttribute('aria-pressed', on ? 'true' : 'false');
b.innerHTML = on ? '&#9974; Exit fullscreen' : '&#9974; Fullscreen'; }
}
function setAutoFullscreen33(on, persistMain) {
state.autoFullscreen = !!on; save('autoFullscreen', state.autoFullscreen); syncAutoFsUi33();
if (persistMain !== false && window.launcher && window.launcher.setSettings) {
try { var p = window.launcher.setSettings({ autoFullscreenGames: state.autoFullscreen });
if (p && p.catch) p.catch(function () {}); } catch (e) {} }
}
function syncAutoFs33() { /* main settings win on boot (separate windows read them) */
syncAutoFsUi33();
if (!window.launcher || !window.launcher.getSettings) return;
try { window.launcher.getSettings().then(function (r) {
if (r && r.ok && r.settings && typeof r.settings.autoFullscreenGames === 'boolean')
setAutoFullscreen33(r.settings.autoFullscreenGames, false);
if (r && r.ok && r.settings && r.settings.graphicsQuality56) setGraphicsQuality56(r.settings.graphicsQuality56, false);
}).catch(function () {}); } catch (e) {}
}
function enterGameFs33(force) {
if (!force && !autoFsOn33()) return;
var el = $('lbGame'); if (!el || document.fullscreenElement) { syncAutoFsUi33(); return; }
function ipcFallback() {
if (window.launcher && window.launcher.setWindowFullscreen) {
mini.fsViaIpc = true; window.launcher.setWindowFullscreen(true); syncAutoFsUi33(); } }
try {
var p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : null;
if (p && p.catch) p.catch(function () {
try { var p2 = el.requestFullscreen(); if (p2 && p2.catch) p2.catch(ipcFallback); }
catch (e) { ipcFallback(); } });
else if (!el.requestFullscreen) ipcFallback();
} catch (e) {
try { var p3 = el.requestFullscreen(); if (p3 && p3.catch) p3.catch(ipcFallback); }
catch (e2) { ipcFallback(); } }
}
function exitGameFs33() {
if (document.fullscreenElement && document.exitFullscreen) {
try { var p = document.exitFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
if (mini.fsViaIpc) { mini.fsViaIpc = false;
if (window.launcher && window.launcher.setWindowFullscreen) window.launcher.setWindowFullscreen(false); }
syncAutoFsUi33();
}
function toggleGameFs33() {
if (document.fullscreenElement || mini.fsViaIpc) exitGameFs33(); else enterGameFs33(true);
}
/* Canvas backing store stays 960x600 (packs assume it); CSS size
   fills the wrap keeping the 8:5 aspect, letterboxed. */
function fitCanvas33() {
var wrap = $('lbCanvasWrap'), cv = $('lbCanvas'); if (!wrap || !cv) return;
var w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
var scale = Math.min(w / 960, h / 600);
cv.style.width = Math.floor(960 * scale) + 'px';
cv.style.height = Math.floor(600 * scale) + 'px';
/* keep any pack WebGL underlay exactly under the HUD canvas */
var r = cv.getBoundingClientRect(), pr = wrap.getBoundingClientRect();
wrap.querySelectorAll('canvas').forEach(function (c) {
if (c === cv) return;
c.style.left = (r.left - pr.left) + 'px'; c.style.top = (r.top - pr.top) + 'px';
c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
});
}
function cleanGameCanvas33() {
var wrap = $('lbCanvasWrap'), cv = $('lbCanvas'); if (!wrap || !cv) return;
wrap.querySelectorAll('canvas').forEach(function (c) { if (c !== cv) c.remove(); });
wrap.querySelectorAll('.cp-root').forEach(function (c) { c.remove(); });
cv.style.background = ''; cv.style.position = ''; cv.style.zIndex = '';
cv.style.width = ''; cv.style.height = ''; cv.style.display = '';
/* 2D packs resize the backing store; GL packs draw at 960x600.
   Resetting clears the previous game's frame too. */
if (cv.width !== 960) cv.width = 960;
if (cv.height !== 600) cv.height = 600;
var cx = cv.getContext && cv.getContext('2d');
if (cx) cx.clearRect(0, 0, cv.width, cv.height);
}
document.addEventListener('fullscreenchange', function () {
clearInput33(); syncAutoFsUi33();
requestAnimationFrame(fitCanvas33); setTimeout(fitCanvas33, 60);
});
window.addEventListener('resize', function () { if (mini.game) fitCanvas33(); });
window.addEventListener('blur', clearInput33);
document.addEventListener('visibilitychange', function () { if (document.hidden) clearInput33(); });
function startMini(g) {
if (!g) return;
var gen = ++mini.gen;
cancelAnimationFrame(mini.raf); mini.raf = 0;
clearInput33();
mini.game = g; mini.awarded = false; mini.s = null; cleanGameCanvas33();
var gameEl = $('lbGame'); if (gameEl) gameEl.classList.add('on');
var titleEl = $('lbGameTitle'); if (titleEl) titleEl.textContent = g.name + ' · 3D';
hud('Loading downloaded game…');
fitCanvas33(); requestAnimationFrame(fitCanvas33);
/* Request fullscreen synchronously inside the Play click (user
   gesture), before the async pack load — browsers/Electron may
   refuse it later. */
enterGameFs33(false);
if (!window.launcher || !window.launcher.packCode) { hud('Download this game first, then Play.'); return; }
window.launcher.packCode({ id: g.id }).then(function (r) {
if (gen !== mini.gen || mini.game !== g) return; /* left/restarted while loading */
if (!r || !r.ok) { hud((r && r.error) || 'Download this game first.'); return; }
window.__LB_PACK__ = null;
(0, eval)(r.code);
var pack = window.__LB_PACK__;
if (!pack || pack.id !== g.id || typeof pack.start !== 'function') { hud('Downloaded game could not start. Re-download it.'); return; }
var cv = $('lbCanvas');
var api = { canvas: cv, keys: mini.keys, mouse: mini.mouse,
hud: hud, graphics: graphics56(),
win: function (coins, msg) { winMini(coins, msg); },
lose: function (msg) { loseMini(msg); } };
mini.s = pack.start(api);
if (!mini.s || typeof mini.s.step !== 'function' || typeof mini.s.draw !== 'function' || typeof mini.s.state !== 'function') {
mini.s = null; hud('Downloaded game could not start. Re-download it.'); return; }
mini.s.over = false; mini.s.won = false;
window.__lbPackGame = mini.s;
fitCanvas33();
cancelAnimationFrame(mini.raf);
var last = performance.now();
function frame(now) {
if (gen !== mini.gen) return; /* stale loop from a previous game */
var dt = Math.min(0.033, Math.max(0, (now - last) / 1000)); last = now;
try {
if (mini.s && !mini.s.state().over) mini.s.step(dt);
if (mini.s) mini.s.draw();
} catch (err) {
hud('This game hit an error and stopped. Restart to try again, or Leave.');
clearInput33(); return; /* stop the loop instead of erroring every frame */
}
mini.raf = requestAnimationFrame(frame);
}
mini.raf = requestAnimationFrame(frame);
}).catch(function () { if (gen === mini.gen) hud('Downloaded game could not start. Re-download it.'); });
}
function stopMini() {
mini.gen++; /* cancels any pending pack load / stale raf loop */
cancelAnimationFrame(mini.raf); mini.raf = 0;
clearInput33();
mini.game = null; mini.s = null; window.__lbPackGame = null; cleanGameCanvas33();
exitGameFs33();
var gameEl = $('lbGame'); if (gameEl) gameEl.classList.remove('on');
state.current = null; reportPresence();
}
document.addEventListener('keydown', function (e) {
var tg = e.target;
if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' ||
  tg.tagName === 'SELECT' || tg.isContentEditable)) return;
if (!mini.game || !e.key) return;
var k = e.key.toLowerCase();
if (e.key === 'F11') { e.preventDefault(); toggleGameFs33(); return; }
if (e.key === 'Escape') {
/* Exile Realms (2.5.49): Esc is its active-pause menu, forwarded
   to the pack; leave via the game's Leave button. Other games:
   first Esc exits fullscreen, Esc while windowed leaves. */
if (state.current && state.current.id === 'exile-realms') { mini.keys.escape = true; e.preventDefault(); return; }
if (document.fullscreenElement || mini.fsViaIpc) exitGameFs33(); else stopMini();
return; }
mini.keys[k] = true;
if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab', 'alt'].indexOf(k) >= 0) e.preventDefault();
});
document.addEventListener('keyup', function (e) { if (e.key) mini.keys[e.key.toLowerCase()] = false; });
document.addEventListener('mousemove', function (e) {
var cv = $('lbCanvas'); if (!cv || !mini.game) return;
var r = cv.getBoundingClientRect();
if (!r.width || !r.height) return;
mini.mouse.x = (e.clientX - r.left) * 960 / r.width; mini.mouse.y = (e.clientY - r.top) * 600 / r.height;
});
document.addEventListener('mousedown', function (e) {
var tg = e.target;
if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' ||
  tg.tagName === 'SELECT' || tg.isContentEditable)) return;
if (!mini.game) return;
/* Right button is its own input (Exile heavy attack), not LMB. */
if (e.button === 2) { mini.mouse.right = true; mini.mouse.down2 = true; }
else mini.mouse.down = true; });
document.addEventListener('mouseup', function (e) {
if (e.button === 2) { mini.mouse.right = false; mini.mouse.down2 = false; }
else mini.mouse.down = false; });
document.addEventListener('contextmenu', function (e) { if (mini.game) e.preventDefault(); });
function axis() {
var x = (mini.keys.d || mini.keys.arrowright ? 1 : 0) - (mini.keys.a || mini.keys.arrowleft ? 1 : 0);
var y = (mini.keys.s || mini.keys.arrowdown ? 1 : 0) - (mini.keys.w || mini.keys.arrowup ? 1 : 0);
var pad = navigator.getGamepads && navigator.getGamepads()[0];
if (pad && pad.axes && pad.axes.length >= 2) { if (Math.abs(pad.axes[0]) > 0.2) x = pad.axes[0]; if (Math.abs(pad.axes[1]) > 0.2) y = pad.axes[1]; }
var m = Math.hypot(x, y) || 1; return { x: x / m * Math.min(1, Math.hypot(x, y)), y: y / m * Math.min(1, Math.hypot(x, y)) };
}
function rnd(a, b) { return a + Math.random() * (b - a); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function winMini(coins, msg) {
if (!mini.s || !mini.game || typeof mini.s.state !== 'function') return;
var s = mini.s.state(); if (!s || s.over) return;
if (!mini.awarded && window.launcher && window.launcher.awardCoins) {
mini.awarded = true;
window.launcher.awardCoins({ gameId: mini.game.id, amount: coins }).then(function (r) {
if (r && r.ok) hud(msg + ' +' + r.amount + ' Coins.');
else if (r && r.error) hud(msg + ' (' + r.error + ')');
}).catch(function () {});
}
}
function loseMini(msg) { if (mini.game) hud(msg); }
function baseState(extra) {
var s = { t: 0, over: false, won: false, msg: '', p: { x: 480, y: 420, r: 16, hp: 100, speed: 230 }, ents: [], shots: [], parts: [] };
Object.assign(s, extra || {});
s.hud = function () { return s.msg || s.hudText(); };
return s;
}
function initMini(id) {
var s;
if (id === 'turbo-rocket-cars') {
s = baseState({ car: { x: 200, y: 300, vx: 0, vy: 0, a: 0 }, bot: { x: 760, y: 300, vx: 0, vy: 0, a: Math.PI }, ball: { x: 480, y: 300, vx: 0, vy: 0 }, score: [0, 0], time: 90 });
s.hudText = function () { return 'You ' + s.score[0] + ' - ' + s.score[1] + ' BOT · ' + Math.ceil(s.time) + 's · WASD drive, Shift boost. First to 3.'; };
} else if (id === 'summit-legends-arena') {
s = baseState({ zone: 430, cd: 0 });
for (var i = 0; i < 9; i++) s.ents.push({ x: rnd(80, 880), y: rnd(70, 530), r: 15, hp: 60, kind: 'bot', cd: rnd(0.5, 1.6), name: 'BOT' });
s.hudText = function () { return 'Health ' + Math.ceil(s.p.hp) + ' · ' + (s.ents.length + 1) + ' heroes left · WASD + mouse, click/Space shoot. Stay in the zone.'; };
} else if (id === 'emberfall-online') {
s = baseState({ wood: 0, ore: 0, sword: false });
for (var a = 0; a < 7; a++) s.ents.push({ x: rnd(70, 890), y: rnd(70, 520), r: 20, kind: a % 2 ? 'ore' : 'tree', hp: 3 });
for (var b = 0; b < 4; b++) s.ents.push({ x: rnd(120, 840), y: rnd(80, 300), r: 18, kind: 'slime', hp: 50, cd: 0 });
s.hudText = function () { return 'Wood ' + s.wood + '/3 · Ore ' + s.ore + '/2 · ' + (s.sword ? 'Sword crafted! Click slimes to fight.' : 'Walk into trees/ore to gather, then press C to craft.') + ' Health ' + Math.ceil(s.p.hp); };
} else if (id === 'breakout-zone') {
s = baseState({ loot: 0, cd: 0, ammo: 24 });
for (var c = 0; c < 6; c++) s.ents.push({ x: rnd(80, 880), y: rnd(70, 430), r: 17, kind: 'crate', hp: 1 });
for (var d = 0; d < 5; d++) s.ents.push({ x: rnd(100, 860), y: rnd(80, 380), r: 15, kind: 'guard', hp: 45, cd: rnd(0.6, 1.8) });
s.hudText = function () { return 'Loot ' + s.loot + '/4 · Ammo ' + s.ammo + ' · Health ' + Math.ceil(s.p.hp) + ' · Loot crates, then reach the green extraction zone.'; };
} else if (id === 'astra-frontier') {
s = baseState({ boss: { x: 480, y: 150, r: 42, hp: 420, cd: 1 }, cd: [0, 0, 0] });
s.hudText = function () { return 'Health ' + Math.ceil(s.p.hp) + ' · Boss ' + Math.max(0, Math.ceil(s.boss.hp)) + ' · 1 star bolt · 2 heal · 3 nova (close range)'; };
} else if (id === 'driftbreath') {
s = baseState({ o2: 55, scrap: 0, repaired: false });
s.p.x = 120; s.p.y = 480;
for (var e = 0; e < 6; e++) s.ents.push({ x: rnd(90, 880), y: rnd(70, 500), r: 15, kind: 'o2', hp: 1 });
for (var f = 0; f < 5; f++) s.ents.push({ x: rnd(90, 880), y: rnd(70, 500), r: 15, kind: 'scrap', hp: 1 });
s.hudText = function () { return 'Oxygen ' + Math.ceil(s.o2) + ' · Scrap ' + s.scrap + '/4 · ' + (s.repaired ? 'Pod repaired! Board it at top-right.' : 'Collect scrap, then touch the pod (top-right) to repair.'); };
} else { /* deadbound-rails */
s = baseState({ fuel: 0, progress: 0, cd: 0 });
for (var g = 0; g < 5; g++) s.ents.push({ x: rnd(90, 870), y: rnd(90, 480), r: 16, kind: 'fuel', hp: 1 });
for (var h = 0; h < 5; h++) s.ents.push({ x: rnd(150, 860), y: rnd(80, 520), r: 16, kind: 'ghoul', hp: 55, cd: 0 });
s.hudText = function () { return 'Fuel ' + s.fuel + '/4 · Line ' + Math.floor(s.progress) + '% · Lobby ' + (state.serverCode || '') + ' · Click ghouls to fight, gather fuel, ride to the end.'; };
}
return s;
}
function shoot(from, tx, ty, dmg, friendly, speed) {
var a = Math.atan2(ty - from.y, tx - from.x);
mini.s.shots.push({ x: from.x, y: from.y, vx: Math.cos(a) * (speed || 520), vy: Math.sin(a) * (speed || 520), dmg: dmg, friendly: friendly, life: 1.1 });
}
function stepShots(dt, targets) {
var s = mini.s;
s.shots = s.shots.filter(function (sh) {
sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt;
if (sh.life <= 0 || sh.x < 0 || sh.x > 960 || sh.y < 0 || sh.y > 600) return false;
if (sh.friendly) {
for (var i = 0; i < targets.length; i++) if (dist(sh, targets[i]) < targets[i].r + 5) { targets[i].hp -= sh.dmg; return false; }
} else if (dist(sh, s.p) < s.p.r + 5) { s.p.hp -= sh.dmg; return false; }
return true;
});
}
function movePlayer(dt, speed) {
var s = mini.s, a = axis();
s.p.x = Math.max(24, Math.min(936, s.p.x + a.x * (speed || s.p.speed) * dt));
s.p.y = Math.max(24, Math.min(576, s.p.y + a.y * (speed || s.p.speed) * dt));
}
function stepMini(dt) {
var s = mini.s, id = mini.game.id; s.t += dt;
if (id === 'turbo-rocket-cars') {
s.time -= dt;
var a = axis(), boost = mini.keys.shift ? 1.8 : 1;
s.car.vx += a.x * 620 * boost * dt; s.car.vy += a.y * 620 * boost * dt;
var ba = Math.atan2(s.ball.y - s.bot.y, s.ball.x - s.bot.x);
s.bot.vx += Math.cos(ba) * 430 * dt; s.bot.vy += Math.sin(ba) * 430 * dt;
[s.car, s.bot].forEach(function (c) {
c.vx *= 0.985; c.vy *= 0.985; c.x += c.vx * dt; c.y += c.vy * dt;
c.x = Math.max(45, Math.min(915, c.x)); c.y = Math.max(45, Math.min(555, c.y));
if (Math.hypot(c.vx, c.vy) > 20) c.a = Math.atan2(c.vy, c.vx);
if (dist(c, s.ball) < 48) { var ang = Math.atan2(s.ball.y - c.y, s.ball.x - c.x); s.ball.vx = Math.cos(ang) * 430 + c.vx * 0.5; s.ball.vy = Math.sin(ang) * 430 + c.vy * 0.5; }
});
s.ball.x += s.ball.vx * dt; s.ball.y += s.ball.vy * dt; s.ball.vx *= 0.99; s.ball.vy *= 0.99;
if (s.ball.y < 40 || s.ball.y > 560) { s.ball.vy *= -1; s.ball.y = Math.max(40, Math.min(560, s.ball.y)); }
if (s.ball.x > 925 && s.ball.y > 230 && s.ball.y < 370) goal(0); else if (s.ball.x < 35 && s.ball.y > 230 && s.ball.y < 370) goal(1);
else if (s.ball.x < 35 || s.ball.x > 925) { s.ball.vx *= -1; s.ball.x = Math.max(35, Math.min(925, s.ball.x)); }
if (s.score[0] >= 3) winMini(40, 'You win the cup!');
else if (s.score[1] >= 3) loseMini('The BOT car wins. Restart to run it back.');
else if (s.time <= 0) { if (s.score[0] > s.score[1]) winMini(40, 'Full time - you win!'); else loseMini('Full time - the BOT car takes it.'); }
function goal(who) { s.score[who]++; s.ball = { x: 480, y: 300, vx: 0, vy: 0 }; s.car.x = 200; s.car.y = 300; s.bot.x = 760; s.bot.y = 300; }
return;
}
movePlayer(dt, id === 'driftbreath' ? 200 : 235);
if (id === 'summit-legends-arena') {
s.zone = Math.max(120, 430 - s.t * 5.5); s.cd -= dt;
if ((mini.mouse.down || mini.keys[' ']) && s.cd <= 0) { shoot(s.p, mini.mouse.x, mini.mouse.y, 22, true); s.cd = 0.24; }
s.ents.forEach(function (b) {
var d = dist(b, s.p), ang = Math.atan2(s.p.y - b.y, s.p.x - b.x);
if (d > 210) { b.x += Math.cos(ang) * 105 * dt; b.y += Math.sin(ang) * 105 * dt; }
if (Math.hypot(b.x - 480, b.y - 300) > s.zone) { b.x += (480 - b.x) * dt * 0.7; b.y += (300 - b.y) * dt * 0.7; b.hp -= 4 * dt; }
b.cd -= dt; if (d < 330 && b.cd <= 0) { shoot(b, s.p.x + rnd(-28, 28), s.p.y + rnd(-28, 28), 7, false, 420); b.cd = rnd(0.9, 1.7); }
});
stepShots(dt, s.ents);
s.ents = s.ents.filter(function (b) { return b.hp > 0; });
if (Math.hypot(s.p.x - 480, s.p.y - 300) > s.zone) s.p.hp -= 9 * dt;
if (!s.ents.length) winMini(50, 'Victory! Last hero standing.');
if (s.p.hp <= 0) loseMini('You were eliminated. Restart and drop again.');
} else if (id === 'emberfall-online') {
s.ents.forEach(function (e) {
if ((e.kind === 'tree' || e.kind === 'ore') && dist(e, s.p) < 42) {
e.hp -= dt * 1.6;
if (e.hp <= 0 && !e.done) { e.done = true; if (e.kind === 'tree') s.wood++; else s.ore++; }
}
if (e.kind === 'slime' && e.hp > 0) {
var d = dist(e, s.p), ang = Math.atan2(s.p.y - e.y, s.p.x - e.x);
if (d > 34) { e.x += Math.cos(ang) * 72 * dt; e.y += Math.sin(ang) * 72 * dt; }
e.cd -= dt; if (d < 44 && e.cd <= 0) { s.p.hp -= s.sword ? 4 : 9; e.cd = 0.9; }
if (mini.mouse.down && dist(mini.mouse, e) < 70 && d < 95) e.hp -= (s.sword ? 55 : 12) * dt;
}
});
if (mini.keys.c && s.wood >= 3 && s.ore >= 2) s.sword = true;
s.ents = s.ents.filter(function (e) { return !e.done && e.hp > 0; });
if (!s.ents.some(function (e) { return e.kind === 'slime'; })) winMini(40, 'Emberfall is safe. You win!');
if (s.p.hp <= 0) loseMini('The slimes got you. Gather and craft first next time.');
} else if (id === 'breakout-zone') {
s.cd -= dt;
if ((mini.mouse.down || mini.keys[' ']) && s.cd <= 0 && s.ammo > 0) { shoot(s.p, mini.mouse.x, mini.mouse.y, 24, true); s.cd = 0.22; s.ammo--; }
s.ents.forEach(function (e) {
if (e.kind === 'crate' && !e.done && dist(e, s.p) < 40) { e.done = true; s.loot++; s.ammo += 6; }
if (e.kind === 'guard' && e.hp > 0) {
var d = dist(e, s.p), ang = Math.atan2(s.p.y - e.y, s.p.x - e.x);
if (d < 300 && d > 150) { e.x += Math.cos(ang) * 88 * dt; e.y += Math.sin(ang) * 88 * dt; }
e.cd -= dt; if (d < 320 && e.cd <= 0) { shoot(e, s.p.x + rnd(-34, 34), s.p.y + rnd(-34, 34), 8, false, 440); e.cd = rnd(1, 1.8); }
}
});
stepShots(dt, s.ents.filter(function (e) { return e.kind === 'guard'; }));
s.ents = s.ents.filter(function (e) { return !e.done && e.hp > 0; });
if (s.loot >= 4 && s.p.x > 820 && s.p.y > 470) winMini(45, 'Extracted with the loot. Clean run!');
if (s.p.hp <= 0) loseMini('You did not make extraction. Restart and move cover to cover.');
} else if (id === 'astra-frontier') {
s.cd = s.cd.map(function (v) { return Math.max(0, v - dt); });
if (mini.keys['1'] && s.cd[0] <= 0) { shoot(s.p, s.boss.x, s.boss.y, 26, true, 560); s.cd[0] = 0.45; }
if (mini.keys['2'] && s.cd[1] <= 0) { s.p.hp = Math.min(100, s.p.hp + 28); s.cd[1] = 5; }
if (mini.keys['3'] && s.cd[2] <= 0) { if (dist(s.p, s.boss) < 190) s.boss.hp -= 65; s.cd[2] = 4; s.nova = 0.35; }
s.nova = Math.max(0, (s.nova || 0) - dt);
s.boss.x += Math.sin(s.t * 0.8) * 55 * dt; s.boss.cd -= dt;
if (s.boss.cd <= 0) { shoot(s.boss, s.p.x, s.p.y, 10, false, 360); shoot(s.boss, s.p.x + 70, s.p.y, 10, false, 360); shoot(s.boss, s.p.x - 70, s.p.y, 10, false, 360); s.boss.cd = 1.35; }
stepShots(dt, [s.boss]);
if (s.boss.hp <= 0) winMini(45, 'Boss defeated. The frontier is yours!');
if (s.p.hp <= 0) loseMini('The boss wins this time. Heal with 2 and keep moving.');
} else if (id === 'driftbreath') {
s.o2 -= dt * 1.15;
s.ents.forEach(function (e) {
if (!e.done && dist(e, s.p) < 38) { e.done = true; if (e.kind === 'o2') s.o2 = Math.min(70, s.o2 + 22); else s.scrap++; }
});
s.ents = s.ents.filter(function (e) { return !e.done; });
var pod = { x: 855, y: 105 };
if (!s.repaired && s.scrap >= 4 && dist(pod, s.p) < 70) s.repaired = true;
if (s.repaired && dist(pod, s.p) < 55) winMini(40, 'You made it home. Breathing easy!');
if (s.o2 <= 0) loseMini('Out of oxygen. Grab the blue O2 tanks first.');
} else if (id === 'deadbound-rails') {
s.cd -= dt;
if ((mini.mouse.down || mini.keys[' ']) && s.cd <= 0) { shoot(s.p, mini.mouse.x, mini.mouse.y, 24, true); s.cd = 0.25; }
s.ents.forEach(function (e) {
if (e.kind === 'fuel' && !e.done && dist(e, s.p) < 40) { e.done = true; s.fuel++; }
if (e.kind === 'ghoul' && e.hp > 0) {
var d = dist(e, s.p), ang = Math.atan2(s.p.y - e.y, s.p.x - e.x);
if (d > 36) { e.x += Math.cos(ang) * 82 * dt; e.y += Math.sin(ang) * 82 * dt; }
e.cd -= dt; if (d < 46 && e.cd <= 0) { s.p.hp -= 8; e.cd = 0.9; }
}
});
stepShots(dt, s.ents.filter(function (e) { return e.kind === 'ghoul'; }));
s.ents = s.ents.filter(function (e) { return !e.done && e.hp > 0; });
if (s.fuel >= 4) s.progress += dt * 7;
if (s.progress >= 100) winMini(45, 'End of the line. You outran the night!');
if (s.p.hp <= 0) loseMini('The night crew got you. Restart and keep the lantern lit.');
}
}
function circle(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function label(ctx, t, x, y, c) { ctx.fillStyle = c || '#fff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(t, x, y); }
function drawMini(ctx) {
var s = mini.s, id = mini.game.id;
var bg = { 'turbo-rocket-cars': '#14532d', 'summit-legends-arena': '#134e4a', 'emberfall-online': '#3f2d16', 'breakout-zone': '#1f2937', 'astra-frontier': '#2e1065', 'driftbreath': '#020617', 'deadbound-rails': '#1c1917' }[id] || '#111827';
ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 600);
ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 1;
for (var x = 0; x <= 960; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke(); }
for (var y = 0; y <= 600; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(960, y); ctx.stroke(); }
if (id === 'turbo-rocket-cars') {
ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(35, 35, 890, 530);
ctx.beginPath(); ctx.arc(480, 300, 85, 0, 7); ctx.stroke();
ctx.fillStyle = '#38bdf8'; ctx.fillRect(18, 230, 17, 140); ctx.fillStyle = '#f97316'; ctx.fillRect(925, 230, 17, 140);
[s.car, s.bot].forEach(function (c, i) {
ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
ctx.fillStyle = i ? '#f97316' : '#dc2626'; ctx.fillRect(-28, -17, 56, 34);
ctx.fillStyle = '#93c5fd'; ctx.fillRect(-8, -12, 24, 24);
ctx.fillStyle = '#111'; [[-19, -20], [19, -20], [-19, 14], [19, 14]].forEach(function (w) { ctx.fillRect(w[0], w[1], 13, 7); });
ctx.restore(); label(ctx, i ? 'BOT' : 'YOU', c.x, c.y - 32);
});
circle(ctx, s.ball.x, s.ball.y, 21, '#fff'); circle(ctx, s.ball.x, s.ball.y, 8, '#111827');
} else {
if (id === 'summit-legends-arena') { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(480, 300, s.zone, 0, 7); ctx.stroke(); }
if (id === 'breakout-zone') { ctx.fillStyle = 'rgba(34,197,94,.35)'; ctx.fillRect(820, 470, 120, 110); label(ctx, 'EXTRACT', 880, 530, '#bbf7d0'); }
if (id === 'driftbreath') {
for (var i = 0; i < 70; i++) circle(ctx, (i * 137) % 960, (i * 89) % 600, 2, '#e2e8f0');
ctx.fillStyle = s.repaired ? '#22c55e' : '#dc2626'; ctx.fillRect(812, 68, 88, 74); label(ctx, 'POD', 856, 112);
}
if (id === 'deadbound-rails') {
ctx.fillStyle = '#44403c'; ctx.fillRect(0, 285, 960, 34);
ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 292); ctx.lineTo(960, 292); ctx.moveTo(0, 312); ctx.lineTo(960, 312); ctx.stroke();
ctx.fillStyle = '#292524'; ctx.fillRect(60 + s.progress * 7.4, 238, 150, 52); label(ctx, 'TRAIN', 135 + s.progress * 7.4, 270, '#fbbf24');
}
if (id === 'astra-frontier') {
circle(ctx, s.boss.x, s.boss.y, s.boss.r, '#db2777'); circle(ctx, s.boss.x - 14, s.boss.y - 8, 7, '#fff'); circle(ctx, s.boss.x + 14, s.boss.y - 8, 7, '#fff');
label(ctx, 'FRONTIER BOSS', s.boss.x, s.boss.y - 58, '#fbcfe8');
if (s.nova > 0) { ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(s.p.x, s.p.y, 120, 0, 7); ctx.stroke(); }
}
s.ents.forEach(function (e) {
var colors = { bot: '#f59e0b', tree: '#16a34a', ore: '#94a3b8', slime: '#dc2626', crate: '#b45309', guard: '#111827', o2: '#38bdf8', scrap: '#f59e0b', fuel: '#eab308', ghoul: '#e7e5e4' };
circle(ctx, e.x, e.y, e.r, colors[e.kind] || '#fff');
label(ctx, e.kind === 'bot' ? 'BOT' : e.kind.toUpperCase(), e.x, e.y - e.r - 7, 'rgba(255,255,255,.85)');
if (e.hp > 1 && e.kind !== 'tree' && e.kind !== 'ore') { ctx.fillStyle = '#111'; ctx.fillRect(e.x - 20, e.y + e.r + 4, 40, 5); ctx.fillStyle = '#22c55e'; ctx.fillRect(e.x - 20, e.y + e.r + 4, Math.max(0, Math.min(40, e.hp * 0.7)), 5); }
});
circle(ctx, s.p.x, s.p.y, s.p.r, '#38bdf8'); circle(ctx, s.p.x, s.p.y - 20, 10, '#fde68a'); label(ctx, 'YOU', s.p.x, s.p.y - 38);
ctx.fillStyle = '#111'; ctx.fillRect(s.p.x - 26, s.p.y + 22, 52, 6); ctx.fillStyle = '#22c55e'; ctx.fillRect(s.p.x - 26, s.p.y + 22, Math.max(0, s.p.hp) * 0.52, 6);
}
s.shots.forEach(function (sh) { circle(ctx, sh.x, sh.y, 4, sh.friendly ? '#fde68a' : '#f87171'); });
if (s.over) {
ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(0, 0, 960, 600);
ctx.fillStyle = s.won ? '#4ade80' : '#f87171'; ctx.font = '900 54px system-ui'; ctx.textAlign = 'center';
ctx.fillText(s.won ? 'YOU WIN' : 'GAME OVER', 480, 285);
ctx.fillStyle = '#fff'; ctx.font = '600 20px system-ui'; ctx.fillText(s.msg, 480, 330);
ctx.font = '600 16px system-ui'; ctx.fillText('Restart to play again, or Leave to go back to your library.', 480, 366);
}
}

/* v2.5.34: any update pops up — launcher + game packs. Queue,
   one at a time; Later = tomorrow, Remind me = in an hour
   (main persists snoozes). Works signed out. */
var updQueue31 = [], updCurrent31 = null, updEl31 = null;
function updName31(id) { var g = CATALOG.filter(function (x) { return x.id === id; })[0]; return g ? g.name : id; }
function updShow31() {
  if (!updEl31 || updCurrent31 || !updQueue31.length) return;
  updCurrent31 = updQueue31.shift(); updRender31();
}
function updClose31() { updCurrent31 = null; if (updEl31) updEl31.classList.remove('on'); updShow31(); }
function updSnooze31(choice) {
  var c = updCurrent31; if (!c) return;
  if (window.launcher && window.launcher.snoozeUpdate) window.launcher.snoozeUpdate({ key: c.key, choice: choice });
  updClose31();
}
function updRender31() {
  var c = updCurrent31; if (!c || !updEl31) return;
  var notes = (c.notes && c.notes.length) ? '<ul class="lb-upd-notes">' + c.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '';
  var bar = (c.phase === 'downloading') ? '<div class="lb-upd-bar"><div id="lbUpdBarFill" style="width:' + (c.percent || 0) + '%"></div></div><p>' + esc(c.message || '') + '</p>' : '';
  var btns = '';
  if (c.phase === 'available') btns = '<button class="lb-upd-now" id="lbUpdNow">Update Now</button><button class="lb-upd-ghost" id="lbUpdRemind">Remind me in 1 hour</button><button class="lb-upd-ghost" id="lbUpdLater">Later</button>';
  else if (c.phase === 'ready') btns = '<button class="lb-upd-now" id="lbUpdRestart">Restart Now</button><button class="lb-upd-ghost" id="lbUpdLater">Later</button>';
  else if (c.phase === 'failed') btns = '<button class="lb-upd-now" id="lbUpdNow">Try Again</button><button class="lb-upd-ghost" id="lbUpdLater">Later</button>';
  else if (c.phase === 'runtime') btns = '<button class="lb-upd-now" id="lbUpdFull">Get Full Download</button><button class="lb-upd-ghost" id="lbUpdLater">Later</button>';
  updEl31.innerHTML = '<div class="lb-upd-card" role="dialog" aria-modal="true" aria-label="Update available"><div class="lb-upd-logo">' + LOGO + '</div>' +
    '<h2>' + esc(c.title) + '</h2><p>' + esc(c.body) + '</p>' + notes + bar +
    '<div class="lb-upd-row">' + btns + '</div></div>';
  updEl31.classList.add('on');
  var now = $('lbUpdNow'); if (now) now.addEventListener('click', function () { updStart31(); });
  var later = $('lbUpdLater'); if (later) later.addEventListener('click', function () { updSnooze31('later'); });
  var rem = $('lbUpdRemind'); if (rem) rem.addEventListener('click', function () { updSnooze31('remind'); });
  var rs = $('lbUpdRestart'); if (rs) rs.addEventListener('click', function () { if (window.launcher) window.launcher.restartLauncher(); });
  var full = $('lbUpdFull'); if (full) full.addEventListener('click', function () { if (window.launcher && window.launcher.openFullDownload) window.launcher.openFullDownload(); updClose31(); });
}
function updStart31() {
  var c = updCurrent31; if (!c) return;
  c.phase = 'downloading'; c.percent = 0; c.message = 'Starting download…'; updRender31();
  if (c.kind === 'launcher') { if (window.launcher) window.launcher.downloadLauncherUpdate(); return; }
  if (!window.launcher || !window.launcher.packDownload) { c.phase = 'failed'; c.body = 'Download could not start.'; updRender31(); return; }
  window.launcher.packDownload({ id: c.id }).then(function (r) {
    if (r && r.ok) { if (r.pack) state.packs[c.id] = r.pack; renderGrid(); loadPacks();
      c.phase = 'ready-pack'; c.title = updName31(c.id) + ' updated'; c.body = 'Update downloaded — you can play now.';
      updEl31.innerHTML = '<div class="lb-upd-card" role="dialog" aria-modal="true"><div class="lb-upd-logo">' + LOGO + '</div><h2>' + esc(c.title) + '</h2><p>' + esc(c.body) + '</p><div class="lb-upd-row"><button class="lb-upd-now" id="lbUpdDone">Done</button></div></div>';
      $('lbUpdDone').addEventListener('click', updClose31);
    } else { c.phase = 'failed'; c.body = (r && r.error) || 'Update did not finish. Try again.'; updRender31(); }
  }).catch(function () { c.phase = 'failed'; c.body = 'Update did not finish. Try again.'; updRender31(); });
}
function updQueueLauncher31(s) {
  if (!s || !s.popupShow) return;
  var key = 'launcher:' + s.remoteVersion;
  if (s.state === 'downloading') {
    if (updCurrent31 && updCurrent31.kind === 'launcher') { updCurrent31.phase = 'downloading'; updCurrent31.percent = s.percent; updCurrent31.message = s.message; updRender31(); }
    return;
  }
  var item = { kind: 'launcher', key: key, notes: s.notes || [],
    phase: s.state === 'ready' ? 'ready' : s.state === 'failed' ? 'failed' : s.state === 'runtime-mismatch' ? 'runtime' : 'available',
    title: s.state === 'ready' ? 'Update ready' : 'Lumiblox update available',
    body: s.message || ('Lumiblox v' + s.remoteVersion + ' is available.') };
  if (updCurrent31 && updCurrent31.key === key) { Object.assign(updCurrent31, item); updRender31(); return; }
  updQueue31 = updQueue31.filter(function (q) { return q.key !== key; });
  updQueue31.unshift(item); updShow31();
}
function initUpdatePopups31() {
  updEl31 = document.createElement('div'); updEl31.id = 'lbUpdPop'; document.body.appendChild(updEl31);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && updCurrent31 && updCurrent31.phase === 'available') updSnooze31('remind'); });
  if (!window.launcher) return;
  if (window.launcher.onLauncherUpdate) window.launcher.onLauncherUpdate(updQueueLauncher31);
  if (window.launcher.getLauncherUpdateState) window.launcher.getLauncherUpdateState().then(updQueueLauncher31).catch(function () {});
  if (window.launcher.onUpdatePopup) window.launcher.onUpdatePopup(function (d) {
    if (!d || d.kind !== 'pack') return;
    var key = 'pack:' + d.id + ':' + d.toVersion;
    if ((updCurrent31 && updCurrent31.key === key) || updQueue31.some(function (q) { return q.key === key; })) return;
    updQueue31.push({ kind: 'pack', id: d.id, key: key, phase: 'available', notes: [],
      title: updName31(d.id) + ' update available',
      body: 'Version ' + d.toVersion + ' is ready' + (d.fromVersion ? ' (you have ' + d.fromVersion + ')' : '') + (d.size ? ' · ' + fmtSize(d.size) : '') + '. Update now to play the newest version.' });
    updShow31();
  });
  if (window.launcher.onPackProgress) window.launcher.onPackProgress(function (d) {
    if (updCurrent31 && updCurrent31.kind === 'pack' && updCurrent31.id === d.id && updCurrent31.phase === 'downloading') {
      updCurrent31.percent = d.percent; updCurrent31.message = d.message + ' ' + d.percent + '%'; updRender31();
    }
  });
}

window.__lumiblox28 = { catalog: CATALOG, startMini: startMini, stopMini: stopMini,
setAutoFullscreen: setAutoFullscreen33, setGraphicsQuality: setGraphicsQuality56, graphics56: graphics56, autoFullscreenOn: autoFsOn33, toggleGameFullscreen: toggleGameFs33, setTab: setTab, cover: cover, state: state, renderGrid: renderGrid, renderSocial: renderSocial, loadGroups34: loadGroups34, openGroup34: openGroup34, renderGroups34: renderGroups34, openDetail: openDetail, playEntry: playEntry, openCrosshairStudio: openCrosshairStudio, changelog47: CHANGELOG47, syncCode59: syncCode59, openChangelog47: openChangelog47, libraryClick58: libraryClick58, crosshairSvg: crosshairSvg, loadPacks: loadPacks, packOf: packOf, priceOf: priceOf, listPriceOf: listPriceOf, ownedGame: ownedGame, renderPlus: renderPlus, plusActive: plusActive, plusBadge39: plusBadge39, personPlus39: personPlus39, ownerBadge54: ownerBadge54, ownerBadgeHtml54: ownerBadgeHtml54, iAmOwner54: iAmOwner54, applyPlusTheme: applyPlusTheme, loadOwnership: loadOwnership, buyGame: buyGame, downloadEntry: downloadEntry, updQueueLauncher31: updQueueLauncher31, updQueue31: function(){return updQueue31;}, updCurrent31: function(){return updCurrent31;}, store40: store40, buildStore40: buildStore40, renderStore40: renderStore40, storeEntries40: storeEntries40 };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildShell); else buildShell();
})();
