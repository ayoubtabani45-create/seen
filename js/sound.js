/* Sound: voices are files in aud/, everything else is made here with Web Audio. */
const VOX = {};
const SND = (() => {
let cx, out, mus, muted=false, amb=null, song=null, vo=null;
const on=()=>{ try{ if(!cx){ cx=new (window.AudioContext||window.webkitAudioContext)(); out=cx.createGain(); out.gain.value=.5; const c=cx.createDynamicsCompressor(); out.connect(c); c.connect(cx.destination); mus=cx.createGain(); mus.gain.value=.5; mus.connect(out);} if(cx.state==="suspended") cx.resume(); }catch(e){} return cx; };
const ok=()=>!muted&&on();
const tone=(f,t0,d,v=.2,type="sine",dest)=>{ if(!ok())return; const o=cx.createOscillator(),g=cx.createGain(),t=cx.currentTime+t0; o.type=type; o.frequency.value=f; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(g); g.connect(dest||out); o.start(t); o.stop(t+d+.05); };
let nb; const noise=()=>{ if(!nb){ nb=cx.createBuffer(1,cx.sampleRate*4,cx.sampleRate); const d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; } const s=cx.createBufferSource(); s.buffer=nb; s.loop=true; return s; };
const wash=(type,f,q,v,dest)=>{ const n=noise(),b=cx.createBiquadFilter(),g=cx.createGain(); b.type=type; b.frequency.value=f; b.Q.value=q; g.gain.value=v; n.connect(b); b.connect(g); g.connect(dest); n.start(); return [n,g,b]; };
const hit=(t0,f,v,dest,d=.22)=>{ if(!cx)return; const o=cx.createOscillator(),g=cx.createGain(),t=cx.currentTime+t0; o.frequency.setValueAtTime(f*1.6,t); o.frequency.exponentialRampToValueAtTime(f,t+.05); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(g); g.connect(dest||out); o.start(t); o.stop(t+d+.1); };
const lfo=(param,rate,depth,arr)=>{ const o=cx.createOscillator(),g=cx.createGain(); o.frequency.value=rate; g.gain.value=depth; o.connect(g); g.connect(param); o.start(); arr.push(o); };
const kill=a=>{ if(!a)return; clearInterval(a.iv); try{ a.g.gain.cancelScheduledValues(cx.currentTime); a.g.gain.setTargetAtTime(0,cx.currentTime,.25); setTimeout(()=>{ a.src.forEach(s=>{try{s.stop()}catch(e){}}); a.g.disconnect(); },1400);}catch(e){} };
const stop=()=>{ kill(amb); amb=null; if(vo){ vo.pause(); vo=null; } };
/* background behind a voice note or a film shot */
const ambience=(kind,secs=20,vol=1)=>{ kill(amb); amb=null; if(!ok()||!kind)return; const g=cx.createGain(); g.gain.value=0; g.gain.setTargetAtTime(vol,cx.currentTime,.3); g.connect(out); const src=[]; const W=(...a)=>{ const w=wash(...a,g); src.push(w[0]); return w; };
 if(kind==="rain"){ W("bandpass",5200,.4,.09); W("lowpass",420,.5,.18); }
 else if(kind==="sea"){ const w=W("lowpass",520,.4,.2); lfo(w[1].gain,.11,.13,src); W("bandpass",2600,.5,.02); }
 else if(kind==="street"){ W("lowpass",620,.4,.2); for(const t of [2.5,9,15]) if(t<secs) tone(410,t,.35,.03,"square",g); }
 else if(kind==="train"){ W("lowpass",380,.6,.4); for(let t=.3;t<secs;t+=.86){ hit(t,95,.35,g); hit(t+.13,80,.28,g); } }
 else if(kind==="roof"){ W("lowpass",420,.4,.16); for(let t=.4,i=0;t<secs-5;t+=.25,i++){ const b=i%8; if([0,3,6].includes(b)) hit(t,b?120:78,.08,g); else if(b===2||b===4) hit(t,230,.03,g); } }
 else if(kind==="fountain"){ const w=W("bandpass",1900,.7,.16); lfo(w[2].frequency,.9,260,src); W("bandpass",900,.8,.12); for(let t=.2;t<secs;t+=.17+Math.random()*.2) tone(900+Math.random()*1500,t,.07,.012,"sine",g); }
 else if(kind==="none"){}
 else if(kind==="wind"){ const w=W("bandpass",420,1.2,.3); lfo(w[2].frequency,.13,190,src); lfo(w[1].gain,.09,.14,src); }
 else if(kind==="hum"){ W("lowpass",180,.4,.2); for(const f of [50,100,150]){ const o=cx.createOscillator(),q=cx.createGain(); o.frequency.value=f; q.gain.value=.02; o.connect(q); q.connect(g); o.start(); src.push(o);} }
 else if(kind==="club"){ W("lowpass",300,.5,.2); for(let t=0;t<secs;t+=.5) hit(t,58,.4,g,.3); }
 else W("lowpass",300,.4,.12);
 amb={g,src}; };
/* score: slow minor chords under the menu and the films */
const CH=[[55,110,130.8,164.8,220],[43.65,87.3,130.8,174.6,207.7],[49,98,116.5,146.8,196],[51.9,103.8,123.5,155.6,207.7]];
const music=(mode)=>{ if(song&&song.mode===mode)return; kill(song); song=null; if(!mode||!ok())return; const g=cx.createGain(); g.gain.value=0; g.gain.setTargetAtTime(mode==="film"?.75:.6,cx.currentTime,1.2); g.connect(mus); const src=[]; let k=0; const s={g,src,mode};
 const step=()=>{ if(!cx||muted)return; const c=CH[k++%CH.length],t=cx.currentTime; c.forEach((f,i)=>{ for(const de of [-4,5]){ const o=cx.createOscillator(),q=cx.createGain(),b=cx.createBiquadFilter(); o.type=i<2?"sawtooth":"triangle"; o.frequency.value=f; o.detune.value=de; b.type="lowpass"; b.frequency.setValueAtTime(160+i*60,t); b.frequency.linearRampToValueAtTime(420+i*90,t+4); b.frequency.linearRampToValueAtTime(140,t+9); q.gain.setValueAtTime(0,t); q.gain.linearRampToValueAtTime(i<2?.05:.022,t+3); q.gain.linearRampToValueAtTime(0,t+9.6); o.connect(b); b.connect(q); q.connect(g); o.start(t); o.stop(t+9.8);} });
  const n=c[2+Math.floor(Math.random()*3)]*2; [0,2.5,5.5].forEach((d,i)=>{ const f=i===1?n*1.2:i===2?n*.89:n; [1,2,3.01].forEach((h,j)=>tone(f*h,d+.4,3.4/(j+1),.035/(j+1),"sine",g)); }); hit(.1,38,.35,g,1.6); if(mode==="film") hit(4.6,38,.22,g,1.4); };
 step(); s.iv=setInterval(step,8000); song=s; };
const duck=d=>{ if(mus) mus.gain.setTargetAtTime(d?.22:.5,cx.currentTime,.3); };
/* play one voice line, "c1-en/i0"; resolves true when it ended, false when there is none.
   Lines are packed per case and language in vox/, so a player only downloads the language they chose. */
const packs={}; const pack=k=>packs[k]||(packs[k]=new Promise(async r=>{ if(VOX[k]) return r(VOX[k]); if(window.NET){ try{ const v=await NET.vox(k); if(v) return r(VOX[k]=v); }catch(e){ delete packs[k]; return r({}); } } const s=document.createElement("script"); s.src="vox/"+k+".js"; s.onload=()=>r(VOX[k]||{}); s.onerror=()=>{ delete packs[k]; r({}); }; document.head.append(s); }));
let turn=0;
const voice=async(ref,{onTime,vol=1.5}={})=>{ const my=++turn; if(vo){ vo.pause(); vo=null; } if(muted||!ref||!on()) return false; const [k,x]=ref.split("/"); const p=await pack(k); if(my!==turn) return "cut"; if(!p[x]) return false;
 let buf; try{ const b=atob(p[x]),u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); buf=await cx.decodeAudioData(u.buffer); }catch(e){ return false; } if(my!==turn) return "cut"; if(muted) return false;
 return new Promise(r=>{ const s=cx.createBufferSource(),g=cx.createGain(); s.buffer=buf; g.gain.value=vol; s.connect(g); g.connect(out); duck(1); const t0=cx.currentTime; let done=0; const iv=onTime&&setInterval(()=>onTime(Math.min(buf.duration,cx.currentTime-t0),buf.duration),90); const end=v=>{ if(done)return; done=1; clearInterval(iv); duck(0); r(v); }; vo={pause:()=>{ end("cut"); try{s.stop()}catch(e){} }}; s.onended=()=>end(true); s.start(); }); };
return { pack, on, stop, ambience, music, voice, duck, get muted(){return muted}, set muted(v){ muted=v; if(v){ stop(); kill(song); song=null; } },
 tap:()=>tone(720,0,.05,.04), key:()=>tone(540,0,.07,.07), bad:()=>{ tone(150,0,.18,.14,"square"); tone(130,.12,.2,.12,"square"); }, open:()=>{ tone(520,0,.12,.1); tone(780,.08,.2,.1); },
 pin:()=>{ if(!ok())return; hit(0,190,.5); tone(2100,.0,.03,.05,"square"); }, msg:()=>{ tone(880,0,.12,.1); tone(1175,.1,.22,.1); }, buzz:()=>{ for(const t of [0,.28]) tone(68,t,.2,.24,"square"); },
 crack:()=>{ if(!ok())return; for(let i=0;i<14;i++) tone(1400+Math.random()*3600,i*.016+Math.random()*.05,.1,.05,"triangle"); hit(0,48,.9,out,.8); tone(98,.18,1.6,.12,"sawtooth"); tone(147,.18,1.6,.07,"sawtooth"); },
 boom:()=>{ if(!ok())return; hit(0,34,1,out,2.4); hit(.02,55,.6,out,1.2); }, whoosh:()=>{ if(!ok())return; const g=cx.createGain(); g.connect(out); const w=wash("bandpass",300,1,.0,g); w[1].gain.linearRampToValueAtTime(.3,cx.currentTime+.18); w[2].frequency.linearRampToValueAtTime(2600,cx.currentTime+.4); w[1].gain.linearRampToValueAtTime(0,cx.currentTime+.5); w[0].stop(cx.currentTime+.6); },
 bag:()=>{ if(!ok())return; const g=cx.createGain(); g.connect(out); for(let i=0;i<9;i++){ const w=wash("highpass",3000+Math.random()*4000,.7,0,g),t=cx.currentTime+i*.05+Math.random()*.03; w[1].gain.setValueAtTime(.12*Math.random()+.03,t); w[1].gain.exponentialRampToValueAtTime(.0005,t+.05); w[0].stop(t+.1);} } };
})();
