/* Lumiblox 3D game pack realm-racers v1.0.4 - original code/art (c) Jeffery.
   Realm Racers: original kart racing around a castle-valley circuit.
   Drift-boost, item boxes (Starboost / Spark Orb / Peel / Aegis Shield),
   3 laps vs 7 labelled BOT racers, minimap, cup points, ghost lap timer
   and a win podium. No third-party assets, names or code. */
window.__LB_PACK__={id:'realm-racers',version:'1.0.4',start:function(api){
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
var GFXSUN=[0.55,0.78,-0.3];
function wrapAng(a){while(a>Math.PI)a-=6.283185307;while(a<-Math.PI)a+=6.283185307;return a}
function dist2(ax,az,bx,bz){var dx=ax-bx,dz=az-bz;return dx*dx+dz*dz}
function fmtT(t){if(t==null||!isFinite(t))return '--:--.-';
  var m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1);}

/* ================= track: closed Catmull-Rom circuit ================= */
var CTRL=[[0,-92],[52,-88],[86,-58],[70,-22],[96,14],[76,54],[36,72],[10,46],
  [-24,66],[-64,62],[-92,26],[-66,-6],[-86,-46],[-50,-82]];
var N=260,TRACK=[],TRACK_L=0,ROAD_HALF=7.5;
(function buildTrack(){
  var i,j;
  for(i=0;i<N;i++){
    var u=i/N*CTRL.length,seg=Math.floor(u)%CTRL.length,f=u-Math.floor(u);
    var p0=CTRL[(seg+CTRL.length-1)%CTRL.length],p1=CTRL[seg],
        p2=CTRL[(seg+1)%CTRL.length],p3=CTRL[(seg+2)%CTRL.length];
    function cr(a,b,c,d){return 0.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f);}
    var x=cr(p0[0],p1[0],p2[0],p3[0]),z=cr(p0[1],p1[1],p2[1],p3[1]);
    var y=2.2+Math.sin(i/N*6.283*2+0.7)*2.0+Math.sin(i/N*6.283*5)*0.7;
    TRACK.push({x:x,z:z,y:y,tx:0,tz:1,nx:1,nz:0,s:0,curve:0});
  }
  for(i=0;i<N;i++){
    var a=TRACK[(i+N-1)%N],b=TRACK[(i+1)%N],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
    TRACK[i].tx=dx/l;TRACK[i].tz=dz/l;
    TRACK[i].nx=TRACK[i].tz;TRACK[i].nz=-TRACK[i].tx; /* left normal */
  }
  for(i=0;i<N;i++){
    var c=TRACK[i],n=TRACK[(i+1)%N];
    TRACK_L+=Math.hypot(n.x-c.x,n.z-c.z);c.s=TRACK_L-Math.hypot(n.x-c.x,n.z-c.z);
    var ahead=TRACK[(i+16)%N];
    c.curve=Math.abs(wrapAng(Math.atan2(ahead.tx,ahead.tz)-Math.atan2(c.tx,c.tz)));
  }
  for(j=0;j<N;j++)TRACK[j].s=TRACK[j].s; /* s already cumulative from 0 */
})();
/* fix cumulative s (built above as running total before adding segment) */
(function(){var acc=0;for(var i=0;i<N;i++){TRACK[i].s=acc;
  var n=TRACK[(i+1)%N];acc+=Math.hypot(n.x-TRACK[i].x,n.z-TRACK[i].z);}TRACK_L=acc;})();
function trackPoint(idx,lat){
  var p=TRACK[((idx%N)+N)%N];
  return {x:p.x+p.nx*(lat||0),z:p.z+p.nz*(lat||0),y:p.y,p:p};
}
var LAPS=3,FINISH=LAPS*TRACK_L;
var ITEM_ROWS=[0.10,0.34,0.58,0.82];      /* fractions of a lap */
var BOOST_PADS=[0.22,0.47,0.70,0.93];
var boxes=[],peels=[],orbs=[];
ITEM_ROWS.forEach(function(fr){
  [-4.2,0,4.2].forEach(function(lat){
    var idx=Math.floor(fr*N),pt=trackPoint(idx,lat);
    boxes.push({x:pt.x,z:pt.z,y:pt.y,idx:idx,lat:lat,active:true,respawn:0});
  });
});

/* ================= racers ================= */
var NAMES=['YOU','BOT Pip','BOT Zara','BOT Milo','BOT Fern','BOT Otto','BOT Luna','BOT Rex'];
var COLORS=['#facc15','#38bdf8','#f472b6','#4ade80','#a78bfa','#fb923c','#2dd4bf','#f87171'];
var CUP=[15,12,10,8,6,4,3,2];
var ITEMS={boost:{name:'Starboost',icon:'★',col:'#facc15'},
  orb:{name:'Spark Orb',icon:'●',col:'#fb923c'},
  peel:{name:'Peel',icon:'◐',col:'#fde047'},
  shield:{name:'Aegis Shield',icon:'⬢',col:'#38bdf8'}};
function makeRacer(i){
  var row=Math.floor(i/2),lat=(i%2?3.4:-3.4),back=10+row*7;
  var idx=((N-Math.round(back/(TRACK_L/N)))%N+N)%N,pt=trackPoint(idx,lat);
  return {i:i,player:i===0,name:NAMES[i],color:COLORS[i],
    x:pt.x,z:pt.z,y:pt.y,yaw:Math.atan2(pt.p.tx,pt.p.tz),velYaw:0,speed:0,
    idx:idx,total:-back,lap:1,finished:false,finishPos:0,finishT:0,
    skill:i===0?1:0.86+((i*37)%10)*0.016,latPref:((i*53)%7-3)*1.15,
    item:null,itemT:0,shield:0,boost:0,boostPow:0,spin:0,drift:0,driftDir:0,
    driftCharge:0,offtrack:false,steerVis:0,wheel:0,botItemDelay:0,boosts:0,stuckT:0,lat:0};
}
var racers=[],player=null;
for(var ri=0;ri<8;ri++){var r0=makeRacer(ri);r0.velYaw=r0.yaw;racers.push(r0);}
player=racers[0];

var s={t:0,phase:'count',count:3.2,over:false,won:false,awarded:false,
  msg:'',msgT:0,raceTime:0,lapTime:0,bestLap:null,lastLap:null,ghostDelta:null,
  camYaw:player.yaw,shake:0,finishOrder:[],cupPoints:null,podium:null};
var lapRec=[],ghostRec=null,recT=0;
function say(m){s.msg=m;s.msgT=3;hud(m);}

