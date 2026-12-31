
/* popup: isi bisa di-scroll, baris tombol (Simpan/Batal/...) selalu menempel di bawah layar + penyesuaian keyboard mobile */
(function(){
  function fix(m){
    if(!m||m.classList.contains('rc-flex')||!m.matches('.ov .modal'))return;
    const a=[...m.children].find(c=>c.classList.contains('acts'));if(!a)return;
    const b=document.createElement('div');b.className='rc-mbody';
    [...m.childNodes].forEach(n=>{if(n!==a)b.appendChild(n)});
    m.insertBefore(b,a);m.classList.add('rc-flex');
  }
  const all=()=>document.querySelectorAll('.ov .modal').forEach(fix);
  const root=document.documentElement;
  function syncVV(){
    const vv=window.visualViewport;
    if(!vv){root.style.setProperty('--vvh','100dvh');root.style.setProperty('--kb','0px');root.style.setProperty('--vvt','0px');document.body.classList.remove('kb-open');return}
    const kb=Math.max(0,Math.round(window.innerHeight-vv.height-vv.offsetTop));
    root.style.setProperty('--vvh',Math.round(vv.height)+'px');
    root.style.setProperty('--kb',kb+'px');
    root.style.setProperty('--vvt',Math.max(0,Math.round(vv.offsetTop))+'px');
    document.body.classList.toggle('kb-open',kb>80);
  }
  function keepFocusedVisible(el){
    if(!el||!el.matches||!el.matches('input,textarea,select'))return;
    const sc=el.closest('.rc-mbody')||el.closest('.modal')||el.closest('#view');
    if(!sc||sc.scrollHeight<=sc.clientHeight+2)return;
    const vv=window.visualViewport;
    const scR=sc.getBoundingClientRect(),elR=el.getBoundingClientRect();
    const vTop=Math.max(scR.top+16,vv?vv.offsetTop+16:16);
    const vBot=Math.min(scR.bottom-20,vv?vv.offsetTop+vv.height-20:window.innerHeight-20);
    if(vBot<=vTop)return;
    if(elR.bottom>vBot||elR.top<vTop){
      const targetOffset=elR.top-vTop-Math.max(0,(vBot-vTop-elR.height)*0.38);
      sc.scrollTo({top:Math.max(0,sc.scrollTop+targetOffset),behavior:'smooth'});
    }
  }
  syncVV();
  if(window.visualViewport){
    const onVV=()=>{syncVV();const ae=document.activeElement;if(ae)requestAnimationFrame(()=>keepFocusedVisible(ae))};
    window.visualViewport.addEventListener('resize',onVV);
    window.visualViewport.addEventListener('scroll',syncVV);
  }
  window.addEventListener('resize',syncVV);
  document.addEventListener('focusin',e=>{
    const el=e.target;
    if(!el||!el.matches||!el.matches('input,textarea,select'))return;
    if(!(window.innerWidth<=760||(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches)))return;
    setTimeout(()=>{syncVV();keepFocusedVisible(el)},90);
    setTimeout(()=>{syncVV();keepFocusedVisible(el)},320);
  });
  document.addEventListener('focusout',()=>{setTimeout(syncVV,120)});
  const initModalLayout=()=>{all();syncVV();
    new MutationObserver(ms=>{ms.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('.ov'))n.querySelectorAll('.modal').forEach(fix);else if(n.matches&&n.matches('.ov .modal'))fix(n)}))}).observe(document.body,{childList:true,subtree:false});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initModalLayout);
  else initModalLayout();
})();
;
/* Logo dan ikon disimpan terpisah agar di-cache oleh browser dan PWA. */
const LOGO='/logo.png',ICON='/logo-icon.png';
;
/* Rencala · app.js (gabungan semua blok <script> lama, urutan eksekusi dipertahankan).
   Sengaja BUKAN modul/IIFE: beberapa bagian menimpa fungsi global (schedule, render) lewat window. */

/* ======================================================================
   [1/9] Inti aplikasi (data, sinkron Supabase, jadwal, kanban, timeline, ekspor PPT, risiko, versi)
   ====================================================================== */
const DAY=864e5, DW=30, COLORS=["#1D4ED8","#15803D","#D97706","#4338CA","#DC2626","#0E7490"];
const ST={open:"Open",prog:"On Progress",pend:"Pending",done:"Done"},SC={open:"#64748B",prog:"#1D4ED8",pend:"#D97706",done:"#15803D"};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pd=s=>Date.parse(s+"T00:00:00Z"), fd=n=>new Date(n).toISOString().slice(0,10);
const lbl=(n,o)=>new Date(n).toLocaleDateString('id-ID',Object.assign({timeZone:"UTC"},o));
const wibTodayMs=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),g=k=>+p.find(x=>x.type===k).value;return Date.UTC(g('year'),g('month')-1,g('day'))};
let today=wibTodayMs();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){const nw=wibTodayMs();if(nw!==today){today=nw;if(typeof render==='function')render()}}});
setInterval(()=>{const nw=wibTodayMs();if(nw!==today){today=nw;if(typeof render==='function')render()}},60000);
const uid=()=>Math.random().toString(36).slice(2,9);

function seed(){
  const mk=(p,n,type,title,st,a,b,who,pr,pg,pred,par)=>({id:p+n,pid:p,num:n,type,title,status:st,start:fd(today+a*DAY),end:fd(today+b*DAY),who:who||'',prio:pr||'sedang',prog:pg||0,pred:pred||'',parent:par?p+par:''});
  const P=[{id:'a',name:'Website Perusahaan',key:'WEB',color:COLORS[0],n:11},{id:'b',name:'Aplikasi Mobile',key:'APP',color:COLORS[1],n:7}];
  return {projects:P,cur:'a',view:'timeline',zoom:'day',collapsed:{},tasks:[
    mk('a',1,'phase','Perencanaan','done',-12,-3),
    mk('a',2,'task','Riset kebutuhan pengguna','done',-12,-8,'Rina','tinggi',100,'',1),
    mk('a',3,'task','Rancangan wireframe','done',-7,-4,'Budi','sedang',100,'2',1),
    mk('a',4,'milestone','Desain disetujui','done',-3,-3,'Rina','tinggi',100,'3',1),
    mk('a',5,'phase','Pengembangan','doing',-2,14),
    mk('a',6,'task','Desain visual halaman utama','doing',-2,3,'Sari','tinggi',60,'4',5),
    mk('a',7,'task','Slicing HTML dan CSS','doing',4,10,'Dimas','sedang',20,'6',5),
    mk('a',8,'task','Integrasi form kontak','todo',11,14,'Dimas','rendah',0,'7',5),
    mk('a',9,'phase','Peluncuran','todo',15,20),
    mk('a',10,'task','Uji coba di berbagai perangkat','todo',15,19,'Rina','sedang',0,'8',9),
    mk('a',11,'milestone','Website resmi tayang','todo',20,20,'Budi','tinggi',0,'10',9),
    mk('b',1,'phase','Fondasi','doing',-8,6),
    mk('b',2,'task','Alur login dan registrasi','done',-8,-2,'Andi','tinggi',100,'',1),
    mk('b',3,'task','Layar beranda','doing',-1,6,'Lia','tinggi',50,'2',1),
    mk('b',4,'phase','Fitur dan rilis','todo',7,21),
    mk('b',5,'task','Notifikasi push','todo',7,13,'Andi','sedang',0,'3',4),
    mk('b',6,'task','Pengujian beta','todo',14,20,'Lia','sedang',0,'5',4),
    mk('b',7,'milestone','Rilis ke toko aplikasi','todo',21,21,'Andi','tinggi',0,'6',4)]};
}
let S;
try{S=rcClean(JSON.parse(localStorage.getItem("alurkerja.v2")))}catch(e){S=null}
if(!S||typeof S!=='object'||!Array.isArray(S.projects))S=seed();
if(!Array.isArray(S.tasks))S.tasks=[];
if(!Array.isArray(S.snaps))S.snaps=[];
if(!S.collapsed||typeof S.collapsed!=='object')S.collapsed={};
S.par=(S.par&&typeof S.par==='object'&&Array.isArray(S.par.work))?S.par:{work:[1,2,3,4,5],cuti:true,off:{},custom:[]};
if(!S.par.off||typeof S.par.off!=='object')S.par.off={};
if(!Array.isArray(S.par.custom))S.par.custom=[];
S.lang=S.lang||'id';
S.tasks.forEach(t=>{if(t&&!t.stat)t.stat={done:'done',doing:'prog',todo:'open'}[t.status]||'open'});
/* ===== SUPABASE v2: data per proyek + password per proyek (dicek di server) ===== */
const SB_URL="https://xythtchplweeikfwzwof.supabase.co";
const SB_KEY="sb_publishable_ewsZ_M9R4yCmsFQfsw1MbQ_lYsltkET";
const SB_ON=!SB_URL.startsWith("ISI_")&&!SB_KEY.startsWith("ISI_");
const SB_H=SB_KEY.startsWith("sb_")?{apikey:SB_KEY,"Content-Type":"application/json"}:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"};
/* ===== AUTH: identitas tiap browser (anonymous sign-in) + sesi Admin yang tersimpan =====
   Setiap browser otomatis punya auth.uid() yang menetap, tanpa daftar.
   Sesi Admin (login email/password) disimpan dan diperpanjang otomatis dengan refresh token,
   jadi Admin tidak perlu login ulang tiap membuka web, sampai dia menekan Keluar. */
