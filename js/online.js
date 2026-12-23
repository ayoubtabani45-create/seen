/* SEEN online: accounts, saves, sealed cases, codes. Without a connection the game still opens and Case 1 plays. */
window.NET=(()=>{
const URL_="https://hglnowjxyszibuwtcksw.supabase.co", KEY="sb_publishable_Rf92npDynQ-sDP6-M-2nwQ_tTa7Dnz8", FREE={bride:1};
const get=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }, set=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
let sb=null,user=null,info=get("ep2-net")||null,G=null,first=null; const N={ on:false, img:{}, news:null, admin:false, google:false };
const late=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error("slow")),ms))]);
const rpc=async(f,a)=>{ const r=await sb.rpc(f,a); if(r.error) throw r.error; return r.data; };
const here=()=>location.origin+location.pathname;
const device=()=>/iPad|Tablet/i.test(navigator.userAgent)?"tablet":/Mobi|Android|iPhone/i.test(navigator.userAgent)?"phone":"computer";
window.AUTH={ user:null };
function signed(s){ user=s&&s.user||null; N.on=!!user; AUTH.user=user&&!user.is_anonymous?{email:user.email}:null; }
/* the newest copy of a case wins, wherever it was played */
function merge(saves,uid){ const was=get("ep2-owner"); if(was&&was.id!==uid&&!was.guest) for(const k of Object.keys(localStorage)) if(/^ep2-(?!me$|net$|owner$)/.test(k)) localStorage.removeItem(k);
 for(const c in saves){ const l=get("ep2-"+c); if(!l||(saves[c].at||0)>=(l.at||0)) set("ep2-"+c,saves[c]); } set("ep2-owner",{id:uid,guest:!!user.is_anonymous}); }
async function hello(){ const me=G.me, pend=get("ep2-pend"); if(pend&&!me.name){ me.name=pend; set("ep2-me",me); } localStorage.removeItem("ep2-pend"); const d=await late(rpc("hello",{p:{name:me.name||"",lang:me.lang,device:device(),tz:Intl.DateTimeFormat().resolvedOptions().timeZone,badge:me.no}}),9000);
 info={can:Object.fromEntries(d.cases.map(c=>[c.id,c.can])),access:Object.fromEntries(d.cases.map(c=>[c.id,c.access])),version:Object.fromEntries(d.cases.map(c=>[c.id,c.version]))}; set("ep2-net",info); N.admin=d.admin; N.news=d.news; merge(d.saves,d.id);
 if(d.profile){ if(!me.name) me.name=d.profile.name; if(d.profile.badge) me.no=d.profile.badge; me.since=d.profile.since; set("ep2-me",me); } G.fresh(); return d; }
N.start=g=>{ G=g; N.ready=(async()=>{ try{ sb=supabase.createClient(URL_,KEY,{auth:{flowType:"pkce",persistSession:true,detectSessionInUrl:true}});
  fetch(URL_+"/auth/v1/settings",{headers:{apikey:KEY}}).then(r=>r.json()).then(s=>{ if(s.external&&s.external.google){ N.google=true; AUTH.google=google; G.fresh(); } }).catch(()=>{});
  const err=new URLSearchParams(location.search).get("error_code"); const {data}=await late(sb.auth.getSession(),9000); if(location.search) history.replaceState(null,"",location.pathname+location.hash);
  /* this Google account already plays somewhere else: enter that account instead of tying it to the guest */
  if(err==="identity_already_exists"&&get("ep2-link")){ set("ep2-link",0); return google(1); }
  signed(data.session); if(user) try{ await hello(); if(G.me.name) push(); }catch(e){ if(e&&e.code==="23503"){ await sb.auth.signOut({scope:"local"}); signed(null); } else throw e; } if(!user){ info=null; if(G.me.name) await N.enter(); } }catch(e){ console.log("SEEN offline",e&&e.message); } })(); return N.ready; };
