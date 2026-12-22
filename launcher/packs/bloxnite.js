/* Lumiblox 3D game pack bloxnite v2.1.2 - original code/art (c) Jeffery */
window.__LB_PACK__={id:'bloxnite',version:'2.1.2',start:function(api){
'use strict';
var CFG={"type":"bloxnite","title":"Bloxnite","sky":["#1e1b4b","#7c3aed"],"ground":"#14532d","sun":"#f59e0b","wall":"#365314","props":24,"propColors":["#166534","#854d0e","#475569","#7c2d12"],"hud":"HP {hp} · {left} left · WASD move, Q/E or drag mouse to look, click/Space shoot. Stay in the zone!","lose":"You were eliminated. Restart and drop again.","spawns":[["bot",30,0,60,"#db2777",1],["bot",23,19,60,"#db2777",1],["bot",5,30,60,"#db2777",1],["bot",-15,26,60,"#db2777",1],["bot",-28,10,60,"#db2777",1],["bot",-28,-10,60,"#db2777",1],["bot",-15,-26,60,"#db2777",1],["bot",5,-30,60,"#db2777",1],["bot",23,-19,60,"#db2777",1],["loot",-14,-10,1,"#22c55e",1],["loot",16,8,1,"#22c55e",1],["loot",4,-24,1,"#22c55e",1],["tree",-22,6,3,"#15803d",1],["tree",20,-16,3,"#15803d",1],["tree",8,24,3,"#15803d",1],["crate",-8,-28,1,"#a855f7",1],["crate",26,22,1,"#3b82f6",1]],"controls":"WASD · drag look · click shoot · 1-3 weapons · F wall G ramp · R reload"};
api=api||{};CFG.sky=CFG.sky||['#1e293b','#475569'];CFG.ground=CFG.ground||'#334155';CFG.sun=CFG.sun||'#fde68a';CFG.wall=CFG.wall||'#475569';CFG.propColors=CFG.propColors&&CFG.propColors.length?CFG.propColors:['#64748b'];CFG.spawns=CFG.spawns||[];CFG.props=CFG.props||0;CFG.hud=CFG.hud||'';CFG.title=CFG.title||'Lumiblox';CFG.lose=CFG.lose||'Game over.';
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
   var dpr=Math.min(2,(typeof window!=='undefined'&&window.devicePixelRatio)||1);
   var tw=Math.max(320,Math.min(2560,Math.round(cw*dpr))),th=Math.max(240,Math.min(1600,Math.round(ch*dpr)));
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
function panel(x,y,w,h){ctx.fillStyle='rgba(8,12,24,.72)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,10);else ctx.rect(x,y,w,h);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.25)';ctx.stroke()}
function bar(x,y,w,h,v,max,c,label){v=fin(v,0);max=Math.max(1,fin(max,1));ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(x,y,w,h);ctx.fillStyle=c;ctx.fillRect(x,y,w*Math.max(0,Math.min(1,v/max)),h);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.strokeRect(x+.5,y+.5,w-1,h-1);ctx.fillStyle='#fff';ctx.font='bold 12px Arial';ctx.textAlign='left';ctx.fillText(label,x+6,y+h-4)}
function minimap(x,y,sz){panel(x,y,sz,sz+18);ctx.fillStyle='rgba(34,197,94,.35)';ctx.fillRect(x+6,y+6,sz-12,sz-12);
 if(CFG.type==='bloxnite'||CFG.type==='summit'){ctx.strokeStyle='#c084fc';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+sz/2,y+sz/2,s.zone/100*(sz-12),0,7);ctx.stroke()}
 ents.forEach(function(e){if(e.hp<=0||e.done)return;ctx.fillStyle=e.kind==='bot'||e.kind==='guard'||e.kind==='ghoul'?'#ef4444':e.kind==='ally'?'#38bdf8':'#fbbf24';ctx.fillRect(x+sz/2+e.x/100*(sz-12)-2,y+sz/2+e.z/100*(sz-12)-2,4,4)});
 var mx=x+sz/2+p.x/100*(sz-12),my=y+sz/2+p.z/100*(sz-12);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx-Math.sin(s.yaw)*11,my-Math.cos(s.yaw)*11);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(mx,my,4,0,7);ctx.fill();if(s.ping){ctx.fillStyle='#fde68a';ctx.beginPath();ctx.arc(x+sz/2+s.ping.x/100*(sz-12),y+sz/2+s.ping.z/100*(sz-12),4,0,7);ctx.fill()}
 ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText(CFG.type==='emberfall'?'YELLOW ZONE':CFG.type==='breakout'?'RAID MAP':'MAP',x+sz/2,y+sz+13)}
