/* Lumiblox 3D game pack exile-realms v3.1.2 - original code/art (c) Jeffery.
   Graphics: PBR-ish sun/hemisphere lighting, soft shadows, sky/clouds,
   fog/haze, gloss/reflections, ACES-ish post; quality via api.graphics
   or localStorage 'lumibloxGraphics56' (default high). Visual only.
   Exile Realms: original dark action-RPG. Six classes with ascendancies,
   a 160+ node passive tree, skill gems with socketed supports, spirit
   auras, dodge roll, reactive flasks, rarity loot + inventory, three
   zones and a telegraphed multi-phase boss vs labelled BOTs.
   v3.0.0 CAMPAIGN: 6 acts / 18 connected zones in the PoE2 shape —
   wreck-beach opening, a town camp per act, interconnected biome
   zones (mud, forest, desert, jungle ruins, islands, fallen city,
   nightmare), NPC story arcs, gated boss arenas, M world map with
   waypoints/fast travel, top tab bar, death respawn, Atlas tiers.
   v3.1.0 FIDELITY: PoE2-shaped HUD (life+ES orb, mana+spirit orb,
   segmented XP, LMB/Q/E/R/F/RMB skill bar with cooldown sweeps,
   flasks+auto charms, buff/debuff row, quest tracker under the
   corner minimap, boss bar + stun meter), Tab overlay map, dodge
   i-frames vs projectiles only + hold-Space sprint, red-flash
   unblockable slams, loot labels (Alt highlight, Z toggle), uncut
   skill/support/spirit gems with engrave choices, support sockets
   2->5 via orbs, tree search, paper-doll inventory + tooltips,
   character screen (C) with attributes/resistances, Esc pause.
   No third-party assets, names or code. */
window.__LB_PACK__={id:'exile-realms',version:'3.1.2',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
var seed=(api.seed!=null?api.seed:20261221^(Date.now()&0xffffff))|0;
function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1))}
function pick(a){return a[Math.floor(rnd()*a.length)]}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1));
  var t=a[i];a[i]=a[j];a[j]=t;}return a}

/* ================= classes, skills, supports, auras ================= */
/* skill kinds: proj, nova, slam (at aim), rain (delayed strikes at aim),
   dash (move + strike), orbit (blades around you), roar (buff + nova) */
function SK(n,kind,icon,col,dmg,mana,cd,cast,extra){
  var o={n:n,kind:kind,icon:icon,col:col,dmg:dmg,mana:mana,cd:cd,cast:cast,
    proj:1,chain:0,pierce:0,radius:3,spread:0,speed:26,slow:0,burn:0};
  if(extra)for(var k in extra)o[k]=extra[k];return o;}
var CLASSES=[
 {n:'Ironbound',attr:'Strength',col:'#b45309',cloak:'#7c2d12',weapon:'sword',
  hp:150,mana:60,spirit:50,speed:6.1,armor:10,dmg:1.12,desc:'A wall of iron and spite. Slams, whirlwinds, war-roars.',
  asc:[{n:'Oathbreaker',desc:'+18% damage, +40 life',mod:{dmg:0.18,life:40}},
       {n:'Bulwark',desc:'+16 armour, flasks 40% stronger',mod:{armor:16,flask:0.4}}],
  skills:[SK('Sunder Slam','slam','Q','#fb923c',34,8,1.6,0.32,{radius:3.6}),
          SK('Iron Whirlwind','nova','E','#facc15',26,10,3.2,0.15,{radius:3.4}),
          SK('Leap Crash','dash','R','#f87171',30,10,4.5,0.1,{radius:3.2}),
          SK('War Roar','roar','F','#fde68a',18,14,9,0.25,{radius:4.2})]},
 {n:'Shadebow',attr:'Dexterity',col:'#15803d',cloak:'#14532d',weapon:'bow',
  hp:112,mana:72,spirit:60,speed:6.9,armor:5,dmg:1.05,desc:'Arrows from the treeline. Fast, fragile, everywhere at once.',
  asc:[{n:'Deadeye',desc:'+10% crit chance, +15% crit damage',mod:{crit:0.10,critMul:0.15}},
       {n:'Pathfinder',desc:'+10% move speed, +1 flask charge',mod:{speed:0.10,flaskCharges:1}}],
  skills:[SK('Split Arrow','proj','Q','#4ade80',20,7,0.9,0.18,{proj:3,spread:0.22,pierce:1}),
          SK('Thorn Rain','rain','E','#a3e635',30,12,4.2,0.35,{radius:3.8}),
          SK('Vault Shot','dash','R','#86efac',24,9,3.8,0.05,{radius:2.6,proj:3,spread:0.3}),
          SK('Heartseeker','proj','F','#fde68a',58,16,7,0.4,{pierce:99,speed:40})]},
 {n:'Runeseer',attr:'Intelligence',col:'#2563eb',cloak:'#1e3a8a',weapon:'staff',
  hp:100,mana:118,spirit:80,speed:6.3,armor:4,dmg:1.08,desc:'Storms bound in carved stone. Chains lightning between foes.',
  asc:[{n:'Stormcaller',desc:'Skills chain +1 time',mod:{chain:1}},
       {n:'Chronomancer',desc:'-18% skill cooldowns',mod:{cdr:0.18}}],
  skills:[SK('Arc Bolt','proj','Q','#60a5fa',24,9,1.0,0.22,{chain:2,speed:30}),
          SK('Frost Nova','nova','E','#7dd3fc',24,11,3.6,0.2,{radius:4,slow:0.55}),
          SK('Meteor Sigil','rain','R','#fb7185',52,18,6.5,0.45,{radius:4.2,burn:6}),
          SK('Storm Call','rain','F','#c084fc',40,20,8,0.35,{radius:5,chain:2})]},
 {n:'Thornwarden',attr:'Str / Dex',col:'#65a30d',cloak:'#365314',weapon:'spear',
  hp:132,mana:66,spirit:60,speed:6.6,armor:8,dmg:1.06,desc:'The mire fights through her. Thorns, pounces, living blades.',
  asc:[{n:'Wildheart',desc:'+60 life, +1.2 life regen/s',mod:{life:60,regenHp:1.2}},
       {n:'Briarfang',desc:'+12% damage, hits leech life',mod:{dmg:0.12,leech:0.05}}],
  skills:[SK('Thorn Lash','proj','Q','#a3e635',23,7,0.9,0.16,{pierce:3,speed:32,slow:0.25}),
          SK('Bramble Burst','nova','E','#4ade80',26,10,3.4,0.2,{radius:3.8,slow:0.5}),
          SK('Pounce','dash','R','#bef264',30,10,4.2,0.08,{radius:3}),
          SK('Verdant Wrath','orbit','F','#22c55e',16,15,10,0.25,{radius:3.2})]},
 {n:'Embercaller',attr:'Str / Int',col:'#dc2626',cloak:'#7f1d1d',weapon:'staff',
  hp:124,mana:96,spirit:70,speed:6.2,armor:7,dmg:1.1,desc:'Fire answers when he calls. Everything burns, eventually.',
  asc:[{n:'Pyre Lord',desc:'+16% damage, hits ignite',mod:{dmg:0.16,burn:5}},
       {n:'Ashen Saint',desc:'+50 life, +30 spirit',mod:{life:50,spirit:30}}],
  skills:[SK('Ember Bolt','proj','Q','#fb923c',25,8,0.95,0.2,{burn:5,speed:28}),
          SK('Flame Wave','proj','E','#f97316',21,11,3.0,0.25,{proj:5,spread:0.5,burn:4}),
          SK('Magma Slam','slam','R','#ef4444',42,14,5.2,0.38,{radius:4,burn:7}),
          SK('Inferno','rain','F','#facc15',46,20,9,0.45,{radius:5.2,burn:8})]},
 {n:'Nightweaver',attr:'Dex / Int',col:'#7c3aed',cloak:'#2e1065',weapon:'daggers',
  hp:106,mana:104,spirit:90,speed:6.8,armor:5,dmg:1.07,desc:'She is the pause between heartbeats. Darts, voids, eclipses.',
  asc:[{n:'Voidtouched',desc:'+40 spirit, +12% damage',mod:{spirit:40,dmg:0.12}},
       {n:'Shadowdancer',desc:'+8% speed, +8% crit chance',mod:{speed:0.08,crit:0.08}}],
  skills:[SK('Shadow Dart','proj','Q','#c084fc',22,7,0.8,0.14,{chain:1,speed:36}),
          SK('Void Nova','nova','E','#8b5cf6',27,11,3.4,0.2,{radius:4.1,slow:0.4}),
          SK('Blink Strike','dash','R','#e879f9',34,11,4.4,0.05,{radius:2.8}),
          SK('Eclipse Blades','orbit','F','#a78bfa',17,16,10,0.25,{radius:3.4})]}
];
var SUPPORTS=[
 {id:'brutality',n:'Brutality',desc:'+35% damage',col:'#f87171'},
 {id:'swift',n:'Swift Casting',desc:'-30% cooldown & cast time',col:'#7dd3fc'},
 {id:'ember',n:'Added Ember',desc:'+18% damage, hits ignite',col:'#fb923c'},
 {id:'frost',n:'Chilling Touch',desc:'Hits slow enemies 45%',col:'#bae6fd'},
 {id:'chain',n:'Chain',desc:'Projectiles chain +2 times',col:'#60a5fa'},
 {id:'pierce',n:'Pierce',desc:'Projectiles pierce +3 foes',col:'#a3e635'},
 {id:'multishot',n:'Multishot',desc:'+2 projectiles, -15% damage',col:'#4ade80'},
 {id:'bloom',n:'Area Bloom',desc:'+45% area radius',col:'#facc15'},
 {id:'leech',n:'Leech',desc:'Heal 6% of damage dealt',col:'#f472b6'},
 {id:'crit',n:'Crit Focus',desc:'+15% crit chance',col:'#fde68a'},
 {id:'siphon',n:'Mana Siphon',desc:'-40% mana cost',col:'#93c5fd'},
 {id:'echo',n:'Echo',desc:'Skill repeats once at 60% damage',col:'#c084fc'}
];
function supportById(id){for(var i=0;i<SUPPORTS.length;i++)if(SUPPORTS[i].id===id)return SUPPORTS[i];return null}
var AURAS=[
 {id:'emberAura',n:'Ember Aura',key:'3',reserve:30,desc:'+15% damage',mod:{dmg:0.15},col:'#fb923c'},
 {id:'stoneAura',n:'Stone Skin',key:'4',reserve:25,desc:'+12 armour',mod:{armor:12},col:'#a8a29e'},
 {id:'windAura',n:'Swift Wind',key:'5',reserve:20,desc:'+10% move speed',mod:{speed:0.10},col:'#7dd3fc'}
];

/* ================= passive tree (generated graph, 160+ nodes) ================= */
var THEMES=[
 {n:'Might',col:'#f87171',small:'+4% damage',mod:{dmg:0.04},
  notables:[['Heavy Hands','+14% damage',{dmg:0.14}],['Executioner','+18% damage, +4% crit',{dmg:0.18,crit:0.04}],
            ['Warlord','+12% damage, +30 life',{dmg:0.12,life:30}]]},
 {n:'Vitality',col:'#ef4444',small:'+14 life',mod:{life:14},
  notables:[['Thick Blood','+55 life',{life:55}],['Second Wind','+40 life, +1 regen/s',{life:40,regenHp:1}],
            ['Undying','+70 life',{life:70}]]},
 {n:'Finesse',col:'#4ade80',small:'+2% move speed',mod:{speed:0.02},
  notables:[['Fleetfoot','+8% move speed',{speed:0.08}],['Duelist','+6% speed, +8% damage',{speed:0.06,dmg:0.08}],
            ['Windrunner','+10% speed',{speed:0.10}]]},
 {n:'Precision',col:'#fde68a',small:'+2% crit chance',mod:{crit:0.02},
  notables:[['Deadly Aim','+8% crit chance',{crit:0.08}],['Heartpiercer','+6% crit, +25% crit damage',{crit:0.06,critMul:0.25}],
            ['Assassin','+10% crit chance',{crit:0.10}]]},
 {n:'Mind',col:'#60a5fa',small:'+12 mana',mod:{mana:12},
  notables:[['Deep Well','+45 mana, +1.5 mana regen/s',{mana:45,regenMana:1.5}],
            ['Clarity','+3 mana regen/s',{regenMana:3}],['Archmage','+60 mana',{mana:60}]]},
 {n:'Spirit',col:'#c084fc',small:'+6 spirit',mod:{spirit:6},
  notables:[['Soulbound','+25 spirit',{spirit:25}],['Warden Soul','+18 spirit, +6 armour',{spirit:18,armor:6}],
            ['Grand Soul','+35 spirit',{spirit:35}]]},
 {n:'Guard',col:'#a8a29e',small:'+4 armour',mod:{armor:4},
  notables:[['Iron Skin','+16 armour',{armor:16}],['Aegis','+12 armour, +25 life',{armor:12,life:25}],
            ['Fortress','+22 armour',{armor:22}]]},
 {n:'Flow',col:'#7dd3fc',small:'-3% cooldowns',mod:{cdr:0.03},
  notables:[['Battle Rhythm','-10% cooldowns',{cdr:0.10}],['Tempest','-8% cooldowns, +6% damage',{cdr:0.08,dmg:0.06}],
            ['Eternal Flow','-12% cooldowns',{cdr:0.12}]]},
 {n:'Alchemy',col:'#f472b6',small:'+10% flask power',mod:{flask:0.10},
  notables:[['Master Brewer','+35% flask power',{flask:0.35}],
            ['Blood Alchemy','+25% flask power, leech life',{flask:0.25,leech:0.03}],
            ['Elixir Lord','+45% flask power',{flask:0.45}]]},
 {n:'Dominion',col:'#fb923c',small:'+5% area',mod:{area:0.05},
  notables:[['Cataclysm','+18% area',{area:0.18}],['Shockwave','+12% area, +8% damage',{area:0.12,dmg:0.08}],
            ['Worldbreaker','+22% area',{area:0.22}]]}
];
var KEYSTONES=[
 {n:'Glass Heart',desc:'+45% damage, -22% maximum life',col:'#fda4af',flag:'glass'},
 {n:'Iron Colossus',desc:'+30 armour, +60 life, -12% move speed',col:'#d6d3d1',flag:'colossus'},
 {n:'Crimson Pact',desc:'Skills cost life instead of mana, +50 life',col:'#ef4444',flag:'crimson'},
 {n:'Void Pact',desc:'+60 spirit, mana regen halved',col:'#a78bfa',flag:'voidpact'},
 {n:'Blood Frenzy',desc:'Leech 8% of damage, flasks 50% weaker',col:'#f43f5e',flag:'frenzy'},
 {n:'Perfect Aim',desc:'+20% crit chance, -15% area',col:'#fde68a',flag:'aim'}
];
var NODES=[],EDGES=[];
function addNode(x,y,kind,name,desc,mod,col,flag){
  var nd={id:NODES.length,x:x,y:y,kind:kind,n:name,desc:desc,mod:mod||{},col:col||'#e2e8f0',
    flag:flag||null,adj:[]};
  NODES.push(nd);return nd;}
function link(a,b){if(a.adj.indexOf(b.id)<0){a.adj.push(b.id);b.adj.push(a.id);
  EDGES.push([a.id,b.id]);}}
(function buildTree(){
  var center=addNode(0,0,'hub','The Crossroads','Where every exile begins',{},'#facc15');
  var starts=[];
  for(var c=0;c<6;c++){var a0=c/6*Math.PI*2-Math.PI/2;
    starts.push(addNode(Math.cos(a0)*95,Math.sin(a0)*95,'start',
      CLASSES[c].n+' Start','Your path begins here',{},CLASSES[c].col));}
  starts.forEach(function(st){link(center,st);});
  for(var i=0;i<6;i++)link(starts[i],starts[(i+1)%6]);
  /* 18 clusters: 3 rings x 6 sectors, notable + 6 smalls each */
  var clusterNotables=[];
  for(var ring=0;ring<3;ring++)for(var sec=0;sec<6;sec++){
    var theme=THEMES[(sec+ring*3)%THEMES.length];
    var ang=sec/6*Math.PI*2-Math.PI/2+(ring%2?0.26:-0.13);
    var rad=215+ring*140;
    var cx=Math.cos(ang)*rad,cy=Math.sin(ang)*rad;
    var not=theme.notables[ring%theme.notables.length];
    var notable=addNode(cx,cy,'notable',not[0],not[1],not[2],theme.col);
    clusterNotables.push({node:notable,ring:ring,sec:sec});
    var prev=null;
    for(var k=0;k<6;k++){var aa=ang+k/6*Math.PI*2;
      var sm=addNode(cx+Math.cos(aa)*52,cy+Math.sin(aa)*52,'small',
        theme.n,theme.small,theme.mod,theme.col);
      link(notable,sm);if(prev)link(prev,sm);prev=sm;}
    link(prev,NODES[notable.id+1]);
  }
  /* connectors: ring0 clusters to nearest class starts, rings chained,
     neighbouring clusters in each ring linked */
  clusterNotables.forEach(function(cl){
    if(cl.ring===0)link(cl.node,starts[cl.sec]);
    if(cl.ring<2){var outer=clusterNotables.filter(function(o){
        return o.ring===cl.ring+1&&o.sec===cl.sec;})[0];
      var mx=(cl.node.x+outer.node.x)/2,my=(cl.node.y+outer.node.y)/2;
      var th=THEMES[(cl.sec+cl.ring)%THEMES.length];
      var mid=addNode(mx,my,'small',th.n,th.small,th.mod,th.col);
      link(cl.node,mid);link(mid,outer.node);}
    var nb=clusterNotables.filter(function(o){
      return o.ring===cl.ring&&o.sec===(cl.sec+1)%6;})[0];
    if(cl.sec<5||cl.ring===2)link(cl.node,nb.node);
  });
  /* keystones beyond the outer ring, each behind a path node */
  KEYSTONES.forEach(function(ks,i){
    var ang=i/6*Math.PI*2-Math.PI/2+0.52;
    var px=Math.cos(ang)*585,py=Math.sin(ang)*585;
    var path=addNode(Math.cos(ang)*520,Math.sin(ang)*520,'small',
      'Resolve','+6% damage, +20 life',{dmg:0.06,life:20},'#e2e8f0');
    var key=addNode(px,py,'keystone',ks.n,ks.desc,{},ks.col,ks.flag);
    link(path,key);
    var nearest=null,bd=1e9;
    clusterNotables.forEach(function(cl){if(cl.ring!==2)return;
      var d=dist(path.x,path.y,cl.node.x,cl.node.y);if(d<bd){bd=d;nearest=cl.node;}});
    link(path,nearest);
  });
})();

/* ================= zones & enemies ================= */
var ZONES=[
 {n:'Ashen Shore',sub:'Where the exile ships burn',ground:['#37312b','#3b352e','#332e28','#3e3830'],
  accent:'#5a4d3a',prop:'rock',sky:'#0c0a09',detail:'#6b5b43',wet:'#1d4e5e',count:14,
  foes:[{n:'Drowned Husk',kind:'melee',hp:46,dmg:9,sp:3.4,col:'#78716c',xp:14},
        {n:'Shore Stalker',kind:'melee',hp:38,dmg:11,sp:4.6,col:'#a16207',xp:16},
        {n:'Ash Spitter',kind:'ranged',hp:36,dmg:10,sp:3.0,col:'#b45309',xp:18},
        {n:'Wreck Brute',kind:'brute',hp:120,dmg:17,sp:2.5,col:'#57534e',xp:30}]},
 {n:'Sunken Mire',sub:'The water remembers every name',ground:['#1f2b1d','#232f20','#1c281b','#26331f'],
  accent:'#3d5a2a',prop:'tree',sky:'#071008',detail:'#4d7c0f',wet:'#123f3a',count:18,
  foes:[{n:'Mire Husk',kind:'melee',hp:72,dmg:13,sp:3.6,col:'#4d7c0f',xp:22},
        {n:'Thorn Stalker',kind:'melee',hp:58,dmg:16,sp:5.0,col:'#65a30d',xp:24},
        {n:'Bog Witch',kind:'ranged',hp:54,dmg:16,sp:3.2,col:'#7c3aed',xp:28},
        {n:'Mire Colossus',kind:'brute',hp:185,dmg:24,sp:2.6,col:'#365314',xp:44}]},
 {n:'Ember Citadel',sub:'Vaelith, the Ashen Warden, waits',ground:['#2e1e1b','#33221e','#2a1b18','#37251f'],
  accent:'#5c3226',prop:'pillar',sky:'#120606',detail:'#7c2d12',wet:'#f97316',count:10,
  foes:[{n:'Ember Husk',kind:'melee',hp:96,dmg:17,sp:3.9,col:'#b91c1c',xp:32},
        {n:'Cinder Archer',kind:'ranged',hp:70,dmg:20,sp:3.4,col:'#ea580c',xp:36},
        {n:'Ashen Knight',kind:'brute',hp:240,dmg:30,sp:2.9,col:'#7f1d1d',xp:58}]}
];

/* Act 2 + Act 3 zones (campaign v2) */
ZONES.push(
 {n:'Drowned Steps',sub:'Stairs the sea gave back',ground:['#1c2a30','#203038','#18242c','#24363e'],
  accent:'#2e5a66',prop:'rock',sky:'#060d12',detail:'#3d7a8a',wet:'#155e75',count:20,
  foes:[{n:'Tide Husk',kind:'melee',hp:110,dmg:20,sp:3.8,col:'#2e7d8f',xp:40},
        {n:'Reef Stalker',kind:'melee',hp:92,dmg:24,sp:5.1,col:'#0e7490',xp:44},
        {n:'Salt Witch',kind:'ranged',hp:84,dmg:24,sp:3.3,col:'#38bdf8',xp:48},
        {n:'Harbour Brute',kind:'brute',hp:300,dmg:34,sp:2.7,col:'#164e63',xp:70}]},
 {n:'Gloamwood',sub:'The trees lean in to listen',ground:['#1a2416','#1e2a18','#162012','#22301a'],
  accent:'#37512a',prop:'tree',sky:'#050a04',detail:'#5a7d3a',wet:'#1a3a2e',count:22,
  foes:[{n:'Gloam Husk',kind:'melee',hp:135,dmg:24,sp:3.9,col:'#4a6b2f',xp:50},
        {n:'Briar Stalker',kind:'melee',hp:112,dmg:28,sp:5.3,col:'#65a30d',xp:54},
        {n:'Moth Witch',kind:'ranged',hp:102,dmg:28,sp:3.4,col:'#a78bfa',xp:58},
        {n:'Elderwood Brute',kind:'brute',hp:360,dmg:40,sp:2.7,col:'#2d4a1e',xp:84}]},
 {n:'Miremother\'s Hollow',sub:'Sister Vane sings the drowned home',ground:['#221a2e','#271f36','#1d1628','#2c233e'],
  accent:'#4a3566',prop:'tree',sky:'#0a0614',detail:'#7c5aa8',wet:'#3b2a5e',count:14,
  foes:[{n:'Choir Husk',kind:'melee',hp:160,dmg:28,sp:4.0,col:'#6d4c9f',xp:62},
        {n:'Veil Archer',kind:'ranged',hp:120,dmg:32,sp:3.5,col:'#a78bfa',xp:66},
        {n:'Hollow Knight',kind:'brute',hp:430,dmg:46,sp:2.9,col:'#3b2a5e',xp:96}]},
 {n:'Cinder Wastes',sub:'Ash falls like grey snow',ground:['#2b2320','#302622','#261e1b','#352a25'],
  accent:'#5e4632',prop:'rock',sky:'#100a08',detail:'#8a6a45',wet:'#7c2d12',count:24,
  foes:[{n:'Cinder Husk',kind:'melee',hp:190,dmg:32,sp:4.1,col:'#9a6a3a',xp:72},
        {n:'Ash Runner',kind:'melee',hp:158,dmg:37,sp:5.5,col:'#d97706',xp:78},
        {n:'Pyre Witch',kind:'ranged',hp:145,dmg:37,sp:3.5,col:'#f97316',xp:84},
        {n:'Slag Brute',kind:'brute',hp:520,dmg:54,sp:2.8,col:'#57534e',xp:112}]},
 {n:'Shattered Causeway',sub:'A road held up by old promises',ground:['#26262e','#2b2b34','#212129','#30303a'],
  accent:'#4a4a5e',prop:'pillar',sky:'#08080f',detail:'#6a6a8a',wet:'#334155',count:26,
  foes:[{n:'Oath Husk',kind:'melee',hp:225,dmg:37,sp:4.2,col:'#7a7a9a',xp:86},
        {n:'Causeway Duelist',kind:'melee',hp:188,dmg:43,sp:5.6,col:'#a5b4fc',xp:92},
        {n:'Rune Archer',kind:'ranged',hp:170,dmg:43,sp:3.6,col:'#818cf8',xp:98},
        {n:'Bridge Colossus',kind:'brute',hp:620,dmg:62,sp:2.9,col:'#3f3f52',xp:130}]},
 {n:'Throne of Embers',sub:'Kaelith, Ember Sovereign, ends the story',ground:['#301a14','#36201a','#2a1611','#3d251d'],
  accent:'#6e3420',prop:'pillar',sky:'#140604',detail:'#a34a24',wet:'#f97316',count:16,
  foes:[{n:'Throne Husk',kind:'melee',hp:265,dmg:43,sp:4.3,col:'#c2410c',xp:104},
        {n:'Ember Oracle',kind:'ranged',hp:200,dmg:48,sp:3.7,col:'#fb923c',xp:110},
        {n:'Sovereign Guard',kind:'brute',hp:730,dmg:70,sp:3.0,col:'#7c2d12',xp:150}]}
);
var ACTS=[{n:'Act I — The Burning Shore',town:'Wrecklight Camp',zones:[0,1,2]},
          {n:'Act II — The Drowned Song',town:'Ilse\'s Landing',zones:[3,4,5]},
          {n:'Act III — The Ember Throne',town:'Ashwalker Rest',zones:[6,7,8]},
          {n:'Act IV — The Shattered Isles',town:'Gullrock Harbour',zones:[9,10,11]},
          {n:'Act V — The Ashen Capital',town:'Gatehouse Refuge',zones:[12,13,14]},
          {n:'Act VI — The Hollow Crown',town:'The Last Lantern',zones:[15,16,17]}];
var BOSSES=[{n:'Vaelith, Ashen Warden',col:'#991b1b'},
            {n:'Sister Vane, Miremother',col:'#6d28d9'},
            {n:'Kaelith, Ember Sovereign',col:'#c2410c'},
            {n:'Maevra, Tide Matriarch',col:'#0e7490'},
            {n:'Aurelion, the Gilded Saint',col:'#d97706'},
            {n:'The Hollow Sovereign',col:'#db2777'}];
function actOf(z){return Math.floor(z/3)}
function isBossZone(z){return z%3===2}
/* story: one quest + NPC per zone, original writing */
var STORY=[
 {npc:'Mara the Ferryman',quest:'Ashes on the Water',reward:60,
  intro:['Mara: "You washed up breathing. That makes you the lucky one."',
         'Mara: "The husks on this shore were passengers once. Clear them, and the old portal will wake."',
         'Quest: clear Ashen Shore and enter the portal north.']},
 {npc:'Old Tam',quest:'Names in the Water',reward:80,
  intro:['Old Tam: "Mind the mire, exile. It whispers in voices you know."',
         'Old Tam: "Burn out the packs and the way to the Citadel opens. Bring me quiet."',
         'Quest: clear the Sunken Mire.']},
 {npc:'Warden\'s Shade',quest:'The Ashen Warden',reward:220,
  intro:['A shade in scorched armour: "Vaelith was our warden. The fire took his oath and left the rest."',
         'Shade: "End him, and Act I ends with him. Roll through projectiles; red-flash slams you must walk out of."',
         'Quest: slay BOT Vaelith, Ashen Warden.']},
 {npc:'Captain Ilse',quest:'Stairs the Sea Gave Back',reward:140,
  intro:['Captain Ilse: "Act II, exile. My ship is below us, and her crew still walks the Steps."',
         'Ilse: "Clear the Drowned Steps. Whatever song they hum, do not hum along."',
         'Quest: clear the Drowned Steps.']},
 {npc:'Wren of the Gloam',quest:'The Leaning Trees',reward:170,
  intro:['Wren: "The Gloamwood leans in because Sister Vane taught it to listen."',
         'Wren: "Cut a path through her packs. The Hollow is close now."',
         'Quest: clear the Gloamwood.']},
 {npc:'The Drowned Choir',quest:'Silence the Song',reward:340,
  intro:['A hundred wet voices: "Sister Vane sings us home, home, home…"',
         'One voice, clearer: "She is not our mother. She is our cage. Break it."',
         'Quest: slay BOT Sister Vane, Miremother.']},
 {npc:'Ashwalker Pell',quest:'Grey Snow',reward:220,
  intro:['Pell: "Act III. The Cinder Wastes are what is left of the last army that marched on Kaelith."',
         'Pell: "You are the next army, exile. Try to be the last one needed."',
         'Quest: clear the Cinder Wastes.']},
 {npc:'Ser Corvane',quest:'Old Promises',reward:270,
  intro:['Ser Corvane: "This Causeway is held up by oaths. Mine included. I cannot leave it."',
         'Corvane: "You can. Clear the road, and take my blessing to the Throne."',
         'Quest: clear the Shattered Causeway.']},
 {npc:'The Last Lantern',quest:'Throne of Embers',reward:600,
  intro:['A lantern with no hand to hold it: "Kaelith burned the world to keep it warm."',
         'Lantern: "Kaelith is a door, not the house. Beyond him: isles, a capital, and the Crown that dreams."',
         'Quest: slay BOT Kaelith, Ember Sovereign. The sea-road beyond opens after.']}
];

/* Acts IV-VI zones (campaign v3): islands, fallen city, nightmare */
ZONES.push(
 {n:'Gullrock Shore',sub:'Salt, wreckage and a harbour that still breathes',ground:['#4a4034','#54483a','#3f362c','#5d5040'],
  accent:'#7a6a4a',prop:'palm',sky:'#0a1418',detail:'#8a7a52',wet:'#155e75',count:28,biome:'island',
  foes:[{n:'Tidebound Husk',kind:'melee',hp:300,dmg:48,sp:4.4,col:'#2e7d8f',xp:118},
        {n:'Gullrock Skirmisher',kind:'melee',hp:255,dmg:54,sp:5.8,col:'#a16207',xp:126},
        {n:'Stormcaller Acolyte',kind:'ranged',hp:225,dmg:54,sp:3.8,col:'#38bdf8',xp:132},
        {n:'Anchor Brute',kind:'brute',hp:820,dmg:78,sp:3.0,col:'#164e63',xp:170}]},
 {n:'Sunken Bell Reef',sub:'A drowned temple tolls under the tide',ground:['#22343a','#273c42','#1c2c32','#2e454c'],
  accent:'#3d6a72',prop:'statue',sky:'#060f14',detail:'#4d8a8f',wet:'#0e4a5e',count:30,biome:'reef',
  foes:[{n:'Reef Wraith',kind:'melee',hp:345,dmg:54,sp:4.5,col:'#3d8a9f',xp:138},
        {n:'Bell Diver',kind:'melee',hp:300,dmg:60,sp:5.9,col:'#0e7490',xp:146},
        {n:'Choir of Foam',kind:'ranged',hp:265,dmg:60,sp:3.9,col:'#7dd3fc',xp:152},
        {n:'Coral Colossus',kind:'brute',hp:940,dmg:86,sp:3.0,col:'#155e63',xp:192}]},
 {n:'Heartroot Sanctum',sub:'Maevra, Tide Matriarch, guards the root of the isles',ground:['#1e2e1c','#233622','#192818','#2a4026'],
  accent:'#3f662e',prop:'tree',sky:'#060f06',detail:'#5a8a3a',wet:'#14532d',count:18,biome:'jungle',
  foes:[{n:'Rootbound Husk',kind:'melee',hp:390,dmg:60,sp:4.6,col:'#4a7d2f',xp:158},
        {n:'Thorn Oracle',kind:'ranged',hp:300,dmg:66,sp:4.0,col:'#a3e635',xp:166},
        {n:'Sanctum Guardian',kind:'brute',hp:1060,dmg:94,sp:3.1,col:'#2d4a1e',xp:214}]},
 {n:'Ashen Capital Gates',sub:'Streets of a city that crowned its own fire',ground:['#33302c','#3a3632','#2b2825','#423d38'],
  accent:'#5e5648',prop:'lamp',sky:'#100e0c',detail:'#7a6e58',wet:'#44403c',count:32,biome:'city',
  foes:[{n:'Gate Militia Husk',kind:'melee',hp:440,dmg:66,sp:4.7,col:'#78716c',xp:178},
        {n:'Rooftop Crossbowman',kind:'ranged',hp:340,dmg:72,sp:4.0,col:'#d97706',xp:186},
        {n:'Plaza Duelist',kind:'melee',hp:385,dmg:74,sp:6.0,col:'#a8a29e',xp:192},
        {n:'Siege Brute',kind:'brute',hp:1180,dmg:102,sp:3.1,col:'#44403c',xp:236}]},
 {n:'Gilded Catacombs',sub:'Gold leaf over ten thousand quiet names',ground:['#2e2a22','#352f26','#27231d','#3d372c'],
  accent:'#6a5a34',prop:'grave',sky:'#0c0a06',detail:'#a3863f',wet:'#57534e',count:34,biome:'crypt',
  foes:[{n:'Catacomb Husk',kind:'melee',hp:495,dmg:72,sp:4.8,col:'#8a7a4a',xp:198},
        {n:'Gilded Archer',kind:'ranged',hp:385,dmg:78,sp:4.1,col:'#facc15',xp:206},
        {n:'Tomb Knight',kind:'brute',hp:1320,dmg:110,sp:3.2,col:'#57534e',xp:258}]},
 {n:'Solar Basilica',sub:'Aurelion, the Gilded Saint, will not set',ground:['#3a2f22','#423627','#33291e','#4c3f2e'],
  accent:'#8a6a34',prop:'pillar',sky:'#140f06',detail:'#c49a3f',wet:'#f59e0b',count:20,biome:'basilica',
  foes:[{n:'Basilica Penitent',kind:'melee',hp:550,dmg:78,sp:4.9,col:'#d97706',xp:218},
        {n:'Sun Oracle',kind:'ranged',hp:430,dmg:84,sp:4.2,col:'#fde68a',xp:226},
        {n:'Gilded Paladin',kind:'brute',hp:1460,dmg:118,sp:3.2,col:'#92400e',xp:282}]},
 {n:'Dreaming Expanse',sub:'The ground remembers being a sky',ground:['#241e33','#2a233d','#1f1a2e','#322a47'],
  accent:'#4a3a6e',prop:'crystal',sky:'#080614',detail:'#7c5aa8',wet:'#5b21b6',count:36,biome:'dream',
  foes:[{n:'Dream Husk',kind:'melee',hp:615,dmg:84,sp:5.0,col:'#7c5aa8',xp:238},
        {n:'Nightmare Stalker',kind:'melee',hp:540,dmg:92,sp:6.2,col:'#a78bfa',xp:248},
        {n:'Void Seer',kind:'ranged',hp:480,dmg:92,sp:4.3,col:'#c084fc',xp:254},
        {n:'Somnolent Colossus',kind:'brute',hp:1620,dmg:126,sp:3.2,col:'#3b2a5e',xp:310}]},
 {n:'Mirror of Sorrows',sub:'Every reflection is a road you did not take',ground:['#1e2633','#232e3d','#1a212e','#2a3647'],
  accent:'#3a4a66',prop:'crystal',sky:'#05080f',detail:'#5a7aa8',wet:'#2563eb',count:38,biome:'mirror',
  foes:[{n:'Mirror Husk',kind:'melee',hp:685,dmg:92,sp:5.1,col:'#5a7aa8',xp:262},
        {n:'Sorrow Duelist',kind:'melee',hp:605,dmg:100,sp:6.3,col:'#93c5fd',xp:272},
        {n:'Glass Oracle',kind:'ranged',hp:535,dmg:100,sp:4.4,col:'#bae6fd',xp:280},
        {n:'Shard Colossus',kind:'brute',hp:1800,dmg:136,sp:3.3,col:'#1e3a5f',xp:340}]},
 {n:'Nexus of the Hollow Crown',sub:'The Hollow Sovereign ends every story but yours',ground:['#2b1a26','#33202e','#241620','#3d2636'],
  accent:'#5e2a4a',prop:'crystal',sky:'#0f050c',detail:'#a83a7c',wet:'#db2777',count:22,biome:'nexus',
  foes:[{n:'Crown Husk',kind:'melee',hp:765,dmg:100,sp:5.2,col:'#a83a7c',xp:292},
        {n:'Hollow Oracle',kind:'ranged',hp:600,dmg:108,sp:4.5,col:'#f472b6',xp:300},
        {n:'Crown Guard',kind:'brute',hp:2000,dmg:146,sp:3.3,col:'#500f33',xp:372}]}
);
/* biome + prop palette per zone (terrain/world identity) */
var ZONE_BIOMES=['beach','mud','ruins','coast','forest','hollow','desert','causeway','citadel'];
var ZONE_PROPS=[['wreck','rock','crate','bones'],['tree','rock','bones'],['pillar','statue','grave'],
 ['rock','wreck','statue'],['tree','grave','rock'],['tree','crystal','bones'],
 ['cactus','bones','rock'],['pillar','statue','arch'],['pillar','statue','lamp'],
 ['palm','wreck','crate'],['statue','arch','rock'],['tree','statue','grave'],
 ['lamp','crate','cart'],['grave','pillar','statue'],['pillar','statue','lamp'],
 ['crystal','arch','rock'],['crystal','statue','arch'],['crystal','pillar','statue']];
