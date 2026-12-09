/* Draws the app icons (web app and Android launcher, plus long-press shortcuts) with the game's own drawing code.
   Run: node tools/icons.js   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const path=require('path'),fs=require('fs');
const root=path.join(__dirname,'..'),res=path.join(root,'android/app/src/main/res');
const js=f=>fs.readFileSync(path.join(root,'js',f),'utf8');
(async()=>{
  const b=await chromium.launch();const pg=await b.newPage({deviceScaleFactor:1});
  await pg.setContent('<html><body style="margin:0;background:transparent"><canvas id="board"></canvas></body></html>');
  for(const f of['river.js','draw.js'])await pg.addScriptTag({content:js(f)});
  await pg.evaluate(()=>{
    const DR=DRAW.make(document.getElementById('board'));DR.setStyle('night');DR.setSymbols(false);
    window.draw=(name,S,{bg=true,pad=0,round=false}={})=>{
      const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
      if(round){x.beginPath();x.arc(S/2,S/2,S/2,0,7);x.clip()}
      if(bg){const g=x.createRadialGradient(S/2,S*.3,S*.05,S/2,S*.5,S*.8);g.addColorStop(0,'#243a78');g.addColorStop(1,'#08102a');x.fillStyle=g;x.fillRect(0,0,S,S)}
      const u=S*(1-2*pad),o=S*pad;
      if(name==='app'){
        // the river curving through, with two lanterns on it
        x.save();x.translate(o,o);
        const band=y=>u*.5+Math.sin(y/u*3+.4)*u*.16,hw=y=>u*(.12+.1*y/u);
        if(bg){const wg=x.createLinearGradient(0,0,0,u);wg.addColorStop(0,'#1d4a80');wg.addColorStop(1,'#0e2d57');x.fillStyle=wg;x.beginPath();
          x.moveTo(band(-u*.2)-hw(0),-o);for(let y=-o;y<=u+o;y+=4)x.lineTo(band(y)-hw(y),y);for(let y=u+o;y>=-o;y-=4)x.lineTo(band(y)+hw(y),y);x.closePath();x.fill();
          x.fillStyle='#e9efff';for(const[a,bb,r]of[[.12,.15,.012],[.85,.12,.01],[.9,.45,.008],[.08,.6,.009],[.2,.88,.01]]){x.globalAlpha=.7;x.beginPath();x.arc(a*u,bb*u,r*u,0,7);x.fill()}x.globalAlpha=1}
        x.save();x.translate(band(u*.32)+u*.2,u*.3);DR.lantern(x,1,u*.3,1,.8);x.restore();
        x.save();x.translate(band(u*.58)-u*.02,u*.58);DR.lantern(x,0,u*.56,1,1);x.restore();
        x.restore();
      }else{
        x.save();x.translate(o,o);DR.mini(x,name,u,1);x.restore();
      }
      return c.toDataURL('image/png');
    };
  });
  const save=async(file,name,S,opt)=>{const d=await pg.evaluate(([n,s,o])=>draw(n,s,o),[name,S,opt||{}]);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(d.split(',')[1],'base64'))};
  await save(path.join(root,'icon-192.png'),'app',192);
  await save(path.join(root,'icon-512.png'),'app',512);
  await save(path.join(root,'icon-maskable-512.png'),'app',512,{pad:.1});
  await save(path.join(root,'apple-touch-icon.png'),'app',180);
  // Android launcher: adaptive foreground (lanterns only, on the background colour) and old-style icons
  await save(path.join(res,'drawable-nodpi/ic_fg.png'),'app',432,{bg:false,pad:.2});
  for(const[d,s]of[['mdpi',48],['hdpi',72],['xhdpi',96],['xxhdpi',144],['xxxhdpi',192]])await save(path.join(res,`mipmap-${d}/ic_launcher.png`),'app',s,{round:true});
  for(const m of['daily','village','drift'])await save(path.join(res,`drawable-nodpi/sc_${m}.png`),m,192,{round:true});
  await b.close();console.log('icons drawn');
})();