function slots(x,y,items,sel){items.forEach(function(it,i){panel(x+i*76,y,68,52);if(i===sel){ctx.strokeStyle='#fde68a';ctx.lineWidth=3;ctx.strokeRect(x+i*76+2,y+2,64,48)}ctx.fillStyle='#fff';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText(it[0],x+i*76+34,y+22);ctx.font='11px Arial';ctx.fillText(it[1],x+i*76+34,y+40)})}
function drawExtra(){
 // compass
 if(['bloxnite','summit','breakout','deadbound'].indexOf(CFG.type)>=0){panel(W/2-150,14,300,26);ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='center';var dirs=['N','NE','E','SE','S','SW','W','NW'];for(var ci=-2;ci<=2;ci++){var di=((Math.round(-s.yaw/(Math.PI/4))+ci)%8+8)%8;ctx.fillText(dirs[di],W/2+ci*58,32)}}
 // killfeed
 ctx.font='12px Arial';ctx.textAlign='right';s.feed.forEach(function(f,i){ctx.fillStyle='rgba(0,0,0,.5)';var w=ctx.measureText(f).width+14;ctx.fillRect(W-w-16,326+i*22,w,19);ctx.fillStyle='#fff';ctx.fillText(f,W-23,340+i*22)});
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
 ctx.font='900 20px Arial';ctx.textAlign='center';s.dnums.forEach(function(d,i){ctx.fillStyle='#fde68a';ctx.fillText(d.n,W/2+((i*47)%90)-45,H/2-60-d.t*46)});
 if(s.bannerT>0&&s.banner){ctx.font='900 40px Arial';ctx.textAlign='center';var bw=Math.min(W-40,ctx.measureText(s.banner).width+64);ctx.fillStyle='rgba(8,12,24,.66)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(W/2-bw/2,H*.32,bw,70,18);else ctx.rect(W/2-bw/2,H*.32,bw,70);ctx.fill();ctx.fillStyle='#fde68a';ctx.fillText(s.banner,W/2,H*.32+48)}
 if(s.intro>0){panel(W/2-300,64,600,104);ctx.fillStyle='#fff';ctx.font='900 34px Arial';ctx.textAlign='center';ctx.fillText(CFG.title,W/2,106);ctx.font='16px Arial';ctx.fillText(CFG.controls||'WASD move · mouse look · click action',W/2,136);ctx.font='13px Arial';ctx.fillStyle='#cbd5e1';ctx.fillText('Original Lumiblox version — BOT opponents, free Coins on win',W/2,158)}
}

function hud(){var base=CFG.hud.replace('{hp}',Math.ceil(s.hp)).replace('{score}',s.score).replace('{loot}',s.loot).replace('{wood}',s.wood).replace('{ore}',s.ore).replace('{scrap}',s.scrap).replace('{fuel}',s.fuel).replace('{o2}',Math.ceil(s.o2)).replace('{time}',Math.ceil(s.time)).replace('{g0}',s.goals[0]).replace('{g1}',s.goals[1]).replace('{left}',ents.filter(function(e){return e.hp>0&&(e.kind==='bot')}).length+1).replace('{boss}',boss?Math.max(0,Math.ceil(boss.hp)):0).replace('{prog}',Math.floor(s.progress)).replace('{ammo}',s.ammo);try{if(api.hud)api.hud(s.msg||base)}catch(e){}}
function win(c,m){if(s.over)return;s.over=true;s.won=true;s.msg=m;clearInput();try{if(api.win)api.win(c,m)}catch(e){}hud()}
function lose(m){if(s.over)return;s.over=true;s.msg=m;clearInput();try{if(api.lose)api.lose(m)}catch(e){}hud()}
function shoot(tx,tz,dmg,friendly,sp){tx=fin(tx,p.x);tz=fin(tz,p.z);dmg=Math.max(0,fin(dmg,10));sp=clamp(sp||55,5,140);shots.push({x:friendly?p.x:tx,z:friendly?p.z:tz,vx:0,vz:0,dmg:dmg,friendly:friendly,life:1.2,tx:tx,tz:tz,sp:sp||55});var sh=shots[shots.length-1];var sx=friendly?p.x:tx,sz=friendly?p.z:tz;var ex=friendly?tx:p.x+rnd(-3,3),ez=friendly?tz:p.z+rnd(-3,3);var m=Math.hypot(ex-sx,ez-sz)||1;sh.x=sx;sh.z=sz;sh.vx=(ex-sx)/m*sh.sp;sh.vz=(ez-sz)/m*sh.sp}
function burst(x,z,c){for(var i=0;i<10;i++)parts.push({x:x,z:z,y:rnd(.5,2.5),vx:rnd(-6,6),vz:rnd(-6,6),vy:rnd(2,7),life:.6,c:c})}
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
function shade(hex,f){if(!hex||hex[0]!=='#'||hex.length<7)return hex||'#888';var n=parseInt(hex.slice(1),16);if(!isFinite(n))return '#888';f=clamp(f,0,2);var r=Math.min(255,((n>>16)&255)*f),g=Math.min(255,((n>>8)&255)*f),b=Math.min(255,(n&255)*f);return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
var _drawN=0;
function draw(){
 if(!ctx)return;if((++_drawN%20)===0)fitCanvas(); // resize events handle it instantly; this is a cheap safety net, no per-frame layout reads
 var grd=ctx.createLinearGradient(0,0,0,H);grd.addColorStop(0,CFG.sky[0]);grd.addColorStop(.42,CFG.sky[1]);grd.addColorStop(.55,shade(CFG.sky[1],1.25));grd.addColorStop(.56,CFG.ground);grd.addColorStop(1,shade(CFG.ground,.5));
 ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
 // stars (space/night themes) + sun/moon with glow + drifting clouds + far ridge
 var starry=['driftbreath','astra','bloxnite','deadbound'].indexOf(CFG.type)>=0;
 if(starry){ctx.fillStyle='rgba(255,255,255,.85)';for(var i=0;i<70;i++){ctx.globalAlpha=.35+((i*37)%60)/100;ctx.fillRect((i*173)%Math.max(1,W),(i*97)%Math.max(1,H*.42),2,2)}ctx.globalAlpha=1}
 var sunX=W*.82,sunY=H*.14;for(var gi=3;gi>=1;gi--){ctx.beginPath();ctx.arc(sunX,sunY,30+gi*16,0,7);ctx.fillStyle='rgba(255,240,200,'+(0.05*gi)+')';ctx.fill()}
 ctx.beginPath();ctx.arc(sunX,sunY,30,0,7);ctx.fillStyle=CFG.sun;ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.20)';for(var ci2=0;ci2<7;ci2++){var cxp=((ci2*211+s.t*(4+ci2))%(W+260))-130,cyp=H*(.06+ (ci2%3)*.07);ctx.beginPath();if(ctx.ellipse)ctx.ellipse(cxp,cyp,64,15,0,0,7);else ctx.arc(cxp,cyp,34,0,7);ctx.fill();ctx.beginPath();if(ctx.ellipse)ctx.ellipse(cxp+38,cyp+5,44,11,0,0,7);else ctx.arc(cxp+38,cyp+5,24,0,7);ctx.fill()}
 ctx.fillStyle=shade(CFG.wall,.72);ctx.beginPath();ctx.moveTo(0,H*.56);for(var mi=0;mi<=12;mi++){ctx.lineTo(W*mi/12,H*.56-((mi*53)%70)-14)}ctx.lineTo(W,H*.56);ctx.closePath();ctx.globalAlpha=.55;ctx.fill();ctx.globalAlpha=1;
 var camDist=CFG.type==='turbo'?20:CFG.type==='emberfall'?26:(CFG.type==='summit'||CFG.type==='breakout')?7:16,camH=CFG.type==='emberfall'?22:(CFG.type==='summit'||CFG.type==='breakout')?5.2:8.5;
 var cx=p.x+Math.sin(s.yaw)*camDist,cz=p.z+Math.cos(s.yaw)*camDist;
 if(CFG.type==='turbo'){cx=p.x-Math.cos(p.a)*20;cz=p.z-Math.sin(p.a)*20}
 var cy=camH+p.y*.5;
 var fyaw=CFG.type==='turbo'?Math.atan2(-(p.z-cz),-(p.x-cx)):s.yaw;
 // view basis: forward = -(sin yaw, cos yaw) in xz for normal; turbo from car dir
 var fx,fz;
 if(CFG.type==='turbo'){fx=Math.cos(p.a);fz=Math.sin(p.a)}else{fx=-Math.sin(s.yaw);fz=-Math.cos(s.yaw)}
 var rx=-fz,rz=fx;
 var shakeX=s.shake>0?rnd(-4,4):0,shakeY=s.shake>0?rnd(-3,3):0;s.shake=Math.max(0,s.shake-.35/60);
 var focal=H*1.04;function proj(x,y,z){x=fin(x,0);y=fin(y,0);z=fin(z,0);var dx=x-cx,dy=y-cy,dz=z-cz;var vx=dx*rx+dz*rz,vz=dx*fx+dz*fz;if(!(vz>1.2))return null;var sc=focal/vz;return{x:W/2+vx*sc+shakeX,y:H*.52-dy*sc+shakeY,sc:sc,z:vz}}
 var faces=[];
 function box(x,y,z,w,h,d,c,label){
   var cs=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(function(v){return proj(x+v[0]*w/2,y+v[1]*h,z+v[2]*d/2)});
   if(cs.some(function(v){return !v}))return;
   var quads=[[[4,5,6,7],1.15],[[0,1,5,4],.72],[[1,2,6,5],.88],[[2,3,7,6],.6],[[3,0,4,7],.8]];
   quads.forEach(function(q){var pts=q[0].map(function(k){return cs[k]});var zavg=pts.reduce(function(a,v){return a+v.z},0)/4;faces.push({pts:pts,c:shade(c,q[1]),z:zavg})});
   if(label){var top=proj(x,y+h+1.1,z);if(top)faces.push({label:label,x:top.x,y:top.y,z:top.z,sc:top.sc})}
 }
 function flat(x,z,w,d,c){var cs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(v){return proj(x+v[0]*w/2,.04,z+v[1]*d/2)});if(cs.some(function(v){return !v}))return;faces.push({pts:cs,c:c,z:cs.reduce(function(a,v){return a+v.z},0)/4+.01})}
 function shadow(x,z,r){flat(x,z,r*2,r*1.5,'rgba(0,0,0,.30)')}
 function beam(x,z,c){var a=proj(x,0,z),b=proj(x,26,z);if(a&&b)faces.push({beam:[a,b],c:c,z:a.z})}
 // ground: checker tiles (depth cue) + theme path/pitch markings, drawn before boxes
 for(var gx=-50;gx<50;gx+=10)for(var gz=-50;gz<50;gz+=10){if(((gx+gz)/10)%2===0)continue;var t1=proj(gx,0,gz),t2=proj(gx+10,0,gz),t3=proj(gx+10,0,gz+10),t4=proj(gx,0,gz+10);if(t1&&t2&&t3&&t4){ctx.beginPath();ctx.moveTo(t1.x,t1.y);ctx.lineTo(t2.x,t2.y);ctx.lineTo(t3.x,t3.y);ctx.lineTo(t4.x,t4.y);ctx.closePath();ctx.fillStyle='rgba(255,255,255,.055)';ctx.fill()}}
 ctx.strokeStyle='rgba(255,255,255,.13)';ctx.lineWidth=1;
 for(var g=-50;g<=50;g+=10){var a1=proj(g,0,-50),a2=proj(g,0,50),b1=proj(-50,0,g),b2=proj(50,0,g);
   if(a1&&a2){ctx.beginPath();ctx.moveTo(a1.x,a1.y);ctx.lineTo(a2.x,a2.y);ctx.stroke()}
   if(b1&&b2){ctx.beginPath();ctx.moveTo(b1.x,b1.y);ctx.lineTo(b2.x,b2.y);ctx.stroke()}}
 if(CFG.type==='turbo'){box(-47,0,0,2,7,18,'#2563eb','GOAL');box(47,0,0,2,7,18,'#dc2626','GOAL');box(0,0,0,.6,.15,60,'#ffffff');box(-45,0,-30,90,.5,1.2,'#e2e8f0');box(-45,0,30,90,.5,1.2,'#e2e8f0');[[-30,-18],[30,18],[-30,18],[30,-18]].forEach(function(q){box(q[0],0,q[1],1,9,1,'#1e3a8a');box(q[0],9,q[1],3,1.4,3,'#fde68a')})}
 if(CFG.type==='breakout'){box(42,0,-42,12,.4,12,'#22c55e','EXTRACT');beam(42,-42,'rgba(74,222,128,.65)')}
 if(CFG.type==='driftbreath'){shadow(42,-42,6);box(42,0,-42,7,6,7,'#dc2626','POD');box(42,6,-42,4,3,4,'#e2e8f0');box(42,9,-42,1.2,4,1.2,'#f59e0b');beam(42,-42,'rgba(56,189,248,.55)')}
 if(CFG.type==='deadbound'){shadow(-34,0,17);box(-38,0,0,26,5,7,'#292524','TRAIN');box(-44,5,0,7,4,6,'#44403c');box(-46,8,0,2.4,4,2.4,'#1c1917');box(-18,0,0,12,4.4,6.4,'#78350f');box(-6,0,0,10,4.4,6.4,'#57534e');for(var tw=-48;tw<0;tw+=6)box(tw,0,3.2,2.2,1.6,1,'#111827');for(var tr=-50;tr<50;tr+=6)box(tr,0,0,3,.3,5,'#78716c');box(0,.35,-2.4,100,.25,.5,'#d6d3d1');box(0,.35,2.4,100,.25,.5,'#d6d3d1')}
 for(var fl2=0;fl2<46;fl2++){var fx2=-46+(fl2*37)%92,fz2=-46+(fl2*53)%92;
   flat(fx2,fz2,.55,.55,['rgba(244,114,182,.8)','rgba(250,204,21,.8)','rgba(165,243,252,.8)','rgba(255,255,255,.7)'][fl2%4])}
 props.forEach(function(pr){shadow(pr.x,pr.z,Math.max(pr.w,pr.d)*.62);
   if(pr.kind==='tree'){box(pr.x,0,pr.z,1.1,2.6,1.1,'#92400e');box(pr.x,2.6,pr.z,3.6,3.2,3.6,'#15803d');box(pr.x,5.4,pr.z,2.4,2,2.4,'#22c55e')}
   else if(pr.kind==='house'){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);box(pr.x,pr.h,pr.z,pr.w*1.12,1.1,pr.d*1.12,'#7f1d1d');box(pr.x+pr.w*.28,pr.h+1,pr.z,1,1.6,1,'#57534e')}
   else if(pr.kind==='tower'){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);box(pr.x,pr.h,pr.z,pr.w*1.18,.9,pr.d*1.18,shade(pr.c,1.3));box(pr.x,pr.h+.9,pr.z,.5,2.4,.5,'#f59e0b')}
   else if(pr.kind==='stand'){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c);box(pr.x,pr.h,pr.z,pr.w*1.05,1,pr.d*1.05,'#f8fafc')}
   else if(pr.kind==='plaza'){flat(pr.x,pr.z,pr.w,pr.d,'rgba(245,158,11,.35)');box(pr.x,0,pr.z,2,4.5,2,'#b45309','SHRINE')}
   else box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c)});
 ents.forEach(function(e){if(e.hp<=0||e.done)return;shadow(e.x,e.z,1.7*e.sc);
   if(e.kind==='tree'){box(e.x,0,e.z,1.2,3,1.2,'#92400e');box(e.x,3,e.z,3.4,3.4,3.4,'#15803d');box(e.x,6,e.z,2.2,2,2.2,'#22c55e')}
   else if(e.kind==='pad'){flat(e.x,e.z,4.6,4.6,'rgba(245,158,11,.75)');box(e.x,0,e.z,1.6,.5,1.6,'#f59e0b','BOOST')}
   else if(e.kind==='crate'||e.kind==='fuel'||e.kind==='scrap'||e.kind==='o2'||e.kind==='loot'||e.kind==='ore'){box(e.x,0,e.z,2.2,2.2,2.2,e.c,e.kind.toUpperCase());box(e.x,2.2,e.z,2.5,.45,2.5,shade(e.c,1.35));if(e.kind==='loot')beam(e.x,e.z,'rgba(251,191,36,.5)')}
   else if(e.kind==='hen'){box(e.x,0,e.z,1.1,.9,1.3,'#f8fafc','HEN');box(e.x,.9,e.z,.7,.7,.7,'#fde68a')}
   else{ // character: legs, torso, arms, head, hat/helmet, held item
     var bob=Math.sin(s.t*7+e.x)*.12;
     box(e.x,bob,e.z,1.5*e.sc,1.6*e.sc,1*e.sc,e.c);
     box(e.x,1.6*e.sc+bob,e.z,1.9*e.sc,1.9*e.sc,1.1*e.sc,e.c);
     box(e.x-1.35*e.sc,1.7*e.sc+bob,e.z,.62*e.sc,1.7*e.sc,.62*e.sc,e.c);
     box(e.x+1.35*e.sc,1.7*e.sc+bob,e.z,.62*e.sc,1.7*e.sc,.62*e.sc,e.c);
     box(e.x+1.35*e.sc,1.1*e.sc+bob,e.z-1.1*e.sc,.45*e.sc,.45*e.sc,2.2*e.sc,'#1f2937');
     box(e.x,3.5*e.sc+bob,e.z,1.3*e.sc,1.3*e.sc,1.3*e.sc,'#fbbf24');
     box(e.x,4.8*e.sc+bob,e.z,1.55*e.sc,.5*e.sc,1.55*e.sc,e.kind==='boss'?'#e11d48':'#1f2937',e.name||e.kind.toUpperCase());
     box(e.x,3.85*e.sc+bob,e.z-.62*e.sc,1.15*e.sc,.42*e.sc,.18*e.sc,'#111827');
     box(e.x,2.1*e.sc+bob,e.z+.78*e.sc,1.25*e.sc,1.5*e.sc,.5*e.sc,'#7c2d12');
     box(e.x,2.55*e.sc+bob,e.z-.6*e.sc,1.95*e.sc,.34*e.sc,.16*e.sc,'#facc15');
     var hpTop=proj(e.x,5.9*e.sc+bob,e.z);if(hpTop&&e.maxhp>1)faces.push({hpbar:hpTop,frac:clamp(e.hp/e.maxhp,0,1),z:hpTop.z});
   }});
 if(s.ping){beam(s.ping.x,s.ping.z,'rgba(253,230,138,.8)');box(s.ping.x,0,s.ping.z,1.4,1.4,1.4,'#fde68a','PING')}
 function car(x,z,c,label){shadow(x,z,3.4);box(x,.55,z,4.8,1.25,2.7,c,label);box(x,.55,z,5.1,.5,2.9,shade(c,.65));box(x-.2,1.8,z,2.5,1.1,2.3,'#bfdbfe');box(x-2.5,1.9,z,.5,.9,3,'#111827');
   [[-1.7,-1.45],[1.7,-1.45],[-1.7,1.45],[1.7,1.45]].forEach(function(w){box(x+w[0],0,z+w[1],1.15,1.15,.6,'#111827')});
   box(x+2.45,.8,z,.35,.55,2.2,'#fde68a')}
 if(CFG.type==='turbo'){
   shadow(ball.x,ball.z,1.8);box(ball.x,.2,ball.z,2.4,2.4,2.4,'#ffffff');box(ball.x,1.1,ball.z,2.55,.7,2.55,'#1f2937');
   if(s.botRespawn<=0)car(botCar.x,botCar.z,'#2563eb','BOT');
   car(p.x,p.z,'#dc2626','YOU');
   if(keys.shift&&s.boost>0)box(p.x-Math.cos(p.a)*3.4,.7,p.z-Math.sin(p.a)*3.4,1.6,1,1.6,'#f97316');
 }else{
   shadow(p.x,p.z,1.8);
   var pbob=(keys.w||keys.a||keys.s||keys.d)?Math.abs(Math.sin(s.t*9))*.22:0;
   box(p.x,p.y+pbob,p.z,1.5,1.6,1,'#1d4ed8');box(p.x,p.y+1.6+pbob,p.z,1.9,1.9,1.1,'#0b7fd4');
   box(p.x-1.35,p.y+1.7+pbob,p.z,.62,1.7,.62,'#0b7fd4');box(p.x+1.35,p.y+1.7+pbob,p.z,.62,1.7,.62,'#0b7fd4');
   box(p.x+1.35,p.y+1.15+pbob,p.z-1.1,.45,.45,2.2,'#1f2937');
   box(p.x,p.y+3.5+pbob,p.z,1.3,1.3,1.3,'#fbbf24');box(p.x,p.y+4.8+pbob,p.z,1.55,.5,1.55,'#111827','YOU');
   box(p.x,p.y+3.85+pbob,p.z-.62,1.15,.42,.18,'#111827');
   box(p.x,p.y+2.1+pbob,p.z+.78,1.25,1.5,.5,'#7c2d12');
   box(p.x,p.y+2.55+pbob,p.z-.6,1.95,.34,.16,'#facc15');
   if(s.mount){box(p.x,p.y-.4,p.z,3.6,1.4,1.8,'#92400e','MOUNT')}
 }
 shots.forEach(function(sh){var pr=proj(sh.x,2.6,sh.z);if(pr)faces.push({dot:pr,c:sh.friendly?'#fde68a':'#f87171',z:pr.z})});
 parts.forEach(function(pt){var pr=proj(pt.x,pt.y,pt.z);if(pr)faces.push({dot:pr,c:pt.c,z:pr.z})});
 faces.sort(function(a,b){return b.z-a.z});
 faces.forEach(function(f){
   if(f.beam){ctx.strokeStyle=f.c;ctx.lineWidth=Math.max(2,f.beam[0].sc*.14);ctx.beginPath();ctx.moveTo(f.beam[0].x,f.beam[0].y);ctx.lineTo(f.beam[1].x,f.beam[1].y);ctx.stroke();return}
   if(f.hpbar){var hw=Math.max(26,Math.min(74,f.hpbar.sc*2.6));ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(f.hpbar.x-hw/2,f.hpbar.y,hw,7);ctx.fillStyle=f.frac>.45?'#4ade80':f.frac>.22?'#fbbf24':'#f87171';ctx.fillRect(f.hpbar.x-hw/2+1,f.hpbar.y+1,(hw-2)*f.frac,5);return}
   if(f.label){ctx.font='bold '+Math.max(10,Math.min(22,f.sc*.55))+'px Arial';ctx.textAlign='center';ctx.fillStyle='rgba(0,0,0,.55)';var w=ctx.measureText(f.label).width+10;ctx.fillRect(f.x-w/2,f.y-16,w,20);ctx.fillStyle='#fff';ctx.fillText(f.label,f.x,f.y);return}
   if(f.dot){ctx.beginPath();ctx.arc(f.dot.x,f.dot.y,Math.max(2,f.dot.sc*.12),0,7);ctx.fillStyle=f.c;ctx.fill();return}
   ctx.globalAlpha=f.z>52?Math.max(.5,1-(f.z-52)/150):1;ctx.beginPath();f.pts.forEach(function(pt,i){i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y)});ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.strokeStyle='rgba(0,0,0,.22)';ctx.stroke();ctx.globalAlpha=1;
 });
 // zone ring / vignette / crosshair / hp bar
 if((CFG.type==='bloxnite'||CFG.type==='summit')){ctx.strokeStyle='rgba(168,85,247,.8)';ctx.lineWidth=3;ctx.beginPath();for(var zi=0;zi<=40;zi++){var za=zi/40*Math.PI*2,zp=proj(Math.cos(za)*s.zone,1,Math.sin(za)*s.zone);if(zp){zi?ctx.lineTo(zp.x,zp.y):ctx.moveTo(zp.x,zp.y)}}ctx.stroke()}
 var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.34)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 var csp=mouse.down?18:13;ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2-csp,H/2);ctx.lineTo(W/2-4,H/2);ctx.moveTo(W/2+4,H/2);ctx.lineTo(W/2+csp,H/2);ctx.moveTo(W/2,H/2-csp);ctx.lineTo(W/2,H/2-4);ctx.moveTo(W/2,H/2+4);ctx.lineTo(W/2,H/2+csp);ctx.stroke();ctx.beginPath();ctx.arc(W/2,H/2,2,0,7);ctx.fillStyle='#fff';ctx.fill();
  
 /* visual polish: purple fog, drifting embers, glow crosshair, accent frame */
 try{ctx.save();
  var fg2=ctx.createLinearGradient(0,0,0,H*.45);
  fg2.addColorStop(0,'rgba(124,58,237,.20)');fg2.addColorStop(1,'rgba(124,58,237,0)');
  ctx.fillStyle=fg2;ctx.fillRect(0,0,W,H*.45);
  var bg2=ctx.createLinearGradient(0,H*.74,0,H);
  bg2.addColorStop(0,'rgba(10,4,28,0)');bg2.addColorStop(1,'rgba(10,4,28,.26)');
  ctx.fillStyle=bg2;ctx.fillRect(0,H*.74,W,H*.26);
  for(var em=0;em<44;em++){var ex=((em*173+s.t*(7+(em%5)*3.4))%(W+48))-24;
    var ey=H-(((em*89+s.t*(10+(em%4)*4.5))%(H+30)));
    var etw=.35+.65*Math.abs(Math.sin(s.t*1.8+em*1.31));
    ctx.globalAlpha=.14+.52*etw;ctx.fillStyle=em%4===0?'#ffffff':'#fbbf24';
    ctx.beginPath();ctx.arc(ex,ey,.9+(em%3)*.85,0,6.29);ctx.fill();}
  ctx.globalAlpha=1;ctx.shadowColor='rgba(168,85,247,.95)';ctx.shadowBlur=12;
  ctx.strokeStyle='rgba(216,180,254,.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(W/2,H/2,9,0,6.29);ctx.stroke();ctx.shadowBlur=0;
  ctx.strokeStyle='rgba(168,85,247,.42)';ctx.lineWidth=2;ctx.strokeRect(1,1,W-2,H-2);
  ctx.strokeStyle='rgba(216,180,254,.9)';ctx.lineWidth=3;
  [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]].forEach(function(cn){
    ctx.beginPath();ctx.moveTo(cn[0]+cn[2]*26,cn[1]+cn[3]);
    ctx.lineTo(cn[0]+cn[2],cn[1]+cn[3]);
    ctx.lineTo(cn[0]+cn[2],cn[1]+cn[3]*26);ctx.stroke();});
  ctx.restore();}catch(e){}
 drawExtra();
 if(s.over){ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillRect(0,0,W,H);ctx.fillStyle=s.won?'#4ade80':'#f87171';ctx.font='900 54px Arial';ctx.textAlign='center';ctx.fillText(s.won?'YOU WIN!':'GAME OVER',W/2,H/2-16);ctx.fillStyle='#fff';ctx.font='22px Arial';ctx.fillText(s.msg,W/2,H/2+28);ctx.font='17px Arial';ctx.fillText('Tap Restart to play again, or Leave.',W/2,H/2+62)}
}
hud();
return{step:step,draw:draw,resize:fitCanvas,clearInput:clearInput,destroy:function(){clearInput();_listeners.forEach(function(l){try{window.removeEventListener(l[0],l[1])}catch(e){}});_listeners=[]},state:function(){return s},player:function(){return p},ents:function(){return ents}};
}};

