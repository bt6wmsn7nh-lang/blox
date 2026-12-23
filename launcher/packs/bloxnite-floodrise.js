/* Bloxnite: Floodrise v1.0.0 — original flooded-island season.
   Inspired by flooded-map battle royale themes only. 100% original
   code/art/names/places/cosmetics. No Epic Games files, assets or servers.
   Matches are vs labelled BOTs. */
window.__LB_PACK__={id:'bloxnite-floodrise',version:'1.0.0',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
if(!isFinite(mouse.x))mouse.x=480; if(!isFinite(mouse.y))mouse.y=300;
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function dist(a,b){var dx=a.x-b.x,dy=a.y-b.y;return Math.sqrt(dx*dx+dy*dy)}
function rnd(a,b){return a+Math.random()*(b-a)}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
var WORLD=2400;
/* Original places on a flooded archipelago (no copied map/names). */
var POIS=[
 {n:'Lantern Cay',x:520,y:520,r:300,h:1.15,c:'#e7c873'},
 {n:'Tidebell Town',x:1200,y:430,r:330,h:1.0,c:'#d9b06c'},
 {n:'Gullroost Isle',x:1880,y:560,r:300,h:1.25,c:'#e7c873'},
 {n:'Brineworks',x:560,y:1250,r:320,h:.9,c:'#c9a86a'},
 {n:'The Sunken Crown',x:1200,y:1200,r:380,h:.72,c:'#b8a888'},
 {n:'Kelpmarket',x:1860,y:1280,r:320,h:.95,c:'#d9b06c'},
 {n:'Stormwatch Rock',x:620,y:1920,r:300,h:1.35,c:'#cbb27a'},
 {n:'Ferry Graveyard',x:1240,y:1900,r:330,h:.8,c:'#bfae8d'},
 {n:'Ember Atoll',x:1900,y:1940,r:290,h:1.1,c:'#e0aa6e'}];
function heightAt(x,y){var h=-.55;
 for(var i=0;i<POIS.length;i++){var p=POIS[i],dx=x-p.x,dy=y-p.y,d=Math.sqrt(dx*dx+dy*dy);
  if(d<p.r)h=Math.max(h,p.h*(1-d/p.r)-.25);}
 h+=Math.sin(x*.011)*Math.cos(y*.013)*.06; return h;}
var COSMETICS=[
 {id:'tide-runner',n:'Tide Runner',type:'Outfit',rarity:'Rare',price:0,c1:'#0e7490',c2:'#f59e0b',desc:'Sun-bleached rescue jacket with rope belt and tide gauges.'},
 {id:'shark-bait',n:'Sharkbait Captain',type:'Outfit',rarity:'Epic',price:150,c1:'#7f1d1d',c2:'#e7e5e4',desc:'Torn captain coat, tooth necklace, absolutely no fear.'},
 {id:'lantern-keeper',n:'Lantern Keeper',type:'Outfit',rarity:'Epic',price:150,c1:'#713f12',c2:'#fde68a',desc:'Oilskin cloak lit by a caged storm lantern.'},
 {id:'coral-queen',n:'Coral Regent',type:'Outfit',rarity:'Legendary',price:250,c1:'#831843',c2:'#fb7185',desc:'Living coral crown and pearl-scale armor.'},
 {id:'dinghy-glider',n:'Rescue Dinghy',type:'Glider',rarity:'Rare',price:100,c1:'#dc2626',c2:'#fff',desc:'Deploy a tiny inflatable boat. It mostly works.'},
 {id:'anchor-pick',n:'Anchorfall',type:'Pickaxe',rarity:'Epic',price:150,c1:'#334155',c2:'#38bdf8',desc:'A ship anchor on a chain, swung with confidence.'},
 {id:'buoy-bling',n:'Lucky Buoy',type:'Back Bling',rarity:'Rare',price:75,c1:'#ea580c',c2:'#fff',desc:'A bobbing buoy that rings softly in deep water.'},
 {id:'kelp-wrap',n:'Kelpweave Wrap',type:'Wrap',rarity:'Epic',price:100,c1:'#14532d',c2:'#4ade80',desc:'Woven kelp panels with drifting bubble decals.'}];
var save={coins:300,owned:['tide-runner'],equipped:'tide-runner',wins:0,matches:0,xp:0};
try{var raw=typeof localStorage!=='undefined'&&localStorage.getItem('bloxniteFloodrise');
 if(raw){var sv=JSON.parse(raw);for(var k in save)if(sv[k]!==undefined)save[k]=sv[k];}}catch(e){}
function persist(){try{if(typeof localStorage!=='undefined')localStorage.setItem('bloxniteFloodrise',JSON.stringify(save))}catch(e){}}
function outfit(){return COSMETICS.filter(function(c){return c.id===save.equipped})[0]||COSMETICS[0]}
var WEAPONS=[
 {n:'Harpoon Rifle',dmg:34,rate:.55,spd:900,rar:'Rare',col:'#38bdf8'},
 {n:'Scatter Cannon',dmg:11,rate:.85,spd:760,rar:'Epic',col:'#a855f7',pellets:6},
 {n:'Tide SMG',dmg:13,rate:.11,spd:840,rar:'Common',col:'#94a3b8'},
 {n:'Lantern Launcher',dmg:55,rate:1.1,spd:620,rar:'Legendary',col:'#f59e0b',boom:90},
 {n:'Charge Scattergun',dmg:9,rate:.9,spd:800,rar:'Epic',col:'#f472b6',pellets:8,charge:true},
 {n:'Signal Flare',dmg:6,rate:1.4,spd:700,rar:'Rare',col:'#fb923c',flare:true}];
var s={screen:'lobby',tab:'play',t:0,msg:'',msgT:0,won:false,feed:[]};
var p=null,bots=[],bullets=[],loot=[],boats=[],sharks=[],pools=[],builds=[],props=[],chests=[];
var storm={x:1200,y:1200,r:1650,tr:1650,phase:0,timer:35};
var water={level:.45,target:.45,timer:40,stage:0};
function msg(m){s.msg=m;s.msgT=3.4}
function feed(m){s.feed.unshift(m);if(s.feed.length>5)s.feed.pop()}
function landSpot(){for(var i=0;i<60;i++){var poi=pick(POIS),a=rnd(0,6.28),d=rnd(0,poi.r*.55);
 var x=poi.x+Math.cos(a)*d,y=poi.y+Math.sin(a)*d;
 if(heightAt(x,y)>water.level+.08)return{x:x,y:y};}return{x:1200,y:1200}}
function makeLoot(x,y,floating){var roll=Math.random();
 if(roll<.34)loot.push({x:x,y:y,kind:'weapon',w:Math.floor(rnd(0,WEAPONS.length)),bob:rnd(0,6),float:!!floating});
 else if(roll<.55)loot.push({x:x,y:y,kind:'shield',amt:25,bob:rnd(0,6),float:!!floating});
 else if(roll<.75)loot.push({x:x,y:y,kind:'mats',amt:60,bob:rnd(0,6),float:!!floating});
 else loot.push({x:x,y:y,kind:'med',amt:40,bob:rnd(0,6),float:!!floating});}
function resetMatch(){
 s.feed=[];bullets=[];loot=[];boats=[];sharks=[];pools=[];builds=[];props=[];chests=[];
 water={level:.45,target:.45,timer:40,stage:0};
 storm={x:1200,y:1200,r:1650,tr:1650,phase:0,timer:35};
 var sp=landSpot();
 p={x:sp.x,y:sp.y,vx:0,vy:0,hp:100,shield:0,mats:80,elims:0,alive:true,boat:null,air:0,
    weapons:[{w:2,ammo:60}],slot:0,cool:0,buildCool:0,angle:0,swim:false,charge:0,flareT:0,shark:null,protect:3};
 bots=[];
 for(var i=0;i<49;i++){var bpoi=POIS[i%POIS.length],ba2=rnd(0,6.28),bd2=rnd(40,bpoi.r*.6);var b={x:bpoi.x+Math.cos(ba2)*bd2,y:bpoi.y+Math.sin(ba2)*bd2};
  bots.push({x:b.x,y:b.y,vx:0,vy:0,hp:100,shield:rnd(0,50),alive:true,name:'BOT '+(i+1),
   tx:b.x,ty:b.y,cool:rnd(2.5,5),think:rnd(0,2),w:Math.floor(rnd(0,WEAPONS.length)),
   c:pick(['#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#8b5cf6','#ec4899'])});}
 for(var mi=0;mi<8;mi++){var mb=bots[mi];mb.marauder=true;mb.name='MARAUDER BOT '+(mi+1);
  mb.hp=150;mb.shield=75;mb.c='#111827';var mp=POIS[mi%POIS.length];mb.x=mp.x+rnd(-80,80);mb.y=mp.y+rnd(-80,80);}
 POIS.forEach(function(poi){for(var j=0;j<4;j++){var a=rnd(0,6.28),d=rnd(30,poi.r*.6);
   chests.push({x:poi.x+Math.cos(a)*d,y:poi.y+Math.sin(a)*d,open:false});}
  for(var k=0;k<9;k++){var a2=rnd(0,6.28),d2=rnd(20,poi.r*.85);
   var x=poi.x+Math.cos(a2)*d2,y=poi.y+Math.sin(a2)*d2;
   if(heightAt(x,y)>0)props.push({x:x,y:y,kind:Math.random()<.6?'palm':'rock',hp:60});}});
 for(var f=0;f<46;f++)makeLoot(rnd(150,WORLD-150),rnd(150,WORLD-150),true);
 for(var bt=0;bt<10;bt++){var bp=pick(POIS),ba=rnd(0,6.28);
  boats.push({x:bp.x+Math.cos(ba)*(bp.r+70),y:bp.y+Math.sin(ba)*(bp.r+70),vx:0,vy:0,ang:rnd(0,6.28),hp:220,rider:null});}
 for(var sh=0;sh<7;sh++)sharks.push({x:rnd(200,WORLD-200),y:rnd(200,WORLD-200),vx:0,vy:0,hp:160,ang:rnd(0,6.28),bite:0,alive:true});
 for(var wp=0;wp<6;wp++){var wpoi=pick(POIS),wa=rnd(0,6.28);
  pools.push({x:wpoi.x+Math.cos(wa)*(wpoi.r+120),y:wpoi.y+Math.sin(wa)*(wpoi.r+120),r:64,spin:rnd(0,6)});}
 msg('Floodrise: the island is flooded — water recedes all match. Boats, sharks, whirlpools!');
 hud('Bloxnite: Floodrise match vs 49 labelled BOTs. WASD move, mouse shoot, F wall, G ramp, E interact/boat.');
}
function aliveBots(){return bots.filter(function(b){return b.alive}).length}
function endMatch(won){if(s.screen==='results')return;s.won=won;s.screen='results';
 save.matches++;if(won)save.wins++;
 var earned=(won?150:25)+(p?p.elims*15:0);save.coins+=earned;save.xp+=won?500:120+p.elims*40;
 s.earned=earned;persist();
 hud(won?'Victory! +'+earned+' Coins':'Match over. +'+earned+' Coins');}
function hurt(ent,dmg,byPlayer,srcName){if(!ent.alive)return;if(ent===p&&p.protect>0&&srcName!=='storm')return;
 if(ent.shield>0){var ab=Math.min(ent.shield,dmg);ent.shield-=ab;dmg-=ab;}
 ent.hp-=dmg;
 if(ent.hp<=0){ent.alive=false;ent.hp=0;
  if(ent===p){feed('You were eliminated by '+(srcName||'the flood'));endMatch(false);}
  else{if(byPlayer&&p){p.elims++;feed('You eliminated '+ent.name);msg('Eliminated '+ent.name+'!');}
   else feed(ent.name+' eliminated by '+(srcName||'storm'));
   makeLoot(ent.x,ent.y,heightAt(ent.x,ent.y)<water.level);
   if(aliveBots()===0&&p&&p.alive)endMatch(true);}}}
function shoot(from,ang,wIdx,byPlayer,srcName,charge){var w=WEAPONS[wIdx],n=w.pellets||1;
 var cm=1+(charge||0)*1.6,spread=n>1?.14*(1-(charge||0)*.55):.015;
 for(var i=0;i<n;i++){var a=ang+rnd(-spread,spread);
  bullets.push({x:from.x+Math.cos(a)*22,y:from.y+Math.sin(a)*22,
   vx:Math.cos(a)*w.spd,vy:Math.sin(a)*w.spd,life:.85,dmg:w.dmg*cm*(byPlayer?1:.5),byPlayer:!!byPlayer,
   src:srcName||'BOT',boom:w.boom||0,col:w.col,flare:!!w.flare});}}
function interact(){if(!p||!p.alive)return;
 if(p.boat){p.boat.rider=null;p.x=p.boat.x+34;p.y=p.boat.y;p.boat=null;msg('Left the boat');return;}
 if(p.shark){p.shark.rider=null;p.x=p.shark.x+40;p.y=p.shark.y;p.shark=null;msg('Let go of the shark');return;}
 var nearBoat=null,nearShark=null;
 boats.forEach(function(bb){if(!bb.rider&&dist(p,bb)<58&&(!nearBoat||dist(p,bb)<dist(p,nearBoat)))nearBoat=bb;});
 sharks.forEach(function(sk){if(sk.alive&&!sk.rider&&dist(p,sk)<74&&(!nearShark||dist(p,sk)<dist(p,nearShark)))nearShark=sk;});
 if(nearShark&&(!nearBoat||dist(p,nearShark)<dist(p,nearBoat))){
  p.shark=nearShark;nearShark.rider=p;msg('🦈 Riding a shark! WASD steer, Shift boost, E let go');return;}
 for(var i=0;i<boats.length;i++){if(dist(p,boats[i])<58&&!boats[i].rider){
  p.boat=boats[i];boats[i].rider=p;msg('Driving! WASD steer, Shift boost, E exit');return;}}
 for(var j=0;j<chests.length;j++){var c=chests[j];
  if(!c.open&&dist(p,c)<52){c.open=true;makeLoot(c.x+24,c.y,false);makeLoot(c.x-24,c.y+10,false);
   p.mats+=40;msg('Chest opened! +40 mats');return;}}
 for(var k=0;k<props.length;k++){var pr=props[k];
  if(pr.hp>0&&dist(p,pr)<56){pr.hp-=30;p.mats+=18;msg('Harvested +18 mats');
   if(pr.hp<=0)feed('');return;}}}
function buildPiece(kind){if(!p||p.buildCool>0)return;
 if(p.mats<10){msg('Need 10 mats to build — harvest palms/rocks (E)');return;}
 p.mats-=10;p.buildCool=.28;
 var bx=p.x+Math.cos(p.angle)*52,by=p.y+Math.sin(p.angle)*52;
 builds.push({x:bx,y:by,kind:kind,hp:kind==='wall'?180:130,ang:p.angle});}
var prevKeys={};
function pressed(k){var now=!!keys[k],was=!!prevKeys[k];prevKeys[k]=now;return now&&!was}
function updatePlayer(dt){if(!p.alive)return;
 p.cool-=dt;p.buildCool-=dt;if(p.protect>0)p.protect-=dt;
 var mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
 var my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 var ml=Math.sqrt(mx*mx+my*my)||1;mx/=ml;my/=ml;
 p.angle=Math.atan2(mouse.y-H/2,mouse.x-W/2);
 p.swim=heightAt(p.x,p.y)<water.level&&!p.boat&&!p.shark&&p.air<=0;
 if(p.shark){var sk2=p.shark,sboost=keys.shift?1.8:1;
  if(mx||my){var sta=Math.atan2(my,mx);var sda=((sta-sk2.ang+Math.PI*3)%(Math.PI*2))-Math.PI;
   sk2.ang+=clamp(sda,-2.8*dt,2.8*dt);}
  sk2.vx+=Math.cos(sk2.ang)*640*sboost*dt;sk2.vy+=Math.sin(sk2.ang)*640*sboost*dt;
  sk2.vx*=.955;sk2.vy*=.955;sk2.x=clamp(sk2.x+sk2.vx*dt,30,WORLD-30);sk2.y=clamp(sk2.y+sk2.vy*dt,30,WORLD-30);
  p.x=sk2.x;p.y=sk2.y;
  bots.forEach(function(bb){if(bb.alive&&dist(sk2,bb)<52&&sk2.bite<=0){sk2.bite=.9;hurt(bb,24,true,'your shark');msg('🦈 Shark bite!');}});
 }else if(p.boat){var b=p.boat,boost=keys.shift?1.9:1;
  if(mx||my){var ta=Math.atan2(my,mx);var da=((ta-b.ang+Math.PI*3)%(Math.PI*2))-Math.PI;
   b.ang+=clamp(da,-2.4*dt,2.4*dt);
   b.vx+=Math.cos(b.ang)*520*boost*dt;b.vy+=Math.sin(b.ang)*520*boost*dt;}
  b.vx*=.965;b.vy*=.965;b.x=clamp(b.x+b.vx*dt,30,WORLD-30);b.y=clamp(b.y+b.vy*dt,30,WORLD-30);
  p.x=b.x;p.y=b.y;
  if(heightAt(b.x,b.y)>water.level+.35){b.vx*=.8;b.vy*=.8;}
 }else{
  var spd=p.air>0?330:(p.swim?105:(keys.shift?265:205));
  p.x=clamp(p.x+mx*spd*dt,20,WORLD-20);p.y=clamp(p.y+my*spd*dt,20,WORLD-20);
  if(p.air>0)p.air-=dt;
 }
 if(pressed('e'))interact();
 if(pressed('f'))buildPiece('wall');
 if(pressed('g'))buildPiece('ramp');
 if(pressed('v')){var nb=null,nd=110;builds.forEach(function(bd){var d=dist(p,bd);if(d<nd){nd=d;nb=bd;}});
  if(nb){if(nb.kind==='wall'){nb.kind='window';nb.hp=Math.min(nb.hp,90);msg('✏️ Edited wall → window (shoot through it)');}
   else if(nb.kind==='window'){nb.kind='wall';nb.hp=180;msg('✏️ Edited window → wall');}
   else{nb.ang+=Math.PI/4;msg('✏️ Rotated ramp');}}
  else msg('No build nearby to edit (V)');}
 if(pressed('1')&&p.weapons[0])p.slot=0;
 if(pressed('2')&&p.weapons[1])p.slot=1;
 if(pressed('3')&&p.weapons[2])p.slot=2;
 var curW=p.weapons[p.slot];
 if(curW&&WEAPONS[curW.w].charge&&mouse.down&&p.cool<=0){p.charge=clamp(p.charge+dt*1.4,0,1);}
 else if(curW&&WEAPONS[curW.w].charge&&!mouse.down&&p.charge>0){
  if(curW.ammo>0){shoot(p,p.angle,curW.w,true,'You',p.charge);curW.ammo--;p.cool=WEAPONS[curW.w].rate;
   msg(p.charge>.85?'💥 FULL CHARGE blast!':'Charge blast');}
  p.charge=0;}
 else if(mouse.down&&p.cool<=0){var cur=p.weapons[p.slot];
  if(cur&&cur.ammo>0){shoot(p,p.angle,cur.w,true,'You');cur.ammo--;p.cool=WEAPONS[cur.w].rate;
   if(WEAPONS[cur.w].flare){p.flareT=12;msg('🎆 Flare up — nearby BOTs marked on minimap!');}}
  else if(cur){msg('Out of ammo — grab floating loot');p.cool=.4;}}
 if(p.flareT>0)p.flareT-=dt;
 /* whirlpools launch you into a glide */
 if(!p.boat&&p.air<=0)for(var i=0;i<pools.length;i++){var wp=pools[i];
  if(dist(p,wp)<wp.r){p.air=2.6;p.x+=Math.cos(p.angle)*4;p.y+=Math.sin(p.angle)*4;
   msg('Whirlpool launch! Glide!');break;}}
 /* loot pickup */
 for(var j=loot.length-1;j>=0;j--){var L=loot[j];
  if(dist(p,L)<40){loot.splice(j,1);
   if(L.kind==='weapon'){var ex=p.weapons.filter(function(x){return x.w===L.w})[0];
    if(ex)ex.ammo+=40;else if(p.weapons.length<3){p.weapons.push({w:L.w,ammo:40});p.slot=p.weapons.length-1;}
    else{p.weapons[p.slot]={w:L.w,ammo:40};}
    msg('Picked up '+WEAPONS[L.w].n+' ('+WEAPONS[L.w].rar+')');}
   else if(L.kind==='shield'){p.shield=clamp(p.shield+L.amt,0,100);msg('+'+L.amt+' shield');}
   else if(L.kind==='mats'){p.mats+=L.amt;msg('+'+L.amt+' mats');}
   else{p.hp=clamp(p.hp+L.amt,0,100);msg('+'+L.amt+' health');}}}
 var sd=Math.sqrt((p.x-storm.x)*(p.x-storm.x)+(p.y-storm.y)*(p.y-storm.y));
 if(sd>storm.r){p.stormTick=(p.stormTick||0)+dt;if(p.stormTick>1){p.stormTick=0;hurt(p,4,false,'storm');msg('Get to the circle!');}}
}
function updateBots(dt){bots.forEach(function(b){if(!b.alive)return;
 b.cool-=dt;b.think-=dt;
 var sd=Math.sqrt((b.x-storm.x)*(b.x-storm.x)+(b.y-storm.y)*(b.y-storm.y));
 if(sd>storm.r){b.hp-=3.2*dt;if(b.hp<=0){hurt(b,999,false,'storm');return;}}
 if(b.think<=0){b.think=rnd(.6,1.8);
  if(sd>storm.r*.8){b.tx=storm.x+rnd(-storm.r*.4,storm.r*.4);b.ty=storm.y+rnd(-storm.r*.4,storm.r*.4);}
  else if(p&&p.alive&&dist(b,p)<520&&Math.random()<.7){b.tx=p.x+rnd(-160,160);b.ty=p.y+rnd(-160,160);}
  else{var t=landSpot();b.tx=t.x;b.ty=t.y;}}
 var dx=b.tx-b.x,dy=b.ty-b.y,d=Math.sqrt(dx*dx+dy*dy)||1;
 var swim=heightAt(b.x,b.y)<water.level,spd=swim?85:165;
 if(d>24){b.x+=dx/d*spd*dt;b.y+=dy/d*spd*dt;}
 b.x=clamp(b.x,20,WORLD-20);b.y=clamp(b.y,20,WORLD-20);
 if(p&&p.alive&&b.cool<=0){var pd=dist(b,p);
  if(pd<(b.marauder?480:400)&&Math.random()<.7){var ang=Math.atan2(p.y-b.y,p.x-b.x)+rnd(-.14,.14);
   shoot(b,ang,b.w,false,b.name);b.cool=WEAPONS[b.w].rate*(b.marauder?rnd(1.8,2.8):rnd(2.4,4.2));}
  else if(pd<700)b.cool=.5;}
 /* bot vs bot attrition so the match ends */
 if(Math.random()<dt*.012){var others=bots.filter(function(o){return o.alive&&o!==b});
  if(others.length){var v=pick(others);hurt(v,rnd(18,42),false,b.name);}}
});}
function updateWorld(dt){
 water.timer-=dt;
 if(water.timer<=0&&water.stage<4){water.timer=42;water.stage++;
  water.target=[.45,.34,.23,.12,.02][water.stage];
  msg('🌊 The flood recedes (stage '+water.stage+'/4) — new land, roads and loot exposed!');}
 water.level+=(water.target-water.level)*Math.min(1,dt*.035);
 storm.timer-=dt;
 if(storm.timer<=0&&storm.phase<6){storm.phase++;storm.timer=32;
  storm.tr=Math.max(220,storm.r*.62);
  storm.x=clamp(storm.x+rnd(-300,300),storm.tr,WORLD-storm.tr);
  storm.y=clamp(storm.y+rnd(-300,300),storm.tr,WORLD-storm.tr);
  msg('Storm shrinking! Phase '+storm.phase);}
 storm.r+=(storm.tr-storm.r)*Math.min(1,dt*.045);
 pools.forEach(function(wp){wp.spin+=dt*2.2});
 sharks.forEach(function(sh){if(!sh.alive||sh.rider){if(sh.bite>0)sh.bite-=dt;return;}sh.bite-=dt;
  var target=null,best=560;
  if(p&&p.alive&&(p.swim||p.boat)){var d=dist(sh,p);if(d<best){best=d;target=p;}}
  bots.forEach(function(b){if(b.alive&&heightAt(b.x,b.y)<water.level){var d2=dist(sh,b);if(d2<best){best=d2;target=b;}}});
  if(target){var ta=Math.atan2(target.y-sh.y,target.x-sh.x);
   var da=((ta-sh.ang+Math.PI*3)%(Math.PI*2))-Math.PI;
   sh.ang+=clamp(da,-1.7*dt,1.7*dt);
   sh.vx+=Math.cos(sh.ang)*300*dt;sh.vy+=Math.sin(sh.ang)*300*dt;
   if(best<46&&sh.bite<=0){sh.bite=1.1;
    if(target.boat){target.boat.hp-=26;msg('🦈 Shark biting your boat!');if(target.boat.hp<=0){target.boat.rider=null;target.boat=null;msg('Your boat sank! Swim!');}}
    else hurt(target,16,false,'a shark');}}
  else{sh.ang+=Math.sin(s.t*.4+sh.x)*dt*.5;
   sh.vx+=Math.cos(sh.ang)*120*dt;sh.vy+=Math.sin(sh.ang)*120*dt;}
  sh.vx*=.97;sh.vy*=.97;sh.x=clamp(sh.x+sh.vx*dt,40,WORLD-40);sh.y=clamp(sh.y+sh.vy*dt,40,WORLD-40);
  if(heightAt(sh.x,sh.y)>water.level+.15){sh.ang+=2.4*dt;sh.vx*=.9;sh.vy*=.9;}});
 boats.forEach(function(b){if(!b.rider){b.x+=Math.sin(s.t*.5+b.y)*6*dt;b.y+=Math.cos(s.t*.4+b.x)*6*dt;}});
 for(var i=bullets.length-1;i>=0;i--){var bl=bullets[i];
  bl.x+=bl.vx*dt;bl.y+=bl.vy*dt;bl.life-=dt;var dead=bl.life<=0;
  if(!dead)for(var j=0;j<builds.length;j++){var bd=builds[j];
   if(bd.kind!=='window'&&Math.abs(bl.x-bd.x)<30&&Math.abs(bl.y-bd.y)<30){bd.hp-=bl.dmg;dead=true;
    if(bd.hp<=0)builds.splice(j,1);break;}}
  if(!dead&&bl.byPlayer){for(var k=0;k<bots.length;k++){var b2=bots[k];
    if(b2.alive&&dist(bl,b2)<24){hurt(b2,bl.dmg,true,'You');dead=true;break;}}
   if(!dead)for(var m=0;m<sharks.length;m++){var sh2=sharks[m];
    if(sh2.alive&&dist(bl,sh2)<34){sh2.hp-=bl.dmg;dead=true;
     if(sh2.hp<=0){sh2.alive=false;feed('You defeated a loot shark!');makeLoot(sh2.x,sh2.y,true);makeLoot(sh2.x+30,sh2.y,true);msg('🦈 Loot shark defeated — grab the loot!');}
     break;}}}
  if(!dead&&!bl.byPlayer&&p&&p.alive&&dist(bl,p)<24){hurt(p,bl.dmg,false,bl.src);dead=true;}
  if(dead){if(bl.boom){bots.forEach(function(b3){if(b3.alive&&dist(bl,b3)<bl.boom)hurt(b3,bl.dmg*.7,bl.byPlayer,bl.src)});
    if(p&&p.alive&&dist(bl,p)<bl.boom&&!bl.byPlayer)hurt(p,bl.dmg*.7,false,bl.src);}
   bullets.splice(i,1);}}
}
function updateMatch(dt){updatePlayer(dt);updateBots(dt);updateWorld(dt);
 if(p&&p.alive&&aliveBots()===0)endMatch(true);}
/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
 ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function txt(t,x,y,size,col,align,weight){ctx.fillStyle=col||'#fff';
 ctx.font=(weight||'700')+' '+size+'px system-ui,sans-serif';ctx.textAlign=align||'left';
 ctx.fillText(t,x,y);ctx.textAlign='left';}
var clickZones=[];
function btn(x,y,w,h,label,opts){opts=opts||{};
 ctx.fillStyle=opts.col||'rgba(14,116,144,.92)';rr(x,y,w,h,12);ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.stroke();
 txt(label,x+w/2,y+h/2+(opts.fs||17)/3,opts.fs||17,opts.fg||'#fff','center','900');
 clickZones.push({x:x,y:y,w:w,h:h,fn:opts.fn});return false;}
function handleClicks(){if(!mouse.down||mouse._held)return;mouse._held=true;
 for(var i=0;i<clickZones.length;i++){var z=clickZones[i];
  if(mouse.x>=z.x&&mouse.x<=z.x+z.w&&mouse.y>=z.y&&mouse.y<=z.y+z.h){if(z.fn)z.fn();return;}}}
function drawChar(x,y,scale,c1,c2,label,ang){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,20,16,6,0,0,7);ctx.fill();
 ctx.fillStyle=c2;rr(-9,4,7,16,3);ctx.fill();rr(2,4,7,16,3);ctx.fill();
 ctx.fillStyle=c1;rr(-12,-16,24,24,7);ctx.fill();
 ctx.fillStyle='#f2c79b';ctx.beginPath();ctx.arc(0,-24,10,0,7);ctx.fill();
 ctx.fillStyle=c2;ctx.beginPath();ctx.arc(0,-28,10,Math.PI,0);ctx.fill();
 if(ang!==undefined){ctx.rotate(ang);ctx.fillStyle='#1f2937';rr(8,-3,24,6,3);ctx.fill();}
 ctx.restore();
 if(label)txt(label,x,y-44*scale,11,'#fff','center','800');}
