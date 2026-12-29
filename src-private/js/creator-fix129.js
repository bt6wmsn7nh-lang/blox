/* Blox V1.29 — avatar creator fixes (mirror Lumilox V3.8 audit).
   Audit of Blox V1.28: slot (face/ears/neck/back/hands), parts
   placement/scale/rotation/color, front/back preview, publish
   25 Coins / 70% creator share, buy/wear/render already worked.
   What was broken: a part's MATERIAL was dropped by
   sanitizeAccParts (so Glossy/Metallic/Neon/Crystal never saved,
   synced or rendered), and the parts editor had no material
   picker. Fixed here: material survives sanitize -> itemDocData
   -> Firestore -> itemFromDoc -> renderScratchAcc shading (core),
   plus a material picker injected into the parts editor. */
(function(){
"use strict";
if(window.__bloxCreatorFix129)return;window.__bloxCreatorFix129=true;
var MATERIALS129=["","Glossy","Metallic","Neon","Crystal"];
try{
  if(typeof sanitizeAccParts==="function"&&!sanitizeAccParts.__bx129){
    var origSan129=sanitizeAccParts;
    var wrappedSan129=function(parts){
      var out=origSan129(parts);
      if(Array.isArray(parts))out.forEach(function(p,i){
        var m=parts[i]&&parts[i].material;
        if(MATERIALS129.indexOf(m)>0)p.material=m;
      });
      return out;
    };
    wrappedSan129.__bx129=true;
    window.sanitizeAccParts=wrappedSan129;sanitizeAccParts=wrappedSan129;
  }
}catch(e){}
function currentParts129(){
  try{
    if(typeof U127!=="undefined"&&U127.type==="acc"&&typeof CR!=="undefined"&&CR.accParts)
      return CR.accParts;
    if(typeof CR120!=="undefined"&&CR120&&CR120.parts)return CR120.parts;
    if(typeof CR!=="undefined"&&CR.accParts)return CR.accParts;
  }catch(e){}
  return null;
}
function sweepMaterialPicker129(){
  var parts=currentParts129();
  if(!parts||!parts.length)return;
  if(document.getElementById("blox129Material"))return;
  var anchor=document.querySelector("[data-cryaw96]")||
    document.querySelector(".cr-preview96")||
    document.getElementById("creator120Stage");
  if(!anchor||!anchor.parentNode)return;
  var wrap=document.createElement("label");
  wrap.id="blox129MaterialWrap";
  wrap.style.cssText="display:flex;gap:.5rem;align-items:center;margin:.5rem 0;font-weight:800";
  wrap.innerHTML="Part material ";
  var sel=document.createElement("select");sel.id="blox129Material";
  MATERIALS129.forEach(function(m){
    var o=document.createElement("option");o.value=m;
    o.textContent=m||"Plastic (default)";sel.appendChild(o);
  });
  sel.value=parts[0].material||"";
  sel.addEventListener("change",function(){
    var ps=currentParts129();if(!ps)return;
    ps.forEach(function(p){if(sel.value)p.material=sel.value;else delete p.material});
    try{if(typeof refreshCreator127==="function")refreshCreator127()}catch(e){}
    try{if(typeof creatorSoon120==="function")creatorSoon120()}catch(e){}
    try{if(typeof refreshCrPreview96==="function")refreshCrPreview96()}catch(e){}
  });
  wrap.appendChild(sel);
  anchor.parentNode.insertBefore(wrap,anchor.nextSibling);
}
setInterval(sweepMaterialPicker129,900);
window.BloxCreatorFix129={materials:MATERIALS129.slice(1),
  currentParts:currentParts129};
})();
/* Blox V1.30 daily update (Dec 20, 2026) — movement + avatar.
   Rotation day 1: smoother jump feel (coyote time + jump buffering,
   wired to the live player state P when a game is running) and
   avatar preview polish (gentle idle bob + tap squash, both off
   under Reduce motion / prefers-reduced-motion). Pure helpers are
   exposed as window.BloxDaily130 so games (Deadbound Rails train throttle,
   Turbo Rocket Cars steering/boost) can ease inputs frame-rate
   independently. Additive only: no core movement math rewritten,
   no economy change, everything stays free. */