/* catatan error non-fatal: jangan ditelan diam-diam (lihat console) */
console.info('[rencala] build 2026-12-14-a (viewer baca-saja penuh, sesi admin dibatasi, impor backup divalidasi)');
const warn=(t,e)=>{try{console.warn('[rencala] '+t,e)}catch(_){}};
const AUTH=(()=>{
  const KA='rencala.auth.anon',KM='rencala.auth.admin';
  const ADM_MAX=12*3600,ADM_IDLE=30*60;   // detik: umur mutlak sesi Admin & batas tanpa aktivitas
  const ld=(k,st)=>{try{return JSON.parse((st||localStorage).getItem(k)||'null')}catch(e){return null}};
  const sv=(k,v,st)=>{try{const m=st||localStorage;v?m.setItem(k,JSON.stringify(v)):m.removeItem(k)}catch(e){warn('simpan sesi login',e)}};
  /* identitas anonim tetap di localStorage; sesi Admin hanya di sessionStorage (hilang saat tab ditutup) */
  let anon=ld(KA),adm=ld(KM,sessionStorage),inflight=null,lastFail=null,lastTouch=0;const subs=[];
  const now=()=>Math.floor(Date.now()/1000);
  const norm=d=>({access_token:d.access_token,refresh_token:d.refresh_token,expires_at:d.expires_at||(now()+(d.expires_in||3600)),user_id:(d.user&&d.user.id)||null,email:(d.user&&d.user.email)||''});
  const admExpired=()=>{if(!adm)return false;const t=now();return !!((adm.login_at&&t-adm.login_at>ADM_MAX)||(adm.last_act&&t-adm.last_act>ADM_IDLE))};
  const cur=()=>(adm&&!admExpired())?adm:anon;
  const fresh=()=>{const s=cur();return !!(s&&s.access_token&&s.expires_at-now()>60)};
  const fire=()=>subs.forEach(f=>{try{f()}catch(e){warn('listener auth',e)}});
  const bad=e=>!!(e&&e.status&&e.status>=400&&e.status<500);
  async function post(path,body){
    const r=await fetch(SB_URL+path,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){const e=new Error(d.msg||d.message||d.error_description||('auth '+r.status));e.status=r.status;throw e}
    return d;
  }
  const refresh=async s=>norm(await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh_token}));
  async function revoke(x){   // cabut sesi di server (refresh token ikut mati); gagal = diabaikan
    if(!x||!x.access_token)return;
    const go=tok=>fetch(SB_URL+'/auth/v1/logout?scope=local',{method:'POST',keepalive:true,headers:{apikey:SB_KEY,Authorization:'Bearer '+tok}});
    try{let r=await go(x.access_token);
      if(r.status===401&&x.refresh_token){const n=await refresh(x);r=await go(n.access_token)}
    }catch(e){warn('cabut sesi di server',e)}
  }
  function logoutAdmin(){const o=adm;adm=null;sv(KM,null,sessionStorage);lastFail=null;fire();return revoke(o)}
  async function ensure(){
    if(adm&&admExpired())logoutAdmin();
    if(fresh())return cur();
    if(inflight)return inflight;
    if(lastFail&&Date.now()-lastFail.t<30000)throw lastFail.e;   // jangan membanjiri server kalau auth gagal
    inflight=(async()=>{
      try{
        if(adm){
          try{adm=Object.assign(await refresh(adm),{email:adm.email,login_at:adm.login_at,last_act:adm.last_act});sv(KM,adm,sessionStorage);lastFail=null;return adm}
          catch(e){if(!bad(e))throw e;adm=null;sv(KM,null,sessionStorage);fire()}
        }
        if(anon){
          try{anon=await refresh(anon);sv(KA,anon);lastFail=null;return anon}
          catch(e){if(!bad(e))throw e;anon=null;sv(KA,null)}
        }
        anon=norm(await post('/auth/v1/signup',{data:{},gotrue_meta_security:{}}));
        sv(KA,anon);lastFail=null;fire();return anon;
      }catch(e){lastFail={t:Date.now(),e};throw e}
      finally{inflight=null}
    })();
    return inflight;
  }
  {const old=ld(KM);if(old){sv(KM,null);revoke(old)}}   // sesi Admin lama di localStorage: dicabut & dihapus
  return{
    cur,fresh,ensure,
    admin:()=>adm,
    adminExpired:admExpired,
    touch:()=>{if(!adm||admExpired())return;const t=now();if(t-lastTouch<10)return;lastTouch=t;adm.last_act=t;sv(KM,adm,sessionStorage)},
    logoutAdmin,
    uid:()=>{const s=cur();return(s&&s.user_id)||null},
    headers:()=>{const s=cur();return s&&s.access_token?{apikey:SB_KEY,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'}:SB_H},
    onChange:f=>{subs.push(f)},
    setAdmin:s=>{if(!s){logoutAdmin();return}adm=Object.assign(s,{login_at:s.login_at||now(),last_act:now()});sv(KM,adm,sessionStorage);lastFail=null;fire()},
    async passwordSignIn(email,password){return norm(await post('/auth/v1/token?grant_type=password',{email,password}))},
    async rpcWith(token,fn,args){
      const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args||{})});
      if(!r.ok){const e=new Error(String(r.status));e.status=r.status;throw e}
      return r.json().then(rcClean);
    }
  };
})();
const rpc=(fn,args,keep)=>{
  const go=()=>fetch(SB_URL+"/rest/v1/rpc/"+fn,{method:"POST",keepalive:!!keep,headers:AUTH.headers(),body:JSON.stringify(args||{})})
    .then(r=>{if(!r.ok)throw new Error(r.status);return r.json().then(rcClean)});
  return AUTH.fresh()?go():AUTH.ensure().catch(()=>null).then(go);
};
/* Pesan saat server mengunci percobaan password (respons membawa locked:true) */
const lockMsg=r=>{let n=null;const u=r&&(r.locked_until||r.lockedUntil||r.until);
  if(u){const t=new Date(u).getTime();if(!isNaN(t))n=Math.ceil((t-Date.now())/60000)}
  if(n==null&&r&&r.retry_sec!=null&&!isNaN(+r.retry_sec))n=Math.ceil(+r.retry_sec/60);
  if(n==null&&r){const s=r.retry_after_sec!=null?r.retry_after_sec:(r.retry_after!=null?r.retry_after:(r.wait_sec!=null?r.wait_sec:r.seconds));if(s!=null&&!isNaN(+s))n=Math.ceil(+s/60);else if(r.minutes!=null&&!isNaN(+r.minutes))n=Math.ceil(+r.minutes)}
  return "Terlalu banyak percobaan, coba lagi dalam "+(n!=null&&n>0?n+" menit":"beberapa menit")};
let LK={},VIS={};            // id proyek -> {locked:true/false, ok:true kalau isinya sudah terbuka}
let SYNCED={};        // id proyek -> JSON terakhir yang sama dengan server
let cloudReady=false,cloudTimer=null,pushing=false,pushAgain=false;
let REM={};try{localStorage.removeItem("alurkerja.pw");localStorage.removeItem("alurkerja.pw2")}catch(e){}
const PW={};    // password proyek hanya disimpan di memori sesi (tidak di localStorage plaintext)
const saveREM=()=>{try{localStorage.removeItem("alurkerja.pw2")}catch(e){}};
const setPW=(id,pw,rem)=>{PW[id]=pw;if(rem)REM[id]=pw;else delete REM[id];saveREM()};
const delPW=id=>{delete PW[id];delete REM[id];saveREM()};
const LOCKED=()=>{const p=proj(),l=p&&LK[p.id];return !!(l&&l.locked&&!l.ok)};
try{const ids=JSON.parse(localStorage.getItem("alurkerja.lk")||"[]");
  ids.forEach(id=>{if(!PW[id])LK[id]={locked:true,ok:false}});
  const gone=new Set(ids.filter(id=>!PW[id]));
  if(gone.size){S.tasks=(S.tasks||[]).filter(t=>!gone.has(t.pid));S.snaps=(S.snaps||[]).filter(x=>!(x.p&&gone.has(x.p.id)))}
}catch(e){warn('baca cache kunci',e)}
const FIRST=(()=>{if(!SB_ON)return false;try{return !localStorage.getItem("alurkerja.v2")}catch(_){return false}})();   // browser baru: belum ada cache
let gateEl=null;
function bootGate(on){
  if(on&&!gateEl){
    gateEl=document.createElement("div");gateEl.id="bootGate";gateEl.setAttribute("role","status");gateEl.setAttribute("aria-live","polite");
    gateEl.innerHTML='<div class="rc-sk-gate"><div class="rc-sk-wrap" aria-hidden="true"><div class="rc-sk-hero"><div class="rc-sk-av"></div><div class="rc-sk-hlines"><i style="width:140px;height:12px"></i><i style="width:230px;height:28px"></i><i style="width:300px;height:13px"></i></div></div><div class="rc-sk-kpis"><div class="rc-sk-kpi"><i></i><b></b><span></span></div><div class="rc-sk-kpi"><i></i><b></b><span></span></div><div class="rc-sk-kpi"><i></i><b></b><span></span></div><div class="rc-sk-kpi"><i></i><b></b><span></span></div></div><div class="rc-sk-tr"><div class="rc-sk-card"><div class="rc-sk-ch"></div><div class="rc-sk-tb"><div class="rc-sk-ring"></div><div class="rc-sk-bars"><i></i><i></i><i></i><i></i></div></div></div><div class="rc-sk-card"><div class="rc-sk-ch"></div><div class="rc-sk-bars"><i></i><i></i><i></i><i></i><i></i></div></div></div><div class="rc-sk-list"><div class="rc-sk-rh"></div><div class="rc-sk-row"><div class="rc-sk-sq"></div><i></i><i></i><i></i></div><div class="rc-sk-row"><div class="rc-sk-sq"></div><i></i><i></i><i></i></div><div class="rc-sk-row"><div class="rc-sk-sq"></div><i></i><i></i><i></i></div></div></div><div class="rc-sk-status"><i aria-hidden="true"></i><span>Menyinkronkan data proyek…</span></div></div>';
    document.body.appendChild(gateEl);
  }else if(!on&&gateEl){
    const g=gateEl;gateEl=null;
    g.classList.add('out');
    setTimeout(()=>{g.remove();window.dispatchEvent(new CustomEvent('rencala:gate-off'))},140);
  }
}
if(FIRST&&/^#share=[A-Za-z0-9_-]{16,128}$/.test(String(location.hash||''))){bootGate(true);setTimeout(()=>bootGate(false),1800)}
function badge(t,ok){let b=document.getElementById("cloudBadge");if(!b){b=document.createElement("div");b.id="cloudBadge";b.innerHTML="<i></i><span></span>"}
const tr=document.querySelector(".title-row");if(tr&&b.parentNode!==tr){tr.insertBefore(b,(document.getElementById("ptitle")||{}).nextSibling||null)}else if(!b.parentNode)document.body.appendChild(b);
const txt=String(t).replace(/^\s*☁\s*/,"");b.lastChild.textContent=txt;b.title=txt;b.className=ok==="warn"?"warn":ok?"ok":"err";b.style.opacity="";clearTimeout(b._t);
if(ok===true){if(/simpan|sinkron/i.test(txt))window.__rcDirty=false;b.classList.remove("mini");void b.offsetWidth;b.classList.add("denyut");b._t=setTimeout(()=>b.classList.add("mini"),2400)}else b.classList.remove("mini")}
const pay=id=>{const p=S.projects.find(x=>x.id===id);return p?{name:p.name,meta:p,tasks:S.tasks.filter(t=>t.pid===id),snaps:(S.snaps||[]).filter(x=>x.p&&x.p.id===id)}:null};
let retryT=0;const DK='alurkerja.dirty';
const dirtyGet=()=>{try{return JSON.parse(localStorage.getItem(DK)||'{}')}catch(e){return{}}};
const dirtySet=d=>{try{localStorage.setItem(DK,JSON.stringify(d))}catch(e){console.warn('dirty tidak tersimpan',e)}};
const pendingQueueIds=()=>{
  const set=new Set(Object.keys(dirtyGet()));
  try{const cur=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'null');if(cur){(Array.isArray(cur.ids)?cur.ids:cur.id?[cur.id]:[]).forEach(x=>{if(x)set.add(x)})}}catch(e){warn('antrean sinkron',e)}
  if(!set.size)return[];
  if(!S||!Array.isArray(S.projects)||!S.projects.length)return[];
  return [...set].filter(id=>{
    const p=S.projects.find(x=>x&&x.id===id&&!x.ph);
    if(!p)return false;
    const l=LK[id];if(l&&((l.locked&&!l.ok)||l.stale))return false;
    if(typeof ROLE!=='undefined'&&!ROLE.canEdit(id))return false;
    return true;
  });
};
const prunePhantomDirty=()=>{
  try{
    if(!S||!Array.isArray(S.projects))return;
    const valid=new Set(S.projects.filter(p=>p&&!p.ph).map(p=>p.id));
    const d=dirtyGet();let changed=false;
    Object.keys(d).forEach(k=>{if(!valid.has(k)){delete d[k];changed=true}});
    if(changed)dirtySet(d);
    const cur=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'null');
    if(cur){
      const arr=Array.isArray(cur.ids)?cur.ids:cur.id?[cur.id]:[];
      const left=arr.filter(k=>valid.has(k));
      if(left.length!==arr.length){
        if(left.length)localStorage.setItem('rencala_pending_sync_v1',JSON.stringify({ids:left,savedAt:cur.savedAt||Date.now()}));
        else localStorage.removeItem('rencala_pending_sync_v1');
      }
    }
  }catch(e){warn('antrean sinkron',e)}
};
const emitSyncQueue=()=>{try{const ids=pendingQueueIds();window.dispatchEvent(new CustomEvent('rencala:sync-queue',{detail:{count:ids.length,ids}}))}catch(e){warn('antrean sinkron',e)}};
window.rcPendingSyncCount=()=>pendingQueueIds().length;
const markDirty=id=>{const d=dirtyGet();if(d[id]===undefined){d[id]=REV[id]||0;dirtySet(d)}emitSyncQueue()};   // simpan rev dasar: bentrok tetap terdeteksi
const clearDirty=id=>{const d=dirtyGet();if(id in d){delete d[id];dirtySet(d)}try{const cur=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'null');if(cur){const left=(Array.isArray(cur.ids)?cur.ids:cur.id?[cur.id]:[]).filter(x=>x!==id);if(left.length)localStorage.setItem('rencala_pending_sync_v1',JSON.stringify({ids:left,savedAt:cur.savedAt||Date.now()}));else localStorage.removeItem('rencala_pending_sync_v1')}}catch(e){warn('antrean sinkron',e)}emitSyncQueue()};
window.rcSyncNow=async function(){
  if(!SB_ON)return{ok:true,count:0,disabled:true};
  if(navigator.onLine===false){emitSyncQueue();return{ok:false,offline:true,count:pendingQueueIds().length}}
  try{if(!cloudReady)await cloudLoad()}catch(_){}
  if(cloudReady){prunePhantomDirty();await cloudPush()}
  const c=pendingQueueIds().length;
  emitSyncQueue();
  return{ok:c===0,count:c};
};
async function cloudPush(keep){
  if(!SB_ON||!cloudReady)return;
  if(pushing){pushAgain=true;return}
  pushing=true;let ok=true;
  try{
    for(const p of S.projects.slice()){
      if(p.ph)continue;
      const l=LK[p.id];if(l&&((l.locked&&!l.ok)||l.stale))continue;       // belum dibuka: jangan timpa apa pun
      if(typeof ROLE!=='undefined'&&!ROLE.canEdit(p.id))continue;   // Viewer: tidak mengirim perubahan
      const d=pay(p.id);if(!d||CONF[p.id])continue;const js=JSON.stringify(d);
      if(SYNCED[p.id]===js)continue;
      try{
        markDirty(p.id);
        const r=await saveP(p.id,d,keep);
        if(r.ok){clearDirty(p.id);if(r.rev!=null)REV[p.id]=r.rev;delete CONF[p.id];delete REMX[p.id];delete FORCE[p.id];SYNCED[p.id]=js;if(!LK[p.id])LK[p.id]={locked:false,ok:true};if(typeof window.__rcBumpSignal==='function')window.__rcBumpSignal(p.id,r.rev||REV[p.id]||0)}
        else{ok=false;if(r.err==="conflict")onConflict(p.id);else if(r.err==="badpw"||r.locked){if(r.locked&&typeof toast==="function")toast(lockMsg(r));LK[p.id]={locked:true,ok:false};delPW(p.id);render()}}
      }catch(e){ok=false;console.warn('simpan proyek gagal',p.id,e)}
    }
    const sj=JSON.stringify({par:S.par});
    if(SYNCED.__s!==sj&&(typeof ROLE==='undefined'||ROLE.isAdm())){
      try{const a={p_id:"__settings",p_pw:null,p_name:"",p_meta:{par:S.par},p_tasks:[],p_snaps:[]};const r=await rpc("proj_save2",Object.assign(a,{p_base:0,p_force:true}),keep);
        if(r.ok)SYNCED.__s=sj;else ok=false}catch(e){ok=false;console.warn('simpan pengaturan gagal',e)}
    }
  }finally{pushing=false;emitSyncQueue()}
  badge(ok?"tersimpan":"sebagian gagal simpan (data aman di browser)",ok);
  if(!ok&&!retryT)retryT=setTimeout(()=>{retryT=0;cloudPush()},15000);   // coba lagi otomatis
  if(pushAgain){pushAgain=false;cloudPush()}
}
function cloudDelete(id){
  if(!SB_ON||!cloudReady)return;
  adminRpc("admin_delete_project",{p_project:id}).then(r=>{
    if(r.ok){delete SYNCED[id];delete LK[id];delPW(id);rpc("proj_cleanup").catch(e=>warn("proj_cleanup",e));badge("proyek dihapus",true)}
    else badge("gagal hapus di server (password salah?)",false)
  }).catch(()=>badge("gagal hapus di server",false));
}
/* ===== Viewer = baca-saja penuh =====
   Semua pengguna yang boleh melihat proyek menerima data penuh (aktivitas, jadwal, risiko, isu).
   Hak UBAH tetap ditegakkan di server (proj_save2 + RLS) dan di UI lewat ROLE.canEdit / isRO.
   Server lama yang masih membalas mode 'summary' tidak dipakai: proyeknya ditandai stale dan tidak pernah dikirim balik. */