function nearestIdx(r){
  var best=r.idx,bd=1e18;
  for(var d=-34;d<=34;d++){
    var idx=((r.idx+d)%N+N)%N,p=TRACK[idx],dd=dist2(r.x,r.z,p.x,p.z);
    if(dd<bd){bd=dd;best=idx;}
  }
  var delta=TRACK[best].s-TRACK[r.idx].s;
  if(delta>TRACK_L/2)delta-=TRACK_L;if(delta<-TRACK_L/2)delta+=TRACK_L;
  r.total+=delta;r.idx=best;
  var p2=TRACK[best];
  r.lat=(r.x-p2.x)*p2.nx+(r.z-p2.z)*p2.nz;
  r.y=p2.y;
  r.offtrack=Math.abs(r.lat)>ROAD_HALF;
  return best;
}
function standings(){
  return racers.slice().sort(function(a,b){
    if(a.finished&&b.finished)return a.finishPos-b.finishPos;
    if(a.finished)return -1;if(b.finished)return 1;
    return b.total-a.total;});
}
function positionOf(r){var st=standings();for(var i=0;i<st.length;i++)if(st[i]===r)return i+1;return 8;}

function giveItem(r){
  if(!r.player&&Math.random()<0.4)return; /* BOTs don't always grab one */
  var pos=positionOf(r),roll=Math.random(),item;
  if(pos<=2)item=roll<0.45?'peel':roll<0.75?'shield':'boost';
  else if(pos<=5)item=roll<0.3?'boost':roll<0.55?'orb':roll<0.8?'shield':'peel';
  else item=roll<0.45?'boost':roll<0.8?'orb':'shield';
  r.item=item;r.botItemDelay=2.5+Math.random()*4;
  if(r.player)say('Item: '+ITEMS[item].name+' — Space/E to use!');
}
function spinOut(r,by){
  if(r.shield>0){r.shield=0;if(r.player)say('Aegis Shield blocked it!');return false;}
  if(r.spin>0)return false;
  r.spin=1.0;r.speed*=0.25;r.drift=0;r.driftCharge=0;
  if(r.player){s.shake=0.5;say('Spun out'+(by?' by '+by:'')+'!');}
  return true;
}
function useItem(r){
  if(!r.item||r.finished||r.spin>0)return;
  var it=r.item;r.item=null;
  if(it==='boost'){r.boost=Math.max(r.boost,1.2);r.boostPow=14;r.boosts++;
    if(r.player)say('Starboost!');}
  else if(it==='shield'){r.shield=9;if(r.player)say('Aegis Shield up!');}
  else if(it==='peel'){
    var bx=r.x-Math.sin(r.yaw)*3,bz=r.z-Math.cos(r.yaw)*3;
    peels.push({x:bx,z:bz,y:r.y,owner:r,age:0});
    if(r.player)say('Peel dropped behind you!');
  }else if(it==='orb'){
    var target=null,best=1e9;
    racers.forEach(function(o){if(o!==r&&!o.finished){
      var d=o.total-r.total;if(d>2&&d<85&&d<best){best=d;target=o;}}});
    orbs.push({x:r.x+Math.sin(r.yaw)*2.4,z:r.z+Math.cos(r.yaw)*2.4,y:r.y+0.8,
      yaw:r.yaw,speed:52,owner:r,target:target,life:6});
    if(r.player)say(target?'Spark Orb away — homing on '+target.name+'!':'Spark Orb away!');
  }
}
function finishRacer(r){
  if(r.finished)return;
  r.finished=true;r.finishT=s.raceTime;
  s.finishOrder.push(r);r.finishPos=s.finishOrder.length;
  if(r.player){
    /* classify the rest by track position so the podium is complete */
    standings().forEach(function(o){if(!o.finished){o.finished=true;
      o.finishT=s.raceTime;s.finishOrder.push(o);o.finishPos=s.finishOrder.length;}});
    endRace();
  }
  else if(s.finishOrder.length>=7&&!player.finished){
    /* every BOT home: player is last */
    s.finishOrder.push(player);player.finished=true;player.finishPos=8;player.finishT=s.raceTime;
    endRace();
  }
}
function endRace(){
  if(s.over)return;
  s.over=true;
  var pos=player.finishPos||positionOf(player);
  s.cupPoints=CUP[pos-1]||2;
  s.podium=s.finishOrder.slice(0,3).map(function(r){return r.name;});
  s.won=pos<=3;
  var ord=['1st','2nd','3rd','4th','5th','6th','7th','8th'][pos-1];
  say((s.won?'🏆 PODIUM! ':'')+'You finished '+ord+' · +'+s.cupPoints+' cup points');
  if(!s.awarded){s.awarded=true;
    try{
      if(s.won&&api.win)api.win(pos===1?350:pos===2?250:180,
        'Realm Racers '+ord+'! +'+s.cupPoints+' cup points');
      else if(!s.won&&api.lose)api.lose('Realm Racers: finished '+ord+
        ' of 8 (+'+s.cupPoints+' cup points). Top 3 makes the podium!');
    }catch(e){}}
}

