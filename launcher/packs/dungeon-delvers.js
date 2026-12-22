/* Lumiblox 3D game pack dungeon-delvers v1.0.3 - original code/art (c) Jeffery.
   Dungeon Delvers: original roguelite crawler. Procedural rooms/corridors,
   melee + dash, rarity loot, gold/potions, spike traps, labelled enemy BOTs,
   3 floors with a boss floor. No third-party assets. */
window.__LB_PACK__={id:'dungeon-delvers',version:'1.0.3',start:function(api){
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
var GFXSUN=[0.3,0.88,0.25];
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
/* deterministic rng so every run of a floor is fair + testable */
var seed=(api.seed!=null?api.seed:987654321^(Date.now()&0xffffff))|0;
function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1))}
function pick(a){return a[Math.floor(rnd()*a.length)]}

/* ---------- loot ---------- */
var RAR=[{n:'Common',c:'#cbd5e1'},{n:'Uncommon',c:'#4ade80'},{n:'Rare',c:'#38bdf8'},
  {n:'Epic',c:'#c084fc'},{n:'Legendary',c:'#fb923c'}];
var WEP_A=['Rusty','Ember','Frost','Thorn','Gloom','Storm','Rune','Dragon','Void','Sun'];
var WEP_B=['Sword','Axe','Mace','Blade','Spear','Hammer'];
var ARM_A=['Padded','Iron','Chain','Scale','Plate','Shadow','Crystal'];
function rollRarity(floor){var r=rnd()-(floor-1)*0.06;
  return r<0.34?0:r<0.62?1:r<0.83?2:r<0.95?3:4;}
function makeLoot(floor){
  var rar=rollRarity(floor),kind=rnd()<0.55?'weapon':'armor';
  if(kind==='weapon')return{kind:kind,rar:rar,name:pick(WEP_A)+' '+pick(WEP_B),
    power:15+rar*7+floor*3+ri(0,4)};
  return{kind:kind,rar:rar,name:pick(ARM_A)+' Armor',power:rar*2+floor+ri(0,2)};
}

/* ---------- dungeon generation ---------- */
var GW=34,GH=34,TILE=2;
function wx(gx){return (gx-GW/2+0.5)*TILE}
function wz(gz){return (gz-GH/2+0.5)*TILE}
function gxOf(x){return Math.floor(x/TILE+GW/2)}
function gzOf(z){return Math.floor(z/TILE+GH/2)}
var grid=[],rooms=[],enemies=[],chests=[],traps=[],pickups=[],torches=[];
var stairs={x:0,z:0,open:false};
function isWallGX(gx,gz){if(gx<0||gz<0||gx>=GW||gz>=GH)return true;return grid[gz][gx]===0}
function solidAt(x,z){return isWallGX(gxOf(x),gzOf(z))}
function canStand(x,z,r){
  return !solidAt(x-r,z-r)&&!solidAt(x+r,z-r)&&!solidAt(x-r,z+r)&&!solidAt(x+r,z+r);
}
function tryMove(e,dx,dz){
  var r=e.boss?0.85:0.45;
  if(canStand(e.x+dx,e.z,r))e.x+=dx;
  if(canStand(e.x,e.z+dz,r))e.z+=dz;
}
function carve(x,z,w,h){for(var j=z;j<z+h;j++)for(var i=x;i<x+w;i++)
  if(i>0&&j>0&&i<GW-1&&j<GH-1)grid[j][i]=1;}
function corridor(x1,z1,x2,z2){
  var x=x1,z=z1;
  while(x!==x2){carve(x,z,1,2);x+=x<x2?1:-1;}
  while(z!==z2){carve(x,z,2,1);z+=z<z2?1:-1;}
  carve(x2,z2,2,2);
}
function floorTilesFar(minD){
  var out=[];
  for(var j=1;j<GH-1;j++)for(var i=1;i<GW-1;i++)
    if(grid[j][i]===1&&dist(wx(i),wz(j),player.x,player.z)>minD)out.push({gx:i,gz:j});
  return out;
}
/* BFS path on the tile grid (enemy navigation through corridors) */
function bfsPath(sx,sz,tx,tz){
  var sgx=gxOf(sx),sgz=gzOf(sz),tgx=gxOf(tx),tgz=gzOf(tz);
  if(isWallGX(tgx,tgz))return null;
  var prev={},seen={},q=[[sgx,sgz]];seen[sgx+','+sgz]=1;
  var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  while(q.length){
    var cur=q.shift();
    if(cur[0]===tgx&&cur[1]===tgz){
      var path=[],k=cur[0]+','+cur[1];
      while(k){var p=k.split(',');path.push({x:wx(+p[0]),z:wz(+p[1])});k=prev[k];}
      path.reverse();return path;
    }
    for(var d=0;d<4;d++){var nx=cur[0]+dirs[d][0],nz=cur[1]+dirs[d][1],kk=nx+','+nz;
      if(!seen[kk]&&!isWallGX(nx,nz)){seen[kk]=1;prev[kk]=cur[0]+','+cur[1];q.push([nx,nz]);}}
  }
  return null;
}

/* ---------- player / state ---------- */
var player={x:0,z:0,face:Math.PI,hp:100,maxHp:100,gold:0,potions:2,
  weapon:{kind:'weapon',rar:0,name:'Rusty Sword',power:16},
  armor:{kind:'armor',rar:0,name:'Padded Armor',power:1},
  atkCd:0,swing:0,dashCd:0,dashT:0,iframes:0,walk:0,hurt:0};
