/* Lantern River: screens, playing a river, saving as you go, results and sync. */
const DR=DRAW.make($('board'));
let view='home',G=null,TS=1;
const STYLES=[['night','Night'],['dusk','Dusk'],['jade','Jade'],['dawn','Daybreak'],['bold','High contrast']];
const SIZES=[['small','Small'],['medium','Medium'],['large','Large'],['mixed','Mixed']];
const MODE_NAME={village:'Village',daily:'Daily River',drift:'Drift'};

/* ---------- look ---------- */
function applyStyle(){
  document.body.className='st-'+OPT.style;
  DR.setStyle(OPT.style);DR.setSymbols(OPT.symbols);
  // a chosen background (the same set as Solitaire's tables) sits behind the screens; the river keeps its own look
  const edge=BACKDROP.set(OPT.bg,OPT.bgmove,OPT.style!=='dawn'),c=edge||(OPT.style==='dawn'?'#e9dcc0':OPT.style==='bold'?'#000000':'#0f1834');
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=c;BACKDROP.bars(c);
  drawIcons();if(G)hud();
}
function show(v){
  view=v;for(const id of['home','map','game','stats'])$(id).hidden=id!==v;
  if(v==='home')drawHome();if(v==='map')drawMap();if(v==='stats')renderStats();
}

/* ---------- results ---------- */
const RES=new Map();
const clean=r=>{
  if(!r||typeof r!=='object')return null;
  const mode=['village','daily','drift'].includes(r.mode)?r.mode:null;if(!mode)return null;
  const n=(v,lo,hi)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):lo};
  const river=String(r.river==null?'':r.river).slice(0,12);
  if(mode==='village'&&!(+river>=1&&+river<=60))return null;
  return{id:String(r.id||gid()).slice(0,60),at:n(r.at,0,9e15),mode,river,size:String(r.size||'').replace(/[^0-9x]/g,'').slice(0,5),
    lanterns:n(r.lanterns,1,4),turns:n(r.turns,0,99999),par:n(r.par,0,9999),hints:n(r.hints,0,9999),secs:n(r.secs,0,9e6),
    day:/^\d{4}-\d\d-\d\d$/.test(r.day)?r.day:'',synced:!!r.synced};
};
for(const r of store.get('lr-results-v1',[])){const c=clean(r);if(c)RES.set(c.id,c)}
const saveRes=()=>store.set('lr-results-v1',[...RES.values()]);
const results=()=>[...RES.values()].sort((a,b)=>b.at-a.at);
const perfect=r=>r.hints===0&&r.turns<=r.par;
function villageDone(){const s=new Set();for(const r of RES.values())if(r.mode==='village')s.add(+r.river);return s}
const isOpen=(n,done)=>n===1||done.has(n)||done.has(n-1);
function nextRiver(done){for(let n=1;n<=60;n++)if(!done.has(n)&&isOpen(n,done))return n;return 0}
function dailyDays(){return new Set([...RES.values()].filter(r=>r.mode==='daily').map(r=>r.river))}
function streaks(){
  const days=dailyDays();let cur=0,d=today();if(!days.has(d))d=shiftDay(d,-1);while(days.has(d)){cur++;d=shiftDay(d,-1)}
  let best=0;const all=[...days].sort();let run=0,prev=null;for(const x of all){run=prev&&shiftDay(prev,1)===x?run+1:1;best=Math.max(best,run);prev=x}
  return{cur,best};
}

/* ---------- saved rivers in progress ---------- */
const SAVE=Object.assign({v:{},daily:null,drift:null,last:null},store.get('lr-save-v1',{}));
const saveSAVE=()=>store.set('lr-save-v1',SAVE);
function persist(){
  if(!G||G.lesson||G.over)return;
  const st={rots:G.P.t.map(t=>t.r),turns:G.turns,hints:G.hints,secs:Math.round(G.secs),undo:G.undo.slice(-300)};
  if(G.mode==='village')SAVE.v[G.key]=st;else{st.def=G.def;st.key=G.key;st.size=G.size;SAVE[G.mode]=st}
  SAVE.last={mode:G.mode,key:G.key};saveSAVE();
}
function continuable(){
  const l=SAVE.last;if(!l)return null;
  if(l.mode==='village'&&SAVE.v[l.key])return l;
  if(l.mode==='daily'&&SAVE.daily&&SAVE.daily.key===today())return l;
  if(l.mode==='drift'&&SAVE.drift)return l;
  return null;
}