/* ================= simulation ================= */
function resetToTrack(r){
  var pt=trackPoint(r.idx,0);
  r.x=pt.x;r.z=pt.z;r.y=pt.y;r.yaw=Math.atan2(pt.p.tx,pt.p.tz);r.velYaw=r.yaw;
  r.speed=r.player?0:9;r.spin=0;r.drift=0;r.driftCharge=0;r.stuckT=0;r.lat=0;
  if(r.player)say('Back on the track!');
}
function stepRacer(r,dt){
  if(r.finished){r.speed=Math.max(0,r.speed-14*dt);
    r.x+=Math.sin(r.velYaw)*r.speed*dt;r.z+=Math.cos(r.velYaw)*r.speed*dt;return;}
  var steer=0,throttle=0,brake=0,wantDrift=false;
  if(r.player){
    throttle=(keys.w||keys.arrowup)?1:0;
    brake=(keys.s||keys.arrowdown)?1:0;
    steer=((keys.a||keys.arrowleft)?1:0)-((keys.d||keys.arrowright)?1:0);
    wantDrift=!!(keys.shift);
    if(keys[' ']||keys.space||keys.e||keys.f)useItem(r);
    if(keys.r)resetToTrack(r);
  }else{
    /* BOT: chase a point up the racing line, slow for curves */
    var look=Math.round(5+r.speed*0.14);
    var avoid=0;
    racers.forEach(function(o){if(o!==r){var ahead=o.total-r.total;
      if(ahead>0&&ahead<11&&Math.abs((o.lat||0)-(r.lat||0))<3.2)
        avoid=((r.lat||0)>=(o.lat||0)?1:-1)*3;}});
    var tp=trackPoint(r.idx+look,clamp(r.latPref+Math.sin(s.t*0.5+r.i*2.1)*1.6+avoid,-5.6,5.6));
    var want=Math.atan2(tp.x-r.x,tp.z-r.z),diff=wrapAng(want-r.yaw);
    steer=clamp(diff*3,-1,1);
    var curve=TRACK[(r.idx+10)%N].curve;
    var targetSp=(40.5*r.skill)*(curve>0.85?0.82:curve>0.5?0.92:1);
    var gap=player.total-r.total;                    /* mild rubber-banding */
    targetSp*=1+clamp(gap*0.0008,-0.05,0.13);
    throttle=r.speed<targetSp?1:0;
    brake=r.speed>targetSp+4?1:0;
    wantDrift=Math.abs(diff)>0.5&&r.speed>21;
    if(r.item){r.botItemDelay-=dt;
      var useIt=r.item==='boost'||r.item==='shield'||
        (r.item==='orb'&&positionOf(r)>1)||
        (r.item==='peel'&&racers.some(function(o){return o!==r&&r.total-o.total>0&&r.total-o.total<26;}));
      if(r.botItemDelay<=0&&useIt)useItem(r);}
  }
  r.steerVis=steer;
  if(r.spin>0){
    r.spin-=dt;r.yaw+=dt*9;r.velYaw=r.yaw;
    r.speed=Math.max(0,r.speed-26*dt);throttle=0;steer=0;wantDrift=false;
  }
  /* drift: hold Shift while steering fast, release for a boost */
  var drifting=r.drift>0;
  if(!drifting&&wantDrift&&steer!==0&&r.speed>18&&r.spin<=0){
    r.drift=1;r.driftDir=steer>0?1:-1;r.driftCharge=0;drifting=true;
  }
  if(drifting){
    if(!wantDrift||r.speed<11){
      if(r.driftCharge>=1.5){r.boost=Math.max(r.boost,1.6);r.boostPow=15;r.boosts++;
        if(r.player)say('🔥 SUPER drift boost!');}
      else if(r.driftCharge>=0.5){r.boost=Math.max(r.boost,0.95);r.boostPow=12;r.boosts++;
        if(r.player)say('Drift boost!');}
      r.drift=0;r.driftCharge=0;drifting=false;
    }else r.driftCharge+=dt;
  }
  if(r.boost>0)r.boost-=dt;
  if(r.shield>0)r.shield-=dt;
  var maxSp=r.player?36.5:39.5;
  if(r.boost>0)maxSp+=r.boostPow;
  if(r.offtrack&&r.boost<=0)maxSp=Math.min(maxSp,19);
  if(throttle&&r.speed<maxSp)r.speed+= (r.boost>0?30:21)*dt*(r.speed<0?2.2:1);
  else if(brake)r.speed-= (r.speed>1?30:11)*dt;
  else r.speed-=r.speed*0.35*dt+1.2*dt*(r.speed>0?1:0);
  if(r.offtrack)r.speed-=r.speed*0.9*dt;
  r.speed=clamp(r.speed,-9,60);
  if(r.speed>maxSp)r.speed=Math.max(maxSp,r.speed-40*dt);
  var turn=1.28*clamp(Math.abs(r.speed)/13,0,1)*(r.speed<0?-1:1);
  if(drifting)turn*=1.75;
  r.yaw=wrapAng(r.yaw+steer*turn*dt);
  /* velocity direction lags heading: grip, looser while drifting */
  var grip=drifting?2.6:9;
  r.velYaw=wrapAng(r.velYaw+wrapAng(r.yaw-r.velYaw)*Math.min(1,grip*dt));
  r.x+=Math.sin(r.velYaw)*r.speed*dt;
  r.z+=Math.cos(r.velYaw)*r.speed*dt;
  r.wheel+=r.speed*dt*1.6;
  var prevLap=r.lap;
  nearestIdx(r);
  /* soft barrier at the grass edge */
  if(Math.abs(r.lat)>ROAD_HALF+9){
    var p=TRACK[r.idx],push=(Math.abs(r.lat)-(ROAD_HALF+9))*(r.lat>0?-1:1);
    r.x+=p.nx*push;r.z+=p.nz*push;r.speed*=0.82;nearestIdx(r);
  }
  r.lap=clamp(Math.floor(Math.max(0,r.total)/TRACK_L)+1,1,LAPS);
  if(r.player&&r.total>0){
    var lapNow=Math.floor(r.total/TRACK_L)+1;
    if(lapNow>prevLap&&r.total<FINISH){
      s.lastLap=s.lapTime;
      if(s.bestLap==null||s.lapTime<s.bestLap){s.bestLap=s.lapTime;ghostRec=lapRec.slice();
        say('Lap '+lapNow+'/'+LAPS+' — best lap '+fmtT(s.bestLap)+'! Ghost set 👻');}
      else say('Lap '+lapNow+'/'+LAPS+' — '+fmtT(s.lapTime)+' (best '+fmtT(s.bestLap)+')');
      s.lapTime=0;lapRec=[];
    }
  }
  /* boost pads */
  for(var bi=0;bi<BOOST_PADS.length;bi++){
    var bIdx=Math.floor(BOOST_PADS[bi]*N);
    var bDiff=Math.abs(r.idx-bIdx);bDiff=Math.min(bDiff,N-bDiff);
    if(bDiff<=2&&Math.abs(r.lat)<5&&r.speed>8){
      if(r.boost<=0.2){r.boost=0.55;r.boostPow=11;}
    }
  }
  /* item boxes */
  for(var qi=0;qi<boxes.length;qi++){var bx=boxes[qi];
    if(bx.active&&!r.item&&dist2(r.x,r.z,bx.x,bx.z)<5.3){
      bx.active=false;bx.respawn=6;giveItem(r);break;}}
  /* peels */
  for(var pi=peels.length-1;pi>=0;pi--){var pl=peels[pi];
    if(pl.owner!==r&&pl.age>0.4&&dist2(r.x,r.z,pl.x,pl.z)<3.4){
      peels.splice(pi,1);spinOut(r,pl.owner.name);break;}}
  /* stuck recovery: BOTs reset themselves, player presses R */
  if(!r.player&&s.phase==='race'&&Math.abs(r.speed)<3&&r.spin<=0){
    r.stuckT+=dt;if(r.stuckT>1.4)resetToTrack(r);
  }else r.stuckT=0;
  if(r.total>=FINISH)finishRacer(r);
}
function step(dt){
  s.t+=dt;if(s.msgT>0)s.msgT-=dt;if(s.shake>0)s.shake-=dt;
  if(s.over)return;                       /* podium/confetti clock only */
  if(s.phase==='count'){
    s.count-=dt;
    if(s.count<=0){s.phase='race';say('GO! 🏁 3 laps — drift the corners!');}
    return;
  }
  s.raceTime+=dt;
  if(player.total>0)s.lapTime+=dt;
  boxes.forEach(function(b){if(!b.active){b.respawn-=dt;if(b.respawn<=0)b.active=true;}});
  peels.forEach(function(p){p.age+=dt;});
  peels=peels.filter(function(p){return p.age<45;});
  for(var oi=orbs.length-1;oi>=0;oi--){var o=orbs[oi];o.life-=dt;
    if(o.target&&!o.target.finished){
      var want=Math.atan2(o.target.x-o.x,o.target.z-o.z);
      o.yaw=wrapAng(o.yaw+wrapAng(want-o.yaw)*Math.min(1,3.2*dt));
    }
    o.x+=Math.sin(o.yaw)*o.speed*dt;o.z+=Math.cos(o.yaw)*o.speed*dt;
    o.y+=Math.sin(s.t*9+oi)*dt*1.4;
    var hit=false;
    for(var hi=0;hi<racers.length;hi++){var hr=racers[hi];
      if(hr!==o.owner&&!hr.finished&&dist2(o.x,o.z,hr.x,hr.z)<5.8){
        spinOut(hr,o.owner.name);hit=true;break;}}
    if(hit||o.life<=0)orbs.splice(oi,1);
  }
  racers.forEach(function(r){stepRacer(r,dt);});
  /* kart-kart bumps */
  for(var i=0;i<racers.length;i++)for(var j=i+1;j<racers.length;j++){
    var a=racers[i],b=racers[j],d2=dist2(a.x,a.z,b.x,b.z);
    if(d2<7.3&&d2>0.001){var d=Math.sqrt(d2),push=(2.7-d)*0.32;
      var ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;
      var aShare=Math.abs(a.speed)<2?0.25:1,bShare=Math.abs(b.speed)<2?0.25:1;
      a.x-=ux*push*aShare;a.z-=uz*push*aShare;b.x+=ux*push*bShare;b.z+=uz*push*bShare;
      if(Math.abs(a.speed)<2||Math.abs(b.speed)<2){
        if(Math.abs(a.speed)>=Math.abs(b.speed))a.speed*=0.74;else b.speed*=0.74;
      }else{var avg=(a.speed+b.speed)/2;
        a.speed=avg+(a.speed-avg)*0.6;b.speed=avg+(b.speed-avg)*0.6;}
    }
  }
  /* ghost recording + delta */
  recT+=dt;
  if(player.total>0&&recT>=0.1){recT=0;
    lapRec.push({t:s.lapTime,x:player.x,z:player.z,y:player.y,yaw:player.yaw,
      prog:player.total%TRACK_L});}
  if(ghostRec&&ghostRec.length>4&&player.total>TRACK_L&&!player.finished){
    var prog=player.total%TRACK_L,lo=0,hi=ghostRec.length-1;
    while(lo<hi){var mid=(lo+hi)>>1;if(ghostRec[mid].prog<prog)lo=mid+1;else hi=mid;}
    s.ghostDelta=s.lapTime-ghostRec[lo].t;
  }else s.ghostDelta=null;
  if(s.raceTime>300&&!s.over){            /* hard clock */
    if(!player.finished){s.finishOrder.push(player);player.finished=true;
      player.finishPos=s.finishOrder.length;}
    endRace();
  }
  /* chase camera heading follows the player smoothly */
  s.camYaw=wrapAng(s.camYaw+wrapAng(player.yaw-s.camYaw)*Math.min(1,4.5*dt));
}
function ghostPose(){
  if(!ghostRec||player.total<=TRACK_L||s.over)return null;
  var t=s.lapTime,lo=0,hi=ghostRec.length-1;
  if(t>ghostRec[hi].t)return null;
  while(lo<hi){var mid=(lo+hi)>>1;if(ghostRec[mid].t<t)lo=mid+1;else hi=mid;}
  var b=ghostRec[lo],a=ghostRec[Math.max(0,lo-1)],f=b.t>a.t?(t-a.t)/(b.t-a.t):0;
  return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,
    yaw:a.yaw+wrapAng(b.yaw-a.yaw)*f};
}

