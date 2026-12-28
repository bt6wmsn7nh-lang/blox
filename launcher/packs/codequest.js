/* Lumiblox app pack codequest v1.0.0 - original code/art (c) Jeffery.
   CodeQuest: the Coding Platform in Lumiblox. Learn to code step by
   step - websites, Python, games, chess, 3D games - 400+ free
   lessons, host your projects, profiles, AI support. Free app;
   opens the live Coding Platform site inside the launcher. */
window.__LB_PACK__={id:'codequest',version:'1.0.0',start:function(api){
'use strict'; api=api||{}; var cv=api.canvas||{width:960,height:600};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
var parent=cv.parentNode||document.body;
try{if(getComputedStyle(parent).position==='static')parent.style.position='relative';}catch(e){}
var old=parent.querySelector('.cq-root'); if(old)old.remove();
var root=document.createElement('div'); root.className='cp-root cq-root';
root.style.cssText='position:absolute;inset:0;z-index:30;background:#0b1220;border-radius:8px;overflow:hidden;display:flex;flex-direction:column';
var logo='<svg viewBox="0 0 100 100" width="26" height="26" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="22" fill="#0b1220" stroke="#24365c" stroke-width="3"/><path d="M37 29 L20 50 L37 71" fill="none" stroke="#38bdf8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M57 25 L43 75" fill="none" stroke="#facc15" stroke-width="10" stroke-linecap="round"/><path d="M63 29 L80 50 L63 71" fill="none" stroke="#34d399" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var bar=document.createElement('div');
bar.style.cssText='display:flex;align-items:center;gap:10px;padding:8px 12px;background:#0e1730;color:#eef2ff;font:600 15px system-ui,sans-serif;border-bottom:1px solid #24365c';
bar.innerHTML=logo+'<span>CodeQuest</span><span style="font-weight:400;color:#9db4dd;font-size:13px">Coding Platform - learn, build, host your projects</span><span style="flex:1"></span>';
var reload=document.createElement('button'); reload.textContent='Reload';
reload.style.cssText='background:#1b2a4d;color:#eef2ff;border:1px solid #2c4470;border-radius:8px;padding:6px 12px;cursor:pointer;font:600 13px system-ui,sans-serif';
bar.appendChild(reload);
var frame=document.createElement('iframe'); frame.title='CodeQuest Coding Platform';
frame.style.cssText='flex:1;width:100%;border:0;display:block;background:#0b1220';
frame.setAttribute('allow','fullscreen');
frame.src='https://bt6wmsn7nh-lang.github.io/coding-platform/';
reload.onclick=function(){frame.src=frame.src;hud('CodeQuest reloading');};
root.appendChild(bar); root.appendChild(frame); parent.appendChild(root);
hud('CodeQuest - 400+ free lessons, host your projects');
return {step:function(){},draw:function(){},state:function(){return{over:false,won:false,score:0};}};
}};