let SRV_OLD=false;
const isSummaryResp=g=>!!(g&&g.mode==='summary');
function warnOldServer(){if(SRV_OLD)return;SRV_OLD=true;try{badge("server belum diperbarui: proj_get masih mode ringkasan",false);toast('Server belum diperbarui. Detail proyek belum bisa ditampilkan.')}catch(e){warn('server lama',e)}}
async function cloudLoad(){
  if(!SB_ON)return;
  try{
    const [,list,st]=await Promise.all([loadRevs(),rpc("proj_list"),rpc("proj_get",{p_id:"__settings",p_pw:null}).catch(e=>{warn("muat pengaturan",e);return null})]);
    if(!list.length){
      cloudReady=true;VIS={};
      if(AUTH.admin()){badge("terhubung (data pertama dikirim)",true);cloudPush();return}   // DB kosong + Admin: perilaku lama
      /* bukan Admin: daftar kosong = tidak ada yang boleh dilihat. Jangan kirim apa pun, buang cache lama, kecuali pekerjaan lokal yang belum terkirim */
      const dk=dirtyGet(),keep=new Set(Object.keys(dk));
      S.projects=S.projects.filter(p=>keep.has(p.id)&&!p.ph);
      S.tasks=S.tasks.filter(t=>keep.has(t.pid));S.snaps=(S.snaps||[]).filter(x=>x.p&&keep.has(x.p.id));
      if(st&&st.ok&&st.meta&&st.meta.par)S.par=st.meta.par;
      S.par=S.par||{work:[1,2,3,4,5],cuti:true,off:{},custom:[]};
      SYNCED={};SYNCED.__s=JSON.stringify({par:S.par});
      bootGate(false);badge("terhubung",true);render();
      if(S.projects.length)cloudPush();
      return}
    const got=await Promise.all(list.map(async it=>{
      const id=it.id,l={locked:!!it.locked,ok:!it.locked};let g=null;
      if(!it.locked||PW[id]){
        g=await rpc("proj_get",{p_id:id,p_pw:PW[id]||null});
        if(isSummaryResp(g)){warnOldServer();l.ok=false;l.stale=true;return {id,it,l,g:null}}
        if(g.ok)l.ok=true;else{l.ok=false;if(g.err==="badpw")delPW(id)}
      }
      return {id,it,l,g:g&&g.ok?g:null};
    }));
    if(!AUTH.admin()){try{localStorage.removeItem('rencala.adm.codes')}catch(_){}}
    const projects=[],tasks=[],snaps=[];LK={};VIS={};list.forEach(it=>{
      VIS[it.id]={vis:it.vis||'private',grant:!!it.grant,code:!!it.code};
      if(typeof it.code==='string'&&it.code.trim())setAdminCode(it.id,it.code.trim());
      else if(typeof it.access_code==='string'&&it.access_code.trim())setAdminCode(it.id,it.access_code.trim());
      else if(!it.code)setAdminCode(it.id,'');
    });
    const dirty=dirtyGet(),keepLocal={};   // perubahan lokal yang belum pernah dikonfirmasi server: JANGAN ditimpa
    try{
      const pend=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'null');
      const pids=pend?(Array.isArray(pend.ids)?pend.ids:pend.id?[pend.id]:[]):[];
      for(const pid of pids){if(dirty[pid]===undefined){dirty[pid]=REV[pid]||0;if(typeof markDirty==='function')markDirty(pid)}}
    }catch(_){}
    for(const id of Object.keys(dirty)){const d=pay(id);if(d&&d.tasks)keepLocal[id]=d}
    for(const x of got){
      LK[x.id]=x.l;
      const kl=x.g&&keepLocal[x.id];
      if(kl){projects.push(Object.assign({},kl.meta,{id:x.id}));tasks.push(...kl.tasks);snaps.push(...kl.snaps);REV[x.id]=dirty[x.id];continue}
      const meta=Object.assign({},x.g?x.g.meta:x.it.meta,{id:x.id});
      projects.push(meta);
      if(x.g){tasks.push(...x.g.tasks);snaps.push(...(x.g.snaps||[]))}
    }
    S.projects=projects;S.tasks=tasks;S.snaps=snaps;
    if(S.cur&&!S.projects.some(p=>p.id===S.cur)){S.cur=(S.projects[0]||{}).id;if(S.view!=='admin'&&S.view!=='params')S.view='home'}
    if(st&&st.ok&&st.meta&&st.meta.par)S.par=st.meta.par;
    S.par=S.par||{work:[1,2,3,4,5],cuti:true,off:{},custom:[]};
    (S.tasks||[]).forEach(t=>{if(!t.stat)t.stat={done:'done',doing:'prog',todo:'open'}[t.status]||'open'});
    SYNCED={};
    {const tByP=new Map(),sByP=new Map();
      for(const t of tasks){let a=tByP.get(t.pid);if(!a){a=[];tByP.set(t.pid,a)}a.push(t)}
      for(const s of snaps){const pid=s&&s.p&&s.p.id;if(!pid)continue;let a=sByP.get(pid);if(!a){a=[];sByP.set(pid,a)}a.push(s)}
      for(const p of projects){if(LK[p.id].ok&&!keepLocal[p.id])SYNCED[p.id]=JSON.stringify({name:p.name,meta:p,tasks:tByP.get(p.id)||[],snaps:sByP.get(p.id)||[]})}
    }
    SYNCED.__s=JSON.stringify({par:S.par});
    bootGate(false);cloudReady=true;badge("terhubung",true);render();
    if(Object.keys(keepLocal).length){badge("Ada perubahan lokal belum terkirim, mengirim ulang…",false);cloudPush()}
  }catch(e){badge(e.message==="404"?"jalankan SQL v2 di Supabase dulu":"Offline, pakai data lokal",false)}finally{bootGate(false)}
}
const save=()=>{
  if(gateEl)return;
  hist();
  try{
    const out=new Set(Object.keys(LK).filter(id=>LK[id].locked&&!REM[id]));
    const c=out.size?{...S,tasks:(S.tasks||[]).filter(t=>!out.has(t.pid)),snaps:(S.snaps||[]).filter(x=>!(x.p&&out.has(x.p.id)))}:S;
    try{
      localStorage.setItem("alurkerja.v2",JSON.stringify(c));
    }catch(qe){
      const slim={...c,snaps:(c.snaps||[]).slice(-3)};
      try{
        localStorage.setItem("alurkerja.v2",JSON.stringify(slim));
        if(window.RencalaPatch&&typeof window.RencalaPatch.showQuotaBanner==='function')window.RencalaPatch.showQuotaBanner('Penyimpanan browser sempat penuh. Versi lama dipangkas otomatis menjadi 3 versi terbaru agar perubahan tetap tersimpan.');
        else if(typeof toast==='function')toast('Memori browser hampir penuh; versi lama diringkas otomatis.');
      }catch(qe2){
        if(window.RencalaPatch&&typeof window.RencalaPatch.showQuotaBanner==='function')window.RencalaPatch.showQuotaBanner('Penyimpanan browser penuh dan perubahan terakhir belum tersimpan lokal. Unduh cadangan JSON sekarang lalu bersihkan versi proyek lama.');
        else if(typeof toast==='function')toast('Gagal menyimpan ke browser: kuota penyimpanan penuh.');
      }
    }
    localStorage.setItem("alurkerja.lk",JSON.stringify(Object.keys(LK).filter(id=>LK[id].locked)));
  }catch(e){warn("simpan cache lokal",e);if(typeof badge==="function")badge("gagal menyimpan cache di browser",false)}
  if(SB_ON&&cloudReady){clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>cloudPush(),800)}
};
addEventListener("pagehide",()=>{if(cloudTimer){clearTimeout(cloudTimer);cloudPush(true)}});

async function lockNow(){
  const p=proj(),l=LK[p.id];if(!l||!l.locked||!l.ok)return;
  badge("menyimpan sebelum mengunci…",true);
  await cloudPush();
  while(pushing)await new Promise(r=>setTimeout(r,100));
  if(SYNCED[p.id]!==JSON.stringify(pay(p.id))){badge("ada perubahan belum tersimpan, belum dikunci",false);return}
  S.tasks=S.tasks.filter(t=>t.pid!==p.id);
  S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===p.id));
  delPW(p.id);LK[p.id]={locked:true,ok:false};
  render();badge("proyek dikunci di perangkat ini",true);
}

