/* Plays the app in a phone-sized headless browser with real taps: the lessons, village rivers, saving and
   resuming after a reload, undo, hint, start over, the map, the Daily River, Drift, every style, results,
   Copy CSV and Import, and checks nothing spills off the screen. Takes screenshots.
   Serve the folder on :8790 first (python3 -m http.server 8790).
   node test/ui.js [width] [height] [text size %]   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const fs=require('fs');
const W=+(process.argv[2]||360),H=+(process.argv[3]||740),TS=+(process.argv[4]||100),OUT=process.env.OUT||'/tmp/lr-shots',URL='http://localhost:8790/index.html';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:8790'});
  const pg=await ctx.newPage();const errs=[];let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}};
  pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errs.push('console: '+m.text())});
  if(TS!==100)await pg.addInitScript(ts=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=`html{-webkit-text-size-adjust:${ts}%;text-size-adjust:${ts}%}`;document.head.appendChild(s)})},TS);
  await pg.addInitScript(()=>{try{if(!localStorage.getItem('lr-sound-v1'))localStorage.setItem('lr-sound-v1',JSON.stringify({music:false,water:false}))}catch(e){}});
  await pg.goto(URL);await pg.waitForTimeout(600);
  const tag=`${W}x${H}-${TS}`,shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}-${n}.png`})};
  const tap=async sel=>{const el=await pg.$(sel);if(!el)throw new Error('no '+sel);await el.scrollIntoViewIfNeeded();const bb=await el.boundingBox();await pg.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await pg.waitForTimeout(150)};
  const fits=async where=>{const bad=await pg.evaluate(()=>{const bad=[];
    document.querySelectorAll('section:not([hidden]) *, .modal:not([hidden]) *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('textarea,#mapScroll'))return;if(r.right>innerWidth+1||r.left<-1)bad.push('offscreen: '+(e.id||e.className.baseVal||e.className||e.tagName)+' '+Math.round(r.left)+'..'+Math.round(r.right))});
    document.querySelectorAll('.mcard b,.mcard span,.hud b,.tools span,.chips button,.big,.tile b,.li .r,.top h2').forEach(e=>{if(e.offsetParent&&e.scrollWidth>e.clientWidth+2)bad.push('clipped: '+e.textContent.slice(0,30)+' '+e.scrollWidth+'/'+e.clientWidth)});
    const hud=document.querySelector('#game:not([hidden]) .hud');if(hud){const r=hud.getBoundingClientRect();if(r.height>90)bad.push('top bar too tall '+r.height)}
    const sh=document.querySelector('.modal:not([hidden]) .sheet');if(sh&&sh.getBoundingClientRect().bottom>innerHeight+1)bad.push('sheet runs off the bottom');
    return[...new Set(bad)].slice(0,8)});ok(!bad.length,where+' layout: '+bad.join(' | '))};
  // taps a stone on the board like a finger
  const tapStone=async i=>{const p=await pg.evaluate(i=>{const g=DR.geom(),P=__lr.G.P,r=document.getElementById('board').getBoundingClientRect();return[r.left+g.ox+(i%P.w+.5)*g.ts,r.top+g.oy+(((i/P.w)|0)+.5)*g.ts]},i);await pg.touchscreen.tap(p[0],p[1]);await pg.waitForTimeout(40)};
  // the stones to tap to finish the river (worked out from hints, without pressing Hint)
  const plan=(only)=>pg.evaluate(only=>{const Q=RIVER.load(__lr.G.P),taps=[];for(let k=0;k<400&&!RIVER.solved(Q);k++){const h=RIVER.hint(Q);if(!h)break;if(only!=null&&!Q.L[only].p.includes(h.ti)){/* skip other lanterns */const c=Q.L[only].p.find(i=>Q.t[i].g>=0&&RIVER.need(Q,Q.t[i].g));if(c==null)break;const g=Q.t[c].g,r=RIVER.need(Q,g);RIVER.turn(Q,g,r);for(let j=0;j<r;j++)taps.push(c);continue}RIVER.turn(Q,h.g,h.r);for(let j=0;j<h.r;j++)taps.push(h.ti)}return taps},only);
  const solve=async()=>{for(const i of await plan())await tapStone(i)};
  const waitFor=async(fn,ms=9000,arg)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await pg.evaluate(fn,arg))return true;await pg.waitForTimeout(100)}return false};

  /* ---- home ---- */
  await shot('home');await fits('home');
  ok(await pg.isHidden('#cCont'),'no Continue card on a fresh start');
  /* ---- first time: Village starts the lessons ---- */
  await tap('#cVillage');await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>__lr.G&&__lr.G.lesson&&__lr.G.lesson.k===0),'first Village tap opens lesson 1');
  ok(await pg.isVisible('#hand'),'lesson 1 shows the pointing hand');ok(await pg.isVisible('#tip'),'lesson 1 shows a tip');
  await shot('lesson1');await fits('lesson 1');
  for(let k=0;k<4;k++){
    ok(await pg.evaluate(k=>__lr.G&&__lr.G.lesson&&__lr.G.lesson.k===k,k),'lesson '+(k+1)+' running');
    await solve();
    ok(await waitFor(()=>__lr.G&&__lr.G.over),'lesson '+(k+1)+' lanterns get home');
    if(k===0)await shot('lesson1-done');
    ok(await waitFor(k=>!__lr.G||!__lr.G.lesson||__lr.G.lesson.k!==k,8000,k),'lesson '+(k+1)+' moves on');await pg.waitForTimeout(200);
  }
  ok(await pg.evaluate(()=>PLAY.seenTut),'lessons marked as seen');
  ok(await pg.evaluate(()=>__lr.G&&__lr.G.mode==='village'&&__lr.G.key===1),'after the lessons, river 1 starts');
  /* ---- river 1 with real taps ---- */
  await solve();
  ok(await waitFor(()=>!document.getElementById('endM').hidden),'river 1 end sheet shows');
  await pg.waitForTimeout(500);await shot('end');await fits('end sheet');
  ok(await pg.evaluate(()=>__lr.villageDone().has(1)),'river 1 recorded');
  ok(/River 1 lit/.test(await pg.textContent('#endT')),'end title');
  await tap('#endNext');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>__lr.G&&__lr.G.key===2),'Next river opens river 2');
  /* ---- undo, hint, start over ---- */
  const r0=await pg.evaluate(()=>__lr.G.P.t.map(t=>t.r).join());
  const firstTurn=await pg.evaluate(()=>__lr.G.P.t.findIndex(t=>t.g>=0));
  await tapStone(firstTurn);ok(await pg.evaluate(()=>__lr.G.turns===1),'a tap turns a stone');
  await tap('#gUndo');ok(await pg.evaluate(r0=>__lr.G.P.t.map(t=>t.r).join()===r0&&__lr.G.turns===0,r0),'undo puts it back');
  await tap('#gHint');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__lr.G.hints===1),'hint used');await shot('hint');
  await tapStone(firstTurn);await tap('#gAgain');ok(await pg.evaluate(()=>__lr.G.turns>0),'start over needs a second tap');
  await tap('#gAgain');ok(await pg.evaluate(r0=>__lr.G.P.t.map(t=>t.r).join()===r0&&__lr.G.turns===0,r0),'start over resets the stones');
  /* ---- save and resume after closing the app ---- */
  const taps=await plan();for(const i of taps.slice(0,3))await tapStone(i);
  const mid=await pg.evaluate(()=>({r:__lr.G.P.t.map(t=>t.r).join(),turns:__lr.G.turns}));
  await pg.reload();await pg.waitForTimeout(700);
  ok(await pg.isVisible('#cCont'),'Continue card after reopening');ok(/River 2/.test(await pg.textContent('#cContSub')),'Continue names river 2');
  await tap('#cCont');await pg.waitForTimeout(300);
  ok(await pg.evaluate(mid=>__lr.G&&__lr.G.key===2&&__lr.G.P.t.map(t=>t.r).join()===mid.r&&__lr.G.turns===mid.turns,mid),'river 2 resumes exactly where it was');
  await solve();ok(await waitFor(()=>!document.getElementById('endM').hidden),'river 2 finishes');
  await tap('#endBack');ok(await pg.isVisible('#map'),'Map button opens the village');
  await pg.waitForTimeout(500);await shot('map');await fits('map');
  /* ---- map: open the next river, locked ones stay shut ---- */
  ok(await pg.evaluate(()=>{__lr.openVillage(9);return !__lr.G}),'a locked river does not open');
  /* ---- a two-lantern river: a lantern at home drifts back when its water is broken ---- */
  await pg.evaluate(()=>__lr.openVillage(21,true));await pg.waitForTimeout(300);
  await shot('river21');await fits('river 21');
  for(const i of await plan(0))await tapStone(i);
  ok(await waitFor(()=>__lr.G.lan[0].state==='docked'),'first lantern docks on its own');
  const onCourse=await pg.evaluate(()=>{const P=__lr.G.P;return P.L[0].p.find(i=>P.t[i].g>=0)});
  await tapStone(onCourse);ok(await waitFor(()=>__lr.G.lan[0].state==='back'||__lr.G.lan[0].state==='home',2000),'breaking its water sends the lantern drifting back');
  ok(await waitFor(()=>__lr.G.lan[0].state==='home'),'it drifts all the way home');
  await solve();ok(await waitFor(()=>!document.getElementById('endM').hidden,12000),'river 21 finishes');await tap('#endBack');
  /* ---- tied stones turn together ---- */
  await pg.evaluate(()=>__lr.openVillage(31,true));await pg.waitForTimeout(300);
  const tie=await pg.evaluate(()=>__lr.G.ties[0]);ok(!!tie,'river 31 has tied stones');
  if(tie){const before=await pg.evaluate(t=>t.map(i=>__lr.G.P.t[i].r),tie);await tapStone(tie[0]);const after=await pg.evaluate(t=>t.map(i=>__lr.G.P.t[i].r),tie);ok(after.every((r,k)=>r===(before[k]+1)%4),'tapping one tied stone turns both')}
  await pg.waitForTimeout(300);await shot('river31');
  await tap('#gBack');ok(await pg.isVisible('#map'),'back from a village river goes to the map');
  await tap('#mBack');
  /* ---- daily ---- */
  await tap('#cDaily');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__lr.G&&__lr.G.mode==='daily'),'daily opens');
  await shot('daily');await fits('daily');
  await solve();ok(await waitFor(()=>!document.getElementById('endM').hidden,12000),'daily finishes');
  await tap('#endBack');ok(/Lit today/.test(await pg.textContent('#cDailySub')),'home says the daily is lit');
  /* ---- drift, every size ---- */
  for(const size of['small','large','mixed']){
    await tap('#cDrift');await shot('drift-sheet');await fits('drift sheet');await tap(`#drChips [data-k=${size}]`);await tap('#drGo');await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>__lr.G&&__lr.G.mode==='drift'),'drift '+size+' opens');await shot('drift-'+size);await fits('drift '+size);
    if(size!=='large'){await solve();ok(await waitFor(()=>!document.getElementById('endM').hidden,12000),'drift '+size+' finishes');
      await tap('#endNext');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__lr.G&&__lr.G.mode==='drift'&&__lr.G.turns===0),'Next river makes a new drift river')}
    await tap('#gBack');
  }
  /* ---- styles ---- */
  await pg.evaluate(()=>__lr.openVillage(3,true));await pg.waitForTimeout(200);
  await tap('#gStyle');await shot('style');await fits('style sheet');
  for(const s of['dusk','jade','dawn','bold','night']){await tap(`#stChips [data-k=${s}]`);await pg.waitForTimeout(100);ok(await pg.evaluate(s=>document.body.className==='st-'+s,s),'style '+s);
    if(s!=='night'){await pg.evaluate(()=>document.getElementById('styleM').hidden=true);await pg.waitForTimeout(250);await shot('style-'+s);await tap('#gStyle')}}
  await tap('#styleM [data-close]');await tap('#gBack');await tap('#mBack');
  /* ---- how to play ---- */
  await tap('#hHelp');await pg.waitForTimeout(200);await shot('help');await fits('help');await tap('#helpM [data-close]');
  /* ---- results, CSV, import ---- */
  await tap('#hStats');await shot('stats');await fits('results');
  const n=await pg.evaluate(()=>__lr.RES.size);ok(n>=6,'results recorded: '+n);
  await tap('#csvBtn');const text=await pg.evaluate(()=>document.querySelector('#csvBox textarea').value);
  ok(text.split('\n').length===n+1,'CSV has every result');
  await tap('#resetBtn');await tap('#resetBtn');ok(await pg.evaluate(()=>__lr.RES.size===0),'clear removes results');
  await tap('#impBtn');await pg.fill('#impText',text);await tap('#impGo');ok(await pg.evaluate(n=>__lr.RES.size===n,n),'import brings them all back');
  ok(await pg.evaluate(()=>__lr.villageDone().has(21)),'imported results light the village again');
  await tap('#impBtn');await pg.fill('#impText',text);await tap('#impGo');ok(await pg.evaluate(n=>__lr.RES.size===n,n),'importing twice adds nothing');
  await shot('stats2');
  /* ---- Android back button ---- */
  ok(await pg.evaluate(()=>window.__back()===true),'back from results');ok(await pg.evaluate(()=>window.__back()===false),'back at home leaves');
  /* ---- deep links ---- */
  await pg.evaluate(()=>{location.hash='village'});await pg.waitForTimeout(300);ok(await pg.isVisible('#map'),'#village opens the map');
  // fps on the busiest river
  await pg.evaluate(()=>__lr.openVillage(60,true));await pg.waitForTimeout(400);
  const fps=await pg.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();const f=t=>{n++;if(t-t0<2000)requestAnimationFrame(f);else r(n/((t-t0)/1000))};requestAnimationFrame(f)}));
  console.log('fps on river 60',fps.toFixed(1));ok(fps>40,'smooth: '+fps.toFixed(1)+' fps');
  const ts=await pg.evaluate(()=>DR.geom().ts);console.log('stone size on river 60',ts+'px');ok(ts>=(W<360?36:40),'stones big enough to tap: '+ts);
  await shot('river60');await fits('river 60');
  ok(!errs.length,'no errors: '+errs.join(' | '));
  console.log(fails?`${tag}: ${fails} of ${checks} checks failed`:`${tag}: all ${checks} checks passed`);
  await b.close();process.exit(fails?1:0);
})();