ZONES.forEach(function(z,i){if(!z.biome)z.biome=ZONE_BIOMES[i];z.props=ZONE_PROPS[i];});

STORY.push(
 {npc:'Captain Ilse',quest:'Harbour of Gullrock',reward:320,
  intro:['Captain Ilse: "Act IV. We made the isles, exile — Gullrock Harbour still flies a flag."',
         'Ilse: "The tidebound dead hold the shore road. Clear it and the harbour breathes again."',
         'Quest: clear Gullrock Shore.']},
 {npc:'Bellkeeper Senn',quest:'The Sunken Bell',reward:380,
  intro:['Senn: "Hear it? The temple bell tolls with no hand on the rope."',
         'Senn: "Silence the reef packs and I will tell you what Maevra took from us."',
         'Quest: clear the Sunken Bell Reef.']},
 {npc:'Wren of the Gloam',quest:'Heartroot',reward:700,
  intro:['Wren: "Maevra was a healer once. The root grew through her and kept the shape."',
         'Wren: "Cut her free, exile. The capital road opens beyond the sanctum."',
         'Quest: slay BOT Maevra, Tide Matriarch.']},
 {npc:'Mara the Ferryman',quest:'Gates of the Capital',reward:460,
  intro:['Mara: "Act V. I ferried refugees out of this city once. Now I ferry you in."',
         'Mara: "The Gatehouse Refuge holds if the streets clear. Make them clear."',
         'Quest: clear the Ashen Capital Gates.']},
 {npc:'Ser Corvane',quest:'Names in Gold',reward:540,
  intro:['Ser Corvane: "My oath brought me here. The catacombs hold the names of my order."',
         'Corvane: "Walk them with a blade out, exile. Gold leaf hides rot well."',
         'Quest: clear the Gilded Catacombs.']},
 {npc:'The Last Lantern',quest:'The Saint Who Would Not Set',reward:950,
  intro:['Lantern: "Aurelion prayed for an endless day. Something answered with fire."',
         'Lantern: "Let the sun set on the basilica, and the dream-road opens."',
         'Quest: slay BOT Aurelion, the Gilded Saint.']},
 {npc:'Wren of the Gloam',quest:'Where the Ground Dreams',reward:640,
  intro:['Wren: "Act VI. I cannot follow you here — my shadow already left."',
         'Wren: "Cross the Dreaming Expanse. If you meet yourself, do not shake hands."',
         'Quest: clear the Dreaming Expanse.']},
 {npc:'Captain Ilse',quest:'Mirror of Sorrows',reward:760,
  intro:['Ilse, from the mirror: "Every road I did not sail is drowning in there."',
         'Ilse: "Break the mirror packs, exile. One road home is enough."',
         'Quest: clear the Mirror of Sorrows.']},
 {npc:'The Last Lantern',quest:'The Hollow Crown',reward:1500,
  intro:['Lantern: "The Hollow Sovereign wears every exile who almost made it."',
         'Lantern: "End the story, exile. Then the Atlas beyond it is yours to write."',
         'Quest: slay BOT The Hollow Sovereign — finish the campaign!']}
);
var ENDGAME_MODS=['BOTs +30% speed','BOTs ignite on hit','Extra loot rarity','BOTs +25% damage','Flasks refill slower','Bonus gold +100%'];

var RAR=[{n:'Normal',c:'#e7e5e4'},{n:'Magic',c:'#60a5fa'},
         {n:'Rare',c:'#facc15'},{n:'Unique',c:'#fb923c'}];
var SLOTS=['weapon','armor','helm','boots','amulet','ring'];
var SLOT_N={weapon:'Weapon',armor:'Armour',helm:'Helm',boots:'Boots',amulet:'Amulet',ring:'Ring'};
var ITEM_A=['Ashen','Ember','Thorn','Gloom','Storm','Rune','Void','Drowned','Cinder','Night'];
var ITEM_B={weapon:['Blade','Bow','Staff','Spear','Daggers','Mace'],
  armor:['Plate','Shroud','Vest','Mail'],helm:['Circlet','Helm','Hood','Crown'],
  boots:['Treads','Greaves','Striders'],amulet:['Talisman','Locket','Sigil'],
  ring:['Band','Loop','Signet']};
var UNIQUE_N=['Vaelith\'s Regret','The Last Lantern','Widow\'s Promise','Heart of the Mire'];
var itemSeq=1;
function makeItem(zoneIdx,forceRar){
  var r=rnd()-(zoneIdx*0.05);
  var rar=forceRar!=null?forceRar:(r<0.42?0:r<0.74?1:r<0.94?2:3);
  var slot=pick(SLOTS),scale=1+zoneIdx*0.55+rar*0.45;
  var mods={};
  if(slot==='weapon')mods.dmg=Math.round((6+ri(0,6))*scale);
  if(slot==='armor'){mods.armor=Math.round((4+ri(0,4))*scale);mods.life=Math.round(10*scale);mods.es=Math.round(5*scale);}
  if(slot==='helm'){mods.life=Math.round((8+ri(0,8))*scale);mods.mana=Math.round(6*scale);mods.es=Math.round(6*scale);}
  if(slot==='boots'){mods.speed=Math.round(3*scale);mods.life=Math.round(6*scale);}
  if(slot==='amulet'){mods.dmgPct=Math.round(4*scale);mods.crit=Math.round(2*scale);}
  if(slot==='ring'){mods.life=Math.round(8*scale);mods.mana=Math.round(8*scale);}
  if(rar>=1)mods.life=(mods.life||0)+ri(4,14);
  if(rar>=2){mods.crit=(mods.crit||0)+ri(2,5);mods.armor=(mods.armor||0)+ri(2,6);}
  if(rar>=3){mods.dmgPct=(mods.dmgPct||0)+10;mods.life=(mods.life||0)+30;}
  if(rar>=1){var resK=pick(['fireRes','coldRes','lightRes']);
    mods[resK]=(mods[resK]||0)+ri(6,14)+zoneIdx;}
  if(rar>=2){var atK=pick(['str','dex','int']);
    mods[atK]=(mods[atK]||0)+ri(4,10);}
  if(rar>=3)mods.chaosRes=(mods.chaosRes||0)+ri(5,10);
  var name=rar===3?pick(UNIQUE_N):pick(ITEM_A)+' '+pick(ITEM_B[slot]);
  var reqAttr=slot==='weapon'||slot==='armor'?'str':
    slot==='boots'||slot==='ring'?'dex':'int';
  return{id:itemSeq++,slot:slot,rar:rar,name:name,mods:mods,
    reqLevel:Math.max(1,zoneIdx*2+rar),reqAttr:reqAttr,
    reqAttrVal:8+zoneIdx*3+rar*4,
    power:Math.round((mods.dmg||0)*2+(mods.life||0)/3+(mods.armor||0)*2+
      (mods.dmgPct||0)*2+(mods.crit||0)*2+(mods.speed||0)*2+(mods.mana||0)/4)};
}
function modText(it){
  var m=it.mods,out=[];
  if(m.dmg)out.push('+'+m.dmg+' damage');
  if(m.dmgPct)out.push('+'+m.dmgPct+'% damage');
  if(m.life)out.push('+'+m.life+' life');
  if(m.mana)out.push('+'+m.mana+' mana');
  if(m.armor)out.push('+'+m.armor+' armour');
  if(m.speed)out.push('+'+m.speed+'% move speed');
  if(m.crit)out.push('+'+m.crit+'% crit chance');
  if(m.fireRes)out.push('+'+m.fireRes+'% fire resistance');
  if(m.coldRes)out.push('+'+m.coldRes+'% cold resistance');
  if(m.lightRes)out.push('+'+m.lightRes+'% lightning resistance');
  if(m.chaosRes)out.push('+'+m.chaosRes+'% chaos resistance');
  if(m.str)out.push('+'+m.str+' Strength');
  if(m.dex)out.push('+'+m.dex+' Dexterity');
  if(m.int)out.push('+'+m.int+' Intelligence');
  if(m.es)out.push('+'+m.es+' energy shield');
  return out.join(' · ');
}

/* ================= game state ================= */
var s={t:0,phase:'class',panel:null,zone:0,over:false,won:false,awarded:false,
  msg:'',msgT:0,shake:0,kills:0,hoverClass:0,classIdx:0,ascIdx:0,
  treePan:{x:0,y:0},treeZoom:0.46,selGem:0,sellMode:false,bossPhase:0,
  unlocked:{0:true},visited:{},questDone:{},dialogue:null,cutscene:null,
  campaignDone:false,endgameTier:0,egTier:0,egMods:[],mapSel:0,deaths:0,
  npc:{x:4.5,z:17},storySeen:{},overlayMap:false,lootLabels:true,
  treeSearch:'',treeSearchFocus:false,uncut:[],engrave:null};
var P={x:0,z:16,face:Math.PI,hp:100,mana:60,level:1,xp:0,xpNext:55,gold:0,
  points:6,alloc:{},walk:0,hurt:0,rollT:0,rollDx:0,rollDz:-1,iframes:0,
  castT:0,castSkill:null,atkCd:0,roarT:0,orbitT:0,orbitDmg:0,orbitLeech:0,
  flaskLife:3,flaskMana:3,flaskKill:0,auras:{},stats:null,
  gems:[],supportPool:[],inventory:[],equipped:{},cds:[0,0,0,0],
  es:0,esDelay:0,orbs:0,spiritBonus:0,reserveMul:1,esBonus:0,
  sprint:false,rollAge:9,heavyCd:0,chillT:0,burnT:0,
  charms:[{n:'Ember Charm',desc:'Auto: heal 18% life below 35% life',charges:2,max:2,col:'#fb923c',cd:0},
          {n:'Stone Charm',desc:'Auto: +armour shell below 50% life',charges:2,max:2,col:'#a8a29e',cd:0}],
  shellT:0};
var enemies=[],projs=[],eprojs=[],fx=[],dmgNums=[],loot=[],props=[],telegraphs=[];
var portal={x:0,z:-24,open:false};
var prevKeys={},prevMouse=false,drag=null;
function say(m){s.msg=m;s.msgT=3.6;hud(m)}
var SAVE_KEY='exile-realms-campaign-v2';
function persistCampaign(){try{if(typeof localStorage!=='undefined')
  localStorage.setItem(SAVE_KEY,JSON.stringify({unlocked:s.unlocked,
  questDone:s.questDone,campaignDone:s.campaignDone,
  endgameTier:s.endgameTier}));}catch(e){}}
(function loadCampaign(){try{if(typeof localStorage==='undefined')return;
  var raw=localStorage.getItem(SAVE_KEY);if(!raw)return;var o=JSON.parse(raw);
  if(o.unlocked)s.unlocked=o.unlocked;if(o.questDone)s.questDone=o.questDone;
  s.campaignDone=!!o.campaignDone;s.endgameTier=o.endgameTier||0;
  }catch(e){}})();
function showDialogue(title,lines,cut){s.dialogue={title:title,lines:lines,idx:0,cut:!!cut};}
function questOf(z){return STORY[z];}
function completeQuest(z){
  if(s.questDone[z])return;s.questDone[z]=true;
  var q=STORY[z];P.gold+=q.reward;P.points+=1;
  say('Quest complete: '+q.quest+' — +'+q.reward+' gold, +1 passive point');
  persistCampaign();
}
var BOUND={x:36,z:28};
/* ---- organic zone silhouette (visual only): each zone is an irregular
   landmass, not a rectangle. Seeded harmonics per zone give coves,
   headlands and a winding path, PoE-style. Gameplay bounds unchanged. */
