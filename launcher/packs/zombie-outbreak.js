/* Lumiblox 3D game pack zombie-outbreak v1.0.4 - original code/art (c) Jeffery.
   Graphics: PBR-ish sun/hemisphere lighting, soft shadows, sky/clouds,
   fog/haze, gloss/reflections, ACES-ish post; quality via api.graphics
   or localStorage 'lumibloxGraphics56' (default high). Visual only.
   Zombie Outbreak: original co-op wave shooter. Hold a ruined depot with
   three labelled BOT teammates: repair barricades, earn points, buy perk
   tonics and spin the mystery crate. Survive wave 5 to win, then endless.
   No third-party assets, names or code. */
window.__LB_PACK__={id:'zombie-outbreak',version:'1.0.4',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
function angDiff(a,b){var d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}
function rnd(a,b){return a+Math.random()*(b-a)}

/* ---------- arena ---------- */
var ARENA=17.2; /* playable half-extent; walls at +-18 */
var BARRICADES=[
  {x:0,z:-18,boards:6,maxBoards:6,tearT:0,name:'North gate'},
  {x:0,z:18,boards:6,maxBoards:6,tearT:0,name:'South gate'},
  {x:-18,z:0,boards:6,maxBoards:6,tearT:0,name:'West gate'},
  {x:18,z:0,boards:6,maxBoards:6,tearT:0,name:'East gate'}
];
var CRATES=[{x:-8,z:-6,r:1.7},{x:8,z:-6,r:1.7},{x:-8,z:7,r:1.7},{x:8,z:7,r:1.7},
            {x:0,z:11,r:1.5},{x:-13,z:12,r:1.5},{x:13,z:-12,r:1.5}];
var PERKS=[
  {id:'vitality',name:'Heartroot Tonic',desc:'+60 max HP',cost:1000,x:-12,z:-16.1,color:'#ef4444',owned:false},
  {id:'rapid',name:'Rapid Hands Tonic',desc:'faster fire + reload',cost:1200,x:-6,z:-16.1,color:'#f59e0b',owned:false},
  {id:'fleet',name:'Fleetfoot Tonic',desc:'+18% move speed',cost:1000,x:12,z:-16.1,color:'#38bdf8',owned:false}
];
var CRATE={x:14,z:14,cost:500,spinT:0};
var WEAPONS={
  pistol:{name:'Scrap Pistol',dmg:36,interval:0.25,mag:12,reload:1.1,spread:0.46,color:'#cbd5e1'},
  scatter:{name:'Scatter Cannon',dmg:95,interval:0.85,mag:6,reload:2.0,spread:0.55,color:'#fb923c'},
  riveter:{name:'Rapid Riveter',dmg:22,interval:0.09,mag:40,reload:1.7,spread:0.5,color:'#4ade80'},
  lantern:{name:'Lantern Longshot',dmg:170,interval:0.95,mag:5,reload:2.2,spread:0.3,color:'#facc15'},
  burst:{name:'Tri-Burst Blaster',dmg:44,interval:0.16,mag:24,reload:1.5,spread:0.44,color:'#a78bfa'},
  thumper:{name:'Depot Thumper',dmg:70,interval:0.45,mag:10,reload:1.8,spread:0.5,color:'#f472b6'}
};
var CRATE_POOL=['scatter','riveter','lantern','burst','thumper'];

/* ---------- actors ---------- */
var player={x:0,z:4,yaw:Math.PI,hp:100,maxHp:100,speed:6.1,weapon:'pistol',
  ammo:12,reserve:Infinity,fireT:0,reloadT:0,lastHurt:-99,muzzle:0,walk:0};
var BOTS=[
  {name:'BOT Brick',x:-6,z:-10,yaw:Math.PI,hp:100,maxHp:100,color:'#38bdf8',fireT:rnd(0.2,0.8),down:false,reviveT:0,walk:0,home:{x:-6,z:-10}},
  {name:'BOT Nova',x:6,z:-10,yaw:Math.PI,hp:100,maxHp:100,color:'#f472b6',fireT:rnd(0.2,0.8),down:false,reviveT:0,walk:0,home:{x:6,z:-10}},
  {name:'BOT Pip',x:0,z:13,yaw:0,hp:100,maxHp:100,color:'#4ade80',fireT:rnd(0.2,0.8),down:false,reviveT:0,walk:0,home:{x:0,z:13}}
];
var zombies=[],tracers=[],puffs=[],drops=[];
var s={t:0,wave:0,phase:'intermission',phaseT:3,toSpawn:0,spawnT:0,over:false,won:false,
  awarded:false,points:500,kills:0,shots:0,hits:0,repairs:0,crateBuys:0,perksBought:0,
  msg:'',msgT:0,shake:0,hitmark:0,prompt:'',prevF:false,repairT:0,endless:false};
function say(m){s.msg=m;s.msgT=3.4;hud(m)}
function weapon(){return WEAPONS[player.weapon]}
function fireInterval(){return weapon().interval*(PERKS[1].owned?0.75:1)}
function reloadTime(){return weapon().reload*(PERKS[1].owned?0.55:1)}

function startWave(n){
  s.wave=n;s.phase='wave';
  s.toSpawn=4+n*2+(n>5?(n-5)*2:0); /* 6,8? -> w1=6 w2=8... tuned below */
  s.toSpawn=[0,6,9,12,16,20][n]||(20+(n-5)*4);
  s.spawnT=0.5;
  BOTS.forEach(function(b){if(b.down){b.down=false;b.hp=60;b.x=b.home.x;b.z=b.home.z;}
    else b.hp=Math.min(b.maxHp,b.hp+40);});
  say('WAVE '+n+(n===5?' — survive this wave to win!':n>5?' — endless!':'')+
      '  '+s.toSpawn+' zombies coming!');
}
function waveCleared(){
  var bonus=100;s.points+=bonus;
  if(player.reserve!==Infinity)player.reserve+=60;
  if(s.wave===5&&!s.awarded){
    s.awarded=true;s.won=true;s.endless=true;
    say('YOU SURVIVED WAVE 5! +'+bonus+' pts — endless mode, how long can you last?');
    try{if(api.win)api.win(500,'Zombie Outbreak: survived wave 5! +500 Coins');}catch(e){}
  }else{
    say('Wave '+s.wave+' cleared! +'+bonus+' pts. Repair barricades (F), buy perks!');
  }
  s.phase='intermission';s.phaseT=9;
}
function endRun(msg){
  if(s.over)return;s.over=true;
  say(msg);
  if(!s.awarded){s.awarded=true;
    try{if(api.lose)api.lose(msg);}catch(e){}}
  /* if wave 5 was already won, the win stands; no lose call after it */
}
function spawnZombie(){
  var bi=Math.floor(Math.random()*4),b=BARRICADES[bi];
  var slot=rnd(-2.4,2.4);
  var horiz=(b.z!==0);
  var x=horiz?b.x+slot:(b.x>0?22.5:-22.5);
  var z=horiz?(b.z>0?22.5:-22.5):b.z+slot;
  var roll=Math.random();
  var kind='shambler';
  if(s.wave>=4&&roll<0.12)kind='brute';
  else if(s.wave>=3&&roll<0.42)kind='runner';
  var base=60+18*(s.wave-1);
  var hp=kind==='brute'?base*6:kind==='runner'?base*0.7:base;
  zombies.push({x:x,z:z,yaw:Math.atan2(-x,-z),hp:hp,maxHp:hp,kind:kind,
    speed:kind==='brute'?1.7:kind==='runner'?rnd(3.6,4.2):rnd(2.1,2.9),
    dmg:kind==='brute'?22:kind==='runner'?8:10,
    scale:kind==='brute'?1.55:kind==='runner'?0.92:1,
    barricade:bi,slot:slot,inside:false,attackT:rnd(0,0.5),walk:rnd(0,6),flash:0});
}
function damageZombie(z,dmg,byPlayer){
  z.hp-=dmg;z.flash=0.12;
  puffs.push({x:z.x,z:z.z,t:0.3,color:'#65a30d'});
  if(byPlayer){s.points+=10;s.hits++;s.hitmark=0.15;}
  if(z.hp<=0&&!z.dead){
    z.dead=true;
    if(byPlayer){s.kills++;s.points+=60;
      if(Math.random()<0.14)drops.push({x:clamp(z.x,-16,16),z:clamp(z.z,-16,16),t:14});}
    puffs.push({x:z.x,z:z.z,t:0.5,color:'#365314',big:true});
  }
}
function hurtPlayer(dmg){
  if(s.over)return;
  player.hp-=dmg;player.lastHurt=s.t;s.shake=Math.max(s.shake,0.3);
  if(player.hp<=0){player.hp=0;
    endRun(s.won?'Overrun on endless wave '+s.wave+' — but you already survived wave 5!'
                :'You were overrun on wave '+s.wave+'. The depot falls.');}
}
function collide(p,r){
  p.x=clamp(p.x,-ARENA,ARENA);p.z=clamp(p.z,-ARENA,ARENA);
  for(var i=0;i<CRATES.length;i++){var c=CRATES[i];
    var d=dist(p.x,p.z,c.x,c.z),min=c.r+r;
    if(d<min&&d>0.001){p.x=c.x+(p.x-c.x)/d*min;p.z=c.z+(p.z-c.z)/d*min;}}
  var spots=PERKS.concat([CRATE]);
  for(var j=0;j<spots.length;j++){var q=spots[j];
    var d2=dist(p.x,p.z,q.x,q.z);
    if(d2<1.5&&d2>0.001){p.x=q.x+(p.x-q.x)/d2*1.5;p.z=q.z+(p.z-q.z)/d2*1.5;}}
}

/* ---------- player actions ---------- */
function shoot(){
  var w=weapon();
  if(player.reloadT>0||player.fireT>0)return;
  if(player.ammo<=0){startReload();return;}
  player.ammo--;player.fireT=fireInterval();player.muzzle=0.07;s.shots++;
  var best=null,bestScore=1e9;
  zombies.forEach(function(z){
    if(z.dead)return;
    var d=dist(player.x,player.z,z.x,z.z);
    if(d>30)return;
    var ang=Math.atan2(z.x-player.x,z.z-player.z);
    var diff=Math.abs(angDiff(ang,player.yaw));
    if(diff<w.spread&&diff*10+d*0.12<bestScore){bestScore=diff*10+d*0.12;best=z;}
  });
  var tx,tz;
  if(best){tx=best.x;tz=best.z;damageZombie(best,w.dmg,true);}
  else{tx=player.x+Math.sin(player.yaw)*16;tz=player.z+Math.cos(player.yaw)*16;}
  tracers.push({x1:player.x,z1:player.z,x2:tx,z2:tz,t:0.07,color:'#fde68a'});
  if(player.ammo<=0)startReload();
}
function startReload(){
  if(player.reloadT>0||player.ammo>=weapon().mag)return;
  if(player.reserve<=0){ /* fall back to the scrap pistol, never soft-locked */
    player.weapon='pistol';player.ammo=WEAPONS.pistol.mag;player.reserve=Infinity;
    say('Out of ammo — back to the Scrap Pistol!');return;}
  player.reloadT=reloadTime();
}
function nearestInteract(){
  /* returns {kind,ref,label} or null; priority revive > repair > buy */
  for(var i=0;i<BOTS.length;i++){var b=BOTS[i];
    if(b.down&&dist(player.x,player.z,b.x,b.z)<3)
      return{kind:'revive',ref:b,label:'Hold F — revive '+b.name};}
  for(var j=0;j<BARRICADES.length;j++){var bar=BARRICADES[j];
    if(bar.boards<bar.maxBoards&&dist(player.x,player.z,bar.x*0.92,bar.z*0.92)<3.4)
      return{kind:'repair',ref:bar,label:'Hold F — repair '+bar.name+
        ' ('+bar.boards+'/'+bar.maxBoards+' boards, +10 pts each)'};}
  for(var k=0;k<PERKS.length;k++){var p=PERKS[k];
    if(dist(player.x,player.z,p.x,p.z)<3)
      return{kind:'perk',ref:p,label:p.owned?p.name+' — owned':
        'F — buy '+p.name+' ('+p.desc+') for '+p.cost+' pts'};}
  if(dist(player.x,player.z,CRATE.x,CRATE.z)<3.2)
    return{kind:'crate',ref:CRATE,label:'F — Mystery Crate: random weapon for '+CRATE.cost+' pts'};
  return null;
}
function buyPerk(p){
  if(p.owned)return;
  if(s.points<p.cost){say('Need '+p.cost+' pts for '+p.name+' — you have '+s.points+'.');return;}
  s.points-=p.cost;p.owned=true;s.perksBought++;
  if(p.id==='vitality'){player.maxHp+=60;player.hp=Math.min(player.maxHp,player.hp+60);}
  say(p.name+' bought! '+p.desc+'.');
}
function spinCrate(){
  if(s.points<CRATE.cost){say('Mystery Crate costs '+CRATE.cost+' pts — you have '+s.points+'.');return;}
  s.points-=CRATE.cost;s.crateBuys++;CRATE.spinT=1.2;
  var id=CRATE_POOL[Math.floor(Math.random()*CRATE_POOL.length)];
  player.weapon=id;player.ammo=WEAPONS[id].mag;player.reserve=WEAPONS[id].mag*8;
  player.reloadT=0;
  say('Mystery Crate: '+WEAPONS[id].name+'!');
}

/* ---------- simulation ---------- */
function stepPlayer(dt){
  if(keys.q)player.yaw+=dt*2.6;
  if(keys.e)player.yaw-=dt*2.6;
  var f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
  var r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  var fx=Math.sin(player.yaw),fz=Math.cos(player.yaw);
  var rx=-Math.cos(player.yaw),rz=Math.sin(player.yaw); /* screen-right */
  var mx=fx*f+rx*r,mz=fz*f+rz*r,ml=Math.hypot(mx,mz);
  var sp=player.speed*(PERKS[2].owned?1.18:1)*((keys.shift&&f>0)?1.35:1)*(f<0?0.72:1);
  if(ml>0){player.x+=mx/ml*sp*dt;player.z+=mz/ml*sp*dt;player.walk+=dt*9;}
  collide(player,0.55);
  if(player.fireT>0)player.fireT-=dt;
  if(player.muzzle>0)player.muzzle-=dt;
  if(player.reloadT>0){player.reloadT-=dt;
    if(player.reloadT<=0){var need=weapon().mag-player.ammo;
      var take=player.reserve===Infinity?need:Math.min(need,player.reserve);
      player.ammo+=take;if(player.reserve!==Infinity)player.reserve-=take;}}
  if(keys.r)startReload();
  if(mouse.down||keys[' ']||keys.space)shoot();
  /* health regen after 5s without a hit */
  if(s.t-player.lastHurt>5&&player.hp>0)
    player.hp=Math.min(player.maxHp,player.hp+dt*12);
  /* ammo drops */
  for(var i=drops.length-1;i>=0;i--){var d=drops[i];d.t-=dt;
    if(dist(player.x,player.z,d.x,d.z)<1.6){
      if(player.reserve!==Infinity)player.reserve+=weapon().mag*2;
      player.hp=Math.min(player.maxHp,player.hp+15);
      say('Supply drop: +ammo, +15 HP');drops.splice(i,1);}
    else if(d.t<=0)drops.splice(i,1);}
  /* interact (F) */
  var inter=nearestInteract();
  s.prompt=inter?inter.label:'';
  var fDown=!!keys.f, fEdge=fDown&&!s.prevF;
  s.prevF=fDown;
  if(inter&&fDown){
    if(inter.kind==='repair'){s.repairT+=dt;
      if(s.repairT>=0.4){s.repairT=0;
        if(inter.ref.boards<inter.ref.maxBoards){
          inter.ref.boards++;s.points+=10;s.repairs++;}}}
    else if(inter.kind==='revive'){inter.ref.reviveT+=dt;
      if(inter.ref.reviveT>=2.5){inter.ref.down=false;inter.ref.hp=50;
        inter.ref.reviveT=0;s.points+=100;say(inter.ref.name+' revived! +100 pts');}}
    else if(fEdge&&inter.kind==='perk')buyPerk(inter.ref);
    else if(fEdge&&inter.kind==='crate')spinCrate();
  }else s.repairT=0;
  if(!fDown)BOTS.forEach(function(b){b.reviveT=0});
}
function stepBot(b,dt){
  if(b.down)return;
  /* hold a guard spot, drift toward the nearest zombie a little, keep range */
  var target=null,td=1e9;
  zombies.forEach(function(z){if(z.dead)return;
    var d=dist(b.x,b.z,z.x,z.z);if(d<td){td=d;target=z;}});
  var gx=b.home.x,gz=b.home.z;
  if(target&&td<15){gx=b.x+(target.x-b.x)*0.25;gz=b.z+(target.z-b.z)*0.25;
    if(td<4.5){gx=b.x-(target.x-b.x);gz=b.z-(target.z-b.z);} /* back off */
    b.yaw=Math.atan2(target.x-b.x,target.z-b.z);}
  var dHome=dist(b.x,b.z,gx,gz);
  if(dHome>0.4){b.x+=(gx-b.x)/dHome*Math.min(dHome,3.4*dt);
    b.z+=(gz-b.z)/dHome*Math.min(dHome,3.4*dt);b.walk+=dt*8;}
  collide(b,0.55);
  b.fireT-=dt;
  if(target&&td<24&&b.fireT<=0){
    b.fireT=0.9;
    tracers.push({x1:b.x,z1:b.z,x2:target.x,z2:target.z,t:0.07,color:b.color});
    if(Math.random()<0.7)damageZombie(target,16,false);
  }
}
function stepZombie(z,dt){
  if(z.dead)return;
  if(z.flash>0)z.flash-=dt;
  z.walk+=dt*(z.kind==='runner'?11:6);
  var bar=BARRICADES[z.barricade];
  if(!z.inside&&Math.abs(z.x)<17.6&&Math.abs(z.z)<17.6)z.inside=true;
  if(!z.inside){
    var horiz=(bar.z!==0);
    if(bar.boards>0){
      var ox=horiz?bar.x+z.slot:(bar.x>0?19.6:-19.6);
      var oz=horiz?(bar.z>0?19.6:-19.6):bar.z+z.slot;
      var d=dist(z.x,z.z,ox,oz);
      if(d>0.35){z.yaw=Math.atan2(ox-z.x,oz-z.z);
        z.x+=(ox-z.x)/d*z.speed*dt;z.z+=(oz-z.z)/d*z.speed*dt;return;}
      /* tear boards: one shared timestamp per barricade, not per zombie */
      z.yaw=Math.atan2(bar.x-z.x,bar.z-z.z);
      if(s.t>=(bar.nextTear||0)){bar.nextTear=s.t+1.15;bar.boards--;
        puffs.push({x:bar.x,z:bar.z,t:0.35,color:'#a16207'});
        if(bar.boards===0)say(bar.name+' breached!');}
      return;
    }
    /* breached: straight through the gap to the inside point */
    var ix=bar.x*0.86,iz=bar.z*0.86,di=dist(z.x,z.z,ix,iz);
    z.yaw=Math.atan2(ix-z.x,iz-z.z);
    z.x+=(ix-z.x)/Math.max(di,0.01)*z.speed*dt;
    z.z+=(iz-z.z)/Math.max(di,0.01)*z.speed*dt;
    return;
  }
  /* inside: hunt the nearest living defender */
  var targets=[{ref:player,isPlayer:true,x:player.x,z:player.z}];
  BOTS.forEach(function(b){if(!b.down)targets.push({ref:b,isPlayer:false,x:b.x,z:b.z});});
  var best=null,bd=1e9;
  targets.forEach(function(t){var dd=dist(z.x,z.z,t.x,t.z);
    if(dd<bd){bd=dd;best=t;}});
  if(!best)return;
  z.yaw=Math.atan2(best.x-z.x,best.z-z.z);
  if(bd>1.35*z.scale){
    z.x+=Math.sin(z.yaw)*z.speed*dt;z.z+=Math.cos(z.yaw)*z.speed*dt;
    /* slide around crates */
    for(var i=0;i<CRATES.length;i++){var c=CRATES[i];
      var cd=dist(z.x,z.z,c.x,c.z),min=c.r+0.5;
      if(cd<min&&cd>0.001){z.x=c.x+(z.x-c.x)/cd*min;z.z=c.z+(z.z-c.z)/cd*min;}}
    z.x=clamp(z.x,-ARENA,ARENA);z.z=clamp(z.z,-ARENA,ARENA);
  }else{
    z.attackT-=dt;
    if(z.attackT<=0){z.attackT=0.9;
      if(best.isPlayer)hurtPlayer(z.dmg);
      else{best.ref.hp-=z.dmg;
        if(best.ref.hp<=0&&!best.ref.down){best.ref.hp=0;best.ref.down=true;
          say(best.ref.name+' is down! Hold F beside them to revive.');}}}
  }
}
function step(dt){
  if(s.over)return;
  s.t+=dt;
  if(s.msgT>0)s.msgT-=dt;
  if(s.shake>0)s.shake-=dt;
  if(s.hitmark>0)s.hitmark-=dt;
  if(CRATE.spinT>0)CRATE.spinT-=dt;
  tracers=tracers.filter(function(t){t.t-=dt;return t.t>0});
  puffs=puffs.filter(function(p){p.t-=dt;return p.t>0});
  stepPlayer(dt);
  BOTS.forEach(function(b){stepBot(b,dt)});
  zombies.forEach(function(z){stepZombie(z,dt)});
  zombies=zombies.filter(function(z){return !z.dead});
  if(s.phase==='intermission'){
    s.phaseT-=dt;
    if(s.phaseT<=0)startWave(s.wave+1);
  }else if(s.phase==='wave'){
    if(s.toSpawn>0){
      s.spawnT-=dt;
      var maxAlive=Math.min(6+s.wave,12);
      if(s.spawnT<=0&&zombies.length<maxAlive){
        s.spawnT=Math.max(0.45,1.25-s.wave*0.1);
        s.toSpawn--;spawnZombie();
      }
    }else if(zombies.length===0)waveCleared();
  }
}


var GFX_THEME56={sun:[-0.5,0.66,-0.6],sunCol:[0.46,0.56,0.85],
 hemiSky:[0.10,0.15,0.29],hemiGround:[0.04,0.07,0.045],
 fogCol:[0.03,0.055,0.11],fog:[20,98,0.9],
 skyTop:[0.004,0.01,0.04],skyBot:[0.04,0.08,0.16],
 night:1,cloud:0.5,exposure:1.08,flicker:1};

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
  gfxSky56(0,0,0,225);
  gfxCloud56(-70,52,-95,19,0.5);gfxCloud56(78,60,-60,15,0.44);
  if(GFX.detail>=2)gfxCloud56(24,68,105,21,0.4);
  gfxShadow56(player.x,0.06,player.z,0.9,0.85);
  BOTS.forEach(function(b){gfxShadow56(b.x,0.06,b.z,0.9,0.85);});
  zombies.forEach(function(z){
    gfxShadow56(z.x,0.06,z.z,0.95*(z.scale||1),0.9);});
  CRATES.forEach(function(c){gfxShadow56(c.x,0.06,c.z,1.9,1.1);});
  PERKS.forEach(function(p){
    gfxShadow56(p.x,0.06,p.z,1.35,1.4);
    gfxGlow56(p.x,0.08,p.z+0.9,1.9,hex(p.color),0.34);
    gfxMat56(0.08,0.35,0.42);
    box(p.x,0.75,p.z+0.72,1.15,1.75,0.06,hex('#e0f2fe'),0);
    gfxMatReset56();
  });
  gfxGlow56(CRATE.x,0.08,CRATE.z,2.5,hex('#a855f7'),0.42);
  gfxRing56(CRATE.x,0.10,CRATE.z,2.0+Math.sin(s.t*3)*0.18,0.26,
    hex('#c084fc'),0.7,0.25,0.9);
  /* barricade cast shadows + warning-lamp glow */
  BARRICADES.forEach(function(bar){
    var horiz=(bar.z!==0);
    if(GFX.shadows){gfxMat56(1,0,0.30);
      box(bar.x+1.3,0.04,bar.z+1.0,horiz?8.6:2.2,0.04,horiz?2.2:8.6,
        [0.01,0.02,0.03],0);gfxMatReset56();}
    gfxGlow56(bar.x*0.94,0.08,bar.z*0.94,2.0,
      bar.boards>0?hex('#4ade80'):hex('#ef4444'),0.26);
  });
  /* lantern light pools, halos and volumetric-ish cones */
  [[-16,-16],[16,-16],[-16,16],[16,16],[0,-16.8],[0,16.8]]
  .forEach(function(ln){
    gfxGlow56(ln[0],0.07,ln[1],3.1,hex('#fbbf24'),0.34);
    gfxMat56(0.4,0.7,0.12);
    sphere(ln[0],3.7,ln[1],0.85,hex('#fde68a'),1);
    gfxMat56(0.6,0.45,0.06);
    cone(ln[0],0.12,ln[1],2.5,3.45,hex('#fcd34d'));
    gfxMatReset56();
    gfxShadow56(ln[0],0.06,ln[1],0.55,1.6);
  });
  /* moonlit puddle gloss + reflection streaks */
  [[-6,2],[6,-12],[-12,-4],[11,5],[2,14]].forEach(function(pd){
    gfxDisc56(pd[0],0.085,pd[1],1.75,[0.25,0.38,0.62],0.45,0.05,0.05);
    gfxMat56(0.05,0.35,0.55);
    box(pd[0]-0.3,0.10,pd[1],2.0,0.03,0.34,hex('#dbeafe'),0.45);
    gfxMatReset56();
  });
  /* cracks, rubble, stains and weeds in the depot floor */
  var n=[24,55,115,180][GFX.detail];
  for(var g=0;g<n;g++){
    var gx=(gfxHash56(g*1.9,4)-0.5)*33,gz=(gfxHash56(g*3.7,8)-0.5)*33;
    var roll=gfxHash56(g*5.9,2);
    if(roll<0.38)box(gx,0.045,gz,1.2+roll*1.6,0.035,0.15,hex('#292524'),roll*11);
    else if(roll<0.62)sphere(gx,0.10,gz,0.2+roll*0.28,hex('#57534e'),0.6);
    else if(roll<0.82)gfxTuft56(gx,0.03,gz,0.8+roll*0.5,
      hex('#3f6212'),hex('#365314'));
    else gfxDisc56(gx,0.05,gz,0.8+roll*0.7,[0.05,0.06,0.05],0.5,0.35,0);
  }
  /* wall brick trim, ivy and broken top chunks */
  [[0,-18,1],[0,18,1],[-18,0,0],[18,0,0]].forEach(function(wr){
    [-11.5,11.5].forEach(function(off){
      var x=wr[2]?wr[0]+off:wr[0],z=wr[2]?wr[1]:wr[1]+off;
      var ix=wr[2]?x:x+(x<0?0.68:-0.68),iz=wr[2]?z+(z<0?0.68:-0.68):z;
      [1.7,3.4].forEach(function(ty){
        box(ix,ty,iz,wr[2]?13:0.10,0.16,wr[2]?0.10:13,hex('#6b5546'),0);});
      for(var iv=0;iv<4;iv++){
        var io=-5+iv*3.3+gfxHash56(x+iv,z)*1.4;
        cone(wr[2]?x+io:ix,0,wr[2]?iz:z+io,0.52,1.7+gfxHash56(iv,x)*1.3,
          hex(iv%2?'#142e18':'#1a3d20'));
      }
      box(x+(wr[2]?-4.5:0),5.7,z+(wr[2]?0:-4.5),1.6,0.8,1.4,
        hex('#4a3a30'),gfxHash56(x,z)*0.7);
    });
  });
  /* drifting fog banks at the gates */
  gfxMat56(1,0.04,0.20);
  BARRICADES.forEach(function(bar,i){
    var drift=Math.sin(s.t*0.35+i*1.7)*1.6;
    sphere(bar.x*0.9+drift,0.75,bar.z*0.9,3.6,hex('#94a3b8'),0.34);
    sphere(bar.x*0.82-drift,0.55,bar.z*0.82,2.6,hex('#a8b6c8'),0.3);
  });
  gfxMatReset56();
  for(var i=0;i<10;i++){
    var ang=i/10*Math.PI*2+0.4,rr=52+(i%3)*14;
    gfxShadow56(Math.sin(ang)*rr,0.02,Math.cos(ang)*rr,4.2,3.2);
  }
  gfxMotes56(player.x,0.5,player.z,17,5,58,hex('#bef264'),0.07,0.55);
  gfxMotes56(0,0.3,0,16,6.5,44,hex('#fbbf24'),0.06,0.4);
}

