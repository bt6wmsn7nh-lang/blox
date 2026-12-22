/* Lumiblox 3D game pack apex-drift v1.0.5 - original code/art (c) Jeffery.
   Apex Drift: original hero battle-royale. Slide, ziplines, wall-climb,
   legend abilities (Q Drift Dash / Z Rift Dome), respawn beacons, a
   shrinking ring, loot + shield cells, labelled BOT squads.
   Last squad standing wins. No third-party assets/names. */
window.__LB_PACK__={id:'apex-drift',version:'1.0.5',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}

/* ---- graphics quality: launcher Settings passes api.graphics
   {quality,renderScale,shadows,post,particles}; fallback localStorage
   'lumibloxGraphics56' (same shape or a quality string); default high ---- */
var GFX={quality:'high',renderScale:1,shadows:true,post:true,particles:1};
var gfxLastCheck=0,gfxAppliedScale=0;
function gfxPreset(q){return q==='low'?{renderScale:.65,shadows:false,post:false,particles:.25}
 :q==='medium'?{renderScale:.85,shadows:true,post:true,particles:.55}
 :q==='ultra'?{renderScale:1.5,shadows:true,post:true,particles:1.6}
 :{renderScale:1,shadows:true,post:true,particles:1};}
function gfxRefresh(force){var now=Date.now();if(!force&&now-gfxLastCheck<400)return;gfxLastCheck=now;
 var g=null;try{g=api.graphics||null;
  if(!g&&typeof localStorage!=='undefined'){var raw=localStorage.getItem('lumibloxGraphics56');
   if(raw)g=JSON.parse(raw);}}catch(e){g=null;}
 if(typeof g==='string')g={quality:g};g=g||{};
 var q=['low','medium','high','ultra'].indexOf(g.quality)>=0?g.quality:'high',pr=gfxPreset(q);
 GFX.quality=q;
 GFX.renderScale=(typeof g.renderScale==='number'&&isFinite(g.renderScale))?clamp(g.renderScale,.4,2):pr.renderScale;
 GFX.shadows=(typeof g.shadows==='boolean')?g.shadows:pr.shadows;
 GFX.post=(typeof g.post==='boolean')?g.post:pr.post;
 GFX.particles=(typeof g.particles==='number'&&isFinite(g.particles))?clamp(g.particles,0,2.5):pr.particles;}
gfxRefresh(true);
function gfxApplySize(){gfxRefresh(false);
 if(typeof glCv!=='undefined'&&glCv&&gfxAppliedScale!==GFX.renderScale){
  glCv.width=Math.round(960*GFX.renderScale);glCv.height=Math.round(600*GFX.renderScale);
  gfxAppliedScale=GFX.renderScale;}}
var GFXSUN=[-0.55,0.82,-0.36];
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
function angDiff(a,b){var d=a-b;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d}
var seed=987654321;
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function rr(a,b){return a+rnd()*(b-a)}

/* ---------- map: Driftfall Isle ---------- */
var SOLIDS=[]; /* x,z,w,d,h(top),color,kind */
function solid(x,z,w,d,h,c,kind){SOLIDS.push({x:x,z:z,w:w,d:d,h:h,c:c,kind:kind||'bldg'})}
/* central spire + town blocks (climbable) */
solid(0,0,14,14,16,'#7c5cff','spire'); solid(0,0,20,20,7,'#5b4bc4','spire');
var TOWN=[[-34,-30,12,10,9],[34,-32,14,10,11],[-38,26,12,12,8],[36,30,12,10,10],
 [-16,-52,10,10,7],[18,-54,12,9,12],[-56,-4,10,14,9],[56,2,10,12,8],
 [-14,54,12,10,11],[20,52,10,10,7],[-52,48,10,10,6],[52,-52,11,11,9],
 [-24,8,9,9,6],[26,-12,9,9,13],[-8,-28,8,8,5],[10,28,8,8,6]];
var BCOL=['#e8e3d9','#f2b879','#9fd8e8','#f4a7b9','#b8e6c3','#d9c7f2','#f7e08b','#a8c8f0'];
TOWN.forEach(function(b,i){solid(b[0],b[1],b[2],b[3],b[4],BCOL[i%BCOL.length])});
for(var ci=0;ci<26;ci++){var ca=ci/26*6.283,cr=24+(ci*37)%58;
  solid(Math.sin(ca)*cr,Math.cos(ca)*cr,2.6,2.6,1.3,ci%2?'#c98f4e':'#8a94a6','crate');}
function groundAt(x,z,y){
  var best=0;
  for(var i=0;i<SOLIDS.length;i++){var s=SOLIDS[i];
    if(Math.abs(x-s.x)<=s.w/2&&Math.abs(z-s.z)<=s.d/2&&s.h<=y+0.65&&s.h>best)best=s.h;}
  return best;
}
function collide(e){
  for(var i=0;i<SOLIDS.length;i++){var s=SOLIDS[i];
    if(e.y>=s.h-0.55)continue;
    var dx=e.x-s.x,dz=e.z-s.z,hw=s.w/2+0.55,hd=s.d/2+0.55;
    if(Math.abs(dx)<hw&&Math.abs(dz)<hd){
      var px=hw-Math.abs(dx),pz=hd-Math.abs(dz);
      if(px<pz)e.x=s.x+(dx>=0?hw:-hw);else e.z=s.z+(dz>=0?hd:-hd);
      e.hitWall=s;
    }}
}
/* ziplines between towers */
var ZIPS=[
 {ax:-34,az:-30,ay:11,bx:0,bz:0,by:18},
 {ax:0,az:0,ay:18,bx:36,bz:30,by:12},
 {ax:-56,az:-4,ay:11,bx:-14,bz:54,by:13},
 {ax:56,az:2,ay:10,bx:20,bz:52,by:9},
 {ax:-16,az:-52,ay:9,bx:26,bz:-12,by:15},
 {ax:34,az:-32,ay:13,bx:52,bz:-52,by:11}];
var BEACONS=[{x:-44,z:44},{x:44,z:-44},{x:0,z:-66},{x:64,z:34}];
var LOOT=[];
function addLoot(x,z,type){LOOT.push({x:x,z:z,y:0,type:type,taken:false,bob:rnd()*6.28})}
for(var li=0;li<44;li++){var la=rnd()*6.283,lr=10+rnd()*72;
  var lx=Math.sin(la)*lr,lz=Math.cos(la)*lr;
  addLoot(lx,lz,['shield','shield','med','weapon','shield','med'][li%6]);}
BEACONS.forEach(function(b){addLoot(b.x+3,b.z+2,'shield');addLoot(b.x-3,b.z-2,'med')});
TOWN.forEach(function(b,i){if(i%2===0)LOOT.push({x:b[0],z:b[1],y:b[4],type:'weapon',taken:false,bob:i})});

/* ---------- squads ---------- */
var SQUAD_COL=['#22d3ee','#f87171','#facc15','#4ade80','#e879f9','#fb923c'];
var LEGENDS=['Vex','Mira','Koda','Sable','Orin','Tala','Rune','Ivy','Juno','Flint','Noa','Rhea','Casp','Lumen','Dario','Wren','Sorin','Ada'];
var s={t:0,over:false,won:false,awarded:false,msg:'',msgT:0,kills:0,
  ringR:88,ringFrom:88,ringTo:88,ringPhase:0,ringT:16,ringShrinking:false,
  shake:0,feed:[],tracers:[],channel:0,respawnT:0};
var RING_PLAN=[{wait:16,shrink:12,to:56,dmg:5},{wait:13,shrink:10,to:34,dmg:8},
  {wait:11,shrink:9,to:18,dmg:13},{wait:9,shrink:8,to:7,dmg:20},{wait:999,shrink:1,to:7,dmg:30}];