function zoneShape57(zi,ang){
  var a=zi*1.618+0.7;
  return 0.94+0.13*Math.sin(ang*2+a)+0.09*Math.sin(ang*3+a*2.3)
    +0.055*Math.sin(ang*5+a*4.1)+0.035*Math.sin(ang*8+a*7.7);
}
function zoneEdge57(x,z){ /* 1 = on the silhouette edge, <1 inside */
  var ang=Math.atan2(x/BOUND.x,z/BOUND.z);
  return Math.hypot(x/BOUND.x,z/BOUND.z)/zoneShape57(s.zone,ang);
}
function pathX57(z){ /* winding path centreline for this zone */
  var a=s.zone*2.39+1.1;
  var taper=clamp((BOUND.z-Math.abs(z))/9,0,1);
  return (Math.sin(z*0.085+a)*7.5+Math.sin(z*0.021+a*2.7)*5.0)*taper;
}
function blobPath57(cx,cy,rx,ry,zi){ /* trace organic blob on 2D ctx */
  ctx.beginPath();
  for(var i=0;i<=44;i++){
    var ang=i/44*6.2832,r=zoneShape57(zi,ang);
    var px=cx+Math.sin(ang)*rx*r,py=cy+Math.cos(ang)*ry*r;
    if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.closePath();
}

function clampBound(e){
  var er=e.r||0.45;
  for(var pass=0;pass<2;pass++){
    e.x=clamp(e.x,-BOUND.x,BOUND.x);e.z=clamp(e.z,-BOUND.z,BOUND.z);
    props.forEach(function(pr){if(!pr.r)return;
      var d=dist(e.x,e.z,pr.x,pr.z),min=pr.r+er;
      if(d<min){if(d>0.01){e.x=pr.x+(e.x-pr.x)/d*min;
          e.z=pr.z+(e.z-pr.z)/d*min;}
        else{e.x=pr.x;e.z=pr.z+min;}}});
  }
  e.x=clamp(e.x,-BOUND.x,BOUND.x);e.z=clamp(e.z,-BOUND.z,BOUND.z);
}
/* ================= terrain heightfield =================
   One continuous ground mesh per zone (no tiles, no void beyond the
   walls). groundY() is the single source of truth: the mesh, player,
   BOTs, props, loot, telegraphs and camera all sample it, so nothing
   floats or sinks. The central path, spawn, portal and boss arena are
   flattened; outside the playable bounds the ground rises into hills. */
function hash2(x,z){var n=Math.sin(x*127.1+z*311.7+s.zone*74.7)*43758.5453;
  return n-Math.floor(n);}
function vnoise(x,z){
  var xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi;
  var u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  var a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function groundY(x,z){
  var biome=ZONES[s.zone].biome||'';
  var amp=(biome==='city'||biome==='basilica'||biome==='crypt')?0.35:
    (biome==='desert'||biome==='dream'||biome==='nexus')?1.35:
    (biome==='beach'||biome==='island'||biome==='coast')?0.7:1;
  var h=((vnoise(x*0.05,z*0.05)-0.5)*0.95+
        (vnoise(x*0.14+9,z*0.14-4)-0.5)*0.30)*amp;
  if(biome==='desert')h+=Math.sin(x*0.32+z*0.11)*0.22; /* dunes */
  if(biome==='beach'||biome==='island'||biome==='coast')
    h+=(z-18)*0.012; /* shore falls away south */
  if(biome==='dream'||biome==='nexus'||biome==='mirror')
    h+=Math.max(0,vnoise(x*0.09-4,z*0.09+6)-0.72)*1.6; /* dream swells */
  var path=clamp((Math.abs(x-pathX57(z))-3.2)/5,0,1);
  h*=0.10+0.90*path*path;
  var flat=Math.min(dist(x,z,0,22),dist(x,z,0,-24));
  var f=clamp((flat-4)/7,0,1);h*=0.12+0.88*f;
  if(isBossZone(s.zone)||s.egTier){var bf=clamp((dist(x,z,0,-18)-6)/8,0,1);
    h*=0.18+0.82*bf;}
  var edge=(zoneEdge57(x,z)-1)*30;
  if(edge>0)h+=Math.pow(edge,1.35)*0.20+edge*0.10;
  return h;
}

/* derived stats: class + level + ascendancy + passives + gear + auras */
function recompute(){
  var cl=CLASSES[s.classIdx];
  var st={maxHp:cl.hp+(P.level-1)*12,maxMana:cl.mana+(P.level-1)*5,
    maxSpirit:cl.spirit,dmgMul:cl.dmg+(P.level-1)*0.03,armor:cl.armor,
    speed:cl.speed,speedMul:1,crit:0.05,critMul:1.6,regenHp:0.6,regenMana:4.5,
    flaskMul:1,flaskCharges:3,areaMul:1,cdr:0,leech:0,chain:0,burn:0,
    flatDmg:0,reserved:0,flags:{},
    maxEs:Math.round((cl.attr.indexOf('Int')>=0?46:16)+(P.level-1)*3+(P.esBonus||0)),
    attr:{str:14+(cl.attr.indexOf('Str')>=0?22:0)+(P.level-1)*2,
          dex:14+(cl.attr.indexOf('Dex')>=0?22:0)+(P.level-1)*2,
          int:14+(cl.attr.indexOf('Int')>=0?22:0)+(P.level-1)*2},
    res:{fire:0,cold:0,light:0,chaos:0}};
  function apply(mod){
    if(!mod)return;
    if(mod.dmg)st.dmgMul+=mod.dmg;
    if(mod.life)st.maxHp+=mod.life;
    if(mod.mana)st.maxMana+=mod.mana;
    if(mod.spirit)st.maxSpirit+=mod.spirit;
    if(mod.armor)st.armor+=mod.armor;
    if(mod.speed)st.speedMul+=mod.speed;
    if(mod.crit)st.crit+=mod.crit;
    if(mod.critMul)st.critMul+=mod.critMul;
    if(mod.regenHp)st.regenHp+=mod.regenHp;
    if(mod.regenMana)st.regenMana+=mod.regenMana;
    if(mod.flask)st.flaskMul+=mod.flask;
    if(mod.flaskCharges)st.flaskCharges+=mod.flaskCharges;
    if(mod.area)st.areaMul+=mod.area;
    if(mod.cdr)st.cdr+=mod.cdr;
    if(mod.leech)st.leech+=mod.leech;
    if(mod.chain)st.chain+=mod.chain;
    if(mod.burn)st.burn+=mod.burn;
  }
  if(s.phase==='play'||s.phase==='asc')apply(cl.asc[s.ascIdx].mod);
  NODES.forEach(function(nd){if(P.alloc[nd.id]){apply(nd.mod);
    if(nd.flag)st.flags[nd.flag]=true;}});
  SLOTS.forEach(function(slot){var it=P.equipped[slot];if(!it)return;
    var m=it.mods;
    if(m.dmg)st.flatDmg+=m.dmg;
    if(m.dmgPct)st.dmgMul+=m.dmgPct/100;
    if(m.life)st.maxHp+=m.life;
    if(m.mana)st.maxMana+=m.mana;
    if(m.armor)st.armor+=m.armor;
    if(m.speed)st.speedMul+=m.speed/100;
    if(m.crit)st.crit+=m.crit/100;
    if(m.es)st.maxEs+=m.es;
    if(m.fireRes)st.res.fire+=m.fireRes;
    if(m.coldRes)st.res.cold+=m.coldRes;
    if(m.lightRes)st.res.light+=m.lightRes;
    if(m.chaosRes)st.res.chaos+=m.chaosRes;
    if(m.str)st.attr.str+=m.str;
    if(m.dex)st.attr.dex+=m.dex;
    if(m.int)st.attr.int+=m.int;});
  st.maxSpirit+=(P.spiritBonus||0);
  ['fire','cold','light'].forEach(function(k){st.res[k]=clamp(st.res[k],-60,75);});
  st.res.chaos=clamp(st.res.chaos,-60,75);
  AURAS.forEach(function(au){if(P.auras[au.id]){apply(au.mod);
    st.reserved+=Math.round(au.reserve*(P.reserveMul||1));}});
  if(st.flags.glass){st.dmgMul+=0.45;st.maxHp*=0.78;}
  if(st.flags.colossus){st.armor+=30;st.maxHp+=60;st.speedMul-=0.12;}
  if(st.flags.crimson)st.maxHp+=50;
  if(st.flags.voidpact){st.maxSpirit+=60;st.regenMana*=0.5;}
  if(st.flags.frenzy){st.leech+=0.08;st.flaskMul*=0.5;}
  if(st.flags.aim){st.crit+=0.20;st.areaMul-=0.15;}
  st.maxHp=Math.round(st.maxHp);st.maxMana=Math.round(st.maxMana);
  st.speed=cl.speed*st.speedMul*(P.roarT>0?1.12:1);
  st.cdr=clamp(st.cdr,0,0.6);st.crit=clamp(st.crit,0,0.9);
  P.stats=st;
  P.hp=clamp(P.hp,0,st.maxHp);P.mana=clamp(P.mana,0,st.maxMana);
  P.es=clamp(P.es||0,0,st.maxEs);
  return st;
}
function reservedSpirit(){return P.stats?P.stats.reserved:0}

function startNodeId(){return 1+s.classIdx}
function canAllocate(id){
  if(P.alloc[id]||P.points<=0)return false;
  return NODES[id].adj.some(function(a){return P.alloc[a];});
}
function allocate(id){
  if(!canAllocate(id))return false;
  P.alloc[id]=true;P.points--;recompute();
  say('Allocated '+NODES[id].n+' — '+NODES[id].desc+' ('+P.points+' points left)');
  return true;
}
function refundable(id){
  if(!P.alloc[id]||id===startNodeId())return false;
  /* removing it must not strand other allocated nodes */
  var seen={},q=[startNodeId()];seen[startNodeId()]=1;
  while(q.length){var cur=q.pop();
    NODES[cur].adj.forEach(function(a){
      if(a!==id&&P.alloc[a]&&!seen[a]){seen[a]=1;q.push(a);}});}
  for(var k in P.alloc)if(+k!==id&&!seen[k])return false;
  return true;
}
function refund(id){
  if(!refundable(id)){if(P.alloc[id])say('Cannot refund '+NODES[id].n+
    ' — other nodes depend on it. Refund from the edges inward.');return false;}
  delete P.alloc[id];P.points++;recompute();
  say('Refunded '+NODES[id].n+' ('+P.points+' points)');
  return true;
}

function setupClass(idx,ascIdx){
  s.classIdx=idx;s.ascIdx=ascIdx||0;
  var cl=CLASSES[idx];
  P.alloc={};P.alloc[startNodeId()]=true;P.points=6;
  P.level=1;P.xp=0;P.xpNext=55;P.gold=0;P.auras={};
  P.gems=cl.skills.map(function(sk){return{skill:sk,supports:[null,null],maxSockets:2,level:1};});
  P.orbs=0;P.spiritBonus=0;P.reserveMul=1;P.esBonus=0;s.uncut=[];s.engrave=null;
  P.charms.forEach(function(c){c.charges=c.max;c.cd=0;});
  P.sprint=false;P.heavyCd=0;P.chillT=0;P.burnT=0;P.shellT=0;
  var startSupports=shuffle(SUPPORTS.slice()).slice(0,6);
  P.supportPool=startSupports.map(function(sp,i){return{uid:i+1,sid:sp.id};});
  P.inventory=[];P.equipped={};P.cds=[0,0,0,0];
  recompute();
  P.hp=P.stats.maxHp;P.mana=P.stats.maxMana;P.es=P.stats.maxEs;
  P.flaskLife=P.stats.flaskCharges;P.flaskMana=P.stats.flaskCharges;
}

function spawnEnemy(def,x,z,boss){
  var scale=1+s.zone*0.22+(s.egTier||0)*0.35;
  var act=actOf(s.zone);
  var bossName=s.egTier?('Atlas Warden · Tier '+s.egTier):BOSSES[act].n;
  var e={name:'BOT '+(boss?bossName:def.n),kind:boss?'boss':def.kind,
    x:x,z:z,boss:!!boss,
    maxHp:boss?Math.round(2600*(1+act*0.62+(s.egTier||0)*0.6)):Math.round(def.hp*scale),
    dmg:boss?Math.round(26*(1+act*0.34+(s.egTier||0)*0.3)):Math.round(def.dmg*(1+(s.egTier||0)*0.18)),
    speed:boss?3.1:def.sp,col:boss?(s.egTier?'#0e7490':BOSSES[act].col):def.col,
    xp:boss?300:def.xp,face:Math.PI,atkCd:ri(0,10)/10,windup:0,windKind:null,
    hurt:0,slowT:0,slowAmt:0,burnT:0,burnDps:0,wob:rnd()*6.28,dead:false,
    abilityCd:3,phase:1,stun:0,stunT:0,
    r:boss?1.5:(def.kind==='brute'?0.95:0.6)};
  e.hp=e.maxHp;clampBound(e);enemies.push(e);return e;
}
function genZone(z,egTier){
  s.zone=z;s.egTier=egTier||0;s.mapSel=z;
  s.unlocked[z]=true;persistCampaign();
  var zone=ZONES[z];
  enemies=[];projs=[];eprojs=[];telegraphs=[];loot=[];props=[];fx=[];
  P.x=0;P.z=22;P.face=Math.PI;P.rollT=0;P.castT=0;
  portal={x:0,z:-24,open:false};s.bossPhase=0;
  /* scenery props with colliders, kept off the central path, spaced so
     visuals never overlap each other or the torches */
  for(var t=0;t<8;t++)props.push({x:(t%2?1:-1)*7,z:18-t*6,r:0.35,kind:'torch',seed:t});
  for(var i=0;i<90&&props.length<34;i++){
    var px=ri(-34,34),pz=ri(-26,26),pr2=0.9+((i*37)%10)/14;
    if(Math.abs(px)<5||dist(px,pz,0,22)<7||dist(px,pz,0,-24)<7)continue;
    if((isBossZone(z)||s.egTier)&&dist(px,pz,0,-18)<8)continue;
    var clash=false;
    for(var q=0;q<props.length;q++)
      if(dist(px,pz,props[q].x,props[q].z)<pr2+props[q].r+1.6){clash=true;break;}
    if(clash)continue;
    var pk=zone.props?zone.props[i%zone.props.length]:zone.prop;
    props.push({x:px,z:pz,r:(pk==='tree'||pk==='palm')?0.62:(pk==='pillar'||pk==='statue'||pk==='arch')?0.88:(pk==='wreck'||pk==='cart')?1.35:pr2,kind:pk,seed:i*1.7,vr:pr2});
  }
  /* town camp at the waypoint on each act's first zone (PoE2 hub) */
  if(z%3===0&&!s.egTier){
    props.push({x:-8,z:17.5,r:1.25,kind:'tent',seed:11,vr:1.4});
    props.push({x:8.5,z:18,r:1.25,kind:'tent',seed:12,vr:1.4});
    props.push({x:-6.5,z:13.5,r:0.8,kind:'crate',seed:13,vr:1});
    props.push({x:7,z:14,r:0.8,kind:'crate',seed:14,vr:1});
    props.push({x:-10.5,z:20,r:0.9,kind:'cart',seed:15,vr:1.2});
    props.push({x:10.5,z:20.5,r:0.35,kind:'lamp',seed:16,vr:1});
    props.push({x:-4.5,z:24,r:0.35,kind:'torch',seed:17});
    props.push({x:5,z:25,r:0.35,kind:'torch',seed:18});
  }
  /* boss arena ring: statues/pillars frame the gated arena */
  if(isBossZone(z)||s.egTier){
    for(var ba=0;ba<8;ba++){var bang=ba/8*Math.PI*2;
      props.push({x:Math.sin(bang)*11,z:-18+Math.cos(bang)*9,r:0.88,
        kind:ba%2?'statue':'pillar',seed:ba*2.3,vr:1.2});}
  }
  /* enemy packs */
  var packs=(isBossZone(z)||s.egTier)?3:5;
  for(var p=0;p<packs;p++){
    var cx=ri(-26,26),cz=12-p*9+ri(-2,2);
    if(Math.abs(cx)<6)cx+=cx<0?-8:8;
    var n=Math.ceil(zone.count/packs);
    for(var j=0;j<n;j++){
      var def=zone.foes[Math.min(zone.foes.length-1,
        Math.floor(Math.pow(rnd(),1.4)*zone.foes.length))];
      spawnEnemy(def,cx+ri(-4,4),cz+ri(-3,3),false);
    }
  }
  if(isBossZone(z)||s.egTier)spawnEnemy(zone.foes[0],0,-18,true);
  /* waypoint refill: flasks full, partial heal (town rule) */
  if(P.stats){P.flaskLife=P.stats.flaskCharges;P.flaskMana=P.stats.flaskCharges;
    P.hp=Math.min(P.stats.maxHp,P.hp+P.stats.maxHp*0.55);
    P.mana=P.stats.maxMana;P.es=P.stats.maxEs;}
  var act=actOf(z);
  if(s.egTier)say('Atlas Tier '+s.egTier+' — '+zone.n+' · '+s.egMods.join(' · ')+
    '. Slay the BOT Atlas Warden!');
  else say(ACTS[act].n+' · '+(z+1)+'/18 — '+zone.n+': '+zone.sub+
    (isBossZone(z)?'. Slay BOT '+BOSSES[act].n+'!':'. Clear the BOTs to open the portal.'));
  hud('Exile Realms · '+zone.n+' — Tab overlay map, M/U world map, C character, WASD move, Space roll/hold sprint.');
  /* story intro dialogue on first visit (not backdrop, not endgame) */
  if(s.phase==='play'&&!s.egTier&&!s.storySeen[z]){
    s.storySeen[z]=true;
    var lines=[];
    if(z%3===0)lines.push('✦ '+ACTS[act].n+' ✦','Town: '+ACTS[act].town+' — waypoint, flasks refilled here.');
    lines=lines.concat(STORY[z].intro);
    showDialogue(STORY[z].npc+' — '+STORY[z].quest,lines,z%3===0);
  }
}
function aliveEnemies(){return enemies.filter(function(e){return !e.dead})}
function bossRef(){var b=null;enemies.forEach(function(e){if(e.boss)b=e});return b}
function endRun(won,msg){
  if(s.over)return;s.over=true;s.won=won;say(msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(400+Math.min(300,Math.floor(P.gold/2))+P.level*10,
        'Vaelith falls. The Exile Realms are yours. Level '+P.level+', '+P.gold+' gold.');
      else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}
function gainXp(xp){
  P.xp+=xp;
  while(P.xp>=P.xpNext){P.xp-=P.xpNext;P.level++;
    P.xpNext=Math.round(55*Math.pow(P.level,1.35));
    P.points+=2;recompute();
    P.hp=Math.min(P.stats.maxHp,P.hp+P.stats.maxHp*0.3);
    say('LEVEL '+P.level+'! +2 passive points ('+P.points+' unspent — press P)');
    for(var i=0;i<14;i++)fx.push({x:P.x+Math.sin(i)*1.4,y:0.4,z:P.z+Math.cos(i)*1.4,
      vy:3.2,t:0.8,col:'#facc15',r:0.22});}
}
function dropLoot(e){
  var gold=ri(4,14)+s.zone*4+(e.boss?250:0);
  loot.push({x:e.x+0.7,z:e.z,kind:'gold',amt:gold,t:0});
  if(e.boss||rnd()<0.34)loot.push({x:e.x-0.8,z:e.z+0.4,kind:'item',
    item:makeItem(s.zone,e.boss?3:null),t:0});
  var roll=rnd();
  if(e.boss||roll<0.10)loot.push({x:e.x,z:e.z-0.9,kind:'uncut',
    gemKind:e.boss?'skill':pick(['skill','support','support','spirit']),
    gemLevel:1+Math.floor(s.zone/3),t:0});
  else if(roll<0.17)loot.push({x:e.x,z:e.z-0.9,kind:'orb',t:0});
  else if(roll<0.30){var sp=pick(SUPPORTS);
    loot.push({x:e.x,z:e.z-0.9,kind:'gem',sid:sp.id,t:0});}
}
function killEnemy(e){
  e.dead=true;s.kills++;gainXp(e.xp);dropLoot(e);
  P.flaskKill++;
  if(P.flaskKill>=4){P.flaskKill=0;
    if(P.flaskLife<P.stats.flaskCharges)P.flaskLife++;
    if(P.flaskMana<P.stats.flaskCharges)P.flaskMana++;
    P.charms.forEach(function(c){
      if(c.charges<c.max)c.charges++;});}
  for(var i=0;i<10;i++)fx.push({x:e.x,y:1,z:e.z,vy:ri(1,3),t:0.55,
    vx:Math.sin(i*2.4)*2.4,vz:Math.cos(i*2.4)*2.4,col:e.col,r:0.26});
  var left=aliveEnemies().length;
  if(e.boss&&s.egTier){
    if(left===0)completeEndgame();
    else say('Atlas Warden down! Clear '+left+' remaining BOTs.');
    return;}
  if(e.boss&&s.zone===17){
    completeQuest(17);
    if(left===0)completeCampaign();
    else say(BOSSES[actOf(s.zone)].n+' falls! Clear '+left+' remaining BOTs.');
    return;}
  if(left===0){
    if(!s.egTier)completeQuest(s.zone);
    if(s.zone<17||s.egTier){portal.open=true;
      say('Zone clear! Portal north is open — or press M and fast-travel from the world map.');}
  }
  else if(e.boss)say(BOSSES[actOf(s.zone)].n+' falls! Clear '+left+' remaining BOTs.');
  else if(left>0&&s.kills%5===0)say(left+' BOTs remain in '+ZONES[s.zone].n);
}
function completeCampaign(){
  if(!s.campaignDone){s.campaignDone=true;s.endgameTier=Math.max(s.endgameTier,1);
    persistCampaign();
    if(!s.awarded){s.awarded=true;
      try{if(api.win)api.win(600+Math.min(400,Math.floor(P.gold/2))+P.level*10,
        'Campaign complete! The Hollow Sovereign falls. Level '+P.level+', '+P.gold+' gold. Endgame Atlas unlocked (M).');}catch(e){}}}
  s.won=true;
  showDialogue('✦ CAMPAIGN COMPLETE ✦',
    ['The Hollow Crown shatters. For the first time, every shore is quiet.',
     'The Last Lantern: "The story is ended, exile. The Atlas beyond it is yours."',
     'Endgame unlocked: press M, open the Atlas tiers at the bottom of the map, and push higher tiers for better loot.',
     'You can keep playing this character — fast-travel anywhere from the map.'],true);
}
function completeEndgame(){
  var tier=s.egTier,reward=150+tier*120;
  P.gold+=reward;P.points+=1;
  s.endgameTier=Math.max(s.endgameTier,Math.min(5,tier+1));
  persistCampaign();
  showDialogue('Atlas Tier '+tier+' complete',
    ['The Atlas Warden shatters into map fragments.',
     '+'+reward+' gold, +1 passive point.'+
     (tier<5?' Atlas Tier '+(tier+1)+' unlocked — press M.':' Highest tier cleared. Run it again for loot!'),
     'Portal north returns you to the campaign, or press M to travel.'],true);
  portal.open=true;
}
function startEndgame(tier){
  if(!s.campaignDone){say('Finish the campaign (Act VI boss) to unlock the Atlas');return false;}
  if(tier>s.endgameTier){say('Atlas Tier '+tier+' is locked — clear Tier '+(tier-1)+' first');return false;}
  s.egMods=[ENDGAME_MODS[(tier-1)%ENDGAME_MODS.length],
            ENDGAME_MODS[(tier+2)%ENDGAME_MODS.length]];
  s.panel=null;
  genZone(ri(0,17),tier);
  return true;
}
function travelTo(z){
  if(!s.unlocked[z]){say(ZONES[z].n+' is locked — reach it through the campaign first');return false;}
  s.panel=null;genZone(z,0);
  say('Waypoint: '+ZONES[z].n+' — flasks refilled.');
  return true;
}
function hurtPlayer(dmg,src,kind){
  if(s.over||s.phase!=='play')return;
  /* dodge i-frames: first half of the roll only, and only vs
     projectiles / ordinary hits — big ground slams (unblockable)
     still land, you must walk/roll OUT of the circle */
  var rolling=P.rollT>0&&P.rollAge<0.19;
  if(P.iframes>0&&!rolling)return;
  if(kind!=='unblockable'&&rolling)return;
  if(kind==='unblockable'&&rolling)
    say('⚠ Unblockable slam — rolling through it does not work, get OUT of the red circle!');
  var armor=P.stats.armor+(P.shellT>0?40:0);
  var real=Math.max(1,Math.round(dmg*(1-armor/(armor+60))));
  if(P.es>0){var absorbed=Math.min(P.es,real);P.es-=absorbed;real-=absorbed;
    P.esDelay=3;
    if(real<=0){P.hurt=0.2;
      dmgNums.push({x:P.x,y:2.6,z:P.z,txt:'ES',col:'#bae6fd',t:0.7});return;}}
  P.hp-=real;P.iframes=Math.max(P.iframes,0.45);P.hurt=0.35;s.shake=0.32;
  if(kind==='projectile'&&rnd()<0.35)P.chillT=2.2;
  if(kind==='unblockable')P.burnT=2.5;
  /* charms trigger automatically */
  P.charms.forEach(function(c){
    if(c.charges<=0||c.cd>0)return;
    if(c.n==='Ember Charm'&&P.hp>0&&P.hp<P.stats.maxHp*0.35){
      c.charges--;c.cd=6;
      P.hp=Math.min(P.stats.maxHp,P.hp+P.stats.maxHp*0.18);
      say('🔥 Ember Charm auto-triggered (+18% life, '+c.charges+' charges)');}
    else if(c.n==='Stone Charm'&&P.hp>0&&P.hp<P.stats.maxHp*0.5){
      c.charges--;c.cd=6;P.shellT=4;
      say('🪨 Stone Charm auto-triggered (armour shell 4s, '+c.charges+' charges)');}
  });
  dmgNums.push({x:P.x,y:2.6,z:P.z,txt:'-'+real,col:'#f87171',t:0.9});
  if(P.hp<=0){s.deaths++;
    var lost=Math.floor(P.gold*0.1);P.gold-=lost;
    P.hp=P.stats.maxHp;P.mana=P.stats.maxMana;P.es=P.stats.maxEs;
    P.flaskLife=P.stats.flaskCharges;P.flaskMana=P.stats.flaskCharges;
    P.x=0;P.z=22;P.iframes=2;P.castT=0;P.castSkill=null;
    showDialogue('You died — '+ZONES[s.zone].n,
      ['The realm keeps its exiles… but not today.',
       'You wake at the '+ZONES[s.zone].n+' waypoint. -'+lost+' gold. Deaths: '+s.deaths,
       'Tip: Space dodge-rolls through projectiles; red-flash slams are unblockable — walk out. Hold Space after a roll to sprint.',
       'Press M to travel, P to spend points, C for your character sheet.'],false);
  }
}
function damageEnemy(e,raw,opts){
  if(e.dead)return;opts=opts||{};
  var crit=rnd()<P.stats.crit+(opts.crit||0);
  var dmg=raw*P.stats.dmgMul*(crit?P.stats.critMul:1);
  if(e.stunT>0)dmg*=1.3;
  e.hp-=dmg;e.hurt=0.22;
  if(e.stunT<=0){e.stun=Math.min(100,(e.stun||0)+
      dmg/(e.boss?9:2.2));
    if(e.stun>=100){e.stun=0;e.stunT=e.boss?2.5:1.6;e.windup=0;
      say('💫 '+(e.boss?e.name+' is STAGGERED — +30% damage taken!':
        e.name+' stunned!'));}}
  dmgNums.push({x:e.x,y:e.boss?4.6:2.7,z:e.z,
    txt:Math.round(dmg)+(crit?'!':''),col:crit?'#fde68a':'#fff',t:0.8});
  var leech=P.stats.leech+(opts.leech||0);
  if(leech>0)P.hp=Math.min(P.stats.maxHp,P.hp+dmg*leech);
  if(opts.slow){e.slowT=Math.max(e.slowT,1.6);e.slowAmt=Math.max(e.slowAmt,opts.slow);}
  var burn=(opts.burn||0)+P.stats.burn;
  if(burn>0){e.burnT=3;e.burnDps=Math.max(e.burnDps,burn*P.stats.dmgMul);}
  if(e.hp<=0)killEnemy(e);
}

/* effective skill after supports */
function effSkill(gi){
  var gem=P.gems[gi],sk=gem.skill;
  var o={n:sk.n,kind:sk.kind,col:sk.col,
    dmg:sk.dmg*(1+((gem.level||1)-1)*0.14),mana:sk.mana,cd:sk.cd,
    cast:sk.cast,proj:sk.proj,chain:sk.chain+P.stats.chain,pierce:sk.pierce,
    radius:sk.radius*P.stats.areaMul,spread:sk.spread,speed:sk.speed,
    slow:sk.slow,burn:sk.burn,leech:0,crit:0,echo:false};
  gem.supports.forEach(function(inst){
    if(!inst)return;
    switch(inst.sid){
      case 'brutality':o.dmg*=1.35;break;
      case 'swift':o.cd*=0.7;o.cast*=0.7;break;
      case 'ember':o.dmg*=1.18;o.burn+=5;break;
      case 'frost':o.slow=Math.max(o.slow,0.45);break;
      case 'chain':o.chain+=2;break;
      case 'pierce':o.pierce+=3;break;
      case 'multishot':o.proj+=2;o.dmg*=0.85;if(o.spread<0.3)o.spread=0.3;break;
      case 'bloom':o.radius*=1.45;break;
      case 'leech':o.leech+=0.06;break;
      case 'crit':o.crit+=0.15;break;
      case 'siphon':o.mana*=0.6;break;
      case 'echo':o.echo=true;break;
    }});
  o.cd*=1-P.stats.cdr;
  return o;
}
var aim={x:0,z:0,ang:Math.PI};
function castSkill(gi,echoMul){
  if(P.cds[gi]>0&&!echoMul)return false;
  var o=effSkill(gi);
  var cost=Math.round(o.mana*(echoMul?0:1));
  if(!echoMul){
    if(P.stats.flags.crimson){
      if(P.hp<=cost+1){say('Not enough life for '+o.n+' (Crimson Pact)');return false;}
      P.hp-=cost;
    }else{
      if(P.mana<cost){say('Not enough mana for '+o.n);return false;}
      P.mana-=cost;
    }
    P.cds[gi]=o.cd;
    if(o.cast>0.03&&o.kind!=='dash'){
      P.castT=o.cast;P.castSkill={gi:gi,echo:o.echo};
      return true; /* effect lands when cast finishes; dodge cancels */
    }
  }
  fireSkill(o,echoMul||1);
  if(o.echo&&!echoMul)setTimeoutSafe(gi);
  return true;
}
var pendingEcho=[];
function setTimeoutSafe(gi){pendingEcho.push({gi:gi,t:0.45});}
function fireSkill(o,mul){
  var dmg=(o.dmg+P.stats.flatDmg*0.6)*mul;
  var opts={slow:o.slow,burn:o.burn,leech:o.leech,crit:o.crit};
  P.face=aim.ang;
  if(o.kind==='proj'){
    for(var i=0;i<o.proj;i++){
      var off=o.proj===1?0:(i/(o.proj-1)-0.5)*2*o.spread;
      var a=aim.ang+off;
      projs.push({x:P.x+Math.sin(a)*0.8,z:P.z+Math.cos(a)*0.8,
        vx:Math.sin(a)*o.speed,vz:Math.cos(a)*o.speed,dmg:dmg,opts:opts,
        chain:o.chain,pierce:o.pierce,col:o.col,t:1.6,hit:{}});
    }
  }else if(o.kind==='nova'||o.kind==='roar'){
    if(o.kind==='roar'){P.roarT=6;recompute();}
    fx.push({x:P.x,y:0.3,z:P.z,t:0.45,col:o.col,r:o.radius,ring:true});
    enemies.forEach(function(e){if(!e.dead&&dist(e.x,e.z,P.x,P.z)<o.radius+e.r)
      damageEnemy(e,dmg,opts);});
  }else if(o.kind==='slam'){
    var tx=clamp(aim.x,-BOUND.x,BOUND.x),tz=clamp(aim.z,-BOUND.z,BOUND.z);
    if(dist(tx,tz,P.x,P.z)>13){var a=Math.atan2(tx-P.x,tz-P.z);
      tx=P.x+Math.sin(a)*13;tz=P.z+Math.cos(a)*13;}
    telegraphs.push({x:tx,z:tz,r:o.radius,t:0.32,max:0.32,friendly:true,
      dmg:dmg,opts:opts,col:o.col});
  }else if(o.kind==='rain'){
    for(var j=0;j<6;j++){
      var rx=aim.x+ri(-30,30)/10*o.radius*0.55,rz=aim.z+ri(-30,30)/10*o.radius*0.55;
      telegraphs.push({x:clamp(rx,-BOUND.x,BOUND.x),z:clamp(rz,-BOUND.z,BOUND.z),
        r:o.radius*0.62,t:0.35+j*0.16,max:0.35+j*0.16,friendly:true,
        dmg:dmg*0.75,opts:opts,col:o.col});
    }
  }else if(o.kind==='dash'){
    var ddx=Math.sin(aim.ang),ddz=Math.cos(aim.ang);
    var tx2=clamp(P.x+ddx*7.5,-BOUND.x,BOUND.x),tz2=clamp(P.z+ddz*7.5,-BOUND.z,BOUND.z);
    fx.push({x:P.x,y:1,z:P.z,t:0.4,col:o.col,r:0.8});
    P.x=tx2;P.z=tz2;P.iframes=Math.max(P.iframes,0.35);clampBound(P);
    fx.push({x:P.x,y:0.3,z:P.z,t:0.45,col:o.col,r:o.radius,ring:true});
    enemies.forEach(function(e){if(!e.dead&&dist(e.x,e.z,P.x,P.z)<o.radius+e.r)
      damageEnemy(e,dmg,opts);});
    if(o.proj>1)for(var k=0;k<o.proj;k++){
      var a2=aim.ang+Math.PI+(k-(o.proj-1)/2)*o.spread;
      projs.push({x:P.x,z:P.z,vx:Math.sin(a2)*o.speed,vz:Math.cos(a2)*o.speed,
        dmg:dmg*0.7,opts:opts,chain:o.chain,pierce:o.pierce,col:o.col,t:1.4,hit:{}});}
  }else if(o.kind==='orbit'){
    P.orbitT=6;P.orbitDmg=dmg;P.orbitLeech=o.leech;P.orbitCol=o.col;
    say(o.n+' — blades orbit you for 6s');
  }
}
function basicAttack(){
  if(P.atkCd>0||P.rollT>0)return;
  P.atkCd=0.34;P.face=aim.ang;
  var cl=CLASSES[s.classIdx];
  var dmg=13+P.stats.flatDmg;
  if(cl.weapon==='bow'||cl.weapon==='staff'||cl.weapon==='daggers'){
    projs.push({x:P.x+Math.sin(aim.ang)*0.8,z:P.z+Math.cos(aim.ang)*0.8,
      vx:Math.sin(aim.ang)*30,vz:Math.cos(aim.ang)*30,dmg:dmg,
      opts:{},chain:P.stats.chain,pierce:0,col:cl.col,t:1.3,hit:{}});
  }else{
    fx.push({x:P.x+Math.sin(aim.ang)*1.6,y:1.1,z:P.z+Math.cos(aim.ang)*1.6,
      t:0.18,col:'#e7e5e4',r:1.1});
    enemies.forEach(function(e){
      if(e.dead)return;var d=dist(e.x,e.z,P.x,P.z);
      if(d<2.9+e.r){var a=Math.atan2(e.x-P.x,e.z-P.z);
        var da=Math.abs(((a-aim.ang+Math.PI*3)%(Math.PI*2))-Math.PI);
        if(da<1.15||d<1.2)damageEnemy(e,dmg,{});}});
  }
}
function heavyAttack(){
  if(P.heavyCd>0||P.rollT>0)return false;
  P.heavyCd=2.5;P.face=aim.ang;
  var dmg=(30+P.stats.flatDmg*1.4);
  fx.push({x:P.x+Math.sin(aim.ang)*2,y:0.3,z:P.z+Math.cos(aim.ang)*2,
    t:0.4,col:'#f5d78e',r:2.6,ring:true});
  enemies.forEach(function(e){if(!e.dead&&
    dist(e.x,e.z,P.x+Math.sin(aim.ang)*2,P.z+Math.cos(aim.ang)*2)<2.6+e.r)
    damageEnemy(e,dmg,{});});
  return true;
}
/* ---- uncut gems: engrave choice ---- */
function allSkills(){var out=[];CLASSES.forEach(function(c){
  c.skills.forEach(function(sk){out.push(sk);});});return out;}
function makeEngrave(u){
  var opts=[];
  if(u.gemKind==='skill'){
    var pool=shuffle(allSkills().filter(function(sk){
      return !P.gems.some(function(g){return g.skill.n===sk.n;});})).slice(0,2);
    pool.forEach(function(sk){opts.push({label:sk.n,
      desc:'Replace '+P.gems[s.selGem].skill.n+' (supports kept)',
      col:sk.col,apply:function(){
        P.gems[s.selGem].skill=sk;P.gems[s.selGem].level=u.gemLevel;}});});
    opts.push({label:'Raise '+P.gems[s.selGem].skill.n,
      desc:'+1 gem level (+14% damage)',col:'#f5d78e',apply:function(){
        P.gems[s.selGem].level=(P.gems[s.selGem].level||1)+1;}});
  }else if(u.gemKind==='support'){
    shuffle(SUPPORTS.slice()).slice(0,3).forEach(function(sp){
      opts.push({label:sp.n,desc:sp.desc+' — to support pool',col:sp.col,
        apply:function(){P.supportPool.push(
          {uid:2000+Math.floor(rnd()*1e6),sid:sp.id});}});});
  }else{
    opts.push({label:'Deep Spirit',desc:'+20 maximum spirit',col:'#c084fc',
      apply:function(){P.spiritBonus+=20;recompute();}});
    opts.push({label:'Efficient Reservation',
      desc:'Auras reserve 20% less spirit',col:'#a78bfa',
      apply:function(){P.reserveMul*=0.8;recompute();}});
    opts.push({label:'Soul Shield',desc:'+40 energy shield',col:'#bae6fd',
      apply:function(){P.esBonus+=40;recompute();P.es=P.stats.maxEs;}});
  }
  return{kind:u.gemKind,level:u.gemLevel,opts:opts};
}
function openEngrave(){
  if(!s.uncut.length){say('No uncut gems — they drop from BOTs');return false;}
  s.engrave=makeEngrave(s.uncut[0]);s.panel='engrave';return true;
}
function engravePick(i){
  if(!s.engrave||!s.engrave.opts[i])return false;
  var o=s.engrave.opts[i];o.apply();
  say('✦ Engraved: '+o.label+' — '+o.desc);
  s.uncut.shift();s.engrave=null;s.panel='gems';
  return true;
}
function useSocketOrb(){
  var gem=P.gems[s.selGem];
  if(P.orbs<=0){say('No socket orbs — they drop from BOTs');return false;}
  if(gem.maxSockets>=5){say(gem.skill.n+' already has 5 support sockets');return false;}
  P.orbs--;gem.maxSockets++;gem.supports.push(null);
  say('🔮 '+gem.skill.n+' now has '+gem.maxSockets+' support sockets ('+
    P.orbs+' orbs left)');
  return true;
}
function useFlask(which){
  if(which==='life'){
    if(P.flaskLife<=0){say('Life flask empty — kills refill it, portals refill fully');return;}
    if(P.hp>=P.stats.maxHp)return;
    P.flaskLife--;
    P.hp=Math.min(P.stats.maxHp,P.hp+P.stats.maxHp*0.38*P.stats.flaskMul);
    say('Life flask ('+P.flaskLife+' charges left)');
  }else{
    if(P.flaskMana<=0){say('Mana flask empty — kills refill it');return;}
    if(P.mana>=P.stats.maxMana)return;
    P.flaskMana--;
    P.mana=Math.min(P.stats.maxMana,P.mana+P.stats.maxMana*0.5*P.stats.flaskMul);
    say('Mana flask ('+P.flaskMana+' charges left)');
  }
}
function toggleAura(id){
  var au=null;AURAS.forEach(function(a){if(a.id===id)au=a});
  if(!au)return false;
  if(P.auras[id]){delete P.auras[id];recompute();
    say(au.n+' off — spirit freed');return true;}
  if(reservedSpirit()+au.reserve>P.stats.maxSpirit){
    say('Not enough spirit for '+au.n+' (reserves '+au.reserve+
      ', free '+(P.stats.maxSpirit-reservedSpirit())+'). Take Spirit nodes (P).');
    return false;}
  P.auras[id]=true;recompute();
  say(au.n+' on — reserves '+au.reserve+' spirit ('+
    reservedSpirit()+'/'+P.stats.maxSpirit+' reserved)');
  return true;
}

/* ================= layout (shared by input + drawing) ================= */
function classCard(i){return{x:70+(i%3)*280,y:298+Math.floor(i/3)*132,w:264,h:122};}
function ascCard(i){return{x:170+i*350,y:320,w:310,h:150};}
function treeNodeScreen(nd){return{x:W/2+s.treePan.x+nd.x*s.treeZoom,
  y:H/2+18+s.treePan.y+nd.y*s.treeZoom};}
function gemRow(i){return{x:130,y:128+i*72,w:700,h:64};}
function socketPos(i,j){return{x:556+j*54,y:160+i*72};}
function engraveCard(i){return{x:150+i*230,y:220,w:210,h:190};}
function poolCell(i){return{x:130+(i%8)*88,y:448+Math.floor(i/8)*54,w:80,h:46};}
function invCell(i){return{x:470+(i%6)*58,y:150+Math.floor(i/6)*58,w:52,h:52};}
function equipCell(i){return{x:170,y:150+i*62,w:190,h:54};}
function inRect(mx,my,r){return mx>=r.x&&mx<=r.x+r.w&&my>=r.y&&my<=r.y+r.h}
var CLOSE_BTN={x:872,y:14,w:72,h:36};

/* ================= enemy AI & boss ================= */
function enemyShoot(e){
  var a=Math.atan2(P.x-e.x,P.z-e.z);
  eprojs.push({x:e.x,z:e.z,vx:Math.sin(a)*17,vz:Math.cos(a)*17,
    dmg:e.dmg,col:e.boss?'#f97316':'#c084fc',t:2.2});
}
function bossPhaseCheck(e){
  var phase=e.hp<e.maxHp*0.33?3:(e.hp<e.maxHp*0.66?2:1);
  if(phase!==e.phase){e.phase=phase;s.bossPhase=phase;
    say(phase===2?'⚠ BOT '+BOSSES[actOf(s.zone)].n+' cracks open — phase 2! Summons and flame cones!'
      :'⚠ BOT '+BOSSES[actOf(s.zone)].n+' enrages — phase 3! Meteor rain, faster slams!');
    for(var i=0;i<3;i++)
      spawnEnemy(ZONES[s.zone].foes[i%2],e.x+ri(-6,6),e.z+ri(-4,4),false);
    e.abilityCd=Math.min(e.abilityCd,1.2);
  }
}
function bossAbility(e){
  var phase=e.phase;
  var roll=rnd();
  if(roll<0.34){ /* triple slam on your position — keep moving / roll */
    for(var j=0;j<3;j++)
      telegraphs.push({x:P.x+ri(-25,25)/10,z:P.z+ri(-25,25)/10,r:3.6,
        t:0.85+j*0.35,max:0.85+j*0.35,friendly:false,dmg:30,col:'#ef4444',
        kind:'circle',unblockable:true,src:'BOT boss slam'});
    say('⚠ Slam circles — dodge roll (Space) out!');
  }else if(roll<0.58){ /* flame cone */
    var a=Math.atan2(P.x-e.x,P.z-e.z);
    telegraphs.push({x:e.x,z:e.z,r:11,ang:a,t:0.9,max:0.9,friendly:false,
      dmg:28,col:'#f97316',kind:'cone',src:'BOT boss flame cone'});
    say('⚠ Flame cone — get behind him or roll through!');
  }else if(roll<0.78){ /* charge line */
    var a2=Math.atan2(P.x-e.x,P.z-e.z);
    telegraphs.push({x:e.x,z:e.z,x2:e.x+Math.sin(a2)*16,z2:e.z+Math.cos(a2)*16,
      r:1.7,t:0.8,max:0.8,friendly:false,dmg:26,col:'#facc15',kind:'line',
      src:'BOT boss charge',chargeBoss:e});
    say('⚠ Charge line — step aside!');
  }else if(phase>=2){ /* meteor rain / summon */
    if(phase===3){for(var k=0;k<7;k++)
      telegraphs.push({x:P.x+ri(-70,70)/10,z:P.z+ri(-70,70)/10,r:3,
        t:0.8+k*0.22,max:0.8+k*0.22,friendly:false,dmg:24,col:'#fb7185',
        kind:'circle',unblockable:true,src:'BOT boss meteor'});
      say('⚠ Meteor rain — keep moving!');}
    else{for(var m=0;m<2;m++)
      spawnEnemy(ZONES[s.zone].foes[m%2],e.x+ri(-7,7),e.z+ri(-5,5),false);
      say('BOT '+BOSSES[actOf(s.zone)].n+' summons husks!');}
  }else enemyShoot(e);
  e.abilityCd=phase===3?2.6:(phase===2?3.2:3.9);
}
function stepEnemy(e,dt){
  if(e.dead)return;
  e.wob+=dt*6;if(e.hurt>0)e.hurt-=dt;if(e.atkCd>0)e.atkCd-=dt;
  if(e.stunT>0){e.stunT-=dt;clampBound(e);return;}
  if(e.stun>0)e.stun=Math.max(0,e.stun-dt*(e.boss?5:9));
  if(e.slowT>0)e.slowT-=dt;else e.slowAmt=0;
  if(e.burnT>0){e.burnT-=dt;e.hp-=e.burnDps*dt;
    if(e.hp<=0){killEnemy(e);return;}}
  var d=dist(e.x,e.z,P.x,P.z);
  var aggro=e.boss?60:18;
  if(d>aggro&&e.hp>=e.maxHp){
    e.face+=Math.sin(s.t*0.6+e.wob)*dt*0.7;
    e.x+=Math.sin(e.face)*e.speed*0.22*dt;
    e.z+=Math.cos(e.face)*e.speed*0.22*dt;clampBound(e);return;
  }
  e.face=Math.atan2(P.x-e.x,P.z-e.z);
  var sp=e.speed*(1-e.slowAmt)*(e.boss&&e.phase===3?1.3:1);
  if(e.boss){
    bossPhaseCheck(e);
    e.abilityCd-=dt;
    if(e.abilityCd<=0&&d<26)bossAbility(e);
    if(e.windup>0){e.windup-=dt;return;}
    if(d>3.4){e.x+=Math.sin(e.face)*sp*dt;e.z+=Math.cos(e.face)*sp*dt;}
    else if(e.atkCd<=0){e.atkCd=1.3;
      telegraphs.push({x:e.x,z:e.z,r:4,t:0.65,max:0.65,friendly:false,
        dmg:e.dmg,col:'#ef4444',kind:'circle',unblockable:true,
        src:'BOT boss sweep'});}
    clampBound(e);return;
  }
  if(e.kind==='ranged'){
    if(e.windup>0){e.windup-=dt;
      if(e.windup<=0){enemyShoot(e);e.atkCd=2.1;}return;}
    if(d<8){e.x-=Math.sin(e.face)*sp*dt;e.z-=Math.cos(e.face)*sp*dt;}
    else if(d>13){e.x+=Math.sin(e.face)*sp*dt;e.z+=Math.cos(e.face)*sp*dt;}
    else if(e.atkCd<=0){e.windup=0.55;
      telegraphs.push({x:e.x,z:e.z,x2:P.x,z2:P.z,r:0.7,t:0.55,max:0.55,
        friendly:false,dmg:0,col:'#c084fc',kind:'line',src:'aim',aimOnly:true});}
  }else{ /* melee / brute */
    var reach=e.kind==='brute'?3.1:2.0;
    if(e.windup>0){e.windup-=dt;return;}
    if(d<reach){
      if(e.atkCd<=0){e.windup=e.kind==='brute'?0.75:0.45;e.atkCd=1.25;
        telegraphs.push({x:e.x,z:e.z,r:e.kind==='brute'?3.4:2.1,
          t:e.windup,max:e.windup,friendly:false,dmg:e.dmg,
          col:'#ef4444',kind:'circle',unblockable:e.kind==='brute',
          src:e.name});}
    }else{
      e.x+=Math.sin(e.face)*sp*dt;e.z+=Math.cos(e.face)*sp*dt;
      /* separation */
      enemies.forEach(function(o){if(o!==e&&!o.dead){
        var dd=dist(e.x,e.z,o.x,o.z);
        if(dd<1.1&&dd>0.01){e.x+=(e.x-o.x)/dd*dt*2;e.z+=(e.z-o.z)/dd*dt*2;}}});
    }
  }
  clampBound(e);
}
function resolveTelegraph(tg){
  if(tg.aimOnly)return;
  if(tg.friendly){
    fx.push({x:tg.x,y:0.3,z:tg.z,t:0.4,col:tg.col,r:tg.r,ring:true});
    enemies.forEach(function(e){if(!e.dead&&dist(e.x,e.z,tg.x,tg.z)<tg.r+e.r)
      damageEnemy(e,tg.dmg,tg.opts||{});});
    s.shake=Math.max(s.shake,0.14);
    return;
  }
  if(tg.chargeBoss&&!tg.chargeBoss.dead){
    tg.chargeBoss.x=clamp(tg.x2,-BOUND.x,BOUND.x);
    tg.chargeBoss.z=clamp(tg.z2,-BOUND.z,BOUND.z);
    fx.push({x:tg.chargeBoss.x,y:1,z:tg.chargeBoss.z,t:0.4,col:'#facc15',r:1.6});
  }
  var hit=false;
  if(tg.kind==='circle')hit=dist(P.x,P.z,tg.x,tg.z)<tg.r;
  else if(tg.kind==='cone'){
    var d=dist(P.x,P.z,tg.x,tg.z);
    var a=Math.atan2(P.x-tg.x,P.z-tg.z);
    var da=Math.abs(((a-tg.ang+Math.PI*3)%(Math.PI*2))-Math.PI);
    hit=d<tg.r&&da<0.62;
  }else if(tg.kind==='line'){
    var vx=tg.x2-tg.x,vz=tg.z2-tg.z,L2=vx*vx+vz*vz||1;
    var tt=clamp(((P.x-tg.x)*vx+(P.z-tg.z)*vz)/L2,0,1);
    hit=dist(P.x,P.z,tg.x+vx*tt,tg.z+vz*tt)<tg.r;
  }
  if(hit)hurtPlayer(tg.dmg,tg.src||'BOT attack',
    tg.unblockable?'unblockable':'aoe');
  else if(tg.dmg>=24)say('Dodged it!');
}

/* ================= input & panels ================= */
function pressed(k){return !!keys[k]&&!prevKeys[k]}
function clickEdge(){return mouse.down&&!prevMouse}
function socketSupport(poolIdx,gemIdx){
  var inst=P.supportPool[poolIdx];if(!inst)return false;
  var gem=P.gems[gemIdx];
  var slot=gem.supports.indexOf(null);
  if(slot<0){say(gem.skill.n+' sockets full ('+gem.maxSockets+'/5) — use a socket orb (G) to add one, or click a socketed support to remove it');return false;}
  if(gem.supports.some(function(x){return x&&x.sid===inst.sid})){
    say('That support is already socketed in '+gem.skill.n);return false;}
  gem.supports[slot]=inst;P.supportPool.splice(poolIdx,1);
  say('Socketed '+supportById(inst.sid).n+' into '+gem.skill.n+
    ' — '+supportById(inst.sid).desc);
  return true;
}
function unsocket(gemIdx,slot){
  var inst=P.gems[gemIdx].supports[slot];if(!inst)return false;
  P.gems[gemIdx].supports[slot]=null;P.supportPool.push(inst);
  say('Removed '+supportById(inst.sid).n+' from '+P.gems[gemIdx].skill.n);
  return true;
}
function equipItem(invIdx){
  var it=P.inventory[invIdx];if(!it)return false;
  if(it.reqLevel&&P.level<it.reqLevel){
    say(it.name+' requires level '+it.reqLevel+' (you are '+P.level+')');
    return false;}
  if(it.reqAttr&&P.stats.attr[it.reqAttr]<it.reqAttrVal){
    say(it.name+' requires '+it.reqAttrVal+' '+
      {str:'Strength',dex:'Dexterity',int:'Intelligence'}[it.reqAttr]+
      ' (you have '+P.stats.attr[it.reqAttr]+')');return false;}
  var old=P.equipped[it.slot];
  P.equipped[it.slot]=it;P.inventory.splice(invIdx,1);
  if(old)P.inventory.push(old);
  recompute();
  say('Equipped '+RAR[it.rar].n+' '+it.name+' — '+modText(it));
  return true;
}

/* ================= top tab bar / world map layout ================= */
var TABS=[['map','🗺 Map','m'],['quests','📜 Quests','j'],
  ['gems','✦ Skills','g'],['inv','🎒 Inventory','i'],
  ['tree','🌳 Passives','p'],['char','👤 Character','c']];
function tabRect(i){return{x:192+i*96,y:8,w:92,h:34};}
function mapNodePos(z){
  /* 6 acts x 3 zones, serpentine path across the map panel */
  var act=Math.floor(z/3),within=z%3;
  var col=act%2===0?within:2-within;
  return{x:250+col*250,y:404-act*46};
}
function atlasRect(t){return{x:150+(t-1)*140,y:520,w:128,h:40};}
function travelBtn(){return{x:700,y:452,w:170,h:44};}
function panelClick(){
  var mx=mouse.x,my=mouse.y;
  if(inRect(mx,my,CLOSE_BTN)){s.panel=null;return;}
  if(s.panel==='map'){
    for(var mz=0;mz<18;mz++){var mp=mapNodePos(mz);
      if(dist(mx,my,mp.x,mp.y)<30){s.mapSel=mz;return;}}
    if(inRect(mx,my,travelBtn())){travelTo(s.mapSel);return;}
    for(var at=1;at<=5;at++)
      if(inRect(mx,my,atlasRect(at))){startEndgame(at);return;}
    return;
  }
  if(s.panel==='quests'||s.panel==='char')return;
  if(s.panel==='engrave'){
    for(var ei=0;ei<3;ei++)
      if(inRect(mx,my,engraveCard(ei))){engravePick(ei);return;}
    if(pressed('1'))engravePick(0);
    return;
  }
  if(s.panel==='pause'){
    if(inRect(mx,my,{x:380,y:250,w:200,h:46}))s.panel=null;
    else if(inRect(mx,my,{x:380,y:308,w:200,h:46}))s.panel='char';
    else if(inRect(mx,my,{x:380,y:366,w:200,h:46}))s.panel='map';
    return;
  }
  if(s.panel==='tree'){
    if(inRect(mx,my,{x:24,y:150,w:210,h:34})){s.treeSearchFocus=true;return;}
    s.treeSearchFocus=false;
    if(inRect(mx,my,{x:24,y:196,w:150,h:34})){ /* reset view */
      s.treePan={x:0,y:0};s.treeZoom=0.46;say('Tree view reset');return;}
    if(inRect(mx,my,{x:24,y:104,w:150,h:36})){ /* respec */
      var cost=40;if(P.gold<cost){say('Respec costs '+cost+' gold (you have '+P.gold+')');return;}
      P.gold-=cost;var refunded=0;
      for(var k in P.alloc)if(+k!==startNodeId()){delete P.alloc[k];refunded++;}
      P.points+=refunded;recompute();
      say('Tree refunded: +'+refunded+' points for '+cost+' gold');return;}
    if(inRect(mx,my,{x:788,y:14,w:36,h:36})){s.treeZoom=clamp(s.treeZoom*1.2,0.25,1.1);return;}
    if(inRect(mx,my,{x:748,y:14,w:36,h:36})){s.treeZoom=clamp(s.treeZoom/1.2,0.25,1.1);return;}
    var best=null,bd=22;
    NODES.forEach(function(nd){var p=treeNodeScreen(nd);
      var d=dist(mx,my,p.x,p.y);if(d<bd){bd=d;best=nd;}});
    if(best){if(P.alloc[best.id])refund(best.id);else allocate(best.id);}
  }else if(s.panel==='gems'){
    if(inRect(mx,my,{x:560,y:52,w:150,h:30})){openEngrave();return;}
    if(inRect(mx,my,{x:718,y:52,w:112,h:30})){useSocketOrb();return;}
    for(var i=0;i<4;i++){
      if(inRect(mx,my,gemRow(i)))s.selGem=i;
      for(var j=0;j<P.gems[i].supports.length;j++){var sp=socketPos(i,j);
        if(dist(mx,my,sp.x,sp.y)<22){s.selGem=i;unsocket(i,j);return;}}
    }
    for(var a=0;a<AURAS.length;a++){
      if(inRect(mx,my,{x:130+a*240,y:86,w:230,h:34})){
        toggleAura(AURAS[a].id);return;}
    }
    for(var p=0;p<P.supportPool.length;p++)
      if(inRect(mx,my,poolCell(p))){socketSupport(p,s.selGem);return;}
  }else if(s.panel==='inv'){
    if(inRect(mx,my,{x:760,y:92,w:110,h:36})){s.sellMode=!s.sellMode;
      say(s.sellMode?'Sell mode ON — click items to sell them':'Sell mode off');return;}
    for(var q=0;q<P.inventory.length;q++)
      if(inRect(mx,my,invCell(q))){
        if(s.sellMode){var it=P.inventory[q];
          var price=8+it.power+it.rar*12;P.gold+=price;
          P.inventory.splice(q,1);
          say('Sold '+it.name+' for '+price+' gold');}
        else equipItem(q);
        return;}
    var dollC={helm:[286,150],amulet:[356,196],weapon:[196,268],
      armor:[286,268],ring:[376,268],boots:[286,428]};
    for(var e2=0;e2<SLOTS.length;e2++)
      if(inRect(mx,my,{x:dollC[SLOTS[e2]][0]-34,y:dollC[SLOTS[e2]][1]-26,w:68,h:52})&&P.equipped[SLOTS[e2]]){
        P.inventory.push(P.equipped[SLOTS[e2]]);
        delete P.equipped[SLOTS[e2]];recompute();
        say('Unequipped '+SLOT_N[SLOTS[e2]]);return;}
  }
}
function camBasis(){
  var gy=groundY(P.x,P.z);
  var camX=P.x,camZ=P.z+(s.phase==='play'?14:9.5);
  var camY=gy+(s.phase==='play'?19.5:13.5)+
    (s.shake>0?Math.sin(s.t*70)*s.shake*0.7:0);
  camY=Math.max(camY,groundY(camX,camZ)+6);
  var tx=P.x,ty=gy+0.4,tz=P.z+(s.phase==='play'?-2.2:4.5);
  var fx=tx-camX,fy=ty-camY,fz=tz-camZ,fl=Math.hypot(fx,fy,fz);
  fx/=fl;fy/=fl;fz/=fl;
  var rx=-fz,rz=fx,rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;
  return{x:camX,y:camY,z:camZ,fx:fx,fy:fy,fz:fz,rx:rx,ry:0,rz:rz,
    ux:-fy*rz,uy:fx*rz-fz*rx,uz:fy*rx};
}
function updateAim(){
  var cam=camBasis(),tanF=Math.tan(0.58),asp=W/H;
  var nx=(mouse.x/W)*2-1,ny=1-(mouse.y/H)*2;
  var dx=cam.fx+cam.rx*nx*tanF*asp+cam.ux*ny*tanF;
  var dy=cam.fy+cam.uy*ny*tanF;
  var dz=cam.fz+cam.rz*nx*tanF*asp+cam.uz*ny*tanF;
  if(dy<-0.02){var tt=(groundY(P.x,P.z)-cam.y)/dy;
    aim.x=cam.x+dx*tt;aim.z=cam.z+dz*tt;}
  aim.ang=Math.atan2(aim.x-P.x,aim.z-P.z);
}

function chooseClass(i){
  s.classIdx=i;s.phase='asc';setupClass(i,0);
  say(CLASSES[i].n+' — choose your ascendancy');
}
function chooseAsc(i){
  s.ascIdx=i;s.phase='play';recompute();
  P.hp=P.stats.maxHp;P.mana=P.stats.maxMana;P.es=P.stats.maxEs;
  P.flaskLife=P.stats.flaskCharges;P.flaskMana=P.stats.flaskCharges;
  genZone(0);
  say(CLASSES[s.classIdx].n+', '+CLASSES[s.classIdx].asc[i].n+
    ' — WASD move, Space roll, M world map, top tabs for Skills/Inventory/Passives/Quests');
}
function step(dt){
  if(s.over)return;
  s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;
  var clicked=clickEdge();
  /* dialogue / cutscene card pauses the world */
  if(s.dialogue&&s.phase==='play'){
    if(clicked||pressed(' ')||pressed('space')||pressed('enter')){
      s.dialogue.idx++;
      if(s.dialogue.idx>=s.dialogue.lines.length)s.dialogue=null;
    }
    prevKeys={};for(var dk in keys)prevKeys[dk]=keys[dk];
    prevMouse=mouse.down;return;
  }
  /* top tab bar clicks (play + panels) */
  if(s.phase==='play'&&clicked){
    for(var ti=0;ti<TABS.length;ti++)
      if(inRect(mouse.x,mouse.y,tabRect(ti))){
        s.panel=s.panel===TABS[ti][0]?null:TABS[ti][0];
        clicked=false;break;}
  }
  if(s.phase==='class'){
    for(var i=0;i<6;i++){
      if(inRect(mouse.x,mouse.y,classCard(i)))s.hoverClass=i;
      if(pressed(String(i+1)))chooseClass(i);
    }
    if(s.phase==='class'&&clicked&&inRect(mouse.x,mouse.y,classCard(s.hoverClass)))
      chooseClass(s.hoverClass);
  }else if(s.phase==='asc'){
    if(pressed('1'))chooseAsc(0);
    else if(pressed('2'))chooseAsc(1);
    else if(clicked)for(var a=0;a<2;a++)
      if(inRect(mouse.x,mouse.y,ascCard(a)))chooseAsc(a);
  }else if(s.panel){
    if(s.panel==='engrave'&&(pressed('1')||pressed('2')||pressed('3')))
      engravePick(+['1','2','3'].filter(function(k){return pressed(k);})[0]-1);
    else if(s.panel==='tree'&&s.treeSearchFocus){
      if(pressed('escape')||pressed('enter')){s.treeSearchFocus=false;
        var hit=NODES.filter(function(nd){
          return s.treeSearch&&(nd.n+' '+nd.desc).toLowerCase()
            .indexOf(s.treeSearch.toLowerCase())>=0;})[0];
        if(hit){s.treePan={x:-hit.x*s.treeZoom,y:-hit.y*s.treeZoom};
          say('Tree search: centred on '+hit.n+' — '+hit.desc);}}
      else if(pressed('backspace'))
        s.treeSearch=s.treeSearch.slice(0,-1);
      else 'abcdefghijklmnopqrstuvwxyz '.split('').forEach(function(ch){
        if(pressed(ch===' '?'space':ch))s.treeSearch+=ch;});
    }
    else if(pressed('escape'))s.panel=s.panel==='engrave'?'gems':null;
    else if(pressed('m')||pressed('u'))s.panel=s.panel==='map'?null:'map';
    else if(pressed('j')||pressed('l'))s.panel=s.panel==='quests'?null:'quests';
    else if(pressed('c'))s.panel=s.panel==='char'?null:'char';
    else if(pressed('p'))s.panel=s.panel==='tree'?null:'tree';
    else if(pressed('g'))s.panel=s.panel==='gems'?null:'gems';
    else if(pressed('i')||pressed('b'))s.panel=s.panel==='inv'?null:'inv';
    if(s.panel==='tree'){
      var panSp=420*dt;
      if(keys.a||keys.arrowleft)s.treePan.x+=panSp;
      if(keys.d||keys.arrowright)s.treePan.x-=panSp;
      if(keys.w||keys.arrowup)s.treePan.y+=panSp;
      if(keys.s||keys.arrowdown)s.treePan.y-=panSp;
      if(keys['+']||keys['='])s.treeZoom=clamp(s.treeZoom*(1+dt),0.25,1.1);
      if(keys['-'])s.treeZoom=clamp(s.treeZoom*(1-dt),0.25,1.1);
      if(mouse.down&&drag){var moved=dist(mouse.x,mouse.y,drag.x,drag.y);
        if(moved>6){drag.moved=true;
          s.treePan.x+=mouse.x-drag.lx;s.treePan.y+=mouse.y-drag.ly;}
        drag.lx=mouse.x;drag.ly=mouse.y;}
      if(clicked)drag={x:mouse.x,y:mouse.y,lx:mouse.x,ly:mouse.y,moved:false};
      if(!mouse.down&&drag){if(!drag.moved){
          var saveM={x:mouse.x,y:mouse.y};
          mouse.x=drag.x;mouse.y=drag.y;panelClick();
          mouse.x=saveM.x;mouse.y=saveM.y;}
        drag=null;}
    }else if(clicked)panelClick();
  }else{
    /* ---- play ---- */
    s.overlayMap=!!keys.tab;
    if(pressed('escape'))s.panel='pause';
    else if(pressed('m')||pressed('u')){s.panel='map';
      say('World map — click a waypoint, then Travel. Atlas endgame at the bottom.');}
    else if(pressed('j')||pressed('l'))s.panel='quests';
    else if(pressed('c'))s.panel='char';
    else if(pressed('z')){s.lootLabels=!s.lootLabels;
      say('Loot labels '+(s.lootLabels?'ON':'OFF')+' (Z toggles, hold Alt to highlight)');}
    else if(pressed('p')){s.panel='tree';
      say('Passive tree — click a glowing neighbour node to allocate ('+
        P.points+' points). Click an allocated edge node to refund. Drag/WASD pan, +/- zoom.');}
    else if(pressed('g')){s.panel='gems';
      say('Skill gems — pick a skill row, click a support below to socket it. Auras reserve spirit (3/4/5).');}
    else if(pressed('i')||pressed('b')){s.panel='inv';
      say('Inventory — click an item to equip it. Gold: '+P.gold);}
    updateAim();
    var mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    var mz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
    var ml=Math.hypot(mx,mz);
    if(ml>0){mx/=ml;mz/=ml;P.walk+=dt*10;}
    /* dodge roll: no cooldown, i-frames first half vs projectiles
       only, cancels skill recovery; hold Space after = sprint */
    var spaceHeld=!!(keys[' ']||keys.space);
    if(pressed(' ')||pressed('space')){
      if(P.rollT<=0){
        P.rollT=0.38;P.rollAge=0;
        if(P.castT>0){P.castT=0;P.castSkill=null;say('Roll cancels the cast!');}
        P.atkCd=0;
        if(ml>0){P.rollDx=mx;P.rollDz=mz;}
        else{P.rollDx=Math.sin(aim.ang);P.rollDz=Math.cos(aim.ang);}
        P.face=Math.atan2(P.rollDx,P.rollDz);
      }
    }
    P.sprint=spaceHeld&&P.rollT<=0&&ml>0&&P.castT<=0;
    var speed=P.stats.speed*(P.castT>0?0.35:1)*
      (P.sprint?1.5:1)*(P.chillT>0?0.72:1);
    if(P.rollT>0){P.rollT-=dt;P.rollAge+=dt;
      P.x+=P.rollDx*15.5*dt;P.z+=P.rollDz*15.5*dt;
      fx.push({x:P.x,y:0.7,z:P.z,t:0.3,col:CLASSES[s.classIdx].col,r:0.55});
    }else if(ml>0){P.x+=mx*speed*dt;P.z+=mz*speed*dt;P.face=Math.atan2(mx,mz);
      if(P.sprint&&Math.random()<0.5)
        fx.push({x:P.x,y:0.25,z:P.z,t:0.35,col:'#d6d3d1',r:0.3});}
    clampBound(P);
    if(P.atkCd>0)P.atkCd-=dt;
    if(P.iframes>0)P.iframes-=dt;
    if(P.hurt>0)P.hurt-=dt;
    if(P.roarT>0){P.roarT-=dt;if(P.roarT<=0)recompute();}
    for(var c=0;c<4;c++)if(P.cds[c]>0)P.cds[c]-=dt;
    /* casting completes -> fire (dodge above can cancel it) */
    if(P.castT>0){P.castT-=dt;
      if(P.castT<=0&&P.castSkill){
        var cs=P.castSkill;P.castSkill=null;
        fireSkill(effSkill(cs.gi),1);
        if(cs.echo)setTimeoutSafe(cs.gi);
      }}
    pendingEcho=pendingEcho.filter(function(pe){pe.t-=dt;
      if(pe.t<=0){fireSkill(effSkill(pe.gi),0.6);return false;}return true;});
    if(mouse.down&&P.rollT<=0&&P.castT<=0)basicAttack();
    if((mouse.right||mouse.down2)&&P.rollT<=0&&P.castT<=0)heavyAttack();
    if(P.heavyCd>0)P.heavyCd-=dt;
    var skillKeys=['q','e','r','f'];
    for(var sk2=0;sk2<4;sk2++)
      if(pressed(skillKeys[sk2])&&P.rollT<=0&&P.castT<=0)castSkill(sk2);
    if(pressed('1'))useFlask('life');
    if(pressed('2'))useFlask('mana');
    if(pressed('3'))toggleAura('emberAura');
    if(pressed('4'))toggleAura('stoneAura');
    if(pressed('5'))toggleAura('windAura');
    /* regen */
    P.hp=Math.min(P.stats.maxHp,P.hp+P.stats.regenHp*dt);
    P.mana=Math.min(P.stats.maxMana,P.mana+P.stats.regenMana*dt);
    if(P.esDelay>0)P.esDelay-=dt;
    else if(P.es<P.stats.maxEs)
      P.es=Math.min(P.stats.maxEs,P.es+P.stats.maxEs*0.22*dt);
    if(P.chillT>0)P.chillT-=dt;
    if(P.shellT>0)P.shellT-=dt;
    if(P.burnT>0){P.burnT-=dt;
      P.hp=Math.max(1,P.hp-P.stats.maxHp*0.012*dt);}
    P.charms.forEach(function(c){if(c.cd>0)c.cd-=dt;});
    /* orbiting blades */
    if(P.orbitT>0){P.orbitT-=dt;
      enemies.forEach(function(e){if(e.dead)return;
        for(var b=0;b<3;b++){var ba=s.t*4.4+b*2.09;
          var bx=P.x+Math.sin(ba)*3.1,bz=P.z+Math.cos(ba)*3.1;
          if(dist(e.x,e.z,bx,bz)<1.15&&(e.orbitCd||0)<=s.t){
            e.orbitCd=s.t+0.45;
            damageEnemy(e,P.orbitDmg,{leech:P.orbitLeech});}}});}
    enemies.forEach(function(e){stepEnemy(e,dt)});
    /* player projectiles */
    projs=projs.filter(function(pr){
      pr.t-=dt;pr.x+=pr.vx*dt;pr.z+=pr.vz*dt;
      if(pr.t<=0||Math.abs(pr.x)>BOUND.x+3||Math.abs(pr.z)>BOUND.z+3)return false;
      for(var i=0;i<enemies.length;i++){var e=enemies[i];
        if(e.dead||pr.hit[i])continue;
        if(dist(pr.x,pr.z,e.x,e.z)<0.75+e.r){
          pr.hit[i]=true;damageEnemy(e,pr.dmg,pr.opts);
          if(pr.chain>0){pr.chain--;
            var best=null,bd=11;
            enemies.forEach(function(o,j){if(!o.dead&&!pr.hit[j]){
              var d=dist(pr.x,pr.z,o.x,o.z);if(d<bd){bd=d;best=o;}}});
            if(best){var a=Math.atan2(best.x-pr.x,best.z-pr.z);
              var spd=Math.hypot(pr.vx,pr.vz);
              pr.vx=Math.sin(a)*spd;pr.vz=Math.cos(a)*spd;pr.t=Math.max(pr.t,0.7);
              return true;}
            return false;}
          if(pr.pierce>0){pr.pierce--;return true;}
          return false;
        }}
      return true;});
    eprojs=eprojs.filter(function(pr){
      pr.t-=dt;pr.x+=pr.vx*dt;pr.z+=pr.vz*dt;
      if(pr.t<=0)return false;
      if(dist(pr.x,pr.z,P.x,P.z)<0.8){hurtPlayer(pr.dmg,'BOT projectile','projectile');return false;}
      return true;});
    telegraphs=telegraphs.filter(function(tg){
      tg.t-=dt;if(tg.t<=0){resolveTelegraph(tg);return false;}return true;});
    /* loot pickup */
    loot=loot.filter(function(l){
      l.t+=dt;
      if(dist(l.x,l.z,P.x,P.z)<1.5){
        if(l.kind==='gold'){P.gold+=l.amt;say('+'+l.amt+' gold ('+P.gold+')');}
        else if(l.kind==='uncut'){
          s.uncut.push({gemKind:l.gemKind,gemLevel:l.gemLevel});
          say('✦ Uncut '+l.gemKind+' gem (level '+l.gemLevel+
            ') — press G and Engrave to choose what it becomes');}
        else if(l.kind==='orb'){P.orbs++;
          say('🔮 Socket orb ('+P.orbs+') — press G to add a support socket (max 5)');}
        else if(l.kind==='gem'){
          P.supportPool.push({uid:1000+Math.floor(rnd()*1e6),sid:l.sid});
          say('Support gem: '+supportById(l.sid).n+' — press G to socket it');}
        else if(l.kind==='item'){
          if(P.inventory.length>=24){P.gold+=10;
            say('Inventory full — '+l.item.name+' sold for 10 gold');}
          else{P.inventory.push(l.item);
            say(RAR[l.item.rar].n+' '+l.item.name+' ('+SLOT_N[l.item.slot]+
              ') picked up — press I to equip');}}
        return false;}
      return l.t<90;});
    /* portal */
    if(portal.open&&dist(P.x,P.z,portal.x,portal.z)<2.2){
      P.points+=1;
      if(s.egTier){genZone(17,0);say('Back from the Atlas. +1 passive point. Press M for more tiers.');}
      else if(s.zone<17){genZone(s.zone+1,0);
        say('Waypoint: flasks refilled, +1 passive point. '+s.msg);}
      else{s.panel='map';}
    }
    /* NPC talk */
    if(pressed('t')&&!s.egTier&&dist(P.x,P.z,s.npc.x,s.npc.z)<4){
      showDialogue(STORY[s.zone].npc+' — '+STORY[s.zone].quest,
        STORY[s.zone].intro.concat([
          s.questDone[s.zone]?'Quest complete. The road onward is yours, exile.':
          'Objective: '+(isBossZone(s.zone)?'slay BOT '+BOSSES[actOf(s.zone)].n:
            'clear every BOT in '+ZONES[s.zone].n)+'. Reward: '+
            STORY[s.zone].reward+' gold + 1 passive point.']),false);
    }
  }
  fx=fx.filter(function(f){f.t-=dt;
    if(f.vy)f.y+=f.vy*dt;if(f.vx){f.x+=f.vx*dt;f.z+=f.vz*dt;}
    return f.t>0;});
  dmgNums=dmgNums.filter(function(d){d.t-=dt;d.y+=dt*1.6;return d.t>0;});
  prevKeys={};for(var k in keys)prevKeys[k]=keys[k];
  prevMouse=mouse.down;
}


var GFX_THEME56={sun:[0.45,0.8,0.3],sunCol:[1.02,0.90,0.72],
 hemiSky:[0.34,0.36,0.44],hemiGround:[0.10,0.09,0.07],
 fogCol:[0.07,0.06,0.07],fog:[27,108,0.88],
 skyTop:[0.02,0.025,0.05],skyBot:[0.10,0.09,0.10],
 night:0.55,cloud:0.46,exposure:1.05,
 fn:function(){
   var z=ZONES[s.zone],sky=hex(z.sky),det=hex(z.detail),wet=hex(z.wet);
   var warm=(z.biome==='desert'||z.biome==='city'||z.biome==='nexus'||
     s.zone===2||s.zone===8);
   return{
     skyTop:[sky[0]*1.7+0.018,sky[1]*1.7+0.02,sky[2]*2.0+0.045],
     skyBot:[sky[0]*2.6+det[0]*0.16,sky[1]*2.6+det[1]*0.16,
             sky[2]*2.6+det[2]*0.16],
     fogCol:[sky[0]*2.2+0.022,sky[1]*2.2+0.022,sky[2]*2.2+0.03],
     hemiSky:[0.22+sky[0]*2.0,0.24+sky[1]*2.0,0.31+sky[2]*2.0],
     hemiGround:[det[0]*0.34+0.02,det[1]*0.34+0.02,det[2]*0.34+0.02],
     sunCol:warm?[1.18,0.88,0.62]:[0.92,0.94,0.88],
     night:(z.biome==='desert'||z.biome==='island')?0.15:0.6};
 }};

/* ---------- graphics quality + realistic lighting (visual only) ----------
   Launcher passes api.graphics={quality:'low|medium|high|ultra',
   renderScale,shadows,post,particles}; fallback localStorage
   'lumibloxGraphics56' (JSON object or quality string), default high.
   Gameplay, Coins, state and API are untouched by this layer. */
function gfxSig56(){try{return api.graphics?JSON.stringify(api.graphics):
  (localStorage.getItem('lumibloxGraphics56')||'');}catch(e){return '';}}
function gfxResolve56(){
  var src=null,raw=null;
  try{if(api.graphics)src=api.graphics;}catch(e){}
  if(!src){try{raw=localStorage.getItem('lumibloxGraphics56');}catch(e){}
    if(raw){try{src=JSON.parse(raw);}catch(e2){src={quality:raw};}}}
  if(typeof src==='string')src={quality:src};
  src=src||{};
  var q=String(src.quality||'high').toLowerCase();
  if(q!=='low'&&q!=='medium'&&q!=='high'&&q!=='ultra')q='high';
  var P={low:{rs:0.62,sh:false,post:false,pa:0.3,det:0},
         medium:{rs:0.85,sh:true,post:true,pa:0.65,det:1},
         high:{rs:1,sh:true,post:true,pa:1,det:2},
         ultra:{rs:1.3,sh:true,post:true,pa:1.6,det:3}}[q];
  function num(v,d){v=parseFloat(v);return isFinite(v)?v:d;}
  return{quality:q,detail:P.det,
    renderScale:clamp(num(src.renderScale,P.rs),0.4,1.6),
    shadows:src.shadows!=null?!!src.shadows:P.sh,
    post:src.post!=null?!!src.post:P.post,
    particles:clamp(num(src.particles,P.pa),0,2.5),
    cam:[0,12,24],theme:GFX_THEME56,sig:gfxSig56()};
}
var GFX=gfxResolve56();
function gfxRefresh56(){
  var sig=gfxSig56();
  if(sig!==GFX.sig){var cam=GFX.cam;GFX=gfxResolve56();GFX.cam=cam;}
}
var GFX_VS56=[
 'attribute vec3 p;attribute vec3 c;attribute vec3 n;attribute vec3 mt;',
 'uniform mat4 m;varying vec3 vC;varying vec3 vW;varying vec3 vN;',
 'varying vec3 vM;varying vec2 vUv;',
 'void main(){vC=c;vW=p;vN=n;vM=mt;vec4 cp=m*vec4(p,1.0);',
 'gl_Position=cp;vUv=cp.xy/max(cp.w,0.0001);}'].join('');
var GFX_FS56=[
 '#ifdef GL_FRAGMENT_PRECISION_HIGH',
 'precision highp float;',
 '#else',
 'precision mediump float;',
 '#endif',
 'varying vec3 vC;varying vec3 vW;varying vec3 vN;varying vec3 vM;varying vec2 vUv;',
 'uniform vec3 uSunDir;uniform vec3 uSunCol;uniform vec3 uHemiSky;',
 'uniform vec3 uHemiGround;uniform vec3 uFogCol;uniform vec3 uFog;',
 'uniform vec3 uCam;uniform vec3 uSkyTop;uniform vec3 uSkyBot;',
 'uniform float uTime;uniform float uPost;uniform float uExposure;',
 'uniform float uNight;uniform float uCloud;uniform float uDetail;',
 'float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
 'float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
 'return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),',
 'mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0,1.0)),f.x),f.y);}',
 'float fbm(vec2 p){float v=0.0,a=0.5;',
 'for(int i=0;i<4;i++){v+=a*vnoise(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return v;}',
 'vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}',
 'void main(){',
 'vec3 toCam=uCam-vW;float dist=length(toCam);vec3 V=toCam/max(dist,0.001);',
 'float rough=clamp(vM.x,0.03,1.0);float emis=vM.y;float alpha=vM.z;',
 'vec3 col;',
 'if(emis>1.9){',
 'vec3 dir=normalize(vW-uCam);',
 'float h=clamp(dir.y*1.55+0.14,0.0,1.0);',
 'col=mix(uSkyBot,uSkyTop,pow(h,0.72));',
 'float sd=max(dot(dir,normalize(uSunDir)),0.0);',
 'col+=uSunCol*(pow(sd,420.0)*3.2+pow(sd,28.0)*0.38+pow(sd,4.0)*0.13);',
 'if(uCloud>0.01&&dir.y>-0.04){',
 'vec2 cp=dir.xz/(abs(dir.y)+0.20)*1.35+vec2(uTime*0.0075,uTime*0.0028);',
 'float cl=fbm(cp*1.55);',
 'float cm=smoothstep(0.50,0.79,cl)*uCloud*smoothstep(-0.02,0.20,dir.y);',
 'vec3 cloudCol=mix(uSkyBot*1.12+vec3(0.07),vec3(1.03),0.52)*(0.72+0.5*sd);',
 'if(uNight>0.5)cloudCol*=0.34;',
 'col=mix(col,cloudCol,cm*0.78);}',
 'if(uNight>0.01){',
 'vec2 sp=dir.xz/(abs(dir.y)+0.38)*42.0;',
 'float sh=hash21(floor(sp));',
 'float st=step(0.9965,sh)*uNight*smoothstep(0.04,0.42,dir.y);',
 'col+=vec3(st)*(0.55+0.45*sin(uTime*3.0+sh*90.0));}',
 'col=mix(uFogCol,col,0.14+0.86*smoothstep(-0.09,0.24,dir.y));',
 '}else{',
 'vec3 N=normalize(vN);if(dot(N,V)<0.0)N=-N;',
 'vec2 wp=abs(N.y)>0.6?vW.xz:(abs(N.x)>abs(N.z)?vW.zy:vW.xy);',
 'float det=uDetail>0.5?fbm(wp*1.65):vnoise(wp*1.65);',
 'float det2=vnoise(wp*7.3);',
 'vec3 albedo=pow(clamp(vC,0.0,1.25),vec3(2.2));',
 'albedo*=0.86+0.28*det;albedo*=0.95+0.10*det2;',
 'N=normalize(N+vec3(det2-0.5,det-0.5,hash21(wp*3.1)-0.5)*0.20*rough*(uDetail>0.5?1.0:0.4));',
 'vec3 L=normalize(uSunDir);float ndl=dot(N,L);',
 'float diff=clamp(ndl,0.0,1.0);',
 'float wrap=pow(clamp((ndl+0.45)/1.45,0.0,1.0),1.6);',
 'vec3 hemi=mix(uHemiGround,uHemiSky,N.y*0.5+0.5);',
 'vec3 Hv=normalize(L+V);float ndh=max(dot(N,Hv),0.0);',
 'float shin=mix(230.0,10.0,rough*rough);',
 'float fres=0.04+0.96*pow(1.0-max(dot(N,V),0.0),5.0);',
 'float spec=pow(ndh,shin)*(1.0-rough*0.85)*diff;',
 'vec3 refl=mix(uHemiGround,uHemiSky,0.68)*fres*(1.0-rough)*(1.0-rough)*1.7;',
 'float ao=(0.70+0.30*clamp(N.y*0.5+0.5,0.0,1.0))*(0.87+0.13*det);',
 'col=albedo*(hemi*1.02+uSunCol*(diff*0.98+wrap*0.22))*ao;',
 'col+=uSunCol*spec*(0.35+fres*2.4);',
 'col+=refl*(albedo*2.1+vec3(0.22));',
 'col+=albedo*emis*2.5;',
 'col+=uHemiSky*pow(1.0-max(dot(N,V),0.0),3.0)*0.16;',
 'float fogF=smoothstep(uFog.x,uFog.y,dist)*uFog.z;',
 'fogF+= (1.0-exp(-dist*0.0035))*uFog.z*0.35;',
 'fogF*=0.75+0.45*clamp(1.0-(vW.y+2.0)/14.0,0.0,1.0);',
 'col=mix(col,uFogCol,clamp(fogF,0.0,0.92));',
 '}',
 'col*=uExposure;',
 'if(uPost>0.5){',
 'float lum=dot(col,vec3(0.2126,0.7152,0.0722));',
 'col+=col*smoothstep(0.72,1.7,lum)*0.38;',
 'col=aces(col);col=pow(col,vec3(0.4545));',
 'float l2=dot(col,vec3(0.299,0.587,0.114));',
 'col=mix(vec3(l2),col,1.18);',
 'float vig=smoothstep(1.38,0.42,length(vUv*vec2(0.80,1.0)));',
 'col*=mix(0.70,1.0,vig);',
 'col+=(hash21(gl_FragCoord.xy+fract(uTime)*97.0)-0.5)*0.012;',
 '}else{col=pow(clamp(col,0.0,1.0),vec3(0.4545));}',
 'if(alpha<0.01)discard;gl_FragColor=vec4(col,alpha);',
 '}'].join('\n');
function gfxResize56(){
  if(!glCv)return;
  var w=Math.max(320,Math.round(960*GFX.renderScale));
  var h=Math.max(200,Math.round(600*GFX.renderScale));
  if(glCv.width!==w||glCv.height!==h){glCv.width=w;glCv.height=h;}
  if(gl)gl.viewport(0,0,w,h);
}
function gfxUniforms56(){
  var t=GFX.theme,o=t.fn?t.fn():null,k;
  if(o){var m={};for(k in t)m[k]=t[k];for(k in o)m[k]=o[k];t=m;}
  var tt=s.t||0;
  var az=Math.sin(tt*0.013)*0.07,ca=Math.cos(az),sa=Math.sin(az);
  var sd=[t.sun[0]*ca-t.sun[2]*sa,t.sun[1],t.sun[0]*sa+t.sun[2]*ca];
  var fl=1+(t.flicker?Math.sin(tt*11.3)*0.04+Math.sin(tt*23.7)*0.03:0);
  function u3(n,v){if(loc[n])gl.uniform3f(loc[n],v[0],v[1],v[2]);}
  function u1(n,v){if(loc[n])gl.uniform1f(loc[n],v);}
  u3('uSunDir',sd);
  u3('uSunCol',[t.sunCol[0]*fl,t.sunCol[1]*fl,t.sunCol[2]*fl]);
  u3('uHemiSky',t.hemiSky);u3('uHemiGround',t.hemiGround);
  u3('uFogCol',t.fogCol);u3('uFog',t.fog);u3('uCam',GFX.cam);
  u3('uSkyTop',t.skyTop);u3('uSkyBot',t.skyBot);
  u1('uTime',tt);u1('uPost',GFX.post?1:0);u1('uExposure',t.exposure);
  u1('uNight',t.night||0);
  u1('uCloud',GFX.detail===0?(t.cloud||0)*0.45:(t.cloud||0));
  u1('uDetail',GFX.detail>=2?1:0);
}
/* material override for the next primitives: roughness, emissive, alpha */
var gfxMatR=-1,gfxMatE=-1,gfxMatA=-1;
function gfxMat56(r,e,a){gfxMatR=r;gfxMatE=e;gfxMatA=(a==null?-1:a);}
function gfxMatReset56(){gfxMatR=gfxMatE=gfxMatA=-1;}
function gfxHash56(x,z){var h=Math.sin(x*127.1+z*311.7)*43758.5453;
  return h-Math.floor(h);}
function gfxSky56(cx,cy,cz,r){gfxMat56(1,2,-1);
  sphere(cx,cy,cz,r,[1,1,1],1);gfxMatReset56();}
function gfxDisc56(x,y,z,r,col,alpha,rough,emis){
  var seg=GFX.detail>=2?22:14;
  gfxMat56(rough==null?0.6:rough,emis||0,-1);
  var c=[col[0],col[1],col[2],alpha];
  for(var i=0;i<seg;i++){var a1=i/seg*6.2832,a2=(i+1)/seg*6.2832;
    triV([x,y,z],[x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],
      [x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],c,
      [col[0],col[1],col[2],alpha*0.32],[col[0],col[1],col[2],alpha*0.32]);}
  gfxMatReset56();
}
function gfxRing56(x,y,z,r,w,col,alpha,rough,emis){
  var seg=GFX.detail>=2?30:18;
  gfxMat56(rough==null?0.4:rough,emis||0,-1);
  for(var i=0;i<seg;i++){var a1=i/seg*6.2832,a2=(i+1)/seg*6.2832;
    var ca=[col[0],col[1],col[2],alpha],cb=[col[0],col[1],col[2],alpha*0.55];
    triV([x+Math.sin(a1)*(r-w),y,z+Math.cos(a1)*(r-w)],
      [x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],
      [x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],cb,ca,ca);
    triV([x+Math.sin(a1)*(r-w),y,z+Math.cos(a1)*(r-w)],
      [x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],
      [x+Math.sin(a2)*(r-w),y,z+Math.cos(a2)*(r-w)],cb,ca,cb);}
  gfxMatReset56();
}
/* soft elongated cast/contact shadow, offset away from the sun */
function gfxShadow56(x,y,z,r,hgt){
  if(!GFX.shadows)return;
  var sd=GFX.theme.sun,al=Math.hypot(sd[0],sd[2])||1;
  var ax=-sd[0]/al,az=-sd[2]/al,px=-az,pz=ax;
  var off=(hgt==null?0.7:hgt)*0.55,cx=x+ax*off,cz=z+az*off;
  var seg=GFX.detail>=3?24:GFX.detail>=2?18:12;
  var aMul=GFX.detail===0?0.7:GFX.detail>=3?1.05:0.92;
  var rings=[[0,0.60],[0.55,0.34],[1,0]];
  function pt(ring,ang){
    var rr=rings[ring][0];
    return[cx+ax*Math.cos(ang)*r*1.45*rr+px*Math.sin(ang)*r*rr,y,
           cz+az*Math.cos(ang)*r*1.45*rr+pz*Math.sin(ang)*r*rr];}
  function cc(ring){return[0.015,0.02,0.035,rings[ring][1]*aMul];}
  gfxMat56(1,0,-1);
  for(var i=0;i<seg;i++){
    var a1=i/seg*6.2832,a2=(i+1)/seg*6.2832;
    triV(pt(0,a1),pt(1,a1),pt(1,a2),cc(0),cc(1),cc(1));
    triV(pt(1,a1),pt(2,a1),pt(2,a2),cc(1),cc(2),cc(2));
    triV(pt(1,a1),pt(2,a2),pt(1,a2),cc(1),cc(2),cc(1));
  }
  gfxMatReset56();
}
function gfxGlow56(x,y,z,r,col,alpha){
  gfxDisc56(x,y,z,r,col,alpha==null?0.35:alpha,0.25,0.7);}
function gfxMotes56(cx,cy,cz,spread,hgt,n,col,size,drift){
  n=Math.round(n*GFX.particles);if(n<=0)return;
  gfxMat56(0.35,0.9,0.8);
  for(var i=0;i<n;i++){
    var h1=gfxHash56(i*3.1,cx),h2=gfxHash56(i*7.7,cz),
        h3=gfxHash56(i*13.3,cx+cz);
    var x=cx+(h1-0.5)*spread*2+Math.sin(s.t*(drift||0.5)+i*1.7)*1.2;
    var y=cy+((h2*7+s.t*0.13*(1+h3))%1)*hgt;
    var z=cz+(h3-0.5)*spread*2+Math.cos(s.t*0.4+i)*1.0;
    var sz=size*(0.7+h2*0.7)*(0.8+0.3*Math.sin(s.t*3+i*2.1));
    cone(x,y-sz,z,sz,sz*2,col);
  }
  gfxMatReset56();
}
function gfxTuft56(x,y,z,scale,colA,colB){
  cone(x,y,z,0.17*scale,0.62*scale,colA);
  cone(x+0.16*scale,y,z+0.08*scale,0.12*scale,0.45*scale,colB);
  if(GFX.detail>=2)cone(x-0.15*scale,y,z-0.06*scale,0.11*scale,0.5*scale,colA);
}
function gfxCloud56(x,y,z,r,alpha){
  gfxMat56(1,0.34,alpha==null?0.9:alpha);
  sphere(x,y,z,r,[1,1,1],0.52);
  sphere(x+r*0.75,y-r*0.08,z+r*0.2,r*0.72,[0.97,0.98,1],0.5);
  sphere(x-r*0.72,y-r*0.1,z-r*0.15,r*0.62,[0.94,0.96,1],0.5);
  gfxMatReset56();
}


function gfxScene56(){
  var zone=ZONES[s.zone];
  gfxSky56(P.x,0,P.z,168);
  gfxCloud56(P.x-58,46,P.z-78,16,0.46);
  gfxCloud56(P.x+64,52,P.z-52,13,0.4);
  if(GFX.detail>=2)gfxCloud56(P.x+18,58,P.z+82,18,0.36);
  gfxShadow56(P.x,groundY(P.x,P.z)+0.06,P.z,0.92,0.85);
  enemies.forEach(function(e){if(e.dead)return;
    var sc=e.boss?2.15:(e.kind==='brute'?1.45:1);
    gfxShadow56(e.x,groundY(e.x,e.z)+0.06,e.z,0.95*sc,0.9*sc);});
  props.forEach(function(pr){
    if(dist(pr.x,pr.z,P.x,P.z)>40)return;
    gfxShadow56(pr.x,groundY(pr.x,pr.z)+0.055,pr.z,
      Math.max(pr.r,0.45)*1.25,1.3);
    if(pr.kind==='torch'||pr.kind==='lamp'){
      gfxGlow56(pr.x,groundY(pr.x,pr.z)+0.08,pr.z,2.2,hex('#f59e0b'),0.32);
      gfxMat56(0.4,0.7,0.10);
      sphere(pr.x,groundY(pr.x,pr.z)+2.15,pr.z,0.55,hex('#fde68a'),1);
      gfxMatReset56();
    }else if(pr.kind==='crystal'){
      gfxGlow56(pr.x,groundY(pr.x,pr.z)+0.08,pr.z,1.9,hex(zone.wet),0.34);
    }
  });
  if(s.zone<17||s.egTier){
    var pgy=groundY(portal.x,portal.z);
    gfxGlow56(portal.x,pgy+0.09,portal.z,3.2,
      hex(portal.open?'#38bdf8':'#64748b'),portal.open?0.4:0.18);
    gfxRing56(portal.x,pgy+0.11,portal.z,2.5+Math.sin(s.t*2.4)*0.2,0.3,
      hex(portal.open?'#7dd3fc':'#94a3b8'),0.65,0.25,0.85);
    if(portal.open){gfxMat56(0.5,0.5,0.13);
      cone(portal.x,pgy+0.15,portal.z,2.1,4.6,hex('#7dd3fc'));
      gfxMatReset56();}
  }
  loot.forEach(function(l){
    gfxGlow56(l.x,groundY(l.x,l.z)+0.08,l.z,0.95,hex('#facc15'),0.3);});
  /* biome ground detail on a world-anchored grid around the hero */
  var step=[5.5,4.2,3.2,2.6][GFX.detail];
  var gx0=Math.floor((P.x-31)/step)*step,gz0=Math.floor((P.z-31)/step)*step;
  for(var gz=gz0;gz<P.z+31;gz+=step)for(var gx=gx0;gx<P.x+31;gx+=step){
    var hx=gx+(gfxHash56(gx,gz)-0.5)*step*0.8;
    var hz=gz+(gfxHash56(gz,gx)-0.5)*step*0.8;
    if(Math.abs(hx)<3.3||dist(hx,hz,P.x,P.z)>31)continue;
    if(Math.abs(hx)>BOUND.x+1||Math.abs(hz)>BOUND.z+1)continue;
    var gy=groundY(hx,hz),roll=gfxHash56(gx*3+1,gz*3+2);
    if(roll<0.40)gfxTuft56(hx,gy+0.02,hz,0.85+roll,
      hex(zone.detail),shade(hex(zone.detail),0.72));
    else if(roll<0.58)sphere(hx,gy+0.13,hz,0.3+roll*0.3,
      shade(hex(zone.ground[3]),1.3),0.62);
    else if(roll<0.70){
      gfxMat56(0.18,0.5,-1);
      cone(hx,gy+0.02,hz,0.24,0.95,hex(zone.wet));
      cone(hx+0.3,gy+0.02,hz+0.14,0.15,0.6,shade(hex(zone.wet),0.75));
      gfxMatReset56();
      gfxGlow56(hx,gy+0.06,hz,0.85,hex(zone.wet),0.26);
    }else if(roll<0.82&&(gy<-0.12||zone.biome==='beach'||
        zone.biome==='island'||zone.biome==='reef'||zone.biome==='jungle')){
      gfxDisc56(hx,gy+0.07,hz,1.15,[0.30,0.44,0.66],0.5,0.05,0.04);
      gfxMat56(0.05,0.3,0.5);
      box(hx-0.25,gy+0.09,hz,1.35,0.03,0.26,hex('#dbeafe'),0.45);
      gfxMatReset56();
    }else if(roll<0.90&&(isBossZone(s.zone)||zone.biome==='desert')){
      gfxMat56(0.5,0.85,-1);
      box(hx,gy+0.05,hz,1.35,0.045,0.17,hex('#f97316'),roll*11);
      gfxMatReset56();
    }else{
      cone(hx,gy+0.02,hz,0.07,0.48,shade(hex(zone.detail),0.8));
      gfxMat56(0.4,0.5,-1);
      sphere(hx,gy+0.55,hz,0.15,hex(zone.detail),0.8);
      gfxMatReset56();
    }
  }
  /* low drifting fog banks + ambient motes in the biome colours */
  gfxMat56(1,0.04,0.09);
  for(var fb=0;fb<6;fb++){
    var fa=fb*1.05+s.t*0.03;
    sphere(P.x+Math.sin(fa)*19,groundY(P.x,P.z)+0.8,P.z+Math.cos(fa)*17,
      4.2,hex('#a8b6c8'),0.22);
  }
  gfxMatReset56();
  gfxMotes56(P.x,groundY(P.x,P.z)+0.4,P.z,19,5.5,58,hex(zone.detail),0.08,0.5);
  gfxMotes56(P.x,groundY(P.x,P.z)+0.3,P.z,15,4.5,38,hex(zone.wet),0.07,0.42);
  var cl=CLASSES[s.phase==='class'?s.hoverClass:s.classIdx];
  if(cl)gfxRing56(P.x,groundY(P.x,P.z)+0.09,P.z,1.28,0.2,
    hex(cl.col),0.55,0.3,0.75);
}
function gfxPost2D56(){
  if(!ctx||!gl||!GFX.post)return;
  try{
    ctx.save();
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.42,
      W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(8,5,3,0)');
    vg.addColorStop(1,'rgba(8,5,3,0.34)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    var n=Math.round(30*GFX.particles);
    for(var i=0;i<n;i++){
      var px=((i*137.5+s.t*(4+(i%5)*2.6))%(W+40))-20;
      var py=H-(((i*89+s.t*(7+(i%4)*3.4))%(H+30)));
      ctx.globalAlpha=0.10+0.30*Math.abs(Math.sin(s.t*1.6+i*1.31));
      ctx.fillStyle=i%4===0?'#f5d78e':'#e7e5e4';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.7,0,6.29);ctx.fill();
    }
    ctx.restore();
  }catch(e){}
}

/* ================= WebGL isometric renderer ================= */
var gl=null,glCv=null,prog=null,loc={},lastMVP=null,lastCam=null;
function initGL(){
  try{
    if(typeof document==='undefined'||!cv.parentNode||!document.createElement)return false;
    glCv=document.createElement('canvas');glCv.width=Math.round(960*GFX.renderScale);glCv.height=Math.round(600*GFX.renderScale);
    glCv.style.cssText='position:absolute;pointer-events:none;z-index:1';
    if(cv.parentNode.style&&!cv.parentNode.style.position)cv.parentNode.style.position='relative';
    cv.parentNode.insertBefore(glCv,cv);
    /* HUD canvas must be transparent or its launcher navy background
       (#lbCanvas{background:#0b1020}) hides the whole 3D scene */
    cv.style.position='relative';cv.style.zIndex='2';
    cv.style.background='transparent';
    gl=glCv.getContext('webgl',{antialias:GFX.detail>0,alpha:false})||glCv.getContext('experimental-webgl');
    if(!gl){glCv.parentNode.removeChild(glCv);glCv=null;
      cv.style.background='';return false;}
    syncGLCanvas();
    var vs=GFX_VS56,fs=GFX_FS56;
    function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);
      gl.compileShader(o);return o;}
    prog=gl.createProgram();
    gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));
    gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(prog);gl.useProgram(prog);
    loc.p=gl.getAttribLocation(prog,'p');loc.c=gl.getAttribLocation(prog,'c');
    loc.m=gl.getUniformLocation(prog,'m');
    loc.n=gl.getAttribLocation(prog,'n');loc.mt=gl.getAttribLocation(prog,'mt');
    ['uSunDir','uSunCol','uHemiSky','uHemiGround','uFogCol','uFog','uCam','uSkyTop','uSkyBot','uTime','uPost','uExposure','uNight','uCloud','uDetail'].forEach(function(nm){loc[nm]=gl.getUniformLocation(prog,nm);});
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }catch(e){gl=null;return false;}
}
var verts=[];
function hex(c){var n=parseInt(c.slice(1),16);
  return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]}