/* ---------- home ---------- */
function drawIcons(){
  document.querySelectorAll('canvas[data-ic],canvas[data-rule]').forEach(c=>{
    const s=c.clientWidth;if(!s)return;const d=Math.min(3,devicePixelRatio||1);c.width=c.height=Math.round(s*d);
    const x=c.getContext('2d');x.scale(d,d);DR.mini(x,c.dataset.ic||c.dataset.rule,s,1);
  });
}
function drawHome(){
  const done=villageDone(),k=done.size;
  $('cVillageSub').textContent=k?`${k} of 60 rivers lit`:'60 rivers to light';
  $('cVillageBar').style.width=(k/60*100)+'%';
  const st=streaks(),lit=dailyDays().has(today());
  $('cDailySub').textContent=lit?(st.cur>1?`Lit today · ${st.cur} days in a row`:'Lit today'):st.cur?`${st.cur} ${st.cur===1?'day':'days'} in a row`:'A new river every day';
  const dn=[...RES.values()].filter(r=>r.mode==='drift').length;
  $('cDriftSub').textContent=dn?`Endless rivers · ${num(dn)} lit`:'Endless rivers';
  const c=continuable();$('cCont').hidden=!c;
  if(c)$('cContSub').textContent=c.mode==='village'?`River ${c.key} · ${VILLAGE.D[VILLAGE.districtOf(+c.key)].name}`:c.mode==='daily'?'Daily River':`Drift · ${(SIZES.find(s=>s[0]===SAVE.drift.size)||['','River'])[1]}`;
  sizeHero();
}
const hero=$('hero'),hx=hero.getContext('2d');
function sizeHero(){const d=Math.min(3,devicePixelRatio||1);hero.width=Math.round(hero.clientWidth*d);hero.height=Math.round(hero.clientHeight*d)}

/* ---------- village map ---------- */
let maps=[];
function buildMap(){
  const box=$('mapScroll');box.innerHTML='';maps=[];
  VILLAGE.D.forEach((d,i)=>{
    const w=document.createElement('div');w.className='dist';
    w.innerHTML=`<h3>${esc(d.name)}<small></small></h3><canvas></canvas>`;box.appendChild(w);
    const cv=w.querySelector('canvas'),m=VILLAGE.make(cv,i);maps.push({w,cv,m,i});
    cv.addEventListener('click',e=>{const n=m.hit(e.clientX,e.clientY);if(n)openVillage(n)});
  });
}
function drawMap(){
  if(!maps.length)buildMap();
  maps.forEach(o=>o.m.layout());
  const done=villageDone();$('mCount').textContent=`${done.size} / 60`;
  maps.forEach(o=>{let k=0;for(let n=o.i*10+1;n<=o.i*10+10;n++)if(done.has(n))k++;o.w.querySelector('small').textContent=k===10?'All lit':`${k} of 10 lit`});
  // scroll to the next river
  const nx=nextRiver(done)||60,o=maps[VILLAGE.districtOf(nx)];
  requestAnimationFrame(()=>{const box=$('mapScroll');box.scrollTop=Math.max(0,o.w.offsetTop+o.m.nodeY(nx)-box.clientHeight*.55)});
}
function mapState(){const done=villageDone();return{done,open:n=>isOpen(n,done),next:nextRiver(done),saved:new Set(Object.keys(SAVE.v).map(Number)),all:done.size>=60}}