function drawLobby(){clickZones=[];
 var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#082f49');g.addColorStop(.55,'#0e7490');g.addColorStop(1,'#164e63');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba(56,189,248,.25)';
 for(var i=0;i<5;i++){ctx.beginPath();
  for(var x=0;x<=W;x+=24){var y=470+i*26+Math.sin(x*.02+s.t*1.6+i)*9;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
  ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();}
 txt('BLOXNITE',70,92,54,'#fff','left','900');
 txt('FLOODRISE',70,142,54,'#fde68a','left','900');
 txt('Original flooded-island season · boats · sharks · whirlpools',70,172,17,'#bae6fd');
 txt('🪙 '+save.coins+' Coins   🏆 '+save.wins+' wins   ⭐ Level '+(1+Math.floor(save.xp/500)),70,202,16,'#fff');
 var o=outfit();drawChar(760,300,3.4,o.c1,o.c2,null,undefined);
 txt(o.n,760,432,20,'#fff','center','900');txt(o.type+' · '+o.rarity,760,456,14,'#bae6fd','center');
 ['play','locker','shop'].forEach(function(tab,i){
  btn(70+i*150,230,138,44,tab.toUpperCase(),{col:s.tab===tab?'#f59e0b':'rgba(8,47,73,.85)',
   fg:s.tab===tab?'#451a03':'#fff',fn:function(){s.tab=tab;}});});
 if(s.tab==='play'){
  txt('The island flooded. Water recedes all match —',70,318,17,'#e0f2fe');
  txt('swim, drive boats, dodge loot sharks, ride whirlpools,',70,344,17,'#e0f2fe');
  txt('build cover, grab floating loot, outrun the storm.',70,370,17,'#e0f2fe');
  txt('41 BOTs + 8 marauder BOTs · charge scattergun · flare marks · ride sharks · V edits builds',70,402,14,'#bae6fd');
  btn(70,430,300,64,'▶  DROP IN',{col:'#22c55e',fg:'#052e16',fs:24,fn:function(){resetMatch();s.screen='match';}});
 }else{
  var list=s.tab==='locker'?COSMETICS.filter(function(c){return save.owned.indexOf(c.id)>=0}):COSMETICS;
  list.slice(0,8).forEach(function(c,i){var x=70+(i%4)*128,y=300+Math.floor(i/4)*118;
   ctx.fillStyle='rgba(8,47,73,.88)';rr(x,y,118,108,12);ctx.fill();
   ctx.strokeStyle=save.equipped===c.id?'#f59e0b':'rgba(255,255,255,.25)';ctx.stroke();
   drawChar(x+59,y+52,1.15,c.c1,c.c2,null,undefined);
   txt(c.n,x+59,y+92,11,'#fff','center','800');
   var owned=save.owned.indexOf(c.id)>=0;
   txt(s.tab==='locker'?(save.equipped===c.id?'EQUIPPED':'Equip'):(owned?'OWNED':'🪙 '+c.price),
    x+59,y+104,10,owned?'#4ade80':'#fde68a','center','800');
   clickZones.push({x:x,y:y,w:118,h:108,fn:function(){
    if(save.owned.indexOf(c.id)>=0){save.equipped=c.id;persist();msg('Equipped '+c.n);}
    else if(save.coins>=c.price){save.coins-=c.price;save.owned.push(c.id);save.equipped=c.id;persist();msg('Bought '+c.n+'!');}
    else msg('Not enough Coins — win matches to earn more');}});});
  if(s.tab==='shop')txt('Item Shop — original Floodrise cosmetics, Coins earn-only',70,292,14,'#bae6fd');
 }
 if(s.msgT>0)txt(s.msg,480,566,16,'#fde68a','center','800');
 handleClicks();}
function drawMatch(){clickZones=[];
 var camX=clamp(p.x-W/2,0,WORLD-W),camY=clamp(p.y-H/2,0,WORLD-H);
 function SX(x){return x-camX}function SY(y){return y-camY}
 /* water */
 var wg=ctx.createLinearGradient(0,0,0,H);wg.addColorStop(0,'#0369a1');wg.addColorStop(1,'#075985');
 ctx.fillStyle=wg;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='rgba(186,230,253,.35)';ctx.lineWidth=2;
 for(var wy=0;wy<H;wy+=46){ctx.beginPath();
  for(var wx=0;wx<=W;wx+=32){var yy=wy+Math.sin(wx*.03+s.t*2+wy)*4;wx===0?ctx.moveTo(wx,yy):ctx.lineTo(wx,yy);}ctx.stroke();}
 /* islands: dry part shrinks as water.level rises */
 POIS.forEach(function(poi){var dryR=poi.r*clamp(1-(water.level+.25)/(poi.h+.25),.12,1);
  ctx.fillStyle='rgba(125,211,252,.28)';ctx.beginPath();ctx.arc(SX(poi.x),SY(poi.y),poi.r*.92,0,7);ctx.fill();
  ctx.fillStyle=poi.c;ctx.beginPath();ctx.arc(SX(poi.x),SY(poi.y),dryR,0,7);ctx.fill();
  ctx.fillStyle='#65a30d';ctx.beginPath();ctx.arc(SX(poi.x),SY(poi.y),dryR*.68,0,7);ctx.fill();
  txt(poi.n,SX(poi.x),SY(poi.y)-dryR-8,14,'rgba(255,255,255,.9)','center','900');});
 /* whirlpools */
 pools.forEach(function(wp){ctx.save();ctx.translate(SX(wp.x),SY(wp.y));
  for(var r=wp.r;r>8;r-=13){ctx.strokeStyle='rgba(224,242,254,'+(0.25+ (wp.r-r)/wp.r*.6)+')';
   ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,r,wp.spin+r*.05,wp.spin+r*.05+4.2);ctx.stroke();}
  ctx.restore();txt('🌀',SX(wp.x),SY(wp.y)+6,20,'#fff','center');});
 /* props/chests/loot */
 props.forEach(function(pr){if(pr.hp<=0)return;var x=SX(pr.x),y=SY(pr.y);
  if(x<-40||y<-40||x>W+40||y>H+40)return;
  if(pr.kind==='palm'){ctx.strokeStyle='#92400e';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y+14);ctx.lineTo(x+4,y-16);ctx.stroke();
   ctx.strokeStyle='#16a34a';ctx.lineWidth=4;
   for(var a=0;a<5;a++){ctx.beginPath();ctx.moveTo(x+4,y-16);
    ctx.quadraticCurveTo(x+4+Math.cos(a*1.26)*22,y-30,x+4+Math.cos(a*1.26)*32,y-14);ctx.stroke();}}
  else{ctx.fillStyle='#78716c';ctx.beginPath();ctx.arc(x,y,15,0,7);ctx.fill();
   ctx.fillStyle='#a8a29e';ctx.beginPath();ctx.arc(x-5,y-5,8,0,7);ctx.fill();}});
 chests.forEach(function(c){var x=SX(c.x),y=SY(c.y);
  ctx.fillStyle=c.open?'#57534e':'#b45309';rr(x-17,y-12,34,24,5);ctx.fill();
  ctx.fillStyle='#fde68a';rr(x-4,y-4,8,10,2);ctx.fill();
  if(!c.open)txt('✨',x,y-20+Math.sin(s.t*3)*3,14,'#fff','center');});
 loot.forEach(function(L){var x=SX(L.x),y=SY(L.y)+Math.sin(s.t*2.4+L.bob)*4;
  if(x<-30||y<-30||x>W+30||y>H+30)return;
  ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(x,y+12,18,5,0,0,7);ctx.fill();
  var icon=L.kind==='weapon'?'🔫':L.kind==='shield'?'🛡️':L.kind==='mats'?'🪵':'💊';
  txt(icon,x,y+6,20,'#fff','center');
  if(L.kind==='weapon')txt(WEAPONS[L.w].n,x,y+26,10,WEAPONS[L.w].col,'center','800');});
 /* builds */
 builds.forEach(function(b){ctx.save();ctx.translate(SX(b.x),SY(b.y));ctx.rotate(b.ang);
  ctx.fillStyle=b.kind==='wall'?'rgba(180,83,9,.95)':b.kind==='window'?'rgba(180,83,9,.55)':'rgba(217,119,6,.9)';
  if(b.kind==='ramp')rr(-30,-30,60,60,4);else rr(-8,-34,16,68,4);
  ctx.fill();ctx.strokeStyle='rgba(255,255,255,.5)';ctx.stroke();ctx.restore();});
 /* boats */
 boats.forEach(function(b){ctx.save();ctx.translate(SX(b.x),SY(b.y));ctx.rotate(b.ang);
  ctx.fillStyle='#dc2626';ctx.beginPath();ctx.moveTo(38,0);ctx.lineTo(10,-17);ctx.lineTo(-34,-15);
  ctx.lineTo(-40,0);ctx.lineTo(-34,15);ctx.lineTo(10,17);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f8fafc';rr(-22,-11,38,22,6);ctx.fill();
  ctx.fillStyle='#0ea5e9';rr(-14,-8,20,16,4);ctx.fill();ctx.restore();
  if(!b.rider&&dist(p,b)<90)txt('E — drive boat',SX(b.x),SY(b.y)-34,13,'#fde68a','center','900');});
 /* sharks */
 sharks.forEach(function(sh){if(!sh.alive)return;ctx.save();ctx.translate(SX(sh.x),SY(sh.y));ctx.rotate(sh.ang);
  ctx.fillStyle='#64748b';ctx.beginPath();ctx.ellipse(0,0,42,15,0,0,7);ctx.fill();
  ctx.beginPath();ctx.moveTo(-38,0);ctx.lineTo(-58,-18);ctx.lineTo(-54,0);ctx.lineTo(-58,18);ctx.closePath();ctx.fill();
  ctx.fillStyle='#475569';ctx.beginPath();ctx.moveTo(-4,-6);ctx.lineTo(8,-26);ctx.lineTo(16,-4);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.ellipse(16,4,22,8,0,0,7);ctx.fill();
  ctx.restore();txt(sh.rider?'🦈 you are riding this shark':'🦈 loot shark · E to ride',SX(sh.x),SY(sh.y)-34,11,'#fecaca','center','800');});
 /* bots + player */
 bots.forEach(function(b){if(!b.alive)return;var x=SX(b.x),y=SY(b.y);
  if(x<-50||y<-60||x>W+50||y>H+50)return;
  var swim=heightAt(b.x,b.y)<water.level;
  drawChar(x,y+(swim?8:0),swim?.8:1,b.c,'#1f2937',b.name,undefined);
  ctx.fillStyle='rgba(0,0,0,.5)';rr(x-22,y-40,44,6,3);ctx.fill();
  ctx.fillStyle='#4ade80';rr(x-22,y-40,44*clamp(b.hp/100,0,1),6,3);ctx.fill();});
 bullets.forEach(function(bl){ctx.fillStyle=bl.col;ctx.beginPath();ctx.arc(SX(bl.x),SY(bl.y),4,0,7);ctx.fill();});
 if(p.alive){var o=outfit(),px=SX(p.x),py=SY(p.y)-(p.air>0?46:0);
  if(p.air>0){ctx.fillStyle=o.c2;ctx.beginPath();ctx.arc(px,py-38,34,Math.PI,0);ctx.fill();
   txt('🪂 gliding',px,py-84,12,'#fff','center','800');}
  drawChar(px,py+(p.swim?8:0),p.swim?.85:1.05,o.c1,o.c2,'You',p.angle);}
 /* storm wall */
 ctx.strokeStyle='rgba(168,85,247,.9)';ctx.lineWidth=5;
 ctx.beginPath();ctx.arc(SX(storm.x),SY(storm.y),storm.r,0,7);ctx.stroke();
 ctx.fillStyle='rgba(88,28,135,.18)';ctx.beginPath();
 ctx.rect(0,0,W,H);ctx.arc(SX(storm.x),SY(storm.y),storm.r,0,7,true);ctx.fill('evenodd');
 /* HUD */
 ctx.fillStyle='rgba(8,47,73,.82)';rr(14,14,300,86,12);ctx.fill();
 txt('❤️ '+Math.ceil(p.hp)+'   🛡️ '+Math.ceil(p.shield)+'   🪵 '+p.mats,26,42,17,'#fff');
 ctx.fillStyle='#334155';rr(26,52,260,12,6);ctx.fill();
 ctx.fillStyle='#ef4444';rr(26,52,260*clamp(p.hp/100,0,1),12,6);ctx.fill();
 ctx.fillStyle='#38bdf8';rr(26,68,260*clamp(p.shield/100,0,1),9,5);ctx.fill();
 var cur=p.weapons[p.slot];
 txt(cur?WEAPONS[cur.w].n+' · '+cur.ammo+' ammo':'No weapon',26,94,14,cur?WEAPONS[cur.w].col:'#fff');
 ctx.fillStyle='rgba(8,47,73,.82)';rr(W-214,14,200,86,12);ctx.fill();
 txt('👥 '+(aliveBots()+1)+' alive · 🎯 '+p.elims,W-114,42,16,'#fff','center','900');
 txt('⛈️ phase '+storm.phase+' · '+Math.ceil(storm.timer)+'s',W-114,66,14,'#d8b4fe','center');
 var wl=clamp((water.level-.02)/.43,0,1);
 txt('🌊 flood receding · stage '+water.stage+'/4',W-114,88,13,'#bae6fd','center');
 ctx.fillStyle='#164e63';rr(W-190,92,152,6,3);ctx.fill();
 ctx.fillStyle='#38bdf8';rr(W-190,92,152*wl,6,3);ctx.fill();
 /* minimap */
 var mm=132,mx=W-mm-14,my=H-mm-14;
 ctx.fillStyle='rgba(3,105,161,.9)';rr(mx,my,mm,mm,10);ctx.fill();
 POIS.forEach(function(poi){ctx.fillStyle='#e7c873';ctx.beginPath();
  ctx.arc(mx+poi.x/WORLD*mm,my+poi.y/WORLD*mm,poi.r/WORLD*mm*.45,0,7);ctx.fill();});
 ctx.strokeStyle='#c084fc';ctx.lineWidth=2;ctx.beginPath();
 ctx.arc(mx+storm.x/WORLD*mm,my+storm.y/WORLD*mm,storm.r/WORLD*mm,0,7);ctx.stroke();
 if(p.flareT>0){ctx.fillStyle='#fb923c';bots.forEach(function(bb){if(bb.alive&&dist(bb,p)<900){
  ctx.beginPath();ctx.arc(mx+bb.x/WORLD*mm,my+bb.y/WORLD*mm,3,0,7);ctx.fill();}});}
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(mx+p.x/WORLD*mm,my+p.y/WORLD*mm,4,0,7);ctx.fill();
 if(p.charge>0){ctx.fillStyle='rgba(8,47,73,.85)';rr(380,H-96,200,18,9);ctx.fill();
  ctx.fillStyle=p.charge>.85?'#f472b6':'#f59e0b';rr(384,H-92,192*p.charge,10,5);ctx.fill();
  txt('CHARGE',480,H-102,11,'#fff','center','900');}
 s.feed.forEach(function(f,i){txt(f,16,124+i*19,13,'rgba(255,255,255,.92)');});
 if(s.msgT>0){ctx.fillStyle='rgba(8,47,73,.85)';rr(230,H-52,500,36,10);ctx.fill();
  txt(s.msg,480,H-28,15,'#fde68a','center','800');}
 txt('WASD · mouse shoot (hold = charge scattergun) · F wall · G ramp · V edit · E boat/shark/chest · 1-3 weapons',16,H-14,12,'rgba(255,255,255,.75)');}