var s={t:0,floor:1,over:false,won:false,awarded:false,msg:'',msgT:0,
  kills:0,lootFound:0,shake:0,bossName:''};
function say(m){s.msg=m;s.msgT=3.4;hud(m)}
var ETYPES=[
  {n:'Slime',hp:34,dmg:6,sp:2.6,c:'#4ade80',r:0.55},
  {n:'Goblin',hp:42,dmg:8,sp:3.6,c:'#a3e635',r:0.45},
  {n:'Skeleton',hp:52,dmg:10,sp:3.1,c:'#e2e8f0',r:0.45},
  {n:'Cultist',hp:48,dmg:12,sp:3.3,c:'#c084fc',r:0.45},
  {n:'Brute',hp:95,dmg:15,sp:2.4,c:'#f87171',r:0.7}];
function spawnEnemy(type,x,z,floor,boss){
  var e={name:'BOT '+(boss?'Gloom King':type.n),type:type.n,x:x,z:z,boss:!!boss,
    maxHp:boss?620:Math.round(type.hp*(1+(floor-1)*0.45)),
    dmg:boss?18:type.dmg+(floor-1)*3,speed:boss?2.7:type.sp,
    color:boss?'#7c3aed':type.c,r:boss?1.05:type.r,face:0,atkCd:0,windup:0,
    hurt:0,wob:rnd()*6.28,path:null,pathT:rnd()*0.5,slamCd:4,slamT:0,chargeCd:7,chargeT:0,dead:false};
  e.hp=e.maxHp;enemies.push(e);return e;
}
function genFloor(floor){
  s.floor=floor;grid=[];rooms=[];enemies=[];chests=[];traps=[];pickups=[];torches=[];
  for(var j=0;j<GH;j++){grid.push([]);for(var i=0;i<GW;i++)grid[j].push(0);}
  var tries=0;
  while(rooms.length<9&&tries<300){tries++;
    var w=ri(5,8),h=ri(5,7),x=ri(1,GW-w-1),z=ri(1,GH-h-1),ok=true;
    for(var k=0;k<rooms.length;k++){var r=rooms[k];
      if(x<r.x+r.w+2&&x+w+2>r.x&&z<r.z+r.h+2&&z+h+2>r.z){ok=false;break;}}
    if(!ok)continue;
    rooms.push({x:x,z:z,w:w,h:h,cx:x+Math.floor(w/2),cz:z+Math.floor(h/2)});
    carve(x,z,w,h);
  }
  for(var c=1;c<rooms.length;c++)
    corridor(rooms[c-1].cx,rooms[c-1].cz,rooms[c].cx,rooms[c].cz);
  /* extra loop corridor so the floor is not one dead-end chain */
  if(rooms.length>4)corridor(rooms[rooms.length-1].cx,rooms[rooms.length-1].cz,rooms[1].cx,rooms[1].cz);
  player.x=wx(rooms[0].cx);player.z=wz(rooms[0].cz);player.face=Math.PI;
  var last=rooms[rooms.length-1];
  stairs={x:wx(last.cx),z:wz(last.cz),open:false};
  /* torches on room corners */
  rooms.forEach(function(r){torches.push({x:wx(r.x),z:wz(r.z)});
    torches.push({x:wx(r.x+r.w-1),z:wz(r.z+r.h-1)});});
  /* chests in far rooms */
  for(var ci=0;ci<3;ci++){
    var room=rooms[ri(2,rooms.length-1)];
    chests.push({x:wx(room.cx)+ri(-2,2),z:wz(room.cz)+ri(-2,2),opened:false,loot:makeLoot(floor)});
  }
  /* spike traps */
  var far=floorTilesFar(9);
  for(var ti=0;ti<7&&far.length;ti++){
    var ft=far.splice(ri(0,far.length-1),1)[0];
    traps.push({x:wx(ft.gx),z:wz(ft.gz),phase:rnd()*2.4});
  }
  /* enemies */
  var count=floor===3?5:7+floor*2; /* 9 / 11 / boss+4 */
  var spots=floorTilesFar(11);
  for(var ei=0;ei<count&&spots.length;ei++){
    var sp=spots.splice(ri(0,spots.length-1),1)[0];
    var type=ETYPES[Math.min(ETYPES.length-1,ri(0,1+floor))];
    spawnEnemy(type,wx(sp.gx),wz(sp.gz),floor,false);
  }
  if(floor===3){
    var boss=spawnEnemy(ETYPES[4],stairs.x,stairs.z-3,floor,true);
    s.bossName=boss.name;stairs.open=false;
    say('FLOOR 3 — the BOT Gloom King waits. Defeat him!');
  }else{
    s.bossName='';
    say('Floor '+floor+' — clear the BOT monsters, then take the glowing stairs!');
  }
  hud('Dungeon Delvers floor '+floor+': WASD move, Space/click attack, Shift dash, Q potion.');
}
function aliveEnemies(){return enemies.filter(function(e){return !e.dead})}
function endRun(won,msg){
  if(s.over)return;s.over=true;s.won=won;say(msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(350+Math.min(250,Math.floor(player.gold/2)),
        'Dungeon cleared! The BOT Gloom King falls. +Coins for gold hauled out.');
      else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}
function hurtPlayer(dmg,src){
  if(player.iframes>0||player.dashT>0||s.over)return;
  var real=Math.max(1,dmg-player.armor.power);
  player.hp-=real;player.iframes=0.55;player.hurt=0.35;s.shake=0.3;
  say(src+' hits you for '+real+'! HP '+Math.max(0,Math.ceil(player.hp)));
  if(player.hp<=0){player.hp=0;endRun(false,'You fell on floor '+s.floor+' with '+player.gold+' gold. The dungeon keeps its treasure.');}
}
function killEnemy(e){
  e.dead=true;s.kills++;
  var gold=ri(6,16)+(e.boss?200:0);player.gold+=gold;
  pickups.push({x:e.x+0.5,z:e.z,kind:'gold',amt:gold,t:0});
  if(rnd()<0.3)pickups.push({x:e.x-0.6,z:e.z+0.4,kind:'potion',amt:1,t:0});
  if(rnd()<0.22)pickups.push({x:e.x,z:e.z-0.7,kind:'heart',amt:18,t:0});
  if(e.boss){endRun(true,'🏆 You defeated the BOT Gloom King and cleared the dungeon! Gold: '+player.gold);return;}
  var left=aliveEnemies().length;
  if(left===0&&s.floor<3){stairs.open=true;say('Floor clear! The stairs glow — descend to floor '+(s.floor+1)+'.');}
  else say(e.name+' defeated! +'+gold+' gold · '+left+' BOTs left');
}
function attack(){
  if(player.atkCd>0)return;
  player.atkCd=0.38;player.swing=0.22;
  /* auto-face nearest enemy in reach so melee feels fair */
  var best=null,bd=3.4;
  enemies.forEach(function(e){if(e.dead)return;var d=dist(player.x,player.z,e.x,e.z);
    if(d<bd){bd=d;best=e;}});
  if(best)player.face=Math.atan2(best.x-player.x,best.z-player.z);
  var fx=Math.sin(player.face),fz=Math.cos(player.face);
  enemies.forEach(function(e){
    if(e.dead)return;
    var dx=e.x-player.x,dz=e.z-player.z,d=Math.hypot(dx,dz);
    if(d<2.6+e.r&&(d<0.9||(dx*fx+dz*fz)/(d||1)>0.15)){
      e.hp-=player.weapon.power;e.hurt=0.25;
      tryMove(e,dx/(d||1)*0.7,dz/(d||1)*0.7);
      if(e.hp<=0)killEnemy(e);
      else say('Hit '+e.name+' — '+Math.ceil(e.hp)+' HP left');
    }
  });
}

/* ---------- simulation ---------- */
function stepEnemy(e,dt){
  if(e.dead)return;
  e.wob+=dt*6;if(e.hurt>0)e.hurt-=dt;if(e.atkCd>0)e.atkCd-=dt;
  var d=dist(e.x,e.z,player.x,player.z);
  var aggro=e.boss?26:15;
  if(d>aggro&&e.hp>=e.maxHp){ /* idle wander near home */
    e.face+=Math.sin(s.t*0.7+e.wob)*dt*0.8;
    tryMove(e,Math.sin(e.face)*e.speed*0.25*dt,Math.cos(e.face)*e.speed*0.25*dt);
    return;
  }
  e.face=Math.atan2(player.x-e.x,player.z-e.z);
  /* boss slam: telegraph ring, then AoE — dash out of it */
  if(e.boss){
    e.slamCd-=dt;e.chargeCd-=dt;
    if(e.slamT>0){e.slamT-=dt;
      if(e.slamT<=0){s.shake=0.5;
        if(dist(e.x,e.z,player.x,player.z)<4.2)hurtPlayer(26,e.name+' slam');
        else say('You dodged the slam!');}
      return;
    }
    if(e.slamCd<=0&&d<5){e.slamT=0.85;e.slamCd=5;say('⚠ BOT Gloom King slams — DASH away!');return;}
    if(e.chargeT>0){e.chargeT-=dt;
      tryMove(e,Math.sin(e.face)*8.5*dt,Math.cos(e.face)*8.5*dt);
      if(d<1.9)hurtPlayer(16,e.name+' charge');
      return;
    }
    if(e.chargeCd<=0&&d>5&&d<13){e.chargeT=0.7;e.chargeCd=8;say('⚠ BOT Gloom King charges!');return;}
  }
  var reach=e.boss?2.1:1.55;
  if(d<reach){
    if(e.windup<=0&&e.atkCd<=0)e.windup=0.42;
    if(e.windup>0){e.windup-=dt;
      if(e.windup<=0){e.atkCd=1.05;
        if(dist(e.x,e.z,player.x,player.z)<reach+0.7)hurtPlayer(e.dmg,e.name);}}
    return;
  }
  e.windup=0;
  /* navigate: direct if close, BFS through corridors otherwise */
  var tx=player.x,tz=player.z;
  e.pathT-=dt;
  if(d>4.5){
    if(e.pathT<=0){e.path=bfsPath(e.x,e.z,player.x,player.z);e.pathT=0.6;}
    if(e.path&&e.path.length>1){tx=e.path[1].x;tz=e.path[1].z;
      if(dist(e.x,e.z,tx,tz)<0.5&&e.path.length>2){tx=e.path[2].x;tz=e.path[2].z;}}
  }
  var dx=tx-e.x,dz=tz-e.z,dl=Math.hypot(dx,dz)||1;
  tryMove(e,dx/dl*e.speed*dt,dz/dl*e.speed*dt);
}
function step(dt){
  if(s.over)return;
  s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;
  if(player.atkCd>0)player.atkCd-=dt;
  if(player.swing>0)player.swing-=dt;
  if(player.dashCd>0)player.dashCd-=dt;
  if(player.iframes>0)player.iframes-=dt;
  if(player.hurt>0)player.hurt-=dt;
  /* movement: WASD in world axes, camera looks north */
  var mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  var mz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  var ml=Math.hypot(mx,mz);
  if(ml>0){mx/=ml;mz/=ml;player.face=Math.atan2(mx,mz);player.walk+=dt*10;}
  if((keys.shift||keys.f)&&player.dashCd<=0&&player.dashT<=0){
    player.dashT=0.22;player.dashCd=1.1;
    if(ml===0){mx=Math.sin(player.face);mz=Math.cos(player.face);}
    say('Dash!');
  }
  var speed=player.dashT>0?17:6.4;
  if(player.dashT>0){player.dashT-=dt;
    if(ml===0){mx=Math.sin(player.face);mz=Math.cos(player.face);}}
  if(ml>0||player.dashT>0)tryMove(player,mx*speed*dt,mz*speed*dt);
  if(keys[' ']||keys.space||keys.j||mouse.down)attack();
  if(keys.q&&player.potions>0&&player.hp<player.maxHp){
    player.potions--;player.hp=Math.min(player.maxHp,player.hp+45);
    keys.q=false;say('Potion! HP '+Math.ceil(player.hp)+' · '+player.potions+' left');
  }
  /* traps: spikes rise on a cycle */
  traps.forEach(function(tr){
    var cyc=(s.t+tr.phase)%2.4;
    tr.up=cyc>1.5;
    if(tr.up&&dist(player.x,player.z,tr.x,tr.z)<0.85)hurtPlayer(11,'Spike trap');
  });
  /* chests auto-open on touch */
  chests.forEach(function(ch){
    if(ch.opened||dist(player.x,player.z,ch.x,ch.z)>1.7)return;
    ch.opened=true;s.lootFound++;
    var loot=ch.loot,cur=loot.kind==='weapon'?player.weapon:player.armor;
    if(loot.power>cur.power){
      if(loot.kind==='weapon')player.weapon=loot;else player.armor=loot;
      say('🎁 '+RAR[loot.rar].n+' '+loot.name+' ('+loot.power+') equipped!');
    }else{
      var g=20+loot.rar*15;player.gold+=g;
      say('🎁 '+RAR[loot.rar].n+' '+loot.name+' sold for '+g+' gold');
    }
    if(rnd()<0.6){player.potions++;say(s.msg+' · +1 potion');}
  });
  /* pickups */
  pickups=pickups.filter(function(p){
    p.t+=dt;
    if(dist(player.x,player.z,p.x,p.z)<1.25){
      if(p.kind==='potion'){player.potions++;say('+1 potion ('+player.potions+')');}
      if(p.kind==='heart'){player.hp=Math.min(player.maxHp,player.hp+p.amt);
        say('+'+p.amt+' HP');}
      return false;
    }
    return p.t<40;
  });
  enemies.forEach(function(e){stepEnemy(e,dt)});
  /* stairs */
  if(s.floor<3&&stairs.open&&dist(player.x,player.z,stairs.x,stairs.z)<1.8){
    player.hp=Math.min(player.maxHp,player.hp+25);
    genFloor(s.floor+1);
  }
}

/* ---------- WebGL renderer (pattern from tumble-beans) ---------- */
var gl=null,glCv=null,prog=null,loc={},lastMVP=null;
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
  quad(a,b,b2,a2,shade(col,0.8));quad(e,f,f2,e2,shade(col,0.92));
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
var FLOOR_COLS=['#3f3d56','#45415e','#3a3850','#4a4568'];
var WALL_COLS=['#5b5570','#655e7d','#524c68'];
function heroMesh(){
  var fx=Math.sin(player.face),fz=Math.cos(player.face),ex=fz,ez=-fx;
  var bob=Math.abs(Math.sin(player.walk))*0.12;
  var body=player.hurt>0?hex('#f87171'):hex('#2563eb');
  box(player.x,0.55+bob,player.z,0.85,0.95,0.55,body,player.face);          /* torso */
  sphere(player.x,1.85+bob,player.z,0.42,hex('#fcd9b8'),1);                 /* head */
  cone(player.x,2.12+bob,player.z,0.46,0.55,hex('#94a3b8'));                /* helm */
  sphere(player.x+fx*0.36,1.9+bob,player.z+fz*0.36,0.09,hex('#111827'),1);  /* nose dir */
  var sw=Math.sin(player.walk)*0.35;
  box(player.x+ex*0.3+fx*sw,0,player.z+ez*0.3+fz*sw,0.32,0.6,0.32,hex('#1e3a8a'),player.face);
  box(player.x-ex*0.3-fx*sw,0,player.z-ez*0.3-fz*sw,0.32,0.6,0.32,hex('#1e3a8a'),player.face);
  /* shield arm */
  box(player.x-ex*0.62+fx*0.25,0.8+bob,player.z-ez*0.62+fz*0.25,0.16,0.85,0.7,
      hex(RAR[player.armor.rar].c),player.face);
  /* sword arm: swings in an arc */
  var swingA=player.swing>0?(0.22-player.swing)/0.22*Math.PI*1.2-1.6:0.5;
  var sx=player.x+ex*0.62,sxz=player.z+ez*0.62;
  var dirA=player.face+swingA;
  box(sx+Math.sin(dirA)*0.75,1.15+bob,sxz+Math.cos(dirA)*0.75,0.13,0.13,1.5,
      hex(RAR[player.weapon.rar].c),dirA);
  box(sx+Math.sin(dirA)*0.18,1.12+bob,sxz+Math.cos(dirA)*0.18,0.5,0.1,0.14,
      hex('#facc15'),dirA);
  /* polish: cape, helm plume, belt glow */
  box(player.x-fx*0.42,0.35+bob,player.z-fz*0.42,0.8,1.15,0.14,hex('#7c2d12'),player.face);
  cone(player.x-fx*0.15,2.55+bob,player.z-fz*0.15,0.16,0.55,hex('#dc2626'));
  box(player.x,0.62+bob,player.z,0.9,0.16,0.6,hex('#facc15'),player.face);
  if(player.dashT>0)sphere(player.x-fx*0.9,0.9,player.z-fz*0.9,0.55,hex('#7dd3fc'),1);
}
function enemyMesh(e){
  var col=e.hurt>0?hex('#ffffff'):hex(e.color);
  var fx=Math.sin(e.face),fz=Math.cos(e.face),ex=fz,ez=-fx;
  var bob=Math.abs(Math.sin(e.wob))*0.1,sc=e.boss?1.9:1;
  if(e.type==='Slime'&&!e.boss){
    sphere(e.x,0.55+bob*0.5,e.z,0.68,col,0.75);
    sphere(e.x+fx*0.45,0.75,e.z+fz*0.45,0.12,hex('#052e16'),1);
    sphere(e.x+fx*0.4+ex*0.28,0.85,e.z+fz*0.4+ez*0.28,0.09,hex('#052e16'),1);
    sphere(e.x+fx*0.4-ex*0.28,0.85,e.z+fz*0.4-ez*0.28,0.09,hex('#052e16'),1);
    return;
  }
  box(e.x,0.5*sc+bob,e.z,0.85*sc,0.95*sc,0.55*sc,col,e.face);
  sphere(e.x,1.8*sc+bob,e.z,0.42*sc,e.type==='Skeleton'?hex('#f8fafc'):col,1);
  sphere(e.x+fx*0.36*sc+ex*0.16*sc,1.88*sc+bob,e.z+fz*0.36*sc+ez*0.16*sc,0.09*sc,hex('#ef4444'),1);
  sphere(e.x+fx*0.36*sc-ex*0.16*sc,1.88*sc+bob,e.z+fz*0.36*sc-ez*0.16*sc,0.09*sc,hex('#ef4444'),1);
  if(e.type==='Goblin'||e.boss){ /* ears / horns */
    cone(e.x+ex*0.5*sc,1.95*sc+bob,e.z+ez*0.5*sc,0.14*sc,0.55*sc,col);
    cone(e.x-ex*0.5*sc,1.95*sc+bob,e.z-ez*0.5*sc,0.14*sc,0.55*sc,col);
  }
  if(e.type==='Cultist')cone(e.x,2.05*sc+bob,e.z,0.5,0.8,hex('#581c87'));
  if(e.boss){ /* crown + cape + big sword */
    box(e.x,2.35*sc+bob,e.z,0.7,0.3,0.7,hex('#facc15'),s.t*0.5);
    box(e.x-fx*0.5,0.2,e.z-fz*0.5,1.5,2.6,0.18,hex('#4c1d95'),e.face);
    var raise=e.slamT>0?1.6:0.4;
    box(e.x+ex*1.2+fx*0.6,1.6+raise,e.z+ez*1.2+fz*0.6,0.2,2.2,0.2,hex('#c084fc'),e.face);
  }else{
    var raise2=e.windup>0?0.9:0;
    box(e.x+ex*0.62+fx*0.4,1.1+bob+raise2,e.z+ez*0.62+fz*0.4,0.11,0.11,1.05,
        hex('#cbd5e1'),e.face+(e.windup>0?-0.9:0.4));
  }
  box(e.x+ex*0.3*sc,0,e.z+ez*0.3*sc,0.32*sc,0.55*sc,0.32*sc,shade(col,0.65),e.face);
  box(e.x-ex*0.3*sc,0,e.z-ez*0.3*sc,0.32*sc,0.55*sc,0.32*sc,shade(col,0.65),e.face);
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
 gfxSky(player.x,player.z,95,[0.05,0.04,0.13]);
 gfxBlob(player.x,0.05,player.z,0.95);
 enemies.forEach(function(e){if(!e.dead)gfxBlob(e.x,0.05,e.z,e.boss?1.6:0.95);});
 torches.forEach(function(t){if(dist(t.x,t.z,player.x,player.z)>26)return;
  gfxDisc(t.x,0.04,t.z,2.2,[1,0.55,0.18],0.08,2);});
 gfxDisc(player.x,0.03,player.z,3.1,[0.55,0.35,1],0.07,2);
 gfxParticles(player.x,0.3,player.z,15,4.2,80,[1,0.72,0.38],0.055,0.5);
 gfxParticles(player.x,0.5,player.z,12,3.6,50,[0.8,0.7,1],0.045,0.28);}

function gfxUniforms(){if(!gl)return;gl.useProgram(prog);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 var sway=Math.sin(s.t*0.021)*0.06;
 var sd=[GFXSUN[0]+sway,GFXSUN[1],GFXSUN[2]+Math.cos(s.t*0.017)*0.05];
 var sl=Math.hypot(sd[0],sd[1],sd[2])||1;
 gl.uniform3f(loc.uSun,sd[0]/sl,sd[1]/sl,sd[2]/sl);
 var cp=[player.x,17.5,player.z+14.5];gl.uniform3f(loc.uCam,cp[0],cp[1],cp[2]);
 gl.uniform1f(loc.uTime,s.t);gl.uniform1f(loc.uPost,GFX.post?1:0);
 var flick=0.92+Math.sin(s.t*11)*0.05+Math.sin(s.t*23.7)*0.04;
 gl.uniform3f(loc.uFogCol,0.07,0.05,0.16);gl.uniform1f(loc.uFogDen,0.019);
 gl.uniform3f(loc.uSunCol,0.92*flick,0.60*flick,0.34*flick);gl.uniform3f(loc.uAmb,0.20,0.18,0.34);}
function buildScene(){
  verts=[];
  box(player.x,-1.4,player.z,90,1,90,hex('#17142b'),0); /* void under dungeon */
  var pgx=gxOf(player.x),pgz=gzOf(player.z),R=13;
  for(var j=Math.max(0,pgz-R);j<=Math.min(GH-1,pgz+R);j++)
  for(var i=Math.max(0,pgx-R);i<=Math.min(GW-1,pgx+R);i++){
    var x=wx(i),z=wz(j);
    if(grid[j][i]===1){
      box(x,-0.35,z,TILE,0.35,TILE,hex(FLOOR_COLS[(i*7+j*13)%4]),0);
      if((i+j)%7===0)box(x,0.01,z,0.5,0.04,0.5,hex('#2e2a47'),0); /* cracked tile */
    }else{
      /* only draw walls touching floor */
      var near=grid[j][i-1]===1||grid[j][i+1]===1||(grid[j-1]&&grid[j-1][i]===1)||
               (grid[j+1]&&grid[j+1][i]===1);
      if(!near)continue;
      /* cutaway: walls south of the hero stay low so they never hide the fight */
      var h=z>player.z+1.5?0.75:3.1;
      box(x,0,z,TILE,h,TILE,hex(WALL_COLS[(i*5+j*11)%3]),0);
      if(h>2)box(x,h,z,TILE+0.18,0.28,TILE+0.18,hex('#7a7294'),0);
    }
  }
  torches.forEach(function(t){
    if(dist(t.x,t.z,player.x,player.z)>27)return;
    box(t.x,0,t.z,0.18,1.5,0.18,hex('#78350f'),0);
    var fl=0.3+Math.sin(s.t*11+t.x)*0.07;
    cone(t.x,1.5,t.z,fl,0.75,hex('#fb923c'));
    sphere(t.x,1.85,t.z,0.2,hex('#fde68a'),1.3);
  });
  traps.forEach(function(tr){
    box(tr.x,0.02,tr.z,1.5,0.1,1.5,hex('#7f1d1d'),0);
    var h=tr.up?0.85:0.18;
    for(var a=-1;a<=1;a++)for(var b=-1;b<=1;b++)
      cone(tr.x+a*0.45,0.08,tr.z+b*0.45,0.15,h,hex('#e2e8f0'));
  });
  chests.forEach(function(ch){
    var glow=ch.opened?'#57534e':RAR[ch.loot.rar].c;
    box(ch.x,0,ch.z,1.15,0.65,0.85,hex('#92400e'),0.4);
    box(ch.x,ch.opened?0.75:0.62,ch.z-0.15,1.2,0.3,0.9,hex('#b45309'),0.4);
    box(ch.x,0.35,ch.z+0.45,0.28,0.4,0.12,hex(glow),0.4);
    if(!ch.opened)sphere(ch.x,1.35+Math.sin(s.t*3+ch.x)*0.15,ch.z,0.22,hex(glow),1);
  });
  pickups.forEach(function(p){
    var bob=0.45+Math.sin(s.t*4+p.x)*0.12;
    if(p.kind==='gold')sphere(p.x,bob,p.z,0.3,hex('#facc15'),0.5);
    else if(p.kind==='potion'){sphere(p.x,bob,p.z,0.3,hex('#ef4444'),1.15);
      box(p.x,bob+0.3,p.z,0.16,0.3,0.16,hex('#fca5a5'),0);}
    else sphere(p.x,bob,p.z,0.34,hex('#f472b6'),1);
  });
  /* stairs / boss portal */
  if(s.floor<3){
    for(var st=0;st<4;st++)
      box(stairs.x,0.12*st,stairs.z+0.9-st*0.55,2.2,0.24,0.6,
          hex(stairs.open?'#38bdf8':'#475569'),0);
    if(stairs.open){
      sphere(stairs.x,2+Math.sin(s.t*2.6)*0.25,stairs.z-0.6,0.55,hex('#7dd3fc'),1.4);
      cone(stairs.x,0.4,stairs.z-0.6,0.85,2.4,hex('#0ea5e9'));
    }
  }else{
    box(stairs.x,0,stairs.z,4.6,0.3,4.6,hex('#581c87'),0.78); /* boss dais */
    cone(stairs.x-2.4,0,stairs.z-2.4,0.6,3.4,hex('#7c3aed'));
    cone(stairs.x+2.4,0,stairs.z-2.4,0.6,3.4,hex('#7c3aed'));
  }
  /* polish: drifting dust motes, glowing rune tiles, torch halo sparks */
  for(var dm=0;dm<30;dm++){var da=dm*2.399,dr=3+(dm*7)%17;
    sphere(player.x+Math.sin(da)*dr,0.7+((dm*11)%24)/10+Math.sin(s.t*0.9+dm)*0.3,
      player.z+Math.cos(da)*dr,0.06,hex(dm%3?'#fde68a':'#c4b5fd'),1);}
  for(var rt=0;rt<14;rt++){var ra2=rt*2.399,rr3=4+(rt*5)%13;
    var rx2=player.x+Math.sin(ra2)*rr3,rz2=player.z+Math.cos(ra2)*rr3;
    if(!solidAt(rx2,rz2))box(rx2,0.03,rz2,0.7,0.05,0.7,
      hex(rt%2?'#7c3aed':'#0ea5e9'),s.t*0.6+rt);}
  torches.forEach(function(t){
    if(dist(t.x,t.z,player.x,player.z)>24)return;
    sphere(t.x,2.5+Math.sin(s.t*3+t.x)*0.2,t.z,0.1,hex('#fed7aa'),1);
    sphere(t.x+Math.sin(s.t*2.2+t.z)*0.4,3.1+((s.t*0.7+t.x)%1)*0.8,t.z,0.07,hex('#fb923c'),1);});
  /* boss slam telegraph ring */
  enemies.forEach(function(e){
    if(e.boss&&e.slamT>0){
      var rr2=4.2*(1-e.slamT/0.85);
      for(var a=0;a<16;a++){var an=a/16*6.283;
        box(e.x+Math.sin(an)*rr2,0.05,e.z+Math.cos(an)*rr2,0.5,0.12,0.5,hex('#ef4444'),an);}
    }
  });
  enemies.forEach(function(e){if(!e.dead)enemyMesh(e)});
  heroMesh();
}
function matMVP(){
  var camX=player.x,camZ=player.z+14.5,
      camY=17.5+(s.shake>0?Math.sin(s.t*70)*s.shake*0.6:0);
  var tx=player.x,ty=0.6,tz=player.z-2.2;
  var zx=camX-tx,zy=camY-ty,zz=camZ-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  var f=1/Math.tan(0.58),asp=960/600,near=0.1,far=220;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camX+xy*camY+xz*camZ),-(yx*camX+yy*camY+yz*camZ),-(zx*camX+zy*camY+zz*camZ),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++)
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];
  lastMVP=M;return M;
}
function project(x,y,z){
  if(!lastMVP)return null;var m=lastMVP;
  var cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],
      cw=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(cw<=0.1)return null;
  return{x:(cx/cw*0.5+0.5)*W,y:(0.5-cy/cw*0.5)*H};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();gfxApplySize();
  buildScene();gfxExtras();
  gl.viewport(0,0,glCv.width,glCv.height);
  gl.clearColor(0.05,0.04,0.11,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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
function rr(x,y,w,h,r){ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(251,146,60,0.13)');tg.addColorStop(1,'rgba(251,146,60,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(8,5,20,0)');bg.addColorStop(1,'rgba(8,5,20,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(251,146,60,0.20)');sg.addColorStop(1,'rgba(251,146,60,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(8,5,20,0)');vg.addColorStop(0.72,'rgba(8,5,20,0.161)');
    vg.addColorStop(1,'rgba(8,5,20,0.460)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<42;i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=H-(((i*89+s.t*(9+(i%4)*4))%(H+30)));
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(253,224,71,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(251,146,60,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(251,146,60,0.85)';ctx.lineWidth=3;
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
  if(!gl){ctx.fillStyle='#17142b';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff';ctx.font='900 30px Arial';ctx.textAlign='center';
    ctx.fillText('Dungeon Delvers needs WebGL for its 3D dungeon.',W/2,H/2);}
  polishQ();
  ctx.textAlign='left';
  /* main panel */
  ctx.fillStyle='rgba(10,8,24,.78)';rr(14,12,470,104,16);
  ctx.fillStyle='#fff';ctx.font='900 26px Arial';
  ctx.fillText('⚔ Dungeon Delvers · Floor '+s.floor+'/3'+
    (s.floor===3?' · BOSS':''),30,46);
  /* HP bar */
  ctx.fillStyle='rgba(255,255,255,.18)';rr(30,56,250,20,8);
  ctx.fillStyle=player.hp>35?'#22c55e':'#ef4444';
  rr(30,56,250*clamp(player.hp/player.maxHp,0,1),20,8);
  ctx.fillStyle='#fff';ctx.font='900 15px Arial';
  ctx.fillText('HP '+Math.ceil(player.hp)+'/'+player.maxHp,38,71);
  ctx.font='800 17px Arial';ctx.fillStyle='#fde68a';
  ctx.fillText('🪙 '+player.gold+' gold   🧪 '+player.potions+' potions (Q)',296,71);
  ctx.font='700 15px Arial';
  ctx.fillStyle=RAR[player.weapon.rar].c;
  ctx.fillText(RAR[player.weapon.rar].n+' '+player.weapon.name+' · '+player.weapon.power+' dmg',30,98);
  ctx.fillStyle=RAR[player.armor.rar].c;
  ctx.fillText(RAR[player.armor.rar].n+' '+player.armor.name+' · -'+player.armor.power+' dmg taken',268,98);
  /* objective */
  var left=aliveEnemies().length;
  ctx.fillStyle='rgba(10,8,24,.72)';rr(14,H-78,560,62,14);
  ctx.fillStyle='#e0e7ff';ctx.font='800 17px Arial';
  ctx.fillText(s.floor===3?'Objective: defeat the BOT Gloom King!':
    stairs.open?'Objective: take the glowing stairs down!':
    'Objective: clear '+left+' BOT monsters to open the stairs',30,H-48);
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='700 15px Arial';
  ctx.fillText('WASD move · Space/click attack · Shift dash · Q potion',30,H-26);
  /* minimap */
  var mm=150,mx0=W-mm-16,my0=14,cell=mm/GW;
  ctx.fillStyle='rgba(10,8,24,.78)';rr(mx0-8,my0-8,mm+16,mm+34,14);
  for(var j=0;j<GH;j++)for(var i=0;i<GW;i++)if(grid[j][i]===1){
    ctx.fillStyle='rgba(148,140,190,.55)';
    ctx.fillRect(mx0+i*cell,my0+j*cell,cell,cell);}
  function dot(x,z,c,r){ctx.fillStyle=c;ctx.beginPath();
    ctx.arc(mx0+(gxOf(x)+0.5)*cell,my0+(gzOf(z)+0.5)*cell,r,0,6.29);ctx.fill();}
  chests.forEach(function(ch){if(!ch.opened)dot(ch.x,ch.z,'#facc15',3)});
  if(s.floor<3)dot(stairs.x,stairs.z,stairs.open?'#38bdf8':'#64748b',4);
  enemies.forEach(function(e){if(!e.dead)dot(e.x,e.z,e.boss?'#c084fc':'#ef4444',e.boss?5:3)});
  dot(player.x,player.z,'#fff',4);
  ctx.fillStyle='#fff';ctx.font='800 13px Arial';ctx.textAlign='center';
  ctx.fillText('MAP · you=white · BOT=red',mx0+mm/2,my0+mm+18);ctx.textAlign='left';
  /* boss HP */
  var boss=null;enemies.forEach(function(e){if(e.boss&&!e.dead)boss=e});
  if(boss){
    ctx.fillStyle='rgba(10,8,24,.78)';rr(W/2-240,14,480,54,14);
    ctx.fillStyle='#e9d5ff';ctx.font='900 18px Arial';ctx.textAlign='center';
    ctx.fillText('👑 BOT Gloom King',W/2,38);
    ctx.fillStyle='rgba(255,255,255,.18)';rr(W/2-220,46,440,14,7);
    ctx.fillStyle='#a855f7';rr(W/2-220,46,440*clamp(boss.hp/boss.maxHp,0,1),14,7);
    ctx.textAlign='left';
  }
  /* BOT name labels + enemy HP pips (projected) */
  ctx.font='800 12px Arial';ctx.textAlign='center';
  enemies.forEach(function(e){
    if(e.dead)return;
    var p=project(e.x,e.boss?5.2:2.9,e.z);if(!p)return;
    if(p.x<-60||p.x>W+60||p.y<0||p.y>H)return;
    ctx.fillStyle='rgba(10,8,24,.65)';
    var tw=ctx.measureText(e.name).width+14;
    rr(p.x-tw/2,p.y-14,tw,18,8);
    ctx.fillStyle=e.boss?'#e9d5ff':'#fecaca';ctx.fillText(e.name,p.x,p.y);
    ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(p.x-24,p.y+6,48,5);
    ctx.fillStyle='#ef4444';ctx.fillRect(p.x-24,p.y+6,48*clamp(e.hp/e.maxHp,0,1),5);
  });
  ctx.textAlign='left';
  if(s.msgT>0&&s.msg){
    ctx.textAlign='center';ctx.font='900 24px Arial';
    var tw2=ctx.measureText(s.msg).width+44;
    ctx.fillStyle='rgba(10,8,24,.72)';rr(W/2-tw2/2,120,tw2,46,14);
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,151);ctx.textAlign='left';
  }
  if(player.hurt>0){ctx.fillStyle='rgba(239,68,68,.18)';ctx.fillRect(0,0,W,H);}
}
genFloor(1);
hud('Dungeon Delvers — clear floor 1 BOTs, loot chests, descend to the boss!');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){
    var boss=null;enemies.forEach(function(e){if(e.boss)boss=e});
    return{over:s.over,won:s.won,webgl:!!gl,floor:s.floor,
      hp:Math.ceil(player.hp),maxHp:player.maxHp,gold:player.gold,
      potions:player.potions,kills:s.kills,lootFound:s.lootFound,
      weapon:player.weapon.name,weaponRarity:RAR[player.weapon.rar].n,
      weaponPower:player.weapon.power,armorPower:player.armor.power,
      enemiesAlive:aliveEnemies().length,
      bossHp:boss?Math.max(0,Math.ceil(boss.hp)):null,
      playerX:Math.round(player.x*10)/10,playerZ:Math.round(player.z*10)/10,
      stairs:{x:stairs.x,z:stairs.z,open:stairs.open},
      enemies:aliveEnemies().map(function(e){return{name:e.name,x:e.x,z:e.z,
        hp:Math.ceil(e.hp),boss:e.boss}}),
      chests:chests.filter(function(c){return !c.opened})
        .map(function(c){return{x:c.x,z:c.z}}),
      map:grid.map(function(row){return row.join('')})};
  }
};
}};
