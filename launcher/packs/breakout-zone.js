/* Lumiblox 3D game pack breakout-zone v2.1.3 - original code/art (c) Jeffery */
window.__LB_PACK__={id:'breakout-zone',version:'2.1.3',start:function(api){
'use strict';
var CFG={"type":"breakout","title":"Breakout Zone","sky":["#111827","#3f6212"],"ground":"#2c382d","sun":"#e5e7eb","wall":"#374151","props":28,"propColors":["#374151","#4b5563","#365314"],"hud":"Loot {loot}/4 · Ammo {ammo} · HP {hp} · Loot crates, shoot guards, extract at green zone (far corner).","lose":"You did not make extraction. Restart and try again.","spawns":[["crate",-20,-14,1,"#f59e0b",1],["crate",12,-22,1,"#f59e0b",1],["crate",-6,10,1,"#f59e0b",1],["crate",24,16,1,"#f59e0b",1],["crate",0,-34,1,"#f59e0b",1],["crate",30,-30,1,"#f59e0b",1],["guard",-14,-26,45,"#365314",1],["guard",16,-10,45,"#365314",1],["guard",4,20,45,"#365314",1],["guard",28,-34,45,"#365314",1],["guard",-28,18,45,"#365314",1]],"controls":"WASD · click shoot · hold F search crates · H bandage · extract green"};
api=api||{};CFG.sky=CFG.sky||['#1e293b','#475569'];CFG.ground=CFG.ground||'#334155';CFG.sun=CFG.sun||'#fde68a';CFG.wall=CFG.wall||'#475569';CFG.propColors=CFG.propColors&&CFG.propColors.length?CFG.propColors:['#64748b'];CFG.spawns=CFG.spawns||[];CFG.props=CFG.props||0;CFG.hud=CFG.hud||'';CFG.title=CFG.title||'Lumiblox';CFG.lose=CFG.lose||'Game over.';
/* visual quality theme (visual-only): accent/fog/particles/HUD glow */
var Q={accent:'74,222,128',hex:'#4ade80',fog:[58,72,58],part:'190,242,100',mode:'fall',win:'#fde68a',alt:'rgba(74,222,128,.13)',dark:'6,14,8',speck:['rgba(163,230,53,.4)','rgba(253,224,71,.35)','rgba(255,255,255,.3)']};

/* ---- Graphics quality (visual-only): launcher api.graphics wins, else
   localStorage 'lumibloxGraphics56' (JSON object or quality string),
   else High. Presets scale render resolution/DPR cap, shadows, post,
   particle density, detail and fog distance. Gameplay/state untouched. */
var GFX_PRESETS={
 low:{quality:'low',renderScale:.65,dprCap:.85,shadows:false,post:false,particles:.35,detail:0,shadowLayers:1,fogNear:13,fogDen:40},
 medium:{quality:'medium',renderScale:.85,dprCap:1.25,shadows:true,post:true,particles:.7,detail:1,shadowLayers:2,fogNear:17,fogDen:54},
 high:{quality:'high',renderScale:1,dprCap:1.6,shadows:true,post:true,particles:1,detail:2,shadowLayers:3,fogNear:21,fogDen:68},
 ultra:{quality:'ultra',renderScale:1.15,dprCap:2,shadows:true,post:true,particles:1.6,detail:3,shadowLayers:4,fogNear:25,fogDen:84}};
function gfxResolve(){
 var src=null;
 try{if(api&&api.graphics&&typeof api.graphics==='object')src=api.graphics}catch(e){}
 if(!src){try{
   var raw=(typeof localStorage!=='undefined'&&localStorage.getItem)
     ?localStorage.getItem('lumibloxGraphics56'):null;
   if(raw){try{var parsed=JSON.parse(raw);
       src=(parsed&&typeof parsed==='object')
         ?(parsed.graphics&&typeof parsed.graphics==='object'?parsed.graphics:parsed)
         :{quality:String(parsed)};
     }catch(e2){src={quality:String(raw)}}}
 }catch(e){}}
 src=src||{};
 var q=String(src.quality||'high').toLowerCase();
 if(!GFX_PRESETS[q])q='high';
 var base=GFX_PRESETS[q],g={quality:q};
 g.renderScale=(typeof src.renderScale==='number'&&isFinite(src.renderScale))
   ?Math.max(.4,Math.min(2,src.renderScale)):base.renderScale;
 g.dprCap=base.dprCap;
 g.shadows=(typeof src.shadows==='boolean')?src.shadows:base.shadows;
 g.post=(typeof src.post==='boolean')?src.post:base.post;
 var pm=(typeof src.particles==='number'&&isFinite(src.particles))?src.particles:base.particles;
 if(pm>3)pm=pm/50; /* tolerate a raw particle count as well as a multiplier */
 g.particles=Math.max(0,Math.min(2.5,pm));
 g.detail=base.detail;g.shadowLayers=base.shadowLayers;
 g.fogNear=base.fogNear;g.fogDen=base.fogDen;
 g.sig=q+'|'+g.renderScale+'|'+g.shadows+'|'+g.post+'|'+g.particles;
 return g;
}
var GFX=gfxResolve();
function gfxRefresh(){var next=gfxResolve();
 if(next.sig!==GFX.sig){GFX=next;fitCanvas();return true}return false}
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}},ctx=cv.getContext&&cv.getContext('2d');
var W=(cv.width>0&&isFinite(cv.width))?cv.width:960,H=(cv.height>0&&isFinite(cv.height))?cv.height:600;
var keys=api.keys||{},mouse=api.mouse||{x:W/2,y:H/2,down:false};
if(!isFinite(mouse.x))mouse.x=W/2;if(!isFinite(mouse.y))mouse.y=H/2;
// Resize-aware canvas: when the launcher goes fullscreen (CSS box fills the
// window) the backing store follows the displayed size x DPR (capped), so the
// game is sharp at any resolution instead of a stretched 960x600. In a normal
// window it tracks the canvas box the same way; headless stubs keep 960x600.
function fitCanvas(){
 try{
  var fs=typeof document!=='undefined'&&document.fullscreenElement;
  if(cv.style){if(fs){cv.style.width='100vw';cv.style.height='100vh';cv.style.display='block'}else if(cv.style.width==='100vw'){cv.style.width='';cv.style.height='';cv.style.display=''}}
  var cw=cv.clientWidth||0,ch=cv.clientHeight||0;
  if((!cw||!ch)&&fs&&typeof window!=='undefined'){cw=window.innerWidth||0;ch=window.innerHeight||0}
  if(cw>80&&ch>80){
   var dpr=Math.min(GFX.dprCap,(typeof window!=='undefined'&&window.devicePixelRatio)||1);
   var scale=Math.max(.4,Math.min(2.25,GFX.renderScale*dpr));
   var tw=Math.max(320,Math.min(2560,Math.round(cw*scale))),th=Math.max(240,Math.min(1600,Math.round(ch*scale)));
   if(Math.abs(tw-cv.width)>2||Math.abs(th-cv.height)>2){cv.width=tw;cv.height=th}
  }
  if(cv.width>0&&isFinite(cv.width))W=cv.width;if(cv.height>0&&isFinite(cv.height))H=cv.height;
 }catch(e){/* keep last good size */}
}
function clearInput(){for(var k in keys)keys[k]=false;mouse.down=false;if(typeof s!=='undefined'&&s)s.prev={}}
var _listeners=[];
function onWin(ev,fn){try{if(typeof window!=='undefined'&&window.addEventListener){window.addEventListener(ev,fn);_listeners.push([ev,fn])}}catch(e){}}
onWin('resize',fitCanvas);onWin('fullscreenchange',fitCanvas);
onWin('blur',clearInput); // no stuck WASD/shooting after alt-tab or fullscreen toggle
try{if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',function(){if(document.hidden)clearInput()})}catch(e){}
fitCanvas();
var s={t:0,over:false,won:false,msg:'',yaw:0,pitch:.32,hp:100,score:0,cd:0,ammo:30,o2:60,loot:0,wood:0,ore:0,scrap:0,fuel:0,sword:false,repaired:false,progress:0,time:180,goals:[0,0],zone:46,shake:0};
var p={x:0,z:18,y:0,vy:0,a:Math.PI};
var ents=[],props=[],shots=[],parts=[];
function rnd(a,b){return a+Math.random()*(b-a)}
var _seed=[...String(CFG.type||'game')].reduce(function(a,c){return a+c.charCodeAt(0)*7},12345);
function srnd(a,b){_seed=(_seed*1103515245+12345)%2147483648;return a+(_seed/2147483648)*(b-a)} // stable designed layout, same every run
function fin(v,d){return (typeof v==='number'&&isFinite(v))?v:d}
function clamp(v,a,b){return Math.max(a,Math.min(b,fin(v,a)))}
function d2(a,b){return Math.hypot(fin(a.x,0)-fin(b.x,0),fin(a.z,0)-fin(b.z,0))}
function addProp(x,z,w,h,d,c,kind){props.push({x:fin(x,0),z:fin(z,0),w:Math.max(.2,fin(w,2)),h:Math.max(.1,fin(h,2)),d:Math.max(.2,fin(d,2)),c:c||'#64748b',kind:kind||'block'})}
function addEnt(kind,x,z,hp,c,sc){ents.push({kind:kind,x:x,z:z,hp:hp,maxhp:hp,c:c,sc:sc||1,cd:rnd(.5,1.5),done:false,name:kind==='bot'||kind==='guard'||kind==='ghoul'?'BOT':''})}
// world dressing per theme: far skyline ring (depth), mid props, near detail
var OUTDOOR=['bloxnite','emberfall','deadbound','summit'].indexOf(CFG.type)>=0;
for(var i=0;i<34;i++){var a=i/34*Math.PI*2,rr=CFG.type==='turbo'?62:56+srnd(-3,5);addProp(Math.cos(a)*rr,Math.sin(a)*rr,srnd(4,8),srnd(5,CFG.type==='turbo'?10:16),srnd(4,8),CFG.wall,CFG.type==='turbo'?'stand':'tower')}
for(var j=0;j<CFG.props+14;j++){var px=srnd(-44,44),pz=srnd(-44,44);if(Math.hypot(px,pz-18)<9)continue; // keep spawn clear
 var kind=OUTDOOR&&j%3===0?'tree':(j%4===1?'house':(j%4===3?'rock':'block'));
 addProp(px,pz,srnd(2,5.5),kind==='tree'?srnd(3,5):srnd(1.5,6.5),srnd(2,5.5),CFG.propColors[j%CFG.propColors.length],kind)}
for(var j2=0;j2<36;j2++){var qx=srnd(-48,48),qz=srnd(-48,48);addProp(qx,qz,srnd(.5,1.4),srnd(.4,1.2),srnd(.5,1.4),CFG.propColors[j2%CFG.propColors.length],OUTDOOR?'tuft':'debris')}
// signature set pieces per game (original layouts, genre-matched)
if(CFG.type==='bloxnite'){addProp(-30,-30,12,9,10,'#7c2d12','house');addProp(30,-26,10,12,10,'#475569','tower');addProp(0,-44,16,6,8,'#365314','house')}
if(CFG.type==='summit'){addProp(-34,-34,5,18,5,'#0f766e','tower');addProp(34,-34,5,18,5,'#0f766e','tower');addProp(0,-40,20,7,6,'#334155','house')}
if(CFG.type==='emberfall'){addProp(0,-14,10,1,10,'#a16207','plaza');addProp(-16,-30,8,5,6,'#7f1d1d','house');addProp(18,-32,8,5,6,'#78350f','house')}
if(CFG.type==='breakout'){addProp(-32,-32,14,8,10,'#374151','house');addProp(32,28,14,8,10,'#1f2937','house');addProp(-6,-40,18,6,7,'#365314','block')}
if(CFG.type==='astra'){addProp(-36,-20,8,16,8,'#831843','tower');addProp(36,-20,8,16,8,'#7c3aed','tower');addProp(0,-46,26,10,8,'#312e81','house')}
if(CFG.type==='driftbreath'){addProp(-36,-36,12,5,9,'#475569','debris');addProp(28,30,10,7,8,'#0369a1','tower');addProp(-30,26,9,4,7,'#64748b','debris')}
if(CFG.type==='deadbound'){addProp(24,-30,12,8,9,'#78350f','house');addProp(-24,-34,10,7,8,'#57534e','house');addProp(36,18,4,15,4,'#44403c','tower')}
CFG.spawns.forEach(function(sp){addEnt(sp[0],sp[1],sp[2],sp[3],sp[4],sp[5])});
if(CFG.type==='turbo'){p.x=-26;p.z=0;p.a=0}
if(CFG.type==='deadbound'){p.x=-30;p.z=8}
var ball={x:0,z:0,vx:0,vz:0},botCar={x:26,z:0,vx:0,vz:0,a:Math.PI};
var boss=null;ents.forEach(function(e){if(e.kind==='boss')boss=e});
// ---- v2.5.32 reference-matched systems (original assets/names) ----
s.shield=(CFG.type==='bloxnite'||CFG.type==='summit')?50:0;s.mats=60;s.weapon=0;s.reserve=90;s.reload=0;s.boost=45;s.count=CFG.type==='turbo'?3.2:0;s.intro=2.2;s.banner='';s.bannerT=0;s.feed=[];s.dnums=[];s.prev={};s.sp=2;s.stagger=0;s.party=0;s.ult=35;s.tac=0;s.evo=1;s.dmgDealt=0;s.cash=25;s.bonds=0;s.dist=0;s.throttle=0;s.day=1;s.stamina=100;s.bleed=false;s.lootVal=0;s.search=0;s.food=80;s.water=80;s.silver=40;s.destiny=0;s.mount=false;s.glide=CFG.type==='bloxnite'?3:0;s.ping=null;s.combo=0;s.kills=0;s.ballcam=true;s.overtime=false;s.hitT=0;s.dashCd=0;s.bossPhase=false;s.camYaw=0;s.padT={};s.botRespawn=0;s.warned={};s.speedo=0;s.objT=0;s.zoneT=25;s.legend=['Vex (dash)','Mira (heal)','Odo (smoke)'][Math.floor(Math.random()*3)];
var WEAPONS={bloxnite:[['Rifle',18,.16],['Shotgun',42,.7],['Sniper',70,1.1]],summit:[['R-99 style SMG',13,.09],['Flatline style Rifle',20,.18]],breakout:[['AR',24,.14],['Shotgun',48,.8]],deadbound:[['Revolver',30,.4],['Rifle',45,.8],['Bat',55,.5]]};
function feed(t){s.feed.unshift(t);s.feed=s.feed.slice(0,4)}
function banner(t,sec){s.banner=t;s.bannerT=sec||2.4}
function pressed(k){var v=!!keys[k]&&!s.prev[k];return v}
function dmgNum(x,z,n){s.dnums.push({x:x,z:z,n:Math.round(n),t:0})}
if(CFG.type==='bloxnite'){banner('DROP! Glide to the island',3);feed('Storm forming…')}
if(CFG.type==='summit'){banner('Champion Squad: BOT-7',3);feed('Legend: '+s.legend)}
if(CFG.type==='turbo')banner('Kickoff!',1);
if(CFG.type==='deadbound')banner('Fuel the train — reach 10,000m',3);
if(CFG.type==='astra')banner('Party of 4 — stagger the boss!',3);
if(CFG.type==='emberfall')banner('Yellow zone — gather & craft',3);
if(CFG.type==='breakout')banner('Raid started — extract with loot',3);
if(CFG.type==='driftbreath')banner('Objective: repair the pod',3);
// friendly squad / party / hen
if(CFG.type==='summit'){addEnt('ally',-4,22,80,'#38bdf8',1);addEnt('ally',4,22,80,'#f472b6',1)}
if(CFG.type==='astra'){addEnt('ally',-5,20,90,'#f59e0b',1);addEnt('ally',0,23,90,'#38bdf8',1);addEnt('ally',5,20,90,'#a78bfa',1)}
if(CFG.type==='driftbreath')addEnt('hen',3,20,20,'#f8fafc',.6);
// boost pads / ziplines / conveyor dressing as pickups
if(CFG.type==='turbo'){[[-40,-24],[40,-24],[-40,24],[40,24],[0,-24],[0,24]].forEach(function(q){addEnt('pad',q[0],q[1],1,'#f59e0b',1)})}
function stepExtra(dt){
 s.bannerT=Math.max(0,s.bannerT-dt);s.hitT=Math.max(0,s.hitT-dt);s.dashCd=Math.max(0,s.dashCd-dt);
 if((CFG.type==='summit'||CFG.type==='astra')&&pressed('shift')&&s.dashCd<=0){s.dashCd=2.2;p.x+=-Math.sin(s.yaw)*9;p.z+=-Math.cos(s.yaw)*9;p.x=clamp(p.x,-48,48);p.z=clamp(p.z,-48,48);burst(p.x,p.z,'#7dd3fc');feed(CFG.type==='summit'?'Slide!':'Dodge!')}
 if(CFG.type==='astra'&&boss&&!s.bossPhase&&boss.hp>0&&boss.hp<boss.maxhp*.5){s.bossPhase=true;banner('Boss enraged — finish it!',2);s.stagger=Math.min(100,s.stagger+20)}
 if(CFG.type==='driftbreath'&&s.o2<15&&!s.warned.o2){s.warned.o2=true;banner('LOW OXYGEN!',1.8);feed('Find an O2 tank or craft (C)')}
 if((CFG.type==='bloxnite'||CFG.type==='summit')&&s.zone<26&&!s.warned.zone){s.warned.zone=true;feed('Final zone — stay inside!')}s.reload=Math.max(0,s.reload-dt);s.tac=Math.max(0,s.tac-dt);
 s.dnums=s.dnums.filter(function(d){d.t+=dt;return d.t<.9});
 var W=WEAPONS[CFG.type];
 if(W){for(var wi=0;wi<W.length;wi++)if(pressed(String(wi+1))){s.weapon=wi;feed(W[wi][0]+' equipped')}
  if(pressed('r')&&s.ammo<W[s.weapon][0].length+24&&s.reserve>0){s.reload=1.1;var take=Math.min(30-s.ammo,s.reserve);s.ammo+=take;s.reserve-=take;feed('Reloading…')}}
 if(s.intro>0){s.intro-=dt;if(CFG.type!=='turbo'&&s.glide<=0){/* menu moment, world still ticks below */}}
 if(CFG.type==='bloxnite'){
   if(s.glide>0){s.glide-=dt;p.y=Math.max(0,s.glide*4);if(s.glide<=0)banner('Loot up! Storm in 25s',2)}
   if(pressed('f')&&s.mats>=10){s.mats-=10;addProp(p.x-Math.sin(s.yaw)*5,p.z-Math.cos(s.yaw)*5,6,5,1,'#b45309');feed('Wall built (-10 mats)')}
   if(pressed('g')&&s.mats>=10){s.mats-=10;addProp(p.x-Math.sin(s.yaw)*5,p.z-Math.cos(s.yaw)*5,6,2.5,6,'#92400e');feed('Ramp built (-10 mats)')}
   if(keys.shift&&keys[' '])p.x+=-Math.sin(s.yaw)*10*dt; // slide burst
   s.zoneT-=dt;if(s.zoneT<0){s.zoneT=25;banner('Storm shrinking!',2)}
 }
 if(CFG.type==='turbo'){
   if(s.count>0){s.count-=dt;p.vx=0;p.vz=0;botCar.vx=0;botCar.vz=0;ball.vx=0;ball.vz=0;if(s.count<=0)banner('GO!',1)}
   if(keys.shift&&s.boost>0){s.boost=Math.max(0,s.boost-32*dt);p.vx+=Math.cos(p.a)*38*dt;p.vz+=Math.sin(p.a)*38*dt;burst(p.x-Math.cos(p.a)*3,p.z-Math.sin(p.a)*3,'#f97316')}
   if(pressed(' ')){p.vx+=Math.cos(p.a)*16;p.vz+=Math.sin(p.a)*16;banner('Flip!',.7)}
   if(pressed('c')){s.ballcam=!s.ballcam;feed('Ball cam '+(s.ballcam?'ON':'OFF'))}
   ents.forEach(function(e,ei){if(e.kind==='pad'){if(e.done){s.padT[ei]=(s.padT[ei]||6)-dt;if(s.padT[ei]<=0)e.done=false}else if(d2(e,p)<3.4){e.done=true;s.padT[ei]=6;s.boost=Math.min(100,s.boost+45);feed('+Boost');burst(e.x,e.z,'#f59e0b')}}});
   if(s.botRespawn>0){s.botRespawn-=dt;botCar.vx=0;botCar.vz=0}else if(Math.hypot(p.vx||0,p.vz||0)>34&&Math.hypot(p.x-botCar.x,p.z-botCar.z)<4){burst(botCar.x,botCar.z,'#f97316');botCar.x=40;botCar.z=20;botCar.vx=0;botCar.vz=0;s.botRespawn=2.5;banner('DEMOLITION!',1.6)}
   if(s.time<=0&&s.goals[0]===s.goals[1]&&!s.overtime){s.overtime=true;s.time=30;banner('OVERTIME — golden goal!',2.5)}
 }
 if(CFG.type==='summit'){
   if(pressed('q')&&s.tac<=0){s.tac=6;if(s.legend.indexOf('Vex')===0){p.x+=-Math.sin(s.yaw)*12;p.z+=-Math.cos(s.yaw)*12;feed('Tactical: dash')}else if(s.legend.indexOf('Mira')===0){s.hp=Math.min(100,s.hp+30);feed('Tactical: heal drone')}else{s.shield=Math.min(100,s.shield+40);feed('Tactical: smoke shield')}}
   s.ult=Math.min(100,s.ult+dt*2.2);
   if(pressed('z')&&s.ult>=100){s.ult=0;banner('ULTIMATE!',1.6);ents.forEach(function(e){if(e.kind==='bot'&&d2(e,p)<26)e.hp-=55})}
   if(pressed('x')){s.ping={x:p.x-Math.sin(s.yaw)*24,z:p.z-Math.cos(s.yaw)*24};feed('Ping: enemy there!')}
   if(s.dmgDealt>120&&s.evo<2){s.evo=2;s.shield=Math.min(100,s.shield+25);banner('EVO shield level 2!',2)}
   ents.forEach(function(e){if(e.kind==='ally'&&e.hp>0){var d=d2(e,p);if(d>9){e.x+=(p.x-e.x)/d*11*dt;e.z+=(p.z-e.z)/d*11*dt}if(e.cd<=0){var t=null;ents.forEach(function(b){if(b.kind==='bot'&&b.hp>0&&(!t||d2(b,e)<d2(t,e)))t=b});if(t&&d2(t,e)<36){shoot(t.x,t.z,9,true,50);e.cd=1.1}}}});
 }
 if(CFG.type==='emberfall'){
   if(pressed('m')){s.mount=!s.mount;feed(s.mount?'Mounted (+speed)':'Dismounted')}
   if(pressed('1')&&s.cd<=0){s.cd=.8;ents.forEach(function(e){if(e.kind==='slime'&&d2(e,p)<8)e.hp-=35});burst(p.x,p.z,'#fde68a');feed('Whirlwind')}
   if(pressed('2')&&s.cd<=0){s.cd=2;s.hp=Math.min(100,s.hp+25);feed('Heal')}
   if(pressed('3')&&s.cd<=0){s.cd=3;p.x+=-Math.sin(s.yaw)*10;p.z+=-Math.cos(s.yaw)*10;feed('Blink')}
   s.destiny=Math.min(100,s.wood*12+s.ore*16+s.kills*18+(s.sword?25:0));
   if(mouse.down&&mouse.y<520){/* click-to-move assist toward cursor side */}
 }
 if(CFG.type==='breakout'){
   if(keys.shift){s.stamina=Math.max(0,s.stamina-22*dt)}else s.stamina=Math.min(100,s.stamina+14*dt);
   if(s.bleed){s.hp-=1.6*dt;if(pressed('h')){s.bleed=false;s.hp=Math.min(100,s.hp+18);feed('Bandaged')}}else if(pressed('h')&&s.hp<100&&s.tac<=0){s.tac=5;s.hp=Math.min(100,s.hp+12);feed('Bandage +12')}
   var nearCrate=ents.some(function(e){return e.kind==='crate'&&!e.done&&d2(e,p)<4});
   if(nearCrate&&keys.f){s.search+=dt;if(s.search>1.2){s.search=0;s.lootVal+=rnd(4000,18000)|0;feed('Searched: +loot value')}}else s.search=Math.max(0,s.search-dt);
   s.time-=dt;if(s.time<=0&&!s.over)lose('Raid timer ended — you did not extract.');
 }
 if(CFG.type==='astra'){
   s.sp=Math.min(3,s.sp+dt*.14);
   for(var pi=0;pi<4;pi++)if(pressed(String(pi+1))){s.party=pi;feed('Operator '+(pi+1)+' active')}
   if(pressed('e')&&s.sp>=1){s.sp-=1;var ax=p.x-Math.sin(s.yaw)*26,az=p.z-Math.cos(s.yaw)*26;shoot(ax,az,42,true,62);s.stagger+=28;feed('Battle skill (-1 SP)')}
   if(s.stagger>=100&&boss&&boss.hp>0){s.stagger=0;boss.hp-=90;s.sp=Math.min(3,s.sp+1);banner('FINISHER! +SP',1.8);burst(boss.x,boss.z,'#f59e0b')}
   s.ult=Math.min(100,s.ult+dt*3);
   if(pressed('q')&&s.ult>=100){s.ult=0;banner('ULTIMATE!',1.6);ents.forEach(function(e){if((e.kind==='boss'||e.kind==='slime')&&d2(e,p)<30)e.hp-=80})}
   ents.forEach(function(e){if(e.kind==='ally'&&e.hp>0){var d=d2(e,p);if(d>8){e.x+=(p.x-e.x)/d*10*dt;e.z+=(p.z-e.z)/d*10*dt}if(boss&&boss.hp>0&&e.cd<=0&&d2(boss,e)<34){shoot(boss.x,boss.z,7,true,55);e.cd=1.3}}});
 }
 if(CFG.type==='driftbreath'){
   s.food=Math.max(0,s.food-dt*.35);s.water=Math.max(0,s.water-dt*.45);
   if(p.x<-30&&p.z<-30){s.hp-=3*dt;if(Math.floor(s.t)%4===0)feed('RADIATION — get out!')}
   if(pressed('c')&&s.scrap>=1){s.scrap--;s.o2=Math.min(90,s.o2+30);feed('Crafted O2 candle')}
   var hen=null;ents.forEach(function(e){if(e.kind==='hen')hen=e});
   if(hen){var hd=d2(hen,p);if(hd>5){hen.x+=(p.x-hen.x)/hd*8*dt;hen.z+=(p.z-hen.z)/hd*8*dt}}
 }
 if(CFG.type==='deadbound'){
   if(pressed('t')){s.throttle=(s.throttle+1)%4;feed('Throttle '+s.throttle+'/3')}
   var spd=s.throttle*(s.fuel>=2?7:2.5);s.dist+=spd*dt*9;s.progress=Math.min(100,s.dist/100);
   s.day=(s.t%90)/90; // day/night cycle
   if(Math.floor(s.dist/900)>Math.floor((s.dist-spd*dt*9)/900)&&s.dist>100){banner('Town ahead — loot & refuel!',2.4);s.cash+=15}
   if(s.throttle>0&&Math.random()<dt*6)burst(-44,0,'#a8a29e');
   if(s.dist>=10000)win(60,'End of the line reached. You win!');
 }
 // shield absorbs first
 if(s.shield>0&&s._lastHp!==undefined&&s.hp<s._lastHp){var absorbed=Math.min(s.shield,s._lastHp-s.hp);s.shield-=absorbed;s.hp+=absorbed}
 s._lastHp=s.hp;
 for(var k in keys)s.prev[k]=keys[k];
}
function panel(x,y,w,h){ctx.fillStyle='rgba(6,10,20,.80)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,10);else ctx.rect(x,y,w,h);ctx.fill();ctx.strokeStyle='rgba('+Q.accent+',.55)';ctx.lineWidth=1.5;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+10,y+1.5);ctx.lineTo(x+w-10,y+1.5);ctx.stroke()}
function bar(x,y,w,h,v,max,c,label){v=fin(v,0);max=Math.max(1,fin(max,1));var fw=w*Math.max(0,Math.min(1,v/max));ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(x,y,w,h);ctx.fillStyle=c;ctx.fillRect(x,y,fw,h);ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(x,y,fw,Math.max(2,h*.38));ctx.strokeStyle='rgba(255,255,255,.45)';ctx.strokeRect(x+.5,y+.5,w-1,h-1);ctx.font='bold 12px Arial';ctx.textAlign='left';ctx.fillStyle='rgba(0,0,0,.8)';ctx.fillText(label,x+7,y+h-3);ctx.fillStyle='#fff';ctx.fillText(label,x+6,y+h-4)}
function minimap(x,y,sz){panel(x,y,sz,sz+18);ctx.fillStyle='rgba(10,26,20,.85)';ctx.fillRect(x+6,y+6,sz-12,sz-12);ctx.strokeStyle='rgba('+Q.accent+',.35)';ctx.lineWidth=1;for(var mg=1;mg<4;mg++){ctx.beginPath();ctx.moveTo(x+6+(sz-12)*mg/4,y+6);ctx.lineTo(x+6+(sz-12)*mg/4,y+sz-6);ctx.stroke();ctx.beginPath();ctx.moveTo(x+6,y+6+(sz-12)*mg/4);ctx.lineTo(x+sz-6,y+6+(sz-12)*mg/4);ctx.stroke()}ctx.strokeStyle='rgba('+Q.accent+',.8)';ctx.strokeRect(x+6.5,y+6.5,sz-13,sz-13);
 if(CFG.type==='bloxnite'||CFG.type==='summit'){ctx.strokeStyle='#c084fc';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+sz/2,y+sz/2,s.zone/100*(sz-12),0,7);ctx.stroke()}
 ents.forEach(function(e){if(e.hp<=0||e.done)return;ctx.fillStyle=e.kind==='bot'||e.kind==='guard'||e.kind==='ghoul'?'#ef4444':e.kind==='ally'?'#38bdf8':'#fbbf24';ctx.fillRect(x+sz/2+e.x/100*(sz-12)-2,y+sz/2+e.z/100*(sz-12)-2,4,4)});
 var mx=x+sz/2+p.x/100*(sz-12),my=y+sz/2+p.z/100*(sz-12);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx-Math.sin(s.yaw)*11,my-Math.cos(s.yaw)*11);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(mx,my,4,0,7);ctx.fill();if(s.ping){ctx.fillStyle='#fde68a';ctx.beginPath();ctx.arc(x+sz/2+s.ping.x/100*(sz-12),y+sz/2+s.ping.z/100*(sz-12),4,0,7);ctx.fill()}
 ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText(CFG.type==='emberfall'?'YELLOW ZONE':CFG.type==='breakout'?'RAID MAP':'MAP',x+sz/2,y+sz+13)}
