/* Lumiblox 3D game pack mech-league v1.0.4 - original code/art (c) Jeffery.
   Mech League: original mech arena team deathmatch. Pick a weapon loadout
   (1-3), pilot your mech with energy + heat management and boost jumps,
   and lead your 4-mech team (you + 3 labelled BOTs) vs 4 enemy BOTs.
   First team to 10 eliminations wins. No third-party assets. */
window.__LB_PACK__={id:'mech-league',version:'1.0.4',start:function(api){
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
var GFXSUN=[-0.66,0.44,-0.42];
function dist2(ax,az,bx,bz){var dx=ax-bx,dz=az-bz;return dx*dx+dz*dz}

/* ---------- weapons / loadout ---------- */
var WEAPONS=[
 {name:'Pulse Cannon',desc:'Fast twin bolts. Balanced heat.',rate:0.17,dmg:9,speed:46,
  pellets:1,spread:0.012,heat:7,color:'#38bdf8',trim:'#0ea5e9'},
 {name:'Scatter Blaster',desc:'5-pellet burst. Brutal up close.',rate:0.62,dmg:6,speed:40,
  pellets:5,spread:0.085,heat:17,color:'#fb923c',trim:'#ea580c'},
 {name:'Lance Railgun',desc:'Slow piercing lance. Huge damage.',rate:1.05,dmg:36,speed:72,
  pellets:1,spread:0.002,heat:38,color:'#e879f9',trim:'#a21caf'}
];

/* ---------- arena ---------- */
var ARENA={x:30,z:22};
var OBSTACLES=[]; /* x,z centre, w,d size, h height, colour */
function obst(x,z,w,d,h,c){OBSTACLES.push({x:x,z:z,w:w,d:d,h:h,c:c})}
obst(0,0,7,7,4.6,'#334155');                 /* central tower base */
obst(-13,-9,6,3,2.2,'#475569');obst(13,9,6,3,2.2,'#475569');
obst(13,-9,6,3,2.2,'#475569');obst(-13,9,6,3,2.2,'#475569');
obst(-21,0,3,9,3.2,'#3b4a63');obst(21,0,3,9,3.2,'#3b4a63');
obst(0,-14,9,2.6,1.6,'#52627d');obst(0,14,9,2.6,1.6,'#52627d');
obst(-7,-16,3,3,2.8,'#475569');obst(7,16,3,3,2.8,'#475569');
obst(7,-16,3,3,2.8,'#475569');obst(-7,16,3,3,2.8,'#475569');
function groundAt(x,z,curY){
  var best=0;
  for(var i=0;i<OBSTACLES.length;i++){var o=OBSTACLES[i];
    if(Math.abs(x-o.x)<=o.w/2&&Math.abs(z-o.z)<=o.d/2&&o.h<=curY+0.7&&o.h>best)best=o.h;}
  return best;
}
function collideObstacles(m){
  for(var i=0;i<OBSTACLES.length;i++){var o=OBSTACLES[i];
    if(m.y>=o.h-0.25)continue;
    var dx=m.x-o.x,dz=m.z-o.z,hw=o.w/2+0.85,hd=o.d/2+0.85;
    if(Math.abs(dx)<hw&&Math.abs(dz)<hd){
      var px=hw-Math.abs(dx),pz=hd-Math.abs(dz);
      if(px<pz)m.x=o.x+(dx>=0?hw:-hw);else m.z=o.z+(dz>=0?hd:-hd);
    }}
}

/* ---------- mechs ---------- */
var BOT_NAMES=['Vex','Bolt','Rivet','Gasket','Piston','Torque','Servo'];
var s={t:0,phase:'loadout',count:5,over:false,won:false,awarded:false,
  msg:'',msgT:0,timer:0,camYaw:Math.PI,shake:0,score:[0,0],feed:''};
var mechs=[],player=null,shots=[];
function spawnPos(team,slot){
  return {x:(slot-1.5)*6,z:team===0?18:-18,yaw:team===0?Math.PI:0};
}
function makeMech(i,team,slot,isPlayer){
  var sp=spawnPos(team,slot);
  return {i:i,team:team,slot:slot,player:!!isPlayer,
    name:isPlayer?'YOU':'BOT '+(BOT_NAMES[i-1]||('Unit '+i)),
    x:sp.x,z:sp.z,y:0,vy:0,vx:0,vz:0,yaw:sp.yaw,face:sp.yaw,
    hull:180,energy:100,heat:0,overheated:false,coolT:0,
    weapon:isPlayer?0:(i%3),fireT:0,alive:true,respawnT:0,invuln:0,
    kills:0,deaths:0,walk:Math.random()*6.28,boosting:false,grounded:true,
    skill:0.75+((i*41)%25)/100,strafeDir:(i%2?1:-1),strafeT:1+Math.random()*2,
    jumpT:2+Math.random()*4,flash:0};
}
function resetMatch(){
  mechs=[];shots=[];s.score=[0,0];s.timer=0;
  mechs.push(makeMech(0,0,0,true));
  for(var i=1;i<4;i++)mechs.push(makeMech(i,0,i,false));
  for(var j=0;j<4;j++)mechs.push(makeMech(4+j,1,j,false));
  player=mechs[0];
}
function say(m){s.msg=m;s.msgT=3;hud(m)}
function respawn(m){
  var sp=spawnPos(m.team,m.slot);
  m.x=sp.x;m.z=sp.z;m.y=0;m.vx=m.vz=m.vy=0;m.yaw=sp.yaw;m.face=sp.yaw;
  m.hull=180;m.energy=100;m.heat=0;m.overheated=false;m.alive=true;m.invuln=1.6;
  if(m.player)s.camYaw=Math.PI;
}
function endMatch(won,msg){
  if(s.over)return;s.over=true;s.won=won;say(msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(400,'Mech League victory! +400 Coins');
        else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}
function eliminate(victim,killer){
  if(!victim.alive)return;
  victim.alive=false;victim.deaths++;victim.respawnT=3;victim.hull=0;
  if(killer)killer.kills++;
  s.score[1-victim.team]++;
  s.feed=(killer?killer.name:'???')+' ▸ '+victim.name+
    '   ·   BLUE '+s.score[0]+' — '+s.score[1]+' RED';
  say(s.feed);
  if(victim.player)s.shake=0.7;
  if(s.score[0]>=10)return endMatch(true,'🏆 BLUE WINS 10–'+s.score[1]+'! Mech League champions!');
  if(s.score[1]>=10)return endMatch(false,'RED wins 10–'+s.score[0]+'. Your team was outgunned.');
}
function fire(m,aimYaw,aimPitch){
  var wp=WEAPONS[m.weapon];
  if(m.fireT>0||m.overheated||!m.alive)return;
  m.fireT=wp.rate;m.heat+=wp.heat;m.coolT=0.55;
  if(m.heat>=100){m.heat=100;m.overheated=true;
    if(m.player)say('⚠ OVERHEATED — venting!');}
  var fx=Math.sin(aimYaw),fz=Math.cos(aimYaw);
  for(var p=0;p<wp.pellets;p++){
    var a=aimYaw+(Math.random()*2-1)*wp.spread*(wp.pellets>1?1:0.4);
    var pitch=(aimPitch||0)+(Math.random()*2-1)*wp.spread*0.6;
    shots.push({x:m.x+Math.sin(a)*1.3,y:m.y+2.1,z:m.z+Math.cos(a)*1.3,
      vx:Math.sin(a)*Math.cos(pitch)*wp.speed,vy:Math.sin(pitch)*wp.speed,
      vz:Math.cos(a)*Math.cos(pitch)*wp.speed,
      team:m.team,owner:m,dmg:wp.dmg,life:1.6,color:wp.color,weapon:m.weapon});
  }
  if(m.player)s.shake=Math.max(s.shake,m.weapon===2?0.22:0.06);
}

/* ---------- simulation ---------- */
function stepMech(m,dt){
  if(!m.alive){
    m.respawnT-=dt;
    if(m.player){ /* loadout change while respawning */
      if(keys['1'])player.weapon=0;if(keys['2'])player.weapon=1;if(keys['3'])player.weapon=2;
    }
    if(m.respawnT<=0)respawn(m);
    return;
  }
  if(m.fireT>0)m.fireT-=dt;
  if(m.invuln>0)m.invuln-=dt;
  if(m.flash>0)m.flash-=dt;
  if(m.coolT>0)m.coolT-=dt;
  else m.heat=Math.max(0,m.heat-(m.overheated?34:27)*dt);
  if(m.overheated&&m.heat<35)m.overheated=false;
  m.energy=clamp(m.energy+15*dt,0,100);
  m.boosting=false;
  var mx=0,mz=0,want=0,speedMul=1;

  if(m.player){
    if(keys.q)s.camYaw+=dt*2.1;
    if(keys.e)s.camYaw-=dt*2.1;
    var f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
    var r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    var sy=Math.sin(s.camYaw),cy=Math.cos(s.camYaw);
    mx=sy*f-cy*r;mz=cy*f+sy*r;
    var ml=Math.hypot(mx,mz);
    if(ml>0){mx/=ml;mz/=ml;want=1;}
    m.face=s.camYaw;m.yaw=s.camYaw;
    if((keys.shift)&&want&&m.energy>2){speedMul=1.75;m.energy-=24*dt;m.boosting=true;}
    if(keys[' ']||keys.space){
      if(m.grounded&&m.energy>=16){m.vy=9.2;m.grounded=false;m.energy-=16;m.boosting=true;}
      else if(!m.grounded&&m.energy>2){m.vy=Math.min(m.vy+34*dt,5.5);m.energy-=30*dt;m.boosting=true;}
    }
    if(mouse.down||keys.f)fire(m,s.camYaw,0.01);
  }else{
    /* BOT: hunt nearest living enemy, orbit-strafe at weapon range */
    var target=null,bestD=1e9;
    for(var i=0;i<mechs.length;i++){var o=mechs[i];
      if(o.team!==m.team&&o.alive){var d=dist2(m.x,m.z,o.x,o.z);
        if(d<bestD){bestD=d;target=o;}}}
    if(target){
      var dx=target.x-m.x,dz=target.z-m.z,dist=Math.hypot(dx,dz)||1;
      var wantRange=m.weapon===1?7.5:m.weapon===2?19:13.5;
      m.strafeT-=dt;
      if(m.strafeT<=0){m.strafeDir*=-1;m.strafeT=1.2+Math.random()*2.2;}
      var radial=dist>wantRange+2?1:dist<wantRange-2.5?-0.8:0;
      mx=dx/dist*radial+(-dz/dist)*m.strafeDir*0.85;
      mz=dz/dist*radial+(dx/dist)*m.strafeDir*0.85;
      var ml2=Math.hypot(mx,mz)||1;mx/=ml2;mz/=ml2;want=1;
      m.face=Math.atan2(dx,dz);m.yaw=m.face;
      /* lead the target a little, with skill-based error */
      var lead=dist/WEAPONS[m.weapon].speed*0.75*m.skill;
      var tx=target.x+target.vx*lead,tz=target.z+target.vz*lead;
      var aimYaw=Math.atan2(tx-m.x,tz-m.z)+(Math.random()*2-1)*(1.15-m.skill)*0.09;
      var aimPitch=Math.atan2((target.y+1.8)-(m.y+2.1),dist);
      if(dist<30&&Math.random()<0.92)fire(m,aimYaw,aimPitch);
      m.jumpT-=dt;
      if(m.grounded&&m.jumpT<=0){m.jumpT=3+Math.random()*5;
        if(m.energy>=16&&Math.random()<0.7){m.vy=8.8;m.grounded=false;m.energy-=16;m.boosting=true;}}
      if(!m.grounded&&m.energy>20&&Math.random()<dt*2){m.vy=Math.min(m.vy+30*dt,5);m.energy-=26*dt;m.boosting=true;}
      if(dist>wantRange+7&&m.energy>30){speedMul=1.55;m.energy-=20*dt;m.boosting=true;}
    }
  }

  var maxSp=8.6*speedMul,accel=m.grounded?30:13;
  m.vx+=mx*accel*dt*want;m.vz+=mz*accel*dt*want;
  if(!want){var damp=Math.pow(m.grounded?0.0009:0.3,dt);m.vx*=damp;m.vz*=damp;}
  var sp=Math.hypot(m.vx,m.vz);
  if(sp>maxSp){m.vx*=maxSp/sp;m.vz*=maxSp/sp;}
  /* separation so mechs don't stack */
  for(var si=0;si<mechs.length;si++){var sm=mechs[si];
    if(sm!==m&&sm.alive&&Math.abs(sm.y-m.y)<2.4){
      var sd2=dist2(m.x,m.z,sm.x,sm.z);
      if(sd2<3.6&&sd2>0.001){var sd=Math.sqrt(sd2);
        m.x+=(m.x-sm.x)/sd*(1.9-sd)*0.5;m.z+=(m.z-sm.z)/sd*(1.9-sd)*0.5;}}}
  m.vy-=23*dt;
  m.x=clamp(m.x+m.vx*dt,-ARENA.x,ARENA.x);
  m.z=clamp(m.z+m.vz*dt,-ARENA.z,ARENA.z);
  m.y+=m.vy*dt;
  collideObstacles(m);
  var ground=groundAt(m.x,m.z,m.y);
  if(m.y<=ground&&m.vy<=0){m.y=ground;m.vy=0;m.grounded=true;}
  else if(m.y>ground+0.05)m.grounded=false;
  if(want&&m.grounded)m.walk+=dt*sp*1.35;
}
function stepShots(dt){
  for(var i=shots.length-1;i>=0;i--){var sh=shots[i];
    sh.life-=dt;sh.x+=sh.vx*dt;sh.y+=sh.vy*dt;sh.z+=sh.vz*dt;
    var dead=sh.life<=0||sh.y<0||Math.abs(sh.x)>ARENA.x+2||Math.abs(sh.z)>ARENA.z+2;
    if(!dead)for(var oi=0;oi<OBSTACLES.length;oi++){var o=OBSTACLES[oi];
      if(Math.abs(sh.x-o.x)<=o.w/2&&Math.abs(sh.z-o.z)<=o.d/2&&sh.y<o.h){dead=true;break;}}
    if(!dead)for(var mi=0;mi<mechs.length;mi++){var m=mechs[mi];
      if(m.alive&&m.team!==sh.team&&m.invuln<=0&&
         dist2(sh.x,sh.z,m.x,m.z)<1.45&&sh.y>m.y+0.2&&sh.y<m.y+3.3){
        m.hull-=sh.dmg;m.flash=0.12;dead=true;
        if(m.player)s.shake=Math.max(s.shake,0.3);
        if(m.hull<=0)eliminate(m,sh.owner);
        break;}}
    if(dead)shots.splice(i,1);
  }
}
function step(dt){
  if(s.over)return;
  s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;
  if(s.phase==='loadout'){
    if(keys['1'])player.weapon=0;
    if(keys['2'])player.weapon=1;
    if(keys['3'])player.weapon=2;
    s.count-=dt;
    if(s.count<=0||keys[' ']||keys.space||keys.enter||mouse.down){
      s.phase='fight';say('FIGHT! First team to 10 eliminations wins!');
    }
    return;
  }
  s.timer+=dt;
  if(s.timer>240){
    if(s.score[0]>s.score[1])return endMatch(true,'🏆 Time! BLUE wins '+s.score[0]+'–'+s.score[1]+'!');
    return endMatch(false,'Time! '+(s.score[0]===s.score[1]?'Draw':'RED wins '+s.score[1]+'–'+s.score[0])+'.');
  }
  for(var i=0;i<mechs.length;i++)stepMech(mechs[i],dt);
  stepShots(dt);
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
var TEAM_COL=['#2563eb','#dc2626'],TEAM_GLOW=['#38bdf8','#f87171'];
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
function mechMesh(m){
  var team=hex(TEAM_COL[m.team]),glow=hex(TEAM_GLOW[m.team]);
  var armor=m.flash>0?[1,1,1]:hex('#8296b3'),dark=hex('#1e293b');
  var trim=hex(WEAPONS[m.weapon].trim);
  var fx=Math.sin(m.face),fz=Math.cos(m.face),ex=-fz,ez=fx;
  var P57=an57(m,m.x,m.y,m.z,{face:m.face,grounded:m.grounded,vy:m.vy,
    sprint:m.boosting,dodge:m.boosting&&!m.grounded,
    shoot:m.fireT>0.05,reload:m.overheated});
  var J=rig57(m.x,m.y,m.z,m.face,P57,1.42);
  var by=m.y+P57.bob*1.42-(1-P57.squash)*0.5;
  /* two-segment mech legs, planted feet, knee plates, land squash */
  [J.L,J.R].forEach(function(S){
    limb57(S.hip[0],S.hip[1],S.hip[2],S.knee[0],S.knee[1],S.knee[2],0.55,armor,m.face);
    limb57(S.knee[0],S.knee[1],S.knee[2],S.foot[0],S.foot[1]+0.15,S.foot[2],0.46,armor,m.face);
    box(S.knee[0]+fx*0.18,S.knee[1]-0.15,S.knee[2]+fz*0.18,0.6,0.35,0.7,team,m.face);
    box(S.foot[0]+fx*0.15,S.foot[1],S.foot[2]+fz*0.15,0.62,0.3,1.05,dark,m.face);
  });
  /* torso, cockpit, visor */
  box(m.x,by+1.35,m.z,1.7,1.25,1.05,armor,m.face);
  box(m.x+fx*0.45,by+1.75,m.z+fz*0.45,1.15,0.85,0.45,team,m.face);
  sphere(J.head[0]+fx*0.35,by+2.28-P57.headPitch*0.2,J.head[2]+fz*0.35,0.42,dark,0.85);
  box(J.head[0]+Math.sin(J.headYaw)*0.68,by+2.32-P57.headPitch*0.25,
    J.head[2]+Math.cos(J.headYaw)*0.68,0.62,0.18,0.16,glow,J.headYaw); /* visor */
  box(m.x-fx*0.62,by+1.5,m.z-fz*0.62,1.15,1.35,0.5,dark,m.face);     /* backpack */
  /* thrusters + boost flames */
  [-1,1].forEach(function(side){
    var tx=m.x-fx*0.72+ex*0.38*side,tz=m.z-fz*0.72+ez*0.38*side;
    cone(tx,by+1.15,tz,0.3,-0.55,hex('#94a3b8'));
    if(m.boosting)cone(tx,by+0.15,tz,0.34,-1.15-Math.random()*0.5,hex('#f59e0b'));
  });
  /* shoulder pads */
  [-1,1].forEach(function(side){
    box(m.x+ex*1.12*side,by+2.25,m.z+ez*1.12*side,0.85,0.62,0.95,team,m.face);
    box(m.x+ex*1.12*side,by+2.82,m.z+ez*1.12*side,0.7,0.16,0.8,trim,m.face);
  });
  /* left arm + fist: counter-swing / balance in air */
  limb57(J.L.sh[0],J.L.sh[1],J.L.sh[2],J.L.elb[0],J.L.elb[1],J.L.elb[2],0.48,armor,m.face);
  limb57(J.L.elb[0],J.L.elb[1],J.L.elb[2],J.L.hand[0],J.L.hand[1],J.L.hand[2],0.42,armor,m.face);
  box(J.L.hand[0],J.L.hand[1]-0.25,J.L.hand[2],0.55,0.5,0.6,dark,m.face);
  /* right arm weapon — shape depends on loadout, recoil on fire */
  limb57(J.R.sh[0],J.R.sh[1],J.R.sh[2],J.R.elb[0],J.R.elb[1],J.R.elb[2],0.48,armor,m.face);
  limb57(J.R.elb[0],J.R.elb[1],J.R.elb[2],J.R.hand[0],J.R.hand[1],J.R.hand[2],0.42,armor,m.face);
  var wx=J.R.hand[0]+fx*(0.35-P57.rec*0.25),wz=J.R.hand[2]+fz*(0.35-P57.rec*0.25);
  if(m.weapon===0){ /* Pulse Cannon: twin barrels */
    box(wx,J.R.hand[1]+0.35,wz,0.55,0.5,1.1,trim,m.face);
    [-0.16,0.16].forEach(function(off){
      box(wx+ex*off+fx*0.85,J.R.hand[1]+0.42,wz+ez*off+fz*0.85,0.17,0.17,1.15,dark,m.face);
      sphere(wx+ex*off+fx*1.45,J.R.hand[1]+0.5,wz+ez*off+fz*1.45,0.13,hex('#7dd3fc'),1);
    });
  }else if(m.weapon===1){ /* Scatter Blaster: wide triple muzzle */
    box(wx,J.R.hand[1]+0.3,wz,0.95,0.62,0.95,trim,m.face);
    [-0.3,0,0.3].forEach(function(off){
      box(wx+ex*off+fx*0.72,J.R.hand[1]+0.4,wz+ez*off+fz*0.72,0.24,0.24,0.75,dark,m.face);
      sphere(wx+ex*off+fx*1.12,J.R.hand[1]+0.52,wz+ez*off+fz*1.12,0.15,hex('#fdba74'),1);
    });
  }else{ /* Lance Railgun: long lance + coils */
    box(wx,J.R.hand[1]+0.4,wz,0.4,0.42,2.3,trim,m.face);
    for(var ci=0;ci<3;ci++)
      box(wx+fx*(0.3+ci*0.55),J.R.hand[1]+0.3,wz+fz*(0.3+ci*0.55),0.62,0.62,0.18,dark,m.face);
    cone(wx+fx*1.9,J.R.hand[1]+0.45,wz+fz*1.9,0.16,0.7,hex('#f0abfc'));
    sphere(wx+fx*1.55,J.R.hand[1]+0.6,wz+fz*1.55,0.16,hex('#f0abfc'),1);
  }
  /* polish: chest core + shoulder light strips */
  sphere(m.x+fx*0.78,by+1.95,m.z+fz*0.78,0.24,glow,1);
  [-1,1].forEach(function(side){
    box(m.x+ex*1.12*side+fx*0.5,by+2.45,m.z+ez*1.12*side+fz*0.5,0.6,0.14,0.14,glow,m.face);});
  /* antenna + team beacon */
  box(m.x-ex*0.5,by+2.6,m.z-ez*0.5,0.08,0.85,0.08,dark,m.face);
  sphere(m.x-ex*0.5,by+3.5,m.z-ez*0.5,0.14,glow,1);
  if(m.invuln>0)sphere(m.x,by+1.7,m.z,1.65,shade(glow,0.45),1.15);
  if(m.player)cone(m.x,by+4.15+Math.sin(s.t*5)*0.14,m.z,0.36,-0.6,hex('#facc15'));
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
 gfxSky(0,0,260,[0.07,0.14,0.34]);
 gfxClouds(0,0,48,150,[0.5,0.58,0.76],0.66);
 mechs.forEach(function(m){if(m.alive)
  gfxBlob(m.x,0.05,m.z,1.5+(m.y||0)*0.35,0.36/(1+(m.y||0)*0.3));});
 [[-28,-20],[28,-20],[-28,20],[28,20]].forEach(function(p){
  gfxDisc(p[0],0.04,p[1],6.5,[1,0.85,0.55],0.13,2);});
 gfxDisc(0,10.9,0,2.4,[0.4,0.9,1],0.20,2);
 gfxParticles(0,0.4,0,29,7,85,[1,0.76,0.42],0.07,0.7);
 var dn=GFX.quality==='low'?10:26;
 for(var i=0;i<dn;i++){var a=i/dn*6.283;
  gfxPuff(Math.sin(a)*27.5,0.35,Math.cos(a)*19.5,0.16,i%2?[0.35,0.85,1]:[1,0.55,0.45],0.95);}}

function gfxUniforms(){if(!gl)return;gl.useProgram(prog);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 var sway=Math.sin(s.t*0.021)*0.06;
 var sd=[GFXSUN[0]+sway,GFXSUN[1],GFXSUN[2]+Math.cos(s.t*0.017)*0.05];
 var sl=Math.hypot(sd[0],sd[1],sd[2])||1;
 gl.uniform3f(loc.uSun,sd[0]/sl,sd[1]/sl,sd[2]/sl);
 var cp=[player.x-Math.sin(s.camYaw)*11.5,(player.y||0)+8.8,player.z-Math.cos(s.camYaw)*11.5];gl.uniform3f(loc.uCam,cp[0],cp[1],cp[2]);
 gl.uniform1f(loc.uTime,s.t);gl.uniform1f(loc.uPost,GFX.post?1:0);
 
 gl.uniform3f(loc.uFogCol,0.13,0.20,0.38);gl.uniform1f(loc.uFogDen,0.0072);
 gl.uniform3f(loc.uSunCol,1.12,0.72,0.48);gl.uniform3f(loc.uAmb,0.34,0.42,0.62);}
function buildScene(){
  verts=[];
  /* arena floor plates */
  for(var gx=-6;gx<6;gx++)for(var gz=-5;gz<5;gz++)
    box(gx*5.4+2.7,-0.55,gz*5.4+2.7,5.25,0.55,5.25,
        hex((gx+gz)%2?'#27334d':'#303f5e'),0);
  /* glowing team bases */
  box(0,0.02,18,22,0.1,6,shade(hex('#2563eb'),0.5),0);
  box(0,0.02,-18,22,0.1,6,shade(hex('#dc2626'),0.5),0);
  box(0,0.03,0,3.4,0.08,3.4,hex('#facc15'),Math.PI/4);
  /* perimeter walls + glow strip */
  var wall=hex('#2b3a55');
  box(0,0,ARENA.z+1.6,(ARENA.x+2)*2,5.5,1.6,wall,0);
  box(0,0,-ARENA.z-1.6,(ARENA.x+2)*2,5.5,1.6,wall,0);
  box(ARENA.x+1.6,0,0,1.6,5.5,(ARENA.z+2)*2,wall,0);
  box(-ARENA.x-1.6,0,0,1.6,5.5,(ARENA.z+2)*2,wall,0);
  box(0,5.2,ARENA.z+1.6,(ARENA.x+2)*2,0.35,1.7,hex('#38bdf8'),0);
  box(0,5.2,-ARENA.z-1.6,(ARENA.x+2)*2,0.35,1.7,hex('#f87171'),0);
  /* obstacles with hazard caps */
  OBSTACLES.forEach(function(o){
    box(o.x,0,o.z,o.w,o.h,o.d,hex(o.c),0);
    box(o.x,o.h,o.z,o.w+0.25,0.14,o.d+0.25,hex('#d97706'),0);
  });
  /* central tower + beacon */
  box(0,4.6,0,3.2,5.5,3.2,hex('#334155'),0);
  sphere(0,10.9+Math.sin(s.t*2.6)*0.25,0,0.85,hex('#facc15'),1);
  cone(0,10.1,0,1.5,1.1,hex('#475569'));
  /* floodlights */
  [[-28,-20],[28,-20],[-28,20],[28,20]].forEach(function(p){
    box(p[0],0,p[1],0.55,11,0.55,hex('#334155'),0);
    sphere(p[0],11.4,p[1],0.95,hex('#fef9c3'),0.8);
  });
  /* city skyline outside the walls */
  for(var i=0;i<22;i++){
    var ang=i/22*Math.PI*2,bx=Math.sin(ang)*(58+(i*13)%26),bz=Math.cos(ang)*(52+(i*17)%22);
    var bh=12+(i*29)%26;
    box(bx,-1,bz,9+(i%4)*2.5,bh,9,hex(['#16213a','#1b2a47','#131e33'][i%3]),ang);
    sphere(bx,bh+0.4,bz,0.5,hex(i%2?'#f87171':'#7dd3fc'),1);
  }
  box(0,-2.2,0,340,1,340,hex('#0b1220'),0);
  /* polish: rotating centre ring, lane glow strips, skyline windows, sparks */
  for(var cr=0;cr<16;cr++){var ca=cr/16*6.283+s.t*0.5;
    box(Math.sin(ca)*6.4,0.09,Math.cos(ca)*6.4,1.5,0.1,0.4,
        hex(cr%2?'#38bdf8':'#f87171'),-ca);}
  box(-10.8,0.06,0,0.3,0.08,40,hex('#38bdf8'),0);box(10.8,0.06,0,0.3,0.08,40,hex('#f87171'),0);
  box(0,0.06,-10.8,56,0.08,0.3,hex('#facc15'),0);box(0,0.06,10.8,56,0.08,0.3,hex('#facc15'),0);
  for(var wn=0;wn<44;wn++){var wa=wn*2.399,wr=56+(wn*13)%26;
    sphere(Math.sin(wa)*wr,5+(wn*7)%22,Math.cos(wa)*wr*0.92,0.17,
      hex(wn%3?'#fde68a':'#7dd3fc'),1);}
  for(var sp2=0;sp2<20;sp2++){var sa3=sp2*2.399,sr3=8+(sp2*11)%24;
    sphere(Math.sin(sa3)*sr3,2.5+((sp2*13)%40)/10+Math.sin(s.t*1.4+sp2)*0.4,
      Math.cos(sa3)*sr3*0.8,0.07,hex('#bae6fd'),1);}
  mechs.forEach(function(m){if(m.alive)mechMesh(m)});
  /* projectiles */
  shots.forEach(function(sh){
    sphere(sh.x,sh.y,sh.z,sh.weapon===2?0.3:0.2,hex(sh.color),1);
    sphere(sh.x-sh.vx*0.03,sh.y-sh.vy*0.03,sh.z-sh.vz*0.03,0.13,shade(hex(sh.color),0.6),1);
  });
}
function matMVP(){
  var px=player.alive?player.x:0,pz=player.alive?player.z:18,py=player.alive?player.y:0;
  var camX=clamp(px-Math.sin(s.camYaw)*11.5,-32,32),
      camZ=clamp(pz-Math.cos(s.camYaw)*11.5,-24,24),
      camY=py+8.8+(s.shake>0?Math.sin(s.t*70)*s.shake*0.6:0);
  var tx=px+Math.sin(s.camYaw)*8,ty=py+2.0,tz=pz+Math.cos(s.camYaw)*8;
  var zx=camX-tx,zy=camY-ty,zz=camZ-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  var f=1/Math.tan(0.62),asp=960/600,near=0.1,far=360;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camX+xy*camY+xz*camZ),-(yx*camX+yy*camY+yz*camZ),-(zx*camX+zy*camY+zz*camZ),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++){
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];}
  return M;
}
var lastMVP=null;
function project(x,y,z){
  var M=lastMVP||matMVP();
  var cx=M[0]*x+M[4]*y+M[8]*z+M[12],cy=M[1]*x+M[5]*y+M[9]*z+M[13],
      cw=M[3]*x+M[7]*y+M[11]*z+M[15];
  if(cw<=0.1)return null;
  return {x:(cx/cw*0.5+0.5)*W,y:(0.5-cy/cw*0.5)*H};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();gfxApplySize();
  buildScene();gfxExtras();
  gl.viewport(0,0,glCv.width,glCv.height);
  gl.clearColor(0.11,0.17,0.32,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc.p);gl.enableVertexAttribArray(loc.c);
  gl.enableVertexAttribArray(loc.n);gl.enableVertexAttribArray(loc.mat);
  gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,52,0);
  gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,52,12);
  gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,52,24);
  gl.vertexAttribPointer(loc.mat,4,gl.FLOAT,false,52,36);
  lastMVP=matMVP();
  gl.uniformMatrix4fv(loc.m,false,lastMVP);
  gfxUniforms();gl.drawArrays(gl.TRIANGLES,0,verts.length/13);
  gl.deleteBuffer(buf);
  return true;
}

