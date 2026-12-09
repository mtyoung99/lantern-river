/* Lantern River: the puzzle itself. No DOM, so it runs in node for the tests and the level freezer.
   A river is a grid of stones. Each stone has a water channel cut into it: straight, bent, or a crossing.
   Lanterns start at the top (the spring) and drift with the current through connected channels.
   A lantern that reaches its own house at the bottom docks there. Turning a stone turns its channel by 90°.
   Sides: 0 north, 1 east, 2 south, 3 west. A channel mask has bit 1<<side set for each open side. */
const RIVER=(()=>{
  const DX=[0,1,0,-1],DY=[-1,0,1,0];
  const bit=d=>1<<d;
  const rotm=(m,k)=>{k=((k%4)+4)%4;for(let i=0;i<k;i++)m=((m<<1)|(m>>3))&15;return m};
  const mask=t=>t.m?rotm(t.m,t.r):0;
  const solMask=t=>t.s>=0?rotm(t.m,t.s):-1;
  const BASE={S:5,B:3,X:15};

  // seeded random numbers (same seed, same river)
  function rng(seed){
    let h=1779033703^seed.length;
    for(let i=0;i<seed.length;i++){h=Math.imul(h^seed.charCodeAt(i),3432918353);h=h<<13|h>>>19}
    let a=h>>>0;
    return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  }
  const pick=(R,a)=>a[Math.floor(R()*a.length)];
  function shuffle(R,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

  /* ---------- following the current ---------- */
  // Where lantern li drifts with the stones as they are now.
  // Returns {path:[{x,y,en,ex}], end:'dock'|'bank', dock: index of the lantern whose house it reached, stop:{x,y} where it bumped}
  function trace(P,li){
    const L=P.L[li];let x=L.sx,y=0,d=2;const path=[];
    for(let n=0;n<P.w*P.h*2+4;n++){
      if(y>=P.h){const k=P.L.findIndex(l=>l.dx===x);return k>=0?{path,end:'dock',dock:k}:{path,end:'bank',stop:{x,y}}}
      if(x<0||x>=P.w||y<0)return{path,end:'bank',stop:{x,y}};
      const t=P.t[y*P.w+x],m=mask(t),en=(d+2)%4;
      if(!(m&bit(en)))return{path,end:'bank',stop:{x,y}};
      let ex=d;
      if(t.k!=='X'){const o=m&~bit(en);ex=[0,1,2,3].find(k=>o&bit(k))}
      path.push({x,y,en,ex});x+=DX[ex];y+=DY[ex];d=ex;
    }
    return{path,end:'bank',stop:{x,y}};
  }
  const traceAll=P=>P.L.map((_,i)=>trace(P,i));
  const solved=P=>traceAll(P).every((r,i)=>r.end==='dock'&&r.dock===i);

  /* ---------- groups: tied stones turn together ---------- */
  function groups(P){const G=new Map();P.t.forEach((t,i)=>{if(t.g>=0){if(!G.has(t.g))G.set(t.g,[]);G.get(t.g).push(i)}});return G}
  function turn(P,g,k=1){for(const t of P.t)if(t.g===g)t.r=(t.r+k+4)%4}
  // fewest clockwise turns that put every channel of group g on its solution
  function need(P,g){
    const ts=P.t.filter(t=>t.g===g&&t.s>=0);if(!ts.length)return 0;
    for(let r=0;r<4;r++)if(ts.every(t=>rotm(t.m,t.r+r)===solMask(t)))return r;
    return 0;
  }
  const par=P=>[...groups(P).keys()].reduce((s,g)=>s+need(P,g),0);
  // The next stone to set for a hint: the first stone along an unfinished lantern's planned course that's off.
  function hint(P){
    const tr=traceAll(P);
    const order=P.L.map((_,i)=>i).filter(i=>!(tr[i].end==='dock'&&tr[i].dock===i));
    for(const i of order.length?order:P.L.map((_,i)=>i))for(const ti of P.L[i].p){
      const t=P.t[ti];if(t.g<0)continue;const r=need(P,t.g);if(r)return{g:t.g,r,ti};
    }
    for(const g of groups(P).keys()){const r=need(P,g);if(r)return{g,r,ti:P.t.findIndex(t=>t.g===g)}}
    return null;
  }

  /* ---------- making rivers ---------- */
  // cfg: w,h, n lanterns, cross (paths may cross on crossing stones), links (pairs of tied stones),
  //      fix (share of course stones that are set and can't turn), empty (share of spare squares left as open water, rocks or lilies),
  //      minLen,maxLen (course length per lantern), minPar
  function find(R,P,occ,res,li,sx,dx,cfg,budget){
    const{w,h}=P,lo=cfg.minLen,hi=cfg.maxLen;let nodes=0;const path=[],mine=new Set();
    function go(x,y,d){
      if(++nodes>budget)return false;
      if(x<0||x>=w||y<0||y>=h)return false;
      const i=y*w+x,en=(d+2)%4;
      if(mine.has(i))return false;
      const o=occ[i];
      if(o){ // only a straight course of another lantern, crossed at right angles, on a crossing stone
        if(!cfg.cross||o.x||o.ex!==(o.en+2)%4||(o.en%2)===(en%2))return false;
        if(path.length+1>hi)return false;
        mine.add(i);path.push({i,x,y,en,ex:d,cross:true});
        if(go(x+DX[d],y+DY[d],d))return true;
        path.pop();mine.delete(i);return false;
      }
      if(res.has(i)&&res.get(i)!==li)return false;
      if(path.length+1>hi)return false;
      mine.add(i);
      // the way out: wander sideways and down, sometimes back up
      const outs=[0,1,2,3].filter(k=>k!==en);
      const wgt=k=>k===2?1.0:k===0?0.35:1.25;
      const ord=outs.map(k=>[k,R()*wgt(k)]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]);
      for(const ex of ord){
        if(y===h-1&&ex===2){
          if(x===dx&&path.length+1>=lo){path.push({i,x,y,en,ex});return true}
          continue;
        }
        const nx=x+DX[ex],ny=y+DY[ex];
        if(nx<0||nx>=w||ny<0||ny>=h)continue;
        // don't hug yourself: avoid stepping next to a square you used a moment ago (keeps courses readable)
        path.push({i,x,y,en,ex});
        if(go(nx,ny,ex))return true;
        path.pop();
      }
      mine.delete(i);return false;
    }
    return go(sx,0,2)?path:null;
  }

  function tryMake(R,cfg){
    const{w,h,n}=cfg;
    const P={w,h,t:[],L:[]};
    const cols=[...Array(w).keys()];
    const src=shuffle(R,cols.slice()).slice(0,n).sort((a,b)=>a-b);
    let dst=shuffle(R,cols.slice()).slice(0,n).sort((a,b)=>a-b);
    if(cfg.cross&&n>1&&R()<.75){const p=dst.slice();for(let k=0;k<6&&p.join()===dst.join();k++)shuffle(R,p);dst=p}
    const occ=new Array(w*h).fill(null),res=new Map();
    src.forEach((x,i)=>res.set(x,i));dst.forEach((x,i)=>res.set((h-1)*w+x,i));
    const order=shuffle(R,[...Array(n).keys()]);
    const paths=[];
    for(const li of order){
      const p=find(R,P,occ,res,li,src[li],dst[li],cfg,4000);
      if(!p)return null;
      for(const s of p){if(s.cross){occ[s.i].x=true}else occ[s.i]={li,en:s.en,ex:s.ex}}
      paths[li]=p;
    }
    // stones
    for(let i=0;i<w*h;i++){
      const o=occ[i];
      if(o&&o.x){P.t.push({k:'X',m:15,r:0,s:0,f:1,g:-1});continue}
      if(o){
        const mk=bit(o.en)|bit(o.ex),k=(o.ex===(o.en+2)%4)?'S':'B';
        let s=0;while(rotm(BASE[k],s)!==mk)s++;
        P.t.push({k,m:BASE[k],r:s,s,f:R()<cfg.fix?1:0,g:-1});
      }else if(R()<cfg.empty){
        P.t.push({k:pick(R,['W','W','R','L']),m:0,r:0,s:-1,f:1,g:-1});
      }else{
        const k=R()<.5?'S':'B';P.t.push({k,m:BASE[k],r:Math.floor(R()*4),s:-1,f:R()<cfg.fix*.5?1:0,g:-1});
      }
    }
    // one group per stone that turns
    let g=0;P.t.forEach(t=>{if(!t.f&&t.m)t.g=g++});
    // tied pairs: a course stone and a neighbour
    let links=cfg.links||0;const tied=new Set();
    const cand=shuffle(R,P.t.map((t,i)=>i).filter(i=>P.t[i].g>=0&&P.t[i].s>=0));
    for(const a of cand){
      if(!links)break;if(tied.has(a))continue;
      const ax=a%w,ay=(a/w)|0;
      const nb=shuffle(R,[0,1,2,3].map(d=>[ax+DX[d],ay+DY[d]]).filter(([x,y])=>x>=0&&x<w&&y>=0&&y<h).map(([x,y])=>y*w+x))
        .filter(b=>P.t[b].g>=0&&!tied.has(b));
      if(!nb.length)continue;const b=nb[0];
      P.t[b].g=P.t[a].g;tied.add(a);tied.add(b);links--;
    }
    // renumber groups 0..
    const re=new Map();P.t.forEach(t=>{if(t.g>=0){if(!re.has(t.g))re.set(t.g,re.size);t.g=re.get(t.g)}});
    // scramble: most groups that matter start turned off course
    for(const gi of re.values()){
      const ts=P.t.filter(t=>t.g===gi),onCourse=ts.some(t=>t.s>=0);
      let k=Math.floor(R()*4);
      if(onCourse&&R()<.88){for(let tries=0;tries<8;tries++){k=1+Math.floor(R()*3);const ok=ts.some(t=>t.s>=0&&rotm(t.m,t.r+k)!==solMask(t));if(ok)break}}
      for(const t of ts)t.r=(t.r+k)%4;
    }
    P.L=src.map((sx,i)=>({sx,dx:dst[i],c:i,p:paths[i].map(s=>s.i)}));
    const colours=shuffle(R,[0,1,2,3]);P.L.forEach((L,i)=>L.c=colours[i]);
    return P;
  }

  function quality(P,cfg){
    if(par(P)<(cfg.minPar||1))return false;
    const tr=traceAll(P);if(tr.some(r=>r.end==='dock'))return false;
    const course=P.t.filter(t=>t.s>=0&&t.g>=0);const off=course.filter(t=>mask(t)!==solMask(t)).length;
    if(course.length&&off/course.length<(cfg.offShare||.45))return false;
    return true;
  }

  function make(seed,cfg){
    const R=rng(String(seed));
    for(let a=0;a<600;a++){
      const c=a<300?cfg:Object.assign({},cfg,{minLen:Math.max(cfg.h,cfg.minLen-2),maxLen:cfg.maxLen+4});
      const P=tryMake(R,c);
      if(P&&quality(P,c)){P.par=par(P);P.start=P.t.map(t=>t.r);return P}
    }
    throw new Error('could not make a river for '+seed);
  }

  /* ---------- how big a river is for each mode ---------- */
  // The 60 village rivers are made once (tools/freeze.js) and kept in js/levels.js, so they never change.
  function villageCfg(n){
    const c={w:5,h:6,n:1,cross:false,links:0,fix:.12,empty:.15,minLen:8,maxLen:16,minPar:5};
    const lerp=(a,b,lo,hi)=>a+(b-a)*Math.max(0,Math.min(1,(n-lo)/(hi-lo)));
    if(n<=10){ // Willow Bank: one lantern, small rivers, many set stones
      const S=[[3,3],[3,4],[4,4],[4,4],[4,5],[4,5],[5,5],[5,5],[5,6],[5,6]][n-1];
      Object.assign(c,{w:S[0],h:S[1],fix:lerp(.5,.15,1,10),empty:.2,minLen:S[1]+(n<4?0:1),maxLen:S[1]+(n<4?2:n<7?4:6),minPar:[2,3,4,4,5,5,6,6,7,7][n-1]});
    }else if(n<=20){ // Mill Lane: longer, wandering courses; two lanterns at the end
      Object.assign(c,{w:5,h:n<15?6:7,fix:lerp(.15,.06,11,20),empty:.15,minLen:n<15?9:10,maxLen:18,minPar:lerp(8,11,11,20)|0,n:n>=18?2:1});
      if(c.n===2)Object.assign(c,{minLen:7,maxLen:13});
    }else if(n<=30){ // Two Bridges: two lanterns whose courses cross
      Object.assign(c,{w:n<25?5:6,h:7,n:2,cross:true,fix:lerp(.12,.05,21,30),empty:.12,minLen:8,maxLen:15,minPar:lerp(10,14,21,30)|0});
    }else if(n<=40){ // Lantern Market: tied stones
      Object.assign(c,{w:6,h:n<36?7:8,n:2,cross:n%2===0,links:n<34?1:n<38?2:3,fix:lerp(.1,.05,31,40),empty:.12,minLen:8,maxLen:16,minPar:lerp(12,16,31,40)|0});
    }else if(n<=50){ // Bell Tower: three lanterns
      Object.assign(c,{w:6,h:8,n:n<44?2:3,cross:true,links:n<46?2:3,fix:lerp(.08,.04,41,50),empty:.1,minLen:8,maxLen:n<44?17:14,minPar:lerp(14,19,41,50)|0});
    }else{ // Harbor Lights: the biggest rivers
      Object.assign(c,{w:n<55?6:7,h:n<55?8:9,n:3,cross:true,links:n<55?3:4,fix:lerp(.05,.03,51,60),empty:.1,minLen:9,maxLen:17,minPar:lerp(18,24,51,60)|0});
    }
    return c;
  }
  const DRIFT={
    small:{w:5,h:6,n:1,cross:false,links:0,fix:.1,empty:.15,minLen:8,maxLen:16,minPar:6},
    medium:{w:6,h:7,n:2,cross:true,links:1,fix:.06,empty:.12,minLen:8,maxLen:15,minPar:11},
    large:{w:7,h:9,n:3,cross:true,links:3,fix:.04,empty:.1,minLen:9,maxLen:17,minPar:18}
  };
  // drift size 'mixed' picks one at random each river
  const dailyCfg=()=>Object.assign({},DRIFT.medium,{links:2,minPar:13});

  // Stored rivers keep each stone as [kind, turn, solution turn, set, group]
  const pack=P=>({w:P.w,h:P.h,par:P.par,L:P.L.map(l=>({sx:l.sx,dx:l.dx,c:l.c,p:l.p.slice()})),t:P.t.map(t=>[t.k,t.r,t.s,t.f,t.g])});
  // Fresh copy of a river (packed or not), optionally with its stones turned as saved
  function load(def,rots){
    const P=JSON.parse(JSON.stringify(def));
    P.t=P.t.map(t=>Array.isArray(t)?{k:t[0],m:BASE[t[0]]||0,r:t[1],s:t[2],f:t[3],g:t[4]}:t);
    if(!P.start)P.start=P.t.map(t=>t.r);
    if(P.par==null)P.par=par(P);
    if(rots)P.t.forEach((t,i)=>{t.r=rots[i]});
    return P;
  }

  return{BASE,pack,DX,DY,bit,rotm,mask,solMask,rng,trace,traceAll,solved,groups,turn,need,par,hint,make,villageCfg,DRIFT,dailyCfg,load};
})();
if(typeof module!=='undefined')module.exports=RIVER;