var fighters=[],player=null,squadRespawns=[2,2,2,2,2,2];
function makeFighter(squad,idx){
  var isP=(squad===0&&idx===0);
  var ang=squad/6*6.283+0.5,rad=68;
  var f={squad:squad,idx:idx,player:isP,
    name:isP?'YOU (Vex)':'BOT '+LEGENDS[squad*3+idx],
    x:Math.sin(ang)*rad+(idx-1)*3.2,z:Math.cos(ang)*rad+(idx%2)*3,y:0,vy:0,vx:0,vz:0,
    yaw:ang+Math.PI,face:ang+Math.PI,hp:100,shield:squad===0?50:75,alive:true,grounded:true,
    speed:isP?9.6:8.2+rnd()*1.1,slide:0,slideCd:0,climb:false,zip:null,zipT:0,zipDir:1,
    shootCd:rr(0.2,0.9),burst:0,strafe:rnd()<0.5?1:-1,strafeT:rr(1,3),
    dashCd:0,domeCd:0,dome:0,weapon:0,ammo:14,reload:0,deadT:0,wob:rnd()*6.28,
    tx:0,tz:0,thinkT:rnd()*0.4,color:SQUAD_COL[squad],lastHurt:-9};
  f.y=groundAt(f.x,f.z,99);if(f.y>3)f.y=0;
  return f;
}
for(var sq=0;sq<6;sq++)for(var ix=0;ix<3;ix++){var nf=makeFighter(sq,ix);fighters.push(nf);if(nf.player)player=nf;}
function aliveList(){return fighters.filter(function(f){return f.alive})}
function squadsAlive(){var seen={};fighters.forEach(function(f){if(f.alive)seen[f.squad]=1});return Object.keys(seen).length}
function squadAliveCount(q){return fighters.filter(function(f){return f.alive&&f.squad===q}).length}
function say(m){s.msg=m;s.msgT=3.4;hud(m)}
function feed(m){s.feed.unshift(m);if(s.feed.length>4)s.feed.pop()}
function endRun(won,msg){
  if(s.over)return;s.over=true;s.won=won;say((won?'🏆 APEX DRIFT CHAMPIONS! ':'')+msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(600,'Apex Drift — last squad standing! +600 Coins');
        else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}
function checkEnd(){
  if(s.over)return;
  if(squadAliveCount(0)===0)return endRun(false,'Your squad was wiped out. '+squadsAlive()+' squads remained.');
  if(squadsAlive()<=1)return endRun(true,'Last squad standing — '+s.kills+' eliminations by you!');
}
function hurt(f,dmg,src){
  if(!f.alive||s.over)return;
  if(f.dome>0&&src&&src.squad!==f.squad){feed(f.name+' blocked it with Rift Dome');return;}
  f.lastHurt=s.t;
  var sd=Math.min(f.shield,dmg);f.shield-=sd;dmg-=sd;f.hp-=dmg;
  if(f.player)s.shake=Math.max(s.shake,0.3);
  if(f.hp<=0){
    f.hp=0;f.alive=false;f.deadT=0;f.zip=null;f.slide=0;
    feed((src?src.name:'The ring')+' ▸ eliminated '+f.name);
    if(src&&src.player){s.kills++;say('Eliminated '+f.name+'! '+aliveList().length+' alive');}
    if(f.player){
      if(squadAliveCount(0)>0&&squadRespawns[0]>0){s.respawnT=6;say('You are down — beacon respawn in 6s if your squad holds!');}
      else say('You are down!');
    }else if(f.squad===0)say(f.name+' is down — revive them at a respawn beacon (E)!');
    checkEnd();
  }
}
function respawnAt(f,x,z){
  f.alive=true;f.hp=75;f.shield=25;f.x=x;f.z=z;f.y=groundAt(x,z,99);if(f.y>3)f.y=0;
  f.vx=f.vz=f.vy=0;f.ammo=14;feed(f.name+' respawned at a beacon');
  if(f.player)say('Back in the fight! Shield up, loot up.');
}
function nearestEnemy(f,maxD){
  var best=null,bd=maxD||999;
  fighters.forEach(function(o){if(o.alive&&o.squad!==f.squad){
    var d=dist(f.x,f.z,o.x,o.z);if(d<bd){bd=d;best=o;}}});
  return best?{f:best,d:bd}:null;
}
function shoot(f,target){
  if(f.ammo<=0){f.reload=1.1;return;}
  f.ammo--;if(f.ammo<=0)f.reload=1.1;
  var d=dist(f.x,f.z,target.x,target.z);
  var hitP=f.player?0.92:clamp(0.78-d*0.011-(target.slide>0?0.22:0)-(target.zip?0.15:0),0.12,0.72);
  s.tracers.push({ax:f.x,ay:f.y+1.55,az:f.z,bx:target.x,by:target.y+1.3,bz:target.z,t:0.09,
    c:f.player?'#fde047':'#fca5a5'});
  if(rnd()<hitP){
    var dmg=f.player?21+f.weapon*6:(f.squad===0?rr(6,10):rr(8,13));
    if(rnd()<0.14)dmg*=1.55; /* headshot */
    if(!f.player&&f.squad!==0&&target.squad!==0)dmg*=0.42; /* off-screen squad fights resolve slower */
    hurt(target,dmg,f);
  }
}

/* ---------- simulation ---------- */
function moveFighter(f,dt,mx,mz,wantSpeed){
  var ml=Math.hypot(mx,mz);
  if(ml>0.01){mx/=ml;mz/=ml;f.face=Math.atan2(mx,mz);}
  var sp=wantSpeed;
  if(f.slide>0)sp=Math.max(sp,15.5*(0.55+0.45*(f.slide/0.95)));
  var accel=f.grounded?34:10;
  f.vx+=mx*accel*dt;f.vz+=mz*accel*dt;
  var damp=f.grounded?(ml>0.01?Math.pow(0.02,dt):Math.pow(0.0005,dt)):Math.pow(0.45,dt);
  if(f.slide>0)damp=Math.pow(0.35,dt);
  f.vx*=damp;f.vz*=damp;
  var cur=Math.hypot(f.vx,f.vz);
  if(cur>sp&&f.slide<=0){f.vx*=sp/cur;f.vz*=sp/cur;}
  if(cur>19){f.vx*=19/cur;f.vz*=19/cur;}
  f.vy-=26*dt;
  f.x+=f.vx*dt;f.z+=f.vz*dt;f.y+=f.vy*dt;
  var isl=Math.hypot(f.x,f.z);
  if(isl>96){f.x*=96/isl;f.z*=96/isl;}
  f.hitWall=null;collide(f);
  var g=groundAt(f.x,f.z,f.y);
  if(f.y<=g){f.y=g;f.vy=0;f.grounded=true;}
  else if(f.y>g+0.08)f.grounded=false;
  f.wob+=dt*(cur>1?10:2);
}
function tryClimb(f,dt,mx,mz){
  /* hold into a tall wall + Space: climb to its roof */
  f.climb=false;
  if(!f.hitWall||f.hitWall.h<2.2)return false;
  f.climb=true;f.vy=0;f.y+=6.2*dt;f.grounded=false;
  f.vx=mx*2;f.vz=mz*2;
  if(f.y>=f.hitWall.h){f.y=f.hitWall.h;f.x+=mx*1.4;f.z+=mz*1.4;f.grounded=true;f.climb=false;
    if(f.player)say('Climbed to the roof — high ground!');}
  return true;
}
function zipStep(f,dt){
  var z=f.zip;f.zipT+=dt*f.zipDir*0.16; /* ~16 u/s on a 60u line */
  var t=clamp(f.zipT,0,1);
  f.x=z.ax+(z.bx-z.ax)*t;f.z=z.az+(z.bz-z.az)*t;
  f.y=z.ay+(z.by-z.ay)*t-Math.sin(t*Math.PI)*2.2-1.6;
  f.face=Math.atan2((z.bx-z.ax)*f.zipDir,(z.bz-z.az)*f.zipDir);
  f.vx=f.vz=f.vy=0;f.grounded=false;
  if(f.zipT>=1||f.zipT<=0){f.zip=null;f.vy=2;
    if(f.player)say('Zipline done — slide away! (Shift)');}
}
function botThink(f,dt){
  f.thinkT-=dt;f.strafeT-=dt;
  if(f.strafeT<=0){f.strafe*=-1;f.strafeT=rr(0.8,2.4);
    if(rnd()<0.3&&f.slideCd<=0){f.slide=0.8;f.slideCd=2.2;}}
  var ne=nearestEnemy(f,60);
  var mx=0,mz=0,sp=f.speed;
  var dc=Math.hypot(f.x,f.z),safeR=Math.max(4,s.ringTo-6);
  if(f.squad===0){ /* teammates stick with you, guard + loot */
    var dp=dist(f.x,f.z,player.x,player.z);
    if(!player.alive||dp>11){mx=player.x-f.x;mz=player.z-f.z;sp=f.speed*1.12;}
    else if(ne&&ne.d<42){mx=-(ne.f.z-f.z)*f.strafe;mz=(ne.f.x-f.x)*f.strafe;}
    else{mx=Math.sin(s.t*0.6+f.idx*2.1);mz=Math.cos(s.t*0.6+f.idx*2.1);sp=3;}
  }else if(dc>safeR||(s.ringShrinking&&dc>s.ringR-8)){
    mx=-f.x;mz=-f.z;sp=f.speed*1.15;
    if(f.slideCd<=0&&rnd()<dt*0.5){f.slide=0.9;f.slideCd=2.5;}
  }else if(ne&&ne.d<44){
    var want=ne.d>24?1:(ne.d<11?-0.7:0);
    mx=(ne.f.x-f.x)/ne.d*want+(-(ne.f.z-f.z)/ne.d)*f.strafe*0.8;
    mz=(ne.f.z-f.z)/ne.d*want+((ne.f.x-f.x)/ne.d)*f.strafe*0.8;
  }else{
    if(f.thinkT<=0){f.thinkT=rr(2,4);
      var a=rnd()*6.283,r=rnd()*Math.max(6,s.ringTo-10);
      f.tx=Math.sin(a)*r;f.tz=Math.cos(a)*r;}
    mx=f.tx-f.x;mz=f.tz-f.z;
    if(Math.hypot(mx,mz)<3){mx=0;mz=0;}
  }
  moveFighter(f,dt,mx,mz,sp);
  if(f.hitWall&&f.hitWall.h>=2.2&&rnd()<0.85)tryClimb(f,dt,Math.sin(f.face),Math.cos(f.face));
  if(f.grounded&&rnd()<dt*0.35)f.vy=8.5,f.grounded=false;
  /* bot abilities + healing */
  if(f.dashCd<=0&&ne&&ne.d<20&&rnd()<dt*0.25){
    f.vx+=Math.sin(f.face)*13;f.vz+=Math.cos(f.face)*13;f.dashCd=7;}
  if(f.domeCd<=0&&f.hp<38&&ne&&ne.d<26&&rnd()<dt*0.6){f.dome=3.5;f.domeCd=22;}
  if(f.shield<45&&rnd()<dt*0.05)f.shield=Math.min(100,f.shield+25);
  /* bot shooting */
  f.shootCd-=dt;
  if(ne&&ne.d<46&&f.reload<=0&&f.shootCd<=0){
    f.face=Math.atan2(ne.f.x-f.x,ne.f.z-f.z);
    shoot(f,ne.f);f.shootCd=f.squad===0?0.55:rr(0.65,1.0);
  }
}
function playerStep(dt){
  var f=player;
  if(keys.arrowleft)f.yaw+=dt*2.5;
  if(keys.arrowright)f.yaw-=dt*2.5;
  if(mouse.down&&mouse.x<380)f.yaw+=dt*0.9;
  if(mouse.down&&mouse.x>580)f.yaw-=dt*0.9;
  var fw=(keys.w?1:0)-(keys.s?1:0),st=(keys.d?1:0)-(keys.a?1:0);
  var sy=Math.sin(f.yaw),cy=Math.cos(f.yaw);
  var mx=sy*fw+cy*st,mz=cy*fw-sy*st;
  var moving=Math.hypot(mx,mz)>0.01;
  /* slide: Shift while moving (tap = slide, hold keeps momentum) */
  if((keys.shift)&&moving&&f.slideCd<=0&&f.grounded&&f.slide<=0){
    f.slide=0.95;f.slideCd=1.15;
    var ml=Math.hypot(mx,mz);f.vx+=mx/ml*7;f.vz+=mz/ml*7;
    say('Sliding! Harder to hit — shoot on the move!');
  }
  /* Q: Drift Dash */
  if(keys.q&&f.dashCd<=0){
    f.dashCd=6;var dx=moving?mx:Math.sin(f.yaw),dz=moving?mz:Math.cos(f.yaw);
    var dl=Math.hypot(dx,dz)||1;f.vx+=dx/dl*16;f.vz+=dz/dl*16;
    if(!f.grounded)f.vy=Math.max(f.vy,3);
    say('Drift Dash! (Q ready again in 6s)');
  }
  /* Z: Rift Dome ultimate */
  if(keys.z&&f.domeCd<=0){
    f.dome=4.5;f.domeCd=24;f.shield=Math.min(100,f.shield+25);
    say('RIFT DOME up — enemy fire blocked, +25 shield!');
  }
  /* E: zipline / beacon revive */
  if(keys.e&&!f.zip){
    var used=false;
    for(var zi=0;zi<ZIPS.length&&!used;zi++){var z=ZIPS[zi];
      if(dist(f.x,f.z,z.ax,z.az)<5&&Math.abs(f.y-z.ay)<7){f.zip=z;f.zipT=0.02;f.zipDir=1;used=true;say('Zipline! Space to drop.');}
      else if(dist(f.x,f.z,z.bx,z.bz)<5&&Math.abs(f.y-z.by)<7){f.zip=z;f.zipT=0.98;f.zipDir=-1;used=true;say('Zipline! Space to drop.');}}
    if(!used){
      var deadMate=fighters.filter(function(o){return o.squad===0&&!o.alive&&!o.player})[0];
      var nearBeacon=BEACONS.some(function(b){return dist(f.x,f.z,b.x,b.z)<5});
      if(nearBeacon&&deadMate){
        s.channel+=dt;
        if(s.channel>=2){s.channel=0;var bb=BEACONS[0],bd=999;
          BEACONS.forEach(function(b){var d=dist(f.x,f.z,b.x,b.z);if(d<bd){bd=d;bb=b;}});
          respawnAt(deadMate,bb.x+2,bb.z+2);say(deadMate.name+' is back via the beacon!');}
        else if(Math.floor(s.channel*2)!==Math.floor((s.channel-dt)*2))say('Reviving at beacon… hold E ('+Math.ceil(2-s.channel)+'s)');
      }else if(nearBeacon)say('Respawn beacon: bring a downed teammate back here with E.');
    }
  }else s.channel=0;
  if(f.zip){
    if(keys[' ']||keys.space){f.zip=null;f.vy=1;say('Dropped off the zipline!');}
    else{zipStep(f,dt);return;}
  }
  moveFighter(f,dt,mx,mz,(keys.shift&&!moving)?f.speed:f.speed);
  if(moving)f.face=Math.atan2(mx,mz);else f.face=f.yaw;
  /* jump / climb */
  if((keys[' ']||keys.space)){
    if(f.hitWall&&f.hitWall.h>=2.2&&moving)tryClimb(f,dt,mx/(Math.hypot(mx,mz)||1),mz/(Math.hypot(mx,mz)||1));
    else if(f.grounded){f.vy=9;f.grounded=false;}
  }else f.climb=false;
  /* shooting: mouse or F, aim-assist cone */
  f.shootCd-=dt;
  if((mouse.down||keys.f)&&f.reload<=0&&f.shootCd<=0){
    var ne=nearestEnemy(f,52);
    if(ne){
      var want=Math.atan2(ne.f.x-f.x,ne.f.z-f.z);
      if(Math.abs(angDiff(want,f.yaw))<0.85){f.face=want;shoot(f,ne.f);f.shootCd=0.28;}
      else{f.shootCd=0.12;s.tracers.push({ax:f.x,ay:f.y+1.55,az:f.z,
        bx:f.x+Math.sin(f.yaw)*30,by:f.y+1.4,bz:f.z+Math.cos(f.yaw)*30,t:0.07,c:'#fde047'});
        if(f.ammo>0)f.ammo--;if(f.ammo<=0)f.reload=1.1;}
    }else f.shootCd=0.15;
  }
  if(keys.r&&f.ammo<14&&f.reload<=0)f.reload=1.1;
  /* loot pickup */
  LOOT.forEach(function(l){
    if(l.taken)return;
    if(dist(f.x,f.z,l.x,l.z)<2.1&&Math.abs(f.y-l.y)<3){
      if(l.type==='shield'&&f.shield>=100)return;
      if(l.type==='med'&&f.hp>=100)return;
      l.taken=true;
      if(l.type==='shield'){f.shield=Math.min(100,f.shield+40);say('Shield cell +40 — shield '+Math.round(f.shield));}
      else if(l.type==='med'){f.hp=Math.min(100,f.hp+45);say('Medkit +45 — health '+Math.round(f.hp));}
      else{f.weapon=Math.min(3,f.weapon+1);f.ammo=14;say('Weapon upgrade Lv'+f.weapon+' — more damage!');}
    }});
}
function step(dt){
  if(s.over)return;
  dt=Math.min(dt,0.05);s.t+=dt;
  if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;
  s.tracers=s.tracers.filter(function(t){t.t-=dt;return t.t>0});
  /* ring schedule */
  var plan=RING_PLAN[Math.min(s.ringPhase,RING_PLAN.length-1)];
  s.ringT-=dt;
  if(!s.ringShrinking&&s.ringT<=0&&s.ringPhase<RING_PLAN.length-1){
    s.ringShrinking=true;s.ringFrom=s.ringR;s.ringTo=plan.to;s.ringT=plan.shrink;
    say('⚠ Ring shrinking to '+plan.to+' — get inside!');
  }else if(s.ringShrinking){
    var p=1-clamp(s.ringT/plan.shrink,0,1);
    s.ringR=s.ringFrom+(s.ringTo-s.ringFrom)*p;
    if(s.ringT<=0){s.ringShrinking=false;s.ringR=s.ringTo;s.ringPhase++;
      plan=RING_PLAN[Math.min(s.ringPhase,RING_PLAN.length-1)];s.ringT=plan.wait;
      say('Ring locked at '+Math.round(s.ringR)+'. '+squadsAlive()+' squads left.');}
  }
  var ringDmg=RING_PLAN[Math.min(s.ringPhase,RING_PLAN.length-1)].dmg;
  /* player respawn timer */
  if(!player.alive&&s.respawnT>0){
    s.respawnT-=dt;
    if(s.respawnT<=0&&squadAliveCount(0)>0&&squadRespawns[0]>0){
      squadRespawns[0]--;
      var mate=fighters.filter(function(o){return o.squad===0&&o.alive})[0];
      var bb=BEACONS[0],bd=999;
      BEACONS.forEach(function(b){var d=dist(mate.x,mate.z,b.x,b.z);if(d<bd){bd=d;bb=b;}});
      respawnAt(player,bb.x+2,bb.z+2);
    }
  }
  fighters.forEach(function(f){
    if(!f.alive){f.deadT+=dt;
      /* enemy squads use beacons too (limited) */
      if(f.squad!==0&&f.deadT>11&&squadAliveCount(f.squad)>0&&squadRespawns[f.squad]>0&&rnd()<dt*0.25){
        squadRespawns[f.squad]--;
        var bb2=BEACONS[Math.floor(rnd()*BEACONS.length)];
        if(Math.hypot(bb2.x,bb2.z)<s.ringR)respawnAt(f,bb2.x+2,bb2.z+2);
        else{var m2=fighters.filter(function(o){return o.squad===f.squad&&o.alive})[0];
          if(m2)respawnAt(f,m2.x+3,m2.z+3);}
      }
      return;
    }
    if(f.slide>0)f.slide-=dt;
    if(f.slideCd>0)f.slideCd-=dt;
    if(f.dashCd>0)f.dashCd-=dt;
    if(f.domeCd>0)f.domeCd-=dt;
    if(f.dome>0)f.dome-=dt;
    if(f.reload>0){f.reload-=dt;if(f.reload<=0)f.ammo=14;}
    if(Math.hypot(f.x,f.z)>s.ringR)hurt(f,ringDmg*dt,null);
    if(!f.alive)return;
    if(f.player)playerStep(dt);
    else if(f.zip)zipStep(f,dt);
    else botThink(f,dt);
  });
  if(s.t>270&&!s.over){ /* hard clock: most squad health wins */
    var best=-1,bq=-1;
    for(var q=0;q<6;q++){var tot=0;fighters.forEach(function(f){if(f.alive&&f.squad===q)tot+=f.hp+f.shield});
      if(tot>bq){bq=tot;best=q;}}
    endRun(best===0,'Time! Your squad held the strongest position.');
  }
  checkEnd();
}

/* ---------- WebGL renderer ---------- */
var gl=null,glCv=null,prog=null,loc={};
function syncGLCanvas(){
  if(!glCv||!cv.getBoundingClientRect||!cv.parentNode)return;
  var r=cv.getBoundingClientRect(),pr=cv.parentNode.getBoundingClientRect();
  if(r.width<10||r.height<10)return;
  glCv.style.left=(r.left-pr.left)+'px';glCv.style.top=(r.top-pr.top)+'px';
  glCv.style.width=r.width+'px';glCv.style.height=r.height+'px';
}
function initGL(){
  try{
    if(typeof document==='undefined'||!cv.parentNode||!document.createElement)return false;
    glCv=document.createElement('canvas');glCv.width=960;glCv.height=600;
    glCv.style.cssText='position:absolute;pointer-events:none;z-index:1';
    if(cv.parentNode.style&&!cv.parentNode.style.position)cv.parentNode.style.position='relative';
    cv.parentNode.insertBefore(glCv,cv);
    cv.style.position='relative';cv.style.zIndex='2';cv.style.background='transparent';
    gl=glCv.getContext('webgl',{antialias:true})||glCv.getContext('experimental-webgl');
    if(!gl){glCv.parentNode.removeChild(glCv);glCv=null;cv.style.background='';return false;}
    syncGLCanvas();
    var vs='attribute vec3 p;attribute vec3 c;attribute vec3 n;attribute vec4 mat;uniform mat4 m;'+
      'varying vec3 vC;varying vec3 vN;varying vec3 vW;varying vec4 vM;varying float vD;varying vec2 vUv;'+
      'void main(){vC=c;vN=n;vW=p;vM=mat;vec4 cp=m*vec4(p,1.0);gl_Position=cp;vD=cp.w;'+
      'vUv=cp.xy/max(cp.w,0.001)*0.5+0.5;}';
    var fs='precision mediump float;varying vec3 vC;varying vec3 vN;varying vec3 vW;varying vec4 vM;varying float vD;varying vec2 vUv;'+
      'uniform float uTime;uniform float uFogDen;uniform float uPost;uniform vec3 uSun;uniform vec3 uCam;'+
      'uniform vec3 uFogCol;uniform vec3 uSunCol;uniform vec3 uAmb;'+
      'float ghash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}'+
      'float gnoise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);'+
      ' return mix(mix(ghash(i),ghash(i+vec2(1.0,0.0)),f.x),mix(ghash(i+vec2(0.0,1.0)),ghash(i+vec2(1.0,1.0)),f.x),f.y);}'+
      'void main(){vec3 alb=vC;float rough=clamp(vM.x,0.03,1.0);float metal=clamp(vM.y,0.0,1.0);'+
      ' float alpha=vM.z;float kind=vM.w;vec3 V=normalize(uCam-vW);vec3 L=normalize(uSun);'+
      ' if(kind>0.5&&kind<1.5){vec3 dir=normalize(vW-uCam);float h=max(dir.y,0.0);'+
      '  vec3 scol=mix(uFogCol,alb,pow(h,0.5));float sa=max(dot(dir,L),0.0);'+
      '  scol+=uSunCol*(pow(sa,240.0)*1.5+pow(sa,12.0)*0.30+pow(sa,3.0)*0.10);'+
      '  scol=mix(scol,uFogCol,smoothstep(0.18,-0.04,dir.y)*0.9);'+
      '  gl_FragColor=vec4(scol,1.0);return;}'+
      ' float det=gnoise(vW.xz*1.6+vW.yy*0.9)*0.62+gnoise(vW.xz*6.2+vW.zy*1.3)*0.38;'+
      ' float det2=gnoise(vW.zy*2.4+vW.xx*0.8);alb*=0.90+0.20*det;'+
      ' rough=clamp(rough+(det2-0.5)*0.34,0.03,1.0);'+
      ' vec3 N=normalize(vN);if(dot(N,V)<0.0)N=-N;'+
      ' if(kind>2.5){float w1=gnoise(vW.xz*0.5+vec2(uTime*0.34,uTime*0.21));'+
      '  float w2=gnoise(vW.xz*1.7-vec2(uTime*0.48,uTime*0.13));'+
      '  N=normalize(N+vec3((w1-0.5)*0.6,0.0,(w2-0.5)*0.6));rough=0.07;}'+
      ' float ndl=max(dot(N,L),0.0);float wrap=clamp((dot(N,L)+0.4)/1.4,0.0,1.0);'+
      ' vec3 hemi=mix(uAmb*0.34,uAmb*0.88,N.y*0.5+0.5);'+
      ' vec3 Hv=normalize(L+V);float sp=pow(max(dot(N,Hv),0.0),mix(170.0,9.0,rough))*(1.0-rough*0.72);'+
      ' float fres=pow(1.0-max(dot(N,V),0.0),5.0);vec3 F0=mix(vec3(0.045),alb,metal);'+
      ' vec3 spec=(F0+(vec3(1.0)-F0)*fres)*sp*1.9;'+
      ' vec3 col;'+
      ' if(kind>1.5&&kind<2.5){col=alb*(1.0+0.22*max(N.y,0.0))+spec*0.4;}'+
      ' else{col=alb*(hemi+uSunCol*(0.16*wrap+0.66*ndl))+spec*uSunCol;'+
      '  col+=alb*fres*(1.0-rough)*0.35;}'+
      ' float lum=dot(col,vec3(0.299,0.587,0.114));'+
      ' if(uPost>0.5){col+=alb*smoothstep(0.78,1.25,lum)*0.38;'+
      '  col=mix(vec3(lum),col,1.20);col*=1.08;'+
      '  col=col*(2.51*col+0.03)/(col*(2.43*col+0.59)+0.14);'+
      '  float vd=distance(vUv,vec2(0.5));col*=1.0-0.34*smoothstep(0.42,0.86,vd);}'+
      ' float fogF=1.0-exp(-uFogDen*uFogDen*vD*vD);'+
      ' col=mix(col,uFogCol,clamp(fogF,0.0,0.94));'+
      ' gl_FragColor=vec4(col,alpha);}';
    function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o;}
    prog=gl.createProgram();
    gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));
    gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(prog);gl.useProgram(prog);
    loc.p=gl.getAttribLocation(prog,'p');loc.c=gl.getAttribLocation(prog,'c');
    loc.n=gl.getAttribLocation(prog,'n');loc.mat=gl.getAttribLocation(prog,'mat');
    loc.m=gl.getUniformLocation(prog,'m');
    ['uTime','uFogDen','uPost','uSun','uCam','uFogCol','uSunCol','uAmb'].forEach(function(u){loc[u]=gl.getUniformLocation(prog,u);});
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }catch(e){gl=null;return false;}
}
var verts=[];
function hex(c){var n=parseInt(c.slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]}
function shade(c,f){return[c[0]*f,c[1]*f,c[2]*f]}