/* ---------- playing a river ---------- */
function begin(mode,key,def,saved,extra={}){
  const P=RIVER.load(def,saved&&saved.rots);
  G=Object.assign({mode,key,def,P,turns:saved?saved.turns:0,hints:saved?saved.hints:0,secs:saved?saved.secs:0,undo:saved&&saved.undo?saved.undo.slice():[],
    over:false,spin:new Map(),glow:-1,glowT:0,lastIn:performance.now(),stuck:false,winAt:0},extra);
  G.ties=[...RIVER.groups(P).values()].filter(a=>a.length>1).map(a=>[a[0],a[1]]);
  G.lan=P.L.map((L,i)=>({i,c:L.c,state:'home',s:0,C:null,key:null,wrong:null,trKey:null,ok:false,lit:{C:null,len:0,tgt:0,keys:[]},since:0,bump:0,wait:0}));
  DR.setPuzzle(P);closeAll();show('game');DR.layout();
  evaluate(true);hud();hideTip();
  if(!G.lesson){persist();
    if(mode==='village'){const tip=COACH.tips.find(t=>t.at===key&&!PLAY.tips[t.key]);if(tip){PLAY.tips[tip.key]=1;savePLAY();showTip(tip.text,6000)}}
    if(!PLAY.seenTut&&!G.turns)showTip(COACH.lessons[0].start.replace('the glowing stone','a stone'),5000);
  }
}
const stepKey=s=>s.x+'.'+s.y+'.'+s.ex;
function evaluate(instant){
  const P=G.P;
  for(const l of G.lan){
    const tr=RIVER.trace(P,l.i),keys=tr.path.map(stepKey),key=keys.join('|')+'>'+tr.end+(tr.dock==null?'':tr.dock);
    const ok=tr.end==='dock'&&tr.dock===l.i,C=DR.course(P.L[l.i],tr,tr.end==='dock');
    // keep the light that's still on the same water; new water lights up from there
    let k=0;while(k<keys.length&&k<l.lit.keys.length&&keys[k]===l.lit.keys[k])k++;
    const same=k<C.steps.length?C.steps[k]:C.len;
    if(!instant&&C.len>l.lit.tgt+.3&&C.len>same+.3)SND.reach(tr.path.length);
    l.lit.len=instant?C.len:Math.min(l.lit.len,same);l.lit.C=C;l.lit.tgt=C.len;l.lit.keys=keys;
    l.trKey=key;l.ok=ok;
    if(l.state==='home'){
      if(ok){if(instant){l.state='docked';l.C=C;l.s=C.len;l.key=key;l.since=-9}else launch(l,C,key,true)}
      else if(!instant&&tr.end==='dock'&&key!==l.wrong)launch(l,C,key,false);
    }else if(l.state==='float'||l.state==='pause'){if(key!==l.key){l.state='back';SND.back()}}
    else if(l.state==='docked'){if(key!==l.key){l.state='back';l.s=l.C.len;SND.back()}}
  }
  if(G.lan.every(l=>l.state==='docked')&&!G.over)win(instant);
}
function launch(l,C,key,ok){l.state='float';l.C=C;l.s=0;l.key=key;l.ok=ok;SND.float()}
function win(instant){G.over=true;G.winAt=performance.now()/1000+(instant?.3:1.1);setTools()}
function tick(dt,t){
  if(!G)return;
  for(const l of G.lan){
    const lt=l.lit;if(lt.len<lt.tgt)lt.len=Math.min(lt.tgt,lt.len+dt*11);else lt.len=Math.max(lt.tgt,lt.len-dt*30);
    if(l.bump>0)l.bump=Math.max(0,l.bump-dt*1.6);
    const sp=l.C?Math.max(2.4,l.C.len/3.2):2.4;
    if(l.state==='float'){
      l.s+=sp*dt;
      if(l.s>=l.C.len){l.s=l.C.len;
        if(l.ok&&l.key===l.trKey){l.state='docked';l.since=t;SND.home(l.c);buzz(25);if(G.lan.every(q=>q.state==='docked')&&!G.over)win(false)}
        else{l.state='pause';l.wait=.7;l.bump=1;l.wrong=l.key;SND.bump();buzz(10)}}
    }else if(l.state==='pause'){l.wait-=dt;if(l.wait<=0){l.state='back';SND.back()}}
    else if(l.state==='back'){
      l.s-=sp*.85*dt;if(l.s<=0){l.s=0;l.state='home';l.key=null;evaluate(false)}
    }
  }
  for(const[i,v]of G.spin){const nv=v>0?Math.max(0,v-dt/.16):Math.min(0,v+dt/.16);if(nv===0)G.spin.delete(i);else G.spin.set(i,nv)}
  if(G.glow>=0&&!G.lesson&&t>G.glowT)G.glow=-1;
  if(!document.hidden&&performance.now()-G.lastIn<90000&&!G.over)G.secs+=dt;
  if(G.over&&G.winAt&&t>=G.winAt){G.winAt=0;finish()}
}
// tap a stone
$('board').addEventListener('pointerdown',e=>{
  SND.init();if(!G||G.over)return;
  const i=DR.hit(e.clientX,e.clientY);if(i<0)return;
  const t=G.P.t[i];G.lastIn=performance.now();
  if(t.g<0){if(t.m)SND.tap();return}
  RIVER.turn(G.P,t.g,1);for(const k of G.P.t.keys())if(G.P.t[k].g===t.g)G.spin.set(k,1);
  G.turns++;G.undo.push(t.g);SND.turn();buzz(6);disarm();
  if(G.lesson&&G.glow===i){G.glow=-1;$('hand').hidden=true}
  evaluate(false);hud();persist();
  if(!G.lesson&&!G.stuck&&!G.hints&&G.turns>Math.max(20,G.P.par*2.2)){G.stuck=true;showTip(COACH.stuck,5000)}
});
function hud(){
  if(!G)return;
  let title,sub;
  if(G.lesson){title='Lesson '+(G.lesson.k+1);sub=COACH.lessons[G.lesson.k].name}
  else if(G.mode==='village'){title='River '+G.key;sub=VILLAGE.D[VILLAGE.districtOf(G.key)].name}
  else if(G.mode==='daily'){title='Daily River';const[y,m,d]=G.key.split('-').map(Number);sub=new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
  else{title='Drift';sub=(SIZES.find(s=>s[0]===G.size)||['',''])[1]}
  $('gTitle').textContent=title;$('gSub').textContent=sub;
  $('gTurns').hidden=!OPT.count||!!G.lesson;$('gTurnN').textContent=num(G.turns);$('gPar').textContent='par '+G.P.par;
  setTools();
}
function setTools(){if(!G)return;$('gUndo').disabled=!G.undo.length||G.over;$('gHint').disabled=G.over;$('gAgain').disabled=G.over||!!G.lesson&&G.lesson.k===0}
$('gUndo').addEventListener('click',()=>{
  if(!G||G.over||!G.undo.length)return;const g=G.undo.pop();RIVER.turn(G.P,g,-1);
  for(const k of G.P.t.keys())if(G.P.t[k].g===g)G.spin.set(k,-1);
  G.turns=Math.max(0,G.turns-1);G.lastIn=performance.now();SND.undo();disarm();evaluate(false);hud();persist();
});
$('gHint').addEventListener('click',()=>{
  if(!G||G.over)return;SND.init();const h=RIVER.hint(G.P);if(!h)return;
  RIVER.turn(G.P,h.g,h.r);for(const k of G.P.t.keys())if(G.P.t[k].g===h.g)G.spin.set(k,h.r);
  G.hints++;G.glow=h.ti;G.glowT=performance.now()/1000+1.6;G.lastIn=performance.now();SND.hint();disarm();evaluate(false);hud();persist();
});
let againArm=null;
function disarm(){if(againArm){clearTimeout(againArm);againArm=null}$('gAgain').classList.remove('arm');$('gAgainT').textContent='Start over'}
$('gAgain').addEventListener('click',()=>{
  if(!G||G.over)return;
  if(!againArm){$('gAgain').classList.add('arm');$('gAgainT').textContent='Tap again';againArm=setTimeout(disarm,3500);return}
  disarm();G.P.t.forEach((t,i)=>{if(t.r!==G.P.start[i]){G.spin.set(i,((t.r-G.P.start[i]+4)%4)===1?-1:1);t.r=G.P.start[i]}});
  G.turns=0;G.undo=[];G.stuck=false;SND.undo();evaluate(false);hud();persist();
});
function leaveGame(){
  if(!G)return;persist();const m=G.mode,les=G.lesson;G=null;hideTip();$('hand').hidden=true;
  show(les?'home':m==='village'?'map':'home');
}
$('gBack').addEventListener('click',leaveGame);

/* ---------- finishing a river ---------- */
function finish(){
  if(!G)return;
  if(G.lesson){lessonDone();return}
  const P=G.P,r={id:gid(),at:Date.now(),mode:G.mode,river:String(G.mode==='drift'?G.size:G.key),size:P.w+'x'+P.h,lanterns:P.L.length,turns:G.turns,par:P.par,hints:G.hints,secs:Math.round(G.secs),day:today()};
  const before=villageDone();
  RES.set(r.id,r);saveRes();queueUp(r);
  if(G.mode==='village'){delete SAVE.v[G.key]}else SAVE[G.mode]=null;
  if(SAVE.last&&SAVE.last.mode===G.mode&&String(SAVE.last.key)===String(G.key))SAVE.last=null;saveSAVE();
  SND.lit();buzz(40);
  // the sheet
  let title='River lit';
  if(G.mode==='village'){
    title=`River ${G.key} lit`;const d=VILLAGE.districtOf(G.key),all=[...Array(10)].every((_,k)=>villageDone().has(d*10+k+1)),was=[...Array(10)].every((_,k)=>before.has(d*10+k+1));
    if(all&&!was)title=`${VILLAGE.D[d].name} is lit`;if(villageDone().size===60&&before.size<60)title='The whole village is lit';
  }else if(G.mode==='daily')title='Daily River lit';
  $('endT').textContent=title;
  const bits=[];if(OPT.count)bits.push(`<b>${num(r.turns)}</b> ${r.turns===1?'turn':'turns'} · par ${r.par}`);bits.push(dur(r.secs));
  if(r.hints)bits.push(plural(r.hints,'hint'));
  $('endLine').innerHTML=bits.join(' · ');
  $('endFlower').innerHTML=perfect(r)?'<span class="flower"><svg class="i"><use href="#i-flower"/></svg>Perfect flow</span>':'';
  if(G.mode==='village'){$('endBack').textContent='Map';$('endNext').textContent=G.key<60?'Next river':'Map'}
  else if(G.mode==='daily'){$('endBack').textContent='Home';$('endNext').textContent='Drift'}
  else{$('endBack').textContent='Home';$('endNext').textContent='Next river'}
  $('endM').hidden=false;sizeEnd();
}
const endPic=$('endPic'),ex=endPic.getContext('2d');
function sizeEnd(){const d=Math.min(3,devicePixelRatio||1);endPic.width=Math.round(endPic.clientWidth*d);endPic.height=Math.round(endPic.clientHeight*d)}
$('endBack').addEventListener('click',()=>{const m=G&&G.mode;$('endM').hidden=true;G=null;show(m==='village'?'map':'home')});
$('endNext').addEventListener('click',()=>{
  const m=G&&G.mode,k=G&&G.key,sz=G&&G.size;$('endM').hidden=true;G=null;
  if(m==='village'){if(k<60)openVillage(k+1,true);else show('map')}
  else if(m==='daily')$('driftM').hidden=false,drawDriftChips();
  else newDrift(PLAY.drift||sz);
});

/* ---------- opening rivers ---------- */
function openVillage(n,force){
  const done=villageDone();if(!force&&!isOpen(n,done))return;
  if(!PLAY.seenTut&&n===1&&!done.size&&!SAVE.v[1]){startLesson(0,()=>openVillage(1,true));return}
  begin('village',n,LEVELS[n-1],SAVE.v[n]||null);
}
function openDaily(){
  const d=today(),s=SAVE.daily;
  if(s&&s.key===d)begin('daily',d,s.def,s);
  else begin('daily',d,RIVER.pack(RIVER.make('daily-'+d,RIVER.dailyCfg())),null);
}
function newDrift(size){
  const sz=size==='mixed'?['small','medium','large'][Math.floor(Math.random()*3)]:size;
  begin('drift','drift',RIVER.pack(RIVER.make('drift-'+gid(),RIVER.DRIFT[sz])),null,{size:sz});
}
function openDrift(){
  const s=SAVE.drift;
  if(s&&(PLAY.drift==='mixed'||s.size===PLAY.drift))begin('drift','drift',s.def,s,{size:s.size});else newDrift(PLAY.drift);
}
$('cVillage').addEventListener('click',()=>{SND.init();if(!PLAY.seenTut&&!villageDone().size)openVillage(1);else show('map')});
$('cDaily').addEventListener('click',()=>{SND.init();openDaily()});
$('cDrift').addEventListener('click',()=>{SND.init();drawDriftChips();$('driftM').hidden=false});
$('cCont').addEventListener('click',()=>{SND.init();const c=continuable();if(!c)return;if(c.mode==='village')openVillage(+c.key,true);else if(c.mode==='daily')openDaily();else begin('drift','drift',SAVE.drift.def,SAVE.drift,{size:SAVE.drift.size})});
function drawDriftChips(){
  $('drChips').innerHTML=SIZES.map(([k,n])=>`<button data-k="${k}" aria-pressed="${PLAY.drift===k}">${n}</button>`).join('');
  const s=SAVE.drift;$('drGo').textContent=s&&(PLAY.drift==='mixed'||s.size===PLAY.drift)?'Continue':'Start';
}
$('drChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;PLAY.drift=b.dataset.k;savePLAY();drawDriftChips();SND.tap()});
$('drGo').addEventListener('click',()=>{$('driftM').hidden=true;openDrift()});
$('mBack').addEventListener('click',()=>show('home'));

/* ---------- lessons ---------- */
let afterLessons=null;
function startLesson(k,after){
  if(after!==undefined)afterLessons=after;
  begin('lesson','lesson'+k,LESSONS[k],null,{lesson:{k}});
  showTip(COACH.lessons[k].start,0);
  if(k===0){const i=G.P.t.findIndex(t=>t.g>=0);G.glow=i}
}
function lessonDone(){
  const k=G.lesson.k;showTip(COACH.lessons[k].done,0);SND.lit();
  setTimeout(()=>{
    if(!G||!G.lesson||G.lesson.k!==k)return;
    if(k<LESSONS.length-1)startLesson(k+1);
    else{PLAY.seenTut=true;savePLAY();hideTip();G=null;const a=afterLessons;afterLessons=null;if(a)a();else show('home')}
  },2200);
}
function drawLessons(){
  const done=PLAY.seenTut;
  $('lessons').innerHTML=COACH.lessons.map((l,k)=>`<button data-k="${k}"><i>${k+1}</i>${esc(l.name)}${done?'<em>✓</em>':''}</button>`).join('');
}
$('lessons').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;closeAll();if(G)leaveGameQuiet();SND.init();startLesson(+b.dataset.k,null)});
function leaveGameQuiet(){persist();G=null;hideTip();$('hand').hidden=true}