function shade(c,f){return[c[0]*f,c[1]*f,c[2]*f]}
function triV(a,b,c,ca,cb,cc){
  var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
  var vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  var nl=Math.hypot(nx,ny,nz);
  if(nl<1e-9){nx=0;ny=1;nz=0;}else{nx/=nl;ny/=nl;nz/=nl;}
  var mx=Math.max(ca[0],ca[1],ca[2]),mn=Math.min(ca[0],ca[1],ca[2]);
  var sat=mx-mn;
  var rough=gfxMatR>=0?gfxMatR:
    (ca[2]>ca[0]+0.14&&ca[2]>=ca[1]&&mx>0.25?0.20:
     sat>0.48?0.36:sat<0.07?0.40:0.66);
  var emis=gfxMatE>=0?gfxMatE:
    Math.max(0,mx-1.04)*1.1+(mx>0.86&&sat>0.42?0.16:0);
  function pv(p,col){verts.push(p[0],p[1],p[2],col[0],col[1],col[2],
    nx,ny,nz,rough,emis,col[3]!=null?col[3]:(gfxMatA>=0?gfxMatA:1));}
  pv(a,ca);pv(b,cb);pv(c,cc);
}
function tri(a,b,c,col){triV(a,b,c,col,col,col);}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col);}
function triC(a,b,c,ca,cb,cc){triV(a,b,c,ca,cb,cc);}
function quadC(a,b,c,d,ca,cb,cc,cd){triC(a,b,c,ca,cb,cc);triC(a,c,d,ca,cc,cd);}
function mixCol(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,
  a[2]+(b[2]-a[2])*t];}