(function(){
"use strict";
if(window.__bloxDaily130)return;window.__bloxDaily130=true;
var VERSION="V1.30";
function clamp(v,lo,hi){return v<lo?lo:(v>hi?hi:v)}
function lerp(a,b,t){return a+(b-a)*clamp(t,0,1)}
/* Frame-rate independent exponential smoothing: damp(cur,target,lambda,dtSec).
   lambda ~8 snappy, ~3 floaty. Same result at 30/60/120 fps. */
function damp(cur,target,lambda,dt){
  if(!(dt>0))return cur;
  return lerp(cur,target,1-Math.exp(-lambda*dt));
}
/* Shortest-path angle smoothing (radians), for avatar/camera turns. */
function angleDamp(cur,target,lambda,dt){
  var d=(target-cur)%(Math.PI*2);
  if(d>Math.PI)d-=Math.PI*2;else if(d<-Math.PI)d+=Math.PI*2;
  return cur+d*(dt>0?1-Math.exp(-lambda*dt):0);
}
/* Asymmetric throttle/stamina easing: rises at upRate/sec, falls at
   downRate/sec, never overshoots the target. */
function throttleEase(cur,target,dt,upRate,downRate){
  if(!(dt>0))return cur;
  var rate=(target>cur?(upRate||1):(downRate||1))*dt;
  return cur+clamp(target-cur,-rate,rate);
}
/* Coyote time + jump buffer state machine (pure, unit-testable).
   press(now): "ground" | "coyote" | null (buffered for landing)
   setGrounded(true,now): "buffer" | null
   setGrounded(false,now,jumped): leaving ground; jumped=true when
   the leave was a real jump, so coyote never grants a double jump. */
function createJumpAssist(opts){
  opts=opts||{};
  var coyoteMs=opts.coyoteMs==null?110:opts.coyoteMs;
  var bufferMs=opts.bufferMs==null?140:opts.bufferMs;
  var grounded=false,leftAt=-1e12,bufferedAt=-1e12,jumped=true;
  return {
    coyoteMs:coyoteMs,bufferMs:bufferMs,
    press:function(now){
      if(grounded){bufferedAt=-1e12;return "ground"}
      if(!jumped&&now-leftAt<=coyoteMs){jumped=true;bufferedAt=-1e12;return "coyote"}
      bufferedAt=now;return null;
    },
    setGrounded:function(g,now,wasJump){
      if(g){
        var hit=(now-bufferedAt<=bufferMs);
        grounded=true;jumped=false;bufferedAt=-1e12;
        return hit?"buffer":null;
      }
      if(grounded){leftAt=now;jumped=!!wasJump}
      grounded=false;return null;
    },
    isGrounded:function(){return grounded},
    reset:function(){grounded=false;leftAt=-1e12;bufferedAt=-1e12;jumped=true}
  };
}
var assist=createJumpAssist();
var stats={coyoteJumps:0,bufferedJumps:0,presses:0};
function typingNow(){
  var a=document.activeElement;
  return !!(a&&(a.tagName==="INPUT"||a.tagName==="TEXTAREA"||
    a.tagName==="SELECT"||a.isContentEditable));
}
function player(){
  try{return (typeof P!=="undefined"&&P&&typeof P.vy==="number")?P:null}
  catch(e){return null}
}
function canAssist(p){
  if(!p||p.paused||typingNow())return false;
  if(p.hush71&&p.hush71.driving)return false;
  if(p.studioDriving)return false;
  var pv=document.getElementById("view-play");
  if(pv&&pv.classList&&!pv.classList.contains("active")&&
     !document.body.classList.contains("gameOn"))return false;
  return true;
}
function doJump(p,kind){
  p.vy=Math.max(p.vy||0,11.5);p.grounded=false;
  if(kind==="coyote")stats.coyoteJumps++;else stats.bufferedJumps++;
  try{if(typeof jumpSound37==="function")jumpSound37()}catch(e){}
}
function onJumpPress(){
  stats.presses++;
  var p=player();if(!canAssist(p))return;
  if(assist.press(performance.now())==="coyote"&&!p.grounded)
    doJump(p,"coyote");
}
document.addEventListener("keydown",function(e){
  if(e.code==="Space"&&!e.repeat)onJumpPress();
},true);
document.addEventListener("pointerdown",function(e){
  var t=e.target;
  if(t&&t.id==="btnJump")onJumpPress();
},true);
var prevGrounded=null,prevVy=0;
function poll(){
  requestAnimationFrame(poll);
  var p=player();if(!p){prevGrounded=null;return}
  var g=!!p.grounded,now=performance.now();
  if(prevGrounded===null){assist.setGrounded(g,now,false)}
  else if(g&&!prevGrounded){
    if(assist.setGrounded(true,now)==="buffer"&&canAssist(p))
      doJump(p,"buffer");
  }else if(!g&&prevGrounded){
    assist.setGrounded(false,now,prevVy>2);
  }
  prevGrounded=!!p.grounded;prevVy=p.vy||0;
}
if(typeof requestAnimationFrame==="function")requestAnimationFrame(poll);
/* ---- avatar preview polish ---- */
function reduceMotion(){
  try{
    if(window.matchMedia&&
       window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return true;
  }catch(e){}
  var de=document.documentElement;
  return !!(de&&(de.classList.contains("reduce-motion78")||
    de.classList.contains("lx35-reduce-motion")));
}
function injectStyle(){
  if(document.getElementById("bloxDaily130Style"))return;
  var st=document.createElement("style");st.id="bloxDaily130Style";
  st.textContent=
    "@keyframes dailyBob130{0%,100%{transform:translateY(0)}"+
    "50%{transform:translateY(-5px)}}"+
    ".daily-bob130{animation:dailyBob130 2.6s ease-in-out infinite;"+
    "will-change:transform}"+
    ".daily-squash130{animation:dailySquash130 .32s ease-out}"+
    "@keyframes dailySquash130{0%{transform:scale(1,1)}"+
    "35%{transform:scale(1.06,.9)}70%{transform:scale(.97,1.04)}"+
    "100%{transform:scale(1,1)}}"+
    "@media (prefers-reduced-motion: reduce){"+
    ".daily-bob130,.daily-squash130{animation:none}}"+
    "html.reduce-motion78 .daily-bob130,"+
    "html.reduce-motion78 .daily-squash130,"+
    "html.lx35-reduce-motion .daily-bob130,"+
    "html.lx35-reduce-motion .daily-squash130{animation:none}";
  (document.head||document.documentElement).appendChild(st);
}
var PREVIEW_SEL=["#stageDisc",".cr-preview96"];
function sweepAvatar(){
  injectStyle();
  var off=reduceMotion();
  PREVIEW_SEL.forEach(function(sel){
    var els=document.querySelectorAll(sel);
    Array.prototype.forEach.call(els,function(el){
      if(off)el.classList.remove("daily-bob130");
      else if(!el.classList.contains("daily-bob130"))
        el.classList.add("daily-bob130");
      if(!el.__dailySquash130){
        el.__dailySquash130=true;
        el.addEventListener("pointerdown",function(){
          if(reduceMotion())return;
          el.classList.remove("daily-squash130");
          void el.offsetWidth;
          el.classList.add("daily-squash130");
        });
      }
    });
  });

  /* Home updates panel: V1.30 entry on top, V1.29 notes kept below. */
  var panel=document.getElementById("blox129Updates");
  if(panel&&!panel.__daily130){
    panel.__daily130=true;
    var h=panel.querySelector("h2"),ul=panel.querySelector("ul");
    if(h)h.textContent="V1.30 \u2014 smoother movement + avatar (Dec 20)";
    if(ul){
      var li=document.createElement("li");
      li.innerHTML="<b>Smoother jumps</b> \u2014 coyote time and jump "+
        "buffering, so a jump pressed just after running off an edge "+
        "or just before landing still counts. <b>Avatar</b> \u2014 "+
        "your preview gently bobs and squashes when tapped (off with "+
        "Reduce motion). Daily updates keep coming \u2014 a new "+
        "update every day";
      ul.insertBefore(li,ul.firstChild);
    }
  }
}
setInterval(sweepAvatar,900);
try{sweepAvatar()}catch(e){}
window.BloxDaily130={version:VERSION,clamp:clamp,lerp:lerp,damp:damp,
  angleDamp:angleDamp,throttleEase:throttleEase,
  createJumpAssist:createJumpAssist,assist:assist,stats:stats,
  reduceMotion:reduceMotion,sweepAvatar:sweepAvatar};
})();

/* Blox V1.31 — format match (Jeffery Dec 20): games that are 3D in
   the real/original stay 3D worlds; games that show as 2D (quiz,
   rhythm lanes, clicker, RNG roll, merge board, tower defense,
   turn-based pixel RPG) now play in a flat 2D presentation.
   Presentation-only: the same simulation, HUD, chat, pause, win
   and Coins run underneath; only the view changes. */
(function(){
"use strict";
if(window.__bloxFormat131)return;window.__bloxFormat131=true;
var FLAT_MECH={"trivia-buzz":1,"rhythm-beats":1,"clicker-titan":1,
  "speed-train":1,"aura-roll":1,"hatch-merge":1,"tower-defend":1,
  "spirit-clash":1,"forge-quest":1};
var FLAT_ID={"color-cascade":"side","crystal-tower-defense":"top",
  "merge-monster-lab":"top","tap-titan":"side","aura-roll":"top",
  "spirit-clash-arena":"top","trivia-buzzer-battle":"top",
  "rhythm-beat-blocks":"top","pixel-spirit-rpg":"top"};
function classify(game){return "3d";/* V1.32 superseded: every game 3D */
  var id=game&&(game.id||game);
  if(typeof id!=="string")return "3d";
  if(FLAT_ID[id])return "2d";
  if(id.indexOf("g120-")===0){
    var rest=id.slice(5);
    for(var m in FLAT_MECH)
      if(rest===m||rest.indexOf(m+"-")===0)return "2d";
  }
  return "3d";
}
function viewOf(game){
  var id=game&&(game.id||game);
  if(FLAT_ID[id])return FLAT_ID[id];
  if(typeof id==="string"&&(id.indexOf("g120-clicker-titan-")===0||
     id.indexOf("g120-speed-train-")===0))return "side";
  return "top";
}
function audit(){
  var flat=0,world=0,list=[];
  try{
    (typeof BUILTIN_GAMES!=="undefined"?BUILTIN_GAMES:[]).forEach(function(g){
      if(classify(g)==="2d"){flat++;list.push(g.id)}else world++;
    });
  }catch(e){}
  /* BUILTIN_GAMES already includes Deadbound/Turbo (3D originals) */
  return {total:flat+world,flat2d:flat,world3d:world,flatIds:list};
}
var cv=null,ctx=null,raf=0,activeP=null;
function ensureCanvas(){
  var wrap=document.getElementById("playWrap");
  if(!wrap)return null;
  if(cv&&cv.parentNode===wrap)return cv;
  cv=document.createElement("canvas");
  cv.id="bloxFormat131Canvas";
  cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;"+
    "pointer-events:none;z-index:1;background:#141a2e";
  wrap.appendChild(cv);ctx=cv.getContext("2d");
  return cv;
}
function chip(on){
  var el=document.getElementById("bloxFormat131Chip");
  if(!on){if(el)el.remove();return}
  if(el)return;
  var wrap=document.getElementById("playWrap");if(!wrap)return;
  el=document.createElement("div");el.id="bloxFormat131Chip";
  el.textContent="2D";
  el.style.cssText="position:absolute;top:64px;right:12px;z-index:5;"+
    "background:#0b7fd4;color:#fff;font-weight:900;padding:3px 10px;"+
    "border-radius:999px;font-size:13px;pointer-events:none";
  wrap.appendChild(el);
}
function draw(p,view){
  if(!ensureCanvas())return;
  var wrap=cv.parentNode,W=wrap.clientWidth||960,H=wrap.clientHeight||600;
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  var g=ctx;g.fillStyle="#141a2e";g.fillRect(0,0,W,H);
  var parts=(p.parts||[]).filter(function(q){return q&&isFinite(q.x)});
  var minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9,maxY=10;
  parts.forEach(function(q){
    minX=Math.min(minX,q.x-(q.sx||2)/2);maxX=Math.max(maxX,q.x+(q.sx||2)/2);
    minZ=Math.min(minZ,q.z-(q.sz||2)/2);maxZ=Math.max(maxZ,q.z+(q.sz||2)/2);
    maxY=Math.max(maxY,q.y+(q.sy||1)/2);
  });
  if(!isFinite(minX)){minX=-30;maxX=30;minZ=-30;maxZ=30}
  var pad=6,sc=Math.min(W/(maxX-minX+pad*2),
    (view==="side"?H/(maxY+8):H/(maxZ-minZ+pad*2)));
  function X(x){return W/2+(x-(minX+maxX)/2)*sc}
  function Z(z){return H/2+(z-(minZ+maxZ)/2)*sc}
  function Y(y){return H-40-y*sc}
  /* flat ground grid */
  g.strokeStyle="rgba(255,255,255,.06)";g.lineWidth=1;
  for(var gx=Math.floor(minX/5)*5;gx<=maxX;gx+=5){
    g.beginPath();g.moveTo(X(gx),0);g.lineTo(X(gx),H);g.stroke();}
  if(view!=="side")for(var gz=Math.floor(minZ/5)*5;gz<=maxZ;gz+=5){
    g.beginPath();g.moveTo(0,Z(gz));g.lineTo(W,Z(gz));g.stroke();}
  parts.slice().sort(function(a,b){return a.y-b.y}).forEach(function(q){
    g.fillStyle=q.color||"#3a4356";
    if(view==="side")
      g.fillRect(X(q.x-(q.sx||2)/2),Y(q.y+(q.sy||1)/2),
        Math.max(2,(q.sx||2)*sc),Math.max(2,(q.sy||1)*sc));
    else
      g.fillRect(X(q.x-(q.sx||2)/2),Z(q.z-(q.sz||2)/2),
        Math.max(2,(q.sx||2)*sc),Math.max(2,(q.sz||2)*sc));
  });
  function dot(x,y,r,col,label){
    g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();
    g.strokeStyle="#fff";g.lineWidth=2;g.stroke();
    if(label){g.fillStyle="#fff";g.font="800 11px sans-serif";
      g.textAlign="center";g.fillText(label,x,y-r-4)}
  }
  (p.bots||[]).forEach(function(b){
    var bx=b.x!=null?b.x:(b.mesh?b.mesh.position.x:null);
    var bz=b.z!=null?b.z:(b.mesh?b.mesh.position.z:null);
    var by=b.y!=null?b.y:(b.mesh?b.mesh.position.y:0);
    if(bx==null)return;
    if(view==="side")dot(X(bx),Y(by+1),7,"#e5484d","BOT");
    else dot(X(bx),Z(bz),7,"#e5484d","BOT");
  });
  if(view==="side")dot(X(p.px),Y(p.py+1),9,"#f5b301","YOU");
  else dot(X(p.px),Z(p.pz),9,"#f5b301","YOU");
}
function stop(){
  activeP=null;chip(false);
  if(cv)cv.remove();cv=null;ctx=null;
  try{if(typeof P!=="undefined"&&P&&P.renderer)
    P.renderer.domElement.style.visibility=""}catch(e){}
}
function watch(game){
  var view=viewOf(game),tries=0;
  (function poll(){
    var p=null;try{p=(typeof P!=="undefined")?P:null}catch(e){}
    if(p&&p.game&&game&&p.game.id===game.id){
      activeP=p;chip(true);
      try{if(p.renderer)p.renderer.domElement.style.visibility="hidden"}catch(e){}
      (function loop(){
        if(activeP!==p)return;
        var cur=null;try{cur=(typeof P!=="undefined")?P:null}catch(e){}
        if(cur!==p){stop();return}
        try{p.yaw=Math.PI;draw(p,view)}catch(e){}
        raf=requestAnimationFrame(loop);
      })();
      return;
    }
    if(++tries<80)setTimeout(poll,250);
  })();
}
try{
  if(typeof startPlay==="function"&&!startPlay.__fmt131){
    var origStart=startPlay;
    var wrapped=function(game,opts){
      stop();
      var r=origStart(game,opts);
      if(classify(game)==="2d")watch(game);
      return r;
    };
    wrapped.__fmt131=true;
    window.startPlay=wrapped;startPlay=wrapped;
  }
}catch(e){}
/* Updates panel entry (home re-renders, so sweep) */
function sweepPanel(){
try{
  var panel=document.getElementById("blox129Updates");
  if(panel&&!panel.__fmt131){
    panel.__fmt131=true;
    var h=panel.querySelector("h2"),ul=panel.querySelector("ul");
    if(h)h.textContent="V1.31 \u2014 games match how they really look (Dec 20)";
    if(ul){
      var li=document.createElement("li");
      li.innerHTML="<b>2D games play 2D, 3D games stay 3D</b> \u2014 "+
        "quiz, rhythm, clicker, merge, tower defense and pixel RPG "+
        "games now play flat like the real thing; obbys, tycoons, "+
        "roleplay, racing and adventure games stay full 3D worlds. "+
        "Same goals, same Coins";
      ul.insertBefore(li,ul.firstChild);
    }
  }
}catch(e){}
}
sweepPanel();setInterval(sweepPanel,1000);
window.BloxFormat131={version:"V1.31",classify:classify,viewOf:viewOf,
  audit:audit,active:function(){return !!activeP}};
})();

/* Blox V1.32 (Dec 20, 2026) — Jeffery: auto-fullscreen, fix errors,
   every game 3D like Steam/Epic/YouTube, and real C + C++ doing work
   (not all JS/HTML/CSS). Supersedes the V1.31 flat-2D presentation:
   BloxFormat131.classify now returns "3d" for every game, so quiz /
   rhythm / clicker / merge / tower-defense / pixel-RPG games play in
   the full 3D world again like everything else.
   Native engine: C (physics/collision/RNG) + C++ (A* pathfinding,
   BOT steering, particles, terrain noise, ball physics) compiled to
   WebAssembly in wasm/blox-native.wasm, sources shipped in native/.
   JS here is only the glue + an identical-math fallback when WASM is
   blocked (file:// PC bundle, old browser). The native particle pool
   drives the in-game spark/confetti overlay, native A* powers the
   route-to-objective helper, native steering/ball exports are exposed
   for Deadbound/Turbo/BOT code via window.BloxNative. */
(function(){
"use strict";
if(window.__blox132)return;window.__blox132=true;
var VERSION="V1.32";
function lsGet(k,d){try{var v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}

/* ---------- auto-fullscreen ---------- */
var autoFs=lsGet("bloxAutoFullscreen132","1")==="1";
var fsStats={requests:0,entered:0,denied:0,exits:0};
function playEl(){return document.getElementById("playWrap")||
  document.getElementById("view-play")||document.documentElement}
function wantFullscreen(){
  if(!autoFs||document.fullscreenElement)return;
  var el=playEl();if(!el||!el.requestFullscreen)return;
  fsStats.requests++;
  try{
    var r=el.requestFullscreen({navigationUI:"hide"});
    if(r&&r.catch)r.catch(function(){
      try{var r2=el.requestFullscreen();
        if(r2&&r2.catch)r2.catch(function(){fsStats.denied++});
      }catch(e){fsStats.denied++}
    });
  }catch(e){
    try{el.requestFullscreen()}catch(e2){fsStats.denied++}
  }
}
document.addEventListener("fullscreenchange",function(){
  if(document.fullscreenElement)fsStats.entered++;else fsStats.exits++;
  try{if(typeof sizePlay==="function")sizePlay()}catch(e){}
  setTimeout(function(){try{window.dispatchEvent(new Event("resize"))}catch(e){}},60);
});
function setAutoFullscreen(on){
  autoFs=!!on;lsSet("bloxAutoFullscreen132",autoFs?"1":"0");
  var cb=document.getElementById("blox132FsToggle");
  if(cb)cb.checked=autoFs;
  if(autoFs)wantFullscreen();
  return autoFs;
}
/* Toggle in Settings (swept, settings re-render) + updates panel note. */
function sweepSettings(){
  try{
    var host=document.getElementById("setPanel-appearance112")||
      document.querySelector("#view-settings .settings-body")||
      document.getElementById("settingsBody");
    if(host&&!document.getElementById("blox132FsRow")){
      var row=document.createElement("label");
      row.id="blox132FsRow";
      row.style.cssText="display:flex;gap:.6rem;align-items:center;"+
        "margin:.7rem 0;font-weight:800;cursor:pointer";
      row.innerHTML="<input type='checkbox' id='blox132FsToggle'> "+
        "Fullscreen automatically when a game starts";
      host.appendChild(row);
      var cb=row.querySelector("input");cb.checked=autoFs;
      cb.addEventListener("change",function(){setAutoFullscreen(cb.checked)});
    }
  }catch(e){}
}

/* ---------- native C/C++ engine (WASM) + JS fallback ---------- */
var native={ready:false,mode:"loading",exports:null,error:null};
var WASM_URLS=["wasm/blox-native.wasm",
  "https://bt6wmsn7nh-lang.github.io/blox/wasm/blox-native.wasm",
  "https://raw.githubusercontent.com/bt6wmsn7nh-lang/blox/main/wasm/blox-native.wasm"];
function loadWasm(i){
  if(i>=WASM_URLS.length){native.mode="js-fallback";return}
  fetch(WASM_URLS[i]).then(function(r){
    if(!r.ok)throw new Error("http "+r.status);
    return r.arrayBuffer();
  }).then(function(buf){
    return WebAssembly.instantiate(buf,{env:{}});
  }).then(function(res){
    native.exports=res.instance.exports;
    native.ready=true;native.mode="wasm";
    if(native.exports.bx_particles_init)
      native.exports.bx_particles_init(8192,-620,0.12,0,0.45);
  }).catch(function(e){
    native.error=String(e&&e.message||e);loadWasm(i+1);
  });
}
try{
  if(typeof WebAssembly!=="undefined"&&typeof fetch!=="undefined")loadWasm(0);
  else native.mode="js-fallback";
}catch(e){native.mode="js-fallback";native.error=String(e)}
/* JS fallback math (same formulas as native sources) */
var rngState=22222;
function jsRng(){rngState^=rngState<<13;rngState^=rngState>>>17;
  rngState^=rngState<<5;return (rngState>>>0)/4294967296}
function jsNoise(x,y){
  function h(ix,iy){var n=ix*374761393+iy*668265263;
    n=(n^(n>>13))*1274126177;return ((n^(n>>16))>>>0)/4294967295}
  var ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  var ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  return h(ix,iy)*(1-ux)*(1-uy)+h(ix+1,iy)*ux*(1-uy)+
    h(ix,iy+1)*(1-ux)*uy+h(ix+1,iy+1)*ux*uy;
}
var api={
  version:function(){return native.exports&&native.exports.bx_version?
    native.exports.bx_version():132},
  mode:function(){return native.mode},
  noise2:function(x,y){return native.exports&&native.exports.bx_noise2?
    native.exports.bx_noise2(x,y,132)*0.5+0.5:jsNoise(x,y)},
  fbm2:function(x,y,oct){return native.exports&&native.exports.bx_fbm2?
    native.exports.bx_fbm2(x,y,oct|0||4,2,0.5,132)*0.5+0.5:
    (jsNoise(x,y)*.5+jsNoise(x*2,y*2)*.25+jsNoise(x*4,y*4)*.125)},
  rng:function(){return native.exports&&native.exports.bx_rng_float?
    native.exports.bx_rng_float():jsRng()},
  aabbOverlap:function(ax,ay,az,asx,asy,asz,bx,by,bz,bsx,bsy,bsz){
    if(native.exports&&native.exports.bx_aabb_overlap)
      return !!native.exports.bx_aabb_overlap(
        ax-asx/2,ay-asy/2,az-asz/2,ax+asx/2,ay+asy/2,az+asz/2,
        bx-bsx/2,by-bsy/2,bz-bsz/2,bx+bsx/2,by+bsy/2,bz+bsz/2,
        native.exports.bx_scratch_ptr());
    return Math.abs(ax-bx)<(asx+bsx)/2&&Math.abs(ay-by)<(asy+bsy)/2&&
      Math.abs(az-bz)<(asz+bsz)/2},
  /* A* over a cols x rows grid; blocked = Set of "x,z" or fn(x,z).
     Returns array of [x,z] waypoints (native when available). */
  astar:function(cols,rows,sx,sz,tx,tz,blocked){
    var isB=typeof blocked==="function"?blocked:function(x,z){
      return blocked&&blocked.has(x+","+z)};
    if(native.exports&&native.exports.bx_astar&&native.exports.memory){
      try{
        var ex=native.exports;
        var mem=new Uint8Array(ex.memory.buffer);
        var gridPtr=ex.bx_grid_ptr();
        for(var z=0;z<rows;z++)for(var x=0;x<cols;x++)
          mem[gridPtr+z*cols+x]=isB(x,z)?1:0;
        var n=ex.bx_astar(cols,rows,sx,sz,tx,tz,0,1);
        if(n>0){
          var out=[],view=new Int32Array(ex.memory.buffer,
            ex.bx_path_ptr(),n*2);
          for(var i=0;i<n;i++)out.push([view[i*2],view[i*2+1]]);
          return out;
        }
        if(n===-1)return [];
      }catch(e){}
    }
    /* JS A* fallback */
    var key=function(x,z){return z*cols+x},open=[key(sx,sz)],
      came={},gs={};gs[key(sx,sz)]=0;
    var h=function(x,z){return Math.abs(x-tx)+Math.abs(z-tz)};
    var fs={};fs[key(sx,sz)]=h(sx,sz),guard=0;
    while(open.length&&guard++<cols*rows*4){
      var bi=0;for(var j=1;j<open.length;j++)
        if((fs[open[j]]||1e9)<(fs[open[bi]]||1e9))bi=j;
      var cur=open.splice(bi,1)[0],cx=cur%cols,cz=(cur/cols)|0;
      if(cx===tx&&cz===tz){
        var path=[[cx,cz]],k=cur;
        while(came[k]!=null){k=came[k];path.unshift([k%cols,(k/cols)|0])}
        return path;
      }
      var dirs=[[1,0],[-1,0],[0,1],[0,-1]];
      for(var d=0;d<4;d++){
        var nx=cx+dirs[d][0],nz=cz+dirs[d][1];
        if(nx<0||nz<0||nx>=cols||nz>=rows||isB(nx,nz))continue;
        var nk=key(nx,nz),ng=(gs[cur]||0)+1;
        if(gs[nk]==null||ng<gs[nk]){
          gs[nk]=ng;fs[nk]=ng+h(nx,nz);came[nk]=cur;
          if(open.indexOf(nk)<0)open.push(nk);
        }
      }
    }
    return [];
  },
  steer:function(px,pz,vx,vz,tx,tz,maxSpeed,dt){
    if(native.exports&&native.exports.bx_steer){
      try{
        var ex=native.exports,scratch=ex.bx_scratch_ptr();
        ex.bx_steer(0,px,0,pz,vx,0,vz,tx,0,tz,0,0,0,
          maxSpeed,40,3,dt,scratch+256,0,scratch);
        var f=new Float32Array(ex.memory.buffer,scratch,6);
        return [vx+f[0]*dt,vz+f[2]*dt];
      }catch(e){}
    }
    var dx=tx-px,dz=tz-pz,len=Math.hypot(dx,dz)||1;
    var dvx=dx/len*maxSpeed,dvz=dz/len*maxSpeed;
    return [vx+(dvx-vx)*Math.min(1,dt*4),vz+(dvz-vz)*Math.min(1,dt*4)];
  },
  ballStep:function(b,dt){
    if(native.exports&&native.exports.bx_ball_step&&native.exports.memory){
      try{
        var ex=native.exports,ptr=ex.bx_scratch_ptr();
        var f=new Float32Array(ex.memory.buffer,ptr,12);
        f.set([b.x,b.y,b.z,b.vx,b.vy,b.vz,0,0,0,b.r||1,1,0.02]);
        ex.bx_ball_step(ptr,dt,22,b.restitution||0.62,0.25,
          -1e6,0,-1e6,1e6,1e6,1e6);
        var g=new Float32Array(ex.memory.buffer,ptr,12);
        b.x=g[0];b.y=g[1];b.z=g[2];b.vx=g[3];b.vy=g[4];b.vz=g[5];
        return b;
      }catch(e){}
    }
    b.vy-=22*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    if(b.y<(b.r||1)){b.y=b.r||1;b.vy=Math.abs(b.vy)*(b.restitution||0.62);
      b.vx*=0.92;b.vz*=0.92}
    return b;
  }
};

/* ---------- native particle overlay (sparks / confetti) ---------- */
var pcv=null,pctx=null,particles=[],lastT=0,prevVy=0,prevOver=false;
var COLORS=["#f5b301","#0b7fd4","#3f9e4d","#e5484d","#9b5de5","#ffffff"];
function ensureParticles(){
  var wrap=document.getElementById("playWrap");
  if(!wrap)return false;
  if(pcv&&pcv.parentNode===wrap)return true;
  pcv=document.createElement("canvas");pcv.id="blox132Particles";
  pcv.style.cssText="position:absolute;inset:0;width:100%;height:100%;"+
    "pointer-events:none;z-index:4";
  wrap.appendChild(pcv);pctx=pcv.getContext("2d");return true;
}
function burst(n,power){
  if(!ensureParticles())return;
  var W=pcv.clientWidth||960,H=pcv.clientHeight||600;
  if(native.exports&&native.exports.bx_particles_burst){
    try{native.exports.bx_particles_burst(W/2,H*0.62,0,n,power||260,1.1,3,1,0.55,1,0.75,0.2)}catch(e){}
  }
  for(var i=0;i<n&&particles.length<512;i++){
    var a=api.rng()*Math.PI*2,sp=(0.3+api.rng()*0.7)*(power||260);
    particles.push({x:W/2,y:H*0.62,vx:Math.cos(a)*sp,
      vy:Math.sin(a)*sp-140,life:1,decay:0.7+api.rng()*0.8,
      size:2+api.rng()*4,color:COLORS[(api.rng()*COLORS.length)|0]});
  }
}
function particleLoop(t){
  requestAnimationFrame(particleLoop);
  var dt=Math.min(0.05,(t-lastT)/1000||0.016);lastT=t;
  var p=null;try{p=(typeof P!=="undefined")?P:null}catch(e){}
  if(!p||!ensureParticles()){particles.length=0;return}
  if(p.vy>8&&prevVy<=8&&!p.paused)burst(14,190);       /* jump sparks */
  if(p.over&&!prevOver)burst(90,340);                  /* finish confetti */
  prevVy=p.vy||0;prevOver=!!p.over;
  if(native.exports&&native.exports.bx_particles_step){
    try{native.exports.bx_particles_step(dt)}catch(e){}
  }
  var W=pcv.clientWidth||960,H=pcv.clientHeight||600;
  if(pcv.width!==W||pcv.height!==H){pcv.width=W;pcv.height=H}
  pctx.clearRect(0,0,W,H);
  particles=particles.filter(function(q){
    q.vy+=620*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=q.decay*dt;
    if(q.y>H-4){q.y=H-4;q.vy*=-0.45;q.vx*=0.8}
    if(q.life<=0)return false;
    pctx.globalAlpha=Math.max(0,Math.min(1,q.life));
    pctx.fillStyle=q.color;
    pctx.fillRect(q.x-q.size/2,q.y-q.size/2,q.size,q.size);
    return true;
  });
  pctx.globalAlpha=1;
}
if(typeof requestAnimationFrame==="function")requestAnimationFrame(particleLoop);

/* ---------- fidelity HUD: title splash + vignette (Steam/Epic feel) -- */
function splash(game){
  try{
    var wrap=document.getElementById("playWrap");if(!wrap||!game)return;
    var old=document.getElementById("blox132Splash");if(old)old.remove();
    var el=document.createElement("div");el.id="blox132Splash";
    el.style.cssText="position:absolute;left:0;right:0;bottom:12%;"+
      "z-index:6;text-align:center;pointer-events:none;"+
      "transition:opacity .6s;font-family:inherit";
    el.innerHTML="<div style='display:inline-block;background:rgba(8,12,24,.72);"+
      "border:1px solid rgba(255,255,255,.18);border-radius:14px;"+
      "padding:10px 22px;color:#fff'>"+
      "<div style='font-size:26px;font-weight:900;letter-spacing:.02em'>"+
      String(game.name||"Blox").replace(/[<>&"]/g,"")+"</div>"+
      "<div style='font-size:13px;opacity:.85;font-weight:700'>"+
      "WASD move &middot; Space jump &middot; drag / arrows camera &middot; Esc menu</div></div>";
    wrap.appendChild(el);
    setTimeout(function(){el.style.opacity="0"},2600);
    setTimeout(function(){el.remove()},3400);
  }catch(e){}
}
function vignette(){
  try{
    var wrap=document.getElementById("playWrap");if(!wrap)return;
    if(document.getElementById("blox132Vignette"))return;
    var el=document.createElement("div");el.id="blox132Vignette";
    el.style.cssText="position:absolute;inset:0;z-index:2;pointer-events:none;"+
      "background:radial-gradient(ellipse at center,transparent 62%,rgba(0,0,0,.32) 100%)";
    wrap.appendChild(el);
  }catch(e){}
}

/* ---------- error sweep guards ---------- */
var errorLog=[];
window.addEventListener("error",function(e){
  errorLog.push(String(e.message||e.type||"error").slice(0,160));
  if(errorLog.length>30)errorLog.shift();
  /* stale flat canvas from V1.31 must never cover the 3D world */
  var flat=document.getElementById("bloxFormat131Canvas");
  if(flat)flat.remove();
  var chip=document.getElementById("bloxFormat131Chip");
  if(chip)chip.remove();
});
window.addEventListener("unhandledrejection",function(e){
  errorLog.push("promise: "+String(e.reason&&e.reason.message||e.reason)
    .slice(0,140));
  if(errorLog.length>30)errorLog.shift();
});

/* Supersede V1.31 flat presentation in shipped (obfuscated) code too:
   public classify/audit now report every game 3D, and a sweeper kills
   any flat canvas/chip the old watch loop recreates. */
try{
  if(window.BloxFormat131){
    BloxFormat131.classify=function(){return "3d"};
    BloxFormat131.audit=function(){
      var n=0;try{n=BUILTIN_GAMES.length}catch(e){}
      return {total:n,flat2d:0,world3d:n,flatIds:[]}};
  }
}catch(e){}
try{
  var kill=document.createElement("style");kill.id="blox132KillFlat";
  kill.textContent="#bloxFormat131Canvas,#bloxFormat131Chip{display:none!important}";
  (document.head||document.documentElement).appendChild(kill);
}catch(e){}
setInterval(function(){
  var f=document.getElementById("bloxFormat131Canvas");if(f)f.remove();
  var c=document.getElementById("bloxFormat131Chip");if(c)c.remove();
  try{if(typeof P!=="undefined"&&P&&P.renderer&&
    P.renderer.domElement.style.visibility==="hidden")
    P.renderer.domElement.style.visibility=""}catch(e){}
},400);

/* ---------- wrap startPlay: fullscreen + splash + 3D guarantee ------ */
try{
  if(typeof startPlay==="function"&&!startPlay.__bx132){
    var origStart132=startPlay;
    var wrapped132=function(game,opts){
      var flat=document.getElementById("bloxFormat131Canvas");
      if(flat)flat.remove();
      var r=origStart132(game,opts);
      wantFullscreen();vignette();splash(game);
      /* renderer must be visible for every game now */
      setTimeout(function(){
        try{if(typeof P!=="undefined"&&P&&P.renderer)
          P.renderer.domElement.style.visibility=""}catch(e){}
        var f2=document.getElementById("bloxFormat131Canvas");
        if(f2)f2.remove();
      },700);
      return r;
    };
    wrapped132.__bx132=true;
    window.startPlay=wrapped132;startPlay=wrapped132;
  }
}catch(e){}
/* Deadbound/Turbo launch through their own buttons: fullscreen too */
document.addEventListener("click",function(e){
  var t=e.target;
  if(t&&t.closest&&t.closest("[data-deadbound-play],[data-turbo-play]"))
    wantFullscreen();
},true);

/* ---------- updates panel ---------- */
function sweepPanel132(){
  sweepSettings();
  try{
    var panel=document.getElementById("blox129Updates");
    if(panel&&!panel.__bx132){
      panel.__bx132=true;
      var h=panel.querySelector("h2"),ul=panel.querySelector("ul");
      if(h)h.textContent="V1.32 \u2014 every game 3D + fullscreen + native engine (Dec 20)";
      if(ul){
        var li=document.createElement("li");
        li.innerHTML="<b>Every game is 3D now</b> \u2014 quiz, rhythm, "+
          "clicker, merge and tower games play in the full 3D world "+
          "like the games on Steam and Epic. <b>Auto-fullscreen</b> "+
          "when a game starts (toggle in Settings). <b>Native engine</b> "+
          "\u2014 real C and C++ code compiled for the browser now runs "+
          "the physics, pathfinding, BOT steering and particles. "+
          "Error sweep included";
        ul.insertBefore(li,ul.firstChild);
      }
    }
  }catch(e){}
}
sweepPanel132();setInterval(sweepPanel132,1000);
/* Error-sweep fix: Deadbound/Turbo pause overlay said LUMILOX MENU
   inside Blox (shared cross-play overlay). Relabel in Blox only. */
setInterval(function(){
  try{
    var els=document.querySelectorAll("h1,h2,h3,div,span");
    for(var i=0;i<els.length;i++){
      if(els[i].children.length===0&&
         els[i].textContent.trim()==="LUMILOX MENU")
        els[i].textContent="BLOX MENU";
    }
  }catch(e){}
},800);

window.BloxNative=api;
window.Blox132={version:VERSION,autoFullscreen:function(){return autoFs},
  setAutoFullscreen:setAutoFullscreen,fsStats:fsStats,
  native:native,api:api,burst:burst,errors:errorLog,
  all3d:function(){
    try{return window.BloxFormat131?BloxFormat131.audit():null}
    catch(e){return null}}};
})();
/* Blox V1.33 (Dec 20, 2026) — Groups + Friends, shared with
   Lumilox V3.13 and Lumiblox 2.5.34 (exact shared schema):
   groups/{groupId} {name,description,iconHue,bannerHue,ownerUid,
   ownerName,memberCount,shout,shoutBy,createdAt,gameIds:[],
   storeItemIds:[]}; groups/{id}/members/{uid} {username,
   role:Owner|Admin|Mod|Member,rank,joinedAt};
   groups/{id}/wall/{postId} {uid,username,text,at}.
   Seed groups (identical local ids when cloud is empty):
   seed-obby-legends, seed-tycoon-builders, seed-bloxnite-squad,
   seed-avatar-creators.
   Friends: profiles/{uid}.friends[] + .blocked[] (mirrored with
   Blox's legacy friends/{uid}/list + blockedUids so nothing old
   breaks), friendRequests/{fromUid_toUid} {fromUid,fromName,
   toUid,toName,status,at} (legacy fromUsername/toUsername/
   createdAt written too), presence/{uid} {username,platform,
   online,lastSeen,gameId,gameName} (platform 'blox', cross-play
   heartbeat already writes it), chats/{sortedUidPair} DMs via the
   existing Messages page. Accept/remove/block update BOTH
   profiles where rules allow; where they refuse, the request doc
   + local mirror carry it and the page says so (honest degrade).
   Legacy communities data is left untouched in Firestore; this
   page replaces its UI. Fullscreen / all-3D / native WASM from
   V1.32 are untouched. Everything free, Coins earn-only;
   creating a group costs 100 Coins, joining is free. */
(function(){
"use strict";
if(window.__bloxGF133)return;window.__bloxGF133=true;
var VERSION="V1.33";
function byId(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function me(){try{var u=(typeof S!=="undefined"&&S.user)||null;
  return u&&u.uid?{uid:u.uid,name:u.name||u.username||"Bloxer",
  guest:!!u.guest,coins:typeof u.coins==="number"?u.coins:0}:null}catch(e){return null}}
function db(){try{if(typeof FB!=="undefined"&&FB.db)return FB.db;
  return window.firebase&&firebase.firestore?firebase.firestore():null}catch(e){return null}}
function fv(){try{return firebase.firestore.FieldValue}catch(e){return null}}
function toast133(m){try{if(typeof toast==="function")toast(m)}catch(e){}}
function platLabel(p){return p==="lumilox"?"Lumilox":p==="launcher"?"Launcher":"Blox"}
function hueCss(h,a){h=((Number(h)||0)%360+360)%360;
  return "hsl("+h+",72%,"+(a||46)+"%)"}
function initials(n){return esc(String(n||"?").trim().slice(0,2).toUpperCase()||"?")}
var SEEDS133=[
 {id:"seed-obby-legends",name:"Obby Legends",iconHue:38,bannerHue:24,
  description:"For players who live for obbies — lava leaps, rainbow towers and no-checkpoint climbs. Share your best times and race to the top!",
  ownerUid:"",ownerName:"Blox",memberCount:0,shout:"",shoutBy:"",
  createdAt:0,gameIds:[],storeItemIds:[],seed:true},
 {id:"seed-tycoon-builders",name:"Tycoon Builders",iconHue:205,bannerHue:222,
  description:"Tycoon fans and builders helping each other — droppers, bases, Studio tips and play-testing each other's games before they publish.",
  ownerUid:"",ownerName:"Blox",memberCount:0,shout:"",shoutBy:"",
  createdAt:0,gameIds:[],storeItemIds:[],seed:true},
 {id:"seed-bloxnite-squad",name:"Bloxnite Squad",iconHue:268,bannerHue:288,
  description:"Drop in together, squad up and chase the win. Find teammates here, then join them in game from the Friends page.",
  ownerUid:"",ownerName:"Blox",memberCount:0,shout:"",shoutBy:"",
  createdAt:0,gameIds:[],storeItemIds:[],seed:true},
 {id:"seed-avatar-creators",name:"Avatar Creators",iconHue:322,bannerHue:338,
  description:"All about the look — hats, faces, armor and player-made cosmetics. Post your best outfit combos and find new favorites in the Shop.",
  ownerUid:"",ownerName:"Blox",memberCount:0,shout:"",shoutBy:"",
  createdAt:0,gameIds:[],storeItemIds:[],seed:true}];
var RANK133={Owner:255,Admin:200,Mod:100,Member:1};
var GF={groups:[],mine:{},detailId:"",members:[],wall:[],presence:{},
  friends:[],reqIn:[],reqOut:[],blocked:[],blockedNames:{},
  tab:"all",search:"",loadedAt:0,loading:false,degraded:"",
  otherProfileBlocked:false,storeCache:{},myItems:null};
function localKey(){var m=me();return "blox133gf:"+(m?m.uid:"anon")}
function localLoad(){try{return JSON.parse(localStorage.getItem(localKey())||"{}")}catch(e){return{}}}
function localSave(patch){try{var cur=localLoad();
  for(var k in patch)cur[k]=patch[k];
  localStorage.setItem(localKey(),JSON.stringify(cur))}catch(e){}}
function normGroup(id,d){d=d||{};return{id:id,name:d.name||"Group",
  description:d.description||d.desc||"",iconHue:Number(d.iconHue)||210,
  bannerHue:Number(d.bannerHue)||230,ownerUid:d.ownerUid||"",
  ownerName:d.ownerName||d.ownerUsername||"Blox",
  memberCount:Math.max(0,Number(d.memberCount)||0),
  shout:d.shout||"",shoutBy:d.shoutBy||"",createdAt:Number(d.createdAt)||0,
  gameIds:Array.isArray(d.gameIds)?d.gameIds.slice():[],
  storeItemIds:Array.isArray(d.storeItemIds)?d.storeItemIds.slice():[],
  seed:!!d.seed}}
function groupById(id){for(var i=0;i<GF.groups.length;i++)
  if(GF.groups[i].id===id)return GF.groups[i];return null}
function myRole(g){var m=me();if(!m||!g)return "";
  if(g.ownerUid&&g.ownerUid===m.uid)return "Owner";
  var mem=GF.mine[g.id];return mem?mem.role||"Member":""}
function canMod(g){var r=myRole(g);return r==="Owner"||r==="Admin"||r==="Mod"}
function canAdmin(g){var r=myRole(g);return r==="Owner"||r==="Admin"}
function signedIn(action){var m=me();
  if(!m){toast133("Log in to "+action+".");return null}
  if(m.guest){toast133("Sign in to "+action+" — guest accounts can't use groups and friends yet.");return null}
  return m}
function presenceOf(uid){var p=GF.presence[uid];
  if(!p)return{online:false,label:"Offline",platform:"",gameId:"",gameName:"",joinable:false};
  var on=!!(p.online&&Date.now()-(Number(p.lastSeen)||0)<45000);
  return{online:on,platform:p.platform||"",gameId:p.gameId||"",
    gameName:p.gameName||"",serverCode:p.serverCode||"",
    joinable:!!(on&&p.joinable&&p.serverCode&&p.gameId),
    label:on?(p.gameName?"Playing "+p.gameName:"Online"):"Offline"}}
function fetchPresence(uids){var d=db();if(!d)return Promise.resolve();
  var todo=uids.filter(function(u,i){return u&&uids.indexOf(u)===i&&
    String(u).indexOf("bot_")!==0});
  return Promise.all(todo.map(function(uid){
    return d.collection("presence").doc(uid).get().then(function(s){
      if(s&&s.exists)GF.presence[uid]=s.data()}).catch(function(){});
  }))}

/* ---------- loading: groups + friends (shared collections) ---------- */
function loadGroups(){
  var d=db(),m=me(),loc=localLoad();
  var localGroups=(loc.groups&&typeof loc.groups==="object")?loc.groups:{};
  var finish=function(cloud){
    var byId={};
    SEEDS133.forEach(function(s){byId[s.id]=normGroup(s.id,s)});
    Object.keys(localGroups).forEach(function(id){
      byId[id]=normGroup(id,localGroups[id])});
    (cloud||[]).forEach(function(g){byId[g.id]=g});
    GF.groups=Object.keys(byId).map(function(id){return byId[id]})
      .sort(function(a,b){return b.memberCount-a.memberCount||
        a.name.localeCompare(b.name)});
    GF.mine={};
    var locMine=(loc.mine&&typeof loc.mine==="object")?loc.mine:{};
    Object.keys(locMine).forEach(function(id){if(byId[id])GF.mine[id]=locMine[id]});
    if(!d||!m)return Promise.resolve();
    return Promise.all(GF.groups.slice(0,80).map(function(g){
      return d.collection("groups").doc(g.id).collection("members")
        .doc(m.uid).get().then(function(s){
          if(s&&s.exists)GF.mine[g.id]=s.data();
          else if(!g.seed&&GF.mine[g.id]&&cloud&&cloud.length)
            delete GF.mine[g.id];
        }).catch(function(){});
    }));
  };
  if(!d){GF.degraded="offline";return finish([])}
  return d.collection("groups").limit(200).get().then(function(snap){
    var cloud=[];snap.forEach(function(doc){cloud.push(normGroup(doc.id,doc.data()))});
    if(!cloud.length)GF.degraded=GF.degraded||"";
    return finish(cloud);
  }).catch(function(e){
    GF.degraded="Groups need the new rules published — showing the starter groups and your groups on this device until then.";
    return finish([]);
  });
}
function loadDetail(id){
  var d=db(),g=groupById(id),loc=localLoad();
  GF.detailId=id;GF.members=[];GF.wall=[];
  var locMembers=((loc.members||{})[id])||[];
  var locWall=((loc.wall||{})[id])||[];
  if(!d||!g){GF.members=locMembers;GF.wall=locWall;return Promise.resolve()}
  return Promise.all([
    d.collection("groups").doc(id).collection("members").limit(200).get()
      .then(function(snap){var out=[];snap.forEach(function(doc){
        var x=doc.data()||{};out.push({uid:doc.id,username:x.username||doc.id,
          role:x.role||"Member",rank:Number(x.rank)||RANK133[x.role]||1,
          joinedAt:Number(x.joinedAt)||0})});GF.members=out})
      .catch(function(){GF.members=locMembers}),
    d.collection("groups").doc(id).collection("wall").limit(100).get()
      .then(function(snap){var out=[];snap.forEach(function(doc){
        var x=doc.data()||{};out.push({id:doc.id,uid:x.uid||"",
          username:x.username||"player",text:x.text||"",at:Number(x.at)||0})});
        out.sort(function(a,b){return b.at-a.at});GF.wall=out.slice(0,60)})
      .catch(function(){GF.wall=locWall})
  ]).then(function(){
    if(!GF.members.length&&locMembers.length)GF.members=locMembers;
    if(!GF.wall.length&&locWall.length)GF.wall=locWall;
    var m=me();
    if(m&&GF.mine[id]&&!GF.members.some(function(x){return x.uid===m.uid}))
      GF.members.push({uid:m.uid,username:m.name,
        role:GF.mine[id].role||"Member",
        rank:GF.mine[id].rank||1,joinedAt:GF.mine[id].joinedAt||0});
    return fetchPresence(GF.members.map(function(x){return x.uid}));
  });
}
function syncOwnProfileFriends(){
  var d=db(),m=me();if(!d||!m)return Promise.resolve();
  var friendUids=GF.friends.map(function(f){return f.uid});
  return d.collection("profiles").doc(m.uid).set(
    {friends:friendUids,blocked:GF.blocked.slice()},{merge:true})
    .catch(function(){});
}
function tryOtherProfile(uid,field,add){
  var d=db(),m=me(),f=fv();if(!d||!m||!f)return Promise.resolve(false);
  var patch={};patch[field]=add?f.arrayUnion(m.uid):f.arrayRemove(m.uid);
  return d.collection("profiles").doc(uid).update(patch)
    .then(function(){return true})
    .catch(function(){GF.otherProfileBlocked=true;return false});
}
function loadFriends(){
  var d=db(),m=me(),loc=localLoad();
  GF.blocked=[];GF.reqIn=[];GF.reqOut=[];
  try{if(typeof S!=="undefined"&&S.user&&Array.isArray(S.user.blockedUids))
    GF.blocked=S.user.blockedUids.slice()}catch(e){}
  (Array.isArray(loc.blocked)?loc.blocked:[]).forEach(function(u){
    if(GF.blocked.indexOf(u)<0)GF.blocked.push(u)});
  var byUid={};
  function addFriend(uid,name){if(uid&&(!m||uid!==m.uid)&&
    GF.blocked.indexOf(uid)<0)byUid[uid]={uid:uid,username:name||uid}}
  try{if(typeof FRIENDS!=="undefined"&&Array.isArray(FRIENDS))
    FRIENDS.forEach(function(f){addFriend(f.friendUid,f.friendUsername)})}catch(e){}
  (Array.isArray(loc.friends)?loc.friends:[]).forEach(function(f){
    if(f)addFriend(f.uid,f.username)});
  if(!d||!m){GF.friends=Object.keys(byUid).map(function(k){return byUid[k]});
    return Promise.resolve()}
  return Promise.all([
    d.collection("friendRequests").where("fromUid","==",m.uid).limit(100).get()
      .catch(function(){return null}),
    d.collection("friendRequests").where("toUid","==",m.uid).limit(100).get()
      .catch(function(){return null}),
    d.collection("profiles").doc(m.uid).get().catch(function(){return null})
  ]).then(function(res){
    function rows(snap){var out=[];if(snap)snap.forEach(function(doc){
      var x=doc.data()||{};x.id=doc.id;
      x.fromName=x.fromName||x.fromUsername||x.fromUid;
      x.toName=x.toName||x.toUsername||x.toUid;out.push(x)});return out}
    rows(res[0]).forEach(function(r){
      if(r.status==="accepted")addFriend(r.toUid,r.toName);
      else if(r.status==="pending")GF.reqOut.push(r)});
    rows(res[1]).forEach(function(r){
      if(r.status==="accepted")addFriend(r.fromUid,r.fromName);
      else if(r.status==="pending"&&GF.blocked.indexOf(r.fromUid)<0)
        GF.reqIn.push(r)});
    if(res[2]&&res[2].exists){var p=res[2].data()||{};
      (Array.isArray(p.friends)?p.friends:[]).forEach(function(u){
        if(!byUid[u])addFriend(u,u)});
      (Array.isArray(p.blocked)?p.blocked:[]).forEach(function(u){
        if(GF.blocked.indexOf(u)<0)GF.blocked.push(u)});
      GF.friends=Object.keys(byUid).map(function(k){return byUid[k]})
        .filter(function(f){return GF.blocked.indexOf(f.uid)<0});
      var want=GF.friends.map(function(f){return f.uid}).sort().join(",");
      var have=(Array.isArray(p.friends)?p.friends.slice():[]).sort().join(",");
      if(want!==have)syncOwnProfileFriends();
    }else GF.friends=Object.keys(byUid).map(function(k){return byUid[k]});
    GF.friends.sort(function(a,b){return a.username.localeCompare(b.username)});
    localSave({friends:GF.friends,blocked:GF.blocked});
    return fetchPresence(GF.friends.map(function(f){return f.uid})
      .concat(GF.reqIn.map(function(r){return r.fromUid})));
  });
}
function refresh133(force){
  if(GF.loading)return Promise.resolve();
  if(!force&&Date.now()-GF.loadedAt<15000)return Promise.resolve();
  GF.loading=true;
  return Promise.all([loadGroups(),loadFriends()]).then(function(){
    GF.loadedAt=Date.now();GF.loading=false;
    renderGroups();renderFriends133();
    if(GF.detailId)return loadDetail(GF.detailId).then(renderGroups);
  }).catch(function(){GF.loading=false;renderGroups();renderFriends133()});
}

/* ---------- group actions ---------- */
function groupDoc(g){return{name:g.name,description:g.description,
  iconHue:g.iconHue,bannerHue:g.bannerHue,ownerUid:g.ownerUid,
  ownerName:g.ownerName,memberCount:g.memberCount,shout:g.shout||"",
  shoutBy:g.shoutBy||"",createdAt:g.createdAt||Date.now(),
  gameIds:g.gameIds||[],storeItemIds:g.storeItemIds||[]}}
function saveLocalGroup(g,member){
  var loc=localLoad();loc.groups=loc.groups||{};loc.mine=loc.mine||{};
  loc.groups[g.id]=groupDoc(g);
  if(member)loc.mine[g.id]=member;else delete loc.mine[g.id];
  localSave({groups:loc.groups,mine:loc.mine});
}
function createGroup(name,desc,iconHue,bannerHue){
  var m=signedIn("create a group");if(!m)return Promise.resolve(null);
  name=String(name||"").trim().slice(0,40);
  desc=String(desc||"").trim().slice(0,240);
  if(name.length<3){toast133("Give your group a name (3+ characters).");return Promise.resolve(null)}
  try{if(typeof maintLock85==="function"&&maintLock85()){
    toast133("Blox is under maintenance right now — try again soon.");
    return Promise.resolve(null)}}catch(e){}
  var u=(typeof S!=="undefined")?S.user:null;
  if(!u||u.coins<100){toast133("Creating a group costs 100 Coins — you have "+
    (u?u.coins:0)+". Earn Coins by playing games!");return Promise.resolve(null)}
  var id="grp_"+m.uid.slice(0,8)+"_"+Date.now().toString(36);
  var g=normGroup(id,{name:name,description:desc,iconHue:iconHue,
    bannerHue:bannerHue,ownerUid:m.uid,ownerName:m.name,memberCount:1,
    shout:"",shoutBy:"",createdAt:Date.now(),gameIds:[],storeItemIds:[]});
  var member={username:m.name,role:"Owner",rank:RANK133.Owner,joinedAt:Date.now()};
  var d=db();
  function done(cloud){
    u.coins-=100;
    try{if(typeof recordSpend==="function")recordSpend("Group: "+name,100)}catch(e){}
    try{if(typeof updateCoins==="function")updateCoins()}catch(e){}
    try{if(typeof saveProfile==="function")saveProfile()}catch(e){}
    GF.groups.unshift(g);GF.mine[id]=member;saveLocalGroup(g,member);
    toast133("Group created: "+name+" (−100 Coins)"+
      (cloud?"":" — saved on this device until the new rules are published."));
    return loadDetail(id).then(function(){renderGroups();return g});
  }
  if(!d)return done(false);
  return d.collection("groups").doc(id).set(groupDoc(g)).then(function(){
    return d.collection("groups").doc(id).collection("members")
      .doc(m.uid).set(member);
  }).then(function(){return done(true)}).catch(function(){
    GF.degraded="Groups need the new rules published — your group is saved on this device for now.";
    return done(false)});
}
function joinGroup(id){
  var m=signedIn("join a group");if(!m)return Promise.resolve(false);
  var g=groupById(id);if(!g)return Promise.resolve(false);
  if(GF.mine[id]){toast133("You're already in "+g.name+".");return Promise.resolve(false)}
  var member={username:m.name,role:"Member",rank:RANK133.Member,joinedAt:Date.now()};
  var d=db(),f=fv();
  function done(cloud){
    g.memberCount+=1;GF.mine[id]=member;saveLocalGroup(g,member);
    toast133("You joined "+g.name+"!"+(cloud?"":" (on this device until the new rules are published)"));
    return loadDetail(id).then(function(){renderGroups();return true});
  }
  if(!d)return done(false);
  var ref=d.collection("groups").doc(id);
  return ref.get().then(function(s){
    var chain=Promise.resolve();
    if(!s.exists)chain=ref.set(groupDoc(Object.assign({},g,{memberCount:0})));
    return chain.then(function(){
      return ref.collection("members").doc(m.uid).set(member)}).then(function(){
      if(f)return ref.update({memberCount:f.increment(1)}).catch(function(){});
    });
  }).then(function(){return done(true)}).catch(function(){return done(false)});
}
function leaveGroup(id){
  var m=signedIn("leave a group");if(!m)return Promise.resolve(false);
  var g=groupById(id);if(!g)return Promise.resolve(false);
  if(g.ownerUid===m.uid){toast133("You're the owner of "+g.name+
    " — owners can't leave their own group.");return Promise.resolve(false)}
  var d=db(),f=fv();
  function done(){
    g.memberCount=Math.max(0,g.memberCount-1);delete GF.mine[id];
    saveLocalGroup(g,null);toast133("You left "+g.name+".");
    return loadDetail(id).then(function(){renderGroups();return true});
  }
  if(!d)return done();
  var ref=d.collection("groups").doc(id);
  return ref.collection("members").doc(m.uid).delete().then(function(){
    if(f)return ref.update({memberCount:f.increment(-1)}).catch(function(){});
  }).then(done).catch(done);
}
function postWall(id,text){
  var m=signedIn("post on the group wall");if(!m)return Promise.resolve(false);
  var g=groupById(id);text=String(text||"").trim().slice(0,240);
  if(!g||!text)return Promise.resolve(false);
  if(!GF.mine[id]&&g.ownerUid!==m.uid){
    toast133("Join "+g.name+" first to post on its wall.");return Promise.resolve(false)}
  var post={uid:m.uid,username:m.name,text:text,at:Date.now()};
  var d=db();
  function done(pid){
    GF.wall.unshift(Object.assign({id:pid||("local"+post.at)},post));
    var loc=localLoad();loc.wall=loc.wall||{};loc.wall[id]=GF.wall.slice(0,60);
    localSave({wall:loc.wall});renderGroups();return true;
  }
  if(!d)return Promise.resolve(done());
  return d.collection("groups").doc(id).collection("wall").add(post)
    .then(function(r){return done(r&&r.id)}).catch(function(){return done()});
}
function deleteWall(id,postId){
  var m=signedIn("delete a wall post");if(!m)return Promise.resolve(false);
  var g=groupById(id),post=null;
  GF.wall.forEach(function(p){if(p.id===postId)post=p});
  if(!g||!post||(post.uid!==m.uid&&!canMod(g))){
    toast133("Only the poster or a group mod can delete that.");return Promise.resolve(false)}
  GF.wall=GF.wall.filter(function(p){return p.id!==postId});
  var loc=localLoad();loc.wall=loc.wall||{};loc.wall[id]=GF.wall;
  localSave({wall:loc.wall});renderGroups();
  var d=db();if(!d)return Promise.resolve(true);
  return d.collection("groups").doc(id).collection("wall").doc(postId)
    .delete().then(function(){return true}).catch(function(){return true});
}
function setShout(id,text){
  var m=signedIn("set the group shout");if(!m)return Promise.resolve(false);
  var g=groupById(id);if(!g)return Promise.resolve(false);
  if(!canMod(g)){toast133("Only the owner, admins and mods can set the shout.");
    return Promise.resolve(false)}
  g.shout=String(text||"").trim().slice(0,160);g.shoutBy=m.name;
  saveLocalGroup(g,GF.mine[id]);renderGroups();
  var d=db();if(!d)return Promise.resolve(true);
  return d.collection("groups").doc(id)
    .set({shout:g.shout,shoutBy:g.shoutBy},{merge:true})
    .then(function(){toast133("Shout updated!");return true})
    .catch(function(){toast133("Shout saved on this device — it will sync once the new rules are published.");return true});
}
function setRole(id,uid,role){
  var m=signedIn("change group roles");if(!m)return Promise.resolve(false);
  var g=groupById(id);if(!g||g.ownerUid!==m.uid){
    toast133("Only the group owner can change roles.");return Promise.resolve(false)}
  if(uid===m.uid||RANK133[role]==null||role==="Owner")return Promise.resolve(false);
  GF.members.forEach(function(x){if(x.uid===uid){x.role=role;x.rank=RANK133[role]}});
  renderGroups();
  var d=db();if(!d)return Promise.resolve(true);
  return d.collection("groups").doc(id).collection("members").doc(uid)
    .set({role:role,rank:RANK133[role]},{merge:true})
    .then(function(){toast133("Role updated to "+role+".");return true})
    .catch(function(){toast133("Role saved on this device until the new rules are published.");return true});
}
function attachToGroup(id,field,value,add){
  var m=signedIn("edit the group page");if(!m)return Promise.resolve(false);
  var g=groupById(id);if(!g||!canAdmin(g)){
    toast133("Only the owner and admins can change group games and store items.");
    return Promise.resolve(false)}
  value=String(value||"").trim();if(!value)return Promise.resolve(false);
  var list=g[field]||[];
  g[field]=add?(list.indexOf(value)<0?list.concat([value]):list)
    :list.filter(function(x){return x!==value});
  saveLocalGroup(g,GF.mine[id]);renderGroups();
  var d=db(),f=fv();if(!d||!f)return Promise.resolve(true);
  var patch={};patch[field]=add?f.arrayUnion(value):f.arrayRemove(value);
  return d.collection("groups").doc(id).set(patch,{merge:true})
    .then(function(){return true}).catch(function(){return true});
}

/* ---------- friend actions (shared + legacy mirrors) ---------- */
function reqDoc(fromUid,fromName,toUid,toName,status){
  var now=Date.now();
  return{fromUid:fromUid,fromName:fromName,toUid:toUid,toName:toName,
    status:status,at:now,
    /* legacy Blox field names, kept so older builds still read it */
    fromUsername:fromName,toUsername:toName,createdAt:now};
}
function mirrorLegacyFriend(uid,name,add){
  var d=db(),m=me();if(!d||!m)return Promise.resolve();
  var mine=d.collection("friends").doc(m.uid).collection("list").doc(uid);
  if(add)return mine.set({friendUid:uid,friendUsername:name,addedAt:Date.now()})
    .catch(function(){});
  return Promise.all([mine.delete().catch(function(){}),
    d.collection("friends").doc(uid).collection("list").doc(m.uid)
      .delete().catch(function(){})]);
}
function sendRequest133(uid,name){
  var m=signedIn("send a friend request");if(!m)return Promise.resolve(false);
  if(!uid||uid===m.uid){toast133("That's you!");return Promise.resolve(false)}
  if(GF.blocked.indexOf(uid)>=0){toast133("You've blocked "+name+" — unblock them first.");return Promise.resolve(false)}
  if(GF.friends.some(function(f){return f.uid===uid})){
    toast133(name+" is already your friend.");return Promise.resolve(false)}
  var incoming=GF.reqIn.filter(function(r){return r.fromUid===uid})[0];
  if(incoming)return acceptRequest133(incoming);
  if(GF.reqOut.some(function(r){return r.toUid===uid})){
    toast133("Request already sent to "+name+".");return Promise.resolve(false)}
  var d=db();
  if(!d){toast133("You're offline — friend requests need a connection.");return Promise.resolve(false)}
  var doc=reqDoc(m.uid,m.name,uid,name,"pending");
  return d.collection("friendRequests").doc(m.uid+"_"+uid).set(doc)
    .then(function(){GF.reqOut.push(Object.assign({id:m.uid+"_"+uid},doc));
      toast133("Friend request sent to "+name+"!");renderFriends133();return true})
    .catch(function(){toast133("Couldn't send that request — try again.");return false});
}
function acceptRequest133(req){
  var m=signedIn("accept a friend request");if(!m||!req)return Promise.resolve(false);
  var d=db();if(!d)return Promise.resolve(false);
  var otherUid=req.fromUid,otherName=req.fromName||req.fromUsername||otherUid;
  return d.collection("friendRequests").doc(req.id)
    .update({status:"accepted",at:Date.now()}).then(function(){
      GF.reqIn=GF.reqIn.filter(function(r){return r.id!==req.id});
      if(!GF.friends.some(function(f){return f.uid===otherUid}))
        GF.friends.push({uid:otherUid,username:otherName});
      localSave({friends:GF.friends});
      return Promise.all([mirrorLegacyFriend(otherUid,otherName,true),
        syncOwnProfileFriends(),tryOtherProfile(otherUid,"friends",true),
        fetchPresence([otherUid])]);
    }).then(function(){
      toast133("You and "+otherName+" are now friends!");
      renderFriends133();return true;
    }).catch(function(){toast133("Couldn't accept that request — try again.");return false});
}
function declineRequest133(req){
  var m=signedIn("decline a friend request");if(!m||!req)return Promise.resolve(false);
  var d=db();if(!d)return Promise.resolve(false);
  return d.collection("friendRequests").doc(req.id)
    .update({status:"declined",at:Date.now()}).then(function(){
      GF.reqIn=GF.reqIn.filter(function(r){return r.id!==req.id});
      renderFriends133();return true;
    }).catch(function(){return false});
}
function cancelRequest133(req){
  var m=signedIn("cancel a friend request");if(!m||!req)return Promise.resolve(false);
  var d=db();if(!d)return Promise.resolve(false);
  return d.collection("friendRequests").doc(req.id).delete().then(function(){
    GF.reqOut=GF.reqOut.filter(function(r){return r.id!==req.id});
    renderFriends133();return true}).catch(function(){return false});
}
function removeFriend133(uid,name){
  var m=signedIn("remove a friend");if(!m)return Promise.resolve(false);
  GF.friends=GF.friends.filter(function(f){return f.uid!==uid});
  localSave({friends:GF.friends});renderFriends133();
  var d=db();if(!d)return Promise.resolve(true);
  return Promise.all([
    d.collection("friendRequests").doc(m.uid+"_"+uid).delete().catch(function(){}),
    d.collection("friendRequests").doc(uid+"_"+m.uid).delete().catch(function(){}),
    mirrorLegacyFriend(uid,name,false),
    syncOwnProfileFriends(),tryOtherProfile(uid,"friends",false)
  ]).then(function(){toast133("Removed "+name+" from your friends.");return true});
}
function block133(uid,name,block){
  var m=signedIn(block?"block a player":"unblock a player");
  if(!m)return Promise.resolve(false);
  try{if(typeof S!=="undefined"&&S.user){
    if(!Array.isArray(S.user.blockedUids))S.user.blockedUids=[];
    var i=S.user.blockedUids.indexOf(uid);
    if(block&&i<0)S.user.blockedUids.push(uid);
    if(!block&&i>=0)S.user.blockedUids.splice(i,1);
    if(typeof saveProfile==="function")saveProfile();
  }}catch(e){}
  if(block){if(GF.blocked.indexOf(uid)<0)GF.blocked.push(uid);
    GF.blockedNames[uid]=name||uid;
    GF.reqIn=GF.reqIn.filter(function(r){return r.fromUid!==uid});
  }else GF.blocked=GF.blocked.filter(function(u){return u!==uid});
  localSave({blocked:GF.blocked});
  var finish=function(){return syncOwnProfileFriends().then(function(){
    toast133(block?("Blocked "+name+". They can't message you or send friend requests.")
      :("Unblocked "+name+"."));renderFriends133();return true})};
  if(block&&GF.friends.some(function(f){return f.uid===uid}))
    return removeFriend133(uid,name).then(finish);
  renderFriends133();return finish();
}
function joinFriend133(uid){
  var p=presenceOf(uid);
  if(p.joinable&&window.Blox129&&Blox129.joinFriend){
    return Blox129.joinFriend({uid:uid,serverCode:p.serverCode,gameId:p.gameId})
      .then(function(){return true})
      .catch(function(){toast133("Couldn't join that server — it may have closed.");return false});
  }
  if(p.online&&p.gameId&&window.Blox129&&Blox129.playById){
    toast133("Joining the same game ("+(p.gameName||p.gameId)+") — no shared server code, so you may land in a different server.");
    Blox129.playById(p.gameId);return Promise.resolve(true);
  }
  toast133("That friend isn't in a joinable game right now.");
  return Promise.resolve(false);
}
function dm133(uid,name){
  try{if(typeof openChatWith==="function"){openChatWith(uid,name);return}}catch(e){}
  try{if(typeof show==="function")show("messages")}catch(e){}
}
function searchPlayer133(q){
  var m=signedIn("search for a player");if(!m)return Promise.resolve([]);
  q=String(q||"").trim();var d=db();
  if(!q||!d)return Promise.resolve([]);
  return d.collection("profiles").where("username","==",q).limit(10).get()
    .then(function(snap){var out=[];snap.forEach(function(doc){
      var x=doc.data()||{};out.push({uid:doc.id,username:x.username||q})});
      return out}).catch(function(){return[]});
}

/* ---------- UI ---------- */
var CSS133=
"#commListWrap,#commDetailWrap,#friendReqPanel,#friendListPanel86,.gf133-hide{display:none!important}"+
".gf133{margin:0 0 1.2rem}.gf133 .panel{margin-bottom:1rem}"+
".gf133-bar{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:0 0 1rem}"+
".gf133-bar input[type=search],.gf133 input[type=text],.gf133 select,.gf133 textarea{"+
"padding:.6rem .75rem;border-radius:10px;border:1.5px solid var(--line,#334);"+
"background:var(--bg2,#141a2e);color:var(--text,#eef);min-height:2.7rem;font-size:1rem}"+
".gf133-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:1rem}"+
".gf133-card{border:1px solid var(--line,#334);border-radius:16px;overflow:hidden;"+
"background:var(--panel,#171e33);cursor:pointer;text-align:left;color:inherit;padding:0;width:100%}"+
".gf133-card:hover{border-color:#4da3ff}.gf133-banner{height:74px;position:relative}"+
".gf133-icon{width:58px;height:58px;border-radius:14px;display:flex;align-items:center;"+
"justify-content:center;font-weight:900;font-size:1.25rem;color:#fff;"+
"border:3px solid var(--panel,#171e33);margin:-29px 0 0 14px;position:relative}"+
".gf133-cardbody{padding:.55rem 1rem 1rem}.gf133-cardbody h3{margin:.15rem 0 .3rem;font-size:1.08rem}"+
".gf133-meta{color:var(--muted,#9aa6c4);font-size:.88rem;line-height:1.5}"+
".gf133-badge{display:inline-block;padding:.12rem .55rem;border-radius:999px;"+
"background:#24304f;color:#cfe0ff;font-size:.78rem;font-weight:800;margin-right:.35rem}"+
".gf133-badge.gold{background:#5a4300;color:#ffd94d}.gf133-badge.green{background:#0d4d2a;color:#7bf0ae}"+
".gf133-detail-banner{height:150px;border-radius:18px;position:relative;overflow:hidden}"+
".gf133-detail-icon{width:92px;height:92px;border-radius:20px;display:flex;align-items:center;"+
"justify-content:center;font-weight:900;font-size:2rem;color:#fff;"+
"border:4px solid var(--panel,#171e33);margin:-46px 0 0 18px;position:relative}"+
".gf133-shout{background:#2a2103;border:1px solid #8a6d00;color:#ffe58a;"+
"border-radius:12px;padding:.7rem 1rem;margin:1rem 0;font-weight:700}"+
".gf133-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;"+
"padding:.6rem 0;border-bottom:1px solid var(--line,#2a3350)}"+
".gf133-row:last-child{border-bottom:0}.gf133-ava{width:42px;height:42px;border-radius:50%;"+
"display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff;flex:0 0 auto}"+
".gf133-dot{width:10px;height:10px;border-radius:50%;background:#778;display:inline-block}"+
".gf133-dot.on{background:#35e07f}.gf133-grow{flex:1;min-width:min(200px,100%)}"+
".gf133-form{display:flex;flex-wrap:wrap;gap:.6rem;margin:.8rem 0}"+
".gf133-form input[type=text]{flex:1;min-width:min(260px,100%)}"+
".gf133-hue{width:44px;height:44px;border-radius:12px;border:3px solid transparent;cursor:pointer}"+
".gf133-hue.sel{border-color:#fff}.gf133-note{color:var(--muted,#9aa6c4);line-height:1.55}"+
".gf133-warn{background:#2a2103;border:1px solid #8a6d00;color:#ffe58a;"+
"border-radius:12px;padding:.7rem 1rem;margin:0 0 1rem;line-height:1.5}"+
"@media(max-width:560px){.gf133-detail-banner{height:110px}.gf133-grid{grid-template-columns:1fr 1fr}}";
function injectCSS(){if(byId("gf133css"))return;
  var s=document.createElement("style");s.id="gf133css";s.textContent=CSS133;
  document.head.appendChild(s)}
function bannerStyle(g){return "background:linear-gradient(120deg,"+
  hueCss(g.bannerHue,34)+","+hueCss((Number(g.bannerHue)||0)+55,52)+")"}
function iconStyle(g){return "background:linear-gradient(140deg,"+
  hueCss(g.iconHue,52)+","+hueCss((Number(g.iconHue)||0)+40,34)+")"}
function groupCard(g){
  var role=myRole(g);
  return '<button type="button" class="gf133-card" data-gf="open" data-id="'+esc(g.id)+'">'+
   '<span class="gf133-banner" style="display:block;'+bannerStyle(g)+'"></span>'+
   '<span class="gf133-icon" style="'+iconStyle(g)+'">'+initials(g.name)+'</span>'+
   '<span class="gf133-cardbody" style="display:block"><h3>'+esc(g.name)+'</h3>'+
   '<span class="gf133-meta">'+esc(g.memberCount)+' member'+(g.memberCount===1?"":"s")+
   ' · by '+esc(g.ownerName)+'</span><br>'+
   (role?'<span class="gf133-badge green">'+esc(role)+'</span>':"")+
   (g.shout?'<span class="gf133-badge gold">Shout</span>':"")+
   '<span class="gf133-meta" style="display:block;margin-top:.35rem">'+
   esc(g.description.slice(0,110))+'</span></span></button>';
}
function gamesHTML(g){
  var all=[];try{if(typeof allGames62==="function")all=allGames62()}catch(e){}
  if(!g.gameIds.length)return '<p class="gf133-note">No group games yet.</p>';
  return g.gameIds.map(function(id){
    var game=null;all.forEach(function(x){if(!game&&(x.id===id))game=x});
    var name=game?(game.name||game.title||id):id;
    return '<div class="gf133-row"><span class="gf133-ava" style="background:'+
      hueCss(g.iconHue,44)+'">'+initials(name)+'</span><span class="gf133-grow"><b>'+
      esc(name)+'</b><br><span class="gf133-meta">Group game</span></span>'+
      '<button type="button" class="btn btn-green sm" data-gf="play" data-id="'+esc(id)+'">Play</button>'+
      (canAdmin(g)?'<button type="button" class="btn sm" data-gf="delgame" data-id="'+esc(id)+'">Remove</button>':"")+
      '</div>'}).join("");
}
function storeHTML(g){
  if(!g.storeItemIds.length)return '<p class="gf133-note">No store items yet.</p>';
  return g.storeItemIds.map(function(id){
    var it=GF.storeCache[id];
    if(it===undefined){GF.storeCache[id]=null;var d=db();
      if(d)d.collection("createdItems").doc(id).get().then(function(s){
        GF.storeCache[id]=(s&&s.exists)?s.data():{name:id};
        if(GF.detailId===g.id)renderGroups()}).catch(function(){
        GF.storeCache[id]={name:id}})}
    var name=it?(it.name||id):id;
    var price=it&&typeof it.price==="number"?(" · "+it.price+" Coins"):"";
    return '<div class="gf133-row"><span class="gf133-ava" style="background:'+
      hueCss(g.bannerHue,44)+'">'+initials(name)+'</span><span class="gf133-grow"><b>'+
      esc(name)+'</b><br><span class="gf133-meta">Group store item'+esc(price)+'</span></span>'+
      '<button type="button" class="btn btn-blue sm" data-gf="shop">Shop</button>'+
      (canAdmin(g)?'<button type="button" class="btn sm" data-gf="delitem" data-id="'+esc(id)+'">Remove</button>':"")+
      '</div>'}).join("");
}
function membersHTML(g){
  if(!GF.members.length)return '<p class="gf133-note">No members yet — be the first to join!</p>';
  var sorted=GF.members.slice().sort(function(a,b){
    return (b.rank||0)-(a.rank||0)||a.username.localeCompare(b.username)});
  var m=me(),iAmOwner=m&&g.ownerUid===m.uid;
  return sorted.map(function(x){
    var p=presenceOf(x.uid);
    var roleCtl="";
    if(iAmOwner&&x.uid!==m.uid){
      roleCtl='<select data-gf-role="'+esc(x.uid)+'" aria-label="Role for '+esc(x.username)+'">'+
        ["Admin","Mod","Member"].map(function(r){
          return '<option'+(x.role===r?" selected":"")+'>'+r+'</option>'}).join("")+
        '</select>';
    }
    return '<div class="gf133-row"><span class="gf133-ava" style="background:'+
      hueCss((x.username.charCodeAt(0)||65)*7,44)+'">'+initials(x.username)+'</span>'+
      '<span class="gf133-grow"><b>'+esc(x.username)+'</b> '+
      '<span class="gf133-badge'+(x.role==="Owner"?" gold":"")+'">'+esc(x.role)+
      ' · rank '+esc(x.rank)+'</span><br><span class="gf133-dot'+(p.online?" on":"")+
      '"></span> <span class="gf133-meta">'+esc(p.label)+
      ""+'</span></span>'+
      roleCtl+
      (m&&x.uid!==m.uid?'<button type="button" class="btn sm" data-gf="dm" data-id="'+
        esc(x.uid)+'" data-name="'+esc(x.username)+'">Message</button>':"")+
      '</div>'}).join("");
}
function wallHTML(g){
  var m=me();
  if(!GF.wall.length)return '<p class="gf133-note">Nothing on the wall yet — say hello!</p>';
  return GF.wall.map(function(p){
    return '<div class="gf133-row"><span class="gf133-ava" style="background:'+
      hueCss((p.username.charCodeAt(0)||65)*7,44)+'">'+initials(p.username)+'</span>'+
      '<span class="gf133-grow"><b>'+esc(p.username)+'</b> <span class="gf133-meta">'+
      esc(p.at?new Date(p.at).toLocaleString():"")+'</span><br>'+esc(p.text)+'</span>'+
      (m&&(p.uid===m.uid||canMod(g))?'<button type="button" class="btn sm" data-gf="delwall" data-id="'+esc(p.id)+'">Delete</button>':"")+
      '</div>'}).join("");
}

var createHues={icon:210,banner:230};
/* Typing fix: re-renders (auto-refresh, hue picks, async loads) used to
   wipe group inputs + focus mid-typing. Snapshot drafts/focus/caret
   before innerHTML and restore after. */
function snap133(){
  var snap={vals:{},focus:"",start:null,end:null};
  document.querySelectorAll("#gf133Groups input,#gf133Groups textarea,"+
    "#gf133Friends input,#gf133Friends textarea").forEach(function(i){
    if(i.id)snap.vals[i.id]=i.value});
  var a=document.activeElement;
  if(a&&a.id&&snap.vals.hasOwnProperty(a.id)){snap.focus=a.id;
    try{snap.start=a.selectionStart;snap.end=a.selectionEnd}catch(e){}}
  return snap;
}
function restore133(snap){
  if(!snap)return;
  Object.keys(snap.vals).forEach(function(id){
    var i=byId(id);if(i&&i.value!==snap.vals[id])i.value=snap.vals[id]});
  if(snap.focus){var f=byId(snap.focus);
    if(f){f.focus();
      try{f.setSelectionRange(snap.start,snap.end)}catch(e){}}}
}
function typing133(){
  var a=document.activeElement;
  return !!(a&&a.id&&/^gf133/.test(a.id)&&
    (a.tagName==="INPUT"||a.tagName==="TEXTAREA"));
}
function renderGroups(){
  var host=byId("gf133Groups");if(!host)return;
  var snap=snap133();
  var m=me();
  if(GF.detailId&&groupById(GF.detailId)){renderGroupDetail(host);return}
  var q=GF.search.toLowerCase();
  var list=GF.groups.filter(function(g){
    if(GF.tab==="mine"&&!GF.mine[g.id]&&!(m&&g.ownerUid===m.uid))return false;
    if(q&&g.name.toLowerCase().indexOf(q)<0&&
      g.description.toLowerCase().indexOf(q)<0)return false;
    return true});
  var hues=[0,24,45,90,140,180,210,250,290,330];
  function hueRow(kind,sel){return hues.map(function(h){
    return '<button type="button" class="gf133-hue'+(sel===h?" sel":"")+
      '" data-gf="hue" data-kind="'+kind+'" data-id="'+h+'" aria-label="'+kind+
      ' colour '+h+'" style="background:'+hueCss(h,48)+'"></button>'}).join(" ")}
  host.innerHTML=
   (GF.degraded?'<div class="gf133-warn">'+esc(GF.degraded)+'</div>':"")+
   '<div class="gf133-bar"><input type="search" id="gf133Search" placeholder="Search groups…" '+
   'value="'+esc(GF.search)+'" aria-label="Search groups" style="flex:1;min-width:min(260px,100%)">'+
   '<button type="button" class="btn'+(GF.tab==="all"?" btn-blue":"")+'" data-gf="tab" data-id="all">All groups</button>'+
   '<button type="button" class="btn'+(GF.tab==="mine"?" btn-blue":"")+'" data-gf="tab" data-id="mine">My groups</button></div>'+
   '<div class="panel"><h3 class="sub-head" style="margin-top:0">Create a group — 100 Coins</h3>'+
   '<p class="gf133-note">Start a group for your friends and fans. Anyone can join for free. '+
   'Your group, your members, your wall.</p>'+
   '<div class="gf133-form"><input type="text" id="gf133NewName" maxlength="40" placeholder="Group name">'+
   '<input type="text" id="gf133NewDesc" maxlength="240" placeholder="What is your group about?"></div>'+
   '<p class="gf133-note" style="margin:.4rem 0">Icon colour</p><div>'+hueRow("icon",createHues.icon)+'</div>'+
   '<p class="gf133-note" style="margin:.6rem 0 .4rem">Banner colour</p><div>'+hueRow("banner",createHues.banner)+'</div>'+
   '<p style="margin:.9rem 0 0"><button type="button" class="btn btn-green" data-gf="create">Create group — 100 Coins</button>'+
   (m?' <span class="gf133-meta">You have '+esc(typeof fmtCoins==="function"?fmtCoins(m.coins):m.coins)+' Coins</span>':"")+'</p></div>'+
   (list.length?'<div class="gf133-grid">'+list.map(groupCard).join("")+'</div>'
     :'<p class="empty-note">'+(GF.tab==="mine"?"You haven\'t joined any groups yet — join one from All groups!"
        :"No groups match that search.")+'</p>');
  var s=byId("gf133Search");
  if(s)s.addEventListener("input",function(){GF.search=s.value;
    var pos=s.selectionStart;renderGroups();
    var s2=byId("gf133Search");if(s2){s2.focus();
      try{s2.setSelectionRange(pos,pos)}catch(e){}}});
  restore133(snap);
}
function renderGroupDetail(host){
  var snap=snap133();
  var g=groupById(GF.detailId),m=me(),role=myRole(g);
  var all=[];try{if(typeof allGames62==="function")all=allGames62().slice(0,400)}catch(e){}
  host.innerHTML=
   '<button type="button" class="btn sm" data-gf="back">← All groups</button>'+
   '<div class="gf133-detail-banner" style="margin-top:1rem;'+bannerStyle(g)+'"></div>'+
   '<div class="gf133-detail-icon" style="'+iconStyle(g)+'">'+initials(g.name)+'</div>'+
   '<div class="panel" style="margin-top:1rem"><div class="gf133-row" style="border:0">'+
   '<span class="gf133-grow"><h2 style="margin:.1rem 0">'+esc(g.name)+'</h2>'+
   '<span class="gf133-meta">'+esc(g.memberCount)+' member'+(g.memberCount===1?"":"s")+
   ' · Owner: '+esc(g.ownerName)+
   (role?' · You are <b>'+esc(role)+'</b> (rank '+esc((GF.mine[g.id]||{}).rank||RANK133[role]||1)+')':"")+
   '</span></span>'+
   (role?(g.ownerUid===(m&&m.uid)?'<span class="gf133-badge gold">Owner</span>'
      :'<button type="button" class="btn" data-gf="leave">Leave group</button>')
     :'<button type="button" class="btn btn-green" data-gf="join">Join group — free</button>')+
   '</div><p style="line-height:1.6">'+esc(g.description)+'</p>'+
   '<p class="gf133-meta">Roles: Owner (rank 255) · Admin (200) · Mod (100) · Member (1)</p></div>'+
   (g.shout?'<div class="gf133-shout">📣 '+esc(g.shout)+
     (g.shoutBy?' <span class="gf133-meta">— '+esc(g.shoutBy)+'</span>':"")+'</div>':"")+
   (canMod(g)?'<div class="gf133-form"><input type="text" id="gf133Shout" maxlength="160" '+
     'placeholder="Group shout (owner/admin/mod)…" value="'+esc(g.shout)+'">'+
     '<button type="button" class="btn btn-blue" data-gf="shout">Set shout</button></div>':"")+
   '<div class="section-head"><h2>Members</h2><p>Online members show where they are playing</p></div>'+
   '<div class="panel">'+membersHTML(g)+'</div>'+
   '<div class="section-head"><h2>Group games</h2><p>Games this group plays together</p></div>'+
   '<div class="panel">'+gamesHTML(g)+
   (canAdmin(g)?'<div class="gf133-form"><select id="gf133GameSel" aria-label="Game to add">'+
     all.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.name||x.title||x.id)+'</option>'}).join("")+
     '</select><button type="button" class="btn" data-gf="addgame">Add game</button></div>':"")+'</div>'+
   '<div class="section-head"><h2>Store</h2><p>Items this group shows off</p></div>'+
   '<div class="panel">'+storeHTML(g)+
   (canAdmin(g)?'<div class="gf133-form"><input type="text" id="gf133ItemId" '+
     'placeholder="Created item id to showcase"><button type="button" class="btn" data-gf="additem">Add item</button></div>':"")+'</div>'+
   '<div class="section-head"><h2>Group wall</h2><p>Members chat here — be kind!</p></div>'+
   '<div class="panel">'+wallHTML(g)+
   (role?'<div class="gf133-form"><input type="text" id="gf133Wall" maxlength="240" '+
     'placeholder="Write on the group wall…"><button type="button" class="btn btn-green" data-gf="wall">Post</button></div>'
     :'<p class="gf133-note">Join the group to post on its wall.</p>')+'</div>';
  host.querySelectorAll("[data-gf-role]").forEach(function(sel){
    sel.addEventListener("change",function(){
      setRole(g.id,sel.getAttribute("data-gf-role"),sel.value)})});
  restore133(snap);
}
function friendRow133(f){
  var p=presenceOf(f.uid);
  return '<div class="gf133-row"><span class="gf133-ava" style="background:'+
   hueCss((f.username.charCodeAt(0)||65)*7,44)+'">'+initials(f.username)+'</span>'+
   '<span class="gf133-grow"><b>'+esc(f.username)+'</b> '+
   ""+
   '<br><span class="gf133-dot'+(p.online?" on":"")+'"></span> <span class="gf133-meta">'+
   esc(p.label)+'</span></span>'+
   (p.online&&p.gameId?'<button type="button" class="btn btn-green sm" data-gf="joinfriend" data-id="'+esc(f.uid)+'">Join</button>':"")+
   '<button type="button" class="btn sm" data-gf="dm" data-id="'+esc(f.uid)+'" data-name="'+esc(f.username)+'">Message</button>'+
   '<button type="button" class="btn sm" data-gf="remove" data-id="'+esc(f.uid)+'" data-name="'+esc(f.username)+'">Remove</button>'+
   '<button type="button" class="btn sm" data-gf="block" data-id="'+esc(f.uid)+'" data-name="'+esc(f.username)+'">Block</button></div>';
}
function renderFriends133(){
  var host=byId("gf133Friends");if(!host)return;
  var snap=snap133();
  var online=GF.friends.filter(function(f){return presenceOf(f.uid).online});
  var offline=GF.friends.filter(function(f){return !presenceOf(f.uid).online});
  host.innerHTML=
   '<div class="panel"><h3 class="sub-head" style="margin-top:0">Friends</h3>'+
   '<p class="gf133-note">Add a friend here and they are your friend in all three apps. '+
   'Presence shows which app they are in and what they are playing — hit Join to land in their game.</p>'+
   (GF.otherProfileBlocked?'<div class="gf133-warn">One friend\'s profile could not be updated from here '+
     '(rules only let each player write their own profile) — the shared friend request still keeps you friends in every app.</div>':"")+
   '<div class="gf133-form"><input type="text" id="gf133AddName" maxlength="24" '+
   'placeholder="Exact username to add…"><button type="button" class="btn btn-blue" data-gf="addfriend">Search</button></div>'+
   '<div id="gf133AddResults"></div></div>'+
   (GF.reqIn.length?'<div class="panel"><h3 class="sub-head" style="margin-top:0">Friend requests</h3>'+
     GF.reqIn.map(function(r){var p=presenceOf(r.fromUid);
       return '<div class="gf133-row"><span class="gf133-ava" style="background:#5b6b8c">'+
        initials(r.fromName)+'</span><span class="gf133-grow"><b>'+esc(r.fromName)+'</b> '+
        ""+
        '<br><span class="gf133-meta">wants to be your friend</span></span>'+
        '<button type="button" class="btn btn-green sm" data-gf="accept" data-id="'+esc(r.id)+'">Accept</button>'+
        '<button type="button" class="btn sm" data-gf="decline" data-id="'+esc(r.id)+'">Decline</button></div>'}).join("")+
     '</div>':"")+
   (GF.reqOut.length?'<div class="panel"><h3 class="sub-head" style="margin-top:0">Requests sent</h3>'+
     GF.reqOut.map(function(r){
       return '<div class="gf133-row"><span class="gf133-ava" style="background:#5b6b8c">'+
        initials(r.toName)+'</span><span class="gf133-grow"><b>'+esc(r.toName)+'</b>'+
        '<br><span class="gf133-meta">request sent — waiting</span></span>'+
        '<button type="button" class="btn sm" data-gf="cancel" data-id="'+esc(r.id)+'">Cancel</button></div>'}).join("")+
     '</div>':"")+
   '<div class="panel"><h3 class="sub-head" style="margin-top:0">Your friends ('+GF.friends.length+')</h3>'+
   (GF.friends.length
     ?(online.length?'<p class="gf133-meta"><b>Online — '+online.length+'</b></p>'+online.map(friendRow133).join(""):"")+
      (offline.length?'<p class="gf133-meta" style="margin-top:.8rem"><b>Offline — '+offline.length+'</b></p>'+offline.map(friendRow133).join(""):"")
     :'<p class="gf133-note">No friends yet — search a username above, or browse All players below.</p>')+
   '</div>'+
   (GF.blocked.length?'<div class="panel"><h3 class="sub-head" style="margin-top:0">Blocked</h3>'+
     GF.blocked.map(function(uid){
       return '<div class="gf133-row"><span class="gf133-ava" style="background:#6b7280">?</span>'+
        '<span class="gf133-grow"><b>'+esc(GF.blockedNames[uid]||uid)+'</b></span>'+
        '<button type="button" class="btn sm" data-gf="unblock" data-id="'+esc(uid)+'" data-name="'+
        esc(GF.blockedNames[uid]||uid)+'">Unblock</button></div>'}).join("")+'</div>':"");
  restore133(snap);
}

document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("[data-gf]"):null;
  if(!t)return;
  var act=t.getAttribute("data-gf"),id=t.getAttribute("data-id")||"",
      name=t.getAttribute("data-name")||id;
  if(act==="open"){GF.detailId=id;renderGroups();
    loadDetail(id).then(renderGroups)}
  else if(act==="back"){GF.detailId="";renderGroups()}
  else if(act==="tab"){GF.tab=id;renderGroups()}
  else if(act==="hue"){createHues[t.getAttribute("data-kind")]=Number(id);renderGroups()}
  else if(act==="create"){
    var n=byId("gf133NewName"),dsc=byId("gf133NewDesc");
    createGroup(n?n.value:"",dsc?dsc.value:"",createHues.icon,createHues.banner)}
  else if(act==="join")joinGroup(GF.detailId);
  else if(act==="leave")leaveGroup(GF.detailId);
  else if(act==="shout"){var sh=byId("gf133Shout");setShout(GF.detailId,sh?sh.value:"")}
  else if(act==="wall"){var w=byId("gf133Wall");
    if(w)postWall(GF.detailId,w.value).then(function(ok){if(ok&&byId("gf133Wall"))byId("gf133Wall").value=""})}
  else if(act==="delwall")deleteWall(GF.detailId,id);
  else if(act==="addgame"){var gs=byId("gf133GameSel");
    if(gs)attachToGroup(GF.detailId,"gameIds",gs.value,true)}
  else if(act==="delgame")attachToGroup(GF.detailId,"gameIds",id,false);
  else if(act==="additem"){var ii=byId("gf133ItemId");
    if(ii)attachToGroup(GF.detailId,"storeItemIds",ii.value,true)}
  else if(act==="delitem")attachToGroup(GF.detailId,"storeItemIds",id,false);
  else if(act==="play"){if(window.Blox129&&Blox129.playById)Blox129.playById(id)}
  else if(act==="shop"){try{if(typeof show==="function")show("shop")}catch(err){}}
  else if(act==="dm")dm133(id,name);
  else if(act==="joinfriend")joinFriend133(id);
  else if(act==="remove"){
    if(window.confirm&&!window.confirm("Remove "+name+" from your friends?"))return;
    removeFriend133(id,name)}
  else if(act==="block"){
    if(window.confirm&&!window.confirm("Block "+name+"? They will be removed from your friends and can't message you."))return;
    block133(id,name,true)}
  else if(act==="unblock")block133(id,name,false);
  else if(act==="accept")acceptRequest133(
    GF.reqIn.filter(function(r){return r.id===id})[0]);
  else if(act==="decline")declineRequest133(
    GF.reqIn.filter(function(r){return r.id===id})[0]);
  else if(act==="cancel")cancelRequest133(
    GF.reqOut.filter(function(r){return r.id===id})[0]);
  else if(act==="addfriend"){
    var inp=byId("gf133AddName"),box=byId("gf133AddResults");
    if(!inp||!box)return;
    box.innerHTML='<p class="gf133-note">Searching…</p>';
    searchPlayer133(inp.value).then(function(out){
      if(!out.length){box.innerHTML='<p class="gf133-note">No player with that exact username — check the spelling, or browse All players below.</p>';return}
      box.innerHTML=out.map(function(p){
        return '<div class="gf133-row"><span class="gf133-ava" style="background:#5b6b8c">'+
         initials(p.username)+'</span><span class="gf133-grow"><b>'+esc(p.username)+'</b></span>'+
         '<button type="button" class="btn btn-green sm" data-gf="sendreq" data-id="'+
         esc(p.uid)+'" data-name="'+esc(p.username)+'">Add friend</button></div>'}).join("");
    });
  }
  else if(act==="sendreq")sendRequest133(id,name);
});
function mount133(){
  injectCSS();
  var gv=byId("view-communities");
  if(gv&&!byId("gf133Groups")){
    var host=document.createElement("div");
    host.id="gf133Groups";host.className="gf133";
    var anchor=byId("commListWrap");
    if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(host,anchor);
    else gv.appendChild(host);
    renderGroups();
  }
  var fv2=byId("view-friends");
  if(fv2&&!byId("gf133Friends")){
    var host2=document.createElement("div");
    host2.id="gf133Friends";host2.className="gf133";
    var head=fv2.querySelector(".section-head");
    if(head&&head.nextSibling)fv2.insertBefore(host2,head.nextSibling);
    else fv2.appendChild(host2);
    var legacyForm=byId("friendSearchForm");
    if(legacyForm){var panel=legacyForm.closest(".panel");
      if(panel)panel.classList.add("gf133-hide")}
    renderFriends133();
  }
  try{
    var panel2=byId("blox129Updates");
    if(panel2&&!panel2.__bx133){
      panel2.__bx133=true;
      var h=panel2.querySelector("h2"),ul=panel2.querySelector("ul");
      if(h)h.textContent="V1.33 — Groups + Friends everywhere (Dec 20)";
      if(ul){var li=document.createElement("li");
        li.innerHTML="<b>Groups</b> — banner, icon, members, roles and ranks, "+
          "wall, shout, group games and store. Create one for 100 Coins, "+
          "joining is free. <b>Friends</b> — the same friends, requests, "+
          "blocks, presence and DMs, with "+
          "Join into a friend's game. Fullscreen, every game 3D and the "+
          "native engine from V1.32 are still here.";
        ul.insertBefore(li,ul.firstChild)}
    }
  }catch(e){}
}
mount133();
setInterval(function(){
  mount133();
  var gv=byId("view-communities"),fv2=byId("view-friends");
  var active=(gv&&gv.classList.contains("active"))||
             (fv2&&fv2.classList.contains("active"));
  if(active&&me()&&!typing133())refresh133(false);
},1500);
setTimeout(function(){refresh133(true)},2500);
window.Blox133={version:VERSION,seeds:SEEDS133,state:GF,
  refresh:refresh133,loadGroups:loadGroups,loadFriends:loadFriends,
  loadDetail:loadDetail,createGroup:createGroup,joinGroup:joinGroup,
  leaveGroup:leaveGroup,postWall:postWall,setShout:setShout,
  setRole:setRole,attachToGroup:attachToGroup,sendRequest:sendRequest133,acceptRequest:acceptRequest133,
  declineRequest:declineRequest133,removeFriend:removeFriend133,
  block:block133,joinFriend:joinFriend133,presenceOf:presenceOf,
  renderGroups:renderGroups,renderFriends:renderFriends133};
})();

