/* Lantern River sounds, made with Web Audio (no sound files): soft stone knocks, water chimes,
   bells when a lantern gets home, a gentle river hum and slow, calm music. All written for this game.
   Needs a global SO = {sfx, music, water, vol, mute}. */
const SND=(()=>{
  let ac=null,master,fx,mus,amb,noiseBuf,timer=null,nextT=0,bar=0,ambNode=null,ambGain=null;
  const m2f=m=>440*Math.pow(2,(m-69)/12);
  const on=()=>ac&&!SO.mute;
  const fxOn=()=>on()&&SO.sfx!==false;
  // a calm pentatonic (D major pentatonic) so any notes sound fine together
  const SCALE=[50,52,54,57,59,62,64,66,69,71,74,76,78,81,83,86];
  function init(){
    if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{ac=new AC()}catch(e){return}
    master=ac.createGain();master.gain.value=vol();
    const lim=ac.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.25;
    master.connect(lim);lim.connect(ac.destination);
    // a soft room so notes ring a little
    const verb=ac.createConvolver();verb.buffer=room(2.6);const wet=ac.createGain();wet.gain.value=.32;verb.connect(wet);wet.connect(master);
    fx=ac.createGain();fx.gain.value=.8;fx.connect(master);fx.connect(verb);
    mus=ac.createGain();mus.gain.value=0;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;mus.connect(lp);lp.connect(master);lp.connect(verb);
    amb=ac.createGain();amb.gain.value=0;amb.connect(master);
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);let b=0;
    for(let i=0;i<d.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.5} // brown noise: the river
    apply();
  }
  function room(sec){const n=ac.sampleRate*sec,buf=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}return buf}
  const vol=()=>SO.mute?0:.15+.85*(SO.vol==null?.6:SO.vol);
  function tone(f,t,dur,type,v,dest,att=.006,rel){
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+(rel||dur));
    o.connect(g);g.connect(dest||fx);o.start(t);o.stop(t+(rel||dur)+.05);return o;
  }
  const bell=(f,t,v=.12,dest)=>{tone(f,t,1.6,'sine',v,dest);tone(f*2.01,t,.7,'sine',v*.25,dest);tone(f*3.98,t,.25,'sine',v*.08,dest)};
  const pluck=(f,t,v,dest)=>{tone(f,t,1.2,'triangle',v,dest,.004);tone(f*2,t,.5,'sine',v*.35,dest,.003);tone(f*3,t,.2,'sine',v*.12,dest,.002)};
  function knock(t,f,v){const n=ac.createBufferSource(),bq=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noiseBuf;bq.type='bandpass';bq.frequency.value=f*3;bq.Q.value=2;
    g.gain.setValueAtTime(v*2.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);n.connect(bq);bq.connect(g);g.connect(fx);n.start(t,Math.random());n.stop(t+.12);
    tone(f,t,.18,'sine',v,fx,.002)}
  const now=()=>ac.currentTime;

  /* ---------- the river hum ---------- */
  function water(onNow){
    if(!ac)return;
    if(onNow&&!ambNode){
      ambNode=ac.createBufferSource();ambNode.buffer=noiseBuf;ambNode.loop=true;
      const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;
      const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;
      ambGain=ac.createGain();ambGain.gain.value=.5;
      const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.09;lg.gain.value=.18;lfo.connect(lg);lg.connect(ambGain.gain);lfo.start();
      ambNode.connect(lp);lp.connect(hp);hp.connect(ambGain);ambGain.connect(amb);ambNode.start();
    }
    amb.gain.setTargetAtTime(onNow?.22:0,now(),.8);
  }

  /* ---------- slow music: a plucked melody over soft chords, made up as it goes ---------- */
  const CH=[[50,57,62,66],[47,54,59,62],[43,50,55,59],[45,52,57,61]]; // D  Bm  G  A
  let mel=7;
  function sched(){
    if(!ac)return;
    while(nextT<now()+1.2){
      const t=nextT,ch=CH[bar%4],beat=1.25; // about 48 beats a minute
      // soft pad
      for(const m of ch){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=m2f(m);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.022,t+1.2);g.gain.linearRampToValueAtTime(.0001,t+beat*4+.6);o.connect(g);g.connect(mus);o.start(t);o.stop(t+beat*4+.7)}
      tone(m2f(ch[0]-12),t,beat*3,'sine',.05,mus,.3,beat*3.5);
      // a few plucked notes, never too many
      const R=Math.random;
      for(let k=0;k<4;k++){if(R()<(k===0?.85:.42)){mel=Math.max(3,Math.min(SCALE.length-2,mel+[-2,-1,-1,0,1,1,2][Math.floor(R()*7)]));
        pluck(m2f(SCALE[mel]+12),t+k*beat+(R()<.3?beat/2:0),.055,mus)}}
      nextT+=beat*4;bar++;
    }
  }
  function music(){
    if(!ac)return;
    const want=on()&&SO.music!==false;
    mus.gain.setTargetAtTime(want?.9:0,now(),.6);
    if(want&&!timer){nextT=Math.max(nextT,now()+.1);timer=setInterval(sched,400);sched()}
    if(!want&&timer){clearInterval(timer);timer=null}
  }
  function apply(){if(!ac)return;master.gain.setTargetAtTime(vol(),now(),.05);music();water(on()&&SO.water!==false)}
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})});

  let lastTurn=0,ladder=0;
  return{
    init,apply,
    tap(){if(!fxOn())return;tone(1100,now(),.05,'sine',.03)},
    // turning a stone: a low, woody knock that changes a little each time
    turn(){if(!fxOn())return;const t=now();if(t-lastTurn<.03)return;lastTurn=t;knock(t,180+Math.random()*50,.11)},
    // the light runs further along the water: a rising chime
    reach(steps){if(!fxOn())return;const t=now();ladder=Math.max(0,Math.min(SCALE.length-1,4+Math.floor(steps/2)));bell(m2f(SCALE[ladder]+12),t,.05)},
    float(){if(!fxOn())return;const t=now();[0,2,4].forEach((k,i)=>pluck(m2f(SCALE[5+k]+12),t+i*.09,.04,fx))},
    // a lantern reaches its own house
    home(ci){if(!fxOn())return;const t=now(),b=[62,66,64,69][ci%4]+12;bell(m2f(b),t,.11);bell(m2f(b+7),t+.14,.08);bell(m2f(b+12),t+.3,.06)},
    // a lantern bumps and drifts back: soft, not a "wrong" buzzer
    back(){if(!fxOn())return;const t=now();tone(m2f(69),t,.5,'sine',.05,fx,.02);tone(m2f(66),t+.16,.6,'sine',.045,fx,.02)},
    bump(){if(!fxOn())return;knock(now(),120,.07)},
    hint(){if(!fxOn())return;const t=now();[86,90,93].forEach((m,i)=>tone(m2f(m),t+i*.06,.4,'sine',.035))},
    undo(){if(!fxOn())return;knock(now(),150,.08)},
    // the whole river lit: wind chimes
    lit(){if(!fxOn())return;const t=now();[74,78,81,86,90,93,98].forEach((m,i)=>bell(m2f(m),t+i*.11+Math.random()*.03,.08));pluck(m2f(50),t,.08,fx);pluck(m2f(57),t+.05,.06,fx)},
    page(){if(!fxOn())return;tone(m2f(81),now(),.3,'sine',.03)},
    test(){if(!on())return;const t=now();bell(m2f(74),t,.1);bell(m2f(81),t+.15,.08)},
    get ctx(){return ac}
  };
})();
