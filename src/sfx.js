// ===== SFX + music: chip SFX; chill lo-fi/chillhop/chillwave music with one theme per stage. All WebAudio, no files. =====
const SFX=(()=>{let ac=null,drumBus=null,master=null,sfxBus=null,musBus=null,duck=null,verbIn=null,dlyIn=null,on=true,musOn=true,pulse25=null,pulse12=null,stageLvl=0;
  try{on=localStorage.getItem('shipit_sound')!=='off';musOn=localStorage.getItem('shipit_music')!=='off'}catch(e){}
  const init=()=>{if(ac)return ac;try{ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();master.gain.value=.9;
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=8;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;
    master.connect(comp);comp.connect(ac.destination);
    // space: a long plate-ish reverb and a dotted-eighth delay, shared by music and SFX
    const conv=ac.createConvolver();const len=Math.floor(ac.sampleRate*2.4),ir=ac.createBuffer(2,len,ac.sampleRate);
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}conv.buffer=ir;
    verbIn=ac.createGain();verbIn.gain.value=1;const verbOut=ac.createGain();verbOut.gain.value=.32;const vlp=ac.createBiquadFilter();vlp.type='lowpass';vlp.frequency.value=5200;
    verbIn.connect(conv);conv.connect(vlp);vlp.connect(verbOut);verbOut.connect(master);
    dlyIn=ac.createGain();const dl=ac.createDelay(1);dl.delayTime.value=.38;const fb=ac.createGain();fb.gain.value=.34;const dlp=ac.createBiquadFilter();dlp.type='lowpass';dlp.frequency.value=3200;const dOut=ac.createGain();dOut.gain.value=.28;
    dlyIn.connect(dl);dl.connect(dlp);dlp.connect(fb);fb.connect(dl);dlp.connect(dOut);dOut.connect(master);dOut.connect(verbIn);
    sfxBus=ac.createGain();sfxBus.gain.value=1;sfxBus.connect(master);const sfxSend=ac.createGain();sfxSend.gain.value=.18;sfxBus.connect(sfxSend);sfxSend.connect(verbIn);
    // music runs through a "sidechain" gain that the kick pumps
    musBus=ac.createGain();musBus.gain.value=.6;duck=ac.createGain();duck.gain.value=1;duck.connect(musBus);musBus.connect(master);drumBus=ac.createGain();drumBus.gain.value=1;drumBus.connect(musBus);
    const pw=d=>{const n=32,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)im[k]=(2/(k*Math.PI))*Math.sin(k*Math.PI*d);return ac.createPeriodicWave(re,im)};pulse25=pw(.25);pulse12=pw(.125)}catch(e){ac=null}return ac};
  const unlock=()=>{init();if(ac&&ac.state==='suspended')ac.resume().then(()=>Music.sync());else Music.sync()};
  ['pointerdown','touchstart','keydown'].forEach(ev=>window.addEventListener(ev,unlock,{passive:true}));
  const ok=()=>on&&init()&&ac.state==='running';
  const N=n=>261.63*Math.pow(2,n/12);// semitones from C4
  const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

  // ---- voices ----
  function osc1(type,f,t,dur,o){const osc=ac.createOscillator();if(type==='p25')osc.setPeriodicWave(pulse25);else if(type==='p12')osc.setPeriodicWave(pulse12);else osc.type=type;
    osc.frequency.setValueAtTime(f,t);if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+(o.glide||dur));if(o.det)osc.detune.value=o.det;
    if(o.vib){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.vib;lg.gain.value=f*.012;l.connect(lg);lg.connect(osc.frequency);l.start(t+.08);l.stop(t+dur+.1)}
    osc.start(t);osc.stop(t+dur+(o.rel||.05)+.05);return osc}
  // generic note: one or more oscillators -> filter -> ADSR -> bus (+ sends)
  function note(f,t0,dur,o){o=o||{};const t=ac.currentTime+(t0||0),g=ac.createGain(),v=o.vol||.15,a=o.a||.004,rel=o.rel||.05;
    const fl=ac.createBiquadFilter();fl.type=o.hp?'highpass':'lowpass';fl.Q.value=o.q||.7;const cut=o.lp||o.hp||12000;
    if(o.fenv){fl.frequency.setValueAtTime(cut*o.fenv,t);fl.frequency.exponentialRampToValueAtTime(cut,t+Math.min(dur,o.fdec||.25))}else fl.frequency.value=cut;
    (o.voices||[[o.type||'square',0]]).forEach(([ty,det])=>{const s=osc1(ty,f,t,dur,{...o,det,rel});s.connect(fl)});
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);if(o.sus!=null)g.gain.exponentialRampToValueAtTime(Math.max(.0002,v*o.sus),t+a+(o.d||.12));
    g.gain.setValueAtTime(Math.max(.0002,o.sus!=null?v*o.sus:v),t+Math.max(a,dur-.01));g.gain.exponentialRampToValueAtTime(0.0001,t+dur+rel);
    fl.connect(g);const out=o.bus||sfxBus;g.connect(out===musBus?duck:out);
    if(o.verb){const s=ac.createGain();s.gain.value=o.verb;g.connect(s);s.connect(verbIn)}if(o.dly){const s=ac.createGain();s.gain.value=o.dly;g.connect(s);s.connect(dlyIn)}}
  function noise(t0,dur,o){o=o||{};const t=ac.currentTime+(t0||0),n=Math.max(1,Math.floor(ac.sampleRate*dur)),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
    const hold=o.crunch||1;let v=0;for(let i=0;i<n;i++){if(i%hold===0)v=Math.random()*2-1;d[i]=v}
    const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type=o.bp?'bandpass':o.hp?'highpass':'lowpass';f.Q.value=o.q||.8;f.frequency.setValueAtTime(o.f||1200,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+dur);
    const g=ac.createGain();g.gain.setValueAtTime(o.vol||.3,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);const out=o.bus||sfxBus;g.connect(out===musBus?duck:out);
    if(o.verb){const sv=ac.createGain();sv.gain.value=o.verb;g.connect(sv);sv.connect(verbIn)}s.start(t)}
  // drums
  function kick(t0,vol,bus){const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.38);o.connect(g);g.connect(bus===musBus?drumBus:bus);o.start(t);o.stop(t+.4);
    noise(t0,.012,{hp:1,f:3000,vol:vol*.35,bus:bus===musBus?drumBus:bus});
    if(bus===musBus){duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.35,t);duck.gain.linearRampToValueAtTime(1,t+.22)}}
  function snare(t0,vol,bus){noise(t0,.22,{bp:1,f:1900,q:.7,vol:vol,bus,verb:.55});note(185,t0,.08,{type:'triangle',vol:vol*.7,bus,to:120})}
  const hat=(t0,vol,bus,open)=>noise(t0,open?.14:.035,{hp:1,f:8200,vol,bus});

  // ---------- music: chill, one theme per stage ----------
  // Lo-fi / chillhop / chillwave. Soft kicks, rimshots, swung hats, jazzy 7th chords, no sidechain pumping.
  const Music=(()=>{let timer=null,step=0,next=0,mode='run',th=null,mel=null,thKey='',I=0;// I: 0 first milestone .. 1 last before the boss
    // chords as semitones from C4. root = theme key offset.
    const TH={
      solo:{n:'Bedroom Demo',bpm:86,key:5,swing:.18,prog:[[0,4,7,11],[-3,0,4,7],[2,5,9,12],[-5,-1,2,5]],lead:'keys',pad:0,drums:2,arp:0,crackle:1,dens:.32,scale:[0,2,4,7,9]},
      indie:{n:'Coffee Shop Build',bpm:92,key:2,swing:.22,prog:[[2,5,9,12],[7,11,14,17],[0,4,7,11],[9,12,16,19]],lead:'rhodes',pad:1,drums:2,arp:1,crackle:1,dens:.36,scale:[0,2,4,7,9,11]},
      aa:{n:'Night Shift Synths',bpm:100,key:-3,swing:.08,prog:[[0,3,7,10],[-4,0,3,7],[-7,-3,0,3],[-2,2,5,9]],lead:'pulse',pad:2,drums:3,arp:2,crackle:0,dens:.3,scale:[0,2,3,7,10]},
      aaa:{n:'Big Studio Sunset',bpm:96,key:0,swing:.12,prog:[[0,4,7,11],[4,7,11,14],[-3,0,4,7],[5,9,12,16]],lead:'bell',pad:2,drums:3,arp:1,crackle:0,dens:.34,scale:[0,2,4,7,9,11]},
      aaaa:{n:'MegaCorp Skyline',bpm:104,key:-5,swing:.06,prog:[[0,3,7,10],[5,8,12,15],[-2,2,5,9],[3,7,10,14]],lead:'glass',pad:3,drums:4,arp:2,crackle:0,dens:.3,scale:[0,2,3,5,7,10]},
      shop:{n:'Retail Therapy',bpm:108,key:0,swing:.12,prog:[[0,4,7,11],[-3,0,4,7],[2,5,9,12],[-5,-1,2,5]],lead:'pulse',pad:1,drums:3,arp:1,crackle:0,dens:.3,scale:[0,2,4,7,9],
        // hand-written hook so it sticks: same everywhere you shop
        mel:[[[0,7,2],[2,9,2],[4,12,3],[8,9,2],[10,7,2],[12,4,4]],[[0,4,2],[2,7,2],[4,9,4],[10,7,2],[12,4,4]],[[0,7,2],[2,9,2],[4,12,3],[8,9,2],[10,7,2],[12,4,4]],[[0,2,2],[2,5,2],[4,7,2],[6,5,2],[8,2,6]],
             [[0,12,2],[2,11,2],[4,9,2],[6,7,2],[8,9,4],[12,7,4]],[[0,4,2],[3,7,2],[6,9,4],[12,12,4]],[[0,7,2],[2,9,2],[4,12,3],[8,9,2],[10,7,2],[12,4,4]],[[0,2,2],[2,5,2],[4,2,2],[6,-1,2],[8,0,8]]]},
      title:{n:'Studio Lobby',bpm:78,key:5,swing:.15,prog:[[0,4,7,11],[2,5,9,12],[-3,0,4,7],[-5,-1,2,5]],lead:'keys',pad:2,drums:0,arp:0,crackle:1,dens:.2,scale:[0,2,4,7,9]}};
    const STAGE_TH=['solo','indie','aa','aaa','aaaa'];
    // seeded melody: 8 bars, sparse, chord tones on strong beats, scale steps in between
    function makeMel(t,seed){let x=seed;const r=()=>(x=(x*16807)%2147483647)/2147483647;const out=[];let last=2;
      for(let bar=0;bar<8;bar++){const ch=t.prog[bar%4];const notes=[];for(let s=0;s<16;s+=2){const strong=s%8===0;if(r()>(strong?t.dens+.35:t.dens))continue;
        let p;if(strong||r()<.55){p=ch[Math.floor(r()*ch.length)]}else{const sc=t.scale;p=sc[Math.floor(r()*sc.length)]+(r()<.5?0:12)}
        while(p-last>7)p-=12;while(last-p>7)p+=12;last=p;const len=r()<.3?4:2;notes.push([s,p,len])}
        if(bar%4===3&&notes.length)notes[notes.length-1][2]=6;out.push(notes)}return out}
    const soft=(t0,vol)=>{const t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(46,t+.11);
      g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g);g.connect(drumBus);o.start(t);o.stop(t+.32)};
    const rim=(t0,vol)=>{noise(t0,.05,{bp:1,f:1700,q:2.2,vol,bus:musBus,verb:.35});note(820,t0,.03,{type:'triangle',vol:vol*.5,bus:musBus})};
    const brush=(t0,vol)=>noise(t0,.16,{bp:1,f:2400,q:.5,vol,bus:musBus,verb:.4});
    const shk=(t0,vol)=>noise(t0,.03,{hp:1,f:7000,vol,bus:musBus});
    function inst(kind,f,t,dur,v){v=v||1;
      if(kind==='keys')note(f,t,dur,{voices:[['triangle',0],['sine',4]],lp:1800,a:.008,sus:.35,d:.5,rel:.5,vol:.07*v,bus:musBus,verb:.35});
      else if(kind==='rhodes'){note(f,t,dur,{voices:[['sine',0],['sine',-6]],a:.006,sus:.45,d:.6,rel:.6,vol:.08*v,vib:4.5,bus:musBus,verb:.3,dly:.15});note(f*2,t,.25,{type:'sine',vol:.02*v,bus:musBus})}
      else if(kind==='pulse')note(f,t,dur,{type:'p25',lp:1900,a:.02,sus:.5,d:.3,rel:.4,vol:.045*v,vib:5,bus:musBus,dly:.35,verb:.3});
      else if(kind==='bell'){note(f,t,dur*1.6,{type:'sine',a:.004,sus:.15,d:.7,rel:.8,vol:.07*v,bus:musBus,dly:.3,verb:.45});note(f*3,t,.4,{type:'sine',vol:.012*v,bus:musBus})}
      else if(kind==='glass')note(f,t,dur*1.4,{voices:[['triangle',0],['p12',7]],lp:2600,a:.01,sus:.25,d:.6,rel:.7,vol:.045*v,bus:musBus,dly:.4,verb:.45})}
    function tick(){if(!ac||!musOn||!on)return;const t0=th,boss=mode==='boss',E=mode==='title'?0:mode==='shop'?.45:boss?1.25:I,SPB=60/(t0.bpm+Math.round(E*8)+(boss?4:0))/4;
      while(next<ac.currentTime+.2){const s=step%16,bar=Math.floor(step/16),sw=(s%2?t0.swing*SPB:0),t=next-ac.currentTime+sw;
        const root=t0.key-12;let ch=t0.prog[bar%4];if(boss&&bar%4===3)ch=ch.map((n,i)=>i===0?n+1:n);// darker turnaround for bosses
        const sec=Math.floor(bar/8)%2;
        // drums (gentle)
        // drums grow with each milestone; bosses get four-on-the-floor, claps and fills
        if(t0.drums){const kv=.56+E*.14,dl=Math.min(4,t0.drums+(E>=.5?1:0)+(boss?1:0));if(dl>=4?s%4===0:(s===0||s===8&&dl>=3||s===10&&dl===2||s===14&&bar%2))soft(t,kv);
          if(s===4||s===12){if(dl>=3){brush(t,.1+E*.06);rim(t,.05+E*.03)}else rim(t,.1+E*.04)}if(boss&&(s===4||s===12))noise(t,.09,{bp:1,f:1300,q:1,vol:.13,bus:musBus,verb:.3});
          if(s%2===0)shk(t,s%4===2?.04+E*.015:.026);if((dl>=3||E>=.3)&&s%2===1)shk(t,.012+E*.01);
          if(E>=.7&&bar%4===3&&s>=12)rim(t,.05+(s-12)*.02);// little fill into each phrase
          if(boss&&bar%8===7)noise(t,SPB*1.05,{hp:1,f:1500+s*500,vol:.012+s*.003,bus:musBus})}// riser
        // vinyl crackle
        if(t0.crackle&&Math.random()<.25)noise(t+Math.random()*SPB,.004,{hp:1,f:3500,vol:.02+Math.random()*.03,bus:musBus});
        // bass: round sine/triangle on 1 and the "and" of 2
        if(boss?s%2===0:(s===0||s===6||s===10&&bar%2||E>=.6&&s===14)){const bn=N(root-12+ch[0]+(s===10&&!boss?7:0)+(boss&&s%4===2?12:0));note(bn,t,SPB*(boss?1.6:s===0?5:3),{voices:[['sine',0],['triangle',0]],lp:420+E*260,a:.01,sus:.6,d:.3,rel:.2,vol:.15,bus:musBus})}
        // chords: soft stabs or a long pad
        if(t0.pad===0||t0.pad===1){if(s===0||s===7||(s===11&&bar%2))ch.forEach((iv,k)=>inst(t0.pad?'rhodes':'keys',N(root+12+iv),t+k*.012,SPB*(s===0?6:3),.55))}
        if(t0.pad>=2&&s===0)ch.forEach(iv=>note(N(root+12+iv),t,SPB*15.5,{voices:[['sawtooth',-10],['triangle',0],['sawtooth',10]],lp:(t0.pad===3?1300:1000)+E*500,a:.6,sus:.8,d:.5,rel:1,vol:.022,bus:musBus,verb:.6}));
        // slow arp (chillwave)
        if((t0.arp||E>=.5)&&s%((t0.arp===2||boss)?2:4)===0){const nn=N(root+24+ch[(s/2|0)%ch.length]+(s>=8&&t0.arp===2?12:0));note(nn,t,SPB*1.4,{type:'p12',lp:3200,vol:.03+E*.02,bus:musBus,dly:.4,verb:.2})}
        // melody: the stage theme; second half an octave up on a lighter instrument
        if(mode!=='title'||sec){const m=mel[bar%8];for(const [ms,p,len] of m)if(ms===s)inst(t0.lead,N(root+24+p+(sec&&mode!=='title'?12:0)),t,SPB*len,sec?.8:1)}
        step++;next+=SPB}}
    function pick(m,lvl){const id=m==='title'?'title':m==='shop'?'shop':STAGE_TH[lvl]||'solo';if(id+m===thKey)return false;const keep=th&&id===thKey.replace(/(run|boss)$/,'');thKey=id+m;th=TH[id];
      let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))%2147483647;mel=th.mel||makeMel(th,h+7);return !keep}
    return {set(m,k,lvl,inten){const changed=pick(m,lvl);if(changed)step=0;mode=m;I=Math.max(0,Math.min(1,inten||0));this.sync()},theme(){return th&&th.n},sync(){if(!ac||ac.state!=='running')return;if(musOn&&on&&th){if(!timer){next=ac.currentTime+.06;timer=setInterval(tick,40)}}else{clearInterval(timer);timer=null}},
      stop(){clearInterval(timer);timer=null}}})();

  // ---------- SFX: "wiring it up" — one electric palette for every colour and stage ----------
  const PENTA=[0,2,4,7,9,12,14,16,19,21,24,26,28,31];
  // snap: the click of two leads touching
  const snap=(t0,f,v)=>{note(f,t0,.03,{type:'sine',vol:v,to:f*.6,glide:.03});noise(t0,.012,{hp:1,f:6000,vol:v*.6})};
  // sparks: a few random crackles
  const sparks=(t0,dur,v,f)=>{for(let k=0;k<Math.max(2,dur*40);k++)noise(t0+Math.random()*dur,.004+Math.random()*.006,{bp:1,f:(f||4000)*(0.7+Math.random()*.8),q:1.5,vol:v*(0.4+Math.random()*.6),crunch:2})};
  // hum: current flowing, a resonant filtered saw
  const hum=(t0,f,dur,v,o)=>note(f,t0,dur,Object.assign({voices:[['sawtooth',0],['square',7]],lp:1100,q:3,a:.01,rel:.08,vol:v},o||{}));
  // zap: an arc, noise with a falling bandpass + a falling saw
  const zap=(t0,dur,v,hi)=>{noise(t0,dur,{bp:1,f:hi||5000,to:400,q:2,vol:v,crunch:3});note((hi||5000)/4,t0,dur*.8,{type:'sawtooth',vol:v*.35,lp:3000,to:80,glide:dur})};
  document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,.opt,.sc2,.jk,.ct,.hx-res span,.rulel,[onclick]');if(!b||b.disabled||!ok())return;
    const primary=b.classList.contains('go')||b.classList.contains('shipb');snap(0,primary?1400:1000,primary?.07:.05);if(primary)note(N(24),.02,.07,{type:'sine',vol:.05,dly:.15})},true);

  return {
    get on(){return on},get music(){return musOn},
    toggle(){on=!on;try{localStorage.setItem('shipit_sound',on?'on':'off')}catch(e){}if(on){unlock();setTimeout(()=>SFX.coin(),50)}else Music.stop();Music.sync();return on},
    toggleMusic(){musOn=!musOn;try{localStorage.setItem('shipit_music',musOn?'on':'off')}catch(e){}if(!musOn)Music.stop();Music.sync();return musOn},
    setMusic(m,k,inten){init();stageLvl=({0:0,2:1,5:2,7:3,'-3':4})[k]!=null?({0:0,2:1,5:2,7:3,'-3':4})[k]:0;Music.set(m,k,stageLvl,inten)},get theme(){return Music.theme()},
    blip(i,kind){if(!ok())return;const p=N(7+PENTA[Math.min(i,PENTA.length-1)]);snap(0,p*2,.06);hum(.005,p,.12,.035,{lp:900+i*250});note(p*2,.01,.09,{type:'sine',vol:.05,dly:.18});if(i>=3)sparks(.01,.06,.025)},
    tick(){if(!ok())return;noise(0,.008,{hp:1,f:5000,vol:.035})},
    deny(){if(!ok())return;hum(0,55,.14,.08,{lp:600,vib:30});sparks(0,.1,.05,2500);buzz(25)},
    count(n){if(!ok())return;const p=N(12+PENTA[Math.min(n,PENTA.length-1)]);note(p,0,.06,{type:'sine',vol:.06,to:p*1.06,glide:.05,dly:.2});noise(0,.01,{hp:1,f:7000,vol:.025})},
    pop5(){if(!ok())return;zap(0,.22,.11,7000);note(N(19),.02,.25,{type:'sine',vol:.07,to:N(31),glide:.18,dly:.3});sparks(.05,.25,.04);buzz(15)},
    shipTile(){if(!ok())return;snap(0,700,.07);note(N(31),.04,.16,{type:'sine',vol:.06,dly:.35})},
    multUp(x){if(!ok())return;hum(0,N(0),.3,.04,{to:N(12+Math.min(12,x)),glide:.28,lp:1600});note(N(19),.04,.2,{type:'sine',to:N(31),vol:.04,dly:.3})},
    total(r){if(!ok())return;const lvl=r>=1?3:r>=.5?2:r>=.2?1:0;
      note(70,0,.25,{type:'sine',vol:.22+lvl*.05,to:40,glide:.2});hum(0,N(-12),.35+lvl*.12,.05,{to:N(lvl*5),glide:.3,lp:900+lvl*500});sparks(0,.15+lvl*.12,.035+lvl*.01);
      [[0,7],[0,4,7],[0,4,7,12],[0,4,7,12,16,19]][lvl].forEach((s,k)=>note(N(12+s),.06+k*.05,.3+lvl*.1,{type:k%2?'triangle':'sine',vol:.06,dly:.3,verb:.3}));if(lvl>=2)buzz(lvl>2?[30,30,60]:30)},
    ship(){},combo(){},kill(i,big){if(!ok())return;zap(0,.16,.1,3500);snap(0,300,.06)},
    craft(t){this.pop5()},
    bossIntro(){if(!ok())return;hum(0,N(-24),1.1,.1,{lp:500,vib:6,a:.2});[0,.18,.31,.55,.62].forEach(t=>noise(t,.02,{hp:1,f:3000,vol:.08}));zap(.9,.3,.12,3000);note(60,.9,.4,{type:'sine',vol:.3,to:35});buzz([40,80,40])},
    stamp(){if(!ok())return;note(90,0,.12,{type:'sine',vol:.28,to:45});noise(0,.03,{f:1800,vol:.15,crunch:2});snap(.02,500,.08)},
    pivot(){if(!ok())return;[0,.06,.12,.18,.24].forEach((t,k)=>snap(t,800+k*200,.05));hum(.05,N(0),.3,.035,{to:N(7),glide:.25})},
    skill(){if(!ok())return;zap(0,.3,.09,8000);hum(0,N(7),.3,.04,{to:N(19),glide:.25,lp:2000,vib:12})},
    win(){if(!ok())return;hum(0,N(-12),.6,.05,{to:N(0),glide:.5,lp:1500});[0,4,7,12,16,19,24].forEach((s,k)=>note(N(12+s),.15+k*.07,.3,{type:k%2?'triangle':'sine',vol:.07,dly:.3,verb:.3}));sparks(.15,.5,.03);note(70,.15,.3,{type:'sine',vol:.25,to:40});buzz([40,60,40])},
    lose(){if(!ok())return;hum(0,N(0),1.1,.07,{to:N(-24),glide:1,lp:900});[0,.2,.45,.8].forEach(t=>sparks(t,.05,.04,2500));note(N(7),0,.3,{type:'sine',vol:.05,to:N(-5),glide:.3});buzz(300)},
    ui(){if(!ok())return;snap(0,1100,.045)},
    coin(){if(!ok())return;note(N(31),0,.05,{type:'sine',vol:.06});note(N(36),.05,.2,{type:'sine',vol:.06,dly:.3})},
    buy(){if(!ok())return;snap(0,600,.08);hum(.02,N(7),.14,.035,{to:N(19),glide:.12,lp:1800});note(N(31),.1,.18,{type:'sine',vol:.05,dly:.3})},
    sell(){if(!ok())return;hum(0,N(19),.14,.035,{to:N(7),glide:.12,lp:1500});snap(.12,500,.06)},
    spawn(){if(!ok())return;noise(0,.025,{bp:1,f:3000,to:1200,vol:.025})},
    fall(){this.spawn()},report(){},hit(){},bossHit(){this.bossIntro()}
  }})();