/* --- layar kunci & pengaturan password --- */
function lockView(){
  const rows=[[150,0,34],[190,6,26],[130,14,40],[170,20,30],[140,28,36],[200,34,24],[160,42,38],[120,50,30]];
  const bg=rows.map(([w,l,bw])=>`<div class="r"><i style="width:${w}px"></i><span class="gt"><b style="margin-left:${l}%;width:${bw}%"></b></span></div>`).join("");
  $("#view").innerHTML=`<div class="lockwrap"><div class="lockbg" aria-hidden="true">${bg}</div><div class="lockfront"><div class="lockcard" role="group" aria-label="Proyek dikunci"><div class="lkic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div><h3>Proyek ini dikunci</h3><p>Isi <b>${esc(proj().name)}</b> dilindungi password dan tidak dimuat di perangkat ini sampai dibuka.</p><label class="f"><span>Password</span><input type="password" id="unlockPw" autocomplete="current-password"></label><label class="rem"><input type="checkbox" id="unlockRem"> Ingat di perangkat ini (jangan di perangkat bersama)</label><p class="err" id="unlockErr"></p><button type="button" class="btn" id="unlockBtn">Buka proyek</button></div></div></div>`;
  setTimeout(()=>{const i=$("#unlockPw");i&&i.focus()},0);
}
async function unlock(){
  const p=proj(),inp=$("#unlockPw"),err=$("#unlockErr"),btn=$("#unlockBtn");
  if(!inp||!inp.value){if(err)err.textContent="Isi password dulu.";return}
  const pw=inp.value;btn.disabled=true;err.textContent="Memeriksa…";
  try{
    const g=await rpc("proj_get",{p_id:p.id,p_pw:pw});
    if(!g.ok){err.textContent=g.locked?lockMsg(g):(g.err==="badpw"?"Password salah.":"Proyek tidak ditemukan di server.");btn.disabled=false;return}
    setPW(p.id,pw,$("#unlockRem").checked);
    Object.assign(p,g.meta,{id:p.id});
    S.tasks=S.tasks.filter(t=>t.pid!==p.id).concat(g.tasks);
    S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===p.id)).concat(g.snaps||[]);
    LK[p.id]={locked:true,ok:true};SYNCED[p.id]=JSON.stringify(pay(p.id));
    render();
  }catch(e){err.textContent="Gagal terhubung ke server. Coba lagi.";btn.disabled=false}
}
function openPw(){
  const l=LK[proj().id]||{locked:false};
  $("#pwOldWrap").style.display=l.locked?"":"none";$("#pwRemove").style.display=l.locked?"":"none";
  $("#mpw").textContent=l.locked?"Ganti atau hapus password":"Beri password proyek";
  $("#pwInfo").textContent=l.locked?"Proyek ini dikunci. Isi password saat ini untuk mengubahnya.":"Setelah diberi password, isi proyek ini hanya bisa dibuka oleh yang tahu passwordnya.";
  ["pwOld","pwNew","pwNew2"].forEach(i=>$("#"+i).value="");$("#pwErr").textContent="";
  if(typeof window.resetPwEyes==="function")window.resetPwEyes($("#ovPw"));
  $("#ovPw").classList.add("on");setTimeout(()=>$(l.locked?"#pwOld":"#pwNew").focus(),0);
}
async function pwSave(remove){
  const p=proj(),l=LK[p.id]||{locked:false},err=$("#pwErr"),old=l.locked?$("#pwOld").value:null,nw=remove?"":$("#pwNew").value;
  if(!SB_ON||!cloudReady){err.textContent="Belum terhubung ke Supabase. Tunggu badge hijau lalu coba lagi.";return}
  if(l.locked&&!old){err.textContent="Isi password saat ini.";return}
  if(!remove){
    if(nw.length<8){err.textContent="Password baru minimal 8 karakter.";return}
    if(nw!==$("#pwNew2").value){err.textContent="Ulangi password tidak sama.";return}
  }
  err.textContent="Menyimpan…";
  try{
    await cloudPush();                                   // pastikan proyek sudah ada di server
    const r=await rpc("proj_set_pw",{p_id:p.id,p_old:old,p_new:nw});
    if(!r.ok){err.textContent=r.locked?lockMsg(r):(r.err==="badpw"?"Password saat ini salah.":"Proyek belum tersimpan di server, coba lagi.");return}
    if(remove){delPW(p.id);LK[p.id]={locked:false,ok:true}}
    else{setPW(p.id,nw,false);LK[p.id]={locked:true,ok:true}}
    closeAll();render();badge(remove?"password dihapus":"password dipasang",true);
  }catch(e){err.textContent="Gagal terhubung ke server. Coba lagi."}
}
document.addEventListener("click",e=>{
  if(e.target.closest("#unlockBtn"))unlock();
  if(e.target.closest("#pwBtn"))openPw();if(e.target.closest("#lockNowBtn"))lockNow();
  if(e.target.closest("#pwSave"))pwSave(false);
  if(e.target.closest("#pwRemove"))pwSave(true);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target.id==="unlockPw")unlock();
  if(e.key==="Enter"&&["pwOld","pwNew","pwNew2"].includes(e.target.id))pwSave(false);
});
const proj=()=>S.projects.find(p=>p.id===S.cur)||S.projects[0];
const isParent=p=>!!(p&&p.kind==='parent');
const parentOf=p=>(p&&p.kind==='child'&&p.parentId&&!isParent(p))?(S.projects.find(x=>x.id===p.parentId&&isParent(x)&&!x.ph)||null):null;
const isChild=p=>!!parentOf(p);
const isStandalone=p=>!!(p&&!isParent(p)&&!isChild(p));
const projKind=p=>isParent(p)?'parent':isChild(p)?'child':'standalone';
const childrenOf=pid=>S.projects.filter(p=>!p.ph&&!isParent(p)&&p.kind==='child'&&p.parentId===pid);
const tasksOf=pid=>S.tasks.filter(t=>t.pid===pid);
const tasks=()=>S.tasks.filter(t=>t.pid===proj().id);
const keyOf=(t,pOvr)=>{const pr=pOvr||(t&&S.projects.find(x=>x.id===t.pid))||proj();return(pr?pr.key:'PRJ')+"-"+(t?t.num:'')};

function crumbHTML(p){
  const hm=`<a href="#" data-crumb="home">Beranda</a>`;
  if(S.view==='home')return `<span class="crumb-cur">Halaman utama</span>`;
  if(S.view==='admin'||S.view==='params')return `${hm}<span class="crumb-sep">/</span><span>Pengaturan</span><span class="crumb-sep">/</span><span class="crumb-cur">${S.view==='admin'?'Admin':'Kalender proyek'}</span>`;
  if(isParent(p))return `${hm}<span class="crumb-sep">/</span><span class="crumb-cur">${esc(p.name)}</span><span class="crumb-kind">Parent Project</span>`;
  const par=parentOf(p);
  if(par)return `${hm}<span class="crumb-sep">/</span><a href="#" data-crumb="${esc(par.id)}" title="Kembali ke Parent Project: ${esc(par.name)}">${esc(par.name)}</a><span class="crumb-sep">/</span><span class="crumb-cur">${esc(p.name)}</span><span class="crumb-kind child">Child Project</span>`;
  return `${hm}<span class="crumb-sep">/</span><span class="crumb-cur">${esc(p.name)}</span><span class="crumb-kind standalone">Proyek Tunggal</span>`;
}

function render(){
  try{autoNorm()}catch(e){console.warn('status otomatis',e)}
  if(!S.projects.length){S.projects.push({id:uid(),name:"Proyek pertama",key:"PRJ",color:COLORS[0],n:0,ph:!AUTH.admin()})}   // ph = penampung lokal pengunjung: tidak tampil, tidak dikirim
  if(S.projects.some(p=>p.ph)&&S.projects.some(p=>!p.ph))S.projects=S.projects.filter(p=>!p.ph);
  if(!S.projects.find(p=>p.id===S.cur))S.cur=S.projects[0].id;
  if(S.projects.every(p=>p.ph)&&!["home","admin","params"].includes(S.view))S.view="home";
  const curP=proj(),curPar=isParent(curP);
  if(curPar&&S.view==='board')S.view='dash';
  $("#projects").innerHTML=sideHTML();{const pc=$('#projCount'),np=S.projects.filter(p=>!p.ph&&!p.archived).length;if(pc)pc.textContent=np?'· '+np:''}
  HM=holMap();schedule();document.querySelectorAll('#lang button').forEach(b=>b.classList.toggle('on',b.dataset.l===S.lang));
  $("#ptitle").textContent=S.view==='home'?'Beranda':S.view==='admin'?'Admin':S.view==='params'?'Kalender proyek':curP.name;
  $('#goPar').classList.toggle('on',S.view==='params');$('#goAdmin').classList.toggle('on',S.view==='admin');$('#goAdmin').hidden=false;if(S.view==='params'||S.view==='admin')$('#grpSet').open=true;
  {const LKD=LOCKED(),PJ=S.view==='dash'||S.view==='board'||S.view==='timeline'||S.view==='risk';$('#addTask').hidden=S.view==='params'||LKD||curPar;$('#delProj').hidden=$('#verBtn').hidden=S.view==='params'||LKD;if($('#dlExport'))$('#dlExport').hidden=!PJ||LKD;$('#q').hidden=$('#fs').hidden=!(S.view==='board'||S.view==='timeline')||LKD;if($('#fs'))$('#fs').value=FS;{const ap=$('#archProj'),canArch=typeof isArchAdmin==='function'&&isArchAdmin();if(ap){ap.hidden=S.view==='params'||LKD||!PJ||!canArch;ap.textContent=curP&&curP.archived?'Pulihkan dari arsip':'Arsipkan proyek';}}{const pb=$('#pwBtn'),l=LK[curP.id];pb.hidden=!SB_ON||S.view==='params'||LKD;pb.innerHTML=l&&l.locked?ICO_LOCK+' <span>Password</span>':ICO_UNLOCK+' <span>Beri password</span>';const nb=$('#lockNowBtn');nb.hidden=!SB_ON||S.view==='params'||!(l&&l.locked&&l.ok);const ch=$('#lkChip');ch.hidden=S.view==='params'||!(l&&l.locked);ch.innerHTML=ICO_LOCK+' '+(l&&l.ok?'Dikunci · terbuka di perangkat ini':'Dikunci')}}
  {const H=S.view==='home'||S.view==='admin',HT=H||S.view==='params';if(PD&&S.view!=='params'){const dd=parDirty();PD=null;if(dd)toast('Perubahan kalender yang belum disimpan dibuang')}document.querySelector('.tabs').hidden=HT;document.querySelector('.crumb').innerHTML=crumbHTML(curP);{const k=document.querySelector('.crumb .crumb-kind');$('#rcKind').replaceChildren(...(k?[k]:[]));$('#rcInfo').hidden=HT}$('#goHome').classList.toggle('on',H);
    {const ab=$('#archBanner'),at=$('#archBannerTxt'),arb=$('#archRestoreBtn');if(ab){const show=!HT&&!LOCKED()&&!!(curP&&curP.archived),canArch=typeof isArchAdmin==='function'&&isArchAdmin();ab.hidden=!show;if(arb)arb.hidden=!canArch;if(show&&at)at.innerHTML=`Proyek ini berada di <strong>Arsip</strong>${curP.archAt?' (diarsipkan '+dmy(curP.archAt)+')':''}.${canArch?' Tidak dihitung di ringkasan proyek aktif.':' Hubungi Admin untuk memulihkan.'}`}}
    const tDash=document.querySelector('.tab[data-v="dash"]'),tBoard=document.querySelector('.tab[data-v="board"]'),tTl=document.querySelector('.tab[data-v="timeline"]');
    if(tDash)tDash.textContent=curPar?'Dashboard':'Overview';
    if(tBoard)tBoard.hidden=curPar;
    if(tTl)tTl.textContent=curPar?'Consolidated Gantt':'Timeline';
    const bp=$('#backParentBtn'),acb=$('#addChildBtn');
    const parRef=!HT?parentOf(curP):null;
    if(bp){bp.hidden=!parRef;if(parRef)bp.title='Kembali ke Parent Project: '+parRef.name}
    if(acb)acb.hidden=HT||isChild(curP)||LOCKED();
    if(HT)['addTask','infoProj','dupProj','archProj','delProj','verBtn','dlExport','pwBtn','lockNowBtn','lkChip','q','fs','backParentBtn','addChildBtn','rcSaveTplBtn','logBtn','moreBtn'].forEach(i=>{const e=$('#'+i);if(e)e.hidden=true});if(!H)bnWas=false;
    if(['dash','board','timeline','risk'].includes(S.view))S.pview=S.view;
    if(S.view!=='home'&&S.view!=='params'&&S.cur&&(S.recent||[])[0]!==S.cur){S.rkCell=null;S.recent=[S.cur].concat((S.recent||[]).filter(x=>x!==S.cur)).slice(0,30)}}
  document.querySelectorAll(".tab").forEach(b=>{b.classList.toggle("on",b.dataset.v===S.view);b.setAttribute("aria-selected",b.dataset.v===S.view)});
  S.view==='admin'?adminView():S.view==='home'?home():LOCKED()&&S.view!=='params'?lockView():S.view==="board"?board():S.view==='dash'?dash():S.view==='risk'?riskView():S.view==='params'?params():timeline();
  if(NEXT){const n=NEXT;NEXT=null;const el=document.querySelector(`[data-id='${n.id}'] [data-f='${n.f}']`);if(el){el.focus();el.select&&el.select()}}
  riskBadge();syncBar();syncChrome();if(!NOSAVE)save();
}