function slots(x,y,items,sel){items.forEach(function(it,i){panel(x+i*76,y,68,52);if(i===sel){ctx.fillStyle='rgba('+Q.accent+',.22)';ctx.fillRect(x+i*76+2,y+2,64,48);ctx.strokeStyle=Q.hex;ctx.lineWidth=3;ctx.strokeRect(x+i*76+2,y+2,64,48)}ctx.fillStyle='#fff';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText(it[0],x+i*76+34,y+22);ctx.font='11px Arial';ctx.fillText(it[1],x+i*76+34,y+40)})}
/* screen-space polish: themed fog wash, sun glow, ambient particles, accent frame */
function polishQ(){
 try{
  if(GFX.post){
   var tg=ctx.createLinearGradient(0,0,0,H*.44);
   tg.addColorStop(0,'rgba('+Q.accent+',.14)');tg.addColorStop(1,'rgba('+Q.accent+',0)');
   ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*.44);
   var bg=ctx.createLinearGradient(0,H*.76,0,H);
   bg.addColorStop(0,'rgba('+Q.dark+',0)');bg.addColorStop(1,'rgba('+Q.dark+',.20)');
   ctx.fillStyle=bg;ctx.fillRect(0,H*.76,W,H*.24);
  }
  /* ambient themed particles, density scaled by graphics quality */
  var pCount=Math.round(44*GFX.particles);
  for(var i=0;i<pCount;i++){
    var sp=6+(i%5)*3.4,px=((i*173+s.t*sp)%(W+48))-24,py,tw=.35+.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
    ctx.globalAlpha=.12+.46*tw;ctx.fillStyle=i%4===0?'#ffffff':'rgba('+Q.part+',1)';
    if(Q.mode==='streak'){py=(i*89)%Math.max(1,H);ctx.fillRect(px,py,16+(i%4)*9,2);}
    else{py=Q.mode==='rise'?H-(((i*89+s.t*(10+(i%4)*4.5))%(H+30)))
                           :(((i*89+s.t*(8+(i%4)*3.5))%(H+30))-15)+Math.sin(s.t+i)*6;
      ctx.beginPath();ctx.arc(px,py,.9+(i%3)*.85,0,6.29);ctx.fill();}
  }
  ctx.globalAlpha=1;
  if(GFX.post){
   ctx.strokeStyle='rgba('+Q.accent+',.34)';ctx.lineWidth=2;ctx.strokeRect(1,1,W-2,H-2);
   ctx.strokeStyle='rgba('+Q.accent+',.85)';ctx.lineWidth=3;
   [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]].forEach(function(cn){
     ctx.beginPath();ctx.moveTo(cn[0]+cn[2]*26,cn[1]+cn[3]*1);
     ctx.lineTo(cn[0]+cn[2]*1,cn[1]+cn[3]*1);
     ctx.lineTo(cn[0]+cn[2]*1,cn[1]+cn[3]*26);ctx.stroke();});
  }
 }catch(e){}
}
function drawExtra(){
 // compass
 if(['bloxnite','summit','breakout','deadbound'].indexOf(CFG.type)>=0){panel(W/2-150,14,300,26);ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='center';var dirs=['N','NE','E','SE','S','SW','W','NW'];for(var ci=-2;ci<=2;ci++){var di=((Math.round(-s.yaw/(Math.PI/4))+ci)%8+8)%8;ctx.fillText(dirs[di],W/2+ci*58,32)}}
 // killfeed
 ctx.font='12px Arial';ctx.textAlign='right';s.feed.forEach(function(f,i){ctx.fillStyle='rgba(6,10,20,.72)';var w=ctx.measureText(f).width+14;ctx.fillRect(W-w-16,326+i*22,w,19);ctx.fillStyle=Q.hex;ctx.fillRect(W-w-16,326+i*22,3,19);ctx.fillStyle='#fff';ctx.fillText(f,W-23,340+i*22)});
 if(CFG.type!=='turbo')minimap(W-168,150,148);
 if(CFG.type==='bloxnite'){
   panel(20,H-118,300,96);bar(34,H-104,260,18,s.shield,100,'#38bdf8','Shield '+Math.ceil(s.shield));bar(34,H-78,260,18,s.hp,100,'#22c55e','Health '+Math.ceil(s.hp));
   ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.fillText('Mats '+s.mats+'  ·  F wall · G ramp · harvest trees',34,H-34);
   slots(W-420,H-86,WEAPONS.bloxnite.map(function(w,i){return[w[0],i===s.weapon?s.ammo+' / '+s.reserve:'']}),s.weapon);
   panel(W-168,58,148,44);ctx.fillStyle='#fff';ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.fillText(ents.filter(function(e){return e.kind==='bot'&&e.hp>0}).length+1+' left · '+s.kills+' elim',W-94,86);
 }
 if(CFG.type==='turbo'){
   panel(W/2-190,14,380,54);ctx.font='900 30px Arial';ctx.textAlign='center';ctx.fillStyle='#38bdf8';ctx.fillText(s.goals[0],W/2-110,52);ctx.fillStyle='#fff';ctx.fillText(Math.floor(Math.max(0,s.time)/60)+':'+('0'+Math.floor(Math.max(0,s.time)%60)).slice(-2),W/2,52);ctx.fillStyle='#fb923c';ctx.fillText(s.goals[1],W/2+110,52);
   ctx.beginPath();ctx.arc(W-96,H-96,62,0,7);ctx.fillStyle='rgba(8,12,24,.78)';ctx.fill();ctx.beginPath();ctx.arc(W-96,H-96,54,-Math.PI/2,-Math.PI/2+Math.PI*2*s.boost/100);ctx.strokeStyle='#f97316';ctx.lineWidth=10;ctx.stroke();
   ctx.fillStyle='#fff';ctx.font='900 30px Arial';ctx.fillText(Math.round(s.boost),W-96,H-86);ctx.font='bold 11px Arial';ctx.fillText('BOOST',W-96,H-64);
   ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.fillText('Ball cam '+(s.ballcam?'ON':'OFF')+' (C) · Space flip · Shift boost',24,H-28);
   if(s.count>0){ctx.font='900 90px Arial';ctx.textAlign='center';ctx.fillStyle='#fde68a';ctx.fillText(Math.ceil(s.count),W/2,H/2-40)}
 }
 if(CFG.type==='summit'){
   panel(20,58,230,104);ctx.fillStyle='#fff';ctx.font='bold 14px Arial';ctx.textAlign='left';ctx.fillText(s.legend,34,82);bar(34,92,190,14,s.hp,100,'#22c55e','HP');bar(34,112,190,14,s.shield,100,'#38bdf8','EVO '+s.evo+' shield');ctx.font='12px Arial';ctx.fillText('Squad: YOU + 2 BOT allies',34,148);
   slots(W-320,H-86,[['Q Tactical',s.tac>0?Math.ceil(s.tac)+'s':'READY'],['Z Ultimate',Math.round(s.ult)+'%'],['X Ping','mark']],-1);
   panel(W-168,58,148,44);ctx.fillStyle='#fff';ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.fillText('Ring closing',W-94,86);
 }
 if(CFG.type==='emberfall'){
   panel(20,58,240,92);ctx.fillStyle='#fff';ctx.font='bold 14px Arial';ctx.textAlign='left';ctx.fillText('Emberfall · Silver '+s.silver,34,82);bar(34,92,200,14,s.hp,100,'#ef4444','HP');bar(34,112,200,12,s.destiny,100,'#f59e0b','Destiny '+Math.round(s.destiny)+'%');
   slots(W/2-190,H-86,[['1 Whirlwind','Q slot'],['2 Heal',''],['3 Blink',''],['C Craft sword',s.sword?'DONE':s.wood+'/3 '+s.ore+'/2'],['M Mount',s.mount?'ON':'OFF']],-1);
 }
 if(CFG.type==='breakout'){
   panel(20,58,190,120);ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.fillText('BODY',34,80);
   ['Head','Thorax','Arms','Legs'].forEach(function(b,i){ctx.fillStyle=i===3&&s.bleed?'#ef4444':'#22c55e';ctx.fillRect(34,90+i*20,18,14);ctx.fillStyle='#fff';ctx.fillText(b+(i===3&&s.bleed?' BLEEDING (H)':''),60,102+i*20)});
   panel(W-250,58,230,66);ctx.fillStyle='#fff';ctx.font='bold 15px Arial';ctx.textAlign='center';ctx.fillText('Extract '+Math.max(0,Math.ceil(s.time))+'s · Loot ¤'+s.lootVal,W-135,86);ctx.font='12px Arial';ctx.fillText('Hold F on crates to search',W-135,108);
   bar(24,H-70,220,14,s.stamina,100,'#f59e0b','Stamina');bar(24,H-48,220,14,s.hp,100,'#22c55e','HP '+Math.ceil(s.hp));
   slots(W-320,H-86,WEAPONS.breakout.map(function(w,i){return[w[0],i===s.weapon?s.ammo+'/'+s.reserve:'']}),s.weapon);
   if(s.search>0)bar(W/2-110,H/2+50,220,16,s.search,1.2,'#fbbf24','Searching…');
 }
 if(CFG.type==='astra'){
   panel(20,120,210,190);['Operator 1','Operator 2','Operator 3','Operator 4'].forEach(function(n,i){panel(32,132+i*44,186,38);ctx.fillStyle=i===s.party?'#fde68a':'#fff';ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.fillText((i+1)+' '+n+(i===s.party?' ◀':''),44,156+i*44)});
   panel(W/2-170,H-92,340,66);ctx.fillStyle='#fff';ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.fillText('SHARED SP (E = battle skill)',W/2,H-72);
   for(var si=0;si<3;si++){ctx.fillStyle=s.sp>=si+1?'#38bdf8':'rgba(255,255,255,.2)';ctx.fillRect(W/2-150+si*104,H-62,92,18)}
   if(boss&&boss.hp>0){bar(W/2-220,58,440,18,boss.hp,boss.maxhp,'#e11d48','BOSS');bar(W/2-220,82,440,12,s.stagger,100,'#f59e0b','Stagger — fill for FINISHER')}
   ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='right';ctx.fillText('Ultimate '+Math.round(s.ult)+'% (Q) · Factory + zipline west',W-24,H-28);
 }
 if(CFG.type==='driftbreath'){
   panel(20,H-150,280,128);bar(34,H-134,240,16,s.o2,90,'#38bdf8','Oxygen '+Math.ceil(s.o2));bar(34,H-110,240,16,s.hp,100,'#22c55e','Health');bar(34,H-86,240,14,s.food,100,'#f59e0b','Food');bar(34,H-64,240,14,s.water,100,'#60a5fa','Water');
   ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='center';ctx.fillText('◇ POD '+Math.round(Math.hypot(p.x-42,p.z+42)*8)+'m · Scrap '+s.scrap+'/4 · C craft O2',W/2,42);
   ctx.strokeStyle='rgba(186,230,253,.5)';ctx.lineWidth=14;ctx.strokeRect(7,7,W-14,H-14);
 }
 if(CFG.type==='deadbound'){
   var night=s.day>.55&&s.day<.95;
   if(night){ctx.fillStyle='rgba(10,10,40,.38)';ctx.fillRect(0,0,W,H)}
   panel(W/2-240,14,480,54);ctx.fillStyle='#fff';ctx.font='900 22px Arial';ctx.textAlign='center';ctx.fillText(Math.round(s.dist)+'m / 10,000m · '+(night?'NIGHT — ghouls!':'Day'),W/2,40);ctx.font='bold 13px Arial';ctx.fillText('Cash $'+s.cash+' · Bonds '+s.bonds+' · Coal/fuel '+s.fuel,  W/2,60);
   panel(20,H-118,300,96);bar(34,H-104,260,18,s.hp,100,'#22c55e','Health '+Math.ceil(s.hp));ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.fillText('Throttle '+s.throttle+'/3 (T) · gather fuel, loot towns',34,H-62);
   slots(W-420,H-86,WEAPONS.deadbound.map(function(w,i){return[w[0],i===s.weapon?s.ammo+'/'+s.reserve:'']}),s.weapon);
 }
 if(CFG.type==='turbo'){ctx.fillStyle='#fff';ctx.font='900 22px Arial';ctx.textAlign='left';ctx.fillText(Math.round(s.speedo)+' km/h',24,H-56)}
 if(s.reload>0){ctx.fillStyle='#fde68a';ctx.font='bold 15px Arial';ctx.textAlign='center';ctx.fillText('RELOADING…',W/2,H/2+44)}
 if(s.hitT>0){ctx.strokeStyle='#fde68a';ctx.lineWidth=3;ctx.beginPath();[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ctx.moveTo(W/2+q[0]*10,H/2+q[1]*10);ctx.lineTo(W/2+q[0]*18,H/2+q[1]*18)});ctx.stroke()}
 if(s.hp>0&&s.hp<30&&CFG.type!=='turbo'){ctx.fillStyle='rgba(220,38,38,'+(0.10+0.07*Math.sin(s.t*6)).toFixed(3)+')';ctx.fillRect(0,0,W,26);ctx.fillRect(0,H-26,W,26);ctx.fillRect(0,0,26,H);ctx.fillRect(W-26,0,26,H)}
 // damage numbers (screen-space near center, original feedback)
 ctx.font='900 20px Arial';ctx.textAlign='center';s.dnums.forEach(function(d,i){var dx2=W/2+((i*47)%90)-45,dy2=H/2-60-d.t*46;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.lineWidth=4;ctx.strokeText(d.n,dx2,dy2);ctx.fillStyle='#fde68a';ctx.fillText(d.n,dx2,dy2)});
 if(s.bannerT>0&&s.banner){ctx.font='900 38px Arial';ctx.textAlign='center';var bw2=Math.min(W-48,ctx.measureText(s.banner).width+72);ctx.fillStyle='rgba(6,10,20,.78)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(W/2-bw2/2,H*.30,bw2,66,16);else ctx.rect(W/2-bw2/2,H*.30,bw2,66);ctx.fill();ctx.strokeStyle='rgba('+Q.accent+',.85)';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='rgba(0,0,0,.85)';ctx.fillText(s.banner,W/2+2,H*.30+46);ctx.fillStyle='#fde68a';ctx.fillText(s.banner,W/2,H*.30+44)}
 if(s.intro>0){panel(W/2-330,64,660,104);ctx.fillStyle='#fff';ctx.font='900 34px Arial';ctx.textAlign='center';ctx.fillStyle=Q.hex;ctx.fillText(CFG.title,W/2,106);ctx.fillStyle='#fff';ctx.font='16px Arial';ctx.fillText(CFG.controls||'WASD move · mouse look · click action',W/2,136);ctx.font='13px Arial';ctx.fillStyle='#cbd5e1';ctx.fillText('Original Lumiblox version — BOT opponents, free Coins on win',W/2,158)}
}