/* ---------- tips ---------- */
let tipT=null;
function showTip(text,ms){clearTimeout(tipT);const t=$('tip');t.textContent=text;t.hidden=false;if(ms)tipT=setTimeout(hideTip,ms)}
function hideTip(){clearTimeout(tipT);$('tip').hidden=true}

/* ---------- sheets ---------- */
function closeAll(){document.querySelectorAll('.modal').forEach(m=>{if(m.id!=='endM')m.hidden=true})}
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m&&m.id!=='endM')m.hidden=true;if(e.target.closest('[data-close]'))m.hidden=true}));
function openStyle(){
  $('stChips').innerHTML=STYLES.map(([k,n])=>`<button data-k="${k}" aria-pressed="${OPT.style===k}">${n}</button>`).join('');
  document.querySelectorAll('[data-so]').forEach(b=>b.setAttribute('aria-checked',SO[b.dataset.so]!==false));
  document.querySelectorAll('[data-opt]').forEach(b=>b.setAttribute('aria-checked',!!OPT[b.dataset.opt]));
  document.querySelectorAll('[data-play]').forEach(b=>b.setAttribute('aria-checked',!!PLAY[b.dataset.play]));
  drawBg();$('vol').value=SO.vol;$('styleM').hidden=false;
}
function drawBg(){BACKDROP.picker($('bgSet'),{value:OPT.bg,move:OPT.bgmove,night:OPT.style!=='dawn',orig:{name:'Original',bg:'radial-gradient(120% 80% at 50% 15%,var(--bg1),var(--bg2))'},accent:'var(--acc)',swClass:'sw',rowClass:'row',
  onChange:(v,mv)=>{OPT.bg=v;OPT.bgmove=mv;saveOPT();applyStyle();drawBg();SND.tap()}})}