function box(x,y,z,w,h,d,col,ry){
  var c=Math.cos(ry||0),sn=Math.sin(ry||0),hw=w/2,hd=d/2;
  function Pp(px,py,pz){return[x+px*c+pz*sn,y+py,z-px*sn+pz*c]}
  var a=Pp(-hw,0,-hd),b=Pp(hw,0,-hd),e=Pp(hw,0,hd),f=Pp(-hw,0,hd);
  var a2=Pp(-hw,h,-hd),b2=Pp(hw,h,-hd),e2=Pp(hw,h,hd),f2=Pp(-hw,h,hd);
  quad(a2,b2,e2,f2,shade(col,1.14));quad(a,f,e,b,shade(col,0.5));
  quad(a,b,b2,a2,shade(col,0.78));quad(e,f,f2,e2,shade(col,0.95));
  quad(f,a,a2,f2,shade(col,0.68));quad(b,e,e2,b2,shade(col,0.86));
}
function sphere(x,y,z,r,col,squash){
  var lat=[6,8,10,12][GFX.detail],lon=[9,12,16,20][GFX.detail];
  function Pp(la,lo){return[x+Math.cos(la)*Math.sin(lo)*r,
    y+Math.sin(la)*r*(squash||1),z+Math.cos(la)*Math.cos(lo)*r]}
  for(var i=0;i<lat;i++)for(var j=0;j<lon;j++){
    var la1=-Math.PI/2+Math.PI*i/lat,la2=-Math.PI/2+Math.PI*(i+1)/lat;
    var lo1=2*Math.PI*j/lon,lo2=2*Math.PI*(j+1)/lon;
    quad(Pp(la1,lo1),Pp(la1,lo2),Pp(la2,lo2),Pp(la2,lo1),
      shade(col,0.75+0.35*Math.sin(la2)));}
}
function cone(x,y,z,r,h,col){
  var n=[8,10,14,18][GFX.detail];for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],
        [x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],[x,y+h,z],
        shade(col,i%2?0.82:1.02));}
}
/* discs/rings drape over the heightfield (y = height above ground) */
function disc(x,z,r,col,y){
  var off=y||0.07,n=22;
  for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    var x1=x+Math.sin(a1)*r,z1=z+Math.cos(a1)*r;
    var x2=x+Math.sin(a2)*r,z2=z+Math.cos(a2)*r;
    tri([x,groundY(x,z)+off,z],[x1,groundY(x1,z1)+off,z1],
        [x2,groundY(x2,z2)+off,z2],col);}
}
function ringDisc(x,z,r,col,w,y){
  var off=y||0.10,n=26;
  for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    var pts=[[x+Math.sin(a1)*(r-w),z+Math.cos(a1)*(r-w)],
             [x+Math.sin(a1)*r,z+Math.cos(a1)*r],
             [x+Math.sin(a2)*r,z+Math.cos(a2)*r],
             [x+Math.sin(a2)*(r-w),z+Math.cos(a2)*(r-w)]];
    quad(pts.map(function(q){return[q[0],groundY(q[0],q[1])+off,q[1]]})[0],
         pts.map(function(q){return[q[0],groundY(q[0],q[1])+off,q[1]]})[1],
         pts.map(function(q){return[q[0],groundY(q[0],q[1])+off,q[1]]})[2],
         pts.map(function(q){return[q[0],groundY(q[0],q[1])+off,q[1]]})[3],col);}
}
/* ---- procedural character animation (visual only, gameplay unchanged) ----
   an57(ent,x,y,z,opts) -> pose. Derives walk/run/sprint cycle, jump/fall/
   land, crouch, dodge, attack, shoot recoil, reload, interact, idle
   breathing, head look, arm swing, lean/roll and foot-plant (IK-ish:
   stance foot pinned to ground, swing foot lifts, knees bend) from the
   entity's real movement + state flags passed in opts:
   {groundY,grounded,vy,face,lookYaw,lookPitch,crouch,sprint,dodge,
    attack,shoot,reload,interact,aim,scale,dead} */
