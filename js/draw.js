/* Lantern River: drawing the river board on a canvas.
   Stones with carved water channels, lit water that runs ahead of each lantern, paper lanterns,
   the spring at the top and the little houses at the bottom. Everything is drawn in code (no image files). */
const DRAW=(()=>{
  const LC=[ // lantern colours: paper, light, symbol
    {name:'Gold',paper:'#ffbf52',light:'#ffe6a3',glow:'255,196,90',dark:'#9a5a00'},
    {name:'Rose',paper:'#ff8ca6',light:'#ffd3dc',glow:'255,140,166',dark:'#a3304d'},
    {name:'Jade',paper:'#62dca8',light:'#c8f7e2',glow:'98,220,168',dark:'#1d7a55'},
    {name:'Sky',paper:'#86c4ff',light:'#d6ebff',glow:'134,196,255',dark:'#2c6aa8'}];
  const THEMES={
    night:{land:['#14203f','#0a1128'],water:['#163a63','#0b2142'],stone:'#343f5f',stoneHi:'#46527a',stoneLo:'#232b45',disc:'#3f4a70',discHi:'#56628e',groove:'#1f5a92',grooveHi:'#4f93d0',fixed:'#2c344f',moss:'#4f7a62',rock:'#56607e',lily:'#3f8a5c',lilyHi:'#68b583',house:'#33395a',houseHi:'#454d75',roof:'#202642',shore:'#1b2a4a',reed:'#2f5a4c',star:'#e9efff',vine:'#6fc08a',ring:'rgba(255,255,255,.2)'},
    dusk:{land:['#3a2347','#1a0f24'],water:['#45306b','#271943'],stone:'#5a4352',stoneHi:'#715868',stoneLo:'#3a2a36',disc:'#664c5d',discHi:'#86697b',groove:'#5a4a9a',grooveHi:'#8f7fd0',fixed:'#4a3644',moss:'#7d8a5a',rock:'#7a6874',lily:'#5f8a4c',lilyHi:'#8ab56b',house:'#4d3448',houseHi:'#674660',roof:'#2e1d30',shore:'#382440',reed:'#55603f',star:'#ffe9f0',vine:'#9fd07a',ring:'rgba(255,255,255,.2)'},
    jade:{land:['#123a33','#071c19'],water:['#125457','#093033'],stone:'#34514a',stoneHi:'#466a61',stoneLo:'#20352f',disc:'#3e5e56',discHi:'#557d73',groove:'#1a7a7a',grooveHi:'#46b0a8',fixed:'#2b443e',moss:'#7aa65a',rock:'#557068',lily:'#3f9a5c',lilyHi:'#70c78a',house:'#2d4a43',houseHi:'#3e6158',roof:'#1a2f2a',shore:'#163a32',reed:'#3a7a52',star:'#e9fff6',vine:'#9ae08a',ring:'rgba(255,255,255,.2)'},
    dawn:{land:['#e9dcc0','#d6c39d'],water:['#8cc6d2','#62a8bb'],stone:'#bfae94',stoneHi:'#dccdb4',stoneLo:'#98856b',disc:'#cdbda3',discHi:'#eadcc6',groove:'#3d8fb0',grooveHi:'#7cc3dc',fixed:'#ad9b80',moss:'#86a55e',rock:'#a89a86',lily:'#5c9a4a',lilyHi:'#86c26a',house:'#a27f61',houseHi:'#bf9878',roof:'#7a4e36',shore:'#cdb88e',reed:'#7d9a52',star:'#ffffff',vine:'#4f8f3a',ring:'rgba(60,40,20,.18)'},
    bold:{land:['#000','#000'],water:['#001a3d','#000d24'],stone:'#9aa0b2',stoneHi:'#c8cbd6',stoneLo:'#5c6274',disc:'#b6bbc9',discHi:'#e4e7ef',groove:'#003a8c',grooveHi:'#2f7fff',fixed:'#6f7588',moss:'#4caf50',rock:'#9aa0b2',lily:'#2e9e4f',lilyHi:'#5fd17e',house:'#3a3f55',houseHi:'#555c7a',roof:'#1c2030',shore:'#111',reed:'#2e7d4f',star:'#fff',vine:'#7cff8a',ring:'rgba(0,0,0,.3)'}
  };

  function make(cv){
    const x=cv.getContext('2d');
    let T=THEMES.night,P=null,dpr=1,W=0,H=0,ts=40,ox=0,oy=0,stat=null,showSym=true;
    const g={}; // geometry
    const flies=Array.from({length:9},(_,i)=>({x:Math.random(),y:Math.random(),p:Math.random()*7,s:.3+Math.random()*.5,i}));

    function setStyle(name){T=THEMES[name]||THEMES.night;stat=null}
    function setSymbols(on){showSym=on;stat=null}
    function setPuzzle(p){P=p;layout()}
    function layout(){
      dpr=Math.min(3,window.devicePixelRatio||1);
      const r=cv.getBoundingClientRect();W=Math.max(10,r.width);H=Math.max(10,r.height);
      cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
      if(!P){stat=null;return}
      const cols=P.w+.9,rows=P.h+2.55;
      ts=Math.floor(Math.min(W/cols,H/rows,96));
      ox=Math.round((W-ts*P.w)/2);
      const used=ts*rows;oy=Math.round((H-used)/2+ts*1.0);
      Object.assign(g,{ts,ox,oy,W,H});
      stat=null;
    }
    // grid units -> css px
    const px=(u,v)=>[ox+u*ts,oy+v*ts];

    /* ---------- the parts ---------- */
    function rr(c,a,b,w,h,r){c.beginPath();c.roundRect(a,b,w,h,r)}
    function stoneBase(c,a,b,s,fixed){
      const i=s*.05,r=s*.2;
      c.fillStyle='rgba(0,0,0,.28)';rr(c,a+i,b+i+s*.04,s-2*i,s-2*i,r);c.fill();
      const gr=c.createLinearGradient(a,b,a,b+s);gr.addColorStop(0,fixed?T.fixed:T.stoneHi);gr.addColorStop(1,fixed?T.fixed:T.stone);
      c.fillStyle=gr;rr(c,a+i,b+i,s-2*i,s-2*i,r);c.fill();
    }
    // the carved channel of a stone, centred at 0,0 (size s), for open-sides mask m
    function groovePath(c,m,s,kind){
      const h=s/2;c.beginPath();
      if(kind==='X'){c.moveTo(0,-h);c.lineTo(0,h);c.moveTo(-h,0);c.lineTo(h,0);return}
      const sides=[0,1,2,3].filter(d=>m&(1<<d));if(sides.length<2)return;
      const[a,b]=sides;const mid=d=>[[0,-h],[h,0],[0,h],[-h,0]][d];
      if((a+2)%4===b){c.moveTo(...mid(a));c.lineTo(...mid(b));return}
      // bend: quarter circle around the shared corner
      const cx=(RIVER.DX[a]+RIVER.DX[b])*h,cy=(RIVER.DY[a]+RIVER.DY[b])*h;
      const ang=p=>Math.atan2(p[1]-cy,p[0]-cx);const p1=mid(a),p2=mid(b);
      let a1=ang(p1),a2=ang(p2),d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
      c.moveTo(...p1);c.arc(cx,cy,h,a1,a1+d,d<0);
    }
    function groove(c,m,s,kind){
      c.lineCap='butt';
      groovePath(c,m,s,kind);c.strokeStyle=T.stoneLo;c.lineWidth=s*.42;c.stroke();
      groovePath(c,m,s,kind);c.strokeStyle=T.groove;c.lineWidth=s*.34;c.stroke();
      c.save();c.translate(-s*.025,-s*.03);groovePath(c,m,s,kind);c.strokeStyle=T.grooveHi;c.globalAlpha=.55;c.lineWidth=s*.1;c.stroke();c.restore();
      if(kind==='X'){ // a little plank where the channels cross
        c.fillStyle=T.stoneLo;c.fillRect(-s*.2,-s*.2,s*.4,s*.4);c.fillStyle=T.groove;c.fillRect(-s*.17,-s*.17,s*.34,s*.34);
        c.strokeStyle=T.grooveHi;c.globalAlpha=.5;c.lineWidth=s*.04;c.strokeRect(-s*.13,-s*.13,s*.26,s*.26);c.globalAlpha=1;
      }
    }
    // a stone that turns: a round disc set in the square stone
    function disc(c,s){
      const r=s*.43;const gr=c.createRadialGradient(-r*.35,-r*.45,r*.1,0,0,r);gr.addColorStop(0,T.discHi);gr.addColorStop(1,T.disc);
      c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();
      c.strokeStyle=T.ring;c.lineWidth=Math.max(1.5,s*.045);c.beginPath();c.arc(0,0,r,0,7);c.stroke();
      // four small notches round the rim: this stone turns
      c.fillStyle=T.ring;for(let k=0;k<4;k++){const a=Math.PI/4+k*Math.PI/2;c.beginPath();c.arc(Math.cos(a)*r*.86,Math.sin(a)*r*.86,s*.025,0,7);c.fill()}
    }
    function rock(c,s){c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(s*.03,s*.08,s*.3,s*.22,0,0,7);c.fill();
      const gr=c.createRadialGradient(-s*.1,-s*.12,s*.03,0,0,s*.32);gr.addColorStop(0,T.stoneHi);gr.addColorStop(1,T.rock);c.fillStyle=gr;c.beginPath();c.ellipse(0,0,s*.3,s*.22,-.2,0,7);c.fill()}
    function lily(c,s,t){c.save();c.rotate(t);c.fillStyle=T.lily;c.beginPath();c.moveTo(0,0);c.arc(0,0,s*.28,.35,Math.PI*2-.05);c.closePath();c.fill();
      c.strokeStyle=T.lilyHi;c.lineWidth=s*.02;c.beginPath();for(let k=0;k<5;k++){const a=.6+k*1.1;c.moveTo(0,0);c.lineTo(Math.cos(a)*s*.24,Math.sin(a)*s*.24)}c.stroke();c.restore();
      c.fillStyle='#f6d7e6';for(let k=0;k<5;k++){const a=k*1.256;c.beginPath();c.ellipse(s*.1+Math.cos(a)*s*.05,-s*.08+Math.sin(a)*s*.05,s*.045,s*.025,a,0,7);c.fill()}c.fillStyle='#ffd86b';c.beginPath();c.arc(s*.1,-s*.08,s*.03,0,7);c.fill()}
    function symbol(c,k,r,col){
      c.fillStyle=col;c.beginPath();
      if(k===0)c.arc(0,0,r*.8,0,7);
      else if(k===1){c.moveTo(0,-r);c.lineTo(r*.8,0);c.lineTo(0,r);c.lineTo(-r*.8,0)}
      else if(k===2){c.moveTo(0,-r*.9);c.lineTo(r*.9,r*.7);c.lineTo(-r*.9,r*.7)}
      else{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}}
      c.closePath();c.fill();
    }
    // a paper lantern centred at 0,0, size s (height), lit 0..1
    function lantern(c,ci,s,lit=1,glowA=1){
      const L=LC[ci],w=s*.62,h=s*.7;
      if(glowA>0){const gr=c.createRadialGradient(0,0,s*.1,0,0,s*1.15);gr.addColorStop(0,`rgba(${L.glow},${.55*glowA*lit})`);gr.addColorStop(1,`rgba(${L.glow},0)`);c.fillStyle=gr;c.fillRect(-s*1.2,-s*1.2,s*2.4,s*2.4)}
      // reflection
      c.globalAlpha=.25*lit;c.fillStyle=L.paper;c.beginPath();c.ellipse(0,h*.75,w*.45,h*.12,0,0,7);c.fill();c.globalAlpha=1;
      // body
      const gr=c.createRadialGradient(-w*.1,-h*.05,s*.04,0,0,w*.7);gr.addColorStop(0,lit>.3?L.light:L.paper);gr.addColorStop(1,L.paper);
      c.fillStyle=gr;c.beginPath();c.ellipse(0,0,w/2,h/2,0,0,7);c.fill();
      c.strokeStyle=L.dark;c.globalAlpha=.35;c.lineWidth=Math.max(1,s*.025);
      for(const k of[-.28,0,.28]){c.beginPath();c.ellipse(0,0,w/2*Math.abs(k)*2.2||.01,h/2,0,0,7);c.stroke()}
      c.globalAlpha=1;
      c.fillStyle='#3a2a20';rr(c,-w*.28,-h/2-s*.06,w*.56,s*.1,s*.03);c.fill();rr(c,-w*.24,h/2-s*.04,w*.48,s*.09,s*.03);c.fill();
      if(showSym){c.save();c.translate(0,h*.04);symbol(c,ci,s*.11,L.dark);c.globalAlpha=1;c.restore()}
    }
    function house(c,s,ci,lit,t){
      const w=s*.78,h=s*.5;
      c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-w/2+s*.04,-h+s*.04,w,h);
      const gr=c.createLinearGradient(0,-h,0,0);gr.addColorStop(0,T.houseHi);gr.addColorStop(1,T.house);
      c.fillStyle=gr;c.fillRect(-w/2,-h,w,h);
      c.fillStyle=T.roof;c.beginPath();c.moveTo(-w/2-s*.08,-h);c.lineTo(0,-h-s*.32);c.lineTo(w/2+s*.08,-h);c.closePath();c.fill();
      // door and windows: lit when its lantern is home
      const L=LC[ci],k=lit;
      const win=(a,b,ww,hh)=>{c.fillStyle=k>0?`rgba(${L.glow},${.35+.65*k})`:'rgba(0,0,0,.45)';c.fillRect(a,b,ww,hh)};
      win(-w*.38,-h*.72,w*.22,h*.3);win(w*.16,-h*.72,w*.22,h*.3);
      c.fillStyle=k>0?`rgba(${L.glow},${.25+.5*k})`:'rgba(0,0,0,.5)';rr(c,-w*.11,-h*.62,w*.22,h*.62,[s*.06,s*.06,0,0]);c.fill();
      if(k>0){const gr2=c.createRadialGradient(0,-h*.4,0,0,-h*.4,s*.9);gr2.addColorStop(0,`rgba(${L.glow},${.32*k})`);gr2.addColorStop(1,`rgba(${L.glow},0)`);c.fillStyle=gr2;c.fillRect(-s,-h*.4-s,s*2,s*2)}
      // a small flag in the lantern's colour so you know whose house it is
      c.save();c.translate(w/2+s*.02,-h-s*.02);c.strokeStyle='#2a1d14';c.lineWidth=Math.max(1,s*.025);c.beginPath();c.moveTo(0,0);c.lineTo(0,-s*.34);c.stroke();
      const wv=Math.sin(t*2+ci)*s*.02;c.fillStyle=L.paper;c.beginPath();c.moveTo(0,-s*.34);c.lineTo(s*.2,-s*.29+wv);c.lineTo(0,-s*.22);c.closePath();c.fill();
      if(showSym){c.translate(s*.07,-s*.285);symbol(c,ci,s*.04,L.dark)}c.restore();
    }

    /* ---------- the still parts, painted once ---------- */
    function paintStatic(){
      const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const s=c.getContext('2d');s.scale(dpr,dpr);
      const gr=s.createLinearGradient(0,0,0,H);gr.addColorStop(0,T.land[0]);gr.addColorStop(1,T.land[1]);s.fillStyle=gr;s.fillRect(0,0,W,H);
      // stars over the land
      const R=RIVER.rng('stars'+W+'x'+H);s.fillStyle=T.star;
      for(let i=0;i<60;i++){s.globalAlpha=.15+R()*.45;s.beginPath();s.arc(R()*W,R()*H,R()*1.2+.3,0,7);s.fill()}s.globalAlpha=1;
      if(!P){stat=c;return}
      const[gx,gy]=px(0,0),gw=P.w*ts,gh=P.h*ts;
      // the river: wider than the stones, flowing from the spring to the village
      const wg=s.createLinearGradient(0,gy-ts,0,gy+gh+ts);wg.addColorStop(0,T.water[0]);wg.addColorStop(1,T.water[1]);
      s.fillStyle='rgba(0,0,0,.25)';rr(s,gx-ts*.32,gy-ts*.18,gw+ts*.64,gh+ts*.5,ts*.4);s.fill();
      s.fillStyle=wg;rr(s,gx-ts*.3,gy-ts*.25,gw+ts*.6,gh+ts*.5,ts*.4);s.fill();
      // spring pools for each lantern
      for(const L of P.L){const[a,b]=px(L.sx+.5,-.55);s.fillStyle=wg;rr(s,a-ts*.34,b-ts*.3,ts*.68,ts*.9,ts*.3);s.fill();
        for(const k of[-1,1]){s.fillStyle=T.stoneLo;s.beginPath();s.ellipse(a+k*ts*.4,b-ts*.12,ts*.1,ts*.08,0,0,7);s.fill();s.beginPath();s.ellipse(a+k*ts*.42,b+ts*.12,ts*.08,ts*.07,0,0,7);s.fill()}}
      // canals to the houses
      for(const L of P.L){const[a,b]=px(L.dx+.5,P.h);s.fillStyle=wg;s.fillRect(a-ts*.2,b-ts*.1,ts*.4,ts*.55)}
      // reeds along the banks
      s.strokeStyle=T.reed;s.lineCap='round';s.lineWidth=Math.max(1,ts*.03);
      for(let i=0;i<P.h*2;i++)for(const side of[-1,1]){const yy=gy+(i+.5)*ts/2+R()*6,xx=side<0?gx-ts*.36-R()*ts*.08:gx+gw+ts*.36+R()*ts*.08;
        for(let k=0;k<3;k++){s.beginPath();s.moveTo(xx+k*2*side,yy);s.quadraticCurveTo(xx+k*2*side+side*ts*.04,yy-ts*.12,xx+k*3*side+side*ts*.07,yy-ts*.2-R()*ts*.06);s.stroke()}}
      // the shore along the village
      const[sa,sb]=px(-.45,P.h+.42);s.fillStyle=T.shore;rr(s,sa,sb,ts*(P.w+.9),ts*1.2,ts*.2);s.fill();
      for(const L of P.L){const[a,b]=px(L.dx+.5,P.h+.42);s.fillStyle=wg;s.fillRect(a-ts*.2,b-1,ts*.4,ts*.22)}
      // set stones, crossings, rocks, lilies, open water
      P.t.forEach((t,i)=>{
        const xx=i%P.w,yy=(i/P.w)|0,[a,b]=px(xx,yy);
        if(t.k==='W')return;
        s.save();s.translate(a+ts/2,b+ts/2);
        if(t.k==='R')rock(s,ts);
        else if(t.k==='L')lily(s,ts,R()*6);
        else if(t.g<0){
          s.translate(-ts/2,-ts/2);stoneBase(s,0,0,ts,true);s.translate(ts/2,ts/2);
          s.fillStyle=T.moss;s.globalAlpha=.6;for(let k=0;k<4;k++){s.beginPath();s.arc((R()-.5)*ts*.7,(R()-.5)*ts*.7,ts*(.02+R()*.03),0,7);s.fill()}s.globalAlpha=1;
          groove(s,RIVER.mask(t),ts,t.k);
        }else{s.translate(-ts/2,-ts/2);stoneBase(s,0,0,ts,false)}
        s.restore();
      });
      stat=c;
    }

    /* ---------- where things are ---------- */
    // polyline of a lantern's course in grid units: spring, every channel it passes, then the house if it gets there
    function course(L,tr,toHouse){
      const pts=[[L.sx+.5,-.55],[L.sx+.5,0]],stepAt=[];
      for(const st of tr.path){stepAt.push(pts.length-1);
        const cx=st.x+.5,cy=st.y+.5,mid=d=>[cx+RIVER.DX[d]*.5,cy+RIVER.DY[d]*.5];
        if(st.ex===(st.en+2)%4){pts.push([cx,cy],mid(st.ex));continue}
        const kx=cx+(RIVER.DX[st.en]+RIVER.DX[st.ex])*.5,ky=cy+(RIVER.DY[st.en]+RIVER.DY[st.ex])*.5;
        const a1=Math.atan2(mid(st.en)[1]-ky,mid(st.en)[0]-kx);let d=Math.atan2(mid(st.ex)[1]-ky,mid(st.ex)[0]-kx)-a1;
        while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
        for(let k=1;k<=6;k++){const a=a1+d*k/6;pts.push([kx+Math.cos(a)*.5,ky+Math.sin(a)*.5])}
      }
      if(toHouse&&tr.end==='dock'){const last=pts[pts.length-1];pts.push([last[0],P.h+.55])}
      const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
      return{pts,cum,len:cum[cum.length-1],steps:stepAt.map(i=>cum[i])};
    }
    function at(C,s){
      s=Math.max(0,Math.min(C.len,s));let i=1;while(i<C.cum.length-1&&C.cum[i]<s)i++;
      const a=C.pts[i-1],b=C.pts[i],f=(s-C.cum[i-1])/((C.cum[i]-C.cum[i-1])||1);
      return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[1]-a[1],b[0]-a[0])];
    }
    function strokeTo(c,C,upto){
      c.beginPath();const p0=px(...C.pts[0]);c.moveTo(...p0);
      for(let i=1;i<C.pts.length;i++){
        if(C.cum[i]<=upto){c.lineTo(...px(...C.pts[i]));continue}
        const p=at(C,upto);c.lineTo(...px(p[0],p[1]));break;
      }
    }
    function hit(cx,cy){
      if(!P)return -1;const r=cv.getBoundingClientRect();const u=(cx-r.left-ox)/ts,v=(cy-r.top-oy)/ts;
      if(u<0||v<0||u>=P.w||v>=P.h)return -1;return Math.floor(v)*P.w+Math.floor(u);
    }

    /* ---------- every frame ---------- */
    // S: {lan:[{c,state,C(course),s,lit:{C,len}}], spin:Map(tileIndex->extra angle), glow:tileIndex hint, tNow, done}
    function frame(S,t){
      if(!stat)paintStatic();
      x.setTransform(1,0,0,1,0,0);x.drawImage(stat,0,0);x.setTransform(dpr,0,0,dpr,0,0);
      if(!P)return;
      // gentle ripples on the water
      x.strokeStyle='rgba(255,255,255,.05)';x.lineWidth=1;
      for(let i=0;i<P.w*P.h/3;i++){const u=((i*.618)%1)*P.w,v=(((i*.37+t*.05)%1))*(P.h+.4)-.2;const[a,b]=px(u,v);x.beginPath();x.moveTo(a-ts*.12,b);x.quadraticCurveTo(a,b-2,a+ts*.12,b);x.stroke()}
      // stones that turn
      P.t.forEach((tt,i)=>{
        if(tt.g<0||!tt.m)return;const xx=i%P.w,yy=(i/P.w)|0,[a,b]=px(xx+.5,yy+.5);
        x.save();x.translate(a,b);
        x.save();x.translate(-ts/2,-ts/2);stoneBase(x,0,0,ts,false);x.restore();
        const sp=S.spin&&S.spin.get(i)||0;
        x.rotate(-sp*Math.PI/2);disc(x,ts);
        groove(x,RIVER.mask(tt),ts*.92,tt.k);
        x.restore();
        if(S.glow===i){const k=.5+.5*Math.sin(t*5);x.strokeStyle=`rgba(255,240,180,${.45+.45*k})`;x.lineWidth=3;x.beginPath();x.arc(a,b,ts*.47,0,7);x.stroke()}
      });
      // tied stones: a vine between them
      if(S.ties)for(const[a,b]of S.ties){const[p,q]=px((a%P.w)+.5,((a/P.w)|0)+.5),[u,v]=px((b%P.w)+.5,((b/P.w)|0)+.5);
        const mx=(p+u)/2,my=(q+v)/2;x.strokeStyle=T.vine;x.lineWidth=Math.max(2,ts*.06);x.lineCap='round';
        x.beginPath();x.moveTo(p,q);x.quadraticCurveTo(mx+(v-q)*.18,my-(u-p)*.18,u,v);x.stroke();
        x.fillStyle=T.vine;for(const f of[.35,.65]){const lx=p+(u-p)*f+(v-q)*.1,ly=q+(v-q)*f-(u-p)*.1;x.beginPath();x.ellipse(lx,ly,ts*.07,ts*.035,Math.atan2(v-q,u-p)+(f<.5?.8:-.8),0,7);x.fill()}
        for(const[cx,cy]of[[p,q],[u,v]]){x.beginPath();x.arc(cx,cy,ts*.07,0,7);x.fill()}}
      // lit water running ahead of each lantern
      x.lineCap='round';x.lineJoin='round';
      for(const l of S.lan){if(!l.lit||l.lit.len<=0)continue;const L=LC[l.c];
        x.globalAlpha=.35;strokeTo(x,l.lit.C,l.lit.len);x.strokeStyle=`rgb(${L.glow})`;x.lineWidth=ts*.36;x.stroke();
        x.globalAlpha=.85;strokeTo(x,l.lit.C,l.lit.len);x.strokeStyle=L.paper;x.lineWidth=ts*.16;x.stroke();
        x.globalAlpha=.9;x.setLineDash([ts*.12,ts*.28]);x.lineDashOffset=-t*ts*.9;strokeTo(x,l.lit.C,l.lit.len);x.strokeStyle=L.light;x.lineWidth=ts*.06;x.stroke();x.setLineDash([]);
        x.globalAlpha=1;
        // a soft glimmer at the front of the light
        const f=at(l.lit.C,l.lit.len),[fa,fb]=px(f[0],f[1]);const gr=x.createRadialGradient(fa,fb,0,fa,fb,ts*.45);gr.addColorStop(0,`rgba(${L.glow},.5)`);gr.addColorStop(1,`rgba(${L.glow},0)`);x.fillStyle=gr;x.fillRect(fa-ts*.5,fb-ts*.5,ts,ts);
      }
      // houses
      const homes=new Set(S.lan.filter(l=>l.state==='docked').map(l=>l.i));
      P.L.forEach((L,i)=>{const[a,b]=px(L.dx+.5,P.h+1.45);x.save();x.translate(a,b);house(x,ts,L.c,homes.has(i)?Math.min(1,(t-(S.lan[i].since||0))*2):0,t);x.restore()});
      // lanterns
      for(const l of S.lan){
        let u,v;
        if(l.state==='home'){u=P.L[l.i].sx+.5;v=-.55}
        else if(l.state==='docked'){u=P.L[l.i].dx+.5;v=P.h+.5}
        else{const p=at(l.C,l.s);u=p[0];v=p[1]}
        const bob=Math.sin(t*1.6+l.i*2)*.05,sway=Math.sin(t*1.1+l.i)*.06;
        const[a,b]=px(u,v+bob);x.save();x.translate(a,b);x.rotate(sway+(l.bump?Math.sin(l.bump*30)*.25*l.bump:0));lantern(x,l.c,ts*.66,1,1);x.restore();
      }
      // fireflies
      for(const f of flies){const u=(f.x+Math.sin(t*f.s+f.p)*.05)*W,v=(f.y+Math.cos(t*f.s*.8+f.p)*.04)*H,k=.5+.5*Math.sin(t*2*f.s+f.p*3);
        x.fillStyle=`rgba(255,236,150,${.15+.5*k})`;x.beginPath();x.arc(u,v,1.2+k,0,7);x.fill()}
    }

    // A single picture for icons and the home screen
    function scene(c,Wd,Hd,t,opts={}){
      const s=c;s.save();
      const gr=s.createLinearGradient(0,0,0,Hd);gr.addColorStop(0,T.land[0]);gr.addColorStop(1,T.land[1]);s.fillStyle=gr;s.fillRect(0,0,Wd,Hd);
      const R=RIVER.rng('scene');s.fillStyle=T.star;for(let i=0;i<40;i++){s.globalAlpha=.2+R()*.5;s.beginPath();s.arc(R()*Wd,R()*Hd*.6,R()*1.1+.3,0,7);s.fill()}s.globalAlpha=1;
      // river
      const wg=s.createLinearGradient(0,0,0,Hd);wg.addColorStop(0,T.water[0]);wg.addColorStop(1,T.water[1]);
      s.fillStyle=wg;s.beginPath();
      const band=y=>Wd*.5+Math.sin(y/Hd*3.2+.6)*Wd*.14;const hw=y=>Wd*(.13+.12*y/Hd);
      s.moveTo(band(0)-hw(0),0);for(let y=0;y<=Hd;y+=4)s.lineTo(band(y)-hw(y),y);for(let y=Hd;y>=0;y-=4)s.lineTo(band(y)+hw(y),y);s.closePath();s.fill();
      s.strokeStyle='rgba(255,255,255,.08)';s.lineWidth=1;for(let i=0;i<14;i++){const y=(i/14*Hd+t*8)%Hd,cx=band(y);s.beginPath();s.moveTo(cx-hw(y)*.5,y);s.quadraticCurveTo(cx,y-2,cx+hw(y)*.4,y);s.stroke()}
      // lanterns on the water
      const n=opts.n||3;for(let k=0;k<n;k++){const y=((k+.6)/n*Hd*.9+(opts.drift?t*6:0))%Hd,cx=band(y)+Math.sin(k*2.3)*hw(y)*.4;
        s.save();s.translate(cx,y+Math.sin(t*1.6+k)*2);s.rotate(Math.sin(t+k)*.06);lantern(s,k%4,Math.min(Wd,Hd)*(opts.size||.2),1,1);s.restore()}
      s.restore();
    }

    // little pictures for the how-to sheet and the mode cards (size s, drawn at 0,0)
    function mini(c,kind,s,t=0){
      c.save();const bg=c.createLinearGradient(0,0,0,s);bg.addColorStop(0,T.water[0]);bg.addColorStop(1,T.water[1]);c.fillStyle=bg;c.fillRect(0,0,s,s);
      if(kind==='turn'){c.translate(s/2,s/2);c.save();c.translate(-s*.4,-s*.4);stoneBase(c,0,0,s*.8,false);c.restore();disc(c,s*.8);groove(c,6,s*.74,'B');
        c.strokeStyle='#fff';c.lineWidth=s*.05;c.beginPath();c.arc(0,0,s*.44,-2.4,-1.0);c.stroke();c.fillStyle='#fff';c.beginPath();const a=-1.0,r=s*.44;c.moveTo(Math.cos(a)*r+s*.08,Math.sin(a)*r);c.lineTo(Math.cos(a)*r-s*.04,Math.sin(a)*r-s*.08);c.lineTo(Math.cos(a)*r-s*.04,Math.sin(a)*r+s*.08);c.fill()}
      else if(kind==='lit'){c.translate(s/2,s/2);c.save();c.translate(-s*.4,-s*.4);stoneBase(c,0,0,s*.8,false);c.restore();disc(c,s*.8);groove(c,5,s*.74,'S');
        const L=LC[0];c.lineCap='round';c.strokeStyle=`rgba(${L.glow},.45)`;c.lineWidth=s*.26;c.beginPath();c.moveTo(0,-s*.37);c.lineTo(0,s*.1);c.stroke();c.strokeStyle=L.paper;c.lineWidth=s*.11;c.stroke();
        c.translate(0,-s*.28);lantern(c,0,s*.42,1,.8)}
      else if(kind==='home'){c.translate(s/2,s*.86);house(c,s*.85,1,1,t);c.translate(-s*.22,-s*.14);lantern(c,1,s*.36,1,.6)}
      else if(kind==='tie'){for(const k of[-1,1]){c.save();c.translate(s/2+k*s*.24,s/2);disc(c,s*.5);groove(c,k<0?3:12,s*.46,'B');c.restore()}
        c.strokeStyle=T.vine;c.lineWidth=s*.06;c.lineCap='round';c.beginPath();c.moveTo(s*.26,s/2);c.quadraticCurveTo(s/2,s*.36,s*.74,s/2);c.stroke()}
      else if(kind==='village'){c.fillStyle=T.land[1];c.fillRect(0,s*.55,s,s*.45);c.translate(s*.3,s*.8);house(c,s*.5,0,1,t);c.translate(s*.42,-s*.08);house(c,s*.38,2,1,t)}
      else if(kind==='daily'){c.fillStyle='#f4f1dc';c.beginPath();c.arc(s*.68,s*.3,s*.16,0,7);c.fill();c.fillStyle=T.water[0];c.beginPath();c.arc(s*.75,s*.25,s*.14,0,7);c.fill();c.translate(s*.38,s*.6);lantern(c,0,s*.5,1,.9)}
      else if(kind==='drift'){for(let k=0;k<3;k++){c.save();c.translate(s*(.25+k*.25),s*(.35+(k%2)*.3)+Math.sin(t*1.5+k)*s*.03);lantern(c,[3,1,2][k],s*.32,1,.7);c.restore()}}
      else{c.translate(s/2,s*.52);lantern(c,0,s*.6,1,1)}
      c.restore();
    }

    return{mini,setStyle,setSymbols,setPuzzle,layout,frame,hit,course,at,lantern,house,scene,geom:()=>({...g}),get T(){return T},LC};
  }
  return{make,LC,THEMES};
})();
