/* Lumiblox 3D game pack emberfall-online v1.0.0 - original code/art (c) Jeffery */
window.__LB_PACK__={id:'emberfall-online',version:'1.0.0',start:function(api){
'use strict';
var CFG={"type":"emberfall","title":"Emberfall Online","sky":["#450a0a","#b45309"],"ground":"#365314","sun":"#f59e0b","wall":"#7f1d1d","props":12,"propColors":["#166534","#854d0e","#78350f"],"hud":"Wood {wood}/3 · Ore {ore}/2 · HP {hp} · Gather by walking close, C crafts sword, hold mouse near slimes to fight.","lose":"The slimes got you. Gather and craft first next time.","spawns":[["tree",-18,-12,3,"#15803d",1],["tree",14,-20,3,"#15803d",1],["tree",-8,4,3,"#15803d",1],["tree",22,10,3,"#15803d",1],["ore",-24,14,3,"#94a3b8",1],["ore",10,22,3,"#94a3b8",1],["ore",26,-8,3,"#94a3b8",1],["slime",-12,-26,50,"#dc2626",1],["slime",18,-28,50,"#dc2626",1],["slime",0,-34,50,"#ea580c",1.2],["slime",28,18,50,"#dc2626",1]]};
var cv=api.canvas,ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
var keys=api.keys,mouse=api.mouse;
var s={t:0,over:false,won:false,msg:'',yaw:0,pitch:.32,hp:100,score:0,cd:0,ammo:30,o2:60,loot:0,wood:0,ore:0,scrap:0,fuel:0,sword:false,repaired:false,progress:0,time:120,goals:[0,0],zone:46,shake:0};
var p={x:0,z:18,y:0,vy:0,a:Math.PI};
var ents=[],props=[],shots=[],parts=[];
function rnd(a,b){return a+Math.random()*(b-a)}
function d2(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function addProp(x,z,w,h,d,c){props.push({x:x,z:z,w:w,h:h,d:d,c:c})}
function addEnt(kind,x,z,hp,c,sc){ents.push({kind:kind,x:x,z:z,hp:hp,maxhp:hp,c:c,sc:sc||1,cd:rnd(.5,1.5),done:false,name:kind==='bot'||kind==='guard'||kind==='ghoul'?'BOT':''})}
// world dressing per theme
for(var i=0;i<26;i++){var a=i/26*Math.PI*2;addProp(Math.cos(a)*52,Math.sin(a)*52,4,rnd(3,9),4,CFG.wall)}
for(var j=0;j<CFG.props;j++)addProp(rnd(-42,42),rnd(-42,42),rnd(2,5),rnd(1.5,6),rnd(2,5),CFG.propColors[j%CFG.propColors.length]);
CFG.spawns.forEach(function(sp){addEnt(sp[0],sp[1],sp[2],sp[3],sp[4],sp[5])});
if(CFG.type==='turbo'){p.x=-26;p.z=0;p.a=0}
if(CFG.type==='deadbound'){p.x=-30;p.z=8}
var ball={x:0,z:0,vx:0,vz:0},botCar={x:26,z:0,vx:0,vz:0,a:Math.PI};
var boss=null;ents.forEach(function(e){if(e.kind==='boss')boss=e});
function hud(){var base=CFG.hud.replace('{hp}',Math.ceil(s.hp)).replace('{score}',s.score).replace('{loot}',s.loot).replace('{wood}',s.wood).replace('{ore}',s.ore).replace('{scrap}',s.scrap).replace('{fuel}',s.fuel).replace('{o2}',Math.ceil(s.o2)).replace('{time}',Math.ceil(s.time)).replace('{g0}',s.goals[0]).replace('{g1}',s.goals[1]).replace('{left}',ents.filter(function(e){return e.hp>0&&(e.kind==='bot')}).length+1).replace('{boss}',boss?Math.max(0,Math.ceil(boss.hp)):0).replace('{prog}',Math.floor(s.progress)).replace('{ammo}',s.ammo);api.hud(s.msg||base)}
function win(c,m){if(s.over)return;s.over=true;s.won=true;s.msg=m;api.win(c,m);hud()}
function lose(m){if(s.over)return;s.over=true;s.msg=m;api.lose(m);hud()}
function shoot(tx,tz,dmg,friendly,sp){var dx=tx-p.x,dz=tz-p.z;if(!friendly){}shots.push({x:friendly?p.x:tx,z:friendly?p.z:tz,vx:0,vz:0,dmg:dmg,friendly:friendly,life:1.2,tx:tx,tz:tz,sp:sp||55});var sh=shots[shots.length-1];var sx=friendly?p.x:tx,sz=friendly?p.z:tz;var ex=friendly?tx:p.x+rnd(-3,3),ez=friendly?tz:p.z+rnd(-3,3);var m=Math.hypot(ex-sx,ez-sz)||1;sh.x=sx;sh.z=sz;sh.vx=(ex-sx)/m*sh.sp;sh.vz=(ez-sz)/m*sh.sp}
function burst(x,z,c){for(var i=0;i<10;i++)parts.push({x:x,z:z,y:rnd(.5,2.5),vx:rnd(-6,6),vz:rnd(-6,6),vy:rnd(2,7),life:.6,c:c})}
var lastMouse={x:mouse.x,y:mouse.y};
function step(dt){
 if(s.over)return;s.t+=dt;s.cd-=dt;
 // mouse look (drag or move)
 var mdx=mouse.x-lastMouse.x;lastMouse={x:mouse.x,y:mouse.y};
 if(mouse.down&&CFG.type!=='turbo')s.yaw+=mdx*0.004;
 if(keys.q)s.yaw-=1.9*dt;if(keys.e)s.yaw+=1.9*dt;
 var f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
 var r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
 var speed=(keys.shift?19:12.5)*(CFG.type==='turbo'?1.7:1);
 var sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
 if(CFG.type==='turbo'){
   // car: W accelerates along facing, A/D steer
   if(keys.a||keys.arrowleft)p.a-=2.2*dt;if(keys.d||keys.arrowright)p.a+=2.2*dt;
   var acc=f*(keys.shift?46:30);p.vx=(p.vx||0)+Math.cos(p.a)*acc*dt;p.vz=(p.vz||0)+Math.sin(p.a)*acc*dt;
   p.vx*=.985;p.vz*=.985;p.x+=p.vx*dt;p.z+=p.vz*dt;
   s.yaw=-p.a+Math.PI/2; // camera behind car (approx)
   // bot car chases ball
   var ba=Math.atan2(ball.z-botCar.z,ball.x-botCar.x);botCar.a=ba;botCar.vx+=Math.cos(ba)*26*dt;botCar.vz+=Math.sin(ba)*26*dt;botCar.vx*=.985;botCar.vz*=.985;botCar.x+=botCar.vx*dt;botCar.z+=botCar.vz*dt;
   [[p,1],[botCar,0]].forEach(function(pair){var c=pair[0];c.x=Math.max(-44,Math.min(44,c.x));c.z=Math.max(-30,Math.min(30,c.z));
     if(Math.hypot(c.x-ball.x,c.z-ball.z)<3.4){var ang=Math.atan2(ball.z-c.z,ball.x-c.x);ball.vx=Math.cos(ang)*34+(c.vx||0)*.4;ball.vz=Math.sin(ang)*34+(c.vz||0)*.4;burst(ball.x,ball.z,'#ffffff')}});
   ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.vx*=.99;ball.vz*=.99;
   if(ball.z<-30||ball.z>30){ball.vz*=-1;ball.z=Math.max(-30,Math.min(30,ball.z))}
   if(ball.x>45&&Math.abs(ball.z)<8){s.goals[0]++;burst(ball.x,ball.z,'#22c55e');resetKick()}
   else if(ball.x<-45&&Math.abs(ball.z)<8){s.goals[1]++;resetKick()}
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
   if(CFG.type!=='breakout'||s.ammo>0){shoot(aimX,aimZ,CFG.type==='deadbound'?26:22,true);s.cd=.24;if(CFG.type==='breakout')s.ammo--;s.shake=.08}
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
     var sp=e.kind==='boss'?4.5:e.kind==='slime'?5:7;
     if(d>(e.kind==='boss'?9:13)){e.x+=(p.x-e.x)/d*sp*dt;e.z+=(p.z-e.z)/d*sp*dt}
     if((e.kind==='bot'||e.kind==='guard'||e.kind==='boss')&&d<34&&e.cd<=0){shoot(e.x,e.z,e.kind==='boss'?12:7,false,38);e.cd=rnd(.9,1.7)}
     if((e.kind==='ghoul'||e.kind==='slime')&&d<3.2&&e.cd<=0){s.hp-=e.kind==='ghoul'?9:6;e.cd=.9;s.shake=.15}
     if(CFG.type==='emberfall'&&mouse.down&&d<7)e.hp-=(s.sword?60:14)*dt;
   }
   if(e.kind==='tree'&&d<4){e.hp-=dt*1.4;if(e.hp<=0){e.done=true;s.wood++;burst(e.x,e.z,'#65a30d')}}
   if(e.kind==='ore'&&d<4){e.hp-=dt*1.4;if(e.hp<=0){e.done=true;s.ore++;burst(e.x,e.z,'#94a3b8')}}
   if(e.kind==='crate'&&d<3.6){e.done=true;s.loot++;s.ammo+=6;burst(e.x,e.z,'#f59e0b')}
   if(e.kind==='o2'&&d<3.6){e.done=true;s.o2=Math.min(90,s.o2+26);burst(e.x,e.z,'#38bdf8')}
   if(e.kind==='scrap'&&d<3.6){e.done=true;s.scrap++;burst(e.x,e.z,'#e2e8f0')}
   if(e.kind==='fuel'&&d<3.6){e.done=true;s.fuel++;burst(e.x,e.z,'#f97316')}
   if(e.kind==='loot'&&d<3.6){e.done=true;s.hp=Math.min(100,s.hp+30);s.score++;burst(e.x,e.z,'#22c55e')}
 });
 if(CFG.type==='emberfall'&&keys.c&&s.wood>=3&&s.ore>=2&&!s.sword){s.sword=true;burst(p.x,p.z,'#fde68a')}
 // shots
 shots=shots.filter(function(sh){sh.x+=sh.vx*dt;sh.z+=sh.vz*dt;sh.life-=dt;if(sh.life<=0)return false;
   if(sh.friendly){for(var i=0;i<ents.length;i++){var e=ents[i];if(e.hp>0&&!e.done&&Math.hypot(sh.x-e.x,sh.z-e.z)<2.2*e.sc){e.hp-=sh.dmg;burst(e.x,e.z,'#fbbf24');if(e.hp<=0)s.score++;return false}}}
   else if(Math.hypot(sh.x-p.x,sh.z-p.z)<2){s.hp-=sh.dmg;s.shake=.15;return false}
   return true});
 parts=parts.filter(function(pt){pt.x+=pt.vx*dt;pt.z+=pt.vz*dt;pt.y+=pt.vy*dt;pt.vy-=18*dt;pt.life-=dt;return pt.life>0});
 // win/lose per type
 var alive=function(k){return ents.some(function(e){return e.kind===k&&e.hp>0&&!e.done})};
 if(CFG.type==='bloxnite'||CFG.type==='summit'){s.zone=Math.max(14,46-s.t*.55);if(Math.hypot(p.x,p.z)>s.zone)s.hp-=7*dt;ents.forEach(function(e){if(e.kind==='bot'&&Math.hypot(e.x,e.z)>s.zone)e.hp-=5*dt});if(!alive('bot'))win(50,'Victory Royale! Last one standing.')}
 if(CFG.type==='emberfall'&&!alive('slime'))win(40,'Emberfall is safe. You win!');
 if(CFG.type==='breakout'&&s.loot>=4&&p.x>38&&p.z<-38)win(45,'Extracted with the loot. You win!');
 if(CFG.type==='astra'&&boss&&boss.hp<=0)win(50,'Boss defeated. Astra Frontier is free!');
 if(CFG.type==='driftbreath'){s.o2-=dt;if(s.scrap>=4&&p.x>36&&p.z<-36&&!s.repaired){s.repaired=true;burst(p.x,p.z,'#22c55e')}else if(s.repaired&&p.x>36&&p.z<-36)win(45,'Pod repaired and boarded. You escape!');if(s.o2<=0)lose('Out of oxygen. Scavenge O2 tanks next run.')}
 if(CFG.type==='deadbound'){if(s.fuel>=4)s.progress=Math.min(100,s.progress+dt*4.5);if(s.progress>=100)win(50,'End of the line reached. You win!')}
 if(s.hp<=0&&CFG.type!=='turbo')lose(CFG.lose);
 hud();
}
function resetKick(){ball={x:0,z:0,vx:0,vz:0};p.x=-26;p.z=0;p.vx=0;p.vz=0;botCar.x=26;botCar.z=0;botCar.vx=0;botCar.vz=0}
// ---- 3D renderer: perspective-projected shaded boxes, depth sorted ----
function shade(hex,f){var n=parseInt(hex.slice(1),16),r=Math.min(255,((n>>16)&255)*f),g=Math.min(255,((n>>8)&255)*f),b=Math.min(255,(n&255)*f);return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
function draw(){
 var grd=ctx.createLinearGradient(0,0,0,H);grd.addColorStop(0,CFG.sky[0]);grd.addColorStop(.55,CFG.sky[1]);grd.addColorStop(.56,CFG.ground);grd.addColorStop(1,shade(CFG.ground,.55));
 ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
 // stars/moon/sun
 ctx.fillStyle='rgba(255,255,255,.85)';for(var i=0;i<40;i++){ctx.fillRect((i*173)%W,(i*97)%180,2,2)}
 ctx.beginPath();ctx.arc(W-130,80,34,0,7);ctx.fillStyle=CFG.sun;ctx.fill();
 var camDist=CFG.type==='turbo'?20:16,camH=8.5;
 var cx=p.x+Math.sin(s.yaw)*camDist,cz=p.z+Math.cos(s.yaw)*camDist;
 if(CFG.type==='turbo'){cx=p.x-Math.cos(p.a)*20;cz=p.z-Math.sin(p.a)*20}
 var cy=camH+p.y*.5;
 var fyaw=CFG.type==='turbo'?Math.atan2(-(p.z-cz),-(p.x-cx)):s.yaw;
 // view basis: forward = -(sin yaw, cos yaw) in xz for normal; turbo from car dir
 var fx,fz;
 if(CFG.type==='turbo'){fx=Math.cos(p.a);fz=Math.sin(p.a)}else{fx=-Math.sin(s.yaw);fz=-Math.cos(s.yaw)}
 var rx=-fz,rz=fx;
 var shakeX=s.shake>0?rnd(-4,4):0;s.shake=Math.max(0,s.shake-.016);
 function proj(x,y,z){var dx=x-cx,dy=y-cy,dz=z-cz;var vx=dx*rx+dz*rz,vz=dx*fx+dz*fz;if(vz<1.2)return null;var sc=620/vz;return{x:W/2+vx*sc+shakeX,y:H*.52-dy*sc,sc:sc,z:vz}}
 var faces=[];
 function box(x,y,z,w,h,d,c,label){
   var cs=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(function(v){return proj(x+v[0]*w/2,y+v[1]*h,z+v[2]*d/2)});
   if(cs.some(function(v){return !v}))return;
   var quads=[[[4,5,6,7],1.15],[[0,1,5,4],.72],[[1,2,6,5],.88],[[2,3,7,6],.6],[[3,0,4,7],.8]];
   quads.forEach(function(q){var pts=q[0].map(function(k){return cs[k]});var zavg=pts.reduce(function(a,v){return a+v.z},0)/4;faces.push({pts:pts,c:shade(c,q[1]),z:zavg})});
   if(label){var top=proj(x,y+h+1.1,z);if(top)faces.push({label:label,x:top.x,y:top.y,z:top.z,sc:top.sc})}
 }
 // ground grid
 ctx.strokeStyle='rgba(255,255,255,.13)';ctx.lineWidth=1;
 for(var g=-50;g<=50;g+=10){var a1=proj(g,0,-50),a2=proj(g,0,50),b1=proj(-50,0,g),b2=proj(50,0,g);
   if(a1&&a2){ctx.beginPath();ctx.moveTo(a1.x,a1.y);ctx.lineTo(a2.x,a2.y);ctx.stroke()}
   if(b1&&b2){ctx.beginPath();ctx.moveTo(b1.x,b1.y);ctx.lineTo(b2.x,b2.y);ctx.stroke()}}
 if(CFG.type==='turbo'){box(-47,0,0,2,7,18,'#2563eb');box(47,0,0,2,7,18,'#dc2626');box(0,0,0,.6,.15,60,'#ffffff')}
 if(CFG.type==='breakout')box(42,0,-42,12,.4,12,'#22c55e','EXTRACT');
 if(CFG.type==='driftbreath'){box(42,0,-42,7,6,7,'#dc2626','POD');box(42,6,-42,4,3,4,'#e2e8f0')}
 if(CFG.type==='deadbound'){box(-38,0,0,26,5,7,'#292524','TRAIN');box(-44,5,0,7,4,6,'#44403c');for(var tr=-50;tr<50;tr+=6)box(tr,0,0,3,.3,5,'#78716c')}
 props.forEach(function(pr){box(pr.x,0,pr.z,pr.w,pr.h,pr.d,pr.c)});
 ents.forEach(function(e){if(e.hp<=0||e.done)return;
   if(e.kind==='tree'){box(e.x,0,e.z,1.2,3,1.2,'#92400e');box(e.x,3,e.z,3.4,3.4,3.4,'#15803d')}
   else if(e.kind==='crate'||e.kind==='fuel'||e.kind==='scrap'||e.kind==='o2'||e.kind==='loot'||e.kind==='ore')box(e.x,0,e.z,2.2,2.2,2.2,e.c,e.kind.toUpperCase());
   else{ // character: legs, torso, head
     box(e.x,0,e.z,1.5*e.sc,1.6*e.sc,1*e.sc,shade(e.c,.6).indexOf('rgb')===0?e.c:e.c);
     box(e.x,1.6*e.sc,e.z,1.9*e.sc,1.9*e.sc,1.1*e.sc,e.c);
     box(e.x,3.5*e.sc,e.z,1.3*e.sc,1.3*e.sc,1.3*e.sc,'#fbbf24',e.name||e.kind.toUpperCase());
   }});
 if(CFG.type==='turbo'){
   box(ball.x,0,ball.z,2.4,2.4,2.4,'#ffffff');
   box(botCar.x,0,botCar.z,4.6,1.6,2.6,'#2563eb','BOT');
   box(p.x,0,p.z,4.6,1.6,2.6,'#dc2626');box(p.x,1.6,p.z,2.4,1.2,2.2,'#93c5fd');
 }else{
   box(p.x,p.y,p.z,1.5,1.6,1,'#1d4ed8');box(p.x,p.y+1.6,p.z,1.9,1.9,1.1,'#0b7fd4');box(p.x,p.y+3.5,p.z,1.3,1.3,1.3,'#fbbf24','YOU');
 }
 shots.forEach(function(sh){var pr=proj(sh.x,2.6,sh.z);if(pr)faces.push({dot:pr,c:sh.friendly?'#fde68a':'#f87171',z:pr.z})});
 parts.forEach(function(pt){var pr=proj(pt.x,pt.y,pt.z);if(pr)faces.push({dot:pr,c:pt.c,z:pr.z})});
 faces.sort(function(a,b){return b.z-a.z});
 faces.forEach(function(f){
   if(f.label){ctx.font='bold '+Math.max(10,Math.min(22,f.sc*.55))+'px Arial';ctx.textAlign='center';ctx.fillStyle='rgba(0,0,0,.55)';var w=ctx.measureText(f.label).width+10;ctx.fillRect(f.x-w/2,f.y-16,w,20);ctx.fillStyle='#fff';ctx.fillText(f.label,f.x,f.y);return}
   if(f.dot){ctx.beginPath();ctx.arc(f.dot.x,f.dot.y,Math.max(2,f.dot.sc*.12),0,7);ctx.fillStyle=f.c;ctx.fill();return}
   ctx.beginPath();f.pts.forEach(function(pt,i){i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y)});ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.strokeStyle='rgba(0,0,0,.22)';ctx.stroke();
 });
 // zone ring / vignette / crosshair / hp bar
 if((CFG.type==='bloxnite'||CFG.type==='summit')){ctx.strokeStyle='rgba(168,85,247,.8)';ctx.lineWidth=3;ctx.beginPath();for(var zi=0;zi<=40;zi++){var za=zi/40*Math.PI*2,zp=proj(Math.cos(za)*s.zone,1,Math.sin(za)*s.zone);if(zp){zi?ctx.lineTo(zp.x,zp.y):ctx.moveTo(zp.x,zp.y)}}ctx.stroke()}
 ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2-14,H/2);ctx.lineTo(W/2-4,H/2);ctx.moveTo(W/2+4,H/2);ctx.lineTo(W/2+14,H/2);ctx.moveTo(W/2,H/2-14);ctx.lineTo(W/2,H/2-4);ctx.moveTo(W/2,H/2+4);ctx.lineTo(W/2,H/2+14);ctx.stroke();
 if(CFG.type!=='turbo'){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(24,H-42,260,20);ctx.fillStyle=s.hp>30?'#22c55e':'#ef4444';ctx.fillRect(26,H-40,256*Math.max(0,s.hp)/100,16);ctx.fillStyle='#fff';ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.fillText('HP '+Math.ceil(s.hp),32,H-27)}
 ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(24,20,430,34);ctx.fillStyle='#fff';ctx.font='bold 17px Arial';ctx.textAlign='left';ctx.fillText(CFG.title+'  ·  3D',38,43);
 if(s.over){ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillRect(0,0,W,H);ctx.fillStyle=s.won?'#4ade80':'#f87171';ctx.font='900 54px Arial';ctx.textAlign='center';ctx.fillText(s.won?'YOU WIN!':'GAME OVER',W/2,H/2-16);ctx.fillStyle='#fff';ctx.font='22px Arial';ctx.fillText(s.msg,W/2,H/2+28);ctx.font='17px Arial';ctx.fillText('Tap Restart to play again, or Leave.',W/2,H/2+62)}
}
hud();
return{step:step,draw:draw,state:function(){return s},player:function(){return p},ents:function(){return ents}};
}};