/* level data */
window.__LB_PACK__.level={"id":"bloxnite","version":"2.1.1","seed":869,"decor":[{"x":-45,"z":-45,"h":1},{"x":-8,"z":8,"h":2},{"x":29,"z":-29,"h":3},{"x":-24,"z":24,"h":4},{"x":13,"z":-13,"h":5},{"x":-40,"z":40,"h":1},{"x":-3,"z":3,"h":2},{"x":34,"z":-34,"h":3},{"x":-19,"z":19,"h":4},{"x":18,"z":-18,"h":5},{"x":-35,"z":35,"h":1},{"x":2,"z":-2,"h":2},{"x":39,"z":-39,"h":3},{"x":-14,"z":14,"h":4},{"x":23,"z":-23,"h":5},{"x":-30,"z":30,"h":1},{"x":7,"z":-7,"h":2},{"x":44,"z":-44,"h":3},{"x":-9,"z":9,"h":4},{"x":28,"z":-28,"h":5},{"x":-25,"z":25,"h":1},{"x":12,"z":-12,"h":2},{"x":-41,"z":41,"h":3},{"x":-4,"z":4,"h":4},{"x":33,"z":-33,"h":5},{"x":-20,"z":20,"h":1},{"x":17,"z":-17,"h":2},{"x":-36,"z":36,"h":3},{"x":1,"z":-1,"h":4},{"x":38,"z":-38,"h":5},{"x":-15,"z":15,"h":1},{"x":22,"z":-22,"h":2},{"x":-31,"z":31,"h":3},{"x":6,"z":-6,"h":4},{"x":43,"z":-43,"h":5},{"x":-10,"z":10,"h":1},{"x":27,"z":-27,"h":2},{"x":-26,"z":26,"h":3},{"x":11,"z":-11,"h":4},{"x":-42,"z":42,"h":5},{"x":-5,"z":5,"h":1},{"x":32,"z":-32,"h":2},{"x":-21,"z":21,"h":3},{"x":16,"z":-16,"h":4},{"x":-37,"z":37,"h":5},{"x":0,"z":0,"h":1},{"x":37,"z":-37,"h":2},{"x":-16,"z":16,"h":3},{"x":21,"z":-21,"h":4},{"x":-32,"z":32,"h":5},{"x":5,"z":-5,"h":1},{"x":42,"z":-42,"h":2},{"x":-11,"z":11,"h":3},{"x":26,"z":-26,"h":4},{"x":-27,"z":27,"h":5},{"x":10,"z":-10,"h":1},{"x":-43,"z":43,"h":2},{"x":-6,"z":6,"h":3},{"x":31,"z":-31,"h":4},{"x":-22,"z":22,"h":5}]};
