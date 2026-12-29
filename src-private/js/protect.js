/* Blox copy deterrents (polite, non-breaking). Web code cannot be
   made copy-proof; this only discourages casual copying.
   Right-click / text selection / drag are blocked ONLY on game
   canvases/play surfaces, never on inputs, menus or text.
   No frame/hotlink guard: the Google Sites embed, PC app and
   launcher must keep working. */
(function(){
  try{console.log("%cBlox V1.48 — (c) 2026 Jeffery. All rights reserved. "+
    "Please do not copy Blox code, games or assets. "+
    "Build fingerprint: "+((document.querySelector('meta[name="blox-build"]')||{}).content||""),
    "color:#0b7fd4;font-weight:bold");}catch(e){}
  function onPlaySurface(t){
    return t&&t.tagName==="CANVAS"&&t.closest&&
      t.closest("#lx38wrap,#lx38twrap,#view-play,.play-stage,#playWrap");
  }
  document.addEventListener("contextmenu",function(e){
    if(onPlaySurface(e.target))e.preventDefault();
  },true);
  document.addEventListener("selectstart",function(e){
    if(onPlaySurface(e.target))e.preventDefault();
  },true);
  document.addEventListener("dragstart",function(e){
    if(onPlaySurface(e.target))e.preventDefault();
  },true);
})();