let KB_MOB_COL='all',KB_WHO='',KB_HI=false,KB_LATE=false,KB_GRP='';
document.getElementById('view').addEventListener('click',e=>{
  const b=e.target.closest('[data-kbf]');if(!b)return;
  const f=b.dataset.kbf;
  if(f==='hi')KB_HI=!KB_HI;else if(f==='late')KB_LATE=!KB_LATE;
  else if(f==='clear'){KB_WHO='';KB_HI=KB_LATE=false}
  renderLite();
});
function emptyBoardHTML(){
  const ro=document.body.classList.contains('ro');
  const act=ro?'<p style="margin:0;font-size:13px;color:#64748B">Anda hanya bisa melihat. Minta editor untuk menambahkan aktivitas.</p>':'<button type="button" class="btn primary" onclick="var a=document.getElementById(\'addTask\');if(a)a.click()">+ Tambah aktivitas pertama</button>';
  return `<section class="kb-empty-proj" role="status" style="margin:32px auto;max-width:480px;padding:24px;text-align:center;border:1px dashed #CBD5E1;border-radius:14px;background:#fff">
    <h3 style="margin:0 0 6px;font-size:16px;color:#0F172A">Papan Kanban masih kosong</h3>
    <p style="margin:0 0 14px;font-size:13px;color:#475569;line-height:1.5">Kanban menampilkan aktivitas per status (Open, On Progress, Pending, Done). Tambahkan aktivitas pertama, lalu geser kartunya antar kolom.</p>
    ${act}
  </section>`;
}
function board(){
  const T=tasks(),PH={},RKM=typeof rkByTask==='function'?rkByTask(proj()):{};
  T.filter(t=>t.type==='phase').sort(byOrd).forEach((t,i)=>PH[t.id]={n:t.title,c:COLORS[i%COLORS.length]});
  const whoOf=t=>(t.who||'').trim(),people=[...new Set(T.filter(t=>t.type!=='phase'&&t.type!=='milestone').map(whoOf).filter(Boolean))].sort();
  if(KB_WHO&&!people.includes(KB_WHO))KB_WHO='';
  const isLate=t=>t.stat!=='done'&&!!(window.rcLate&&rcLate(t));
  const pass=t=>(!KB_WHO||whoOf(t)===KB_WHO)&&(!KB_HI||t.prio==='tinggi')&&(!KB_LATE||isLate(t));
  const cols=Object.keys(ST).map(s=>({s,L:T.filter(t=>t.stat===s&&t.type!=='phase'&&t.type!=='milestone'&&vis(t)&&pass(t))}));
  /* predecessor finish-to-start yang belum selesai, mis. "7", "7+3", "7FS" */
  const waits=t=>t.stat==='done'?[]:String(t.pred||'').split(',').map(x=>/^\s*(\d+)\s*(FS)?\s*([+-]\s*\d+)?\s*$/i.exec(x)).filter(Boolean).map(m=>T.find(y=>y.num===+m[1]&&y.type!=='phase')).filter(y=>y&&y.stat!=='done');
  const tot=cols.reduce((a,c)=>a+c.L.length,0);
  const mobBar=`<div class="kb-mob-bar" role="tablist" aria-label="Filter kolom Kanban"><button type="button" class="kb-mob-tab${KB_MOB_COL==='all'?' on':''}" data-kbmob="all">Semua <b>${tot}</b></button>`+cols.map(c=>`<button type="button" class="kb-mob-tab${KB_MOB_COL===c.s?' on':''}" data-kbmob="${c.s}"><i style="background:${SC[c.s]}"></i>${ST[c.s]} <b>${c.L.length}</b></button>`).join('')+`</div>`;
  const card=t=>{
    const ph=PH[t.parent],ms=t.type==='milestone',pr=t.stat==='done'?100:(t.prog||0),late=window.rcLate?rcLate(t):0,ck=t.chk||[],dn=ck.filter(x=>x.d).length,rkL=RKM[t.id]||[];
    const wt=waits(t),iss=t.stat==='done'?0:rkL.filter(r=>r.k==='issue'&&r.s!=='done').length,ini=(t.who||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    const em=pd(t.end),hasEnd=Number.isFinite(em),dt=hasEnd?dShort(em):'–';
    const sm=pd(t.start),range=(Number.isFinite(sm)?dShort(sm):'–')+' – '+dt,lateTxt=late?'Terlambat '+late+' hari':'';
    return `<div class="card kbn-card" data-st="${t.stat}" data-id="${t.id}" tabindex="0"${ph?` style="--pc:${ph.c}"`:''}>
        <p>${esc(t.title)}</p>
        <div class="kbn-tags">${ph?`<div class="kc-ph"><i></i>${esc(ph.n)}</div>`:''}${wt.length?`<span class="wait">Menunggu ${esc(wt.map(y=>y.title).join(', '))}</span>`:''}${iss?`<span class="block">Terhambat: ${iss} isu</span>`:''}</div>
        ${ms||t.stat==='done'?'':`<button type="button" class="kc-pr-btn" data-qp="${t.id}" title="Ubah progres (${pr}%)" aria-label="Ubah progres ${esc(t.title)}"><div class="rc-bar"><i style="width:${pr}%"></i></div><b>${pr}%</b><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button>`}
        <div class="kc-ft"><span class="key">${ms?'◆ ':''}${esc(keyOf(t))}</span><span class="kbn-pr">${{tinggi:'Tinggi',sedang:'Sedang',rendah:'Rendah'}[t.prio]||''}</span><span class="kc-dt${late?' late':''}" title="${hasEnd?[range,lateTxt].filter(Boolean).join(' · '):lateTxt}">${hasEnd?dt:range}</span>${late?`<span class="kc-lt">Terlambat ${late} hari</span>`:''}${rkL.length&&typeof rkChipHTML==='function'?rkChipHTML(rkL,t.id):''}${ck.length?`<span class="kc-ck" title="Checklist dokumen">Dok. ${dn}/${ck.length}</span>`:''}${ini?`<span class="kc-av" title="${esc(t.who)}">${esc(ini)}</span>`:''}<div class="kc-mob-stat"><select data-kstat="${t.id}" aria-label="Ubah status ${esc(t.title)}">${Object.keys(ST).map(k=>`<option value="${k}"${t.stat===k?' selected':''}>${ST[k]}</option>`).join('')}</select></div></div>
      </div>`};
  const chip=(on,attr,label)=>`<button type="button" class="kb-chip${on?' on':''}" aria-pressed="${on}" ${attr}>${label}</button>`;
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  const pick=(k,label,cur,list)=>`<label class="kbn-f${cur?' on':''}">${label}<select data-kbn="${k}">${list.map(([v,l])=>opt(v,l,cur)).join('')}</select></label>`;
  const nf=[KB_WHO,KB_GRP,KB_HI,KB_LATE].filter(Boolean).length,tools=`<div class="kb-tools${window.KB_OPEN?' open':''}"><button type="button" class="kb-filter" aria-expanded="${!!window.KB_OPEN}" onclick="window.KB_OPEN=!window.KB_OPEN;this.parentNode.classList.toggle('open',KB_OPEN);this.setAttribute('aria-expanded',KB_OPEN)">Filter${nf?` (${nf})`:''} ▾</button>${pick('who','PIC',KB_WHO,[['','Semua'],...people.map(n=>[n,n])])}${pick('grp','Kelompokkan',KB_GRP,[['','Tidak ada'],['ph','Fase'],['who','PIC']])}${chip(KB_HI,'data-kbf="hi"','Prioritas tinggi')}${chip(KB_LATE,'data-kbf="late"','Terlambat')}${KB_WHO||KB_HI||KB_LATE?'<button type="button" class="kb-clear" data-kbf="clear">Hapus filter</button>':''}</div>`;
  const keyG=t=>KB_GRP==='ph'?(PH[t.parent]?PH[t.parent].n:'Tanpa fase'):KB_GRP==='who'?(whoOf(t)||'Belum ada PIC'):'';
  const lanes=KB_GRP?[...new Set(T.filter(t=>cols.some(c=>c.L.includes(t))).map(keyG))]:[''];
  if(!lanes.length)lanes.push('');
  if(!T.some(t=>t.type!=='phase'&&t.type!=='milestone')){$('#view').innerHTML=emptyBoardHTML();return}
  $("#view").innerHTML=mobBar+tools+lanes.map(k=>(KB_GRP&&k?`<h4 class="kb-lane">${esc(k)}</h4>`:'')+`<div class="board">`+cols.map(({s,L:all})=>{
    const L=KB_GRP?all.filter(t=>keyG(t)===k):all,hide=KB_MOB_COL!=='all'&&KB_MOB_COL!==s;
    return `<div class="col${hide?' kb-hide':''}${KB_MOB_COL==='all'&&tot&&!L.length?' kb-empty':''}" data-s="${s}"><h3><i class="kd" style="background:${SC[s]}"></i>${ST[s]}<span class="cnt">${L.length}</span></h3>${L.map(card).join("")||'<div class="kc-empty">Belum ada aktivitas</div>'}${KB_GRP?'':`<button type="button" class="addcard" data-add="${s}">+ Aktivitas</button>`}</div>`}).join("")+`</div>`).join('');
}

const HOLS='2026-01-01|Tahun Baru 2026 Masehi|n;2026-01-16|Isra Mikraj Nabi Muhammad SAW|n;2026-02-16|Cuti Bersama Tahun Baru Imlek|c;2026-02-17|Tahun Baru Imlek 2577 Kongzili|n;2026-03-18|Cuti Bersama Hari Suci Nyepi|c;2026-03-19|Hari Suci Nyepi (Tahun Baru Saka 1948)|n;2026-03-20|Cuti Bersama Idul Fitri 1447 H|c;2026-03-21|Idul Fitri 1447 H|n;2026-03-22|Idul Fitri 1447 H|n;2026-03-23|Cuti Bersama Idul Fitri 1447 H|c;2026-03-24|Cuti Bersama Idul Fitri 1447 H|c;2026-04-03|Wafat Yesus Kristus|n;2026-04-05|Kebangkitan Yesus Kristus (Paskah)|n;2026-05-01|Hari Buruh Internasional|n;2026-05-14|Kenaikan Yesus Kristus|n;2026-05-15|Cuti Bersama Kenaikan Yesus Kristus|c;2026-05-27|Idul Adha 1447 H|n;2026-05-28|Cuti Bersama Idul Adha 1447 H|c;2026-05-31|Hari Raya Waisak 2570 BE|n;2026-06-01|Hari Lahir Pancasila|n;2026-06-16|Tahun Baru Islam 1448 H|n;2026-08-17|Proklamasi Kemerdekaan RI|n;2026-08-25|Maulid Nabi Muhammad SAW|n;2026-12-24|Cuti Bersama Kelahiran Yesus Kristus|c;2026-12-25|Kelahiran Yesus Kristus (Natal)|n;2027-01-01|Tahun Baru 2027 Masehi|n;2027-01-05|Isra Mikraj Nabi Muhammad SAW 1448 H|n;2027-02-05|Cuti Bersama Tahun Baru Imlek|c;2027-02-06|Tahun Baru Imlek 2578 Kongzili|n;2027-03-08|Hari Suci Nyepi (Tahun Baru Saka 1949)|n;2027-03-09|Cuti Bersama Idul Fitri 1448 H|c;2027-03-10|Idul Fitri 1448 H|n;2027-03-11|Idul Fitri 1448 H|n;2027-03-12|Cuti Bersama Idul Fitri 1448 H|c;2027-03-15|Cuti Bersama Idul Fitri 1448 H|c;2027-03-25|Cuti Bersama Wafat Yesus Kristus|c;2027-03-26|Wafat Yesus Kristus|n;2027-03-28|Kebangkitan Yesus Kristus (Paskah)|n;2027-05-01|Hari Buruh Internasional|n;2027-05-06|Kenaikan Yesus Kristus|n;2027-05-17|Idul Adha 1448 H|n;2027-05-18|Cuti Bersama Idul Adha 1448 H|c;2027-05-19|Cuti Bersama Hari Raya Waisak|c;2027-05-20|Hari Raya Waisak 2571 BE|n;2027-06-01|Hari Lahir Pancasila|n;2027-06-06|Tahun Baru Islam 1449 H|n;2027-08-15|Maulid Nabi Muhammad SAW|n;2027-08-17|Proklamasi Kemerdekaan RI|n;2027-12-24|Cuti Bersama Kelahiran Yesus Kristus|c;2027-12-25|Kelahiran Yesus Kristus (Natal)|n;2027-12-26|Isra Mikraj Nabi Muhammad SAW 1449 H|n';
var PD=null,PDS='';   /* draf kalender (hanya ada saat admin menekan Ubah kalender); S.par baru berubah setelah Simpan */
const parClone=o=>JSON.parse(JSON.stringify(o)),parDirty=()=>!!PD&&JSON.stringify(PD)!==PDS,parCan=()=>!!(window.ROLE&&ROLE.isAdm());
const holList=(P0)=>{const P=P0||S.par;return HOLS.split(';').map(s=>{const[d,n,t]=s.split('|');return{id:d,date:d,name:n,type:t,b:1,on:!P.off[d]}}).concat(P.custom.map(c=>({id:c.id,date:c.date,name:c.name,type:c.type,b:0,on:true})))};
const holMap=()=>{const m={};holList().forEach(h=>{if(h.on&&(h.type!=='c'||S.par.cuti))m[h.date]=h});return m};
const isOff=t=>!S.par.work.includes(new Date(t).getUTCDay())||!!HM[fd(t)];
const workdays=(s,e)=>{let c=0;for(let t=s;t<=e;t+=DAY)if(!isOff(t))c++;return c};
function params(){
  if(PD&&!parCan())PD=null;
  const ed=!!PD,P=ed?PD:S.par,all=holList(P),yrs=[...new Set(all.map(h=>h.date.slice(0,4)))].sort(),cy=String(new Date(today).getUTCFullYear()),y=yrs.includes(S.hy)?S.hy:(yrs.includes(cy)?cy:yrs[0]);
  S.hy=y;
  const TL={n:'Libur nasional',c:'Cuti bersama',x:'Libur tambahan'},live=h=>h.on&&(h.type!=='c'||P.cuti),yr=all.filter(h=>h.date.startsWith(y));
  const rows=yr.sort((p,q)=>p.date<q.date?-1:1).map(h=>`<tr class='${live(h)?'':'dim'}'><td>${h.b?`<input type='checkbox' data-hon='${h.id}' ${h.on?'checked':''} aria-label='Aktifkan'>`:`<button type="button" class='tg' data-hdel='${h.id}' title='Hapus' aria-label='Hapus'><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`}</td><td>${Number.isFinite(pd(h.date))?lbl(pd(h.date),{weekday:'long',day:'numeric',month:'long'}):esc(h.date)}</td><td>${esc(h.name)}</td><td>${TL[h.type]}</td></tr>`).join('');
  const dirty=parDirty(),admin=parCan();
  const bar=ed?`<div class='calbar ed${dirty?' dirty':''}' role='status'><span class='grow'><b>Mode ubah kalender.</b> ${dirty?'Ada perubahan yang belum disimpan. Jadwal baru berubah setelah Anda menekan Simpan.':'Belum ada perubahan.'}</span><button type="button" class='btn' id='parSave' ${dirty?'':'disabled'}>Simpan perubahan</button><button type="button" class='btn ghost' id='parCancel'>Batal</button></div>`
    :admin?`<div class='calbar'><span class='grow'><b>${ICO_LOCK} Kalender terkunci.</b> Klik Ubah kalender bila ingin mengedit. Setiap perubahan harus disimpan dulu.</span><button type="button" class='btn' id='parEdit'>Ubah kalender</button></div>`
    :`<div class='calbar'><span class='grow'><b>${ICO_LOCK} Kalender terkunci.</b> Hanya admin yang dapat mengubah kalender proyek.</span></div>`;
  $('#view').innerHTML=`${bar}<div class='par${ed?'':' lk'}'>
<section><h3>Hari kerja</h3><p class='hint'>Hari yang tidak dicentang dianggap libur mingguan. Dipakai untuk menghitung durasi aktivitas dan menandai kolom di timeline.</p><div class='wd'>${[[1,'Senin'],[2,'Selasa'],[3,'Rabu'],[4,'Kamis'],[5,'Jumat'],[6,'Sabtu'],[0,'Minggu']].map(([i,n])=>`<label><input type='checkbox' data-wd='${i}' ${P.work.includes(i)?'checked':''}>${n}</label>`).join('')}</div></section>
<section><h3>Hari non-kerja</h3><p class='hint'>Daftar bawaan mengikuti SKB 3 Menteri untuk 2026 dan 2027. Hapus centang untuk menonaktifkan satu hari, atau tambahkan hari non-kerja sendiri, misalnya libur perusahaan.</p>
<label class='sw'><input type='checkbox' id='pCuti' ${P.cuti?'checked':''}> Anggap cuti bersama sebagai hari non-kerja</label>
<div class='addh'><input id='hDate' placeholder='dd/mm/yyyy' maxlength='10' aria-label='Tanggal'><input id='hName' maxlength='60' placeholder='Nama hari non-kerja' aria-label='Nama hari non-kerja'><select id='hType' aria-label='Jenis'><option value='x'>Libur tambahan</option><option value='c'>Cuti bersama</option></select><button type="button" class='btn' id='hAdd'>Tambah</button></div><p class='err' id='hErr'></p>
<div class='tb'><select id='pYear' aria-label='Tahun'>${yrs.map(v=>`<option ${v===y?'selected':''}>${v}</option>`).join('')}</select><span class='hint'>${yr.filter(live).length} hari non-kerja aktif pada ${y}</span><button type="button" class='btn ghost' id='pReset'>Pulihkan daftar bawaan</button></div>
<table class='ht'><thead><tr><th></th><th>Tanggal</th><th>Keterangan</th><th>Jenis</th></tr></thead><tbody>${rows}</tbody></table></section></div>`;
  if(!ed)document.querySelectorAll('#view .par section input,#view .par section select,#view .par section button').forEach(el=>{if(el.id!=='pYear')el.disabled=true});
}
const parGuard=()=>{if(!PD)return false;if(!parCan()){PD=null;render();return false}return true};
$('#view').addEventListener('change',e=>{const t=e.target,P=PD;
  if(t.id==='blSel'){proj().bsel=t.value;return render()}
  if(t.dataset.sf){t.dataset.st=t.value;const x=S.tasks.find(y=>y.id===t.dataset.sf);if(x){rcApplyStat(x,t.value);render()}return}
  if(t.dataset.kstat){
    const x=S.tasks.find(y=>y.id===t.dataset.kstat);if(!x)return;
    try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(x.pid)){toast('Mode lihat saja. Minta akses edit ke admin atau buat proyek baru.');return render()}}catch(_){}
    rcApplyStat(x,t.value);
    return render();
  }
  if(t.dataset.wd!=null){if(!parGuard())return;const d=+t.dataset.wd;P.work=P.work.filter(x=>x!==d);if(t.checked)P.work.push(d);return render()}
  if(t.id==='pCuti'){if(!parGuard())return;P.cuti=t.checked;return render()}
  if(t.id==='pYear'){S.hy=t.value;return render()}
  if(t.dataset.hon){if(!parGuard())return;if(t.checked)delete P.off[t.dataset.hon];else P.off[t.dataset.hon]=1;render()}});