function an57(e,x,y,z,o){
 o=o||{};
 var a=e._an57;
 if(!a)a=e._an57={ph:Math.random()*6.283,px:x,pz:z,py:y,lt:-1,sp:0,vx:0,vz:0,
   air:0,land:0,atk:0,rec:0,rel:0,inter:0,crouch:0,lean:0,roll:0,headY:0,
   headP:0,breath:Math.random()*6.283,face:o.face||0,turn:0,pAtk:0,pShoot:0,
   pInter:0,wasAir:false,fallV:0};
 var now=(typeof s!=='undefined'&&s&&typeof s.t==='number')?s.t:0;
 var dt=now-a.lt;if(!(dt>0&&dt<0.25))dt=1/60;a.lt=now;
 var dx=x-a.px,dz=z-a.pz,dist=Math.hypot(dx,dz);
 if(dist>9){dx=0;dz=0;dist=0;} /* teleport/respawn: no fake sprint */
 a.px=x;a.pz=z;
 var inst=Math.min(30,dist/dt);
 a.sp+=(inst-a.sp)*Math.min(1,dt*9);
 if(dist>0.001){a.vx=dx/dt;a.vz=dz/dt;}else{a.vx*=0.8;a.vz*=0.8;}
 var vy=(typeof o.vy==='number')?o.vy:((y-a.py)/dt);a.py=y;
 if(!(vy>-80&&vy<80))vy=0;
 var gy=(typeof o.groundY==='number')?o.groundY:0;
 var grounded=(o.grounded!==undefined)?!!o.grounded:(y<=gy+0.06);
 if(!grounded){a.air+=dt;a.fallV=Math.min(a.fallV,vy);}
 else{
   if(a.wasAir&&a.air>0.14)a.land=Math.min(1,0.45+Math.abs(a.fallV)*0.05);
   a.air=0;a.fallV=0;
 }
 a.wasAir=!grounded;
 a.land=Math.max(0,a.land-dt*3.2);
 /* action envelopes (rising-edge triggered, visual only) */
 if(o.attack&&!a.pAtk)a.atk=1;a.pAtk=o.attack?1:0;
 if(o.shoot&&!a.pShoot)a.rec=1;a.pShoot=o.shoot?1:0;
 if(o.interact&&!a.pInter)a.inter=1;a.pInter=o.interact?1:0;
 a.atk=Math.max(0,a.atk-dt*2.6);
 a.rec=Math.max(0,a.rec-dt*7);
 a.inter=Math.max(0,a.inter-dt*1.8);
 a.rel=o.reload?((a.rel+dt*1.15)%1):0;
 var crouchT=o.crouch?1:0;
 a.crouch+=(crouchT-a.crouch)*Math.min(1,dt*10);
 /* gait: phase advances with ground speed so feet don't skate */
 var mv=Math.min(1,a.sp/3.2);                 /* walk blend */
 var run=Math.max(0,Math.min(1,(a.sp-5.5)/6));/* run/sprint blend */
 if(o.sprint)run=Math.max(run,mv*0.85);
 if(grounded&&a.sp>0.25)a.ph+=dt*(3.4+a.sp*1.02);
 a.breath+=dt*(1.5+run*2.2+mv*0.8);
 /* facing turn rate -> body roll/lean into turns */
 var face=(typeof o.face==='number')?o.face:a.face;
 var fd=face-a.face;while(fd>3.1416)fd-=6.2832;while(fd<-3.1416)fd+=6.2832;
 a.turn+=(fd/Math.max(dt,0.008)-a.turn)*Math.min(1,dt*8);a.face=face;
 var leanT=grounded?(mv*0.10+run*0.24+a.crouch*0.30):(vy>1?-0.12:0.20);
 if(o.dodge)leanT+=0.55;
 a.lean+=(leanT-a.lean)*Math.min(1,dt*7);
 var rollT=Math.max(-0.4,Math.min(0.4,-a.turn*0.055))+(o.dodge?0.35:0);
 a.roll+=(rollT-a.roll)*Math.min(1,dt*7);
 /* head look: toward lookYaw (clamped), idle wander, down on reload/
    interact/land, up while rising */
 var hy=0;
 if(typeof o.lookYaw==='number'){
   hy=o.lookYaw-face;while(hy>3.1416)hy-=6.2832;while(hy<-3.1416)hy+=6.2832;
   hy=Math.max(-0.75,Math.min(0.75,hy));
 }else if(mv<0.15&&grounded)hy=Math.sin(a.breath*0.37)*0.38;
 a.headY+=(hy-a.headY)*Math.min(1,dt*6);
 var hp=(typeof o.lookPitch==='number')?o.lookPitch:0;
 if(o.reload)hp+=0.42;if(a.inter>0)hp+=0.3;
 if(!grounded)hp+=vy>1?-0.22:0.28;
 if(a.land>0)hp+=a.land*0.25;
 a.headP+=(Math.max(-0.6,Math.min(0.8,hp))-a.headP)*Math.min(1,dt*6);
 /* feet: stance foot planted (moves back, lift 0), swing foot lifts */
 var stride=(0.30+run*0.38)*mv,stepH=(0.16+run*0.30)*mv;
 function foot(ph){
   var sw=Math.sin(ph),lift=Math.max(0,sw)*stepH;
   if(!grounded){lift=0.30+Math.max(0,sw)*0.18;}
   return{fwd:Math.cos(ph)*stride*(grounded?1:0.4)+(grounded?0:(vy>1?0.22:-0.12)),
     lift:lift,knee:Math.max(0,sw)*0.85*mv+a.crouch*0.9+a.land*0.8+
       (grounded?0:0.55)};
 }
 var fL=foot(a.ph),fR=foot(a.ph+3.1416);
 if(o.dodge){fL.fwd=0.55;fR.fwd=-0.65;fL.lift=0.12;fR.lift=0.3;
   fL.knee=0.9;fR.knee=1.1;}
 /* arms: counter-swing to legs; aim/shoot/reload/attack/interact override */
 var armSw=Math.sin(a.ph)*(0.34+run*0.34)*mv;
 var atkK=a.atk>0?Math.sin((1-a.atk)*3.1416):0;
 var relK=o.reload?Math.sin(a.rel*6.2832):0;
 var interK=a.inter>0?Math.sin((1-a.inter)*3.1416):0;
 var armL={fwd:-armSw,lift:0.05+Math.sin(a.breath)*0.03,out:0.10+run*0.12};
 var armR={fwd:armSw,lift:0.05-Math.sin(a.breath)*0.03,out:0.10+run*0.12};
 if(!grounded){var up=vy>1?0.55:1.05;armL.lift=up;armR.lift=up*0.85;
   armL.out=0.55;armR.out=0.55;armL.fwd=0.25;armR.fwd=-0.15;}
 if(o.aim||o.shoot||a.rec>0){armR.fwd=0.85-a.rec*0.16;armR.lift=0.72+a.rec*0.14;
   armR.out=0.05;armL.fwd=0.62;armL.lift=0.58;armL.out=0.16;}
 if(o.reload){armR.fwd=0.55;armR.lift=0.42;armL.fwd=0.45+relK*0.22;
   armL.lift=0.30-Math.abs(relK)*0.28;armL.out=0.22;}
 if(atkK>0){armR.fwd=-0.5+atkK*1.55;armR.lift=0.35+atkK*0.75;armR.out=0.30;
   armL.fwd=-atkK*0.4;armL.lift=0.25;}
 if(interK>0){armR.fwd=0.25+interK*0.75;armR.lift=0.35+interK*0.25;}
 if(o.dodge){armL.fwd=0.8;armR.fwd=-0.7;armL.lift=0.7;armR.lift=0.5;}
 var bobY=grounded?(Math.abs(Math.sin(a.ph))*0.085*mv*(1+run*0.7)
   +Math.sin(a.breath)*0.022*(1-mv*0.6)-a.crouch*0.34-a.land*0.20):0;
 var squash=1-a.land*0.22-a.crouch*0.16+(grounded?Math.sin(a.breath)*0.012:0);
 var state=o.dead?'dead':!grounded?(vy>1?'jump':'fall'):o.dodge?'dodge':
   a.land>0.35?'land':o.reload?'reload':atkK>0.15?'attack':
   o.crouch?(mv>0.2?'crouch-walk':'crouch'):run>0.45?'sprint':
   mv>0.55?'run':mv>0.12?'walk':'idle';
 return{state:state,ph:a.ph,sp:a.sp,mv:mv,run:run,bob:bobY,squash:squash,
   lean:a.lean,roll:a.roll,headYaw:a.headY,headPitch:a.headP,
   breath:Math.sin(a.breath),footL:fL,footR:fR,armL:armL,armR:armR,
   atk:atkK,rec:a.rec,rel:relK,inter:interK,crouch:a.crouch,land:a.land,
   air:grounded?0:1,vy:vy,vx:a.vx,vz:a.vz,turn:a.turn};
}
/* two-segment limb from stacked boxes (segmented so it can angle) */
function limb57(ax,ay,az,bx,by,bz,th,col,ry){
 var n=3;
 for(var i=0;i<n;i++){var t=(i+0.5)/n;
   box(ax+(bx-ax)*t,ay+(by-ay)*t-th*0.5,az+(bz-az)*t,
     th,Math.abs(by-ay)/n+th*1.15,th,col,ry);}
}
/* joint positions for a humanoid rig from a pose; cy = feet/base height */
function rig57(cx,cy,cz,face,P,sc){
 sc=sc||1;
 var fx=Math.sin(face),fz=Math.cos(face),ex=-fz,ez=fx;
 var hipY=cy+(0.95+P.bob)*sc;
 var tx=cx+(fx*P.lean*0.55+ex*P.roll*0.45)*sc;
 var tz=cz+(fz*P.lean*0.55+ez*P.roll*0.45)*sc;
 var ty=hipY+0.48*sc*P.squash;
 var hy=face+P.headYaw;
 var head=[tx+Math.sin(hy)*0.20*sc,hipY+1.12*sc*P.squash-P.headPitch*0.28*sc,
   tz+Math.cos(hy)*0.20*sc];
 function side(sgn,foot,arm){
   var hip=[cx+ex*0.24*sc*sgn,hipY,cz+ez*0.24*sc*sgn];
   var ft=[cx+ex*0.26*sc*sgn+fx*foot.fwd*sc,cy+foot.lift*sc,
     cz+ez*0.26*sc*sgn+fz*foot.fwd*sc];
   var knee=[(hip[0]+ft[0])/2+fx*foot.knee*0.30*sc,(hip[1]+ft[1])/2,
     (hip[2]+ft[2])/2+fz*foot.knee*0.30*sc];
   var sh=[tx+ex*(0.50+arm.out*0.35)*sc*sgn,hipY+0.82*sc*P.squash,
     tz+ez*(0.50+arm.out*0.35)*sc*sgn];
   var hand=[sh[0]+fx*arm.fwd*0.78*sc+ex*arm.out*0.45*sc*sgn,
     hipY+(0.02+arm.lift*0.88)*sc,
     sh[2]+fz*arm.fwd*0.78*sc+ez*arm.out*0.45*sc*sgn];
   var elb=[(sh[0]+hand[0])/2-fx*0.20*sc,(sh[1]+hand[1])/2-0.18*sc,
     (sh[2]+hand[2])/2-fz*0.20*sc];
   return{hip:hip,knee:knee,foot:ft,sh:sh,elb:elb,hand:hand};
 }
 var L=side(-1,P.footL,P.armL),R=side(1,P.footR,P.armR);
 return{fx:fx,fz:fz,ex:ex,ez:ez,hipY:hipY,torso:[tx,ty,tz],head:head,
   headYaw:hy,L:L,R:R,sc:sc};
}
function limbPair57(J,colLeg,colArm,th,ry){
 [J.L,J.R].forEach(function(S){
   limb57(S.hip[0],S.hip[1],S.hip[2],S.knee[0],S.knee[1],S.knee[2],th,colLeg,ry);
   limb57(S.knee[0],S.knee[1],S.knee[2],S.foot[0],S.foot[1]+th*0.4,S.foot[2],th*0.85,colLeg,ry);
   limb57(S.sh[0],S.sh[1],S.sh[2],S.elb[0],S.elb[1],S.elb[2],th*0.9,colArm,ry);
   limb57(S.elb[0],S.elb[1],S.elb[2],S.hand[0],S.hand[1],S.hand[2],th*0.78,colArm,ry);
 });
}
function heroMesh(){
  var gy=groundY(P.x,P.z);
  disc(P.x,P.z,0.68,shade(hex(ZONES[s.zone].ground[2]),0.5),0.045);
  var cl=CLASSES[s.phase==='class'?s.hoverClass:s.classIdx];
  var rolling=P.rollT>0;
  var P57=an57(P,P.x,gy,P.z,{face:P.face,groundY:gy,
    attack:P.atkCd>0.22||P.heavyCd>2.2,interact:P.castT>0,
    dodge:rolling,sprint:!!keys.shift});
  var body=P.hurt>0?hex('#f87171'):hex(cl.cloak);
  var castGlow=P.castT>0;
  var fx=Math.sin(P.face),fz=Math.cos(P.face);
  if(rolling){ /* dodge roll: tucked ball spinning along travel */
    var ra=(0.38-P.rollT)/0.38*6.283;
    sphere(P.x,gy+0.72,P.z,0.72,body,0.92);
    sphere(P.x+fx*Math.cos(ra)*0.55,gy+0.72+Math.sin(ra)*0.55,
      P.z+fz*Math.cos(ra)*0.55,0.34,hex(cl.col),1);
    box(P.x-fx*0.8,gy+0.25,P.z-fz*0.8,0.7,0.5,0.7,shade(body,0.6),P.face);
  }else{
    var J=rig57(P.x,gy,P.z,P.face,P57,1.02);
    limbPair57(J,shade(body,0.6),body,0.30,P.face);
    var tx=J.torso[0],ty=J.torso[1],tz=J.torso[2];
    box(tx,ty-0.52,tz,0.82*(1+P57.breath*0.03*(1-P57.mv)),1.05*P57.squash,0.52,body,P.face);
    box(tx-fx*0.34,ty-0.78,tz-fz*0.34,0.95,1.25,0.16,shade(body,0.75),P.face); /* cloak */
    var hx=J.head[0],hy=J.head[1],hz=J.head[2];
    sphere(hx,hy,hz,0.4,hex('#e8c39e'),1);
    cone(hx,hy+0.16,hz,0.48,0.72,hex(cl.col)); /* hood */
    sphere(hx+Math.sin(J.headYaw)*0.34,hy+0.04-P57.headPitch*0.18,
      hz+Math.cos(J.headYaw)*0.34,0.09,hex('#111827'),1);
    /* weapon in right hand: carry, attack arc, cast raise */
    var rh=J.R.hand,wa=P.face+(P57.atk>0?(-1.5+P57.atk*2.6):0.3);
    var wx2=rh[0],wz2=rh[2],wy=rh[1]+P57.inter*0.55;
    if(cl.weapon==='sword'){
      box(wx2+Math.sin(wa)*0.65,wy+P57.atk*0.3,wz2+Math.cos(wa)*0.65,
        0.13,0.13,1.55,hex('#e7e5e4'),wa);
      box(wx2+Math.sin(wa)*0.12,wy,wz2+Math.cos(wa)*0.12,0.5,0.1,0.14,hex('#facc15'),wa);
    }else if(cl.weapon==='bow'){
      box(wx2+fx*0.45,wy+0.1,wz2+fz*0.45,0.1,1.25,0.1,hex('#92400e'),P.face+0.35);
      box(wx2+fx*0.62,wy+0.1,wz2+fz*0.62,0.04,1.1,0.04,hex('#e7e5e4'),P.face);
    }else if(cl.weapon==='staff'){
      box(wx2,gy+0.35,wz2,0.11,2.15,0.11,hex('#78350f'),0);
      sphere(wx2,gy+2.62+P57.bob+P57.inter*0.3,wz2,castGlow?0.42:0.3,hex(cl.col),1);
    }else if(cl.weapon==='spear'){
      box(wx2+Math.sin(wa)*0.7,wy+0.2,wz2+Math.cos(wa)*0.7,0.09,0.09,2.2,hex('#a16207'),wa);
      cone(wx2+Math.sin(wa)*1.85,wy+0.05,wz2+Math.cos(wa)*1.85,0.16,0.5,hex('#d6d3d1'));
    }else{ /* daggers, both hands */
      box(wx2+Math.sin(wa)*0.4,wy,wz2+Math.cos(wa)*0.4,0.09,0.09,0.85,hex('#c084fc'),wa);
      var lh=J.L.hand;
      box(lh[0]+fx*0.4,lh[1],lh[2]+fz*0.4,0.09,0.09,0.85,hex('#c084fc'),P.face-P57.atk*1.2);
    }
  }
  if(P.orbitT>0)for(var b=0;b<3;b++){var ba=s.t*4.4+b*2.09;
    box(P.x+Math.sin(ba)*3.1,gy+1.15,P.z+Math.cos(ba)*3.1,0.12,0.12,1.15,
      hex(P.orbitCol||'#a78bfa'),ba+1.57);}
  AURAS.forEach(function(au,i){if(P.auras[au.id])
    ringDisc(P.x,P.z,1.5+i*0.35,shade(hex(au.col),0.75),0.16,0.07+i*0.02);});
}
function enemyMesh(e){
  var gy=groundY(e.x,e.z);
  disc(e.x,e.z,(e.boss?1.7:0.72)*(e.kind==='brute'?1.3:1),
    shade(hex(ZONES[s.zone].ground[2]),0.5),0.045);
  var col=e.hurt>0?hex('#ffffff'):hex(e.col);
  var sc=e.boss?2.15:(e.kind==='brute'?1.45:1);
  var P57=an57(e,e.x,gy,e.z,{face:e.face,groundY:gy,
    attack:e.windup>0,crouch:e.windup>0});
  var fx=Math.sin(e.face),fz=Math.cos(e.face),ex=fz,ez=-fx;
  var J=rig57(e.x,gy,e.z,e.face,P57,sc);
  limbPair57(J,shade(col,0.6),col,0.30*sc,e.face);
  var tx=J.torso[0],ty=J.torso[1],tz=J.torso[2];
  box(tx,ty-0.5*sc,tz,0.85*sc*(1+P57.breath*0.03*(1-P57.mv)),
    1.0*sc*P57.squash,0.55*sc,col,e.face);
  var hx=J.head[0],hy=J.head[1],hz=J.head[2];
  sphere(hx,hy,hz,0.42*sc,shade(col,1.15),1);
  var hfx=Math.sin(J.headYaw),hfz=Math.cos(J.headYaw);
  sphere(hx+hfx*0.37*sc+ex*0.16*sc,hy+0.07*sc,hz+hfz*0.37*sc+ez*0.16*sc,
    0.09*sc,hex('#fbbf24'),1);
  sphere(hx+hfx*0.37*sc-ex*0.16*sc,hy+0.07*sc,hz+hfz*0.37*sc-ez*0.16*sc,
    0.09*sc,hex('#fbbf24'),1);
  cone(hx+ex*0.45*sc,hy+0.2*sc,hz+ez*0.45*sc,0.15*sc,0.6*sc,shade(col,0.7));
  cone(hx-ex*0.45*sc,hy+0.2*sc,hz-ez*0.45*sc,0.15*sc,0.6*sc,shade(col,0.7));
  var rh=J.R.hand;
  box(rh[0]+fx*0.5*sc,rh[1]+P57.atk*0.4*sc,rh[2]+fz*0.5*sc,
    0.12*sc,0.12*sc,1.25*sc,hex('#d6d3d1'),
    e.face+(e.windup>0?-0.9:0.35)+P57.atk*1.5);
  if(e.boss){
    box(hx,hy+0.65*sc,hz,0.85,0.35,0.85,hex('#facc15'),s.t*0.6);
    box(tx-fx*0.75,gy+0.2,tz-fz*0.75,2.1,3.4,0.2,hex('#450a0a'),e.face);
    cone(e.x+ex*1.5,gy,e.z+ez*1.5,0.55,2.6,hex('#7c2d12'));
    cone(e.x-ex*1.5,gy,e.z-ez*1.5,0.55,2.6,hex('#7c2d12'));
    if(e.phase>=2)sphere(hx,hy+1.25*sc+P57.breath*0.12,hz,0.4,hex('#fb923c'),1.3);
  }
  if(e.burnT>0)cone(tx,gy+1.4*sc,tz,0.42*sc,0.9,hex('#f97316'));
  if(e.slowT>0)ringDisc(e.x,e.z,0.95*sc,hex('#7dd3fc'),0.22,0.08);
}
function propMesh(pr){
  var gy=groundY(pr.x,pr.z);
  disc(pr.x,pr.z,Math.max(pr.r,0.5)*1.05,shade(hex(ZONES[s.zone].ground[2]),0.55),0.04);
  if(pr.kind==='torch'){
    box(pr.x,gy-0.05,pr.z,0.16,1.65,0.16,hex('#44403c'),0);
    cone(pr.x,gy+1.6,pr.z,0.3+Math.sin(s.t*11+pr.seed)*0.06,0.8,hex('#fb923c'));
    sphere(pr.x,gy+2.05,pr.z,0.2,hex('#fde68a'),1.3);
  }else if(pr.kind==='tree'){
    box(pr.x,gy-0.15,pr.z,0.5,2.55,0.5,hex('#3f2d20'),pr.seed);
    cone(pr.x,gy+1.9,pr.z,(pr.vr||pr.r)+0.35,3.4,hex('#1a2e16'));
    cone(pr.x,gy+3.4,pr.z,(pr.vr||pr.r)*0.72+0.25,2.6,hex('#223d1b'));
  }else if(pr.kind==='pillar'){
    box(pr.x,gy-0.15,pr.z,1.15,4.55,1.15,hex('#57534e'),pr.seed);
    box(pr.x,gy+4.4,pr.z,1.5,0.45,1.5,hex('#78716c'),pr.seed);
    sphere(pr.x,gy+5.15,pr.z,0.3,hex('#f97316'),1.25);
  }else if(pr.kind==='wreck'){
    box(pr.x,gy+0.25,pr.z,3.4,1.1,1.5,hex('#4a3421'),pr.seed);
    box(pr.x-0.8,gy+1.05,pr.z,2.2,0.7,1.25,hex('#5d422a'),pr.seed+0.2);
    box(pr.x+0.5,gy+0.4,pr.z,0.16,4.6,0.16,hex('#3a2a1a'),0.32);
    box(pr.x+1.15,gy+3.35,pr.z,1.5,1.7,0.08,hex('#8a7a5e'),0.32);
  }else if(pr.kind==='tent'){
    cone(pr.x,gy-0.05,pr.z,1.75,2.3,hex('#6a5638'));
    cone(pr.x,gy+0.75,pr.z,1.15,1.55,hex('#7d6845'));
    box(pr.x,gy+1.95,pr.z,0.12,1.0,0.12,hex('#3a2a1a'),0);
    sphere(pr.x,gy+2.55,pr.z,0.17,hex('#f59e0b'),1.2);
  }else if(pr.kind==='crate'){
    box(pr.x,gy-0.05,pr.z,1.25,1.15,1.25,hex('#6a4f2e'),pr.seed);
    box(pr.x+0.55,gy+1.05,pr.z+0.2,0.85,0.8,0.85,hex('#7d5f38'),pr.seed+0.5);
  }else if(pr.kind==='cart'){
    box(pr.x,gy+0.55,pr.z,2.5,0.85,1.45,hex('#5d422a'),pr.seed);
    sphere(pr.x-0.85,gy+0.42,pr.z+0.78,0.45,hex('#33241a'),1);
    sphere(pr.x+0.85,gy+0.42,pr.z+0.78,0.45,hex('#33241a'),1);
    box(pr.x,gy+1.35,pr.z,1.7,0.65,1.1,hex('#8a7a5e'),pr.seed);
  }else if(pr.kind==='statue'){
    box(pr.x,gy-0.1,pr.z,1.35,0.8,1.35,hex('#57534e'),pr.seed);
    box(pr.x,gy+0.65,pr.z,0.78,2.5,0.62,hex('#6e6862'),pr.seed);
    sphere(pr.x,gy+3.45,pr.z,0.42,hex('#7d766e'),1.15);
    box(pr.x+0.62,gy+1.5,pr.z,0.16,2.3,0.16,hex('#44403c'),0.25);
    sphere(pr.x+0.95,gy+3.7,pr.z,0.24,hex(ZONES[s.zone].wet),1.25);
  }else if(pr.kind==='lamp'){
    box(pr.x,gy-0.05,pr.z,0.18,3.1,0.18,hex('#292524'),0);
    box(pr.x,gy+3.0,pr.z,0.62,0.72,0.62,hex('#f59e0b'),0);
    sphere(pr.x,gy+3.38,pr.z,0.3,hex('#fde68a'),1.3);
  }else if(pr.kind==='grave'){
    box(pr.x,gy-0.05,pr.z,0.95,1.55,0.28,hex('#6e6862'),pr.seed*0.06);
    box(pr.x,gy+1.42,pr.z,0.7,0.4,0.3,hex('#7d766e'),pr.seed*0.06);
    disc(pr.x,pr.z+0.9,0.75,shade(hex(ZONES[s.zone].ground[2]),0.7),0.04);
  }else if(pr.kind==='bones'){
    box(pr.x,gy+0.12,pr.z,1.9,0.22,0.3,hex('#d6d3c4'),pr.seed);
    box(pr.x+0.3,gy+0.3,pr.z+0.25,1.3,0.18,0.24,hex('#c9c4b2'),pr.seed+0.7);
    sphere(pr.x-0.95,gy+0.42,pr.z-0.2,0.42,hex('#e2ded0'),0.9);
  }else if(pr.kind==='cactus'){
    box(pr.x,gy-0.05,pr.z,0.55,2.7,0.55,hex('#2d5a2e'),0);
    box(pr.x+0.55,gy+1.25,pr.z,0.38,1.25,0.38,hex('#356b36'),0);
    box(pr.x-0.5,gy+0.85,pr.z,0.34,0.95,0.34,hex('#2d5a2e'),0);
    sphere(pr.x,gy+2.85,pr.z,0.2,hex('#f472b6'),1);
  }else if(pr.kind==='palm'){
    box(pr.x,gy-0.1,pr.z,0.42,3.6,0.42,hex('#5d4630'),0.18);
    for(var fr=0;fr<6;fr++){var fa=fr/6*Math.PI*2+pr.seed;
      cone(pr.x+Math.sin(fa)*1.05,gy+3.45,pr.z+Math.cos(fa)*1.05,0.5,1.9,hex('#2d6a2e'));}
    sphere(pr.x+0.3,gy+3.55,pr.z,0.26,hex('#7a5a34'),1);
  }else if(pr.kind==='crystal'){
    cone(pr.x,gy-0.05,pr.z,0.72,3.1,hex(ZONES[s.zone].wet));
    cone(pr.x+0.62,gy-0.05,pr.z+0.3,0.45,2.0,shade(hex(ZONES[s.zone].wet),0.72));
    cone(pr.x-0.55,gy-0.05,pr.z-0.25,0.38,1.5,shade(hex(ZONES[s.zone].detail),0.9));
    sphere(pr.x,gy+3.25,pr.z,0.22,hex('#f5d0fe'),1.35);
  }else if(pr.kind==='arch'){
    box(pr.x-1.15,gy-0.1,pr.z,0.6,4.3,0.7,hex('#5e5952'),pr.seed);
    box(pr.x+1.15,gy-0.1,pr.z,0.6,3.6,0.7,hex('#57534e'),pr.seed);
    box(pr.x,gy+4.15,pr.z,3.1,0.6,0.8,hex('#6e6862'),pr.seed);
  }else{ /* rock: sphere radius == collider radius, base sunk into soil */
    sphere(pr.x,gy+pr.r*0.42,pr.z,pr.r,hex('#4a443c'),0.72);
    sphere(pr.x+pr.r*0.45,gy+pr.r*0.62,pr.z-pr.r*0.3,pr.r*0.55,
      hex('#554e44'),0.8);
  }
}
function terrainCol(x,z){
  var zone=ZONES[s.zone];
  var n=vnoise(x*0.11+31,z*0.11-17),n2=vnoise(x*0.045-13,z*0.045+7);
  var col=mixCol(hex(zone.ground[0]),hex(zone.ground[1]),n);
  col=mixCol(col,hex(zone.detail),clamp((n2-0.62)*1.5,0,0.45));
  col=mixCol(col,hex(zone.ground[2]),clamp((n2-0.55)*1.8,0,0.75));
  col=mixCol(col,hex(zone.ground[3]),clamp((0.35-n2)*1.4,0,0.6));
  /* worn winding path */
  var pdx=x-pathX57(z);
  var pathW=Math.exp(-(pdx*pdx)/7.5);
  if(Math.abs(z)<BOUND.z+2)col=mixCol(col,hex(zone.accent),pathW*0.85);
  /* organic silhouette: shore/cliff band at the edge, dark beyond */
  var er=zoneEdge57(x,z);
  if(er>0.90)col=mixCol(col,hex(zone.wet),clamp((er-0.90)*4.5,0,0.55));
  if(er>1.0)col=mixCol(col,shade(hex(zone.ground[2]),0.42),clamp((er-1.0)*3.2,0,0.85));
  /* low wet ground: shore pools / mire water / ember cracks */
  var h=groundY(x,z);
  if((s.zone===2||s.zone===8||s.zone===11||s.zone===14||s.zone===17)){if(n2>0.78&&Math.abs(x)>3.5)
    col=mixCol(col,hex(zone.wet),clamp((n2-0.78)*3.2,0,0.8));}
  else if(h<-0.30)col=mixCol(col,hex(zone.wet),clamp((-h-0.30)*1.6,0,0.8));
  /* biome ground identity: mud, sand, cobbles, tiles, veins */
  var biome=zone.biome||'';
  if(biome==='beach'||biome==='island'||biome==='coast'||biome==='reef'){
    if(z>14)col=mixCol(col,hex('#8a7a58'),clamp((z-14)/12,0,0.65));
    if(z>23)col=mixCol(col,hex(zone.wet),clamp((z-23)/5,0,0.8));}
  if(biome==='mud'||biome==='jungle'||biome==='forest'||biome==='hollow'){
    if(n>0.72)col=mixCol(col,hex(zone.wet),clamp((n-0.72)*2.4,0,0.7));
    if(n2<0.3)col=mixCol(col,hex('#2d4a1e'),0.45);}
  if(biome==='desert'||biome==='citadel'){
    var ripple=0.5+0.5*Math.sin(x*1.7+z*0.55+n*3);
    col=shade(col,0.88+ripple*0.2);}
  if(biome==='city'||biome==='basilica'||biome==='crypt'||biome==='causeway'||biome==='ruins'){
    var tile=((Math.floor(x/2)+Math.floor(z/2))%2+2)%2;
    col=shade(col,tile?1.07:0.9);
    if(Math.abs(((x%4)+4)%4)<0.22||Math.abs(((z%4)+4)%4)<0.22)
      col=mixCol(col,hex(zone.ground[2]),0.55);}
  if(biome==='dream'||biome==='mirror'||biome==='nexus'){
    var vein=Math.abs(Math.sin(x*0.55+z*0.8+n*5));
    if(vein>0.93)col=mixCol(col,hex(zone.wet),0.75);}
  /* slope shading */
  var slope=Math.abs(groundY(x+1.2,z)-h)+Math.abs(groundY(x,z+1.2)-h);
  col=shade(col,clamp(1.08-slope*0.55,0.55,1.1));
  /* distance fade into the sky colour (no hard void edge) */
  var d=dist(x,z,P.x,P.z);
  if(d>42)col=mixCol(col,hex(zone.sky),clamp((d-42)/34,0,0.92));
  return col;
}
function buildTerrain(){
  var step=2,x0=-66,x1=66,z0=-54,z1=54;
  for(var z=z0;z<z1;z+=step)for(var x=x0;x<x1;x+=step){
    var a=[x,groundY(x,z),z],b=[x+step,groundY(x+step,z),z];
    var c=[x+step,groundY(x+step,z+step),z+step],d=[x,groundY(x,z+step),z+step];
    quadC(a,b,c,d,terrainCol(x,z),terrainCol(x+step,z),
      terrainCol(x+step,z+step),terrainCol(x,z+step));
  }
  /* path slabs sitting on the flattened path */
  var zone=ZONES[s.zone];
  for(var pz=-BOUND.z+1;pz<BOUND.z;pz+=2.4){
    var off=pathX57(pz)+(hash2(3,pz*3)-0.5)*0.7;
    var pang=Math.atan2(pathX57(pz+1.2)-pathX57(pz-1.2),2.4);
    box(off,groundY(off,pz)-0.03,pz,2.5,0.09,2.2,
      shade(hex(zone.accent),0.72+hash2(pz,8)*0.3),pang+(hash2(pz,4)-0.5)*0.14);
    if(hash2(pz,11)>0.55) /* stepping stones beside the winding path */
      box(off+2.1,groundY(off+2.1,pz+0.8)-0.02,pz+0.8,0.8,0.16,0.7,
        shade(hex(zone.ground[3]),1.15),hash2(pz,12)*3);
  }
  /* boundary cliff ring: continuous wall so the invisible bound reads
     as terrain, stones grounded on the rim */
  var wall=shade(hex(zone.ground[2]),0.62);
  /* cliff ring follows the organic silhouette, not a rectangle:
     coves where the shape pulls in, headlands where it pushes out */
  for(var ci=0;ci<64;ci++){
    var cang=ci/64*6.2832,cr=zoneShape57(s.zone,cang);
    var cx2=Math.sin(cang)*(BOUND.x+2.4)*cr,cz2=Math.cos(cang)*(BOUND.z+2.4)*cr;
    var ch=2.4+hash2(ci,1)*2.4+Math.max(0,cr-0.95)*7;
    box(cx2,groundY(cx2,cz2)-0.5,cz2,3.9,ch,2.7,wall,cang+hash2(ci,5)*0.35);
    if(ci%2===0)cone(cx2*1.09,groundY(cx2*1.09,cz2*1.09)-0.6,cz2*1.09,
      2.2+hash2(ci,7)*1.6,ch+2.2+hash2(ci,8)*3.4,shade(wall,0.8));
    if(ci%5===0)box(cx2*0.94,groundY(cx2*0.94,cz2*0.94)-0.2,cz2*0.94,
      1.5,1.1+hash2(ci,9)*1.3,1.5,shade(wall,1.18),hash2(ci,10)*3);
  }
  /* distant world silhouettes: ruins, towers, dunes, spires by biome */
  for(var bk=0;bk<14;bk++){
    var bang2=bk/14*Math.PI*2+0.22,bdist=52+hash2(bk,9)*16;
    var bx2=Math.sin(bang2)*bdist,bz2=Math.cos(bang2)*bdist*0.82;
    var bh=5+hash2(bk,4)*9,bcol=shade(hex(zone.ground[2]),0.5+hash2(bk,7)*0.25);
    if(zone.biome==='desert'||zone.biome==='dream'||zone.biome==='nexus')
      cone(bx2,groundY(bx2,bz2)-1,bz2,5+hash2(bk,3)*4,bh,bcol);
    else if(zone.biome==='forest'||zone.biome==='jungle'||zone.biome==='hollow'||zone.biome==='mud')
      cone(bx2,groundY(bx2,bz2)-1,bz2,3.4,bh+3,shade(hex(zone.detail),0.42));
    else{box(bx2,groundY(bx2,bz2)-1,bz2,3.6,bh,3.6,bcol,hash2(bk,6));
      box(bx2,groundY(bx2,bz2)+bh-1,bz2,4.3,0.7,4.3,shade(bcol,1.25),hash2(bk,6));}
  }
  /* waterline on shore/island/reef zones */
  if(zone.biome==='beach'||zone.biome==='island'||zone.biome==='coast'||zone.biome==='reef'){
    for(var wx=-BOUND.x;wx<BOUND.x;wx+=4)
      box(wx,groundY(wx,27.5)+0.06,27.5,4.1,0.14,5.5,
        shade(hex(zone.wet),0.85+0.2*Math.sin(s.t*1.6+wx*0.4)),0);
  }
  /* deterministic ground scatter: pebbles / tufts / cracks / puddles.
     Flat or tiny and non-colliding, kept off the path and props. */
  for(var gz=-BOUND.z+1;gz<BOUND.z;gz+=3)for(var gx=-BOUND.x+1;gx<BOUND.x;gx+=3){
    var hx=gx+(hash2(gx,gz)-0.5)*2.2,hz=gz+(hash2(gz,gx)-0.5)*2.2;
    if(Math.abs(hx-pathX57(hz))<3.4||dist(hx,hz,P.x,P.z)>42)continue;
    if(dist(hx,hz,0,22)<4||dist(hx,hz,0,-24)<4.5)continue;
    var blocked=false;
    for(var q=0;q<props.length;q++)
      if(dist(hx,hz,props[q].x,props[q].z)<props[q].r+0.7){blocked=true;break;}
    if(blocked)continue;
    var roll=hash2(gx*3+1,gz*3+2),gy=groundY(hx,hz);
    if(roll<0.34){ /* pebble cluster */
      box(hx,gy-0.04,hz,0.42,0.24,0.36,shade(hex(zone.ground[3]),1.25),roll*9);
      box(hx+0.34,gy-0.04,hz+0.2,0.26,0.17,0.24,shade(hex(zone.ground[3]),1.05),roll*5);
    }else if(roll<0.72){ /* tuft / shard */
      cone(hx,gy-0.03,hz,0.34,0.72,hex(zone.detail));
      cone(hx+0.3,gy-0.03,hz+0.16,0.22,0.5,shade(hex(zone.detail),0.8));
    }else if(roll<0.9){ /* crack */
      box(hx,gy+0.015,hz,1.5,0.035,0.16,
        isBossZone(s.zone)?hex('#ea580c'):shade(hex(zone.ground[2]),0.45),roll*12);
    }else if(gy<-0.12||isBossZone(s.zone)){ /* rare puddle / ash patch, low ground */
      disc(hx,hz,0.55+roll*0.3,shade(hex(zone.wet),isBossZone(s.zone)?0.4:0.62),0.035);
    }else{
      box(hx,gy-0.04,hz,0.5,0.2,0.42,shade(hex(zone.ground[3]),1.15),roll*7);
    }
  }
}
function buildScene(){
  verts=[];
  var zone=ZONES[s.zone];
  buildTerrain();
  props.forEach(function(pr){
    if(dist(pr.x,pr.z,P.x,P.z)<38)propMesh(pr);});
  /* portal */
  if(s.zone<17||s.egTier){
    var pc=portal.open?hex('#38bdf8'):hex('#475569');
    var pgy=groundY(portal.x,portal.z);
    disc(portal.x,portal.z,2.4,shade(hex(zone.ground[2]),0.55),0.04);
    box(portal.x-1.9,pgy-0.15,portal.z,0.55,4.75,0.55,hex('#44403c'),0);
    box(portal.x+1.9,pgy-0.15,portal.z,0.55,4.75,0.55,hex('#44403c'),0);
    box(portal.x,pgy+4.6,portal.z,4.4,0.55,0.6,hex('#57534e'),0);
    if(portal.open){
      sphere(portal.x,pgy+2.3+Math.sin(s.t*2.6)*0.25,portal.z,1.15,pc,1.65);
      cone(portal.x,pgy+0.2,portal.z,1.5,4.2,shade(pc,0.65));
    }else sphere(portal.x,pgy+2.3,portal.z,0.5,pc,1.4);
  }
  /* telegraphs: filled disc darkens, ring closes in */
  telegraphs.forEach(function(tg){
    var frac=1-tg.t/tg.max;
    var col=hex(tg.col);
    if(tg.kind==='cone'){
      var n=14;for(var i=0;i<n;i++){
        var a1=tg.ang-0.62+1.24*i/n,a2=tg.ang-0.62+1.24*(i+1)/n;
        var ex1=tg.x+Math.sin(a1)*tg.r,ez1=tg.z+Math.cos(a1)*tg.r;
        var ex2=tg.x+Math.sin(a2)*tg.r,ez2=tg.z+Math.cos(a2)*tg.r;
        tri([tg.x,groundY(tg.x,tg.z)+0.09,tg.z],
            [ex1,groundY(ex1,ez1)+0.09,ez1],
            [ex2,groundY(ex2,ez2)+0.09,ez2],
            shade(col,0.32+frac*0.4));}
    }else if(tg.kind==='line'){
      var a=Math.atan2(tg.x2-tg.x,tg.z2-tg.z);
      var L=dist(tg.x,tg.z,tg.x2,tg.z2),segs=Math.max(2,Math.ceil(L/2));
      var pxn=Math.cos(a),pzn=-Math.sin(a);
      for(var sg=0;sg<segs;sg++){
        var t0=sg/segs,t1=(sg+1)/segs;
        var cx0=tg.x+(tg.x2-tg.x)*t0,cz0=tg.z+(tg.z2-tg.z)*t0;
        var cx1=tg.x+(tg.x2-tg.x)*t1,cz1=tg.z+(tg.z2-tg.z)*t1;
        var qpts=[[cx0-pxn*tg.r,cz0-pzn*tg.r],[cx0+pxn*tg.r,cz0+pzn*tg.r],
                  [cx1+pxn*tg.r,cz1+pzn*tg.r],[cx1-pxn*tg.r,cz1-pzn*tg.r]];
        quad(qpts.map(function(q){return[q[0],groundY(q[0],q[1])+0.09,q[1]]})[0],
             qpts.map(function(q){return[q[0],groundY(q[0],q[1])+0.09,q[1]]})[1],
             qpts.map(function(q){return[q[0],groundY(q[0],q[1])+0.09,q[1]]})[2],
             qpts.map(function(q){return[q[0],groundY(q[0],q[1])+0.09,q[1]]})[3],
             shade(col,0.35+frac*0.45));
      }
    }else{
      var flash=tg.unblockable?(0.55+0.45*Math.sin(s.t*18)):1;
      disc(tg.x,tg.z,tg.r,shade(col,tg.friendly?0.3:
        (0.3+frac*0.38)*(tg.unblockable?1.5*flash:1)));
      ringDisc(tg.x,tg.z,tg.r,tg.unblockable?
        shade(hex('#ff2222'),0.7+0.6*flash):col,tg.unblockable?0.5:0.3,0.1);
      ringDisc(tg.x,tg.z,Math.max(0.2,tg.r*frac),shade(col,1.25),0.22,0.12);
    }
  });
  /* loot beams */
  loot.forEach(function(l){
    var c=l.kind==='gold'?'#facc15':l.kind==='uncut'?'#e879f9':
      l.kind==='orb'?'#f5d78e':(l.kind==='gem'?'#38bdf8':RAR[l.item.rar].c);
    var lgy=groundY(l.x,l.z);
    disc(l.x,l.z,0.5,shade(hex(ZONES[s.zone].ground[2]),0.55),0.05);
    var bob=lgy+0.55+Math.sin(s.t*4+l.x)*0.14;
    sphere(l.x,bob,l.z,l.kind==='item'?0.42:0.32,hex(c),1);
    if(l.kind==='item'&&l.item.rar>=1)
      box(l.x,lgy,l.z,0.22,5.2,0.22,shade(hex(c),0.8),s.t);
    if(l.kind==='gem'||l.kind==='uncut'||l.kind==='orb')
      cone(l.x,lgy+0.85,l.z,0.3,0.75,hex(c));
  });
  projs.forEach(function(pr){var py=groundY(pr.x,pr.z)+1.25;
    sphere(pr.x,py,pr.z,0.3,hex(pr.col),1);
    sphere(pr.x-pr.vx*0.03,py,pr.z-pr.vz*0.03,0.2,shade(hex(pr.col),0.6),1);});
  eprojs.forEach(function(pr){
    sphere(pr.x,groundY(pr.x,pr.z)+1.25,pr.z,0.34,hex(pr.col),1);});
  fx.forEach(function(f){
    if(f.ring)ringDisc(f.x,f.z,f.r*(1.15-f.t),hex(f.col),0.4,0.14);
    else sphere(f.x,groundY(f.x,f.z)+f.y,f.z,f.r,hex(f.col),1);});
  enemies.forEach(function(e){if(!e.dead)enemyMesh(e)});
  heroMesh();
  gfxScene56();
}
function matMVP(){
  var cam=camBasis();lastCam=cam;GFX.cam=[cam.x,cam.y,cam.z];
  var camX=cam.x,camY=cam.y,camZ=cam.z;
  var fx=cam.fx,fy=cam.fy,fz=cam.fz,rx=cam.rx,rz=cam.rz;
  var ux=cam.ux,uy=cam.uy,uz=cam.uz;
  var zx=-fx,zy=-fy,zz=-fz;
  var xx=rx,xy=0,xz=rz;
  var yx=ux,yy=uy,yz=uz;
  var f=1/Math.tan(0.58),asp=W/H,near=0.1,far=240;
  var Pm=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1,
    0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camX+xy*camY+xz*camZ),-(yx*camX+yy*camY+yz*camZ),
    -(zx*camX+zy*camY+zz*camZ),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++)
    M[c*4+r]=Pm[r]*V[c*4]+Pm[4+r]*V[c*4+1]+Pm[8+r]*V[c*4+2]+Pm[12+r]*V[c*4+3];
  lastMVP=M;return M;
}
function project(x,y,z){
  if(!lastMVP)return null;var m=lastMVP;
  var cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],
      cw=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(cw<=0.1)return null;
  return{x:(cx/cw*0.5+0.5)*W,y:(0.5-cy/cw*0.5)*H};
}
/* keep the WebGL canvas exactly under the HUD canvas at any window /
   fullscreen size (the wrap is larger than the centred game canvas) */
function syncGLCanvas(){
  if(!glCv||!cv.getBoundingClientRect||!cv.parentNode)return;
  var r=cv.getBoundingClientRect(),pr=cv.parentNode.getBoundingClientRect();
  if(r.width<10||r.height<10)return;
  glCv.style.left=(r.left-pr.left)+'px';
  glCv.style.top=(r.top-pr.top)+'px';
  glCv.style.width=r.width+'px';
  glCv.style.height=r.height+'px';
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();
  gfxRefresh56();
  buildScene();
  gfxResize56();
  var sky=hex(ZONES[s.zone].sky);
  gl.clearColor(sky[0],sky[1],sky[2],1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.p);gl.enableVertexAttribArray(loc.c);
  gl.enableVertexAttribArray(loc.n);gl.enableVertexAttribArray(loc.mt);
  gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,48,0);
  gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,48,12);
  gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,48,24);
  gl.vertexAttribPointer(loc.mt,3,gl.FLOAT,false,48,36);
  gl.uniformMatrix4fv(loc.m,false,matMVP());gfxUniforms56();
  gl.drawArrays(gl.TRIANGLES,0,verts.length/12);
  gl.deleteBuffer(buf);
  return true;
}

/* ================= HUD & panels (2D overlay) ================= */
function rr(x,y,w,h,r){ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
function panelBox(x,y,w,h){
  ctx.fillStyle='rgba(12,9,8,.93)';rr(x,y,w,h,16);
  ctx.strokeStyle='rgba(217,164,65,.75)';ctx.lineWidth=2;
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,16);else ctx.rect(x,y,w,h);
  ctx.stroke();}
function txt(t,x,y,font,col,align){
  ctx.font=font;ctx.fillStyle=col;ctx.textAlign=align||'left';
  ctx.fillText(t,x,y);ctx.textAlign='left';}