/* ================= WebGL renderer (tumble pattern) ================= */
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
    quad(P(la1,lo1),P(la1,lo2),P(la2,lo2),P(la2,lo1),shade(col,0.92+0.12*Math.sin(la2)));
  }
}
function cone(x,y,z,r,h,col){
  var n=GFX.quality==='low'?8:GFX.quality==='ultra'?16:12;for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],[x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],
        [x,y+h,z],shade(col,i%2?0.94:1));}
}
function ribbon(lat0,lat1,yOff,colFn,stepN){
  for(var i=0;i<N;i+=stepN||1){
    var a=TRACK[i],b=TRACK[(i+(stepN||1))%N];
    quad([a.x+a.nx*lat0,a.y+yOff,a.z+a.nz*lat0],[a.x+a.nx*lat1,a.y+yOff,a.z+a.nz*lat1],
         [b.x+b.nx*lat1,b.y+yOff,b.z+b.nz*lat1],[b.x+b.nx*lat0,b.y+yOff,b.z+b.nz*lat0],
         colFn(i));
  }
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
function kartMesh(x,y,z,yaw,colHex,r,ghost){
  var col=ghost?[0.75,0.85,1]:hex(colHex);
  var ry=-yaw,fx=Math.sin(yaw),fz=Math.cos(yaw),ex=fz,ez=-fx;
  function at(lat,fwd){return[x+ex*lat+fx*fwd,z+ez*lat+fz*fwd];}
  var p;
  var kBounce=r?Math.abs(Math.sin(s.t*9+x))*0.035*Math.min(1,Math.abs(r.speed||0)/24):0;
  var kRoll=r?(r.steerVis||0)*0.16+(r.drift>0?(r.driftDir||0)*0.22:0):0;
  box(x+ex*kRoll,y+0.28+kBounce,z+ez*kRoll,1.9,0.42,3.1,col,ry);    /* body */
  p=at(0,1.75);box(p[0],y+0.22,p[1],1.25,0.34,0.9,shade(col,1.15),ry); /* nose */
  p=at(0,-0.55);box(p[0],y+0.66,p[1],1.15,0.75,0.95,shade(col,0.6),ry); /* seat */
  p=at(0,-1.62);box(p[0],y+1.02,p[1],2.05,0.16,0.55,col,ry);       /* spoiler */
  p=at(-0.8,-1.5);box(p[0],y+0.62,p[1],0.16,0.45,0.16,shade(col,0.5),ry);
  p=at(0.8,-1.5);box(p[0],y+0.62,p[1],0.16,0.45,0.16,shade(col,0.5),ry);
  [[-1.05,1.05],[1.05,1.05],[-1.12,-1.05],[1.12,-1.05]].forEach(function(wp){
    var q=at(wp[0],wp[1]);
    sphere(q[0],y+0.42,q[1],0.46,ghost?col:[0.09,0.09,0.12],1);    /* wheels */
    var wsp=r?(r.wheel||0):0;
    sphere(q[0]+fx*Math.cos(wsp)*0.24,y+0.42+Math.sin(wsp)*0.24,
      q[1]+fz*Math.cos(wsp)*0.24,0.2,ghost?col:shade(col,1.2),1);  /* spinning hub */
  });
  /* driver: procedural pose — lean into steering/drift, head looks into
     the turn, arms work the wheel, bounce + boost squash, item arm raise */
  var P57=r?an57(r,x,y,z,{face:yaw,lookYaw:yaw+(r.steerVis||0)*0.55,
    sprint:r.boost>0,dodge:r.drift>0,attack:r.itemT>0.1,
    interact:r.spin>0}):null;
  var dLean=P57?((r.steerVis||0)*0.34+P57.roll*0.5+(r.drift>0?(r.driftDir||0)*0.3:0)):0;
  var dBounce=P57?(Math.abs(Math.sin(P57.ph*2.2))*0.06*P57.mv+P57.breath*0.02):0;
  var dSquash=P57?(r.boost>0?0.9:P57.squash):1;
  var dFwd=P57?(r.boost>0?-0.16:P57.lean*0.3):0;
  p=at(dLean,-0.35+dFwd);sphere(p[0],y+1.18+dBounce,p[1],0.52,ghost?col:shade(col,0.85),1.15*dSquash);
  var wheelTurn=P57?(r.steerVis||0)*0.8:0;
  [[-1],[1]].forEach(function(pair){
    var side=pair[0];
    var sh=at(dLean+side*0.42,0.02+dFwd);
    var raise=(P57&&side>0)?P57.atk*0.85:0;
    var hand=at(side*0.34+wheelTurn*0.16,0.52-Math.abs(wheelTurn)*0.08);
    limb57(sh[0],y+1.38+dBounce,sh[1],
      (sh[0]+hand[0])/2,y+1.05+dBounce+raise*0.4,(sh[1]+hand[1])/2,0.30,col,ry);
    limb57((sh[0]+hand[0])/2,y+1.05+dBounce+raise*0.4,(sh[1]+hand[1])/2,
      hand[0],y+1.18+dBounce+raise,hand[1],0.26,col,ry);
    sphere(hand[0],y+1.18+dBounce+raise,hand[1],0.17,ghost?col:[0.15,0.15,0.2],1);
  });
  p=at(0,0.55);box(p[0],y+1.12,p[1],0.85,0.12,0.12,ghost?col:[0.15,0.15,0.2],ry+wheelTurn*0.7);
  var headYaw=yaw+(P57?P57.headYaw:0);
  p=at(dLean*1.25,-0.3+dFwd+Math.cos(P57?P57.headYaw:0)*0.06);
  sphere(p[0],y+1.92*dSquash+dBounce,p[1],0.46,ghost?col:[1,0.87,0.72],1);  /* head */
  sphere(p[0]-fx*0.1,y+2.06*dSquash+dBounce,p[1]-fz*0.1,0.5,col,0.82);      /* helmet */
  var vp=at(dLean*1.25+Math.sin(P57?P57.headYaw:0)*0.34,0.1+dFwd);
  box(vp[0],y+1.9*dSquash+dBounce,vp[1],0.72,0.2,0.3,ghost?col:[0.1,0.15,0.25],ry-(P57?P57.headYaw:0)); /* visor */
  if(r&&r.boost>0){                                                /* exhaust flames */
    [-0.45,0.45].forEach(function(lat){var q=at(lat,-2.15-Math.random()*0.7);
      cone(q[0],y+0.3,q[1],0.3,1.1,[1,0.55,0.1]);});
  }
  if(r&&r.drift>0){                                                /* drift sparks */
    var sc=r.driftCharge>=1.5?[1,0.45,0.1]:r.driftCharge>=0.5?[0.3,0.7,1]:[1,0.9,0.4];
    [-1.1,1.1].forEach(function(lat){var q=at(lat,-1.25);
      sphere(q[0],y+0.22,q[1],0.2+Math.random()*0.14,sc,0.7);});
  }
  if(r&&r.shield>0){                                               /* shield rings */
    for(var k=0;k<12;k++){var a=s.t*2.4+k/12*6.283;
      sphere(x+Math.sin(a)*2.1,y+1.15+Math.sin(a*2)*0.55,z+Math.cos(a)*2.1,
        0.17,[0.35,0.8,1],1);}
  }
  /* polish: headlights, racing stripe, idle exhaust glow */
  p=at(-0.55,2.12);sphere(p[0],y+0.42,p[1],0.17,ghost?col:[1,0.95,0.6],1);
  p=at(0.55,2.12);sphere(p[0],y+0.42,p[1],0.17,ghost?col:[1,0.95,0.6],1);
  p=at(0,0.9);box(p[0],y+0.72,p[1],0.5,0.1,1.9,ghost?col:[1,1,1],ry);
  p=at(0,-1.85);sphere(p[0],y+0.35,p[1],0.2,ghost?col:[1,0.6,0.2],1);
  if(r&&r.player&&!ghost)cone(x,y+3.5+Math.sin(s.t*5)*0.14,z,0.36,0.6,[1,0.85,0.2]);
}
var TREES=[];
(function(){for(var i=0;i<90;i++){
  var idx=(i*37)%N,side=i%2?1:-1,lat=side*(13+(i*29)%26),pt=trackPoint(idx,lat);
  TREES.push({x:pt.x,z:pt.z,y:pt.y-0.4,h:3.4+(i%5)*0.8,c:['#16a34a','#22c55e','#15803d','#65a30d'][i%4]});
}})();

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
 gfxSky(player.x,player.z,380,[0.16,0.47,0.90]);
 gfxClouds(player.x,player.z,56,175,[1,1,1],0.78);
 racers.forEach(function(r){gfxBlob(r.x,(r.y||0)+0.06,r.z,1.65);});
 gfxParticles(player.x,(player.y||0)+0.4,player.z,42,8,85,[1,0.9,0.55],0.08,0.5);
 var step=GFX.quality==='low'?3:1;
 for(var i=0;i<TREES.length;i+=step){var tr=TREES[i];
  gfxPuff(tr.x+1.1,tr.y+0.4,tr.z+0.7,0.2,i%2?[1,0.6,0.8]:[1,0.92,0.5],0.95);
  cone(tr.x-1.0,tr.y,tr.z-0.6,0.36,0.85,hex('#2f9e5f'));}
 var ln=GFX.quality==='low'?6:20;
 for(var k=0;k<ln;k++){var a=k*2.399+s.t*0.008,lr=5+(k*13)%19;
  gfxDisc(-6+Math.sin(a)*lr,-0.42,4+Math.cos(a)*lr,1.8+(k%3),[0.9,0.98,1],0.38,2,2.2);}}

