/* Lumiblox app pack code-practice v1.0.0 - original code/art (c) Jeffery.
   Code Practice: learn complicated code under pressure. Timed debugging
   challenges in real JavaScript / C / C++ snippets: read the lesson,
   find the bug before the clock runs out, pick the fix. Levels,
   hints, score, streaks and lives. Download-to-use launcher app;
   also shipped as a standalone HTML file with the same engine. */
window.__LB_PACK__={id:'code-practice',version:'1.0.0',start:function(api){
'use strict';
api=api||{};
var cv=api.canvas||{width:960,height:600,getContext:function(){return null}};
var ctx=cv.getContext&&cv.getContext('2d');
var W=960,H=600,keys=api.keys||{},mouse=api.mouse||{x:480,y:300,down:false};
function hud(m){try{if(api.hud)api.hud(m)}catch(e){}}
function clamp(v,a,b){return v<a?a:v>b?b:v}

/* Each challenge: lang, level, title, lesson (taught first), code,
   question, 4 fixes (ans = index of the correct one), hint, why. */
var CH=[
{lang:'JavaScript',lv:1,title:'The Loop That Lies',lesson:'var is function-scoped: every closure shares ONE variable. let makes a fresh binding per loop turn.',
code:['for (var i = 0; i < 3; i++) {','  setTimeout(() => console.log(i), 100);','}','// prints: 3  3  3   (wanted 0 1 2)'],
q:'What fix prints 0 1 2?',choices:['Change var to let','Wrap in try/catch','Use i++ twice','Add await before setTimeout'],ans:0,
hint:'Which keyword creates a new variable each iteration?',why:'let is block-scoped, so each timeout captures its own i: 0, 1, 2.'},
{lang:'C',lv:1,title:'Integer Division Trap',lesson:'In C, int / int is integer math: the fraction is thrown away before it ever reaches a float.',
code:['int hits = 7, shots = 10;','float acc = hits / shots;','printf("%.2f", acc); // prints 0.00'],
q:'What fix prints 0.70?',choices:['printf("%d", acc)','float acc = (float)hits / shots;','Make shots a char','acc = hits % shots;'],ans:1,
hint:'One side of the division must be floating point first.',why:'Casting hits to float makes it float division: 7.0f / 10 = 0.70.'},
{lang:'C++',lv:1,title:'Dangling Reference',lesson:'A reference to a local variable dangles when the function returns — the object is gone.',
code:['int& make() {','  int x = 42;','  return x; // warning!','}','int& r = make(); // boom?'],
q:'What is the correct fix?',choices:['Return int by value','Add static to x and keep int&','Cast r to int*','Call make() twice'],ans:0,
hint:'Returning a copy is safe; returning a reference to a local never is.',why:'Return by value copies 42 out before x dies. static would "work" but shares one x forever.'},
{lang:'JavaScript',lv:2,title:'Async Without Await',lesson:'An async function returns a Promise immediately. Without await, you hold the Promise, not the value.',
code:['async function getScore() { return 99; }','const s = getScore();','console.log(s + 1); // [object Promise]1'],
q:'What fix logs 100?',choices:['const s = getScore().value;','const s = await getScore(); (in async fn)','Make getScore a class','s = parseInt(s)'],ans:1,
hint:'You must wait for the Promise to resolve.',why:'await pauses until the Promise resolves to 99, so 99 + 1 = 100.'},
{lang:'C',lv:2,title:'Buffer Overflow',lesson:'strcpy copies until the null byte, ignoring your buffer size. Overflow corrupts memory — a classic crash/security bug.',
code:['char name[8];','strcpy(name, "AlexanderTheGreat");','printf("%s", name); // crash / garbage'],
q:'What is the safe fix?',choices:['Use gets(name) instead','char name[8] is fine, add printf first','snprintf(name, sizeof name, "%s", src)','strcat(name, src) twice'],ans:2,
hint:'Pick the copy that knows the destination size.',why:'snprintf never writes past sizeof name and always null-terminates.'},
{lang:'C++',lv:2,title:'Iterator Invalidation',lesson:'Erasing from a vector shifts elements and invalidates iterators — including the one you are holding.',
code:['for (auto it = v.begin(); it != v.end(); ++it)','  if (*it < 0) v.erase(it); // UB!'],
q:'What fix is correct?',choices:['it = v.erase(it); and only ++it otherwise','v.clear() inside the loop','Use it-- after erase and continue','Sort v first'],ans:0,
hint:'erase returns an iterator to the element after the erased one.',why:'it = v.erase(it) keeps you on a valid iterator; increment only when you did not erase.'},
{lang:'JavaScript',lv:3,title:'Lost this',lesson:'A method pulled off its object loses this. Arrow functions keep the this from where they were written.',
code:['const bot = { name:"BOT-7",','  greet() { return "I am " + this.name; } };','const g = bot.greet;','g(); // TypeError / "I am undefined"'],
q:'What fix works?',choices:['const g = bot.greet.bind(bot);','g.call() with no argument','Rename name to Name','Add "use strict"'],ans:0,
hint:'You can permanently attach an object to a function.',why:'bind(bot) locks this to bot, so g() returns "I am BOT-7".'},
{lang:'C',lv:3,title:'Use After Free',lesson:'free() returns memory to the allocator. Reading it afterwards is undefined behavior — it may hold anything.',
code:['int* p = malloc(sizeof(int));','*p = 5; free(p);','printf("%d", *p); // UB!'],
q:'What is the correct fix?',choices:['free(p) again to be safe','Read *p before free(p), then p = NULL;','Cast p to void*','malloc a bigger block'],ans:1,
hint:'Use it first, free it last, then null the pointer.',why:'Reading before free is legal; p = NULL makes later accidental use crash loudly instead of silently.'},
{lang:'C++',lv:3,title:'Missing Virtual Destructor',lesson:'Deleting a derived object through a base pointer needs a virtual destructor, or the derived cleanup never runs.',
code:['struct Base { ~Base() {} };','struct File : Base { ~File(){ close(); } };','Base* b = new File;','delete b; // close() never called!'],
q:'What fix runs close()?',choices:['Make ~Base() virtual','Call delete twice','Make File final','Use malloc instead of new'],ans:0,
hint:'The delete must dispatch to the real object type.',why:'A virtual destructor makes delete b call ~File() first, then ~Base().'},
{lang:'JavaScript',lv:4,title:'Sort Mutates',lesson:'Array.sort() sorts IN PLACE and returns the same array. The original order is destroyed.',
code:['const scores = [30, 10, 20];','const ranked = scores.sort((a,b)=>a-b);','console.log(scores); // [10,20,30] — changed!'],
q:'What fix keeps scores untouched?',choices:['const ranked = [...scores].sort((a,b)=>a-b);','scores.sort().reverse()','Object.freeze(scores) then sort','ranked = scores.slice().push()'],ans:0,
hint:'Copy first, then sort the copy.',why:'[...scores] makes a shallow copy; sorting it leaves the original order intact.'},
{lang:'C',lv:4,title:'Off By One',lesson:'An array of size N has indexes 0..N-1. Writing a[N] stomps whatever lives after it.',
code:['int a[5] = {1,2,3,4,5};','for (int i = 0; i <= 5; i++)','  a[i] *= 2; // a[5] does not exist!'],
q:'What fix is correct?',choices:['i < 5','i <= 4.5','Start i at 1 and keep i <= 5','Make a a float array'],ans:0,
hint:'Count the valid indexes: 0,1,2,3,4.',why:'i < 5 stops at index 4, the last real element.'},
{lang:'C++',lv:4,title:'Moved-From String',lesson:'std::move hands over the contents. The moved-from object is valid but unspecified — usually empty.',
code:['std::string s = "hello";','std::string t = std::move(s);','std::cout << s.size(); // probably 0!'],
q:'What fix keeps both strings?',choices:['std::string t = s; // copy, no move','std::move(s) twice','s = std::move(t) after printing t','Mark s const and still move it'],ans:0,
hint:'If you still need the original, do not move from it.',why:'A plain copy duplicates the text; move is only for when you are done with the source.'},
{lang:'JavaScript',lv:5,title:'Promise Swallows Errors',lesson:'A rejected Promise with no .catch is an unhandled rejection — the error vanishes (or crashes Node).',
code:['fetch(url)','  .then(r => r.json())','  .then(show);','// network fails: nothing happens?!'],
q:'What fix handles the failure?',choices:['Add .catch(err => showError(err))','Wrap fetch in a for loop','Add .then() twice more','Use == instead of ==='],ans:0,
hint:'Every chain needs an error path.',why:'.catch receives any rejection from fetch or the .then steps, so the user sees an error.'},
{lang:'C',lv:5,title:'Signed Overflow',lesson:'Signed integer overflow is undefined behavior in C — the compiler may assume it never happens.',
code:['int big = 2000000000;','big = big + big; // UB! may print negative','if (big > 0) puts("positive");'],
q:'What is a safe fix?',choices:['Use long long (64-bit) for the math','Add volatile to big','Compare big < 0 instead','Compile with -O0 forever'],ans:0,
hint:'4 billion does not fit in a 32-bit signed int.',why:'long long holds up to ~9.2e18, so 4,000,000,000 is safe. Unsigned would wrap predictably instead.'},
{lang:'C++',lv:5,title:'RAII Saves You',lesson:'RAII: tie cleanup to an object lifetime. The destructor runs on EVERY exit path, even exceptions.',
code:['void f() {','  FILE* fp = fopen("save.txt","r");','  if (bad()) throw Error(); // leak!','  fclose(fp);','}'],
q:'What fix never leaks?',choices:['std::unique_ptr<FILE, decltype(&fclose)> fp(fopen(...), &fclose);','Call fclose before fopen','Wrap in goto cleanup only','Make fp static'],ans:0,
hint:'Let a destructor do the closing for you.',why:'unique_ptr with a fclose deleter closes the file when fp goes out of scope — throw or not.'},
{lang:'JavaScript',lv:6,title:'Equality Coercion',lesson:'== coerces types before comparing, with wild results. === compares type AND value.',
code:['console.log(0 == "");        // true?!','console.log(null == undefined); // true','console.log([] == false);    // true'],
q:'What fix makes comparisons predictable?',choices:['Use === everywhere','Use = instead','Wrap everything in String()','Compare with > and <'],ans:0,
hint:'Three equals, no type juggling.',why:'=== never coerces: 0 === "" is false, exactly as it looks.'},
{lang:'C',lv:6,title:'Format String Bug',lesson:'printf treats its first argument as a format string. User text there means %x/%n read/write your stack.',
code:['char* user = readInput(); // "%x %x %n"','printf(user); // info leak / crash!'],
q:'What fix is safe?',choices:['printf("%s", user);','printf(user, user);','puts(user) is also unsafe','Add fflush(stdout) first'],ans:0,
hint:'User text must be data, never the format.',why:'printf("%s", user) prints the text literally; % signs in it do nothing.'},
{lang:'C++',lv:6,title:'Const Correctness',lesson:'A const object can only call const member functions — the compiler enforces your promise not to mutate.',
code:['struct Bot { int hp; int getHp() { return hp; } };','const Bot b{100};','b.getHp(); // error: discards const!'],
q:'What fix compiles?',choices:['int getHp() const { return hp; }','Remove const from b','Make hp static','Cast b to Bot&'],ans:0,
hint:'Promise the function does not change the object.',why:'Marking getHp() const lets const objects call it; the compiler verifies it does not mutate.'}
];
var LEVELS=6,PER=3;
var state={phase:'title',idx:0,score:0,streak:0,bestStreak:0,lives:3,time:0,limit:0,
  hintUsed:false,feedback:'',picked:-1,correct:0,answered:0,over:false,won:false,msg:'',
  order:[],t:0,best:0,shake:0,flash:0};
try{state.best=parseInt(localStorage.getItem('codePracticeBest')||'0',10)||0}catch(e){}
function cur(){return CH[state.idx]}
function timeFor(c){return Math.max(18,42-(c.lv-1)*4)}
function shuffleOrder(c){
  var o=[0,1,2,3];
  for(var i=3;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=o[i];o[i]=o[j];o[j]=t}
  state.order=o;
}
function startChallenge(){
  var c=cur();shuffleOrder(c);
  state.phase='lesson';state.time=timeFor(c);state.limit=state.time;
  state.hintUsed=false;state.picked=-1;state.feedback='';
  hud('Level '+c.lv+' · '+c.lang+' · '+c.title+' — read the lesson, then press Enter / click Start.');
}
function begin(){
  state.idx=0;state.score=0;state.streak=0;state.bestStreak=0;state.lives=3;
  state.correct=0;state.answered=0;state.over=false;state.won=false;state.msg='';
  startChallenge();
}
function finish(won){
  state.phase='done';state.over=true;state.won=won;
  if(state.score>state.best){state.best=state.score;
    try{localStorage.setItem('codePracticeBest',String(state.best))}catch(e){}}
  state.msg=won?('You fixed all '+CH.length+' bugs under pressure! Score '+state.score)
               :('Out of lives at challenge '+(state.idx+1)+'. Score '+state.score);
  hud(state.msg);
  try{if(won&&api.win)api.win(100,state.msg);else if(!won&&api.lose)api.lose(state.msg)}catch(e){}
}
function answer(slot){
  if(state.phase!=='play')return;
  var c=cur(),choice=state.order[slot];
  state.picked=slot;state.answered++;
  if(choice===c.ans){
    state.correct++;state.streak++;state.bestStreak=Math.max(state.bestStreak,state.streak);
    var pts=100+Math.round(state.time*5)+state.streak*25-(state.hintUsed?40:0);
    state.score+=Math.max(25,pts);state.flash=0.35;
    state.feedback='FIXED! +'+Math.max(25,pts)+'  '+c.why;
  }else{
    state.streak=0;state.lives--;state.shake=0.4;
    state.feedback='WRONG FIX. '+c.why;
  }
  state.phase='feedback';
  hud(state.feedback+' Press Enter for next.');
}
function timeout(){
  var c=cur();state.answered++;state.streak=0;state.lives--;state.shake=0.4;state.picked=-1;
  state.feedback='TIME UP! '+c.why;state.phase='feedback';
  hud(state.feedback+' Press Enter for next.');
}
function next(){
  if(state.lives<=0){finish(false);return}
  state.idx++;
  if(state.idx>=CH.length){finish(true);return}
  startChallenge();
}
var prevMouse=false,prevKeys={};
function pressed(k){var v=!!keys[k],was=!!prevKeys[k];prevKeys[k]=v;return v&&!was}
function clickRect(x,y,w,h){
  return mouse.down&&!prevMouse&&mouse.x>=x&&mouse.x<=x+w&&mouse.y>=y&&mouse.y<=y+h;
}
function step(dt){
  state.t+=dt;
  if(state.shake>0)state.shake-=dt;
  if(state.flash>0)state.flash-=dt;
  var enter=pressed('enter')||pressed(' ');
  if(state.phase==='title'){
    if(enter||clickRect(360,430,240,56))begin();
  }else if(state.phase==='lesson'){
    if(enter||clickRect(360,500,240,52)){state.phase='play';hud('Clock running! Click a fix or press 1-4. H = hint (-40).')}
  }else if(state.phase==='play'){
    state.time-=dt;
    if(state.time<=0){state.time=0;timeout()}
    else{
      for(var i=0;i<4;i++){
        if(pressed(String(i+1))||clickRect(70,340+i*38,820,32)){answer(i);break}
      }
      if(state.phase==='play'&&pressed('h')&&!state.hintUsed){
        state.hintUsed=true;state.score=Math.max(0,state.score-40);
        hud('Hint (-40): '+cur().hint);
      }
    }
  }else if(state.phase==='feedback'){
    if(enter||clickRect(680,498,210,52))next();
  }else if(state.phase==='done'){
    if(enter||clickRect(360,440,240,56))begin();
  }
  prevMouse=!!mouse.down;
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function wrap(text,x,y,maxW,lh){
  var words=String(text).split(' '),line='',yy=y;
  for(var i=0;i<words.length;i++){
    var test=line?line+' '+words[i]:words[i];
    if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,yy);line=words[i];yy+=lh}
    else line=test;
  }
  if(line)ctx.fillText(line,x,yy);
  return yy+lh;
}
function button(x,y,w,h,label,hot){
  ctx.fillStyle=hot?'#16a34a':'#1d4ed8';rr(x,y,w,h,12);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='bold 22px Arial';ctx.textAlign='center';
  ctx.fillText(label,x+w/2,y+h/2+8);ctx.textAlign='left';
}
function draw(){
  if(!ctx)return;
  var sx=state.shake>0?(Math.random()-0.5)*10:0;
  ctx.save();ctx.translate(sx,0);
  var g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0b1026');g.addColorStop(1,'#171233');
  ctx.fillStyle=g;ctx.fillRect(-12,0,W+24,H);
  if(state.flash>0){ctx.fillStyle='rgba(34,197,94,'+(state.flash*0.35)+')';ctx.fillRect(-12,0,W+24,H)}
  ctx.fillStyle='#facc15';ctx.font='900 34px Arial';
  ctx.fillText('CODE PRACTICE',36,48);
  ctx.fillStyle='#cbd5e1';ctx.font='bold 17px Arial';
  ctx.fillText('Score '+state.score+'   Streak x'+state.streak+'   Lives '+'♥'.repeat(Math.max(0,state.lives))+'   Best '+state.best,560,44);
  if(state.phase==='title'){
    ctx.fillStyle='#e2e8f0';ctx.font='bold 26px Arial';
    ctx.fillText('Learn complicated code. Fix it under pressure.',150,150);
    ctx.font='19px Arial';ctx.fillStyle='#a5b4fc';
    wrap('18 real debugging challenges in JavaScript, C and C++ across 6 levels. Each one teaches the idea first, then the clock starts: pick the correct fix before time runs out. Fast answers and streaks score more. Hints cost 40. Three wrong fixes and the run ends.',150,200,660,28);
    ctx.fillStyle='#facc15';ctx.font='bold 19px Arial';
    ctx.fillText('Click a fix or press 1-4 · H = hint · Enter = next',250,390);
    button(360,430,240,56,'▶  START',true);
  }else if(state.phase==='done'){
    ctx.fillStyle=state.won?'#4ade80':'#f87171';ctx.font='900 40px Arial';ctx.textAlign='center';
    ctx.fillText(state.won?'ALL BUGS FIXED!':'RUN OVER',W/2,170);ctx.textAlign='left';
    ctx.fillStyle='#e2e8f0';ctx.font='bold 24px Arial';
    wrap(state.msg,220,230,520,34);
    ctx.font='20px Arial';ctx.fillStyle='#a5b4fc';
    ctx.fillText('Correct '+state.correct+' / '+state.answered+'    Best streak x'+state.bestStreak,300,340);
    ctx.fillText(state.won?'Reward: +100 Coins when signed in.':'Tip: read the lesson — it names the exact trap.',300,378);
    button(360,440,240,56,'↻  PLAY AGAIN',true);
  }else{
    var c=cur();
    ctx.fillStyle='#38bdf8';ctx.font='bold 18px Arial';
    ctx.fillText('LEVEL '+c.lv+' / '+LEVELS+'   ·   '+c.lang+'   ·   Challenge '+(state.idx+1)+' / '+CH.length,36,86);
    ctx.fillStyle='#fff';ctx.font='900 28px Arial';ctx.fillText(c.title,36,122);
    /* pressure bar */
    var frac=state.limit?clamp(state.time/state.limit,0,1):0;
    ctx.fillStyle='#1e293b';rr(36,136,888,18,9);ctx.fill();
    ctx.fillStyle=frac>0.45?'#22c55e':frac>0.22?'#facc15':'#ef4444';
    if(frac>0){rr(36,136,888*frac,18,9);ctx.fill()}
    ctx.fillStyle='#fff';ctx.font='bold 15px Arial';
    ctx.fillText(state.phase==='lesson'?'LESSON — clock starts when you are ready':Math.ceil(state.time)+'s',42,150);
    if(state.phase==='lesson'){
      ctx.fillStyle='#fef9c3';ctx.font='bold 21px Arial';
      wrap('💡 '+c.lesson,60,205,840,30);
      ctx.fillStyle='#0f172a';rr(60,300,840,150,12);ctx.fill();
      ctx.strokeStyle='#334155';ctx.stroke();
      ctx.font='18px Consolas,monospace';
      c.code.forEach(function(line,i){
        ctx.fillStyle=line.indexOf('//')>=0?'#94a3b8':'#e2e8f0';
        ctx.fillText(line,84,338+i*30);
      });
      button(360,500,240,52,'⏱  START CLOCK',true);
    }else{
      ctx.fillStyle='#0f172a';rr(60,162,840,132,12);ctx.fill();
      ctx.strokeStyle='#334155';ctx.stroke();
      ctx.font='18px Consolas,monospace';
      c.code.forEach(function(line,i){
        ctx.fillStyle=line.indexOf('//')>=0?'#94a3b8':'#e2e8f0';
        ctx.fillText(line,84,196+i*28);
      });
      ctx.fillStyle='#facc15';ctx.font='bold 21px Arial';
      ctx.fillText(c.q,60,310);
      if(state.hintUsed&&state.phase==='play'){
        ctx.fillStyle='#a5b4fc';ctx.font='16px Arial';
        ctx.fillText('Hint: '+c.hint,60,332);
      }
      for(var i=0;i<4;i++){
        var y=340+i*38,choice=state.order[i];
        var fill='#1e293b';
        if(state.phase==='feedback'){
          if(choice===c.ans)fill='#14532d';
          else if(i===state.picked)fill='#7f1d1d';
        }else if(mouse.x>=70&&mouse.x<=890&&mouse.y>=y&&mouse.y<=y+32)fill='#334155';
        ctx.fillStyle=fill;rr(70,y,820,32,10);ctx.fill();
        ctx.strokeStyle='#475569';ctx.stroke();
        ctx.fillStyle='#fff';ctx.font='bold 17px Arial';
        ctx.fillText((i+1)+'.  '+c.choices[choice],92,y+22);
      }
      if(state.phase==='feedback'){
        ctx.fillStyle='#fef9c3';ctx.font='bold 16px Arial';
        wrap(state.feedback,60,508,600,20);
        button(680,498,210,52,state.lives<=0?'FINISH':'NEXT ▶',true);
      }
    }
  }
  ctx.restore();
}
hud('Code Practice: timed JavaScript / C / C++ debugging. Press Enter or click Start.');
return{step:step,draw:draw,state:function(){
  return{over:state.over,won:state.won,score:state.score,phase:state.phase,
    idx:state.idx,lives:state.lives,streak:state.streak,correct:state.correct,
    challenges:CH.length,msg:state.msg};
},codePractice:{challenges:CH,begin:begin,answer:answer,next:next,
  setPhase:function(p){state.phase=p},get:function(){return state}}};
}};