/* level data */
window.__LB_PACK__.level={"id":"emberfall-online","version":"1.0.0","seed":1628,"decor":[{"x":-45,"z":-45,"h":1},{"x":-8,"z":8,"h":2},{"x":29,"z":-29,"h":3},{"x":-24,"z":24,"h":4},{"x":13,"z":-13,"h":5},{"x":-40,"z":40,"h":1},{"x":-3,"z":3,"h":2},{"x":34,"z":-34,"h":3},{"x":-19,"z":19,"h":4},{"x":18,"z":-18,"h":5},{"x":-35,"z":35,"h":1},{"x":2,"z":-2,"h":2},{"x":39,"z":-39,"h":3},{"x":-14,"z":14,"h":4},{"x":23,"z":-23,"h":5},{"x":-30,"z":30,"h":1},{"x":7,"z":-7,"h":2},{"x":44,"z":-44,"h":3},{"x":-9,"z":9,"h":4},{"x":28,"z":-28,"h":5},{"x":-25,"z":25,"h":1},{"x":12,"z":-12,"h":2},{"x":-41,"z":41,"h":3},{"x":-4,"z":4,"h":4},{"x":33,"z":-33,"h":5},{"x":-20,"z":20,"h":1},{"x":17,"z":-17,"h":2},{"x":-36,"z":36,"h":3},{"x":1,"z":-1,"h":4},{"x":38,"z":-38,"h":5},{"x":-15,"z":15,"h":1},{"x":22,"z":-22,"h":2},{"x":-31,"z":31,"h":3},{"x":6,"z":-6,"h":4},{"x":43,"z":-43,"h":5},{"x":-10,"z":10,"h":1},{"x":27,"z":-27,"h":2},{"x":-26,"z":26,"h":3},{"x":11,"z":-11,"h":4},{"x":-42,"z":42,"h":5},{"x":-5,"z":5,"h":1},{"x":32,"z":-32,"h":2},{"x":-21,"z":21,"h":3},{"x":16,"z":-16,"h":4},{"x":-37,"z":37,"h":5},{"x":0,"z":0,"h":1},{"x":37,"z":-37,"h":2},{"x":-16,"z":16,"h":3},{"x":21,"z":-21,"h":4},{"x":-32,"z":32,"h":5},{"x":5,"z":-5,"h":1},{"x":42,"z":-42,"h":2},{"x":-11,"z":11,"h":3},{"x":26,"z":-26,"h":4},{"x":-27,"z":27,"h":5},{"x":10,"z":-10,"h":1},{"x":-43,"z":43,"h":2},{"x":-6,"z":6,"h":3},{"x":31,"z":-31,"h":4},{"x":-22,"z":22,"h":5}]};
