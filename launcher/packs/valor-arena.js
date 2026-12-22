/* Lumiblox 3D game pack valor-arena v1.0.5 - original code/art (c) Jeffery.
   Graphics: PBR-ish sun/hemisphere lighting, soft shadows, sky/clouds,
   fog/haze, gloss/reflections, ACES-ish post; quality via api.graphics
   or localStorage 'lumibloxGraphics56' (default high). Visual only.
   Valor Arena: original tactical 5v5 shooter. Two spike sites (A/B),
   buy phase economy, agents with Q/E abilities + X ultimate, spike
   plant/defuse, rounds first to 5, labelled BOT teammates and enemies.
   No third-party assets, names or code. */
window.__LB_PACK__={id:'valor-arena',version:'1.0.5',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
var prev={};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
function wrapA(a){while(a>Math.PI)a-=6.2832;while(a<-Math.PI)a+=6.2832;return a}
var seed=987654321;
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function rand(a,b){return a+rnd()*(b-a)}

/* ---------- map: sites A/B, walls, crates ---------- */
var SITES={
 A:{x:-21,z:-20,x0:-30,x1:-12,z0:-29,z1:-11,c:'#14b8a6'},
 B:{x:21,z:-20,x0:12,x1:30,z0:-29,z1:-11,c:'#f59e0b'}};
function inSite(x,z){for(var k in SITES){var s=SITES[k];
  if(x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)return k;}return null;}
var WALLS=[];
function wall(x,z,w,d,h,c){WALLS.push({x:x,z:z,w:w,d:d,h:h||3,c:c||'#64748b'});}
wall(-9,16,12,1.8,3,'#7c6f5a');wall(9,16,12,1.8,3,'#7c6f5a');
wall(-9,-4,1.8,14,3,'#5b6b7f');wall(9,-4,1.8,14,3,'#5b6b7f');
wall(-21,-10,12,1.8,3,'#2f766e');wall(21,-10,12,1.8,3,'#8a6220');
wall(0,-18,14,1.8,3,'#5b6b7f');
wall(-14,-24,1.8,10,3,'#2f766e');wall(14,-24,1.8,10,3,'#8a6220');
wall(0,4,4,4,3.6,'#475569');
wall(-28,4,1.8,12,3,'#5b6b7f');wall(28,4,1.8,12,3,'#5b6b7f');
wall(-4,24,1.8,8,3,'#7c6f5a');wall(4,24,1.8,8,3,'#7c6f5a');
wall(0,-27,6,1.8,3,'#475569');
var CRATES=[];
function crate(x,z,s){CRATES.push({x:x,z:z,w:s||2.2,d:s||2.2,h:1.3,c:'#b07a3f'});}
crate(-21,-20);crate(-25,-16);crate(-17,-25);crate(-24,-26,1.8);
crate(21,-20);crate(25,-16);crate(17,-25);crate(24,-26,1.8);
crate(0,10);crate(-21,8);crate(21,8);crate(-5,-13);crate(5,-13);
crate(-14,6,1.8);crate(14,6,1.8);crate(0,-8,1.8);crate(-21,-2,1.8);crate(21,-2,1.8);
var twalls=[],zones=[],tracers=[],fx=[],feed=[];
function solids(){return WALLS.concat(CRATES,twalls);}
function pointInBox(x,z,b,pad){pad=pad||0;
  return Math.abs(x-b.x)<=b.w/2+pad&&Math.abs(z-b.z)<=b.d/2+pad;}
function segHitsBox(x1,z1,x2,z2,b,pad){
  pad=pad||0;var dx=x2-x1,dz=z2-z1,t0=0,t1=1;
  var lo=[b.x-b.w/2-pad,b.z-b.d/2-pad],hi=[b.x+b.w/2+pad,b.z+b.d/2+pad];
  var p=[x1,z1],d=[dx,dz];
  for(var i=0;i<2;i++){
    if(Math.abs(d[i])<1e-9){if(p[i]<lo[i]||p[i]>hi[i])return false;}
    else{var ta=(lo[i]-p[i])/d[i],tb=(hi[i]-p[i])/d[i];
      if(ta>tb){var tt=ta;ta=tb;tb=tt;}
      t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return false;}
  }
  return true;
}
function segPointDist(x1,z1,x2,z2,px,pz){
  var dx=x2-x1,dz=z2-z1,l2=dx*dx+dz*dz||1;
  var t=clamp(((px-x1)*dx+(pz-z1)*dz)/l2,0,1);
  return dist(px,pz,x1+dx*t,z1+dz*t);
}
function los(x1,z1,x2,z2){
  var i,b;
  for(i=0;i<WALLS.length;i++){b=WALLS[i];
    if(b.h>1.4&&segHitsBox(x1,z1,x2,z2,b,0))return false;}
  for(i=0;i<twalls.length;i++)if(segHitsBox(x1,z1,x2,z2,twalls[i],0))return false;
  for(i=0;i<zones.length;i++){var zn=zones[i];
    if(zn.kind==='smoke'&&segPointDist(x1,z1,x2,z2,zn.x,zn.z)<zn.r)return false;}
  return true;
}
function collideMove(p,dx,dz){
  var sol=solids(),i;
  function blocked(x,z){
    if(x<-32.4||x>32.4||z<-32.4||z>32.4)return true;
    for(i=0;i<sol.length;i++)if(pointInBox(x,z,sol[i],0.5))return true;
    return false;
  }
  if(!blocked(p.x+dx,p.z))p.x+=dx;
  if(!blocked(p.x,p.z+dz))p.z+=dz;
}
/* waypoint grid + BFS so BOTs route around walls */
var NODES=[];
(function(){
  var sol=solids();
  for(var gx=-28;gx<=28;gx+=7)for(var gz=-28;gz<=28;gz+=7){
    var bad=false;
    for(var i=0;i<sol.length;i++)if(pointInBox(gx,gz,sol[i],0.9))bad=true;
    if(!bad)NODES.push({x:gx,z:gz,edges:[]});
  }
  for(var a=0;a<NODES.length;a++)for(var b=0;b<NODES.length;b++){
    if(a===b)continue;var A=NODES[a],B=NODES[b];
    if(Math.abs(A.x-B.x)<=7.1&&Math.abs(A.z-B.z)<=7.1){
      var clear=true;
      for(var j=0;j<sol.length;j++)
        if(segHitsBox(A.x,A.z,B.x,B.z,sol[j],0.75)){clear=false;break;}
      if(clear)A.edges.push(b);
    }
  }
})();
function findPath(x1,z1,x2,z2){
  function nearest(x,z){var bi=0,bd=1e9;
    for(var i=0;i<NODES.length;i++){var d=dist(x,z,NODES[i].x,NODES[i].z);
      if(d<bd){bd=d;bi=i;}}return bi;}
  var start=nearest(x1,z1),goal=nearest(x2,z2);
  var came={},seen={},queue=[start];seen[start]=1;
  while(queue.length){
    var cur=queue.shift();
    if(cur===goal)break;
    var ed=NODES[cur].edges;
    for(var i=0;i<ed.length;i++)if(!seen[ed[i]]){
      seen[ed[i]]=1;came[ed[i]]=cur;queue.push(ed[i]);}
  }
  if(!seen[goal])return[{x:x2,z:z2}];
  var path=[],c=goal;
  while(c!==undefined){path.unshift({x:NODES[c].x,z:NODES[c].z});c=came[c];}
  path.push({x:x2,z:z2});
  return path;
}

/* ---------- agents, weapons, fighters ---------- */
var AGENTS=[
 {name:'Vex',c:'#a78bfa',q:'Dash',e:'Smoke Orb',x:'Overdrive',
  qd:'dash forward',ed:'smoke that blocks sight',xd:'speed + fire rate'},
 {name:'Nova',c:'#f472b6',q:'Flash',e:'Mend',x:'Starfall',
  qd:'blind enemies looking at you',ed:'heal yourself + ally',xd:'blast at your aim'},
 {name:'Brick',c:'#f59e0b',q:'Barrier',e:'Armor Plate',x:'Quake',
  qd:'raise a wall',ed:'+50 shield',xd:'stun + damage nearby foes'},
 {name:'Echo',c:'#38bdf8',q:'Sonar',e:'Slow Trap',x:'Hunter Pulse',
  qd:'reveal enemies on minimap',ed:'slow zone',xd:'reveal + slow all foes'}];
var WEAPONS={
 sidearm:{name:'Sidearm',dmg:26,rate:0.32,mag:12,reserve:60,price:0},
 smg:{name:'Buzz SMG',dmg:22,rate:0.11,mag:30,reserve:90,price:1600},
 rifle:{name:'Longshot Rifle',dmg:40,rate:0.15,mag:25,reserve:75,price:2900}};
var s={t:0,phase:'agent',phaseT:4,round:1,scoreUs:0,scoreThem:0,
  over:false,won:false,awarded:false,msg:'',msgT:0,buyOpen:true,
  attacking:'us',site:'A',timer:70,hitT:0,dmgT:0,shake:0,plants:0,defuses:0};
var spike={carrier:null,x:0,z:29,planted:false,site:null,timer:0,
  plantProg:0,defuseProg:0,planter:null};
function makeFighter(team,i){
  return {team:team,i:i,player:team==='us'&&i===0,
    name:team==='us'?(i===0?'YOU':['BOT Rook','BOT Sable','BOT Juno','BOT Kite'][i-1])
                    :['BOT Onyx','BOT Mira','BOT Flint','BOT Sorrel','BOT Hale'][i],
    agentIdx:(i+(team==='them'?1:0))%4,
    x:0,z:0,yaw:Math.PI,face:Math.PI,hp:100,shield:0,armorTier:0,alive:true,
    weapon:'sidearm',mag:12,reserve:60,credits:800,q:1,e:1,ult:0,
    kills:0,deaths:0,cool:0,reloadT:0,blindT:0,slowT:0,stunT:0,revealT:0,
    overT:0,dashT:0,dashDx:0,dashDz:0,walk:0,react:0,seenId:-1,
    path:[],pathI:0,repath:0,goalX:0,goalZ:0,holdX:0,holdZ:0,role:'site',
    strafeDir:1,strafeT:0,channel:0,abilityCd:rand(4,9),diedLast:false,
    skill:team==='them'?rand(0.30,0.40):rand(0.28,0.38)};
}
var fighters=[],player=null;
for(var fi=0;fi<5;fi++)fighters.push(makeFighter('us',fi));
for(var fj=0;fj<5;fj++)fighters.push(makeFighter('them',fj));
player=fighters[0];
function teamOf(t){return fighters.filter(function(p){return p.team===t});}
function aliveOf(t){return teamOf(t).filter(function(p){return p.alive}).length;}
function foesOf(p){return fighters.filter(function(q){return q.team!==p.team&&q.alive});}
function say(m){s.msg=m;s.msgT=3.4;hud(m);}
function addFeed(txt,c){feed.unshift({txt:txt,c:c||'#e2e8f0',t:5});
  if(feed.length>5)feed.pop();}

/* ---------- rounds & economy ---------- */
function startRound(){
  s.attacking=s.round<=4?'us':'them';
  s.site=rnd()<0.5?'A':'B';
  s.phase='buy';s.phaseT=6;s.buyOpen=true;s.timer=70;
  zones=[];twalls=[];tracers=[];fx=[];
  spike.planted=false;spike.site=null;spike.plantProg=0;spike.defuseProg=0;
  spike.carrier=null;spike.planter=null;
  fighters.forEach(function(p){
    var atk=p.team===s.attacking;
    var idx=p.i;
    p.x=(idx-2)*2.6;p.z=atk?29:-29;
    p.yaw=p.face=atk?Math.PI:0;
    p.hp=100;p.alive=true;p.blindT=p.slowT=p.stunT=p.revealT=p.overT=p.dashT=0;
    p.cool=0;p.reloadT=0;p.channel=0;p.path=[];p.repath=0;p.seenId=-1;
    if(p.diedLast){p.weapon='sidearm';p.armorTier=0;p.diedLast=false;}
    p.shield=p.armorTier*25;
    var wp=WEAPONS[p.weapon];p.mag=wp.mag;p.reserve=wp.reserve;
    if(p.q<1)p.q=1;if(p.e<1)p.e=1;
    /* BOTs buy for themselves */
    if(!p.player){
      if(p.weapon!=='rifle'&&p.credits>=2900&&rnd()<0.85){
        p.credits-=2900;p.weapon='rifle';p.mag=25;p.reserve=75;}
      else if(p.weapon==='sidearm'&&p.credits>=1600&&rnd()<0.7){
        p.credits-=1600;p.weapon='smg';p.mag=30;p.reserve=90;}
      if(p.armorTier<2&&p.credits>=1000&&rnd()<0.8){
        p.credits-=1000;p.armorTier=2;p.shield=50;}
      else if(p.armorTier<1&&p.credits>=400){p.credits-=400;p.armorTier=1;p.shield=25;}
    }
    /* roles + hold points */
    var A=SITES.A,B=SITES.B;
    if(atk){
      p.role=idx===4?'mid':'site';
      var st=SITES[s.site],side=s.site==='A'?-1:1;
      p.holdX=st.x+(idx-2)*3.2;p.holdZ=st.z+((idx%2)?3.5:-2.5);
      if(p.role==='mid'){p.holdX=side*3;p.holdZ=-12;}
    }else{
      if(idx<2){p.role='A';p.holdX=A.x+(idx?4:-3.5);p.holdZ=A.z+(idx?2.5:-4);}
      else if(idx<4){p.role='B';p.holdX=B.x+(idx===3?3.5:-4);p.holdZ=B.z+(idx===3?-4:2.5);}
      else{p.role='mid';p.holdX=4;p.holdZ=-13;}
    }
  });
  /* spike carrier: you when attacking, an enemy BOT when defending */
  spike.carrier=s.attacking==='us'?player:teamOf('them')[Math.floor(rnd()*5)];
  spike.x=spike.carrier.x;spike.z=spike.carrier.z;
  say('Round '+s.round+' — '+(s.attacking==='us'?
    'ATTACK: plant the spike at A or B':'DEFEND: stop the plant, defuse with F')+
    ' · first to 5');
}
function endRound(winner,reason){
  if(s.phase==='roundEnd'||s.over)return;
  if(winner==='us')s.scoreUs++;else s.scoreThem++;
  fighters.forEach(function(p){
    p.credits=Math.min(9000,p.credits+(p.team===winner?3000:1900));
  });
  s.phase='roundEnd';s.phaseT=3.5;
  say((winner==='us'?'ROUND WON':'ROUND LOST')+' — '+reason+
      ' · '+s.scoreUs+'-'+s.scoreThem);
  addFeed((winner==='us'?'Your team':'Enemy team')+' won the round: '+reason,
          winner==='us'?'#4ade80':'#f87171');
}
function endMatch(){
  if(s.over)return;
  s.over=true;s.won=s.scoreUs>s.scoreThem;
  say(s.won?'🏆 VALOR ARENA CHAMPIONS '+s.scoreUs+'-'+s.scoreThem+'!':
             'Match lost '+s.scoreUs+'-'+s.scoreThem+'.');
  if(!s.awarded){s.awarded=true;
    try{if(s.won&&api.win)api.win(600,'Valor Arena match win! +600 Coins');
        else if(!s.won&&api.lose)api.lose('Valor Arena lost '+s.scoreUs+'-'+s.scoreThem);}
    catch(e){}}
}
function buyItem(n){
  var p=player;
  function spend(c){if(p.credits<c){say('Not enough credits ('+p.credits+' ¤)');return false;}
    p.credits-=c;return true;}
  if(n===1&&p.weapon!=='smg'&&spend(1600)){p.weapon='smg';p.mag=30;p.reserve=90;say('Bought Buzz SMG');}
  else if(n===2&&p.weapon!=='rifle'&&spend(2900)){p.weapon='rifle';p.mag=25;p.reserve=75;say('Bought Longshot Rifle');}
  else if(n===3&&p.armorTier<1&&spend(400)){p.armorTier=1;p.shield=25;say('Bought light armor (+25 shield)');}
  else if(n===4&&p.armorTier<2&&spend(1000)){p.armorTier=2;p.shield=50;say('Bought heavy armor (+50 shield)');}
  else if(n===5&&p.q<2&&spend(200)){p.q++;say('Bought Q charge: '+AGENTS[p.agentIdx].q);}
  else if(n===6&&p.e<2&&spend(300)){p.e++;say('Bought E charge: '+AGENTS[p.agentIdx].e);}
}

/* ---------- combat ---------- */
function aimPoint(p,maxD){
  var fx=Math.sin(p.face),fz=Math.cos(p.face),d=0.5;
  while(d<maxD){
    var x=p.x+fx*d,z=p.z+fz*d,sol=solids();
    for(var i=0;i<sol.length;i++)if(pointInBox(x,z,sol[i],0))return{x:x,z:z,d:d};
    d+=0.5;
  }
  return{x:p.x+fx*maxD,z:p.z+fz*maxD,d:maxD};
}
function damage(q,amt,attacker,head){
  if(!q.alive||s.phase!=='live')return;
  var absorbed=Math.min(q.shield,amt);
  q.shield-=absorbed;q.hp-=(amt-absorbed);
  q.channel=0;
  if(spike.carrier===q)spike.plantProg=0;
  if(q.player){s.dmgT=0.5;s.shake=0.3;}
  if(attacker&&attacker.player)s.hitT=0.18;
  fx.push({x:q.x,y:1.3,z:q.z,t:0.25,c:head?'#facc15':'#ef4444',r:head?0.34:0.24});
  if(q.hp<=0){
    q.hp=0;q.alive=false;q.deaths++;q.diedLast=true;
    q.ult=Math.min(6,q.ult+1);
    if(spike.carrier===q){spike.carrier=null;spike.x=q.x;spike.z=q.z;
      addFeed('Spike dropped!', '#facc15');}
    if(attacker){
      attacker.kills++;attacker.ult=Math.min(6,attacker.ult+1);
      attacker.credits=Math.min(9000,attacker.credits+200);
      addFeed(attacker.name+' ▸ '+q.name+(head?' (headshot)':''),
              attacker.team==='us'?'#93c5fd':'#fca5a5');
      if(attacker.player)say('Eliminated '+q.name+'  +200 ¤'+
        (attacker.ult>=6?'  ·  X ULT READY!':''));
    }
    if(q.player)say('You are down — spectating a teammate.');
  }
}
function shoot(p,targetQ){
  var wp=WEAPONS[p.weapon];
  if(p.cool>0||p.reloadT>0||!p.alive)return;
  if(p.mag<=0){startReload(p);return;}
  p.mag--;p.cool=wp.rate/(p.overT>0?1.5:1);
  var tx,tz;
  if(p.player){
    /* crosshair hitscan: foe nearest the aim line, walls block */
    var best=null,bestAng=1e9;
    foesOf(p).forEach(function(q){
      var d=dist(p.x,p.z,q.x,q.z);if(d>45)return;
      var ang=Math.abs(wrapA(Math.atan2(q.x-p.x,q.z-p.z)-p.yaw));
      var tol=Math.atan2(0.62,d)+(keys.shift?0.004:0.012);
      if(ang<tol&&ang<bestAng&&los(p.x,p.z,q.x,q.z)){best=q;bestAng=ang;}
    });
    if(best){
      var d2=dist(p.x,p.z,best.x,best.z);
      var head=rnd()<0.18;
      tx=best.x;tz=best.z;
      damage(best,wp.dmg*(head?2.2:1)*(d2>26?0.8:1),p,head);
    }else{var ap=aimPoint(p,42);tx=ap.x;tz=ap.z;}
  }else if(targetQ){
    var d3=dist(p.x,p.z,targetQ.x,targetQ.z);
    var moving=targetQ.player&&(keys.w||keys.a||keys.s||keys.d);
    var chance=p.skill*(d3<10?1.15:d3<20?0.9:d3<32?0.62:0.4);
    if(moving)chance*=0.75;
    if(p.blindT>0)chance*=0.15;
    if(p.slowT>0)chance*=0.8;
    if(rnd()<chance){
      var head2=rnd()<0.12;tx=targetQ.x;tz=targetQ.z;
      damage(targetQ,wp.dmg*(head2?2.2:1)*(d3>26?0.8:1),p,head2);
    }else{tx=targetQ.x+rand(-2.2,2.2);tz=targetQ.z+rand(-2.2,2.2);}
  }else return;
  tracers.push({x1:p.x,z1:p.z,x2:tx,z2:tz,t:0.09,
    c:p.team==='us'?'#7dd3fc':'#fca5a5'});
  fx.push({x:p.x+Math.sin(p.face)*0.8,y:1.45,z:p.z+Math.cos(p.face)*0.8,
    t:0.06,c:'#fde68a',r:0.16});
  if(p.mag===0)startReload(p);
}
function startReload(p){
  var wp=WEAPONS[p.weapon];
  if(p.reloadT>0||p.mag>=wp.mag||p.reserve<=0)return;
  p.reloadT=1.6;
}
function finishReload(p){
  var wp=WEAPONS[p.weapon];
  var need=wp.mag-p.mag,take=Math.min(need,p.reserve);
  p.mag+=take;p.reserve-=take;
}

/* ---------- abilities Q / E / X ---------- */
function useAbility(p,which){
  if(s.phase!=='live'||!p.alive||p.stunT>0)return false;
  var ag=AGENTS[p.agentIdx],foes=foesOf(p);
  if(which==='q'){if(p.q<=0)return false;p.q--;}
  else if(which==='e'){if(p.e<=0)return false;p.e--;}
  else{if(p.ult<6)return false;p.ult=0;}
  var fxv=Math.sin(p.face),fzv=Math.cos(p.face);
  var ap=aimPoint(p,16);
  if(ag.name==='Vex'){
    if(which==='q'){p.dashT=0.32;p.dashDx=fxv;p.dashDz=fzv;}
    else if(which==='e')zones.push({kind:'smoke',x:ap.x,z:ap.z,r:3.4,t:7,team:p.team});
    else p.overT=8;
  }else if(ag.name==='Nova'){
    if(which==='q')foes.forEach(function(q){
      if(dist(p.x,p.z,q.x,q.z)<24&&los(p.x,p.z,q.x,q.z)){
        var facing=Math.abs(wrapA(Math.atan2(p.x-q.x,p.z-q.z)-q.face));
        if(facing<1.5||q.player)q.blindT=Math.max(q.blindT,2.2);}});
    else if(which==='e'){
      p.hp=Math.min(100,p.hp+35);
      fighters.forEach(function(q){if(q.team===p.team&&q!==p&&q.alive&&
        dist(p.x,p.z,q.x,q.z)<7)q.hp=Math.min(100,q.hp+20);});
      fx.push({x:p.x,y:1.4,z:p.z,t:0.5,c:'#4ade80',r:0.7});
    }else{
      fx.push({x:ap.x,y:2.2,z:ap.z,t:0.7,c:'#f472b6',r:2.6});
      foes.forEach(function(q){if(dist(ap.x,ap.z,q.x,q.z)<7.5)
        damage(q,70,p,false);});
    }
  }else if(ag.name==='Brick'){
    if(which==='q'){
      var bx=p.x+fxv*2.6,bz=p.z+fzv*2.6;
      var horiz=Math.abs(fzv)>0.6;
      twalls.push({x:clamp(bx,-31,31),z:clamp(bz,-31,31),
        w:horiz?4.4:0.5,d:horiz?0.5:4.4,h:2.6,
        c:'#d97706',ry:horiz?0:Math.PI/2,t:10});
    }
    else if(which==='e'){p.shield=Math.min(50,p.shield+50);p.armorTier=2;}
    else foes.forEach(function(q){if(dist(p.x,p.z,q.x,q.z)<12){
      q.stunT=Math.max(q.stunT,1.6);q.slowT=Math.max(q.slowT,3);
      damage(q,35,p,false);}});
  }else{ /* Echo */
    if(which==='q')foes.forEach(function(q){q.revealT=Math.max(q.revealT,5);});
    else if(which==='e')zones.push({kind:'slow',x:ap.x,z:ap.z,r:3.2,t:8,team:p.team});
    else foes.forEach(function(q){q.revealT=Math.max(q.revealT,6);
      q.slowT=Math.max(q.slowT,4);damage(q,15,p,false);});
  }
  addFeed(p.name+' used '+(which==='x'?'ULT '+ag.x:ag[which]),
          p.team==='us'?'#a5b4fc':'#fda4af');
  if(p.player)say(ag.name+': '+(which==='x'?ag.x+'!':ag[which]));
  return true;
}
function plantSpike(p){
  var site=inSite(p.x,p.z);if(!site)return;
  spike.planted=true;spike.site=site;spike.x=p.x;spike.z=p.z;
  spike.timer=35;spike.carrier=null;spike.planter=p;spike.plantProg=0;
  spike.defuseProg=0;s.plants++;
  p.ult=Math.min(6,p.ult+1);
  teamOf(s.attacking).forEach(function(q){
    q.credits=Math.min(9000,q.credits+300);});
  addFeed('Spike planted at '+site+' by '+p.name,'#facc15');
  say('SPIKE PLANTED AT '+site+' — '+(s.attacking==='us'?
    'defend it for 35s!':'defuse it with F!'));
}
function defuseSpike(p){
  s.defuses++;p.ult=Math.min(6,p.ult+1);
  addFeed('Spike defused by '+p.name,'#4ade80');
  endRound(s.attacking==='us'?'them':'us','spike defused by '+p.name);
}

/* ---------- BOT AI ---------- */
function botGoal(p){
  var atk=p.team===s.attacking;
  if(spike.planted){
    var st=SITES[spike.site];
    if(atk)return{x:st.x+(p.i-2)*3.4,z:st.z+((p.i%2)?4:-3.5)};
    /* nearest defender defuses, others cover the site */
    var defs=teamOf(p.team).filter(function(q){return q.alive});
    var nearest=defs.sort(function(a,b){
      return dist(a.x,a.z,spike.x,spike.z)-dist(b.x,b.z,spike.x,spike.z);})[0];
    if(nearest===p)return{x:spike.x,z:spike.z};
    return{x:st.x+(p.i-2)*3.6,z:st.z+((p.i%2)?-4:4)};
  }
  if(atk){
    if(spike.carrier===p){var st2=SITES[s.site];return{x:st2.x,z:st2.z};}
    if(!spike.carrier&&!spike.planted)return{x:spike.x,z:spike.z}; /* fetch spike */
    if(p.role==='mid'&&s.timer>42)return{x:p.holdX,z:p.holdZ};
    return{x:p.holdX,z:p.holdZ};
  }
  /* defenders hunt when attackers are nearly gone / clock is low */
  var atkAlive=fighters.filter(function(q){return q.team===s.attacking&&q.alive});
  if(atkAlive.length<=1&&s.timer<32&&atkAlive[0])
    return{x:atkAlive[0].x,z:atkAlive[0].z};
  if(s.timer<30&&p.role==='mid'){var st3=SITES[s.site];return{x:st3.x,z:st3.z};}
  return{x:p.holdX,z:p.holdZ};
}
function botStep(p,dt){
  if(!p.alive||s.phase!=='live')return;
  /* perceive */
  var vis=null,vd=1e9;
  foesOf(p).forEach(function(q){
    var d=dist(p.x,p.z,q.x,q.z);
    if(d<42&&d<vd&&los(p.x,p.z,q.x,q.z)){vis=q;vd=d;}
  });
  var speed=6.1*(p.slowT>0?0.55:1)*(p.overT>0?1.3:1);
  if(p.dashT>0){collideMove(p,p.dashDx*22*dt,p.dashDz*22*dt);p.walk+=dt*14;return;}
  if(p.stunT>0)return;
  /* spike channels */
  var atk=p.team===s.attacking;
  if(atk&&spike.carrier===p&&inSite(p.x,p.z)&&!vis){
    p.channel+=dt;spike.plantProg=p.channel/4;
    if(p.channel>=4){p.channel=0;plantSpike(p);}
    return;
  }
  if(!atk&&spike.planted&&dist(p.x,p.z,spike.x,spike.z)<2.2&&
     (!vis||spike.timer<11)){
    p.channel+=dt;spike.defuseProg=Math.max(spike.defuseProg,p.channel/7);
    if(spike.defuseProg>=0.5&&p.channel<3.5)p.channel=3.5;
    if(p.channel>=7){p.channel=0;defuseSpike(p);}
    return;
  }
  p.channel=0;
  if(vis){
    p.face=Math.atan2(vis.x-p.x,vis.z-p.z);
    if(p.seenId!==vis.i*10+(vis.team==='us'?0:5)){
      p.seenId=vis.i*10+(vis.team==='us'?0:5);
      p.react=p.team==='them'?rand(0.30,0.50):rand(0.32,0.52);
    }
    if(p.react>0)p.react-=dt;
    else if(p.blindT<=0)shoot(p,vis);
    if(p.mag===0)startReload(p);
    /* abilities in a fight */
    p.abilityCd-=dt;
    if(p.abilityCd<=0){
      p.abilityCd=rand(6,12);
      if(p.ult>=6&&vd<18)useAbility(p,'x');
      else if(p.q>0&&rnd()<0.55)useAbility(p,'q');
      else if(p.e>0&&rnd()<0.5)useAbility(p,'e');
    }
    /* strafe + keep range */
    p.strafeT-=dt;
    if(p.strafeT<=0){p.strafeT=rand(0.5,1.1);p.strafeDir*=-1;}
    var rx=-Math.cos(p.face)*p.strafeDir,rz=Math.sin(p.face)*p.strafeDir;
    var fwd=vd>17?0.8:vd<6?-0.8:0;
    collideMove(p,(rx*0.75+Math.sin(p.face)*fwd)*speed*0.72*dt,
                  (rz*0.75+Math.cos(p.face)*fwd)*speed*0.72*dt);
    p.walk+=dt*10;
    return;
  }
  p.seenId=-1;
  /* objective movement along waypoint path */
  var goal=botGoal(p);
  p.repath-=dt;
  if(p.repath<=0||dist(goal.x,goal.z,p.goalX,p.goalZ)>5){
    p.repath=2.4;p.goalX=goal.x;p.goalZ=goal.z;
    p.path=findPath(p.x,p.z,goal.x,goal.z);p.pathI=0;
  }
  while(p.pathI<p.path.length&&
        dist(p.x,p.z,p.path[p.pathI].x,p.path[p.pathI].z)<1.4)p.pathI++;
  var wp=p.path[p.pathI];
  if(wp){
    var d=dist(p.x,p.z,wp.x,wp.z)||1;
    var dx=(wp.x-p.x)/d,dz=(wp.z-p.z)/d;
    p.face=Math.atan2(dx,dz);
    collideMove(p,dx*speed*dt,dz*speed*dt);
    p.walk+=dt*11;
  }else{
    /* hold: scan around */
    p.face+=Math.sin(s.t*0.7+p.i*2.1)*dt*0.9;
  }
  /* pick up dropped spike */
  if(atk&&!spike.carrier&&!spike.planted&&dist(p.x,p.z,spike.x,spike.z)<1.6){
    spike.carrier=p;addFeed(p.name+' picked up the spike','#facc15');
  }
}

/* ---------- player input ---------- */
function pressed(k){return !!keys[k]&&!prev[k];}
var pitch=0;
function playerStep(dt){
  var p=player;
  /* aim: mouse offset from centre turns, arrows too */
  var mx=(mouse.x||480)-480,my=(mouse.y||300)-300;
  if(Math.abs(mx)>28)p.yaw-=mx/480*2.5*dt;
  if(Math.abs(my)>24)pitch=clamp(pitch-my/300*1.5*dt,-0.55,0.55);
  if(keys.arrowleft)p.yaw+=2.1*dt;
  if(keys.arrowright)p.yaw-=2.1*dt;
  if(keys.arrowup)pitch=clamp(pitch+1.4*dt,-0.55,0.55);
  if(keys.arrowdown)pitch=clamp(pitch-1.4*dt,-0.55,0.55);
  p.face=p.yaw;
  if(s.phase==='agent'){
    for(var n=1;n<=4;n++)if(pressed(String(n))){
      p.agentIdx=n-1;say('Agent: '+AGENTS[n-1].name+' — Q '+AGENTS[n-1].q+
        ' · E '+AGENTS[n-1].e+' · X '+AGENTS[n-1].x);
      s.phaseT=Math.min(s.phaseT,0.6);
    }
    return;
  }
  if(s.phase==='buy'){
    if(pressed('b'))s.buyOpen=!s.buyOpen;
    if(s.buyOpen)for(var b=1;b<=6;b++)if(pressed(String(b)))buyItem(b);
    return;
  }
  if(s.phase!=='live'||!p.alive)return;
  if(pressed('b'))say('Buy phase is over — B works at round start.');
  if(p.dashT>0){collideMove(p,p.dashDx*22*dt,p.dashDz*22*dt);p.walk+=dt*14;}
  else if(p.stunT<=0){
    var f=(keys.w?1:0)-(keys.s?1:0),r=(keys.d?1:0)-(keys.a?1:0);
    var fxv=Math.sin(p.yaw),fzv=Math.cos(p.yaw);
    var rx=-Math.cos(p.yaw),rz=Math.sin(p.yaw);
    var mxv=fxv*f+rx*r,mzv=fzv*f+rz*r,ml=Math.hypot(mxv,mzv);
    var planting=keys.f&&spike.carrier===p&&inSite(p.x,p.z);
    var defusing=keys.f&&spike.planted&&s.attacking!=='us'&&
                 dist(p.x,p.z,spike.x,spike.z)<2.4;
    if(ml>0&&!planting&&!defusing){
      var sp=(keys.shift?3.6:6.9)*(p.slowT>0?0.55:1)*(p.overT>0?1.3:1);
      collideMove(p,mxv/ml*sp*dt,mzv/ml*sp*dt);p.walk+=dt*11;
    }
    /* spike plant / defuse: hold F */
    if(planting){
      p.channel+=dt;spike.plantProg=p.channel/4;
      if(p.channel>=4){p.channel=0;plantSpike(p);}
    }else if(defusing){
      p.channel+=dt;
      spike.defuseProg=Math.max(spike.defuseProg,p.channel/7);
      if(spike.defuseProg>=0.5&&p.channel<3.5)p.channel=3.5;
      if(p.channel>=7){p.channel=0;defuseSpike(p);}
    }else{p.channel=0;if(spike.carrier===p)spike.plantProg=0;}
    /* pick up spike */
    if(s.attacking==='us'&&!spike.carrier&&!spike.planted&&
       dist(p.x,p.z,spike.x,spike.z)<1.8){
      spike.carrier=p;say('You have the spike — plant at A or B with F.');
    }
  }
  if(mouse.down||keys[' ']||keys.space)shoot(p,null);
  if(pressed('r'))startReload(p);
  if(pressed('q'))useAbility(p,'q');
  if(pressed('e'))useAbility(p,'e');
  if(pressed('x'))useAbility(p,'x');
}

/* ---------- simulation ---------- */
function step(dt){
  if(s.over)return;
  s.t+=dt;
  if(s.msgT>0)s.msgT-=dt;
  if(s.hitT>0)s.hitT-=dt;
  if(s.dmgT>0)s.dmgT-=dt;
  if(s.shake>0)s.shake-=dt;
  feed.forEach(function(f){f.t-=dt;});
  feed=feed.filter(function(f){return f.t>0;});
  tracers.forEach(function(t){t.t-=dt;});
  tracers=tracers.filter(function(t){return t.t>0;});
  fx.forEach(function(f){f.t-=dt;});
  fx=fx.filter(function(f){return f.t>0;});
  zones.forEach(function(z){z.t-=dt;});
  zones=zones.filter(function(z){return z.t>0;});
  twalls.forEach(function(w){w.t-=dt;});
  twalls=twalls.filter(function(w){return w.t>0;});
  fighters.forEach(function(p){
    ['cool','blindT','slowT','stunT','revealT','overT','dashT']
      .forEach(function(k){if(p[k]>0)p[k]-=dt;});
    if(p.reloadT>0){p.reloadT-=dt;if(p.reloadT<=0)finishReload(p);}
    /* slow traps */
    zones.forEach(function(z){
      if(z.kind==='slow'&&z.team!==p.team&&p.alive&&
         dist(p.x,p.z,z.x,z.z)<z.r)p.slowT=Math.max(p.slowT,0.4);
    });
  });
  if(spike.carrier){spike.x=spike.carrier.x;spike.z=spike.carrier.z;}

  if(s.phase==='agent'){
    playerStep(dt);
    s.phaseT-=dt;
    if(s.phaseT<=0){s.round=1;startRound();}
  }else if(s.phase==='buy'){
    playerStep(dt);
    s.phaseT-=dt;
    if(s.phaseT<=0){s.phase='live';s.buyOpen=false;
      say(s.attacking==='us'?'GO — plant the spike at A or B (hold F in site)':
                             'GO — hold A and B, defuse with F');}
  }else if(s.phase==='live'){
    s.timer-=dt;
    playerStep(dt);
    fighters.forEach(function(p){if(!p.player)botStep(p,dt);});
    if(spike.planted){
      spike.timer-=dt;
      if(spike.timer<=0&&s.phase==='live'){
        fx.push({x:spike.x,y:2,z:spike.z,t:1,c:'#f97316',r:5});
        endRound(s.attacking,'spike detonated at '+spike.site);
      }
    }
    if(s.phase==='live'){
      var atkAlive=aliveOf(s.attacking);
      var defAlive=aliveOf(s.attacking==='us'?'them':'us');
      if(defAlive===0)endRound(s.attacking,'defenders eliminated');
      else if(atkAlive===0&&!spike.planted)
        endRound(s.attacking==='us'?'them':'us','attackers eliminated');
      else if(s.timer<=0&&!spike.planted)
        endRound(s.attacking==='us'?'them':'us','time — no plant');
    }
  }else if(s.phase==='roundEnd'){
    s.phaseT-=dt;
    if(s.phaseT<=0){
      if(s.scoreUs>=5||s.scoreThem>=5)endMatch();
      else{s.round++;startRound();}
    }
  }
  prev={};for(var k in keys)prev[k]=keys[k];
}


var GFX_THEME56={sun:[-0.55,0.72,-0.34],sunCol:[1.22,0.98,0.74],
 hemiSky:[0.36,0.48,0.72],hemiGround:[0.24,0.22,0.17],
 fogCol:[0.50,0.62,0.80],fog:[42,155,0.58],
 skyTop:[0.05,0.22,0.64],skyBot:[0.58,0.58,0.56],
 night:0,cloud:0.42,exposure:0.99};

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
  gfxSky56(0,0,0,155);
  fighters.forEach(function(p){
    gfxShadow56(p.x,0.06,p.z,p.alive?0.82:0.95,0.8);});
  CRATES.forEach(function(c){gfxShadow56(c.x,0.06,c.z,1.55,0.9);});
  /* long soft wall shadows + panel band + base AO */
  WALLS.forEach(function(w){
    if(GFX.shadows){
      gfxMat56(1,0,0.15);
      box(w.x+1.7,0.03,w.z+1.1,w.w+2.6,0.04,w.d+2.6,[0.02,0.03,0.05],0);
      gfxMat56(1,0,0.28);
      box(w.x+1.1,0.045,w.z+0.7,w.w+1.2,0.04,w.d+1.2,[0.02,0.03,0.05],0);
      gfxMatReset56();
    }
    box(w.x,w.h*0.58,w.z,w.w+0.09,0.17,w.d+0.09,shade(hex(w.c),1.38),0);
    gfxMat56(0.9,0,0.34);
    box(w.x,0,w.z,w.w+0.14,0.38,w.d+0.14,[0.03,0.04,0.06],0);
    gfxMatReset56();
  });
  /* crate planks, corner posts and team stencil strip */
  CRATES.forEach(function(c){
    box(c.x,c.h+0.52,c.z,c.w*0.78,0.09,0.34,shade(hex(c.c),0.72),0.6);
    box(c.x,c.h+0.52,c.z,c.w*0.78,0.09,0.34,shade(hex(c.c),0.72),-0.6);
    box(c.x,0.28,c.z+c.d/2+0.04,c.w*0.7,0.22,0.07,
      hex(c.x<0?'#14b8a6':'#f59e0b'),0);
  });
  /* ground wear: pebbles, cracks and sky-reflecting puddles */
  var n=[24,55,110,175][GFX.detail];
  for(var g=0;g<n;g++){
    var gx=(gfxHash56(g*1.7,2)-0.5)*64,gz=(gfxHash56(g*3.1,6)-0.5)*64;
    var roll=gfxHash56(g*5.3,8);
    if(roll<0.55)sphere(gx,0.07,gz,0.16+roll*0.3,hex('#6b7280'),0.55);
    else box(gx,0.035,gz,1.1+roll,0.035,0.14,hex('#4b5563'),roll*9);
  }
  [[-7,12],[6,-16],[-16,-4],[15,14],[2,20],[-24,16],[24,-14],[0,-24]]
  .forEach(function(pd){
    gfxDisc56(pd[0],0.075,pd[1],1.7,[0.55,0.68,0.85],0.72,0.05,0.03);
    gfxMat56(0.05,0.25,0.5);
    box(pd[0]-0.4,0.09,pd[1],1.9,0.03,0.30,hex('#e0f2fe'),0.5);
    gfxMatReset56();
  });
  /* skyline windows, antennas and beacons */
  for(var i=0;i<16;i++){
    var ang=i/16*6.283,bx=Math.sin(ang)*58,bz=Math.cos(ang)*58;
    var bh=9+(i%5)*3.4;
    gfxMat56(0.3,0.95,-1);
    for(var wn=0;wn<6;wn++){
      var wy=2+wn*(bh-3)/5,wo=(gfxHash56(i*7+wn,3)-0.5)*6;
      box(bx-Math.sin(ang)*5.15+Math.cos(ang)*wo,wy,
        bz-Math.cos(ang)*5.15-Math.sin(ang)*wo,
        0.85,0.6,0.85,hex(wn%3?'#fde68a':'#bae6fd'),ang);
    }
    gfxMatReset56();
    box(bx,bh,bz,0.16,3.2,0.16,hex('#334155'),0);
    gfxMat56(0.3,1.1,-1);
    sphere(bx,bh+3.4,bz,0.3,hex(Math.sin(s.t*2.4+i)>0?'#ef4444':'#7f1d1d'),1);
    gfxMatReset56();
  }
  /* site holograms + spike glow */
  ['A','B'].forEach(function(k){var st=SITES[k];
    gfxGlow56(st.x,0.10,st.z,4.6,hex(st.c),0.30);
    gfxRing56(st.x,0.12,st.z,3.4+Math.sin(s.t*2.2)*0.25,0.30,
      hex(st.c),0.7,0.25,0.9);});
  gfxGlow56(spike.x,0.09,spike.z,1.5,hex('#f97316'),0.45);
  zones.forEach(function(z){
    if(z.kind==='smoke'){gfxMat56(1,0.05,0.34);
      sphere(z.x,1.9,z.z,z.r*1.18,hex('#d1d5db'),0.8);gfxMatReset56();}
    else gfxGlow56(z.x,0.09,z.z,z.r,hex('#38bdf8'),0.30);
  });
  /* circling birds */
  for(var bd=0;bd<5;bd++){
    var ba=s.t*0.14+bd*1.26;
    cone(Math.sin(ba)*44,30+Math.sin(s.t+bd)*1.6,Math.cos(ba)*44,
      0.85,0.35,hex('#1e293b'));
  }
  var cp=camFighter();
  gfxMotes56(cp.x,0.4,cp.z,17,4.5,48,hex('#fef3c7'),0.06,0.45);
  /* view-model sheen + glowing sight */
  var c=camera(),p=c.p;
  if(p.alive){
    var gx=c.eye.x+c.f.x*0.75+c.r.x*0.3,gy=c.eye.y-0.28+c.f.y*0.75,
        gz=c.eye.z+c.f.z*0.75+c.r.z*0.3;
    gfxMat56(0.18,0.25,-1);
    box(gx,gy+0.16,gz,0.03,0.03,p.weapon==='rifle'?0.8:0.55,
      shade(hex(AGENTS[p.agentIdx].c),0.7),-c.yaw);
    sphere(gx+c.f.x*0.34,gy+0.17,gz+c.f.z*0.34,0.035,hex('#f87171'),1);
    gfxMatReset56();
  }
}