function orb(cx,cy,r,frac,col,label,sub){
  ctx.beginPath();ctx.arc(cx,cy,r,0,6.29);
  ctx.fillStyle='rgba(20,14,12,.92)';ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r-3,0,6.29);ctx.clip();
  var fh=(r*2-6)*clamp(frac,0,1);
  ctx.fillStyle=col;ctx.fillRect(cx-r,cy+r-3-fh,r*2,fh);
  ctx.fillStyle='rgba(255,255,255,.22)';
  ctx.beginPath();ctx.ellipse(cx-r*0.35,cy-r*0.45,r*0.42,r*0.22,-0.6,0,6.29);
  ctx.fill();ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,r,0,6.29);
  ctx.strokeStyle='#d9a441';ctx.lineWidth=3;ctx.stroke();
  txt(label,cx,cy+2,'900 17px Arial','#fff','center');
  txt(sub,cx,cy+19,'700 11px Arial','rgba(255,255,255,.85)','center');
}
function cdSweep(x,y,w,frac){
  if(frac<=0)return;
  ctx.save();ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,w,10);else ctx.rect(x,y,w,w);
  ctx.clip();
  ctx.fillStyle='rgba(0,0,0,.66)';ctx.beginPath();
  ctx.moveTo(x+w/2,y+w/2);
  ctx.arc(x+w/2,y+w/2,w*0.75,-Math.PI/2,-Math.PI/2+frac*Math.PI*2);
  ctx.closePath();ctx.fill();ctx.restore();
}
function drawSkillBar(){
  var y=H-88,sz=54;
  /* flasks 1/2 left of skills, then auto charms */
  [['1','Life',P.flaskLife,'#dc2626'],['2','Mana',P.flaskMana,'#2563eb']]
  .forEach(function(f,i){
    var x=196+i*56;
    ctx.fillStyle='rgba(12,9,8,.9)';rr(x,y,50,sz,12);
    ctx.strokeStyle=f[3];ctx.lineWidth=2;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,50,sz,12);else ctx.rect(x,y,50,sz);
    ctx.stroke();
    ctx.beginPath();ctx.arc(x+25,y+22,14,0,6.29);
    ctx.fillStyle=f[2]>0?f[3]:'rgba(255,255,255,.16)';ctx.fill();
    txt(f[0],x+25,y+28,'900 15px Arial','#fff','center');
    txt(f[1]+' x'+f[2],x+25,y+48,'700 10px Arial','#e7e5e4','center');
  });
  P.charms.forEach(function(c,i){
    var x=312+i*44;
    ctx.fillStyle='rgba(12,9,8,.9)';rr(x,y+8,38,42,10);
    ctx.strokeStyle=c.charges>0?c.col:'rgba(255,255,255,.25)';
    ctx.lineWidth=1.8;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y+8,38,42,10);else ctx.rect(x,y+8,38,42);
    ctx.stroke();
    txt(i===0?'🔥':'🪨',x+19,y+30,'15px Arial','#fff','center');
    txt('x'+c.charges,x+19,y+45,'800 10px Arial','#e7e5e4','center');
    if(c.cd>0)cdSweep(x,y+8,38,clamp(c.cd/6,0,1));
  });
  txt('charms auto',344,y+62,'700 9px Arial','rgba(255,255,255,.55)','center');
  /* LMB basic, Q/E/R/F gems, RMB heavy */
  var slots=[{key:'LMB',n:'Attack',col:CLASSES[s.classIdx].col,cd:P.atkCd,max:0.34}];
  for(var i=0;i<4;i++){var gem=P.gems[i];
    slots.push({key:'QERF'[i],n:gem?gem.skill.n:'—',
      col:gem?gem.skill.col:'#666',cd:P.cds[i],
      max:gem?effSkill(i).cd:1,gem:gem,gi:i});}
  slots.push({key:'RMB',n:'Heavy',col:'#f5d78e',cd:P.heavyCd,max:2.5});
  slots.forEach(function(sl,i){
    var x=404+i*60;
    ctx.fillStyle='rgba(12,9,8,.9)';rr(x,y,sz,sz,11);
    ctx.strokeStyle=sl.col;ctx.lineWidth=2;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,sz,sz,11);else ctx.rect(x,y,sz,sz);
    ctx.stroke();
    ctx.beginPath();ctx.arc(x+27,y+21,14,0,6.29);
    ctx.fillStyle=sl.col;ctx.fill();
    txt(sl.key,x+27,y+26,'900 11px Arial','#14100c','center');
    var nm=sl.n.length>10?sl.n.split(' ')[0]:sl.n;
    txt(nm,x+27,y+48,'700 9px Arial','#e7e5e4','center');
    if(sl.gem)for(var j=0;j<sl.gem.supports.length;j++){
      ctx.beginPath();ctx.arc(x+9+j*9,y+7,3.2,0,6.29);
      ctx.fillStyle=sl.gem.supports[j]?
        supportById(sl.gem.supports[j].sid).col:'rgba(255,255,255,.22)';
      ctx.fill();}
    if(sl.cd>0){cdSweep(x,y,sz,clamp(sl.cd/Math.max(0.1,sl.max),0,1));
      txt(sl.cd.toFixed(1),x+27,y+30,'900 14px Arial','#fff','center');}
    if(sl.gi!=null&&P.castT>0&&P.castSkill&&P.castSkill.gi===sl.gi){
      ctx.fillStyle='#fde68a';ctx.fillRect(x,y-7,sz*clamp(1-P.castT,0,1),4);}
  });
}
function drawLifeOrb(){
  var st=P.stats,cx=66,cy=H-72,r=56;
  orb(cx,cy,r,P.hp/st.maxHp,P.hp<st.maxHp*0.3?'#ef4444':'#b91c1c',
    Math.ceil(P.hp)+'','/ '+st.maxHp+' LIFE');
  /* energy shield: pale arc over the top of the life orb */
  if(st.maxEs>0){ctx.beginPath();
    ctx.arc(cx,cy,r-6,-Math.PI*0.92,
      -Math.PI*0.92+Math.PI*0.84*clamp(P.es/st.maxEs,0,1));
    ctx.strokeStyle='#bae6fd';ctx.lineWidth=6;ctx.stroke();
    txt('ES '+Math.ceil(P.es)+'/'+st.maxEs,cx,cy-r-8,
      '800 11px Arial','#bae6fd','center');}
}
function drawManaOrb(){
  var st=P.stats,cx=W-66,cy=H-72,r=56;
  orb(cx,cy,r,P.mana/st.maxMana,'#1d4ed8',
    Math.ceil(P.mana)+'','/ '+st.maxMana+' MANA');
  /* spirit: reserved segment grey, free segment gold, over orb top */
  var res=reservedSpirit(),free=st.maxSpirit-res;
  ctx.beginPath();ctx.arc(cx,cy,r-6,-Math.PI*0.92,-Math.PI*0.08);
  ctx.strokeStyle='rgba(120,113,108,.85)';ctx.lineWidth=6;ctx.stroke();
  if(st.maxSpirit>0){ctx.beginPath();
    ctx.arc(cx,cy,r-6,-Math.PI*0.92,
      -Math.PI*0.92+Math.PI*0.84*clamp(free/st.maxSpirit,0,1));
    ctx.strokeStyle='#f5d78e';ctx.lineWidth=6;ctx.stroke();}
  txt('✦ '+free+' free'+(res?' · '+res+' res':'')+' / '+st.maxSpirit,
    W-12,cy-r-8,'800 11px Arial',free>0?'#f5d78e':'#a8a29e','right');
}
function drawBuffs(){
  var buffs=[];
  AURAS.forEach(function(au){if(P.auras[au.id])
    buffs.push({icon:'✦',n:au.n,col:au.col,t:null});});
  if(P.roarT>0)buffs.push({icon:'🦁',n:'War Roar',col:'#fde68a',t:P.roarT});
  if(P.orbitT>0)buffs.push({icon:'🗡',n:'Orbit Blades',col:P.orbitCol||'#a78bfa',t:P.orbitT});
  if(P.shellT>0)buffs.push({icon:'🪨',n:'Stone Shell',col:'#a8a29e',t:P.shellT});
  if(P.sprint)buffs.push({icon:'💨',n:'Sprinting',col:'#e7e5e4',t:null});
  if(P.es>=P.stats.maxEs&&P.stats.maxEs>0)
    buffs.push({icon:'🛡',n:'ES full',col:'#bae6fd',t:null});
  buffs.slice(0,8).forEach(function(b,i){
    var x=14+i*42,y=52;
    ctx.fillStyle='rgba(12,9,8,.85)';rr(x,y,36,36,9);
    ctx.strokeStyle=b.col;ctx.lineWidth=1.8;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,36,36,9);else ctx.rect(x,y,36,36);
    ctx.stroke();
    txt(b.icon,x+18,y+20,'15px Arial','#fff','center');
    if(b.t!=null)txt(b.t.toFixed(0),x+18,y+33,'800 9px Arial','#fff','center');
  });
  var debuffs=[];
  if(P.chillT>0)debuffs.push({icon:'❄',n:'Chilled',t:P.chillT});
  if(P.burnT>0)debuffs.push({icon:'🔥',n:'Burning',t:P.burnT});
  if(P.hp<P.stats.maxHp*0.3)debuffs.push({icon:'♥',n:'Low life',t:null});
  debuffs.forEach(function(b,i){
    var x=14+i*42,y=94;
    ctx.fillStyle='rgba(60,10,10,.88)';rr(x,y,36,36,9);
    ctx.strokeStyle='#ef4444';ctx.lineWidth=2;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,y,36,36,9);else ctx.rect(x,y,36,36);
    ctx.stroke();
    txt(b.icon,x+18,y+20,'15px Arial','#fff','center');
    if(b.t!=null)txt(b.t.toFixed(0),x+18,y+33,'800 9px Arial','#fecaca','center');
  });
}
function drawOverlayMap(){
  var w=560,h=430,x=(W-w)/2,y=74;
  ctx.fillStyle='rgba(10,12,16,.72)';rr(x,y,w,h,18);
  ctx.strokeStyle='rgba(245,215,142,.55)';ctx.lineWidth=2;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,18);else ctx.rect(x,y,w,h);
  ctx.stroke();
  txt(ZONES[s.zone].n.toUpperCase(),x+w/2,y+30,'900 20px Georgia,serif','#f5d78e','center');
  txt('Tab overlay map — release Tab to close · M/U world map',
    x+w/2,y+52,'700 12px Arial','#d6d3d1','center');
  function mp(wx,wz){return{x:x+40+(wx+BOUND.x)/(BOUND.x*2)*(w-80),
    y:y+66+(wz+BOUND.z)/(BOUND.z*2)*(h-104)};}
  /* organic landmass silhouette with terrain shading + winding path */
  var bcx=x+w/2,bcy=y+66+(h-104)/2,brx=(w-110)/2,bry=(h-130)/2;
  blobPath57(bcx,bcy,brx,bry,s.zone);
  var lg=ctx.createRadialGradient(bcx-bry*0.4,bcy-bry*0.5,20,bcx,bcy,brx);
  lg.addColorStop(0,ZONES[s.zone].ground[3]);
  lg.addColorStop(0.65,ZONES[s.zone].ground[0]);
  lg.addColorStop(1,ZONES[s.zone].ground[2]);
  ctx.fillStyle=lg;ctx.fill();
  ctx.strokeStyle='rgba(245,215,142,.75)';ctx.lineWidth=2.2;ctx.stroke();
  ctx.save();blobPath57(bcx,bcy,brx,bry,s.zone);ctx.clip();
  for(var ti=0;ti<26;ti++){ /* terrain silhouette blotches */
    var tx2=bcx+(hash2(ti,21)-0.5)*brx*1.8,ty2=bcy+(hash2(ti,22)-0.5)*bry*1.8;
    ctx.fillStyle=ti%3?'rgba(0,0,0,.16)':'rgba(255,255,255,.05)';
    ctx.beginPath();ctx.ellipse(tx2,ty2,16+hash2(ti,23)*44,9+hash2(ti,24)*22,
      hash2(ti,25)*3,0,6.29);ctx.fill();}
  ctx.strokeStyle=ZONES[s.zone].accent;ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();
  for(var wz=-BOUND.z;wz<=BOUND.z;wz+=2){var wp=mp(pathX57(wz),wz);
    if(wz===-BOUND.z)ctx.moveTo(wp.x,wp.y);else ctx.lineTo(wp.x,wp.y);}
  ctx.stroke();
  ctx.strokeStyle='rgba(245,215,142,.5)';ctx.lineWidth=1.6;
  ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);
  props.forEach(function(pr){var q=mp(pr.x,pr.z);
    ctx.fillStyle='rgba(214,211,209,.35)';
    ctx.fillRect(q.x-2,q.y-2,4,4);});
  var pp=mp(portal.x,portal.z);
  txt('◎',pp.x,pp.y+6,'900 18px Arial',portal.open?'#38bdf8':'#64748b','center');
  txt('Portal',pp.x,pp.y+22,'700 10px Arial','#d6d3d1','center');
  if(!s.egTier){var np=mp(s.npc.x,s.npc.z);
    txt('💬',np.x,np.y+5,'14px Arial','#f5d78e','center');}
  loot.forEach(function(l){var q=mp(l.x,l.z);
    ctx.fillStyle=l.kind==='item'?RAR[l.item.rar].c:'#facc15';
    ctx.beginPath();ctx.arc(q.x,q.y,3.4,0,6.29);ctx.fill();});
  enemies.forEach(function(e){if(e.dead)return;var q=mp(e.x,e.z);
    ctx.fillStyle=e.boss?'#fb923c':'#ef4444';ctx.beginPath();
    ctx.arc(q.x,q.y,e.boss?6:3.4,0,6.29);ctx.fill();});
  ctx.restore();
  var me=mp(P.x,P.z);
  ctx.save();ctx.translate(me.x,me.y);ctx.rotate(Math.atan2(Math.sin(P.face),-Math.cos(P.face)));
  ctx.fillStyle='#fff';ctx.beginPath();
  ctx.moveTo(0,-9);ctx.lineTo(6,7);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();
  ctx.restore();
  txt('▲ N',x+w-52,y+30,'900 13px Arial','#fff','center');
  txt('you=white arrow · red=BOTs · gold=loot/NPC · ◎=portal',
    x+w/2,y+h-14,'700 11px Arial','#a8a29e','center');
}
function drawEngrave(){
  ctx.fillStyle='rgba(7,6,10,.92)';ctx.fillRect(0,0,W,H);
  var e=s.engrave;if(!e)return;
  txt('✦ ENGRAVE UNCUT '+e.kind.toUpperCase()+' GEM ✦',W/2,110,
    '900 30px Georgia,serif','#f5d78e','center');
  txt('Level '+e.level+' — choose what it becomes (click or 1/2/3). '+
    s.uncut.length+' uncut gem(s) held.',
    W/2,142,'700 15px Arial','#d6d3d1','center');
  txt('Skill choices replace the selected skill row: '+
    P.gems[s.selGem].skill.n+' (change selection in G first)',
    W/2,168,'italic 700 13px Arial','#a8a29e','center');
  e.opts.forEach(function(o,i){
    var r=engraveCard(i),hov=inRect(mouse.x,mouse.y,r);
    ctx.fillStyle=hov?'rgba(52,38,20,.97)':'rgba(20,16,14,.95)';
    rr(r.x,r.y,r.w,r.h,16);
    ctx.strokeStyle=hov?'#f5d78e':o.col;ctx.lineWidth=hov?3:2;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,16);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    ctx.beginPath();ctx.arc(r.x+r.w/2,r.y+52,26,0,6.29);
    ctx.fillStyle=o.col;ctx.fill();
    txt('✦',r.x+r.w/2,r.y+61,'900 24px Arial','#14100c','center');
    txt((i+1)+' · '+o.label,r.x+r.w/2,r.y+108,'900 17px Arial','#fff','center');
    var words=o.desc.split(' '),line='',ly=r.y+134;
    ctx.font='700 12px Arial';
    words.forEach(function(wd){
      if(ctx.measureText(line+wd).width>r.w-28){
        txt(line,r.x+r.w/2,ly,'700 12px Arial','#d6d3d1','center');
        ly+=17;line='';}
      line+=wd+' ';});
    txt(line,r.x+r.w/2,ly,'700 12px Arial','#d6d3d1','center');
  });
}
function drawPause(){
  ctx.fillStyle='rgba(7,6,10,.78)';ctx.fillRect(0,0,W,H);
  panelBox(300,120,360,400);
  txt('⏸ PAUSED',W/2,176,'900 34px Georgia,serif','#f5d78e','center');
  txt('The realm holds its breath.',W/2,204,
    'italic 700 14px Georgia,serif','#d6d3d1','center');
  [['▶ Resume (Esc)',250],['👤 Character (C)',308],['🗺 World map (M/U)',366]]
  .forEach(function(b){
    var r={x:380,y:b[1],w:200,h:46},hov=inRect(mouse.x,mouse.y,r);
    ctx.fillStyle=hov?'rgba(92,58,18,.97)':'rgba(34,28,24,.95)';
    rr(r.x,r.y,r.w,r.h,12);
    ctx.strokeStyle=hov?'#f5d78e':'rgba(245,215,142,.4)';ctx.lineWidth=2;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,12);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt(b[0],W/2,b[1]+29,'900 16px Arial','#fff','center');
  });
  txt('WASD move · mouse aim · LMB attack · RMB heavy',W/2,448,
    '700 12px Arial','#a8a29e','center');
  txt('Space roll (hold = sprint) · Q/E/R/F skills · 1/2 flasks',W/2,468,
    '700 12px Arial','#a8a29e','center');
  txt('Tab overlay map · Z loot labels · Alt highlight · T talk',W/2,488,
    '700 12px Arial','#a8a29e','center');
}
function drawClassScreen(){
  ctx.fillStyle='rgba(8,6,5,.55)';ctx.fillRect(0,0,W,H);
  txt('EXILE REALMS',W/2,64,'900 52px Georgia,serif','#f5d78e','center');
  txt('Six exiles. One burning shore. Choose who washes up.',
    W/2,94,'italic 700 17px Georgia,serif','#d6d3d1','center');
  var hov=CLASSES[s.hoverClass];
  txt(hov.n+' · '+hov.attr,W/2,138,'900 26px Arial',hov.col,'center');
  txt(hov.desc,W/2,164,'700 15px Arial','#e7e5e4','center');
  txt('Life '+hov.hp+' · Mana '+hov.mana+' · Spirit '+hov.spirit+
    ' · Armour '+hov.armor+' · Skills: '+
    hov.skills.map(function(sk){return sk.n}).join(' / '),
    W/2,188,'700 13px Arial','#a8a29e','center');
  for(var i=0;i<6;i++){var r=classCard(i),cl=CLASSES[i];
    var sel=i===s.hoverClass;
    ctx.fillStyle=sel?'rgba(46,32,18,.96)':'rgba(16,12,10,.9)';
    rr(r.x,r.y,r.w,r.h,14);
    ctx.strokeStyle=sel?'#f5d78e':cl.col;ctx.lineWidth=sel?3:2;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,14);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    ctx.beginPath();ctx.arc(r.x+34,r.y+36,21,0,6.29);
    ctx.fillStyle=cl.col;ctx.fill();
    txt(cl.n[0],r.x+34,r.y+44,'900 22px Arial','#14100c','center');
    txt((i+1)+' · '+cl.n,r.x+66,r.y+32,'900 20px Arial','#fff');
    txt(cl.attr,r.x+66,r.y+54,'800 13px Arial',cl.col);
    txt('♥ '+cl.hp+'  ◆ '+cl.mana+'  ✦ '+cl.spirit+' spirit',
      r.x+16,r.y+84,'700 14px Arial','#d6d3d1');
    txt(cl.asc.map(function(a){return a.n}).join(' or '),
      r.x+16,r.y+108,'italic 700 13px Arial','#a8a29e');
  }
  txt('Click a class (or press 1-6) · preview stands on the shore behind',
    W/2,H-14,'700 13px Arial','rgba(255,255,255,.75)','center');
}
function drawAscScreen(){
  ctx.fillStyle='rgba(8,6,5,.6)';ctx.fillRect(0,0,W,H);
  var cl=CLASSES[s.classIdx];
  txt(cl.n.toUpperCase(),W/2,80,'900 44px Georgia,serif',cl.col,'center');
  txt('Choose your ascendancy — this path is permanent for the run.',
    W/2,114,'italic 700 17px Georgia,serif','#d6d3d1','center');
  txt('Skills: '+cl.skills.map(function(sk,i){
      return 'QERF'[i]+' '+sk.n;}).join('   '),
    W/2,150,'800 15px Arial','#e7e5e4','center');
  txt('You begin with 6 passive points and 6 support gems. '+
    'Level up for more points; uncut gems drop from BOTs.',
    W/2,178,'700 14px Arial','#a8a29e','center');
  for(var i=0;i<2;i++){var r=ascCard(i),asc=cl.asc[i];
    var hov=inRect(mouse.x,mouse.y,r);
    ctx.fillStyle=hov?'rgba(46,32,18,.97)':'rgba(16,12,10,.92)';
    rr(r.x,r.y,r.w,r.h,16);
    ctx.strokeStyle=hov?'#f5d78e':cl.col;ctx.lineWidth=hov?3:2;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,16);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt((i+1)+' · '+asc.n,r.x+r.w/2,r.y+52,'900 27px Arial','#fff','center');
    txt(asc.desc,r.x+r.w/2,r.y+90,'700 16px Arial','#f5d78e','center');
    txt('Click or press '+(i+1),r.x+r.w/2,r.y+122,
      '700 13px Arial','rgba(255,255,255,.7)','center');
  }
}
function drawTree(){
  ctx.fillStyle='rgba(7,6,10,.96)';ctx.fillRect(0,0,W,H);
  txt('PASSIVE TREE',26,46,'900 30px Georgia,serif','#f5d78e');
  txt(NODES.length+' nodes · '+P.points+' points unspent · level '+P.level,
    26,70,'800 15px Arial','#d6d3d1');
  txt('Gold '+P.gold,26,92,'800 14px Arial','#fde68a');
  ctx.fillStyle='rgba(60,40,16,.95)';rr(24,104,150,36,10);
  txt('Refund all · 40g',99,128,'800 14px Arial','#f5d78e','center');
  var matchCount=s.treeSearch?NODES.filter(function(nd){
    return (nd.n+' '+nd.desc).toLowerCase()
      .indexOf(s.treeSearch.toLowerCase())>=0;}).length:0;
  ctx.fillStyle=s.treeSearchFocus?'rgba(52,38,20,.97)':'rgba(24,20,18,.95)';
  rr(24,150,210,34,10);
  ctx.strokeStyle=s.treeSearchFocus?'#f5d78e':'rgba(245,215,142,.4)';
  ctx.lineWidth=1.8;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(24,150,210,34,10);else ctx.rect(24,150,210,34);
  ctx.stroke();
  txt('🔍 '+(s.treeSearch||'search nodes…')+
    (s.treeSearchFocus?'▌':'')+(s.treeSearch?' ('+matchCount+')':''),
    36,172,'800 13px Arial',s.treeSearch?'#fff':'#a8a29e');
  ctx.fillStyle='rgba(40,34,28,.95)';rr(24,196,150,34,10);
  txt('Reset view',99,218,'800 13px Arial','#e7e5e4','center');
  txt('Zoom '+Math.round(s.treeZoom/0.46*100)+'%',99,248,
    '700 12px Arial','#a8a29e','center');
  ctx.fillStyle='rgba(40,34,28,.95)';
  rr(748,14,36,36,10);rr(788,14,36,36,10);rr(CLOSE_BTN.x,CLOSE_BTN.y,72,36,10);
  txt('-',766,39,'900 20px Arial','#fff','center');
  txt('+',806,39,'900 20px Arial','#fff','center');
  txt('Close P',908,38,'800 14px Arial','#fff','center');
  /* edges */
  EDGES.forEach(function(ed){
    var a=treeNodeScreen(NODES[ed[0]]),b=treeNodeScreen(NODES[ed[1]]);
    var lit=P.alloc[ed[0]]&&P.alloc[ed[1]];
    var reach=(P.alloc[ed[0]]||P.alloc[ed[1]]);
    ctx.strokeStyle=lit?'rgba(245,215,142,.95)':
      (reach?'rgba(217,164,65,.45)':'rgba(120,113,108,.34)');
    ctx.lineWidth=lit?3:1.6;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  });
  var hover=null;
  NODES.forEach(function(nd){
    var p=treeNodeScreen(nd);
    if(p.x<-30||p.x>W+30||p.y<-30||p.y>H+30)return;
    var r=nd.kind==='keystone'?15:(nd.kind==='notable'?12:
      (nd.kind==='start'||nd.kind==='hub'?11:7));
    var alloc=!!P.alloc[nd.id],avail=canAllocate(nd.id);
    if(avail){ctx.beginPath();ctx.arc(p.x,p.y,r+5+Math.sin(s.t*5)*1.5,0,6.29);
      ctx.strokeStyle='rgba(245,215,142,.8)';ctx.lineWidth=2;ctx.stroke();}
    if(s.treeSearch&&(nd.n+' '+nd.desc).toLowerCase()
        .indexOf(s.treeSearch.toLowerCase())>=0){
      ctx.beginPath();ctx.arc(p.x,p.y,r+9+Math.sin(s.t*7)*2,0,6.29);
      ctx.strokeStyle='#38bdf8';ctx.lineWidth=2.6;ctx.stroke();}
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.29);
    ctx.fillStyle=alloc?nd.col:'rgba(28,24,22,.95)';ctx.fill();
    ctx.strokeStyle=alloc?'#fff3d6':nd.col;ctx.lineWidth=alloc?2.4:1.6;ctx.stroke();
    if(nd.kind==='keystone')txt('★',p.x,p.y+5,'900 14px Arial',
      alloc?'#14100c':nd.col,'center');
    if(dist(mouse.x,mouse.y,p.x,p.y)<Math.max(16,r+4))hover=nd;
  });
  if(hover){
    var p2=treeNodeScreen(hover);
    var lines=[hover.n+(hover.kind==='keystone'?' (KEYSTONE)':
      hover.kind==='notable'?' (notable)':''),
      hover.desc,
      P.alloc[hover.id]?'Allocated — click to refund (if nothing depends on it)':
      canAllocate(hover.id)?'Click to allocate (1 point)':
      P.points<=0?'No points — level up for +2':'Allocate a connected node first'];
    var tw=330,th=86;
    var tx=clamp(p2.x+18,10,W-tw-10),ty=clamp(p2.y-20,60,H-th-10);
    panelBox(tx,ty,tw,th);
    txt(lines[0],tx+14,ty+26,'900 16px Arial',hover.col);
    txt(lines[1],tx+14,ty+48,'700 13px Arial','#e7e5e4');
    txt(lines[2],tx+14,ty+70,'italic 700 12px Arial','#a8a29e');
  }
  txt('Drag/WASD pan · +/- zoom · click 🔍 search, type, Enter centres · gold ring = can allocate · ★ = keystone',
    W/2,H-12,'700 13px Arial','rgba(255,255,255,.7)','center');
}
function drawGems(){
  ctx.fillStyle='rgba(7,6,10,.9)';ctx.fillRect(0,0,W,H);
  panelBox(100,44,760,524);
  txt('SKILL GEMS & SUPPORTS',126,80,'900 23px Georgia,serif','#f5d78e');
  ctx.fillStyle='rgba(40,34,28,.95)';rr(CLOSE_BTN.x,CLOSE_BTN.y,72,36,10);
  txt('Close G',908,38,'800 14px Arial','#fff','center');
  AURAS.forEach(function(au,i){
    var r={x:130+i*240,y:86,w:230,h:34};
    var on=!!P.auras[au.id];
    ctx.fillStyle=on?'rgba(60,40,16,.97)':'rgba(28,24,22,.95)';
    rr(r.x,r.y,r.w,r.h,10);
    ctx.strokeStyle=au.col;ctx.lineWidth=on?2.5:1.4;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,10);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt(au.key+' · '+au.n+' ('+au.reserve+' spirit) '+(on?'ON':'off'),
      r.x+12,r.y+22,'800 13px Arial',on?'#f5d78e':'#d6d3d1');
  });
  txt('Spirit '+reservedSpirit()+' reserved / '+P.stats.maxSpirit,
    548,80,'800 13px Arial','#c084fc','right');
  ctx.fillStyle=s.uncut.length?'rgba(92,58,18,.97)':'rgba(34,28,24,.95)';
  rr(560,52,150,30,10);
  txt('✦ Engrave ('+s.uncut.length+')',635,72,'900 13px Arial',
    s.uncut.length?'#f5d78e':'#a8a29e','center');
  ctx.fillStyle=P.orbs?'rgba(92,58,18,.97)':'rgba(34,28,24,.95)';
  rr(718,52,112,30,10);
  txt('🔮 Orb x'+P.orbs,774,72,'900 13px Arial',
    P.orbs?'#f5d78e':'#a8a29e','center');
  for(var i=0;i<4;i++){
    var r2=gemRow(i),gem=P.gems[i],o=effSkill(i);
    ctx.fillStyle=i===s.selGem?'rgba(52,38,20,.97)':'rgba(24,20,18,.95)';
    rr(r2.x,r2.y,r2.w,r2.h,12);
    ctx.strokeStyle=i===s.selGem?'#f5d78e':gem.skill.col;
    ctx.lineWidth=i===s.selGem?2.5:1.4;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r2.x,r2.y,r2.w,r2.h,12);
    else ctx.rect(r2.x,r2.y,r2.w,r2.h);
    ctx.stroke();
    ctx.beginPath();ctx.arc(r2.x+34,r2.y+32,21,0,6.29);
    ctx.fillStyle=gem.skill.col;ctx.fill();
    txt(gem.skill.icon,r2.x+34,r2.y+40,'900 20px Arial','#14100c','center');
    txt(gem.skill.n+'  Lv '+(gem.level||1),r2.x+66,r2.y+27,'900 17px Arial','#fff');
    txt('dmg '+Math.round(o.dmg)+' · mana '+Math.round(o.mana)+
      ' · cd '+o.cd.toFixed(1)+'s · cast '+o.cast.toFixed(2)+'s'+
      (o.proj>1?' · x'+o.proj+' proj':'')+(o.chain?' · chain '+o.chain:'')+
      (o.pierce?' · pierce '+o.pierce:'')+(o.echo?' · ECHO':''),
      r2.x+66,r2.y+50,'700 13px Arial','#a8a29e');
    for(var j=0;j<5;j++){
      var sp=socketPos(i,j),inst=gem.supports[j];
      var locked=j>=gem.maxSockets;
      ctx.beginPath();ctx.arc(sp.x,sp.y,20,0,6.29);
      ctx.fillStyle=inst?supportById(inst.sid).col:
        locked?'rgba(255,255,255,.03)':'rgba(255,255,255,.08)';
      ctx.fill();
      ctx.strokeStyle=inst?'#fff3d6':locked?'rgba(255,255,255,.16)':'rgba(255,255,255,.4)';
      ctx.lineWidth=2;ctx.stroke();
      txt(inst?supportById(inst.sid).n.split(' ')[0].slice(0,7):
        locked?'🔒':'empty',
        sp.x,sp.y+4,'800 9px Arial',inst?'#14100c':'#a8a29e','center');
    }
    txt('supports '+gem.maxSockets+'/5 →',452,r2.y+37,'700 12px Arial','#a8a29e');
  }
  txt('Support pool — click one to socket into '+P.gems[s.selGem].skill.n+
    ' · click a socketed support to remove it · uncut gems drop from BOTs',
    130,440,'800 13px Arial','#d6d3d1');
  if(!P.supportPool.length)
    txt('(pool empty — kill BOTs for uncut support gems)',130,478,
      'italic 700 13px Arial','#a8a29e');
  P.supportPool.forEach(function(inst,i){
    var r3=poolCell(i),sp2=supportById(inst.sid);
    var hov=inRect(mouse.x,mouse.y,r3);
    ctx.fillStyle=hov?'rgba(52,38,20,.97)':'rgba(24,20,18,.95)';
    rr(r3.x,r3.y,r3.w,r3.h,10);
    ctx.strokeStyle=sp2.col;ctx.lineWidth=hov?2.5:1.4;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r3.x,r3.y,r3.w,r3.h,10);
    else ctx.rect(r3.x,r3.y,r3.w,r3.h);
    ctx.stroke();
    ctx.beginPath();ctx.arc(r3.x+16,r3.y+16,8,0,6.29);
    ctx.fillStyle=sp2.col;ctx.fill();
    txt(sp2.n,r3.x+6,r3.y+38,'800 10px Arial','#fff');
    if(hov)txt(sp2.desc,130,562,'800 14px Arial',sp2.col);
  });
}
function drawInv(){
  ctx.fillStyle='rgba(7,6,10,.9)';ctx.fillRect(0,0,W,H);
  panelBox(110,44,740,524);
  txt('INVENTORY',136,80,'900 27px Georgia,serif','#f5d78e');
  txt('🪙 '+P.gold+' gold · click item to equip · click equipped slot to unequip',
    136,106,'800 14px Arial','#fde68a');
  ctx.fillStyle=s.sellMode?'rgba(127,29,29,.97)':'rgba(40,34,28,.95)';
  rr(760,92,110,36,10);
  txt(s.sellMode?'SELLING…':'Sell mode',815,115,'800 14px Arial','#fff','center');
  ctx.fillStyle='rgba(40,34,28,.95)';rr(CLOSE_BTN.x,CLOSE_BTN.y,72,36,10);
  txt('Close I',908,38,'800 14px Arial','#fff','center');
  /* paper doll */
  var cl=CLASSES[s.classIdx];
  ctx.fillStyle='rgba(24,20,18,.95)';rr(136,128,300,330,14);
  ctx.strokeStyle='rgba(245,215,142,.35)';ctx.lineWidth=1.6;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(136,128,300,330,14);else ctx.rect(136,128,300,330);
  ctx.stroke();
  /* figure */
  ctx.beginPath();ctx.arc(286,196,30,0,6.29);ctx.fillStyle='#d6b48c';ctx.fill();
  ctx.fillStyle=cl.cloak;rr(248,228,76,104,18);
  ctx.fillStyle=cl.col;rr(258,240,56,60,12);
  ctx.fillStyle='#292524';rr(254,332,26,86,10);rr(292,332,26,86,10);
  var doll={helm:[286,150],amulet:[356,196],weapon:[196,268],
    armor:[286,268],ring:[376,268],boots:[286,428]};
  var hoverIt=null,hoverEquipped=false;
  SLOTS.forEach(function(slot){
    var c=doll[slot],it=P.equipped[slot];
    var r={x:c[0]-34,y:c[1]-26,w:68,h:52};
    var hov=inRect(mouse.x,mouse.y,r);
    if(hov&&it){hoverIt=it;hoverEquipped=true;}
    ctx.fillStyle=hov?'rgba(52,38,20,.97)':'rgba(14,11,9,.92)';
    rr(r.x,r.y,r.w,r.h,10);
    ctx.strokeStyle=it?RAR[it.rar].c:'rgba(255,255,255,.28)';
    ctx.lineWidth=hov?2.6:1.8;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,10);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt({weapon:'⚔',armor:'🛡',helm:'⛑',boots:'🥾',amulet:'📿',ring:'💍'}[slot],
      c[0],c[1]-2,'18px Arial','#fff','center');
    txt(SLOT_N[slot],c[0],c[1]+16,'800 10px Arial',
      it?RAR[it.rar].c:'#a8a29e','center');
  });
  /* inventory grid 6x4 */
  txt('BAG '+P.inventory.length+'/24',470,140,'900 14px Arial','#d6d3d1');
  for(var gi=0;gi<24;gi++){
    var gr=invCell(gi);
    ctx.fillStyle='rgba(255,255,255,.045)';rr(gr.x,gr.y,gr.w,gr.h,8);
    ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=1;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(gr.x,gr.y,gr.w,gr.h,8);else ctx.rect(gr.x,gr.y,gr.w,gr.h);
    ctx.stroke();
  }
  if(!P.inventory.length)
    txt('No loot yet — BOTs drop gear with rarity beams + labels. Walk over it.',
      470,200,'italic 700 14px Arial','#a8a29e');
  P.inventory.forEach(function(it,i){
    var r=invCell(i);
    var hov=inRect(mouse.x,mouse.y,r);if(hov){hoverIt=it;hoverEquipped=false;}
    ctx.fillStyle=hov?'rgba(52,38,20,.97)':'rgba(24,20,18,.95)';
    rr(r.x,r.y,r.w,r.h,8);
    ctx.strokeStyle=RAR[it.rar].c;ctx.lineWidth=hov?2.6:1.8;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,8);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt({weapon:'⚔',armor:'🛡',helm:'⛑',boots:'🥾',amulet:'📿',ring:'💍'}[it.slot],
      r.x+26,r.y+26,'19px Arial',RAR[it.rar].c,'center');
    txt(it.power+'',r.x+26,r.y+45,'800 12px Arial','#e7e5e4','center');
  });
  var st=P.stats;
  txt('Damage x'+st.dmgMul.toFixed(2)+' (+'+st.flatDmg+') · Armour '+
    st.armor+' · ES '+Math.ceil(P.es)+'/'+st.maxEs+' · Crit '+
    Math.round(st.crit*100)+'%',
    136,492,'800 13px Arial','#d6d3d1');
  txt('Str '+st.attr.str+' · Dex '+st.attr.dex+' · Int '+st.attr.int+
    '    Res 🔥'+st.res.fire+'% ❄'+st.res.cold+'% ⚡'+st.res.light+
    '% ☠'+st.res.chaos+'%',
    136,516,'800 13px Arial','#a8a29e');
  if(hoverIt){
    var cur=P.equipped[hoverIt.slot];
    var lines=[RAR[hoverIt.rar].n+' '+hoverIt.name,
      SLOT_N[hoverIt.slot]+' · power '+hoverIt.power,
      modText(hoverIt)||'No mods',
      'Requires level '+(hoverIt.reqLevel||1)+
        (hoverIt.reqAttr?' · '+hoverIt.reqAttrVal+' '+
        {str:'Strength',dex:'Dexterity',int:'Intelligence'}[hoverIt.reqAttr]:''),
      hoverEquipped?'Equipped — click to unequip':
        cur?'Equipped: '+cur.name+' (power '+cur.power+') — click to swap':
        'Slot empty — click to equip'];
    panelBox(470,392,348,128);
    lines.forEach(function(ln,i){
      txt(ln,486,420+i*22,i===0?'900 16px Arial':'700 12px Arial',
        i===0?RAR[hoverIt.rar].c:'#e7e5e4');});
  }else
    txt('Hover an item for its tooltip (mods, requirements, comparison).',
      470,420,'italic 700 13px Arial','#a8a29e');
}