function hud(){var base=CFG.hud.replace('{hp}',Math.ceil(s.hp)).replace('{score}',s.score).replace('{loot}',s.loot).replace('{wood}',s.wood).replace('{ore}',s.ore).replace('{scrap}',s.scrap).replace('{fuel}',s.fuel).replace('{o2}',Math.ceil(s.o2)).replace('{time}',Math.ceil(s.time)).replace('{g0}',s.goals[0]).replace('{g1}',s.goals[1]).replace('{left}',ents.filter(function(e){return e.hp>0&&(e.kind==='bot')}).length+1).replace('{boss}',boss?Math.max(0,Math.ceil(boss.hp)):0).replace('{prog}',Math.floor(s.progress)).replace('{ammo}',s.ammo);try{if(api.hud)api.hud(s.msg||base)}catch(e){}}
function win(c,m){if(s.over)return;s.over=true;s.won=true;s.msg=m;clearInput();try{if(api.win)api.win(c,m)}catch(e){}hud()}
function lose(m){if(s.over)return;s.over=true;s.msg=m;clearInput();try{if(api.lose)api.lose(m)}catch(e){}hud()}
function shoot(tx,tz,dmg,friendly,sp){tx=fin(tx,p.x);tz=fin(tz,p.z);dmg=Math.max(0,fin(dmg,10));sp=clamp(sp||55,5,140);shots.push({x:friendly?p.x:tx,z:friendly?p.z:tz,vx:0,vz:0,dmg:dmg,friendly:friendly,life:1.2,tx:tx,tz:tz,sp:sp||55});var sh=shots[shots.length-1];var sx=friendly?p.x:tx,sz=friendly?p.z:tz;var ex=friendly?tx:p.x+rnd(-3,3),ez=friendly?tz:p.z+rnd(-3,3);var m=Math.hypot(ex-sx,ez-sz)||1;sh.x=sx;sh.z=sz;sh.vx=(ex-sx)/m*sh.sp;sh.vz=(ez-sz)/m*sh.sp}
function burst(x,z,c){var n=Math.round(10*GFX.particles);for(var i=0;i<n;i++)parts.push({x:x,z:z,y:rnd(.5,2.5),vx:rnd(-6,6),vz:rnd(-6,6),vy:rnd(2,7),life:.6,c:c});if(parts.length>420)parts.splice(0,parts.length-420)}
var lastMouse={x:mouse.x,y:mouse.y};
var NAT=(typeof window!=='undefined'&&window.__LB_NATIVE__)||null;
function step(dt){
 dt=clamp(dt,0,.05);if(dt<=0)dt=1/60; // tab-switch / NaN / huge frame can never teleport or freeze the sim
 if(s.over)return;s.t+=dt;s.cd-=dt;
 p.x=clamp(p.x,-60,60);p.z=clamp(p.z,-60,60);p.y=clamp(p.y,0,40);p.vy=clamp(p.vy,-40,40);s.yaw=fin(s.yaw,0);s.hp=clamp(s.hp,-50,100);s.shield=clamp(s.shield,0,100);s.ammo=Math.max(0,fin(s.ammo,0));s.boost=clamp(s.boost,0,100);
 stepExtra(dt);
 // mouse look (drag or move)
 var mdx=clamp(fin(mouse.x,lastMouse.x)-lastMouse.x,-220,220);lastMouse={x:fin(mouse.x,lastMouse.x),y:fin(mouse.y,lastMouse.y)};
 if(mouse.down&&CFG.type!=='turbo')s.yaw+=mdx*0.004;
 if(keys.q)s.yaw-=1.9*dt;if(keys.e)s.yaw+=1.9*dt;
 var f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
 var r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
 var speed=(keys.shift?19:12.5)*(CFG.type==='turbo'?1.7:1)*(s.mount?1.8:1)*(CFG.type==='breakout'&&s.stamina<=0?.55:1);
 var sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
 if(CFG.type==='turbo'){
   // car: W accelerates along facing, A/D steer
   if(keys.a||keys.arrowleft)p.a-=2.2*dt;if(keys.d||keys.arrowright)p.a+=2.2*dt;
   var acc=f*(keys.shift?46:30);p.vx=(p.vx||0)+Math.cos(p.a)*acc*dt;p.vz=(p.vz||0)+Math.sin(p.a)*acc*dt;
   p.vx=clamp(p.vx,-60,60);p.vz=clamp(p.vz,-60,60);p.vx=NAT?NAT.lb_friction(p.vx,dt,.985):p.vx*.985;p.vz=NAT?NAT.lb_friction(p.vz,dt,.985):p.vz*.985;p.x+=p.vx*dt;p.z+=p.vz*dt;s.speedo=NAT?NAT.lb_speed_kmh(p.vx,p.vz):Math.hypot(p.vx,p.vz)*3.2;
   s.yaw=-p.a+Math.PI/2; // camera behind car (approx)
   // bot car chases ball
   var ba=Math.atan2(ball.z-botCar.z,ball.x-botCar.x);botCar.a=ba;botCar.vx+=Math.cos(ba)*26*dt;botCar.vz+=Math.sin(ba)*26*dt;botCar.vx*=.985;botCar.vz*=.985;botCar.x+=botCar.vx*dt;botCar.z+=botCar.vz*dt;
   [[p,1],[botCar,0]].forEach(function(pair){var c=pair[0];c.x=Math.max(-44,Math.min(44,c.x));c.z=Math.max(-30,Math.min(30,c.z));
     if(Math.hypot(c.x-ball.x,c.z-ball.z)<3.4){var ang=Math.atan2(ball.z-c.z,ball.x-c.x);ball.vx=Math.cos(ang)*34+(c.vx||0)*.4;ball.vz=Math.sin(ang)*34+(c.vz||0)*.4;burst(ball.x,ball.z,'#ffffff')}});
   ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.vx=NAT?NAT.lb_friction(ball.vx,dt,.99):ball.vx*.99;ball.vz=NAT?NAT.lb_friction(ball.vz,dt,.99):ball.vz*.99;
   if(ball.z<-30||ball.z>30){ball.vz*=-1;ball.z=Math.max(-30,Math.min(30,ball.z))}
   if(ball.x>45&&Math.abs(ball.z)<8){s.goals[0]++;burst(ball.x,ball.z,'#22c55e');banner('GOAL! You score',2.2);feed('Goal explosion!');s.count=2.2;resetKick()}
   else if(ball.x<-45&&Math.abs(ball.z)<8){s.goals[1]++;banner('BOT scores',2);s.count=2.2;resetKick()}
   else if(ball.x<-45||ball.x>45){ball.vx*=-1;ball.x=Math.max(-45,Math.min(45,ball.x))}
   s.time-=dt;
   if(s.goals[0]>=3)win(40,'You win the cup in 3D!');
   else if(s.goals[1]>=3)lose('The BOT car wins. Restart to run it back.');
   else if(s.time<=0){if(s.goals[0]>s.goals[1])win(40,'Full time - you win!');else lose('Full time - the BOT car takes it.')}
 }else{
   p.x+=(-sin*f+cos*r)*speed*dt;p.z+=(-cos*f-sin*r)*speed*dt;
   p.x=Math.max(-48,Math.min(48,p.x));p.z=Math.max(-48,Math.min(48,p.z));
   if(f||r)p.a=Math.atan2(-sin*f+cos*r,-cos*f-sin*r);
   if(keys[' ']&&p.y===0)p.vy=9;
   p.y+=p.vy*dt;p.vy-=26*dt;if(p.y<0){p.y=0;p.vy=0}
 }
 // shooting / abilities
 var aimX=p.x-Math.sin(s.yaw)*30,aimZ=p.z-Math.cos(s.yaw)*30;
 if((mouse.down||keys[' '])&&s.cd<=0&&['bloxnite','summit','breakout','astra','deadbound'].indexOf(CFG.type)>=0&&CFG.type!=='astra'){
   var WPN=WEAPONS[CFG.type];if(s.reload<=0&&s.ammo>0){shoot(aimX,aimZ,WPN?WPN[s.weapon][1]:22,true);s.cd=WPN?WPN[s.weapon][2]:.24;s.ammo--;s.shake=.08;if(s.ammo<=0&&s.reserve>0){s.reload=1.1;var tk=Math.min(30,s.reserve);s.ammo+=tk;s.reserve-=tk;feed('Auto-reload')}}
 }
 if(CFG.type==='astra'){
   if(keys['1']&&s.cd<=0){shoot(aimX,aimZ,30,true,60);s.cd=.3}
   if(keys['2']&&s.cd<=0){s.hp=Math.min(100,s.hp+22);s.cd=1.2;burst(p.x,p.z,'#22c55e')}
   if(keys['3']&&s.cd<=0){s.cd=2;ents.forEach(function(e){if(d2(e,p)<13)e.hp-=70});burst(p.x,p.z,'#f59e0b');s.shake=.25}
 }
 // entities AI + interactions
 ents.forEach(function(e){
   if(e.hp<=0||e.done)return;e.cd-=dt;var d=d2(e,p);
   if(e.kind==='bot'||e.kind==='guard'||e.kind==='ghoul'||e.kind==='slime'||e.kind==='boss'){
     var sp=e.kind==='boss'?(s.bossPhase?6.5:4.5):e.kind==='slime'?5:(e.kind==='ghoul'&&s.day>.55&&s.day<.95)?9.5:7;
     if(d>(e.kind==='boss'?9:13)&&d>0.01){var nsp=NAT?NAT.lb_ai_speed(d,sp,e.kind==='boss'?9:13):sp;e.x+=(NAT?NAT.lb_steer_x(p.x-e.x,p.z-e.z,nsp):(p.x-e.x)/d*nsp)*dt;e.z+=(NAT?NAT.lb_steer_z(p.x-e.x,p.z-e.z,nsp):(p.z-e.z)/d*nsp)*dt}e.x=clamp(e.x,-58,58);e.z=clamp(e.z,-58,58);
     if((e.kind==='bot'||e.kind==='guard'||e.kind==='boss')&&d<34&&e.cd<=0){shoot(e.x,e.z,e.kind==='boss'?10:5,false,36);e.cd=rnd(1.2,2.2)}
     if((e.kind==='ghoul'||e.kind==='slime')&&d<3.2&&e.cd<=0){s.hp-=e.kind==='ghoul'?9:6;e.cd=.9;s.shake=.15}
     if(CFG.type==='emberfall'&&mouse.down&&d<7)e.hp-=(s.sword?60:14)*dt;
   }
   if(e.kind==='tree'&&d<4){e.hp-=dt*1.4;if(e.hp<=0){e.done=true;s.wood++;burst(e.x,e.z,'#65a30d')}}
   if(e.kind==='ore'&&d<4){e.hp-=dt*1.4;if(e.hp<=0){e.done=true;s.ore++;burst(e.x,e.z,'#94a3b8')}}
   if(e.kind==='crate'&&d<3.6){e.done=true;s.loot++;s.ammo+=6;burst(e.x,e.z,'#f59e0b')}
   if(e.kind==='o2'&&d<3.6){e.done=true;s.o2=Math.min(90,s.o2+26);burst(e.x,e.z,'#38bdf8')}
   if(e.kind==='scrap'&&d<3.6){e.done=true;s.scrap++;burst(e.x,e.z,'#e2e8f0')}
   if(e.kind==='fuel'&&d<3.6){e.done=true;s.fuel++;burst(e.x,e.z,'#f97316')}
   if(e.kind==='loot'&&d<3.6){e.done=true;s.hp=Math.min(100,s.hp+30);s.shield=Math.min(100,s.shield+50);s.mats+=40;s.reserve+=30;s.score++;feed('Chest: shield + mats + ammo');burst(e.x,e.z,'#22c55e')}
 });
 if(CFG.type==='emberfall'&&keys.c&&s.wood>=3&&s.ore>=2&&!s.sword){s.sword=true;burst(p.x,p.z,'#fde68a')}
 // shots
 shots=shots.filter(function(sh){sh.x+=sh.vx*dt;sh.z+=sh.vz*dt;sh.life-=dt;if(sh.life<=0)return false;
   if(sh.friendly){for(var i=0;i<ents.length;i++){var e=ents[i];if(e.hp>0&&!e.done&&Math.hypot(sh.x-e.x,sh.z-e.z)<2.2*e.sc){e.hp-=sh.dmg;s.dmgDealt+=sh.dmg;s.hitT=.18;if(e.kind==='boss')s.stagger+=6;dmgNum(e.x,e.z,sh.dmg);burst(e.x,e.z,'#fbbf24');if(e.hp<=0){s.score++;if(e.kind==='bot'||e.kind==='guard'||e.kind==='ghoul'||e.kind==='slime'){s.kills++;feed('Eliminated BOT · '+s.kills+' total');if(CFG.type==='bloxnite'){s.shield=Math.min(100,s.shield+25);s.mats+=30;feed('+25 shield · +30 mats')}if(CFG.type==='summit')s.ult=Math.min(100,s.ult+18);if(CFG.type==='emberfall')s.silver+=12;if(CFG.type==='deadbound'){s.cash+=8;if(Math.random()<.3)s.bonds++}}}return false}}}
   else if(Math.hypot(sh.x-p.x,sh.z-p.z)<2){s.hp-=sh.dmg;s.shake=.15;if(CFG.type==='breakout'&&Math.random()<.35){s.bleed=true;feed('Bleeding! Press H')}return false}
   return true});
 parts=parts.filter(function(pt){pt.x+=pt.vx*dt;pt.z+=pt.vz*dt;pt.y+=pt.vy*dt;pt.vy-=18*dt;pt.life-=dt;return pt.life>0});
 // win/lose per type
 var alive=function(k){return ents.some(function(e){return e.kind===k&&e.hp>0&&!e.done})};
 if(CFG.type==='bloxnite'||CFG.type==='summit'){s.zone=NAT?NAT.lb_zone_radius(s.t,46,14,.55):Math.max(14,46-s.t*.55);if(Math.hypot(p.x,p.z)>s.zone)s.hp-=7*dt;ents.forEach(function(e){if(e.kind==='bot'&&Math.hypot(e.x,e.z)>s.zone)e.hp-=5*dt});if(!alive('bot'))win(50,'Victory Royale! Last one standing.')}
 if(CFG.type==='emberfall'&&!alive('slime'))win(40,'Emberfall is safe. You win!');
 if(CFG.type==='breakout'&&s.loot>=4&&p.x>38&&p.z<-38)win(45,'Extracted with the loot. You win!');
 if(CFG.type==='astra'&&boss&&boss.hp<=0)win(50,'Boss defeated. Astra Frontier is free!');
 if(CFG.type==='driftbreath'){s.o2-=dt;if(s.scrap>=4&&p.x>36&&p.z<-36&&!s.repaired){s.repaired=true;burst(p.x,p.z,'#22c55e')}else if(s.repaired&&p.x>36&&p.z<-36)win(45,'Pod repaired and boarded. You escape!');if(s.o2<=0)lose('Out of oxygen. Scavenge O2 tanks next run.')}
 if(CFG.type==='deadbound'){s.progress=Math.min(100,s.dist/100)}
 if(s.hp<=0&&CFG.type!=='turbo')lose(CFG.lose);
 hud();
}
function resetKick(){ball={x:0,z:0,vx:0,vz:0};p.x=-26;p.z=0;p.vx=0;p.vz=0;botCar.x=26;botCar.z=0;botCar.vx=0;botCar.vz=0}
// ---- 3D renderer: perspective-projected shaded boxes, depth sorted ----
var _rgbC={},_shadeC={};
function _rgb(hex){var v=_rgbC[hex];if(v)return v;var n=parseInt(String(hex).slice(1),16);
 if(!isFinite(n))n=0x888888;v=[(n>>16)&255,(n>>8)&255,n&255];_rgbC[hex]=v;return v}
