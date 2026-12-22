/* Bloxnite: Top Secret — Chapter 2 Season 2 (inspired) v1.1.3
   Retrac-style season pack for Lumiblox + web. 100% original code/art/names.
   No Epic Games files, assets, DLLs or servers. Matches are vs labelled BOTs;
   lobby presence is shared through the Blox account when available. */
window.__LB_PACK__={id:'bloxnite-ch2s2',version:'1.1.3',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
if(!isFinite(mouse.x))mouse.x=480; if(!isFinite(mouse.y))mouse.y=300;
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
var GFXSUN=[-0.5,0.78,-0.38];
function lerp(a,b,t){return a+(b-a)*t}
function dist(x1,z1,x2,z2){var dx=x2-x1,dz=z2-z1;return Math.sqrt(dx*dx+dz*dz)}
function rnd(a,b){return a+Math.random()*(b-a)} function irnd(a,b){return Math.floor(rnd(a,b+1))}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function angDiff(a,b){var d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d}
/* ---------- saved locker / stats / battle pass (free) ---------- */
var SAVE_KEY='bloxnite.ch2s2.v1';
var save={xp:0,level:1,wins:0,elims:0,matches:0,skin:'agent',style:'phantom',back:'briefcase',pick:'goldbar',name:'Agent'};
try{var raw=(typeof localStorage!=='undefined')&&localStorage.getItem(SAVE_KEY);if(raw){var o=JSON.parse(raw);for(var k in o)save[k]=o[k];}}catch(e){}
function persist(){try{if(typeof localStorage!=='undefined')localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}
 try{if(api.onSave)api.onSave(JSON.parse(JSON.stringify(save)))}catch(e){}}
var SKINS=[
 {id:'agent',name:'Agent Blox',tier:1,suit:'#1f2937',trim:'#f59e0b',skin:'#fbbf24'},
 {id:'director',name:'Director Gold',tier:10,suit:'#111827',trim:'#facc15',skin:'#fde68a'},
 {id:'brute',name:'Brute Bruno',tier:25,suit:'#374151',trim:'#e5e7eb',skin:'#fca5a5'},
 {id:'whiskers',name:'Admiral Whiskers',tier:40,suit:'#0f766e',trim:'#fbbf24',skin:'#e7e5e4'},
 {id:'skyler',name:'Skyler Scout',tier:55,suit:'#7c3aed',trim:'#38bdf8',skin:'#fcd9b8'},
 {id:'boomerina',name:'Boomerina',tier:70,suit:'#be185d',trim:'#fde047',skin:'#fbbf24'},
 {id:'banana',name:'Agent Banana',tier:85,suit:'#facc15',trim:'#65a30d',skin:'#fef08a'},
 {id:'shadowking',name:'Shade King',tier:100,suit:'#030712',trim:'#a78bfa',skin:'#e5e7eb'}];
var BACKS=[{id:'briefcase',name:'Gold Briefcase',tier:5,c:'#b45309'},{id:'jetpack',name:'Spy Jetpack',tier:35,c:'#38bdf8'},{id:'vault',name:'Mini Vault',tier:65,c:'#64748b'}];
var PICKS=[{id:'goldbar',name:'Gold Bar',tier:1,c:'#facc15'},{id:'keycard',name:'Keycard Blade',tier:45,c:'#22d3ee'},{id:'umbrella',name:'Bureau Umbrella',tier:90,c:'#111827'}];
function skinOf(id){for(var i=0;i<SKINS.length;i++)if(SKINS[i].id===id)return SKINS[i];return SKINS[0]}
function tierOf(){return clamp(1+Math.floor(save.xp/1000),1,100)}
function unlocked(t){return tierOf()>=t}
/* ---------- weapons ---------- */
var RAR=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
var RARC=['#9ca3af','#22c55e','#3b82f6','#a855f7','#f59e0b','#facc15'];
var WEAPONS={
 pickaxe:{name:'Pickaxe',dmg:20,rate:.45,mag:Infinity,reload:0,range:3.2,spread:0,auto:false},
 pistol:{name:'Agent Pistol',dmg:23,rate:.28,mag:16,reload:1.1,range:90,spread:.012,auto:false},
 dual:{name:'Dual Pistols',dmg:17,rate:.14,mag:32,reload:1.6,range:80,spread:.03,auto:true},
 smg:{name:'Rapid SMG',dmg:14,rate:.07,mag:32,reload:1.5,range:70,spread:.045,auto:true},
 ar:{name:'Burst Rifle',dmg:27,rate:.16,mag:30,reload:1.8,range:140,spread:.018,auto:true},
 heavyar:{name:'Heavy Rifle',dmg:36,rate:.22,mag:25,reload:2.0,range:150,spread:.014,auto:true},
 shotgun:{name:'Pump Shotgun',dmg:72,rate:.95,mag:5,reload:2.6,range:26,spread:.09,auto:false,pellets:6},
 sniper:{name:'Bolt Sniper',dmg:105,rate:1.6,mag:1,reload:2.4,range:260,spread:0,auto:false,scope:true},
 drum:{name:'Vault Drum Blaster',dmg:22,rate:.085,mag:50,reload:2.2,range:110,spread:.035,auto:true,mythic:true},
 minigun:{name:'Brute Minigun',dmg:13,rate:.045,mag:120,reload:3.2,range:90,spread:.07,auto:true,mythic:true},
 boombow:{name:'Boom Bow',dmg:55,rate:.9,mag:1,reload:1.2,range:160,spread:.005,auto:false,explosive:true,mythic:true},
 grappler:{name:'Sky Grappler',dmg:0,rate:.5,mag:Infinity,reload:0,range:70,spread:0,auto:false,grapple:true,mythic:true}};
function mkWeapon(id,rar){var b=WEAPONS[id];return{id:id,name:b.name,rar:rar||0,ammo:b.mag===Infinity?Infinity:b.mag};}
/* ---------- island / POIs (original names) ---------- */
var POIS=[
 {id:'bureau',name:'The Bureau',x:0,z:0,r:34,boss:'director',bossName:'Director Gold',mythic:'drum',col:'#e5e7eb',roof:'#111827',faction:'phantom'},
 {id:'grotto',name:'The Grotto',x:-135,z:-95,r:30,boss:'brute',bossName:'Brute Bruno',mythic:'minigun',col:'#475569',roof:'#1e293b',faction:'shade'},
 {id:'rig',name:'The Rig',x:155,z:-115,r:28,boss:'boomerina',bossName:'Boomerina',mythic:'boombow',col:'#78716c',roof:'#b45309',faction:'shade'},
 {id:'yacht',name:'The Yacht',x:150,z:115,r:28,boss:'whiskers',bossName:'Admiral Whiskers',mythic:'heavyar',col:'#f8fafc',roof:'#0f766e',faction:'phantom'},
 {id:'shark',name:'Shark Rock',x:-150,z:115,r:28,boss:'skyler',bossName:'Skyler Scout',mythic:'grappler',col:'#334155',roof:'#7c3aed',faction:'phantom'},
 {id:'foggy',name:'Foggy Fields',x:-70,z:55,r:26,col:'#a16207',roof:'#713f12'},
 {id:'salty',name:'Salty Shores',x:75,z:60,r:26,col:'#fda4af',roof:'#be185d'},
 {id:'lazy',name:'Lazy Lagoons',x:60,z:-60,r:26,col:'#67e8f9',roof:'#0369a1'}];
var BOT_NAMES=['Viper','Ghosty','NoScopeNed','LootLlama','SneakySam','TurboTina','CampyCarl','BuildyBeth','Stormy','PixelPete','GliderGus','VaultVic','AgentAva','ShadowSue','ChugChad','RiftRae','BoxyBob','SniperSis','MatsMia','DropDan'];
/* ---------- state ---------- */
var s={screen:'lobby',t:0,over:false,won:false,msg:'',msgT:0,feed:[],tab:'play',awarded:false,presence:'Local lobby (sign in with Blox for shared presence)'};
var p=null,bots=[],hench=[],bosses=[],chests=[],props=[],builds=[],shots=[],parts=[],helis=[],booths=[],vaults=[],benches=[],dumpsters=[],mines=[],decoys=[],drops=[];
var storm={x:0,z:0,r:230,tx:0,tz:0,tr:230,phase:0,timer:75,shrinking:false};
var cam={yaw:0,pitch:.28};
function say(m){s.msg=m;s.msgT=3.4;hud(m)}
function feed(m){s.feed.unshift(m);if(s.feed.length>5)s.feed.pop()}
function addXP(n,why){save.xp+=n;var t=tierOf();if(t>save.level){save.level=t;say('Battle Pass Tier '+t+' reached! (free)')}persist();}
/* ---------- world gen ---------- */
function resetMatch(){
 bots=[];hench=[];bosses=[];chests=[];props=[];builds=[];shots=[];parts=[];helis=[];booths=[];vaults=[];benches=[];dumpsters=[];mines=[];decoys=[];drops=[];
 storm={x:0,z:0,r:235,tx:0,tz:0,tr:235,phase:0,timer:70,shrinking:false};
 p={x:0,z:190,y:55,vy:0,hp:100,shield:0,alive:true,gliding:true,disguised:false,boxed:false,keycards:{},mats:{wood:60,stone:0,metal:0},
    inv:[mkWeapon('pickaxe',5),mkWeapon('pistol',1)],slot:1,potions:1,medkits:0,decoys:1,c4:1,elims:0,cd:0,reloadT:0,drinkT:0,inHeli:null,grapple:null,shakeT:0};
 cam.yaw=Math.PI;cam.pitch=.18;
 POIS.forEach(function(poi){
  var nb=poi.boss?5:3;
  for(var i=0;i<nb;i++){var a=i/nb*Math.PI*2;props.push({kind:'building',x:poi.x+Math.cos(a)*poi.r*.62,z:poi.z+Math.sin(a)*poi.r*.62,w:rnd(10,16),d:rnd(10,16),h:rnd(7,poi.id==='bureau'?22:13),col:poi.col,roof:poi.roof,poi:poi.id});}
  props.push({kind:'building',x:poi.x,z:poi.z,w:18,d:18,h:poi.id==='bureau'?26:14,col:poi.col,roof:poi.roof,poi:poi.id,main:true});
  for(var c=0;c<6;c++)chests.push({x:poi.x+rnd(-poi.r,poi.r)*.8,z:poi.z+rnd(-poi.r,poi.r)*.8,opened:false,idlocked:c===0&&!!poi.boss,poi:poi.id});
  if(poi.boss){
   vaults.push({poi:poi.id,x:poi.x+10,z:poi.z+8,opened:false,name:poi.name+' Vault'});
   booths.push({x:poi.x-poi.r*.7,z:poi.z+poi.r*.5,poi:poi.id});
   benches.push({x:poi.x+poi.r*.7,z:poi.z-poi.r*.5,poi:poi.id});
   dumpsters.push({x:poi.x-poi.r*.8,z:poi.z-poi.r*.6,poi:poi.id,tx:poi.x+6,tz:poi.z-6});
   helis.push({x:poi.x+poi.r*.9,z:poi.z+poi.r*.8,y:0,hp:350,rot:0,poi:poi.id});
   for(var hI=0;hI<5;hI++)hench.push(mkNPC(poi.x+rnd(-18,18),poi.z+rnd(-18,18),poi,'hench'));
   bosses.push(mkNPC(poi.x+rnd(-6,6),poi.z+rnd(-6,6),poi,'boss'));
   props.push({kind:'turret',x:poi.x+13,z:poi.z+11,hp:120,poi:poi.id,cd:0});
   props.push({kind:'camera',x:poi.x-12,z:poi.z+12,poi:poi.id,alarm:0});
  }
 });
 for(var i=0;i<140;i++){var a=rnd(0,Math.PI*2),rr=rnd(25,215);props.push({kind:pick(['tree','tree','rock','house']),x:Math.cos(a)*rr,z:Math.sin(a)*rr,w:rnd(3,7),d:rnd(3,7),h:rnd(4,9),col:pick(['#166534','#15803d','#78716c','#b45309']),roof:'#713f12',hp:80});}
 for(var j=0;j<49;j++){var poi2=pick(POIS);bots.push(mkBot(poi2.x+rnd(-45,45),poi2.z+rnd(-45,45),j));}
 s.feed=[];s.awarded=false;s.won=false;s.over=false;
 feed('49 BOT agents dropped onto the island');
}
function mkNPC(x,z,poi,kind){var boss=kind==='boss';return{x:x,z:z,y:0,hp:boss?450:100,maxhp:boss?450:100,poi:poi.id,kind:kind,
 name:(boss?poi.bossName:'Henchman')+' [BOT]',bossName:poi.bossName,mythic:poi.mythic,faction:poi.faction||'shade',
 suit:boss?skinOf(poi.boss).suit:(poi.faction==='phantom'?'#e5e7eb':'#111827'),trim:boss?skinOf(poi.boss).trim:'#f59e0b',
 skin:boss?skinOf(poi.boss).skin:'#fbbf24',yaw:rnd(0,6.28),cd:rnd(.5,1.5),patrolT:rnd(1,3),tx:x,tz:z,down:false,dead:false,alert:0};}
function mkBot(x,z,i){return{x:x,z:z,y:0,hp:100,shield:irnd(0,50),name:BOT_NAMES[i%BOT_NAMES.length]+(i>=BOT_NAMES.length?' '+(Math.floor(i/BOT_NAMES.length)+1):'')+' [BOT]',
 suit:pick(['#dc2626','#2563eb','#16a34a','#9333ea','#ea580c','#0891b2']),trim:'#f8fafc',skin:'#fbbf24',yaw:rnd(0,6.28),cd:rnd(1,3),tx:x,tz:z,moveT:rnd(2,6),dead:false,skill:rnd(.35,.85)};}
/* ---------- input helpers ---------- */
var prev={},prevMouse=false,clicks=[];
function pressed(k){return !!keys[k]&&!prev[k]}
function snapshot(){prev={};for(var k in keys)prev[k]=keys[k];prevMouse=mouse.down;}
function mouseClicked(){return mouse.down&&!prevMouse}
function btn(x,y,w,h,label,opts){opts=opts||{};var hov=mouse.x>=x&&mouse.x<=x+w&&mouse.y>=y&&mouse.y<=y+h;
 ctx.fillStyle=opts.col||(hov?'#facc15':'#1e293b');rr(x,y,w,h,10);ctx.fill();
 ctx.strokeStyle=opts.stroke||'rgba(255,255,255,.35)';ctx.lineWidth=2;rr(x,y,w,h,10);ctx.stroke();
 ctx.fillStyle=opts.fg||(hov?'#111827':'#fff');ctx.font='900 '+(opts.fs||20)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(label,x+w/2,y+h/2+1);return hov&&mouseClicked();}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function text(str,x,y,size,col,align,weight){ctx.fillStyle=col||'#fff';ctx.font=(weight||'700')+' '+size+'px Arial';ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';ctx.fillText(str,x,y);}
/* ---------- 3D projection ---------- */
function project(x,y,z){
 if(gl&&glCam&&s.screen==='match'){var vx=x-glCam.eye[0],vy=y-glCam.eye[1],vz=z-glCam.eye[2];
  var fd=vx*glCam.fwd[0]+vy*glCam.fwd[1]+vz*glCam.fwd[2];if(fd<.6)return null;
  var rd=vx*glCam.right[0]+vy*glCam.right[1]+vz*glCam.right[2];
  var ud=vx*glCam.up[0]+vy*glCam.up[1]+vz*glCam.up[2];
  var sc=(H/2)/Math.tan(.59)/fd;
  return{x:W/2+rd*sc,y:H/2-ud*sc,s:sc,d:fd};}
 var dx=x-p.x,dz=z-p.z;var sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);
 var fwd=dx*sy+dz*cy, right=dx*cy-dz*sy; /* yaw 0 = +z */
 if(fwd<0.6)return null;var scale=620/fwd;var horizon=H*0.52+Math.tan(cam.pitch)*300;
 return{x:W/2+right*scale,y:horizon-(y-(p.y+1.7))*scale,s:scale,d:fwd};}
function poly(pts,col,stroke){if(pts.some(function(q){return!q}))return;ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
 for(var i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.closePath();ctx.fillStyle=col;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function shade(hex,f){var n=parseInt(hex.slice(1),16);var r=clamp(((n>>16)&255)*f,0,255)|0,g=clamp(((n>>8)&255)*f,0,255)|0,b=clamp((n&255)*f,0,255)|0;
 return'rgb('+r+','+g+','+b+')';}
function drawBox(o){var w=(o.w||4)/2,d=(o.d||4)/2,h=o.h||5,y0=o.y||0;
 var c=[[-w,-d],[w,-d],[w,d],[-w,d]].map(function(q){return project(o.x+q[0],y0,o.z+q[1])});
 var t=[[-w,-d],[w,-d],[w,d],[-w,d]].map(function(q){return project(o.x+q[0],y0+h,o.z+q[1])});
 if(c.some(function(q){return!q})&&t.some(function(q){return!q}))return;
 var faces=[[0,1,.72],[1,2,.55],[2,3,.85],[3,0,.62]];
 faces.forEach(function(f){if(c[f[0]]&&c[f[1]]&&t[f[1]]&&t[f[0]])poly([c[f[0]],c[f[1]],t[f[1]],t[f[0]]],shade(o.col||'#64748b',f[2]));});
 if(t.every(function(q){return q}))poly(t,shade(o.roof||'#334155',1));
 /* windows */
 if(o.kind==='building'){var ctr=project(o.x,y0+h*.62,o.z);if(ctr&&ctr.d<130){ctx.fillStyle='rgba(125,211,252,.85)';
  var ww=Math.max(2,ctr.s*1.1);for(var i=-1;i<=1;i++)ctx.fillRect(ctr.x+i*ww*1.8-ww/2,ctr.y-ww*.7,ww,ww*1.4);}}}
function drawChar(e,isPlayer){var base=project(e.x,e.y||0,e.z);if(!base||base.d>240)return;var s2=base.s;
 var suit=e.suit,trim=e.trim;
 if(e===p&&p.disguised){suit='#111827';trim='#f59e0b';}
 var bw=Math.max(3,s2*.62),bh=s2*1.85;
 ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(base.x,base.y,bw*.75,Math.max(2,s2*.14),0,0,6.29);ctx.fill();
 var P57=an57(e,e.x,e.y||0,e.z,{face:e.yaw||0,grounded:(e.y||0)<=0.05});
 var bob57=P57.bob*bh*.5,sw57=Math.sin(P57.ph)*P57.mv;
 ctx.fillStyle=shade(suit,.8);
 ctx.fillRect(base.x-bw*.34+sw57*bw*.3,base.y-bh*.42-Math.max(0,sw57)*bh*.06,bw*.28,bh*.42);
 ctx.fillRect(base.x+bw*.06-sw57*bw*.3,base.y-bh*.42-Math.max(0,-sw57)*bh*.06,bw*.28,bh*.42);
 ctx.fillStyle=suit;rr(base.x-bw/2+P57.roll*bw*.3,base.y-bh*.86-bob57,bw*(1+P57.breath*.02),bh*.48*P57.squash,bw*.12);ctx.fill();
 ctx.fillStyle=trim;ctx.fillRect(base.x-bw/2,base.y-bh*.86,bw,Math.max(2,bh*.07));
 ctx.fillStyle='#f8fafc';ctx.fillRect(base.x-bw*.09,base.y-bh*.80,bw*.18,bh*.30);
 ctx.fillStyle=trim;ctx.beginPath();ctx.moveTo(base.x,base.y-bh*.78);ctx.lineTo(base.x-bw*.07,base.y-bh*.62);ctx.lineTo(base.x+bw*.07,base.y-bh*.62);ctx.closePath();ctx.fill();
 ctx.fillStyle=e.skin||'#fbbf24';rr(base.x-bw*.30+P57.headYaw*bw*.22,base.y-bh-bob57+P57.headPitch*bh*.04,bw*.60,bh*.24,bw*.1);ctx.fill();
 ctx.fillStyle='#111827';var ew=Math.max(1,bw*.07);ctx.fillRect(base.x-bw*.17,base.y-bh*.90,ew,ew*1.4);ctx.fillRect(base.x+bw*.10,base.y-bh*.90,ew,ew*1.4);
 ctx.fillStyle=shade(suit,.65);
 ctx.fillRect(base.x-bw*.72-sw57*bw*.25,base.y-bh*.84-bob57-P57.armL.lift*bh*.2,bw*.22,bh*.42);
 ctx.fillRect(base.x+bw*.50+sw57*bw*.25,base.y-bh*.84-bob57-P57.armR.lift*bh*.2,bw*.22,bh*.42);
 ctx.fillStyle='#1f2937';ctx.fillRect(base.x+bw*.42,base.y-bh*.62,bw*.85,Math.max(2,bh*.06));
 if(e.kind==='boss'){ctx.fillStyle='#facc15';ctx.font='900 '+clamp(s2*.5,9,26)+'px Arial';ctx.textAlign='center';ctx.fillText('★',base.x,base.y-bh-14);}
 if(e.name&&base.d<95){ctx.font='800 '+clamp(s2*.34,9,15)+'px Arial';ctx.textAlign='center';
  ctx.fillStyle='rgba(0,0,0,.55)';var tw=ctx.measureText(e.name).width+10;rr(base.x-tw/2,base.y-bh-30,tw,16,5);ctx.fill();
  ctx.fillStyle=e.kind==='boss'?'#facc15':'#fff';ctx.fillText(e.name,base.x,base.y-bh-18);
  var hpw=clamp(tw,34,90);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(base.x-hpw/2,base.y-bh-12,hpw,5);
  ctx.fillStyle=e.hp>40?'#22c55e':'#ef4444';ctx.fillRect(base.x-hpw/2,base.y-bh-12,hpw*clamp(e.hp/(e.maxhp||100),0,1),5);}}
/* ---------- combat ---------- */
function curWeapon(){return p.inv[p.slot]||p.inv[0]}
function damagePlayer(n,from){if(!p.alive||p.inHeli&&Math.random()<.5)return;
 if(p.shield>0){var ab=Math.min(p.shield,n);p.shield-=ab;n-=ab;}p.hp-=n;
 parts.push({x:p.x,y:p.y+1.4,z:p.z,txt:'-'+Math.round(n),col:'#ef4444',t:0});
 if(p.hp<=0){p.hp=0;p.alive=false;endMatch(false,from||'the storm');}}
function giveWeapon(id,rar){var w=mkWeapon(id,rar);
 for(var i=0;i<p.inv.length;i++)if(p.inv[i].id===id){p.inv[i].ammo=WEAPONS[id].mag;say(w.name+' ammo refilled');return;}
 if(p.inv.length<5){p.inv.push(w);p.slot=p.inv.length-1;}
 else{p.inv[p.slot]=w;}
 say('Picked up '+RAR[rar]+' '+w.name);}
function lootChest(ch){ch.opened=true;var roll=Math.random();
 if(ch.idlocked){giveWeapon(pick(['ar','smg','dual','shotgun']),irnd(3,4));p.shield=clamp(p.shield+50,0,100);p.mats.metal+=40;say('ID crate: epic loot + 50 shield + metal');}
 else if(roll<.55)giveWeapon(pick(['ar','smg','shotgun','sniper','dual','pistol']),irnd(1,4));
 else if(roll<.75){p.potions++;say('+1 Shield Potion (Q to drink)');}
 else if(roll<.9){p.medkits++;say('+1 Medkit (4… press M)');}
 else{p.mats.wood+=60;p.mats.stone+=40;say('+60 wood, +40 stone');}
 addXP(25);}
function shoot(){var w=curWeapon(),b=WEAPONS[w.id];if(p.cd>0||p.reloadT>0||p.drinkT>0)return;
 if(w.ammo!==Infinity&&w.ammo<=0){reload();return;}
 p.cd=b.rate;if(w.ammo!==Infinity)w.ammo--;
 if(b.grapple){p.grapple={x:p.x+Math.sin(cam.yaw)*45,z:p.z+Math.cos(cam.yaw)*45,t:0};say('Grappling!');return;}
 var pellets=b.pellets||1;
 for(var i=0;i<pellets;i++){
  var yaw=cam.yaw+rnd(-b.spread,b.spread)*(b.pellets?4:1);
  var best=null,bestD=b.range;
  function consider(e){if(e.dead||e.down)return;var d=dist(p.x,p.z,e.x,e.z);if(d>bestD)return;
   var ang=Math.atan2(e.x-p.x,e.z-p.z);if(Math.abs(angDiff(ang,yaw))<Math.atan2(1.1,Math.max(d,2))){best=e;bestD=d;}}
  bots.forEach(consider);hench.forEach(consider);bosses.forEach(consider);
  var tx=p.x+Math.sin(yaw)*bestD,tz=p.z+Math.cos(yaw)*bestD;
  shots.push({x1:p.x,y1:p.y+1.5,z1:p.z,x2:best?best.x:tx,y2:(best?best.y+1.2:p.y+1.2),z2:best?best.z:tz,t:0,col:b.mythic?'#facc15':'#fde68a'});
  if(best){var dmg=b.dmg*(1+(w.rar||0)*.08)*(bestD>60?.75:1);hitNPC(best,dmg,w);}
  else if(b.explosive)explode(tx,tz,7,55);
  /* harvest / break props */
  if(w.id==='pickaxe'){props.forEach(function(o){if(o.hp&&dist(p.x,p.z,o.x,o.z)<3.4){o.hp-=20;
    if(o.kind==='tree')p.mats.wood+=12;else if(o.kind==='rock')p.mats.stone+=12;else p.mats.metal+=8;
    if(o.hp<=0){o.dead=true;say('Harvested materials');}}});}
 }
 if(p.disguised&&Math.random()<.6){p.disguised=false;say('Disguise blown! Henchmen are hostile.');}
}
function reload(){var w=curWeapon(),b=WEAPONS[w.id];if(b.mag===Infinity||w.ammo>=b.mag||p.reloadT>0)return;p.reloadT=b.reload;say('Reloading…');}
function hitNPC(e,dmg,w){if(e.shield>0){var ab=Math.min(e.shield,dmg);e.shield-=ab;dmg-=ab;}e.hp-=dmg;e.alert=6;
 parts.push({x:e.x,y:e.y+2.2,z:e.z,txt:Math.round(dmg)+'',col:'#fde047',t:0});
 if(e.hp>0)return;
 if(e.kind==='hench'&&!e.down){e.down=true;e.hp=1;e.downT=25;say('Henchman down! Press E near him to shakedown.');return;}
 e.dead=true;p.elims++;save.elims++;addXP(e.kind==='boss'?400:150);
 feed('You eliminated '+e.name);
 if(e.kind==='boss'){p.keycards[e.poi]=true;giveWeapon(e.mythic,5);
  say('BOSS DOWN! '+e.bossName+' dropped a Mythic + '+e.poi.toUpperCase()+' KEYCARD');addXP(250);}
 else if(e.kind==='hench'){drops.push({x:e.x,z:e.z,kind:'potion'});say('Henchman eliminated + shield potion dropped');}
 else{drops.push({x:e.x,z:e.z,kind:'weapon',id:pick(['ar','smg','shotgun']),rar:irnd(2,4)});p.mats.wood+=30;}
 checkWin();}
function explode(x,z,r,dmg){parts.push({x:x,y:1.5,z:z,boom:true,t:0,r:r});
 bots.concat(hench,bosses).forEach(function(e){if(!e.dead&&dist(x,z,e.x,e.z)<r)hitNPC(e,dmg,curWeapon())});
 if(dist(x,z,p.x,p.z)<r)damagePlayer(dmg*.6,'an explosion');
 props.forEach(function(o){if(o.kind==='building'&&dist(x,z,o.x,o.z)<r+6){o.h=Math.max(2,o.h-3);}});}
function aliveBots(){return bots.filter(function(b){return!b.dead}).length}
function checkWin(){if(p.alive&&aliveBots()===0)endMatch(true);}
function endMatch(won,from){if(s.screen==='results')return;s.screen='results';s.won=won;
 save.matches++;if(won){save.wins++;addXP(1000);}addXP(p.elims*100+200);persist();
 if(!s.awarded){s.awarded=true;try{if(won&&api.win)api.win(1000,'Victory Royale! +1000 Coins');else if(api.lose&&!won)api.lose('Eliminated by '+(from||'a BOT'));}catch(e){}}
 hud(won?'VICTORY ROYALE!':'Eliminated — #'+(aliveBots()+1));}
/* ---------- match update ---------- */
function nearest(list,maxD,filter){var best=null,bd=maxD;list.forEach(function(o){if(filter&&!filter(o))return;
 var d=dist(p.x,p.z,o.x,o.z);if(d<bd){bd=d;best=o;}});return best;}
function interact(){if(p.inHeli){p.inHeli=null;p.y=Math.max(p.y,6);say('Jumped out — glider open!');p.gliding=true;return;}
 var heli=nearest(helis,6);if(heli){p.inHeli=heli;say('Helicopter! WASD fly, SPACE up, SHIFT down, E exit');return;}
 var down=nearest(hench,4,function(e){return e.down&&!e.dead});
 if(down){down.dead=true;down.down=false;chests.forEach(function(c){c.revealed=true});
  say('Shakedown! All chests revealed on your minimap.');addXP(75);return;}
 var vault=nearest(vaults,7,function(v){return!v.opened});
 if(vault){if(p.keycards[vault.poi]){vault.opened=true;giveWeapon(pick(['ar','heavyar','smg','dual']),4);
   p.shield=100;p.potions+=2;p.mats.metal+=120;say(vault.name+' OPENED! Legendary loot, full shield, +120 metal');addXP(300);}
  else say('Vault locked — defeat this base\'s boss for the keycard.');return;}
 var booth=nearest(booths,5);if(booth){p.disguised=!p.disguised;
  say(p.disguised?'Disguised as a henchman. Guards + ID crates fooled.':'Disguise removed.');return;}
 var chest=nearest(chests,4.5,function(c){return!c.opened});
 if(chest){if(chest.idlocked&&!p.disguised)say('ID-locked crate — wear a henchman disguise (phone booth).');
  else lootChest(chest);return;}
 var bench=nearest(benches,5);if(bench){var w=curWeapon();
  if(w.rar>=4)say('Already Legendary/Mythic.');
  else if(p.mats.metal>=50||p.mats.wood>=80){if(p.mats.metal>=50)p.mats.metal-=50;else p.mats.wood-=80;w.rar++;say('Upgraded to '+RAR[w.rar]+' '+w.name);}
  else say('Upgrade bench: needs 50 metal or 80 wood.');return;}
 var dump=nearest(dumpsters,4.5);if(dump){p.x=dump.tx;p.z=dump.tz;say('Dumpster portal! You slipped inside the base.');return;}
 var drop=nearest(drops,4);if(drop){drops.splice(drops.indexOf(drop),1);
  if(drop.kind==='potion')p.potions++;else giveWeapon(drop.id,drop.rar);return;}
}
function buildPiece(kind){var cost=10;var mat=p.mats.metal>=cost?'metal':(p.mats.stone>=cost?'stone':'wood');
 if(p.mats[mat]<cost){say('Not enough materials — harvest trees/rocks (pickaxe, slot 1… key 0).');return;}
 p.mats[mat]-=cost;var bx=p.x+Math.sin(cam.yaw)*3.2,bz=p.z+Math.cos(cam.yaw)*3.2;
 builds.push({kind:kind,x:bx,z:bz,w:3.4,d:.5,h:kind==='wall'?3:2.2,y:p.y,col:mat==='wood'?'#b45309':mat==='stone'?'#9ca3af':'#64748b',roof:'#78350f',yaw:cam.yaw});}
function updateMatch(dt){s.t+=dt;if(s.msgT>0)s.msgT-=dt;
 /* look: drag mouse or Q/E… E is interact, so arrows/Q */
 if(mouse.down&&s.screen==='match'&&!p.inHeli){/* shooting handled below; drag look with right-ish drag while holding ALT or middle */ }
 if(keys.arrowleft)cam.yaw-=dt*2.2; if(keys.arrowright)cam.yaw+=dt*2.2;
 if(keys.arrowup)cam.pitch=clamp(cam.pitch+dt*.9,-.15,.75); if(keys.arrowdown)cam.pitch=clamp(cam.pitch-dt*.9,-.15,.75);
 if(keys.q&&!p.inHeli)cam.yaw-=dt*2.2;
 var dragLook=keys.alt||keys.control;
 if(dragLook&&mouse.down){cam.yaw+=(mouse.x-480)*dt*.004;cam.pitch=clamp(cam.pitch+(300-mouse.y)*dt*.002,-.15,.75);}
 /* slots */
 for(var i=0;i<5;i++)if(pressed(String(i+1))&&p.inv[i])p.slot=i;
 if(pressed('0'))p.slot=0;
 if(pressed('r'))reload();
 if(pressed('e'))interact();
 if(pressed('f'))buildPiece('wall'); if(pressed('g'))buildPiece('ramp');
 if(pressed('b')){p.boxed=!p.boxed;say(p.boxed?'Creeping cardboard: hidden, slow.':'Out of the box.');}
 if(pressed('h')&&p.decoys>0){p.decoys--;decoys.push({x:p.x+Math.sin(cam.yaw)*10,z:p.z+Math.cos(cam.yaw)*10,t:8});
  say('Decoy grenade out — henchmen/BOTs distracted!');}
 if(pressed('c')&&p.c4>0){p.c4--;var cx=p.x+Math.sin(cam.yaw)*14,cz=p.z+Math.cos(cam.yaw)*14;
  setTimeout(function(){},0);mines.push({x:cx,z:cz,t:1.2});say('C4 thrown!');}
 if(pressed('m')&&p.medkits>0&&p.hp<100){p.medkits--;p.hp=100;say('Medkit used — full HP');}
 if(pressed('v')){p.slot=0;}
 if(p.cd>0)p.cd-=dt;
 if(p.reloadT>0){p.reloadT-=dt;if(p.reloadT<=0){var w=curWeapon();w.ammo=WEAPONS[w.id].mag;say('Reloaded');}}
 if(keys.q&&p.potions>0&&p.shield<100&&p.drinkT<=0&&!keys.alt){/* Q also turns; use X to drink */}
 if(pressed('x')&&p.potions>0&&p.shield<100){p.potions--;p.drinkT=2;say('Drinking shield potion…');}
 if(p.drinkT>0){p.drinkT-=dt;if(p.drinkT<=0){p.shield=clamp(p.shield+50,0,100);say('+50 shield');}}
 /* movement */
 var sp=p.boxed?2.2:(keys.shift&&!p.inHeli?9.5:6.4);
 var mx=0,mz=0,f=0,r=0;
 if(keys.w)f+=1;if(keys.s)f-=1;if(keys.d)r+=1;if(keys.a)r-=1;
 var sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);
 mx=(sy*f+cy*r);mz=(cy*f-sy*r);var ml=Math.sqrt(mx*mx+mz*mz)||1;
 if(p.inHeli){var heli=p.inHeli;heli.x+=mx/ml*(f||r?26:0)*dt;heli.z+=mz/ml*(f||r?26:0)*dt;
  if(keys[' '])heli.y=clamp(heli.y+14*dt,0,60);if(keys.shift)heli.y=clamp(heli.y-14*dt,0,60);
  heli.rot+=dt*22;p.x=heli.x;p.z=heli.z;p.y=heli.y+1;
  if(heli.y<=0.1&&pressed('e'))interact();
 }else if(p.grapple){p.grapple.t+=dt;var gd=dist(p.x,p.z,p.grapple.x,p.grapple.z);
  p.x+=(p.grapple.x-p.x)*dt*3.2;p.z+=(p.grapple.z-p.z)*dt*3.2;p.y=lerp(p.y,7,dt*2);
  if(gd<3||p.grapple.t>1.6){p.grapple=null;p.vy=2;}
 }else{
  if(f||r){p.x+=mx/ml*sp*dt;p.z+=mz/ml*sp*dt;}
  if(p.gliding){p.y-=dt*4.5;p.x+=sy*dt*10;p.z+=cy*dt*10;
   if(p.y<=0){p.y=0;p.gliding=false;say('Landed! Loot up. E interact · click shoot · F wall G ramp');}}
  else{p.vy-=22*dt;p.y+=p.vy*dt;
   var ground=0;builds.forEach(function(b){if(b.kind==='ramp'&&dist(p.x,p.z,b.x,b.z)<2.4)ground=Math.max(ground,b.y+2.2);});
   if(p.y<=ground){p.y=ground;p.vy=0;if(keys[' '])p.vy=8.5;}}
 }
 var dc=dist(p.x,p.z,0,0);if(dc>232){p.x*=232/dc;p.z*=232/dc;}
 /* shooting */
 var bw=WEAPONS[curWeapon().id];
 if(mouse.down&&!dragLook&&(bw.auto||mouseClicked()))shoot();
 /* storm */
 storm.timer-=dt;
 if(storm.timer<=0){if(!storm.shrinking){storm.shrinking=true;storm.tr=Math.max(18,storm.r*.55);
    storm.tx=clamp(storm.x+rnd(-40,40),-120,120);storm.tz=clamp(storm.z+rnd(-40,40),-120,120);
    say('Storm shrinking! Get to the white circle.');}
  else{storm.shrinking=false;storm.phase++;storm.timer=55;}}
 if(storm.shrinking){storm.r=lerp(storm.r,storm.tr,dt*.06);storm.x=lerp(storm.x,storm.tx,dt*.06);storm.z=lerp(storm.z,storm.tz,dt*.06);
  if(Math.abs(storm.r-storm.tr)<1)storm.timer=Math.min(storm.timer,0.01);}
 if(dist(p.x,p.z,storm.x,storm.z)>storm.r&&!p.gliding){p.stormT=(p.stormT||0)+dt;
  if(p.stormT>1){p.stormT=0;damagePlayer(2+storm.phase*2,'the storm');say('You are in the storm!');}}
 /* mines / decoys */
 mines=mines.filter(function(m){m.t-=dt;if(m.t<=0){explode(m.x,m.z,8,70);return false}return true});
 decoys=decoys.filter(function(d){d.t-=dt;return d.t>0});
 shots=shots.filter(function(sh){sh.t+=dt;return sh.t<.09});
 parts=parts.filter(function(pt){pt.t+=dt;return pt.t<(pt.boom?.5:1)});
 updateNPCs(dt);updateBots(dt);
}
function npcShoot(e,dmg,acc){var d=dist(e.x,e.z,p.x,p.z);if(d>65||p.boxed)return;
 shots.push({x1:e.x,y1:e.y+1.4,z1:e.z,x2:p.x+rnd(-2,2),y2:p.y+1.2,z2:p.z+rnd(-2,2),t:0,col:'#f87171'});
 if(Math.random()<acc*(d<25?1:.55))damagePlayer(dmg,e.name);}
function updateNPCs(dt){
 hench.concat(bosses).forEach(function(e){if(e.dead)return;
  if(e.down){e.downT-=dt;if(e.downT<=0){e.dead=true;feed(e.name+' bled out');}return;}
  var poi=POIS.filter(function(q){return q.id===e.poi})[0];
  var d=dist(e.x,e.z,p.x,p.z);var hostile=!p.disguised&&!p.boxed&&d<42&&p.alive&&!p.gliding;
  if(e.alert>0){e.alert-=dt;hostile=d<55;}
  e.cd-=dt;
  if(hostile){e.yaw=Math.atan2(p.x-e.x,p.z-e.z);
   if(d>14){e.x+=Math.sin(e.yaw)*3.4*dt;e.z+=Math.cos(e.yaw)*3.4*dt;}
   if(e.cd<=0){e.cd=e.kind==='boss'?.55:rnd(.8,1.4);npcShoot(e,e.kind==='boss'?13:8,e.kind==='boss'?.5:.38);}
  }else{e.patrolT-=dt;if(e.patrolT<=0){e.patrolT=rnd(2,5);e.tx=poi.x+rnd(-20,20);e.tz=poi.z+rnd(-20,20);}
   var dd=dist(e.x,e.z,e.tx,e.tz);if(dd>2){e.yaw=Math.atan2(e.tx-e.x,e.tz-e.z);
    e.x+=Math.sin(e.yaw)*2*dt;e.z+=Math.cos(e.yaw)*2*dt;}}
 });
 /* turrets + cameras */
 props.forEach(function(o){if(o.dead)return;
  if(o.kind==='turret'){o.cd-=dt;var d=dist(o.x,o.z,p.x,p.z);
   if(d<34&&!p.disguised&&!p.boxed&&o.cd<=0){o.cd=.7;npcShoot(o,7,.45);}}
  if(o.kind==='camera'){var d2=dist(o.x,o.z,p.x,p.z);
   if(d2<20&&!p.disguised&&o.alarm<=0){o.alarm=20;say('Security camera spotted you — alarm! Henchmen alerted.');
    hench.forEach(function(e){if(e.poi===o.poi)e.alert=8});}
   if(o.alarm>0)o.alarm-=dt;}
 });
}
function updateBots(dt){
 bots.forEach(function(b){if(b.dead)return;
  var dStorm=dist(b.x,b.z,storm.x,storm.z);
  if(dStorm>storm.r){b.hp-=dt*(2+storm.phase*2);if(b.hp<=0){b.dead=true;feed(b.name+' was taken by the storm');checkWin();return;}}
  var d=dist(b.x,b.z,p.x,p.z);b.cd-=dt;b.moveT-=dt;
  var decoy=decoys[0];
  if(decoy&&dist(b.x,b.z,decoy.x,decoy.z)<45){b.tx=decoy.x;b.tz=decoy.z;}
  else if(d<48&&p.alive&&!p.boxed&&!p.gliding){b.yaw=Math.atan2(p.x-b.x,p.z-b.z);
   if(d>16){b.x+=Math.sin(b.yaw)*4.6*dt;b.z+=Math.cos(b.yaw)*4.6*dt;}
   else{b.x+=Math.sin(b.yaw+Math.PI/2)*2.4*dt*Math.sin(s.t*2+b.x);b.z+=Math.cos(b.yaw+Math.PI/2)*2.4*dt*Math.cos(s.t*2+b.z);}
   if(b.cd<=0){b.cd=rnd(.7,1.5);npcShoot(b,irnd(6,12),.30*b.skill+.12);}
  }else{if(b.moveT<=0){b.moveT=rnd(3,7);
    if(dStorm>storm.r*.8){b.tx=storm.x+rnd(-storm.r,storm.r)*.5;b.tz=storm.z+rnd(-storm.r,storm.r)*.5;}
    else{var poi=pick(POIS);b.tx=poi.x+rnd(-35,35);b.tz=poi.z+rnd(-35,35);}}
   var dd=dist(b.x,b.z,b.tx,b.tz);if(dd>3){b.yaw=Math.atan2(b.tx-b.x,b.tz-b.z);
    b.x+=Math.sin(b.yaw)*4.2*dt;b.z+=Math.cos(b.yaw)*4.2*dt;}}
 });
 /* BOT vs BOT attrition so the lobby thins like a real match */
 s.botFightT=(s.botFightT||0)+dt;
 if(s.botFightT>4.5){s.botFightT=0;var alive=bots.filter(function(b){return!b.dead&&dist(b.x,b.z,p.x,p.z)>70});
  if(alive.length>2&&Math.random()<.75){var victim=pick(alive),killer=pick(alive);
   if(victim!==killer){victim.dead=true;feed(killer.name+' eliminated '+victim.name);checkWin();}}}
}
/* ---------- drawing: menus ---------- */
function bg(){var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1026');g.addColorStop(.55,'#172554');g.addColorStop(1,'#111827');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba(250,204,21,.10)';ctx.beginPath();ctx.arc(800,90,190,0,6.29);ctx.fill();
 ctx.fillStyle='rgba(56,189,248,.12)';ctx.beginPath();ctx.arc(120,520,220,0,6.29);ctx.fill();
 /* island silhouette + bureau */
 ctx.fillStyle='#14532d';ctx.beginPath();ctx.ellipse(480,560,520,120,0,Math.PI,0);ctx.fill();
 ctx.fillStyle='#e5e7eb';ctx.fillRect(640,300,90,190);ctx.fillStyle='#111827';ctx.fillRect(630,282,110,24);
 ctx.fillStyle='#38bdf8';for(var i=0;i<5;i++)for(var j=0;j<3;j++)ctx.fillRect(652+j*26,318+i*32,16,18);
 ctx.strokeStyle='rgba(255,255,255,.14)';for(var k=0;k<9;k++){ctx.beginPath();ctx.moveTo(k*130,0);ctx.lineTo(k*130-180,H);ctx.stroke();}}
function drawLobbyChar(cx,cy,scale,skin,style){var suit=style==='shade'?'#030712':(style==='phantom'&&skin.id==='agent'?'#e5e7eb':skin.suit);
 var e={x:0,z:0,y:0,suit:suit,trim:skin.trim,skin:skin.skin,name:null,hp:100};
 var keepP=p,keepCam={yaw:cam.yaw,pitch:cam.pitch};
 p={x:0,z:-10,y:0};cam.yaw=0;cam.pitch=.28;
 /* manual big character */
 var bw=90*scale,bh=210*scale,baseY=cy;
 var br57=Math.sin(s.t*1.7)*0.012,sway57=Math.sin(s.t*0.9)*bw*0.05,
     wave57=Math.sin(s.t*3.2)*bw*0.16;
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx,baseY,bw*.8,14*scale,0,0,6.29);ctx.fill();
 ctx.fillStyle=shade(suit,.8);ctx.fillRect(cx-bw*.36,baseY-bh*.42,bw*.3,bh*.42);ctx.fillRect(cx+bw*.06,baseY-bh*.42,bw*.3,bh*.42);
 ctx.fillStyle=suit;rr(cx-bw/2,baseY-bh*.88-br57*bh,bw*(1+br57),bh*.5,bw*.14);ctx.fill();
 ctx.fillStyle=skin.trim;ctx.fillRect(cx-bw/2,baseY-bh*.88,bw,bh*.07);
 ctx.fillStyle=style==='shade'?'#111827':'#f8fafc';ctx.fillRect(cx-bw*.1,baseY-bh*.82,bw*.2,bh*.32);
 ctx.fillStyle=skin.trim;ctx.beginPath();ctx.moveTo(cx,baseY-bh*.80);ctx.lineTo(cx-bw*.08,baseY-bh*.62);ctx.lineTo(cx+bw*.08,baseY-bh*.62);ctx.closePath();ctx.fill();
 ctx.fillStyle=skin.skin;rr(cx-bw*.32+sway57,baseY-bh-br57*bh,bw*.64,bh*.26,bw*.12);ctx.fill();
 ctx.fillStyle='#111827';ctx.fillRect(cx-bw*.19,baseY-bh*.90,bw*.08,bh*.05);ctx.fillRect(cx+bw*.11,baseY-bh*.90,bw*.08,bh*.05);
 ctx.fillStyle=shade(suit,.65);ctx.fillRect(cx-bw*.76,baseY-bh*.86+Math.sin(s.t*1.7)*bh*.01,bw*.24,bh*.44);ctx.fillRect(cx+bw*.52+wave57*.4,baseY-bh*1.02,bw*.24,bh*.44);
 ctx.fillStyle='#1f2937';ctx.fillRect(cx+bw*.45,baseY-bh*.62,bw*.95,bh*.06);
 p=keepP;cam.yaw=keepCam.yaw;cam.pitch=keepCam.pitch;}
function drawLobby(){bg();
 text('BLOXNITE',36,64,54,'#fff','left','900');
 text('TOP SECRET · CHAPTER 2 SEASON 2',38,94,21,'#facc15','left','900');
 text('Original spy season · free Battle Pass · BOT matches · no Epic files',38,118,14,'#cbd5e1');
 text(s.presence,38,140,13,'#7dd3fc');
 var tabs=[['play','PLAY'],['locker','LOCKER'],['pass','BATTLE PASS'],['stats','STATS'],['help','HOW TO PLAY']];
 tabs.forEach(function(t,i){if(btn(36+i*150,156,140,40,t[1],{col:s.tab===t[0]?'#facc15':'#1e293b',fg:s.tab===t[0]?'#111827':'#fff',fs:15}))s.tab=t[0];});
 drawLobbyChar(770,520,1.25,skinOf(save.skin),save.style);
 text(skinOf(save.skin).name+' · '+(save.style==='phantom'?'Phantom':'Shade')+' style',770,556,16,'#fff','center','900');
 text('Tier '+tierOf()+' / 100 · '+save.xp+' XP',770,580,14,'#facc15','center');
 if(s.tab==='play'){
  text('Drop into the spy island. Raid 5 bases, beat the boss,',40,250,19,'#e2e8f0');
  text('take the keycard, crack the vault, be the last one standing.',40,278,19,'#e2e8f0');
  POIS.slice(0,5).forEach(function(poi,i){text('• '+poi.name+' — boss '+poi.bossName+' · Mythic '+WEAPONS[poi.mythic].name,52,318+i*26,16,'#cbd5e1');});
  if(btn(40,470,300,72,'▶  PLAY  (50 BOT lobby)',{col:'#22c55e',fg:'#052e16',fs:24})){resetMatch();s.screen='match';say('Gliding in! WASD + arrows to look. Land at a spy base!');}
  text('Solo vs 49 labelled BOTs + henchmen + 5 bosses. Wins pay Coins.',40,572,14,'#94a3b8');
 }else if(s.tab==='locker'){
  text('LOCKER — earn tiers to unlock. Phantom (white) / Shade (black) styles.',40,232,16,'#e2e8f0');
  SKINS.forEach(function(sk,i){var x=40+(i%4)*150,y=252+Math.floor(i/4)*128;
   ctx.fillStyle='rgba(15,23,42,.85)';rr(x,y,138,116,12);ctx.fill();
   ctx.strokeStyle=save.skin===sk.id?'#facc15':'rgba(255,255,255,.2)';ctx.lineWidth=save.skin===sk.id?3:1;rr(x,y,138,116,12);ctx.stroke();
   drawLobbyChar(x+69,y+86,.32,sk,save.style);
   text(sk.name,x+69,y+104,12,'#fff','center','900');
   if(!unlocked(sk.tier))text('Tier '+sk.tier,x+69,y+22,13,'#facc15','center','900');
   if(mouseClicked()&&mouse.x>=x&&mouse.x<=x+138&&mouse.y>=y&&mouse.y<=y+116){
    if(unlocked(sk.tier)){save.skin=sk.id;persist();say('Equipped '+sk.name);}else say('Reach Tier '+sk.tier+' to unlock '+sk.name);}});
  if(btn(40,520,190,44,'Phantom style',{col:save.style==='phantom'?'#f8fafc':'#1e293b',fg:save.style==='phantom'?'#111827':'#fff',fs:16})){save.style='phantom';persist();}
  if(btn(246,520,190,44,'Shade style',{col:save.style==='shade'?'#030712':'#1e293b',fs:16})){save.style='shade';persist();}
 }else if(s.tab==='pass'){
  text('BATTLE PASS — 100 tiers, completely free. Earn XP from elims, vaults, wins.',40,232,16,'#e2e8f0');
  var t=tierOf();ctx.fillStyle='#1e293b';rr(40,252,560,26,8);ctx.fill();
  ctx.fillStyle='#facc15';rr(40,252,560*t/100,26,8);ctx.fill();
  text('Tier '+t+' / 100',320,271,16,'#111827','center','900');
  var rewards=SKINS.map(function(sk){return{tier:sk.tier,label:sk.name+' outfit'}})
   .concat(BACKS.map(function(b){return{tier:b.tier,label:b.name+' back bling'}}))
   .concat(PICKS.map(function(b){return{tier:b.tier,label:b.name+' pickaxe'}}))
   .sort(function(a,b){return a.tier-b.tier});
  rewards.slice(0,12).forEach(function(r,i){var y=306+i*24;
   text((t>=r.tier?'✓ ':'🔒 ')+'Tier '+r.tier+' — '+r.label,52,y,15,t>=r.tier?'#4ade80':'#cbd5e1');});
 }else if(s.tab==='stats'){
  text('CAREER STATS (saved on this account/device)',40,240,18,'#fff','left','900');
  var rows=[['Matches',save.matches],['Victory Royales',save.wins],['Eliminations',save.elims],
   ['Battle Pass tier',tierOf()+' / 100'],['XP',save.xp],['Equipped',skinOf(save.skin).name+' ('+save.style+')']];
  rows.forEach(function(r,i){text(r[0],52,286+i*38,18,'#cbd5e1');text(String(r[1]),360,286+i*38,18,'#facc15','left','900');});
 }else{
  var lines=['WASD move · Arrow keys / Q look · Click shoot · 1-5 weapons, 0 pickaxe',
   'E interact: chest / vault / booth / bench / dumpster / helicopter / shakedown',
   'F build wall · G ramp · R reload · X shield potion · M medkit · SHIFT sprint',
   'B creeping cardboard · H decoy grenade · C throw C4 · SPACE jump / heli up',
   'Disguise at a phone booth: henchmen, turrets, cameras + ID crates ignore you.',
   'Beat a base boss → Mythic weapon + keycard → open that base vault.',
   'Helicopters at every spy base. Storm shrinks — stay in the white circle.',
   'Honest limits: BOT matches (no real dedicated servers on free hosting),',
   'original assets only — this is not Epic\'s Fortnite build.'];
  lines.forEach(function(l,i){text(l,40,240+i*34,16,'#e2e8f0');});
 }
 if(s.msgT>0)text(s.msg,480,36,17,'#fde047','center','900');
}
/* ---------- true WebGL 3D renderer (raw WebGL, no CDN/library) ----------
   World renders in WebGL on a canvas under the 2D HUD/menu canvas.
   If WebGL is unavailable the original perspective-canvas renderer is used. */
var gl=null,glCv=null,glProg=null,glBuf=null,glLoc={},glCam=null,glTried=false;
function hexRGB(hex){var n=parseInt(String(hex||'#888888').slice(1),16);
 return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}
function m4mul(a,b){var o=new Float32Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){
 var s2=0;for(var k=0;k<4;k++)s2+=a[k*4+r]*b[c*4+k];o[c*4+r]=s2;}return o;}