function gfxUniforms(){if(!gl)return;gl.useProgram(prog);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 var sway=Math.sin(s.t*0.021)*0.06;
 var sd=[GFXSUN[0]+sway,GFXSUN[1],GFXSUN[2]+Math.cos(s.t*0.017)*0.05];
 var sl=Math.hypot(sd[0],sd[1],sd[2])||1;
 gl.uniform3f(loc.uSun,sd[0]/sl,sd[1]/sl,sd[2]/sl);
 var cp=[camPos?camPos.x:player.x,camPos?camPos.y:player.y+6,camPos?camPos.z:player.z];gl.uniform3f(loc.uCam,cp[0],cp[1],cp[2]);
 gl.uniform1f(loc.uTime,s.t);gl.uniform1f(loc.uPost,GFX.post?1:0);
 
 gl.uniform3f(loc.uFogCol,0.62,0.82,0.96);gl.uniform1f(loc.uFogDen,0.0040);
 gl.uniform3f(loc.uSunCol,1.16,1.03,0.87);gl.uniform3f(loc.uAmb,0.43,0.54,0.68);}
function buildScene(){
  verts=[];
  box(0,-1.6,0,460,1,460,hex('#4ade80'),0);                        /* valley floor */
  sphere(-6,-0.9,4,34,hex('#38bdf8'),0.06);                        /* lake */
  sphere(-6,-0.75,4,27,hex('#7dd3fc'),0.06);
  var i;
  for(i=0;i<12;i++){                                               /* mountains */
    var a=i/12*6.283,mx=Math.sin(a)*(165+(i%3)*26),mz=Math.cos(a)*(165+(i%4)*22);
    cone(mx,-1,mz,34+(i%4)*9,38+(i%5)*9,hex(['#94a3b8','#a5b4fc','#86efac'][i%3]));
    cone(mx,26+(i%5)*9,mz,12+(i%4)*3,13,[1,1,1]);
    gfxMat=[1,0,0.62,2];sphere(mx*0.55,34+(i%4)*4,mz*0.55,7,[1,1,1],0.52); /* clouds */
    sphere(mx*0.55+7,33+(i%4)*4,mz*0.55,5,[1,1,1],0.54);gfxMat=null;
  }
  /* castle on the infield hill */
  cone(18,0,-26,17,9,hex('#65a30d'));
  box(18,7.5,-26,11,9,11,hex('#e2e8f0'),0.4);
  [[12,-32],[24,-32],[12,-20],[24,-20]].forEach(function(tw){
    box(tw[0],6,tw[1],3.4,13,3.4,hex('#cbd5e1'),0);
    cone(tw[0],19,tw[1],2.9,5.5,hex('#7c3aed'));});
  cone(18,16.5,-26,6.5,8,hex('#7c3aed'));
  sphere(18,25.6,-26,0.8,hex('#facc15'),1);
  box(18,9,-20.2,3,5.5,0.6,hex('#78350f'),0.4);
  /* track: grass shoulder, curbs, asphalt, centre dashes */
  ribbon(-ROAD_HALF-2.6,ROAD_HALF+2.6,-0.14,function(){return hex('#22c55e');});
  ribbon(-ROAD_HALF-0.85,-ROAD_HALF,0.015,function(i){return hex(Math.floor(i/3)%2?'#ef4444':'#f8fafc');});
  ribbon(ROAD_HALF,ROAD_HALF+0.85,0.015,function(i){return hex(Math.floor(i/3)%2?'#f8fafc':'#ef4444');});
  ribbon(-ROAD_HALF,ROAD_HALF,0,function(i){return shade(hex('#475569'),0.96+((i>>3)%2)*0.07);});
  ribbon(-0.32,0.32,0.03,function(i){return hex(i%8<4?'#f8fafc':'#475569');});
  /* start line + gantry */
  var st=TRACK[0];
  for(var cx=-3;cx<=3;cx++)for(var cz=0;cz<2;cz++){
    var gp=trackPoint(cz*1,cx*2.1);
    box(gp.x,gp.y+0.03,gp.z,2,0.07,1.7,hex((cx+cz)%2?'#111827':'#ffffff'),-Math.atan2(st.tx,st.tz));
  }
  [-1,1].forEach(function(side){var gp=trackPoint(0,side*(ROAD_HALF+1.6));
    box(gp.x,gp.y,gp.z,0.9,9,0.9,hex('#334155'),0);});
  box(st.x,st.y+8.4,st.z,ROAD_HALF*2+4.4,1.7,1.1,hex('#7c3aed'),-Math.atan2(st.tx,st.tz));
  box(st.x,st.y+8.4,st.z,ROAD_HALF*2+4.4,0.55,1.25,hex('#facc15'),-Math.atan2(st.tx,st.tz));
  /* grandstand + balloons near the start */
  var gs=trackPoint(14,-(ROAD_HALF+11));
  for(i=0;i<4;i++)box(gs.x,gs.y+i*1.1,gs.z-i*1.7,20,1.05,1.8,
    hex(['#38bdf8','#f472b6','#facc15','#4ade80'][i]),-Math.atan2(gs.p.tx,gs.p.tz));
  for(i=0;i<5;i++){var bp=trackPoint(30+i*46,(i%2?1:-1)*24);
    sphere(bp.x,bp.y+19+Math.sin(s.t*0.7+i*2)*1.2,bp.z,3.1,hex(COLORS[i]),1.12);
    box(bp.x,bp.y+15.4+Math.sin(s.t*0.7+i*2)*1.2,bp.z,1.2,1.1,1.2,hex('#92400e'),0);}
  /* polish: flower tufts by trees, lake sparkle, castle banner pennants */
  for(var fl=0;fl<40;fl++){var tr2=TREES[(fl*7)%TREES.length];
    cone(tr2.x+Math.sin(fl*2.4)*2.6,tr2.y,tr2.z+Math.cos(fl*2.4)*2.6,0.4,0.8,
      hex(['#f472b6','#facc15','#ffffff','#a78bfa'][fl%4]));}
  for(var lk=0;lk<16;lk++){var la=lk*2.399,lr=4+(lk*7)%24;
    box(-6+Math.sin(la)*lr,-0.55+Math.sin(s.t*2+lk)*0.06,4+Math.cos(la)*lr,
        2.6,0.08,0.4,hex('#e0f2fe'),la);}
  for(var bn=0;bn<8;bn++){var ba3=bn/8*6.283+s.t*0.35;
    box(18+Math.sin(ba3)*7.5,17.5+Math.sin(s.t*1.8+bn)*0.3,-26+Math.cos(ba3)*7.5,
        1.3,0.5,0.12,hex(bn%2?'#facc15':'#a78bfa'),-ba3);}
  TREES.forEach(function(tr){
    box(tr.x,tr.y,tr.z,0.55,tr.h*0.45,0.55,hex('#92400e'),0);
    cone(tr.x,tr.y+tr.h*0.35,tr.z,tr.h*0.42,tr.h,hex(tr.c));
    cone(tr.x,tr.y+tr.h*0.75,tr.z,tr.h*0.3,tr.h*0.7,shade(hex(tr.c),1.15));
  });
  /* boost pads */
  BOOST_PADS.forEach(function(fr){var idx=Math.floor(fr*N),pt=trackPoint(idx,0);
    box(pt.x,pt.y+0.05,pt.z,8.5,0.1,3.4,hex('#f59e0b'),-Math.atan2(pt.p.tx,pt.p.tz));
    box(pt.x,pt.y+0.1,pt.z,5.5,0.1,1.7,hex('#fde68a'),-Math.atan2(pt.p.tx,pt.p.tz));});
  /* item boxes */
  boxes.forEach(function(b){if(!b.active)return;
    var bob=Math.sin(s.t*3+b.idx)*0.35;
    box(b.x,b.y+0.75+bob,b.z,1.5,1.5,1.5,hex('#f59e0b'),s.t*1.8+b.idx);
    sphere(b.x,b.y+1.5+bob,b.z,0.48,[1,1,1],1);
    box(b.x,b.y+0.75+bob,b.z,1.62,0.3,1.62,hex('#7c3aed'),s.t*1.8+b.idx);
  });
  peels.forEach(function(p){
    cone(p.x,p.y+0.05,p.z,0.85,0.75,hex('#fde047'));
    sphere(p.x,p.y+0.28,p.z,0.42,hex('#fef9c3'),0.7);});
  orbs.forEach(function(o){
    sphere(o.x,o.y,o.z,0.62,hex('#fb923c'),1);
    sphere(o.x,o.y,o.z,0.36,[1,0.95,0.6],1);});
  var gp2=ghostPose();
  if(gp2)kartMesh(gp2.x,gp2.y,gp2.z,gp2.yaw,'#93c5fd',null,true);
  racers.forEach(function(r){kartMesh(r.x,r.y,r.z,r.yaw+(r.drift?r.driftDir*0.38:0),r.color,r,false);});
  if(s.over){                                                      /* confetti */
    for(i=0;i<70;i++){
      var cx2=player.x+Math.sin(i*2.39)*9,cz2=player.z+Math.cos(i*1.71)*9;
      var cy2=player.y+9-((s.t*2.2+i*0.37)%9);
      box(cx2,cy2,cz2,0.34,0.1,0.22,hex(COLORS[i%8]),s.t*3+i);
    }
  }
}
var camPos=null;
function matMVP(){
  var back=player.boost>0?15:13;
  var camX=player.x-Math.sin(s.camYaw)*back,
      camZ=player.z-Math.cos(s.camYaw)*back,
      camY=player.y+6.4+(s.shake>0?Math.sin(s.t*70)*s.shake*0.6:0);
  var tx=player.x+Math.sin(s.camYaw)*9,ty=player.y+1.7,tz=player.z+Math.cos(s.camYaw)*9;
  camPos={x:camX,y:camY,z:camZ,tx:tx,ty:ty,tz:tz};
  var zx=camX-tx,zy=camY-ty,zz=camZ-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  camPos.basis={xx:xx,xy:xy,xz:xz,yx:yx,yy:yy,yz:yz,zx:zx,zy:zy,zz:zz};
  var f=1/Math.tan(player.boost>0?0.72:0.62),asp=960/600,near=0.1,far=520;
  camPos.f=f;camPos.asp=asp;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camX+xy*camY+xz*camZ),-(yx*camX+yy*camY+yz*camZ),-(zx*camX+zy*camY+zz*camZ),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++){
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];}
  return M;
}
function project(x,y,z){
  if(!camPos)return null;
  var b=camPos.basis,dx=x-camPos.x,dy=y-camPos.y,dz=z-camPos.z;
  var vx=b.xx*dx+b.xy*dy+b.xz*dz,vy=b.yx*dx+b.yy*dy+b.yz*dz,vz=b.zx*dx+b.zy*dy+b.zz*dz;
  if(vz>-1)return null;
  return {x:(0.5+ (camPos.f/camPos.asp)*vx/(-vz)/2)*W,
          y:(0.5- camPos.f*vy/(-vz)/2)*H,d:-vz};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();gfxApplySize();
  buildScene();gfxExtras();
  gl.viewport(0,0,glCv.width,glCv.height);
  gl.clearColor(0.5,0.8,0.98,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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

/* ================= HUD overlay ================= */
function panel(x,y,w,h){ctx.fillStyle='rgba(15,23,42,.72)';
  ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fill();}
function drawMinimap(){
  var mx=W-196,my=14,mw=182,mh=150;
  panel(mx,my,mw,mh);
  ctx.fillStyle='#e2e8f0';ctx.font='900 13px Arial';ctx.textAlign='left';
  ctx.fillText('CASTLE VALLEY',mx+12,my+20);
  function mp(x,z){return [mx+mw/2+x*0.72,my+mh/2+8+z*0.62];}
  ctx.strokeStyle='rgba(226,232,240,.9)';ctx.lineWidth=5;ctx.beginPath();
  for(var i=0;i<=N;i+=4){var p=TRACK[i%N],q=mp(p.x,p.z);
    if(i===0)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);}
  ctx.stroke();ctx.lineWidth=1;
  racers.forEach(function(r){var q=mp(r.x,r.z);
    ctx.fillStyle=r.player?'#facc15':r.color;
    ctx.beginPath();ctx.arc(q[0],q[1],r.player?6:4.5,0,6.29);ctx.fill();
    if(r.player){ctx.strokeStyle='#111827';ctx.stroke();}});
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(167,139,250,0.11)');tg.addColorStop(1,'rgba(167,139,250,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(20,24,60,0)');bg.addColorStop(1,'rgba(20,24,60,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(167,139,250,0.20)');sg.addColorStop(1,'rgba(167,139,250,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(20,24,60,0)');vg.addColorStop(0.72,'rgba(20,24,60,0.098)');
    vg.addColorStop(1,'rgba(20,24,60,0.280)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<42;i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=((i*89+s.t*(7+(i%4)*3))%(H+30))-15;
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(250,204,21,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(167,139,250,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(167,139,250,0.85)';ctx.lineWidth=3;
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
    ctx.fillStyle='#0f172a';ctx.font='900 28px Arial';ctx.textAlign='center';
    ctx.fillText('Realm Racers needs WebGL for its 3D circuit.',W/2,H/2);}
  polishQ();
  var pos=positionOf(player);
  ctx.textAlign='left';
  panel(16,14,392,104);
  ctx.fillStyle='#fff';ctx.font='900 27px Arial';
  ctx.fillText('🏎 Realm Racers',32,48);
  ctx.font='900 21px Arial';ctx.fillStyle='#facc15';
  ctx.fillText('POS '+pos+'/8',32,80);
  ctx.fillStyle='#bae6fd';ctx.font='700 19px Arial';
  ctx.fillText('Lap '+player.lap+'/'+LAPS+' · '+fmtT(s.raceTime),130,80);
  ctx.font='700 16px Arial';ctx.fillStyle='#e2e8f0';
  var ghostTxt=s.ghostDelta==null?'Ghost: set a best lap 👻':
    'Ghost '+(s.ghostDelta<=0?'−':'+')+Math.abs(s.ghostDelta).toFixed(1)+'s';
  ctx.fillText('Lap '+fmtT(player.total>0?s.lapTime:null)+' · Best '+fmtT(s.bestLap)+
    ' · '+ghostTxt,32,104);
  /* item slot + speed + drift bar */
  panel(16,H-118,300,102);
  ctx.fillStyle='#fff';ctx.font='900 30px Arial';
  ctx.fillText(Math.round(Math.abs(player.speed)*3.2)+' km/h',32,H-78);
  ctx.font='700 15px Arial';ctx.fillStyle='#bae6fd';
  ctx.fillText(player.offtrack?'OFF-ROAD — slow!':player.boost>0?'BOOST!':
    player.shield>0?'Shield '+player.shield.toFixed(0)+'s':'',170,H-78);
  ctx.fillStyle='rgba(255,255,255,.16)';
  ctx.beginPath();ctx.roundRect(32,H-66,264,13,6);ctx.fill();
  var dc=clamp(player.driftCharge/1.5,0,1);
  ctx.fillStyle=player.driftCharge>=1.5?'#fb923c':player.driftCharge>=0.5?'#38bdf8':'#facc15';
  if(dc>0){ctx.beginPath();ctx.roundRect(32,H-66,264*dc,13,6);ctx.fill();}
  ctx.fillStyle='#e2e8f0';ctx.font='700 13px Arial';
  ctx.fillText('DRIFT — hold Shift in corners, release to boost',32,H-34);
  panel(W-196,H-150,182,134);
  ctx.fillStyle='#fff';ctx.font='900 14px Arial';ctx.fillText('ITEM',W-180,H-124);
  if(player.item){var it=ITEMS[player.item];
    ctx.fillStyle=it.col;ctx.font='900 46px Arial';ctx.textAlign='center';
    ctx.fillText(it.icon,W-105,H-72);
    ctx.fillStyle='#fff';ctx.font='800 17px Arial';
    ctx.fillText(it.name,W-105,H-44);ctx.textAlign='left';
  }else{ctx.fillStyle='rgba(255,255,255,.45)';ctx.font='800 17px Arial';
    ctx.fillText('drive through',W-180,H-88);ctx.fillText('a gold box!',W-180,H-64);}
  /* standings */
  var st=standings();
  panel(W-196,176,182,8*24+34);
  ctx.fillStyle='#fff';ctx.font='900 14px Arial';ctx.fillText('STANDINGS',W-180,198);
  st.forEach(function(r,i){
    ctx.fillStyle=r.color;ctx.beginPath();ctx.arc(W-172,216+i*24,6,0,6.29);ctx.fill();
    ctx.fillStyle=r.player?'#facc15':'#e2e8f0';
    ctx.font=(r.player?'900':'700')+' 15px Arial';
    ctx.fillText((i+1)+'. '+r.name+(r.finished?' 🏁':''),W-160,221+i*24);
  });
  drawMinimap();
  ctx.fillStyle='rgba(255,255,255,.94)';ctx.font='700 15px Arial';
  ctx.fillText('W drive · A/D steer · S brake · Shift drift · Space/E item · R reset',330,H-18);
  /* BOT name labels in 3D */
  ctx.font='800 13px Arial';ctx.textAlign='center';
  racers.forEach(function(r){
    if(r.player)return;
    var pr=project(r.x,r.y+3.4,r.z);
    if(pr&&pr.d<70&&pr.x>0&&pr.x<W&&pr.y>0&&pr.y<H){
      ctx.fillStyle='rgba(15,23,42,.62)';
      var tw=ctx.measureText(r.name).width+14;
      ctx.beginPath();ctx.roundRect(pr.x-tw/2,pr.y-15,tw,20,8);ctx.fill();
      ctx.fillStyle='#fff';ctx.fillText(r.name,pr.x,pr.y);
    }});
  ctx.textAlign='left';
  if(s.phase==='count'){
    ctx.textAlign='center';panel(W/2-230,H/2-118,460,216);
    ctx.fillStyle='#fff';ctx.font='900 42px Arial';
    ctx.fillText('REALM RACERS',W/2,H/2-58);
    ctx.font='700 19px Arial';ctx.fillStyle='#bae6fd';
    ctx.fillText('3 laps vs 7 BOT racers · top 3 = podium',W/2,H/2-24);
    ctx.font='900 76px Arial';ctx.fillStyle='#facc15';
    ctx.fillText(s.count>0.35?String(Math.ceil(s.count)):'GO!',W/2,H/2+58);
    ctx.textAlign='left';
  }else if(s.msgT>0&&s.msg&&!s.over){
    ctx.textAlign='center';ctx.font='900 27px Arial';
    var tw2=ctx.measureText(s.msg).width+44;
    panel(W/2-tw2/2,118,tw2,50);
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,152);ctx.textAlign='left';
  }
  if(s.over){
    ctx.textAlign='center';panel(W/2-270,84,540,432);
    ctx.fillStyle='#fff';ctx.font='900 38px Arial';
    ctx.fillText(s.won?'🏆 PODIUM FINISH!':'🏁 RACE OVER',W/2,140);
    ctx.font='800 20px Arial';ctx.fillStyle='#facc15';
    ctx.fillText('You: '+['1st','2nd','3rd','4th','5th','6th','7th','8th'][player.finishPos-1]+
      ' · +'+s.cupPoints+' cup points · Best lap '+fmtT(s.bestLap),W/2,172);
    /* podium steps */
    var order=s.finishOrder.slice(0,3),heights=[118,84,58],xs=[W/2,W/2-150,W/2+150];
    var slotOf=[0,1,2];
    order.forEach(function(r,i){
      var x=xs[slotOf[i]],top=428-heights[i];
      ctx.fillStyle=['#facc15','#cbd5e1','#d97706'][i];
      ctx.beginPath();ctx.roundRect(x-62,top,124,heights[i],10);ctx.fill();
      ctx.fillStyle='#111827';ctx.font='900 34px Arial';
      ctx.fillText(String(i+1),x,top+44);
      ctx.fillStyle=r.color;ctx.beginPath();ctx.arc(x,top-34,24,0,6.29);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='900 17px Arial';
      ctx.fillText(r.name,x,top-72);
      ctx.font='700 14px Arial';ctx.fillStyle='#bae6fd';
      ctx.fillText('+'+CUP[i]+' pts',x,top-52);
    });
    ctx.fillStyle='#e2e8f0';ctx.font='700 16px Arial';
    var rest=s.finishOrder.slice(3).map(function(r,i){return (i+4)+'. '+r.name;}).join('   ');
    if(rest)ctx.fillText(rest,W/2,478);
    ctx.textAlign='left';
  }
}
hud('Realm Racers — 3 laps vs 7 BOTs. W drive, A/D steer, Shift drift-boost, Space item!');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){
    var tp=trackPoint(player.idx+11,0);
    return {over:s.over,won:s.won,phase:s.phase,webgl:!!gl,
      position:positionOf(player),lap:player.lap,laps:LAPS,
      raceTime:Math.round(s.raceTime*10)/10,lapTime:Math.round(s.lapTime*10)/10,
      bestLap:s.bestLap,ghostDelta:s.ghostDelta==null?null:Math.round(s.ghostDelta*100)/100,
      cupPoints:s.cupPoints,podium:s.podium,
      finished:s.finishOrder.length,trackLength:Math.round(TRACK_L),
      item:player.item,boosts:player.boosts,driftCharge:Math.round(player.driftCharge*100)/100,
      standings:standings().map(function(r){return r.name;}),
      player:{x:Math.round(player.x*10)/10,z:Math.round(player.z*10)/10,
        yaw:Math.round(player.yaw*1000)/1000,speed:Math.round(player.speed*10)/10,
        total:Math.round(player.total),offtrack:player.offtrack},
      target:{x:Math.round(tp.x*10)/10,z:Math.round(tp.z*10)/10}};
  }
};
}};