function drawTabs(){
  TABS.forEach(function(tb,i){
    var r=tabRect(i),on=s.panel===tb[0];
    var hov=inRect(mouse.x,mouse.y,r);
    ctx.fillStyle=on?'rgba(92,58,18,.97)':hov?'rgba(52,38,20,.95)':'rgba(14,11,9,.88)';
    rr(r.x,r.y,r.w,r.h,10);
    ctx.strokeStyle=on?'#f5d78e':'rgba(245,215,142,.4)';
    ctx.lineWidth=on?2.4:1.3;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,10);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt(tb[1],r.x+r.w/2,r.y+22,'800 13px Arial',on?'#f5d78e':'#e7e5e4','center');
  });
}
function drawMap(){
  ctx.fillStyle='rgba(7,6,10,.94)';ctx.fillRect(0,0,W,H);
  /* parchment-ish realm backdrop */
  var grd=ctx.createLinearGradient(0,60,0,H);
  grd.addColorStop(0,'#1a2030');grd.addColorStop(0.55,'#14251c');
  grd.addColorStop(1,'#2a1a12');
  ctx.fillStyle=grd;rr(60,56,840,448,18);
  txt('🗺 WORLD MAP — THE EXILE REALMS',84,92,'900 26px Georgia,serif','#f5d78e');
  txt('M closes · click a waypoint to select · Travel is free · ★ = act boss',
    84,116,'700 13px Arial','#d6d3d1');
  ctx.fillStyle='rgba(40,34,28,.95)';rr(CLOSE_BTN.x,CLOSE_BTN.y,72,36,10);
  txt('Close M',908,38,'800 14px Arial','#fff','center');
  /* act bands */
  var actCols=['#fca5a5','#c4b5fd','#fdba74','#7dd3fc','#fde68a','#f9a8d4'];
  for(var ai=0;ai<6;ai++)
    txt('ACT '+['I','II','III','IV','V','VI'][ai],84,410-ai*46,
      '900 14px Arial',actCols[ai]);
  /* organic act landmasses with terrain silhouettes */
  for(var ai2=0;ai2<6;ai2++){
    var acx=480+Math.sin(ai2*2.1)*60,acy=404-ai2*46;
    blobPath57(acx,acy,305,29,ai2*3+1);
    ctx.fillStyle='rgba(255,255,255,.045)';ctx.fill();
    ctx.strokeStyle='rgba(245,215,142,.20)';ctx.lineWidth=1.6;ctx.stroke();
    for(var hi=0;hi<7;hi++){ /* hill/tree silhouettes */
      var hx2=acx-300+hi*96+hash2(ai2,hi)*40,hy2=acy+16-hash2(hi,ai2)*26;
      ctx.fillStyle='rgba(0,0,0,.28)';
      ctx.beginPath();ctx.moveTo(hx2-17,hy2+12);ctx.lineTo(hx2,hy2-13-hash2(hi,3)*9);
      ctx.lineTo(hx2+17,hy2+12);ctx.closePath();ctx.fill();}
  }
  /* winding route between waypoints */
  ctx.strokeStyle='rgba(245,215,142,.55)';ctx.lineWidth=3;
  ctx.setLineDash([8,7]);ctx.beginPath();
  for(var z=0;z<18;z++){var mp=mapNodePos(z);
    if(z===0)ctx.moveTo(mp.x,mp.y);
    else{var pp2=mapNodePos(z-1);
      var mx3=(pp2.x+mp.x)/2+Math.sin(z*2.7)*36,my3=(pp2.y+mp.y)/2+Math.cos(z*1.9)*15;
      ctx.quadraticCurveTo(mx3,my3,mp.x,mp.y);}}
  ctx.stroke();ctx.setLineDash([]);
  for(var z2=0;z2<18;z2++){
    var p2=mapNodePos(z2),un=!!s.unlocked[z2],cur=z2===s.zone&&!s.egTier;
    var sel=z2===s.mapSel;
    if(cur){ctx.beginPath();ctx.arc(p2.x,p2.y,24+Math.sin(s.t*5)*3,0,6.29);
      ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();}
    blobPath57(p2.x,p2.y,isBossZone(z2)?23:18,isBossZone(z2)?19:15,z2);
    ctx.fillStyle=un?(isBossZone(z2)?'#7f1d1d':'#365314'):'rgba(40,36,34,.95)';
    ctx.fill();
    ctx.strokeStyle=sel?'#f5d78e':un?'#e7e5e4':'#78716c';
    ctx.lineWidth=sel?3.4:2;ctx.stroke();
    txt(un?(isBossZone(z2)?'★':(z2+1)+''): '🔒',p2.x,p2.y+6,
      '900 16px Arial','#fff','center');
    txt(ZONES[z2].n,p2.x,p2.y+27,'800 10px Arial',
      un?'#fff':'#a8a29e','center');
    if(s.questDone[z2])txt('✓',p2.x+20,p2.y-12,'900 13px Arial','#4ade80','center');
  }
  /* selected zone card + travel */
  var sz=s.mapSel,un2=!!s.unlocked[sz];
  panelBox(84,452,600,52);
  txt(ZONES[sz].n+' — '+ACTS[actOf(sz)].n+' · town: '+ACTS[actOf(sz)].town,100,474,'900 15px Arial','#f5d78e');
  txt(un2?(ZONES[sz].sub+' · Quest: '+STORY[sz].quest+
      (s.questDone[sz]?' ✓':' · reward '+STORY[sz].reward+'g')):
      'Locked — finish the zone before it to unlock this waypoint.',
    100,496,'700 13px Arial','#d6d3d1');
  var tb=travelBtn();
  ctx.fillStyle=un2?'rgba(54,83,20,.97)':'rgba(40,36,34,.95)';
  rr(tb.x,tb.y,tb.w,tb.h,12);
  ctx.strokeStyle=un2?'#a3e635':'#78716c';ctx.lineWidth=2;
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(tb.x,tb.y,tb.w,tb.h,12);else ctx.rect(tb.x,tb.y,tb.w,tb.h);
  ctx.stroke();
  txt(un2?'⚡ Travel here':'🔒 Locked',tb.x+tb.w/2,tb.y+29,
    '900 16px Arial','#fff','center');
  /* endgame atlas */
  txt('ENDGAME ATLAS '+(s.campaignDone?'(unlocked — clear tiers for loot + points)':
    '(finish the campaign to unlock)'),84,516,'900 15px Arial',
    s.campaignDone?'#7dd3fc':'#a8a29e');
  for(var t=1;t<=5;t++){
    var r=atlasRect(t),open=s.campaignDone&&t<=s.endgameTier;
    ctx.fillStyle=open?'rgba(14,60,80,.97)':'rgba(28,24,22,.95)';
    rr(r.x,r.y,r.w,r.h,12);
    ctx.strokeStyle=open?'#38bdf8':'#57534e';ctx.lineWidth=2;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(r.x,r.y,r.w,r.h,12);else ctx.rect(r.x,r.y,r.w,r.h);
    ctx.stroke();
    txt(open?('Atlas Tier '+t):('🔒 Tier '+t),r.x+r.w/2,r.y+26,
      '900 15px Arial','#fff','center');
  }
}
function drawQuests(){
  ctx.fillStyle='rgba(7,6,10,.92)';ctx.fillRect(0,0,W,H);
  panelBox(110,56,740,512);
  txt('📜 STORY QUESTS',136,94,'900 27px Georgia,serif','#f5d78e');
  txt('Campaign: '+(s.campaignDone?'COMPLETE — Atlas endgame unlocked':
    ACTS[actOf(s.zone)].n+' · zone '+(s.zone+1)+'/18')+
    ' · deaths '+s.deaths,136,120,'800 14px Arial','#d6d3d1');
  ctx.fillStyle='rgba(40,34,28,.95)';rr(CLOSE_BTN.x,CLOSE_BTN.y,72,36,10);
  txt('Close J',908,38,'800 14px Arial','#fff','center');
  for(var z=0;z<18;z++){
    var qx=136+Math.floor(z/9)*348,y=140+(z%9)*46,done=!!s.questDone[z],cur=z===s.zone&&!s.egTier;
    ctx.fillStyle=cur?'rgba(92,58,18,.95)':'rgba(24,20,18,.92)';
    rr(qx,y,340,40,10);
    ctx.strokeStyle=done?'#4ade80':cur?'#f5d78e':'rgba(255,255,255,.2)';
    ctx.lineWidth=cur?2.4:1.3;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(qx,y,340,40,10);else ctx.rect(qx,y,340,40);
    ctx.stroke();
    txt(done?'✓':cur?'▶':s.unlocked[z]?'○':'🔒',qx+20,y+27,'900 16px Arial',
      done?'#4ade80':'#f5d78e','center');
    txt(STORY[z].quest,qx+42,y+19,'900 13px Arial','#fff');
    txt(ZONES[z].n+' · '+STORY[z].reward+'g'+
      (isBossZone(z)?' · ★ '+BOSSES[actOf(z)].n:''),
      qx+42,y+35,'700 11px Arial','#a8a29e');
  }
  txt('Press T near an NPC to talk again · M for the world map and fast travel',
    W/2,560,'700 13px Arial','rgba(255,255,255,.7)','center');
}
function drawChar(){
  ctx.fillStyle='rgba(7,6,10,.92)';ctx.fillRect(0,0,W,H);
  panelBox(150,56,660,512);
  var cl=CLASSES[s.classIdx],st=P.stats;
  txt('👤 CHARACTER',176,94,'900 27px Georgia,serif','#f5d78e');
  ctx.fillStyle='rgba(40,34,28,.95)';rr(CLOSE_BTN.x,CLOSE_BTN.y,72,36,10);
  txt('Close C',908,38,'800 14px Arial','#fff','center');
  ctx.beginPath();ctx.arc(224,154,36,0,6.29);ctx.fillStyle=cl.col;ctx.fill();
  txt(cl.n[0],224,168,'900 34px Arial','#14100c','center');
  txt(cl.n+' · '+cl.asc[s.ascIdx].n,276,142,'900 24px Arial','#fff');
  txt(cl.attr+' · Level '+P.level+' · '+ACTS[actOf(s.zone)].n,276,168,
    '800 14px Arial',cl.col);
  txt(cl.desc,276,190,'italic 700 13px Arial','#a8a29e');
  /* attributes */
  [['💪 Strength',st.attr.str,'#f87171'],['🏹 Dexterity',st.attr.dex,'#4ade80'],
   ['🧠 Intelligence',st.attr.int,'#60a5fa']].forEach(function(a,i){
    var x=176+i*160;
    ctx.fillStyle='rgba(24,20,18,.95)';rr(x,208,148,58,12);
    ctx.strokeStyle=a[2];ctx.lineWidth=1.8;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,208,148,58,12);else ctx.rect(x,208,148,58);
    ctx.stroke();
    txt(a[0],x+74,232,'800 13px Arial','#d6d3d1','center');
    txt(a[1]+'',x+74,258,'900 22px Arial',a[2],'center');
  });
  /* resistances */
  txt('RESISTANCES (cap 75%)',176,294,'900 14px Arial','#f5d78e');
  [['🔥 Fire',st.res.fire,'#fb923c'],['❄ Cold',st.res.cold,'#7dd3fc'],
   ['⚡ Lightning',st.res.light,'#fde68a'],['☠ Chaos',st.res.chaos,'#c084fc']]
  .forEach(function(r,i){
    var x=176+i*160;
    txt(r[0],x,320,'800 12px Arial','#d6d3d1');
    txt(r[1]+'%',x+118,320,'900 14px Arial',r[1]<0?'#f87171':r[2],'right');
    ctx.fillStyle='rgba(255,255,255,.14)';rr(x,328,118,9,4);
    ctx.fillStyle=r[2];
    rr(x,328,118*clamp((r[1]+60)/135,0,1),9,4);
  });
  var rows=[
    ['Life',Math.ceil(P.hp)+' / '+st.maxHp,'Energy shield',Math.ceil(P.es)+' / '+st.maxEs],
    ['Mana',Math.ceil(P.mana)+' / '+st.maxMana,'Spirit',st.maxSpirit+' ('+reservedSpirit()+' reserved)'],
    ['Armour',st.armor+'','Damage','x'+st.dmgMul.toFixed(2)+' (+'+st.flatDmg+' flat)'],
    ['Crit',Math.round(st.crit*100)+'% x'+st.critMul.toFixed(2),'Move speed','x'+st.speedMul.toFixed(2)],
    ['Passive points',P.points+' unspent','Allocated',Object.keys(P.alloc).length+' / '+NODES.length+' nodes'],
    ['Gold',P.gold+'','Kills / deaths',s.kills+' / '+s.deaths],
    ['Quests done',Object.keys(s.questDone).length+' / 18','Atlas tier',s.campaignDone?('up to '+s.endgameTier):'locked']
  ];
  rows.forEach(function(r,i){
    var y=368+i*26;
    ctx.fillStyle=i%2?'rgba(24,20,18,.9)':'rgba(34,28,24,.9)';
    rr(176,y-18,608,23,7);
    txt(r[0],190,y,'800 12px Arial','#a8a29e');
    txt(r[1],468,y,'900 13px Arial','#fff','right');
    txt(r[2],492,y,'800 12px Arial','#a8a29e');
    txt(r[3],770,y,'900 13px Arial','#fff','right');
  });
  txt('Skills: '+P.gems.map(function(g){
      return g.skill.n+' Lv'+(g.level||1);}).join(' · '),
    176,556,'800 12px Arial','#d6d3d1');
}
function drawDialogue(){
  var d=s.dialogue;if(!d)return;
  if(d.cut){ctx.fillStyle='rgba(5,4,8,.52)';ctx.fillRect(0,0,W,H);
    txt('✦',W/2,150,'900 44px Georgia,serif','#f5d78e','center');}
  panelBox(110,H-196,740,150);
  txt(d.title,136,H-160,'900 19px Georgia,serif','#f5d78e');
  /* wrap line */
  var words=d.lines[d.idx].split(' '),line='',ly=H-128;
  ctx.font='700 16px Arial';
  words.forEach(function(w){
    if(ctx.measureText(line+w).width>680){txt(line,136,ly,'700 16px Arial','#fff');
      ly+=24;line='';}
    line+=w+' ';});
  txt(line,136,ly,'700 16px Arial','#fff');
  txt((d.idx+1)+' / '+d.lines.length+' — click or Space to continue',
    824,H-62,'800 12px Arial','#a8a29e','right');
}
function drawHUD(){
  if(!ctx)return;
  ctx.clearRect(0,0,W,H);
  if(!gl){ctx.fillStyle='#14100c';ctx.fillRect(0,0,W,H);
    txt('Exile Realms needs WebGL for its 3D realms.',W/2,H/2,
      '900 28px Arial','#fff','center');return;}
  if(s.phase==='class'){drawClassScreen();return;}
  gfxPost2D56();
  if(s.phase==='asc'){drawAscScreen();return;}
  var st=P.stats,zone=ZONES[s.zone];
  var left=aliveEnemies().length;
  drawBuffs();
  /* corner minimap, top-right */
  var mm=116,mx0=W-mm-16,my0=52;
  ctx.fillStyle='rgba(12,9,8,.82)';rr(mx0-8,my0-8,mm+16,mm+34,14);
  ctx.strokeStyle='rgba(245,215,142,.45)';ctx.lineWidth=1.6;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(mx0-8,my0-8,mm+16,mm+34,14);
  else ctx.rect(mx0-8,my0-8,mm+16,mm+34);
  ctx.stroke();
  blobPath57(mx0+mm/2,my0+mm/2,mm*0.47,mm*0.40,s.zone);
  ctx.fillStyle='rgba(255,255,255,.09)';ctx.fill();
  ctx.strokeStyle='rgba(245,215,142,.6)';ctx.lineWidth=1.4;ctx.stroke();
  ctx.save();blobPath57(mx0+mm/2,my0+mm/2,mm*0.47,mm*0.40,s.zone);ctx.clip();
  ctx.strokeStyle=ZONES[s.zone].accent;ctx.lineWidth=3.4;ctx.lineCap='round';
  ctx.beginPath();
  for(var mwz=-BOUND.z;mwz<=BOUND.z;mwz+=3){
    var mwx=mx0+(pathX57(mwz)+BOUND.x)/(BOUND.x*2)*mm,
        mwy=my0+(mwz+BOUND.z)/(BOUND.z*2)*mm;
    if(mwz===-BOUND.z)ctx.moveTo(mwx,mwy);else ctx.lineTo(mwx,mwy);}
  ctx.stroke();
  function mdot(x,z,c,r){ctx.fillStyle=c;ctx.beginPath();
    ctx.arc(mx0+(x+BOUND.x)/(BOUND.x*2)*mm,my0+(z+BOUND.z)/(BOUND.z*2)*mm,
      r,0,6.29);ctx.fill();}
  props.forEach(function(pr){mdot(pr.x,pr.z,'rgba(214,211,209,.28)',1.6);});
  mdot(portal.x,portal.z,portal.open?'#38bdf8':'#64748b',4);
  if(!s.egTier)mdot(s.npc.x,s.npc.z,'#f5d78e',4);
  loot.forEach(function(l){mdot(l.x,l.z,
    l.kind==='item'?RAR[l.item.rar].c:'#facc15',2.6);});
  enemies.forEach(function(e){if(!e.dead)
    mdot(e.x,e.z,e.boss?'#fb923c':'#ef4444',e.boss?5:2.6);});
  mdot(P.x,P.z,'#fff',4);
  ctx.restore();
  txt('▲N',mx0+mm-4,my0+14,'900 11px Arial','#fff','right');
  txt('Tab overlay map',mx0+mm/2,my0+mm+18,'800 11px Arial','#d6d3d1','center');
  /* quest tracker, right side under the minimap */
  var qx=W-252,qy=my0+mm+34;
  ctx.fillStyle='rgba(12,9,8,.78)';rr(qx,qy,236,86,12);
  ctx.strokeStyle='rgba(245,215,142,.35)';ctx.lineWidth=1.4;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(qx,qy,236,86,12);else ctx.rect(qx,qy,236,86);
  ctx.stroke();
  txt('📜 '+(s.egTier?('Atlas Tier '+s.egTier):STORY[s.zone].quest),
    qx+12,qy+24,'900 14px Arial','#f5d78e');
  txt(s.egTier?('Slay the BOT Atlas Warden · '+left+' BOTs left'):
    s.questDone[s.zone]?'Done ✓ — portal north / M map':
    isBossZone(s.zone)?'Slay BOT '+BOSSES[actOf(s.zone)].n:
    'Clear '+left+' BOTs in '+zone.n,
    qx+12,qy+46,'800 12px Arial','#e7e5e4');
  txt(CLASSES[s.classIdx].n+' · Lv '+P.level+' · 🪙 '+P.gold+
    (P.points>0?' · ★ '+P.points+' pts (P)':''),
    qx+12,qy+66,'700 12px Arial',P.points>0?'#fde68a':'#a8a29e');
  if(s.uncut.length)txt('✦ '+s.uncut.length+' uncut gem(s) — G to engrave',
    qx+12,qy+82,'800 11px Arial','#e879f9');
  /* boss bar top-center + stun/stagger meter under it */
  var boss=bossRef();
  if(boss&&!boss.dead){
    ctx.fillStyle='rgba(12,9,8,.86)';rr(280,52,400,66,14);
    ctx.strokeStyle='rgba(220,38,38,.6)';ctx.lineWidth=1.6;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(280,52,400,66,14);else ctx.rect(280,52,400,66);
    ctx.stroke();
    txt('👑 '+boss.name+' — phase '+boss.phase+
      (boss.stunT>0?' · 💫 STAGGERED':''),480,76,
      '900 16px Arial',boss.stunT>0?'#fde68a':'#fecaca','center');
    ctx.fillStyle='rgba(255,255,255,.16)';rr(296,84,368,13,6);
    ctx.fillStyle='#dc2626';
    rr(296,84,368*clamp(boss.hp/boss.maxHp,0,1),13,6);
    [0.66,0.33].forEach(function(f){
      ctx.fillStyle='#f5d78e';ctx.fillRect(296+368*f,82,3,17);});
    ctx.fillStyle='rgba(255,255,255,.14)';rr(296,101,368,8,4);
    ctx.fillStyle=boss.stunT>0?'#fff':'#facc15';
    rr(296,101,368*clamp(boss.stunT>0?boss.stunT/2.5:boss.stun/100,0,1),8,4);
    txt(boss.stunT>0?'STAGGERED':'stun',660,108,
      '700 9px Arial','rgba(255,255,255,.8)','right');
  }
  /* enemy name labels */
  ctx.textAlign='center';
  enemies.forEach(function(e){
    if(e.dead||dist(e.x,e.z,P.x,P.z)>30)return;
    if(!e.boss&&e.kind!=='brute'&&e.hp>=e.maxHp&&dist(e.x,e.z,P.x,P.z)>15)return;
    var p=project(e.x,groundY(e.x,e.z)+(e.boss?5.6:2.95),e.z);if(!p)return;
    if(p.x<-70||p.x>W+70||p.y<0||p.y>H)return;
    ctx.font='800 11px Arial';
    var tw=ctx.measureText(e.name).width+14;
    ctx.fillStyle='rgba(12,9,8,.62)';rr(p.x-tw/2,p.y-13,tw,17,8);
    ctx.fillStyle=e.boss?'#fecaca':'#fca5a5';
    ctx.fillText(e.name+(e.stunT>0?' 💫':''),p.x,p.y);
    ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(p.x-23,p.y+6,46,5);
    ctx.fillStyle='#ef4444';
    ctx.fillRect(p.x-23,p.y+6,46*clamp(e.hp/e.maxHp,0,1),5);
    if(e.stun>2||e.stunT>0){
      ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(p.x-23,p.y+12,46,4);
      ctx.fillStyle='#facc15';
      ctx.fillRect(p.x-23,p.y+12,
        46*clamp(e.stunT>0?1:e.stun/100,0,1),4);}
  });
  if(!s.egTier){var np=project(s.npc.x,groundY(s.npc.x,s.npc.z)+3.1,s.npc.z);
    if(np&&np.x>-70&&np.x<W+70&&np.y>40&&np.y<H){
      ctx.font='900 12px Arial';
      var nl='💬 '+STORY[s.zone].npc+(dist(P.x,P.z,s.npc.x,s.npc.z)<4?' (T)':'');
      var nw=ctx.measureText(nl).width+16;
      ctx.fillStyle='rgba(40,28,8,.82)';rr(np.x-nw/2,np.y-13,nw,19,8);
      ctx.fillStyle='#f5d78e';ctx.fillText(nl,np.x,np.y+1);}}
  /* loot labels on the ground: rarity colours, Alt highlights, Z toggles */
  var altHeld=!!keys.alt;
  if(s.lootLabels||altHeld)loot.forEach(function(l){
    var label,col;
    if(l.kind==='gold'){label='🪙 '+l.amt+' Gold';col='#facc15';}
    else if(l.kind==='uncut'){label='✦ Uncut '+l.gemKind+' gem Lv'+l.gemLevel;
      col='#e879f9';}
    else if(l.kind==='orb'){label='🔮 Socket Orb';col='#f5d78e';}
    else if(l.kind==='gem'){label='◆ '+supportById(l.sid).n+' support';
      col='#38bdf8';}
    else{label=RAR[l.item.rar].n+' '+l.item.name;col=RAR[l.item.rar].c;}
    var p=project(l.x,groundY(l.x,l.z)+1.9,l.z);if(!p)return;
    if(p.x<-90||p.x>W+90||p.y<0||p.y>H)return;
    ctx.font=(altHeld?'900 14px':'900 12px')+' Arial';
    var tw=ctx.measureText(label).width+18;
    ctx.fillStyle=altHeld?'rgba(20,14,6,.92)':'rgba(12,9,8,.72)';
    rr(p.x-tw/2,p.y-14,tw,altHeld?23:20,7);
    if(altHeld){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(p.x-tw/2,p.y-14,tw,23,7);
      else ctx.rect(p.x-tw/2,p.y-14,tw,23);ctx.stroke();
      ctx.strokeStyle=col;ctx.beginPath();
      ctx.moveTo(p.x,p.y+9);ctx.lineTo(p.x,p.y+26);ctx.stroke();}
    ctx.fillStyle=col;ctx.fillText(label,p.x,p.y+1);
  });
  /* unblockable warning markers */
  telegraphs.forEach(function(tg){
    if(!tg.unblockable)return;
    var p=project(tg.x,groundY(tg.x,tg.z)+2.6,tg.z);if(!p)return;
    ctx.font='900 22px Arial';
    ctx.fillStyle=Math.sin(s.t*18)>0?'#ff2222':'#fff';
    ctx.fillText('⚠',p.x,p.y);
  });
  dmgNums.forEach(function(d){
    var p=project(d.x,groundY(d.x,d.z)+d.y,d.z);if(!p)return;
    ctx.font='900 17px Arial';ctx.fillStyle=d.col;
    ctx.fillText(d.txt,p.x,p.y);});
  ctx.textAlign='left';
  drawLifeOrb();drawManaOrb();drawSkillBar();
  /* segmented XP bar along the bottom */
  var xpX=140,xpW=W-280,seg=10;
  for(var xi=0;xi<seg;xi++){
    var sx=xpX+xi*(xpW/seg);
    ctx.fillStyle='rgba(255,255,255,.13)';
    rr(sx+1,H-14,xpW/seg-2,8,3);
    var fill=clamp(P.xp/P.xpNext*seg-xi,0,1);
    if(fill>0){ctx.fillStyle='#a78bfa';
      rr(sx+1,H-14,(xpW/seg-2)*fill,8,3);}
  }
  txt('Lv '+P.level+' · '+Math.floor(P.xp)+'/'+P.xpNext+' XP',
    W/2,H-20,'800 11px Arial','#e7e5e4','center');
  txt('WASD move · LMB/RMB attack · Space roll/sprint · Q/E/R/F · 1/2 flasks · Tab map · Esc pause',
    W/2,H-104,'700 11px Arial','rgba(255,255,255,.6)','center');
  if(P.castT>0)txt('Casting… Space rolls to cancel',W/2,H-124,
    '800 14px Arial','#fde68a','center');
  if(s.msgT>0&&s.msg){
    var mfs=20;ctx.font='900 '+mfs+'px Arial';
    while(ctx.measureText(s.msg).width>W-90&&mfs>11){mfs--;
      ctx.font='900 '+mfs+'px Arial';}
    var tw2=Math.min(W-40,ctx.measureText(s.msg).width+44);
    ctx.fillStyle='rgba(12,9,8,.78)';rr(W/2-tw2/2,140,tw2,42,14);
    txt(s.msg,W/2,168,'900 '+mfs+'px Arial','#fff','center');
  }
  if(P.hurt>0){ctx.fillStyle='rgba(220,38,38,.16)';ctx.fillRect(0,0,W,H);}
  if(s.overlayMap&&!s.panel)drawOverlayMap();
  if(s.panel==='tree')drawTree();
  else if(s.panel==='gems')drawGems();
  else if(s.panel==='inv')drawInv();
  else if(s.panel==='map')drawMap();
  else if(s.panel==='quests')drawQuests();
  else if(s.panel==='char')drawChar();
  else if(s.panel==='engrave')drawEngrave();
  else if(s.panel==='pause')drawPause();
  if(!s.panel){
    var vg=ctx.createRadialGradient(W/2,H/2,H*0.42,W/2,H/2,H*0.95);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    var fog=ctx.createLinearGradient(0,0,0,190);
    fog.addColorStop(0,zone.sky);fog.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalAlpha=0.35;ctx.fillStyle=fog;ctx.fillRect(0,0,W,190);
    ctx.globalAlpha=1;
    for(var mi=0;mi<26;mi++){
      var mx2=((mi*173+s.t*(6+mi%5)*3)%(W+40))-20;
      var my2=H-((mi*97+s.t*(9+mi%7)*2)%(H+30));
      ctx.globalAlpha=0.16+0.14*Math.sin(s.t*2+mi);
      ctx.fillStyle=mi%3?'#fbbf24':'#e7e5e4';
      ctx.beginPath();ctx.arc(mx2,my2,mi%3?1.8:1.2,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  drawTabs();
  drawDialogue();
  if(s.over){
    ctx.fillStyle='rgba(8,6,5,.68)';ctx.fillRect(0,0,W,H);
    txt(s.won?'🏆 THE REALMS ARE YOURS':'💀 YOU DIED',W/2,H/2-40,
      '900 46px Georgia,serif',s.won?'#f5d78e':'#f87171','center');
    txt(s.msg,W/2,H/2+6,'800 17px Arial','#e7e5e4','center');
    txt('Level '+P.level+' · '+s.kills+' kills · '+P.gold+
      ' gold · Leave and Play again for a new exile',
      W/2,H/2+38,'700 15px Arial','#a8a29e','center');
  }
}
/* backdrop shore for class select */
setupClass(0,0);genZone(0);enemies=[];s.msg='';s.msgT=0;
P.x=0;P.z=14;P.face=Math.PI;
hud('Exile Realms — choose your class to begin.');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){
    var boss=bossRef();
    return{over:s.over,won:s.won,webgl:!!gl,phase:s.phase,panel:s.panel,
      zone:s.zone,zoneName:ZONES[s.zone].n,
      className:CLASSES[s.classIdx].n,
      ascendancy:CLASSES[s.classIdx].asc[s.ascIdx].n,
      level:P.level,xp:Math.floor(P.xp),xpNext:P.xpNext,gold:P.gold,kills:s.kills,
      hp:Math.ceil(P.hp),maxHp:P.stats?P.stats.maxHp:0,
      mana:Math.ceil(P.mana),maxMana:P.stats?P.stats.maxMana:0,
      spirit:P.stats?P.stats.maxSpirit:0,reserved:reservedSpirit(),
      passivePoints:P.points,allocated:Object.keys(P.alloc).length,
      treeNodes:NODES.length,treeEdges:EDGES.length,
      flaskLife:P.flaskLife,flaskMana:P.flaskMana,
      inventory:P.inventory.length,
      equipped:Object.keys(P.equipped).length,
      supportPool:P.supportPool.length,
      socketed:P.gems.reduce(function(a,g){return a+
        g.supports.filter(Boolean).length;},0),
      auras:Object.keys(P.auras),
      enemiesAlive:aliveEnemies().length,
      bossHp:boss?Math.max(0,Math.ceil(boss.hp)):null,
      bossPhase:boss?boss.phase:0,portalOpen:portal.open,
      act:actOf(s.zone)+1,zonesTotal:18,town:ACTS[actOf(s.zone)].town,biome:ZONES[s.zone].biome,
      quest:STORY[s.zone].quest,questDone:Object.keys(s.questDone).length,
      unlocked:Object.keys(s.unlocked).length,
      campaignDone:s.campaignDone,endgameTier:s.endgameTier,egTier:s.egTier,
      dialogue:!!s.dialogue,deaths:s.deaths,
      es:Math.ceil(P.es),maxEs:P.stats?P.stats.maxEs:0,
      attr:P.stats?P.stats.attr:null,res:P.stats?P.stats.res:null,
      overlayMap:s.overlayMap,lootLabels:s.lootLabels,sprint:P.sprint,
      uncut:s.uncut.length,orbs:P.orbs,
      sockets:P.gems.map(function(g){return g.maxSockets;}),
      gemLevels:P.gems.map(function(g){return g.level||1;}),
      bossStun:boss?Math.round(boss.stun):null,
      bossStaggered:boss?boss.stunT>0:false,
      charms:P.charms.map(function(c){return c.charges;}),
      treeSearch:s.treeSearch,
      tabs:TABS.map(function(t){return t[0];}),
      playerX:Math.round(P.x*10)/10,playerZ:Math.round(P.z*10)/10,
      playerGroundY:Math.round(groundY(P.x,P.z)*100)/100,props:props.length,
      aimX:Math.round(aim.x*10)/10,aimZ:Math.round(aim.z*10)/10,
      enemies:aliveEnemies().map(function(e){return{name:e.name,
        x:Math.round(e.x*10)/10,z:Math.round(e.z*10)/10,
        hp:Math.ceil(e.hp),boss:e.boss};})};
  },
  _test:{
    chooseClass:chooseClass,chooseAsc:chooseAsc,
    allocate:allocate,refund:refund,canAllocate:canAllocate,
    refundable:refundable,socketSupport:socketSupport,unsocket:unsocket,
    toggleAura:toggleAura,castSkill:castSkill,useFlask:useFlask,
    equipItem:equipItem,effSkill:effSkill,
    nodes:function(){return NODES;},
    warp:function(x,z){P.x=x;P.z=z;},
    setAim:function(x,z){aim.x=x;aim.z=z;aim.ang=Math.atan2(x-P.x,z-P.z);},
    hurt:function(d){P.iframes=0;hurtPlayer(d,'test');},
    killAll:function(){aliveEnemies().slice().forEach(function(e){
      if(!e.boss)killEnemy(e);});},
    damageBoss:function(d){var b=bossRef();if(b)damageEnemy(b,d,{});},
    giveItem:function(rar){P.inventory.push(makeItem(s.zone,rar));},
    openPanel:function(p){s.panel=p;},
    player:function(){return P;},
    travelTo:travelTo,startEndgame:startEndgame,
    dialogue:function(){return s.dialogue;},
    advanceDialogue:function(){if(s.dialogue){s.dialogue.idx++;
      if(s.dialogue.idx>=s.dialogue.lines.length)s.dialogue=null;}},
    tabRect:tabRect,mapNodePos:mapNodePos,atlasRect:atlasRect,
    travelBtn:travelBtn,story:function(){return STORY;},
    zones:function(){return ZONES;},
    groundY:groundY,genZone:genZone,
    props:function(){return props;},
    enemiesRaw:function(){return enemies;},
    giveUncut:function(kind,level){
      s.uncut.push({gemKind:kind||'skill',gemLevel:level||1});},
    openEngrave:openEngrave,engravePick:engravePick,
    engrave:function(){return s.engrave;},
    useSocketOrb:useSocketOrb,giveOrb:function(){P.orbs++;},
    heavyAttack:heavyAttack,
    lootRaw:function(){return loot;},
    dropLootFor:function(){var e=aliveEnemies()[0];
      if(e)dropLoot(e);},
    setTreeSearch:function(q){s.treeSearch=q;},
    hurtKind:function(d,kind){P.iframes=0;hurtPlayer(d,'test',kind);}
  }
};
}};