function m4persp(fov,asp,near,far){var f=1/Math.tan(fov/2),o=new Float32Array(16);
 o[0]=f/asp;o[5]=f;o[10]=(far+near)/(near-far);o[11]=-1;o[14]=2*far*near/(near-far);return o;}
function vnorm(v){var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];}
function vcross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function m4look(eye,ctr,up){var z=vnorm([eye[0]-ctr[0],eye[1]-ctr[1],eye[2]-ctr[2]]);
 var x=vnorm(vcross(up,z)),y=vcross(z,x),o=new Float32Array(16);
 o[0]=x[0];o[4]=x[1];o[8]=x[2];o[1]=y[0];o[5]=y[1];o[9]=y[2];
 o[2]=z[0];o[6]=z[1];o[10]=z[2];o[15]=1;
 o[12]=-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]);
 o[13]=-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]);
 o[14]=-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]);return o;}
function initGL(){
 if(glTried)return !!gl;glTried=true;
 try{
  if(typeof document==='undefined'||!cv.parentNode||!document.createElement)return false;
  glCv=document.createElement('canvas');glCv.width=960;glCv.height=600;
  glCv.style.cssText='position:absolute;pointer-events:none;border-radius:14px;z-index:1;';
  cv.parentNode.insertBefore(glCv,cv);
  cv.style.position='relative';cv.style.zIndex='2';cv.style.background='transparent';
  gl=glCv.getContext('webgl',{antialias:true})||glCv.getContext('experimental-webgl');
  if(!gl){glCv.parentNode.removeChild(glCv);glCv=null;return false;}
  var vs='attribute vec3 aPos;attribute vec3 aCol;attribute vec3 aNor;attribute vec4 aMat;'+
   'uniform mat4 uMVP;varying vec3 vC;varying vec3 vN;varying vec3 vW;varying vec4 vM;varying float vD;varying vec2 vUv;'+
   'void main(){vC=aCol;vN=aNor;vW=aPos;vM=aMat;vec4 cp=uMVP*vec4(aPos,1.0);gl_Position=cp;vD=cp.w;'+
   'vUv=cp.xy/max(cp.w,0.001)*0.5+0.5;}';
  var fs='precision mediump float;varying vec3 vC;varying vec3 vN;varying vec3 vW;varying vec4 vM;varying float vD;varying vec2 vUv;'+
   'uniform float uTime;uniform float uFogDen;uniform float uPost;uniform vec3 uSun;uniform vec3 uCam;'+
   'uniform vec3 uFogCol;uniform vec3 uSunCol;uniform vec3 uAmb;uniform float uAlpha;'+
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
   ' gl_FragColor=vec4(col,alpha*uAlpha);}';
  function sh(type,src){var s2=gl.createShader(type);gl.shaderSource(s2,src);gl.compileShader(s2);
   if(!gl.getShaderParameter(s2,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s2));return s2;}
  glProg=gl.createProgram();
  gl.attachShader(glProg,sh(gl.VERTEX_SHADER,vs));
  gl.attachShader(glProg,sh(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(glProg);
  if(!gl.getProgramParameter(glProg,gl.LINK_STATUS))throw new Error('link');
  glLoc={pos:gl.getAttribLocation(glProg,'aPos'),col:gl.getAttribLocation(glProg,'aCol'),
   nor:gl.getAttribLocation(glProg,'aNor'),mat:gl.getAttribLocation(glProg,'aMat'),
   mvp:gl.getUniformLocation(glProg,'uMVP'),alpha:gl.getUniformLocation(glProg,'uAlpha')};
  ['uTime','uFogDen','uPost','uSun','uCam','uFogCol','uSunCol','uAmb'].forEach(function(u){glLoc[u]=gl.getUniformLocation(glProg,u);});
  glBuf=gl.createBuffer();
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  return true;
 }catch(e){gl=null;return false;}
}
function syncGLCanvas(){
 if(!glCv)return;
 glCv.style.left=(cv.offsetLeft||0)+'px';glCv.style.top=(cv.offsetTop||0)+'px';
 glCv.style.width=(cv.clientWidth||960)+'px';glCv.style.height=(cv.clientHeight||600)+'px';
}
/* geometry builders: arrays of [x,y,z,r,g,b] */
var G=[],GA=[],GL2=[];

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
function gTri(a,b,c,col,f){var rgb=hexRGB(col);
 var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nl=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
 nx/=nl;ny/=nl;nz/=nl;var mt=gfxMatFor(rgb);
 [a,b,c].forEach(function(v){G.push(v[0],v[1],v[2],rgb[0]*f,rgb[1]*f,rgb[2]*f,
  nx,ny,nz,mt[0],mt[1],mt[2],mt[3]);});}
function gQuad(a,b,c,d,col,f){gTri(a,b,c,col,f);gTri(a,c,d,col,f);}
function rotXZ(x,z,yaw){var s2=Math.sin(yaw||0),c=Math.cos(yaw||0);return[x*c+z*s2,-x*s2+z*c];}
function gBox(cx,cy,cz,w,h,d,col,yaw,roofCol){
 if(GFX.shadows&&cy>=-0.05&&cy<1.2&&w<30&&d<30&&w*d>9&&h>1.5){
  gfxMat=[1,0,GFX.quality==='low'?0.16:0.24,0];
  var shx=-GFXSUN[0]*h*0.38,shz=-GFXSUN[2]*h*0.38;
  gQuad([cx-w/2+shx,0.04,cz-d/2+shz],[cx+w/2+shx,0.04,cz-d/2+shz],
        [cx+w/2+shx,0.04,cz+d/2+shz],[cx-w/2+shx,0.04,cz+d/2+shz],'#05070f',1);
  gfxMat=null;}
 var hw=w/2,hd=d/2,cs=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(function(q){
  var r=rotXZ(q[0],q[1],yaw);return[cx+r[0],cz+r[1]];});
 var bot=cs.map(function(q){return[q[0],cy,q[1]];});
 var top=cs.map(function(q){return[q[0],cy+h,q[1]];});
 var f=[.9,.82,.97,.86];
 for(var i=0;i<4;i++){var j=(i+1)%4;gQuad(bot[i],bot[j],top[j],top[i],col,f[i]);}
 gQuad(top[0],top[3],top[2],top[1],roofCol||col,1.04);
 gQuad(bot[0],bot[1],bot[2],bot[3],col,.4);
}
function gCone(cx,cy,cz,r,h,col,seg){
 seg=seg||8;var apex=[cx,cy+h,cz];
 for(var i=0;i<seg;i++){var a1=i/seg*Math.PI*2,a2=(i+1)/seg*Math.PI*2;
  gTri([cx+Math.cos(a1)*r,cy,cz+Math.sin(a1)*r],
       [cx+Math.cos(a2)*r,cy,cz+Math.sin(a2)*r],apex,col,.9+.1*Math.cos(a1));}
}
function gCyl(cx,cy,cz,r,h,col,seg){
 seg=seg||10;
 for(var i=0;i<seg;i++){var a1=i/seg*Math.PI*2,a2=(i+1)/seg*Math.PI*2;
  var p1=[cx+Math.cos(a1)*r,cz+Math.sin(a1)*r],p2=[cx+Math.cos(a2)*r,cz+Math.sin(a2)*r];
  gQuad([p1[0],cy,p1[1]],[p2[0],cy,p2[1]],[p2[0],cy+h,p2[1]],[p1[0],cy+h,p1[1]],col,.88+.12*Math.cos(a1));}
 gCone(cx,cy+h,cz,r,.01,col,seg);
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
function gChar3(e,isP){
 var yaw=e.yaw||0;if(isP)yaw=cam.yaw;
 var suit=e.suit,trim=e.trim,skin=e.skin||'#fbbf24';
 if(isP){var sk=skinOf(save.skin);suit=p.disguised?'#111827':(save.style==='shade'?'#030712':sk.suit);
  trim=sk.trim;skin=sk.skin;}
 var y0=e.y||0;
 var P57=an57(e,e.x,y0,e.z,{face:yaw,grounded:y0<=0.05,vy:isP?p.vy:0,
   sprint:isP&&!!keys.shift,crouch:isP&&!!p.boxed,
   shoot:isP?p.cd>0.08:false,reload:isP?p.reloadT>0:false,
   interact:isP?p.drinkT>0:false,aim:isP&&!!mouse.down});
 function part(dx,dy,dz,w,h,d,col){var r=rotXZ(dx,dz,yaw);gBox(e.x+r[0],y0+dy,e.z+r[1],w,h,d,col,yaw);}
 function lpart(ax,ay,az,bx,by,bz,th,col){
   for(var i=0;i<3;i++){var t=(i+0.5)/3;
     part(ax+(bx-ax)*t,ay+(by-ay)*t-th*0.5,az+(bz-az)*t,th,
       Math.abs(by-ay)/3+th*1.15,th,col);}
 }
 var bob=P57.bob,hipY=0.85+bob;
 var leanZ=P57.lean*0.45,rollX=P57.roll*0.35;
 /* two-segment legs, planted stance foot */
 [[P57.footL,-1],[P57.footR,1]].forEach(function(pair){
   var ft=pair[0],side=pair[1];
   var hipX=side*0.22+rollX*0.4,footX=side*0.24,footZ=ft.fwd,footY=ft.lift;
   var kneeX=(hipX+footX)/2,kneeY=(hipY+footY)/2,kneeZ=(0+footZ)/2+ft.knee*0.28;
   lpart(hipX,hipY,0,kneeX,kneeY,kneeZ,0.32,suit);
   lpart(kneeX,kneeY,kneeZ,footX,footY+0.08,footZ,0.28,suit);
   part(footX,footY-0.02,footZ+0.1,0.36,0.14,0.55,'#111827'); /* shoe */
 });
 /* torso with lean/roll/breathing */
 part(rollX,hipY,leanZ,0.95*(1+P57.breath*0.025*(1-P57.mv)),0.95*P57.squash,0.5,suit);
 part(rollX,hipY+0.77*P57.squash,leanZ+0.26,0.7,0.16,0.06,trim);
 part(rollX,hipY+0.2,leanZ+0.27,0.22,0.62,0.05,'#f8fafc');
 part(rollX,hipY+0.2,leanZ-0.38,0.72,0.85,0.26,trim);          /* backpack */
 part(rollX,hipY+0.03,leanZ+0.27,0.95,0.14,0.06,'#facc15');    /* belt glow */
 /* two-segment arms: swing / aim / reload / drink */
 [[P57.armL,-1],[P57.armR,1]].forEach(function(pair){
   var am=pair[0],side=pair[1];
   var shX=rollX+side*(0.58+am.out*0.3),shY=hipY+0.8*P57.squash,shZ=leanZ;
   var handX=shX+side*am.out*0.35,handY=hipY+0.05+am.lift*0.8,handZ=leanZ+am.fwd*0.75;
   lpart(shX,shY,shZ,(shX+handX)/2,(shY+handY)/2-0.14,(shZ+handZ)/2-0.12,0.29,suit);
   lpart((shX+handX)/2,(shY+handY)/2-0.14,(shZ+handZ)/2-0.12,handX,handY,handZ,0.25,suit);
   if(side>0){ /* gun in right hand with recoil */
     part(handX,handY+0.02,handZ+0.45-P57.rec*0.16,0.16,0.18,1.15,'#1f2937');
     part(handX,handY+0.11,handZ+0.95-P57.rec*0.16,0.17,0.1,0.3,
       isP?RARC[curWeapon().rar]:trim);
   }
 });
 /* head with look yaw/pitch */
 var hx=rollX+Math.sin(P57.headYaw)*0.16,hz=leanZ+Math.cos(P57.headYaw)*0.1;
 var hy=hipY+0.97*P57.squash-P57.headPitch*0.2;
 part(hx,hy,hz,0.58,0.58,0.55,skin);
 part(hx-Math.cos(P57.headYaw)*0.14+Math.sin(P57.headYaw)*0.29,hy+0.26,
   hz+Math.sin(P57.headYaw)*0.14+Math.cos(P57.headYaw)*0.29,0.09,0.14,0.04,'#111827');
 part(hx+Math.cos(P57.headYaw)*0.14+Math.sin(P57.headYaw)*0.29,hy+0.26,
   hz-Math.sin(P57.headYaw)*0.14+Math.cos(P57.headYaw)*0.29,0.09,0.14,0.04,'#111827');
 part(hx+Math.sin(P57.headYaw)*0.29,hy+0.28,hz+Math.cos(P57.headYaw)*0.29,
   0.5,0.16,0.05,'#111827');                                    /* visor */
 if(e.kind==='boss')part(hx,hy+0.6,hz,0.62,0.22,0.6,'#facc15'); /* crown */
 if(isP&&p.gliding)gBox(e.x,y0+3.1,e.z,5.4,.18,1.7,'#facc15',yaw,'#f59e0b');
}
function gHeli3(o){
 var y0=o.y||0,yaw=o.yaw||.6;
 gBox(o.x,y0+.7,o.z,2.6,1.7,5.2,'#111827',yaw,'#1f2937');
 var r=rotXZ(0,1.5,yaw);gBox(o.x+r[0],y0+1.15,o.z+r[1],2.2,1.1,1.8,'#38bdf8',yaw);
 gBox(o.x,y0+1.05,o.z,2.75,.35,5.3,'#facc15',yaw);
 var t=rotXZ(0,-4.6,yaw);gBox(o.x+t[0],y0+1.5,o.z+t[1],.45,.6,4.4,'#111827',yaw);
 var tf=rotXZ(0,-6.6,yaw);gBox(o.x+tf[0],y0+1.2,o.z+tf[1],.18,1.7,1,'#facc15',yaw);
 var ra=s.t*22+o.x;
 gBox(o.x,y0+2.75,o.z,11,.09,.55,'#e5e7eb',ra);
 gBox(o.x,y0+2.75,o.z,11,.09,.55,'#cbd5e1',ra+Math.PI/2);
 gBox(o.x,y0+2.4,o.z,.4,.4,.4,'#374151',yaw);
 [-1.1,1.1].forEach(function(dx){var s2=rotXZ(dx,0,yaw);
  gBox(o.x+s2[0],y0+.15,o.z+s2[1],.18,.18,4.6,'#374151',yaw);});
}

/* ---- realistic-graphics detail helpers (visual only) ---- */
function gfxDisc(x,y,z,r,col,alpha,kind,stretch){gfxMat=[1,0,alpha,kind||0];
 var seg=GFX.quality==='low'?10:18;
 for(var i=0;i<seg;i++){var a1=i/seg*6.283,a2=(i+1)/seg*6.283;
  gTri([x,y,z],[x+Math.sin(a1)*r*(stretch||1),y,z+Math.cos(a1)*r],
       [x+Math.sin(a2)*r*(stretch||1),y,z+Math.cos(a2)*r],col,1);}
 gfxMat=null;}
function gfxBlob(x,y,z,r,alpha){if(!GFX.shadows)return;
 gfxDisc(x-GFXSUN[0]*r*0.5,y,z-GFXSUN[2]*r*0.5,r,'#05070f',
  alpha==null?(GFX.quality==='low'?0.22:0.34):alpha,0,1.35);}
function gfxSphere(cx,cy,cz,r,col,squash,alpha,kind){
 gfxMat=[1,0,alpha==null?1:alpha,kind||0];
 var lat=GFX.quality==='low'?6:GFX.quality==='ultra'?14:10,
     lon=GFX.quality==='low'?8:GFX.quality==='ultra'?20:14;
 function P(la,lo){return[cx+Math.cos(la)*Math.sin(lo)*r,
  cy+Math.sin(la)*r*(squash||1),cz+Math.cos(la)*Math.cos(lo)*r];}
 for(var i=0;i<lat;i++)for(var j=0;j<lon;j++){
  var la1=-Math.PI/2+Math.PI*i/lat,la2=-Math.PI/2+Math.PI*(i+1)/lat;
  var lo1=2*Math.PI*j/lon,lo2=2*Math.PI*(j+1)/lon;
  gQuad(P(la1,lo1),P(la1,lo2),P(la2,lo2),P(la2,lo1),col,0.92+0.12*Math.sin(la2));}
 gfxMat=null;}
function gfxClouds(cx,cz,y,spread,col,alpha){
 var n=GFX.quality==='low'?3:GFX.quality==='medium'?5:GFX.quality==='ultra'?11:8;
 for(var i=0;i<n;i++){var a=i*2.399+s.t*0.004,rad=spread*(0.35+((i*37)%60)/100);
  var x=cx+Math.sin(a)*rad,z=cz+Math.cos(a)*rad,sc=5.6+(i%3)*2.2,cy=y+(i%4)*3.4;
  gfxSphere(x,cy,z,sc,col,0.52,(alpha==null?0.8:alpha)*0.78,2);
  gfxSphere(x+sc*0.75,cy+sc*0.14,z+sc*0.25,sc*0.66,col,0.54,(alpha==null?0.8:alpha)*0.78,2);
  gfxSphere(x-sc*0.7,cy+sc*0.1,z-sc*0.2,sc*0.55,col,0.56,(alpha==null?0.8:alpha)*0.78,2);}}
function gfxPuff(x,y,z,r,col,alpha){gfxMat=[1,0,alpha,2];
 var t=[x,y+r,z],b=[x,y-r,z],p1=[x+r,y,z],p2=[x,y,z+r],p3=[x-r,y,z],p4=[x,y,z-r];
 gTri(t,p1,p2,col,1);gTri(t,p2,p3,col,1);gTri(t,p3,p4,col,1);gTri(t,p4,p1,col,1);
 gTri(b,p2,p1,col,1);gTri(b,p3,p2,col,1);gTri(b,p4,p3,col,1);gTri(b,p1,p4,col,1);
 gfxMat=null;}
function gfxParticles(cx,cy,cz,spread,height,count,col,size,rise){
 count=Math.min(220,Math.round(count*GFX.particles));if(count<=0)return;
 for(var i=0;i<count;i++){var a=i*2.399,rad=spread*Math.sqrt(((i*53)%97)/97);
  var yy=cy+(((i*0.618)%1)*height+s.t*rise)%height;
  gfxPuff(cx+Math.sin(a)*rad+Math.sin(s.t*0.7+i)*0.8,yy,
   cz+Math.cos(a)*rad+Math.cos(s.t*0.6+i*1.3)*0.8,
   size*(0.7+((i*29)%50)/70),col,0.85);}}
function gfxExtras(){
 gfxSphere(p.x,0,p.z,520,'#266fd6',1,1,1);
 gfxClouds(p.x,p.z,66,210,'#ffffff',0.78);
 if(p.alive&&!p.inHeli)gfxBlob(p.x,Math.max(0.05,(p.y||0)+0.05),p.z,1.1);
 bots.forEach(function(o){if(!o.dead)gfxBlob(o.x,0.05,o.z,1.1);});
 hench.forEach(function(o){if(!o.dead)gfxBlob(o.x,0.05,o.z,1.1);});
 bosses.forEach(function(o){if(!o.dead)gfxBlob(o.x,0.05,o.z,1.5);});
 helis.forEach(function(o){gfxBlob(o.x,0.06,o.z,3.6,0.3);});
 props.forEach(function(o){if(!o.dead&&o.kind==='tree'&&dist(p.x,p.z,o.x,o.z)<190)
  gfxBlob(o.x,0.05,o.z,2.1,0.28);});
 gfxParticles(p.x,0.4,p.z,52,9,95,'#fde68a',0.09,0.5);
 var wn=GFX.quality==='low'?8:26;
 for(var k=0;k<wn;k++){var wa=k*2.399+s.t*0.01,wr=248+(k*19)%120;
  gfxDisc(Math.sin(wa)*wr,-0.12,Math.cos(wa)*wr,3+(k%3)*1.4,'#d9f2ff',0.38,2,2.2);}}
function gfxUniforms(eye){gl.useProgram(glProg);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 var sway=Math.sin(s.t*0.021)*0.06;
 var sd=[GFXSUN[0]+sway,GFXSUN[1],GFXSUN[2]+Math.cos(s.t*0.017)*0.05];
 var sl=Math.sqrt(sd[0]*sd[0]+sd[1]*sd[1]+sd[2]*sd[2])||1;
 gl.uniform3f(glLoc.uSun,sd[0]/sl,sd[1]/sl,sd[2]/sl);
 gl.uniform3f(glLoc.uCam,eye[0],eye[1],eye[2]);
 gl.uniform1f(glLoc.uTime,s.t);gl.uniform1f(glLoc.uPost,GFX.post?1:0);
 gl.uniform3f(glLoc.uFogCol,0.62,0.83,0.96);gl.uniform1f(glLoc.uFogDen,0.0038);
 gl.uniform3f(glLoc.uSunCol,1.16,1.04,0.88);gl.uniform3f(glLoc.uAmb,0.44,0.55,0.69);}
function buildSceneGL(){
 G=[];GA=[];GL2=[];
 /* water, sand, island */
 gBox(0,-1.2,0,1400,1,1400,'#0369a1',0,'#0284c7');
 gCyl(0,-.35,0,238,.4,'#fde68a',36);
 gCyl(0,-.1,0,228,.25,'#22c55e',36);
 /* ground checker pads for depth */
 for(var gx=-210;gx<=210;gx+=30)for(var gz=-210;gz<=210;gz+=30){
  if(Math.sqrt(gx*gx+gz*gz)>218)continue;
  if(((gx+gz)/30)%2===0)gBox(gx,.02,gz,29,.06,29,'#16a34a',0,'#1db954');}
 POIS.forEach(function(poi){gCyl(poi.x,.06,poi.z,poi.r,.14,poi.boss?'#1e293b':'#92400e',24);});
 /* polish: flower tufts, grass cones, water sparkle */
 for(var fl3=0;fl3<64;fl3++){var fa3=fl3*2.399,fr3=24+(fl3*37)%190;
   var fx3=Math.sin(fa3)*fr3,fz3=Math.cos(fa3)*fr3;
   gCone(fx3,.05,fz3,.55,1.1,fl3%3?'#16a34a':['#f472b6','#facc15','#ffffff'][fl3%3],6);}
 for(var ws=0;ws<26;ws++){var wa3=ws*2.399,wr3=246+(ws*23)%130;
   gBox(Math.sin(wa3)*wr3,-.28+Math.sin(s.t*2+ws)*.06,Math.cos(wa3)*wr3,
     7,.1,1.1,'#bae6fd',wa3,'#e0f2fe');}
 /* clouds */
 gfxMat=[1,0,0.6,2];
 [[-120,64,-80],[60,72,-160],[150,60,40],[-40,78,150],[190,68,-60]].forEach(function(c0){var c=[c0[0]+Math.sin(s.t*.07+c0[1])*14,c0[1],c0[2]];
  gBox(c[0],c[1],c[2],44,4,16,'#ffffff',c[0]*.01,'#ffffff');
  gBox(c[0]+14,c[1]+3,c[2]+4,26,4,13,'#f8fafc',0,'#ffffff');});
 gfxMat=null;
 props.forEach(function(o){if(o.dead)return;
  var d=dist(p.x,p.z,o.x,o.z);if(d>300)return;
  if(o.kind==='building'||o.kind==='house'){
   gBox(o.x,0,o.z,o.w,o.h,o.d,o.col,0,o.roof);
   gBox(o.x,o.h,o.z,o.w+1.2,.8,o.d+1.2,o.roof,0,o.roof);
   if(o.kind==='building'&&d<170){
    for(var wy=2.4;wy<o.h-1;wy+=3)for(var wx=-1;wx<=1;wx++){
     gBox(o.x+wx*o.w*.28,wy,o.z+o.d/2+.06,o.w*.16,1.5,.12,'#7dd3fc',0,'#7dd3fc');
     gBox(o.x+wx*o.w*.28,wy,o.z-o.d/2-.06,o.w*.16,1.5,.12,'#38bdf8',0,'#38bdf8');}}
   if(o.main)gBox(o.x,o.h+.8,o.z,2.2,4.5,2.2,'#facc15',s.t*.4,'#fde047');
  }
  else if(o.kind==='tree'){gCyl(o.x,0,o.z,.45,2.6,'#78350f',6);
   gCone(o.x,2.2,o.z,2.3,o.h||5,o.col,8);gCone(o.x,3.8,o.z,1.6,(o.h||5)*.7,o.col,8);}
  else if(o.kind==='rock')gBox(o.x,0,o.z,o.w,(o.h||4)*.6,o.d,'#78716c',o.x*.1,'#57534e');
  else if(o.kind==='turret'){gCyl(o.x,0,o.z,.9,2.2,'#374151',8);
   gBox(o.x,2.2,o.z,1.7,1,1.7,'#1f2937',s.t*.7,'#ef4444');
   var tr=rotXZ(0,1.3,s.t*.7);gBox(o.x+tr[0],2.55,o.z+tr[1],.3,.3,1.8,'#111827',s.t*.7);}
  else if(o.kind==='camera'){gCyl(o.x,0,o.z,.22,4.2,'#475569',6);
   gBox(o.x,4.2,o.z,.9,.7,.9,o.alarm>0?'#ef4444':'#111827',s.t,'#facc15');}
 });
 builds.forEach(function(o){gBox(o.x,o.y||0,o.z,o.w,o.h,o.d,o.col,o.yaw||0,o.roof);});
 chests.forEach(function(o){if(o.opened)return;
  gBox(o.x,0,o.z,1.9,1.1,1.3,o.idlocked?'#7c3aed':'#b45309',o.x*.05,'#92400e');
  gBox(o.x,.62,o.z,1.95,.22,1.35,'#facc15',o.x*.05,'#fde047');});
 vaults.forEach(function(o){gBox(o.x,0,o.z,7.5,6,2.4,o.opened?'#365314':'#334155',0,'#facc15');
  gCyl(o.x,1.6,o.z+1.35,1.5,.35,'#facc15',14);
  gBox(o.x,6.2,o.z,7.7,.5,2.6,'#facc15',0,'#fde047');});
 booths.forEach(function(o){gBox(o.x,0,o.z,2.3,4.6,2.3,'#dc2626',0,'#7f1d1d');
  gBox(o.x,2.6,o.z+1.18,1.5,1.7,.1,'#bae6fd',0,'#bae6fd');
  gBox(o.x,4.6,o.z,2.7,.5,2.7,'#991b1b',0,'#7f1d1d');});
 benches.forEach(function(o){gBox(o.x,0,o.z,3.4,1.5,1.7,'#0ea5e9',0,'#0369a1');
  gBox(o.x,1.5,o.z,2.4,.5,1.1,'#facc15',s.t*.8,'#fde047');});
 dumpsters.forEach(function(o){gBox(o.x,0,o.z,3.6,2,2.1,'#166534',0,'#14532d');
  gBox(o.x,2,o.z,3.7,.3,2.2,'#14532d',0,'#166534');});
 helis.forEach(function(o){if(!(p.inHeli===o))gHeli3(o);});
 drops.forEach(function(o){gBox(o.x,.7+Math.sin(s.t*4+o.x)*.25,o.z,.9,.9,.9,'#facc15',s.t*2,'#fde047');});
 decoys.forEach(function(o){gChar3({x:o.x,z:o.z,y:0,suit:'#111827',trim:'#f59e0b',skin:'#fbbf24',yaw:0});});
 mines.forEach(function(o){gCyl(o.x,0,o.z,.8,.35,'#ef4444',8);});
 bots.forEach(function(o){if(!o.dead)gChar3(o);});
 hench.forEach(function(o){if(!o.dead&&!o.down)gChar3(o);
  else if(o.down)gBox(o.x,.1,o.z,.9,.5,2.1,o.suit,o.yaw,o.trim);});
 bosses.forEach(function(o){if(!o.dead)gChar3(o);});
 if(p.alive&&!p.inHeli){
  if(p.boxed)gBox(p.x,p.y,p.z,2.2,2.2,2.2,'#b45309',cam.yaw,'#92400e');
  else gChar3(p,true);
 }
 if(p.inHeli)gHeli3(p.inHeli);
 parts.forEach(function(pt){if(pt.boom){
  var r=pt.r*(.4+pt.t);gCone(pt.x,pt.y-r*.5,pt.z,r,r*1.6,'#f97316',10);
  gCone(pt.x,pt.y-r*.2,pt.z,r*.6,r*1.2,'#facc15',8);}});
 shots.forEach(function(sh){var rgb=hexRGB(sh.col||'#fde047');
  GL2.push(sh.x1,sh.y1,sh.z1,rgb[0],rgb[1],rgb[2],0,1,0,0.2,0,1,2,sh.x2,sh.y2,sh.z2,rgb[0],rgb[1],rgb[2],0,1,0,0.2,0,1,2);});
 /* storm wall (transparent pass) */
 var keepG=G;G=GA;
 var seg=44;
 for(var i=0;i<seg;i++){var a1=i/seg*Math.PI*2,a2=(i+1)/seg*Math.PI*2;
  gQuad([storm.x+Math.cos(a1)*storm.r,0,storm.z+Math.sin(a1)*storm.r],
        [storm.x+Math.cos(a2)*storm.r,0,storm.z+Math.sin(a2)*storm.r],
        [storm.x+Math.cos(a2)*storm.r,42,storm.z+Math.sin(a2)*storm.r],
        [storm.x+Math.cos(a1)*storm.r,42,storm.z+Math.sin(a1)*storm.r],'#a855f7',1);}
 GA=G;G=keepG;
}
function drawGLArray(arr,mode,alpha){
 if(!arr.length)return;
 gl.bindBuffer(gl.ARRAY_BUFFER,glBuf);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STREAM_DRAW);
 gl.enableVertexAttribArray(glLoc.pos);gl.enableVertexAttribArray(glLoc.col);
 gl.enableVertexAttribArray(glLoc.nor);gl.enableVertexAttribArray(glLoc.mat);
 gl.vertexAttribPointer(glLoc.pos,3,gl.FLOAT,false,52,0);
 gl.vertexAttribPointer(glLoc.col,3,gl.FLOAT,false,52,12);
 gl.vertexAttribPointer(glLoc.nor,3,gl.FLOAT,false,52,24);
 gl.vertexAttribPointer(glLoc.mat,4,gl.FLOAT,false,52,36);
 gl.uniform1f(glLoc.alpha,alpha);
 gl.drawArrays(mode,0,arr.length/13);
}
function renderGL(){
 syncGLCanvas();gfxApplySize();
 var back=p.inHeli?15:(p.gliding?13:8.5);
 var eyeH=(p.y||0)+(p.inHeli?6:3.4)+cam.pitch*7;
 var eye=[p.x-Math.sin(cam.yaw)*back,eyeH,p.z-Math.cos(cam.yaw)*back];
 var ctr=[p.x+Math.sin(cam.yaw)*14,(p.y||0)+1.8-cam.pitch*4,p.z+Math.cos(cam.yaw)*14];
 var fwd=vnorm([ctr[0]-eye[0],ctr[1]-eye[1],ctr[2]-eye[2]]);
 var right=vnorm(vcross(fwd,[0,1,0])),up=vcross(right,fwd);
 glCam={eye:eye,fwd:fwd,right:right,up:up};
 gl.viewport(0,0,glCv.width,glCv.height);
 gl.clearColor(.38,.74,.96,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(glProg);
 var mvp=m4mul(m4persp(1.18,960/600,.1,700),m4look(eye,ctr,[0,1,0]));
 gl.uniformMatrix4fv(glLoc.mvp,false,mvp);gfxUniforms(eye);
 buildSceneGL();gfxExtras();
 gl.depthMask(true);drawGLArray(G,gl.TRIANGLES,1);
 gl.depthMask(false);drawGLArray(GA,gl.TRIANGLES,.26);
 gl.lineWidth(2);drawGLArray(GL2,gl.LINES,1);
 gl.depthMask(true);
}
function drawLabelsGL(){
 ctx.clearRect(0,0,W,H);
 POIS.forEach(function(poi){var q=project(poi.x,32,poi.z);if(q&&q.d<240)
  text(poi.name.toUpperCase(),q.x,q.y,clamp(q.s*1.5,11,22),'rgba(255,255,255,.95)','center','900');});
 function lab(x,y,z,str,col,maxD){var q=project(x,y,z);
  if(q&&q.d<(maxD||60))text(str,q.x,q.y,13,col,'center','900');}
 vaults.forEach(function(o){lab(o.x,7.6,o.z,o.opened?'VAULT OPEN':'🔒 '+o.name.toUpperCase(),'#facc15',90);});
 booths.forEach(function(o){lab(o.x,5.8,o.z,'DISGUISE BOOTH','#fca5a5',60);});
 benches.forEach(function(o){lab(o.x,3,o.z,'UPGRADE BENCH','#7dd3fc',50);});
 helis.forEach(function(o){if(p.inHeli!==o)lab(o.x,(o.y||0)+4,o.z,'HELICOPTER [E]','#fde047',60);});
 chests.forEach(function(o){if(!o.opened)lab(o.x,1.9,o.z,o.idlocked?'ID CRATE':'CHEST','#fde047',32);});
 function tag(e){if(e.dead)return;var q=project(e.x,(e.y||0)+3.1,e.z);if(!q||q.d>100)return;
  if(e.down){text('DOWN — E to shakedown',q.x,q.y,12,'#fca5a5','center','900');return;}
  if(!e.name)return;
  ctx.font='800 '+clamp(q.s*.34,9,15)+'px Arial';ctx.textAlign='center';
  var tw=ctx.measureText(e.name).width+10;
  ctx.fillStyle='rgba(0,0,0,.55)';rr(q.x-tw/2,q.y-16,tw,16,5);ctx.fill();
  ctx.fillStyle=e.kind==='boss'?'#facc15':'#fff';ctx.fillText(e.name,q.x,q.y-4);
  var hpw=clamp(tw,34,90);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(q.x-hpw/2,q.y+2,hpw,5);
  ctx.fillStyle=e.hp>40?'#22c55e':'#ef4444';
  ctx.fillRect(q.x-hpw/2,q.y+2,hpw*clamp(e.hp/(e.maxhp||100),0,1),5);}
 bots.forEach(tag);hench.forEach(tag);bosses.forEach(tag);
 parts.forEach(function(pt){if(pt.boom||!pt.txt)return;var q=project(pt.x,pt.y,pt.z);
  if(q)text(pt.txt,q.x,q.y-pt.t*36,17,pt.col,'center','900');});
}

/* ---------- drawing: match ---------- */
function drawMatch(){
 if(initGL()){try{renderGL();drawLabelsGL();drawPlayerView();drawHUD();return;}
  catch(e){gl=null;if(glCv&&glCv.parentNode)glCv.parentNode.removeChild(glCv);glCv=null;}}
 var horizon=H*0.52+Math.tan(cam.pitch)*300;
 var g=ctx.createLinearGradient(0,0,0,horizon);g.addColorStop(0,'#38bdf8');g.addColorStop(1,'#bae6fd');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,Math.max(horizon,0));
 ctx.fillStyle='#fef08a';ctx.beginPath();ctx.arc(830,horizon-190,42,0,6.29);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.9)';[[140,70],[330,46],[620,84]].forEach(function(c){
  ctx.beginPath();ctx.ellipse(c[0],c[1],62,18,0,0,6.29);ctx.fill();});
 ctx.fillStyle='#0369a1';ctx.fillRect(0,horizon,W,H-horizon);
 /* island ground: gradient + projected grid (disc polygons self-intersect from inside) */
 var gg=ctx.createLinearGradient(0,horizon,0,H);gg.addColorStop(0,'#4ade80');gg.addColorStop(.25,'#22c55e');gg.addColorStop(1,'#15803d');
 ctx.fillStyle=gg;ctx.fillRect(0,horizon+14,W,H-horizon-14);
 ctx.fillStyle='#fde68a';ctx.fillRect(0,horizon,W,14);
 ctx.strokeStyle='rgba(20,83,45,.35)';ctx.lineWidth=1;
 for(var gi=-220;gi<=220;gi+=22){var ga=project(gi,0,-220),gb=project(gi,0,220);
  if(ga&&gb){ctx.beginPath();ctx.moveTo(ga.x,ga.y);ctx.lineTo(gb.x,gb.y);ctx.stroke();}
  var gc=project(-220,0,gi),gd=project(220,0,gi);
  if(gc&&gd){ctx.beginPath();ctx.moveTo(gc.x,gc.y);ctx.lineTo(gd.x,gd.y);ctx.stroke();}}
 /* POI ground pads */
 POIS.forEach(function(poi){var pts=[];for(var k=0;k<20;k++){var a3=k/20*Math.PI*2;
   var q3=project(poi.x+Math.cos(a3)*poi.r,.05,poi.z+Math.sin(a3)*poi.r);if(q3)pts.push(q3);}
  if(pts.length>2)poly(pts,poi.boss?'rgba(15,23,42,.55)':'rgba(120,53,15,.4)');});
 /* storm wall */
 ctx.strokeStyle='rgba(168,85,247,.8)';ctx.lineWidth=4;ctx.beginPath();var started=false;
 for(var m=0;m<=36;m++){var a4=m/36*Math.PI*2;var q4=project(storm.x+Math.cos(a4)*storm.r,26,storm.z+Math.sin(a4)*storm.r);
  if(q4){if(!started){ctx.moveTo(q4.x,q4.y);started=true}else ctx.lineTo(q4.x,q4.y);}}
 ctx.stroke();
 /* collect renderables sorted far to near */
 var items=[];
 props.forEach(function(o){if(!o.dead)items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:o.kind})});
 builds.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'build'})});
 chests.forEach(function(o){if(!o.opened)items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'chest'})});
 vaults.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'vault'})});
 booths.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'booth'})});
 benches.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'bench'})});
 dumpsters.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'dumpster'})});
 helis.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'heli'})});
 drops.forEach(function(o){items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'drop'})});
 bots.forEach(function(o){if(!o.dead)items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'char'})});
 hench.forEach(function(o){if(!o.dead)items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'char'})});
 bosses.forEach(function(o){if(!o.dead)items.push({d:dist(p.x,p.z,o.x,o.z),o:o,kind:'char'})});
 items.sort(function(a,b){return b.d-a.d});
 items.forEach(function(it){var o=it.o;if(it.d>260)return;
  if(it.kind==='building'||it.kind==='house'||it.kind==='build')drawBox(o);
  else if(it.kind==='tree'){var q=project(o.x,0,o.z);if(!q)return;
   ctx.fillStyle='#78350f';ctx.fillRect(q.x-q.s*.12,q.y-q.s*2.2,q.s*.24,q.s*2.2);
   ctx.fillStyle=o.col;ctx.beginPath();ctx.moveTo(q.x,q.y-q.s*5.2);ctx.lineTo(q.x-q.s*1.1,q.y-q.s*1.8);ctx.lineTo(q.x+q.s*1.1,q.y-q.s*1.8);ctx.closePath();ctx.fill();}
  else if(it.kind==='rock')drawBox({x:o.x,z:o.z,w:o.w,d:o.d,h:o.h*.6,col:'#78716c',roof:'#57534e'});
  else if(it.kind==='chest'){var q2=project(o.x,0,o.z);if(!q2)return;var s2=q2.s;
   ctx.fillStyle=o.idlocked?'#7c3aed':'#b45309';rr(q2.x-s2*.8,q2.y-s2*.9,s2*1.6,s2*.9,4);ctx.fill();
   ctx.fillStyle='#facc15';ctx.fillRect(q2.x-s2*.8,q2.y-s2*.55,s2*1.6,Math.max(2,s2*.12));
   if(it.d<30)text(o.idlocked?'ID CRATE':'CHEST',q2.x,q2.y-s2*1.1,12,'#fde047','center','900');}
  else if(it.kind==='vault'){drawBox({x:o.x,z:o.z,w:7,d:2,h:6,col:o.opened?'#365314':'#334155',roof:'#facc15'});
   var q3=project(o.x,7,o.z);if(q3&&it.d<80)text(o.opened?'VAULT OPEN':'🔒 '+o.name.toUpperCase(),q3.x,q3.y,14,'#facc15','center','900');}
  else if(it.kind==='booth'){drawBox({x:o.x,z:o.z,w:2.2,d:2.2,h:4.6,col:'#dc2626',roof:'#7f1d1d'});
   var q4=project(o.x,5.4,o.z);if(q4&&it.d<55)text('DISGUISE BOOTH',q4.x,q4.y,12,'#fca5a5','center','900');}
  else if(it.kind==='bench'){drawBox({x:o.x,z:o.z,w:3.4,d:1.6,h:1.6,col:'#0ea5e9',roof:'#0369a1'});
   var q5=project(o.x,2.6,o.z);if(q5&&it.d<45)text('UPGRADE BENCH',q5.x,q5.y,12,'#7dd3fc','center','900');}
  else if(it.kind==='dumpster')drawBox({x:o.x,z:o.z,w:3.6,d:2,h:2,col:'#166534',roof:'#14532d'});
  else if(it.kind==='turret'){drawBox({x:o.x,z:o.z,w:1.6,d:1.6,h:2.6,col:'#374151',roof:'#ef4444'});
   var q6=project(o.x,3.4,o.z);if(q6&&it.d<50)text('TURRET',q6.x,q6.y,11,'#fca5a5','center','900');}
  else if(it.kind==='camera'){var q7=project(o.x,4,o.z);if(q7){ctx.fillStyle=o.alarm>0?'#ef4444':'#111827';
   ctx.beginPath();ctx.arc(q7.x,q7.y,Math.max(3,q7.s*.3),0,6.29);ctx.fill();}}
  else if(it.kind==='heli'){var q8=project(o.x,o.y,o.z);if(!q8)return;var s8=q8.s;
   ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(q8.x,q8.y+ (o.y)*s8,s8*2.4,Math.max(2,s8*.3),0,0,6.29);ctx.fill();
   ctx.fillStyle='#111827';rr(q8.x-s8*1.7,q8.y-s8*1.9,s8*3.4,s8*1.5,s8*.5);ctx.fill();
   ctx.fillStyle='#38bdf8';rr(q8.x-s8*.5,q8.y-s8*1.75,s8*1.5,s8*.9,s8*.3);ctx.fill();
   ctx.fillStyle='#facc15';ctx.fillRect(q8.x-s8*1.7,q8.y-s8*.75,s8*3.4,Math.max(2,s8*.16));
   ctx.strokeStyle='#e5e7eb';ctx.lineWidth=Math.max(2,s8*.1);ctx.beginPath();
   var ra=Math.sin(s.t*24+o.x)*s8*3.4;ctx.moveTo(q8.x-ra,q8.y-s8*2.25);ctx.lineTo(q8.x+ra,q8.y-s8*2.25);ctx.stroke();
   ctx.strokeStyle='#111827';ctx.beginPath();ctx.moveTo(q8.x-s8*1.6,q8.y-s8*1.2);ctx.lineTo(q8.x-s8*3.4,q8.y-s8*.9);ctx.stroke();
   if(it.d<55)text('HELICOPTER [E]',q8.x,q8.y-s8*2.7,12,'#fde047','center','900');}
  else if(it.kind==='drop'){var q9=project(o.x,0,o.z);if(q9){ctx.fillStyle='#facc15';
   ctx.beginPath();ctx.arc(q9.x,q9.y-q9.s*.6,Math.max(3,q9.s*.4),0,6.29);ctx.fill();}}
  else if(it.kind==='char'){if(o.down){var qd=project(o.x,0,o.z);if(qd)text('DOWN — E to shakedown',qd.x,qd.y-14,12,'#fca5a5','center','900');}
   else drawChar(o);}
 });
 /* POI labels */
 POIS.forEach(function(poi){var q=project(poi.x,30,poi.z);if(q&&q.d<230)
  text(poi.name.toUpperCase(),q.x,q.y,clamp(q.s*1.5,11,22),'rgba(255,255,255,.92)','center','900');});
 /* tracers + particles */
 shots.forEach(function(sh){var a=project(sh.x1,sh.y1,sh.z1),b=project(sh.x2,sh.y2,sh.z2);
  if(a&&b){ctx.strokeStyle=sh.col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}});
 parts.forEach(function(pt){var q=project(pt.x,pt.y,pt.z);if(!q)return;
  if(pt.boom){ctx.fillStyle='rgba(249,115,22,'+(0.85-pt.t)+')';ctx.beginPath();
   ctx.arc(q.x,q.y,q.s*pt.r*(0.4+pt.t),0,6.29);ctx.fill();}
  else text(pt.txt,q.x,q.y-pt.t*36,17,pt.col,'center','900');});
 drawPlayerView();drawHUD();
}
function drawPlayerView(){if(p.inHeli){ctx.strokeStyle='rgba(17,24,39,.85)';ctx.lineWidth=16;
  rr(60,40,W-120,H-40,60);ctx.stroke();text('🚁 HELICOPTER — SPACE up · SHIFT down · E exit',480,86,18,'#fde047','center','900');return;}
 if(p.boxed){ctx.fillStyle='#b45309';ctx.fillRect(300,330,360,270);
  ctx.fillStyle='#92400e';ctx.fillRect(300,330,360,26);
  text('📦 CREEPING CARDBOARD (B to exit)',480,322,16,'#fde68a','center','900');return;}
 if(gl){if(p.gliding)text('GLIDING — steer with WASD + arrows',480,66,19,'#fff','center','900');
  if(p.disguised)text('🥸 DISGUISED AS HENCHMAN',480,44,17,'#4ade80','center','900');return;}
 var sk=skinOf(save.skin);var suit=p.disguised?'#111827':(save.style==='shade'?'#030712':sk.suit);
 var bob=Math.sin(s.t*9)*((keys.w||keys.a||keys.s||keys.d)?5:0);
 ctx.fillStyle=suit;rr(742,468+bob,110,150,28);ctx.fill();
 ctx.fillStyle=sk.trim;ctx.fillRect(742,468+bob,110,13);
 ctx.fillStyle=sk.skin;rr(762,398+bob,72,64,18);ctx.fill();
 ctx.fillStyle='#111827';ctx.fillRect(782,428+bob,10,14);ctx.fillRect(810,428+bob,10,14);
 var w=curWeapon();
 ctx.save();ctx.translate(726,548+bob);ctx.rotate(-.16);
 ctx.fillStyle='#1f2937';rr(0,-13,190,26,8);ctx.fill();
 ctx.fillStyle=RARC[w.rar];ctx.fillRect(120,-13,44,26);
 ctx.fillStyle='#111827';ctx.fillRect(52,10,24,44);ctx.restore();
 if(p.gliding){ctx.fillStyle='#facc15';ctx.beginPath();ctx.ellipse(480,120,300,58,0,Math.PI,0);ctx.fill();
  ctx.strokeStyle='#92400e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(220,120);ctx.lineTo(700,470);ctx.moveTo(740,120);ctx.lineTo(760,470);ctx.stroke();
  text('GLIDING — steer with WASD + arrows',480,66,19,'#fff','center','900');}
 if(p.disguised)text('🥸 DISGUISED AS HENCHMAN',480,44,17,'#4ade80','center','900');
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(245,158,11,0.12)');tg.addColorStop(1,'rgba(245,158,11,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(10,16,40,0)');bg.addColorStop(1,'rgba(10,16,40,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(245,158,11,0.20)');sg.addColorStop(1,'rgba(245,158,11,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(10,16,40,0)');vg.addColorStop(0.72,'rgba(10,16,40,0.112)');
    vg.addColorStop(1,'rgba(10,16,40,0.320)');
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
    ctx.strokeStyle='rgba(245,158,11,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(245,158,11,0.85)';ctx.lineWidth=3;
    [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]].forEach(function(cn){
      ctx.beginPath();ctx.moveTo(cn[0]+cn[2]*26,cn[1]+cn[3]*1);
      ctx.lineTo(cn[0]+cn[2]*1,cn[1]+cn[3]*1);
      ctx.lineTo(cn[0]+cn[2]*1,cn[1]+cn[3]*26);ctx.stroke();});
    ctx.restore();
  }catch(e){}
}
function drawHUD(){
 polishQ();
 /* crosshair */
 ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(462,300);ctx.lineTo(474,300);ctx.moveTo(486,300);ctx.lineTo(498,300);
 ctx.moveTo(480,282);ctx.lineTo(480,294);ctx.moveTo(480,306);ctx.lineTo(480,318);ctx.stroke();
 /* HP / shield */
 ctx.fillStyle='rgba(0,0,0,.55)';rr(24,H-92,330,72,12);ctx.fill();
 ctx.fillStyle='#1e3a8a';rr(38,H-80,300,17,6);ctx.fill();
 ctx.fillStyle='#38bdf8';if(p.shield>0){rr(38,H-80,300*p.shield/100,17,6);ctx.fill();}
 ctx.fillStyle='#14532d';rr(38,H-56,300,19,6);ctx.fill();
 ctx.fillStyle=p.hp>35?'#22c55e':'#ef4444';rr(38,H-56,300*clamp(p.hp,0,100)/100,19,6);ctx.fill();
 text('SHIELD '+Math.round(p.shield),188,H-66,13,'#fff','center','900');
 text('HP '+Math.round(p.hp),188,H-41,14,'#fff','center','900');
 /* inventory */
 p.inv.forEach(function(w,i){var x=392+i*104,y=H-92;
  ctx.fillStyle='rgba(0,0,0,.6)';rr(x,y,96,72,10);ctx.fill();
  ctx.strokeStyle=i===p.slot?'#facc15':RARC[w.rar];ctx.lineWidth=i===p.slot?3:2;rr(x,y,96,72,10);ctx.stroke();
  text(String(i+1),x+10,y+20,13,'#facc15','left','900');
  text(w.name.replace('Vault ','').replace('Sky ','Sky '),x+48,y+38,11,'#fff','center','900');
  text(w.ammo===Infinity?'∞':String(w.ammo),x+48,y+60,15,RARC[w.rar],'center','900');});
 /* top bar */
 ctx.fillStyle='rgba(0,0,0,.5)';rr(24,18,430,54,12);ctx.fill();
 text('👥 '+(aliveBots()+1)+' alive   ☠ '+p.elims+' elims   ⛈ '+(storm.shrinking?'SHRINKING':Math.ceil(storm.timer)+'s'),40,52,18,'#fff','left','900');
 text('🪵'+p.mats.wood+'  🪨'+p.mats.stone+'  🔩'+p.mats.metal+'   🧪'+p.potions+' (X)  🩹'+p.medkits+' (M)  💣'+p.c4+' (C)',40,96,15,'#e2e8f0');
 var cards=Object.keys(p.keycards).filter(function(k){return p.keycards[k]});
 if(cards.length)text('🗝 KEYCARDS: '+cards.join(', ').toUpperCase(),40,120,15,'#facc15','left','900');
 s.feed.forEach(function(f,i){text(f,24,150+i*21,13,'rgba(255,255,255,.88)');});
 if(s.msgT>0){ctx.font='900 17px Arial';ctx.fillStyle='rgba(0,0,0,.55)';var tw=ctx.measureText(s.msg).width;
  rr(480-tw/2-16,128,tw+32,34,10);ctx.fill();text(s.msg,480,151,17,'#fde047','center','900');}
 drawMinimap();
 /* interact prompt */
 var prompt='';
 if(p.inHeli)prompt='E — exit helicopter';
 else if(nearest(helis,6))prompt='E — fly helicopter';
 else if(nearest(vaults,7,function(v){return!v.opened}))prompt='E — open vault (needs boss keycard)';
 else if(nearest(booths,5))prompt='E — disguise booth';
 else if(nearest(chests,4.5,function(c){return!c.opened}))prompt='E — open chest';
 else if(nearest(benches,5))prompt='E — upgrade weapon';
 else if(nearest(dumpsters,4.5))prompt='E — dumpster portal';
 else if(nearest(hench,4,function(e){return e.down}))prompt='E — shakedown henchman';
 if(prompt)text(prompt,480,H-116,18,'#fde047','center','900');
}
function drawMinimap(){var mx=W-196,my=18,ms=172,cx=mx+ms/2,cy=my+ms/2,scale=ms/480;
 ctx.fillStyle='rgba(3,105,161,.85)';rr(mx,my,ms,ms,14);ctx.fill();
 ctx.fillStyle='#22c55e';ctx.beginPath();ctx.arc(cx,cy,228*scale,0,6.29);ctx.fill();
 POIS.forEach(function(poi){ctx.fillStyle=poi.boss?'#111827':'#92400e';
  ctx.beginPath();ctx.arc(cx+poi.x*scale,cy+poi.z*scale,poi.boss?6:4,0,6.29);ctx.fill();});
 chests.forEach(function(c){if(c.revealed&&!c.opened){ctx.fillStyle='#facc15';
  ctx.fillRect(cx+c.x*scale-2,cy+c.z*scale-2,4,4);}});
 ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();
 ctx.arc(cx+storm.x*scale,cy+storm.z*scale,storm.r*scale,0,6.29);ctx.stroke();
 ctx.fillStyle='#facc15';ctx.beginPath();ctx.arc(cx+p.x*scale,cy+p.z*scale,5,0,6.29);ctx.fill();
 ctx.strokeStyle='#111827';ctx.beginPath();ctx.moveTo(cx+p.x*scale,cy+p.z*scale);
 ctx.lineTo(cx+(p.x+Math.sin(cam.yaw)*26)*scale,cy+(p.z+Math.cos(cam.yaw)*26)*scale);ctx.stroke();
 text('TOP SECRET ISLAND',cx,my+ms+18,12,'#fff','center','900');}
function drawResults(){bg();
 text(s.won?'#1  VICTORY ROYALE!':'ELIMINATED',480,170,56,s.won?'#facc15':'#f87171','center','900');
 text(s.won?'You cracked the island, agent. +1000 Coins':'Placement #'+(aliveBots()+1)+' of 50',480,214,22,'#e2e8f0','center');
 drawLobbyChar(480,470,1.15,skinOf(save.skin),save.style);
 text('Elims '+p.elims+' · Tier '+tierOf()+' · Wins '+save.wins,480,512,19,'#fff','center','900');
 if(btn(250,532,210,52,'▶ PLAY AGAIN',{col:'#22c55e',fg:'#052e16',fs:19})){resetMatch();s.screen='match';}
 if(btn(500,532,210,52,'LOBBY / LOCKER',{fs:19})){s.screen='lobby';s.tab='locker';}
}
/* ---------- main loop interface ---------- */
function step(dt){dt=clamp(dt||0.016,0,0.05);s.t+=dt;if(s.msgT>0)s.msgT-=dt;
 if(s.screen==='match'&&p&&p.alive)updateMatch(dt);
 else if(s.screen==='match'&&p&&!p.alive&&s.screen!=='results')endMatch(false);
 if(s.screen==='match')snapshot();}
function draw(){if(!ctx)return;
 if(s.screen==='lobby')drawLobby();
 else if(s.screen==='results')drawResults();
 else drawMatch();
 if(s.screen==='lobby'||s.screen==='results')snapshot();}
hud('Bloxnite: Top Secret — Chapter 2 Season 2. Play, Locker, free Battle Pass.');
try{if(api.presence)api.presence('bloxnite-ch2s2','In lobby');}catch(e){}
return{step:step,draw:draw,state:function(){return{over:false,won:s.won,screen:s.screen,
 alive:p?aliveBots()+1:50,elims:p?p.elims:0,hp:p?p.hp:100,tier:tierOf(),
 debug:{pois:POIS.length,bots:bots.length,hench:hench.length,bosses:bosses.length,
  vaults:vaults.length,helis:helis.length,chests:chests.length,booths:booths.length,webgl:!!gl}}},
 _test:{resetMatch:resetMatch,save:save,shoot:shoot,interact:interact,
  get p(){return p},get bots(){return bots},get bosses(){return bosses},
  setScreen:function(v){s.screen=v},giveWeapon:giveWeapon,hitNPC:hitNPC,endMatch:endMatch}};
}};
