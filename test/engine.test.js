/* Checks the river maker, the frozen village rivers and the lessons. Run: node test/engine.test.js */
const R=require('../js/river.js');
const {LEVELS,LESSONS}=require('../js/levels.js');
let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}};

// solve by hints alone: each hint sets one stone (or tied pair); it must finish, and never need more turns than par
function solveByHints(P,name){
  let turns=0,hints=0;
  while(!R.solved(P)&&hints<500){const h=R.hint(P);if(!h)break;R.turn(P,h.g,h.r);turns+=h.r;hints++}
  ok(R.solved(P),name+' solved by hints');
  ok(turns<=P.par,name+' hints used '+turns+' turns, par '+P.par);
  return hints;
}
function check(def,name,minPar){
  const P=R.load(def);
  ok(P.t.length===P.w*P.h,name+' size');
  ok(!R.solved(P),name+' not solved at the start');
  ok(R.traceAll(P).every(t=>t.end!=='dock'),name+' no lantern starts home');
  ok(P.par===R.par(P),name+' par matches');
  ok(P.par>=minPar,name+' par '+P.par+' >= '+minPar);
  // every lantern's planned course starts at its spring and ends at its house
  P.L.forEach((L,i)=>{ok(L.p[0]===L.sx,name+' lantern '+i+' starts at its spring');ok(L.p[L.p.length-1]===(P.h-1)*P.w+L.dx,name+' lantern '+i+' ends at its house')});
  ok(new Set(P.L.map(l=>l.c)).size===P.L.length,name+' lantern colours differ');
  ok(new Set(P.L.map(l=>l.dx)).size===P.L.length,name+' houses differ');
  // the solution turns work
  const S=R.load(def,P.t.map(t=>t.s>=0?t.s:t.r));ok(R.solved(S),name+' solution works');
  solveByHints(P,name);
  // turning a tied stone turns its partner
  for(const[g,a]of R.groups(P))if(a.length>1){const Q=R.load(def),r0=a.map(i=>Q.t[i].r);R.turn(Q,g,1);ok(a.every((i,k)=>Q.t[i].r===(r0[k]+1)%4),name+' tied stones turn together')}
}
LEVELS.forEach((d,i)=>check(d,'river '+(i+1),1));
ok(LEVELS.length===60,'60 village rivers');
LESSONS.forEach((d,i)=>check(d,'lesson '+(i+1),1));
ok(R.load(LESSONS[0]).par===1,'lesson 1 needs one turn');
ok(R.load(LESSONS[2]).t.some(t=>t.k==='X'),'lesson 3 has a crossing');
ok([...R.groups(R.load(LESSONS[3])).values()].some(a=>a.length>1),'lesson 4 has tied stones');
// village grows gently: sizes never shrink, lanterns never drop
for(let n=2;n<=60;n++){const a=LEVELS[n-2],b=LEVELS[n-1];ok(b.w*b.h>=a.w*a.h,'river '+n+' not smaller than '+(n-1));ok(b.L.length>=a.L.length||n===44,'river '+n+' lanterns')}
// frozen rivers are what the maker makes today (if not, someone changed the maker: re-freeze on purpose only)
let same=0;for(let n=1;n<=60;n++){const P=R.make('village-'+n,R.villageCfg(n));if(JSON.stringify(R.pack(P))===JSON.stringify(LEVELS[n-1]))same++}
if(same<60)console.log('note: the river maker now makes '+(60-same)+' village rivers differently from the frozen ones (fine; frozen ones are used)');
// daily and drift rivers: many seeds, all good, and quick
const t0=Date.now();let made=0;
for(const[k,cfg]of Object.entries(R.DRIFT))for(let i=0;i<60;i++){const P=R.make('test-'+k+'-'+i,cfg);check(R.pack(P),k+' '+i,cfg.minPar);made++}
for(let i=0;i<40;i++){const d='2026-'+String(1+i%12).padStart(2,'0')+'-'+String(1+i%28).padStart(2,'0');const P=R.make('daily-'+d,R.dailyCfg());check(R.pack(P),'daily '+d,1);made++}
const ms=(Date.now()-t0)/made;ok(ms<60,'rivers are quick to make: '+ms.toFixed(1)+'ms each');
// same seed, same river
ok(JSON.stringify(R.pack(R.make('daily-2026-12-09',R.dailyCfg())))===JSON.stringify(R.pack(R.make('daily-2026-12-09',R.dailyCfg()))),'daily river is the same for everyone');
// a lantern that meets open water stops there
{const P=R.load(LEVELS[0]);const tr=R.trace(P,0);ok(tr.end==='bank'&&tr.stop,'trace stops at a bank')}
console.log(fails?`${fails} of ${checks} checks failed`:`all ${checks} checks passed`);
process.exit(fails?1:0);