$('#view').addEventListener('click',e=>{
  if(S.view!=='params')return;
  if(e.target.closest('#parEdit')){if(!parCan())return toast('Hanya admin yang bisa mengubah kalender proyek.');PD=parClone(S.par);PDS=JSON.stringify(PD);return render()}
  if(e.target.closest('#parCancel')){if(parDirty()){rcConfirm('Buang perubahan kalender?','Perubahan kalender yang belum disimpan akan dibuang.','Buang',true).then(ok=>{if(ok){PD=null;render()}});return}PD=null;return render()}
  if(e.target.closest('#parSave')){if(!parGuard())return toast('Hanya admin yang bisa menyimpan perubahan kalender.');if(!parDirty())return;S.par=parClone(PD);PD=null;render();return toast('Kalender proyek disimpan')}
  const P=PD;if(!P)return;
  if(e.target.closest('#pReset')){P.off={};return render()}
  const dl=e.target.closest('[data-hdel]');if(dl){P.custom=P.custom.filter(c=>c.id!==dl.dataset.hdel);return render()}
  if(e.target.closest('#hAdd')){const dp=pDMY($('#hDate').value),d=dp==null?'':fd(dp),n=$('#hName').value.trim();if(!d||!n)return $('#hErr').textContent='Isi tanggal dan nama hari non-kerja dulu.';P.custom.push({id:uid(),date:d,name:n,type:$('#hType').value});S.hy=d.slice(0,4);render()}});
let QT=0,NOSAVE=false;const renderLite=()=>{NOSAVE=true;try{render()}finally{NOSAVE=false}};
$('#q').oninput=e=>{Q=e.target.value.trim().toLowerCase();clearTimeout(QT);QT=setTimeout(renderLite,150)};
$('#fs').onchange=e=>{FS=e.target.value;renderLite()};
$('#bkp').onclick=async()=>{const blob=new Blob([JSON.stringify(S)],{type:'application/json'}),fn='Cadangan Rencala '+fd(today)+'.json';
  try{const dl=window.claude&&claude.use?await claude.use('downloads'):null;if(dl)await dl.save({filename:fn,data:blob});else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}}catch(x){if(!x||x.code!=='declined')toast('Gagal membuat cadangan')}};
$('#rst').onclick=()=>$('#impFile').click();
const IMP_MAX=15*1024*1024;
const impStr=v=>typeof v==='string'&&v.length>0&&v.length<=64;
/* Backup hanya DATA, bukan izin: proyek di server yang tidak boleh Anda ubah dilewati; server tetap penegak akhir (proj_save2). */
function importBackup(d){
  if(!d||typeof d!=='object'||Array.isArray(d)||!Array.isArray(d.projects)||!Array.isArray(d.tasks))throw 0;
  const sn=Array.isArray(d.snaps)?d.snaps:[];
  if(d.projects.length>500||d.tasks.length>50000||sn.length>5000)throw 0;
  const RL=window.ROLE,srv=!!(SB_ON&&RL&&!RL.state.legacy);
  const take={},skip=[];
  for(const p of d.projects){
    if(!p||typeof p!=='object'||!impStr(p.id)||typeof p.name!=='string')continue;
    if(srv){const l=LK[p.id];if((l&&(l.stale||(l.locked&&!l.ok)))||!RL.canEdit(p.id)){skip.push(p.name);continue}}
    take[p.id]=p;
  }
  const ids=Object.keys(take);
  if(!ids.length)return{n:0,skip};
  const tImp=d.tasks.filter(t=>t&&typeof t==='object'&&impStr(t.id)&&take[t.pid]);
  const sImp=sn.filter(x=>x&&x.p&&take[x.p.id]);
  tImp.forEach(t=>{if(!t.stat)t.stat={done:'done',doing:'prog',todo:'open'}[t.status]||'open'});
  const keep=srv;   // di server: gabungkan (proyek yang tidak boleh diubah tetap utuh); lokal murni: ganti semua seperti dulu
  const projects=(keep?S.projects.filter(p=>!take[p.id]):[]).concat(ids.map(i=>take[i]));
  const tasks=(keep?S.tasks.filter(t=>!take[t.pid]):[]).concat(tImp);
  const snaps=(keep?(S.snaps||[]).filter(x=>!(x.p&&take[x.p.id])):[]).concat(sImp);
  const par=(!srv||RL.isAdm())&&d.par&&typeof d.par==='object'?d.par:(S.par||{work:[1,2,3,4,5],cuti:true,off:{},custom:[]});
  const collapsed=d.collapsed&&typeof d.collapsed==='object'&&!Array.isArray(d.collapsed)?d.collapsed:(S.collapsed||{});
  S=Object.assign({},S,{projects,tasks,snaps,par,collapsed});
  const pIds=new Set(S.projects.filter(x=>isParent(x)).map(x=>x.id));
  S.projects.forEach(p=>{if(p.kind==='child'&&(!p.parentId||!pIds.has(p.parentId))){p.kind='standalone';p.parentId=''}});
  if(!S.projects.find(p=>p.id===S.cur))S.cur=S.projects[0].id;
  return{n:ids.length,skip};
}
$('#impFile').onchange=e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;
  if(fl.size>IMP_MAX){toast('File cadangan terlalu besar (maksimal 15 MB)');return}
  const r=new FileReader();
  r.onload=()=>{try{
    const d=JSON.parse(r.result,(k,v)=>(k==='__proto__'||k==='constructor'||k==='prototype')?undefined:v);
    const o=importBackup(rcClean(d));
    if(!o.n){toast(o.skip.length?'Tidak ada proyek yang boleh dipulihkan: Anda hanya bisa memulihkan proyek yang boleh Anda ubah':'File cadangan tidak valid');return}
    S.view='timeline';RESET=1;render();
    toast('Data dipulihkan: '+o.n+' proyek'+(o.skip.length?'; '+o.skip.length+' dilewati karena Anda tidak punya hak ubah':''))
  }catch(x){toast('File cadangan tidak valid')}};r.readAsText(fl)};