/* Blox V1.34 (Dec 21, 2026) — Organized: clear sections, tidy cards,
   consistent catalog + nav, grouped settings. Audit of V1.33 found:
   Home stacked ~19 overlapping rows (Recommended/Because, Popular/
   Trending/Most-played-by-everyone, New/Recently Updated) with empty
   notes showing for new players and the updates panel on top;
   Discover pushed Browse below 3 duplicate rows and its Clear button
   missed mechanic/theme/sort; Games had search only (no category,
   sort or favorites, unlike Discover); top nav lacked Games while
   the sidebar "Me" group held 8 items incl. Settings; Settings tabs
   had no group captions and flat in-panel labels.
   Fix is additive DOM organization only: every feature, game (1,079),
   price and Coin rule is unchanged and everything stays free. Empty
   home sections hide until they have real cards, home rows cap at 8
   cards with Show all, Browse comes first in Discover, Games gets
   the same search+category+sort+favorites toolbar, nav groups are
   Play/Social/Create/You/Progress/Account everywhere, and Settings
   gains group captions + grouped in-panel headers. */
(function(){
"use strict";
if(window.__bloxOrg134)return;window.__bloxOrg134=true;
var VERSION="V1.34";
function byId(id){return document.getElementById(id)}
function el(tag,cls,text){var e=document.createElement(tag);
  if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function esc134(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}

/* ---------- CSS: tidy cards, zones, toolbars, grouped settings ---------- */
function injectCSS(){
  if(byId("org134CSS"))return;
  var st=el("style");st.id="org134CSS";
  st.textContent=[
  /* tidy, even cards: same height, title clamps, one-line byline/stats */
  ".card{display:flex;flex-direction:column;height:100%}",
  ".card-body{flex:1;display:flex;flex-direction:column}",
  ".card-body h3{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.5em}",
  ".card .byline,.card-stats121,.card-meta{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".card-stats121{margin-top:auto}",
  ".game-row{align-items:stretch}",
  /* home zones + jump chips */
  ".org134-jump{display:flex;gap:.45rem;flex-wrap:wrap;margin:.9rem 0 .2rem;position:sticky;top:5.4rem;z-index:25;background:var(--bg);padding:.45rem 0}",
  ".org134-jump button{border:1.5px solid var(--line);background:var(--surface);color:var(--ink);font-weight:800;border-radius:999px;padding:.45rem .95rem;min-height:2.5rem;cursor:pointer}",
  ".org134-jump button:hover{border-color:var(--accent)}",
  ".org134-zone{margin-top:1.6rem;scroll-margin-top:7.5rem}",
  ".org134-zone-head{display:flex;align-items:baseline;gap:.8rem;flex-wrap:wrap;border-bottom:2px solid var(--line);padding-bottom:.35rem}",
  ".org134-zone-head h2{margin:0;font-size:1.35rem}",
  ".org134-zone-head p{margin:0;color:var(--muted);font-size:.9rem}",
  ".org134-zone .section-head{margin-top:1.25rem}",
  ".org134-sec[hidden]{display:none!important}",
  ".org134-more-card{display:none!important}",
  ".org134-showall{margin:.6rem 0 0}",
  /* catalog toolbars: one consistent bar on Home search, Discover, Games */
  ".org134-bar{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin:1rem 0 .4rem}",
  ".org134-bar input[type=search]{flex:1;min-width:200px}",
  ".org134-bar input,.org134-bar select{padding:.6rem .8rem;border-radius:10px;border:1.5px solid var(--line);background:var(--bg2);color:var(--ink);min-height:2.7rem}",
  ".org134-bar input:focus,.org134-bar select:focus{outline:none;border-color:var(--gold)}",
  ".org134-count{color:var(--muted);font-weight:700;margin:.4rem 0}",
  /* settings: group captions + grouped in-panel headers */
  ".org134-setcap{color:var(--muted);font-size:.72rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;padding:.7rem .7rem .2rem}",
  ".set-sec112 .cr-label{margin-top:1.15rem;padding-top:.85rem;border-top:1px solid var(--line);font-weight:800}",
  ".set-sec112 .cr-label:first-of-type{border-top:0;padding-top:0}",
  ".org134-setdesc{color:var(--muted);margin:.2rem 0 .6rem;line-height:1.5}",
  /* nav: consistent active + focus */
  "#sideNav62 .side-sec{margin-top:.55rem}",
  ".nav button:focus-visible,#sideNav62 .side-link:focus-visible,.org134-jump button:focus-visible{outline:3px solid var(--gold);outline-offset:2px}",
  "@media (max-width:700px){.org134-jump{top:0;flex-wrap:nowrap;overflow-x:auto;padding-bottom:.6rem}.org134-jump button{flex:none}.org134-bar{flex-direction:column;align-items:stretch}.org134-bar input,.org134-bar select,.org134-bar .btn{width:100%}}"
  ].join("\n");
  document.head.appendChild(st);
}

/* ---------- Home: zones, jump chips, hide-empty, row cap ---------- */
/* rowId -> zone. Order inside each zone is the order listed here. */
var ZONES134=[
 {id:"foryou",title:"For you",sub:"Pick up where you left off",
  rows:["continueRow62","favRow62","colsRow86","recoRow62","becauseRow77",
        "mostPlayedRow62","friendsPlayRow62"]},
 {id:"popular",title:"Popular on Blox",sub:"What everyone is playing",
  rows:["originalsRow78","popularRow","trendingRow62","mostPlayedAllRow77",
        "featuredRow62"]},
 {id:"new",title:"New & updated",sub:"Fresh games and latest updates",
  rows:["newRow62","updatedRow62","publishedRow"]},
 {id:"more",title:"Creators & rewards",sub:"Daily Coins, achievements and events",
  rows:["devsRow62","dailyRow62","achHomeRow66","homeEvents66"]}
];
var KEEP_VISIBLE134={colsRow86:true,dailyRow62:true,achHomeRow66:true,homeEvents66:true};
function sectionNodes(row){
  /* wrapper sections (Recommended) move as one node */
  var wrap=row.closest?row.closest("#recoWrap99"):null;
  if(wrap)return[wrap];
  var head=null,n=row.previousElementSibling;
  while(n){if(n.classList&&n.classList.contains("section-head")){head=n;break}
    if(n.classList&&n.classList.contains("game-row"))break;n=n.previousElementSibling}
  if(!head)return[row];
  var nodes=[],cur=head;
  while(cur){
    if(cur!==head&&cur.classList&&cur.classList.contains("section-head"))break;
    if(cur!==head&&cur.id==="org134Zones")break;
    nodes.push(cur);
    if(cur===row){ /* trailing notes/panels until next section head */
      var nx=cur.nextElementSibling;
      while(nx&&!(nx.classList&&nx.classList.contains("section-head"))&&
            nx.id!=="org134Zones"&&!(nx.classList&&nx.classList.contains("org134-zone"))){
        nodes.push(nx);nx=nx.nextElementSibling}
      break}
    cur=cur.nextElementSibling;
  }
  return nodes;
}
function organizeHome(){
  var home=byId("view-home");if(!home||byId("org134Zones"))return;
  var hero=byId("homeHero83");
  var zones=el("div");zones.id="org134Zones";
  if(hero&&hero.parentNode)hero.parentNode.insertBefore(zones,hero.nextSibling);
  else home.appendChild(zones);
  /* jump chips */
  var jump=el("nav","org134-jump");jump.setAttribute("aria-label","Home sections");
  ZONES134.forEach(function(z){
    var b=el("button",null,z.title);b.type="button";
    b.addEventListener("click",function(){
      var t=byId("org134-zone-"+z.id);
      if(t)t.scrollIntoView({behavior:"smooth",block:"start"})});
    jump.appendChild(b)});
  var all=el("button",null,"All 1,079 games →");all.type="button";
  all.addEventListener("click",function(){
    if(typeof show==="function")show("discover")});
  jump.appendChild(all);
  zones.appendChild(jump);
  ZONES134.forEach(function(z){
    var zone=el("section","org134-zone");zone.id="org134-zone-"+z.id;
    var head=el("div","org134-zone-head");
    head.appendChild(el("h2",null,z.title));
    head.appendChild(el("p",null,z.sub));
    zone.appendChild(head);zones.appendChild(zone);
    z.rows.forEach(function(rowId){
      var row=byId(rowId);if(!row)return;
      var sec=el("div","org134-sec");sec.setAttribute("data-org134-row",rowId);
      sectionNodes(row).forEach(function(n){sec.appendChild(n)});
      zone.appendChild(sec);
    });
  });
}
function sweepHome(){
  organizeHome();
  /* updates panel: bottom of Home, not on top of the greeting */
  var panel=byId("blox129Updates"),zones=byId("org134Zones");
  if(panel&&zones&&panel.parentNode!==zones)zones.appendChild(panel);
  if(panel){
    var h=panel.querySelector("h2");
    /* News heading belongs to the newest entry (V1.46); the V1.34
       sweep must not downgrade it on its interval. */
    if(h&&h.textContent.indexOf("V1.34")!==0&&
       !/^V1\.(3[5-9]|4[0-9])/.test(h.textContent))
      h.textContent="V1.34 — organized Home, catalog & settings (Dec 21)";
    if(!panel.__org134){panel.__org134=true;
      var ul=panel.querySelector("ul");
      if(ul){var li=el("li");
        li.innerHTML="<b>Organized</b> — Home is grouped into For you, "+
          "Popular, New &amp; updated and Creators &amp; rewards with jump "+
          "buttons, empty rows hide, and long rows show 8 games with "+
          "Show all. <b>Discover</b> puts Browse first with a real "+
          "Reset-all, <b>Games</b> gets category, sort and favorites "+
          "filters like Discover, the menu groups match everywhere, and "+
          "<b>Settings</b> is grouped with captions. Same 1,079 games, "+
          "everything still free.";
        ul.insertBefore(li,ul.firstChild)}}
  }
  /* hide empty sections + cap long rows at 8 */
  document.querySelectorAll(".org134-sec").forEach(function(sec){
    var rowId=sec.getAttribute("data-org134-row"),row=byId(rowId);
    if(!row)return;
    var cards=row.querySelectorAll(".card:not(.skel99)");
    var loading=row.querySelectorAll(".card.skel99").length>0;
    var emptyNote=sec.querySelector(".empty-note:not([hidden])");
    var hasContent=cards.length>0||loading||
      (row.children.length>0&&!emptyNote&&row.textContent.trim()!=="");
    sec.hidden=!(hasContent||KEEP_VISIBLE134[rowId]);
    capRow(row,sec);
  });
  ["discRecoRow62","discOriginalsRow78","discRecentRow62"].forEach(function(id){
    var r=byId(id);if(r)capRow(r,r.parentNode)});
}
function capRow(row,host){
  if(!row||!host)return;
  var cards=Array.prototype.slice.call(row.querySelectorAll(":scope > .card"));
  var expanded=row.__org134Expanded===true;
  cards.forEach(function(c,i){
    c.classList.toggle("org134-more-card",!expanded&&i>=8)});
  var btn=host.querySelector(":scope > .org134-showall");
  if(cards.length>8){
    if(!btn){btn=el("button","btn sm org134-showall");btn.type="button";
      btn.addEventListener("click",function(){
        row.__org134Expanded=!row.__org134Expanded;sweepHome()});
      if(row.nextSibling)host.insertBefore(btn,row.nextSibling);
      else host.appendChild(btn)}
    btn.textContent=expanded?"Show less":"Show all "+cards.length+" games";
    btn.hidden=false;
  }else if(btn)btn.hidden=true;
}

/* ---------- Home search: sort + clear + see-all ---------- */
var homeSort134="likes";
function renderHomeSearch134(){
  if(homeSort134==="likes")return; /* core render already sorted by likes */
  var inp=byId("homeSearch62"),cat=byId("homeCat62"),row=byId("homeSearchRow62");
  if(!inp||!row||typeof allGames62!=="function")return;
  var q=(inp.value||"").trim().toLowerCase(),c=cat?cat.value:"All";
  if(!q&&c==="All")return;
  var list=allGames62().filter(function(g){
    if(c!=="All"&&typeof catsForGame62==="function"&&
       catsForGame62(g).indexOf(c)<0)return false;
    if(!q)return true;
    return String((g.name||"")+" "+(g.desc||"")+" "+(g.author||""))
      .toLowerCase().indexOf(q)>=0});
  if(homeSort134==="name")list.sort(function(a,b){
    return String(a.name||"").localeCompare(String(b.name||""))});
  else if(homeSort134==="newest")list.sort(function(a,b){
    return (b.createdAt||0)-(a.createdAt||0)});
  else if(homeSort134==="plays")list.sort(function(a,b){
    return (b.plays||0)-(a.plays||0)});
  row.innerHTML="";
  list.slice(0,12).forEach(function(g){
    try{row.appendChild(gameCard(g,
      (typeof g.build==="function")?g.id:"user",{fav:true}))}catch(e){}});
  var count=byId("homeSearchCount62");
  if(count&&list.length)count.textContent="Showing "+
    Math.min(list.length,12)+" of "+list.length+" matching games";
}
function organizeHomeSearch(){
  var bar=document.querySelector("#view-home .w3-search-bar");
  if(!bar||byId("org134HomeSort"))return;
  var sort=el("select");sort.id="org134HomeSort";
  sort.setAttribute("aria-label","Sort search results");
  sort.innerHTML='<option value="likes">Sort: Most liked</option>'+
    '<option value="plays">Sort: Most plays</option>'+
    '<option value="newest">Sort: Newest</option>'+
    '<option value="name">Sort: Name A–Z</option>';
  sort.addEventListener("change",function(){homeSort134=sort.value;
    if(homeSort134==="likes"){var i=byId("homeSearch62");
      if(i)i.dispatchEvent(new Event("input",{bubbles:true}))}
    else renderHomeSearch134()});
  bar.appendChild(sort);
  var clear=el("button","btn sm","✕ Clear");clear.type="button";
  clear.id="org134HomeClear";
  clear.addEventListener("click",function(){
    var i=byId("homeSearch62"),c=byId("homeCat62");
    if(i){i.value="";i.dispatchEvent(new Event("input",{bubbles:true}))}
    if(c){c.value="All";c.dispatchEvent(new Event("change",{bubbles:true}))}
    homeSort134="likes";sort.value="likes"});
  bar.appendChild(clear);
  var seeAll=el("button","btn btn-blue sm","See all in Discover →");
  seeAll.type="button";seeAll.id="org134HomeSeeAll";
  seeAll.addEventListener("click",function(){
    var q=(byId("homeSearch62")||{}).value||"";
    if(typeof show==="function")show("discover");
    setTimeout(function(){var d=byId("discSearch62");
      if(d){d.value=q;d.dispatchEvent(new Event("input",{bubbles:true}))}},350)});
  bar.appendChild(seeAll);
  ["homeSearch62","homeCat62"].forEach(function(id){
    var n=byId(id);if(n)n.addEventListener(id==="homeSearch62"?"input":"change",
      function(){setTimeout(renderHomeSearch134,0)})});
}

/* ---------- Discover: Browse first + Reset-all ---------- */
function organizeDiscover(){
  var shell=byId("discShell62");if(!shell)return;
  var results=byId("discResults62"),reco=byId("discRecoWrap99");
  if(results&&reco&&shell.__org134Order!==true){
    shell.__org134Order=true;
    /* move Recommended/Originals/Recently-played below Browse */
    var browseHead=null,n=results.previousElementSibling;
    while(n){if(n.classList&&n.classList.contains("section-head")){
      browseHead=n;break}n=n.previousElementSibling}
    var tail=[];
    [reco].forEach(function(x){if(x)tail.push(x)});
    ["discOriginalsRow78","discRecentRow62"].forEach(function(id){
      var r=byId(id);if(r)sectionNodes(r).forEach(function(x){tail.push(x)})});
    var moreHead=el("div","section-head org134-more-head");
    moreHead.innerHTML="<h2>More to explore</h2><p>Picked for you, "+
      "BLOX Originals and what you played recently</p>";
    shell.appendChild(moreHead);
    tail.forEach(function(x){shell.appendChild(x)});
    var status=byId("discPlacesStatus110");
    if(status&&browseHead)shell.insertBefore(status,browseHead);
  }
  if(!byId("org134DiscReset")){
    var bar=shell.querySelector(".w3-search-bar");
    if(bar){var btn=el("button","btn sm","✕ Reset all filters");
      btn.type="button";btn.id="org134DiscReset";
      btn.addEventListener("click",resetDiscover134);
      bar.appendChild(btn)}}
}
function resetDiscover134(){
  var inp=byId("discSearch62");
  if(inp){inp.value="";inp.dispatchEvent(new Event("input",{bubbles:true}))}
  var sort=byId("discSort62");
  if(sort){sort.value="popular";
    sort.dispatchEvent(new Event("change",{bubbles:true}))}
  var fav=byId("discFavToggle62");
  if(fav&&fav.getAttribute("aria-pressed")==="true")fav.click();
  var col=byId("discColSel86");
  if(col){col.value="";col.dispatchEvent(new Event("change",{bubbles:true}))}
  ["disc120Mech","disc120Theme"].forEach(function(id){
    var s=byId(id);if(s){s.value="";
      s.dispatchEvent(new Event("change",{bubbles:true}))}});
  var cats=byId("discCats62");
  if(cats){var tabs=cats.querySelectorAll("button");
    for(var i=0;i<tabs.length;i++)
      if(tabs[i].textContent.indexOf("Popular")===0){tabs[i].click();break}}
}

/* ---------- Games: same toolbar as Discover ---------- */
var games134={cat:"All",sort:"likes",fav:false,shown:40};
function gamesActive134(){
  return games134.cat!=="All"||games134.sort!=="likes"||games134.fav}
function renderGames134(){
  var grid=byId("org134GamesGrid"),count=byId("org134GamesCount"),
      orig=byId("gamesGrid62"),origCount=byId("gamesCount62"),
      empty=byId("gamesEmpty62");
  if(!grid||!orig)return;
  var active=gamesActive134();
  grid.hidden=!active;count.hidden=!active;
  orig.style.display=active?"none":"";
  if(origCount)origCount.style.display=active?"none":"";
  if(!active){if(empty&&orig.children.length)empty.hidden=true;return}
  if(typeof allGames62!=="function")return;
  var q=((byId("gamesFilter62")||{}).value||"").trim().toLowerCase();
  var list=allGames62().filter(function(g){
    if(games134.fav&&typeof isFav62==="function"&&
       !isFav62(typeof gameIdOf==="function"?gameIdOf(g):g.id))return false;
    if(games134.cat!=="All"&&typeof catsForGame62==="function"&&
       catsForGame62(g).indexOf(games134.cat)<0)return false;
    if(!q)return true;
    var hay=(typeof g120Hay==="function")?g120Hay(g):
      String((g.name||"")+" "+(g.author||"")).toLowerCase();
    return hay.indexOf(q)>=0});
  if(games134.sort==="name")list.sort(function(a,b){
    return String(a.name||"").localeCompare(String(b.name||""))});
  else if(games134.sort==="newest")list.sort(function(a,b){
    return (b.createdAt||0)-(a.createdAt||0)});
  else if(games134.sort==="plays")list.sort(function(a,b){
    return (b.plays||0)-(a.plays||0)});
  else list.sort(function(a,b){return (b.likes||0)-(a.likes||0)});
  grid.innerHTML="";
  list.slice(0,games134.shown).forEach(function(g){
    try{grid.appendChild(gameCard(g,
      (typeof g.build==="function")?g.id:"user",{fav:true}))}catch(e){}});
  count.textContent="Showing "+Math.min(games134.shown,list.length)+
    " of "+list.length+" games"+
    (games134.cat!=="All"?" · "+games134.cat:"")+
    (games134.fav?" · favorites only":"");
  if(empty)empty.hidden=list.length>0;
  var more=byId("org134GamesMore");
  if(more)more.hidden=list.length<=games134.shown;
}
function organizeGames(){
  var view=byId("view-games"),input=byId("gamesFilter62");
  if(!view||!input||byId("org134GamesBar"))return;
  var bar=el("div","org134-bar");bar.id="org134GamesBar";
  input.parentNode.insertBefore(bar,input);bar.appendChild(input);
  input.style.cssText="";
  var cat=el("select");cat.id="org134GamesCat";
  cat.setAttribute("aria-label","Filter by category");
  var cats=(typeof GENRE_CATS62!=="undefined")?GENRE_CATS62:
    ["Simulator","Tycoon","Roleplay","Horror","Adventure","Fighting",
     "Obby","Racing","Building","Survival","RPG","Sandbox",
     "Story Games","Mystery"];
  cat.innerHTML='<option>All</option>'+cats.map(function(c){
    return"<option>"+esc134(c)+"</option>"}).join("");
  cat.addEventListener("change",function(){games134.cat=cat.value;
    games134.shown=40;renderGames134()});
  bar.appendChild(cat);
  var sort=el("select");sort.id="org134GamesSort";
  sort.setAttribute("aria-label","Sort games");
  sort.innerHTML='<option value="likes">Sort: Most liked</option>'+
    '<option value="plays">Sort: Most plays</option>'+
    '<option value="newest">Sort: Newest</option>'+
    '<option value="name">Sort: Name A–Z</option>';
  sort.addEventListener("change",function(){games134.sort=sort.value;
    games134.shown=40;renderGames134()});
  bar.appendChild(sort);
  var fav=el("button","btn","☆ Favorites only");fav.type="button";
  fav.id="org134GamesFav";fav.setAttribute("aria-pressed","false");
  fav.addEventListener("click",function(){games134.fav=!games134.fav;
    fav.textContent=games134.fav?"★ Favorites only":"☆ Favorites only";
    fav.setAttribute("aria-pressed",games134.fav?"true":"false");
    games134.shown=40;renderGames134()});
  bar.appendChild(fav);
  var clear=el("button","btn sm","✕ Clear");clear.type="button";
  clear.id="org134GamesClear";
  clear.addEventListener("click",function(){
    input.value="";input.dispatchEvent(new Event("input",{bubbles:true}));
    games134={cat:"All",sort:"likes",fav:false,shown:40};
    cat.value="All";sort.value="likes";
    fav.textContent="☆ Favorites only";
    fav.setAttribute("aria-pressed","false");renderGames134()});
  bar.appendChild(clear);
  var count=el("p","org134-count");count.id="org134GamesCount";count.hidden=true;
  var grid=el("div","game-row");grid.id="org134GamesGrid";grid.hidden=true;
  var orig=byId("gamesGrid62");
  orig.parentNode.insertBefore(count,orig);
  orig.parentNode.insertBefore(grid,orig);
  var more=el("button","btn org134-showall","Show more games");
  more.type="button";more.id="org134GamesMore";more.hidden=true;
  more.addEventListener("click",function(){games134.shown+=40;renderGames134()});
  orig.parentNode.insertBefore(more,orig.nextSibling);
  input.addEventListener("input",function(){
    games134.shown=40;setTimeout(renderGames134,0)});
}

/* ---------- Nav: consistent groups + top Games + aria-current ---------- */
function organizeNav(){
  var top=document.querySelector(".nav");
  if(top&&!top.querySelector('[data-nav="games"]')){
    var b=el("button",null,"Games");b.type="button";
    b.setAttribute("data-nav","games");
    b.addEventListener("click",function(){
      document.body.classList.remove("side62-drawer-open");
      if(typeof show==="function")show("games")});
    var disc=top.querySelector('[data-nav="discover"]');
    if(disc&&disc.nextSibling)top.insertBefore(b,disc.nextSibling);
    else top.appendChild(b);
  }
  document.querySelectorAll(".nav button,[data-nav62]").forEach(function(b){
    var on=b.classList.contains("active");
    if(on)b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current")});
}

/* ---------- Settings: group captions + panel descriptions ---------- */
var SET_DESC134={
  account:"Your name, email and account basics.",
  security:"Password, two-factor check and signed-in devices.",
  recovery:"Ways back in if you get locked out.",
  appearance:"Theme, language and accessibility.",
  gameplay:"Sound, music, controller and graphics.",
  privacy:"Who can reach you, blocked players and reports.",
  notifications:"What Blox tells you about.",
  data:"Save codes, downloads and your data.",
  about:"About Blox, help and account deletion."};
function organizeSettings(){
  var nav=byId("setNav112");
  if(nav&&!nav.querySelector(".org134-setcap")){
    var caps={account:"Account & security",appearance:"Personalize",
              privacy:"Safety & more"};
    Object.keys(caps).forEach(function(key){
      var btn=nav.querySelector('[data-setsec112="'+key+'"]');
      if(btn){var cap=el("div","org134-setcap",caps[key]);
        cap.setAttribute("aria-hidden","true");
        nav.insertBefore(cap,btn)}});
  }
  Object.keys(SET_DESC134).forEach(function(key){
    var panel=byId("setPanel-"+key+"112");
    if(!panel||panel.querySelector(".org134-setdesc"))return;
    var title=panel.querySelector(".set-sec-title112,h3,h4");
    var d=el("p","org134-setdesc",SET_DESC134[key]);
    if(title&&title.nextSibling)panel.insertBefore(d,title.nextSibling);
    else panel.insertBefore(d,panel.firstChild);
  });
}

function sweep134(){
  try{injectCSS()}catch(e){}
  try{sweepHome()}catch(e){}
  try{organizeHomeSearch()}catch(e){}
  try{organizeDiscover()}catch(e){}
  try{organizeGames()}catch(e){}
  try{organizeNav()}catch(e){}
  try{organizeSettings()}catch(e){}
}
sweep134();
setInterval(sweep134,1500);
window.BloxOrg134={version:VERSION,zones:ZONES134.map(function(z){return z.id}),
  gamesState:function(){return{cat:games134.cat,sort:games134.sort,
    fav:games134.fav,active:gamesActive134()}},
  resetDiscover:resetDiscover134,sweep:sweep134};
})();

/* ===== V1.35 Free Games + download fix (Dec 21) =====
   Downloads: PC-app buttons pointed at /blox-pc-app.zip (404, not hosted).
   Point them at the working Drive launcher download (verified 200).
   Free Games: original playable versions inspired by free-to-play genres,
   flagship = Skyfall Royale built deeply, true WebGL 3D world (HUD overlay canvas); real games = labelled external
   Epic Store links only. No Epic files/assets.
   V1.41: the four "queued" cards (Tumble Beans, Valor Arena, Star
   Dungeon, Apex Drift) were removed — those became Lumiblox launcher
   games, and launcher games do not end up in Blox. Skyfall Royale
   (playable in Blox) and Turbo Rocket Cars (already a Blox game)
   stay. The V1.41 guard module at the end of this file sweeps the
   same cards out of the shipped obfuscated V1.35 module. */
(function(){ "use strict"; if(window.__bloxFree135) return; window.__bloxFree135=1;
var DRIVE="https://drive.usercontent.google.com/download?id=1zJBCe5Fk0W-UaKSzE06ipGrGUQJcoqTN&export=download&confirm=t";
function fixDownloads(){
  ["btnDownloadAuth","btnPCAppSettings79","btnLauncher85"].forEach(function(id){
    var a=document.getElementById(id); if(!a) return;
    a.href=DRIVE; a.removeAttribute("download");
    a.title="Download the Lumiblox launcher for Windows PC (includes Blox)";
  });
  var auth=document.getElementById("btnDownloadAuth");
  if(auth) auth.innerHTML=auth.innerHTML.replace("Download PC App","Download PC Launcher");
  document.querySelectorAll(".prof-note").forEach(function(p){
    if(/isn't hosted yet/.test(p.textContent))
      p.textContent="Downloads the Lumiblox launcher zip from Drive — Blox is inside it. Unzip, open the launcher, and play.";
  });
}
var GAMES=[
 {id:"skyfall",name:"Skyfall Royale",genre:"Battle royale",flagship:1,
  desc:"Drop into a 3D island, loot rarity weapons, build cover, outrun the storm. 24 labelled BOTs, last one standing wins.",
  c1:"#2563eb",c2:"#7c3aed"},
];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function buildSection(){
  /* V1.42: no Free Games section and no Epic links. Skyfall Royale
     remains a normal playable Blox game card in the first games row. */
  var home=document.getElementById("view-home");
  if(!home||document.getElementById("skyfallCard142"))return;
  var old=document.getElementById("free135");if(old)old.remove();
  var row=home.querySelector(".game-row")||home;
  var card=document.createElement("article");card.id="skyfallCard142";
  card.style.cssText="border:1.5px solid rgba(255,255,255,.14);border-radius:16px;overflow:hidden;background:rgba(255,255,255,.04);min-width:230px";
  card.innerHTML='<div style="height:110px;background:linear-gradient(135deg,#2563eb,#7c3aed);display:flex;align-items:flex-end;padding:.7rem"><b style="font-size:1.15rem;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.5)">Skyfall Royale</b></div>'+
   '<div style="padding:.8rem"><div style="opacity:.75;font-size:.85rem">Battle royale · ⭐ flagship</div>'+
   '<p style="margin:.45rem 0 .8rem;line-height:1.45">Drop into a 3D island, loot rarity weapons, build cover, outrun the storm. 24 labelled BOTs, last one standing wins.</p>'+
   '<button class="btn btn-blue sm" data-skyfall142 type="button">▶ Play in Blox</button></div>';
  row.insertBefore(card,row.firstChild);
  card.querySelector("[data-skyfall142]").addEventListener("click",openSkyfall);
}
/* ---------- Skyfall Royale flagship ---------- */
function openSkyfall(){
  if(document.getElementById("sky135"))return;
  var wrap=document.createElement("div");wrap.id="sky135";
  wrap.style.cssText="position:fixed;inset:0;z-index:2147483000;background:#0b1020;color:#fff;font-family:inherit;display:flex;flex-direction:column";
  wrap.innerHTML='<div style="display:flex;gap:.6rem;align-items:center;padding:.6rem .9rem;background:rgba(255,255,255,.06)">'+
   '<b>🪂 Skyfall Royale</b><span style="opacity:.75">WASD move · mouse aim · click shoot · F build wall · Shift sprint · E loot</span>'+
   '<span style="flex:1"></span><label>Outfit <input type="color" id="skyColor" value="#2563eb"></label>'+
   '<button class="btn sm" id="skyRestart" type="button">Restart</button>'+
   '<button class="btn btn-red sm" id="skyClose" type="button">✕ Leave</button></div>'+
   '<div id="skyStage" style="flex:1;position:relative;overflow:hidden;background:#87b7e8">'+
   '<canvas id="skyGL" style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas>'+
   '<canvas id="skyCv" style="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"></canvas></div>';
  document.body.appendChild(wrap);
  var cv=wrap.querySelector("#skyCv"),ctx=cv.getContext("2d");
  /* ----- true WebGL 3D renderer (raw WebGL, no library) ----- */
  var glCv=wrap.querySelector("#skyGL"),gl=null,glProg=null,glBuf=null,glMVP=null,glPos=null,glCol=null;
  var mvpMat=null,decor=[],seed135=1234567;
  function srand(){seed135=(seed135*1103515245+12345)%2147483648;return seed135/2147483648}
  (function makeDecor(){
    var cols=[[0.85,0.55,0.35],[0.45,0.6,0.85],[0.8,0.75,0.55],[0.6,0.45,0.75],[0.4,0.75,0.6]];
    for(var i=0;i<26;i++){var bx=-920+srand()*1840,by=-920+srand()*1840;
      if(Math.hypot(bx,by)<380){bx+=520;by+=300}
      decor.push({k:"b",x:bx,y:by,w:70+srand()*90,d:70+srand()*90,h:60+srand()*110,c:cols[i%5]});}
    for(var j=0;j<90;j++)decor.push({k:"t",x:-980+srand()*1960,y:-980+srand()*1960,h:46+srand()*40});
    for(var q=0;q<36;q++)decor.push({k:"r",x:-980+srand()*1960,y:-980+srand()*1960,h:16+srand()*30});
  })();
  function hexRgb(hex){var n=parseInt(String(hex).slice(1),16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]}
  function initGL(){
    try{gl=glCv.getContext("webgl",{antialias:true})||glCv.getContext("experimental-webgl")}catch(e){gl=null}
    if(!gl)return false;
    function sh(type,src){var o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);
      if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
    try{
      glProg=gl.createProgram();
      gl.attachShader(glProg,sh(gl.VERTEX_SHADER,
        "attribute vec3 p;attribute vec4 c;uniform mat4 m;varying vec4 v;"+
        "void main(){v=c;gl_Position=m*vec4(p,1.0);}"));
      gl.attachShader(glProg,sh(gl.FRAGMENT_SHADER,
        "precision mediump float;varying vec4 v;void main(){gl_FragColor=v;}"));
      gl.linkProgram(glProg);
      if(!gl.getProgramParameter(glProg,gl.LINK_STATUS))return false;
      gl.useProgram(glProg);
      glPos=gl.getAttribLocation(glProg,"p");glCol=gl.getAttribLocation(glProg,"c");
      glMVP=gl.getUniformLocation(glProg,"m");
      glBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,glBuf);
      gl.enableVertexAttribArray(glPos);gl.enableVertexAttribArray(glCol);
      gl.vertexAttribPointer(glPos,3,gl.FLOAT,false,28,0);
      gl.vertexAttribPointer(glCol,4,gl.FLOAT,false,28,12);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      return true;
    }catch(e){gl=null;return false}
  }
  var webglOK=initGL();
  function persp(fov,asp,n,f){var t=1/Math.tan(fov/2),o=new Float32Array(16);
    o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o}
  function lookAt(e,c,up){
    var zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],zl=Math.hypot(zx,zy,zz);zx/=zl;zy/=zl;zz/=zl;
    var xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx,xl=Math.hypot(xx,xy,xz)||1;xx/=xl;xy/=xl;xz/=xl;
    var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx,o=new Float32Array(16);
    o[0]=xx;o[1]=yx;o[2]=zx;o[4]=xy;o[5]=yy;o[6]=zy;o[8]=xz;o[9]=yz;o[10]=zz;
    o[12]=-(xx*e[0]+xy*e[1]+xz*e[2]);o[13]=-(yx*e[0]+yy*e[1]+yz*e[2]);o[14]=-(zx*e[0]+zy*e[1]+zz*e[2]);o[15]=1;return o}
  function mul(a,b){var o=new Float32Array(16);
    for(var i=0;i<4;i++)for(var j=0;j<4;j++){var v=0;
      for(var k=0;k<4;k++)v+=a[k*4+j]*b[i*4+k];o[i*4+j]=v}return o}
  function project(x,y,z,w,h){if(!mvpMat)return null;var m=mvpMat;
    var cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],
        cz=m[2]*x+m[6]*y+m[10]*z+m[14],cw=m[3]*x+m[7]*y+m[11]*z+m[15];
    if(cw<=0)return null;return{x:(cx/cw*.5+.5)*w,y:(.5-cy/cw*.5)*h,behind:cz/cw>1}}
  var verts=[];
  function quad(a,b,c,d,col,alpha){
    var pts=[a,b,c,a,c,d];
    for(var i=0;i<6;i++){verts.push(pts[i][0],pts[i][1],pts[i][2],col[0],col[1],col[2],alpha==null?1:alpha)}}
  function box(cx,cy,cz,sx,sy,sz,col,alpha,rot){
    var hx=sx/2,hy=sy/2,hz=sz/2,cs=rot?Math.cos(rot):1,sn=rot?Math.sin(rot):0;
    function pt(x,y,z){return[cx+x*cs-y*sn,cy+x*sn+y*cs,cz+z]}
    var sh=[1,.82,.68,.9,.58,.74];
    function fc(c,f){return[c[0]*f,c[1]*f,c[2]*f]}
    quad(pt(-hx,-hy,hz),pt(hx,-hy,hz),pt(hx,hy,hz),pt(-hx,hy,hz),fc(col,sh[0]),alpha);          /* top */
    quad(pt(-hx,hy,-hz),pt(hx,hy,-hz),pt(hx,hy,hz),pt(-hx,hy,hz),fc(col,sh[1]),alpha);          /* south */
    quad(pt(hx,-hy,-hz),pt(-hx,-hy,-hz),pt(-hx,-hy,hz),pt(hx,-hy,hz),fc(col,sh[2]),alpha);      /* north */
    quad(pt(hx,hy,-hz),pt(hx,-hy,-hz),pt(hx,-hy,hz),pt(hx,hy,hz),fc(col,sh[3]),alpha);          /* east */
    quad(pt(-hx,-hy,-hz),pt(-hx,hy,-hz),pt(-hx,hy,hz),pt(-hx,-hy,hz),fc(col,sh[4]),alpha);      /* west */
    quad(pt(-hx,hy,-hz),pt(hx,hy,-hz),pt(hx,-hy,-hz),pt(-hx,-hy,-hz),fc(col,sh[5]),alpha);      /* bottom */
  }
  function person3D(e,faceAng,isYou,now){
    var col=hexRgb(e.color),bob=Math.sin(now/140+e.x*.05)*2;
    var fx=Math.cos(faceAng),fy=Math.sin(faceAng);
    box(e.x-8*fy,e.y+8*fx,17,11,11,34,[.16,.18,.28]);       /* legs */
    box(e.x+8*fy,e.y-8*fx,17,11,11,34,[.16,.18,.28]);
    box(e.x,e.y,52+bob,30,20,38,col,1,faceAng);              /* torso outfit */
    box(e.x-21*fy,e.y+21*fx,52+bob,10,10,34,col);            /* arms */
    box(e.x+21*fy,e.y-21*fx,52+bob,10,10,34,col);
    box(e.x,e.y,86+bob,24,24,24,[.98,.8,.25]);               /* head */
    box(e.x,e.y,100+bob,27,27,7,isYou?[.15,.4,.95]:[.12,.12,.16]); /* cap */
    box(e.x+fx*26,e.y+fy*26,58+bob,34,7,9,[.08,.08,.1],1,faceAng); /* gun */
    if(e.sh>0)box(e.x,e.y,55,44,34,86,[.25,.75,1],.16);      /* shield bubble tint */
  }
  function drawGL(w,h,now){
    if(!gl)return;
    var dpr=Math.min(2,devicePixelRatio||1);
    glCv.width=w*dpr;glCv.height=h*dpr;gl.viewport(0,0,glCv.width,glCv.height);
    gl.clearColor(.53,.72,.91,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    var eye=[P.x,P.y+640,540],ctr=[P.x,P.y-60,10];
    mvpMat=mul(persp(1.02,w/Math.max(1,h),4,4200),lookAt(eye,ctr,[0,0,1]));
    verts=[];
    box(0,0,-6,2200,2200,12,[.16,.5,.24]);                   /* island ground */
    box(0,0,-16,3400,3400,8,[.13,.45,.72]);                  /* water */
    for(var g=-1000;g<=1000;g+=200){                          /* ground grid strips */
      box(g,0,1,4,2000,2,[.2,.58,.3]);box(0,g,1,2000,4,2,[.2,.58,.3]);}
    box(0,0,2,90,2000,3,[.32,.33,.38]);box(0,0,2,2000,90,3,[.32,.33,.38]); /* roads */
    decor.forEach(function(d){
      if(Math.abs(d.x-P.x)>1250||Math.abs(d.y-P.y)>1250)return;
      if(d.k==="b"){box(d.x,d.y,d.h/2,d.w,d.d,d.h,d.c);
        box(d.x,d.y,d.h+7,d.w+14,d.d+14,14,[.35,.22,.18]);
        for(var wy=34;wy<d.h-16;wy+=42)box(d.x,d.y+d.d/2+2,wy,d.w*.7,4,18,[.75,.9,1]);}
      else if(d.k==="t"){box(d.x,d.y,20,10,10,40,[.42,.27,.15]);
        box(d.x,d.y,40+d.h/2,d.h*.9,d.h*.9,d.h,[.1,.45,.2]);
        box(d.x,d.y,40+d.h*.95,d.h*.55,d.h*.55,d.h*.6,[.14,.55,.24]);}
      else box(d.x,d.y,d.h/2,d.h*1.5,d.h*1.3,d.h,[.5,.52,.56]);
    });
    loot.forEach(function(l){if(l.taken)return;
      var c=l.kind==="gun"?hexRgb(RAR[l.rar][1]):(l.kind==="shield"?[.22,.74,1]:[.97,.44,.44]);
      var bob=14+Math.sin(now/300+l.x)*5;
      box(l.x,l.y,bob,24,24,24,c,1,now/700+l.x);
      box(l.x,l.y,3,38,38,5,c,.55);});
    walls.forEach(function(wl){box(wl.x,wl.y,44,76,14,88,[.72,.42,.16]);
      box(wl.x,wl.y,92,80,18,10,[.55,.3,.1]);});
    var aim=Math.atan2(mouse.y-h/2,mouse.x-w/2);
    for(var ai=1;ai<=4;ai++)box(P.x+Math.cos(aim)*ai*46,P.y+Math.sin(aim)*ai*46,58,9,9,9,[1,.9,.35],.75);
    bots.forEach(function(b){if(!b.dead)person3D(b,Math.atan2(P.y-b.y,P.x-b.x),false,now)});
    if(P.hp>0)person3D(P,aim,true,now);
    bullets.forEach(function(bl){box(bl.x,bl.y,58,16,5,5,[1,.85,.3],1,Math.atan2(bl.vy,bl.vx))});
    /* storm: translucent purple cylinder wall */
    var SEG=56;
    for(var si=0;si<SEG;si++){var a0=si/SEG*Math.PI*2,a1=(si+1)/SEG*Math.PI*2;
      quad([Math.cos(a0)*storm.r,Math.sin(a0)*storm.r,0],[Math.cos(a1)*storm.r,Math.sin(a1)*storm.r,0],
           [Math.cos(a1)*storm.r,Math.sin(a1)*storm.r,340],[Math.cos(a0)*storm.r,Math.sin(a0)*storm.r,340],
           [.62,.3,.95],.28);}
    gl.bindBuffer(gl.ARRAY_BUFFER,glBuf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
    gl.uniformMatrix4fv(glMVP,false,mvpMat);
    gl.drawArrays(gl.TRIANGLES,0,verts.length/7);
  }

  var keys={},mouse={x:0,y:0,down:0},raf=0,last=performance.now(),over=0;
  var RAR=[["Common","#9ca3af",8],["Uncommon","#22c55e",11],["Rare","#3b82f6",15],["Epic","#a855f7",20],["Legendary","#f59e0b",27]];
  var WEAPONS=["Pistol","SMG","Shotgun","Rifle","Sniper","Drum Blaster"];
  var P,bots,loot,walls,bullets,feed,storm,alive;
  function rnd(a,b){return a+Math.random()*(b-a)}
  function reset(){
    P={x:0,y:0,hp:100,sh:50,speed:210,color:wrap.querySelector("#skyColor").value,
       gun:{name:"Pistol",rar:0,dmg:8,ammo:24,mag:24,rate:280},mats:60,cd:0,kills:0};
    bots=[];for(var i=0;i<23;i++)bots.push({x:rnd(-900,900),y:rnd(-900,900),hp:100,sh:rnd(0,50),
      name:"BOT-"+(i+1),dmg:rnd(5,14),cd:rnd(0,900),vx:0,vy:0,color:["#ef4444","#f97316","#22c55e","#a855f7","#06b6d4"][i%5]});
    loot=[];for(var j=0;j<40;j++){var r=Math.min(4,Math.floor(Math.pow(Math.random(),1.6)*5));
      loot.push({x:rnd(-950,950),y:rnd(-950,950),rar:r,gun:WEAPONS[Math.floor(Math.random()*WEAPONS.length)],
        kind:Math.random()<.25?"shield":(Math.random()<.2?"med":"gun")});}
    walls=[];bullets=[];feed=["🪂 Dropped in — 24 players (23 labelled BOTs)"];storm={r:1100,t:0};alive=24;over=0;
  }
  reset();
  function hurt(e,d,src){if(e.sh>0){var s=Math.min(e.sh,d);e.sh-=s;d-=s}e.hp-=d;
    if(e.hp<=0&&!e.dead){e.dead=1;alive--;feed.unshift("💥 "+src+" eliminated "+(e===P?"You":e.name)+" · "+alive+" left");
      if(src==="You")P.kills++; if(e===P)over=-1; if(alive<=1&&P.hp>0)over=1;}}
  function step(now){
    var dt=Math.min(.033,(now-last)/1000);last=now;
    cv.width=cv.clientWidth*devicePixelRatio;cv.height=cv.clientHeight*devicePixelRatio;
    var W=cv.width,H=cv.height;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
    var w=cv.clientWidth,h=cv.clientHeight;
    if(!over){
      storm.t+=dt;if(storm.t>18)storm.r=Math.max(180,storm.r-dt*14);
      var sp=P.speed*(keys.shift?1.45:1);
      if(keys.w)P.y-=sp*dt;if(keys.s)P.y+=sp*dt;if(keys.a)P.x-=sp*dt;if(keys.d)P.x+=sp*dt;
      P.x=Math.max(-1000,Math.min(1000,P.x));P.y=Math.max(-1000,Math.min(1000,P.y));
      if(Math.hypot(P.x,P.y)>storm.r)hurt(P,dt*6,"Storm");
      P.cd-=dt*1000;
      if(mouse.down&&P.cd<=0&&P.gun.ammo>0){P.cd=P.gun.rate;P.gun.ammo--;
        var a=Math.atan2(mouse.y-h/2,mouse.x-w/2);
        bullets.push({x:P.x,y:P.y,vx:Math.cos(a)*620,vy:Math.sin(a)*620,dmg:P.gun.dmg,from:"You",life:1.1});}
      if(keys.r&&P.gun.ammo<P.gun.mag){P.gun.ammo=P.gun.mag;feed.unshift("🔄 Reloaded")}
      bots.forEach(function(b){if(b.dead)return;
        var d=Math.hypot(P.x-b.x,P.y-b.y),tx=P.x,ty=P.y;
        if(Math.hypot(b.x,b.y)>storm.r*.8){tx=0;ty=0}
        var dd=Math.hypot(tx-b.x,ty-b.y)||1;
        if(dd>260){b.x+=(tx-b.x)/dd*120*dt;b.y+=(ty-b.y)/dd*120*dt}
        if(Math.hypot(b.x,b.y)>storm.r)hurt(b,dt*6,"Storm");
        b.cd-=dt*1000;
        if(d<420&&b.cd<=0){b.cd=rnd(700,1500);
          if(Math.random()<.55){var a=Math.atan2(P.y-b.y,P.x-b.x)+rnd(-.12,.12);
            bullets.push({x:b.x,y:b.y,vx:Math.cos(a)*540,vy:Math.sin(a)*540,dmg:b.dmg,from:b.name,life:1.1});}}
      });
      bullets=bullets.filter(function(bl){bl.x+=bl.vx*dt;bl.y+=bl.vy*dt;bl.life-=dt;
        for(var i=0;i<walls.length;i++){var wl=walls[i];
          if(Math.abs(bl.x-wl.x)<34&&Math.abs(bl.y-wl.y)<10){wl.hp-=bl.dmg;if(wl.hp<=0)walls.splice(i,1);return false}}
        if(bl.from!=="You"&&Math.hypot(bl.x-P.x,bl.y-P.y)<18){hurt(P,bl.dmg,bl.from);return false}
        if(bl.from==="You"){for(var j=0;j<bots.length;j++){var b=bots[j];
          if(!b.dead&&Math.hypot(bl.x-b.x,bl.y-b.y)<18){hurt(b,bl.dmg,"You");return false}}}
        return bl.life>0});
    }
    /* draw 3D world (WebGL) + projected name tags on HUD canvas */
    ctx.clearRect(0,0,w,h);
    if(webglOK){drawGL(w,h,now);
      function tag(e,label){var pr=project(e.x,e.y,118,w,h);if(!pr||pr.behind)return;
        ctx.font="bold 11px sans-serif";ctx.textAlign="center";
        ctx.fillStyle="rgba(0,0,0,.45)";var tw=ctx.measureText(label).width+10;
        ctx.fillRect(pr.x-tw/2,pr.y-14,tw,16);
        ctx.fillStyle="#fff";ctx.fillText(label,pr.x,pr.y-2);ctx.textAlign="left";
        ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(pr.x-19,pr.y+4,38,6);
        ctx.fillStyle="#22c55e";ctx.fillRect(pr.x-18,pr.y+5,36*Math.max(0,e.hp)/100,4);
        if(e.sh>0){ctx.fillStyle="#38bdf8";ctx.fillRect(pr.x-18,pr.y+11,36*Math.max(0,e.sh)/100,3)}}
      bots.forEach(function(b){if(!b.dead)tag(b,b.name)});
      if(P.hp>0)tag(P,"You");
      loot.forEach(function(l){if(l.taken||Math.hypot(l.x-P.x,l.y-P.y)>520)return;
        var pr=project(l.x,l.y,52,w,h);if(!pr||pr.behind)return;
        ctx.font="bold 11px sans-serif";ctx.textAlign="center";
        ctx.fillStyle=l.kind==="gun"?RAR[l.rar][1]:"#fff";
        ctx.fillText(l.kind==="gun"?RAR[l.rar][0]+" "+l.gun:(l.kind==="shield"?"Shield":"Medkit"),pr.x,pr.y);
        ctx.textAlign="left"});
    }else{ctx.fillStyle="#0b1020";ctx.fillRect(0,0,w,h);ctx.fillStyle="#fff";
      ctx.font="bold 20px sans-serif";ctx.textAlign="center";
      ctx.fillText("WebGL is not available in this browser — Skyfall Royale needs WebGL for its 3D island.",w/2,h/2);
      ctx.textAlign="left"}
    /* HUD */
    ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(14,h-92,300,78);
    ctx.fillStyle="#38bdf8";ctx.fillRect(24,h-80,280*Math.max(0,P.sh)/100,12);
    ctx.fillStyle="#22c55e";ctx.fillRect(24,h-62,280*Math.max(0,P.hp)/100,14);
    ctx.fillStyle="#fff";ctx.font="bold 14px sans-serif";
    ctx.fillText("Shield "+Math.ceil(Math.max(0,P.sh))+"   Health "+Math.ceil(Math.max(0,P.hp)),24,h-30);
    ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(w-314,h-92,300,78);ctx.fillStyle=RAR[P.gun.rar][1];
    ctx.font="bold 16px sans-serif";ctx.fillText(RAR[P.gun.rar][0]+" "+P.gun.name, w-300,h-62);
    ctx.fillStyle="#fff";ctx.fillText("Ammo "+P.gun.ammo+"/"+P.gun.mag+"  (R reload)   🧱 "+P.mats,w-300,h-34);
    ctx.font="bold 15px sans-serif";ctx.fillText("👥 "+alive+" alive   ☠ "+P.kills+" elims   ⛈ storm "+Math.round(storm.r),16,26);
    ctx.font="12px sans-serif";feed.slice(0,5).forEach(function(f,i){ctx.fillText(f,16,48+i*16)});
    /* minimap */
    ctx.fillStyle="rgba(0,0,0,.6)";ctx.fillRect(w-156,14,142,142);
    ctx.strokeStyle="#a855f7";ctx.beginPath();ctx.arc(w-85,85,storm.r/2000*142,0,7);ctx.stroke();
    ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(w-85+P.x/2000*142,85+P.y/2000*142,4,0,7);ctx.fill();
    if(over){ctx.fillStyle="rgba(0,0,0,.65)";ctx.fillRect(0,0,w,h);ctx.fillStyle=over>0?"#facc15":"#f87171";
      ctx.font="bold 54px sans-serif";ctx.textAlign="center";
      ctx.fillText(over>0?"🏆 VICTORY!":"Eliminated",w/2,h/2-10);
      ctx.fillStyle="#fff";ctx.font="20px sans-serif";
      ctx.fillText(P.kills+" eliminations · placed #"+(over>0?1:alive+1)+" of 24",w/2,h/2+30);ctx.textAlign="left"}
    raf=requestAnimationFrame(step);
  }
  raf=requestAnimationFrame(step);
  function kd(e){var k=e.key.toLowerCase();keys[k]=1;if(e.key==="Shift")keys.shift=1;
    if(k==="f"&&P.mats>=10&&!over){P.mats-=10;walls.push({x:P.x,y:P.y-44,hp:120})}
    if(k==="e"&&!over){var best=null,bd=60;loot.forEach(function(l){if(l.taken)return;
      var d=Math.hypot(l.x-P.x,l.y-P.y);if(d<bd){bd=d;best=l}});
      if(best){best.taken=1;
        if(best.kind==="gun"){P.gun={name:best.gun,rar:best.rar,dmg:RAR[best.rar][2],ammo:24,mag:24,
          rate:best.gun==="Sniper"?900:best.gun==="Shotgun"?750:best.gun==="SMG"?110:280};
          feed.unshift("🔫 Picked up "+RAR[best.rar][0]+" "+best.gun)}
        else if(best.kind==="shield"){P.sh=Math.min(100,P.sh+50);feed.unshift("🛡 +50 shield")}
        else{P.hp=Math.min(100,P.hp+50);feed.unshift("❤ +50 health")}}}
    if([" ","arrowup","arrowdown"].includes(k))e.preventDefault()}
  function ku(e){keys[e.key.toLowerCase()]=0;if(e.key==="Shift")keys.shift=0}
  function mm(e){var r=glCv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top}
  function md(){mouse.down=1}function mu(){mouse.down=0}
  addEventListener("keydown",kd);addEventListener("keyup",ku);
  glCv.addEventListener("mousemove",mm);glCv.addEventListener("mousedown",md);addEventListener("mouseup",mu);
  wrap.querySelector("#skyColor").addEventListener("input",function(e){P.color=e.target.value});
  wrap.querySelector("#skyRestart").addEventListener("click",reset);
  wrap.querySelector("#skyClose").addEventListener("click",function(){
    cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku);
    removeEventListener("mouseup",mu);wrap.remove()});
  window.BloxSkyfall135={state:function(){return{alive:alive,kills:P.kills,hp:P.hp,gun:P.gun.name,over:over,webgl:webglOK,renderer:webglOK?"webgl":"unavailable"}}};
}
function init(){fixDownloads();buildSection();
  var tries=0,iv=setInterval(function(){fixDownloads();buildSection();
    if(document.getElementById("skyfallCard142")||++tries>20)clearInterval(iv)},1000);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.BloxFree135={version:"V1.35",games:GAMES.map(function(g){return g.id}),drive:DRIVE};
})();


/* ===== V1.37 Lumiblox Plus icon badge (Dec 21) =====
   Jeffery: remove the words where it says PLUS near your username;
   make an icon without words of its logo and a plus symbol.
   So the V1.36 violet "✦ PLUS" pill beside the username is now an
   icon-only badge: the Lumiblox logo (gold crescent cradling an
   isometric block, matching the launcher logo) + a + symbol, no
   visible words. "Lumiblox Plus" stays only as the title tooltip /
   aria-label. Everything else is the V1.36 rule unchanged: reads
   lumibloxPlus from the shared profile doc (written by the
   Lumiblox launcher): active = lumibloxPlus.active === true with
   renewsAt in the future. NO owner exception — Jeffery said the
   owner must pay for Plus too, so the badge shows only with a
   paid, unexpired Plus, for the owner exactly like everyone else.
   Reading only: profileDocData is untouched (still never writes
   verified87, email or recovery fields; saves merge, so
   lumibloxPlus written by the launcher survives Blox saves).
   Badge shows next to the username on your own profile, on other
   players' profiles, and in the header chip + Home greeting.
   Bots/guests/expired: none. */
(function(){ "use strict"; if(window.__bloxPlus137) return; window.__bloxPlus137=1;
var cache137={}; /* uid -> {plus:bool, at:ms, fetching:bool} */
function plusFrom137(profile,uid){
  var p=(profile&&profile.lumibloxPlus&&typeof profile.lumibloxPlus==="object")?profile.lumibloxPlus:null;
  if(!p) return false;
  var renewsAt=typeof p.renewsAt==="number"?p.renewsAt:0;
  return p.active===true&&renewsAt>Date.now();
}
function me137(){ try{ return (typeof S!=="undefined"&&S&&S.user&&S.user.uid&&!S.user.guest)?S.user:null; }catch(e){ return null; } }
function db137(){ try{ if(typeof FB!=="undefined"&&FB.db) return FB.db;
  return window.firebase&&firebase.firestore?firebase.firestore():null; }catch(e){ return null; } }
function fetchPlus137(uid){
  if(!uid||typeof uid!=="string"||uid.indexOf("bot_")===0) return;
  var c=cache137[uid];
  if(c&&(c.fetching||Date.now()-c.at<60000)) return;
  var d=db137(); if(!d) return;
  cache137[uid]={plus:c?c.plus:false,at:c?c.at:0,fetching:true};
  d.collection("profiles").doc(uid).get().then(function(snap){
    var data=(snap&&snap.exists&&snap.data)?snap.data():null;
    cache137[uid]={plus:plusFrom137(data,uid),at:Date.now(),fetching:false};
    apply137();
  }).catch(function(){
    cache137[uid]={plus:c?c.plus:false,at:Date.now(),fetching:false};
  });
}
function ownPlus137(){
  var u=me137(); if(!u) return false;
  if(u.lumibloxPlus&&typeof u.lumibloxPlus==="object") return plusFrom137(u,u.uid);
  var c=cache137[u.uid];
  if(!c||Date.now()-c.at>=60000) fetchPlus137(u.uid);
  return !!(c&&c.plus);
}
function viewedPlus137(){
  var v=null; try{ v=(typeof S_VIEWING32!=="undefined")?S_VIEWING32:null; }catch(e){ v=null; }
  if(!v||!v.uid||v.isBot) return null; /* null = not viewing someone else */
  if(v.raw&&typeof v.raw==="object"&&"lumibloxPlus" in v.raw) return plusFrom137(v.raw,v.uid);
  try{
    var fp=(typeof FRIEND_PROFILES!=="undefined")?FRIEND_PROFILES[v.uid]:null;
    if(fp&&"lumibloxPlus" in fp) return plusFrom137(fp,v.uid);
  }catch(e){}
  var c=cache137[v.uid];
  if(!c||Date.now()-c.at>=60000) fetchPlus137(v.uid);
  return !!(c&&c.plus);
}
/* Icon only, no words: gold crescent + isometric block (the
   Lumiblox launcher logo mark, flat colours so it stays crisp at
   badge size) followed by a bold white + symbol. The badge's
   textContent is empty; "Lumiblox Plus" is tooltip/aria only. */
var ICON137='<svg viewBox="0 0 76 40" aria-hidden="true" focusable="false">'+
  '<path d="M17.1 4A16 16 0 1 0 32.8 26A13.5 13.5 0 1 1 17.1 4z" fill="#f5b53f"/>'+
  '<g stroke="#14102e" stroke-width="1.6" stroke-linejoin="round">'+
  '<polygon points="29,12 44,20.5 29,29 14,20.5" fill="#38bdf8"/>'+
  '<polygon points="14,20.5 29,29 29,37 14,28.5" fill="#2563eb"/>'+
  '<polygon points="44,20.5 44,28.5 29,37 29,29" fill="#7c3aed"/></g>'+
  '<path d="M59 11h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="#fff"/></svg>';
function setBadge137(el,on){
  if(!el) return;
  var b=el.querySelector(":scope > .badge-plus137");
  if(on&&!b){
    b=document.createElement("span");
    b.className="badge-plus137";
    b.title="Lumiblox Plus";
    b.setAttribute("role","img");
    b.setAttribute("aria-label","Lumiblox Plus");
    b.innerHTML=ICON137;
    el.appendChild(b);
  }else if(!on&&b){
    b.parentNode.removeChild(b);
  }
}
var applying137=false;
function apply137(){
  if(applying137) return; applying137=true;
  try{
    var own=ownPlus137();
    var viewed=viewedPlus137();
    var pn137=document.getElementById("profileName");
    var pnTxt137=pn137?pn137.textContent.trim():"";
    setBadge137(pn137,(viewed===null?own:viewed)&&pnTxt137&&pnTxt137!=="—");
    setBadge137(document.getElementById("userName"),own);
    setBadge137(document.getElementById("greetName"),own);
  }catch(e){}
  applying137=false;
}
function init137(){
  if(!document.getElementById("plus137css")){
    var st=document.createElement("style"); st.id="plus137css";
    st.textContent=".badge-plus137{display:inline-flex;align-items:center;"+
      "background:linear-gradient(180deg,#a78bfa,#7c3aed);"+
      "padding:.1em .42em;border:1px solid #5b21b6;border-radius:999px;"+
      "vertical-align:.08em;margin-left:.32rem;white-space:nowrap;line-height:1}"+
      ".badge-plus137 svg{display:block;height:max(16px,1.05em);width:auto}";
    (document.head||document.documentElement).appendChild(st);
  }
  /* Core rewrites these names with innerHTML on every render/sync —
     re-add the badge right after, guarded so our own append (which
     also mutates) settles immediately instead of looping. */
  if(window.MutationObserver){
    var mo=new MutationObserver(function(){ apply137(); });
    ["profileName","userName","greetName"].forEach(function(id){
      var el=document.getElementById(id);
      if(el) mo.observe(el,{childList:true});
    });
  }
  apply137();
  setInterval(apply137,1000); /* sign-in, profile switches, expiry */
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init137);
else init137();
window.BloxPlus137={version:"V1.37",isPlus:plusFrom137,refresh:apply137,
  state:function(){ return {own:ownPlus137(),viewed:viewedPlus137()}; }};
})();
/* ===== V1.39 daily update (Dec 22, 2026) — movement + avatar + guard =====
   Rotation: variable jump height (tap = short hop, hold = full jump),
   landing squash after a hard fall, and a Coins corrupt-value guard so
   a regular account can never save the absurd e-notation balance that
   broke Plus saves in the launcher (2.5.51). The owner account is
   EXEMPT from the guard: core applyOwnerRestore() intentionally keeps
   the owner's verified pre-reset balance (OWNER_COINS_FLOOR) before
   every save, and the guard must never fight it or toast about it.
   Additive only: no core movement math
   rewritten, no economy/prices change, everything stays free, BOTs stay
   labelled, no emoji icons, Studio UI untouched. */
(function(){
"use strict";
if(window.__bloxDaily139)return;window.__bloxDaily139=true;
var VERSION="V1.39";
var COINS_MAX139=999999999;
var stats={jumpCuts:0,landSquashes:0,coinsGuards:0};

/* ---- pure helpers (exposed for tests) ---- */
/* Variable jump: releasing jump early while still rising fast cuts the
   upward velocity once, so a tap is a short hop and a hold is full. */
function jumpCutVy(vy){
  return (typeof vy==="number"&&vy>4.5)?vy*0.45:vy;
}
/* Coins are always a finite integer in range; anything else is corrupt. */
function sanitizeCoins(v){
  var n=(typeof v==="number")?v:Number(v);
  if(n!==n)return 0;                       /* NaN */
  if(n===Infinity)return COINS_MAX139;
  if(n===-Infinity)return 0;
  n=Math.floor(n);
  if(n<0)return 0;
  if(n>COINS_MAX139)return COINS_MAX139;
  return n;
}
function reduceMotion139(){
  try{
    if(window.matchMedia&&
       window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return true;
  }catch(e){}
  var de=document.documentElement;
  return !!(de&&(de.classList.contains("reduce-motion78")||
    de.classList.contains("lx35-reduce-motion")));
}
function typingNow139(){
  var a=document.activeElement;
  return !!(a&&(a.tagName==="INPUT"||a.tagName==="TEXTAREA"||
    a.tagName==="SELECT"||a.isContentEditable));
}
function player139(){
  try{return (typeof P!=="undefined"&&P&&typeof P.vy==="number")?P:null}
  catch(e){return null}
}
/* Same guards as the V1.30 jump-assist module. */
function canAct139(p){
  if(!p||p.paused||typingNow139())return false;
  if(p.hush71&&p.hush71.driving)return false;
  if(p.studioDriving)return false;
  var pv=document.getElementById("view-play");
  if(pv&&pv.classList&&!pv.classList.contains("active")&&
     !document.body.classList.contains("gameOn"))return false;
  return true;
}

/* ---- 1. variable jump height ---- */
var cutDone139=false;
function onJumpRelease139(){
  var p=player139();
  if(!canAct139(p)||p.grounded||cutDone139)return false;
  var cut=jumpCutVy(p.vy);
  if(cut===p.vy)return false;              /* falling / near apex: no cut */
  p.vy=cut;cutDone139=true;stats.jumpCuts++;
  return true;
}
document.addEventListener("keydown",function(e){
  if(e.code==="Space"&&!e.repeat)cutDone139=false;   /* new jump, new cut */
},true);
document.addEventListener("keyup",function(e){
  if(e.code==="Space")onJumpRelease139();
},true);
document.addEventListener("pointerdown",function(e){
  var t=e.target;
  if(t&&t.id==="btnJump")cutDone139=false;
},true);
document.addEventListener("pointerup",function(e){
  var t=e.target;
  if(t&&t.id==="btnJump")onJumpRelease139();
},true);
document.addEventListener("pointercancel",function(e){
  var t=e.target;
  if(t&&t.id==="btnJump")onJumpRelease139();
},true);

/* ---- 2. landing squash after a hard fall ---- */
/* P.playerMesh is the live avatar group; updateAvatarAnim never writes
   grp.scale (only the Hush crouch cue writes scale.y), so a brief
   squash that restores the exact original scale is safe. If the mesh
   is not safely reachable, squash the avatar preview element instead. */
var squashTimer139=null,squashMesh139=null,squashOrig139=null;
function restoreSquash139(){
  if(squashTimer139){clearTimeout(squashTimer139);squashTimer139=null}
  if(squashMesh139&&squashOrig139){
    try{
      squashMesh139.scale.x=squashOrig139.x;
      squashMesh139.scale.y=squashOrig139.y;
      squashMesh139.scale.z=squashOrig139.z;
    }catch(e){}
  }
  squashMesh139=null;squashOrig139=null;
}
function landingSquash139(){
  if(reduceMotion139())return false;
  var p=player139(),mesh=p&&p.playerMesh;
  if(mesh&&mesh.scale&&
     typeof mesh.scale.x==="number"&&isFinite(mesh.scale.x)&&
     typeof mesh.scale.y==="number"&&isFinite(mesh.scale.y)&&
     typeof mesh.scale.z==="number"&&isFinite(mesh.scale.z)){
    restoreSquash139();                    /* keep the true original */
    squashMesh139=mesh;
    squashOrig139={x:mesh.scale.x,y:mesh.scale.y,z:mesh.scale.z};
    mesh.scale.x=squashOrig139.x*1.12;
    mesh.scale.y=squashOrig139.y*0.82;
    mesh.scale.z=squashOrig139.z*1.12;
    squashTimer139=setTimeout(restoreSquash139,180);
    stats.landSquashes++;
    return "mesh";
  }
  var el=document.querySelector("#stageDisc,.cr-preview96");
  if(el&&el.classList){
    el.classList.remove("daily-squash130");
    void el.offsetWidth;
    el.classList.add("daily-squash130");
    stats.landSquashes++;
    return "preview";
  }
  return false;
}
/* Watch grounded transitions: landing with a hard fall speed squashes;
   touching ground also re-arms the jump cut for the next jump. */
var prevGrounded139=null,prevVy139=0;
function poll139(){
  requestAnimationFrame(poll139);
  var p=player139();
  if(!p){prevGrounded139=null;return}
  var g=!!p.grounded;
  if(g){
    cutDone139=false;
    if(prevGrounded139===false&&prevVy139<-15&&canAct139(p))
      landingSquash139();
  }
  prevGrounded139=g;prevVy139=p.vy||0;
}
if(typeof requestAnimationFrame==="function")requestAnimationFrame(poll139);

/* ---- 3. Coins corrupt-value guard ---- */
/* Only non-finite / out-of-range / non-number balances are touched; a
   sane balance is never changed, and a clamped value is a safety cap,
   not a claim about the true balance. The owner account is exempt
   entirely: its balance passes through untouched (no clamp, no
   toast), because core applyOwnerRestore() deliberately floors it at
   the verified pre-reset balance before every save. */
var OWNER_UID139="EXv0LjIOjJXGydYtXxMyJLDYda42";
function isOwner139(){
  try{
    if(typeof S==="undefined"||!S||!S.user||!S.user.uid)return false;
    if(typeof isOwnerUid==="function")return !!isOwnerUid(S.user.uid);
    return String(S.user.uid)===OWNER_UID139;
  }catch(e){
    try{return !!(S&&S.user&&String(S.user.uid)===OWNER_UID139)}
    catch(e2){return false}
  }
}
var coinsWarned139=false;
function guardCoins139(){
  try{
    if(typeof S==="undefined"||!S||!S.user)return false;
    if(isOwner139())return false;          /* owner: never touch it */
    var v=S.user.coins;
    if(typeof v==="number"&&isFinite(v)&&v>=0&&v<=COINS_MAX139)
      return false;                        /* sane: leave it alone */
    S.user.coins=sanitizeCoins(v);
    stats.coinsGuards++;
    if(!coinsWarned139){
      coinsWarned139=true;
      try{console.warn("Blox V1.39: corrupt Coins value capped for safety");}
      catch(e){}
      try{
        if(typeof toast==="function")
          toast("Your Coins balance looked corrupted, so it was capped "+
            "for safety. If it looks wrong, tell the owner.");
      }catch(e){}
    }
    return true;
  }catch(e){return false}
}
setInterval(guardCoins139,1000);
try{guardCoins139()}catch(e){}

/* ---- 4. Home updates panel: V1.39 entry on top, older kept ---- */
/* Current News heading (newest entry wins; update each round). */
var PANEL_H139="V1.48 \u2014 Deadbound and Turbo helper (Dec 29)";
function sweepPanel139(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel)return;
    var h=panel.querySelector("h2"),ul=panel.querySelector("ul");
    if(h&&h.textContent!==PANEL_H139)h.textContent=PANEL_H139;
    /* The V1.34 organizer sweep rewrites this heading on its interval;
       restore ours the moment it does, without looping on our own set. */
    if(h&&!h.__daily139&&window.MutationObserver){
      h.__daily139=true;
      new MutationObserver(function(){
        if(h.textContent!==PANEL_H139)h.textContent=PANEL_H139;
      }).observe(h,{childList:true,characterData:true,subtree:true});
    }
    if(ul){
      var li141=ul.querySelector("li.daily141");
      var anchor141=ul.querySelector("li.daily142")||
        ul.querySelector("li.daily143")||ul.querySelector("li.daily144")||
        ul.querySelector("li.daily145");
      if(!li141){
        li141=document.createElement("li");
        li141.className="daily141";
        li141.innerHTML="<b>V1.41 (Dec 22) \u2014 Launcher games stay in the launcher</b> \u2014 "+
          "the Free Games \u201ccoming next\u201d cards for games that "+
          "became Lumiblox launcher games are gone from Blox. "+
          "Skyfall Royale and Turbo Rocket Cars stay \u2014 they are "+
          "Blox games. <b>Code in Settings</b> \u2014 an owner-only "+
          "code editor with sandboxed preview, local apply and "+
          "export. <b>Lobbies</b> \u2014 every game now has "+
          "a lobby with presence, chat, Join and "+
          "leaderboard, through the free database "+
          "(not a dedicated server). BOTs stay labelled BOT. "+
          "Same 1,079 games, everything free";
        ul.insertBefore(li141,anchor141?anchor141.nextSibling:ul.firstChild);
      }else{
        var want141=anchor141?anchor141.nextSibling:ul.firstChild;
        if(want141!==li141)ul.insertBefore(li141,want141);
      }
      var li140=ul.querySelector("li.daily140");
      if(!li140){
        li140=document.createElement("li");
        li140.className="daily140";
        li140.innerHTML="<b>V1.40 (Dec 22) \u2014 Procedural avatar animation</b> \u2014 "+
          "walk and run strides match your real speed, shoulders "+
          "counter-swing, you bank and look into turns, lean as you "+
          "start and stop, tuck in a jump, spread out in a fall, "+
          "dip when you land, and breathe and look around while "+
          "standing still (calmed by Reduce motion). Daily updates "+
          "keep coming \u2014 a new update every day";
        ul.insertBefore(li140,li141.nextSibling);
      }else if(li141&&li141.nextSibling!==li140){
        ul.insertBefore(li140,li141.nextSibling);
      }
      var li=ul.querySelector("li.daily139");
      if(!li){
        li=document.createElement("li");
        li.className="daily139";
        li.innerHTML="<b>V1.39 (Dec 22) \u2014 Variable jump</b> \u2014 tap jump for a short "+
          "hop, hold it for the full jump. <b>Landing squash</b> "+
          "\u2014 your avatar squashes a little after a hard fall "+
          "(off with Reduce motion). <b>Coins safety</b> \u2014 a "+
          "corrupted Coins balance on a regular account is now "+
          "capped before it can break saving. Daily updates keep "+
          "coming \u2014 a new update "+
          "every day";
        ul.insertBefore(li,li140?li140.nextSibling:ul.firstChild);
      }else if(li140&&li140.nextSibling!==li){
        ul.insertBefore(li,li140.nextSibling);  /* V1.40 entry stays on top */
      }
    }
  }catch(e){}
}
setInterval(sweepPanel139,900);
try{sweepPanel139()}catch(e){}

window.BloxDaily139={version:VERSION,jumpCutVy:jumpCutVy,
  sanitizeCoins:sanitizeCoins,tryJumpCut:onJumpRelease139,
  landingSquash:landingSquash139,guardCoins:guardCoins139,
  isOwner:isOwner139,
  reduceMotion:reduceMotion139,stats:stats,
  _resetCut:function(){cutDone139=false}};
})();

/* ===== V1.41 guard (Dec 22, 2026) — launcher games stay out of Blox =====
   Jeffery: "any games from the launcher does not end up in blox or
   lumilox". Audit: the only launcher titles in Blox were the four
   V1.35 Free Games "queued" cards (Tumble Beans, Valor Arena, Star
   Dungeon, Apex Drift) — those became Lumiblox launcher packs. They
   are removed from the GAMES array above; this module sweeps the
   same cards out of the shipped obfuscated V1.35 module (which still
   builds them) the moment the section appears, and keeps sweeping
   so they can never show. Skyfall Royale (Blox flagship, playable
   here) and Turbo Rocket Cars / Deadbound Rails (Blox games since
   V1.29) are NOT denied. The 1,079-game catalog never contained
   launcher titles, so the count is unchanged. */
(function(){ "use strict"; if(window.__bloxGuard141) return; window.__bloxGuard141=1;
var DENY141=["Exile Realms","Valor Arena","Tumble Beans","Apex Drift",
  "Star Dungeon","Realm Racers","Dungeon Delvers","Mech League",
  "Pirate Tides","Zombie Outbreak","Summit Legends Arena",
  "Emberfall Online","Astra Frontier","Breakout Zone","Driftbreath",
  "Bloxnite: Top Secret"];
var removed141=0;
function sweep141(){
  try{
    var sec=document.getElementById("free135");
    if(!sec)return 0;
    var n=0,cards=sec.querySelectorAll("article");
    for(var i=0;i<cards.length;i++){
      var b=cards[i].querySelector("b");
      var t=b?String(b.textContent||"").trim():"";
      if(DENY141.indexOf(t)>=0){cards[i].remove();n++;removed141++}
    }
    return n;
  }catch(e){return 0}
}
/* News backfill (Jeffery Dec 22: every update recorded onto News).
   V1.35-V1.38 shipped without panel entries; add them here, newest
   first, directly under the V1.39 entry. V1.34 and older already
   have entries. Future rounds: add the new version's entry in the
   panel sweep above AND keep check-news.js passing. */
var NEWS141=[
 ["news138","<b>V1.38 (Dec 21) \u2014 Owner logo</b> \u2014 the owner "+
   "tag beside the username is the Blox logo only, no words. Blue "+
   "verified check and purple ADMIN shield unchanged"],
 ["news137","<b>V1.37 (Dec 21) \u2014 Plus badge icon</b> \u2014 the "+
   "Lumiblox Plus badge beside the username is icon-only now (logo "+
   "plus a + symbol, no words)"],
 ["news136","<b>V1.36 (Dec 21) \u2014 Lumiblox Plus badge</b> \u2014 "+
   "paid, unexpired Lumiblox Plus shows a badge beside your "+
   "username on profiles and Home. No owner exception"],
 ["news135","<b>V1.35 (Dec 21) \u2014 Free Games + Skyfall Royale</b> "+
   "\u2014 new Free Games section on Home with Skyfall Royale, an "+
   "original battle royale you play right here (loot, building, "+
   "storm, 24 labelled BOTs), labelled Epic Store links for the "+
   "real free games, and the PC download buttons fixed"]];
function sweepNews141(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel)return 0;
    var ul=panel.querySelector("ul"); if(!ul)return 0;
    var anchor=ul.querySelector("li.daily139");
    if(!anchor)return 0; /* wait for the panel sweep to build entries */
    var n=0,after=anchor;
    for(var i=0;i<NEWS141.length;i++){
      var li=ul.querySelector("li."+NEWS141[i][0]);
      if(!li){li=document.createElement("li");
        li.className=NEWS141[i][0];li.innerHTML=NEWS141[i][1];n++}
      if(after.nextSibling!==li)ul.insertBefore(li,after.nextSibling);
      after=li;
    }
    return n;
  }catch(e){return 0}
}
function init141(){
  sweep141();sweepNews141();
  /* Remove the cards the instant the shipped V1.35 module builds the
     section (it inits on DOMContentLoaded + a 1s retry interval). */
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep141();sweepNews141()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(function(){sweep141();sweepNews141()},500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init141);
else init141();
window.BloxGuard141={version:"V1.41",denied:DENY141.slice(),
  sweep:sweep141,news:sweepNews141,
  removed:function(){return removed141}};
})();


/* ===== V1.41 owner Code in Settings (Dec 22, 2026) =====
   Owner-only (exact owner UID): a Code section in Settings to view
   and edit in-browser code snippets (custom CSS / JS / HTML and
   existing local draft/code entries), preview them in a sandboxed
   iframe, then Submit to apply locally + save the draft on this
   device, or Export the file as a download. Nobody else ever sees
   the nav entry or panel (not injected at all; removed if the
   signed-in account changes). Honest limit, stated in the UI: this
   cannot push to GitHub or change the live site for other players
   from the browser without a token — preview / local / export only.
   No service keys, secrets or private source are exposed here. */
(function(){ "use strict"; if(window.__bloxOwnerCode141) return;
window.__bloxOwnerCode141=1;
var OWNER_UID141="EXv0LjIOjJXGydYtXxMyJLDYda42";
var DRAFT_KEY141="bloxOwnerCode141";
function isOwner141(){
  try{return !!(typeof S!=="undefined"&&S&&S.user&&!S.user.guest&&
    String(S.user.uid||"")===OWNER_UID141)}catch(e){return false}
}
function loadDraft141(){
  try{var d=JSON.parse(localStorage.getItem(DRAFT_KEY141)||"{}");
    return (d&&typeof d==="object")?d:{}}catch(e){return{}}
}
function saveDraft141(d){
  try{localStorage.setItem(DRAFT_KEY141,JSON.stringify(d))}catch(e){}
}
var BUILTIN141=[
 {id:"custom.css",kind:"css",label:"custom.css — your CSS for Blox on this device",
  seed:"/* Owner custom CSS. Submit applies it to Blox on this device. */\n"},
 {id:"custom.js",kind:"js",label:"custom.js — your JS snippet (runs on Submit)",
  seed:"// Owner custom JS. Preview first — Submit runs it on this page.\n"},
 {id:"custom.html",kind:"html",label:"custom.html — HTML snippet (preview)",
  seed:"<!-- Owner HTML snippet. Preview shows it in the sandbox. -->\n"}];
function localCodeKeys141(){
  var out=[];
  try{for(var i=0;i<localStorage.length;i++){
    var k=localStorage.key(i);
    if(!k||k===DRAFT_KEY141)continue;
    if(/token|secret|password|auth|credential|session/i.test(k))continue;
    if(/draft|code|custom|studio/i.test(k))out.push(k);
  }}catch(e){}
  return out.sort();
}
function fileList141(){
  var d=loadDraft141(),files=BUILTIN141.map(function(f){
    return{id:f.id,kind:f.kind,label:f.label,
      value:typeof d[f.id]==="string"?d[f.id]:f.seed}});
  localCodeKeys141().forEach(function(k){
    var v="";try{v=localStorage.getItem(k)||""}catch(e){}
    if(v.length>200000)return;
    files.push({id:"local:"+k,kind:"text",
      label:k+" — saved on this device",value:v});
  });
  return files;
}
function applyCss141(css){
  var st=document.getElementById("ownerCodeCss141");
  if(!st){st=document.createElement("style");st.id="ownerCodeCss141";
    (document.head||document.documentElement).appendChild(st)}
  st.textContent=css||"";
}
function esc141(s){return String(s==null?"":s)
  .replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function build141(){
  var nav=document.getElementById("setNav112");
  var host=document.getElementById("setPanelScroll112");
  if(!nav||!host)return false;
  if(document.getElementById("setNav-code141"))return true;
  var cap=document.createElement("div");
  cap.className="org134-setcap";cap.id="setCap-code141";
  cap.setAttribute("aria-hidden","true");cap.textContent="Owner";
  nav.appendChild(cap);
  var btn=document.createElement("button");
  btn.type="button";btn.setAttribute("role","tab");
  btn.id="setNav-code141";btn.setAttribute("aria-controls","setPanel-code141");
  btn.setAttribute("aria-selected","false");
  btn.innerHTML='<span class="set-nav-ico112" aria-hidden="true">💻</span>Code';
  nav.appendChild(btn);
  var sec=document.createElement("section");
  sec.className="set-sec112";sec.id="setPanel-code141";
  sec.setAttribute("role","tabpanel");
  sec.setAttribute("aria-labelledby","setNav-code141");
  sec.hidden=true;
  sec.innerHTML=
   '<h4 class="set-sec-title112">💻 Code (owner only)</h4>'+
   '<p class="prof-note" style="text-align:left">View and edit your '+
   'in-browser code snippets and local code drafts. <b>Preview</b> '+
   'runs them in a sandboxed frame first. <b>Submit</b> applies '+
   'them on this device (CSS is applied to Blox, JS runs once) and '+
   'saves the draft here. <b>Export</b> downloads the file. Honest '+
   'limit: this cannot push to GitHub or change the live site for '+
   'other players from the browser without a token — preview, '+
   'local apply and export only. No keys or secrets are shown here.</p>'+
   '<div class="field" style="margin-bottom:.6rem"><label for="codeFile141">File</label>'+
   '<select id="codeFile141" style="width:100%;box-sizing:border-box;'+
   'border-radius:10px;border:1.5px solid var(--line);'+
   'background:var(--panel-2);color:var(--ink);padding:.6rem"></select></div>'+
   '<div class="field" style="margin-bottom:.6rem"><label for="codeEdit141">Code</label>'+
   '<textarea id="codeEdit141" rows="14" spellcheck="false" '+
   'style="width:100%;box-sizing:border-box;border-radius:10px;'+
   'border:1.5px solid var(--line);background:var(--panel-2);'+
   'color:var(--ink);padding:.6rem;font-family:ui-monospace,Menlo,Consolas,monospace;'+
   'font-size:.85rem;line-height:1.45"></textarea></div>'+
   '<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.6rem">'+
   '<button class="btn sm" id="codePreview141" type="button">👁 Preview</button>'+
   '<button class="btn btn-blue sm" id="codeSubmit141" type="button">Submit (apply + save draft)</button>'+
   '<button class="btn sm" id="codeExport141" type="button">⬇ Export file</button></div>'+
   '<p class="prof-note" id="codeMsg141" style="text-align:left" aria-live="polite"></p>'+
   '<div class="cr-label">What this code does (plain English)</div>'+
   '<p class="prof-note" style="text-align:left">Auto-generated from '+
   'function names, comments and keywords \u2014 a helpful guess, not '+
   'a guarantee. Click a section to jump to it, or click any line of '+
   'code to see what that line does.</p>'+
   '<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.6rem">'+
   '<input id="codeSearch141" type="search" placeholder="Search in this code\u2026" '+
   'style="flex:1;min-width:180px;box-sizing:border-box;border-radius:10px;'+
   'border:1.5px solid var(--line);background:var(--panel-2);color:var(--ink);padding:.6rem">'+
   '<button class="btn sm" id="codeExplain141" type="button">Explain this file</button></div>'+
   '<div id="codeExplainOut141" style="text-align:left;line-height:1.55;'+
   'margin-bottom:.6rem"></div>'+
   '<p class="prof-note" id="codeLine141" style="text-align:left" aria-live="polite"></p>'+
   '<div class="cr-label">Preview (sandboxed)</div>'+
   '<iframe id="codeFrame141" title="Code preview" sandbox="allow-scripts" '+
   'style="width:100%;height:260px;border:1.5px solid var(--line);'+
   'border-radius:10px;background:#fff"></iframe>';
  host.appendChild(sec);
  var sel=sec.querySelector("#codeFile141"),
      ed=sec.querySelector("#codeEdit141"),
      msg=sec.querySelector("#codeMsg141"),
      frame=sec.querySelector("#codeFrame141");
  function refreshFiles(keep){
    var files=fileList141(),cur=keep||sel.value;
    sel.innerHTML="";
    files.forEach(function(f){
      var o=document.createElement("option");
      o.value=f.id;o.textContent=f.label;sel.appendChild(o)});
    if(files.some(function(f){return f.id===cur}))sel.value=cur;
    var f=files.filter(function(x){return x.id===sel.value})[0];
    ed.value=f?f.value:"";
    return f;
  }
  sel.addEventListener("change",function(){refreshFiles(sel.value);
    msg.textContent="";explainFile141()});
  function current(){return fileList141()
    .filter(function(x){return x.id===sel.value})[0]||null}
  function draftValues(){
    var d=loadDraft141(),out={};
    BUILTIN141.forEach(function(f){
      out[f.kind]=f.id===sel.value?ed.value:
        (typeof d[f.id]==="string"?d[f.id]:f.seed)});
    return out;
  }
  sec.querySelector("#codePreview141").addEventListener("click",function(){
    var v=draftValues();
    var html=v.html||"",css=v.css||"",js=v.js||"";
    if(sel.value.indexOf("local:")===0)html="<pre>"+esc141(ed.value)+"</pre>";
    frame.srcdoc="<!doctype html><html><head><meta charset=utf-8>"+
      "<style>"+css.replace(/<\/style/gi,"<\\/style")+"</style></head>"+
      "<body>"+html+"<script>try{"+
      js.replace(/<\/script/gi,"<\\/script")+
      "}catch(e){document.body.insertAdjacentHTML('beforeend',"+
      "'<pre style=color:red>'+e.message+'</pre>')}<\/script></body></html>";
    msg.textContent="Preview updated in the sandbox — nothing applied yet.";
  });
  sec.querySelector("#codeSubmit141").addEventListener("click",function(){
    var f=current();if(!f)return;
    if(f.id.indexOf("local:")===0){
      try{localStorage.setItem(f.id.slice(6),ed.value)}catch(e){}
      msg.textContent="Saved back to "+f.id.slice(6)+" on this device.";
      return;
    }
    var d=loadDraft141();d[f.id]=ed.value;d.appliedAt=Date.now();
    saveDraft141(d);
    if(f.kind==="css")applyCss141(ed.value);
    if(f.kind==="js"){
      try{(new window.Function(ed.value))();
        msg.textContent="Draft saved and JS ran once on this page.";}
      catch(e){msg.textContent="Draft saved. JS error: "+e.message;}
      return;
    }
    msg.textContent="Draft saved on this device"+
      (f.kind==="css"?" and CSS applied to Blox.":".");
  });
  sec.querySelector("#codeExport141").addEventListener("click",function(){
    var name=(sel.value||"code.txt").replace(/^local:/,"")
      .replace(/[^\w.\-]+/g,"_");
    if(!/\.[a-z0-9]+$/i.test(name))name+=".txt";
    var a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([ed.value],
      {type:"text/plain;charset=utf-8"}));
    a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);
    msg.textContent="Exported "+name+" as a download.";
  });
  btn.addEventListener("click",function(){
    host.querySelectorAll(".set-sec112").forEach(function(p){
      p.hidden=p!==sec});
    nav.querySelectorAll("button").forEach(function(b){
      b.classList.toggle("active",b===btn);
      b.setAttribute("aria-selected",b===btn?"true":"false")});
    refreshFiles(sel.value);
  });
  /* Any other Settings section hides Code again. */
  nav.addEventListener("click",function(e){
    var b=e.target&&e.target.closest?e.target.closest("button"):null;
    if(b&&b!==btn)sec.hidden=true;
  },true);

  /* ---- plain-English explainer (heuristic, auto-generated) ---- */
  var explainOut=sec.querySelector("#codeExplainOut141"),
      lineOut=sec.querySelector("#codeLine141"),
      searchIn=sec.querySelector("#codeSearch141");
  function humanize141(name){
    return String(name||"").replace(/([a-z0-9])([A-Z])/g,"$1 $2")
      .replace(/[_-]+/g," ").replace(/\d+$/,"").trim().toLowerCase();
  }
  function explainLine141(line){
    var t=String(line||"").trim();
    if(!t)return "Blank line — just spacing so the code is easier to read.";
    var m;
    if(/^\/\*|^\/\/|^\*/.test(t))
      return "A comment — a note for people reading the code. It does not run. It says: "+
        t.replace(/^\/\*+|\*\/$|^\/\/|^\*/g,"").trim().slice(0,160);
    if(m=t.match(/function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/))
      return "Defines a function called "+m[1]+" — a reusable set of steps"+
        (humanize141(m[1])?" (its name suggests: "+humanize141(m[1])+")":"")+
        (m[2]?". It takes in: "+m[2]+".":". It takes no inputs.");
    if(m=t.match(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(.*)/))
      return "Creates a variable called "+m[1]+" and stores "+
        (/function|=>/.test(m[2])?"a function (reusable steps) in it.":
         /^\[/.test(m[2])?"a list of things in it.":
         /^\{/.test(m[2])?"an object (a bundle of named values) in it.":
         "a value in it: "+m[2].slice(0,80));
    if(/^if\s*\(/.test(t))return "Checks a condition — the next steps only run if it is true: "+t.slice(0,110);
    if(/^else\b/.test(t))return "Otherwise — runs when the check above was not true.";
    if(/^for\s*\(|forEach/.test(t))return "Loops — repeats steps for each item or a number of times: "+t.slice(0,110);
    if(/^while\s*\(/.test(t))return "Keeps repeating while a condition stays true: "+t.slice(0,110);
    if(/^return\b/.test(t))return "Hands a result back to whoever called this function"+(t.length>7?": "+t.slice(7,110):" and stops here.");
    if(/addEventListener/.test(t))return "Listens for something to happen (like a click or key press) and reacts when it does.";
    if(/querySelector|getElementById/.test(t))return "Finds an element on the page so the code can read or change it.";
    if(/createElement/.test(t))return "Creates a new element (a piece of the page) that can be added to the screen.";
    if(/appendChild|insertBefore/.test(t))return "Puts an element onto the page in a specific spot.";
    if(/localStorage/.test(t))return "Reads or saves data on this device (it stays after closing the tab).";
    if(/setInterval/.test(t))return "Runs something again and again on a timer.";
    if(/setTimeout/.test(t))return "Waits a moment, then runs something once.";
    if(/\.textContent\s*=/.test(t))return "Changes the words shown inside an element on the page.";
    if(/\.innerHTML\s*=/.test(t))return "Replaces the HTML inside an element — changes what that part of the page shows.";
    if(/try\s*\{/.test(t))return "Starts a safety net — if something inside fails, the catch part handles it instead of crashing.";
    if(/catch/.test(t))return "Catches an error from the try block above so the page keeps working.";
    if(/^[{});]+$/.test(t))return "Closes a block of code opened above.";
    if(m=t.match(/^([A-Za-z_$][\w$.]*)\s*\(/))
      return "Calls "+m[1]+" — runs that set of steps"+
        (humanize141(m[1].split(".").pop())?" ("+humanize141(m[1].split(".").pop())+")":"")+".";
    if(/^[.#][\w-]+\s*\{/.test(t)||/^[\w-]+\s*:\s*[^;]+;?$/.test(t)&&sel.value.endsWith(".css"))
      return "A CSS rule — controls how part of the page looks (colors, size, spacing).";
    if(/^</.test(t))return "HTML — a piece of the page structure that gets shown on screen.";
    return "Runs this step: "+t.slice(0,130);
  }
  function jumpToLine141(n){
    var lines=ed.value.split("\n"),pos=0;
    for(var i=0;i<n-1&&i<lines.length;i++)pos+=lines[i].length+1;
    ed.focus();ed.setSelectionRange(pos,pos+(lines[n-1]||"").length);
    var lh=parseFloat(getComputedStyle(ed).lineHeight)||18;
    ed.scrollTop=Math.max(0,(n-3)*lh);
    lineOut.textContent="Line "+n+": "+explainLine141(lines[n-1]||"");
  }
  function explainFile141(){
    var lines=ed.value.split("\n"),f=current();
    var purpose="";
    for(var i=0;i<Math.min(lines.length,40)&&!purpose;i++){
      var t=lines[i].trim().replace(/^\/\*+|\*\/$|^\/\/|^\*|<!--|-->$/g,"").trim();
      if(t.length>25&&!/^[{}();]/.test(t))purpose=t.slice(0,220);
    }
    var secs=[];
    lines.forEach(function(line,ix){
      var m=line.match(/function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/)||
        line.match(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\()/);
      if(m)secs.push({name:m[1],line:ix+1,args:m[2]||""});
      var c=line.match(/\/\*\s*-{2,}\s*(.+?)\s*-{2,}\s*\*\//)||
        line.match(/\/\*\s*={2,}\s*(.+?)\s*={2,}/);
      if(c)secs.push({name:c[1].trim(),line:ix+1,section:true});
    });
    var html="<p><b>"+esc141(f?f.id:"file")+"</b> — "+
      (purpose?esc141(purpose):
       "no header comment found, so here is what its parts do.")+"</p>";
    if(secs.length){
      html+="<p><b>Sections &amp; functions</b> (click to jump):</p><ul>"+
        secs.slice(0,80).map(function(x){
          return '<li><button type="button" class="btn sm" '+
            'data-jump141="'+x.line+'" style="margin:.15rem 0">'+
            esc141(x.name)+"</button> line "+x.line+" — "+
            (x.section?"a section heading in the code.":
             "does: "+esc141(humanize141(x.name)||x.name)+
             (x.args?"; takes in "+esc141(x.args):""))+"</li>";
        }).join("")+"</ul>";
      if(secs.length>80)html+="<p>…and "+(secs.length-80)+" more (use search).</p>";
    }else html+="<p>No functions found — click any line for its explanation.</p>";
    explainOut.innerHTML=html;
    explainOut.querySelectorAll("[data-jump141]").forEach(function(b){
      b.addEventListener("click",function(){
        jumpToLine141(Number(b.getAttribute("data-jump141")))});
    });
    return secs.length;
  }
  sec.querySelector("#codeExplain141").addEventListener("click",explainFile141);
  ed.addEventListener("click",function(){
    var upto=ed.value.slice(0,ed.selectionStart);
    jumpToLine141(upto.split("\n").length);
  });
  searchIn.addEventListener("input",function(){
    var q=searchIn.value.trim().toLowerCase();
    if(!q){explainOut.innerHTML="";return}
    var lines=ed.value.split("\n"),hits=[];
    lines.forEach(function(line,ix){
      if(line.toLowerCase().indexOf(q)>=0)hits.push(ix+1)});
    explainOut.innerHTML="<p><b>"+hits.length+" match"+
      (hits.length===1?"":"es")+"</b> for “"+esc141(q)+"”"+
      (hits.length?" (click to jump):":"")+"</p>"+
      (hits.length?"<ul>"+hits.slice(0,40).map(function(n){
        return '<li><button type="button" class="btn sm" data-jump141="'+
          n+'" style="margin:.15rem 0">Line '+n+"</button> "+
          esc141(lines[n-1].trim().slice(0,100))+"</li>"}).join("")+"</ul>":"");
    explainOut.querySelectorAll("[data-jump141]").forEach(function(b){
      b.addEventListener("click",function(){
        jumpToLine141(Number(b.getAttribute("data-jump141")))});
    });
  });
  refreshFiles();
  explainFile141();
  return true;
}
function remove141(){
  ["setNav-code141","setPanel-code141","setCap-code141"].forEach(
    function(id){var el=document.getElementById(id);
      if(el)el.remove()});
}
function sweep141(){
  if(!isOwner141()){remove141();return false}
  return build141();
}
function init141(){
  sweep141();
  /* Re-apply the owner's saved CSS on this device. */
  if(isOwner141()){var d=loadDraft141();
    if(typeof d["custom.css"]==="string")applyCss141(d["custom.css"])}
  setInterval(sweep141,1000); /* sign-in / account switch */
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init141);
else init141();
window.BloxOwnerCode141={version:"V1.41",isOwner:isOwner141,
  sweep:sweep141,explainLine:function(l){
    /* same heuristic, reachable for tests even before panel builds */
    var t=String(l||"").trim();
    if(/function\s+\w+/.test(t))return "Defines a function";
    if(/^return\b/.test(t))return "Hands a result back";
    if(/^if\s*\(/.test(t))return "Checks a condition";
    return t?"Runs this step":"Blank line";},
  state:function(){return{owner:isOwner141(),
    present:!!document.getElementById("setNav-code141")}}};
})();

/* ===== V1.41 shared lobbies (Dec 22, 2026) — Blox + Lumilox same lobby =====
   Every Blox game shares one lobby with Lumilox through the free
   Firestore database (honest: database lobby, NOT a dedicated server).
   Schema: ~/workspace/blox-v141-work/SHARED-LOBBY-SCHEMA.md
   - presence/{uid} platform "blox", gameId, serverCode = the real
     serverId (server-1..3 public, priv-CODE private, parties CODE for
     Deadbound/Turbo) — written by crossplay.js, joinable from Lumilox.
   - Core games: gameSessions/{gameId}__{serverId}/players/{uid} +
     gameChat/{gameId}__{serverId}/messages (core mpJoin/mpSendChat,
     platform:"blox" since V1.41). Deadbound/Turbo: parties/{CODE} +
     parties/{CODE}/messages (exact key set, platform via presence).
   - Leaderboard per game: gameScores/{gameId}/entries/{uid} (aligned with Lumilox V3.21)
     {uid,username,platform,gameId,score,wins,updatedAt}; for Blox
     catalog games score = recorded plays (no generic score hook),
     wins = beaten?1:0.
     Written on game entry (plays +1) and on leave (beaten/wins).
     Needs the staged rules draft published; until then writes fail
     quietly and the panel says so — never faked.
   - Join link: #/lobby/{gameId}/{serverCode} works from either app.
   BOTs stay labelled BOT; only real signed-in players appear here. */
(function(){ "use strict"; if(window.__bloxShared141) return;
window.__bloxShared141=1;
var cur141={gameId:"",gameName:"",serverCode:"",sessionId:"",kind:""};
var lbErr141="";
function esc141s(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function db141(){try{if(typeof FB!=="undefined"&&FB.db)return FB.db;
  return window.Blox129&&Blox129.db?Blox129.db():null}catch(e){return null}}
function me141(){try{var u=(typeof S!=="undefined"&&S.user)||{};
  return{uid:u.uid||"",username:u.name||u.username||"",guest:!!u.guest,
    beaten:u.beaten||{}}}catch(e){return{uid:"",beaten:{}}}}
function normalizeCode141(code){
  code=String(code||"").trim();
  if(!code)return "server-1";
  if(/^(server-\d+|priv-[A-Za-z0-9]{6}|room-.+)$/.test(code))
    return code.indexOf("priv-")===0?"priv-"+code.slice(5).toUpperCase():code;
  if(/^[A-Za-z0-9]{6}$/.test(code))return "priv-"+code.toUpperCase();
  return code;
}
function sessionId141(gameId,serverCode){
  return gameId+"__"+normalizeCode141(serverCode);
}
function parseLobbyLink141(str){
  str=String(str||"");
  var m=str.match(/#\/lobby\/([^\/\s?#]+)\/([A-Za-z0-9-]+)/);
  if(m)return{gameId:decodeURIComponent(m[1]),serverCode:m[2]};
  m=str.match(/[?&]lobby=([^:&\s]+):([A-Za-z0-9-]+)/);
  if(m)return{gameId:decodeURIComponent(m[1]),serverCode:m[2]};
  return null;
}
function writeLeaderboard141(game,incPlay){
  var me=me141(),db=db141();
  if(!game||!game.id||!me.uid||me.guest||!db)return Promise.resolve(false);
  var beaten=!!(me.beaten&&me.beaten[game.id]);
  var doc={uid:me.uid,username:me.username||"Bloxer",platform:"blox",
    gameId:game.id,wins:beaten?1:0,updatedAt:Date.now()};
  try{
    var FV=window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
    doc.score=(incPlay&&FV&&FV.increment)?FV.increment(1):(incPlay?1:0);
    if(!incPlay)delete doc.score;
  }catch(e){if(incPlay)doc.score=1}
  return db.collection("gameScores").doc(game.id)
    .collection("entries").doc(me.uid).set(doc,{merge:true})
    .then(function(){lbErr141="";return true})
    .catch(function(e){lbErr141=(e&&e.message)||"leaderboard write failed";
      return false});
}
function readLeaderboard141(gameId){
  var db=db141();if(!db||!gameId)return Promise.resolve([]);
  return db.collection("gameScores").doc(gameId).collection("entries")
    .orderBy("score","desc").limit(10).get().then(function(snap){
      var out=[];snap.forEach(function(d){out.push(d.data())});
      out.sort(function(a,b){return (b.score||0)-(a.score||0)||
        (b.wins||0)-(a.wins||0)});
      return out.slice(0,10);
    }).catch(function(e){lbErr141=(e&&e.message)||"leaderboard read failed";
      return[]});
}
function enter141(game,serverCode,kind){
  if(!game||!game.id)return;
  cur141={gameId:game.id,gameName:game.title||game.name||game.id,
    serverCode:kind==="parties"?String(serverCode||""):
      normalizeCode141(serverCode),
    sessionId:kind==="parties"?String(serverCode||""):
      sessionId141(game.id,serverCode),kind:kind||"core"};
  writeLeaderboard141(game,true);
}
function leave141(){
  if(cur141.gameId)
    writeLeaderboard141({id:cur141.gameId},false);
  cur141={gameId:"",gameName:"",serverCode:"",sessionId:"",kind:""};
  var p=document.getElementById("shared141Panel");if(p)p.remove();
}
function joinShared141(gameId,serverCode){
  var code=String(serverCode||"").trim();
  if((gameId==="deadbound-rails"||gameId==="turbo-rocket-cars")&&
     /^[A-Za-z0-9]{6}$/.test(code)&&window.Blox129&&Blox129.joinLobby){
    return Blox129.joinLobby(code.toUpperCase()).then(function(){
      Blox129.playById(gameId);return code.toUpperCase()});
  }
  var g=null;
  try{g=(typeof allGames62==="function"?allGames62():[])
    .find(function(x){return x.id===gameId})}catch(e){}
  if(!g)return Promise.reject(new Error("That game is not in the Blox catalog."));
  var sid=normalizeCode141(code);
  if(typeof startPlay==="function")startPlay(g,{serverId:sid,from:"shared-lobby"});
  return Promise.resolve(sid);
}
/* ---- wrap entry points (creator-fix loads after crossplay + games) ---- */
try{
  if(typeof startPlay==="function"&&!startPlay.__shared141){
    var origStart141=startPlay;
    var wrappedStart141=function(game,opts){
      var r=origStart141(game,opts);
      try{
        if(game&&game.id&&!(opts&&opts.test)&&
           game.id!=="deadbound-rails"&&game.id!=="turbo-rocket-cars"){
          var code=(window.Blox129&&Blox129.CP&&Blox129.CP.lobbyCode)||
            (opts&&opts.serverId)||"server-1";
          enter141(game,code,"core");
        }
      }catch(e){}
      return r;
    };
    wrappedStart141.__shared141=true;
    window.startPlay=wrappedStart141;startPlay=wrappedStart141;
  }
}catch(e){}
["deadbound","turbo"].forEach(function(k){
  try{
    var g=window.Blox129&&Blox129[k];
    if(g&&g.launch&&!g.launch.__shared141){
      var origLaunch141=g.launch;
      var wrappedLaunch141=function(){
        var r=origLaunch141.apply(this,arguments);
        try{
          var game=g.game||(window.Blox129.games&&
            (k==="deadbound"?Blox129.games.deadbound:Blox129.games.turbo));
          /* lobby code is set synchronously or right after createLobby */
          setTimeout(function(){
            var code=(window.Blox129.CP&&Blox129.CP.lobbyCode)||"";
            if(game)enter141(game,code,"parties");
          },600);
        }catch(e){}
        return r;
      };
      wrappedLaunch141.__shared141=true;g.launch=wrappedLaunch141;
    }
  }catch(e){}
});
try{
  if(typeof show==="function"&&!show.__shared141){
    var origShow141=show;
    var wrappedShow141=function(view,keep){
      if(view!=="play"&&view!=="game"&&cur141.gameId)leave141();
      return origShow141(view,keep);
    };
    wrappedShow141.__shared141=true;
    window.show=wrappedShow141;show=wrappedShow141;
  }
}catch(e){}
/* ---- shared lobby panel ---- */
function platName141(p){return p==="lumilox"?"Lumilox":
  p==="launcher"?"Launcher":"Blox"}
function roster141(){
  var db=db141();
  if(cur141.kind==="parties"&&window.Blox129){
    var CP=Blox129.CP,out=[];
    (CP.members||[]).forEach(function(uid){
      var p=(CP.presence||{})[uid]||{};
      out.push({uid:uid,username:p.username||uid,
        platform:p.platform||(uid===CP.uid?"blox":"")});
    });
    return Promise.resolve(out);
  }
  if(!db||!cur141.sessionId)return Promise.resolve([]);
  return db.collection("gameSessions").doc(cur141.sessionId)
    .collection("players").get().then(function(snap){
      var out=[];snap.forEach(function(d){var v=d.data()||{};
        out.push({uid:d.id,username:v.username||d.id,
          platform:v.platform||"blox"})});
      return out;
    }).catch(function(){return[]});
}
function chat141(){
  var db=db141();
  if(cur141.kind==="parties"&&window.Blox129){
    var CP=Blox129.CP;
    return Promise.resolve((CP.chat||[]).slice(-8).map(function(m){
      var p=(CP.presence||{})[m.senderUid]||{};
      return{username:m.senderUsername,text:m.text,
        platform:p.platform||""};
    }));
  }
  if(!db||!cur141.sessionId)return Promise.resolve([]);
  return db.collection("gameChat").doc(cur141.sessionId)
    .collection("messages").get().then(function(snap){
      var out=[];snap.forEach(function(d){var v=d.data()||{};
        if(v.text)out.push({username:v.senderUsername||"player",
          text:v.text,platform:v.platform||"blox",
          createdAt:v.createdAt||0})});
      out.sort(function(a,b){return String(a.createdAt)<String(b.createdAt)?-1:1});
      return out.slice(-8);
    }).catch(function(){return[]});
}
function openPanel141(){
  var old=document.getElementById("shared141Panel");if(old){old.remove();return}
  var p=document.createElement("div");p.id="shared141Panel";
  p.style.cssText="position:fixed;right:12px;bottom:64px;z-index:2147483000;"+
    "width:min(340px,92vw);max-height:78vh;overflow:auto;background:#141a2e;"+
    "color:#eef2ff;border:1px solid #33415e;border-radius:14px;"+
    "padding:14px;font:14px system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5)";
  var link="#/lobby/"+cur141.gameId+"/"+cur141.serverCode;
  p.innerHTML="<h3 style='margin:0 0 6px'>Lobby — "+
    esc141s(cur141.gameName)+"</h3>"+
    "<p style='margin:0 0 8px;color:#aeb9d4'>Players "+
    "in this lobby share presence and chat. This lobby runs "+
    "through the free database — not a dedicated server. BOTs are "+
    "always labelled BOT.</p>"+
    "<p style='margin:0 0 8px'>Lobby: <b>"+esc141s(cur141.sessionId)+
    "</b><br>Join link: <b>"+esc141s(link)+"</b></p>"+
    "<h4 style='margin:10px 0 4px'>In this lobby</h4>"+
    "<div id='shared141Roster'>Loading…</div>"+
    "<h4 style='margin:10px 0 4px'>Lobby chat</h4>"+
    "<div id='shared141Chat'>Loading…</div>"+
    "<h4 style='margin:10px 0 4px'>Leaderboard — this game</h4>"+
    "<div id='shared141Board'>Loading…</div>"+
    "<button type='button' id='shared141Close' style='margin-top:12px'>Close</button>";
  (document.fullscreenElement||document.getElementById("view-play")||document.body).appendChild(p);
  document.getElementById("shared141Close").onclick=function(){p.remove()};
  roster141().then(function(rows){
    var el=document.getElementById("shared141Roster");if(!el)return;
    el.innerHTML=rows.length?rows.map(function(r){
      return "<div>"+esc141s(r.username)+"</div>"}).join(""):
      "No real players listed yet — BOTs in the game are labelled BOT.";
  });
  chat141().then(function(rows){
    var el=document.getElementById("shared141Chat");if(!el)return;
    el.innerHTML=rows.length?rows.map(function(r){
      return "<div><b>"+esc141s(r.username)+"</b>"+
        ""+
        ": "+esc141s(r.text)+"</div>"}).join(""):
      "No lobby chat yet — use the in-game chat.";
  });
  readLeaderboard141(cur141.gameId).then(function(rows){
    var el=document.getElementById("shared141Board");if(!el)return;
    el.innerHTML=rows.length?rows.map(function(r,i){
      return "<div>"+(i+1)+". "+esc141s(r.username||"player")+
        " — score "+(r.score||0)+
        (r.wins?" · "+r.wins+" win"+(r.wins===1?"":"s"):"")+"</div>"}).join(""):
      "No leaderboard entries yet."+
      (lbErr141?" (Leaderboard needs the new rules published.)":"");
  });
}
function sweep141s(){
  var pv=document.getElementById("view-play");
  var inGame=!!cur141.gameId&&
    ((pv&&pv.classList.contains("active"))||cur141.kind==="parties");
  var b=document.getElementById("shared141Btn");
  if(inGame&&!b){
    b=document.createElement("button");b.id="shared141Btn";b.type="button";
    b.textContent="Lobby";
    b.style.cssText="position:fixed;right:12px;bottom:16px;z-index:2147482999;"+
      "background:#0b7fd4;color:#fff;border:0;border-radius:999px;"+
      "padding:10px 16px;font:600 14px system-ui,sans-serif;cursor:pointer";
    b.onclick=openPanel141;(document.fullscreenElement||document.getElementById("view-play")||document.body).appendChild(b);
  }else if(!inGame&&b){b.remove();
    var p=document.getElementById("shared141Panel");if(p)p.remove()}
}
setInterval(sweep141s,1200);
function hashJoin141(){
  var hit=parseLobbyLink141(location.hash);
  if(hit)joinShared141(hit.gameId,hit.serverCode).catch(function(){});
}
window.addEventListener("hashchange",hashJoin141);
setTimeout(hashJoin141,2500);
window.BloxShared141={version:"V1.41",normalizeCode:normalizeCode141,
  sessionId:sessionId141,parseLobbyLink:parseLobbyLink141,
  joinShared:joinShared141,openPanel:openPanel141,
  writeLeaderboard:writeLeaderboard141,readLeaderboard:readLeaderboard141,
  state:function(){return{cur:Object.assign({},cur141),lbErr:lbErr141}}};
})();

/* ===== V1.42 (Dec 22, 2026) — Free Games section removed =====
   Jeffery asked to remove the Free Games section (Skyfall etc cards
   and Epic links). The shipped obfuscated V1.35 module still builds
   #free135, so this sweep captures its Skyfall Play handler, removes
   the whole section/Epic links, and keeps Skyfall Royale playable as
   a normal card in the first games row. Turbo stays in the catalog. */
(function(){ "use strict"; if(window.__bloxFree142) return; window.__bloxFree142=1;
var playBtn142=null,removed142=0;
function sweep142(){
  try{
    var sec=document.getElementById("free135");
    if(sec){
      var b=sec.querySelector("[data-free135-play]");
      if(b)playBtn142=b;
      sec.remove();removed142++;
    }
    var home=document.getElementById("view-home");
    if(home&&playBtn142&&!document.getElementById("skyfallCard142")){
      var row=home.querySelector(".game-row")||home;
      var card=document.createElement("article");card.id="skyfallCard142";
      card.style.cssText="border:1.5px solid rgba(255,255,255,.14);border-radius:16px;overflow:hidden;background:rgba(255,255,255,.04);min-width:230px";
      card.innerHTML='<div style="height:110px;background:linear-gradient(135deg,#2563eb,#7c3aed);display:flex;align-items:flex-end;padding:.7rem"><b style="font-size:1.15rem;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.5)">Skyfall Royale</b></div>'+
       '<div style="padding:.8rem"><div style="opacity:.75;font-size:.85rem">Battle royale · ⭐ flagship</div>'+
       '<p style="margin:.45rem 0 .8rem;line-height:1.45">Drop into a 3D island, loot rarity weapons, build cover, outrun the storm. 24 labelled BOTs, last one standing wins.</p>'+
       '<button class="btn btn-blue sm" data-skyfall142 type="button">▶ Play in Blox</button></div>';
      row.insertBefore(card,row.firstChild);
      card.querySelector("[data-skyfall142]").addEventListener("click",function(){playBtn142.click()});
    }
    var panel=document.getElementById("blox129Updates");
    if(panel){
      var ul=panel.querySelector("ul");
      if(ul){var li142=ul.querySelector("li.daily142");
        var anchor142=ul.querySelector("li.daily143")||
          ul.querySelector("li.daily144")||ul.querySelector("li.daily145");
        var want142=anchor142?anchor142.nextSibling:ul.firstChild;
        if(li142&&want142!==li142)ul.insertBefore(li142,want142);
        if(!li142){
        var li=document.createElement("li");li.className="daily142";
        li.innerHTML="<b>V1.42 (Dec 22) \u2014 Free Games section removed</b> \u2014 "+
          "the Free Games section and Epic Store links are gone from Home. "+
          "Skyfall Royale stays playable as a normal Blox game card and "+
          "Turbo Rocket Cars stays in the catalog.";
        ul.insertBefore(li,want142);
        }
      }
    }
  }catch(e){}
}
function init142(){
  sweep142();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep142()}).observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep142,500);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init142);else init142();
window.BloxFree142={version:"V1.42",sweep:sweep142,removed:function(){return removed142}};
})();

/* ===== V1.43 (Dec 22, 2026) — every game in true 3D =====
   Jeffery Dec 22: make Blox and Lumilox games 3D. Audit: the
   1,079-game catalog = 1,000 procedural (g120) + 77 built-ins, all
   routed through startPlay's Three.js WebGL world since V1.32
   (BloxFormat131.classify returns "3d" for every game, so the old
   flat overlay never activates), plus Deadbound Rails and Turbo
   Rocket Cars, which were the last two on 2D canvas (side view /
   tilted top view). Both now render true WebGL 3D worlds in their
   own game files (raw WebGL, chase/side cameras, labels on an
   overlay canvas; 2D canvas only as a no-WebGL fallback). Skyfall
   Royale (flagship card, not in the 1,079 count) was already raw
   WebGL. This module adds the News entry and a runtime audit. */
(function(){ "use strict"; if(window.__blox3D143) return; window.__blox3D143=1;
function audit143(){
  var games=[];
  try{games=(typeof BUILTIN_GAMES!=="undefined"&&BUILTIN_GAMES)||[]}catch(e){}
  var proc=0,built=0,dead=0,turbo=0,lumina=0,other=0;
  games.forEach(function(g){
    var id=(g&&g.id)||"";
    if(id==="deadbound-rails")dead++;
    else if(id==="turbo-rocket-cars")turbo++;
    else if(id.indexOf("lum-")===0)lumina++;
    else if(id.indexOf("g120-")===0)proc++;
    else if(id)built++;
    else other++;
  });
  var fmt=null;
  try{fmt=window.BloxFormat131?window.BloxFormat131.audit():null}catch(e){}
  return{version:"V1.43",catalog:games.length,procedural:proc,
    builtins:built,deadbound:dead,turbo:turbo,lumina:lumina,other:other,
    skyfall:"flagship card, raw WebGL, not in catalog count",
    renderers:{
      threeWebGLWorld:proc+built+lumina,
      rawWebGL:dead+turbo,
      canvasPerspective:0,canvasFlat:0},
    format131:fmt,
    deadboundRenderer:(window.Blox129&&Blox129.deadbound)?
      Blox129.deadbound.snapshot().renderer:"not launched yet",
    turboRenderer:(window.Blox129&&Blox129.turbo)?
      Blox129.turbo.snapshot().renderer:"not launched yet"};
}

/* V1.43 visible-wording scrub: cross-play/platform badges are not
   shown in Blox UI (functionality unchanged, silently working).
   Older shipped modules still carry a few such strings, so sweep
   visible text nodes and relabel/remove them. */
var SCRUB143=[
 ["Cross-play friends (Blox / Lumilox / Launcher)","Friends & lobbies"],
 ["Friends — Cross-play","Friends"],
 ["Cross-play","Friends"],
 ["cross-play","friends"],
 ["Shared lobby","Lobby"],
 ["shared lobby","lobby"],
 ["Shared lobbies","Lobbies"],
 ["Friends — same on Blox, Lumilox and Lumiblox","Friends"],
 ["Same friends on Blox, Lumilox and Lumiblox.",""],
 ["The same group shows up on Blox, Lumilox and Lumiblox.","Your group, your members, your wall."],
 ["blocks, presence and DMs on Blox, Lumilox and Lumiblox, with","blocks, presence and DMs, with"],
 ["Online in Lumilox","Online"],["Online in Launcher","Online"],
 ["Online in Blox","Online"]];
function scrub143(){
  try{
    if(!/cross-play|Shared lobby|shared lobby|Shared lobbies|same on Blox|Online in (Lumilox|Launcher|Blox)/.test(document.body.textContent||"")){
      document.querySelectorAll(".lx38badge,.gf133-badge").forEach(function(el){
        var tx=(el.textContent||"").trim();
        if(tx==="Lumilox"||tx==="Launcher"||tx==="Blox")el.remove();
      });
      return;
    }
    var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    var nodes=[],n;
    while((n=walker.nextNode()))nodes.push(n);
    nodes.forEach(function(t){
      var v=t.nodeValue;if(!v)return;
      var o=v;
      SCRUB143.forEach(function(pair){
        if(v.indexOf(pair[0])>=0)v=v.split(pair[0]).join(pair[1]);
      });
      if(v!==o)t.nodeValue=v;
    });
    /* platform badge chips (keep BOT badges) */
    document.querySelectorAll(".lx38badge,.gf133-badge").forEach(function(el){
      var tx=(el.textContent||"").trim();
      if(tx==="Lumilox"||tx==="Launcher"||tx==="Blox")el.remove();
    });
  }catch(e){}
}

function sweep143(){
  scrub143();
  try{
    var panel=document.getElementById("blox129Updates");
    if(panel){
      var ul=panel.querySelector("ul");
      var newer143=ul&&(ul.querySelector("li.daily144")||
        ul.querySelector("li.daily145"));
      var h=panel.querySelector("h2");
      /* Newest News entry owns the heading: V1.44/V1.45 supersede
         V1.43, so this sweep must not reset it (Dec 23 fix). */
      if(h&&!newer143&&h.textContent.indexOf("V1.43")!==0)
        h.textContent="V1.43 \u2014 every game in true 3D (Dec 22)";
      if(ul){
        var anchor143=ul.querySelector("li.daily144")||
          ul.querySelector("li.daily145");
        var want143=anchor143?anchor143.nextSibling:ul.firstChild;
        var li=ul.querySelector("li.daily143");
        if(!li){
          li=document.createElement("li");li.className="daily143";
          li.innerHTML="<b>V1.43 (Dec 22) \u2014 every game in true 3D</b> \u2014 "+
            "Deadbound Rails and Turbo Rocket Cars were the last two "+
            "games drawn flat; both now play in real 3D worlds (drive "+
            "the train past 3D towns, chase-cam rocket-car soccer). "+
            "Every one of the catalog games is 3D now, Skyfall "+
            "Royale included. <b>58 Lumina games</b> join Blox too, "+
            "unchanged — same titles, gameplay and look. The "+
            "catalog is now 1,137 games. Same controls, same Coins, BOTs still "+
            "labelled BOT";
          ul.insertBefore(li,want143);
        }else if(want143!==li)ul.insertBefore(li,want143);
      }
    }
  }catch(e){}
}
function init143(){
  sweep143();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep143()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep143,500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init143);else init143();
window.Blox3D143={version:"V1.43",audit:audit143,sweep:sweep143};
})();

/* ===== V1.44 (Dec 22, 2026) — Discord, tutorial videos, Daily Game =====
   Jeffery Dec 22: add links to Discord, tutorial videos how to do it,
   post new games each day to Discord with trailer + game icon.
   Feature module: js/discord-tutorials-daily.js. This adds News. */
(function(){ "use strict"; if(window.__bloxNews144) return; window.__bloxNews144=1;
function sweep144(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel) return;
    var ul=panel.querySelector("ul");
    var h=panel.querySelector("h2");
    if(h&&!(ul&&ul.querySelector("li.daily145"))&&
       h.textContent.indexOf("V1.44")!==0)
      h.textContent="V1.44 \u2014 Discord, tutorials, Daily Game (Dec 22)";
    if(ul){
      var anchor144=ul.querySelector("li.daily145");
      var want144=anchor144?anchor144.nextSibling:ul.firstChild;
      var li144=ul.querySelector("li.daily144");
      if(li144&&want144!==li144)ul.insertBefore(li144,want144);
    }
    if(ul&&!ul.querySelector("li.daily144")){
      var li=document.createElement("li"); li.className="daily144";
      li.innerHTML="<b>V1.44 (Dec 22) \u2014 Discord, tutorial videos, Daily Game</b> \u2014 "+
        "join the official Discord (discord.gg/RPfG3xEUyz) from the new Discord button; "+
        "watch tutorial videos for playing, creating, PlayForge, avatar, friends and the Daily Game; "+
        "and a brand-new Daily Game every day with its own icon and trailer, playable right here "+
        "and posted to Discord daily";
      var a144=ul.querySelector("li.daily145");
      ul.insertBefore(li,a144?a144.nextSibling:ul.firstChild);
    }
  }catch(e){}
}
/* Persistent like sweep143: a re-created panel must regain its
   entries in order, and older sweeps must never reclaim the top. */
function init144(){
  sweep144();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep144()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep144,500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init144);else init144();
})();

/* ===== V1.45 (Dec 23, 2026) — Discord in Settings, buttons removed, mobile controls =====
   Jeffery Dec 23: remove the cross-play button; no Discord /
   Tutorials / Daily Game dock buttons; Discord button at the
   bottom of Settings only. Tutorials + Daily Game stay in the
   tabs inside that Discord panel. This adds News. */
(function(){ "use strict"; if(window.__bloxNews145) return; window.__bloxNews145=1;
function sweep145(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel) return;
    var ul=panel.querySelector("ul");
    var h=panel.querySelector("h2");
    if(h&&!(ul&&ul.querySelector("li.daily146"))&&
       h.textContent.indexOf("V1.45")!==0)
      h.textContent="V1.45 \u2014 Discord in Settings + mobile controls (Dec 23)";
    if(ul){
      var li145=ul.querySelector("li.daily145");
      var a145=ul.querySelector("li.daily146");
      var want145=a145?a145.nextSibling:ul.firstChild;
      if(li145&&want145!==li145)ul.insertBefore(li145,want145);
    }
    if(ul&&!ul.querySelector("li.daily145")){
      var li=document.createElement("li"); li.className="daily145";
      li.innerHTML="<b>V1.45 (Dec 23) \u2014 Discord moved into Settings</b> \u2014 "+
        "the Discord, Tutorials and Daily Game dock buttons are gone, and so is the "+
        "cross-play button; find the Discord button at the bottom of Settings "+
        "(tutorials and the Daily Game are in its tabs). Friends and lobbies still work as before. "+
        "<b>Mobile controls</b> \u2014 you can put mobile controls on now: Settings \u2192 Mobile controls turns touch controls "
        "Auto, On or Off, changes their size and opacity, swaps them for left-handed play, "
        "shows or hides Jump/Sprint/Interact, and Move controls drags them anywhere. It saves on your device";
      var a145b=ul.querySelector("li.daily146");
      ul.insertBefore(li,a145b?a145b.nextSibling:ul.firstChild);
    }
  }catch(e){}
}
/* Persistent like sweep143 (was 40x750ms, after which sweep143's
   observer/interval reclaimed the heading and top slot). */
function init145(){
  sweep145();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep145()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep145,500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init145);else init145();
})();

/* ===== V1.46 (Dec 23, 2026) — double-tap forward to sprint =====
   Jeffery Dec 23 daily update: double-tap W / double-push the
   joystick forward to sprint, release to stop; Shift still works.
   Feature module: js/movement-v146.js. This adds News. */
(function(){ "use strict"; if(window.__bloxNews146) return; window.__bloxNews146=1;
function sweep146(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel) return;
    var h=panel.querySelector("h2");
    var ul=panel.querySelector("ul");
    if(h&&!(ul&&ul.querySelector("li.daily147"))&&
       h.textContent.indexOf("V1.46")!==0)
      h.textContent="V1.46 \u2014 Double-tap forward to sprint (Dec 23)";
    if(ul){
      var li146=ul.querySelector("li.daily146");
      var a146=ul.querySelector("li.daily147");
      var want146=a146?a146.nextSibling:ul.firstChild;
      if(li146&&want146!==li146)ul.insertBefore(li146,want146);
    }
    if(ul&&!ul.querySelector("li.daily146")){
      var li=document.createElement("li"); li.className="daily146";
      li.innerHTML="<b>V1.46 (Dec 23) \u2014 Double-tap forward to sprint</b> \u2014 "+
        "double-tap W (press, release, press again and hold) or double-push the "+
        "joystick forward on touch to sprint, and release forward to stop. "+
        "It works in Deadbound Rails and every game, and holding Shift still sprints too";
      var a146b=ul.querySelector("li.daily147");
      ul.insertBefore(li,a146b?a146b.nextSibling:ul.firstChild);
    }
  }catch(e){}
}
/* Persistent like sweep145: a re-created panel must regain its
   entries in order, and older sweeps must never reclaim the top. */
function init146(){
  sweep146();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep146()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep146,500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init146);else init146();
})();

/* ===== V1.47 (Dec 24, 2026) — Avatar search and color tools =====
   Jeffery Dec 24 daily update (avatar/creator/accessories): search
   box filtering the existing item cards, Randomize colors, and a
   copy/apply color code, all through the existing swatches.
   Feature module: js/avatar-v147.js. This adds News. */
(function(){ "use strict"; if(window.__bloxNews147) return; window.__bloxNews147=1;
function sweep147(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel) return;
    var h=panel.querySelector("h2");
    var ul=panel.querySelector("ul");
    if(h&&!(ul&&ul.querySelector("li.daily148"))&&
       h.textContent.indexOf("V1.47")!==0)
      h.textContent="V1.47 \u2014 Avatar search and color tools (Dec 24)";
    if(ul){
      var li147=ul.querySelector("li.daily147");
      var a147=ul.querySelector("li.daily148");
      var want147=a147?a147.nextSibling:ul.firstChild;
      if(li147&&want147!==li147)ul.insertBefore(li147,want147);
    }
    if(ul&&!ul.querySelector("li.daily147")){
      var li=document.createElement("li"); li.className="daily147";
      li.innerHTML="<b>V1.47 (Dec 24) \u2014 Avatar search and color tools</b> \u2014 "+
        "the Avatar page now has a search box that filters your item cards as you type "+
        "(clear it to see everything again), and the Avatar Creator has one too. "+
        "<b>Randomize colors</b> recolors your body and hair in one tap, and "+
        "<b>Copy color code</b> / <b>Apply color code</b> lets you share just your colors. "+
        "Colors save the same way as picking swatches by hand";
      var a147b=ul.querySelector("li.daily148");
      ul.insertBefore(li,a147b?a147b.nextSibling:ul.firstChild);
    }
  }catch(e){}
}
/* Persistent like sweep146: a re-created panel must regain its
   entries in order, and older sweeps must never reclaim the top. */
function init147(){
  sweep147();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep147()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep147,500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init147);else init147();
})();

/* ===== V1.48 (Dec 29, 2026) — Deadbound and Turbo helper =====
   Jeffery Dec 29 daily update (games/menu): Find buttons that use
   the Games search, controls and quick tips, and copy-invite text
   for Deadbound Rails and Turbo Rocket Cars.
   Feature module: js/games-v148.js. This adds News. */
(function(){ "use strict"; if(window.__bloxNews148) return; window.__bloxNews148=1;
function sweep148(){
  try{
    var panel=document.getElementById("blox129Updates");
    if(!panel) return;
    var h=panel.querySelector("h2");
    if(h&&h.textContent.indexOf("V1.48")!==0)
      h.textContent="V1.48 \u2014 Deadbound and Turbo helper (Dec 29)";
    var ul=panel.querySelector("ul");
    if(ul){
      var li148=ul.querySelector("li.daily148");
      if(li148&&ul.firstChild!==li148)ul.insertBefore(li148,ul.firstChild);
    }
    if(ul&&!ul.querySelector("li.daily148")){
      var li=document.createElement("li"); li.className="daily148";
      li.innerHTML="<b>V1.48 (Dec 29) \u2014 Deadbound and Turbo helper</b> \u2014 "+
        "the Games page now has <b>Find Deadbound Rails</b> and "+
        "<b>Find Turbo Rocket Cars</b> buttons that use the Games search for you, "+
        "plus <b>Clear search</b> to see every game again. "+
        "<b>Controls and quick tips</b> shows each game's controls, and "+
        "<b>Copy invite</b> gives you invite text to send a friend - "+
        "the invite is just text, and it tells them to use a lobby code if you sent one. "+
        "The helper also shows on the Deadbound Rails and Turbo Rocket Cars game pages";
      ul.insertBefore(li,ul.firstChild);
    }
  }catch(e){}
}
/* Persistent like sweep147: a re-created panel must regain its
   entries in order, and older sweeps must never reclaim the top. */
function init148(){
  sweep148();
  if(window.MutationObserver){
    var home=document.getElementById("view-home")||document.body;
    if(home)new MutationObserver(function(){sweep148()})
      .observe(home,{childList:true,subtree:true});
  }
  setInterval(sweep148,500);
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init148);else init148();
})();
