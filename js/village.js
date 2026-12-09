/* Lantern River: the night map of the village. The river winds down from the hills to the harbour.
   Every river you finish lights a house beside it; finishing a district lights its landmark.
   Drawn in code, one canvas per district so it scrolls smoothly. */
const VILLAGE=(()=>{
  const D=[
    {name:'Willow Bank',mark:'willow'},
    {name:'Mill Lane',mark:'mill'},
    {name:'Two Bridges',mark:'bridges'},
    {name:'Lantern Market',mark:'market'},
    {name:'Bell Tower',mark:'tower'},
    {name:'Harbour Lights',mark:'harbour'}];
  const PER=10;
  const districtOf=n=>Math.floor((n-1)/PER);

  // layout for a district canvas of width w (css px)
  function geo(w){
    const h=Math.round(Math.max(620,Math.min(900,w*1.75))),top=150;
    const band=(gy)=>w*.5+Math.sin(gy/h*Math.PI*1.15+.8)*w*.2+Math.sin(gy/h*Math.PI*.37)*w*.06;
    const hw=w*.075;
    const nodes=[];
    for(let k=0;k<PER;k++){const y=top+(k+.5)*(h-top-20)/PER;nodes.push({k,y})}
    return{w,h,top,band,hw,nodes};
  }

  function make(cv,di){
    const x=cv.getContext('2d');let G=null,dpr=1,stat=null,T=null,last={};
    function layout(){
      dpr=Math.min(3,window.devicePixelRatio||1);const w=cv.clientWidth||340;G=geo(w);
      cv.style.height=G.h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(G.h*dpr);stat=null;
      G.nodes.forEach(nd=>{const gy=di*G.h+nd.y;nd.x=G.band(gy)+(nd.k%2?1:-1)*G.hw*.15;nd.side=(nd.k%2?1:-1)*(G.band(gy)>w*.5?-1:1);
        nd.hx=Math.max(34,Math.min(w-34,nd.x+nd.side*(G.hw+w*.17)))});
    }
    // still parts: land, river, stars
    function paint(theme){
      T=theme;const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const s=c.getContext('2d');s.scale(dpr,dpr);
      const{w,h,band,hw}=G;
      const gr=s.createLinearGradient(0,0,0,h);gr.addColorStop(0,T.land[0]);gr.addColorStop(1,T.land[1]);s.fillStyle=gr;s.fillRect(0,0,w,h);
      const R=RIVER.rng('map'+di);
      s.fillStyle=T.star;for(let i=0;i<50;i++){s.globalAlpha=.1+R()*.4;s.beginPath();s.arc(R()*w,R()*h,R()*1.1+.3,0,7);s.fill()}s.globalAlpha=1;
      if(di===0){ // hills and the moon at the top of the map
        s.fillStyle='rgba(255,255,255,.08)';s.beginPath();s.arc(w*.88,40,30,0,7);s.fill();s.fillStyle='#f4f1dc';s.beginPath();s.arc(w*.88,40,17,0,7);s.fill();
        s.fillStyle=T.land[1];s.beginPath();s.moveTo(0,110);s.quadraticCurveTo(w*.25,30,w*.5,95);s.quadraticCurveTo(w*.75,40,w,105);s.lineTo(w,140);s.lineTo(0,140);s.fill();
      }
      // gardens and paths
      s.fillStyle=T.reed;s.globalAlpha=.14;for(let i=0;i<26;i++){const yy=R()*h,xx=R()*w;s.beginPath();s.ellipse(xx,yy,8+R()*14,5+R()*8,0,0,7);s.fill()}s.globalAlpha=1;
      // river
      const wg=s.createLinearGradient(0,0,0,h);wg.addColorStop(0,T.water[0]);wg.addColorStop(1,T.water[1]);
      const gy=y=>di*h+y;
      s.fillStyle=T.shore;s.beginPath();s.moveTo(band(gy(0))-hw-5,0);for(let y=0;y<=h;y+=6)s.lineTo(band(gy(y))-hw-5,y);for(let y=h;y>=0;y-=6)s.lineTo(band(gy(y))+hw+5,y);s.closePath();s.fill();
      s.fillStyle=wg;s.beginPath();s.moveTo(band(gy(0))-hw,0);for(let y=0;y<=h;y+=6)s.lineTo(band(gy(y))-hw,y);for(let y=h;y>=0;y-=6)s.lineTo(band(gy(y))+hw,y);s.closePath();s.fill();
      // little paths from each house to the river
      s.strokeStyle=T.shore;s.lineWidth=5;s.lineCap='round';
      for(const nd of G.nodes){s.beginPath();s.moveTo(nd.hx,nd.y+8);s.lineTo(nd.x,nd.y);s.stroke()}
      stat=c;
    }
    function houseAt(s,xx,yy,sz,lit,k,t){
      const w=sz,h=sz*.62;s.save();s.translate(xx,yy);
      s.fillStyle='rgba(0,0,0,.3)';s.fillRect(-w/2+3,-h+3,w,h);
      s.fillStyle=lit?T.houseHi:T.house;s.fillRect(-w/2,-h,w,h);
      const roofs=['#6b3a2e','#3f4f6b','#5a4a2e','#4a2f4f',T.roof];s.fillStyle=lit?roofs[k%5]:T.roof;
      s.beginPath();s.moveTo(-w/2-4,-h);s.lineTo(0,-h-sz*.42);s.lineTo(w/2+4,-h);s.closePath();s.fill();
      const fl=lit?.85+.15*Math.sin(t*2+k):0;
      s.fillStyle=lit?`rgba(255,214,120,${fl})`:'rgba(0,0,0,.45)';
      s.fillRect(-w*.34,-h*.75,w*.2,h*.3);s.fillRect(w*.14,-h*.75,w*.2,h*.3);s.fillRect(-w*.09,-h*.5,w*.18,h*.5);
      if(lit){const g=s.createRadialGradient(0,-h*.4,0,0,-h*.4,sz*1.2);g.addColorStop(0,'rgba(255,200,100,.22)');g.addColorStop(1,'rgba(255,200,100,0)');s.fillStyle=g;s.fillRect(-sz*1.2,-h*.4-sz*1.2,sz*2.4,sz*2.4)}
      s.restore();
    }
    function landmark(s,t,lit){
      const{w}=G,m=D[di].mark,glow=(a,b,r,al)=>{const g=s.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,`rgba(255,205,110,${al})`);g.addColorStop(1,'rgba(255,205,110,0)');s.fillStyle=g;s.fillRect(a-r,b-r,r*2,r*2)};
      const bx=G.band(di*G.h+80),side=bx>w*.5?-1:1,lx=Math.max(70,Math.min(w-70,bx+side*w*.3)),ly=120;
      const dim=lit?1:.55;s.save();s.globalAlpha=dim;
      if(m==='willow'){
        s.fillStyle='#3a2a20';s.fillRect(lx-5,ly-50,10,50);s.strokeStyle=lit?'#6fb07a':'#3d5e48';s.lineWidth=2;
        for(let i=0;i<16;i++){const a=lx-40+i*5.3,sw=Math.sin(t*.8+i)*3;s.beginPath();s.moveTo(lx,ly-58);s.quadraticCurveTo(a,ly-80,a+sw,ly-10-(i%3)*6);s.stroke()}
        if(lit)for(let i=0;i<9;i++){const a=lx-34+i*8.5,b=ly-30+Math.sin(i)*8;glow(a,b,10,.5);s.fillStyle='#ffe2a0';s.beginPath();s.arc(a,b,2,0,7);s.fill()}
      }else if(m==='mill'){
        s.fillStyle=T.houseHi;s.fillRect(lx-26,ly-46,40,46);s.fillStyle=T.roof;s.beginPath();s.moveTo(lx-30,ly-46);s.lineTo(lx-6,ly-70);s.lineTo(lx+18,ly-46);s.fill();
        s.save();s.translate(lx+24*side,ly-20);s.rotate(lit?t*.6:0);s.strokeStyle='#8a6a4a';s.lineWidth=3;s.beginPath();s.arc(0,0,20,0,7);s.stroke();
        for(let i=0;i<8;i++){s.rotate(Math.PI/4);s.beginPath();s.moveTo(0,0);s.lineTo(0,20);s.stroke()}s.restore();
        if(lit){glow(lx-6,ly-25,34,.45);s.fillStyle='#ffd67a';s.fillRect(lx-16,ly-34,10,12)}
      }else if(m==='bridges'){
        for(const yy of[60,125]){const cx=G.band(di*G.h+yy);s.strokeStyle='#8a6a4a';s.lineWidth=7;s.beginPath();s.moveTo(cx-G.hw-14,yy+6);s.quadraticCurveTo(cx,yy-24,cx+G.hw+14,yy+6);s.stroke();
          s.strokeStyle='#5e4430';s.lineWidth=2;s.beginPath();s.moveTo(cx-G.hw-12,yy-6);s.quadraticCurveTo(cx,yy-34,cx+G.hw+12,yy-6);s.stroke();
          for(const k of[-1,1]){const a=cx+k*(G.hw+8),b=yy-12;s.fillStyle='#2a1d14';s.fillRect(a-1,b-10,2,12);if(lit){glow(a,b-12,16,.6)}s.fillStyle=lit?'#ffd67a':'#555';s.beginPath();s.arc(a,b-12,3.5,0,7);s.fill()}}
      }else if(m==='market'){
        const cols=['#c0504d','#4f81bd','#9bbb59','#f79646'];
        for(let i=0;i<4;i++){const a=lx-48+i*26,b=ly;s.fillStyle=T.house;s.fillRect(a,b-22,22,22);s.fillStyle=cols[i];s.beginPath();s.moveTo(a-3,b-22);s.lineTo(a+25,b-22);s.lineTo(a+22,b-32);s.lineTo(a,b-32);s.fill()}
        s.strokeStyle='#2a1d14';s.lineWidth=1;s.beginPath();s.moveTo(lx-54,ly-44);s.quadraticCurveTo(lx,ly-30,lx+54,ly-44);s.stroke();
        for(let i=0;i<10;i++){const a=lx-50+i*11,b=ly-44+Math.sin(i/9*Math.PI)*11;if(lit)glow(a,b,8,.5);s.fillStyle=lit?['#ffbf52','#ff8ca6','#62dca8','#86c4ff'][i%4]:'#555';s.beginPath();s.arc(a,b,2.6,0,7);s.fill()}
      }else if(m==='tower'){
        s.fillStyle=T.houseHi;s.fillRect(lx-12,ly-86,24,86);s.fillStyle=T.roof;s.beginPath();s.moveTo(lx-17,ly-86);s.lineTo(lx,ly-112);s.lineTo(lx+17,ly-86);s.fill();
        s.fillStyle='rgba(0,0,0,.5)';s.fillRect(lx-7,ly-78,14,16);if(lit){glow(lx,ly-70,40,.55+.1*Math.sin(t*2))}
        s.fillStyle=lit?'#ffd67a':'#666';s.beginPath();s.arc(lx,ly-68,5,Math.PI,0);s.lineTo(lx+6,ly-64);s.lineTo(lx-6,ly-64);s.fill();
      }else{ // harbour: a lighthouse and boats
        s.fillStyle='#e8e2d0';s.beginPath();s.moveTo(lx-10,ly);s.lineTo(lx-6,ly-70);s.lineTo(lx+6,ly-70);s.lineTo(lx+10,ly);s.fill();
        s.fillStyle='#c0504d';s.fillRect(lx-8,ly-46,16,8);s.fillRect(lx-9,ly-22,18,8);s.fillStyle=T.roof;s.fillRect(lx-9,ly-80,18,10);
        if(lit){const a=t*.5;s.save();s.translate(lx,ly-75);s.rotate(a);const g=s.createLinearGradient(0,0,120,0);g.addColorStop(0,'rgba(255,230,150,.45)');g.addColorStop(1,'rgba(255,230,150,0)');s.fillStyle=g;s.beginPath();s.moveTo(0,0);s.lineTo(120,-14);s.lineTo(120,14);s.fill();s.restore();glow(lx,ly-75,26,.8)}
        for(let i=0;i<2;i++){const cx=G.band(di*G.h+60+i*50)+(i?8:-8),cy=60+i*50+Math.sin(t+i)*2;s.fillStyle='#5e4430';s.beginPath();s.moveTo(cx-14,cy);s.lineTo(cx+14,cy);s.lineTo(cx+9,cy+6);s.lineTo(cx-9,cy+6);s.fill();
          s.fillStyle='#2a1d14';s.fillRect(cx-1,cy-16,2,16);if(lit)glow(cx,cy-16,12,.6);s.fillStyle=lit?'#ffbf52':'#555';s.beginPath();s.arc(cx,cy-16,3,0,7);s.fill()}
      }
      s.restore();
    }
    // state: {done:Set of river numbers, open(n), next (the river to play next), saved:Set, all (every river lit)}
    function frame(theme,st,t,dr){
      if(!G)layout();if(!stat||theme!==T)paint(theme);
      x.setTransform(1,0,0,1,0,0);x.drawImage(stat,0,0);x.setTransform(dpr,0,0,dpr,0,0);
      const{w,h,band}=G;
      // shimmer on the water
      x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=1;for(let i=0;i<18;i++){const y=(i/18*h+t*6)%h,cx=band(di*h+y);x.beginPath();x.moveTo(cx-G.hw*.5,y);x.quadraticCurveTo(cx,y-2,cx+G.hw*.4,y);x.stroke()}
      const first=di*PER+1,lit=[...Array(PER)].every((_,k)=>st.done.has(first+k));
      landmark(x,t,lit);
      for(const nd of G.nodes){
        const n=first+nd.k,done=st.done.has(n),open=done||st.open(n);
        houseAt(x,nd.hx,nd.y+6,22,done,n,t);
        // river stop: a lantern if lit, a number to tap if open
        if(done){x.save();x.translate(nd.x,nd.y);x.rotate(Math.sin(t+n)*.06);dr.lantern(x,n%4,26,1,1);x.restore()}
        else{
          if(n===st.next){const k=.5+.5*Math.sin(t*2.4);x.strokeStyle=`rgba(255,214,120,${.4+.5*k})`;x.lineWidth=3;x.beginPath();x.arc(nd.x,nd.y,19+k*3,0,7);x.stroke()}
          x.fillStyle=open?'rgba(255,248,230,.92)':'rgba(255,255,255,.14)';x.beginPath();x.arc(nd.x,nd.y,15,0,7);x.fill();
          if(st.saved.has(n)){x.fillStyle='#ffbf52';x.beginPath();x.arc(nd.x+12,nd.y-11,4.5,0,7);x.fill()}
        }
        x.font='600 13px Outfit,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
        if(done){x.fillStyle='rgba(255,255,255,.75)';x.fillText(n,nd.x,nd.y+22)}
        else{x.fillStyle=open?'#2a2040':'rgba(255,255,255,.45)';x.fillText(n,nd.x,nd.y+1)}
      }
      // past the last river: lanterns rise over the harbour once everything is lit
      if(st.all&&di===D.length-1)for(let i=0;i<14;i++){const yy=(h-((t*14+i*61)%h)),xx=(i*73)%w+Math.sin(t+i)*8;x.save();x.translate(xx,yy);dr.lantern(x,i%4,18,1,.8);x.restore()}
      // a district you haven't reached yet sleeps under mist
      if(!st.open(first)&&!st.done.has(first)){x.fillStyle='rgba(8,10,24,.5)';x.fillRect(0,0,w,h)}
      last=st;
    }
    function hit(cx,cy){if(!G)return 0;const r=cv.getBoundingClientRect(),u=cx-r.left,v=cy-r.top;let best=0,bd=30*30;
      for(const nd of G.nodes){const d=(nd.x-u)**2+(nd.y-v)**2;if(d<bd){bd=d;best=di*PER+nd.k+1}const dh=(nd.hx-u)**2+(nd.y-v)**2;if(dh<bd){bd=dh;best=di*PER+nd.k+1}}return best}
    const nodeY=n=>{if(!G)layout();const nd=G.nodes[(n-1)%PER];return nd?nd.y:0};
    return{layout,frame,hit,nodeY};
  }
  return{D,PER,districtOf,make};
})();