document.addEventListener('click',e=>{const tgt=e.target.closest&&e.target.closest('#projects .proj,#goHome,#goAdmin,#addProj,.tab');if(S.view==='params'&&parDirty()&&tgt){e.preventDefault();e.stopImmediatePropagation();rcConfirm('Buang perubahan kalender?','Perubahan kalender belum disimpan dan akan dibuang. Lanjutkan?','Lanjutkan',true).then(ok=>{if(ok){PD=null;tgt.click()}})}},true);
addEventListener('beforeunload',e=>{if(parDirty()){e.preventDefault();e.returnValue=''}});
$('#goPar').onclick=()=>{if(S.view!=='params')S.prev=S.view;S.view='params';render()};
const qa=s=>esc(s).replace(/'/g,'&#39;');
const ce=(f,v,ro,c)=>{const a=qa(v);return `<span class='${c}'><input class='ce${ro?' ro':''}' data-f='${f}' data-v='${a}' value='${a}'${ro?" readonly tabindex='-1'":''}></span>`};
const dmy=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return p(d.getUTCDate())+'/'+p(d.getUTCMonth()+1)+'/'+d.getUTCFullYear()};
const MON_S=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const dShort=t=>{const d=new Date(t);return d.getUTCDate()+' '+MON_S[d.getUTCMonth()]};
const pDMY=s=>{const m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s.trim());if(!m)return null;const y=+m[3]<100?2000+(+m[3]):+m[3],t=Date.UTC(y,m[2]-1,+m[1]),d=new Date(t);return d.getUTCMonth()===m[2]-1&&d.getUTCDate()===+m[1]?t:null};
const durTxt=n=>n+' '+'hari';
const nextWork=t=>{for(let i=0;i<400&&isOff(t);i++)t+=DAY;return t};
const stepWork=(t,n)=>{const g=n<0?-1:1;for(let i=0,k=Math.abs(n);k>0&&i<4000;i++){t+=g*DAY;if(!isOff(t))k--}return t};
/* Samakan penulisan lag: "+6d"/"+6 hari" -> "+6", "+1w"/"+1 minggu" -> hari kerja seminggu */
const normPred=v=>String(v||'').replace(/([+-])\s*(\d+)\s*(minggu|mg|w|hari|hr|d)?(?![a-z0-9])/gi,(m,sg,n,u)=>{const wk=/^(minggu|mg|w)$/i.test(u||'');const k=+n*(wk?((S.par&&S.par.work&&S.par.work.length)||5):1);return k?sg+k:''}).replace(/[^A-Za-z0-9,+\- ]/g,'');
const preds=t=>String(t.pred||'').split(',').map(x=>/^(\d+)\s*(FS|SS|FF|SF)?\s*([+-]\d+)?$/i.exec(x.trim())).filter(Boolean).map(m=>[+m[1],+(m[3]||0),(m[2]||'FS').toUpperCase()]);
function pcon(t,p,l,y){const ms=t.type==='milestone';
  if(y==='SS')return stepWork(pd(p.start),l);
  if(y==='FF'||y==='SF')return stepWork(stepWork(pd(y==='FF'?p.end:p.start),l),-(Math.max(t.dur||0,1)-1));
  return stepWork(pd(p.end),(ms?0:1)+l)}
var SCHED_CYCLES=[];
function findPredCycles(T){
  const by={},state={},cyc=new Set();T.forEach(t=>by[t.num]=t);
  const dfs=(u,stack)=>{
    state[u]=1;stack.push(u);
    const t=by[u];
    if(t)preds(t).forEach(([n])=>{
      if(!by[n])return;
      if(state[n]===1){const i=stack.indexOf(n);stack.slice(i).forEach(x=>cyc.add(x));cyc.add(n)}
      else if(!state[n])dfs(n,stack);
    });
    stack.pop();state[u]=2;
  };
  T.forEach(t=>{if(!state[t.num])dfs(t.num,[])});
  return [...cyc];
}
function scheduleProject(pid,saveCycles){
  const T=S.tasks.filter(t=>t.pid===pid&&t.type!=='phase').sort((a,b)=>a.num-b.num),by={};T.forEach(t=>by[t.num]=t);
  T.forEach(t=>{if(t.dur==null)t.dur=t.type==='milestone'?0:Math.max(1,workdays(pd(t.start),pd(t.end)));if(t.type==='milestone')t.dur=0});
  const cyc=findPredCycles(T);if(saveCycles)SCHED_CYCLES=cyc;
  const cycSet=new Set(cyc);
  for(let k=0;k<=T.length;k++){let ch=0;
    T.forEach(t=>{
      if(cycSet.has(t.num))return;
      let s=pd(t.start);const ps=preds(t).map(([n,l,y])=>by[n]&&by[n]!==t&&!cycSet.has(n)?pcon(t,by[n],l,y):-Infinity);
      if(ps.length&&Math.max(...ps)>-Infinity)s=Math.max(...ps);
      s=nextWork(s);const e=t.dur>0?stepWork(s,t.dur-1):s;
      if(fd(s)!==t.start||fd(e)!==t.end){t.start=fd(s);t.end=fd(e);ch=1}});
    if(!ch)break}
}
function schedule(){
  const p=proj();if(!p)return;
  if(isParent(p)){
    SCHED_CYCLES=[];
    childrenOf(p.id).forEach(c=>{const l=LK[c.id];if(!(l&&l.locked&&!l.ok))scheduleProject(c.id,false)});
    return;
  }
  scheduleProject(p.id,true);
  if(S.view==='home')S.projects.forEach(x=>{if(!x.ph&&x.id!==p.id&&!isParent(x)){const l=LK[x.id];if(!(l&&l.locked&&!l.ok))scheduleProject(x.id,false)}});
}
let CM=0,NEXT=null,ENT=null,DID=0;
$('#view').addEventListener('focusout',e=>{
  const el=e.target;if(CM||!el.classList||!el.classList.contains('ce')||el.readOnly||el.dataset.f===undefined)return;
  const rt=e.relatedTarget,rr=rt&&rt.closest?rt.closest('[data-id]'):null,nxt=rr&&rt.dataset.f?{id:rr.dataset.id,f:rt.dataset.f}:ENT;ENT=null;
  const v=el.value.trim();if(v===el.dataset.v)return;
  const row=el.closest('[data-id]'),t=row&&S.tasks.find(x=>x.id===row.dataset.id),f=el.dataset.f;if(!t)return;
  const bad=()=>{el.value=el.dataset.v;el.style.borderColor='#C9372C'};
  const apply=()=>{
    if(f==='title'){if(!v)return bad();t.title=v}
    else if(f==='dur'){const n=parseInt(v);if(!(n>=1))return bad();t.dur=n}
    else if(f==='start'){const d=pDMY(v);if(d==null)return bad();t.start=fd(d);if(t.type==='milestone')t.end=t.start}
    else if(f==='end'){const d=pDMY(v),s=pd(t.start);if(d==null||d<s)return bad();t.dur=Math.max(1,workdays(s,d))}
    else if(f==='prog'){const n=parseInt(v);if(isNaN(n))return bad();t.prog=Math.max(0,Math.min(100,n));t.status=t.prog>=100?'done':t.prog>0?'doing':'todo';delete t.sm;applyAuto(t,true)}
    else if(f==='pred')t.pred=normPred(v);
    NEXT=nxt;DID=1;CM=1;render();CM=0;
  };
  /* sama seperti di popup detail: kalau tanggal berubah dan ada aktivitas turunan, minta konfirmasi dulu */
  if((f==='start'||f==='end'||f==='dur')&&window.rcSuccs&&window.rcAskImpact){
    let ns=pd(t.start),dur=t.dur!=null?t.dur:Math.max(1,workdays(pd(t.start),pd(t.end))),ok=true;
    if(f==='start'){const d=pDMY(v);if(d==null)ok=false;else ns=nextWork(d)}
    else if(f==='end'){const d=pDMY(v);if(d==null||d<pd(t.start))ok=false;else dur=Math.max(1,workdays(pd(t.start),d))}
    else{const n=parseInt(v);if(!(n>=1))ok=false;else dur=n}
    if(ok){
      const ne=t.type==='milestone'?ns:stepWork(ns,dur-1);
      if(fd(ns)!==t.start||fd(ne)!==t.end){
        const L=window.rcSuccs(t);
        if(L.length){window.rcAskImpact(L,apply,()=>{el.value=el.dataset.v});return}
      }
    }
  }
  apply();
});
$('#view').addEventListener('keydown',e=>{
  const el=e.target;if(!el.classList||!el.classList.contains('ce')||el.dataset.f===undefined)return;
  if(e.key==='Escape'){el.value=el.dataset.v;el.blur()}
  if(e.key==='Enter'){e.preventDefault();const L=[...document.querySelectorAll(`.tl-row [data-f='${el.dataset.f}']:not([readonly])`)],nx=L[L.indexOf(el)+1],r=nx&&nx.closest('[data-id]');ENT=r?{id:r.dataset.id,f:nx.dataset.f}:null;DID=0;el.blur();if(!DID&&nx)nx.focus()}
});
function quickAdd(){
  const g=i=>($('#'+i)?$('#'+i).value:'').trim(),name=g('qaName'),bad=i=>{$('#'+i).style.borderColor='#C9372C';$('#'+i).focus()};
  if(!name){$('#qaName').focus();return}
  const type=$('#qaType').value,p=proj(),ts=tasks().sort(byOrd),last=ts[ts.length-1];
  let s=g('qaSt')?pDMY(g('qaSt')):today,e=g('qaEn')?pDMY(g('qaEn')):null;
  if(s==null)return bad('qaSt');if(g('qaEn')&&e==null)return bad('qaEn');
  s=nextWork(s);if(e!=null&&e<s)return bad('qaEn');
  const dur=type==='milestone'?0:e!=null?Math.max(1,workdays(s,e)):(parseInt(g('qaDur'))||3);
  const rawStat=($('#qaStat')||{}).value||'open';
  const rawProg=g('qaProg')===''?null:Math.max(0,Math.min(100,parseInt(g('qaProg'),10)||0));
  const prog=type==='phase'||type==='milestone'?0:(rawProg!=null?rawProg:(rawStat==='done'?100:0));
  const stat=type==='phase'?'open':rawStat;
  const par=type==='phase'?'':last?(last.type==='phase'?last.id:last.parent||''):'';
  if(par)S.collapsed[par]=false;
  p.n=(p.n||0)+1;
  S.tasks.push({id:uid(),pid:p.id,num:p.n,ord:maxOrd()+1,type,title:name,status:prog>=100?'done':prog>0?'doing':'todo',stat,prio:'sedang',start:fd(s),end:fd(dur>0?stepWork(s,dur-1):s),dur,who:'',prog,pred:type==='phase'?'':normPred(g('qaPred')),parent:par});
  {const nt=S.tasks[S.tasks.length-1];if(nt&&nt.stat!=='open')nt.sm=true}
  BOT=1;render();$('#qaName').focus();
}
function syncQaTypeUI(){
  const sel=$('#qaType');if(!sel)return;
  const t=sel.value,nm=$('#qaName'),du=$('#qaDur'),en=$('#qaEn'),pgEl=$('#qaProg'),pr=$('#qaPred'),st=$('#qaStat');
  const dis=(el,off)=>{if(!el)return;el.disabled=off;el.classList.toggle('ro',off);if(off)el.value=''};
  if(nm)nm.placeholder=t==='phase'?'Tambah fase, lalu tekan Enter':t==='milestone'?'Tambah milestone, lalu tekan Enter':'Tambah aktivitas, lalu tekan Enter';
  dis(du,t==='milestone'||t==='phase');
  dis(en,t==='milestone'||t==='phase');
  dis(pgEl,t==='milestone'||t==='phase');
  dis(pr,t==='phase');
  if(st){st.disabled=t==='phase';if(t==='phase')st.value='open'}
}
const tr=s=>s;
$('#view').addEventListener('keydown',e=>{if(/^qa(Name|Dur|St|En|Prog|Pred)$/.test(e.target.id)){if(e.key==='Enter'){e.preventDefault();quickAdd()}if(e.key==='Escape')e.target.value=''}});
$('#view').addEventListener('change',e=>{if(e.target&&e.target.id==='qaType')syncQaTypeUI()});
$('#view').addEventListener('click',e=>{if(e.target.closest('#qaPlus'))quickAdd()});
$('#view').addEventListener('pointerdown',e=>{
  const el=e.target.closest('.bar,.ms');if(!el||e.button)return;
  const t=S.tasks.find(x=>x.id===el.dataset.id);if(!t)return;
  const dw=+el.closest('.tl-in').dataset.dw,rs=el.classList.contains('bar')&&e.clientX>el.getBoundingClientRect().right-8;
  const x0=e.clientX,l0=parseFloat(el.style.left),w0=parseFloat(el.style.width),s0=pd(t.start),e0=pd(t.end);let d=0,moved=false;
  el.setPointerCapture(e.pointerId);
  const mv=ev=>{const dx=ev.clientX-x0;if(Math.abs(dx)>3)moved=true;if(!moved)return;d=Math.round(dx/dw);
    if(rs){d=Math.max(d,-(e0-s0)/DAY);el.style.width=(w0+d*dw)+'px'}else el.style.left=(l0+d*dw)+'px'};
  const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);
    if(moved){DRAG=1;setTimeout(()=>DRAG=0);if(rs)t.dur=Math.max(1,workdays(s0,e0+d*DAY));else{const ns=nextWork(s0+d*DAY),ps=preds(t);if(ps.length){const dl=ns>=s0?workdays(s0,ns)-1:1-workdays(ns,s0);ps[0][1]+=dl;t.pred=ps.map(([n,l,y])=>n+(y&&y!=='FS'?y:'')+(l?(l>0?'+':'')+l:'')).join(',')}else t.start=fd(ns)}render()}};
  el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);
});
let TX=0,HM={},DRAG=0,RESET=0,BOT=0;
function pg(t){return t.prog!=null?t.prog:({done:100,doing:50,todo:0}[t.status]||0)}
/* STATUS OTOMATIS: 100% = Done, 1-99% = On Progress, 0% = Open (Pending hanya jika diatur manual oleh pengguna).
   t.sm = status diubah manual (otomatis berhenti), t.sa='pend' = penanda pending otomatis versi lama (dipulihkan kembali ke Open).
   full=true dipakai saat persentase diubah: otomatis menimpa status lama. full=false (default) hanya menyentuh status non-manual. */
