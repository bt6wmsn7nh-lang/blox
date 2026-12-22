/* Lumiblox 3D game pack zombie-outbreak v1.0.2 - original code/art (c) Jeffery.
   Zombie Outbreak: original co-op wave shooter. Hold a ruined depot with
   three labelled BOT teammates: repair barricades, earn points, buy perk
   tonics and spin the mystery crate. Survive wave 5 to win, then endless.
   No third-party assets, names or code. */
window.__LB_PACK__={id:'zombie-outbreak',version:'1.0.2',start:function(api){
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
    glCv=document.createElement('canvas');glCv.width=960;glCv.height=600;
    glCv.style.cssText='position:absolute;pointer-events:none;z-index:1';
    if(cv.parentNode.style&&!cv.parentNode.style.position)cv.parentNode.style.position='relative';
    cv.parentNode.insertBefore(glCv,cv);
    cv.style.position='relative';cv.style.zIndex='2';cv.style.background='transparent';
    gl=glCv.getContext('webgl',{antialias:true})||glCv.getContext('experimental-webgl');
    if(!gl){glCv.parentNode.removeChild(glCv);glCv=null;cv.style.background='';return false;}
    syncGLCanvas();
    var vs='attribute vec3 p;attribute vec3 c;uniform mat4 m;varying vec3 v;varying float d;'+
      'void main(){v=c;gl_Position=m*vec4(p,1.0);d=gl_Position.w;}';
    var fs='precision mediump float;varying vec3 v;varying float d;'+
      'void main(){vec3 col=v;float lum=dot(col,vec3(0.299,0.587,0.114));'+
      'col=mix(vec3(lum),col,1.14);col=clamp((col-0.5)*1.07+0.5,0.0,1.0);'+
      'float f=smoothstep(18.0,75.0,d);col=mix(col,vec3(0.05,0.08,0.17),f*0.85);'+
      'gl_FragColor=vec4(col,1.0);}';
    function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o;}
    prog=gl.createProgram();
    gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));
    gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(prog);gl.useProgram(prog);
    loc.p=gl.getAttribLocation(prog,'p');loc.c=gl.getAttribLocation(prog,'c');
    loc.m=gl.getUniformLocation(prog,'m');
    gl.enable(gl.DEPTH_TEST);
    return true;
  }catch(e){gl=null;return false;}
}
var verts=[];
function hex(c){var n=parseInt(c.slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]}
function shade(c,f){return[c[0]*f,c[1]*f,c[2]*f]}
function tri(a,b,c,col){verts.push(a[0],a[1],a[2],col[0],col[1],col[2],
  b[0],b[1],b[2],col[0],col[1],col[2],c[0],c[1],c[2],col[0],col[1],col[2]);}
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
  var lat=8,lon=12,i,j;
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
  var n=10;for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],[x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],
        [x,y+h,z],shade(col,i%2?0.85:1));}
}
function humanoid(x,z,yaw,walk,bodyCol,skinCol,scale,armsForward,gunCol){
  var fx=Math.sin(yaw),fz=Math.cos(yaw),ex=-fz,ez=fx,sc=scale||1;
  var swing=Math.sin(walk)*0.35*sc;
  /* legs */
  box(x+ex*0.22*sc+fx*swing,0,z+ez*0.22*sc+fz*swing,0.34*sc,0.95*sc,0.34*sc,shade(bodyCol,0.55),-yaw);
  box(x-ex*0.22*sc-fx*swing,0,z-ez*0.22*sc-fz*swing,0.34*sc,0.95*sc,0.34*sc,shade(bodyCol,0.55),-yaw);
  /* torso + head */
  box(x,0.95*sc,z,0.95*sc,1.0*sc,0.55*sc,bodyCol,-yaw);
  sphere(x,2.3*sc,z,0.42*sc,skinCol,1.05);
  sphere(x+fx*0.34*sc+ex*0.15*sc,2.38*sc,z+fz*0.34*sc+ez*0.15*sc,0.07*sc,[0.9,0.15,0.15],1);
  sphere(x+fx*0.34*sc-ex*0.15*sc,2.38*sc,z+fz*0.34*sc-ez*0.15*sc,0.07*sc,[0.9,0.15,0.15],1);
  /* polish: belt + shoulder pads */
  box(x,1.02*sc,z,1.0*sc,0.18*sc,0.6*sc,shade(bodyCol,0.45),-yaw);
  box(x+ex*0.58*sc,1.82*sc,z+ez*0.58*sc,0.42*sc,0.3*sc,0.5*sc,shade(bodyCol,0.7),-yaw);
  box(x-ex*0.58*sc,1.82*sc,z-ez*0.58*sc,0.42*sc,0.3*sc,0.5*sc,shade(bodyCol,0.7),-yaw);
  if(armsForward){ /* zombie reach */
    box(x+ex*0.55*sc+fx*0.55*sc,1.55*sc,z+ez*0.55*sc+fz*0.55*sc,0.3*sc,0.3*sc,1.1*sc,skinCol,-yaw);
    box(x-ex*0.55*sc+fx*0.55*sc,1.45*sc,z-ez*0.55*sc+fz*0.55*sc,0.3*sc,0.3*sc,1.1*sc,skinCol,-yaw);
  }else{ /* defender holding a gun forward */
    box(x+ex*0.5*sc+fx*0.4*sc,1.5*sc,z+ez*0.5*sc+fz*0.4*sc,0.3*sc,0.3*sc,0.9*sc,bodyCol,-yaw);
    box(x-ex*0.5*sc+fx*0.4*sc,1.5*sc,z-ez*0.5*sc+fz*0.4*sc,0.3*sc,0.3*sc,0.9*sc,bodyCol,-yaw);
    box(x+fx*0.85*sc,1.62*sc,z+fz*0.85*sc,0.16*sc,0.22*sc,1.15*sc,gunCol||hex('#1f2937'),-yaw);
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
    humanoid(z.x,z.z,z.yaw,z.walk,body,skin,z.scale,true);
  });
  /* BOT teammates */
  BOTS.forEach(function(b){
    if(b.down){ /* slumped on the ground */
      box(b.x,0.15,b.z,0.95,0.5,1.9,shade(hex(b.color),0.6),-b.yaw);
      sphere(b.x+Math.sin(b.yaw)*1.2,0.45,b.z+Math.cos(b.yaw)*1.2,0.42,hex('#f2c79b'),1);
      cone(b.x,1.7+Math.sin(s.t*5)*0.15,b.z,0.34,0.6,[1,0.3,0.3]);
    }else humanoid(b.x,b.z,b.yaw,b.walk,hex(b.color),hex('#f2c79b'),1,false);
  });
  /* player */
  humanoid(player.x,player.z,player.yaw,player.walk,hex('#0b7fd4'),hex('#f2c79b'),1,false,hex(weapon().color));
  if(player.muzzle>0)
    sphere(player.x+Math.sin(player.yaw)*1.6,1.78,player.z+Math.cos(player.yaw)*1.6,
      0.3,[1,0.8,0.25],1);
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
  var c=camBasis();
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
  buildScene();
  gl.viewport(0,0,960,600);
  gl.clearColor(0.05,0.07,0.16,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.p);gl.enableVertexAttribArray(loc.c);
  gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,24,0);
  gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,24,12);
  gl.uniformMatrix4fv(loc.m,false,matMVP());
  gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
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
  if(!ctx||!gl)return;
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
    for(var i=0;i<42;i++){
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