/* ---------- WebGL renderer (pattern from tumble-beans) ---------- */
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
    glCv=document.createElement('canvas');glCv.width=Math.round(960*GFX.renderScale);glCv.height=Math.round(600*GFX.renderScale);
    glCv.style.cssText='position:absolute;pointer-events:none;z-index:1';
    if(cv.parentNode.style&&!cv.parentNode.style.position)cv.parentNode.style.position='relative';
    cv.parentNode.insertBefore(glCv,cv);
    cv.style.position='relative';cv.style.zIndex='2';cv.style.background='transparent';
    gl=glCv.getContext('webgl',{antialias:GFX.detail>0,alpha:false})||glCv.getContext('experimental-webgl');
    if(!gl){glCv.parentNode.removeChild(glCv);glCv=null;cv.style.background='';return false;}
    syncGLCanvas();
    var vs=GFX_VS56,fs=GFX_FS56;
    function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o;}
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
function hex(c){var n=parseInt(c.slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]}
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
function box(x,y,z,w,h,d,col,ry){
  var c=Math.cos(ry||0),sn=Math.sin(ry||0),hw=w/2,hd=d/2;
  function P(px,py,pz){return[x+px*c-pz*sn,y+py,z+px*sn+pz*c]}
  var a=P(-hw,0,-hd),b=P(hw,0,-hd),e=P(hw,0,hd),f=P(-hw,0,hd);
  var a2=P(-hw,h,-hd),b2=P(hw,h,-hd),e2=P(hw,h,hd),f2=P(-hw,h,hd);
  quad(a2,b2,e2,f2,shade(col,1.12));quad(a,f,e,b,shade(col,0.55));
  quad(a,b,b2,a2,shade(col,0.8));quad(e,f,f2,e2,shade(col,0.92));
  quad(f,a,a2,f2,shade(col,0.7));quad(b,e,e2,b2,shade(col,0.86));
}
function sphere(x,y,z,r,col,squash){
  var lat=[6,8,10,12][GFX.detail],lon=[9,12,16,20][GFX.detail],i,j;
  function P(la,lo){return[x+Math.cos(la)*Math.sin(lo)*r,
    y+Math.sin(la)*r*(squash||1),z+Math.cos(la)*Math.cos(lo)*r]}
  for(i=0;i<lat;i++)for(j=0;j<lon;j++){
    var la1=-Math.PI/2+Math.PI*i/lat,la2=-Math.PI/2+Math.PI*(i+1)/lat;
    var lo1=2*Math.PI*j/lon,lo2=2*Math.PI*(j+1)/lon;
    var f=0.78+0.3*Math.sin(la2);
    quad(P(la1,lo1),P(la1,lo2),P(la2,lo2),P(la2,lo1),shade(col,f));
  }
}
function cone(x,y,z,r,h,col){
  var n=[8,10,14,18][GFX.detail];for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],[x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],
        [x,y+h,z],shade(col,i%2?0.85:1));}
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
function humanoid(x,z,yaw,walk,bodyCol,skinCol,scale,armsForward,gunCol,ent,opts){
  var sc=scale||1;
  opts=opts||{};opts.face=yaw;
  var P57=an57(ent||{x:x,z:z},x,0,z,opts);
  var J=rig57(x,0,z,yaw,P57,1.12*sc);
  var fx=J.fx,fz=J.fz,ex=J.ex,ez=J.ez;
  if(armsForward){ /* zombie lurch: hunched lean, reaching arms, head tilt */
    P57.lean+=0.22+Math.sin(P57.ph*0.5)*0.08;
    J=rig57(x,0,z,yaw,P57,1.12*sc);
  }
  limbPair57(J,shade(bodyCol,0.55),armsForward?skinCol:bodyCol,0.32*sc,-yaw);
  var tx=J.torso[0],ty=J.torso[1],tz=J.torso[2];
  box(tx,ty-0.5*sc,tz,0.95*sc*(1+P57.breath*0.03*(1-P57.mv)),1.0*sc*P57.squash,0.55*sc,bodyCol,-yaw);
  box(tx,ty-0.42*sc,tz,1.0*sc,0.18*sc,0.6*sc,shade(bodyCol,0.45),-yaw); /* belt */
  box(J.L.sh[0],J.L.sh[1]-0.12*sc,J.L.sh[2],0.42*sc,0.3*sc,0.5*sc,shade(bodyCol,0.7),-yaw);
  box(J.R.sh[0],J.R.sh[1]-0.12*sc,J.R.sh[2],0.42*sc,0.3*sc,0.5*sc,shade(bodyCol,0.7),-yaw);
  var hx=J.head[0],hy=J.head[1]+0.12*sc,hz=J.head[2];
  sphere(hx,hy,hz,0.42*sc,skinCol,1.05);
  var hfx=Math.sin(J.headYaw),hfz=Math.cos(J.headYaw);
  if(armsForward){ /* glowing eyes follow head look */
    sphere(hx+hfx*0.34*sc+ex*0.15*sc,hy+0.08*sc,hz+hfz*0.34*sc+ez*0.15*sc,0.07*sc,[0.9,0.15,0.15],1);
    sphere(hx+hfx*0.34*sc-ex*0.15*sc,hy+0.08*sc,hz+hfz*0.34*sc-ez*0.15*sc,0.07*sc,[0.9,0.15,0.15],1);
    /* claw hands at reach ends */
    [J.L,J.R].forEach(function(S){
      sphere(S.hand[0]+fx*0.22*sc,S.hand[1],S.hand[2]+fz*0.22*sc,0.17*sc,skinCol,0.8);});
  }else{ /* defender gun in right hand: aim/recoil/reload */
    var gh=J.R.hand,gd=0.5-P57.rec*0.18;
    box(gh[0]+fx*gd,gh[1]+0.04-Math.abs(P57.rel)*0.12,gh[2]+fz*gd,
        0.16*sc,0.22*sc,1.15*sc,gunCol||hex('#1f2937'),-yaw);
  }
}
function buildScene(){
  verts=[];
  /* night ground outside + depot floor tiles */
  box(0,-0.55,0,220,0.5,220,hex('#1a2e1a'),0);
  for(var tx=-4;tx<4;tx++)for(var tz=-4;tz<4;tz++)
    box(tx*4.5+2.25,-0.08,tz*4.5+2.25,4.4,0.12,4.4,
        hex((tx+tz)%2?'#3f3a33':'#4a443b'),0);
  /* moon + dead trees + distant ruins */
  sphere(-55,42,-80,7,[0.92,0.95,0.85],1);
  for(var i=0;i<10;i++){
    var ang=i/10*Math.PI*2+0.4,rr=52+(i%3)*14;
    var gx=Math.sin(ang)*rr,gz=Math.cos(ang)*rr;
    box(gx,0,gz,1.1,9+(i%4)*2,1.1,hex('#2b2118'),0);
    cone(gx,7+(i%4)*2,gz,4.5,9,hex('#14301c'));
    box(gx+18,0,gz-10,10,7+(i%5)*3,10,hex('#232733'),ang);
  }
  /* perimeter walls with a gap at each barricade */
  var wallCol=hex('#5b4a3f'),trimCol=hex('#7c2d12');
  function wallRun(cx,cz,horiz){
    [-11.5,11.5].forEach(function(off){
      var x=horiz?cx+off:cx,z=horiz?cz:cz+off;
      box(x,0,z,horiz?13:1.2,5.2,horiz?1.2:13,wallCol,0);
      box(x,5.2,z,horiz?13:1.5,0.5,horiz?1.5:13,trimCol,0);
    });
    /* lintel over the gate gap */
    box(cx,4.1,cz,horiz?10:1.2,1.6,horiz?1.2:10,wallCol,0);
  }
  wallRun(0,-18,true);wallRun(0,18,true);wallRun(-18,0,false);wallRun(18,0,false);
  /* barricade planks: one per remaining board, slightly askew */
  BARRICADES.forEach(function(bar){
    var horiz=(bar.z!==0);
    for(var bi=0;bi<bar.boards;bi++){
      var y=0.35+bi*0.62,tilt=(bi%2?0.06:-0.06);
      if(horiz)box(bar.x,y,bar.z,7.6,0.52,0.28,hex(bi%2?'#92600f':'#a8742c'),tilt);
      else box(bar.x,y,bar.z,0.28,0.52,7.6,hex(bi%2?'#92600f':'#a8742c'),tilt);
    }
    /* warning lamp: green intact, red breached */
    sphere(bar.x*0.94,4.6,bar.z*0.94,0.3,
      bar.boards>0?[0.3,0.95,0.4]:[0.95,0.2,0.2],1);
  });
  /* polish: ash/firefly motes, moonlit puddles, wall lanterns */
  for(var am=0;am<30;am++){var aa=am*2.399,ar=3+(am*7)%16;
    sphere(Math.sin(aa)*ar,0.8+((am*11)%30)/10+Math.sin(s.t*1.1+am)*0.35,
      Math.cos(aa)*ar,0.06,hex(am%3?'#bef264':'#fde68a'),1);}
  [[-6,2],[6,-12],[-12,-4],[11,5],[2,14]].forEach(function(pd){
    sphere(pd[0],0.04,pd[1],1.7,[0.35,0.5,0.75],0.05);});
  [[-16,-16],[16,-16],[-16,16],[16,16],[0,-16.8],[0,16.8]].forEach(function(ln){
    box(ln[0],0,ln[1],0.22,3.4,0.22,hex('#292524'),0);
    sphere(ln[0],3.7+Math.sin(s.t*7+ln[0])*0.05,ln[1],0.34,hex('#fbbf24'),1.2);});
  /* crates */
  CRATES.forEach(function(c){
    box(c.x,0,c.z,c.r*1.7,1.7,c.r*1.7,hex('#8a6d3b'),0.2);
    box(c.x,1.7,c.z,c.r*1.25,1.1,c.r*1.25,hex('#75582e'),-0.15);
  });
  /* perk tonic machines */
  PERKS.forEach(function(p){
    box(p.x,0,p.z,1.7,3.1,1.1,hex('#1f2937'),0);
    box(p.x,0.7,p.z+0.62,1.3,1.9,0.18,hex(p.color),0);
    sphere(p.x,3.55,p.z,0.42,hex(p.color),1.25); /* tonic bottle on top */
    if(p.owned)cone(p.x,4.15+Math.sin(s.t*4)*0.1,p.z,0.3,0.5,[1,0.85,0.2]);
  });
  /* mystery crate */
  var glow=CRATE.spinT>0?0.5+Math.sin(s.t*22)*0.5:0.25+Math.sin(s.t*3)*0.12;
  box(CRATE.x,0,CRATE.z,2.4,1.5,2.4,hex('#4c1d95'),s.t*(CRATE.spinT>0?2.4:0.15));
  box(CRATE.x,1.5,CRATE.z,2.0,0.5,2.0,shade(hex('#a855f7'),0.8+glow),-s.t*0.15);
  sphere(CRATE.x,2.7+Math.sin(s.t*2.6)*0.18,CRATE.z,0.45,
    [0.85,0.5+glow*0.5,1],1);
  /* supply drops */
  drops.forEach(function(d){
    box(d.x,0.15+Math.sin(s.t*5)*0.1,d.z,0.9,0.6,0.9,hex('#22c55e'),s.t*1.5);
  });
  /* tracers */
  tracers.forEach(function(t){
    var mx=(t.x1+t.x2)/2,mz=(t.z1+t.z2)/2;
    var len=dist(t.x1,t.z1,t.x2,t.z2);
    var ang=Math.atan2(t.x2-t.x1,t.z2-t.z1);
    box(mx,1.72,mz,0.07,0.07,len,hex(t.color),-ang);
  });
  puffs.forEach(function(p){
    sphere(p.x,1.5,p.z,p.big?0.85:0.45,hex(p.color),0.8);
  });
  /* zombies */
  zombies.forEach(function(z){
    var body=z.flash>0?hex('#e7f9c0'):
      hex(z.kind==='brute'?'#3f6212':z.kind==='runner'?'#65a30d':'#4d7c0f');
    var skin=z.flash>0?hex('#fef9c3'):hex('#84cc16');
    humanoid(z.x,z.z,z.yaw,z.walk,body,skin,z.scale,true,null,z,{attack:z.attackT>0.32,aim:true});
  });
  /* BOT teammates */
  BOTS.forEach(function(b){
    if(b.down){ /* slumped on the ground */
      box(b.x,0.15,b.z,0.95,0.5,1.9,shade(hex(b.color),0.6),-b.yaw);
      sphere(b.x+Math.sin(b.yaw)*1.2,0.45,b.z+Math.cos(b.yaw)*1.2,0.42,hex('#f2c79b'),1);
      cone(b.x,1.7+Math.sin(s.t*5)*0.15,b.z,0.34,0.6,[1,0.3,0.3]);
    }else humanoid(b.x,b.z,b.yaw,b.walk,hex(b.color),hex('#f2c79b'),1,false,null,b,{shoot:b.fireT>0.45,aim:true});
  });
  /* player */
  humanoid(player.x,player.z,player.yaw,player.walk,hex('#0b7fd4'),hex('#f2c79b'),1,false,hex(weapon().color),player,{shoot:player.muzzle>0,reload:player.reloadT>0,aim:!!mouse.down,crouch:!!(keys.control||keys.ctrl),sprint:!!keys.shift,interact:!!keys.f});
  if(player.muzzle>0)
    sphere(player.x+Math.sin(player.yaw)*1.6,1.78,player.z+Math.cos(player.yaw)*1.6,
      0.3,[1,0.8,0.25],1);
  gfxScene56();
}
function camBasis(){
  var fx=Math.sin(player.yaw),fz=Math.cos(player.yaw);
  var camX=player.x-fx*11.5,camZ=player.z-fz*11.5,
      camY=8+(s.shake>0?Math.sin(s.t*70)*s.shake*0.8:0);
  var tx=player.x+fx*6,ty=1.5,tz=player.z+fz*6;
  var zx=camX-tx,zy=camY-ty,zz=camZ-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  return{camX:camX,camY:camY,camZ:camZ,xx:xx,xy:xy,xz:xz,yx:yx,yy:yy,yz:yz,zx:zx,zy:zy,zz:zz};
}
function matMVP(){
  var c=camBasis();GFX.cam=[c.camX,c.camY,c.camZ];
  var f=1/Math.tan(0.62),asp=960/600,near=0.1,far=340;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[c.xx,c.yx,c.zx,0, c.xy,c.yy,c.zy,0, c.xz,c.yz,c.zz,0,
    -(c.xx*c.camX+c.xy*c.camY+c.xz*c.camZ),
    -(c.yx*c.camX+c.yy*c.camY+c.yz*c.camZ),
    -(c.zx*c.camX+c.zy*c.camY+c.zz*c.camZ),1];
  var M=new Array(16);
  for(var cc=0;cc<4;cc++)for(var r=0;r<4;r++){
    M[cc*4+r]=P[r]*V[cc*4]+P[4+r]*V[cc*4+1]+P[8+r]*V[cc*4+2]+P[12+r]*V[cc*4+3];}
  return M;
}
function project(x,y,z){
  var c=camBasis();
  var dx=x-c.camX,dy=y-c.camY,dz=z-c.camZ;
  var vx=c.xx*dx+c.xy*dy+c.xz*dz;
  var vy=c.yx*dx+c.yy*dy+c.yz*dz;
  var vz=c.zx*dx+c.zy*dy+c.zz*dz;
  if(vz>-0.5)return null;
  var f=1/Math.tan(0.62),asp=960/600;
  return{x:(vx*f/asp/-vz*0.5+0.5)*W,y:(0.5-vy*f/-vz*0.5)*H,d:-vz};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();
  gfxRefresh56();
  buildScene();
  gfxResize56();
  gl.clearColor(0.05,0.07,0.16,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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

/* ---------- HUD overlay ---------- */
function panel(x,y,w,h){
  ctx.fillStyle='rgba(10,14,24,.74)';
  ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fill();
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl||!GFX.post)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(74,222,128,0.12)');tg.addColorStop(1,'rgba(74,222,128,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(4,14,10,0)');bg.addColorStop(1,'rgba(4,14,10,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(74,222,128,0.20)');sg.addColorStop(1,'rgba(74,222,128,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(4,14,10,0)');vg.addColorStop(0.72,'rgba(4,14,10,0.119)');
    vg.addColorStop(1,'rgba(4,14,10,0.340)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<Math.round(42*GFX.particles);i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=H-(((i*89+s.t*(9+(i%4)*4))%(H+30)));
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(190,242,100,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(74,222,128,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(74,222,128,0.85)';ctx.lineWidth=3;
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
  if(!gl){ctx.fillStyle='#111827';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#e5e7eb';ctx.font='900 30px Arial';ctx.textAlign='center';
    ctx.fillText('Zombie Outbreak needs WebGL for its 3D arena.',W/2,H/2);}
  polishQ();
  /* hurt vignette */
  if(s.t-player.lastHurt<0.6&&player.hp>0){
    ctx.fillStyle='rgba(220,38,38,'+(0.32*(1-(s.t-player.lastHurt)/0.6))+')';
    ctx.fillRect(0,0,W,H);}
  ctx.textAlign='left';
  panel(16,14,452,92);
  ctx.fillStyle='#fff';ctx.font='900 28px Arial';
  ctx.fillText('🧟 WAVE '+(s.wave||'—')+(s.endless?' · ENDLESS':'')+
    (s.phase==='intermission'?' · next in '+Math.ceil(s.phaseT)+'s':''),32,50);
  ctx.font='700 19px Arial';ctx.fillStyle='#fca5a5';
  ctx.fillText('Zombies left '+(zombies.length+s.toSpawn)+
    ' · Kills '+s.kills+' · Points '+s.points,32,82);
  /* barricade status */
  ctx.font='700 15px Arial';
  BARRICADES.forEach(function(bar,i){
    ctx.fillStyle=bar.boards===0?'#f87171':bar.boards<3?'#fbbf24':'#86efac';
    ctx.fillText(bar.name.split(' ')[0]+' '+'▮'.repeat(bar.boards)+'▯'.repeat(bar.maxBoards-bar.boards),
      700,34+i*22);
  });
  /* HP bottom-left */
  panel(16,H-104,320,88);
  ctx.fillStyle='#fff';ctx.font='900 20px Arial';
  ctx.fillText('HP '+Math.ceil(player.hp)+' / '+player.maxHp,32,H-70);
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(32,H-58,288,16);
  ctx.fillStyle=player.hp>player.maxHp*0.35?'#4ade80':'#ef4444';
  ctx.fillRect(32,H-58,288*clamp(player.hp/player.maxHp,0,1),16);
  ctx.font='700 14px Arial';ctx.fillStyle='#bae6fd';
  ctx.fillText(BOTS.map(function(b){
    return b.name+' '+(b.down?'DOWN':Math.ceil(b.hp));}).join('  ·  '),32,H-26);
  /* weapon / ammo bottom-right */
  panel(W-336,H-104,320,88);
  ctx.textAlign='right';ctx.fillStyle='#fff';ctx.font='900 21px Arial';
  ctx.fillText(weapon().name,W-32,H-70);
  ctx.font='900 30px Arial';ctx.fillStyle=player.ammo===0?'#f87171':'#fde68a';
  ctx.fillText(player.reloadT>0?'RELOADING…':
    player.ammo+' / '+(player.reserve===Infinity?'∞':player.reserve),W-32,H-34);
  ctx.textAlign='left';
  /* crosshair + hitmarker */
  ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(W/2-14,H/2);ctx.lineTo(W/2-5,H/2);
  ctx.moveTo(W/2+5,H/2);ctx.lineTo(W/2+14,H/2);
  ctx.moveTo(W/2,H/2-14);ctx.lineTo(W/2,H/2-5);
  ctx.moveTo(W/2,H/2+5);ctx.lineTo(W/2,H/2+14);ctx.stroke();
  if(s.hitmark>0){ctx.strokeStyle='#facc15';ctx.lineWidth=3;ctx.beginPath();
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){
      ctx.moveTo(W/2+q[0]*7,H/2+q[1]*7);ctx.lineTo(W/2+q[0]*15,H/2+q[1]*15);});
    ctx.stroke();}
  /* interact prompt */
  if(s.prompt&&!s.over){
    ctx.textAlign='center';ctx.font='800 20px Arial';
    var tw=ctx.measureText(s.prompt).width+40;
    panel(W/2-tw/2,H-168,tw,44);
    ctx.fillStyle='#fde68a';ctx.fillText(s.prompt,W/2,H-139);
    ctx.textAlign='left';
  }
  ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='700 15px Arial';
  ctx.fillText('WASD move · Q/E turn · Click/Space shoot · R reload · F repair/buy/revive · Shift sprint',16,H-116);
  /* projected labels: BOTs, machines, crate */
  ctx.textAlign='center';ctx.font='800 13px Arial';
  BOTS.forEach(function(b){
    var p=project(b.x,b.down?2.6:3.1,b.z);if(!p||p.d>42)return;
    ctx.fillStyle='rgba(10,14,24,.65)';
    var label=b.name+(b.down?' — DOWN!':'');
    ctx.fillRect(p.x-52,p.y-16,104,20);
    ctx.fillStyle=b.down?'#f87171':'#fff';ctx.fillText(label,p.x,p.y-2);
  });
  PERKS.forEach(function(pk){
    var p=project(pk.x,4.6,pk.z);if(!p||p.d>34)return;
    ctx.fillStyle='rgba(10,14,24,.6)';ctx.fillRect(p.x-80,p.y-15,160,19);
    ctx.fillStyle=pk.color;
    ctx.fillText(pk.name+(pk.owned?' ✓':' · '+pk.cost),p.x,p.y-1);
  });
  var cp=project(CRATE.x,3.9,CRATE.z);
  if(cp&&cp.d<38){ctx.fillStyle='rgba(10,14,24,.6)';
    ctx.fillRect(cp.x-80,cp.y-15,160,19);
    ctx.fillStyle='#d8b4fe';ctx.fillText('? Mystery Crate · '+CRATE.cost,cp.x,cp.y-1);}
  ctx.textAlign='left';
  /* centre message / game over */
  if(s.over||(s.msgT>0&&s.msg)){
    ctx.textAlign='center';
    ctx.font='900 '+(s.over?34:29)+'px Arial';
    var mw=Math.min(W-60,ctx.measureText(s.msg).width+52);
    panel(W/2-mw/2,118,mw,s.over?96:54);
    ctx.fillStyle=s.won?'#fde68a':'#fff';
    ctx.fillText(s.msg,W/2,154,W-90);
    if(s.over){ctx.font='700 19px Arial';ctx.fillStyle='#bae6fd';
      ctx.fillText('Wave '+s.wave+' · Kills '+s.kills+' · Points '+s.points+
        ' · Repairs '+s.repairs,W/2,192);}
    ctx.textAlign='left';
  }
}
say('Zombie Outbreak — survive wave 5 with your BOT team! WASD move, Click shoot, F repair/buy.');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){
    var nearest=null,nd=1e9;
    zombies.forEach(function(z){var d=dist(player.x,player.z,z.x,z.z);
      if(d<nd){nd=d;nearest=z;}});
    return{over:s.over,won:s.won,endless:s.endless,wave:s.wave,phase:s.phase,
      points:s.points,kills:s.kills,shots:s.shots,hits:s.hits,
      hp:Math.round(player.hp),maxHp:player.maxHp,
      ammo:player.ammo,reserve:player.reserve===Infinity?-1:player.reserve,
      weapon:weapon().name,weaponId:player.weapon,
      perks:PERKS.filter(function(p){return p.owned}).map(function(p){return p.id}),
      perksBought:s.perksBought,crateBuys:s.crateBuys,repairs:s.repairs,
      zombiesAlive:zombies.length,zombiesLeft:zombies.length+s.toSpawn,
      barricades:BARRICADES.map(function(b){return{x:b.x,z:b.z,boards:b.boards,name:b.name}}),
      bots:BOTS.map(function(b){return{name:b.name,hp:Math.round(b.hp),down:b.down,x:b.x,z:b.z}}),
      playerX:player.x,playerZ:player.z,playerYaw:player.yaw,
      crate:{x:CRATE.x,z:CRATE.z,cost:CRATE.cost},
      perkMachines:PERKS.map(function(p){return{id:p.id,x:p.x,z:p.z,cost:p.cost,owned:p.owned}}),
      nearestZombie:nearest?{x:nearest.x,z:nearest.z,dist:nd,kind:nearest.kind,
        angle:Math.atan2(nearest.x-player.x,nearest.z-player.z)}:null,
      prompt:s.prompt,webgl:!!gl};
  }
};
}};