function shade(hex,f){if(!hex||hex[0]!=='#'||hex.length<7)return hex||'#888';
 var k=hex+'|'+f,v=_shadeC[k];if(v)return v;var c=_rgb(hex);f=clamp(f,0,2);
 v='rgb('+Math.min(255,c[0]*f|0)+','+Math.min(255,c[1]*f|0)+','+Math.min(255,c[2]*f|0)+')';
 _shadeC[k]=v;return v}
/* distance fog + grade: mix a lit face colour toward the theme fog colour */
function shadeFog(hex,f,fogF){if(!hex||hex[0]!=='#')return shade(hex,f);
 var c=_rgb(hex),r=Math.min(255,c[0]*f),g=Math.min(255,c[1]*f),b=Math.min(255,c[2]*f);
 r+=(Q.fog[0]-r)*fogF;g+=(Q.fog[1]-g)*fogF;b+=(Q.fog[2]-b)*fogF;
 return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
var BOX_C=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]];
var BOX_Q=[[[4,5,6,7],1.28,1,[0,1,0]],[[0,1,5,4],.74,0,[0,0,-1]],[[1,2,6,5],.92,0,[1,0,0]],[[2,3,7,6],.58,0,[0,0,1]],[[3,0,4,7],.82,0,[-1,0,0]]];
var FLAT_C=[[-1,-1],[1,-1],[1,1],[-1,1]];
var WHEEL_C=[[-1.7,-1.45],[1.7,-1.45],[-1.7,1.45],[1.7,1.45]];
var _faces=[],_skyG=null,_skyKey='';
var _drawN=0;
function draw(){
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
 if(!ctx)return;if((++_drawN%20)===0){gfxRefresh();fitCanvas()} // resize events handle it instantly; this is a cheap safety net, no per-frame layout reads
 var skyKey=W+'x'+H+CFG.sky[0]+CFG.ground+GFX.detail;
 if(skyKey!==_skyKey){_skyKey=skyKey;_skyG=ctx.createLinearGradient(0,0,0,H);
  _skyG.addColorStop(0,shade(CFG.sky[0],.72));_skyG.addColorStop(.16,CFG.sky[0]);
  _skyG.addColorStop(.30,shade(CFG.sky[1],.78));_skyG.addColorStop(.43,CFG.sky[1]);
  _skyG.addColorStop(.52,shade(CFG.sky[1],1.42));_skyG.addColorStop(.56,shade(CFG.ground,1.22));
  _skyG.addColorStop(.72,CFG.ground);_skyG.addColorStop(1,shade(CFG.ground,.58));}
 ctx.fillStyle=_skyG;ctx.fillRect(0,0,W,H);
 /* dynamic sun: slow arc over time, parallax against camera yaw; the same
    direction drives face lighting and cast shadows below (LX/LY/LZ). */
 var sunBase={'astra':-.7,'breakout':.9,'deadbound':-1.15,'driftbreath':.4,
   'emberfall':-.45,'summit':.65,'turbo':-.25,'bloxnite':.55}[CFG.type]||0;
 var sunAng=sunBase+Math.sin(s.t*.016)*.38;
 var LX=Math.sin(sunAng)*.74,LY=.82,LZ=Math.cos(sunAng)*.74;
 var sunRel=sunAng-s.yaw,sunFace=Math.max(0,Math.cos(sunRel));
 var sunX=W*(.5+Math.sin(sunRel)*.40),sunY=H*(.15-Math.sin(s.t*.016)*.045);
 var sunR=27+Math.sin(s.t*1.4)*1.4;
 var starry=['driftbreath','astra','bloxnite','deadbound','summit'].indexOf(CFG.type)>=0;
 if(starry){var starN=26+GFX.detail*34;ctx.fillStyle='#fff';
  for(var i=0;i<starN;i++){
   ctx.globalAlpha=(.22+.72*Math.abs(Math.sin(s.t*1.3+i*2.17)))*(CFG.type==='summit'?.55:1);
   var ssz=i%11===0?3:2;ctx.fillRect((i*173)%Math.max(1,W),(i*97)%Math.max(1,H*.44),ssz,ssz)}
  ctx.globalAlpha=1}
 /* themed sky bodies / atmosphere (visual-only) */
 if(CFG.type==='driftbreath'||CFG.type==='astra'){
   var plx=CFG.type==='astra'?W*.84:W*.20,ply=H*.17,plr=GFX.detail>=2?44:34;
   var pg=ctx.createRadialGradient(plx-plr*.4,ply-plr*.4,4,plx,ply,plr);
   pg.addColorStop(0,CFG.type==='astra'?'#fbcfe8':'#bae6fd');
   pg.addColorStop(.55,CFG.type==='astra'?'#a21caf':'#0369a1');
   pg.addColorStop(1,'rgba(2,6,23,.92)');
   ctx.beginPath();ctx.arc(plx,ply,plr,0,7);ctx.fillStyle=pg;ctx.fill();
   ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=3;ctx.beginPath();
   if(ctx.ellipse)ctx.ellipse(plx,ply+plr*.22,plr*1.55,plr*.34,-.24,0,7);
   else ctx.arc(plx,ply,plr*1.3,0,7);ctx.stroke();
   ctx.strokeStyle='rgba('+Q.accent+',.30)';ctx.lineWidth=7;ctx.beginPath();
   if(ctx.ellipse)ctx.ellipse(plx,ply+plr*.22,plr*1.72,plr*.40,-.24,0,7);ctx.stroke();
 }
 if(CFG.type==='summit'&&GFX.detail>=1){ /* aurora ribbons */
   for(var au=0;au<3;au++){ctx.beginPath();
     for(var ax2=0;ax2<=24;ax2++){var axx=W*ax2/24;
       var ayy=H*(.07+au*.045)+Math.sin(ax2*.55+s.t*.5+au*1.7)*H*.028;
       ax2?ctx.lineTo(axx,ayy):ctx.moveTo(axx,ayy)}
     ctx.strokeStyle='rgba(45,212,191,'+(.20-au*.045)+')';
     ctx.lineWidth=13-au*3;ctx.stroke()}
 }
 if(CFG.type==='emberfall'){ /* ember-lit horizon */
   var eg=ctx.createLinearGradient(0,H*.34,0,H*.58);
   eg.addColorStop(0,'rgba(249,115,22,0)');eg.addColorStop(.8,'rgba(249,115,22,.30)');
   eg.addColorStop(1,'rgba(249,115,22,0)');ctx.fillStyle=eg;ctx.fillRect(0,H*.34,W,H*.24);
 }
 if(CFG.type==='bloxnite'){ /* storm wall glow at the horizon */
   var stg=ctx.createLinearGradient(0,H*.30,0,H*.58);
   stg.addColorStop(0,'rgba(168,85,247,0)');stg.addColorStop(.82,'rgba(168,85,247,.34)');
   stg.addColorStop(1,'rgba(168,85,247,0)');ctx.fillStyle=stg;ctx.fillRect(0,H*.30,W,H*.28);
 }
 /* sun disc + bloom halo (halo strength follows post/quality) */
 var haloR=GFX.post?118+GFX.detail*26:74;
 var sg2=ctx.createRadialGradient(sunX,sunY,4,sunX,sunY,haloR);
 sg2.addColorStop(0,'rgba(255,246,220,'+(.88*(.35+.65*sunFace))+')');
 sg2.addColorStop(.30,'rgba(255,240,200,'+(.30*(.35+.65*sunFace))+')');
 sg2.addColorStop(1,'rgba(255,240,200,0)');
 ctx.fillStyle=sg2;ctx.fillRect(sunX-haloR,sunY-haloR,haloR*2,haloR*2);
 ctx.beginPath();ctx.arc(sunX,sunY,sunR,0,7);ctx.fillStyle=CFG.sun;ctx.fill();
 ctx.beginPath();ctx.arc(sunX-sunR*.34,sunY-sunR*.34,sunR*.44,0,7);
 ctx.fillStyle='rgba(255,255,255,.60)';ctx.fill();
 if(GFX.post&&GFX.detail>=2&&sunFace>.25){ /* soft god-ray wedges */
   ctx.fillStyle='rgba(255,244,205,.055)';
   for(var ray=0;ray<5;ray++){var ra=.55+ray*.34+Math.sin(s.t*.11)*.05;
     ctx.beginPath();ctx.moveTo(sunX,sunY);
     ctx.lineTo(sunX+Math.cos(ra)*W*.62,sunY+Math.sin(ra)*H*.85);
     ctx.lineTo(sunX+Math.cos(ra+.10)*W*.62,sunY+Math.sin(ra+.10)*H*.85);
     ctx.closePath();ctx.fill()}
 }
 /* shaded volumetric-ish clouds: dark underside, lit tops, count by quality */
 var cloudN=3+GFX.detail*3;
 for(var ci2=0;ci2<cloudN;ci2++){
  var cxp=((ci2*211+s.t*(4+ci2))%(W+340))-170,cyp=H*(.05+(ci2%3)*.065);
  var cw2=52+(ci2%4)*13;
  ctx.fillStyle='rgba(8,12,28,.13)';ctx.beginPath();
  if(ctx.ellipse)ctx.ellipse(cxp+7,cyp+10,cw2,14,0,0,7);else ctx.arc(cxp+7,cyp+10,32,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();
  if(ctx.ellipse)ctx.ellipse(cxp,cyp,cw2,15,0,0,7);else ctx.arc(cxp,cyp,32,0,7);ctx.fill();
  ctx.beginPath();if(ctx.ellipse)ctx.ellipse(cxp+cw2*.55,cyp+5,cw2*.62,11,0,0,7);
  else ctx.arc(cxp+36,cyp+5,22,0,7);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.24)';ctx.beginPath();
  if(ctx.ellipse)ctx.ellipse(cxp-cw2*.28,cyp-6,cw2*.48,10,0,0,7);
  else ctx.arc(cxp-18,cyp-6,18,0,7);ctx.fill();
  if(GFX.detail>=2){ctx.fillStyle='rgba(255,244,214,.20)';ctx.beginPath();
   if(ctx.ellipse)ctx.ellipse(cxp+cw2*.30,cyp-8,cw2*.36,8,0,0,7);ctx.fill()}
 }
 /* layered mountain/skyline ridges with aerial perspective + lit crests */
 var ridgeN=GFX.detail>=2?3:2;
 for(var rl=0;rl<ridgeN;rl++){
  ctx.fillStyle=shade(CFG.wall,rl===0?1.05:rl===1?.72:.5);
  ctx.globalAlpha=rl===0?.34:rl===1?.58:.80;ctx.beginPath();ctx.moveTo(0,H*.565);
  for(var mi=0;mi<=18;mi++){var mxx=W*mi/18;
    ctx.lineTo(mxx,H*.565-(30+34*Math.sin(mi*1.63+rl*2.2+s.yaw*(.4+rl*.35))+(mi%3)*10)*(rl===0?.55:rl===1?.85:1.12))}
  ctx.lineTo(W,H*.565);ctx.closePath();ctx.fill();
  if(GFX.detail>=1){ctx.globalAlpha=.30;ctx.strokeStyle='rgba(255,246,220,.85)';
   ctx.lineWidth=1.4;ctx.beginPath();
   for(var mi2=0;mi2<=18;mi2++){var mxx2=W*mi2/18;
     var myy=H*.565-(30+34*Math.sin(mi2*1.63+rl*2.2+s.yaw*(.4+rl*.35))+(mi2%3)*10)*(rl===0?.55:rl===1?.85:1.12);
     mi2?ctx.lineTo(mxx2,myy):ctx.moveTo(mxx2,myy)}
   ctx.stroke()}
 }
 ctx.globalAlpha=1;
 /* horizon haze / distance-fog band in the theme fog colour */
 var hz=ctx.createLinearGradient(0,H*.42,0,H*.64);
 hz.addColorStop(0,'rgba('+Q.fog[0]+','+Q.fog[1]+','+Q.fog[2]+',0)');
 hz.addColorStop(.74,'rgba('+Q.fog[0]+','+Q.fog[1]+','+Q.fog[2]+',.30)');
 hz.addColorStop(1,'rgba('+Q.fog[0]+','+Q.fog[1]+','+Q.fog[2]+',0)');
 ctx.fillStyle=hz;ctx.fillRect(0,H*.42,W,H*.22);
 var camDist=CFG.type==='turbo'?17:CFG.type==='emberfall'?24:(CFG.type==='summit'||CFG.type==='breakout')?10.5:15,camH=CFG.type==='emberfall'?20:(CFG.type==='summit'||CFG.type==='breakout')?6.4:8.2;
 var cx=p.x+Math.sin(s.yaw)*camDist,cz=p.z+Math.cos(s.yaw)*camDist;
 if(CFG.type==='turbo'){cx=p.x-Math.cos(p.a)*17;cz=p.z-Math.sin(p.a)*17}
 var cy=camH+p.y*.5;
 var fyaw=CFG.type==='turbo'?Math.atan2(-(p.z-cz),-(p.x-cx)):s.yaw;
 // view basis: forward = -(sin yaw, cos yaw) in xz for normal; turbo from car dir
 var fx,fz;
 if(CFG.type==='turbo'){fx=Math.cos(p.a);fz=Math.sin(p.a)}else{fx=-Math.sin(s.yaw);fz=-Math.cos(s.yaw)}
 var rx=-fz,rz=fx;
 var shakeX=s.shake>0?rnd(-4,4):0,shakeY=s.shake>0?rnd(-3,3):0;s.shake=Math.max(0,s.shake-.35/60);
 var focal=H*1.04;function proj(x,y,z){x=fin(x,0);y=fin(y,0);z=fin(z,0);var dx=x-cx,dy=y-cy,dz=z-cz;var vx=dx*rx+dz*rz,vz=dx*fx+dz*fz;if(!(vz>1.2))return null;var sc=focal/vz;return{x:W/2+vx*sc+shakeX,y:H*.52-dy*sc+shakeY,sc:sc,z:vz}}
 var faces=_faces;faces.length=0; /* pooled: no per-frame faces array */
 function box(x,y,z,w,h,d,c,label){
   if(w>2&&d>2&&(h>3.5||y>3)&&y+h>cy-2){var cdx=x-cx,cdz=z-cz,cr2=Math.min(w,d)/2+2.6;
     if(cdx*cdx+cdz*cdz<cr2*cr2)return} /* camera inside a big prop: fade it, no flat band */
   var cs=new Array(8),i2;
   for(i2=0;i2<8;i2++){var v=BOX_C[i2];cs[i2]=proj(x+v[0]*w/2,y+v[1]*h,z+v[2]*d/2);if(!cs[i2])return}
   /* PBR-ish material: deterministic per-object albedo variation + gloss.
      Bright/saturated colours read as glossy (glass, paint, crystal, metal);
      muted colours read rough. Same object = same material every frame. */
   var seed=Math.abs(Math.sin(x*12.9898+z*78.233+w*3.71+d*1.37+h*.91)*43758.5453)%1;
   var albedo=GFX.detail>=1?.92+seed*.16:1;
   var rgb=(c&&c[0]==='#'&&c.length>=7)?_rgb(c):null;
   var sat=rgb?(Math.max(rgb[0],rgb[1],rgb[2])-Math.min(rgb[0],rgb[1],rgb[2]))/255:0;
   var lum=rgb?(rgb[0]+rgb[1]+rgb[2])/765:.5;
   var gloss=Math.max(.06,Math.min(.95,.18+sat*.85+Math.max(0,lum-.62)*.9+(seed-.5)*.22));
   /* view direction for specular half-vector */
   var vx2=cx-x,vy2=cy-(y+h/2),vz2=cz-z,vm=Math.hypot(vx2,vy2,vz2)||1;
   vx2/=vm;vy2/=vm;vz2/=vm;
   var hx=LX+vx2,hy=LY+vy2,hz2=LZ+vz2,hm=Math.hypot(hx,hy,hz2)||1;hx/=hm;hy/=hm;hz2/=hm;
   for(i2=0;i2<5;i2++){var q=BOX_Q[i2],idx=q[0],n=q[3];
     var pts=[cs[idx[0]],cs[idx[1]],cs[idx[2]],cs[idx[3]]];
     /* backface cull: visible faces wind positive in screen space */
     var area=(pts[1].x-pts[0].x)*(pts[1].y+pts[0].y)+(pts[2].x-pts[1].x)*(pts[2].y+pts[1].y)
             +(pts[3].x-pts[2].x)*(pts[3].y+pts[2].y)+(pts[0].x-pts[3].x)*(pts[0].y+pts[3].y);
     if(area>=0)continue;
     var zavg=(pts[0].z+pts[1].z+pts[2].z+pts[3].z)/4;
     /* key light (sun) + hemisphere sky fill + opposite fill, per face normal */
     var diff=Math.max(0,n[0]*LX+n[1]*LY+n[2]*LZ);
     var fill=Math.max(0,-(n[0]*LX+n[2]*LZ))*.16+(n[1]*.5+.5)*.14;
     var lit=(.40+.90*diff+fill)*albedo;
     /* exponential distance fog, reach scaled by quality */
     var fogF=1-Math.exp(-Math.max(0,zavg-GFX.fogNear)/GFX.fogDen);
     fogF=Math.min(.84,fogF*.88);
     var spec=GFX.detail>=1?Math.pow(Math.max(0,n[0]*hx+n[1]*hy+n[2]*hz2),10+gloss*42)*gloss:0;
     faces.push({pts:pts,c:shadeFog(c,lit,fogF),
       cTop:shadeFog(c,lit*1.16,fogF),cBot:shadeFog(c,lit*.78,fogF),
       z:zavg,top:q[2],spec:spec*(1-fogF),seed:seed,gloss:gloss})}
   if(label){var top=proj(x,y+h+1.1,z);if(top)faces.push({label:label,x:top.x,y:top.y,z:top.z,sc:top.sc})}
 }
 function flat(x,z,w,d,c,y){var cs=new Array(4),i2,yy=(typeof y==='number')?y:.04;
   for(i2=0;i2<4;i2++){var v=FLAT_C[i2];cs[i2]=proj(x+v[0]*w/2,yy,z+v[1]*d/2);if(!cs[i2])return}
   var area=(cs[1].x-cs[0].x)*(cs[1].y+cs[0].y)+(cs[2].x-cs[1].x)*(cs[2].y+cs[1].y)
           +(cs[3].x-cs[2].x)*(cs[3].y+cs[2].y)+(cs[0].x-cs[3].x)*(cs[0].y+cs[3].y);
   if(area>=0)return;
   faces.push({pts:cs,c:c,z:(cs[0].z+cs[1].z+cs[2].z+cs[3].z)/4+.01})}
 /* soft cast shadow: elongated away from the sun, layered penumbra by
    quality, plus a tight dark contact shadow. Off entirely on Low / when
    the launcher shadows flag is false. */
 function shadow(x,z,r,h){
   if(!GFX.shadows)return;
   var hh=(typeof h==='number'&&isFinite(h))?h:3;
   var ox=-LX*hh*.62,oz=-LZ*hh*.62;
   var layers=GFX.shadowLayers;
   for(var li=layers-1;li>=0;li--){
     var grow=1+li*.38,alpha=.30/(li+1.35);
     flat(x+ox*.55,z+oz*.55,(r*2.05+Math.abs(ox))*grow,(r*1.55+Math.abs(oz))*grow,
       'rgba(4,6,14,'+alpha.toFixed(3)+')',.018+li*.005);
   }
   flat(x,z,r*1.72,r*1.28,'rgba(2,4,10,.36)',.05);
 }
 function beam(x,z,c){var a=proj(x,0,z),b=proj(x,26,z);if(a&&b)faces.push({beam:[a,b],c:c,z:a.z})}
 /* theme set dressing + reflective/wet/gloss accents (visual-only,
    density and detail scaled by graphics quality) */
 function themeDetail56(){
   var det=GFX.detail,glint=(.16+.12*Math.sin(s.t*2.2)).toFixed(3);
   function puddle(px,pz,pw,pd){ /* wet reflective patch with sun glint */
     flat(px,pz,pw,pd,'rgba(150,200,235,.20)',.055);
     flat(px-LX*pw*.22,pz-LZ*pd*.22,pw*.42,pd*.30,'rgba(255,248,225,'+glint+')',.065);
     if(det>=2)flat(px+pw*.24,pz+pd*.2,pw*.3,pd*.22,'rgba('+Q.accent+',.16)',.06);
   }
   function pathRow(x0,z0,x1,z1,n,col){for(var pi=0;pi<n;pi++){
     flat(x0+(x1-x0)*pi/Math.max(1,n-1),z0+(z1-z0)*pi/Math.max(1,n-1),3.4,3.4,col,.03)}}
   /* terrain material patches: large soft albedo variation over the ground */
   var patchN=6+det*7;
   for(var gp=0;gp<patchN;gp++){
     var gx2=-44+((gp*53)%89),gz2=-44+((gp*71)%89);
     flat(gx2,gz2,7+(gp%3)*3,6+(gp%4)*2.4,
       gp%2?'rgba(0,0,0,.10)':'rgba(255,255,255,.07)',.022);
   }
   if(CFG.type==='astra'){
     pathRow(0,34,0,-24,9,'rgba(244,114,182,.15)');
     [[-24,-8],[24,-14],[-18,14],[20,18],[0,-38]].forEach(function(q,qi){
       box(q[0],0,q[1],1.1,3.6+qi*.5,1.1,qi%2?'#a78bfa':'#f472b6');
       box(q[0]+1.3,0,q[1]+.8,.7,2.2,.7,'#e9d5ff');
       if(det>=1)puddle(q[0],q[1]+3.4,6,3.4);});
     if(det>=2)for(var ring=0;ring<10;ring++){var ra2=ring/10*6.283+s.t*.25;
       flat(Math.sin(ra2)*17,-30+Math.cos(ra2)*17,2.6,2.6,'rgba(167,139,250,.30)',.06)}
   }
   if(CFG.type==='breakout'){
     pathRow(-38,34,38,-36,11,'rgba(214,211,209,.10)');
     [[-16,-2],[14,6],[-4,-26],[26,-18],[-28,22],[6,30]].forEach(function(q){puddle(q[0],q[1],8,4.6)});
     [[-22,12],[18,-30],[30,22]].forEach(function(q,qi){
       box(q[0],0,q[1],5.5,1.25,1.5,'#9ca3af');
       box(q[0],1.25,q[1],5.5,.34,1.56,qi%2?'#facc15':'#111827');});
     if(det>=1)[[-34,-18],[34,8]].forEach(function(q){
       box(q[0],0,q[1],.8,10,.8,'#374151');box(q[0],10,q[1],2.4,1.3,1.2,'#fef9c3');
       beam(q[0],q[1],'rgba(253,224,71,.30)');});
   }
   if(CFG.type==='deadbound'){
     pathRow(-42,14,42,14,12,'rgba(120,90,60,.20)');
     [[-14,16],[10,-12],[28,20],[-30,-20]].forEach(function(q,qi){
       box(q[0],0,q[1],.9,3.4,.9,'#3f6212');
       box(q[0]-.85,1.7,q[1],.55,1.5,.55,'#4d7c0f');
       box(q[0]+.85,2.1,q[1],.55,1.2,.55,'#4d7c0f');
       if(det>=2)flat(q[0],q[1]+2.6,4.6,2.6,'rgba(214,211,209,.13)',.05);});
     box(38,0,-24,1.1,13,1.1,'#57534e');box(38,13,-24,6,4.6,6,'#78716c');
     box(38,17.6,-24,6.6,.8,6.6,'#44403c');
     if(det>=1)puddle(-8,-18,7,4);
   }
   if(CFG.type==='driftbreath'){
     pathRow(0,34,38,-36,10,'rgba(186,230,253,.14)');
     [[-20,-14],[16,-8],[-10,16],[28,18],[2,-34]].forEach(function(q,qi){
       box(q[0],0,q[1],1.2,4.2+qi*.6,1.2,'#bae6fd');
       box(q[0]+1.5,0,q[1]+1,.8,2.6,.8,'#e0f2fe');
       puddle(q[0]+3,q[1]+3.6,7,4);});
     if(det>=2)[[-32,28],[34,-6],[-26,-30]].forEach(function(q){
       flat(q[0],q[1],10,7,'rgba(224,242,254,.16)',.045)});
   }
   if(CFG.type==='emberfall'){
     pathRow(0,36,0,-12,8,'rgba(217,180,110,.20)');
     [[-24,4],[24,-4],[-14,-24],[16,22]].forEach(function(q,qi){
       box(q[0],0,q[1],.8,1.5,.8,'#fef3c7');
       box(q[0],1.5,q[1],2.2,1,2.2,qi%2?'#dc2626':'#f59e0b');
       if(det>=1)flat(q[0],q[1],5.4,5.4,'rgba(245,158,11,.18)',.055);});
     [[-8,-20],[10,-26],[0,10]].forEach(function(q){puddle(q[0],q[1],6.4,3.8)});
     if(det>=2)beam(0,-14,'rgba(251,191,36,.34)');
   }
   if(CFG.type==='summit'){
     pathRow(-30,30,30,-30,10,'rgba(226,232,240,.13)');
     [[-26,-16],[26,-20],[-18,18],[22,14],[0,-34]].forEach(function(q){
       box(q[0],0,q[1],1,3,1,'#78350f');
       box(q[0],3,q[1],4,3.4,4,'#115e59');
       box(q[0],6.2,q[1],2.7,2.4,2.7,'#0f766e');
       box(q[0],8.4,q[1],1.7,1.1,1.7,'#f8fafc');});
     [[-10,2],[12,-12],[4,26]].forEach(function(q){puddle(q[0],q[1],7,4.2)});
   }
   if(CFG.type==='turbo'){
     for(var stripe=0;stripe<9;stripe++)
       flat(-40+stripe*10,0,5,58,stripe%2?'rgba(255,255,255,.07)':'rgba(0,60,20,.10)',.025);
     [[-44,-32],[44,-32],[-44,32],[44,32]].forEach(function(q){
       box(q[0],0,q[1],1.2,15,1.2,'#1e3a8a');
       box(q[0],15,q[1],5,2.2,1.4,'#f8fafc');
       if(det>=1)beam(q[0],q[1],'rgba(191,219,254,.34)');});
     if(det>=1)[[-22,0],[22,0],[0,-20],[0,20]].forEach(function(q){
       flat(q[0],q[1],9,5,'rgba(186,230,253,.14)',.05)});
   }
   if(CFG.type==='bloxnite'){
     pathRow(-34,34,30,-34,10,'rgba(217,180,110,.16)');
     [[-22,-6],[20,4],[-8,-28],[28,-22]].forEach(function(q,qi){
       box(q[0],0,q[1],1.1,3.2,1.1,'#92400e');
       box(q[0],3.2,q[1],4.2,3.6,4.2,'#166534');
       box(q[0],6.6,q[1],2.8,2.4,2.8,'#22c55e');
       if(det>=1)flat(q[0],q[1]+3.6,5,3,'rgba(250,204,21,.16)',.055);});
     [[-14,16],[14,-14],[2,28]].forEach(function(q){puddle(q[0],q[1],7,4.2)});
     if(det>=2)beam(0,-20,'rgba(216,180,254,.36)');
   }
 }
 // ground: checker tiles (depth cue) + theme path/pitch markings, drawn before boxes
 for(var gx=-50;gx<50;gx+=10)for(var gz=-50;gz<50;gz+=10){if(((gx+gz)/10)%2===0)continue;var t1=proj(gx,0,gz),t2=proj(gx+10,0,gz),t3=proj(gx+10,0,gz+10),t4=proj(gx,0,gz+10);if(t1&&t2&&t3&&t4){ctx.beginPath();ctx.moveTo(t1.x,t1.y);ctx.lineTo(t2.x,t2.y);ctx.lineTo(t3.x,t3.y);ctx.lineTo(t4.x,t4.y);ctx.closePath();ctx.fillStyle=Q.alt;ctx.fill()}}
 ctx.strokeStyle='rgba('+Q.accent+',.16)';ctx.lineWidth=1;
 for(var g=-50;g<=50;g+=10){var a1=proj(g,0,-50),a2=proj(g,0,50),b1=proj(-50,0,g),b2=proj(50,0,g);
   if(a1&&a2){ctx.beginPath();ctx.moveTo(a1.x,a1.y);ctx.lineTo(a2.x,a2.y);ctx.stroke()}
   if(b1&&b2){ctx.beginPath();ctx.moveTo(b1.x,b1.y);ctx.lineTo(b2.x,b2.y);ctx.stroke()}}
 if(CFG.type==='turbo'){box(-47,0,0,2,7,18,'#2563eb','GOAL');box(47,0,0,2,7,18,'#dc2626','GOAL');box(0,0,0,.6,.15,60,'#ffffff');box(-45,0,-30,90,.5,1.2,'#e2e8f0');box(-45,0,30,90,.5,1.2,'#e2e8f0');[[-30,-18],[30,18],[-30,18],[30,-18]].forEach(function(q){box(q[0],0,q[1],1,9,1,'#1e3a8a');box(q[0],9,q[1],3,1.4,3,'#fde68a')})}
 if(CFG.type==='breakout'){box(42,0,-42,12,.4,12,'#22c55e','EXTRACT');beam(42,-42,'rgba(74,222,128,.65)')}
 if(CFG.type==='driftbreath'){shadow(42,-42,6);box(42,0,-42,7,6,7,'#dc2626','POD');box(42,6,-42,4,3,4,'#e2e8f0');box(42,9,-42,1.2,4,1.2,'#f59e0b');beam(42,-42,'rgba(56,189,248,.55)')}
 if(CFG.type==='deadbound'){shadow(-34,0,17);box(-38,0,0,26,5,7,'#292524','TRAIN');box(-44,5,0,7,4,6,'#44403c');box(-46,8,0,2.4,4,2.4,'#1c1917');box(-18,0,0,12,4.4,6.4,'#78350f');box(-6,0,0,10,4.4,6.4,'#57534e');for(var tw=-48;tw<0;tw+=6)box(tw,0,3.2,2.2,1.6,1,'#111827');for(var tr=-50;tr<50;tr+=6)box(tr,0,0,3,.3,5,'#78716c');box(0,.35,-2.4,100,.25,.5,'#d6d3d1');box(0,.35,2.4,100,.25,.5,'#d6d3d1')}
 /* ground detail: themed specks + pulsing light pool under the player */
 for(var gsp=0;gsp<Math.round(48*(.45+GFX.particles));gsp++){var gsx=-48+((gsp*37)%97),gsz=-48+((gsp*61)%97);
   flat(gsx,gsz,.58,.58,Q.speck[gsp%3]);}
 flat(p.x,p.z,9+Math.sin(s.t*2.6)*.8,7+Math.sin(s.t*2.6)*.6,'rgba('+Q.accent+',.16)');
  /* breakout detail: pulsing extract ring, hazard stripes, searchlight heads */
  for(var er=0;er<12;er++){var ea=er/12*6.283;
    flat(42+Math.sin(ea)*(8+Math.sin(s.t*2.4)*.7),-42+Math.cos(ea)*(8+Math.sin(s.t*2.4)*.7),2,2,'rgba(74,222,128,.55)');}
  for(var hz=0;hz<6;hz++)flat(36+hz*2.4,-34.5,1.6,1.6,hz%2?'rgba(253,224,71,.7)':'rgba(17,24,39,.7)');
  [[-40,-40],[40,36],[-40,36]].forEach(function(q,qi){
    box(q[0],0,q[1],1,11,1,'#374151');
    box(q[0]+Math.sin(s.t*.7+qi*2.1)*2.2,11,q[1]+Math.cos(s.t*.7+qi*2.1)*2.2,1.8,1.2,1.8,'#fde68a');
    beam(q[0],q[1],'rgba(253,224,71,.28)');});
  for(var sb=0;sb<7;sb++)box(-26+sb*3.4,0,26,3,1.1,1.6,'#57534e');
 themeDetail56();
 props.forEach(function(pr){shadow(pr.x,pr.z,Math.max(pr.w,pr.d)*.62,pr.h);
   var pdc=Math.hypot(pr.x-cx,pr.z-cz),det=pdc<54;
   if(pr.kind==='tree'){var sway=Math.sin(s.t*1.5+pr.x*.7+pr.z)*.22;
     box(pr.x,0,pr.z,1.1,2.6,1.1,'#92400e');box(pr.x,0,pr.z,1.5,.7,1.5,'#78350f');
     box(pr.x+sway,2.6,pr.z,3.6,3.2,3.6,'#15803d');box(pr.x+sway*1.6,5.4,pr.z,2.4,2,2.4,'#22c55e');
     if(det){box(pr.x+sway-1.2,3.6,pr.z+1.7,.5,.5,.5,Q.hex);box(pr.x+sway+1.3,4.6,pr.z+1.6,.5,.5,.5,'#fde68a')}}
   else if(pr.kind==='house'){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);
     box(pr.x,pr.h,pr.z,pr.w*1.14,1.1,pr.d*1.14,'#7f1d1d');
     box(pr.x,pr.h+1.05,pr.z,pr.w*.7,.55,.8,'#991b1b');
     box(pr.x+pr.w*.28,pr.h+1,pr.z,1,1.6,1,'#57534e');
     if(det){box(pr.x,0,pr.z+pr.d/2+.08,1.15,2.2,.16,'#292524');
       box(pr.x-pr.w*.27,pr.h*.48,pr.z+pr.d/2+.08,1,1.15,.16,Q.win);
       box(pr.x-pr.w*.27,pr.h*.48,pr.z-pr.d/2-.08,1,1.15,.16,Q.win);
       if(pr.w>3.6){box(pr.x+pr.w*.27,pr.h*.48,pr.z+pr.d/2+.08,1,1.15,.16,Q.win);
         box(pr.x+pr.w*.27,pr.h*.48,pr.z-pr.d/2-.08,1,1.15,.16,Q.win)}
       box(pr.x+pr.w/2+.08,pr.h*.55,pr.z,.16,1.15,1,Q.win);
       flat(pr.x,pr.z+pr.d/2+1.6,3.4,3,'rgba('+Q.accent+',.16)')}}
   else if(pr.kind==='tower'){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);
     box(pr.x,pr.h,pr.z,pr.w*1.18,.9,pr.d*1.18,shade(pr.c,1.35));
     box(pr.x,pr.h*.55,pr.z,pr.w*1.04,.5,pr.d*1.04,Q.hex);
     var bc=.55+Math.sin(s.t*3.2+pr.x)*.18;
     box(pr.x,pr.h+.9,pr.z,bc,2.2,bc,Math.sin(s.t*3.2+pr.x)>0?Q.hex:'#f59e0b');
     if(det)for(var tw2=0;tw2<3;tw2++){var wy=pr.h*(.24+tw2*.24);
       box(pr.x-pr.w*.22,wy,pr.z+pr.d/2+.08,.85,1.05,.16,Q.win);
       box(pr.x+pr.w*.22,wy,pr.z+pr.d/2+.08,.85,1.05,.16,tw2%2?Q.win:'#1e293b');
       box(pr.x,wy,pr.z-pr.d/2-.08,.85,1.05,.16,Q.win)}}
   else if(pr.kind==='stand'){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);
     box(pr.x,pr.h,pr.z,pr.w*1.05,1,pr.d*1.05,'#f8fafc');
     if(det)for(var cr2=0;cr2<3;cr2++)
       box(pr.x,pr.h*(.3+cr2*.24),pr.z+pr.d/2+.1,pr.w*.92,.55,.2,
         ['#f87171','#fde68a','#60a5fa'][cr2])}
   else if(pr.kind==='plaza'){flat(pr.x,pr.z,pr.w,pr.d,'rgba(245,158,11,.35)');
     flat(pr.x,pr.z,pr.w*.6,pr.d*.6,'rgba(253,224,71,.3)');
     box(pr.x,0,pr.z,2,4.5,2,'#b45309','SHRINE');box(pr.x,4.5,pr.z,2.6,.6,2.6,'#f59e0b')}
   else{box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);
     if(det&&pr.h>1.1){box(pr.x,pr.h,pr.z,pr.w*.72,.42,pr.d*.72,shade(pr.c,1.4));
       box(pr.x,pr.h*.52,pr.z+pr.d/2+.07,pr.w*.8,.34,.14,Q.hex)}
     else if(det)box(pr.x,pr.h,pr.z,.55,.55,.55,Q.hex)}});
 /* extra prop material detail pass (visual-only, distance+quality gated):
    foundations, roof ridge highlights, foliage layers, window glow pools */
 if(GFX.detail>=1)props.forEach(function(pr){
   if(Math.hypot(pr.x-cx,pr.z-cz)>56)return;
   if(pr.kind==='house'||pr.kind==='tower'||pr.kind==='stand'){
     flat(pr.x,pr.z,pr.w*1.24,pr.d*1.24,'rgba(0,0,0,.16)',.04);
     box(pr.x,pr.h+(pr.kind==='house'?1.55:.92),pr.z,pr.w*.8,.28,.7,'#f8fafc');
     if(GFX.detail>=2)flat(pr.x,pr.z+pr.d/2+2.2,pr.w*.8,3.2,'rgba(253,224,171,.20)',.06);
   }else if(pr.kind==='tree'){
     var tsw=Math.sin(s.t*1.5+pr.x*.7+pr.z)*.22;
     box(pr.x+tsw*1.8,7.1,pr.z,1.7,1.5,1.7,'#4ade80');
     if(GFX.detail>=2){box(pr.x+tsw-1.7,4.4,pr.z+.9,.55,.55,.55,'#fde68a');
       box(pr.x+tsw+1.6,5.6,pr.z+1.1,.55,.55,.55,'#fca5a5');}
   }else if(pr.kind==='rock'||pr.kind==='debris'){
     box(pr.x+pr.w*.22,pr.h*.55,pr.z+pr.d*.18,pr.w*.55,pr.h*.6,pr.d*.55,shade(pr.c,1.28));
   }
 });
 ents.forEach(function(e){if(e.hp<=0||e.done)return;shadow(e.x,e.z,1.7*e.sc,5*e.sc);
   if(e.kind==='tree'){var esw=Math.sin(s.t*1.5+e.x*.7)*.2;
     box(e.x,0,e.z,1.2,3,1.2,'#92400e');box(e.x+esw,3,e.z,3.4,3.4,3.4,'#15803d');
     box(e.x+esw*1.6,6,e.z,2.2,2,2.2,'#22c55e');box(e.x+esw-1.1,4,e.z+1.6,.5,.5,.5,'#f87171')}
   else if(e.kind==='pad'){var ppu=.55+Math.sin(s.t*5+e.x)*.25;
     flat(e.x,e.z,5.2,5.2,'rgba(245,158,11,'+ppu.toFixed(2)+')');
     box(e.x,0,e.z,1.6,.5,1.6,'#f59e0b','BOOST');box(e.x,.5,e.z,1,.9,1,'#fde68a')}
   else if(e.kind==='crate'||e.kind==='fuel'||e.kind==='scrap'||e.kind==='o2'||e.kind==='loot'||e.kind==='ore'){
     var pbo=Math.abs(Math.sin(s.t*2.6+e.x*1.7+e.z))*.55;
     flat(e.x,e.z,4.4,4.4,'rgba('+Q.accent+',.22)');
     box(e.x,pbo,e.z,2.2,2.2,2.2,e.c,e.kind.toUpperCase());
     box(e.x,2.2+pbo,e.z,2.5,.45,2.5,shade(e.c,1.4));
     box(e.x,1+pbo,e.z+1.14,1.5,.5,.14,Q.hex);
     var spp=proj(e.x+Math.sin(s.t*3+e.x)*1.7,3.4+pbo,e.z);if(spp)faces.push({dot:spp,c:Q.hex,z:spp.z});
     if(e.kind==='loot')beam(e.x,e.z,'rgba(251,191,36,.5)')}
   else if(e.kind==='hen'){var HP57=an57(e,e.x,0,e.z,{face:Math.atan2(p.x-e.x,p.z-e.z)});
     var hbo=Math.abs(Math.sin(HP57.ph))*.22*HP57.mv+HP57.breath*.03;
     var peck=HP57.mv<.15?Math.max(0,Math.sin(s.t*2.2))*.35:0;
     var flap=Math.sin(HP57.ph)*.3*HP57.mv;
     box(e.x,hbo,e.z,1.1,.9,1.3,'#f8fafc','HEN');box(e.x,.9+hbo-peck*.4,e.z-peck,.7,.7,.7,'#fde68a');
     box(e.x,1.15+hbo-peck*.7,e.z-.55-peck,.4,.3,.4,'#f97316');box(e.x,1.6+hbo-peck*.4,e.z-peck,.35,.35,.35,'#dc2626');
     box(e.x-.65,.55+hbo+flap,e.z,.25,.6,.9,'#e2e8f0');box(e.x+.65,.55+hbo-flap,e.z,.25,.6,.9,'#e2e8f0')}
   else{ // character: procedural animation (walk/run/sprint/jump/fall/land/
     // crouch/dodge/attack/shoot/reload/interact/idle/head-look/lean/foot-plant)
     var eface=Math.atan2(p.x-e.x,p.z-e.z);
     var P57=an57(e,e.x,0,e.z,{face:eface,lookYaw:eface,
       shoot:(e.kind==='bot'||e.kind==='guard'||e.kind==='boss')&&e.cd>1.15,
       attack:(e.kind==='ghoul'||e.kind==='slime')&&d2(e,p)<4.2,
       sprint:e.kind==='ghoul'});
     e._pose57=P57;
     var sc=e.sc,K=1.9*sc,bob=P57.bob*K;
     var fx=Math.sin(eface),fz=Math.cos(eface),ex=fz,ez=-fx;
     var leanX=fx*P57.lean*1.5*sc+ex*P57.roll*sc,leanZ=fz*P57.lean*1.5*sc+ez*P57.roll*sc;
     if(e.kind==='ally')flat(e.x,e.z,4.2,4.2,'rgba(56,189,248,.25)');
     if(e.kind==='slime'){var sq=(1+Math.sin(s.t*6+e.x)*.16)*(2-P57.squash);
       var hop=Math.abs(Math.sin(P57.ph))*.5*P57.mv*sc;
       box(e.x,hop,e.z,2.5*sc*sq,2.1*sc/Math.max(.6,sq),2.5*sc*sq,e.c,e.name||'SLIME');
       box(e.x-.55*sc+fx*.3,1.25*sc+hop,e.z+1.28*sc+fz*.3,.42*sc,.55*sc,.14,'#111827');
       box(e.x+.55*sc+fx*.3,1.25*sc+hop,e.z+1.28*sc+fz*.3,.42*sc,.55*sc,.14,'#111827');
       box(e.x,2.1*sc/Math.max(.6,sq)+hop,e.z,1.3*sc,.6*sc,1.3*sc,shade(e.c,1.45));}
     else{
     var hipY=1.6*sc+bob;
     /* two-segment legs, stance foot planted on the ground (foot IK-ish) */
     [[P57.footL,-1],[P57.footR,1]].forEach(function(pair){
       var ft=pair[0],side=pair[1];
       var hipX=e.x+ex*.42*sc*side+leanX*.4,hipZ=e.z+ez*.42*sc*side+leanZ*.4;
       var footX=e.x+ex*.42*sc*side+fx*ft.fwd*K,footZ=e.z+ez*.42*sc*side+fz*ft.fwd*K;
       var footY=ft.lift*K;
       var kneeX=(hipX+footX)/2+fx*ft.knee*.38*sc,kneeZ=(hipZ+footZ)/2+fz*ft.knee*.38*sc;
       var kneeY=(hipY+footY)/2;
       limb57(hipX,hipY,hipZ,kneeX,kneeY,kneeZ,.6*sc,shade(e.c,.72));
       limb57(kneeX,kneeY,kneeZ,footX,footY+.12*sc,footZ,.52*sc,shade(e.c,.6));
       box(footX+fx*.18*sc,footY,footZ+fz*.18*sc,.72*sc,.34*sc,.95*sc,'#111827');
     });
     var tx=e.x+leanX,tz=e.z+leanZ,breathW=1+P57.breath*.03*(1-P57.mv);
     box(tx,hipY,tz,1.9*sc*breathW,1.9*sc*P57.squash,1.1*sc,e.c);
     box(tx,hipY+.35*sc,tz+.58*sc,1.95*sc,.36*sc,.14,Q.hex);
     box(tx-fx*.78*sc,hipY+.45*sc,tz-fz*.78*sc,1.3*sc,1.55*sc,.5*sc,'#7c2d12');
     /* two-segment arms: counter-swing / aim / reload / attack */
     [[P57.armL,-1],[P57.armR,1]].forEach(function(pair){
       var am=pair[0],side=pair[1];
       var shX=tx+ex*(1.15+am.out*.5)*sc*side,shZ=tz+ez*(1.15+am.out*.5)*sc*side;
       var shY=hipY+1.62*sc*P57.squash;
       var handX=shX+fx*am.fwd*K+ex*am.out*.6*sc*side;
       var handZ=shZ+fz*am.fwd*K+ez*am.out*.6*sc*side;
       var handY=hipY+(0.25+am.lift*1.55)*sc;
       var elX=(shX+handX)/2-fx*.22*sc,elZ=(shZ+handZ)/2-fz*.22*sc;
       var elY=(shY+handY)/2-.3*sc;
       limb57(shX,shY,shZ,elX,elY,elZ,.56*sc,e.c);
       limb57(elX,elY,elZ,handX,handY,handZ,.48*sc,shade(e.c,1.12));
       box(shX,shY-.1*sc,shZ,.85*sc,.5*sc,.85*sc,shade(e.c,1.35));
       if(side>0)box(handX+fx*.85*sc,handY-.12*sc,handZ+fz*.85*sc,.45*sc,.45*sc,2.2*sc,'#1f2937');
     });
     /* head with look yaw/pitch + breathing */
     var hYaw=eface+P57.headYaw,hx=tx+Math.sin(hYaw)*.22*sc,hz=tz+Math.cos(hYaw)*.22*sc;
     var hy=hipY+1.9*sc*P57.squash-P57.headPitch*.3*sc;
     box(hx,hy,hz,1.3*sc,1.3*sc,1.3*sc,'#fbbf24');
     box(hx+Math.sin(hYaw)*.68*sc,hy+.42*sc-P57.headPitch*.25*sc,hz+Math.cos(hYaw)*.68*sc,
       1.15*sc,.42*sc,.16,e.kind==='ghoul'?'#a3e635':'#111827');
     box(hx,hy+1.3*sc,hz,1.55*sc,.5*sc,1.55*sc,e.kind==='boss'?'#e11d48':'#1f2937',
       e.name||e.kind.toUpperCase());
     if(e.kind==='boss'){box(tx-fx*.95*sc,hipY+.1*sc,tz-fz*.95*sc,2.2*sc,3.1*sc,.3,'#831843');
       box(hx-.8*sc,hy+1.8*sc,hz,.4*sc,1.1*sc,.4*sc,'#fde68a');
       box(hx+.8*sc,hy+1.8*sc,hz,.4*sc,1.1*sc,.4*sc,'#fde68a');
       flat(e.x,e.z,11+Math.sin(s.t*3)*1.2,9,'rgba(225,29,72,.20)')}
     }
     var hpTop=proj(e.x,5.9*sc+bob,e.z);if(hpTop&&e.maxhp>1)faces.push({hpbar:hpTop,frac:clamp(e.hp/e.maxhp,0,1),z:hpTop.z});
   }});
 if(s.ping){beam(s.ping.x,s.ping.z,'rgba(253,230,138,.8)');box(s.ping.x,0,s.ping.z,1.4,1.4,1.4,'#fde68a','PING')}
 function car(x,z,c,label,ent){shadow(x,z,3.4);
   var CP57=ent?an57(ent,x,0,z,{face:ent.a||0,sprint:!!(keys.shift&&s.boost>0)}):null;
   var cbounce=CP57?(Math.abs(Math.sin(CP57.ph*2))*.07*CP57.mv+CP57.breath*.015):0;
   var croll=CP57?CP57.roll*.8:0;
   box(x,.55+cbounce,z+croll,4.8,1.25,2.7,c,label);
   box(x,.55,z,5.1,.5,2.9,shade(c,.62));box(x,1.82,z,4.9,.32,1.1,'#f8fafc');
   box(x-.2,1.8,z,2.5,1.1,2.3,'#bfdbfe');box(x-.2,2.92,z,2.1,.3,1.9,shade(c,1.3));
   box(x-2.5,1.9,z,.5,.9,3.1,Q.hex);box(x-2.5,1.25,z,.4,1.1,.5,'#111827');
   WHEEL_C.forEach(function(w){box(x+w[0],0,z+w[1],1.2,1.2,.62,'#111827');
     var wsp=CP57?CP57.ph*2.4:0;
     box(x+w[0]+Math.cos(wsp)*.3,.34+Math.sin(wsp)*.3,z+w[1]+(w[1]>0?.34:-.34),.55,.55,.14,'#e2e8f0')});
   /* driver: helmet head looks toward travel, arms on wheel, lean in turns */
   if(CP57){var dlean=croll*1.6,dhead=Math.max(-.5,Math.min(.5,CP57.turn*.12));
     box(x-.2,2.15+cbounce,z+dlean,1.0,.95,1.0,shade(c,.85));
     box(x-.2+Math.sin(dhead)*.3,3.05+cbounce-Math.abs(dhead)*.1,z+dlean+Math.cos(dhead)*.1,.95,.95,.95,'#fbbf24');
     box(x-.2+Math.sin(dhead)*.75,3.35+cbounce,z+dlean,.8,.3,.8,'#111827');
     limb57(x-.2,2.7+cbounce,z-.75+dlean,x+.75,2.45+cbounce,z-.55+dlean,.34,shade(c,.85));
     limb57(x-.2,2.7+cbounce,z+.75+dlean,x+.75,2.45+cbounce,z+.55+dlean,.34,shade(c,.85));}
   box(x+2.45,.85,z-.75,.35,.5,.7,'#fef9c3');box(x+2.45,.85,z+.75,.35,.5,.7,'#fef9c3');
   box(x-2.62,.8,z-.8,.3,.42,.65,'#ef4444');box(x-2.62,.8,z+.8,.3,.42,.65,'#ef4444')}
 if(CFG.type==='turbo'){
   shadow(ball.x,ball.z,1.8,2.4);var bsp=Math.sin(s.t*4)*.3;
   box(ball.x,.2,ball.z,2.4,2.4,2.4,'#ffffff');box(ball.x,1.1,ball.z,2.58,.72,2.58,'#1f2937');
   box(ball.x+bsp,2.55,ball.z,.9,.5,.9,'#1f2937');box(ball.x-bsp,.2,ball.z-1.24,.9,.9,.14,'#1f2937');
   flat(ball.x,ball.z,5.4,5.4,'rgba(56,189,248,.18)');
   if(s.botRespawn<=0)car(botCar.x,botCar.z,'#2563eb','BOT',botCar);
   car(p.x,p.z,'#dc2626','YOU',p);
   if(keys.shift&&s.boost>0){var bfl=1.5+Math.sin(s.t*34)*.55;
     box(p.x-Math.cos(p.a)*3.6,.65,p.z-Math.sin(p.a)*3.6,bfl,1.05,bfl,'#f97316');
     box(p.x-Math.cos(p.a)*4.5,.8,p.z-Math.sin(p.a)*4.5,bfl*.6,.75,bfl*.6,'#fde68a')}
 }else{
   shadow(p.x,p.z,1.8,5);
   var PP57=an57(p,p.x,p.y,p.z,{face:p.a||0,lookYaw:s.yaw+Math.PI,vy:p.vy,
     grounded:p.y<=0.01,crouch:!!(keys.control||keys.ctrl),sprint:!!keys.shift,
     dodge:s.dashCd>1.95||!!(keys.shift&&keys[' ']),
     shoot:!!mouse.down&&CFG.type!=='emberfall',reload:s.reload>0,
     attack:CFG.type==='emberfall'&&!!mouse.down,interact:!!keys.f});
   p._pose57=PP57;
   var pbob=PP57.bob*1.9,pfx=Math.sin(p.a||0),pfz=Math.cos(p.a||0),pex=pfz,pez=-pfx;
   var pleanX=pfx*PP57.lean*1.5+pex*PP57.roll,pleanZ=pfz*PP57.lean*1.5+pez*PP57.roll;
   var phipY=p.y+1.6+pbob;
   [[PP57.footL,-1],[PP57.footR,1]].forEach(function(pair){
     var ft=pair[0],side=pair[1];
     var hipX=p.x+pex*.42*side+pleanX*.4,hipZ=p.z+pez*.42*side+pleanZ*.4;
     var footX=p.x+pex*.42*side+pfx*ft.fwd*1.9,footZ=p.z+pez*.42*side+pfz*ft.fwd*1.9;
     var footY=p.y+ft.lift*1.9;
     var kneeX=(hipX+footX)/2+pfx*ft.knee*.38,kneeZ=(hipZ+footZ)/2+pfz*ft.knee*.38;
     limb57(hipX,phipY,hipZ,kneeX,(phipY+footY)/2,kneeZ,.6,'#1d4ed8');
     limb57(kneeX,(phipY+footY)/2,kneeZ,footX,footY+.12,footZ,.52,'#1e40af');
     box(footX+pfx*.18,footY,footZ+pfz*.18,.72,.34,.95,'#111827');
   });
   var ptx=p.x+pleanX,ptz=p.z+pleanZ;
   box(ptx,phipY,ptz,1.9*(1+PP57.breath*.03*(1-PP57.mv)),1.9*PP57.squash,1.1,'#0b7fd4');
   box(ptx,phipY+.35,ptz-.58,1.95,.36,.14,Q.hex);
   box(ptx-pfx*.78,phipY+.45,ptz-pfz*.78,1.3,1.55,.5,'#7c2d12');
   box(ptx,phipY+.15,ptz+.95,1.7,2.6,.26,Q.hex);
   [[PP57.armL,-1],[PP57.armR,1]].forEach(function(pair){
     var am=pair[0],side=pair[1];
     var shX=ptx+pex*(1.15+am.out*.5)*side,shZ=ptz+pez*(1.15+am.out*.5)*side;
     var shY=phipY+1.62*PP57.squash;
     var handX=shX+pfx*am.fwd*1.9+pex*am.out*.6*side;
     var handZ=shZ+pfz*am.fwd*1.9+pez*am.out*.6*side;
     var handY=phipY+0.25+am.lift*1.55;
     var elX=(shX+handX)/2-pfx*.22,elZ=(shZ+handZ)/2-pfz*.22,elY=(shY+handY)/2-.3;
     limb57(shX,shY,shZ,elX,elY,elZ,.56,'#0b7fd4');
     limb57(elX,elY,elZ,handX,handY,handZ,.48,'#38bdf8');
     box(shX,shY-.1,shZ,.85,.5,.85,'#38bdf8');
     if(side>0)box(handX+pfx*.85,handY-.12,handZ+pfz*.85,.45,.45,2.2,'#1f2937');
   });
   var phYaw=(p.a||0)+PP57.headYaw;
   var phx=ptx+Math.sin(phYaw)*.22,phz=ptz+Math.cos(phYaw)*.22;
   var phy=phipY+1.9*PP57.squash-PP57.headPitch*.3;
   box(phx,phy,phz,1.3,1.3,1.3,'#fbbf24');
   box(phx+Math.sin(phYaw)*.68,phy+.42-PP57.headPitch*.25,phz+Math.cos(phYaw)*.68,1.15,.42,.16,'#111827');
   box(phx,phy+1.3,phz,1.55,.5,1.55,'#111827','YOU');
   if(s.mount){box(p.x,p.y-.4,p.z,3.6,1.4,1.8,'#92400e','MOUNT')}
 }
 /* character/player/car gloss + gear detail pass (visual-only) */
 if(GFX.detail>=1){
   ents.forEach(function(e){
     if(e.hp<=0||e.done)return;
     if(['bot','guard','ghoul','boss','ally'].indexOf(e.kind)<0)return;
     if(Math.hypot(e.x-cx,e.z-cz)>54)return;
     var cbob=e._pose57?e._pose57.bob*1.9*e.sc:0;
     box(e.x-1.35*e.sc,3.28*e.sc+cbob,e.z,1.05*e.sc,.62*e.sc,1.05*e.sc,shade(e.c,1.5));
     box(e.x+1.35*e.sc,3.28*e.sc+cbob,e.z,1.05*e.sc,.62*e.sc,1.05*e.sc,shade(e.c,1.5));
     box(e.x,2.62*e.sc+cbob,e.z-.62*e.sc,.85*e.sc,.85*e.sc,.16,Q.hex);
     box(e.x-.42*e.sc,cbob,e.z+.18,.78*e.sc,.42*e.sc,1.05*e.sc,'#111827');
     box(e.x+.42*e.sc,cbob,e.z-.18,.78*e.sc,.42*e.sc,1.05*e.sc,'#111827');
     if(GFX.detail>=2)box(e.x,4.98*e.sc+cbob,e.z,.5*e.sc,.34*e.sc,1.6*e.sc,Q.hex);
   });
   if(CFG.type==='turbo'){
     box(p.x,2.02,p.z,3.4,.26,.85,'#f8fafc');
     if(s.botRespawn<=0)box(botCar.x,2.02,botCar.z,3.4,.26,.85,'#bfdbfe');
     flat(ball.x,ball.z,6.4,6.4,'rgba(255,255,255,.10)',.05);
   }else{
     var pbob2=p._pose57?p._pose57.bob*1.9:0;
     box(p.x-1.35,p.y+3.28+pbob2,p.z,1.05,.62,1.05,'#7dd3fc');
     box(p.x+1.35,p.y+3.28+pbob2,p.z,1.05,.62,1.05,'#7dd3fc');
     box(p.x,p.y+2.62+pbob2,p.z-.62,.85,.85,.16,Q.hex);
     box(p.x-.42,p.y+pbob2,p.z+.18,.78,.42,1.05,'#111827');
     box(p.x+.42,p.y+pbob2,p.z-.18,.78,.42,1.05,'#111827');
   }
 }
 shots.forEach(function(sh){var pr=proj(sh.x,2.6,sh.z);if(pr)faces.push({dot:pr,c:sh.friendly?'#fde68a':'#f87171',z:pr.z})});
 parts.forEach(function(pt){var pr=proj(pt.x,pt.y,pt.z);if(pr)faces.push({dot:pr,c:pt.c,z:pr.z})});
 faces.sort(function(a,b){return b.z-a.z});
 faces.forEach(function(f){
   if(f.beam){var blw=Math.max(2,f.beam[0].sc*.14);
     ctx.globalAlpha=.32;ctx.strokeStyle=f.c;ctx.lineWidth=blw*3.2;
     ctx.beginPath();ctx.moveTo(f.beam[0].x,f.beam[0].y);ctx.lineTo(f.beam[1].x,f.beam[1].y);ctx.stroke();
     ctx.globalAlpha=1;ctx.lineWidth=blw;
     ctx.beginPath();ctx.moveTo(f.beam[0].x,f.beam[0].y);ctx.lineTo(f.beam[1].x,f.beam[1].y);ctx.stroke();return}
   if(f.hpbar){var hw=Math.max(26,Math.min(74,f.hpbar.sc*2.6));
     ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(f.hpbar.x-hw/2-1,f.hpbar.y-1,hw+2,9);
     ctx.fillStyle=f.frac>.45?'#4ade80':f.frac>.22?'#fbbf24':'#f87171';
     ctx.fillRect(f.hpbar.x-hw/2,f.hpbar.y,hw*f.frac,7);
     ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(f.hpbar.x-hw/2,f.hpbar.y,hw*f.frac,3);return}
   if(f.label){ctx.font='bold '+Math.max(10,Math.min(22,f.sc*.55))+'px Arial';ctx.textAlign='center';
     var w=ctx.measureText(f.label).width+12;
     ctx.fillStyle='rgba(6,10,20,.72)';ctx.beginPath();
     if(ctx.roundRect)ctx.roundRect(f.x-w/2,f.y-16,w,20,7);else ctx.rect(f.x-w/2,f.y-16,w,20);
     ctx.fill();ctx.strokeStyle='rgba('+Q.accent+',.75)';ctx.lineWidth=1.2;ctx.stroke();
     ctx.fillStyle='#fff';ctx.fillText(f.label,f.x,f.y);return}
   if(f.dot){var dr=Math.max(2,f.dot.sc*.12);
     if(dr>3){ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(f.dot.x,f.dot.y,dr*2.3,0,7);ctx.fillStyle=f.c;ctx.fill()}
     ctx.globalAlpha=1;ctx.beginPath();ctx.arc(f.dot.x,f.dot.y,dr,0,7);ctx.fillStyle=f.c;ctx.fill();
     ctx.beginPath();ctx.arc(f.dot.x-dr*.3,f.dot.y-dr*.3,dr*.4,0,7);ctx.fillStyle='rgba(255,255,255,.85)';ctx.fill();return}
   /* lit face: vertical material gradient, procedural noise speckle,
      specular sheen strip and sun rim on the top edge (quality-scaled) */
   var minX=Math.min(f.pts[0].x,f.pts[1].x,f.pts[2].x,f.pts[3].x);
   var maxX=Math.max(f.pts[0].x,f.pts[1].x,f.pts[2].x,f.pts[3].x);
   var minY=Math.min(f.pts[0].y,f.pts[1].y,f.pts[2].y,f.pts[3].y);
   var maxY=Math.max(f.pts[0].y,f.pts[1].y,f.pts[2].y,f.pts[3].y);
   var faceArea=(maxX-minX)*(maxY-minY);
   ctx.beginPath();f.pts.forEach(function(pt,i){i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y)});ctx.closePath();
   if(GFX.detail>=1&&f.cTop&&faceArea>(GFX.detail>=3?340:680)&&f.z<56){
     var fg3=ctx.createLinearGradient(minX,minY,maxX,maxY);
     fg3.addColorStop(0,f.cTop);fg3.addColorStop(.55,f.c);fg3.addColorStop(1,f.cBot);
     ctx.fillStyle=fg3;
   }else ctx.fillStyle=f.c;
   ctx.fill();
   if(GFX.detail>=2&&f.seed!==undefined&&faceArea>1500&&f.z<46){
     ctx.save();ctx.clip();
     var speckN=GFX.detail>=3?8:5;
     for(var sk=0;sk<speckN;sk++){
       var fr1=Math.abs(Math.sin((f.seed+sk*.173)*91.7)*43758)%1;
       var fr2=Math.abs(Math.sin((f.seed+sk*.311)*57.3)*24634)%1;
       ctx.fillStyle=sk%2?'rgba(255,255,255,.075)':'rgba(0,0,0,.10)';
       ctx.fillRect(minX+fr1*(maxX-minX),minY+fr2*(maxY-minY),1.6+(sk%3),1.6+(sk%2));
     }
     ctx.restore();
   }
   if(f.spec&&f.spec>.05&&faceArea>260){
     var cxp2=(f.pts[0].x+f.pts[1].x+f.pts[2].x+f.pts[3].x)/4;
     var cyp2=(f.pts[0].y+f.pts[1].y+f.pts[2].y+f.pts[3].y)/4;
     ctx.fillStyle='rgba(255,250,235,'+Math.min(.38,f.spec).toFixed(3)+')';
     ctx.beginPath();
     ctx.moveTo(f.pts[0].x,f.pts[0].y);ctx.lineTo(f.pts[1].x,f.pts[1].y);
     ctx.lineTo(f.pts[1].x+(cxp2-f.pts[1].x)*.30,f.pts[1].y+(cyp2-f.pts[1].y)*.30);
     ctx.lineTo(f.pts[0].x+(cxp2-f.pts[0].x)*.30,f.pts[0].y+(cyp2-f.pts[0].y)*.30);
     ctx.closePath();ctx.fill();
   }
   if(f.z<58){ctx.strokeStyle=f.top?'rgba(255,255,255,.30)':'rgba(0,0,0,.18)';ctx.lineWidth=1;ctx.stroke()}
   if(GFX.detail>=1&&f.top){ctx.strokeStyle='rgba(255,246,220,'+(.22+Math.min(.5,(f.spec||0)*1.4)).toFixed(3)+')';
     ctx.lineWidth=1.4;ctx.beginPath();
     ctx.moveTo(f.pts[0].x,f.pts[0].y);ctx.lineTo(f.pts[1].x,f.pts[1].y);ctx.stroke()}
 });
 // zone ring / vignette / crosshair / hp bar
 if((CFG.type==='bloxnite'||CFG.type==='summit')){ctx.strokeStyle='rgba(168,85,247,.8)';ctx.lineWidth=3;ctx.beginPath();for(var zi=0;zi<=40;zi++){var za=zi/40*Math.PI*2,zp=proj(Math.cos(za)*s.zone,1,Math.sin(za)*s.zone);if(zp){zi?ctx.lineTo(zp.x,zp.y):ctx.moveTo(zp.x,zp.y)}}ctx.stroke()}
 /* post-processing (respecting the launcher post flag): bloom-ish sun
    glow, soft colour grade, vignette, ultra film grain. HUD is drawn
    after this, so panels/text are never darkened or occluded by post. */
 polishQ();
 if(GFX.post){
   var bloom=ctx.createRadialGradient(sunX,sunY,8,sunX,sunY,haloR*1.9);
   bloom.addColorStop(0,'rgba(255,244,205,'+(.20+.06*GFX.detail)*(0.35+.65*sunFace)+')');
   bloom.addColorStop(1,'rgba(255,244,205,0)');
   ctx.fillStyle=bloom;ctx.fillRect(0,0,W,H);
   try{ctx.globalCompositeOperation='soft-light';
     ctx.fillStyle='rgba('+Q.accent+','+(.16+.05*GFX.detail)+')';
     ctx.fillRect(0,0,W,H);
     ctx.globalCompositeOperation='source-over';}catch(e){
     ctx.globalCompositeOperation='source-over';}
   var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.40,W/2,H/2,Math.max(W,H)*.74);
   vg.addColorStop(0,'rgba('+Q.dark+',0)');
   vg.addColorStop(.72,'rgba('+Q.dark+',.10)');
   vg.addColorStop(1,'rgba('+Q.dark+','+(.26+.05*GFX.detail)+')');
   ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
   if(GFX.detail>=3){ctx.fillStyle='rgba(255,255,255,.045)';
     for(var gr=0;gr<200;gr++){
       var gxx=Math.abs(Math.sin(gr*127.1+((s.t*24)|0)*311.7)*43758)%1;
       var gyy=Math.abs(Math.sin(gr*269.5+((s.t*24)|0)*183.3)*28001)%1;
       ctx.fillRect(gxx*W,gyy*H,1.4,1.4)}}
 }
 var csp=mouse.down?18:13;
 ctx.strokeStyle='rgba('+Q.accent+',.85)';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(W/2,H/2,mouse.down?12:9,0,7);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2-csp,H/2);ctx.lineTo(W/2-4,H/2);ctx.moveTo(W/2+4,H/2);ctx.lineTo(W/2+csp,H/2);ctx.moveTo(W/2,H/2-csp);ctx.lineTo(W/2,H/2-4);ctx.moveTo(W/2,H/2+4);ctx.lineTo(W/2,H/2+csp);ctx.stroke();ctx.beginPath();ctx.arc(W/2,H/2,2,0,7);ctx.fillStyle='#fff';ctx.fill();
  
 drawExtra();
 if(s.over){ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillRect(0,0,W,H);ctx.fillStyle=s.won?'#4ade80':'#f87171';ctx.font='900 54px Arial';ctx.textAlign='center';ctx.fillText(s.won?'YOU WIN!':'GAME OVER',W/2,H/2-16);ctx.fillStyle='#fff';ctx.font='22px Arial';ctx.fillText(s.msg,W/2,H/2+28);ctx.font='17px Arial';ctx.fillText('Tap Restart to play again, or Leave.',W/2,H/2+62)}
}
hud();
return{step:step,draw:draw,resize:fitCanvas,clearInput:clearInput,destroy:function(){clearInput();_listeners.forEach(function(l){try{window.removeEventListener(l[0],l[1])}catch(e){}});_listeners=[]},state:function(){return s},player:function(){return p},ents:function(){return ents}};
}};

