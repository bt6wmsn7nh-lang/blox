/* Lumiblox 3D game pack pirate-tides v1.0.4 - original code/art (c) Jeffery.
   Pirate Tides: original sea adventure. Sail your ship and crew across an
   island ocean, dig buried treasure, fight labelled BOT raider ships with
   broadsides, brave a storm to Skull Rock, sink the BOT flagship and bring
   the hoard home to Port Lantern. No third-party assets. */
window.__LB_PACK__={id:'pirate-tides',version:'1.0.4',start:function(api){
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
var GFXSUN=[-0.52,0.56,-0.66];
function lerp(a,b,t){return a+(b-a)*t}
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
function angDiff(a,b){var d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d}
function rnd(a,b){return a+Math.random()*(b-a)}

/* ---------- world ---------- */
var HOME={x:0,z:78,r:17,name:'Port Lantern'};
var ISLANDS=[
 {x:0,z:96,r:20,name:'Port Lantern',sand:'#f2d492',grass:'#4ade80',palms:5},
 {x:58,z:-22,r:16,name:'Palm Cove',sand:'#f7e3a1',grass:'#34d399',palms:7},
 {x:-72,z:-88,r:18,name:'Skull Rock',sand:'#d6c7a8',grass:'#65a30d',palms:3,skull:true},
 {x:-88,z:28,r:14,name:'Turtle Isle',sand:'#f2d492',grass:'#22c55e',palms:6},
 {x:96,z:52,r:15,name:'Coral Cay',sand:'#fbcfe8',grass:'#2dd4bf',palms:5},
 {x:28,z:-104,r:13,name:'Gull Rock',sand:'#e7e5e4',grass:'#84cc16',palms:2},
 {x:-30,z:-118,r:12,name:'Mist Isle',sand:'#f2d492',grass:'#4ade80',palms:4}
];
var ROCKS=[{x:30,z:18,r:4},{x:-38,z:-18,r:5},{x:82,z:-66,r:4.5},{x:-58,z:64,r:4},
 {x:12,z:-58,r:3.6},{x:-104,z:-42,r:5},{x:118,z:-8,r:4}];
var STORM={x:-36,z:-56,r:40,cx:-36,cz:-56};
var barrels=[];
for(var bi=0;bi<12;bi++){var ba=bi/12*6.283+0.4;
  barrels.push({x:Math.sin(ba)*(46+(bi%4)*26),z:Math.cos(ba)*(46+(bi%4)*26)-14,taken:false,bob:bi});}

var QUESTS=[
 'Sail to Palm Cove (follow the gold marker)',
 'Anchor at Palm Cove and hold E to dig up the treasure',
 'Sink the 2 BOT raider ships! Space/F = broadside',
 'Sail through the storm to Skull Rock',
 'Hold E at Skull Rock to dig up the captain\'s hoard',
 'Sink the BOT flagship guarding the hoard!',
 'Sail home to Port Lantern with the treasure fleet\'s gold'
];

/* ---------- ships ---------- */
function makeShip(x,z,yaw,opts){
  opts=opts||{};
  return {x:x,z:z,y:0,yaw:yaw,speed:0,throttle:0,hull:opts.hull||100,maxHull:opts.hull||100,
    name:opts.name||'You',player:!!opts.player,flagship:!!opts.flagship,
    sail:opts.sail||'#f8fafc',hullCol:opts.hullCol||'#92400e',trim:opts.trim||'#facc15',
    alive:true,sinking:0,fireT:rnd(2,4),orbit:Math.random()*6.28,scale:opts.scale||1,
    patrol:opts.patrol||null,hitFlash:0};
}
var player=makeShip(0,64,Math.PI,{player:true,name:'YOU — the Lantern',hull:100});
var enemies=[
 makeShip(88,-48,2.4,{name:'BOT Raider Pip',hull:42,sail:'#1f2937',hullCol:'#57534e',trim:'#ef4444',
   patrol:{x:82,z:-40,r:26}}),
 makeShip(34,34,-0.8,{name:'BOT Raider Moss',hull:42,sail:'#7f1d1d',hullCol:'#44403c',trim:'#f97316',
   patrol:{x:44,z:20,r:24}})
];
var s={t:0,over:false,won:false,awarded:false,quest:0,gold:0,chests:0,sunk:0,
  msg:'',msgT:0,timer:300,reload:0,dig:0,shake:0,camYaw:Math.PI,inStorm:false,
  lightning:0,lightT:3,hurtT:0,shots:0,hits:0};
function say(m){s.msg=m;s.msgT=3.4;hud(m)}
function questTarget(){
  if(s.quest===0||s.quest===1)return{x:ISLANDS[1].x,z:ISLANDS[1].z};
  if(s.quest===2){var e=nearestEnemy();return e?{x:e.x,z:e.z}:{x:player.x,z:player.z};}
  if(s.quest===3||s.quest===4)return{x:ISLANDS[2].x,z:ISLANDS[2].z};
  if(s.quest===5){var f=nearestEnemy();return f?{x:f.x,z:f.z}:{x:player.x,z:player.z};}
  return{x:HOME.x,z:HOME.z};
}
function nearestEnemy(){
  var best=null,bd=1e9;
  enemies.forEach(function(e){if(e.alive&&e.sinking<=0){var d=dist(player.x,player.z,e.x,e.z);
    if(d<bd){bd=d;best=e;}}});
  return best;
}
function setQuest(q){
  s.quest=q;s.dig=0;
  if(q===2&&s.sunk>=2)return setQuest(3);
  if(q===5&&!enemies.some(function(e){return e.flagship})){
    enemies.push(makeShip(-72,-128,0,{name:'BOT Flagship Dread Gull',hull:95,flagship:true,
      sail:'#111827',hullCol:'#292524',trim:'#facc15',scale:1.35}));
    say('The BOT flagship Dread Gull sails in from the north!');
    return;
  }
  say('Quest: '+QUESTS[q]);
}
function endRun(won,msg){
  if(s.over)return;s.over=true;s.won=won;
  say((won?'🏆 TREASURE FLEET HOME! ':'')+msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(600,'Pirate Tides: brought '+s.gold+' gold home! +600 Coins');
        else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}

/* ---------- cannonballs & particles ---------- */
var balls=[],parts=[];
function burst(x,y,z,col,n,pow){
  for(var i=0;i<n;i++)parts.push({x:x,y:y,z:z,vx:rnd(-1,1)*pow,vy:rnd(2,6),vz:rnd(-1,1)*pow,
    life:rnd(0.4,0.9),col:col,r:rnd(0.18,0.42)});
}
function fireVolley(from,target,count,spread,dmg){
  var d=dist(from.x,from.z,target.x,target.z);
  var T=clamp(d/40,0.45,1.6);
  var lead=target.player?0.55:0.75;
  var tx=target.x+Math.sin(target.yaw)*target.speed*T*lead;
  var tz=target.z+Math.cos(target.yaw)*target.speed*T*lead;
  for(var i=0;i<count;i++){
    var gx=tx+rnd(-spread,spread),gz=tz+rnd(-spread,spread);
    balls.push({x:from.x+rnd(-1.5,1.5),y:3.2*from.scale,z:from.z+rnd(-1.5,1.5),
      vx:(gx-from.x)/T,vz:(gz-from.z)/T,vy:0.5*22*T,
      fromPlayer:!!from.player,dmg:dmg});
  }
  burst(from.x,3.4,from.z,'#e7e5e4',7,2.2);
  if(from.player){s.shots++;s.shake=Math.max(s.shake,0.22);}
}
function damageShip(sh,dmg){
  if(!sh.alive||sh.sinking>0)return;
  sh.hull-=dmg;sh.hitFlash=0.25;
  burst(sh.x,3,sh.z,'#f97316',10,3.5);
  if(sh.player){
    s.shake=Math.max(s.shake,0.4);
    if(sh.hull<=0){sh.hull=0;endRun(false,'Your ship sank beneath the tides. The crew rows home empty-handed.');}
    else if(sh.hull<30&&s.hurtT<=0){s.hurtT=6;say('Hull critical! Grab barrels or dig treasure to repair!');}
  }else if(sh.hull<=0){
    sh.hull=0;sh.sinking=2.6;s.sunk++;
    var loot=sh.flagship?300:100;s.gold+=loot;
    burst(sh.x,4,sh.z,'#facc15',26,5);
    say(sh.name+' sunk! +'+loot+' gold');
    if(s.quest===2&&s.sunk>=2)setQuest(3);
    else if(s.quest===5&&sh.flagship)setQuest(6);
  }
}

/* ---------- simulation ---------- */
function collideWorld(sh,dt){
  ISLANDS.forEach(function(is){
    var d=dist(sh.x,sh.z,is.x,is.z),min=is.r+3.2*sh.scale;
    if(d<min&&d>0.01){
      sh.x=is.x+(sh.x-is.x)/d*min;sh.z=is.z+(sh.z-is.z)/d*min;
      if(Math.abs(sh.speed)>5&&sh.player&&s.hurtT<=0){s.hurtT=1.2;damageShip(sh,4);say('Scraped the shallows at '+is.name+'!');}
      sh.speed*=0.35;if(sh.player)sh.throttle=Math.min(sh.throttle,0.2);
    }
  });
  ROCKS.forEach(function(r){
    var d=dist(sh.x,sh.z,r.x,r.z),min=r.r+3;
    if(d<min&&d>0.01){
      sh.x=r.x+(sh.x-r.x)/d*min;sh.z=r.z+(sh.z-r.z)/d*min;
      if(Math.abs(sh.speed)>5&&sh.player&&s.hurtT<=0){s.hurtT=1.2;damageShip(sh,5);say('Rock! Hull scraped!');}
      sh.speed*=0.3;
    }
  });
  var dc=Math.hypot(sh.x,sh.z+10);
  if(dc>196){sh.x*=196/dc;sh.z=-10+(sh.z+10)*196/dc;
    if(sh.player)say('Open ocean — turn back toward the islands!');}
}
function stepPlayer(dt){
  if(keys.w||keys.arrowup)player.throttle=clamp(player.throttle+dt*0.55,-0.25,1);
  if(keys.s||keys.arrowdown)player.throttle=clamp(player.throttle-dt*0.8,-0.25,1);
  var turn=0.62*(0.35+Math.abs(player.speed)/16);
  if(keys.a||keys.arrowleft)player.yaw+=turn*dt;
  if(keys.d||keys.arrowright)player.yaw-=turn*dt;
  var target=player.throttle*16.5;
  player.speed=lerp(player.speed,target,1-Math.pow(0.25,dt));
  player.x+=Math.sin(player.yaw)*player.speed*dt;
  player.z+=Math.cos(player.yaw)*player.speed*dt;
  if(s.inStorm){ /* storm wind shoves the ship sideways */
    player.x+=Math.cos(s.t*0.7)*3.2*dt;player.z+=Math.sin(s.t*0.7)*3.2*dt;
    player.yaw+=Math.sin(s.t*1.3)*0.05*dt;
  }
  collideWorld(player,dt);
  /* cannons */
  if(s.reload>0)s.reload-=dt;
  if((keys[' ']||keys.space||keys.f)&&s.reload<=0){
    var e=nearestEnemy();
    if(e&&dist(player.x,player.z,e.x,e.z)<60){
      fireVolley(player,e,3,2.4,5);s.reload=1.15;
    }else if(e){s.reload=0.35;say('Too far — get within cannon range of a BOT ship!');}
  }
  /* barrels */
  barrels.forEach(function(b){
    if(!b.taken&&dist(player.x,player.z,b.x,b.z)<5.5){
      b.taken=true;s.gold+=25;player.hull=Math.min(player.maxHull,player.hull+5);
      burst(b.x,1.5,b.z,'#facc15',12,3);say('Supply barrel! +25 gold, +5 hull');
    }
  });
  /* digging */
  if((s.quest===1||s.quest===4)&&keys.e){
    var is=s.quest===1?ISLANDS[1]:ISLANDS[2];
    if(dist(player.x,player.z,is.x,is.z)<is.r+11){
      s.dig+=dt/1.6;player.throttle=lerp(player.throttle,0,dt*3);
      if(Math.random()<dt*8)burst(player.x,1,player.z,'#d6c7a8',3,2);
      if(s.dig>=1){
        s.dig=0;s.chests++;
        var loot=s.quest===1?250:400;s.gold+=loot;
        player.hull=Math.min(player.maxHull,player.hull+25);
        burst(player.x,3,player.z,'#facc15',30,5);
        say('Treasure dug up! +'+loot+' gold, crew patches +25 hull');
        setQuest(s.quest+1);
      }
    }
  }else if(s.dig>0)s.dig=Math.max(0,s.dig-dt*0.5);
  /* quest arrivals */
  if(s.quest===0&&dist(player.x,player.z,ISLANDS[1].x,ISLANDS[1].z)<ISLANDS[1].r+12)setQuest(1);
  else if(s.quest===3&&dist(player.x,player.z,ISLANDS[2].x,ISLANDS[2].z)<ISLANDS[2].r+13)setQuest(4);
  else if(s.quest===6&&dist(player.x,player.z,HOME.x,HOME.z)<20)
    endRun(true,'You sailed home to Port Lantern with '+s.gold+' gold and '+s.chests+' treasure chests!');
}
function stepEnemy(e,dt){
  if(!e.alive)return;
  if(e.sinking>0){e.sinking-=dt;e.y-=dt*1.4;e.yaw+=dt*0.15;
    if(e.sinking<=0)e.alive=false;return;}
  if(e.hitFlash>0)e.hitFlash-=dt;
  var d=dist(e.x,e.z,player.x,player.z);
  var hostile=s.quest>=2||e.aggro;
  var tx,tz,spd;
  if(hostile){
    e.orbit+=dt*(e.flagship?0.16:0.24);
    var orbitR=e.flagship?34:29;
    tx=player.x+Math.sin(e.orbit)*orbitR;tz=player.z+Math.cos(e.orbit)*orbitR;
    spd=e.flagship?7.5:9;
    e.fireT-=dt;
    if(d<58&&e.fireT<=0&&!s.over){
      fireVolley(e,player,e.flagship?5:3,e.flagship?5.5:6.5,3);
      e.fireT=e.flagship?rnd(2.6,3.6):rnd(3.2,4.6);
    }
  }else{
    e.orbit+=dt*0.14;
    tx=e.patrol.x+Math.sin(e.orbit)*e.patrol.r;
    tz=e.patrol.z+Math.cos(e.orbit)*e.patrol.r;
    spd=5.5;
  }
  var want=Math.atan2(tx-e.x,tz-e.z);
  e.yaw+=clamp(angDiff(want,e.yaw),-0.7*dt,0.7*dt);
  e.speed=lerp(e.speed,spd,1-Math.pow(0.3,dt));
  e.x+=Math.sin(e.yaw)*e.speed*dt;
  e.z+=Math.cos(e.yaw)*e.speed*dt;
  collideWorld(e,dt);
  /* ship-to-ship bump */
  if(d<8&&d>0.01){
    var push=(8-d)/2,ux=(player.x-e.x)/d,uz=(player.z-e.z)/d;
    player.x+=ux*push;player.z+=uz*push;e.x-=ux*push;e.z-=uz*push;
    player.speed*=0.7;
  }
}
function step(dt){
  if(s.over)return;
  s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;if(s.hurtT>0)s.hurtT-=dt;
  s.timer-=dt;
  if(s.timer<=0)return endRun(false,'Night fell and the tide turned — the treasure fleet never made it home.');
  /* storm drifts in a slow circle */
  STORM.x=STORM.cx+Math.sin(s.t*0.05)*10;
  STORM.z=STORM.cz+Math.cos(s.t*0.04)*8;
  var wasStorm=s.inStorm;
  s.inStorm=dist(player.x,player.z,STORM.x,STORM.z)<STORM.r;
  if(s.inStorm&&!wasStorm)say('Storm! Hold your course, captain!');
  if(s.inStorm){s.lightT-=dt;
    if(s.lightT<=0){s.lightning=0.14;s.lightT=rnd(2.5,5);
      burst(player.x+rnd(-24,24),1,player.z+rnd(-24,24),'#bae6fd',14,4);}}
  if(s.lightning>0)s.lightning-=dt;
  stepPlayer(dt);
  enemies.forEach(function(e){stepEnemy(e,dt)});
  if(player.hitFlash>0)player.hitFlash-=dt;
  /* balls */
  for(var i=balls.length-1;i>=0;i--){var b=balls[i];
    b.vy-=22*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    var hit=false;
    if(b.fromPlayer){
      for(var j=0;j<enemies.length;j++){var e=enemies[j];
        if(e.alive&&e.sinking<=0&&b.y<7*e.scale&&dist(b.x,b.z,e.x,e.z)<5.2*e.scale){
          e.aggro=true;damageShip(e,b.dmg);s.hits++;hit=true;break;}}
    }else if(b.y<7&&dist(b.x,b.z,player.x,player.z)<5.2){
      damageShip(player,b.dmg);hit=true;
    }
    if(hit||b.y<=-0.2){
      if(!hit)burst(b.x,0.4,b.z,'#e0f2fe',6,2.4);
      balls.splice(i,1);
    }
  }
  for(var p=parts.length-1;p>=0;p--){var pt=parts[p];
    pt.life-=dt;pt.vy-=9*dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.z+=pt.vz*dt;
    if(pt.life<=0)parts.splice(p,1);}
  /* camera eases behind the ship */
  s.camYaw+=angDiff(player.yaw,s.camYaw)*Math.min(1,dt*2.2);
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
    var f=0.92+0.12*Math.sin(la2);
    quad(P(la1,lo1),P(la1,lo2),P(la2,lo2),P(la2,lo1),shade(col,f));
  }
}
function cone(x,y,z,r,h,col){
  var n=GFX.quality==='low'?8:GFX.quality==='ultra'?16:12;for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],[x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],
        [x,y+h,z],shade(col,i%2?0.94:1));}
}
/* ship-local helpers: local +z is the bow, +x is starboard */
function lbox(sh,lx,ly,lz,w,h,d,col){
  var k=sh.scale,cy=Math.cos(sh.yaw),sy=Math.sin(sh.yaw);
  box(sh.x+(lx*cy+lz*sy)*k,sh.y+ly*k,sh.z+(-lx*sy+lz*cy)*k,w*k,h*k,d*k,col,-sh.yaw);
}
function lsphere(sh,lx,ly,lz,r,col,squash){
  var k=sh.scale,cy=Math.cos(sh.yaw),sy=Math.sin(sh.yaw);
  sphere(sh.x+(lx*cy+lz*sy)*k,sh.y+ly*k,sh.z+(-lx*sy+lz*cy)*k,r*k,col,squash);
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
function crewFigure(sh,lx,lz,shirt,skin,hat,phase,armUp){
  /* per-crew pose: idle breathing, balance sway with ship speed/roll,
     captain steers, lookout waves, deckhand reloads after a broadside */
  var key='_crew57_'+phase;
  if(!sh[key])sh[key]={x:lx,z:lz};
  var ent=sh[key];
  var firing=sh.player?s.reload>0.55:sh.fireT>2.9;
  var P57=an57(ent,sh.x+lx,0,sh.z+lz,{face:sh.yaw,
    reload:firing&&phase!==0&&!armUp,attack:firing&&phase===0,
    interact:armUp,sprint:Math.abs(sh.speed)>11});
  var sway=Math.sin(s.t*1.6+phase)*0.05+clamp(sh.speed,-16,16)*0.004;
  var bob=P57.breath*0.045+Math.abs(Math.sin(P57.ph))*0.05*P57.mv;
  var lean=P57.lean*0.35+sway;
  function llimb(ax,ay,az,bx,by,bz,th,col){
    for(var i=0;i<3;i++){var t=(i+0.5)/3;
      lbox(sh,ax+(bx-ax)*t,ay+(by-ay)*t-th*0.5,az+(bz-az)*t,th,
        Math.abs(by-ay)/3+th*1.15,th,col);}
  }
  /* two-segment legs braced on deck */
  [[P57.footL,-1],[P57.footR,1]].forEach(function(pair){
    var ft=pair[0],side=pair[1];
    var hipX=lx+side*0.2+lean*0.3,footX=lx+side*0.24,footZ=lz+ft.fwd*0.55;
    llimb(hipX,2.75+bob,lz,(hipX+footX)/2+ft.knee*0.12,2.4+bob,(lz+footZ)/2,
      0.3,hex('#334155'));
    llimb((hipX+footX)/2+ft.knee*0.12,2.4+bob,(lz+footZ)/2,
      footX,2.02+ft.lift*0.4,footZ,0.26,hex('#1e293b'));
  });
  var tx=lx+lean,tz=lz+P57.lean*0.22;
  lbox(sh,tx,2.72+bob,tz,0.75*(1+P57.breath*0.03),0.85*P57.squash,0.5,hex(shirt));
  var hx=tx+Math.sin(P57.headYaw)*0.14,hz=tz+Math.cos(P57.headYaw)*0.14;
  var hy=3.92+bob-P57.headPitch*0.18;
  lsphere(sh,hx,hy,hz,0.42,hex(skin),1);
  lbox(sh,hx,hy+0.34,hz,0.95,0.16,0.95,hex(hat));
  lbox(sh,hx,hy+0.46,hz,0.6,0.34,0.6,hex(hat));
  /* arms: captain on wheel, wave, reload haul, balance swing */
  [[P57.armL,-1],[P57.armR,1]].forEach(function(pair){
    var am=pair[0],side=pair[1];
    var shX=tx+side*0.48,shY=3.42+bob,shZ=tz;
    var handX,handY,handZ;
    if(phase===0){ /* captain gripping wheel, turning with ship */
      handX=lx+side*0.52;handY=3.05+bob+side*clamp(sh.speed,-16,16)*0.012;
      handZ=lz+0.85;
    }else if(armUp&&side>0){ /* waving lookout */
      handX=tx+0.75+Math.sin(s.t*6+phase)*0.3;handY=4.35+bob;handZ=tz;
    }else{
      handX=shX+side*am.out*0.4;handY=2.55+am.lift*0.8+bob;
      handZ=tz+am.fwd*0.6;
    }
    llimb(shX,shY,shZ,(shX+handX)/2,(shY+handY)/2-0.14,(shZ+handZ)/2,0.28,hex(shirt));
    llimb((shX+handX)/2,(shY+handY)/2-0.14,(shZ+handZ)/2,handX,handY,handZ,0.24,hex(skin));
  });
}
function shipMesh(sh){
  var bobA=s.inStorm&&sh.player?0.55:0.28;
  var saveY=sh.y;
  sh.y=saveY+Math.sin(s.t*1.6+sh.x*0.05)*bobA-0.4;
  var hull=sh.hitFlash>0?hex('#fca5a5'):hex(sh.hullCol),trim=hex(sh.trim),sail=hex(sh.sail);
  /* tapered hull from stepped segments, bow at +z */
  var segs=[[-6.4,3.4,1.6],[-4.4,4.6,2.0],[-1.6,5.4,2.3],[1.4,5.4,2.3],[4.2,4.4,2.1],[6.4,2.6,1.9],[8.0,1.1,1.7]];
  segs.forEach(function(sg,i){
    var lift=(i===0||i===segs.length-1)?0.55:0;
    lbox(sh,0,0.1+lift,sg[0],sg[1],sg[2],3.1,hull);
  });
  lbox(sh,0,2.25,0,5.0,0.35,13.6,hex('#b45309'));                 /* deck */
  lbox(sh,-2.55,2.5,0,0.35,0.9,12.6,trim);                        /* rails */
  lbox(sh,2.55,2.5,0,0.35,0.9,12.6,trim);
  lbox(sh,0,3.1,-6.2,4.4,1.7,2.4,hull);                           /* stern cabin */
  lbox(sh,0,4.75,-6.2,4.8,0.3,2.8,trim);
  lsphere(sh,0,2.2,8.9,0.55,trim,1);                              /* figurehead */
  /* cannons poking out both sides */
  [-3.6,-0.6,2.4].forEach(function(cz){
    lbox(sh,-3.0,1.7,cz,1.3,0.42,0.42,hex('#1f2937'));
    lbox(sh,3.0,1.7,cz,1.3,0.42,0.42,hex('#1f2937'));
  });
  /* polish: bow/stern lanterns + deck barrels */
  lsphere(sh,-2.2,4.1,-6.2,0.34,hex('#fde047'),1.2);
  lsphere(sh,2.2,4.1,-6.2,0.34,hex('#fde047'),1.2);
  lsphere(sh,0,3.1,8.6,0.3,hex('#fef9c3'),1.2);
  lbox(sh,-1.7,2.55,4.6,0.85,0.95,0.85,hex('#92400e'));
  lbox(sh,1.7,2.55,-3.4,0.85,0.95,0.85,hex('#b45309'));
  /* masts, sails, flag */
  [[2.6,11.5,6.4],[-2.8,9.5,5.2]].forEach(function(m,mi){
    lbox(sh,0,2.4,m[0],0.42,m[1],0.42,hex('#78350f'));
    var billow=Math.sin(s.t*2+mi)*0.16+clamp(Math.abs(sh.speed)/16,0,1)*0.5;
    lbox(sh,0,2.4+m[1]*0.34,m[0]+billow,m[2],m[1]*0.52,0.22,sail);
    lbox(sh,0,2.4+m[1]*0.34,m[0]+billow+0.14,m[2]*0.34,m[1]*0.2,0.1,trim);
    lbox(sh,0,2.4+m[1]*0.88,m[0],m[2]*0.92,0.3,0.3,hex('#78350f'));
    lbox(sh,0,2.4+m[1]*0.3,m[0],m[2]*0.92,0.3,0.3,hex('#78350f'));
  });
  var fw=Math.sin(s.t*6)*0.25;
  lbox(sh,0.85,13.4,2.6+fw*0.3,1.9,1.05,0.12,hex(sh.player?'#0ea5e9':'#111827'));
  lsphere(sh,0.85,13.95,2.75+fw*0.3,0.34,[1,1,1],1);              /* flag emblem */
  /* crew */
  if(sh.player){
    crewFigure(sh,0,-4.4,'#dc2626','#f2c094','#111827',0,false);       /* captain at wheel */
    lbox(sh,0,2.6,-3.6,1.5,1.5,0.22,hex('#92400e'));                    /* wheel */
    crewFigure(sh,-1.6,1.8,'#0ea5e9','#8d5524','#facc15',1.7,false);    /* deckhand */
    crewFigure(sh,1.7,-0.8,'#22c55e','#f2c094','#dc2626',3.4,true);     /* waving lookout */
    crewFigure(sh,-1.4,5.4,'#a78bfa','#c68642','#0f766e',5.1,false);    /* bow lookout */
    for(var ci=0;ci<s.chests;ci++){                                     /* treasure chests */
      lbox(sh,1.5,2.6,3.6-ci*1.7,1.15,0.75,1.15,hex('#92400e'));
      lbox(sh,1.5,3.35,3.6-ci*1.7,1.25,0.28,1.25,hex('#facc15'));
    }
  }else{
    crewFigure(sh,0,-4.4,'#374151','#f2c094','#111827',2,false);
    crewFigure(sh,1.6,1.4,'#7f1d1d','#8d5524','#111827',4,true);
  }
  /* wake foam */
  if(Math.abs(sh.speed)>2&&sh.sinking<=0){
    for(var wi=0;wi<4;wi++)
      lsphere(sh,(wi%2?1:-1)*(1.2+wi*0.8),-sh.y+0.12,-8-wi*2.4,1.1+wi*0.5,[0.92,0.98,1],0.16);
  }
  sh.y=saveY;
}
function palm(x,z,h,lean,seed){
  for(var i=0;i<4;i++)
    box(x+lean*i*i*0.14,i*h/4,z,0.55,h/4+0.2,0.55,hex('#92400e'),seed);
  var tx=x+lean*1.7,tz=z;
  for(var f=0;f<6;f++){var a=f/6*6.283+seed;
    box(tx+Math.sin(a)*1.9,h+0.5-Math.abs(Math.sin(a))*0.4,tz+Math.cos(a)*1.9,
        3.6,0.22,0.9,hex(f%2?'#16a34a':'#22c55e'),-a);}
  sphere(tx,h-0.2,tz,0.42,hex('#78350f'),1);
}
function islandMesh(is,idx){
  sphere(is.x,-is.r*0.32,is.z,is.r,hex(is.sand),0.34);
  sphere(is.x,-is.r*0.2,is.z,is.r*0.78,hex(is.grass),0.36);
  sphere(is.x,0.06,is.z,is.r+2.6,[0.85,0.96,1],0.05);             /* foam ring */
  for(var p=0;p<is.palms;p++){
    var a=p/is.palms*6.283+idx*1.3,rr=is.r*(0.35+(p%3)*0.16);
    palm(is.x+Math.sin(a)*rr,is.z+Math.cos(a)*rr,5.5+(p%3)*1.4,(p%2?0.5:-0.4),a);
  }
  cone(is.x+is.r*0.4,0.4,is.z-is.r*0.3,2.6,4.2,hex('#78716c'));
  if(is.skull){
    sphere(is.x,5.5,is.z-2,7.5,hex('#d6d3d1'),0.92);              /* skull rock */
    sphere(is.x-2.8,6.4,is.z+4.6,1.7,hex('#1c1917'),1);           /* eye sockets */
    sphere(is.x+2.8,6.4,is.z+4.6,1.7,hex('#1c1917'),1);
    cone(is.x,3.4,is.z+5.4,1.1,2.4,hex('#1c1917'));               /* nose */
    for(var tth=-2;tth<=2;tth++)box(is.x+tth*1.5,0.6,is.z+5.2,1.1,2.2,1.1,hex('#e7e5e4'),0);
  }
  if(idx===0){ /* Port Lantern: lighthouse + houses + dock */
    box(is.x-8,0,is.z-6,4.4,15,4.4,hex('#f8fafc'),0);
    box(is.x-8,5,is.z-6,4.7,3,4.7,hex('#dc2626'),0);
    box(is.x-8,11,is.z-6,4.7,3,4.7,hex('#dc2626'),0);
    sphere(is.x-8,16.2,is.z-6,1.7,hex('#fde047'),1);
    cone(is.x-8,17.4,is.z-6,2.6,2.6,hex('#334155'));
    var ba=s.t*0.7;
    box(is.x-8+Math.sin(ba)*13,15.6,is.z-6+Math.cos(ba)*13,1.4,1.1,26,[1,0.95,0.6],-ba);
    [[6,-4,'#f97316'],[11,3,'#0ea5e9'],[-3,7,'#ec4899'],[3,-11,'#22c55e']].forEach(function(hh){
      box(is.x+hh[0],1.2,is.z+hh[1],5,4,5,hex('#fef3c7'),hh[0]*0.1);
      cone(is.x+hh[0],5.2,is.z+hh[1],4.4,3,hex(hh[2]));
    });
    box(is.x,0.5,is.z-is.r-5,4,0.7,12,hex('#92400e'),0);          /* dock */
  }
  if(idx===1||idx===2){ /* red X marks the dig spot */
    var xa=idx===1?2.4:0.6,xx=is.x+Math.sin(xa)*(is.r*0.72),xz=is.z+Math.cos(xa)*(is.r*0.72);
    box(xx,1.5,xz,4.6,0.35,1.0,hex('#dc2626'),0.7);
    box(xx,1.5,xz,4.6,0.35,1.0,hex('#dc2626'),-0.7);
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
 gfxSky(player.x,player.z,420,s.inStorm?[0.16,0.24,0.36]:[0.13,0.48,0.90]);
 gfxClouds(player.x,player.z,58,190,s.inStorm?[0.24,0.29,0.39]:[1,1,1],s.inStorm?0.9:0.78);
 function shipShadow(sh){if(!sh.alive)return;
  gfxBlob(sh.x,0.1,sh.z,7*(sh.scale||1),0.30);
  gfxDisc(sh.x,0.06,sh.z,8*(sh.scale||1),[0.92,0.98,1],0.16,2,1.5);}
 shipShadow(player);enemies.forEach(shipShadow);
 if(s.inStorm)gfxParticles(player.x,1,player.z,55,16,130,[0.75,0.85,1],0.07,3.2);
 else{gfxParticles(player.x,0.3,player.z,55,3,90,[0.85,0.97,1],0.09,0.45);
  var gn=GFX.quality==='low'?8:24;
  for(var i=0;i<gn;i++){var d=26+i*8.5,lat=((i*37)%23)-11;
   gfxDisc(player.x+GFXSUN[0]*d+lat*0.7,0.03,player.z+GFXSUN[2]*d+lat*0.5,
    2.2+(i%3)*1.1,[1,0.96,0.8],0.34,2,2.4);}}}

function gfxUniforms(){if(!gl)return;gl.useProgram(prog);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 var sway=Math.sin(s.t*0.021)*0.06;
 var sd=[GFXSUN[0]+sway,GFXSUN[1],GFXSUN[2]+Math.cos(s.t*0.017)*0.05];
 var sl=Math.hypot(sd[0],sd[1],sd[2])||1;
 gl.uniform3f(loc.uSun,sd[0]/sl,sd[1]/sl,sd[2]/sl);
 var cp=(function(){var c=camPos();return[c.x,c.y||14,c.z];})();gl.uniform3f(loc.uCam,cp[0],cp[1],cp[2]);
 gl.uniform1f(loc.uTime,s.t);gl.uniform1f(loc.uPost,GFX.post?1:0);
 
 gl.uniform3f(loc.uFogCol,s.inStorm?0.32:0.58,s.inStorm?0.42:0.80,s.inStorm?0.55:0.95);gl.uniform1f(loc.uFogDen,s.inStorm?0.011:0.0036);
 gl.uniform3f(loc.uSunCol,(s.lightning>0?1.9:s.inStorm?0.55:1.18),(s.lightning>0?1.95:s.inStorm?0.6:1.05),(s.lightning>0?2.1:s.inStorm?0.72:0.88));gl.uniform3f(loc.uAmb,s.inStorm?0.3:0.44,s.inStorm?0.36:0.55,s.inStorm?0.46:0.70);}
function buildScene(){
  verts=[];
  /* ocean: deep base + animated wave patches near the player */
  box(0,-2.4,-10,520,2,520,hex('#0369a1'),0);
  var gx=Math.round(player.x/14)*14,gz=Math.round(player.z/14)*14;
  for(var ix=-7;ix<=7;ix++)for(var iz=-7;iz<=7;iz++){
    var wx=gx+ix*14,wz=gz+iz*14;
    var wy=Math.sin(s.t*1.7+wx*0.14+wz*0.11)*(s.inStorm?0.5:0.22)-0.35;
    box(wx,wy,wz,13.6,0.5,13.6,hex((ix+iz)%2?'#0284c7':'#0ea5e9'),0);
  }
  /* sun, clouds, distant isles, birds */
  sphere(player.x-120,64,player.z-170,13,hex('#fde047'),1);
  gfxMat=[1,0,0.66,2];for(var ci=0;ci<9;ci++){
    var cx2=((ci*67+s.t*1.1)%340)-170+player.x*0.4,cz2=-150+ci*34;
    var dark=dist(cx2,cz2,STORM.x,STORM.z)<70;
    var cc=dark?hex('#475569'):[1,1,1];
    sphere(cx2,34+(ci%3)*5,cz2,8,cc,0.52);
    sphere(cx2+7,33+(ci%3)*5,cz2+2,6,cc,0.52);
  }gfxMat=null;
  cone(-190,-2,-170,42,30,hex('#0f766e'));cone(200,-2,-120,36,24,hex('#15803d'));
  cone(170,-2,150,44,28,hex('#0f766e'));
  for(var bd=0;bd<5;bd++){
    var ba2=s.t*0.35+bd*1.26,bx=player.x+Math.sin(ba2)*36,bz=player.z+Math.cos(ba2)*36;
    var flap=Math.sin(s.t*9+bd)*0.5;
    box(bx-1.1,17+flap,bz,2.2,0.18,0.7,[1,1,1],-ba2+0.5);
    box(bx+1.1,17-flap,bz,2.2,0.18,0.7,[1,1,1],-ba2-0.5);
  }
  /* polish: sea sparkle, sun halo, drifting foam flecks */
  for(var ss=0;ss<34;ss++){var sa4=ss*2.399,sr4=14+(ss*17)%95;
    box(player.x+Math.sin(sa4)*sr4,-0.05+Math.sin(s.t*2.2+ss)*0.1,
      player.z+Math.cos(sa4)*sr4,3.2,0.09,0.45,hex(ss%3?'#bae6fd':'#fef9c3'),sa4);}
  sphere(player.x-120,64,player.z-170,17,hex('#fef08a'),1);
  for(var fm2=0;fm2<18;fm2++){var fa2=fm2*2.399+s.t*0.05,fr2=10+(fm2*13)%60;
    sphere(player.x+Math.sin(fa2)*fr2,0.12,player.z+Math.cos(fa2)*fr2,
      0.55+(fm2%3)*0.3,[0.72,0.86,0.96],0.08);}
  ISLANDS.forEach(islandMesh);
  ROCKS.forEach(function(r){cone(r.x,-0.6,r.z,r.r,r.r*1.7,hex('#57534e'));
    sphere(r.x,0.1,r.z,r.r+1.6,[0.9,0.97,1],0.08);});
  barrels.forEach(function(b){
    if(b.taken)return;
    var by=Math.sin(s.t*2+b.bob)*0.3;
    sphere(b.x,0.55+by,b.z,1.05,hex('#b45309'),1.15);
    sphere(b.x,1.15+by,b.z,0.8,hex('#facc15'),0.5);
  });
  /* storm: dark cloud stack + rain cones + swirling foam */
  for(var sc=0;sc<7;sc++){
    var sa=sc/7*6.283+s.t*0.12;
    sphere(STORM.x+Math.sin(sa)*17,27+(sc%3)*3,STORM.z+Math.cos(sa)*17,13,hex('#334155'),0.4);
  }
  sphere(STORM.x,31,STORM.z,17,hex('#1e293b'),0.38);
  for(var rn=0;rn<16;rn++){
    var ra=rn/16*6.283+s.t*0.5,rr=10+(rn%4)*8;
    cone(STORM.x+Math.sin(ra)*rr,2+((s.t*9+rn*3)%14),STORM.z+Math.cos(ra)*rr,
         0.5,5,hex('#bae6fd'));
  }
  for(var fm=0;fm<10;fm++){
    var fa=fm/10*6.283-s.t*0.4;
    sphere(STORM.x+Math.sin(fa)*30,0.15,STORM.z+Math.cos(fa)*30,3.4,[0.9,0.97,1],0.14);
  }
  if(s.lightning>0)cone(STORM.x+8,0,STORM.z-6,1.6,27,hex('#fef9c3'));
  /* quest marker ring + beacon */
  var qt=questTarget();
  if(s.quest!==2&&s.quest!==5){
    for(var qi=0;qi<12;qi++){var qa=qi/12*6.283+s.t*0.8;
      sphere(qt.x+Math.sin(qa)*9,1.1+Math.sin(s.t*3+qi)*0.4,qt.z+Math.cos(qa)*9,
             0.85,hex('#facc15'),1);}
    cone(qt.x,7+Math.sin(s.t*2.4)*1.2,qt.z,2.2,-4.5,hex('#facc15'));
  }
  enemies.forEach(function(e){if(e.alive)shipMesh(e)});
  shipMesh(player);
  balls.forEach(function(b){sphere(b.x,b.y,b.z,0.5,hex('#1f2937'),1)});
  parts.forEach(function(p){sphere(p.x,p.y,p.z,p.r,hex(p.col),1)});
}
function camPos(){
  return {x:player.x-Math.sin(s.camYaw)*31,
          y:16+(s.shake>0?Math.sin(s.t*70)*s.shake*0.8:0),
          z:player.z-Math.cos(s.camYaw)*31};
}
function matMVP(){
  var cam=camPos();
  var tx=player.x+Math.sin(s.camYaw)*12,ty=3.4,tz=player.z+Math.cos(s.camYaw)*12;
  var zx=cam.x-tx,zy=cam.y-ty,zz=cam.z-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  var f=1/Math.tan(0.62),asp=960/600,near=0.1,far=560;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*cam.x+xy*cam.y+xz*cam.z),-(yx*cam.x+yy*cam.y+yz*cam.z),-(zx*cam.x+zy*cam.y+zz*cam.z),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++){
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];}
  return M;
}
function project(x,y,z){
  var m=matMVP();
  var cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13];
  var cw=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(cw<=0.5)return null;
  return {x:(cx/cw*0.5+0.5)*W,y:(0.5-cy/cw*0.5)*H};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();gfxApplySize();
  buildScene();gfxExtras();
  gl.viewport(0,0,glCv.width,glCv.height);
  if(s.lightning>0)gl.clearColor(0.85,0.9,1,1);
  else if(s.inStorm)gl.clearColor(0.32,0.42,0.55,1);
  else gl.clearColor(0.45,0.78,0.98,1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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
function bearingDeg(yaw){var b=Math.atan2(Math.sin(yaw),-Math.cos(yaw))*180/Math.PI;
  return (b+360)%360;}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(45,212,191,0.11)');tg.addColorStop(1,'rgba(45,212,191,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(6,40,60,0)');bg.addColorStop(1,'rgba(6,40,60,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(45,212,191,0.20)');sg.addColorStop(1,'rgba(45,212,191,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(6,40,60,0)');vg.addColorStop(0.72,'rgba(6,40,60,0.105)');
    vg.addColorStop(1,'rgba(6,40,60,0.300)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<42;i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=((i*89+s.t*(7+(i%4)*3))%(H+30))-15;
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(253,224,71,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(45,212,191,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(45,212,191,0.85)';ctx.lineWidth=3;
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
  if(!gl){ctx.fillStyle='#0284c7';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff';ctx.font='900 30px Arial';ctx.textAlign='center';
    ctx.fillText('Pirate Tides needs WebGL for its 3D ocean.',W/2,H/2);}
  polishQ();
  if(s.inStorm){ /* rain streaks */
    ctx.strokeStyle='rgba(191,219,254,.55)';ctx.lineWidth=2;ctx.beginPath();
    for(var ri=0;ri<46;ri++){
      var rx=(ri*173+s.t*620)%W,ry=(ri*97+s.t*900)%H;
      ctx.moveTo(rx,ry);ctx.lineTo(rx-7,ry+22);}
    ctx.stroke();
  }
  /* quest panel */
  ctx.textAlign='left';
  ctx.fillStyle='rgba(12,26,43,.78)';
  ctx.beginPath();ctx.roundRect(16,14,288,128,16);ctx.fill();
  ctx.fillStyle='#fde68a';ctx.font='900 24px Arial';
  ctx.fillText('🏴‍☠️ Pirate Tides',30,46);
  ctx.fillStyle='#fff';ctx.font='700 16px Arial';
  var qWords=QUESTS[s.quest].split(' '),qLine='',qY=72;
  qWords.forEach(function(wd){
    if((qLine+' '+wd).length>31&&qLine){ctx.fillText(qLine,30,qY);qY+=20;qLine=wd;}
    else qLine=qLine?qLine+' '+wd:wd;
  });
  if(qLine)ctx.fillText(qLine,30,qY);
  var qt=questTarget(),qd=Math.round(dist(player.x,player.z,qt.x,qt.z));
  ctx.fillStyle='#bae6fd';ctx.font='700 15px Arial';
  ctx.fillText('Marker '+qd+'m · ⏱ '+Math.max(0,Math.ceil(s.timer))+'s'+
    (s.inStorm?' · ⛈ STORM!':''),30,128);
  /* hull / gold / sails panel */
  ctx.fillStyle='rgba(12,26,43,.78)';
  ctx.beginPath();ctx.roundRect(16,H-118,330,102,16);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='800 17px Arial';
  ctx.fillText('Hull',32,H-88);
  ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(88,H-102,220,16);
  ctx.fillStyle=player.hull>50?'#4ade80':player.hull>25?'#facc15':'#ef4444';
  ctx.fillRect(88,H-102,220*clamp(player.hull/player.maxHull,0,1),16);
  ctx.fillStyle='#fde68a';ctx.font='900 19px Arial';
  ctx.fillText('🪙 '+s.gold+' gold · 🧰 '+s.chests+' chests · BOT sunk '+s.sunk,32,H-58);
  ctx.fillStyle='#bae6fd';ctx.font='700 16px Arial';
  var sailTxt=player.throttle>0.75?'Full sail':player.throttle>0.35?'Half sail':
    player.throttle>0.05?'Slow sail':player.throttle<-0.05?'Backing water':'Anchored';
  ctx.fillText('⛵ '+sailTxt+' · '+Math.abs(player.speed).toFixed(0)+' kn · Cannons '+
    (s.reload<=0?'READY':'reloading…'),32,H-32);
  /* compass strip */
  var brg=bearingDeg(player.yaw);
  ctx.fillStyle='rgba(12,26,43,.78)';
  ctx.beginPath();ctx.roundRect(W/2-170,14,340,44,14);ctx.fill();
  ctx.textAlign='center';ctx.font='900 18px Arial';
  var pts=[['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]];
  pts.forEach(function(p){
    var off=((p[1]-brg+540)%360)-180;
    if(Math.abs(off)<62){
      ctx.fillStyle=p[0]==='N'?'#f87171':'#fff';
      ctx.fillText(p[0],W/2+off*2.6,44);
    }
  });
  var qBrg=bearingDeg(Math.atan2(qt.x-player.x,qt.z-player.z));
  var qOff=((qBrg-brg+540)%360)-180;
  if(Math.abs(qOff)<62){ctx.fillStyle='#facc15';ctx.font='900 20px Arial';
    ctx.fillText('◆',W/2+qOff*2.6,44);}
  ctx.fillStyle='#facc15';ctx.beginPath();
  ctx.moveTo(W/2-7,60);ctx.lineTo(W/2+7,60);ctx.lineTo(W/2,72);ctx.fill();
  /* minimap */
  var mx=W-86,my=92,mr=68;
  ctx.fillStyle='rgba(3,60,100,.82)';
  ctx.beginPath();ctx.arc(mx,my,mr,0,6.29);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;ctx.stroke();
  function mapPt(x,z){return{x:mx+clamp(x,-200,200)/200*mr,y:my+clamp(z+10,-200,200)/200*mr};}
  var st=mapPt(STORM.x,STORM.z);
  ctx.fillStyle='rgba(100,116,139,.75)';
  ctx.beginPath();ctx.arc(st.x,st.y,STORM.r/200*mr,0,6.29);ctx.fill();
  ISLANDS.forEach(function(is){var p=mapPt(is.x,is.z);
    ctx.fillStyle=is.skull?'#d6d3d1':'#f2d492';
    ctx.beginPath();ctx.arc(p.x,p.y,Math.max(3,is.r/200*mr),0,6.29);ctx.fill();});
  enemies.forEach(function(e){if(!e.alive)return;var p=mapPt(e.x,e.z);
    ctx.fillStyle='#ef4444';ctx.beginPath();ctx.arc(p.x,p.y,e.flagship?6:4,0,6.29);ctx.fill();});
  var qp=mapPt(qt.x,qt.z);
  ctx.fillStyle='#facc15';ctx.font='900 16px Arial';ctx.fillText('◆',qp.x,qp.y+5);
  var pp=mapPt(player.x,player.z);
  ctx.save();ctx.translate(pp.x,pp.y);ctx.rotate(brg*Math.PI/180);
  ctx.fillStyle='#fff';ctx.beginPath();
  ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(-5,6);ctx.fill();ctx.restore();
  ctx.fillStyle='#fff';ctx.font='800 12px Arial';ctx.fillText('N',mx,my-mr+14);
  /* controls */
  ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,.94)';ctx.font='700 16px Arial';
  ctx.fillText('W/S sails · A/D rudder · Space/F broadside · E dig',W-18,H-22);
  ctx.textAlign='left';
  /* dig progress */
  if(s.dig>0){
    ctx.fillStyle='rgba(12,26,43,.8)';
    ctx.beginPath();ctx.roundRect(W/2-150,H-150,300,44,14);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='800 16px Arial';ctx.textAlign='center';
    ctx.fillText('Digging… keep holding E!',W/2,H-130);
    ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(W/2-130,H-122,260,9);
    ctx.fillStyle='#facc15';ctx.fillRect(W/2-130,H-122,260*s.dig,9);
    ctx.textAlign='left';
  }
  /* BOT ship labels + hull bars, projected */
  ctx.textAlign='center';
  enemies.forEach(function(e){
    if(!e.alive)return;
    var p=project(e.x,15*e.scale,e.z);
    if(!p||p.x<-80||p.x>W+80||p.y<-40||p.y>H)return;
    ctx.font='900 14px Arial';
    var label=e.name+' · '+Math.round(dist(player.x,player.z,e.x,e.z))+'m';
    var tw=ctx.measureText(label).width+18;
    ctx.fillStyle='rgba(69,10,10,.78)';
    ctx.beginPath();ctx.roundRect(p.x-tw/2,p.y-16,tw,24,8);ctx.fill();
    ctx.fillStyle='#fecaca';ctx.fillText(label,p.x,p.y+1);
    ctx.fillStyle='rgba(255,255,255,.3)';ctx.fillRect(p.x-42,p.y+11,84,6);
    ctx.fillStyle='#ef4444';ctx.fillRect(p.x-42,p.y+11,84*clamp(e.hull/e.maxHull,0,1),6);
  });
  /* quest marker in world */
  var mp=project(qt.x,12,qt.z);
  if(mp&&mp.x>20&&mp.x<W-20&&mp.y>70&&mp.y<H-40){
    ctx.fillStyle='#facc15';ctx.font='900 26px Arial';
    ctx.fillText('◆',mp.x,mp.y);
    ctx.font='800 14px Arial';ctx.fillText(qd+'m',mp.x,mp.y+20);
  }
  ctx.textAlign='left';
  /* message */
  if(s.msgT>0&&s.msg){
    ctx.textAlign='center';ctx.font='900 25px Arial';
    var mw=Math.min(W-60,ctx.measureText(s.msg).width+48);
    ctx.fillStyle='rgba(12,26,43,.72)';
    ctx.beginPath();ctx.roundRect(W/2-mw/2,152,mw,50,16);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,185);ctx.textAlign='left';
  }
  if(s.over){
    ctx.fillStyle='rgba(12,26,43,.55)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='900 46px Arial';
    ctx.fillText(s.won?'🏆 TREASURE FLEET HOME!':'🌊 THE TIDES WIN',W/2,H/2-10);
    ctx.font='800 22px Arial';ctx.fillStyle='#fde68a';
    ctx.fillText(s.gold+' gold · '+s.chests+' chests · '+s.sunk+' BOT ships sunk',W/2,H/2+34);
    ctx.textAlign='left';
  }
}
hud('Pirate Tides — '+QUESTS[0]+'. W/S sails, A/D rudder, Space/F cannons, E dig.');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){var qt=questTarget();return{over:s.over,won:s.won,webgl:!!gl,
    quest:s.quest,questText:QUESTS[s.quest],hull:Math.round(player.hull),gold:s.gold,
    chests:s.chests,sunk:s.sunk,timer:Math.round(s.timer),inStorm:s.inStorm,
    playerX:Math.round(player.x*10)/10,playerZ:Math.round(player.z*10)/10,
    yaw:player.yaw,speed:Math.round(player.speed*10)/10,throttle:player.throttle,
    targetX:qt.x,targetZ:qt.z,
    targetDist:Math.round(dist(player.x,player.z,qt.x,qt.z)),
    enemiesAlive:enemies.filter(function(e){return e.alive&&e.sinking<=0}).length,
    dig:Math.round(s.dig*100)/100,reload:Math.round(s.reload*100)/100};}
};
}};
