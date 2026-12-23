/* Lumiblox app pack code-practice v2.0.0 - original code/art (c) Jeffery.
   Code Practice: you EDIT real code, you don't pick an answer.
   Lesson first, then 5:00 on the clock to fix broken code in the
   editor and pass the tests. Run code as much as you want.
   JavaScript really runs; C/C++ checked by code tests (no compiler
   in browser). Free Editor: write your own code, run it, save it. */
window.__LB_PACK__={id:'code-practice',version:'2.0.0',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
var TIME_LIMIT=300;
var CH=[
{lang:'JavaScript',lv:1,title:'The Loop That Lies',run:true,lesson:'var is function-scoped: every closure shares ONE variable, so all timers see the final value. let makes a fresh binding every loop turn.',goal:'Make it print 0, 1, 2 (one per line). Edit the code.',code:'for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 10);\n}\n',expect:['0','1','2'],hint:'Which keyword creates a new variable each iteration?',why:'let is block-scoped, so each timeout captures its own i: 0, 1, 2.'},
{lang:'JavaScript',lv:1,title:'Off By One',run:true,lesson:'Arrays start at index 0 and end at length-1. Looping with <= length reads one past the end: undefined.',goal:'Print every score: 10, 20, 30. No undefined.',code:'const scores = [10, 20, 30];\nfor (let i = 0; i <= scores.length; i++) {\n  console.log(scores[i]);\n}\n',expect:['10','20','30'],hint:'The last valid index is length - 1.',why:'i < scores.length stops at index 2, the last element.'},
{lang:'C',lv:1,title:'Integer Division Trap',run:false,lesson:'In C, int / int is integer math: the fraction is thrown away before it reaches a float.',goal:'Fix the code so acc becomes 0.70, not 0.00.',code:'#include <stdio.h>\nint main(void) {\n  int hits = 7, shots = 10;\n  float acc = hits / shots;\n  printf("%.2f\\n", acc);\n  return 0;\n}\n',must:[[/\(\s*float\s*\)\s*hits|hits\s*\*\s*1\.0|1\.0\s*\*\s*hits|hits\s*\/\s*\(float\)/,'one side of the division is floating point BEFORE dividing']],mustNot:[[/float acc = hits \/ shots;/,'the original integer division is gone']],hint:'Cast one side to float before the division happens.',why:'(float)hits / shots is float division: 7.0f / 10 = 0.70.'},
{lang:'C++',lv:1,title:'Dangling Reference',run:false,lesson:'A reference to a local variable dangles when the function returns — the object is gone.',goal:'Fix make() so the caller safely gets 42.',code:'#include <iostream>\nint& make() {\n  int x = 42;\n  return x; // warning!\n}\nint main() {\n  int& r = make();\n  std::cout << r << "\\n";\n}\n',must:[[/^\s*int\s+make\s*\(/m,'make() returns int by value'],[/int\s+r\s*=\s*make\(\)/,'the caller stores a copy, not a reference']],mustNot:[[/int&\s*make/,'no reference return type'],[/int&\s*r/,'no reference variable']],hint:'Returning a copy is safe. Returning a reference to a local never is.',why:'Return by value copies 42 out before x dies.'},
{lang:'JavaScript',lv:2,title:'Async Without Await',run:true,lesson:'An async function returns a Promise immediately. Without await you hold the Promise, not the value.',goal:'Print 100.',code:'async function getScore() { return 99; }\nconst s = getScore();\nconsole.log(s + 1);\n',expect:['100'],hint:'You need await, and await needs an async wrapper.',why:'await unwraps the Promise to 99, so 99 + 1 = 100.'},
{lang:'JavaScript',lv:2,title:'Sort Lies To You',run:true,lesson:'Default sort() converts to strings: 10 comes before 2. Numbers need a compare function (a, b) => a - b.',goal:'Print sorted smallest to biggest: 1,2,10,20',code:'const nums = [10, 2, 20, 1];\nnums.sort();\nconsole.log(nums.join(","));\n',expect:['1,2,10,20'],hint:'sort((a, b) => a - b) sorts numerically.',why:'The compare function orders by value, not alphabet.'},
{lang:'C',lv:2,title:'The Missing &',run:false,lesson:'scanf needs the ADDRESS of the variable so it can write into it. Passing the value crashes or does nothing.',goal:'Fix scanf so the typed number lands in n.',code:'#include <stdio.h>\nint main(void) {\n  int n = 0;\n  scanf("%d", n);\n  printf("n=%d\\n", n);\n  return 0;\n}\n',must:[[/scanf\s*\(\s*"%d"\s*,\s*&n\s*\)/,'scanf receives &n (the address)']],mustNot:[[/scanf\s*\(\s*"%d"\s*,\s*n\s*\)/,'the bare value is no longer passed']],hint:'One character before n changes everything.',why:'&n is the address; scanf writes into that memory.'},
{lang:'C++',lv:2,title:'Copy vs Reference',run:false,lesson:'Passing by value copies the object — changes inside vanish. Pass by reference (T&) to change the original.',goal:'Fix heal() so hp actually becomes 100.',code:'#include <iostream>\nvoid heal(int hp) { hp = 100; }\nint main() {\n  int hp = 30;\n  heal(hp);\n  std::cout << hp << "\\n"; // wanted 100\n}\n',must:[[/void\s+heal\s*\(\s*int\s*&\s*hp\s*\)/,'heal takes int& (reference)']],mustNot:[[/void\s+heal\s*\(\s*int\s+hp\s*\)/,'the by-value copy is gone']],hint:'Add one character to the parameter type.',why:'int& hp aliases the caller variable, so hp = 100 sticks.'},
{lang:'JavaScript',lv:3,title:'Closure Counter',run:true,lesson:'A closure remembers variables from where it was created, even after that function returns. That is private state.',goal:'counter() must count 1, 2, 3 across calls. Print 1, 2, 3.',code:'function counter() {\n  let count = 0;\n  return function () {\n    return count;\n  };\n}\nconst next = counter();\nconsole.log(next());\nconsole.log(next());\nconsole.log(next());\n',expect:['1','2','3'],hint:'The inner function must change count before returning it.',why:'++count increments the remembered variable each call.'},
{lang:'JavaScript',lv:3,title:'Map, Filter, Reduce',run:true,lesson:'filter keeps matching items, map transforms them, reduce folds them into one value.',goal:'Keep prices over 10, double them, print the total. (20+30 doubled = 100)',code:'const prices = [5, 20, 8, 30];\nconst total = prices\n  .filter(p => p < 10)\n  .map(p => p + 2)\n  .reduce((sum, p) => sum + p, 0);\nconsole.log(total);\n',expect:['100'],hint:'Two of the three steps have the wrong operator.',why:'filter p > 10, map p * 2, reduce sums to 100.'},
{lang:'C',lv:3,title:'String Terminator',run:false,lesson:'C strings end with a NUL byte. An array sized exactly to the letters has no room for it — printing reads past the end.',goal:'Fix the declaration so name is a valid C string holding "Blox".',code:'#include <stdio.h>\nint main(void) {\n  char name[4] = "Blox";\n  printf("%s\\n", name);\n  return 0;\n}\n',must:[[/char\s+name\s*\[\s*5\s*\]\s*=\s*"Blox"/,'room for 4 letters + terminator']],mustNot:[[/char\s+name\s*\[\s*4\s*\]/,'the too-small array is gone']],hint:'"Blox" is 4 letters. A C string needs one more byte.',why:'char name[5] holds B,l,o,x and the terminator.'},
{lang:'C++',lv:3,title:'Virtual Destructor',run:false,lesson:'Deleting a derived object through a base pointer needs a virtual destructor, or derived cleanup never runs.',goal:'Make deleting through Base* run BOTH destructors.',code:'#include <iostream>\nstruct Base { ~Base() { std::cout << "~Base\\n"; } };\nstruct Player : Base { ~Player() { std::cout << "~Player\\n"; } };\nint main() {\n  Base* p = new Player();\n  delete p; // only ~Base runs!\n}\n',must:[[/virtual\s+~Base\s*\(/,'Base destructor is virtual']],mustNot:[],hint:'One keyword on the base destructor.',why:'virtual ~Base() makes delete run ~Player() first, then ~Base().'},
{lang:'JavaScript',lv:4,title:'Debounce It',run:true,lesson:'Debouncing waits until calls stop, then runs once. Every new call resets the timer with clearTimeout.',goal:'debounce(fn, 50) called 3 times fast must run fn ONCE. Print "ran" once.',code:'function debounce(fn, ms) {\n  let timer;\n  return function () {\n    timer = setTimeout(fn, ms);\n  };\n}\nconst run = debounce(() => console.log("ran"), 50);\nrun(); run(); run();\n',expect:['ran'],hint:'Cancel the previous timer before setting a new one.',why:'clearTimeout(timer) kills earlier timers; only the last fires.'},
{lang:'JavaScript',lv:4,title:'Binary Search',run:true,lesson:'Binary search halves the range: compare with the middle, search left or right. Bounds must move PAST mid.',goal:'find([1,3,5,7,9], 7) prints 3, find(..., 4) prints -1.',code:'function find(a, target) {\n  let lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (a[mid] === target) return mid;\n    if (a[mid] < target) lo = mid;\n    else hi = mid;\n  }\n  return -1;\n}\nconsole.log(find([1,3,5,7,9], 7));\nconsole.log(find([1,3,5,7,9], 4));\n',expect:['3','-1'],hint:'lo = mid can stop shrinking forever. Move PAST mid.',why:'lo = mid + 1 and hi = mid - 1 guarantee progress.'},
{lang:'C',lv:4,title:'Pointer Walk',run:false,lesson:'Pointer arithmetic moves by elements: p++ on int* jumps 4 bytes. Dereference with *p to read the value.',goal:'Fix the loop so it prints 5, 10, 15 using pointer p.',code:'#include <stdio.h>\nint main(void) {\n  int a[3] = {5, 10, 15};\n  int* p = a;\n  for (int i = 0; i < 3; i++) {\n    printf("%d\\n", p);\n    p++;\n  }\n  return 0;\n}\n',must:[[/printf\s*\(\s*"%d\\n"\s*,\s*\*\s*p\s*\)/,'printf prints *p (value, not address)']],mustNot:[[/printf\s*\(\s*"%d\\n"\s*,\s*p\s*\)/,'printing the raw pointer is gone']],hint:'p is an address. What operator reads the value there?',why:'*p dereferences: 5, then p++ moves to 10, then 15.'},
{lang:'C++',lv:4,title:'Move Semantics',run:false,lesson:'std::move casts to an rvalue so the move constructor steals the buffer instead of copying it.',goal:'Fix the code so b steals the data with a move, not a copy.',code:'#include <iostream>\n#include <string>\n#include <utility>\nint main() {\n  std::string a = "a very long player name";\n  std::string b = a; // copies the whole buffer\n  std::cout << b << "\\n";\n}\n',must:[[/std::string\s+b\s*=\s*std::move\s*\(\s*a\s*\)/,'b is move-constructed from a']],mustNot:[[/std::string\s+b\s*=\s*a\s*;/,'the copy is gone']],hint:'Wrap a in std::move(...).',why:'std::move(a) lets b steal the heap buffer — no copy.'}
];
var TEMPLATES={
'JavaScript':'// Write your own JavaScript here. Press Run.\nconsole.log("Hello from my code!");\n\nfor (let i = 1; i <= 5; i++) {\n  console.log(i * i);\n}\n',
'C':'#include <stdio.h>\n\nint main(void) {\n  printf("Hello from C!\\n");\n  return 0;\n}\n// C cannot compile in the browser yet.\n// Copy it into Lumicode to build it.\n',
'C++':'#include <iostream>\n\nint main() {\n  std::cout << "Hello from C++!\\n";\n  return 0;\n}\n// C++ cannot compile in the browser yet.\n// Copy it into Lumicode to build it.\n'};
function runJS(code,done){
  /* Run in a Worker so an infinite loop can be stopped, not freeze the app. */
  var lines=[],finished=false;
  function finish(){if(finished)return;finished=true;done(lines);}
  try{
    var src='var __lines=[];var console={log:function(){__lines.push([].map.call(arguments,function(a){return typeof a==="string"?a:(a&&typeof a==="object"?JSON.stringify(a):String(a));}).join(" "));postMessage({lines:__lines});}};console.error=console.log;console.warn=console.log;'+
    '(async function(){try{'+code+'\n}catch(e){console.log("Error: "+e.message);}setTimeout(function(){postMessage({done:true,lines:__lines});},350);})();';
    var worker=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));
    var hard=setTimeout(function(){try{worker.terminate();}catch(e){}
      lines.push('⏰ Stopped: code ran too long (infinite loop?)');finish();},1800);
    worker.onmessage=function(e){
      if(e.data&&e.data.lines)lines=e.data.lines.slice();
      if(e.data&&e.data.done){clearTimeout(hard);try{worker.terminate();}catch(err){}finish();}
    };
    worker.onerror=function(e){clearTimeout(hard);lines.push('Error: '+(e.message||'code error'));finish();};
  }catch(e){lines.push('Error: '+e.message);finish();}
}
function checkChallenge(ch,code,done){
  if(ch.run){runJS(code,function(lines){
    var tests=ch.expect.map(function(exp,i){return{name:'prints "'+exp+'"',pass:lines[i]===exp,detail:'got '+(lines[i]===undefined?'(nothing)':'"'+lines[i]+'"')};});
    if(lines.length>ch.expect.length)tests.push({name:'no extra output',pass:false,detail:'extra: '+lines.slice(ch.expect.length).join(' | ')});
    done({lines:lines,tests:tests,pass:tests.every(function(t){return t.pass})});});}
  else{var tests=[];
    (ch.must||[]).forEach(function(m){tests.push({name:m[1],pass:m[0].test(code),detail:m[0].test(code)?'found':'not found yet'});});
    (ch.mustNot||[]).forEach(function(m){tests.push({name:m[1],pass:!m[0].test(code),detail:!m[0].test(code)?'gone':'still in your code'});});
    done({lines:['(C/C++ checked by code tests — no compiler in the browser)'],tests:tests,pass:tests.every(function(t){return t.pass})});}
}
var state={phase:'menu',idx:0,score:0,streak:0,lives:3,correct:0,timeLeft:TIME_LIMIT,hintsUsed:0,over:false,won:false,freeLang:'JavaScript',best:0};
try{state.best=+localStorage.getItem('codePracticeBest2')||0;}catch(e){}
var root=null,els={},timerInt=null,lastTick=0;
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function buildUI(){
  var parent=cv.parentNode||document.body;
  try{if(getComputedStyle(parent).position==='static')parent.style.position='relative';}catch(e){}
  var old=parent.querySelector('.cp-root');if(old)old.remove();
  root=el('div','cp-root');
  root.innerHTML='<style>'+
  '.cp-root{position:absolute;inset:0;z-index:30;background:#0b1026;color:#e2e8f0;font-family:Arial,sans-serif;display:flex;flex-direction:column;overflow:hidden;border-radius:8px;text-align:left}'+
  '.cp-top{display:flex;gap:8px;align-items:center;padding:8px 12px;background:#111936;flex-wrap:wrap}'+
  '.cp-title{font-weight:bold;color:#facc15;font-size:17px;margin-right:auto}'+
  '.cp-btn{background:#1e2a52;color:#e2e8f0;border:1px solid #3b4a7a;border-radius:8px;padding:7px 13px;cursor:pointer;font-size:14px}'+
  '.cp-btn:hover{background:#2a3a6e}.cp-run{background:#166534;border-color:#22c55e;font-weight:bold}'+
  '.cp-check{background:#854d0e;border-color:#facc15;font-weight:bold}'+
  '.cp-clock{font-size:22px;font-weight:bold;color:#facc15;min-width:74px;text-align:center}'+
  '.cp-clock.low{color:#f87171;animation:cpblink 1s infinite}@keyframes cpblink{50%{opacity:.35}}'+
  '.cp-main{flex:1;display:flex;min-height:0}'+
  '.cp-side{width:290px;padding:12px;overflow:auto;background:#0e1531;font-size:14px;line-height:1.45}'+
  '.cp-side h3{margin:4px 0 6px;color:#a5b4fc}.cp-goal{color:#fde68a;font-weight:bold}'+
  '.cp-editorwrap{flex:1;display:flex;flex-direction:column;min-width:0}'+
  '.cp-code{flex:1;display:flex;min-height:0;background:#070d24}'+
  '.cp-gutter{padding:10px 6px;text-align:right;color:#475569;font:13px/1.5 Consolas,monospace;overflow:hidden;user-select:none;min-width:34px;white-space:pre}'+
  '.cp-edit{flex:1;background:transparent;color:#e2e8f0;border:0;outline:0;resize:none;padding:10px;font:14px/1.5 Consolas,monospace;white-space:pre;overflow:auto}'+
  '.cp-out{height:128px;overflow:auto;background:#05081a;border-top:1px solid #26325e;padding:8px 12px;font:13px/1.5 Consolas,monospace;white-space:pre-wrap}'+
  '.cp-pass{color:#4ade80}.cp-fail{color:#f87171}.cp-dim{color:#94a3b8}'+
  '.cp-menu{flex:1;overflow:auto;padding:22px;text-align:center}'+
  '.cp-menu h2{color:#facc15;margin:6px 0}.cp-big{font-size:17px;padding:13px 26px;margin:8px}'+
  '.cp-grid{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:760px;margin:14px auto}'+
  '.cp-card{width:158px;text-align:left;padding:10px}.cp-card b{color:#fde68a}</style>'+
  '<div class="cp-top"><span class="cp-title">⚡ Code Practice</span>'+
  '<span class="cp-clock" data-r="clock"></span><span data-r="stats"></span>'+
  '<button class="cp-btn" data-r="menuBtn">Menu</button></div>'+
  '<div class="cp-main" data-r="main"></div>';
  parent.appendChild(root);
  root.querySelectorAll('[data-r]').forEach(function(n){els[n.getAttribute('data-r')]=n;});
  els.menuBtn.onclick=function(){showMenu();};
  root.addEventListener('keydown',function(e){e.stopPropagation();});
  root.addEventListener('mousedown',function(e){e.stopPropagation();});
  showMenu();
}
function setStats(){
  els.stats.textContent=state.phase==='menu'||state.phase==='free'?'Best score: '+state.best:
    'Score '+state.score+' · Streak '+state.streak+' · Lives '+'♥'.repeat(Math.max(0,state.lives));
  els.clock.textContent=state.phase==='edit'?fmtTime(state.timeLeft):'';
  els.clock.className='cp-clock'+(state.phase==='edit'&&state.timeLeft<=60?' low':'');
}
function editorHTML(){return '<div class="cp-editorwrap"><div class="cp-code"><div class="cp-gutter" data-r="gutter">1</div>'+
  '<textarea class="cp-edit" data-r="edit" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea></div>'+
  '<div class="cp-out" data-r="out"></div></div>';}
function wireEditor(code){
  var edit=root.querySelector('[data-r="edit"]'),gutter=root.querySelector('[data-r="gutter"]');
  els.edit=edit;els.out=root.querySelector('[data-r="out"]');edit.value=code;
  function lines(){var n=edit.value.split('\n').length,s='';for(var i=1;i<=n;i++)s+=i+'\n';gutter.textContent=s;gutter.scrollTop=edit.scrollTop;}
  edit.addEventListener('input',lines);
  edit.addEventListener('scroll',function(){gutter.scrollTop=edit.scrollTop;});
  edit.addEventListener('keydown',function(e){
    if(e.key==='Tab'){e.preventDefault();edit.setRangeText('  ',edit.selectionStart,edit.selectionEnd,'end');lines();}
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();if(els.runBtn)els.runBtn.click();}
  });
  lines();setTimeout(function(){edit.focus();},30);
}
function printOut(html){els.out.innerHTML=html;els.out.scrollTop=els.out.scrollHeight;}
function showMenu(){
  stopClock();state.phase='menu';state.over=false;
  var cards=CH.map(function(c,i){return '<button class="cp-btn cp-card" data-ch="'+i+'"><b>'+(i+1)+'. '+esc(c.title)+'</b><br><span class="cp-dim">'+c.lang+' · Level '+c.lv+' · 5:00</span></button>';}).join('');
  els.main.innerHTML='<div class="cp-menu"><h2>Edit the code. Beat the clock.</h2>'+
  '<p>No multiple choice — you get broken code, a lesson, and <b>5 minutes</b> to fix it in the editor and pass the tests.<br>Run your code as many times as you want. Finish all '+CH.length+' to earn 100 Coins.</p>'+
  '<button class="cp-btn cp-run cp-big" data-r="startAll">▶ Start challenges</button>'+
  '<button class="cp-btn cp-big" data-r="freeBtn">✎ Make my own code</button>'+
  '<div class="cp-grid">'+cards+'</div></div>';
  root.querySelector('[data-r="startAll"]').onclick=function(){state.score=0;state.streak=0;state.lives=3;state.correct=0;startChallenge(0);};
  root.querySelector('[data-r="freeBtn"]').onclick=showFree;
  root.querySelectorAll('[data-ch]').forEach(function(b){b.onclick=function(){state.score=0;state.streak=0;state.lives=3;state.correct=0;startChallenge(+b.getAttribute('data-ch'));};});
  setStats();hud('Code Practice: edit code, 5 minutes per challenge, or make your own code.');
}
function startChallenge(i){
  state.idx=i;state.phase='edit';state.timeLeft=TIME_LIMIT;state.hintsUsed=0;
  var ch=CH[i];
  els.main.innerHTML='<div class="cp-side"><h3>'+(i+1)+' / '+CH.length+' · '+esc(ch.lang)+' · Level '+ch.lv+'</h3>'+
  '<h3 style="color:#facc15">'+esc(ch.title)+'</h3><p>'+esc(ch.lesson)+'</p>'+
  '<p class="cp-goal">🎯 '+esc(ch.goal)+'</p>'+
  '<p class="cp-dim">Edit the code, press <b>Run</b> (Ctrl+Enter) to see output, then <b>Check tests</b>. '+(ch.run?'Your JavaScript really runs.':'C/C++ is checked by code tests.')+'</p>'+
  '<p><button class="cp-btn cp-run" data-r="runBtn">▶ Run</button> <button class="cp-btn cp-check" data-r="checkBtn">✓ Check tests</button></p>'+
  '<p><button class="cp-btn" data-r="hintBtn">💡 Hint (-40)</button> <button class="cp-btn" data-r="resetBtn">↺ Reset code</button></p>'+
  '<p data-r="hintBox"></p></div>'+editorHTML();
  wireEditor(ch.code);
  els.runBtn=root.querySelector('[data-r="runBtn"]');
  printOut('<span class="cp-dim">Output shows here. Clock running — 5:00. You got this.</span>');
  root.querySelector('[data-r="hintBtn"]').onclick=function(){
    if(state.hintsUsed===0)state.score=Math.max(0,state.score-40);
    state.hintsUsed++;root.querySelector('[data-r="hintBox"]').textContent='💡 '+ch.hint;setStats();};
  root.querySelector('[data-r="resetBtn"]').onclick=function(){els.edit.value=ch.code;els.edit.dispatchEvent(new Event('input'));};
  els.runBtn.onclick=function(){
    if(ch.run)runJS(els.edit.value,function(lines){printOut(lines.length?esc(lines.join('\n')):'<span class="cp-dim">(no output — add console.log)</span>');});
    else checkChallenge(ch,els.edit.value,function(r){showTests(r,false);});};
  root.querySelector('[data-r="checkBtn"]').onclick=function(){
    checkChallenge(ch,els.edit.value,function(r){showTests(r,true);if(r.pass)passChallenge(ch);});};
  startClock();setStats();
  hud('Challenge '+(i+1)+': '+ch.title+' — 5:00 on the clock. Edit the code!');
}
function showTests(r,isCheck){
  var html=r.lines.length?esc(r.lines.join('\n'))+'\n':'';
  html+=r.tests.map(function(t){return '<span class="'+(t.pass?'cp-pass':'cp-fail')+'">'+(t.pass?'✓ PASS':'✗ FAIL')+'</span> '+esc(t.name)+' <span class="cp-dim">('+esc(t.detail)+')</span>';}).join('\n');
  if(isCheck&&!r.pass)html+='\n<span class="cp-dim">Not yet — keep editing, clock still running.</span>';
  printOut(html);
}
function passChallenge(ch){
  stopClock();state.phase='done';state.correct++;state.streak++;
  var gained=100+Math.round(state.timeLeft/3)+state.streak*10;state.score+=gained;
  printOut(els.out.innerHTML+'\n<span class="cp-pass">🎉 All tests pass! +'+gained+' points ('+fmtTime(state.timeLeft)+' left)</span>\n'+esc(ch.why));
  hud('Passed! +'+gained+' points.');
  var side=els.main.querySelector('.cp-side');
  var next=el('button','cp-btn cp-run',state.idx+1<CH.length?'Next challenge ▶':'Finish 🏁');
  next.style.marginTop='10px';
  next.onclick=function(){if(state.idx+1<CH.length)startChallenge(state.idx+1);else finishAll();};
  side.appendChild(next);setStats();
}
function timeUp(){
  stopClock();state.phase='done';state.lives--;state.streak=0;
  var ch=CH[state.idx];
  printOut('<span class="cp-fail">⏰ Time up! 5 minutes gone.</span>\n'+esc(ch.why)+'\n<span class="cp-dim">Hint was: '+esc(ch.hint)+'</span>');
  hud('Time up. Lives left: '+state.lives);
  var side=els.main.querySelector('.cp-side');
  if(state.lives>0){
    var retry=el('button','cp-btn cp-run','↺ Retry (fresh 5:00)');retry.style.marginTop='10px';
    retry.onclick=function(){startChallenge(state.idx);};side.appendChild(retry);
    var skip=el('button','cp-btn','Skip ▶');skip.style.marginLeft='6px';
    skip.onclick=function(){if(state.idx+1<CH.length)startChallenge(state.idx+1);else finishAll();};side.appendChild(skip);
  }else{
    var over=el('button','cp-btn cp-run','Game over — back to menu');over.style.marginTop='10px';
    over.onclick=showMenu;side.appendChild(over);state.over=true;
    try{if(api.lose)api.lose('Out of lives in Code Practice. Score '+state.score+'.');}catch(e){}
  }
  setStats();
}
function finishAll(){
  state.phase='menu';state.over=true;state.won=state.correct>=CH.length;
  if(state.score>state.best){state.best=state.score;try{localStorage.setItem('codePracticeBest2',state.best);}catch(e){}}
  els.main.innerHTML='<div class="cp-menu"><h2>'+(state.won?'🏆 You fixed them all!':'Done!')+'</h2>'+
  '<p>Passed '+state.correct+' / '+CH.length+' · Score '+state.score+' · Best '+state.best+'</p>'+
  '<button class="cp-btn cp-run cp-big" data-r="again">Play again</button>'+
  '<button class="cp-btn cp-big" data-r="free2">✎ Make my own code</button></div>';
  root.querySelector('[data-r="again"]').onclick=showMenu;
  root.querySelector('[data-r="free2"]').onclick=showFree;
  setStats();
  if(state.won){try{if(api.win)api.win(100,'Code Practice complete: all '+CH.length+' challenges fixed by editing real code! +100 Coins');}catch(e){}}
  hud('Code Practice finished. Score '+state.score+'.');
}
function showFree(){
  stopClock();state.phase='free';
  var saved='';try{saved=localStorage.getItem('codePracticeFree')||'';}catch(e){}
  els.main.innerHTML='<div class="cp-side"><h3>✎ Make your own code</h3>'+
  '<p>Write anything. JavaScript really runs — press <b>Run</b> (Ctrl+Enter). C/C++ templates: write, save, copy into Lumicode to compile.</p>'+
  '<p><button class="cp-btn" data-lang="JavaScript">JavaScript</button> <button class="cp-btn" data-lang="C">C</button> <button class="cp-btn" data-lang="C++">C++</button></p>'+
  '<p><button class="cp-btn cp-run" data-r="runBtn">▶ Run my code</button> <button class="cp-btn" data-r="saveBtn">💾 Save</button> <button class="cp-btn" data-r="clearBtn">Clear</button></p>'+
  '<p class="cp-dim" data-r="freeNote"></p></div>'+editorHTML();
  wireEditor(saved||TEMPLATES[state.freeLang]);
  els.runBtn=root.querySelector('[data-r="runBtn"]');
  printOut('<span class="cp-dim">Your output shows here.</span>');
  root.querySelectorAll('[data-lang]').forEach(function(b){b.onclick=function(){
    state.freeLang=b.getAttribute('data-lang');els.edit.value=TEMPLATES[state.freeLang];
    els.edit.dispatchEvent(new Event('input'));
    root.querySelector('[data-r="freeNote"]').textContent=state.freeLang+' template loaded.';};});
  els.runBtn.onclick=function(){
    if(state.freeLang==='JavaScript'||/console\.log/.test(els.edit.value))
      runJS(els.edit.value,function(lines){printOut(lines.length?esc(lines.join('\n')):'<span class="cp-dim">(no output — add console.log("hi"))</span>');});
    else printOut('<span class="cp-dim">'+esc(state.freeLang)+' cannot compile in the browser. Save with 💾, copy into Lumicode to build it.</span>');};
  root.querySelector('[data-r="saveBtn"]').onclick=function(){
    try{localStorage.setItem('codePracticeFree',els.edit.value);}catch(e){}
    root.querySelector('[data-r="freeNote"]').textContent='Saved on this device ✓';};
  root.querySelector('[data-r="clearBtn"]').onclick=function(){printOut('');};
  setStats();hud('Free editor: write your own code and run it.');
}
function startClock(){stopClock();lastTick=Date.now();
  timerInt=setInterval(function(){var now=Date.now();state.timeLeft-=(now-lastTick)/1000;lastTick=now;
    if(state.timeLeft<=0){state.timeLeft=0;setStats();timeUp();return;}setStats();},200);}
function stopClock(){if(timerInt)clearInterval(timerInt);timerInt=null;}
buildUI();
var ctx=cv.getContext&&cv.getContext('2d');
return{step:function(){},
  draw:function(){if(ctx){ctx.fillStyle='#0b1026';ctx.fillRect(0,0,960,600);}},
  state:function(){return{over:state.over,won:state.won,score:state.score,phase:state.phase,idx:state.idx,timeLeft:state.timeLeft,correct:state.correct,challenges:CH.length};},
  codePractice:{challenges:CH,startChallenge:startChallenge,showFree:showFree,showMenu:showMenu,
    check:function(done){checkChallenge(CH[state.idx],els.edit?els.edit.value:'',done);},
    setCode:function(c){if(els.edit){els.edit.value=c;els.edit.dispatchEvent(new Event('input'));}},
    getCode:function(){return els.edit?els.edit.value:'';},
    get:function(){return state;},
    destroy:function(){stopClock();if(root)root.remove();}}};
}};