/* level data */
window.__LB_PACK__.level={"id":"breakout-zone","version":"2.1.3","seed":1350,"decor":[{"x":-45,"z":-45,"h":1},{"x":-8,"z":8,"h":2},{"x":29,"z":-29,"h":3},{"x":-24,"z":24,"h":4},{"x":13,"z":-13,"h":5},{"x":-40,"z":40,"h":1},{"x":-3,"z":3,"h":2},{"x":34,"z":-34,"h":3},{"x":-19,"z":19,"h":4},{"x":18,"z":-18,"h":5},{"x":-35,"z":35,"h":1},{"x":2,"z":-2,"h":2},{"x":39,"z":-39,"h":3},{"x":-14,"z":14,"h":4},{"x":23,"z":-23,"h":5},{"x":-30,"z":30,"h":1},{"x":7,"z":-7,"h":2},{"x":44,"z":-44,"h":3},{"x":-9,"z":9,"h":4},{"x":28,"z":-28,"h":5},{"x":-25,"z":25,"h":1},{"x":12,"z":-12,"h":2},{"x":-41,"z":41,"h":3},{"x":-4,"z":4,"h":4},{"x":33,"z":-33,"h":5},{"x":-20,"z":20,"h":1},{"x":17,"z":-17,"h":2},{"x":-36,"z":36,"h":3},{"x":1,"z":-1,"h":4},{"x":38,"z":-38,"h":5},{"x":-15,"z":15,"h":1},{"x":22,"z":-22,"h":2},{"x":-31,"z":31,"h":3},{"x":6,"z":-6,"h":4},{"x":43,"z":-43,"h":5},{"x":-10,"z":10,"h":1},{"x":27,"z":-27,"h":2},{"x":-26,"z":26,"h":3},{"x":11,"z":-11,"h":4},{"x":-42,"z":42,"h":5},{"x":-5,"z":5,"h":1},{"x":32,"z":-32,"h":2},{"x":-21,"z":21,"h":3},{"x":16,"z":-16,"h":4},{"x":-37,"z":37,"h":5},{"x":0,"z":0,"h":1},{"x":37,"z":-37,"h":2},{"x":-16,"z":16,"h":3},{"x":21,"z":-21,"h":4},{"x":-32,"z":32,"h":5},{"x":5,"z":-5,"h":1},{"x":42,"z":-42,"h":2},{"x":-11,"z":11,"h":3},{"x":26,"z":-26,"h":4},{"x":-27,"z":27,"h":5},{"x":10,"z":-10,"h":1},{"x":-43,"z":43,"h":2},{"x":-6,"z":6,"h":3},{"x":31,"z":-31,"h":4},{"x":-22,"z":22,"h":5}]};