/* ---------- HUD overlay ---------- */
function rr(x,y,w,h,r){ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
function bar(x,y,w,h,frac,color,label){
  ctx.fillStyle='rgba(15,23,42,.78)';rr(x-4,y-4,w+8,h+24,9);
  ctx.fillStyle='#1e293b';ctx.fillRect(x,y,w,h);
  ctx.fillStyle=color;ctx.fillRect(x,y,w*clamp(frac,0,1),h);
  ctx.fillStyle='#fff';ctx.font='800 13px Arial';ctx.textAlign='left';
  ctx.fillText(label,x,y+h+16);
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(56,189,248,0.13)');tg.addColorStop(1,'rgba(56,189,248,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(6,12,30,0)');bg.addColorStop(1,'rgba(6,12,30,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(56,189,248,0.20)');sg.addColorStop(1,'rgba(56,189,248,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(6,12,30,0)');vg.addColorStop(0.72,'rgba(6,12,30,0.133)');
    vg.addColorStop(1,'rgba(6,12,30,0.380)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<42;i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=H-(((i*89+s.t*(9+(i%4)*4))%(H+30)));
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(125,211,252,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(56,189,248,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(56,189,248,0.85)';ctx.lineWidth=3;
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
  if(!gl){ctx.fillStyle='#0f1c33';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#e2e8f0';ctx.font='900 30px Arial';ctx.textAlign='center';
    ctx.fillText('Mech League needs WebGL for its 3D arena.',W/2,H/2);}
  polishQ();
  /* scoreboard */
  ctx.fillStyle='rgba(15,23,42,.78)';rr(W/2-215,12,430,64,16);
  ctx.textAlign='center';ctx.font='900 30px Arial';
  ctx.fillStyle='#60a5fa';ctx.fillText('BLUE '+s.score[0],W/2-108,54);
  ctx.fillStyle='#f87171';ctx.fillText(s.score[1]+' RED',W/2+108,54);
  ctx.fillStyle='#e2e8f0';ctx.font='800 15px Arial';
  ctx.fillText('FIRST TO 10',W/2,34);
  ctx.font='800 16px Arial';ctx.fillStyle='#facc15';
  ctx.fillText(Math.max(0,240-s.timer).toFixed(0)+'s',W/2,62);
  ctx.textAlign='left';
  /* hull / energy / heat */
  bar(20,H-118,250,17,player.hull/180,player.hull>30?'#22c55e':'#ef4444',
      'HULL '+Math.max(0,Math.ceil(player.hull))+'/180');
  bar(20,H-78,250,13,player.energy/100,'#38bdf8',
      'ENERGY '+Math.floor(player.energy)+'  (Shift boost · Space boost-jump)');
  bar(20,H-44,250,13,player.heat/100,player.overheated?'#ef4444':'#f59e0b',
      player.overheated?'HEAT — OVERHEATED!':'HEAT '+Math.floor(player.heat));
  /* weapon card */
  ctx.fillStyle='rgba(15,23,42,.78)';rr(W-286,H-118,266,98,14);
  ctx.fillStyle=WEAPONS[player.weapon].color;ctx.font='900 21px Arial';
  ctx.fillText((player.weapon+1)+' · '+WEAPONS[player.weapon].name,W-268,H-84);
  ctx.fillStyle='#cbd5e1';ctx.font='700 14px Arial';
  ctx.fillText(WEAPONS[player.weapon].desc,W-268,H-60);
  ctx.fillText('Kills '+player.kills+' · Deaths '+player.deaths,W-268,H-38);
  ctx.fillStyle='rgba(15,23,42,.72)';rr(W/2-268,H-40,536,30,10);
  ctx.fillStyle='rgba(255,255,255,.95)';ctx.font='700 15px Arial';ctx.textAlign='center';
  ctx.fillText('WASD move · Q/E turn · Click/F fire · Shift boost · Space boost-jump',W/2,H-20);
  ctx.textAlign='left';
  /* crosshair */
  if(s.phase==='fight'&&player.alive){
    ctx.strokeStyle=player.overheated?'#ef4444':'#facc15';ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(W/2-13,H/2);ctx.lineTo(W/2-4,H/2);
    ctx.moveTo(W/2+4,H/2);ctx.lineTo(W/2+13,H/2);
    ctx.moveTo(W/2,H/2-13);ctx.lineTo(W/2,H/2-4);
    ctx.moveTo(W/2,H/2+4);ctx.lineTo(W/2,H/2+13);ctx.stroke();
  }
  /* BOT labels + hull pips (projected) */
  ctx.font='800 13px Arial';ctx.textAlign='center';
  mechs.forEach(function(m){
    if(m.player||!m.alive)return;
    var p=project(m.x,m.y+4.1,m.z);if(!p||p.x<0||p.x>W||p.y<0||p.y>H)return;
    ctx.fillStyle='rgba(15,23,42,.65)';
    var tw=ctx.measureText(m.name).width+14;rr(p.x-tw/2,p.y-16,tw,20,7);
    ctx.fillStyle=m.team===0?'#93c5fd':'#fca5a5';
    ctx.fillText(m.name,p.x,p.y-2);
    ctx.fillStyle='#1e293b';ctx.fillRect(p.x-24,p.y+6,48,5);
    ctx.fillStyle=m.team===0?'#38bdf8':'#ef4444';
    ctx.fillRect(p.x-24,p.y+6,48*clamp(m.hull/180,0,1),5);
  });
  ctx.textAlign='left';
  if(s.phase==='loadout'){
    ctx.fillStyle='rgba(8,15,30,.72)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='900 46px Arial';
    ctx.fillText('🤖 MECH LEAGUE',W/2,120);
    ctx.font='800 20px Arial';ctx.fillStyle='#bae6fd';
    ctx.fillText('4v4 team deathmatch — you + 3 BOTs vs 4 BOTs · first to 10',W/2,154);
    ctx.fillText('Choose your weapon loadout (keys 1–3), then Space to fight',W/2,184);
    for(var i=0;i<3;i++){var wp=WEAPONS[i],cx=W/2+(i-1)*262;
      ctx.fillStyle=player.weapon===i?'rgba(30,64,120,.95)':'rgba(15,23,42,.9)';
      rr(cx-118,226,236,196,18);
      ctx.strokeStyle=wp.color;ctx.lineWidth=player.weapon===i?4:2;
      ctx.strokeRect(cx-118,226,236,196);
      ctx.fillStyle=wp.color;ctx.font='900 34px Arial';
      ctx.fillText(String(i+1),cx,272);
      ctx.font='900 22px Arial';ctx.fillText(wp.name,cx,310);
      ctx.fillStyle='#e2e8f0';ctx.font='700 15px Arial';
      ctx.fillText(wp.desc,cx,342);
      ctx.fillText('Damage '+(wp.pellets>1?wp.pellets+'×':'')+wp.dmg+
        ' · Heat '+wp.heat,cx,370);
      if(player.weapon===i){ctx.fillStyle='#facc15';ctx.font='900 17px Arial';
        ctx.fillText('✓ SELECTED',cx,404);}
    }
    ctx.fillStyle='#facc15';ctx.font='900 26px Arial';
    ctx.fillText('Fighting in '+Math.ceil(s.count)+'…',W/2,482);
    ctx.textAlign='left';
  }else if(!player.alive&&!s.over){
    ctx.textAlign='center';ctx.fillStyle='rgba(15,23,42,.7)';
    rr(W/2-260,H/2-86,520,150,22);
    ctx.fillStyle='#f87171';ctx.font='900 38px Arial';
    ctx.fillText('MECH DESTROYED',W/2,H/2-32);
    ctx.fillStyle='#fff';ctx.font='800 20px Arial';
    ctx.fillText('Respawning in '+Math.ceil(player.respawnT)+
      's · press 1–3 to change loadout',W/2,H/2+6);
    ctx.fillStyle=WEAPONS[player.weapon].color;
    ctx.fillText('Loadout: '+WEAPONS[player.weapon].name,W/2,H/2+40);
    ctx.textAlign='left';
  }else if(s.msgT>0&&s.msg){
    ctx.textAlign='center';ctx.font='900 24px Arial';
    var mw=ctx.measureText(s.msg).width+44;
    ctx.fillStyle='rgba(15,23,42,.68)';rr(W/2-mw/2,88,mw,46,14);
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,120);ctx.textAlign='left';
  }
}
resetMatch();
hud('Mech League — press 1, 2 or 3 to pick your weapon, Space to fight. First team to 10!');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){return{over:s.over,won:s.won,phase:s.phase,
    scoreBlue:s.score[0],scoreRed:s.score[1],timer:Math.round(s.timer),
    hull:Math.max(0,Math.round(player.hull)),energy:Math.round(player.energy),
    heat:Math.round(player.heat),overheated:player.overheated,
    weapon:WEAPONS[player.weapon].name,weaponIndex:player.weapon,
    kills:player.kills,deaths:player.deaths,playerAlive:player.alive,
    blueAlive:mechs.filter(function(m){return m.team===0&&m.alive}).length,
    redAlive:mechs.filter(function(m){return m.team===1&&m.alive}).length,
    bots:mechs.filter(function(m){return !m.player}).length,
    shots:shots.length,webgl:!!gl};}
};
}};
