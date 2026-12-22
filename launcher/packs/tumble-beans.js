/* Lumiblox 3D game pack tumble-beans v1.0.5 - original code/art (c) Jeffery.
   Graphics: PBR-ish sun/hemisphere lighting, soft shadows, sky/clouds,
   fog/haze, gloss/reflections, ACES-ish post; quality via api.graphics
   or localStorage 'lumibloxGraphics56' (default high). Visual only.
   Tumble Beans: original obstacle-race party game. Bean racers, spinning
   bars, swinging hammers, fans, slime, bounce pads, qualifying rounds
   and a crown final vs labelled BOTs. No third-party assets. */
window.__LB_PACK__={id:'tumble-beans',version:'1.0.5',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function lerp(a,b,t){return a+(b-a)*t}
function dist2(ax,az,bx,bz){var dx=ax-bx,dz=az-bz;return dx*dx+dz*dz}

/* ---------- course ---------- */
/* segments: x,z centre, w,d size, y top height, colour, kind */
var SEGS=[];
function seg(x,z,w,d,y,c,kind){SEGS.push({x:x,z:z,w:w,d:d,y:y,c:c,kind:kind||'floor'});return SEGS[SEGS.length-1]}
seg(0,6,26,18,0,'#38bdf8','start');
seg(0,-14,20,24,0,'#f472b6');
seg(0,-34,16,14,0.4,'#facc15');            /* spinner arena */
seg(0,-52,10,20,0.8,'#4ade80');            /* hammer bridge */
seg(-7,-72,12,16,1.2,'#a78bfa');seg(7,-72,12,16,1.2,'#a78bfa'); /* fan split */
seg(0,-90,20,18,1.6,'#34d399','slime');
seg(0,-108,8,14,2.0,'#fb923c');            /* narrow */
seg(0,-124,18,16,2.4,'#60a5fa');           /* bounce arena */
seg(0,-142,14,18,3.2,'#f472b6');           /* final climb */
seg(0,-158,16,14,4.2,'#facc15','finish');
var CHECKS=[8,-24,-44,-64,-82,-100,-116,-134,-150];
var SPINNERS=[{x:0,z:-34,r:7.5,h:1.1,speed:1.5,phase:0},{x:0,z:-124,r:6.5,h:1.1,speed:-1.9,phase:2}];
var HAMMERS=[{x:0,z:-48,len:7,speed:1.7,phase:0},{x:0,z:-58,len:7,speed:1.7,phase:Math.PI}];
var FANS=[{x:-7,z:-72,dir:1},{x:7,z:-72,dir:-1}];
var PADS=[{x:-4,z:-120},{x:4,z:-128},{x:0,z:-136}];
var CROWN={x:0,z:-158,y:6.2};
function groundAt(x,z){
  var best=-999;
  for(var i=0;i<SEGS.length;i++){var s=SEGS[i];
    if(Math.abs(x-s.x)<=s.w/2&&Math.abs(z-s.z)<=s.d/2&&s.y>best)best=s.y;}
  return best;
}
function checkpointFor(z){var c=CHECKS[0];for(var i=0;i<CHECKS.length;i++)if(z<=CHECKS[i]+2)c=CHECKS[i];return c}

/* ---------- racers ---------- */
var BEAN_COLORS=['#f472b6','#38bdf8','#4ade80','#facc15','#a78bfa','#fb923c','#f87171','#2dd4bf','#e879f9','#93c5fd','#fda4af','#bef264'];
function makeBean(i,isPlayer){
  return {i:i,player:!!isPlayer,name:isPlayer?'YOU':'BOT Bean '+(i),
    x:(i%8-3.5)*2.4,z:10+Math.floor(i/8)*2.6,y:0,vy:0,vx:0,vz:0,
    yaw:Math.PI,face:Math.PI,speed:isPlayer?10.4:8.1+((i*37)%10)*0.16,skill:0.72+((i*53)%28)/100,
    color:BEAN_COLORS[i%BEAN_COLORS.length],wob:Math.random()*6.28,
    stumble:0,finished:false,finishT:0,qualified:false,eliminated:false,
    check:8,dive:0,grab:0,grounded:true};
}
var s={t:0,round:1,phase:'count',count:3,over:false,won:false,awarded:false,
  msg:'',msgT:0,qualifyTop:12,qualified:0,timer:0,camYaw:Math.PI,shake:0};
var beans=[],player=null;
function resetRound(round){
  s.round=round;s.phase='count';s.count=3;s.timer=0;s.qualified=0;
  s.qualifyTop=round===1?12:round===2?6:1;
  var keep=beans.filter(function(b){return !b.eliminated});
  if(round===1||!keep.length){beans=[];for(var i=0;i<24;i++)beans.push(makeBean(i,i===0));}
  else beans=keep;
  beans.forEach(function(b,i){
    b.x=(i%8-3.5)*2.4;b.z=10+Math.floor(i/8)*2.6;b.y=0;b.vx=b.vz=b.vy=0;
    b.finished=false;b.qualified=false;b.stumble=0;b.check=8;b.dive=0;
    if(b.player)player=b;
  });
  if(!player)player=beans[0];
  say(round===3?'FINAL ROUND — grab the crown first!':
      'Round '+round+' — first '+s.qualifyTop+' to finish qualify!');
}
function say(m){s.msg=m;s.msgT=3.2;hud(m)}
function finishBean(b){
  if(b.finished)return;b.finished=true;b.finishT=s.timer;
  if(s.round<3){
    if(s.qualified<s.qualifyTop){b.qualified=true;s.qualified++;
      if(b.player)say('Qualified! '+s.qualified+'/'+s.qualifyTop);}
    else{b.eliminated=true;if(b.player)return endRun(false,'Eliminated — the qualifying spots filled first.');}
    if(s.qualified>=s.qualifyTop)endRound();
  }else{
    if(b.player)return endRun(true,'You grabbed the crown!');
    return endRun(false,b.name+' grabbed the crown first.');
  }
}
function endRound(){
  beans.forEach(function(b){if(!b.qualified)b.eliminated=true});
  if(player.eliminated)return endRun(false,'Eliminated in round '+s.round+'.');
  say('Round '+s.round+' done — you qualified!');
  resetRound(s.round+1);
}
function endRun(won,msg){
  if(s.over)return;s.over=true;s.won=won;say((won?'🏆 TUMBLE CHAMPION! ':'')+msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(500,'Tumble Beans champion! +500 Coins');
        else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}
function respawn(b){
  b.z=b.check;b.x=clamp(b.x,-6,6);b.y=groundAt(b.x,b.z);if(b.y<-100)b.y=0;
  b.vx=b.vz=b.vy=0;b.stumble=Math.max(b.stumble,0.5);
  if(b.player)s.shake=0.35;
}
function knock(b,dx,dz,power){
  if(b.stumble>0.25)return;
  b.vx+=dx*power;b.vz+=dz*power;b.vy=Math.max(b.vy,4.5);b.stumble=0.6;b.grounded=false;
  if(b.player){s.shake=0.45;say('Bonk! Watch the obstacles!');}
}

/* ---------- simulation ---------- */
function stepBean(b,dt){
  if(b.finished||b.eliminated)return;
  b.wob+=dt*(b.grounded?11:4);
  if(b.stumble>0)b.stumble-=dt;
  var mx=0,mz=0,want=0;
  if(b.player){
    var f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
    var r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    if(keys.q)s.camYaw+=dt*1.9; if(keys.e)s.camYaw-=dt*1.9;
    var sy=Math.sin(s.camYaw),cy=Math.cos(s.camYaw);
    mx=(sy*f-cy*r);mz=(cy*f+sy*r);
    var ml=Math.hypot(mx,mz);if(ml>0){mx/=ml;mz/=ml;want=1;b.face=Math.atan2(mx,mz);}
    if((keys[' ']||keys.space)&&b.grounded&&b.stumble<=0){b.vy=8.6;b.grounded=false;}
    if((keys.shift||keys.f)&&b.dive<=0&&b.stumble<=0){
      b.dive=0.55;b.vx+=Math.sin(b.face)*7;b.vz+=Math.cos(b.face)*7;
      if(b.grounded)b.vy=3.4;b.grounded=false;
    }
  }else{
    /* BOT: run the course, wobble, sometimes mistime obstacles */
    var targetZ=b.z-14,targetX=Math.sin(s.t*0.7+b.i*1.7)*4.5*b.skill;
    if(b.z<-64&&b.z>-82)targetX=(b.i%2?7:-7);
    var dx=targetX-b.x,dz=targetZ-b.z,dl=Math.hypot(dx,dz)||1;
    mx=dx/dl;mz=dz/dl;want=b.stumble>0?0.25:1;b.face=Math.atan2(mx,mz);
    var gAhead=groundAt(b.x+mx*2.2,b.z+mz*2.2);
    if(b.grounded&&gAhead<-100&&Math.random()<b.skill*0.9){b.vy=8.4;b.grounded=false;}
    if(b.grounded&&Math.random()<dt*0.25*b.skill)b.vy=7.8,b.grounded=false;
  }
  if(b.dive>0)b.dive-=dt;
  var ground=groundAt(b.x,b.z);
  var onSlime=ground>-100&&b.z<-82&&b.z>-99;
  var maxSp=b.speed*(s.round===3?1.05:1)*(onSlime?0.55:1)*(b.dive>0?1.35:1);
  var accel=b.grounded?26:9;
  b.vx+=mx*accel*dt*want;b.vz+=mz*accel*dt*want;
  var damp=b.grounded?Math.pow(0.0018,dt):Math.pow(0.35,dt);
  if(!want){b.vx*=damp;b.vz*=damp;}
  var sp=Math.hypot(b.vx,b.vz);
  if(sp>maxSp&&b.dive<=0){b.vx*=maxSp/sp;b.vz*=maxSp/sp;}
  /* fans */
  for(var fi=0;fi<FANS.length;fi++){var fan=FANS[fi];
    if(Math.abs(b.z-fan.z)<8&&Math.abs(b.x-fan.x)<6)b.vx+=fan.dir*13*dt;}
  b.vy-=24*dt;
  b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
  ground=groundAt(b.x,b.z);
  if(ground>-100&&b.y<=ground&&b.vy<=0){b.y=ground;b.vy=0;b.grounded=true;}
  else if(b.y>ground+0.05)b.grounded=false;
  if(b.y<-9)respawn(b);
  b.check=Math.min(b.check,checkpointFor(b.z));
  /* bounce pads */
  for(var pi=0;pi<PADS.length;pi++){var pad=PADS[pi];
    if(dist2(b.x,b.z,pad.x,pad.z)<2.6&&b.y<groundAt(pad.x,pad.z)+1.2){b.vy=13;b.grounded=false;b.vz-=4;}}
  /* spinners */
  for(var si=0;si<SPINNERS.length;si++){var spn=SPINNERS[si];
    var ang=s.t*spn.speed*(1+s.round*0.18)+spn.phase;
    var ex=spn.x+Math.cos(ang)*spn.r,ez=spn.z+Math.sin(ang)*spn.r;
    var ex2=spn.x-Math.cos(ang)*spn.r,ez2=spn.z-Math.sin(ang)*spn.r;
    var gy=groundAt(spn.x,spn.z);
    if(b.y<gy+spn.h&&(dist2(b.x,b.z,ex,ez)<3.2||dist2(b.x,b.z,ex2,ez2)<3.2)){
      var dir=spn.speed>0?1:-1;
      knock(b,-Math.sin(ang)*dir,Math.cos(ang)*dir,6.5);
    }}
  /* hammers */
  for(var hi=0;hi<HAMMERS.length;hi++){var hm=HAMMERS[hi];
    var ha=Math.sin(s.t*hm.speed+hm.phase)*1.15;
    var hx=hm.x+Math.sin(ha)*hm.len,hz=hm.z;
    var hy=groundAt(hm.x,hm.z)+3.4-Math.cos(ha)*2.2;
    if(dist2(b.x,b.z,hx,hz)<3.4&&Math.abs(b.y+1-hy)<1.8)
      knock(b,Math.cos(ha)*(Math.cos(s.t*hm.speed+hm.phase)>0?1:-1),-1.2,6);
  }
  /* bean bumps */
  if(b.player)for(var oi=0;oi<beans.length;oi++){var o=beans[oi];
    if(o!==b&&!o.eliminated&&dist2(b.x,b.z,o.x,o.z)<0.85&&Math.abs(b.y-o.y)<1.4){
      var push=keys.shift||keys.f?7:2.5;
      o.vx+=(o.x-b.x)*push;o.vz+=(o.z-b.z)*push-1;
      if(push>3)say('Grab shove!');break;}}
  if(s.round<3&&b.z<=-152)finishBean(b);
  if(s.round===3&&dist2(b.x,b.z,CROWN.x,CROWN.z)<3.4&&b.y>3.4)finishBean(b);
}
function position(){
  var ahead=0;
  beans.forEach(function(b){if(b!==player&&!b.eliminated&&(b.finished||b.z<player.z))ahead++;});
  return ahead+1;
}
function step(dt){
  if(s.over)return;
  s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;
  if(s.phase==='count'){s.count-=dt;if(s.count<=0){s.phase='race';say('GO!');}return;}
  s.timer+=dt;
  if(s.timer>150){ /* round clock */
    if(s.round<3){if(!player.finished){player.eliminated=true;return endRun(false,'Time! The round clock ran out.');}}
    else return endRun(false,'Time! Nobody grabbed the crown.');
  }
  for(var i=0;i<beans.length;i++)stepBean(beans[i],dt);
}


var GFX_THEME56={sun:[-0.42,0.85,0.34],sunCol:[1.18,1.05,0.86],
 hemiSky:[0.38,0.56,0.88],hemiGround:[0.26,0.38,0.20],
 fogCol:[0.42,0.68,0.96],fog:[48,175,0.55],
 skyTop:[0.04,0.26,0.82],skyBot:[0.30,0.62,0.98],
 night:0,cloud:0.55,exposure:0.98};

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
  gfxSky56(player.x,0,player.z-30,215);
  beans.forEach(function(b){if(b.eliminated)return;
    var gy=groundAt(b.x,b.z);
    if(gy<-100)gfxShadow56(b.x,-5.05,b.z,1.15,1.4);
    else gfxShadow56(b.x,gy+0.06,b.z,
      0.85*clamp(1-(b.y-gy)*0.08,0.45,1),0.5+Math.max(0,b.y-gy)*0.3);});
  SPINNERS.forEach(function(spn){
    gfxShadow56(spn.x,groundAt(spn.x,spn.z)+0.06,spn.z,2.2,1.0);});
  HAMMERS.forEach(function(hm){
    gfxShadow56(hm.x,groundAt(hm.x,hm.z)+0.06,hm.z,3.0,2.4);});
  PADS.forEach(function(pad){
    gfxShadow56(pad.x,groundAt(pad.x,pad.z)+0.06,pad.z,1.7,0.4);
    gfxGlow56(pad.x,groundAt(pad.x,pad.z)+0.08,pad.z,1.9,hex('#ec4899'),0.30);});
  CHECKS.forEach(function(cz){
    var gy=groundAt(0,cz);if(gy<-100)gy=0;
    gfxShadow56(-8.5,gy+0.06,cz,1.1,2.2);
    gfxShadow56(8.5,gy+0.06,cz,1.1,2.2);});
  /* platform trim, rivets and glossy slime */
  SEGS.forEach(function(sg){
    box(sg.x,sg.y-0.55,sg.z+sg.d/2+0.05,sg.w,0.20,0.12,
      shade(hex(sg.c),0.62),0);
    box(sg.x,sg.y-0.55,sg.z-sg.d/2-0.05,sg.w,0.20,0.12,
      shade(hex(sg.c),0.62),0);
    if(GFX.detail>=2)for(var rv=-1;rv<=1;rv++){
      sphere(sg.x+rv*(sg.w/2-1.2),sg.y+0.05,sg.z+sg.d/2-0.7,0.16,
        hex('#f8fafc'),0.6);
      sphere(sg.x+rv*(sg.w/2-1.2),sg.y+0.05,sg.z-sg.d/2+0.7,0.16,
        hex('#f8fafc'),0.6);}
    if(sg.kind==='slime'){
      gfxMat56(0.06,0.10,0.55);
      box(sg.x,sg.y+0.10,sg.z,sg.w-2.4,0.05,sg.d-2.4,hex('#86efac'),0);
      gfxMatReset56();
      for(var bb=0;bb<10;bb++)
        sphere(sg.x+(gfxHash56(bb,3)-0.5)*(sg.w-4),sg.y+0.16,
          sg.z+(gfxHash56(bb,9)-0.5)*(sg.d-4),0.28+gfxHash56(bb,5)*0.3,
          hex('#bbf7d0'),0.55);
    }
  });
  /* fan wind streaks */
  gfxMat56(0.2,0.25,0.30);
  FANS.forEach(function(fan){
    var gy=groundAt(fan.x,fan.z);
    for(var wi=0;wi<6;wi++){
      var off=((s.t*7+wi*1.37)%8);
      box(fan.x-fan.dir*4.4+fan.dir*off,
        gy+1.2+(wi%3)*1.3,fan.z-2.4+(wi%2)*4.8,
        1.7,0.10,0.22,hex('#ffffff'),0);
    }});
  gfxMatReset56();
  /* candy lollipop trees + snow-capped mountains */
  for(var i=0;i<12;i++){
    var lx=(i%2?1:-1)*(17+gfxHash56(i,4)*11),lz=10-i*14;
    box(lx,-5.2,lz,0.35,6.5,0.35,hex('#ffffff'),0);
    gfxMat56(0.22,0.12,-1);
    sphere(lx,2.3,lz,1.7,hex(BEAN_COLORS[i%BEAN_COLORS.length]),1);
    gfxMatReset56();
    gfxShadow56(lx,-5.05,lz,2.0,1.8);
  }
  for(var m=0;m<14;m++){
    var mx=(m%2?1:-1)*(34+(m*17)%40),mz=20-m*15;
    cone(mx,8+(m%5)*4,mz,4.6+(m%4)*1.2,6.5,hex('#ffffff'));
  }
  gfxGlow56(CROWN.x,CROWN.y-1.6,CROWN.z,3.4,hex('#facc15'),0.4);
  gfxRing56(CROWN.x,CROWN.y-1.5,CROWN.z,2.6,0.3,hex('#fde047'),0.7,0.25,0.9);
  var cn=Math.round(40*GFX.particles);
  for(var cf=0;cf<cn;cf++){
    var cz2=6-cf*4.1;
    var cy2=3+((cf*29)%70)/10-((s.t*(1.2+(cf%4)*0.35)+cf*0.7)%7);
    box(Math.sin(cf*2.4+1)*9,cy2,cz2,0.34,0.05,0.22,
      hex(BEAN_COLORS[(cf+5)%BEAN_COLORS.length]),s.t*2.4+cf);
  }
  gfxMotes56(player.x,player.y+0.5,player.z,15,6,44,hex('#ffffff'),0.08,0.6);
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
function beanMesh(b){
  var col=hex(b.color);
  var P57=an57(b,b.x,b.y,b.z,{face:b.face,grounded:b.grounded,vy:b.vy,
    dodge:b.dive>0,crouch:b.stumble>0,sprint:b.player&&!!keys.shift});
  var fx=Math.sin(b.face),fz=Math.cos(b.face),ex=-fz,ez=fx;
  var lean=P57.lean+(b.stumble>0?Math.sin(s.t*18)*0.3:0);
  var bx=b.x+fx*lean*0.55+ex*P57.roll*0.4,bz=b.z+fz*lean*0.55+ez*P57.roll*0.4;
  var stretch=P57.air?(b.vy>1?1.18:0.92):P57.squash;
  var bobY=P57.bob*0.8;
  /* body + head dome squash/stretch, breathing when idle */
  sphere(bx,b.y+0.95+bobY,bz,0.62*(1+P57.breath*0.03*(1-P57.mv)),col,1.25*stretch);
  var hx=bx+Math.sin(b.face+P57.headYaw)*0.16,hz=bz+Math.cos(b.face+P57.headYaw)*0.16;
  var hy=b.y+1.78*stretch+bobY-P57.headPitch*0.22;
  sphere(hx,hy,hz,0.5,col,0.95);
  sphere(hx+Math.sin(b.face+P57.headYaw)*0.42,hy+0.07,hz+Math.cos(b.face+P57.headYaw)*0.42,
    0.34,[1,0.93,0.85],0.9); /* face */
  sphere(hx+fx*0.68+ex*0.16,hy+0.17-P57.headPitch*0.15,hz+fz*0.68+ez*0.16,0.075,[0.08,0.08,0.12],1);
  sphere(hx+fx*0.68-ex*0.16,hy+0.17-P57.headPitch*0.15,hz+fz*0.68-ez*0.16,0.075,[0.08,0.08,0.12],1);
  /* arms: counter-swing, windmill in air, reach on dive */
  [[P57.armL,-1],[P57.armR,1]].forEach(function(pair){
    var am=pair[0],side=pair[1];
    var shX=bx+ex*0.55*side,shZ=bz+ez*0.55*side,shY=b.y+1.35+bobY;
    var handX=shX+fx*am.fwd*0.7+ex*am.out*0.5*side;
    var handZ=shZ+fz*am.fwd*0.7+ez*am.out*0.5*side;
    var handY=b.y+0.55+am.lift*0.95+bobY;
    limb57(shX,shY,shZ,(shX+handX)/2,(shY+handY)/2-0.12,(shZ+handZ)/2,0.30,col,b.face);
    limb57((shX+handX)/2,(shY+handY)/2-0.12,(shZ+handZ)/2,handX,handY,handZ,0.26,col,b.face);
    sphere(handX,handY,handZ,0.2,col,1.1);
  });
  /* feet: planted stance, lifted swing, tuck in air */
  [[P57.footL,-1],[P57.footR,1]].forEach(function(pair){
    var ft=pair[0],side=pair[1];
    sphere(b.x+ex*0.3*side+fx*ft.fwd,b.y+0.18+ft.lift,b.z+ez*0.3*side+fz*ft.fwd,
      0.24,shade(col,0.75),0.7);
  });
  if(b.player)cone(bx,b.y+2.75+Math.sin(s.t*5)*0.12,bz,0.34,0.55,[1,0.85,0.2]);
}
function buildScene(){
  verts=[];
  /* landscape: candy mountains, clouds, slime sea */
  box(0,-6.2,-80,340,1,340,hex('#7c3aed'),0);
  for(var i=0;i<14;i++){
    var mx=(i%2?1:-1)*(34+(i*17)%40),mz=20-i*15;
    cone(mx,-5,mz,13+(i%4)*4,17+(i%5)*4,hex(['#f9a8d4','#93c5fd','#86efac','#fde68a'][i%4]));
    sphere(mx*0.8,15+(i%4)*3,mz-8,4.5,[1,1,1],0.55);
    sphere(mx*0.8+4,14.4+(i%4)*3,mz-8,3.4,[1,1,1],0.55);
  }
  SEGS.forEach(function(sg){
    box(sg.x,sg.y-1.1,sg.z,sg.w,1.1,sg.d,hex(sg.c),0);
    box(sg.x,sg.y-0.16,sg.z,sg.w+0.5,0.16,sg.d+0.5,shade(hex(sg.c),1.18),0);
    if(sg.kind==='slime')box(sg.x,sg.y+0.03,sg.z,sg.w-2,0.08,sg.d-2,hex('#22c55e'),0);
    if(sg.kind==='start'||sg.kind==='finish')
      for(var cx=-1;cx<=1;cx++)for(var cz=0;cz<2;cz++)
        box(sg.x+cx*4,sg.y+0.02,sg.z-3+cz*2,3.8,0.06,1.8,
            hex((cx+cz)%2?'#111827':'#ffffff'),0);
  });
  /* polish: seg edge glow strips, balloons + falling confetti */
  SEGS.forEach(function(sg){
    box(sg.x-sg.w/2+0.25,sg.y+0.02,sg.z,0.3,0.1,sg.d,hex('#ffffff'),0);
    box(sg.x+sg.w/2-0.25,sg.y+0.02,sg.z,0.3,0.1,sg.d,hex('#ffffff'),0);});
  for(var bl2=0;bl2<16;bl2++){var bx2=(bl2%2?1:-1)*(17+(bl2*7)%14),bz2=8-bl2*11;
    var by2=8+((bl2*5)%6)+Math.sin(s.t*0.9+bl2*1.7)*0.8;
    sphere(bx2,by2,bz2,1.5,hex(BEAN_COLORS[bl2%BEAN_COLORS.length]),1.15);
    box(bx2,by2-2.6,bz2,0.12,2.4,0.12,hex('#ffffff'),0);
    box(bx2,by2-4.1,bz2,0.9,0.7,0.9,hex('#b07a3f'),s.t*0.5+bl2);}
  for(var cf=0;cf<36;cf++){var cz2=6-cf*4.6;
    var cy2=3+((cf*29)%70)/10-((s.t*(1.1+(cf%4)*0.35)+cf)%7);
    box(Math.sin(cf*2.4)*8,cy2,cz2,0.34,0.05,0.22,
        hex(BEAN_COLORS[cf%BEAN_COLORS.length]),s.t*2+cf);}
  /* arches at checkpoints */
  CHECKS.forEach(function(cz,ci){
    var gy=groundAt(0,cz);if(gy<-100)gy=0;
    box(-8.5,gy,cz,0.8,7,0.8,hex('#ffffff'),0);box(8.5,gy,cz,0.8,7,0.8,hex('#ffffff'),0);
    box(0,gy+6.6,cz,18,1.1,0.9,hex(BEAN_COLORS[ci%BEAN_COLORS.length]),0);
  });
  SPINNERS.forEach(function(spn){
    var gy=groundAt(spn.x,spn.z),ang=s.t*spn.speed*(1+s.round*0.18)+spn.phase;
    sphere(spn.x,gy+1.15,spn.z,0.85,hex('#ef4444'),1);
    box(spn.x,gy+0.75,spn.z,spn.r*2,0.55,0.85,hex('#f8fafc'),-ang);
    box(spn.x,gy+0.75,spn.z,spn.r*2,0.55,0.85,hex('#ef4444'),-ang+Math.PI/2);
  });
  HAMMERS.forEach(function(hm){
    var gy=groundAt(hm.x,hm.z),ha=Math.sin(s.t*hm.speed+hm.phase)*1.15;
    box(hm.x-6.5,gy,hm.z,0.7,8.5,0.7,hex('#334155'),0);
    box(hm.x+6.5,gy,hm.z,0.7,8.5,0.7,hex('#334155'),0);
    box(hm.x,gy+8.2,hm.z,14,0.7,0.7,hex('#334155'),0);
    var hx=hm.x+Math.sin(ha)*hm.len,hy=gy+3.4-Math.cos(ha)*2.2;
    box((hm.x+hx)/2,(gy+8.2+hy)/2,hm.z,0.35,Math.hypot(hx-hm.x,gy+8.2-hy),0.35,hex('#94a3b8'),0);
    sphere(hx,hy,hm.z,1.55,hex('#f59e0b'),1);
    sphere(hx,hy,hm.z,1.15,hex('#fde68a'),1);
  });
  FANS.forEach(function(fan){
    var gy=groundAt(fan.x,fan.z);
    box(fan.x-fan.dir*5.4,gy,fan.z,0.8,5.5,7,hex('#475569'),0);
    for(var bl=0;bl<3;bl++){
      var ba=s.t*14+bl*2.09;
      box(fan.x-fan.dir*4.8,gy+2.7+Math.sin(ba)*1.5,fan.z+Math.cos(ba)*1.5,
          0.3,2.6,0.9,hex('#e2e8f0'),ba);
    }
  });
  PADS.forEach(function(pad){
    var gy=groundAt(pad.x,pad.z);
    sphere(pad.x,gy+0.25,pad.z,1.5,hex('#ec4899'),0.35);
    sphere(pad.x,gy+0.45,pad.z,1.0,hex('#fbcfe8'),0.35);
  });
  /* crown */
  var cy=CROWN.y+Math.sin(s.t*2.4)*0.35;
  box(CROWN.x,cy,CROWN.z,2.2,0.7,2.2,hex('#facc15'),s.t*0.8);
  for(var ci2=0;ci2<5;ci2++){var ca=ci2/5*6.283+s.t*0.8;
    cone(CROWN.x+Math.sin(ca)*0.95,cy+0.6,CROWN.z+Math.cos(ca)*0.95,0.42,1.25,hex('#fde047'));}
  sphere(CROWN.x,cy+1.15,CROWN.z,0.42,hex('#ef4444'),1);
  beans.forEach(function(b){if(!b.eliminated)beanMesh(b)});
  gfxScene56();
}
function matMVP(){
  var camX=player.x-Math.sin(s.camYaw)*13,
      camZ=player.z-Math.cos(s.camYaw)*13,
      camY=player.y+8.5+(s.shake>0?Math.sin(s.t*70)*s.shake*0.7:0);
  GFX.cam=[camX,camY,camZ];
  var tx=player.x+Math.sin(s.camYaw)*7,ty=player.y+1.6,tz=player.z+Math.cos(s.camYaw)*7;
  var zx=camX-tx,zy=camY-ty,zz=camZ-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  var f=1/Math.tan(0.62),asp=960/600,near=0.1,far=340;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camX+xy*camY+xz*camZ),-(yx*camX+yy*camY+yz*camZ),-(zx*camX+zy*camY+zz*camZ),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++){
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];}
  return M;
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();
  gfxRefresh56();
  buildScene();
  gfxResize56();
  gl.clearColor(0.45,0.78,0.98,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl||!GFX.post)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(244,114,182,0.12)');tg.addColorStop(1,'rgba(244,114,182,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(30,10,45,0)');bg.addColorStop(1,'rgba(30,10,45,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(244,114,182,0.22)');sg.addColorStop(1,'rgba(244,114,182,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(30,10,45,0)');vg.addColorStop(0.72,'rgba(30,10,45,0.098)');
    vg.addColorStop(1,'rgba(30,10,45,0.280)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<Math.round(42*GFX.particles);i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=((i*89+s.t*(7+(i%4)*3))%(H+30))-15;
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(255,255,255,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(244,114,182,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(244,114,182,0.85)';ctx.lineWidth=3;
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
    ctx.fillText('Tumble Beans needs WebGL for its 3D course.',W/2,H/2);}
  polishQ();
  ctx.textAlign='left';
  ctx.fillStyle='rgba(15,23,42,.72)';
  ctx.beginPath();ctx.roundRect(16,14,430,86,16);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='900 27px Arial';
  ctx.fillText(s.round===3?'👑 FINAL — grab the crown':
    'Round '+s.round+' · Qualify top '+s.qualifyTop,32,50);
  ctx.font='700 19px Arial';ctx.fillStyle='#bae6fd';
  ctx.fillText('Position '+position()+'/'+beans.filter(function(b){return !b.eliminated}).length+
    ' · Qualified '+s.qualified+'/'+s.qualifyTop+
    ' · '+Math.max(0,150-s.timer).toFixed(0)+'s',32,80);
  /* progress track */
  ctx.fillStyle='rgba(15,23,42,.72)';
  ctx.beginPath();ctx.roundRect(16,H-64,W-32,42,14);ctx.fill();
  ctx.fillStyle='#e2e8f0';ctx.fillRect(36,H-40,W-72,6);
  beans.forEach(function(b){
    if(b.eliminated)return;
    var px=36+clamp((10-b.z)/168,0,1)*(W-72);
    ctx.fillStyle=b.player?'#facc15':b.color;
    ctx.beginPath();ctx.arc(px,H-37,b.player?9:6,0,6.29);ctx.fill();
    if(b.player){ctx.fillStyle='#111827';ctx.font='900 10px Arial';ctx.textAlign='center';
      ctx.fillText('YOU',px,H-48);ctx.textAlign='left';}
  });
  ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='700 16px Arial';
  ctx.fillText('WASD run · Space jump · Shift/F dive + shove · Q/E camera',32,H-72);
  if(s.phase==='count'){
    ctx.textAlign='center';ctx.fillStyle='rgba(15,23,42,.55)';
    ctx.beginPath();ctx.roundRect(W/2-190,H/2-105,380,190,26);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='900 44px Arial';
    ctx.fillText(s.round===3?'CROWN FINAL':'ROUND '+s.round,W/2,H/2-38);
    ctx.font='900 76px Arial';ctx.fillStyle='#facc15';
    ctx.fillText(String(Math.ceil(s.count)),W/2,H/2+52);
    ctx.textAlign='left';
  }else if(s.msgT>0&&s.msg){
    ctx.textAlign='center';ctx.font='900 30px Arial';
    ctx.fillStyle='rgba(15,23,42,.65)';
    var tw=ctx.measureText(s.msg).width+44;
    ctx.beginPath();ctx.roundRect(W/2-tw/2,116,tw,52,16);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,152);ctx.textAlign='left';
  }
  /* BOT labels near player: project with the real camera matrix so each
     label sits over its bean; nearest first, suppress overlapping labels */
  ctx.font='700 12px Arial';ctx.textAlign='center';
  var M=matMVP(),drawnLbl=[];
  beans.filter(function(b){return !b.player&&!b.eliminated;})
    .map(function(b){return{b:b,d:Math.hypot(b.x-player.x,b.z-player.z)};})
    .filter(function(o){return o.d<17;})
    .sort(function(a,c){return a.d-c.d;})
    .forEach(function(o){
      var b=o.b,x=b.x,y=b.y+2.7,z=b.z;
      var cx=M[0]*x+M[4]*y+M[8]*z+M[12],cy=M[1]*x+M[5]*y+M[9]*z+M[13],
          cw=M[3]*x+M[7]*y+M[11]*z+M[15];
      if(cw<=0.1)return;
      var px=(cx/cw*0.5+0.5)*W,py=(0.5-cy/cw*0.5)*H;
      if(px<40||px>W-40||py<24||py>H-80)return;
      for(var i=0;i<drawnLbl.length;i++)
        if(Math.abs(drawnLbl[i][0]-px)<78&&Math.abs(drawnLbl[i][1]-py)<16)return;
      drawnLbl.push([px,py]);
      var tw=ctx.measureText(b.name).width+14;
      ctx.fillStyle='rgba(15,23,42,.62)';
      ctx.beginPath();ctx.roundRect(px-tw/2,py-13,tw,17,6);ctx.fill();
      ctx.fillStyle='#fff';ctx.fillText(b.name,px,py);
    });
  ctx.textAlign='left';
}
resetRound(1);
hud('Tumble Beans — Round 1: first 12 qualify! WASD run, Space jump, Shift dive.');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){return{over:s.over,won:s.won,round:s.round,phase:s.phase,
    position:position(),qualified:s.qualified,qualifyTop:s.qualifyTop,
    beans:beans.filter(function(b){return !b.eliminated}).length,
    playerZ:Math.round(player.z),webgl:!!gl};}
};
}};