var gfxMat=null; /* [rough,metal,alpha,kind] override; kind 0 lit 1 sky 2 glow 3 water */
function gfxMatFor(col){if(gfxMat)return gfxMat;
 var r=col[0],g=col[1],b=col[2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx-mn;
 if(b>r+0.18&&b>=g&&mx>0.32)return[0.10,0.05,1,3];           /* water / glass */
 if(r>0.8&&g>0.55&&b<0.35)return[0.26,0.85,1,0];              /* gold */
 if(sat<0.07&&mx>0.22&&mx<0.92)return[0.34,0.72,1,0];         /* polished metal */
 if(sat<0.22&&b>=g&&g>=r&&mx>0.3&&mx<0.88)return[0.38,0.58,1,0]; /* armor / stone gloss */
 if(g>r+0.12&&g>b)return[0.92,0,1,0];                          /* foliage */
 if(mx>0.93&&sat<0.25)return[0.52,0.02,1,0];                   /* snow / white paint */
 return[0.66,0.08,1,0];}
function tri(a,b,c,col){
  var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nl=Math.hypot(nx,ny,nz)||1;
  nx/=nl;ny/=nl;nz/=nl;var mt=gfxMatFor(col);
  verts.push(a[0],a[1],a[2],col[0],col[1],col[2],nx,ny,nz,mt[0],mt[1],mt[2],mt[3],
    b[0],b[1],b[2],col[0],col[1],col[2],nx,ny,nz,mt[0],mt[1],mt[2],mt[3],
    c[0],c[1],c[2],col[0],col[1],col[2],nx,ny,nz,mt[0],mt[1],mt[2],mt[3]);}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col);}