function autoStat(t,full){
  if(!t||t.type==='phase')return null;
  const p=pg(t);
  if(p>=100)return['done'];
  if(p>0)return(full||t.stat==='open'||t.stat==='pend')?['prog']:[t.stat];
  if(t.stat==='pend'&&t.sa==='pend')return['open'];
  if(full&&(t.stat==='done'||t.stat==='prog'||t.stat==='pend'))return['open'];
  return[t.stat];
}
function rcSyncLegacyStat(t){if(t)t.status=t.stat==='done'?'done':t.stat==='prog'?'doing':'todo'}
function rcApplyStat(t,st){
  if(!t)return;
  t.stat=st;t.sm=true;delete t.sa;
  if(t.type!=='milestone'){
    if(st==='done'&&(t.prog==null||t.prog<100))t.prog=100;
    else if(st==='open'&&t.prog>=100)t.prog=0;
    else if(st==='prog'&&t.prog>=100)t.prog=90;
  }
  rcSyncLegacyStat(t);
}
function applyAuto(t,full){const r=autoStat(t,full);if(!r)return;t.stat=r[0];if(r[1])t.sa=r[1];else delete t.sa;rcSyncLegacyStat(t)}
function autoNorm(){
  const clean={};
  for(const t of S.tasks){
    if(t.type==='phase'||t.sm)continue;
    const r=autoStat(t,false);if(!r)continue;
    const ns=r[0],nsa=r[1]||null;
    if(t.stat===ns&&(t.sa||null)===nsa)continue;
    if(!(t.pid in clean)){const sn=SYNCED[t.pid];clean[t.pid]=sn!=null&&sn===JSON.stringify(pay(t.pid))}   // proyek ini belum punya perubahan lokal?
    t.stat=ns;if(nsa)t.sa=nsa;else delete t.sa;
  }
  for(const pid in clean)if(clean[pid])SYNCED[pid]=JSON.stringify(pay(pid));   // penyesuaian otomatis tidak dianggap perubahan yang harus dikirim
}
function eff(t){
  const fbS=pd(t&&t.start),fbE=pd(t&&t.end),s0=Number.isFinite(fbS)?fbS:today,e0=Number.isFinite(fbE)?Math.max(s0,fbE):s0;
  if(t&&t.type==='phase'){const k=S.tasks.filter(x=>x.pid===t.pid&&x.parent===t.id);if(k.length){const valid=k.map(x=>({s:pd(x.start),e:pd(x.end),p:pg(x)})).filter(x=>Number.isFinite(x.s)&&Number.isFinite(x.e));
    if(valid.length){const L=x=>Math.max(1,(x.e-x.s)/DAY+1),w=valid.reduce((s,x)=>s+L(x),0);
      return{s:Math.min(...valid.map(x=>x.s)),e:Math.max(...valid.map(x=>x.e)),p:w>0?Math.round(valid.reduce((s,x)=>s+x.p*L(x),0)/w):0}}}}
  return{s:s0,e:e0,p:pg(t||{})}}
function syncFields(){
  const ty=$('#fType').value,kids=editing&&S.tasks.some(x=>x.parent===editing.id);
  const hide={task:[],milestone:['end','prog'],phase:['ms','status','prio','prog','pred','parent'].concat(kids?['start','end']:[])}[ty];
  document.querySelectorAll('#ovTask [data-k]').forEach(l=>l.hidden=hide.includes(l.dataset.k));
  const sl=document.querySelector('#ovTask [data-k="start"] span');if(sl)sl.textContent=ty==='milestone'?'Tanggal':'Mulai';
  if(ty==='phase'){const er=$('#tErr');if(er&&er.textContent.startsWith('Predecessor melingkar'))er.textContent=''}
}
$('#fType').addEventListener('change',syncFields);
$('#logo').src=LOGO;if(!document.querySelector('link[rel="icon"]')){const l=document.createElement('link');l.rel='icon';l.type='image/png';l.href=ICON;document.head.appendChild(l)}
let Q='',FS='',ARM=null;
const stamp=ms=>{const d=new Date(ms),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())};
const clone=o=>JSON.parse(JSON.stringify(o));
var VMODE='ver';
function verUI(){
  const p=proj(),B=(p.bls||[]).slice().reverse(),V=(S.snaps||[]).filter(s=>s.p.id===p.id).slice().reverse();
  const row=(nm,sub,btns)=>`<div class='vrow'><div><b>${esc(nm)}</b><small>${sub}</small></div>${btns}</div>`,bt=(v,id,txt,c)=>`<button type="button" class='btn ${c||'ghost'}' data-v='${v}' data-id='${id}'${c==='danger'||v==='brev'||v==='sload'?' data-arm':''}>${txt}</button>`;
  $('#mv').textContent=VMODE==='bl'?'Baseline proyek':'Versi proyek';
  const SBL=`<section class='vs'><h4>Baseline <small>rencana awal sebagai pembanding</small></h4>
  <div class='vadd'><input id='blName' maxlength='40' placeholder='Nama baseline (opsional)'><button type="button" class='btn' id='blAdd'>Simpan baseline</button></div>
  ${B.length?B.map(b=>row(b.name,stamp(b.t),bt('bshow',b.id,p.bsel===b.id?'Ditampilkan':'Tampilkan',p.bsel===b.id?'ghost on':'')+bt('brev',b.id,'Kembalikan jadwal')+bt('bdel',b.id,'Hapus','danger'))).join(''):`<p class='hint'>Belum ada baseline. Setelah dipilih, rencana awal tampil sebagai garis di bawah bar (oranye bila jadwal sekarang mundur).</p>`}</section>`,
  SVR=`<section class='vs'><h4>Versi proyek <small>simpan dan muat seluruh proyek</small></h4>
  <div class='vadd'><input id='svName' maxlength='40' placeholder='Nama versi (opsional)'><button type="button" class='btn' id='svAdd'>Simpan versi</button></div>
  ${V.length?V.map(s=>row(s.name,stamp(s.t)+' · '+s.tasks.length+' aktivitas',bt('sload',s.id,'Muat')+bt('sdel',s.id,'Hapus','danger'))).join(''):`<p class='hint'>Belum ada versi tersimpan.</p>`}</section>`;
  $('#verBody').innerHTML=VMODE==='bl'?SBL:SVR}
$('#verBtn').onclick=()=>{VMODE='ver';verUI();$('#ovVer').classList.add('on')};
$('#view').addEventListener('click',e=>{if(e.target.closest('#blBtn')){VMODE='bl';verUI();$('#ovVer').classList.add('on')}});
$('#verBody').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=proj(),id=b.dataset.id,v=b.dataset.v;
  if(b.hasAttribute('data-arm')){const k=v+id;if(ARM!==k){ARM=k;const o=b.textContent;b.textContent='Klik lagi';setTimeout(()=>{if(ARM===k){ARM=null;b.textContent=o}},3000);return}ARM=null}
  const done=m=>{render();verUI();toast(m)};
  if(b.id==='blAdd'){const m={};tasks().forEach(t=>m[t.id]=[t.start,t.end,t.dur==null?null:t.dur,t.pred||'']);p.bls=p.bls||[];const n={id:uid(),t:Date.now(),name:$('#blName').value.trim()||'Baseline '+(p.bls.length+1),m};p.bls.push(n);p.bsel=n.id;return done('Baseline disimpan')}
  if(b.id==='svAdd'){const n=$('#svName').value.trim()||'Versi '+((S.snaps||[]).filter(s=>s.p.id===p.id).length+1);S.snaps=S.snaps||[];S.snaps.push(clone({id:uid(),t:Date.now(),name:n,p,tasks:tasks()}));return done('Versi proyek disimpan')}
  if(v==='bshow'){p.bsel=p.bsel===id?'':id;return done(p.bsel?'Baseline ditampilkan':'Baseline disembunyikan')}
  if(v==='bdel'){p.bls=(p.bls||[]).filter(x=>x.id!==id);if(p.bsel===id)p.bsel='';return done('Baseline dihapus')}
  if(v==='brev'){const bl=(p.bls||[]).find(x=>x.id===id);if(!bl)return;tasks().forEach(t=>{const m=bl.m[t.id];if(m&&t.type!=='phase'){t.start=m[0];t.end=m[1];t.dur=m[2];t.pred=m[3]}});return done('Jadwal dikembalikan ke baseline')}
  if(v==='sdel'){S.snaps=S.snaps.filter(x=>x.id!==id);return done('Versi dihapus')}
  if(v==='sload'){const sn=S.snaps.find(x=>x.id===id);if(!sn)return;const c=clone(sn),i=S.projects.findIndex(x=>x.id===c.p.id);if(i>=0)S.projects[i]=c.p;else S.projects.push(c.p);S.tasks=S.tasks.filter(t=>t.pid!==c.p.id).concat(c.tasks);S.cur=c.p.id;RESET=1;return done('Versi proyek dimuat')}};
const vis=t=>(!Q||tr(t.title).toLowerCase().includes(Q))&&(!FS||(FS==='__late'?window.rcLate(t)>0:t.stat===FS));
const toast=m=>{const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)};
