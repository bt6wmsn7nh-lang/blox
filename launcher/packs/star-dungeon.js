/* Lumiblox 3D game pack star-dungeon v1.0.5 - original code/art (c) Jeffery.
   Graphics: PBR-ish sun/hemisphere lighting, soft shadows, sky/clouds,
   fog/haze, gloss/reflections, ACES-ish post; quality via api.graphics
   or localStorage 'lumibloxGraphics56' (default high). Visual only.
   Star Dungeon: original co-op action RPG. A party of four elemental heroes
   (switch 1-4, companions are labelled BOTs) explores a starlit valley,
   opens chests, unlocks heroes by earning Star Shards (no wishes/gacha),
   triggers elemental reactions, and faces the Astral Warden boss in a
   domain arena. No third-party assets. */
window.__LB_PACK__={id:'star-dungeon',version:'1.0.5',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function dist(ax,az,bx,bz){return Math.hypot(ax-bx,az-bz)}
var prevKeys={};
function pressed(k){return !!keys[k]&&!prevKeys[k]}

/* ---------- elements & reactions ---------- */
var ELEM={
  ember:{name:'Ember',color:'#fb923c',dark:'#9a3412'},
  tide:{name:'Tide',color:'#38bdf8',dark:'#075985'},
  volt:{name:'Volt',color:'#facc15',dark:'#854d0e'},
  frost:{name:'Frost',color:'#a5f3fc',dark:'#155e75'}
};
/* reaction table: aura+incoming -> name, damage multiplier, effect */
var REACT={
  'ember|tide':{name:'Steam Burst',mult:1.9},
  'tide|ember':{name:'Steam Burst',mult:1.9},
  'ember|frost':{name:'Melt',mult:1.7},
  'frost|ember':{name:'Melt',mult:1.7},
  'tide|frost':{name:'Frozen',mult:1.2,freeze:2.6},
  'frost|tide':{name:'Frozen',mult:1.2,freeze:2.6},
  'volt|tide':{name:'Electrified',mult:1.4,chain:true},
  'tide|volt':{name:'Electrified',mult:1.4,chain:true},
  'volt|ember':{name:'Overload',mult:1.5,aoe:true},
  'ember|volt':{name:'Overload',mult:1.5,aoe:true},
  'volt|frost':{name:'Shatter',mult:1.6},
  'frost|volt':{name:'Shatter',mult:1.6}
};

/* ---------- world layout ---------- */
var ARENA={x:0,z:-46,r:17};
var GATE={x:0,z:-27};
var SPIRES=[{x:-27,z:-18,r:3.2,top:7.5},{x:30,z:16,r:3.0,top:6.5}];
var CHESTS=[
  {x:24,z:-6,y:0,opened:false,unlock:2,label:'East camp chest'},
  {x:-27,z:-18,y:7.5,opened:false,unlock:3,label:'Spire-top chest'},
  {x:30,z:16,y:6.5,opened:false,unlock:-1,label:'South spire chest'}
];
function groundY(x,z,y){
  /* spire top only counts as ground when already near it (climbed up);
     at the base the hero stands on valley terrain and climbs the side */
  for(var i=0;i<SPIRES.length;i++){var sp=SPIRES[i];
    if(dist(x,z,sp.x,sp.z)<sp.r+0.4&&(y===undefined||y>sp.top-1.2))return sp.top;}
  return baseY(x,z);
}
function baseY(x,z){
  var da=dist(x,z,ARENA.x,ARENA.z);
  if(da<ARENA.r+2)return 1.2;
  var h=0.55*Math.sin(x*0.11)*Math.cos(z*0.09)+0.35*Math.sin((x+z)*0.05);
  var dc=dist(x,z,0,26); if(dc<10)h*=dc/10;          /* flat spawn meadow */
  if(dist(x,z,24,-6)<9)h*=0.25;                      /* flat east camp */
  return h;
}
CHESTS[0].y=groundY(24,-6);

/* ---------- party ---------- */
var HERO_DEFS=[
  {name:'Bram',elem:'ember',role:'Ember Blade',hp:240,atk:22,color:'#ea580c',hair:'#431407',unlockCost:0,
   skill:'Cinder Arc',burst:'Magma Nova'},
  {name:'Lina',elem:'tide',role:'Tide Archer',hp:200,atk:19,color:'#0284c7',hair:'#082f49',unlockCost:0,
   skill:'Riptide Volley',burst:'Tidal Spiral'},
  {name:'Vex',elem:'volt',role:'Volt Spear',hp:215,atk:21,color:'#ca8a04',hair:'#422006',unlockCost:30,
   skill:'Storm Lunge',burst:'Thunderfall'},
  {name:'Fenn',elem:'frost',role:'Frost Claymore',hp:260,atk:20,color:'#0891b2',hair:'#ecfeff',unlockCost:30,
   skill:'Glacier Slam',burst:'Absolute Winter'}
];
var party=HERO_DEFS.map(function(d,i){
  return {i:i,name:d.name,elem:d.elem,role:d.role,color:d.color,hair:d.hair,
    skillName:d.skill,burstName:d.burst,unlockCost:d.unlockCost,
    unlocked:i<2,maxHp:d.hp,hp:d.hp,atk:d.atk,energy:30,
    x:(i-1.5)*2.2,z:27,y:0,vy:0,face:Math.PI,grounded:true,climbing:false,
    atkCd:0,skillCd:0,combo:0,hurtT:0,botCd:1+i*0.4,dead:false,wob:i*1.7};
});
var active=0;
function hero(){return party[active]}

/* ---------- enemies & boss ---------- */
var enemies=[];
function addEnemy(kind,x,z,elem,hp,atk,scale){
  enemies.push({kind:kind,x:x,z:z,y:groundY(x,z),elem:elem,hp:hp,maxHp:hp,atk:atk,
    scale:scale||1,face:0,aura:null,auraT:0,frozen:0,atkCd:0,hurtT:0,dead:false,
    homeX:x,homeZ:z,wob:Math.random()*6.28,aggro:false});
}
addEnemy('Cinder Blob',21,-3,'ember',70,7,1);
addEnemy('Cinder Blob',27,-9,'ember',70,7,1);
addEnemy('Tide Wisp',24,-11,'tide',55,6,0.9);
addEnemy('Frost Golem',-22,-13,'frost',170,11,1.5);
addEnemy('Volt Sprite',-31,-12,'volt',55,6,0.9);
addEnemy('Tide Wisp',-8,4,'tide',55,6,0.9);
addEnemy('Cinder Blob',10,10,'ember',70,7,1);
addEnemy('Frost Golem',16,-20,'frost',170,11,1.5);
var boss={name:'Astral Warden',x:ARENA.x,z:ARENA.z-4,y:1.2,hp:950,maxHp:950,atk:16,
  face:0,aura:null,auraT:0,frozen:0,atkCd:2,hurtT:0,dead:false,phase:0,active:false,
  shieldElem:null,meteorT:0,slamT:0,wob:0,scale:2.6,kind:'boss',aggro:false};

var s={t:0,over:false,won:false,awarded:false,phase:'explore', /* explore|boss|done */
  msg:'',msgT:0,camYaw:Math.PI,shake:0,shards:0,chestsOpened:0,reactions:0,
  kills:0,stamina:100,unlockScreen:false,timer:480,gateMsgCd:0};
var particles=[],floaters=[],telegraphs=[];
function say(m){s.msg=m;s.msgT=3.4;hud(m)}
function burst(x,y,z,color,n,spread,up){
  for(var i=0;i<(n||14)&&particles.length<420;i++){
    var a=Math.random()*6.283,sp=(0.4+Math.random())*(spread||3);
    particles.push({x:x,y:y,z:z,vx:Math.sin(a)*sp,vy:Math.random()*(up||4),vz:Math.cos(a)*sp,
      life:0.55+Math.random()*0.5,color:color,size:0.13+Math.random()*0.16});
  }
}
function floater(x,y,z,text,color,big){
  floaters.push({x:x,y:y,z:z,text:text,color:color||'#fff',life:1.15,big:!!big});
  if(floaters.length>26)floaters.shift();
}

/* ---------- combat ---------- */
function allFoes(){return enemies.filter(function(e){return !e.dead})
  .concat(boss.active&&!boss.dead?[boss]:[])}
function damageFoe(foe,amount,elem,srcHero){
  if(foe.dead)return;
  var mult=1,reaction=null;
  if(elem&&foe.aura&&foe.aura!==elem){
    reaction=REACT[foe.aura+'|'+elem];
    if(reaction){mult=reaction.mult;s.reactions++;
      floater(foe.x,foe.y+2.6*foe.scale,foe.z,reaction.name+'!',
        ELEM[elem].color,true);
      burst(foe.x,foe.y+1.2*foe.scale,foe.z,ELEM[elem].color,20,4.5,5);
      if(reaction.freeze&&foe.kind!=='boss')foe.frozen=Math.max(foe.frozen,reaction.freeze);
      if(reaction.aoe)allFoes().forEach(function(o){
        if(o!==foe&&dist(o.x,o.z,foe.x,foe.z)<5.5)rawDamage(o,amount*0.6,srcHero);});
      if(reaction.chain)allFoes().forEach(function(o){
        if(o!==foe&&dist(o.x,o.z,foe.x,foe.z)<8)rawDamage(o,amount*0.45,srcHero);});
      foe.aura=null;foe.auraT=0;
    }
  }else if(elem){foe.aura=elem;foe.auraT=6;}
  /* boss elemental shield in phase 2+: only matching element deals full damage */
  if(foe.kind==='boss'&&foe.shieldElem&&elem&&elem!==foe.shieldElem&&!reaction){
    mult*=0.35;floater(foe.x,foe.y+5.4,foe.z,'Shielded — use '+ELEM[foe.shieldElem].name+'!','#c4b5fd');
  }
  rawDamage(foe,amount*mult,srcHero);
  if(srcHero)srcHero.energy=clamp(srcHero.energy+5,0,100);
}
function rawDamage(foe,amount,srcHero){
  if(foe.dead)return;
  foe.hp-=amount;foe.hurtT=0.22;foe.aggro=true;
  floater(foe.x+(Math.random()-0.5),foe.y+2.1*foe.scale,foe.z,
    String(Math.round(amount)),'#fde68a');
  if(foe.hp<=0){
    foe.hp=0;foe.dead=true;
    burst(foe.x,foe.y+1.2,foe.z,'#facc15',30,5,6);
    if(foe.kind==='boss'){onBossDown();}
    else{s.kills++;var gain=foe.kind==='Frost Golem'?14:8;s.shards+=gain;
      floater(foe.x,foe.y+3,foe.z,'+'+gain+' Star Shards','#facc15',true);
      say(foe.kind+' defeated! +'+gain+' Star Shards (no wishes — earn heroes by playing).');}
  }
}
function damageHero(h,amount){
  if(h.dead||s.over)return;
  h.hp-=amount;h.hurtT=0.3;
  if(h===hero())s.shake=Math.max(s.shake,0.3);
  if(h.hp<=0){h.hp=0;h.dead=true;
    say(h.name+' is down! '+(party.some(function(p){return p.unlocked&&!p.dead})
      ?'Switch heroes with 1-4.':''));
    if(h===hero()){
      var next=party.findIndex(function(p){return p.unlocked&&!p.dead});
      if(next>=0)switchHero(next,true);
    }
    if(!party.some(function(p){return p.unlocked&&!p.dead}))
      endRun(false,'Your party has fallen in the Star Dungeon.');
  }
}
function switchHero(i,silent){
  if(i===active||!party[i].unlocked||party[i].dead)return;
  var old=hero(),n=party[i];
  n.x=old.x;n.z=old.z;n.y=old.y;n.face=old.face;n.vy=0;
  active=i;
  burst(n.x,n.y+1.2,n.z,ELEM[n.elem].color,16,3,4.5);
  if(!silent)say(n.name+' — '+n.role+' ('+ELEM[n.elem].name+')');
}
function unlockHero(i,how){
  var h=party[i];if(h.unlocked)return;
  h.unlocked=true;h.hp=h.maxHp;h.dead=false;
  h.x=hero().x+2;h.z=hero().z+2;h.y=hero().y;
  say('★ '+h.name+' joined your party! ('+how+') Press '+(i+1)+' to play as them.');
  burst(h.x,h.y+1.6,h.z,'#facc15',34,4,6);
}
function nearestFoe(x,z,maxD){
  var best=null,bd=maxD;
  allFoes().forEach(function(f){var d=dist(x,z,f.x,f.z);if(d<bd){bd=d;best=f;}});
  return best;
}
function heroAttack(h,isBot){
  var range=h.elem==='tide'?10:3.9;
  var foe=nearestFoe(h.x,h.z,range+(isBot?2:0));
  if(!foe)return false;
  h.face=Math.atan2(foe.x-h.x,foe.z-h.z);
  h.combo=(h.combo+1)%3;
  burst(foe.x,foe.y+1.1*foe.scale,foe.z,ELEM[h.elem].color,7,2.4,3);
  damageFoe(foe,h.atk*(isBot?0.42:(h.combo===2?1.35:1))*(0.9+Math.random()*0.2),h.elem,h);
  return true;
}
function heroSkill(h){
  if(h.skillCd>0)return;
  h.skillCd=5;h.energy=clamp(h.energy+16,0,100);
  say(h.name+': '+h.skillName+'!');
  burst(h.x,h.y+1.1,h.z,ELEM[h.elem].color,26,5,4);
  allFoes().forEach(function(f){
    if(dist(h.x,h.z,f.x,f.z)<6.2)damageFoe(f,h.atk*2.1,h.elem,h);});
}
function heroBurst(h){
  if(h.energy<60){say('Burst needs 60 energy — land hits and skills to charge it.');return;}
  h.energy-=60;s.shake=Math.max(s.shake,0.45);
  say('✦ '+h.name+': '+h.burstName+'!');
  burst(h.x,h.y+1.4,h.z,ELEM[h.elem].color,52,7,7);
  burst(h.x,h.y+2.2,h.z,'#ffffff',24,5,8);
  allFoes().forEach(function(f){
    if(dist(h.x,h.z,f.x,f.z)<9.5)damageFoe(f,h.atk*4.2,h.elem,h);});
}
function openChest(c){
  c.opened=true;s.chestsOpened++;s.shards+=20;
  party.forEach(function(p){if(p.unlocked){p.dead=false;p.hp=p.maxHp;}});
  burst(c.x,c.y+1.2,c.z,'#facc15',36,4,6);
  floater(c.x,c.y+2.6,c.z,'+20 Star Shards · Party healed','#facc15',true);
  if(c.unlock>=0&&!party[c.unlock].unlocked)unlockHero(c.unlock,'chest reward, no wishes');
  else say('Chest opened! +20 Star Shards, party fully healed.');
  if(s.chestsOpened>=2&&s.phase==='explore')
    say('The domain gate is open! Head north to the Astral Warden arena.');
}
function onBossDown(){
  s.phase='done';
  endRun(true,'The Astral Warden crumbles into starlight. Dungeon cleared!');
}
function endRun(won,msg){
  if(s.over)return;s.over=true;s.won=won;s.phase='done';
  say((won?'★ DUNGEON CLEARED! ':'')+msg);
  if(!s.awarded){s.awarded=true;
    try{if(won&&api.win)api.win(600,'Star Dungeon cleared! +600 Coins');
        else if(!won&&api.lose)api.lose(msg);}catch(e){}}
}

/* ---------- simulation ---------- */
function objective(){
  if(s.phase==='done')return{kind:'done',x:hero().x,z:hero().z,
    text:s.won?'Dungeon cleared!':'The party has fallen'};
  if(s.phase==='boss')return{kind:'boss',x:boss.x,z:boss.z,
    text:'Defeat the Astral Warden — Phase '+boss.phase+'/3'};
  if(s.chestsOpened<2){
    var c=CHESTS.find(function(ch){return !ch.opened&&ch.unlock>=0})||CHESTS[0];
    return{kind:'chest',x:c.x,z:c.z,text:'Open chests to unlock heroes ('+
      s.chestsOpened+'/2) — next: '+c.label};
  }
  return{kind:'gate',x:ARENA.x,z:ARENA.z,
    text:'Enter the domain arena (north) and face the Astral Warden'};
}
function stepParty(dt){
  var h=hero();
  /* switch 1-4 */
  for(var i=0;i<4;i++)if(pressed(String(i+1))){
    if(!party[i].unlocked)say(party[i].name+' is locked — earn '+party[i].unlockCost+
      ' Star Shards or open their chest. Press C for unlocks.');
    else if(party[i].dead)say(party[i].name+' is down — open a chest to revive.');
    else switchHero(i);
  }
  if(pressed('c'))s.unlockScreen=!s.unlockScreen;
  if(s.unlockScreen&&pressed('u')){
    var locked=party.find(function(p){return !p.unlocked});
    if(!locked)say('Every hero is unlocked — earned by playing, no wishes.');
    else if(s.shards>=locked.unlockCost){s.shards-=locked.unlockCost;
      unlockHero(locked.i,locked.unlockCost+' Star Shards');}
    else say('Need '+locked.unlockCost+' Star Shards for '+locked.name+
      ' — you have '+s.shards+'. Defeat foes and open chests.');
  }
  /* camera */
  if(keys.arrowleft)s.camYaw+=dt*2.2;
  if(keys.arrowright)s.camYaw-=dt*2.2;
  /* movement */
  var f=(keys.w?1:0)-(keys.s?1:0),r=(keys.d?1:0)-(keys.a?1:0);
  var sy=Math.sin(s.camYaw),cy=Math.cos(s.camYaw);
  var mx=sy*f-cy*r,mz=cy*f+sy*r,ml=Math.hypot(mx,mz);
  var moving=ml>0;if(moving){mx/=ml;mz/=ml;h.face=Math.atan2(mx,mz);}
  var sprinting=!!keys.shift&&moving&&s.stamina>1;
  if(sprinting)s.stamina=Math.max(0,s.stamina-26*dt);
  else if(!h.climbing)s.stamina=Math.min(100,s.stamina+17*dt);
  var speed=sprinting?10.5:6.4;
  /* climb-lite: push into a spire to climb it, draining stamina */
  var nearSpire=null;
  SPIRES.forEach(function(sp){
    if(dist(h.x,h.z,sp.x,sp.z)<sp.r+1.5&&h.y<sp.top-0.25)nearSpire=sp;});
  h.climbing=false;
  if(nearSpire&&moving&&s.stamina>0.5){
    var toSpire=Math.atan2(nearSpire.x-h.x,nearSpire.z-h.z);
    var toward=Math.cos(toSpire-h.face)>0.25||dist(h.x,h.z,nearSpire.x,nearSpire.z)<nearSpire.r+0.7;
    if(toward){
      h.climbing=true;s.stamina=Math.max(0,s.stamina-15*dt);
      h.y=Math.min(nearSpire.top,h.y+3.1*dt);h.vy=0;h.grounded=false;
      h.x+=(nearSpire.x-h.x)*dt*1.4;h.z+=(nearSpire.z-h.z)*dt*1.4;
      if(h.y>=nearSpire.top-0.01){h.y=nearSpire.top;h.grounded=true;h.climbing=false;}
    }
  }
  if(!h.climbing){
    if(moving){h.x+=mx*speed*dt;h.z+=mz*speed*dt;}
    if((keys[' ']||keys.space)&&h.grounded){h.vy=8.2;h.grounded=false;
      s.stamina=Math.max(0,s.stamina-6);}
    h.vy-=23*dt;h.y+=h.vy*dt;
    var g=groundY(h.x,h.z,h.y);
    if(h.y<=g&&h.vy<=0){h.y=g;h.vy=0;h.grounded=true;}
    else if(h.y>g+0.05)h.grounded=false;
  }
  /* world bounds + arena gate/barrier */
  var dc=dist(h.x,h.z,0,-6);
  if(dc>72){h.x*=72/dc;h.z=-6+(h.z+6)*72/dc;}
  var da=dist(h.x,h.z,ARENA.x,ARENA.z);
  if(s.phase==='explore'&&s.chestsOpened<2&&da<ARENA.r+0.5){
    var push=(ARENA.r+0.5)/(da||1);
    h.x=ARENA.x+(h.x-ARENA.x)*push;h.z=ARENA.z+(h.z-ARENA.z)*push;
    if(s.gateMsgCd<=0){s.gateMsgCd=4;
      say('Sealed domain — open 2 chests to unlock heroes and break the seal.');}
  }
  if(s.phase==='explore'&&s.chestsOpened>=2&&da<ARENA.r-2)startBoss();
  if(s.phase==='boss'&&da>ARENA.r-0.6){
    var pull=(ARENA.r-0.6)/(da||1);
    h.x=ARENA.x+(h.x-ARENA.x)*pull;h.z=ARENA.z+(h.z-ARENA.z)*pull;
  }
  /* combat inputs */
  if(h.atkCd>0)h.atkCd-=dt;
  if(h.skillCd>0)h.skillCd-=dt;
  if((pressed('j')||mouse.down)&&h.atkCd<=0){h.atkCd=0.42;heroAttack(h,false);}
  if(pressed('q'))heroSkill(h);
  if(pressed('e'))heroBurst(h);
  /* interact */
  if(pressed('f')){
    var c=CHESTS.find(function(ch){return !ch.opened&&
      dist(h.x,h.z,ch.x,ch.z)<3&&Math.abs(h.y-ch.y)<2.2;});
    if(c)openChest(c);
  }
  h.wob+=dt*(moving?10:2);
  if(h.hurtT>0)h.hurtT-=dt;
  /* BOT companions: follow, fight, labelled BOT */
  party.forEach(function(p,idx){
    if(idx===active||!p.unlocked||p.dead)return;
    if(p.hurtT>0)p.hurtT-=dt;
    if(p.skillCd>0)p.skillCd-=dt;
    var foe=nearestFoe(p.x,p.z,13);
    var tx,tz;
    if(foe&&dist(p.x,p.z,h.x,h.z)<20){tx=foe.x;tz=foe.z;}
    else{var a=s.t*0.4+idx*2.1;tx=h.x+Math.sin(a)*3.4;tz=h.z+Math.cos(a)*3.4;}
    var d=dist(p.x,p.z,tx,tz),want=foe?2.6:0.6;
    if(d>want){var sp2=d>14?11:6.8;
      p.x+=(tx-p.x)/d*sp2*dt;p.z+=(tz-p.z)/d*sp2*dt;
      p.face=Math.atan2(tx-p.x,tz-p.z);p.wob+=dt*10;}
    else p.wob+=dt*2;
    p.y=groundY(p.x,p.z);
    if(SPIRES.some(function(sp){return dist(p.x,p.z,sp.x,sp.z)<sp.r+0.4&&h.y<sp.top-1.2}))
      p.y=Math.min(p.y,h.y);
    p.botCd-=dt;
    if(foe&&d<11&&p.botCd<=0){p.botCd=1.55;heroAttack(p,true);
      if(p.skillCd<=0&&Math.random()<0.4)heroSkill(p);}
  });
}
function startBoss(){
  s.phase='boss';boss.active=true;boss.phase=1;boss.aggro=true;
  say('⚠ The Astral Warden awakens! Phase 1 — watch for slam circles.');
  burst(boss.x,boss.y+3,boss.z,'#c4b5fd',50,6,8);
  party.forEach(function(p){if(p.unlocked&&!p.dead&&dist(p.x,p.z,ARENA.x,ARENA.z)>ARENA.r){
    p.x=hero().x+2;p.z=hero().z+2;p.y=1.2;}});
}
function stepFoes(dt){
  var h=hero();
  enemies.forEach(function(e){
    if(e.dead)return;
    if(e.hurtT>0)e.hurtT-=dt;
    if(e.auraT>0){e.auraT-=dt;if(e.auraT<=0)e.aura=null;}
    if(e.frozen>0){e.frozen-=dt;return;}
    e.wob+=dt*6;
    var target=h,bd=dist(e.x,e.z,h.x,h.z);
    party.forEach(function(p){if(p.unlocked&&!p.dead){
      var d=dist(e.x,e.z,p.x,p.z);if(d<bd){bd=d;target=p;}}});
    if(bd<15)e.aggro=true;
    if(!e.aggro)return;
    e.face=Math.atan2(target.x-e.x,target.z-e.z);
    var range=1.7*e.scale+0.7;
    if(bd>range){var sp=e.kind==='Frost Golem'?2.6:3.6;
      e.x+=Math.sin(e.face)*sp*dt;e.z+=Math.cos(e.face)*sp*dt;
      e.y=groundY(e.x,e.z);}
    else{
      e.atkCd-=dt;
      if(e.atkCd<=0){e.atkCd=1.5;
        burst(target.x,target.y+1,target.z,ELEM[e.elem].color,8,2.5,3);
        damageHero(target,e.atk);}
    }
  });
  if(boss.active&&!boss.dead){
    var b=boss;
    if(b.hurtT>0)b.hurtT-=dt;
    if(b.auraT>0){b.auraT-=dt;if(b.auraT<=0)b.aura=null;}
    b.wob+=dt*3;
    var frac=b.hp/b.maxHp;
    var newPhase=frac>0.66?1:frac>0.33?2:3;
    if(newPhase!==b.phase){
      b.phase=newPhase;s.shake=0.6;
      if(newPhase===2){b.shieldElem='tide';
        say('Phase 2 — the Warden raises a Tide shield and calls wisps! Match its element or use reactions.');
        addEnemy('Tide Wisp',ARENA.x-8,ARENA.z-6,'tide',55,6,0.9);
        addEnemy('Volt Sprite',ARENA.x+8,ARENA.z-6,'volt',55,6,0.9);
        enemies.slice(-2).forEach(function(e){e.y=1.2;e.aggro=true;});
      }else{b.shieldElem='ember';
        say('Phase 3 — ENRAGED! Ember shield and star meteors. Finish it!');
      }
      burst(b.x,b.y+3,b.z,'#c4b5fd',44,6,8);
    }
    if(b.phase>=2&&Math.floor(s.t*0.2)!==Math.floor((s.t-dt)*0.2)){
      var elems=['ember','tide','volt','frost'];
      b.shieldElem=elems[Math.floor(s.t/5)%4];
    }
    var bd2=dist(b.x,b.z,h.x,h.z);
    b.face=Math.atan2(h.x-b.x,h.z-b.z);
    if(bd2>4.6){var bsp=b.phase===3?3.4:2.5;
      b.x+=Math.sin(b.face)*bsp*dt;b.z+=Math.cos(b.face)*bsp*dt;}
    var da=dist(b.x,b.z,ARENA.x,ARENA.z);
    if(da>ARENA.r-3){b.x=ARENA.x+(b.x-ARENA.x)*(ARENA.r-3)/da;
      b.z=ARENA.z+(b.z-ARENA.z)*(ARENA.r-3)/da;}
    b.atkCd-=dt;
    if(b.atkCd<=0){
      b.atkCd=b.phase===3?2.2:3.1;
      telegraphs.push({x:h.x,z:h.z,y:1.25,r:4.6,t:0.95,kind:'slam'});
      say('Slam incoming — move out of the circle!');
    }
    if(b.phase===3){
      b.meteorT-=dt;
      if(b.meteorT<=0){b.meteorT=2.6;
        telegraphs.push({x:h.x+(Math.random()-0.5)*7,z:h.z+(Math.random()-0.5)*7,
          y:1.25,r:3.4,t:1.15,kind:'meteor'});}
    }
  }
  /* telegraphs resolve */
  for(var i=telegraphs.length-1;i>=0;i--){var tg=telegraphs[i];tg.t-=dt;
    if(tg.t<=0){telegraphs.splice(i,1);
      burst(tg.x,tg.y+0.6,tg.z,tg.kind==='meteor'?'#fb923c':'#c4b5fd',30,6,7);
      s.shake=Math.max(s.shake,0.4);
      party.forEach(function(p){
        if(p.unlocked&&!p.dead&&dist(p.x,p.z,tg.x,tg.z)<tg.r&&p.y<tg.y+1.6)
          damageHero(p,tg.kind==='meteor'?20:24);});
    }}
}
function step(dt){
  if(s.over){prevKeys=Object.assign({},keys);return;}
  s.t+=dt;s.timer-=dt;
  if(s.msgT>0)s.msgT-=dt;
  if(s.shake>0)s.shake-=dt;
  if(s.gateMsgCd>0)s.gateMsgCd-=dt;
  if(s.timer<=0){endRun(false,'The stars faded — time ran out.');return;}
  stepParty(dt);
  if(!s.over)stepFoes(dt);
  for(var i=particles.length-1;i>=0;i--){var p=particles[i];
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=9*dt;
    if(p.life<=0)particles.splice(i,1);}
  for(var j=floaters.length-1;j>=0;j--){var fl=floaters[j];
    fl.life-=dt;fl.y+=dt*1.3;if(fl.life<=0)floaters.splice(j,1);}
  prevKeys=Object.assign({},keys);
}


var GFX_THEME56={sun:[0.45,0.72,-0.62],sunCol:[0.58,0.66,0.92],
 hemiSky:[0.13,0.17,0.38],hemiGround:[0.03,0.07,0.05],
 fogCol:[0.05,0.05,0.16],fog:[34,150,0.85],
 skyTop:[0.008,0.015,0.07],skyBot:[0.09,0.06,0.22],
 night:1,cloud:0.38,exposure:1.02};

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
  var h=hero();
  gfxSky56(h.x,0,h.z,235);
  gfxCloud56(h.x-70,58,h.z-120,17,0.42);
  gfxCloud56(h.x+85,66,h.z-70,13,0.36);
  if(GFX.detail>=2)gfxCloud56(h.x+30,74,h.z+110,19,0.32);
  party.forEach(function(p){if(p.unlocked&&!p.dead)
    gfxShadow56(p.x,groundY(p.x,p.z,p.y)+0.06,p.z,0.95,0.8);});
  enemies.forEach(function(e){if(!e.dead)
    gfxShadow56(e.x,e.y+0.06,e.z,1.0*(e.scale||1),0.9);});
  if(!boss.dead)gfxShadow56(boss.x,boss.y+0.07,boss.z,2.6,2.2);
  CHESTS.forEach(function(c){
    gfxShadow56(c.x,c.y+0.05,c.z,1.15,0.6);
    gfxGlow56(c.x,c.y+0.08,c.z,1.5,hex('#f59e0b'),c.opened?0.10:0.30);});
  SPIRES.forEach(function(sp){
    gfxShadow56(sp.x,baseY(sp.x,sp.z)+0.06,sp.z,sp.r+1.6,2.4);});
  for(var i=0;i<46;i++){
    var a=i*2.399,rr=18+(i*13)%52;
    var tx=Math.sin(a)*rr,tz=-6+Math.cos(a)*rr;
    if(dist(tx,tz,ARENA.x,ARENA.z)<ARENA.r+5)continue;
    if(CHESTS.some(function(c){return dist(tx,tz,c.x,c.z)<6;}))continue;
    if(dist(tx,tz,h.x,h.z)>64)continue;
    gfxShadow56(tx,groundY(tx,tz)+0.05,tz,i%5===4?1.5:2.0,1.6);
    if(i%5===4)gfxGlow56(tx,groundY(tx,tz)+0.07,tz,1.9,hex('#67e8f9'),0.28);
  }
  /* glossy river sheen catching the moonlight */
  gfxMat56(0.08,0.06,0.22);
  for(var rz=34;rz>-24;rz-=6)
    box(-14+Math.sin(rz*0.14)*4,0.16,rz,3.4,0.05,5.6,hex('#38bdf8'),0);
  gfxMatReset56();
  /* grass, glowing flowers and pebbles around the hero */
  var n=[26,60,120,190][GFX.detail];
  for(var g=0;g<n;g++){
    var ga=gfxHash56(g*1.3,7)*6.283,gr=3+Math.sqrt(gfxHash56(g*2.9,11))*36;
    var gx=h.x+Math.sin(ga)*gr,gz=h.z+Math.cos(ga)*gr;
    if(dist(gx,gz,ARENA.x,ARENA.z)<ARENA.r+1)continue;
    var gy=baseY(gx,gz),roll=gfxHash56(g*5.1,3);
    if(roll<0.62)gfxTuft56(gx,gy+0.02,gz,0.9+roll,hex('#22c55e'),hex('#15803d'));
    else if(roll<0.82){cone(gx,gy+0.02,gz,0.07,0.5,hex('#166534'));
      gfxMat56(0.4,0.55,-1);
      sphere(gx,gy+0.58,gz,0.16,
        hex(['#f472b6','#a78bfa','#67e8f9','#facc15'][g%4]),0.8);
      gfxMatReset56();}
    else sphere(gx,gy+0.14,gz,0.28+roll*0.25,hex('#64748b'),0.65);
  }
  gfxGlow56(ARENA.x,1.32,ARENA.z,ARENA.r-1,hex('#a855f7'),0.15);
  gfxRing56(ARENA.x,1.36,ARENA.z,ARENA.r-2.2,0.35,hex('#e879f9'),0.55,0.3,0.8);
  gfxGlow56(GATE.x,0.75,GATE.z,4.2,hex('#facc15'),0.22);
  gfxRing56(h.x,groundY(h.x,h.z,h.y)+0.09,h.z,1.25,0.22,
    hex(ELEM[h.elem].color),0.65,0.3,0.8);
  gfxMotes56(h.x,0.6,h.z,26,5.5,64,hex('#fde68a'),0.09,0.7);
  gfxMotes56(h.x,0.4,h.z,20,4,36,hex('#a5f3fc'),0.07,0.5);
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
function heroMesh(p){
  var col=hex(p.color),ec=hex(ELEM[p.elem].color);
  var P57=an57(p,p.x,p.y,p.z,{face:p.face,grounded:p.grounded,vy:p.vy,
    attack:p.atkCd>0.30,interact:p.skillCd>4.6,sprint:p===hero()&&!!keys.shift});
  var J=rig57(p.x,p.y,p.z,p.face,P57,1.05);
  var hurt=p.hurtT>0,body=hurt?[1,0.45,0.45]:col;
  limbPair57(J,shade(body,0.6),body,0.32,-p.face);
  var tx=J.torso[0],ty=J.torso[1],tz=J.torso[2];
  box(tx,ty-0.5,tz,0.95*(1+P57.breath*0.03*(1-P57.mv)),1.05*P57.squash,0.55,body,-p.face);
  box(tx,ty+0.18,tz,1.0,0.22,0.6,ec,-p.face);                        /* element sash */
  var hx=J.head[0],hy=J.head[1],hz=J.head[2];
  sphere(hx,hy,hz,0.44,[1,0.87,0.72],1);
  cone(hx-Math.sin(J.headYaw)*0.08,hy+0.2,hz-Math.cos(J.headYaw)*0.08,0.5,0.75,hex(p.hair));
  /* weapon in right hand: carry / attack arc / skill raise */
  var rh=J.R.hand,wa=p.face+(P57.atk>0?(-1.4+P57.atk*2.4):0.35);
  box(rh[0]+Math.sin(wa)*0.3,rh[1]+0.35+P57.atk*0.4+P57.inter*0.7,
      rh[2]+Math.cos(wa)*0.3,0.14,1.5,0.3,ec,-wa);
  sphere(rh[0]+Math.sin(wa)*0.3,rh[1]+1.2+P57.atk*0.4+P57.inter*0.7,
      rh[2]+Math.cos(wa)*0.3,0.2+P57.inter*0.18,ec,1);
  if(p===hero())cone(p.x,p.y+3.6+Math.sin(s.t*5)*0.12,p.z,0.3,0.5,[1,0.85,0.2]);
}
function foeMesh(e){
  var ec=hex((ELEM[e.elem]||ELEM.volt).color),sc=e.scale;
  var body=e.hurtT>0?[1,0.5,0.5]:shade(ec,0.85);
  var P57=an57(e,e.x,e.y,e.z,{face:e.face,attack:e.atkCd>1.2,crouch:e.atkCd>1.2});
  var fx=Math.sin(e.face),fz=Math.cos(e.face),ex=-fz,ez=fx;
  if(e.kind==='boss'){
    var J=rig57(e.x,e.y,e.z,e.face,P57,2.6);
    limbPair57(J,shade(hex('#4c1d95'),0.7),hex('#4c1d95'),0.85,-e.face);
    box(J.torso[0],e.y+0.9,J.torso[2],3.4,3.6*P57.squash,2.2,
      shade(hex('#4c1d95'),e.hurtT>0?1.5:1),-e.face);
    box(J.head[0],e.y+3.6*P57.squash,J.head[2],1.8,1.5,1.6,hex('#312e81'),-e.face);
    cone(J.head[0]-1,e.y+4.9,J.head[2],0.45,1.6,hex('#c4b5fd'));
    cone(J.head[0]+1,e.y+4.9,J.head[2],0.45,1.6,hex('#c4b5fd'));
    var coreCol=e.shieldElem?hex(ELEM[e.shieldElem].color):hex('#e9d5ff');
    sphere(e.x+fx*1.25,e.y+2.4+P57.breath*0.1,e.z+fz*1.25,
      0.85+P57.atk*0.25,coreCol,1);
    sphere(e.x,e.y+6.4+Math.sin(s.t*2.2)*0.3,e.z,0.55,hex('#facc15'),1);
  }else if(e.kind==='Frost Golem'){
    var J2=rig57(e.x,e.y,e.z,e.face,P57,1.35*sc);
    limbPair57(J2,shade(body,0.7),shade(body,0.8),0.5*sc,-e.face);
    box(J2.torso[0],e.y+0.35*sc,J2.torso[2],1.7*sc,1.9*sc*P57.squash,1.1*sc,body,-e.face);
    sphere(J2.head[0],J2.head[1]+0.35*sc,J2.head[2],0.55*sc,shade(ec,1.15),1);
    cone(J2.head[0],J2.head[1]+0.75*sc,J2.head[2],0.4*sc,0.9*sc,hex('#e0f2fe'));
  }else if(e.kind==='Tide Wisp'||e.kind==='Volt Sprite'){
    var hov=1.3+Math.sin(P57.ph)*0.18+P57.breath*0.12;
    sphere(e.x+fx*P57.lean*0.4,e.y+hov,e.z+fz*P57.lean*0.4,0.62*sc,body,1.15*P57.squash);
    cone(e.x,e.y+hov+0.55,e.z,0.4*sc,0.9*sc,ec);
    sphere(e.x+fx*0.5,e.y+hov+0.15,e.z+fz*0.5,0.16,[0.05,0.05,0.1],1);
    sphere(e.x-fx*0.3+ex*Math.sin(P57.ph)*0.4,e.y+hov-0.55,
      e.z-fz*0.3+ez*Math.sin(P57.ph)*0.4,0.22*sc,ec,1.3); /* trailing wisp */
  }else{ /* blob: hop + squash */
    var hop=Math.abs(Math.sin(P57.ph))*0.5*P57.mv;
    sphere(e.x,e.y+0.75*sc*P57.squash+hop,e.z,0.85*sc*(2-P57.squash),body,P57.squash);
    sphere(e.x+fx*0.62,e.y+1.0*sc+hop,e.z+fz*0.62,0.2,[0.08,0.08,0.12],1);
    cone(e.x,e.y+1.45*sc*P57.squash+hop,e.z,0.3*sc,0.7*sc,ec);
  }
  if(e.aura)sphere(e.x,e.y+2.9*sc+Math.sin(s.t*3)*0.12,e.z,0.3,hex(ELEM[e.aura].color),1);
  if(e.frozen>0)box(e.x,e.y,e.z,1.9*sc,2.4*sc,1.9*sc,[0.75,0.95,1],0.4);
}
function buildScene(){
  verts=[];
  /* starlit valley ground tiles */
  for(var gx=-72;gx<72;gx+=8)for(var gz=-78;gz<42;gz+=8){
    var cx=gx+4,cz=gz+4;
    if(dist(cx,cz,0,-6)>78)continue;
    var h=baseY(cx,cz);
    var tone=((gx/8+gz/8)%2===0)?'#14532d':'#166534';
    if(dist(cx,cz,ARENA.x,ARENA.z)<ARENA.r+3)tone='#3b0764';
    box(cx,h-1.4,cz,8.1,1.4,8.1,hex(tone),0);
  }
  /* polish: fireflies, glowing flowers, arena rune ring */
  for(var ff=0;ff<34;ff++){var fa=ff*2.399,fr=8+(ff*19)%58;
    sphere(Math.sin(fa)*fr+Math.sin(s.t*0.7+ff*1.3)*1.6,
      1.1+((ff*11)%26)/10+Math.sin(s.t*1.9+ff)*0.35,
      -6+Math.cos(fa)*fr,0.13,hex(ff%3?'#fde68a':'#a5f3fc'),1);}
  for(var fl=0;fl<44;fl++){var la2=fl*2.399,lr2=6+(fl*23)%62;
    var flx=Math.sin(la2)*lr2,flz=-6+Math.cos(la2)*lr2;
    if(dist(flx,flz,ARENA.x,ARENA.z)<ARENA.r+2)continue;
    sphere(flx,baseY(flx,flz)+0.32,flz,0.2,
      hex(['#f472b6','#a78bfa','#67e8f9','#facc15'][fl%4]),0.8);}
  for(var rn=0;rn<20;rn++){var ra2=rn/20*6.283+s.t*0.25;
    box(ARENA.x+Math.sin(ra2)*(ARENA.r-1.2),1.45,ARENA.z+Math.cos(ra2)*(ARENA.r-1.2),
        1.1,0.22,0.4,hex(rn%2?'#e879f9':'#facc15'),-ra2);}
  /* river */
  for(var rz=34;rz>-24;rz-=6)box(-14+Math.sin(rz*0.14)*4,0.06,rz,4.6,0.14,6.2,hex('#0369a1'),0);
  /* trees, rocks, crystals, mountains, stars, moon */
  for(var i=0;i<46;i++){
    var a=i*2.399,rr=18+(i*13)%52;
    var tx=Math.sin(a)*rr,tz=-6+Math.cos(a)*rr;
    if(dist(tx,tz,ARENA.x,ARENA.z)<ARENA.r+5)continue;
    if(CHESTS.some(function(c){return dist(tx,tz,c.x,c.z)<6}))continue;
    var ty=groundY(tx,tz);
    if(i%5===4){cone(tx,ty,tz,1.3,2.6,hex('#67e8f9'));}
    else if(i%3===2){sphere(tx,ty+0.5,tz,1.1+(i%4)*0.3,hex('#475569'),0.75);}
    else{box(tx,ty,tz,0.55,1.8,0.55,hex('#78350f'),0);
      cone(tx,ty+1.5,tz,1.9,3.6,hex('#065f46'));
      cone(tx,ty+3.4,tz,1.35,2.7,hex('#047857'));}
  }
  for(var m=0;m<12;m++){
    var ma=m/12*6.283,mx=Math.sin(ma)*105,mz=-6+Math.cos(ma)*105;
    cone(mx,-4,mz,26,34+(m%4)*8,hex('#1e293b'));
    cone(mx,24+(m%4)*8,mz,9,11,hex('#e2e8f0'));
  }
  for(var st=0;st<70;st++){
    var sa=st*2.399,sr=120+(st%5)*14;
    sphere(Math.sin(sa)*sr,38+(st*7)%46,-6+Math.cos(sa)*sr,0.55,[1,1,0.9],1);
  }
  sphere(58,52,-95,7,[0.98,0.97,0.88],1);
  /* climbable spires with glowing handholds */
  SPIRES.forEach(function(sp){
    cone(sp.x,-0.5,sp.z,sp.r+2.4,sp.top+0.5,hex('#57534e'));
    box(sp.x,sp.top-0.35,sp.z,sp.r*2+1,0.4,sp.r*2+1,hex('#78716c'),0.4);
    for(var hh=1;hh<sp.top;hh+=1.4){
      var ha=hh*1.7;
      sphere(sp.x+Math.sin(ha)*(sp.r+0.7),hh,sp.z+Math.cos(ha)*(sp.r+0.7),0.26,hex('#facc15'),1);
    }
  });
  /* domain arena: ring pillars, arch gate, seal */
  for(var pi=0;pi<14;pi++){
    var pa=pi/14*6.283,px=ARENA.x+Math.sin(pa)*ARENA.r,pz=ARENA.z+Math.cos(pa)*ARENA.r;
    box(px,1.2,pz,1.2,8.5,1.2,hex('#312e81'),-pa);
    sphere(px,10.2,pz,0.62,hex(s.phase==='boss'?'#f472b6':'#a78bfa'),1);
  }
  box(GATE.x-3.4,0.6,GATE.z,1.1,9.5,1.1,hex('#4c1d95'),0);
  box(GATE.x+3.4,0.6,GATE.z,1.1,9.5,1.1,hex('#4c1d95'),0);
  box(GATE.x,9.6,GATE.z,8.6,1.2,1.2,hex('#6d28d9'),0);
  sphere(GATE.x,11.4+Math.sin(s.t*2)*0.25,GATE.z,0.8,hex('#facc15'),1);
  if(s.phase==='explore'&&s.chestsOpened<2)
    box(GATE.x,0.6,GATE.z,5.8,8.6,0.35,hex('#7c3aed'),0); /* seal wall */
  /* telegraph circles */
  telegraphs.forEach(function(tg){
    var pulse=0.75+0.25*Math.sin(s.t*16);
    box(tg.x,tg.y,tg.z,tg.r*2*pulse,0.12,tg.r*2*pulse,
      hex(tg.kind==='meteor'?'#f97316':'#a855f7'),s.t*2);
  });
  /* chests */
  CHESTS.forEach(function(c){
    box(c.x,c.y,c.z,1.7,1.0,1.15,hex('#92400e'),0.3);
    box(c.x,c.y+(c.opened?1.15:0.95),c.z-(c.opened?0.45:0),1.8,0.42,1.25,
      hex(c.opened?'#b45309':'#f59e0b'),0.3);
    sphere(c.x,c.y+1.75+Math.sin(s.t*3)*0.14,c.z,0.3,
      hex(c.opened?'#78716c':'#fde047'),1);
  });
  enemies.forEach(function(e){if(!e.dead)foeMesh(e)});
  if(!boss.dead)foeMesh(boss);
  party.forEach(function(p){if(p.unlocked&&!p.dead)heroMesh(p)});
  particles.forEach(function(p){sphere(p.x,p.y,p.z,p.size,hex(p.color),1)});
  gfxScene56();
}
var lastMVP=null;
function matMVP(){
  var h=hero();
  var camX=h.x-Math.sin(s.camYaw)*14.5,
      camZ=h.z-Math.cos(s.camYaw)*14.5,
      camY=h.y+8.8+(s.shake>0?Math.sin(s.t*70)*s.shake*0.7:0);
  GFX.cam=[camX,camY,camZ];
  var tx=h.x+Math.sin(s.camYaw)*7,ty=h.y+2.0,tz=h.z+Math.cos(s.camYaw)*7;
  var zx=camX-tx,zy=camY-ty,zz=camZ-tz,zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
  var xx=zz,xy=0,xz=-zx,xl=Math.hypot(xx,xz)||1;xx/=xl;xz/=xl;
  var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  var f=1/Math.tan(0.62),asp=960/600,near=0.1,far=380;
  var P=[f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0];
  var V=[xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
    -(xx*camX+xy*camY+xz*camZ),-(yx*camX+yy*camY+yz*camZ),-(zx*camX+zy*camY+zz*camZ),1];
  var M=new Array(16);
  for(var c=0;c<4;c++)for(var r=0;r<4;r++){
    M[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];}
  lastMVP=M;return M;
}
function project(x,y,z){
  if(!lastMVP)return null;var M=lastMVP;
  var cx=M[0]*x+M[4]*y+M[8]*z+M[12],cy=M[1]*x+M[5]*y+M[9]*z+M[13],
      cw=M[3]*x+M[7]*y+M[11]*z+M[15];
  if(cw<=0.1)return null;
  return{x:(cx/cw*0.5+0.5)*W,y:(0.5-cy/cw*0.5)*H};
}
function drawGL(){
  if(!gl&&!initGL())return false;
  syncGLCanvas();
  gfxRefresh56();
  buildScene();
  gfxResize56();
  gl.clearColor(0.05,0.07,0.22,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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
function bar(x,y,w,h,frac,color){
  ctx.fillStyle='rgba(2,6,23,.78)';
  ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fill();
  ctx.fillStyle=color;
  if(frac>0){ctx.beginPath();
    ctx.roundRect(x+1.5,y+1.5,Math.max(3,(w-3)*clamp(frac,0,1)),h-3,(h-3)/2);ctx.fill();}
}
/* visual polish: vignette/fog/glow/particles (transparent HUD, scene stays visible) */
function polishQ(){
  if(!ctx||!gl||!GFX.post)return;
  try{
    ctx.save();
    var tg=ctx.createLinearGradient(0,0,0,H*0.42);
    tg.addColorStop(0,'rgba(167,139,250,0.16)');tg.addColorStop(1,'rgba(167,139,250,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W,H*0.42);
    var bg=ctx.createLinearGradient(0,H*0.72,0,H);
    bg.addColorStop(0,'rgba(5,4,24,0)');bg.addColorStop(1,'rgba(5,4,24,0.20)');
    ctx.fillStyle=bg;ctx.fillRect(0,H*0.72,W,H*0.28);
    var sg=ctx.createRadialGradient(W*0.82,H*0.13,4,W*0.82,H*0.13,W*0.30);
    sg.addColorStop(0,'rgba(167,139,250,0.22)');sg.addColorStop(1,'rgba(167,139,250,0)');
    ctx.fillStyle=sg;ctx.fillRect(0,0,W,H*0.55);
    var vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.74);
    vg.addColorStop(0,'rgba(5,4,24,0)');vg.addColorStop(0.72,'rgba(5,4,24,0.161)');
    vg.addColorStop(1,'rgba(5,4,24,0.460)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    for(var i=0;i<Math.round(42*GFX.particles);i++){
      var sp=5+(i%5)*3.2, ph=i*137.5;
      var px=((ph+s.t*sp)%(W+48))-24;
      var py=H-(((i*89+s.t*(9+(i%4)*4))%(H+30)));
      var tw=0.35+0.65*Math.abs(Math.sin(s.t*1.7+i*1.31));
      ctx.globalAlpha=0.16+0.5*tw;
      ctx.fillStyle=i%4===0?'#ffffff':'rgba(253,224,71,1)';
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
  if(!gl){ctx.fillStyle='#1e1b4b';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff';ctx.font='900 28px Arial';ctx.textAlign='center';
    ctx.fillText('Star Dungeon needs WebGL for its 3D valley.',W/2,H/2);ctx.textAlign='left';}
  polishQ();
  var h=hero(),obj=objective();
  /* objective banner */
  ctx.fillStyle='rgba(15,10,40,.78)';
  ctx.beginPath();ctx.roundRect(16,14,600,74,16);ctx.fill();
  ctx.fillStyle='#fde68a';ctx.font='900 24px Arial';ctx.textAlign='left';
  ctx.fillText('★ Star Dungeon — co-op action RPG',32,46);
  ctx.fillStyle='#e0e7ff';ctx.font='700 17px Arial';
  ctx.fillText(obj.text,32,72);
  /* shards + timer */
  ctx.fillStyle='rgba(15,10,40,.78)';
  ctx.beginPath();ctx.roundRect(632,14,150,74,16);ctx.fill();
  ctx.fillStyle='#facc15';ctx.font='900 21px Arial';
  ctx.fillText('★ '+s.shards+' shards',646,46);
  ctx.fillStyle='#cbd5e1';ctx.font='700 16px Arial';
  ctx.fillText('⏱ '+Math.floor(Math.max(0,s.timer)/60)+':'+
    String(Math.floor(Math.max(0,s.timer)%60)).padStart(2,'0')+
    ' · reactions '+s.reactions,646,72);
  /* minimap */
  var mmx=W-92,mmy=140,mmr=72;
  ctx.fillStyle='rgba(15,10,40,.82)';
  ctx.beginPath();ctx.arc(mmx,mmy,mmr+8,0,6.29);ctx.fill();
  ctx.strokeStyle='#7c3aed';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(mmx,mmy,mmr,0,6.29);ctx.stroke();
  function dot(x,z,color,r){
    var dx=(x-h.x)/95*mmr,dz=(z-h.z)/95*mmr;
    var dl=Math.hypot(dx,dz);if(dl>mmr-4){dx*= (mmr-4)/dl;dz*=(mmr-4)/dl;}
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(mmx+dx,mmy+dz,r,0,6.29);ctx.fill();
  }
  dot(ARENA.x,ARENA.z,'#a78bfa',9);
  CHESTS.forEach(function(c){if(!c.opened)dot(c.x,c.z,'#facc15',5);});
  enemies.forEach(function(e){if(!e.dead)dot(e.x,e.z,'#f87171',3.5);});
  if(boss.active&&!boss.dead)dot(boss.x,boss.z,'#e879f9',7);
  party.forEach(function(p){if(p.unlocked&&p!==h&&!p.dead)dot(p.x,p.z,'#4ade80',4);});
  ctx.save();ctx.translate(mmx,mmy);ctx.rotate(-s.camYaw+Math.PI);
  ctx.fillStyle='#fff';ctx.beginPath();
  ctx.moveTo(0,-9);ctx.lineTo(6,7);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();
  ctx.restore();
  ctx.fillStyle='#cbd5e1';ctx.font='700 12px Arial';ctx.textAlign='center';
  ctx.fillText('MAP · gold=chest',mmx,mmy+mmr+22);ctx.textAlign='left';
  /* party cards */
  party.forEach(function(p,i){
    var y=104+i*76;
    ctx.fillStyle=p===h?'rgba(124,58,237,.88)':'rgba(15,10,40,.78)';
    ctx.beginPath();ctx.roundRect(16,y,196,66,14);ctx.fill();
    ctx.fillStyle=ELEM[p.elem].color;
    ctx.beginPath();ctx.arc(44,y+26,15,0,6.29);ctx.fill();
    ctx.fillStyle='#111827';ctx.font='900 17px Arial';ctx.textAlign='center';
    ctx.fillText(String(i+1),44,y+32);ctx.textAlign='left';
    ctx.fillStyle='#fff';ctx.font='900 17px Arial';
    ctx.fillText(p.unlocked?p.name:'???',68,y+24);
    ctx.font='700 12px Arial';ctx.fillStyle='#cbd5e1';
    ctx.fillText(!p.unlocked?('Locked · '+p.unlockCost+' shards / chest'):
      p.dead?'DOWN — open a chest':
      (p===h?'YOU · ':'BOT · ')+ELEM[p.elem].name+' '+p.role.split(' ')[1],68,y+41);
    if(p.unlocked){bar(68,y+48,128,8,p.hp/p.maxHp,p.hp/p.maxHp>0.3?'#4ade80':'#f87171');
      bar(68,y+58,128,5,p.energy/100,'#facc15');}
  });
  /* boss bar */
  if(boss.active&&!boss.dead){
    ctx.fillStyle='rgba(40,5,50,.85)';
    ctx.beginPath();ctx.roundRect(W/2-270,96,540,54,14);ctx.fill();
    ctx.fillStyle='#f5d0fe';ctx.font='900 19px Arial';ctx.textAlign='center';
    ctx.fillText('Astral Warden — Phase '+boss.phase+'/3'+
      (boss.shieldElem?' · '+ELEM[boss.shieldElem].name+' shield':''),W/2,120);
    ctx.textAlign='left';bar(W/2-250,128,500,13,boss.hp/boss.maxHp,'#e879f9');
  }
  /* bottom: HP / energy / stamina + skills */
  ctx.fillStyle='rgba(15,10,40,.82)';
  ctx.beginPath();ctx.roundRect(16,H-96,470,82,16);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='900 19px Arial';
  ctx.fillText(h.name+' · '+h.role+' ('+ELEM[h.elem].name+')',32,H-66);
  bar(32,H-56,300,15,h.hp/h.maxHp,'#4ade80');
  ctx.fillStyle='#dcfce7';ctx.font='800 13px Arial';
  ctx.fillText(Math.ceil(h.hp)+' / '+h.maxHp,340,H-44);
  bar(32,H-36,300,10,h.energy/100,'#facc15');
  ctx.fillStyle='#fef9c3';ctx.fillText('Energy '+Math.floor(h.energy)+'/100',340,H-27);
  bar(32,H-22,300,8,s.stamina/100,'#38bdf8');
  /* skill chips */
  [['Q',h.skillName,h.skillCd<=0?1:1-h.skillCd/5,'#38bdf8'],
   ['E',h.burstName,h.energy/100,h.energy>=60?'#facc15':'#64748b']].forEach(function(ch,i){
    var x=502+i*196;
    ctx.fillStyle='rgba(15,10,40,.82)';
    ctx.beginPath();ctx.roundRect(x,H-96,184,82,16);ctx.fill();
    ctx.fillStyle=ch[3];ctx.font='900 26px Arial';ctx.fillText(ch[0],x+16,H-58);
    ctx.fillStyle='#fff';ctx.font='800 15px Arial';ctx.fillText(ch[1],x+52,H-60);
    ctx.fillStyle='#cbd5e1';ctx.font='700 12px Arial';
    ctx.fillText(i===0?(h.skillCd>0?'Cooldown '+h.skillCd.toFixed(1)+'s':'Ready — AoE skill')
      :(h.energy>=60?'READY — burst!':'Needs 60 energy'),x+52,H-42);
    bar(x+16,H-32,152,9,ch[2],ch[3]);
  });
  ctx.fillStyle='rgba(255,255,255,.94)';ctx.font='700 13px Arial';
  ctx.fillText('WASD move · Shift sprint · Space jump · push spires to climb · Click/J attack · Q skill · E burst · F chest · 1-4 switch · C unlocks · ←/→ camera',16,H-106);
  /* world labels: BOT companions, chests, foes, floaters */
  function underHUD(x,y){return y<98||y>H-112||(x<222&&y<420)||(x>W-230&&y<300);}
  ctx.textAlign='center';
  party.forEach(function(p){
    if(p===h||!p.unlocked||p.dead)return;
    var pt=project(p.x,p.y+3.4,p.z);if(!pt||underHUD(pt.x,pt.y))return;
    ctx.font='800 13px Arial';ctx.fillStyle='rgba(10,10,30,.65)';
    var label='BOT '+p.name;
    ctx.fillRect(pt.x-ctx.measureText(label).width/2-6,pt.y-14,
      ctx.measureText(label).width+12,19);
    ctx.fillStyle='#bbf7d0';ctx.fillText(label,pt.x,pt.y);
  });
  CHESTS.forEach(function(c){
    if(c.opened)return;var pt=project(c.x,c.y+2.5,c.z);if(!pt||underHUD(pt.x,pt.y))return;
    ctx.font='900 15px Arial';ctx.fillStyle='#fde047';
    ctx.fillText('★ CHEST',pt.x,pt.y);
  });
  allFoes().forEach(function(e){
    var pt=project(e.x,e.y+3.1*e.scale,e.z);if(!pt||underHUD(pt.x,pt.y))return;
    ctx.fillStyle='rgba(10,10,30,.6)';ctx.fillRect(pt.x-34,pt.y-9,68,8);
    ctx.fillStyle=e.aura?ELEM[e.aura].color:'#f87171';
    ctx.fillRect(pt.x-33,pt.y-8,66*clamp(e.hp/e.maxHp,0,1),6);
    if(e.aura){ctx.font='800 11px Arial';ctx.fillStyle=ELEM[e.aura].color;
      ctx.fillText(ELEM[e.aura].name,pt.x,pt.y-13);}
  });
  floaters.forEach(function(fl){
    var pt=project(fl.x,fl.y,fl.z);if(!pt)return;
    ctx.font=fl.big?'900 22px Arial':'800 16px Arial';
    ctx.fillStyle=fl.color;ctx.fillText(fl.text,pt.x,pt.y);
  });
  ctx.textAlign='left';
  /* message */
  if(s.msgT>0&&s.msg){
    ctx.textAlign='center';ctx.font='900 24px Arial';
    var tw=Math.min(W-60,ctx.measureText(s.msg).width+44);
    ctx.fillStyle='rgba(15,10,40,.8)';
    ctx.beginPath();ctx.roundRect(W/2-tw/2,158,tw,46,14);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillText(s.msg,W/2,189);ctx.textAlign='left';
  }
  /* wish-free unlock screen */
  if(s.unlockScreen){
    ctx.fillStyle='rgba(8,6,28,.92)';
    ctx.beginPath();ctx.roundRect(90,70,W-180,H-150,24);ctx.fill();
    ctx.strokeStyle='#7c3aed';ctx.lineWidth=3;ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#fde68a';ctx.font='900 32px Arial';
    ctx.fillText('Hero Unlocks — earned by playing, no wishes',W/2,122);
    ctx.fillStyle='#e0e7ff';ctx.font='700 18px Arial';
    ctx.fillText('Star Shards: ★ '+s.shards+' · Defeat foes (+8/+14) and open chests (+20). Press U to unlock the next hero, C to close.',W/2,152);
    party.forEach(function(p,i){
      var x=140+i*185,y=185;
      ctx.fillStyle=p.unlocked?'rgba(124,58,237,.55)':'rgba(30,27,75,.9)';
      ctx.beginPath();ctx.roundRect(x,y,165,250,18);ctx.fill();
      ctx.fillStyle=p.unlocked?ELEM[p.elem].color:'#475569';
      ctx.beginPath();ctx.arc(x+82,y+62,40,0,6.29);ctx.fill();
      ctx.fillStyle='#111827';ctx.font='900 34px Arial';
      ctx.fillText(p.unlocked?p.name[0]:'?',x+82,y+74);
      ctx.fillStyle='#fff';ctx.font='900 22px Arial';
      ctx.fillText(p.unlocked?p.name:'Locked hero',x+82,y+132);
      ctx.font='700 15px Arial';ctx.fillStyle=ELEM[p.elem].color;
      ctx.fillText(ELEM[p.elem].name+' · '+p.role,x+82,y+156);
      ctx.fillStyle='#cbd5e1';ctx.font='700 13px Arial';
      ctx.fillText('Q '+p.skillName,x+82,y+182);
      ctx.fillText('E '+p.burstName,x+82,y+202);
      ctx.font='900 16px Arial';
      ctx.fillStyle=p.unlocked?'#4ade80':'#facc15';
      ctx.fillText(p.unlocked?'✓ UNLOCKED (key '+(i+1)+')':
        p.unlockCost+' ★ or their chest',x+82,y+232);
      if(!p.unlocked)bar(x+18,y+240,129,7,clamp(s.shards/p.unlockCost,0,1),'#facc15');
    });
    ctx.textAlign='left';
  }
  if(s.over){
    ctx.fillStyle='rgba(8,6,28,.72)';ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.fillStyle=s.won?'#fde047':'#fca5a5';
    ctx.font='900 48px Arial';
    ctx.fillText(s.won?'★ DUNGEON CLEARED!':'PARTY FALLEN',W/2,H/2-16);
    ctx.fillStyle='#fff';ctx.font='800 21px Arial';
    ctx.fillText(s.msg,W/2,H/2+28);
    ctx.fillText('Shards '+s.shards+' · Chests '+s.chestsOpened+'/3 · Reactions '+
      s.reactions+' · Heroes unlocked '+party.filter(function(p){return p.unlocked}).length+'/4',
      W/2,H/2+64);
    ctx.textAlign='left';
  }
}
party.forEach(function(p){p.y=groundY(p.x,p.z)});
hud('Star Dungeon — open 2 chests to unlock Vex & Fenn (no wishes), then face the Astral Warden. WASD move, 1-4 switch heroes.');
return {
  step:step,
  draw:function(){drawGL();drawHUD();},
  state:function(){var h=hero(),obj=objective();return{
    over:s.over,won:s.won,phase:s.phase,objective:obj.text,
    target:{kind:obj.kind,x:obj.x,z:obj.z},
    active:active,activeName:h.name,
    unlocked:party.filter(function(p){return p.unlocked}).length,
    partyHp:party.map(function(p){return Math.round(p.hp)}),
    player:{x:Math.round(h.x*10)/10,z:Math.round(h.z*10)/10,
      y:Math.round(h.y*10)/10,hp:Math.round(h.hp),energy:Math.round(h.energy)},
    camYaw:s.camYaw,stamina:Math.round(s.stamina),shards:s.shards,
    chests:s.chestsOpened,reactions:s.reactions,kills:s.kills,
    enemiesAlive:enemies.filter(function(e){return !e.dead}).length,
    bossHp:Math.round(boss.hp),bossPhase:boss.phase,bossActive:boss.active,
    unlockScreen:s.unlockScreen,webgl:!!gl};}
};
}};