function box(x,y,z,w,h,d,col,ry){
  if(GFX.shadows&&y>=-0.05&&y<1.2&&w<26&&d<26&&w*d>9&&h>1.2){
    gfxMat=[1,0,GFX.quality==='low'?0.16:0.24,0];
    var shx=-GFXSUN[0]*h*0.38,shz=-GFXSUN[2]*h*0.38;
    quad([x-w/2+shx,0.04,z-d/2+shz],[x+w/2+shx,0.04,z-d/2+shz],
         [x+w/2+shx,0.04,z+d/2+shz],[x-w/2+shx,0.04,z+d/2+shz],[0.02,0.03,0.06]);
    gfxMat=null;}
  var c=Math.cos(ry||0),sn=Math.sin(ry||0),hw=w/2,hd=d/2;
  function P(px,py,pz){return[x+px*c-pz*sn,y+py,z+px*sn+pz*c]}
  var a=P(-hw,0,-hd),b=P(hw,0,-hd),e=P(hw,0,hd),f=P(-hw,0,hd);
  var a2=P(-hw,h,-hd),b2=P(hw,h,-hd),e2=P(hw,h,hd),f2=P(-hw,h,hd);
  quad(a2,b2,e2,f2,shade(col,1.05));quad(a,f,e,b,shade(col,0.98));
  quad(a,b,b2,a2,shade(col,0.8));quad(e,f,f2,e2,shade(col,0.98));
  quad(f,a,a2,f2,shade(col,0.88));quad(b,e,e2,b2,shade(col,0.95));
}
function sphere(x,y,z,r,col,squash){
  var lat=GFX.quality==='low'?6:GFX.quality==='ultra'?14:10,lon=GFX.quality==='low'?8:GFX.quality==='ultra'?20:14,i,j;
  function P(la,lo){return[x+Math.cos(la)*Math.sin(lo)*r,
    y+Math.sin(la)*r*(squash||1),z+Math.cos(la)*Math.cos(lo)*r]}
  for(i=0;i<lat;i++)for(j=0;j<lon;j++){
    var la1=-Math.PI/2+Math.PI*i/lat,la2=-Math.PI/2+Math.PI*(i+1)/lat;
    var lo1=2*Math.PI*j/lon,lo2=2*Math.PI*(j+1)/lon;
    quad(P(la1,lo1),P(la1,lo2),P(la2,lo2),P(la2,lo1),shade(col,0.92+0.12*Math.sin(la2)));
  }
}
function cone(x,y,z,r,h,col){
  var n=GFX.quality==='low'?8:GFX.quality==='ultra'?16:12;for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],[x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],
        [x,y+h,z],shade(col,i%2?0.94:1));}
}
function beam(ax,ay,az,bx,by,bz,th,col){
  var dx=bx-ax,dy=by-ay,dz=bz-az,len=Math.hypot(dx,dy,dz)||1;
  var ux=-dz/len,uz=dx/len; /* horizontal perpendicular */
  var a1=[ax+ux*th,ay,az+uz*th],a2=[ax-ux*th,ay,az-uz*th];
  var b1=[bx+ux*th,by,bz+uz*th],b2=[bx-ux*th,by,bz-uz*th];
  quad(a1,a2,b2,b1,col);
  quad([a1[0],a1[1]+th,a1[2]],[b1[0],b1[1]+th,b1[2]],[b2[0],b2[1]+th,b2[2]],[a2[0],a2[1]+th,a2[2]],shade(col,1.15));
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
function fighterMesh(f){
  var col=hex(f.color);
  var P57=an57(f,f.x,f.y,f.z,{face:f.face,grounded:f.grounded,vy:f.vy,
    crouch:f.slide>0||!!f.climb,dodge:f.dashCd>6.55,
    shoot:f.burst>0||f.shootCd>0.55,reload:f.reload>0,
    interact:!!f.zip||!!f.climb,aim:f.player&&!!mouse.down,
    sprint:f.player&&!!keys.shift});
  var J=rig57(f.x,f.y,f.z,f.face,P57,1.12);
  var fx=J.fx,fz=J.fz,ex=J.ex,ez=J.ez,tx=J.torso[0],ty=J.torso[1],tz=J.torso[2];
  /* two-segment legs/arms, planted stance foot, counter-swing */
  limbPair57(J,shade(col,0.55),col,0.34,f.face);
  [J.L,J.R].forEach(function(S){ /* boots */
    box(S.foot[0]+fx*0.14,S.foot[1],S.foot[2]+fz*0.14,0.34,0.2,0.55,
      [0.1,0.11,0.15],f.face);});
  /* torso armour + backpack + chest plate (breathing width) */
  sphere(tx,ty,tz,0.52*(1+P57.breath*0.025*(1-P57.mv)),col,1.25*P57.squash);
  box(tx-fx*0.5,ty-0.2,tz-fz*0.5,0.6,0.85,0.35,shade(col,0.88),f.face);
  box(tx+fx*0.42,ty,tz+fz*0.42,0.62,0.55,0.22,[0.16,0.18,0.24],f.face);
  /* head + visor + crest, head look yaw/pitch */
  var hx=J.head[0],hy=J.head[1],hz=J.head[2],hfx=Math.sin(J.headYaw),hfz=Math.cos(J.headYaw);
  sphere(hx,hy,hz,0.36,[0.98,0.82,0.66],1);
  box(hx+hfx*0.34,hy-0.02-P57.headPitch*0.2,hz+hfz*0.34,0.5,0.18,0.14,hex('#111827'),J.headYaw);
  cone(hx,hy+0.3,hz,0.2,0.5,col);
  /* gun in right hand, recoil kick + reload dip */
  var gh=J.R.hand,gd=0.55-P57.rec*0.22;
  box(gh[0]+fx*gd,gh[1]+0.05-P57.rel*0.08,gh[2]+fz*gd,0.16,0.2,1.15,[0.1,0.11,0.15],f.face);
  box(gh[0]+fx*(gd+0.55),gh[1]+0.13,gh[2]+fz*(gd+0.55),0.1,0.1,0.3,hex('#f59e0b'),f.face);
  if(P57.rec>0.4)sphere(gh[0]+fx*1.25,gh[1]+0.15,gh[2]+fz*1.25,0.16,[1,0.8,0.3],1);
  if(f.player)cone(hx,hy+1.0+Math.sin(s.t*5)*0.12,hz,0.3,0.5,[1,0.85,0.2]);
  if(f.dome>0){ /* Rift Dome: ring of glowing shards */
    for(var di=0;di<14;di++){var da=di/14*6.283+s.t*1.6;
      sphere(f.x+Math.sin(da)*3.1,f.y+1.6+Math.sin(s.t*3+di)*0.5,f.z+Math.cos(da)*3.1,0.3,hex('#67e8f9'),1);}
    for(var dj=0;dj<8;dj++){var db=dj/8*6.283-s.t;
      sphere(f.x+Math.sin(db)*1.9,f.y+3.6,f.z+Math.cos(db)*1.9,0.26,hex('#a5f3fc'),1);}
  }
}

/* ---- realistic-graphics detail helpers (visual only) ---- */
function gfxDisc(x,y,z,r,col,alpha,kind,stretch){gfxMat=[1,0,alpha,kind||0];
 var seg=GFX.quality==='low'?10:18;
 for(var i=0;i<seg;i++){var a1=i/seg*6.283,a2=(i+1)/seg*6.283;
  tri([x,y,z],[x+Math.sin(a1)*r*(stretch||1),y,z+Math.cos(a1)*r],
      [x+Math.sin(a2)*r*(stretch||1),y,z+Math.cos(a2)*r],col);}
 gfxMat=null;}
function gfxBlob(x,y,z,r,alpha){if(!GFX.shadows)return;
 gfxDisc(x-GFXSUN[0]*r*0.5,y,z-GFXSUN[2]*r*0.5,r,[0.02,0.03,0.06],
  alpha==null?(GFX.quality==='low'?0.22:0.34):alpha,0,1.35);}
function gfxSky(cx,cz,R,zenith){gfxMat=[1,0,1,1];sphere(cx,0,cz,R,zenith,1);gfxMat=null;}
function gfxClouds(cx,cz,y,spread,col,alpha){
 var n=GFX.quality==='low'?3:GFX.quality==='medium'?5:GFX.quality==='ultra'?11:8;
 gfxMat=[1,0,(alpha==null?0.8:alpha)*0.78,2];
 for(var i=0;i<n;i++){var a=i*2.399+s.t*0.004,rad=spread*(0.35+((i*37)%60)/100);
  var x=cx+Math.sin(a)*rad,z=cz+Math.cos(a)*rad,sc=5.2+(i%3)*2.0,cy=y+(i%4)*3.2;
  sphere(x,cy,z,sc,col,0.52);sphere(x+sc*0.75,cy+sc*0.14,z+sc*0.25,sc*0.66,col,0.54);
  sphere(x-sc*0.7,cy+sc*0.1,z-sc*0.2,sc*0.55,col,0.56);}
 gfxMat=null;}
function gfxPuff(x,y,z,r,col,alpha){gfxMat=[1,0,alpha,2];
 var t=[x,y+r,z],b=[x,y-r,z],p1=[x+r,y,z],p2=[x,y,z+r],p3=[x-r,y,z],p4=[x,y,z-r];
 tri(t,p1,p2,col);tri(t,p2,p3,col);tri(t,p3,p4,col);tri(t,p4,p1,col);
 tri(b,p2,p1,col);tri(b,p3,p2,col);tri(b,p4,p3,col);tri(b,p1,p4,col);gfxMat=null;}
function gfxParticles(cx,cy,cz,spread,height,count,col,size,rise){
 count=Math.min(220,Math.round(count*GFX.particles));if(count<=0)return;
 for(var i=0;i<count;i++){var a=i*2.399,rad=spread*Math.sqrt(((i*53)%97)/97);
  var yy=cy+(((i*0.618)%1)*height+s.t*rise)%height;
  gfxPuff(cx+Math.sin(a)*rad+Math.sin(s.t*0.7+i)*0.8,yy,
   cz+Math.cos(a)*rad+Math.cos(s.t*0.6+i*1.3)*0.8,
   size*(0.7+((i*29)%50)/70),col,0.85);}}

function gfxExtras(){
 gfxSky(player.x,player.z,300,[0.15,0.44,0.88]);
 gfxClouds(player.x,player.z,54,150,[1,1,1],0.78);
 fighters.forEach(function(f){if(f.alive)gfxBlob(f.x,Math.max(0.05,(f.y||0)+0.05),f.z,1.05);});
 gfxParticles(player.x,0.4,player.z,46,9,90,[0.55,0.95,1],0.09,0.55);
 var dn=GFX.quality==='low'?24:GFX.quality==='ultra'?110:64;
 for(var i=0;i<dn;i++){var a=i*2.399,r=14+(i*29)%76,x=Math.sin(a)*r,z=Math.cos(a)*r,inside=false;
  for(var j=0;j<SOLIDS.length;j++){var b=SOLIDS[j];
   if(Math.abs(x-b.x)<b.w/2+1&&Math.abs(z-b.z)<b.d/2+1){inside=true;break;}}
  if(inside)continue;
  if(i%3===0)gfxPuff(x,0.42,z,0.17,i%2?[1,0.62,0.78]:[1,0.9,0.45],0.95);
  else cone(x,0,z,0.34,0.8,hex(i%2?'#2f9e5f':'#57b368'));}
 var wn=GFX.quality==='low'?8:26;
 for(var k=0;k<wn;k++){var wa=k*2.399+s.t*0.01,wr=108+(k*17)%42;
  gfxDisc(Math.sin(wa)*wr,-2.3,Math.cos(wa)*wr,2.4+(k%3),[0.85,0.96,1],0.4,2,2.2);}}

function gfxUniforms(){if(!gl)return;gl.useProgram(prog);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 var sway=Math.sin(s.t*0.021)*0.06;
 var sd=[GFXSUN[0]+sway,GFXSUN[1],GFXSUN[2]+Math.cos(s.t*0.017)*0.05];
 var sl=Math.hypot(sd[0],sd[1],sd[2])||1;
 gl.uniform3f(loc.uSun,sd[0]/sl,sd[1]/sl,sd[2]/sl);
 var cp=[camPos.x,camPos.y,camPos.z];gl.uniform3f(loc.uCam,cp[0],cp[1],cp[2]);
 gl.uniform1f(loc.uTime,s.t);gl.uniform1f(loc.uPost,GFX.post?1:0);
 
 gl.uniform3f(loc.uFogCol,0.62,0.80,0.95);gl.uniform1f(loc.uFogDen,0.0052);
 gl.uniform3f(loc.uSunCol,1.16,1.03,0.87);gl.uniform3f(loc.uAmb,0.42,0.52,0.68);}
function buildScene(){
  verts=[];
  /* sea + island */
  box(0,-3.4,0,420,1,420,hex('#2563eb'),0);
  box(0,-1.6,0,204,1.6,204,hex('#e7d8a8'),0);
  box(0,-0.5,0,196,0.55,196,hex('#57b368'),0);
  /* paths */
  box(0,0.02,0,7,0.06,190,hex('#cbb98a'),0);box(0,0.02,0,190,0.06,7,hex('#cbb98a'),0);
  /* hills + trees + rocks outside town */
  for(var i=0;i<22;i++){var a=i/22*6.283+0.3,r=78+(i*29)%16;
    var hx=Math.sin(a)*r,hz=Math.cos(a)*r;
    cone(hx,-0.5,hz,9+(i%4)*2.5,11+(i%5)*3,hex(i%2?'#3f9155':'#6b7f8e'));}
  for(var ti=0;ti<36;ti++){var ta=ti*2.399,tr=18+(ti*41)%70;
    var tx=Math.sin(ta)*tr,tz=Math.cos(ta)*tr;
    if(groundAt(tx,tz,99)>0.5)continue;
    box(tx,0,tz,0.45,2.2,0.45,hex('#7c4a21'),0);
    cone(tx,2.0,tz,1.9,3.6,hex(ti%3?'#2f9e5f':'#e08a3c'));
    sphere(tx,4.6,tz,1.15,hex('#43b96e'),1);}
  for(var ki=0;ki<14;ki++){var ka=ki*1.7+1,kr=30+(ki*53)%58;
    sphere(Math.sin(ka)*kr,0.4,Math.cos(ka)*kr,1.6+(ki%3)*0.7,hex('#8a94a6'),0.7);}
  /* polish: clouds, grass tufts, sea sparkle, spire holo-ring */
  gfxMat=[1,0,0.62,2];for(var cl=0;cl<12;cl++){var cla=cl*2.399,clr=45+(cl*23)%85;
    var clx=Math.sin(cla)*clr+Math.sin(s.t*0.05+cl)*4,clz=Math.cos(cla)*clr;
    sphere(clx,30+(cl%4)*4,clz,6+(cl%3)*2.2,[1,1,1],0.52);
    sphere(clx+5,29+(cl%4)*4,clz+2,4.2,[1,1,1],0.52);}gfxMat=null;
  for(var gt2=0;gt2<64;gt2++){var ga=gt2*2.399,gr=12+(gt2*31)%80;
    var gtx=Math.sin(ga)*gr,gtz=Math.cos(ga)*gr;
    if(groundAt(gtx,gtz,99)>0.5)continue;
    cone(gtx,0,gtz,0.42,0.85,hex(gt2%3?'#3da35d':'#f2c14e'));}
  for(var ss=0;ss<28;ss++){var sa2=ss*2.399,sr2=104+(ss*17)%36;
    box(Math.sin(sa2)*sr2,-2.75+Math.sin(s.t*2+ss)*0.08,Math.cos(sa2)*sr2,
        3.4,0.1,0.5,hex('#bae6fd'),sa2);}
  for(var hr=0;hr<18;hr++){var ha2=hr/18*6.283+s.t*0.45;
    box(Math.sin(ha2)*11,13.5+Math.sin(s.t*1.6+hr)*0.35,Math.cos(ha2)*11,
        1.5,0.28,0.28,hex(hr%2?'#22d3ee':'#c4b5fd'),-ha2);}
  /* buildings with roofs, windows, doors */
  SOLIDS.forEach(function(b){
    var col=hex(b.c);
    box(b.x,0,b.z,b.w,b.h,b.d,col,0);
    box(b.x,b.h,b.z,b.w+0.7,0.45,b.d+0.7,shade(col,0.62),0);
    if(b.kind==='bldg'||b.kind==='spire'){
      var rows=Math.max(1,Math.floor(b.h/3));
      for(var wy=0;wy<rows;wy++)for(var wx=-1;wx<=1;wx++){
        box(b.x+wx*b.w/3.4,1.6+wy*3,b.z+b.d/2+0.06,1.1,1.4,0.12,hex('#bfe9ff'),0);
        box(b.x+wx*b.w/3.4,1.6+wy*3,b.z-b.d/2-0.06,1.1,1.4,0.12,hex('#8fd0f2'),0);}
      box(b.x,0,b.z+b.d/2+0.08,1.7,2.7,0.16,hex('#334155'),0);
      box(b.x,b.h+0.45,b.z,2.2,1.1,2.2,shade(col,0.8),0); /* roof unit: climb reward */
    }
  });
  /* spire beacon light */
  sphere(0,18.6+Math.sin(s.t*2.5)*0.4,0,1.15,hex('#c4b5fd'),1);
  cone(0,16.4,0,1.7,2.2,hex('#7c5cff'));
  /* ziplines + towers */
  ZIPS.forEach(function(z){
    beam(z.ax,z.ay,z.az,z.bx,z.by,z.bz,0.09,hex('#f8fafc'));
    beam(z.ax,z.ay-0.35,z.az,z.bx,z.by-0.35,z.bz,0.05,hex('#f59e0b'));
    sphere(z.ax,z.ay,z.az,0.55,hex('#f59e0b'),1);
    sphere(z.bx,z.by,z.bz,0.55,hex('#f59e0b'),1);
  });
  /* respawn beacons */
  BEACONS.forEach(function(b,bi){
    box(b.x,0,b.z,3.4,0.5,3.4,hex('#334155'),0);
    box(b.x,0.5,b.z,1.1,5.2,1.1,hex('#475569'),0);
    sphere(b.x,6.3+Math.sin(s.t*3+bi)*0.35,b.z,0.95,hex('#22d3ee'),1);
    cone(b.x,4.9,b.z,1.25,1.6,hex('#0ea5e9'));
  });
  /* loot */
  LOOT.forEach(function(l){
    if(l.taken)return;
    var bobY=l.y+0.75+Math.sin(s.t*3+l.bob)*0.18;
    if(l.type==='shield'){box(l.x,bobY-0.4,l.z,0.85,0.85,0.85,hex('#38bdf8'),s.t*1.5);
      sphere(l.x,bobY+0.15,l.z,0.3,[1,1,1],1);}
    else if(l.type==='med'){box(l.x,bobY-0.35,l.z,0.95,0.7,0.95,[1,1,1],s.t);
      box(l.x,bobY-0.1,l.z,0.7,0.22,0.24,hex('#ef4444'),s.t);
      box(l.x,bobY-0.1,l.z,0.24,0.22,0.7,hex('#ef4444'),s.t);}
    else{box(l.x,bobY-0.3,l.z,1.15,0.55,0.6,hex('#f59e0b'),s.t*1.2);
      box(l.x,bobY+0.05,l.z,0.18,0.5,0.18,hex('#fde68a'),0);}
  });
  /* ring wall: orange pillars + top beam ring */
  for(var ri=0;ri<40;ri++){var ra=ri/40*6.283;
    var rx=Math.sin(ra)*s.ringR,rz=Math.cos(ra)*s.ringR;
    box(rx,0,rz,0.7,13+Math.sin(s.t*4+ri)*1.2,0.7,hex(ri%2?'#f97316':'#fdba74'),ra);}
  /* tracers */
  s.tracers.forEach(function(t){beam(t.ax,t.ay,t.az,t.bx,t.by,t.bz,0.06,hex(t.c));});
  fighters.forEach(function(f){if(f.alive)fighterMesh(f)});
}
var camPos={x:0,y:8,z:0};
function matMVP(){
  var focus=player.alive?player:(fighters.filter(function(f){return f.squad===0&&f.alive})[0]||player);
  var yaw=player.yaw,slide=player.slide>0;
  var back=player.zip?15:11.5,up=slide?4.2:6.4;
  camPos.x=focus.x-Math.sin(yaw)*back;
  camPos.z=focus.z-Math.cos(yaw)*back;
  camPos.y=focus.y+up+(s.shake>0?Math.sin(s.t*70)*s.shake*0.6:0);
  var tx=focus.x+Math.sin(yaw)*9,ty=focus.y+1.7,tz=focus.z+Math.cos(yaw)*9;
  var zx=camPos.x-tx,zy=camPos.y-ty,zz=camPos.z-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  var f=1/Math.tan(0.6),asp=960/600,near=0.1,far=460;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camPos.x+xy*camPos.y+xz*camPos.z),-(yx*camPos.x+yy*camPos.y+yz*camPos.z),
    -(zx*camPos.x+zy*camPos.y+zz*camPos.z),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++)
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];
  camPos.basis={xx:xx,xy:xy,xz:xz,yx:yx,yy:yy,yz:yz,zx:zx,zy:zy,zz:zz};
  return M;
}
function project(x,y,z){
  if(!camPos.basis)return null;
  var dx=x-camPos.x,dy=y-camPos.y,dz=z-camPos.z,b=camPos.basis;
  var cx=dx*b.xx+dy*b.xy+dz*b.xz,cy=dx*b.yx+dy*b.yy+dz*b.yz,cz=dx*b.zx+dy*b.zy+dz*b.zz;
  if(cz>-1)return null;
  var f=1/Math.tan(0.6);
  return{x:W/2+(cx/(-cz))*(f/(960/600))*W/2,y:H/2-(cy/(-cz))*f*H/2,d:-cz};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();gfxApplySize();
  buildScene();gfxExtras();
  gl.viewport(0,0,glCv.width,glCv.height);
  gl.clearColor(0.52,0.76,0.96,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.p);gl.enableVertexAttribArray(loc.c);
  gl.enableVertexAttribArray(loc.n);gl.enableVertexAttribArray(loc.mat);
  gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,52,0);
  gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,52,12);
  gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,52,24);
  gl.vertexAttribPointer(loc.mat,4,gl.FLOAT,false,52,36);
  gl.uniformMatrix4fv(loc.m,false,matMVP());
  gfxUniforms();gl.drawArrays(gl.TRIANGLES,0,verts.length/13);
  gl.deleteBuffer(buf);
  return true;
}