$('hStyle').addEventListener('click',()=>{SND.init();openStyle()});$('gStyle').addEventListener('click',()=>{SND.init();openStyle()});
$('stChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;OPT.style=b.dataset.k;saveOPT();applyStyle();openStyle();SND.tap();if(view==='map')drawMap()});
document.querySelectorAll('[data-so]').forEach(b=>b.addEventListener('click',()=>{SND.init();const k=b.dataset.so;SO[k]=SO[k]===false;saveSO();SND.apply();b.setAttribute('aria-checked',SO[k]);if(k==='sfx')SND.test()}));
document.querySelectorAll('[data-opt]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.opt;OPT[k]=!OPT[k];saveOPT();applyStyle();b.setAttribute('aria-checked',OPT[k])}));
document.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.play;PLAY[k]=!PLAY[k];savePLAY();b.setAttribute('aria-checked',PLAY[k]);if(k==='vib')buzz(20)}));
$('vol').addEventListener('input',()=>{SO.vol=+$('vol').value;saveSO();SND.apply()});
$('vol').addEventListener('change',()=>SND.test());
$('hHelp').addEventListener('click',()=>{drawLessons();$('helpM').hidden=false;drawIcons();requestAnimationFrame(drawIcons)});

/* ---------- results screen ---------- */
$('hStats').addEventListener('click',()=>show('stats'));
$('sBack').addEventListener('click',()=>{$('csvBox').innerHTML='';show('home')});
function riverName(r){return r.mode==='village'?`River ${r.river}`:r.mode==='daily'?'Daily River':`Drift · ${(SIZES.find(s=>s[0]===r.river)||['',r.river])[1]}`}
function renderStats(){
  const all=results(),st=streaks(),done=villageDone();
  const T=[[num(all.length),'Rivers lit'],[`${done.size}/60`,'Village'],[num(all.filter(perfect).length),'Perfect flows'],[num(st.cur),'Daily streak'],[num(st.best),'Best streak'],
    [num(all.reduce((s,r)=>s+r.lanterns,0)),'Lanterns home'],[dur(all.reduce((s,r)=>s+r.secs,0)),'Time on the river'],[num(all.reduce((s,r)=>s+r.hints,0)),'Hints']];
  $('sTiles').innerHTML=T.map(([b,s])=>`<div class="tile"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
  const modes=['village','daily','drift'].map(m=>{const rs=all.filter(r=>r.mode===m);if(!rs.length)return'';
    const avgT=rs.reduce((s,r)=>s+r.turns,0)/rs.length,avgP=rs.reduce((s,r)=>s+r.par,0)/rs.length,avgS=rs.reduce((s,r)=>s+r.secs,0)/rs.length;
    return`<div class="li"><span>${MODE_NAME[m]}<br><small>${plural(rs.length,'river')} · ${plural(rs.filter(perfect).length,'perfect flow')}</small></span><span class="r">${Math.round(avgT)} / ${Math.round(avgP)}<br><small>avg turns / par · ${dur(avgS)}</small></span></div>`}).join('');
  $('sModes').innerHTML=modes||'<div class="empty">Nothing yet. Light a river!</div>';
  $('sList').innerHTML=all.slice(0,40).map(r=>{const d=new Date(r.at);
    return`<div class="li"><span>${esc(riverName(r))}${perfect(r)?' <svg class="i" style="width:16px;height:16px;color:var(--good);vertical-align:-2px"><use href="#i-flower"/></svg>':''}<br><small>${d.toLocaleDateString('en-US',{month:'short',day:'numeric'})} ${d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</small></span><span class="r">${num(r.turns)} / ${r.par}<br><small>${dur(r.secs)}${r.hints?' · '+plural(r.hints,'hint'):''}</small></span></div>`}).join('')||'<div class="empty">Your finished rivers show here.</div>';
}
const p2=n=>String(n).padStart(2,'0');
function csv(){
  const rows=['date,mode,river,size,lanterns,turns,par,hints,seconds,perfect,day'];
  for(const r of results().reverse()){const d=new Date(r.at);rows.push([`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`,r.mode,r.river,r.size,r.lanterns,r.turns,r.par,r.hints,r.secs,perfect(r)?'yes':'no',r.day].join(','))}
  return rows.join('\n');
}
$('csvBtn').addEventListener('click',async()=>{
  const text=csv();let ok=false;try{await navigator.clipboard.writeText(text);ok=true}catch(e){}
  $('csvBox').innerHTML=`<p class="note">${ok?'Copied. ':''}You can also select the text below.</p><textarea readonly></textarea>`;$('csvBox').querySelector('textarea').value=text;
});
$('impBtn').addEventListener('click',()=>{
  $('csvBox').innerHTML='<p class="note">Paste results copied from Lantern River on another device.</p><textarea id="impText" placeholder="date,mode,river,..."></textarea><div class="btns" style="margin-top:8px"><button id="impGo">Add these results</button></div>';
  $('impGo').addEventListener('click',()=>{const n=importCSV($('impText').value);$('csvBox').innerHTML=`<p class="note">${n?`Added ${plural(n,'result')}.`:'No new results found.'}</p>`});
});
function importCSV(text){
  const have=new Set([...RES.values()].map(r=>r.mode+'|'+r.river+'|'+Math.floor(r.at/60000)+'|'+r.turns));let n=0;
  for(const line of String(text).split(/\r?\n/)){
    const f=line.split(',').map(x=>x.trim());if(f.length<10)continue;
    const m=f[0].match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/);if(!m)continue;
    const at=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime();
    const r=clean({id:'imp-'+at.toString(36)+'-'+f[1]+'-'+f[2]+'-'+f[5],at,mode:f[1],river:f[2],size:f[3],lanterns:f[4],turns:f[5],par:f[6],hints:f[7],secs:f[8],day:f[10]||''});
    if(!r||RES.has(r.id)||have.has(r.mode+'|'+r.river+'|'+Math.floor(r.at/60000)+'|'+r.turns))continue;
    have.add(r.mode+'|'+r.river+'|'+Math.floor(r.at/60000)+'|'+r.turns);RES.set(r.id,r);queueUp(r);n++;
  }
  saveRes();renderStats();return n;
}
let resetArm=null;const deleting=new Set();
$('resetBtn').addEventListener('click',async()=>{
  const b=$('resetBtn');if(!RES.size)return;
  if(!resetArm){b.textContent='Clear all?';resetArm=setTimeout(()=>{resetArm=null;b.textContent='Clear'},4000);return}
  clearTimeout(resetArm);resetArm=null;b.textContent='Clear';
  const ids=[...RES.keys()];ids.forEach(id=>deleting.add(id));RES.clear();up.length=0;saveRes();renderStats();
  if(col)for(const id of ids){try{await col.doc(id).delete()}catch(e){}}
});

/* ---------- sync to the Claude account when this runs as a Claude artifact ---------- */
let col=null,upBusy=false;const up=[];
const SYNC={local:'Results are saved on this device.',loading:'Loading your saved results…',slow:"Can't reach your saved results yet. Showing this device's copy.",synced:'Results sync to your Claude account, so they follow you across devices.',error:'Syncing stopped. Results are still saved on this device.',full:'Your results storage is full. New results are saved on this device only.'};
const setSync=k=>{$('sync').textContent=SYNC[k]};
function queueUp(r){if(col&&!up.includes(r)){up.push(r);pump()}}
async function pump(){if(upBusy)return;upBusy=true;while(up.length){const r=up.shift();if(!RES.has(r.id))continue;const{synced,...body}=r;void synced;for(let k=0;k<2;k++){try{await col.doc(r.id).set(body);const c=RES.get(r.id);if(c){c.synced=true;saveRes()}break}catch(e){if(e&&e.code==='unavailable'&&!k){await new Promise(z=>setTimeout(z,800+Math.random()*1200));continue}setSync(e&&e.code==='quota_exceeded'?'full':'error');up.length=0;break}}}upBusy=false}
(async()=>{try{
  if(!window.claude||!window.claude.use)return;
  const db=await window.claude.use('db'),user=await window.claude.use('user');if(!db||!user)return;
  const uid=await user.id();if(!uid)return;col=db.collection('data/users/'+uid);/* private to each player */setSync('loading');
  const tm=setTimeout(()=>setSync('slow'),10000);
  col.onSnapshot(snap=>{const ids=new Set();for(const d of snap.docs){if(deleting.has(d.id))continue;const c=clean({...d.data(),id:d.id});if(!c)continue;c.synced=true;ids.add(c.id);RES.set(c.id,c)}
    if(!snap.metadata.fromCache){clearTimeout(tm);setSync('synced');for(const r of[...RES.values()]){if(ids.has(r.id))continue;if(r.synced&&!snap.metadata.hasPendingWrites)RES.delete(r.id);else if(!r.synced)queueUp(r)}}
    saveRes();if(view==='stats')renderStats();if(view==='home')drawHome()},()=>{clearTimeout(tm);setSync('error')});
}catch(e){setSync('local')}})();

/* ---------- one loop draws whatever is on screen ---------- */
let lastT=performance.now(),fr=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-lastT)/1000);lastT=now;const t=now/1000;fr++;
  if(view==='game'&&G){
    tick(dt,t);if(!G)return;
    DR.frame({lan:G.lan,spin:G.spin,glow:G.glow,ties:G.ties},t);
    if(G.lesson&&G.lesson.k===0&&G.glow>=0){const g=DR.geom(),i=G.glow,h=$('hand');h.hidden=false;h.style.left=(g.ox+(i%G.P.w+.55)*g.ts)+'px';h.style.top=(g.oy+(((i/G.P.w)|0)+.45)*g.ts)+'px'}
    if(!$('endM').hidden&&fr%2===0){const d=endPic.width/endPic.clientWidth||1;ex.setTransform(d,0,0,d,0,0);DR.scene(ex,endPic.clientWidth,endPic.clientHeight,t,{n:Math.max(3,G.P.L.length),drift:true,size:.42})}
  }else if(view==='home'&&fr%2===0){
    const d=hero.width/(hero.clientWidth||1)||1;hx.setTransform(d,0,0,d,0,0);DR.scene(hx,hero.clientWidth,hero.clientHeight,t,{n:3,drift:true,size:.36});
  }else if(view==='map'&&fr%2===0){
    const st=mapState(),box=$('mapScroll').getBoundingClientRect();
    for(const o of maps){const r=o.cv.getBoundingClientRect();if(r.bottom<box.top-20||r.top>box.bottom+20)continue;o.m.frame(DR.T,st,t,DR)}
  }
}

/* ---------- start ---------- */
TS=textScale();document.documentElement.style.setProperty('--ts',TS);
applyStyle();show('home');requestAnimationFrame(loop);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{drawIcons()}).catch(()=>{});
new ResizeObserver(()=>{if(G&&view==='game')DR.layout()}).observe($('area'));
addEventListener('resize',()=>{if(G&&view==='game')DR.layout();if(view==='map')drawMap();if(view==='home')sizeHero();drawIcons()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});
document.addEventListener('pointerdown',()=>SND.init(),{once:true});
/* open a mode straight from a link such as index.html#daily (the Android app's shortcuts use this) */
function deepLink(){const h=location.hash.slice(1);if(!h)return;closeAll();if(G)leaveGameQuiet();
  if(h==='daily')openDaily();else if(h==='village')show('map');else if(h==='drift'){show('home');drawDriftChips();$('driftM').hidden=false}}
deepLink();addEventListener('hashchange',deepLink);
/* Android back button: close whatever is open, then step back towards the home screen. Returns false at home. */
window.__back=()=>{
  const open=[...document.querySelectorAll('.modal')].filter(m=>!m.hidden);
  if(open.length){const m=open[open.length-1];if(m.id==='endM'){$('endBack').click();return true}m.hidden=true;return true}
  if(view==='game'){leaveGame();return true}
  if(view!=='home'){$('csvBox').innerHTML='';show('home');return true}
  return false;
};
window.__pause=()=>persist();
window.__lr={get G(){return G},RES,SAVE,begin,openVillage,openDaily,newDrift,finish,evaluate,startLesson,villageDone};
