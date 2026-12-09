/* Makes the 60 village rivers and the lesson rivers once and writes them to js/levels.js,
   so they never change when the river maker changes. Running this again CHANGES the village rivers.
   Run: node tools/freeze.js */
const fs=require('fs'),path=require('path');
const R=require('../js/river.js');
const rivers=[];
for(let n=1;n<=60;n++){
  const P=R.make('village-'+n,R.villageCfg(n));rivers.push(R.pack(P));
}
// lesson rivers: small and hand-checked
function lesson(seed,cfg,fixup,ok){
  for(let k=0;k<500;k++){
    const P=R.make(seed+'-'+k,cfg);if(fixup)fixup(P);P.par=R.par(P);
    if(ok(P))return R.pack(P);
  }
  throw new Error('lesson '+seed);
}
const sets=P=>P.t.filter(t=>t.k==='X').length;
const ties=P=>[...R.groups(P).values()].filter(a=>a.length>1).length;
const lessons=[
  // 1. one stone to turn: everything else is set
  lesson('lesson-1',{w:3,h:3,n:1,fix:0,empty:.4,minLen:3,maxLen:4,minPar:1},P=>{
    const c=P.L[0].p.filter(i=>P.t[i].k==='B');const keep=c[0];if(keep==null)return;
    P.t.forEach((t,i)=>{if(i!==keep&&t.m){t.f=1;t.g=-1;if(t.s>=0)t.r=t.s}});
    const t=P.t[keep];t.g=0;t.f=0;t.r=(t.s+3)%4;
  },P=>P.L[0].p.some(i=>P.t[i].k==='B')&&P.par===1&&!R.solved(P)),
  // 2. lead the water down to the house
  lesson('lesson-2',{w:4,h:4,n:1,fix:.35,empty:.2,minLen:5,maxLen:7,minPar:4},null,P=>P.par>=4&&P.par<=8),
  // 3. two lanterns, each to its own house, crossing once
  lesson('lesson-3',{w:4,h:5,n:2,cross:true,fix:.45,empty:.15,minLen:5,maxLen:8,minPar:4},null,P=>sets(P)>=1&&P.L[0].dx!==P.L[0].sx&&P.par<=12),
  // 4. tied stones turn together
  lesson('lesson-4',{w:4,h:4,n:1,links:1,fix:.5,empty:.2,minLen:5,maxLen:8,minPar:3},null,P=>ties(P)===1&&P.par<=9)
];
const out=`/* The 60 village rivers and the lesson rivers, made by tools/freeze.js. Don't edit by hand.
   Each stone is [kind, turn, solution turn, set, group]; kinds: S straight, B bend, X crossing, W open water, R rock, L lily. */
const LEVELS=${JSON.stringify(rivers)};
const LESSONS=${JSON.stringify(lessons)};
if(typeof module!=='undefined')module.exports={LEVELS,LESSONS};
`.replace(/\},\{"w"/g,'},\n{"w"');
fs.writeFileSync(path.join(__dirname,'../js/levels.js'),out);
console.log('wrote',rivers.length,'rivers,',lessons.length,'lessons,',out.length,'bytes');