/* ---------- HUD overlay ---------- */
function bar(x,y,w,h,frac,col,label){
  ctx.fillStyle='rgba(15,23,42,.78)';ctx.beginPath();ctx.roundRect(x-3,y-3,w+6,h+6,7);ctx.fill();
  ctx.fillStyle='#334155';ctx.fillRect(x,y,w,h);
  ctx.fillStyle=col;ctx.fillRect(x,y,w*clamp(frac,0,1),h);
  ctx.fillStyle='#fff';ctx.font='800 13px Arial';ctx.textAlign='left';ctx.fillText(label,x+6,y+h-3);
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(34,211,238,0.13)');tg.addColorStop(1,'rgba(34,211,238,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(8,18,38,0)');bg.addColorStop(1,'rgba(8,18,38,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(34,211,238,0.22)');sg.addColorStop(1,'rgba(34,211,238,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(8,18,38,0)');vg.addColorStop(0.72,'rgba(8,18,38,0.119)');
    vg.addColorStop(1,'rgba(8,18,38,0.340)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<42;i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=H-(((i*89+s.t*(9+(i%4)*4))%(H+30)));
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(165,243,252,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(34,211,238,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(34,211,238,0.85)';ctx.lineWidth=3;
    [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]].forEach(function(cn){
      ctx.beginPath();ctx.moveTo(cn[0]+cn[2]*26,cn[1]+cn[3]*1);
      ctx.lineTo(cn[0]+cn[2]*1,cn[1]+cn[3]*1);
      ctx.lineTo(cn[0]+cn[2]*1,cn[1]+cn[3]*26);ctx.stroke();});
    ctx.restore();
  }catch(e){}
}
function drawHUD(){
  if(!ctx)return;
  ctx.clearRect(0,0,W,H);
  if(!gl){ctx.fillStyle='#7dd3fc';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#0f172a';ctx.font='900 30px Arial';ctx.textAlign='center';
    ctx.fillText('Apex Drift needs WebGL for Driftfall Isle.',W/2,H/2);}
  polishQ();
  var plan=RING_PLAN[Math.min(s.ringPhase,RING_PLAN.length-1)];
  /* top-left status */
  ctx.fillStyle='rgba(15,23,42,.74)';ctx.beginPath();ctx.roundRect(14,12,452,92,16);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='900 26px Arial';ctx.textAlign='left';
  ctx.fillText('APEX DRIFT — last squad wins',30,46);
  ctx.font='800 18px Arial';ctx.fillStyle='#bae6fd';
  ctx.fillText('Alive '+aliveList().length+' · Squads '+squadsAlive()+'/6 · Elims '+s.kills+
    ' · Squad '+squadAliveCount(0)+'/3',30,74);
  ctx.fillStyle=s.ringShrinking?'#fdba74':'#e2e8f0';ctx.font='700 16px Arial';
  ctx.fillText(s.ringShrinking?'⚠ Ring shrinking → '+Math.round(s.ringTo)+' ('+Math.ceil(s.ringT)+'s)'
    :'Ring '+Math.round(s.ringR)+' · shrinks in '+Math.ceil(Math.max(0,s.ringT))+'s',30,96);
  /* kill feed */
  ctx.font='700 14px Arial';ctx.textAlign='right';
  s.feed.forEach(function(m,i){
    ctx.fillStyle='rgba(15,23,42,.62)';
    var tw=ctx.measureText(m).width+18;
    ctx.beginPath();ctx.roundRect(W-14-tw,12+i*26,tw,22,8);ctx.fill();
    ctx.fillStyle='#fde68a';ctx.fillText(m,W-23,28+i*26);});
  ctx.textAlign='left';
  /* minimap */
  var mx=W-92,my=150,mr=72;
  ctx.fillStyle='rgba(15,23,42,.66)';ctx.beginPath();ctx.arc(mx,my,mr+8,0,6.29);ctx.fill();
  ctx.fillStyle='#2c6e49';ctx.beginPath();ctx.arc(mx,my,mr,0,6.29);ctx.fill();
  ctx.strokeStyle='#f97316';ctx.lineWidth=3;ctx.beginPath();
  ctx.arc(mx,my,mr*s.ringR/98,0,6.29);ctx.stroke();
  BEACONS.forEach(function(b){ctx.fillStyle='#22d3ee';
    ctx.fillRect(mx+b.x/98*mr-3,my+b.z/98*mr-3,6,6);});
  fighters.forEach(function(f){if(!f.alive)return;
    ctx.fillStyle=f.player?'#facc15':(f.squad===0?'#67e8f9':'#f87171');
    ctx.beginPath();ctx.arc(mx+f.x/98*mr,my+f.z/98*mr,f.player?5:3.5,0,6.29);ctx.fill();});
  ctx.fillStyle='#fff';ctx.font='800 12px Arial';ctx.textAlign='center';
  ctx.fillText('DRIFTFALL',mx,my-mr-14);ctx.textAlign='left';
  /* health / shield / abilities bottom-left */
  bar(24,H-118,300,24,player.shield/100,'#38bdf8','SHIELD '+Math.round(player.shield)+'/100');
  bar(24,H-86,300,24,player.hp/100,player.hp>35?'#4ade80':'#ef4444','HEALTH '+Math.round(player.hp)+'/100');
  ctx.fillStyle='rgba(15,23,42,.74)';ctx.beginPath();ctx.roundRect(20,H-56,560,44,12);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='800 16px Arial';
  ctx.fillText('Q Dash '+(player.dashCd>0?Math.ceil(player.dashCd)+'s':'READY')+
    '   Z Rift Dome '+(player.dome>0?'ACTIVE '+player.dome.toFixed(0)+'s':player.domeCd>0?Math.ceil(player.domeCd)+'s':'READY')+
    '   Ammo '+(player.reload>0?'…':player.ammo)+'/14  Gun Lv'+player.weapon,34,H-28);
  ctx.font='700 15px Arial';
  var ctl='WASD move · Arrows turn · Mouse/F shoot · Shift slide · Space jump/climb · E zipline/beacon · Q dash · Z dome · R reload';
  ctx.fillStyle='rgba(15,23,42,.62)';
  ctx.beginPath();ctx.roundRect(16,H-147,ctx.measureText(ctl).width+18,26,9);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.94)';
  ctx.fillText(ctl,24,H-128);
  /* crosshair + state tags */
  ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(W/2-11,H/2);ctx.lineTo(W/2+11,H/2);
  ctx.moveTo(W/2,H/2-11);ctx.lineTo(W/2,H/2+11);ctx.stroke();
  var tag=player.zip?'ZIPLINE — Space to drop':player.climb?'CLIMBING…':player.slide>0?'SLIDING!':
    player.dome>0?'RIFT DOME ACTIVE':!player.alive?'DOWN — beacon respawn '+Math.ceil(Math.max(0,s.respawnT))+'s':'';
  if(tag){ctx.textAlign='center';ctx.font='900 20px Arial';ctx.fillStyle='#fde047';
    ctx.fillText(tag,W/2,H/2+52);ctx.textAlign='left';}
  /* BOT name labels + hp pips (projected) */
  ctx.font='800 12px Arial';ctx.textAlign='center';
  fighters.forEach(function(f){
    if(f.player||!f.alive)return;
    var p=project(f.x,f.y+2.9,f.z);
    if(p&&p.d<70&&p.x>0&&p.x<W&&p.y>0&&p.y<H){
      ctx.fillStyle='rgba(15,23,42,.62)';
      var tw=ctx.measureText(f.name).width+12;
      ctx.beginPath();ctx.roundRect(p.x-tw/2,p.y-14,tw,19,7);ctx.fill();
      ctx.fillStyle=f.squad===0?'#a5f3fc':'#fecaca';ctx.fillText(f.name,p.x,p.y);
      ctx.fillStyle='#334155';ctx.fillRect(p.x-22,p.y+7,44,5);
      ctx.fillStyle=f.squad===0?'#22d3ee':'#ef4444';
      ctx.fillRect(p.x-22,p.y+7,44*clamp((f.hp+f.shield)/200,0,1),5);
    }});
  ctx.textAlign='left';
  if(s.msgT>0&&s.msg){
    ctx.textAlign='center';ctx.font='900 27px Arial';
    var mw=ctx.measureText(s.msg).width+44;
    ctx.fillStyle='rgba(15,23,42,.68)';
    ctx.beginPath();ctx.roundRect(W/2-mw/2,116,mw,50,16);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,150);ctx.textAlign='left';
  }
  if(s.over){
    ctx.fillStyle='rgba(15,23,42,.55)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.fillStyle=s.won?'#fde047':'#fff';ctx.font='900 52px Arial';
    ctx.fillText(s.won?'🏆 CHAMPIONS!':'SQUAD WIPED',W/2,H/2-10);
    ctx.font='800 22px Arial';ctx.fillStyle='#e2e8f0';
    ctx.fillText(s.msg,W/2,H/2+34);ctx.textAlign='left';
  }
}
say('Apex Drift: 6 squads drop on Driftfall! Loot shield cells, slide (Shift), zipline + climb, last squad wins.');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){
    var ne=player.alive?nearestEnemy(player,999):null;
    return{over:s.over,won:s.won,webgl:!!gl,t:Math.round(s.t*10)/10,
      alive:aliveList().length,squads:squadsAlive(),squadAlive:squadAliveCount(0),
      kills:s.kills,ringR:Math.round(s.ringR),ringPhase:s.ringPhase,
      playerHp:Math.round(player.hp),shield:Math.round(player.shield),
      playerAlive:player.alive,playerX:Math.round(player.x*10)/10,
      playerZ:Math.round(player.z*10)/10,playerY:Math.round(player.y*10)/10,
      yaw:player.yaw,sliding:player.slide>0,ziplining:!!player.zip,climbing:player.climb,
      dashCd:Math.round(player.dashCd*10)/10,domeCd:Math.round(player.domeCd*10)/10,
      dome:player.dome>0,weapon:player.weapon,
      targetYaw:ne?Math.atan2(ne.f.x-player.x,ne.f.z-player.z):null,
      nearestDist:ne?Math.round(ne.d*10)/10:null};}
};
}};