async function google(plain){ if(!sb) return; const o={redirectTo:here(),queryParams:{prompt:"select_account"}}; const inp=document.querySelector("#dname"); if(inp&&inp.value.trim()) set("ep2-pend",inp.value.trim().slice(0,18));
 if(user&&user.is_anonymous&&plain!==1){ set("ep2-link",1); const r=await sb.auth.linkIdentity({provider:"google",options:o}); if(!r.error) return; } await sb.auth.signInWithOAuth({provider:"google",options:o}); }
/* called once the player has a name */
N.enter=async()=>{ if(!sb) return; try{ if(!user){ const r=await late(sb.auth.signInAnonymously(),9000); if(r.error) throw r.error; signed(r.data.session); } await hello(); push(); }catch(e){ console.log("SEEN offline",e&&e.message); } };
N.can=c=>info&&info.access[c]!=="off"?!!info.can[c]||(!!FREE[c]&&info.access[c]==="free"):!info&&!!FREE[c];
N.why=c=>info?info.access[c]||"off":"net";
N.redeem=async x=>{ if(!sb||!user) return "net"; try{ const r=await rpc("redeem",{p_code:x}); if(r.startsWith("ok")) await hello(); return r; }catch(e){ return "net"; } };
/* a sealed case travels as one private file: story and photos together */
const file=async(p,v)=>{ const key="https://seen.case/"+p+"?v="+v; let c=null; try{ c=await caches.open("seen-cases"); const h=await c.match(key); if(h) return await h.text(); }catch(e){} const r=await late(sb.storage.from("cases").download(p),60000); if(r.error) throw r.error; const s=await r.data.text(); try{ c&&await c.put(key,new Response(s)); }catch(e){} return s; };
N.has=c=>!FREE[c];
N.load=async c=>{ const j=JSON.parse(await file(c+".data.json",(info&&info.version[c])||1)); Object.assign(N.img,j.img); CASES[c]=j.case; };
N.vox=async k=>{ const c=G.meta.find(m=>k.startsWith(m.file+"-")); if(!c||FREE[c.id]) return null; return JSON.parse(await file(`${c.id}.vox-${k.split("-")[1]}.json`,(info&&info.version[c.id])||1)); };
/* saves: at most one every few seconds, and one more when the page is hidden */
const wait={}; let timer=0;
N.keep=(c,s,x)=>{ wait[c]=[s,x]; if(!timer) timer=setTimeout(flush,6000); };
async function flush(){ clearTimeout(timer); timer=0; if(!sb||!user) return; for(const c of Object.keys(wait)){ const w=wait[c]; delete wait[c]; try{ await rpc("keep",{c,d:w[0],s:w[1]}); }catch(e){ if(!wait[c]&&e&&!e.code) wait[c]=w; } } }
/* what was played before the connection goes up too */
const push=()=>{ for(const m of G.meta){ const s=get("ep2-"+m.id); if(s&&(s.unlock||s.done)&&N.can(m.id)) N.keep(m.id,s,G.sum(s)); } };
document.addEventListener("visibilitychange",()=>{ if(document.hidden) flush(); });
setInterval(()=>{ if(user&&!document.hidden) rpc("beat",{p_doing:G.doing()}).catch(()=>{}); },45000);
N.out=async()=>{ await flush(); try{ await sb.auth.signOut(); }catch(e){} wipe(); };
N.forget=async()=>{ await rpc("forget_me"); try{ await sb.auth.signOut({scope:"local"}); }catch(e){} wipe(); };
const wipe=()=>{ for(const k of Object.keys(localStorage)) if(/^(ep2-|sb-)/.test(k)) localStorage.removeItem(k); try{ caches.delete("seen-cases"); }catch(e){} location.reload(); };
N.flush=flush; Object.defineProperty(N,"sb",{get:()=>sb}); Object.defineProperty(N,"user",{get:()=>user}); N.rpc=rpc;
return N; })();