function drawResults(){clickZones=[];
 var g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,s.won?'#14532d':'#082f49');g.addColorStop(1,'#0c4a6e');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 txt(s.won?'🏆 FLOODRISE CHAMPION!':'🌊 The flood got you',480,170,44,'#fff','center','900');
 txt('#'+(aliveBots()+1)+' of 50 · '+p.elims+' eliminations · +'+(s.earned||0)+' Coins',480,222,20,'#bae6fd','center');
 var o=outfit();drawChar(480,330,2.6,o.c1,o.c2,null,undefined);
 btn(250,450,210,56,'▶ PLAY AGAIN',{col:'#22c55e',fg:'#052e16',fs:19,fn:function(){resetMatch();s.screen='match';}});
 btn(500,450,210,56,'LOBBY / LOCKER',{fs:17,fn:function(){s.screen='lobby';s.tab='locker';}});
 handleClicks();}
function step(dt){dt=clamp(dt||0.016,0,0.05);s.t+=dt;if(s.msgT>0)s.msgT-=dt;
 if(!mouse.down)mouse._held=false;
 if(s.screen==='match'&&p&&p.alive)updateMatch(dt);
 else if(s.screen==='match'&&p&&!p.alive&&s.screen!=='results')endMatch(false);}
function draw(){if(!ctx)return;
 if(s.screen==='lobby')drawLobby();
 else if(s.screen==='results')drawResults();
 else drawMatch();}
hud('Bloxnite: Floodrise — original flooded-island season. Play, Locker, Item Shop.');
try{if(api.presence)api.presence('bloxnite-floodrise','In lobby');}catch(e){}
return{step:step,draw:draw,state:function(){return{over:s.screen==='results',won:s.won,screen:s.screen,
 alive:p?aliveBots()+1:50,elims:p?p.elims:0,hp:p?p.hp:100,water:water.level,
 debug:{pois:POIS.length,bots:bots.length,boats:boats.length,sharks:sharks.filter(function(x){return x.alive}).length,
  pools:pools.length,bullets:bullets.length,loot:loot.length,chests:chests.length,builds:builds.length,cosmetics:COSMETICS.length}}},
 _test:{resetMatch:resetMatch,save:save,interact:interact,buildPiece:buildPiece,hurt:hurt,
  get p(){return p},get bots(){return bots},get boats(){return boats},get sharks(){return sharks},
  get water(){return water},get storm(){return storm},
  setScreen:function(v){s.screen=v},endMatch:endMatch,heightAt:heightAt}};
}};