/* ---------- WebGL renderer (first person) ---------- */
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
  quad(a2,b2,e2,f2,shade(col,1.14));quad(a,f,e,b,shade(col,0.5));
  quad(a,b,b2,a2,shade(col,0.8));quad(e,f,f2,e2,shade(col,0.94));
  quad(f,a,a2,f2,shade(col,0.68));quad(b,e,e2,b2,shade(col,0.87));
}
function sphere(x,y,z,r,col,squash){
  var lat=[6,8,10,12][GFX.detail],lon=[9,12,16,20][GFX.detail],i,j;
  function P(la,lo){return[x+Math.cos(la)*Math.sin(lo)*r,
    y+Math.sin(la)*r*(squash||1),z+Math.cos(la)*Math.cos(lo)*r]}
  for(i=0;i<lat;i++)for(j=0;j<lon;j++){
    var la1=-Math.PI/2+Math.PI*i/lat,la2=-Math.PI/2+Math.PI*(i+1)/lat;
    var lo1=2*Math.PI*j/lon,lo2=2*Math.PI*(j+1)/lon;
    quad(P(la1,lo1),P(la1,lo2),P(la2,lo2),P(la2,lo1),
         shade(col,0.78+0.3*Math.sin(la2)));
  }
}
function cone(x,y,z,r,h,col){
  var n=[8,10,14,18][GFX.detail];for(var i=0;i<n;i++){var a1=2*Math.PI*i/n,a2=2*Math.PI*(i+1)/n;
    tri([x+Math.sin(a1)*r,y,z+Math.cos(a1)*r],
        [x+Math.sin(a2)*r,y,z+Math.cos(a2)*r],[x,y+h,z],
        shade(col,i%2?0.85:1));}
}
function camFighter(){
  if(player.alive)return player;
  var mates=teamOf('us').filter(function(p){return p.alive});
  return mates[0]||player;
}
function camera(){
  var p=camFighter();
  var yaw=p.player?p.yaw:p.face,pt=p.player?pitch:0;
  var fx=Math.sin(yaw)*Math.cos(pt),fy=Math.sin(pt),fz=Math.cos(yaw)*Math.cos(pt);
  var eye={x:p.x,y:1.62+(s.shake>0?Math.sin(s.t*70)*s.shake*0.25:0),z:p.z};
  var fl=Math.hypot(fx,fy,fz);fx/=fl;fy/=fl;fz/=fl;
  var rx=-fz,rz=fx,rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;
  var ux=rz*0-0*fy,uy=rz*fx-rx*fz,uz=0*0-rx*0;
  /* up2 = cross(right, fwd), right=(rx,0,rz) */
  ux=0*fz-rz*fy;uy=rz*fx-rx*fz;uz=rx*fy-0*fx;
  return{eye:eye,f:{x:fx,y:fy,z:fz},r:{x:rx,y:0,z:rz},u:{x:ux,y:uy,z:uz},p:p,yaw:yaw};
}
function project(x,y,z){
  var c=camera(),dx=x-c.eye.x,dy=y-c.eye.y,dz=z-c.eye.z;
  var vz=dx*c.f.x+dy*c.f.y+dz*c.f.z;
  if(vz<0.6)return null;
  var vx=dx*c.r.x+dz*c.r.z,vy=dx*c.u.x+dy*c.u.y+dz*c.u.z;
  var f=1/Math.tan(0.62),asp=W/H;
  return{x:(f/asp*vx/vz+1)/2*W,y:(1-f*vy/vz)/2*H,d:vz};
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
function fighterMesh(p){
  var teamC=hex(p.team==='us'?'#2563eb':'#dc2626');
  var agC=hex(AGENTS[p.agentIdx].c);
  if(!p.alive){box(p.x,0.08,p.z,0.7,0.28,1.7,shade(teamC,0.6),-p.face);return;}
  var channeling=p.channel>0||spike.planter===p;
  var P57=an57(p,p.x,0,p.z,{face:p.face,shoot:p.cool>0.06,reload:p.reloadT>0,
    dodge:p.dashT>0,crouch:channeling,interact:channeling,aim:true,
    sprint:p.overT>0});
  var J=rig57(p.x,0,p.z,p.face,P57,0.92);
  var fx=J.fx,fz=J.fz;
  limbPair57(J,hex('#1e293b'),teamC,0.26,-p.face);
  var tx=J.torso[0],ty=J.torso[1],tz=J.torso[2];
  box(tx,ty-0.42,tz,0.72*(1+P57.breath*0.025*(1-P57.mv)),0.78*P57.squash,0.42,teamC,-p.face);
  box(tx,ty+0.05,tz,0.76,0.2,0.46,agC,-p.face);                  /* agent stripe */
  var hx=J.head[0],hy=J.head[1],hz=J.head[2];
  sphere(hx,hy,hz,0.3,[0.96,0.8,0.66],1);
  box(hx,hy+0.16,hz,0.56,0.2,0.56,agC,-J.headYaw);               /* cap */
  box(hx+Math.sin(J.headYaw)*0.26,hy-0.04-P57.headPitch*0.15,
    hz+Math.cos(J.headYaw)*0.26,0.4,0.14,0.3,hex('#111827'),-J.headYaw); /* visor */
  /* gun in right hand: aim, recoil, reload dip */
  var gh=J.R.hand,gd=0.42-P57.rec*0.16;
  box(gh[0]+fx*gd,gh[1]+0.02-Math.abs(P57.rel)*0.14,gh[2]+fz*gd,
      0.09,0.14,0.78,hex('#111827'),-p.face);
  if(P57.rec>0.45)sphere(gh[0]+fx*0.95,gh[1]+0.06,gh[2]+fz*0.95,0.11,[1,0.8,0.3],1);
  if(p.shield>0)sphere(tx,ty,tz,0.62,[0.55,0.8,1],1.25);
  if(spike.carrier===p)box(tx-fx*0.35,ty-0.25,tz-fz*0.35,0.4,0.5,0.25,
      hex('#facc15'),-p.face);
}
function buildScene(){
  verts=[];
  box(0,-0.55,0,72,0.55,72,hex('#8a8f7a'),0);                  /* ground */
  box(0,0.01,0,7,0.05,66,hex('#6b7280'),0);                    /* mid lane */
  box(-21,0.01,4,7,0.05,52,hex('#7d8471'),0);
  box(21,0.01,4,7,0.05,52,hex('#7d8471'),0);
  ['A','B'].forEach(function(k){var st=SITES[k];
    box(st.x,0.02,st.z,18,0.06,18,shade(hex(st.c),0.55),0);
    box(st.x,0.06,st.z,6,0.06,6,hex(st.c),0);
    box(st.x,0,st.z-8.6,1,7,1,hex(st.c),0);                    /* site pillar */
    cone(st.x,7,st.z-8.6,1.1,1.8,hex('#ffffff'));
  });
  box(0,0.02,29,16,0.06,7,hex('#2563eb'),0);
  box(0,0.02,-29,16,0.06,7,hex('#dc2626'),0);
  WALLS.forEach(function(w){
    box(w.x,0,w.z,w.w,w.h,w.d,hex(w.c),0);
    box(w.x,w.h,w.z,w.w+0.25,0.22,w.d+0.25,shade(hex(w.c),1.3),0);
  });
  CRATES.forEach(function(c){
    box(c.x,0,c.z,c.w,c.h,c.d,hex(c.c),0);
    box(c.x,c.h,c.z,c.w*0.7,0.55,c.d*0.7,shade(hex(c.c),1.18),0.4);
  });
  twalls.forEach(function(w){box(w.x,0,w.z,w.w,w.h,w.d,hex(w.c),w.ry||0);});
  /* polish: checker ground detail + glowing lane edges + drifting dust */
  for(var gt=0;gt<56;gt++){var gx2=-33+(gt%8)*9.4,gz2=-33+Math.floor(gt/8)*9.4;
    if(gt%2)box(gx2,0.015,gz2,4.6,0.03,4.6,hex('#7e8570'),0);}
  box(-3.7,0.05,0,0.22,0.1,66,hex('#14b8a6'),0);box(3.7,0.05,0,0.22,0.1,66,hex('#f59e0b'),0);
  box(-24.7,0.05,4,0.22,0.1,52,hex('#14b8a6'),0);box(24.7,0.05,4,0.22,0.1,52,hex('#f59e0b'),0);
  for(var dm=0;dm<22;dm++){var da2=dm*2.399,dr2=6+(dm*7)%30;
    sphere(Math.sin(da2)*dr2,1.4+((dm*13)%30)/10+Math.sin(s.t*0.8+dm)*0.3,
      Math.cos(da2)*dr2,0.07,hex('#fef3c7'),1);}
  /* skyline */
  for(var i=0;i<16;i++){
    var ang=i/16*6.283,bx=Math.sin(ang)*58,bz=Math.cos(ang)*58;
    box(bx,0,bz,10,9+(i%5)*3.4,10,hex(['#334155','#475569','#5b4a68','#3f5a52'][i%4]),ang);
    if(i%3===0)cone(bx,9+(i%5)*3.4,bz,6,7,hex('#64748b'));
  }
  zones.forEach(function(z){
    if(z.kind==='smoke'){sphere(z.x,1.5,z.z,z.r,hex('#9ca3af'),0.85);
      sphere(z.x+1,2.3,z.z-0.6,z.r*0.7,hex('#d1d5db'),0.8);}
    else box(z.x,0.05,z.z,z.r*2,0.1,z.r*2,hex('#0ea5e9'),0.6);
  });
  /* spike device */
  if(spike.planted||!spike.carrier){
    var blink=Math.sin(s.t*(spike.planted?10:3))>0;
    box(spike.x,0,spike.z,0.55,0.8,0.55,hex('#111827'),s.t);
    sphere(spike.x,1.05,spike.z,0.24,hex(blink?'#ef4444':'#facc15'),1);
    if(spike.planted)cone(spike.x,1.2,spike.z,0.5,2.2,hex('#f97316'));
  }
  tracers.forEach(function(t){
    var mx=(t.x1+t.x2)/2,mz=(t.z1+t.z2)/2;
    var len=dist(t.x1,t.z1,t.x2,t.z2);
    box(mx,1.42,mz,len,0.045,0.045,hex(t.c),Math.atan2(t.z2-t.z1,t.x2-t.x1));
  });
  fx.forEach(function(f){sphere(f.x,f.y,f.z,f.r,hex(f.c),1);});
  fighters.forEach(function(p){if(p!==camFighter())fighterMesh(p);});
  /* view-model gun */
  var c=camera(),p=c.p;
  if(p.alive){
    var gx=c.eye.x+c.f.x*0.75+c.r.x*0.3,gy=c.eye.y-0.28+c.f.y*0.75,
        gz=c.eye.z+c.f.z*0.75+c.r.z*0.3;
    box(gx,gy,gz,0.09,0.15,p.weapon==='rifle'?0.95:0.7,hex('#111827'),-c.yaw);
    box(gx,gy+0.1,gz,0.05,0.09,0.3,hex(AGENTS[p.agentIdx].c),-c.yaw);
    sphere(c.eye.x+c.f.x*0.45+c.r.x*0.3,c.eye.y-0.34,c.eye.z+c.f.z*0.45+c.r.z*0.3,
      0.11,[0.96,0.8,0.66],1);
  }
  gfxScene56();
}
function matMVP(){
  var c=camera();GFX.cam=[c.eye.x,c.eye.y,c.eye.z];var f=1/Math.tan(0.62),asp=W/H,near=0.08,far=220;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1,
         0,0,2*far*near/(near-far),0];
  var V=[c.r.x,c.u.x,-c.f.x,0, c.r.y,c.u.y,-c.f.y,0, c.r.z,c.u.z,-c.f.z,0,
    -(c.r.x*c.eye.x+c.r.y*c.eye.y+c.r.z*c.eye.z),
    -(c.u.x*c.eye.x+c.u.y*c.eye.y+c.u.z*c.eye.z),
     (c.f.x*c.eye.x+c.f.y*c.eye.y+c.f.z*c.eye.z),1];
  var M=new Array(16);
  for(var cc=0;cc<4;cc++)for(var r=0;r<4;r++)
    M[cc*4+r]=P[r]*V[cc*4]+P[4+r]*V[cc*4+1]+P[8+r]*V[cc*4+2]+P[12+r]*V[cc*4+3];
  return M;
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();
  gfxRefresh56();
  buildScene();
  gfxResize56();
  gl.clearColor(0.62,0.76,0.9,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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
function rr(x,y,w,h,r){
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);
  ctx.fill();
}
function drawMinimap(){
  var x0=16,y0=16,sz=154,sc=sz/70;
  ctx.fillStyle='rgba(10,15,26,.78)';rr(x0,y0,sz,sz,12);
  function mx(wx){return x0+(wx+35)*sc;}
  function mz(wz){return y0+(wz+35)*sc;}
  ['A','B'].forEach(function(k){var st=SITES[k];
    ctx.fillStyle=st.c;ctx.globalAlpha=0.4;
    ctx.fillRect(mx(st.x0),mz(st.z0),(st.x1-st.x0)*sc,(st.z1-st.z0)*sc);
    ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.font='900 17px Arial';
    ctx.textAlign='center';ctx.fillText(k,mx(st.x),mz(st.z)+6);});
  ctx.fillStyle='rgba(226,232,240,.75)';
  WALLS.forEach(function(w){
    ctx.fillRect(mx(w.x-w.w/2),mz(w.z-w.d/2),w.w*sc,w.d*sc);});
  zones.forEach(function(z){if(z.kind==='smoke'){
    ctx.fillStyle='rgba(156,163,175,.8)';
    ctx.beginPath();ctx.arc(mx(z.x),mz(z.z),z.r*sc,0,6.29);ctx.fill();}});
  fighters.forEach(function(p){
    if(!p.alive)return;
    var show=p.team==='us'||p.revealT>0;
    if(!show&&p.team==='them'&&player.alive&&
       los(player.x,player.z,p.x,p.z)&&dist(player.x,player.z,p.x,p.z)<26)show=true;
    if(!show)return;
    ctx.fillStyle=p.player?'#facc15':p.team==='us'?'#60a5fa':'#f87171';
    ctx.beginPath();ctx.arc(mx(p.x),mz(p.z),p.player?5:4,0,6.29);ctx.fill();
    if(p.player){ctx.strokeStyle='#fff';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(mx(p.x),mz(p.z));
      ctx.lineTo(mx(p.x+Math.sin(p.yaw)*4),mz(p.z+Math.cos(p.yaw)*4));ctx.stroke();}
  });
  if(spike.planted||!spike.carrier){
    ctx.fillStyle=Math.sin(s.t*8)>0?'#ef4444':'#facc15';
    ctx.font='900 14px Arial';ctx.textAlign='center';
    ctx.fillText('◆',mx(spike.x),mz(spike.z)+5);
  }
  ctx.textAlign='left';
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl||!GFX.post)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(20,184,166,0.14)');tg.addColorStop(1,'rgba(20,184,166,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(6,12,22,0)');bg.addColorStop(1,'rgba(6,12,22,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(20,184,166,0.22)');sg.addColorStop(1,'rgba(20,184,166,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(6,12,22,0)');vg.addColorStop(0.72,'rgba(6,12,22,0.140)');
    vg.addColorStop(1,'rgba(6,12,22,0.400)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<Math.round(42*GFX.particles);i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=H-(((i*89+s.t*(9+(i%4)*4))%(H+30)));
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(250,204,21,1)';
      ctx.beginPath();ctx.arc(px,py,0.9+(i%3)*0.8,0,6.29);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(20,184,166,0.38)';ctx.lineWidth=2;
    ctx.strokeRect(1,1,W-2,H-2);
    ctx.strokeStyle='rgba(20,184,166,0.85)';ctx.lineWidth=3;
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
  if(!gl){ctx.fillStyle='#93c5fd';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#0f172a';ctx.font='900 30px Arial';ctx.textAlign='center';
    ctx.fillText('Valor Arena needs WebGL for its 3D map.',W/2,H/2);ctx.textAlign='left';}
  polishQ();
  var p=player,ag=AGENTS[p.agentIdx];
  drawMinimap();
  /* score pill */
  ctx.fillStyle='rgba(10,15,26,.8)';rr(W/2-215,14,430,64,16);
  ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='900 28px Arial';
  ctx.fillText(s.scoreUs+'  —  '+s.scoreThem,W/2,48);
  ctx.font='700 15px Arial';ctx.fillStyle='#cbd5e1';
  var phaseTxt=s.phase==='agent'?'CHOOSE AGENT':
    s.phase==='buy'?'BUY PHASE '+Math.ceil(s.phaseT)+'s':
    s.phase==='roundEnd'?'ROUND OVER':
    (s.attacking==='us'?'ATTACK':'DEFEND')+' · '+
      Math.max(0,Math.ceil(s.timer))+'s';
  ctx.fillText('Round '+s.round+' · first to 5 · '+phaseTxt,W/2,70);
  /* alive pips */
  for(var i=0;i<5;i++){
    ctx.fillStyle=teamOf('us')[i].alive?'#60a5fa':'rgba(100,116,139,.5)';
    ctx.beginPath();ctx.arc(W/2-170+i*22,46,8,0,6.29);ctx.fill();
    ctx.fillStyle=teamOf('them')[i].alive?'#f87171':'rgba(100,116,139,.5)';
    ctx.beginPath();ctx.arc(W/2+170-i*22,46,8,0,6.29);ctx.fill();
  }
  ctx.textAlign='left';
  /* kill feed */
  ctx.font='700 15px Arial';ctx.textAlign='right';
  feed.forEach(function(f,i){
    ctx.fillStyle='rgba(10,15,26,.66)';
    var tw=ctx.measureText(f.txt).width+22;
    rr(W-16-tw,16+i*30,tw,25,8);
    ctx.fillStyle=f.c;ctx.fillText(f.txt,W-27,34+i*30);
  });
  ctx.textAlign='left';
  /* spike timer */
  if(spike.planted){
    ctx.fillStyle='rgba(10,15,26,.8)';rr(W/2-150,86,300,40,12);
    ctx.fillStyle='#facc15';ctx.font='900 17px Arial';ctx.textAlign='center';
    ctx.fillText('◆ SPIKE '+spike.site+' · '+spike.timer.toFixed(1)+'s',W/2,104);
    ctx.fillStyle='#334155';ctx.fillRect(W/2-130,112,260,7);
    ctx.fillStyle='#ef4444';ctx.fillRect(W/2-130,112,260*clamp(spike.timer/35,0,1),7);
    ctx.textAlign='left';
  }
  /* BOT labels + site letters (projected) */
  ctx.textAlign='center';
  ['A','B'].forEach(function(k){var st=SITES[k];
    var pr=project(st.x,8.6,st.z-8.6);
    if(pr&&pr.x>0&&pr.x<W){ctx.font='900 34px Arial';ctx.fillStyle=st.c;
      ctx.fillText(k,pr.x,pr.y);}});
  fighters.forEach(function(q){
    if(q===camFighter()||!q.alive)return;
    var d=dist(camFighter().x,camFighter().z,q.x,q.z);
    var show=q.team==='us'||q.revealT>0||
      (d<34&&los(camFighter().x,camFighter().z,q.x,q.z));
    if(!show||d>46)return;
    var pr=project(q.x,2.45,q.z);
    if(!pr||pr.x<0||pr.x>W||pr.y<0||pr.y>H)return;
    ctx.font='700 12px Arial';
    ctx.fillStyle='rgba(10,15,26,.65)';
    var tw=ctx.measureText(q.name).width+14;
    rr(pr.x-tw/2,pr.y-14,tw,18,6);
    ctx.fillStyle=q.team==='us'?'#93c5fd':'#fca5a5';
    ctx.fillText(q.name,pr.x,pr.y);
    ctx.fillStyle='#334155';ctx.fillRect(pr.x-22,pr.y+6,44,5);
    ctx.fillStyle=q.hp>40?'#4ade80':'#ef4444';
    ctx.fillRect(pr.x-22,pr.y+6,44*clamp(q.hp/100,0,1),5);
  });
  ctx.textAlign='left';
  /* crosshair + hitmarker */
  if(p.alive&&s.phase==='live'){
    ctx.strokeStyle='#fff';ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(W/2-13,H/2);ctx.lineTo(W/2-4,H/2);
    ctx.moveTo(W/2+4,H/2);ctx.lineTo(W/2+13,H/2);
    ctx.moveTo(W/2,H/2-13);ctx.lineTo(W/2,H/2-4);
    ctx.moveTo(W/2,H/2+4);ctx.lineTo(W/2,H/2+13);ctx.stroke();
    if(s.hitT>0){ctx.strokeStyle='#facc15';ctx.lineWidth=3;
      ctx.beginPath();
      ctx.moveTo(W/2-9,H/2-9);ctx.lineTo(W/2-3,H/2-3);
      ctx.moveTo(W/2+9,H/2-9);ctx.lineTo(W/2+3,H/2-3);
      ctx.moveTo(W/2-9,H/2+9);ctx.lineTo(W/2-3,H/2+3);
      ctx.moveTo(W/2+9,H/2+9);ctx.lineTo(W/2+3,H/2+3);ctx.stroke();}
  }
  /* objective prompt */
  var prompt='';
  if(s.phase==='live'&&p.alive){
    if(spike.carrier===p)prompt=inSite(p.x,p.z)?
      'Hold F to PLANT the spike':'You carry the spike — go to A or B, hold F in site';
    else if(spike.planted&&s.attacking!=='us')
      prompt=dist(p.x,p.z,spike.x,spike.z)<2.4?
        'Hold F to DEFUSE':'Spike at '+spike.site+' — get to it and hold F';
    else if(!spike.planted&&s.attacking==='us'&&!spike.carrier)
      prompt='Spike dropped — pick it up';
  }
  if(prompt){ctx.textAlign='center';ctx.font='800 18px Arial';
    ctx.fillStyle='rgba(10,15,26,.7)';
    var pw=ctx.measureText(prompt).width+36;
    rr(W/2-pw/2,H-150,pw,34,10);
    ctx.fillStyle='#fde68a';ctx.fillText(prompt,W/2,H-127);ctx.textAlign='left';}
  /* plant / defuse progress */
  var prog=0,progTxt='';
  if(p.channel>0&&spike.carrier===p){prog=spike.plantProg;progTxt='PLANTING…';}
  else if(p.channel>0&&spike.planted){prog=spike.defuseProg;progTxt='DEFUSING…';}
  if(progTxt){
    ctx.fillStyle='rgba(10,15,26,.8)';rr(W/2-160,H/2+52,320,44,12);
    ctx.fillStyle='#fff';ctx.font='900 17px Arial';ctx.textAlign='center';
    ctx.fillText(progTxt,W/2,H/2+72);
    ctx.fillStyle='#334155';ctx.fillRect(W/2-140,H/2+80,280,9);
    ctx.fillStyle='#facc15';ctx.fillRect(W/2-140,H/2+80,280*clamp(prog,0,1),9);
    ctx.textAlign='left';
  }
  /* bottom-left: health / shield / agent */
  ctx.fillStyle='rgba(10,15,26,.8)';rr(16,H-104,268,88,16);
  ctx.fillStyle=ag.c;ctx.font='900 21px Arial';
  ctx.fillText(ag.name+(p.alive?'':' — DOWN (spectating)'),32,H-72);
  ctx.fillStyle='#334155';ctx.fillRect(32,H-62,236,15);
  ctx.fillStyle=p.hp>40?'#4ade80':'#ef4444';
  ctx.fillRect(32,H-62,236*clamp(p.hp/100,0,1),15);
  ctx.fillStyle='#fff';ctx.font='900 14px Arial';
  ctx.fillText('HP '+Math.ceil(p.hp),38,H-50);
  ctx.fillStyle='#334155';ctx.fillRect(32,H-42,236,12);
  ctx.fillStyle='#38bdf8';ctx.fillRect(32,H-42,236*clamp(p.shield/50,0,1),12);
  ctx.fillStyle='#e0f2fe';ctx.font='800 12px Arial';
  ctx.fillText('SHIELD '+Math.ceil(p.shield),38,H-32);
  /* bottom-right: weapon / ammo / credits */
  ctx.fillStyle='rgba(10,15,26,.8)';rr(W-284,H-104,268,88,16);
  ctx.textAlign='right';ctx.fillStyle='#fff';ctx.font='900 21px Arial';
  ctx.fillText(WEAPONS[p.weapon].name,W-32,H-72);
  ctx.font='900 30px Arial';ctx.fillStyle=p.mag===0?'#ef4444':'#fde68a';
  ctx.fillText(p.reloadT>0?'RELOADING':p.mag+' / '+p.reserve,W-32,H-40);
  ctx.font='800 15px Arial';ctx.fillStyle='#a5b4fc';
  ctx.fillText(p.credits+' ¤ credits',W-32,H-20);ctx.textAlign='left';
  /* bottom-centre: abilities */
  var ab=[['Q',ag.q,p.q],['E',ag.e,p.e],
          ['X',ag.x,p.ult>=6?'READY':p.ult+'/6']];
  ab.forEach(function(a,i){
    var x=W/2-168+i*114;
    var ready=a[2]==='READY'||(typeof a[2]==='number'&&a[2]>0);
    ctx.fillStyle=ready?'rgba(30,41,59,.92)':'rgba(10,15,26,.62)';
    rr(x,H-92,104,64,14);
    ctx.strokeStyle=a[2]==='READY'?'#facc15':ag.c;ctx.lineWidth=2;
    ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x,H-92,104,64,14);else ctx.rect(x,H-92,104,64);
    ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='900 19px Arial';ctx.textAlign='center';
    ctx.fillText(a[0]+'  '+a[2],x+52,H-64);
    ctx.font='700 12px Arial';ctx.fillStyle='#cbd5e1';
    ctx.fillText(a[1],x+52,H-44);ctx.textAlign='left';
  });
  ctx.fillStyle='rgba(255,255,255,.9)';ctx.font='700 14px Arial';
  ctx.textAlign='center';
  ctx.fillText('WASD move · mouse aim · click/Space shoot · R reload · Q/E ability · X ult · F plant/defuse · B buy · Shift walk',
    W/2,H-8);
  ctx.textAlign='left';
  /* message */
  if(s.msgT>0&&s.msg&&s.phase!=='agent'){
    /* while the buy panel is open, lift the banner above it (panel top=150)
       and shrink it clear of the minimap instead of hiding behind the panel */
    var buyUp=(s.phase==='buy'&&s.buyOpen);
    ctx.textAlign='center';ctx.font='900 '+(buyUp?19:24)+'px Arial';
    ctx.fillStyle='rgba(10,15,26,.68)';
    var mw=ctx.measureText(s.msg).width+44,my=buyUp?92:134;
    rr(W/2-mw/2,my,mw,buyUp?38:44,14);
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,my+(buyUp?26:30));ctx.textAlign='left';
  }
  /* agent select */
  if(s.phase==='agent'){
    ctx.fillStyle='rgba(8,12,22,.72)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='900 42px Arial';
    ctx.fillText('VALOR ARENA',W/2,92);
    ctx.font='800 20px Arial';ctx.fillStyle='#cbd5e1';
    ctx.fillText('Tactical 5v5 · plant or defuse the spike · first to 5 rounds',W/2,126);
    ctx.fillText('Press 1-4 to pick your agent ('+Math.ceil(s.phaseT)+'s)',W/2,156);
    AGENTS.forEach(function(a,i){
      var x=70+i*212,y=196;
      ctx.fillStyle='rgba(15,23,42,.95)';rr(x,y,192,252,18);
      ctx.strokeStyle=a.c;ctx.lineWidth=p.agentIdx===i?5:2;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x,y,192,252,18);else ctx.rect(x,y,192,252);
      ctx.stroke();
      ctx.fillStyle=a.c;ctx.font='900 34px Arial';
      ctx.fillText((i+1)+'  '+a.name,x+96,y+52);
      ctx.fillStyle='#fff';ctx.font='800 16px Arial';
      ctx.fillText('Q '+a.q,x+96,y+104);
      ctx.fillText('E '+a.e,x+96,y+158);
      ctx.fillText('X '+a.x,x+96,y+212);
      ctx.font='600 12px Arial';ctx.fillStyle='#94a3b8';
      ctx.fillText(a.qd,x+96,y+124);
      ctx.fillText(a.ed,x+96,y+178);
      ctx.fillText(a.xd,x+96,y+232);
    });
    ctx.fillStyle='#fde68a';ctx.font='800 18px Arial';
    ctx.fillText('Your 4 teammates and 5 enemies are labelled BOTs.',W/2,500);
    ctx.textAlign='left';
  }
  /* buy menu */
  if(s.phase==='buy'&&s.buyOpen){
    var items=[
      ['1','Buzz SMG','1600 ¤',p.weapon==='smg'],
      ['2','Longshot Rifle','2900 ¤',p.weapon==='rifle'],
      ['3','Light armor +25','400 ¤',p.armorTier>=1],
      ['4','Heavy armor +50','1000 ¤',p.armorTier>=2],
      ['5','Q charge: '+ag.q,'200 ¤',p.q>=2],
      ['6','E charge: '+ag.e,'300 ¤',p.e>=2]];
    ctx.fillStyle='rgba(8,12,22,.88)';rr(W/2-240,150,480,352,20);
    ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='900 30px Arial';
    ctx.fillText('BUY — '+p.credits+' ¤',W/2,196);
    ctx.font='700 15px Arial';ctx.fillStyle='#94a3b8';
    ctx.fillText('Press number to buy · B closes · round starts in '+
      Math.ceil(s.phaseT)+'s',W/2,222);
    items.forEach(function(it,i){
      var y=260+i*42;
      ctx.fillStyle=it[3]?'rgba(74,222,128,.18)':'rgba(30,41,59,.9)';
      rr(W/2-210,y-27,420,36,10);
      ctx.textAlign='left';ctx.fillStyle='#facc15';ctx.font='900 19px Arial';
      ctx.fillText(it[0],W/2-188,y);
      ctx.fillStyle='#fff';ctx.fillText(it[1],W/2-150,y);
      ctx.textAlign='right';ctx.fillStyle=it[3]?'#4ade80':'#cbd5e1';
      ctx.fillText(it[3]?'OWNED':it[2],W/2+188,y);
    });
    ctx.textAlign='left';
  }
  /* round-end scoreboard */
  if(s.phase==='roundEnd'||s.over){
    ctx.fillStyle='rgba(8,12,22,.66)';rr(W/2-280,190,560,300,20);
    ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='900 34px Arial';
    ctx.fillText(s.over?(s.won?'🏆 MATCH WON':'MATCH LOST'):
      'SCORE '+s.scoreUs+' — '+s.scoreThem,W/2,240);
    ctx.font='700 16px Arial';
    fighters.forEach(function(q,i){
      var col=q.team==='us'?W/2-140:W/2+140;
      var row=278+(q.team==='us'?i:i-5)*30;
      ctx.fillStyle=q.player?'#facc15':q.team==='us'?'#93c5fd':'#fca5a5';
      ctx.fillText(q.name+' ('+AGENTS[q.agentIdx].name+')  '+
        q.kills+'K / '+q.deaths+'D',col,row);
    });
    ctx.textAlign='left';
  }
  /* blind + damage overlays */
  if(p.blindT>0){ctx.fillStyle='rgba(255,255,255,'+
    clamp(p.blindT/2.2,0,0.96)+')';ctx.fillRect(0,0,W,H);}
  if(s.dmgT>0){ctx.fillStyle='rgba(220,38,38,'+(s.dmgT*0.55)+')';
    ctx.fillRect(0,0,W,H);}
}
say('Valor Arena — press 1-4 to choose your agent.');
return{
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){return{
    over:s.over,won:s.won,webgl:!!gl,phase:s.phase,round:s.round,
    scoreUs:s.scoreUs,scoreThem:s.scoreThem,attacking:s.attacking,
    site:s.site,timer:Math.round(s.timer),
    agent:AGENTS[player.agentIdx].name,credits:player.credits,
    hp:Math.ceil(player.hp),shield:Math.ceil(player.shield),
    weapon:player.weapon,ammo:player.mag,reserve:player.reserve,
    q:player.q,e:player.e,ult:player.ult,
    kills:player.kills,deaths:player.deaths,alive:player.alive,
    planted:spike.planted,spikeSite:spike.site,
    spike:{x:Math.round(spike.x*10)/10,z:Math.round(spike.z*10)/10,
           carrier:spike.carrier?spike.carrier.name:null},
    plants:s.plants,defuses:s.defuses,
    aliveUs:aliveOf('us'),aliveThem:aliveOf('them'),
    player:{x:Math.round(player.x*10)/10,z:Math.round(player.z*10)/10,
            yaw:Math.round(player.yaw*1000)/1000},
    mates:teamOf('us').slice(1).map(function(q){return{
      name:q.name,x:Math.round(q.x*10)/10,z:Math.round(q.z*10)/10,
      hp:Math.ceil(q.hp),alive:q.alive};}),
    foes:teamOf('them').map(function(q){return{
      name:q.name,x:Math.round(q.x*10)/10,z:Math.round(q.z*10)/10,
      hp:Math.ceil(q.hp),alive:q.alive};}),
    feed:feed.map(function(f){return f.txt;})}; }
};
}};
