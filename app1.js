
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
/* Logo dan ikon (data URI) dipakai juga oleh ekspor PPT, jadi tetap berupa data URI. */
const LOGO='assets/img-6ec8e634.png',ICON='assets/img-bb9178de.png';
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
try{S=JSON.parse(localStorage.getItem("alurkerja.v2"))}catch(e){S=null}
if(!S||!S.projects)S=seed();
S.par=S.par||{work:[1,2,3,4,5],cuti:true,off:{},custom:[]};
S.lang=S.lang||'id';
(S.tasks||[]).forEach(t=>{if(!t.stat)t.stat={done:'done',doing:'prog',todo:'open'}[t.status]||'open'});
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
      return r.json();
    }
  };
})();
const rpc=(fn,args,keep)=>{
  const go=()=>fetch(SB_URL+"/rest/v1/rpc/"+fn,{method:"POST",keepalive:!!keep,headers:AUTH.headers(),body:JSON.stringify(args||{})})
    .then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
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
    gateEl=document.createElement("div");gateEl.id="bootGate";gateEl.setAttribute("role","status");
    const logoImg=(typeof LOGO==="string"&&LOGO)?'<img class="bglogo" src="'+LOGO+'" alt="Rencala">':'';
    gateEl.innerHTML='<div class="bgbox">'+logoImg+'<div class="bgbar" aria-hidden="true"><i></i></div><p>Menyiapkan workspace &amp; menyinkronkan data…</p></div>';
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
if(ok===true){if(/simpan|sinkron/i.test(txt))window.__rcDirty=false;b.classList.remove("mini");void b.offsetWidth;b._t=setTimeout(()=>b.classList.add("mini"),2400)}else b.classList.remove("mini")}
const pay=id=>{const p=S.projects.find(x=>x.id===id);return p?{name:p.name,meta:p,tasks:S.tasks.filter(t=>t.pid===id),snaps:(S.snaps||[]).filter(x=>x.p&&x.p.id===id)}:null};
let retryT=0;const DK='alurkerja.dirty';
const dirtyGet=()=>{try{return JSON.parse(localStorage.getItem(DK)||'{}')}catch(e){return{}}};
const dirtySet=d=>{try{localStorage.setItem(DK,JSON.stringify(d))}catch(e){console.warn('dirty tidak tersimpan',e)}};
const markDirty=id=>{const d=dirtyGet();if(d[id]===undefined){d[id]=REV[id]||0;dirtySet(d)}};   // simpan rev dasar: bentrok tetap terdeteksi
const clearDirty=id=>{const d=dirtyGet();if(id in d){delete d[id];dirtySet(d)}try{const cur=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'null');if(cur){const left=(Array.isArray(cur.ids)?cur.ids:cur.id?[cur.id]:[]).filter(x=>x!==id);if(left.length)localStorage.setItem('rencala_pending_sync_v1',JSON.stringify({ids:left,savedAt:cur.savedAt||Date.now()}));else localStorage.removeItem('rencala_pending_sync_v1')}}catch(_){}};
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
  }finally{pushing=false}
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
  }catch(e){badge(e.message==="404"?"jalankan SQL v2 di Supabase dulu":"offline ("+e.message+"), pakai data browser",false)}finally{bootGate(false)}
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
  $("#view").innerHTML=`<div class="lockwrap"><div class="lockbg" aria-hidden="true">${bg}</div><div class="lockfront"><div class="lockcard" role="group" aria-label="Proyek dikunci"><div class="lkic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div><h3>Proyek ini dikunci</h3><p>Isi <b>${esc(proj().name)}</b> dilindungi password dan tidak dimuat di perangkat ini sampai dibuka.</p><label class="f"><span>Password</span><input type="password" id="unlockPw" autocomplete="current-password"></label><label class="rem"><input type="checkbox" id="unlockRem"> Ingat di perangkat ini (jangan di perangkat bersama)</label><p class="err" id="unlockErr"></p><button class="btn" id="unlockBtn">Buka proyek</button></div></div></div>`;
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
  {const LKD=LOCKED(),PJ=S.view==='dash'||S.view==='board'||S.view==='timeline'||S.view==='risk';$('#addTask').hidden=S.view==='params'||LKD||curPar;$('#delProj').hidden=$('#verBtn').hidden=S.view==='params'||LKD;if($('#dlExport'))$('#dlExport').hidden=!PJ||LKD;$('#q').hidden=$('#fs').hidden=!(S.view==='board'||S.view==='timeline')||LKD;{const ap=$('#archProj'),canArch=typeof isArchAdmin==='function'&&isArchAdmin();if(ap){ap.hidden=S.view==='params'||LKD||!PJ||!canArch;ap.textContent=curP&&curP.archived?'Pulihkan dari arsip':'Arsipkan proyek';}}{const pb=$('#pwBtn'),l=LK[curP.id];pb.hidden=!SB_ON||S.view==='params'||LKD;pb.innerHTML=l&&l.locked?ICO_LOCK+' <span>Password</span>':ICO_UNLOCK+' <span>Beri password</span>';const nb=$('#lockNowBtn');nb.hidden=!SB_ON||S.view==='params'||!(l&&l.locked&&l.ok);const ch=$('#lkChip');ch.hidden=S.view==='params'||!(l&&l.locked);ch.innerHTML=ICO_LOCK+' '+(l&&l.ok?'Dikunci · terbuka di perangkat ini':'Dikunci')}}
  {const H=S.view==='home'||S.view==='admin',HT=H||S.view==='params';if(PD&&S.view!=='params'){const dd=parDirty();PD=null;if(dd)toast('Perubahan kalender yang belum disimpan dibuang')}document.querySelector('.tabs').hidden=HT;$('#addProjHome').hidden=S.view!=='home';document.querySelector('.crumb').innerHTML=crumbHTML(curP);$('#goHome').classList.toggle('on',H);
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
    if(S.view!=='home'&&S.view!=='params'&&S.cur&&(S.recent||[])[0]!==S.cur)S.recent=[S.cur].concat((S.recent||[]).filter(x=>x!==S.cur)).slice(0,30)}
  document.querySelectorAll(".tab").forEach(b=>{b.classList.toggle("on",b.dataset.v===S.view);b.setAttribute("aria-selected",b.dataset.v===S.view)});
  S.view==='admin'?adminView():S.view==='home'?home():LOCKED()&&S.view!=='params'?lockView():S.view==="board"?board():S.view==='dash'?dash():S.view==='risk'?riskView():S.view==='params'?params():timeline();
  if(NEXT){const n=NEXT;NEXT=null;const el=document.querySelector(`[data-id='${n.id}'] [data-f='${n.f}']`);if(el){el.focus();el.select&&el.select()}}
  riskBadge();syncBar();syncChrome();if(!NOSAVE)save();
}

let KB_MOB_COL='all';
function board(){
  const T=tasks(),PH={},RKM=typeof rkByTask==='function'?rkByTask(proj()):{};
  T.filter(t=>t.type==='phase').sort(byOrd).forEach((t,i)=>PH[t.id]={n:t.title,c:COLORS[i%COLORS.length]});
  const cols=Object.keys(ST).map(s=>({s,L:T.filter(t=>t.stat===s&&t.type!=='phase'&&vis(t))}));
  const tot=cols.reduce((a,c)=>a+c.L.length,0);
  const mobBar=`<div class="kb-mob-bar" role="tablist" aria-label="Filter kolom Kanban"><button type="button" class="kb-mob-tab${KB_MOB_COL==='all'?' on':''}" data-kbmob="all">Semua <b>${tot}</b></button>`+cols.map(c=>`<button type="button" class="kb-mob-tab${KB_MOB_COL===c.s?' on':''}" data-kbmob="${c.s}"><i style="background:${SC[c.s]}"></i>${ST[c.s]} <b>${c.L.length}</b></button>`).join('')+`</div>`;
  const card=t=>{
    const ph=PH[t.parent],ms=t.type==='milestone',pr=t.stat==='done'?100:(t.prog||0),late=window.rcLate?rcLate(t):0,ck=t.chk||[],dn=ck.filter(x=>x.d).length,rkL=RKM[t.id]||[];
    const ini=(t.who||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    return `<div class="card" draggable="true" data-id="${t.id}" tabindex="0"${ph?` style="--pc:${ph.c}"`:''}>
        <div class="kc-top"><span class="key">${ms?'◆ ':''}${esc(keyOf(t))}</span><span class="prio p-${t.prio}" title="Prioritas ${t.prio}">${{tinggi:"▲",sedang:"■",rendah:"▼"}[t.prio]}</span></div>
        <p>${esc(t.title)}</p>
        ${ph?`<div class="kc-ph"><i></i>${esc(ph.n)}</div>`:''}
        ${ms?'':`<button type="button" class="kc-pr-btn" data-qp="${t.id}" title="Ubah progres (${pr}%)" aria-label="Ubah progres ${esc(t.title)}"><div class="rc-bar"><i style="width:${pr}%"></i></div><b>${pr}%</b><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg></button>`}
        <div class="kc-ft"><span class="kc-dt${late?' late':''}" title="${late?'Terlambat '+late+' hari':''}">${lbl(pd(t.start),{day:"numeric",month:"short"})} – ${lbl(pd(t.end),{day:"numeric",month:"short"})}</span>${late?`<span class="kc-lt">Terlambat ${late} hari</span>`:''}${rkL.length&&typeof rkChipHTML==='function'?rkChipHTML(rkL,t.id):''}${ck.length?`<span class="kc-ck" title="Checklist dokumen">Dok. ${dn}/${ck.length}</span>`:''}${ini?`<span class="kc-av" title="${esc(t.who)}">${esc(ini)}</span>`:''}</div>
        <div class="kc-mob-stat"><select data-kstat="${t.id}" aria-label="Ubah status ${esc(t.title)}">${Object.keys(ST).map(k=>`<option value="${k}"${t.stat===k?' selected':''}>Status: ${ST[k]}</option>`).join('')}</select></div>
      </div>`};
  $("#view").innerHTML=mobBar+`<div class="board">`+cols.map(({s,L})=>{
    const hide=KB_MOB_COL!=='all'&&KB_MOB_COL!==s;
    return `<div class="col${hide?' kb-hide':''}" data-s="${s}"><h3><i class="kd" style="background:${SC[s]}"></i>${ST[s]}<span class="cnt">${L.length}</span></h3>${L.map(card).join("")||'<div class="kc-empty">Belum ada aktivitas</div>'}<button class="addcard" data-add="${s}">+ Buat aktivitas</button></div>`}).join("")+`</div>`;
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
  const rows=yr.sort((p,q)=>p.date<q.date?-1:1).map(h=>`<tr class='${live(h)?'':'dim'}'><td>${h.b?`<input type='checkbox' data-hon='${h.id}' ${h.on?'checked':''} aria-label='Aktifkan'>`:`<button class='tg' data-hdel='${h.id}' title='Hapus' aria-label='Hapus'><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`}</td><td>${lbl(pd(h.date),{weekday:'long',day:'numeric',month:'long'})}</td><td>${esc(h.name)}</td><td>${TL[h.type]}</td></tr>`).join('');
  const dirty=parDirty(),admin=parCan();
  const bar=ed?`<div class='calbar ed${dirty?' dirty':''}' role='status'><span class='grow'><b>Mode ubah kalender.</b> ${dirty?'Ada perubahan yang belum disimpan. Jadwal baru berubah setelah Anda menekan Simpan.':'Belum ada perubahan.'}</span><button class='btn' id='parSave' ${dirty?'':'disabled'}>Simpan perubahan</button><button class='btn ghost' id='parCancel'>Batal</button></div>`
    :admin?`<div class='calbar'><span class='grow'><b>${ICO_LOCK} Kalender terkunci.</b> Klik Ubah kalender bila ingin mengedit. Setiap perubahan harus disimpan dulu.</span><button class='btn' id='parEdit'>Ubah kalender</button></div>`
    :`<div class='calbar'><span class='grow'><b>${ICO_LOCK} Kalender terkunci.</b> Hanya admin yang dapat mengubah kalender proyek.</span></div>`;
  $('#view').innerHTML=`${bar}<div class='par${ed?'':' lk'}'>
<section><h3>Hari kerja</h3><p class='hint'>Hari yang tidak dicentang dianggap libur mingguan. Dipakai untuk menghitung durasi aktivitas dan menandai kolom di timeline.</p><div class='wd'>${[[1,'Senin'],[2,'Selasa'],[3,'Rabu'],[4,'Kamis'],[5,'Jumat'],[6,'Sabtu'],[0,'Minggu']].map(([i,n])=>`<label><input type='checkbox' data-wd='${i}' ${P.work.includes(i)?'checked':''}>${n}</label>`).join('')}</div></section>
<section><h3>Hari non-kerja</h3><p class='hint'>Daftar bawaan mengikuti SKB 3 Menteri untuk 2026 dan 2027. Hapus centang untuk menonaktifkan satu hari, atau tambahkan hari non-kerja sendiri, misalnya libur perusahaan.</p>
<label class='sw'><input type='checkbox' id='pCuti' ${P.cuti?'checked':''}> Anggap cuti bersama sebagai hari non-kerja</label>
<div class='addh'><input id='hDate' placeholder='dd/mm/yyyy' maxlength='10' aria-label='Tanggal'><input id='hName' maxlength='60' placeholder='Nama hari non-kerja' aria-label='Nama hari non-kerja'><select id='hType' aria-label='Jenis'><option value='x'>Libur tambahan</option><option value='c'>Cuti bersama</option></select><button class='btn' id='hAdd'>Tambah</button></div><p class='err' id='hErr'></p>
<div class='tb'><select id='pYear' aria-label='Tahun'>${yrs.map(v=>`<option ${v===y?'selected':''}>${v}</option>`).join('')}</select><span class='hint'>${yr.filter(live).length} hari non-kerja aktif pada ${y}</span><button class='btn ghost' id='pReset'>Pulihkan daftar bawaan</button></div>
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
  try{const dl=window.claude&&claude.use?await claude.use('downloads'):null;if(dl)await dl.save({filename:fn,data:blob});else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}toast('Cadangan data dibuat')}catch(x){if(!x||x.code!=='declined')toast('Gagal membuat cadangan')}};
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
    const o=importBackup(d);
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
const pDMY=s=>{const m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s.trim());if(!m)return null;const y=+m[3]<100?2000+(+m[3]):+m[3],t=Date.UTC(y,m[2]-1,+m[1]),d=new Date(t);return d.getUTCMonth()===m[2]-1&&d.getUTCDate()===+m[1]?t:null};
const durTxt=n=>n+' '+'hari';
const nextWork=t=>{for(let i=0;i<400&&isOff(t);i++)t+=DAY;return t};
const stepWork=(t,n)=>{const g=n<0?-1:1;for(let i=0,k=Math.abs(n);k>0&&i<4000;i++){t+=g*DAY;if(!isOff(t))k--}return t};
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
    else if(f==='pred')t.pred=v.replace(/[^A-Za-z0-9,+\- ]/g,'');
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
  const g=i=>$('#'+i).value.trim(),name=g('qaName'),bad=i=>{$('#'+i).style.borderColor='#C9372C';$('#'+i).focus()};
  if(!name){$('#qaName').focus();return}
  const type=$('#qaType').value,p=proj(),ts=tasks().sort(byOrd),last=ts[ts.length-1];
  let s=g('qaSt')?pDMY(g('qaSt')):today,e=g('qaEn')?pDMY(g('qaEn')):null;
  if(s==null)return bad('qaSt');if(g('qaEn')&&e==null)return bad('qaEn');
  s=nextWork(s);if(e!=null&&e<s)return bad('qaEn');
  const dur=type==='milestone'?0:e!=null?Math.max(1,workdays(s,e)):(parseInt(g('qaDur'))||3);
  const par=type==='phase'?'':last?(last.type==='phase'?last.id:last.parent||''):'';
  if(par)S.collapsed[par]=false;
  p.n=(p.n||0)+1;
  S.tasks.push({id:uid(),pid:p.id,num:p.n,ord:maxOrd()+1,type,title:name,status:'todo',stat:($('#qaStat')||{}).value||'open',prio:'sedang',start:fd(s),end:fd(dur>0?stepWork(s,dur-1):s),dur,who:'',prog:0,pred:g('qaPred').replace(/[^A-Za-z0-9,+\- ]/g,''),parent:par});
  {const nt=S.tasks[S.tasks.length-1];if(nt&&nt.stat!=='open')nt.sm=true}
  BOT=1;render();$('#qaName').focus();
}
const tr=s=>s;
$('#view').addEventListener('keydown',e=>{if(/^qa(Name|Dur|St|En|Pred)$/.test(e.target.id)){if(e.key==='Enter'){e.preventDefault();quickAdd()}if(e.key==='Escape')e.target.value=''}});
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
  const hide={task:[],milestone:['end','prog'],phase:['status','prio','prog','pred','parent'].concat(kids?['start','end']:[])}[ty];
  document.querySelectorAll('#ovTask [data-k]').forEach(l=>l.hidden=hide.includes(l.dataset.k));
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
  const row=(nm,sub,btns)=>`<div class='vrow'><div><b>${esc(nm)}</b><small>${sub}</small></div>${btns}</div>`,bt=(v,id,txt,c)=>`<button class='btn ${c||'ghost'}' data-v='${v}' data-id='${id}'${c==='danger'||v==='brev'||v==='sload'?' data-arm':''}>${txt}</button>`;
  $('#mv').textContent=VMODE==='bl'?'Baseline proyek':'Versi proyek';
  const SBL=`<section class='vs'><h4>Baseline <small>rencana awal sebagai pembanding</small></h4>
  <div class='vadd'><input id='blName' maxlength='40' placeholder='Nama baseline (opsional)'><button class='btn' id='blAdd'>Simpan baseline</button></div>
  ${B.length?B.map(b=>row(b.name,stamp(b.t),bt('bshow',b.id,p.bsel===b.id?'Ditampilkan':'Tampilkan',p.bsel===b.id?'ghost on':'')+bt('brev',b.id,'Kembalikan jadwal')+bt('bdel',b.id,'Hapus','danger'))).join(''):`<p class='hint'>Belum ada baseline. Setelah dipilih, rencana awal tampil sebagai garis di bawah bar (oranye bila jadwal sekarang mundur).</p>`}</section>`,
  SVR=`<section class='vs'><h4>Versi proyek <small>simpan dan muat seluruh proyek</small></h4>
  <div class='vadd'><input id='svName' maxlength='40' placeholder='Nama versi (opsional)'><button class='btn' id='svAdd'>Simpan versi</button></div>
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
/* ===== BERANDA: halaman utama semua proyek ===== */
const bnP=()=>{const d=S.hp||(S.hp={f:'all',sort:'prod',mode:'list'});d.mode='list';return d;};
let bnQ='',BA=[],bnWas=false;
const bnF=[['all','Semua'],['run','Berjalan'],['ok','Sesuai jadwal'],['late','Terlambat'],['prod30','Produksi ≤ 30 hari'],['soon','Jatuh tempo 7 hari'],['risk','Ada risiko'],['plan','Belum mulai'],['done','Selesai'],['gap','Data belum lengkap'],['locked','Terkunci']];
const bnB={ok:['Sesuai jadwal','#15803D','#ECFDF5','#16A34A'],late:['Terlambat','#B91C1C','#FEF2F2','#DC2626'],plan:['Belum mulai','#475569','#F1F5F9','#94A3B8'],empty:['Belum ada aktivitas','#475569','#F1F5F9','#CBD5E1'],done:['Selesai','#1D4ED8','#EFF6FF','#1D4ED8'],locked:['Terkunci','#475569','#F1F5F9','#64748B']};
const bnIn=(s,k)=>k==='all'||(k==='run'?s.st==='ok'||s.st==='late':k==='plan'?s.st==='plan'||s.st==='empty':k==='prod30'?!!s.prodDate&&s.st!=='done'&&s.prodDate>=today&&s.prodDate<=today+30*DAY:k==='soon'?s.soon>0:k==='risk'?s.rk>0:k==='gap'?!!s.gap:s.st===k);
const bnBdg=s=>{const b=bnB[s.st];return `<span class="bdg" style="color:${b[1]};background:${b[2]}">${b[0]}${s.st==='late'&&s.od?' · '+s.od:''}</span>`};
// Status proyek dihitung dari status aktivitas non-fase (atau status agregasi Child untuk Parent Project).
const singleStatus=p=>{
  const l=LK[p.id];
  if(l&&l.locked&&!l.ok)return 'locked';
  const T=S.tasks.filter(t=>t.pid===p.id&&t.type!=='phase');
  if(!T.length)return 'open';
  if(T.every(t=>t.stat==='done'))return 'done';
  if(T.some(t=>t.stat==='prog'||t.stat==='done'))return 'prog';
  if(T.some(t=>t.stat==='pend'))return 'pend';
  return 'open';
};
const parentStatus=p=>{
  const l=LK[p.id];
  if(l&&l.locked&&!l.ok)return 'locked';
  const kids=childrenOf(p.id);
  if(!kids.length)return 'open';
  const sts=kids.map(singleStatus).filter(s=>s!=='locked');
  if(!sts.length)return 'locked';
  if(sts.every(s=>s==='done'))return 'done';
  if(sts.some(s=>s==='prog'||s==='done'))return 'prog';
  if(sts.some(s=>s==='pend'))return 'pend';
  return 'open';
};
const projectStatus=p=>isParent(p)?parentStatus(p):singleStatus(p);
const projectStatusBadge=p=>{
  const m={open:['Open','#475569','#F1F5F9'],prog:['On Progress','#1D4ED8','#EFF6FF'],pend:['Pending','#B45309','#FFFBEB'],done:['Done','#15803D','#ECFDF5'],locked:['Terkunci','#475569','#F1F5F9']}[projectStatus(p)];
  return `<span class="bdg" style="color:${m[1]};background:${m[2]}">${m[0]}</span>`;
};
function getProdPlanDate(T){
  if(!T.length)return null;
  const deployRe=/\b(deploy|deployment|production|prod|go[\s-]?live|tayang|rilis)\b/i;
  const deployTasks=T.filter(t=>deployRe.test(t.title));
  if(deployTasks.length)return Math.max(...deployTasks.map(t=>pd(t.end)));
  return Math.max(...T.map(t=>pd(t.end)));
}
function singleStats(p){
  const l=LK[p.id];if(l&&l.locked&&!l.ok)return{st:'locked',locked:1,n:0,prog:0,od:0,soon:0,prodDate:null};
  const T=S.tasks.filter(t=>t.pid===p.id&&t.type!=='phase'),n=T.length;
  if(!n)return{st:'empty',n:0,prog:0,od:0,soon:0,done:0,prodDate:null};
  const L=t=>(pd(t.end)-pd(t.start))/DAY+1,w=T.reduce((a,t)=>a+L(t),0)||1,prog=Math.round(T.reduce((a,t)=>a+pg(t)*L(t),0)/w);
  const open=T.filter(t=>t.stat!=='done'),odL=open.filter(t=>pd(t.end)<today),soonL=open.filter(t=>pd(t.end)>=today&&pd(t.end)<=today+7*DAY);
  const s0=Math.min(...T.map(t=>pd(t.start))),e0=Math.max(...T.map(t=>pd(t.end))),cnt={};
  Object.keys(ST).forEach(k=>cnt[k]=T.filter(t=>t.stat===k).length);
  const nx=open.filter(t=>pd(t.end)>=today).sort((a,b)=>pd(a.end)-pd(b.end))[0];
  const st=!open.length?'done':odL.length?'late':(s0>today&&!T.some(t=>t.stat!=='open'||pg(t)>0))?'plan':'ok';
  const prodDate=getProdPlanDate(T);
  return{st,n,prog,od:odL.length,odL,soon:soonL.length,soonL,s0,e0,cnt,done:cnt.done,nx,prodDate};
}
function parentStats(p){
  const l=LK[p.id];
  if(l&&l.locked&&!l.ok)return{st:'locked',locked:1,isParent:true,n:0,prog:0,od:0,odL:[],soon:0,soonL:[],prodDate:null,childCount:0,children:[],byStatus:{open:0,prog:0,pend:0,done:0,locked:0},lateChildren:[],weightMode:'equal'};
  const kids=childrenOf(p.id);
  const byStatus={open:0,prog:0,pend:0,done:0,locked:0};
  const cnt={open:0,prog:0,pend:0,done:0};
  if(!kids.length)return{st:'empty',isParent:true,n:0,prog:0,od:0,odL:[],soon:0,soonL:[],s0:Infinity,e0:-Infinity,cnt,done:0,prodDate:null,childCount:0,children:[],byStatus,lateChildren:[],weightMode:'equal'};
  const rows=kids.map(c=>{const s=singleStats(c),pstKey=singleStatus(c);byStatus[pstKey]=(byStatus[pstKey]||0)+1;return{p:c,s,pst:pstKey}});
  const unlocked=rows.filter(x=>!x.s.locked);
  const customWeights=unlocked.filter(x=>Number(x.p.weight)>0).map(x=>Number(x.p.weight));
  const hasCustom=customWeights.length>0;
  const fallbackW=hasCustom?customWeights.reduce((a,b)=>a+b,0)/customWeights.length:1;
  const weightMode=!hasCustom?'equal':(customWeights.length===unlocked.length?'weighted':'mixed');
  let wSum=0,pSum=0;
  unlocked.forEach(x=>{const wt=hasCustom?(Number(x.p.weight)>0?Number(x.p.weight):fallbackW):1;x.effWeight=wt;wSum+=wt;pSum+=(x.s.prog||0)*wt});
  const prog=unlocked.length&&wSum>0?Math.max(0,Math.min(100,Math.round(pSum/wSum))):0;
  let n=0,done=0,od=0,soon=0,s0=Infinity,e0=-Infinity,prodDate=null;
  const odL=[],soonL=[];
  unlocked.forEach(x=>{
    const s=x.s;n+=s.n||0;done+=s.done||0;od+=s.od||0;soon+=s.soon||0;
    if(s.cnt)Object.keys(cnt).forEach(k=>cnt[k]+=s.cnt[k]||0);
    if(s.odL)s.odL.forEach(t=>odL.push(t));
    if(s.soonL)s.soonL.forEach(t=>soonL.push(t));
    if(s.n>0&&isFinite(s.s0))s0=Math.min(s0,s.s0);
    if(s.n>0&&isFinite(s.e0))e0=Math.max(e0,s.e0);
    if(s.prodDate)prodDate=prodDate?Math.max(prodDate,s.prodDate):s.prodDate;
  });
  const lateChildren=rows.filter(x=>x.s.st==='late');
  const withTasks=unlocked.filter(x=>x.s.n>0);
  let st='empty';
  if(!unlocked.length)st='locked';
  else if(!withTasks.length)st='empty';
  else if(lateChildren.length||od>0)st='late';
  else if(withTasks.every(x=>x.s.st==='done'))st='done';
  else if(isFinite(s0)&&s0>today&&!withTasks.some(x=>x.s.st==='ok'||x.s.st==='late'||x.s.prog>0))st='plan';
  else st='ok';
  return{st,isParent:true,n,prog,od,odL,soon,soonL,s0,e0,cnt,done,prodDate,childCount:kids.length,children:rows,byStatus,lateChildren,weightMode,wSum};
}
const pstats=p=>isParent(p)?parentStats(p):singleStats(p);
const isSmp=p=>{try{return !!(p&&p.smp===true&&VIS&&VIS[p.id]&&VIS[p.id].vis==='public')}catch(e){return false}};   // proyek contoh = ditandai Admin (p.smp) DAN berstatus publik
const bnSort=(L,k)=>{
  const rk=id=>{const i=(S.recent||[]).indexOf(id);return i<0?999:i},due=x=>isFinite(x.s.e0)&&x.s.st!=='done'?x.s.e0:9e15;
  const pdv=x=>x.s.prodDate&&x.s.st!=='done'?x.s.prodDate:9e15;
  const cmp={prod:(a,b)=>pdv(a)-pdv(b),recent:(a,b)=>rk(a.p.id)-rk(b.p.id),name:(a,b)=>a.p.name.localeCompare(b.p.name,'id'),late:(a,b)=>(b.s.od||0)-(a.s.od||0),due:(a,b)=>due(a)-due(b)}[k]||(()=>0);
  return L.map((x,i)=>[x,i]).sort((a,b)=>((isSmp(b[0].p)?1:0)-(isSmp(a[0].p)?1:0))||((b[0].p.pin?1:0)-(a[0].p.pin?1:0))||cmp(a[0],b[0])||a[1]-b[1]).map(x=>x[0]);
};
var PSQ='';
const ICO_LOCK='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
const ICO_UNLOCK='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>';
const ICO_HIST='<svg class="rc-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>';
const ICO_EDIT='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICO_EYE='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const ICO_GLOBE='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/></svg>';
const ICO_KEY='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 3 3"/></svg>';
const ICO_WARN='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
const ICO_CLK='<svg class="rc-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const ICO_PIN_ON='<svg class="rc-ico" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const ICO_PIN_OFF='<svg class="rc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
function sideItem(p,opts){
  const o=opts||{},on=p.id===S.cur&&S.view!=='home'&&S.view!=='admin'&&S.view!=='params',par=isParent(p),kids=par?childrenOf(p.id):[],parRef=o.search?parentOf(p):null;
  const badge=par?`<span class="side-badge" title="${kids.length} Child Project">${kids.length} sub</span>`:(parRef?`<span class="side-badge" title="Child dari ${esc(parRef.name)}">↳ ${esc(parRef.key)}</span>`:'');
  return `<button class="proj${o.child?' is-child':''}${on?' on':''}" data-p="${p.id}" title="${esc(p.name)}${p.pic?' · PIC: '+esc(p.pic):''}"><span class="pic" style="background:${p.color}">${esc(p.key.slice(0,2))}</span><span class="proj-title-txt">${p.pin?ICO_PIN_ON+' ':''}${esc(p.name)}${LK[p.id]&&LK[p.id].locked?' '+ICO_LOCK:''}</span>${badge}</button>`;
}
function sideGroup(p){
  const par=isParent(p),kids=par?childrenOf(p.id):[],sc=S.sideCollapsed||{},lk=!!(LK[p.id]&&LK[p.id].locked);
  const exp=!sc[p.id];
  const expBtn=par&&kids.length?`<button type="button" class="side-exp" data-sidetog="${p.id}" aria-expanded="${exp}" title="${exp?'Tutup':'Buka'} daftar Child">${exp?'▾':'▸'}</button>`:`<span class="side-exp-pad" aria-hidden="true"></span>`;
  const addBtn=!lk?`<button type="button" class="side-add" data-add-child="${p.id}" title="${par?'Tambah Child Project':'Tambah Child Project (jadikan Parent Project)'}" aria-label="Tambah Child Project di bawah ${esc(p.name)}">+</button>`:'';
  const row=`<div class="side-parent-row">${expBtn}${sideItem(p)}${addBtn}</div>`;
  if(!par||!kids.length||!exp)return row;
  return row+`<div class="side-children">${kids.map(c=>sideItem(c,{child:true})).join('')}</div>`;
}
function sideHTML(){
  const P=S.projects.filter(p=>!p.ph),q=PSQ.trim().toLowerCase();
  if(q){const m=P.filter(p=>{const par=parentOf(p);return[p.name,p.key,p.projectId,p.crId,par&&par.name].filter(Boolean).join(' ').toLowerCase().includes(q)});
    return m.length?m.map(p=>sideItem(p,{search:true})).join(''):'<div class="side-empty">Tidak ada proyek yang cocok.</div>'}
  const activeP=P.filter(p=>!p.archived),archP=P.filter(p=>!!p.archived);
  const top=activeP.filter(p=>!isChild(p));
  const smp=top.filter(isSmp),pin=top.filter(p=>p.pin&&!isSmp(p)),rest=top.filter(p=>!p.pin&&!isSmp(p));
  rest.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'id',{numeric:true,sensitivity:'base'}))   // urutan tetap A–Z (tidak loncat saat proyek dibuka)
  let h='';
  if(smp.length){h+='<div class="side-sub">Contoh</div>'+smp.map(sideGroup).join('');if(pin.length||rest.length)h+='<div class="side-sep"></div>'+(pin.length?'':'<div class="side-sub">Proyek</div>')}
  if(pin.length){h+='<div class="side-sub">Disematkan</div>'+pin.map(sideGroup).join('');if(rest.length)h+='<div class="side-sub">Semua proyek</div>'}
  h+=rest.map(sideGroup).join('');
  if(archP.length){
    const openArch=(archP.some(p=>p.id===S.cur)||window.__sideArchOpen)?' open':'';
    const sortedArch=archP.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'id',{numeric:true,sensitivity:'base'}));
    h+=`<details class="side-arch" id="sideArch"${openArch}><summary><span>Arsip (${archP.length})</span><span aria-hidden="true">▾</span></summary>${sortedArch.map(p=>sideItem(p,{search:true})).join('')}</details>`;
  }
  return h;
}
function bnPin(p){return `<button class="pin${p.pin?' on':''}" data-bnpin="${p.id}" aria-pressed="${!!p.pin}" aria-label="${p.pin?'Lepas sematan':'Sematkan'}: ${esc(p.name)}" title="${p.pin?'Lepas sematan':'Sematkan di atas'}">${p.pin?ICO_PIN_ON:ICO_PIN_OFF}</button>`}
function bnCard({p,s}){
  const lk=LK[p.id]&&LK[p.id].locked?ICO_LOCK+' ':'',par=isParent(p),parRef=parentOf(p),arch=!!p.archived;
  const ids=[p.projectId,p.crId].filter(Boolean).join(' · ');
  const kindTxt=par?'Parent':parRef?'Child':'Tunggal';
  const subTxt=s.locked?'Dilindungi password':lk+(ids?esc(ids)+' · ':'')+(par?s.childCount+' Child · '+s.n+' aktivitas':esc(p.key)+' · '+s.n+' aktivitas')+' · '+kindTxt;
  const addAct=!arch&&!parRef&&!s.locked?`<button type="button" class="id-add-btn card-add" data-bnaddchild="${p.id}" title="${par?'Tambah Child Project':'Tambah Child Project (jadikan Parent Project)'}"><span class="id-add-plus">+</span><span>${par?'Tambah Child':'Child'}</span></button>`:'';
  const archTag=arch?` <span class="arch-tag">Arsip</span>`:'';
  const canArchEd=typeof isArchAdmin==='function'&&isArchAdmin();
  const archAct=arch&&!s.locked&&canArchEd?`<div class="pc-arch-act"><button type="button" class="btn ghost" data-bnrestore="${p.id}">Pulihkan ke aktif</button></div>`:'';
  const head=`<div class="pc-h"><span class="pic big" style="background:${p.color}">${esc(p.key.slice(0,2))}</span><div class="pc-t"><b>${esc(p.name)}${archTag}</b><small>${subTxt}</small></div>${arch?'':bnPin(p)}</div>`;
  const open=`data-bnopen="${p.id}" tabindex="0" role="button" aria-label="Buka proyek ${esc(p.name)}"`;
  if(s.locked)return `<article class="pc" ${open}>${head}<div>${projectStatusBadge(p)}</div><div class="pc-lock">Buka proyek untuk memasukkan password. Isinya belum dimuat di perangkat ini.</div></article>`;
  if(s.st==='empty')return `<article class="pc" ${open}>${head}<div>${projectStatusBadge(p)}</div><div class="pc-note">${p.desc?esc(p.desc):(par?'Buka Parent Project untuk menambah Child Project.':'Buka proyek lalu tambahkan aktivitas pertama.')}</div>${addAct}${archAct}</article>`;
  const stack=Object.keys(ST).map(k=>s.cnt[k]?`<i style="flex:${s.cnt[k]};background:${SC[k]}" title="${ST[k]}: ${s.cnt[k]}"></i>`:'').join('');
  const per=isFinite(s.s0)&&isFinite(s.e0)?dmy(s.s0)+' – '+dmy(s.e0):'–';
  const ac=par?[]:bnActive(p).act;
  const third=par?`<dd>${s.childCount} Child (${s.byStatus.prog||0} aktif, ${s.byStatus.done||0} selesai)</dd>`:(ac.length?`<dd title="${esc(ac.map(t=>t.title).join(', '))}">${esc(ac[0].title)}${ac.length>1?' +'+(ac.length-1)+' lainnya':''}</dd>`:s.st==='done'?'<dd>Semua selesai</dd>':'<dd>Belum ada yang berjalan</dd>');
  const late=s.od?`<div class="w2"><dt>Terlambat</dt><dd class="bad">${s.od} aktivitas</dd></div>`:'';
  return `<article class="pc${s.st==='late'&&!arch?' late':''}" ${open}>${head}<div>${projectStatusBadge(p)} <span class="mut" style="font-size:11px;margin-left:5px">Jadwal: ${bnBdg(s)}</span></div><div class="pc-p"><div class="pbar"><i style="width:${s.prog}%;background:${s.st==='done'?'var(--done)':'var(--accent)'}"></i></div><b>${s.prog}%</b></div><div class="pc-stack">${stack}</div><dl class="pc-m"><div><dt>Periode</dt><dd>${per}</dd></div><div><dt>Prod. Plan</dt><dd>${s.prodDate?dmy(s.prodDate):'–'}</dd></div><div class="w2"><dt>${par?'Ringkasan Child':'Sedang dikerjakan'}</dt>${third}</div>${late}</dl>${addAct}${archAct}</article>`;
}
const crOwner=(cr,exceptId)=>cr?S.projects.find(x=>x.id!==exceptId&&x.crId===cr):null;
function bnActive(p){
  const T=S.tasks.filter(t=>t.pid===p.id&&t.type!=='phase');
  const phases=S.tasks.filter(t=>t.pid===p.id&&t.type==='phase');
  const phName=t=>(phases.find(x=>x.id===t.parent)||{}).title||'';
  const open=T.filter(t=>t.stat!=='done');
  const act=open.filter(t=>t.stat==='prog'||(pd(t.start)<=today&&pd(t.end)>=today))
    .sort((a,b)=>(b.stat==='prog')-(a.stat==='prog')||pd(a.end)-pd(b.end));
  return{T,open,act,phName};
}
function bnWarn(p){
  if(isParent(p)){
    if(!p.crId)return '';
    const o=crOwner(p.crId,p.id);
    return o?`<span class="bn-w bad" title="CR ID harus unik">${ICO_WARN} CR ID sama dengan ${esc(o.name)}</span>`:'';
  }
  const w=[];
  if(!p.projectId)w.push(`<span class="bn-w">${ICO_WARN} Project ID kosong</span>`);
  if(!p.crId)w.push(`<span class="bn-w">${ICO_WARN} CR ID kosong</span>`);
  else{const o=crOwner(p.crId,p.id);if(o)w.push(`<span class="bn-w bad" title="CR ID harus unik">${ICO_WARN} CR ID sama dengan ${esc(o.name)}</span>`)}
  return w.join('');
}
function bnProdChip(s){
  if(s.st==='done')return '<span class="bn-cd ok">Selesai</span>';
  const d=Math.round((s.prodDate-today)/DAY);
  if(d<0)return `<span class="bn-cd bad">Lewat ${-d} hari</span>`;
  if(d===0)return '<span class="bn-cd warn">Hari ini</span>';
  if(d<=14)return `<span class="bn-cd warn">H-${d}</span>`;
  return `<span class="bn-cd info">${d} hari lagi</span>`;
}
function bnNow(p,s){
  if(s.locked)return `<span class="mut">${ICO_LOCK} Buka proyek untuk melihat</span>`;
  if(isParent(p)){
    if(!s.childCount)return '<span class="mut">Belum ada Child Project</span>';
    const rows=s.children.slice(0,3).map(x=>`<li title="${esc(x.p.name)}"><i style="background:${SC[x.pst]||'#8590A2'}"></i><span>${esc(x.p.name)}</span><em>${x.s.locked?ICO_LOCK:(x.s.prog||0)+'%'}</em></li>`).join('');
    return `<div class="bn-phs"><span class="bn-ph">${s.childCount} Child Project</span>${s.lateChildren.length?`<span class="bn-ph" style="background:#FEF2F2!important;color:#DC2626!important;border-color:#FECACA!important">${s.lateChildren.length} terlambat</span>`:''}</div><ul class="bn-now">${rows}</ul>`+(s.childCount>3?`<small class="mut">+${s.childCount-3} Child lainnya</small>`:'');
  }
  const {T,open,act,phName}=bnActive(p);
  if(!T.length)return '<span class="mut">Belum ada aktivitas</span>';
  if(!open.length)return '<span class="bn-ok">Semua aktivitas selesai</span>';
  if(!act.length){
    const nx=open.filter(t=>pd(t.start)>today).sort((a,b)=>pd(a.start)-pd(b.start))[0];
    if(nx)return `<span class="mut">Belum ada yang berjalan.</span><span class="bn-nx">Mulai berikutnya: <b>${esc(nx.title)}</b> · ${dmy(pd(nx.start))}</span>`;
    return '<span class="mut">Tidak ada aktivitas berjalan hari ini</span>';
  }
  const phs=[...new Set(act.map(phName).filter(Boolean))].slice(0,2);
  const rows=act.slice(0,3).map(t=>`<li title="${esc(t.title)}"><i style="background:${SC[t.stat]}"></i><span>${esc(t.title)}</span><em>s/d ${dmy(pd(t.end)).slice(0,5)}</em></li>`).join('');
  return (phs.length?`<div class="bn-phs">${phs.map(x=>`<span class="bn-ph">${esc(x)}</span>`).join('')}</div>`:'')+`<ul class="bn-now">${rows}</ul>`+(act.length>3?`<small class="mut">+${act.length-3} aktivitas lain</small>`:'');
}
function bnCrTable(L){
  const hd=`<div class="bn-hd"><span>Proyek</span><span>Sedang dikerjakan</span><span>Progres</span><span>Production plan</span><span>Kondisi jadwal</span></div>`;
  const sepH=(a,b)=>`<div class="bn-sep"><b>${a}</b>${b?`<span>${b}</span>`:''}</div>`;
  const rows=L.map(({p,s})=>{
    const par=isParent(p),parRef=parentOf(p),locked=!!s.locked,arch=!!p.archived;
    const canEd=!!(window.ROLE&&typeof window.ROLE.canEdit==='function'&&window.ROLE.canEdit(p.id));
    const has=!locked&&(par?s.childCount>0&&s.n>0:s.n>0);
    const col=s.st==='late'?'#DC2626':s.st==='done'?'#15803D':'#1D4ED8';
    const per=has&&isFinite(s.s0)&&isFinite(s.e0)?dmy(s.s0)+' – '+dmy(s.e0):'';
    const wd=has&&s.prodDate?new Date(s.prodDate).toLocaleDateString('id-ID',{weekday:'long',timeZone:'UTC'}):'';
    const rk=locked?0:(par?[p].concat(childrenOf(p.id)).filter(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok)).reduce((a,c)=>a+rkOpen(c).length,0):rkOpen(p).length);
    let det;
    if(locked)det=`<span class="mut">${ICO_LOCK} Dilindungi password</span>`;
    else if(par&&!s.childCount)det='<span class="mut">Tambahkan Child Project di Dashboard</span>';
    else if(!has)det='<span class="mut">Tambahkan aktivitas di Timeline</span>';
    else if(s.od)det=`<span class="bn-bad">${s.od} aktivitas lewat tenggat</span>`;
    else if(s.st==='done')det='<span class="mut">Semua aktivitas selesai</span>';
    else det='';
    const tags=(has&&s.soon?`<span class="bn-tg">${ICO_CLK} ${s.soon} jatuh tempo ≤ 7 hari</span>`:'')+(rk?`<span class="bn-tg${rk?' rk':''}">${ICO_WARN} ${rk} risiko &amp; isu</span>`:'');
    const kindTxt=par?'Parent Project':parRef?'Child Project':'Tunggal';
    const metaTxt=(locked?'Terkunci':par?(s.childCount+' Child'+(s.n?' · '+s.n+' aktivitas':'')):(has?s.n+' aktivitas':'Belum ada aktivitas'))+' · '+kindTxt;
    const descTxt=String(p.desc||'').trim();
    const sameName=descTxt.toLowerCase()===String(p.name||'').trim().toLowerCase();
    const descH=canEd
      ?`<input class="cr-in bn-desc" data-crf="desc" value="${esc(p.desc||'')}" placeholder="Tambah deskripsi proyek…" aria-label="Deskripsi">`
      :(descTxt&&!sameName?`<p class="bn-desc-ro">${esc(descTxt)}</p>`:'');
    const idsH=canEd
      ?`<div class="bn-ids"><label class="${!par&&!p.projectId?'miss':''}"><span>Project ID</span><input class="cr-in" data-crf="projectId" maxlength="${isChild(p)?13:10}" value="${esc(p.projectId||'')}" placeholder="Isi Project ID" aria-label="Project ID"></label><label class="${!par&&!p.crId?'miss':crOwner(p.crId,p.id)?'dup':''}"><span>CR ID</span><input class="cr-in" data-crf="crId" maxlength="10" value="${esc(p.crId||'')}" placeholder="Isi CR ID" aria-label="CR ID"></label></div>`
      :((p.projectId||p.crId)?`<div class="bn-ids-ro">${p.projectId?`<span>Project ID <b>${esc(p.projectId)}</b></span>`:''}${p.crId?`<span>CR ID <b>${esc(p.crId)}</b></span>`:''}</div>`:'');
    const archTag=arch?` <span class="arch-tag">Arsip</span>`:'';
    return `<article class="bn-r st-${locked?'locked':s.st}${par?' is-parent':''}" data-crp="${p.id}">
      <div class="bn-c bn-c-name">
        <div class="bn-nm"><span class="pic big" style="background:${p.color}">${esc(p.key.slice(0,2))}</span>
          <div class="bn-nt"><a href="#" class="cr-link" data-bnopen="${p.id}" title="${qa(p.name)}">${esc(p.name)}${archTag}</a>
          <span class="bn-meta">${metaTxt}${per?' · '+per:''}${parRef?` · Induk: <a href="#" class="bn-parent-link" data-bnopen="${parRef.id}">${esc(parRef.name)}</a>`:''}${p.pic?' · PIC: '+esc(p.pic):''}</span></div>${arch?'':bnPin(p)}</div>
        ${idsH}
        ${!arch&&!parRef&&!locked&&canEd?`<div class="bn-sub-act"><button type="button" class="id-add-btn" data-bnaddchild="${p.id}" title="${par?'Tambah Child Project di bawah Parent ini':'Tambah Child Project &amp; otomatis jadikan Parent Project'}" aria-label="Tambah Child Project di bawah ${qa(p.name)}"><span class="id-add-plus">+</span><span>Tambah Child Project</span></button></div>`:''}
        ${arch&&!locked&&typeof isArchAdmin==='function'&&isArchAdmin()?`<div class="bn-sub-act"><button type="button" class="btn ghost" data-bnrestore="${p.id}">Pulihkan ke aktif</button></div>`:''}
        ${canEd?`<div class="bn-warn">${bnWarn(p)}</div>`:''}
        ${descH}
      </div>
      <div class="bn-c bn-c-stg"><span class="bn-lb">${par?'Child Project':'Sedang dikerjakan'}</span>${bnNow(p,s)}</div>
      <div class="bn-c bn-c-prog"><span class="bn-lb">Progres</span>
        <div class="bn-pwrap">
          <div class="bn-phead"><b class="bn-pct">${has||(par&&s.childCount)?s.prog+'%':'–'}</b><small>${has?`${s.done}/${s.n} selesai`:(par&&s.childCount?`${s.byStatus.done||0}/${s.childCount} Child selesai`:'Belum ada progres')}</small></div>
          <div class="bn-pbar"><i style="width:${has||(par&&s.childCount)?s.prog:0}%;background:${col}"></i></div>
        </div>
      </div>
      <div class="bn-c bn-c-prod"><span class="bn-lb">Production plan</span>
        ${!locked&&s.prodDate?`<b class="bn-date">${dmy(s.prodDate)}</b><small class="bn-wd">${wd}</small>${bnProdChip(s)}`:'<span class="mut">Belum ditetapkan</span>'}
      </div>
      <div class="bn-c bn-c-cond"><span class="bn-lb">Kondisi jadwal</span>
        ${bnBdg(s)}<div class="bn-det">${det}</div>${tags?`<div class="bn-tgs">${tags}</div>`:''}
      </div>
    </article>`;
  });
  const hasSmp=L.some(x=>isSmp(x.p)),hasReal=L.some(x=>!isSmp(x.p));
  let bodyH='';
  if(hasSmp){
    bodyH+=sepH('Proyek contoh','')+hd;
    let switched=false;
    L.forEach((x,i)=>{
      const sm=isSmp(x.p);
      if(!sm&&!switched){switched=true;bodyH+=sepH('Proyek lainnya','');}
      bodyH+=rows[i];
    });
  }else{
    bodyH=hd+rows.join('');
  }
  return `<div class="bn-rows">${bodyH}</div>`;
}
function bnHay(x){
  const a=x.s.locked||isParent(x.p)?null:bnActive(x.p);
  const parRef=parentOf(x.p),kids=isParent(x.p)?childrenOf(x.p.id):[];
  return [x.p.name,x.p.key,x.p.projectId,x.p.crId,x.p.desc,parRef&&parRef.name]
    .concat(kids.map(c=>c.name))
    .concat(a?a.act.map(t=>t.title).concat(a.act.map(a.phName)):[])
    .filter(Boolean).join(' ').toLowerCase();
}
function bnEmptySVG(){
  return '<svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect x="14" y="22" width="92" height="76" rx="10" fill="#F1F5F9" stroke="#E4E7EC" stroke-width="1.5"/><rect x="26" y="40" width="40" height="8" rx="4" fill="#0F172A"/><rect x="40" y="56" width="52" height="8" rx="4" fill="#1D4ED8"/><rect x="30" y="72" width="30" height="8" rx="4" fill="#CBD5E1"/><circle cx="92" cy="30" r="14" fill="#0F172A"/><path d="M92 24v12M86 30h12" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';
}
function bnYourEmptyBox(){
  return `<section class="bn-yours-empty"><div class="bn-yours-copy"><div class="bn-yours-eye">Proyek Anda</div><h3>Belum ada proyek tim</h3><p>Buat proyek baru atau masukkan kode akses untuk mulai mengelola jadwal tim.</p></div><div class="bn-yours-acts"><button class="btn" id="bnEmptyNew" type="button">+ Proyek baru</button><button class="btn ghost" id="openCode" type="button">Masukkan kode akses</button></div></section>`;
}
function bnRes(){
  const hp=bnP(),q=bnQ.trim().toLowerCase(),sc=window.bnScope==='arch'?'arch':'active';
  const realCount=BA.filter(x=>!isSmp(x.p)).length;
  const L=bnSort(BA.filter(x=>(sc==='arch'?true:bnIn(x.s,hp.f))&&(!q||bnHay(x).includes(q))),hp.sort);
  if(!L.length)return `<div class="empty">${sc==='arch'?'Belum ada proyek di Arsip atau tidak ada yang cocok dengan pencarian.':'Tidak ada proyek yang cocok dengan pencarian atau filter ini.'}<br><br><div style="display:inline-flex;gap:8px;flex-wrap:wrap;justify-content:center"><button type="button" class="btn ghost" data-bnclear>Hapus filter</button>${sc==='active'?`<button type="button" class="btn ghost" data-open-gs="1"${q?` data-gs-q="${qa(bnQ.trim())}"`:''}>Cari di aktivitas &amp; risiko…</button>`:''}</div></div>`;
  const countTxt=sc==='arch'?`${L.length} proyek di Arsip`:(realCount===0?`${L.length} proyek contoh · belum ada proyek Anda`:`${L.length} proyek${L.length!==BA.length?' dari '+BA.length:''}${L.some(x=>x.p.pin)?' · disematkan di atas':''}`);
  const yourBox=(sc==='active'&&realCount===0&&!q&&hp.f==='all')?bnYourEmptyBox():'';
  return `<div class="bn-count">${countTxt}</div>`+(hp.mode==='card'?`<div class="pcs">${L.map(bnCard).join('')}</div>`:bnCrTable(L))+yourBox;
}
function home(){
  const hp=bnP(),had=document.activeElement&&document.activeElement.id==='bnq',ss=had?document.activeElement.selectionStart:0;
  S.projects.forEach(p=>{delete p.manualStatus;delete p.processStage});
  const ALL_P=S.projects.filter(p=>!p.ph);
  const actList=ALL_P.filter(p=>!p.archived),archList=ALL_P.filter(p=>!!p.archived);
  if(window.bnScope==='arch'&&!archList.length)window.bnScope='active';
  const sc=window.bnScope==='arch'?'arch':'active';
  const baseList=sc==='arch'?archList:actList;
  BA=baseList.map(p=>{
    const s=pstats(p);
    s.rk=s.locked?0:(isParent(p)?[p].concat(childrenOf(p.id)).filter(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok)).reduce((a,c)=>a+rkOpen(c).length,0):rkOpen(p).length);
    s.gap=isParent(p)?!!(p.crId&&crOwner(p.crId,p.id)):(!p.projectId||!p.crId||!!crOwner(p.crId,p.id));
    return{p,s};
  });
  if(!ALL_P.length){
    const RR=window.ROLE&&ROLE.state,canNew=!RR||(RR.legacy||RR.admin||RR.canCreate);
    $('#view').innerHTML=`<div id="vrHomeBar" class="vr-hbar" hidden></div><div class="rc-empty">${bnEmptySVG()}<h3>${canNew?'Belum ada proyek':'Belum ada proyek yang terlihat'}</h3><p>Buat proyek baru atau masukkan kode akses untuk mulai bekerja.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn" id="bnEmptyNew" type="button">+ Proyek baru</button><button class="btn ghost" id="openCode" type="button">Masukkan kode akses</button></div></div>`;
    if(typeof window.rcRenderVrHome==='function')window.rcRenderVrHome();
    if(!bnWas)$('#view').scrollTop=0;bnWas=true;
    return;
  }
  const n=k=>BA.filter(x=>bnIn(x.s,k)).length;
  const leafBA=BA.filter(x=>!isParent(x.p));
  const od=leafBA.reduce((a,x)=>a+(x.s.od||0),0),soon=leafBA.reduce((a,x)=>a+(x.s.soon||0),0),sp=leafBA.filter(x=>x.s.soon).length,lk=n('locked');
  const lateL=[],soonL=[];leafBA.forEach(x=>{(x.s.odL||[]).forEach(t=>lateL.push([x.p,t]));(x.s.soonL||[]).forEach(t=>soonL.push([x.p,t]))});
  const byEnd=(a,b)=>pd(a[1].end)-pd(b[1].end);lateL.sort(byEnd);soonL.sort(byEnd);
  const li=a=>a.length?a.slice(0,5).map(([p,t])=>`<li data-bnp="${p.id}" data-bnt="${t.id}" title="${qa(p.name)}"><b>${esc(p.key+'-'+t.num)}</b><em class="bn-tt">${esc(t.title)}</em><span>${dmy(pd(t.end))}</span></li>`).join('')+(a.length>5?`<li class="mut">+${a.length-5} lainnya</li>`:''):`<li class="mut">Tidak ada</li>`;
  const dist=Object.keys(bnB).map(k=>{const c=BA.filter(x=>x.s.st===k).length;return c?`<i style="flex:${c};background:${bnB[k][3]}" title="${bnB[k][0]}: ${c}"></i>`:''}).join('');
  const nLate=n('late');
  const rkL=[];leafBA.forEach(x=>{if(x.s.locked)return;rkOpen(x.p).forEach(r=>rkL.push([x.p,r]))});
  BA.filter(x=>isParent(x.p)&&!x.s.locked).forEach(x=>rkOpen(x.p).forEach(r=>rkL.push([x.p,r])));
  const rkRank={tinggi:0,sedang:1,rendah:2};rkL.sort((a,b)=>rkRank[a[1].i]-rkRank[b[1].i]||((a[1].due?pd(a[1].due):9e15)-(b[1].due?pd(b[1].due):9e15)));
  const rkHi=rkL.filter(([p,r])=>r.i==='tinggi').length,rkP=new Set(rkL.map(([p])=>p.id)).size;
  const rli=rkL.length?rkL.slice(0,5).map(([p,r])=>{const c=RK_I[r.i]||RK_I.sedang;return `<li data-bnr="${p.id}" title="${qa(p.name)}"><b>${esc(p.key)}</b><em class="bn-tt">${esc(r.t)}</em><span class="rkc" style="color:${c[1]};background:${c[2]}">${c[0]}</span></li>`}).join('')+(rkL.length>5?`<li class="mut">+${rkL.length-5} lainnya, buka tab Risiko &amp; isu di proyeknya</li>`:''):`<li class="mut">Tidak ada</li>`;
  const chips=sc==='arch'?'':bnF.filter(([k])=>k==='all'||k===hp.f||n(k)).map(([k,l])=>`<button class="bn-chip${hp.f===k?' on':''}" data-bnf="${k}" aria-pressed="${hp.f===k}">${l}<b>${n(k)}</b></button>`).join('');
  const sortO=[['prod','Production plan terdekat'],['recent','Terakhir dibuka'],['name','Nama A–Z'],['late','Paling banyak terlambat'],['due','Tenggat terdekat']].map(([v,l])=>`<option value="${v}"${hp.sort===v?' selected':''}>${l}</option>`).join('');
  const baIds=new Set(BA.map(x=>x.p.id));
  const openTasks=S.tasks.filter(t=>t.type!=='phase'&&baIds.has(t.pid)&&!(LK[t.pid]&&LK[t.pid].locked&&!LK[t.pid].ok));
  const dnTasks=openTasks.filter(t=>t.stat==='done').length;
  const avgProg=openTasks.length?Math.round(openTasks.reduce((a,t)=>a+(t.stat==='done'?100:(t.prog||0)),0)/openTasks.length):0;
  const scopeBtn=archList.length?`<div class="bn-scope" role="tablist" aria-label="Cakupan proyek"><button type="button" data-bnscope="active" class="${sc==='active'?'on':''}">Aktif <b>${actList.length}</b></button><button type="button" data-bnscope="arch" class="${sc==='arch'?'on':''}">Arsip <b>${archList.length}</b></button></div>`:'';
  $('#view').innerHTML=`<div class="bn"><div class="bn-print">Daftar proyek <small>dicetak ${dmy(today)}</small></div><div id="vrHomeBar" class="vr-hbar" hidden></div>
  ${sc==='active'?`<div class="kpis"><div class="kpi click${hp.f==='all'?' on':''}" data-bnf="all" data-kpi="1" role="button" tabindex="0" title="Tampilkan semua proyek"><small>Total proyek aktif</small><strong>${BA.length}</strong><span class="bn-sub">${n('run')} berjalan${lk?' · '+lk+' terkunci':''}${archList.length?' · '+archList.length+' diarsipkan':''}</span><div class="bn-dist" role="img" aria-label="Sebaran status proyek">${dist}</div></div>
  <div class="kpi click${hp.f==='ok'?' on':''}" data-bnf="ok" data-kpi="1" role="button" tabindex="0" title="Filter: sesuai jadwal"><small>Sesuai jadwal</small><strong>${BA.filter(x=>x.s.st==='ok').length}</strong></div>
  <div class="kpi click${nLate?' bad':''}${hp.f==='late'?' on':''}" data-bnf="late" data-kpi="1" role="button" tabindex="0" title="Filter: proyek terlambat"><small>Proyek terlambat</small><strong>${nLate}</strong>${od?`<span class="bn-sub">${od} aktivitas terlambat</span>`:''}</div>
  <div class="kpi click${hp.f==='soon'?' on':''}" data-bnf="soon" data-kpi="1" role="button" tabindex="0" title="Filter: ada aktivitas jatuh tempo 7 hari"><small>Jatuh tempo 7 hari</small><strong>${soon}</strong>${sp?`<span class="bn-sub">di ${sp} proyek</span>`:''}</div>
  <div class="kpi click${rkHi?' bad':''}${hp.f==='risk'?' on':''}" data-bnf="risk" data-kpi="1" role="button" tabindex="0" title="Filter: proyek dengan risiko terbuka"><small>Risiko &amp; isu terbuka</small><strong>${rkL.length}</strong>${rkL.length?`<span class="bn-sub">${rkHi?rkHi+' dampak tinggi · ':''}di ${rkP} proyek</span>`:''}</div>
  <div class="kpi" id="rcKpiAvg"><small>Rata-rata progres</small><strong>${avgProg}%</strong><span class="bn-sub">${dnTasks} dari ${openTasks.length} aktivitas selesai</span><div class="bn-dist" role="img" aria-label="Progres rata-rata ${avgProg} persen"><i style="flex:${Math.max(avgProg,.01)};background:#1D4ED8"></i><i style="flex:${Math.max(100-avgProg,.01)};background:#E4E7EC"></i></div></div></div>
  ${od||soon||lk||rkL.length?`<details class="bn-att"${innerWidth>760?' open':''}><summary>Perlu perhatian</summary><div class="grid2"><section><h3>Terlambat <small class="mut">(${od})</small></h3><ul>${li(lateL)}</ul></section><section><h3>Jatuh tempo 7 hari ke depan <small class="mut">(${soon})</small></h3><ul>${li(soonL)}</ul></section><section><h3>Risiko &amp; isu terbuka <small class="mut">(${rkL.length})</small></h3><ul>${rli}</ul></section></div>${lk?`<p class="mut" style="margin:8px 0 0">${ICO_LOCK} Ada ${lk} proyek terkunci, tenggatnya tidak ditampilkan di sini.</p>`:''}</details>`:''}`:''}
  <div class="bn-tool">${scopeBtn}<input id="bnq" type="search" placeholder="Filter proyek, Project ID, atau CR…" aria-label="Filter proyek" value="${esc(bnQ)}" autocomplete="off"><label class="bn-sort">Urutkan <select id="bnsort" aria-label="Urutkan proyek">${sortO}</select></label>${chips?`<div class="bn-chips" role="group" aria-label="Filter status proyek">${chips}</div>`:''}</div>
  <div id="bnres">${bnRes()}</div></div>`;
  if(typeof window.rcRenderVrHome==='function')window.rcRenderVrHome();
  if(!bnWas)$('#view').scrollTop=0;bnWas=true;
  if(had){const i=$('#bnq');if(i){i.focus();try{i.setSelectionRange(ss,ss)}catch(_){}}}
}
function bnOpen(id,tid){S.cur=id;RESET=1;S.view='dash';render();if(tid)openTask(tid)}
let PDQ='',PDF='all';
function parentDash(p){
  const had=document.activeElement&&document.activeElement.id==='pdQ',ss=had?document.activeElement.selectionStart:0;
  const st=parentStats(p),kids=st.children;
  const ids=[p.projectId&&'ID: '+p.projectId,p.crId&&'CR: '+p.crId,p.prio&&'Prioritas: '+p.prio,p.pic&&'PIC: '+p.pic,p.key&&'Key: '+p.key].filter(Boolean);
  const hasSpan=isFinite(st.s0)&&isFinite(st.e0);
  const per=hasSpan?dmy(st.s0)+' – '+dmy(st.e0):'–';
  const spanDays=hasSpan?Math.round((st.e0-st.s0)/DAY)+1:0;
  const prod=st.prodDate?dmy(st.prodDate):'–';
  const rOpen=[p].concat(kids.filter(x=>!x.s.locked).map(x=>x.p)).reduce((a,x)=>a+rkOpen(x).length,0);
  const extraNotes=[p.desc&&esc(p.desc),p.notes&&`<b>Catatan:</b> ${esc(p.notes)}`].filter(Boolean).join('<br>');
  const dgActs=!LOCKED()?`<div class='ov-head-acts'><button type='button' class='dg-btn' data-dg-quick='${p.id}' title='Salin ringkasan mingguan siap tempel ke WhatsApp/Email/Teams'><svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect width='14' height='14' x='8' y='8' rx='2'/><path d='M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'/></svg><span>Salin ringkasan</span></button><button type='button' class='dg-prev-btn' data-dg-prev='${p.id}' title='Pratinjau &amp; pilih format ringkasan'>Pratinjau</button></div>`:'';
  const strip=`<section class='ov-strip'><div class='ov-strip-h'><div class='ov-head-l'><h3>Parent Project Dashboard</h3><div class='ov-meta'>${ids.map(x=>`<span class='ov-tag'>${esc(x)}</span>`).join('')}${projectStatusBadge(p)}<span class='mut' style='font-size:11px'>Jadwal: ${bnBdg(st)}</span></div></div>${dgActs}</div><div class='ov-grid'><div class='ov-item'><small>Periode proyek (agregasi)</small><b>${per}</b></div><div class='ov-item'><small>Target akhir / Prod. Plan</small><b>${prod}</b></div><div class='ov-item'><small>Status keseluruhan</small><b>${projectStatusBadge(p)}</b></div><div class='ov-item'><small>Risiko &amp; isu gabungan</small><b>${rOpen} terbuka</b></div></div>${extraNotes?`<div class='ov-desc'>${extraNotes}</div>`:''}</section>`;
  if(!kids.length){
    $('#view').innerHTML=`<div class='dash'>${strip}<div class='empty'>Belum ada Child Project di dalam <b>${esc(p.name)}</b>.<br>Tambahkan Child Project agar progress, status, dan Consolidated Gantt terbentuk otomatis.<br><br><button class='btn' id='pdAddChild' type='button'>+ Tambah Child Project</button></div></div>`;
    return;
  }
  const stBar=[['open','Open',SC.open],['prog','On Progress',SC.prog],['pend','Pending',SC.pend],['done','Done',SC.done],['locked','Terkunci','#626F86']]
    .map(([k,l,c])=>{const v=st.byStatus[k]||0;return v?`<i style='flex:${v};background:${c}' title='${l}: ${v} Child'>${v}</i>`:''}).join('');
  const stLg=[['open','Open',SC.open],['prog','On Progress',SC.prog],['pend','Pending',SC.pend],['done','Done',SC.done],['locked','Terkunci','#626F86']]
    .map(([k,l,c])=>`<span><i style='background:${c}'></i>${l} (${st.byStatus[k]||0})</span>`).join('');
  const lateList=st.lateChildren.length
    ?st.lateChildren.map(x=>`<li data-pdopen='${x.p.id}'><b>${esc(x.p.key)}</b> ${esc(x.p.name)}${x.p.pic?' <em class="mut">('+esc(x.p.pic)+')</em>':''}<span class='bad' style='color:#AE2E24;font-weight:700'>${x.s.od} tugas terlambat</span></li>`).join('')
    :`<li class='mut'>Semua Child Project sesuai jadwal.</li>`;
  const q=PDQ.trim().toLowerCase();
  const filt=kids.filter(x=>{
    if(PDF==='late'&&x.s.st!=='late')return false;
    if(['open','prog','pend','done','locked'].includes(PDF)&&x.pst!==PDF)return false;
    if(q&&![x.p.name,x.p.key,x.p.pic,x.p.projectId,x.p.crId,x.p.desc].filter(Boolean).join(' ').toLowerCase().includes(q))return false;
    return true;
  });
  const wLabel=st.weightMode==='weighted'?'Progres berbobot':st.weightMode==='mixed'?'Bobot campuran':'Rata-rata sama rata';
  const rowsH=filt.map(x=>{
    const c=x.p,cs=x.s,locked=!!cs.locked;
    const cPer=!locked&&cs.n>0&&isFinite(cs.s0)&&isFinite(cs.e0)?dmy(cs.s0)+' – '+dmy(cs.e0):'–';
    const wPct=st.weightMode==='equal'?'Sama rata':(st.wSum>0?Math.round((x.effWeight||0)*100/st.wSum)+'%':'–')+(Number(c.weight)>0?' ('+c.weight+')':' (otomatis)');
    const progVal=locked?0:(cs.prog||0);
    const barCol=cs.st==='late'?'#C9372C':cs.st==='done'?'#22A06B':'var(--accent)';
    const schTag=locked?'':cs.st==='late'?`<div class='pd-late-tag'>Terlambat (${cs.od})</div>`:cs.st==='done'?`<div class='pd-ok-tag'>Selesai</div>`:'';
    return `<tr>
      <td><button type='button' class='pd-child-link' data-pdopen='${c.id}'><span class='pic' style='background:${c.color}'>${esc(c.key.slice(0,2))}</span><span>${esc(c.name)}</span></button><div class='pd-sub-row'><span>${esc(c.key)}</span>${c.projectId?`<span>· ${esc(c.projectId)}</span>`:''}<span>· ${locked?'Terkunci':(cs.done||0)+'/'+(cs.n||0)+' tugas'}</span></div></td>
      <td>${esc(c.pic||'–')}</td>
      <td class='pd-num'>${cPer}</td>
      <td class='pd-num'>${wPct}</td>
      <td>${locked?`<span class="mut">${ICO_LOCK} Terkunci</span>`:`<div class='pd-prog-cell'><div class='pbar'><i style='width:${progVal}%;background:${barCol}'></i></div><b>${progVal}%</b></div>`}</td>
      <td>${projectStatusBadge(c)}${schTag}</td>
      <td><div class='pd-acts'><button type='button' class='btn ghost' data-pdopen='${c.id}'>Buka</button><button type='button' class='btn ghost' data-pdgantt='${c.id}'${locked?' disabled':''}>Gantt</button><button type='button' class='btn ghost' data-pdprint='${c.id}'${locked?' disabled':''}>Cetak</button></div></td>
    </tr>`;
  }).join('');
  $('#view').innerHTML=`<div class='dash'>${strip}
  <div class='kpis'>
    <div class='kpi'><small>Overall Progress</small><strong>${st.prog}%</strong><div class='pbar'><i style='width:${st.prog}%;background:${st.st==='late'?'#C9372C':st.st==='done'?'var(--done)':'var(--accent)'}'></i></div><span class='bn-sub'>${wLabel} · ${st.done}/${st.n} aktivitas selesai</span></div>
    <div class='kpi'><small>Periode Proyek</small><strong style='font-size:18px;line-height:1.3'>${per}</strong><span class='bn-sub'>${spanDays?spanDays+' hari kalender':'Belum ada jadwal'}</span></div>
    <div class='kpi'><small>Total Child Project</small><strong>${st.childCount}</strong><span class='bn-sub'>${st.byStatus.done||0} selesai · ${st.byStatus.prog||0} berjalan</span></div>
    <div class='kpi${st.lateChildren.length?' bad':''}'><small>Child Terlambat</small><strong>${st.lateChildren.length}</strong><span class='bn-sub'>${st.od?st.od+' aktivitas lewat tenggat':'Semua sesuai tenggat'}</span></div>
  </div>
  <div id='rcRhythmSlot'></div>
  <div class='grid2'>
    <section><h3>Status Child Project</h3><div class='stack'>${stBar||'<i style="flex:1;background:#E5E8EE"></i>'}</div><div class='lg'>${stLg}</div></section>
    <section><h3>Child Project Terlambat</h3><ul>${lateList}</ul></section>
  </div>
  <section class='pd-card'>
    <div class='pd-card-h'><h3>Daftar Child Project (${kids.length})</h3>
      <div class='pd-tools'><input id='pdQ' type='search' placeholder='Cari Child, PIC…' value='${esc(PDQ)}' autocomplete='off'><select id='pdF' aria-label='Filter Child Project'><option value='all'${PDF==='all'?' selected':''}>Semua status (${kids.length})</option><option value='late'${PDF==='late'?' selected':''}>Terlambat (${st.lateChildren.length})</option><option value='open'${PDF==='open'?' selected':''}>Open (${st.byStatus.open||0})</option><option value='prog'${PDF==='prog'?' selected':''}>On Progress (${st.byStatus.prog||0})</option><option value='pend'${PDF==='pend'?' selected':''}>Pending (${st.byStatus.pend||0})</option><option value='done'${PDF==='done'?' selected':''}>Done (${st.byStatus.done||0})</option></select><button type='button' class='btn' id='pdAddChild'>+ Child project</button></div>
    </div>
    <div class='pd-tbl-wrap'>${filt.length?`<table class='pd-tbl'><thead><tr><th>Child Project</th><th>PIC</th><th>Periode</th><th>Bobot</th><th>Progress</th><th>Status</th><th style='text-align:right'>Aksi</th></tr></thead><tbody>${rowsH}</tbody></table>`:`<div class='empty' style='padding:24px'>Tidak ada Child Project yang cocok dengan filter ini.</div>`}</div>
  </section></div>`;
  {const slot=$('#rcRhythmSlot');if(slot&&st.n>0&&window.RencalaPatch&&typeof window.RencalaPatch.renderScheduleRhythmPanel==='function'){const kidsTasks=kids.filter(x=>!x.s.locked).flatMap(x=>S.tasks.filter(t=>t.pid===x.p.id&&t.type!=='phase'));slot.replaceWith(window.RencalaPatch.renderScheduleRhythmPanel(kidsTasks))}else if(slot)slot.remove()}
  if(had){const i=$('#pdQ');if(i){i.focus();try{i.setSelectionRange(ss,ss)}catch(_){}}}
}
function dash(){
  const p=proj();if(isParent(p))return parentDash(p);
  const st=pstats(p),allT=tasks().sort(byOrd),T=allT.filter(t=>t.type!=='phase'),n=T.length,cnt=k=>T.filter(t=>t.stat===k).length;
  const od=T.filter(t=>t.stat!=='done'&&pd(t.end)<today),soon=T.filter(t=>t.stat!=='done'&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY),pp=projProg();
  const li=a=>a.length?a.slice(0,6).map(t=>`<li data-id='${t.id}'><b>${esc(keyOf(t))}</b> ${esc(t.title)}<span>${dmy(pd(t.end))}</span></li>`).join(''):`<li class='mut'>Tidak ada</li>`;
  const phases=allT.filter(t=>t.type==='phase');
  const phaseCard=phases.length
    ?`<section><h3>Progres per fase <small class='mut'>(selesai/total)</small></h3>${phases.map(ph=>{const k=T.filter(x=>x.parent===ph.id),d=k.filter(x=>x.stat==='done').length,pct=k.length?eff(ph).p:0;return `<div class='wl'><span title='${esc(ph.title)}'>${esc(ph.title)}</span><div><i style='width:100%'><b style='width:${pct}%'></b></i></div><em>${d}/${k.length}</em></div>`}).join('')}</section>`
    :`<section><h3>Milestone</h3><ul>${li(T.filter(t=>t.type==='milestone'))}</ul></section>`;
  const ids=[p.projectId&&'ID: '+p.projectId,p.crId&&'CR: '+p.crId,p.prio&&'Prioritas: '+p.prio,p.pic&&'PIC: '+p.pic,p.key&&'Key: '+p.key].filter(Boolean);
  const parRef=parentOf(p);
  const per=n&&isFinite(st.s0)&&isFinite(st.e0)?dmy(st.s0)+' – '+dmy(st.e0):'–';
  const prod=n&&st.prodDate?dmy(st.prodDate):'–';
  const rOpen=rkOpen(p).length;
  const extraNotes=[p.desc&&esc(p.desc),p.notes&&`<b>Catatan:</b> ${esc(p.notes)}`].filter(Boolean).join('<br>');
  const dgActs=!LOCKED()?`<button type='button' class='dg-btn' data-dg-quick='${p.id}' title='Salin ringkasan mingguan siap tempel ke WhatsApp/Email/Teams'><svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect width='14' height='14' x='8' y='8' rx='2'/><path d='M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'/></svg><span>Salin ringkasan</span></button><button type='button' class='dg-prev-btn' data-dg-prev='${p.id}' title='Pratinjau &amp; pilih format ringkasan'>Pratinjau</button>`:'';
  const ovActs=dgActs?`<div class='ov-head-acts'>${dgActs}</div>`:'';
  const strip=`<section class='ov-strip'><div class='ov-strip-h'><div class='ov-head-l'><h3>${parRef?'Ringkasan Child Project':'Ringkasan proyek'}</h3><div class='ov-meta'>${parRef?`<span class='ov-tag ov-induk'>Induk: ${esc(parRef.name)}</span>`:''}${ids.map(x=>`<span class='ov-tag'>${esc(x)}</span>`).join('')}${projectStatusBadge(p)}<span class='mut' style='font-size:11px'>Jadwal: ${bnBdg(st)}</span></div></div>${ovActs}</div><div class='ov-grid'><div class='ov-item'><small>Periode proyek</small><b>${per}</b></div><div class='ov-item'><small>Production plan</small><b>${prod}</b></div><div class='ov-item'><small>PIC proyek</small><b>${esc(p.pic||'–')}</b></div><div class='ov-item'><small>Risiko &amp; isu terbuka</small><b>${rOpen} terbuka</b></div></div>${extraNotes?`<div class='ov-desc'>${extraNotes}</div>`:''}</section>`;
  if(!n){$('#view').innerHTML=`<div class='dash'>${strip}<div class='empty'>Belum ada aktivitas. Buka tab <b>Timeline</b> lalu tambahkan aktivitas pertama dari baris paling bawah.</div></div>`;return}
  const blCard=(()=>{
    const BB=(p.bls||[]).find(x=>x.id===p.bsel);
    if(!BB||!BB.m)return '';
    const diffs=[],baseEnds=[],curEnds=[];
    let nLate=0,nOk=0,nAhead=0;
    T.forEach(t=>{
      const m=BB.m[t.id];if(!m||!m[1])return;
      const be=pd(m[1]),ce=eff(t).e;
      if(!isFinite(be)||!isFinite(ce))return;
      baseEnds.push(be);curEnds.push(ce);
      const d=Math.round((ce-be)/DAY);
      if(d>0)nLate++;else if(d<0)nAhead++;else nOk++;
      if(d>0)diffs.push({t,be,ce,d});
    });
    if(!baseEnds.length)return '';
    diffs.sort((a,b)=>b.d-a.d||a.ce-b.ce);
    const endDelta=Math.round((Math.max(...curEnds)-Math.max(...baseEnds))/DAY);
    const endCls=endDelta>0?'late':endDelta<0?'ahead':'ok';
    const endTxt=endDelta>0?`Target akhir +${endDelta} hr`:endDelta<0?`Target akhir ${endDelta} hr`:'Target akhir tetap';
    const rows=diffs.length
      ?`<ul class='bl-list'>${diffs.slice(0,5).map(x=>`<li data-id='${x.t.id}'><span class='bl-nm'><b>${esc(keyOf(x.t))}</b>${esc(x.t.title)}</span><span class='bl-dt'><span>${dmy(x.be)} → ${dmy(x.ce)}</span><span class='bl-pill late'>+${x.d} hr</span></span></li>`).join('')}</ul>`
      :`<p class='bl-ok-msg'>Semua aktivitas sesuai atau lebih cepat dari baseline ini.</p>`;
    return `<section class='bl-card'><div class='bl-card-h'><div class='bl-card-t'><h3>Perbandingan Baseline</h3><small>${esc(BB.name)} · ${stamp(BB.t)}</small></div><span class='bl-pill ${endCls}'>${endTxt}</span></div><div class='bl-stats'><span><b class='${nLate?'is-late':''}'>${nLate}</b> molor</span><span><b>${nOk}</b> sesuai jadwal</span><span><b class='${nAhead?'is-ahead':''}'>${nAhead}</b> lebih cepat</span></div>${rows}</section>`;
  })();
  $('#view').innerHTML=`<div class='dash'>${strip}<div class='kpis'><div class='kpi'><small>Persentase selesai</small><strong>${pp}%</strong><div class='pbar'><i style='width:${pp}%;background:${st.st==='late'?'#C9372C':st.st==='done'?'var(--done)':'var(--accent)'}'></i></div></div><div class='kpi'><small>Total aktivitas</small><strong>${n}</strong></div><div class='kpi${od.length?' bad':''}'><small>Terlambat</small><strong>${od.length}</strong></div><div class='kpi'><small>Jatuh tempo 7 hari</small><strong>${soon.length}</strong></div></div>${blCard}<div id='rcRhythmSlot'></div>
  <div class='grid2'><section><h3>Sebaran status</h3><div class='stack'>${Object.keys(ST).map(k=>cnt(k)?`<i style='flex:${cnt(k)};background:${SC[k]}'>${cnt(k)}</i>`:'').join('')}</div><div class='lg'>${Object.keys(ST).map(k=>`<span><i style='background:${SC[k]}'></i>${ST[k]}</span>`).join('')}</div></section>
  ${phaseCard}
  <section><h3>Terlambat</h3><ul>${li(od)}</ul></section><section><h3>Jatuh tempo 7 hari ke depan</h3><ul>${li(soon)}</ul></section></div></div>`;
  {const slot=$('#rcRhythmSlot');if(slot&&window.RencalaPatch&&typeof window.RencalaPatch.renderScheduleRhythmPanel==='function')slot.replaceWith(window.RencalaPatch.renderScheduleRhythmPanel(T));else if(slot)slot.remove()}
}
const pst=t=>{const k=S.tasks.filter(x=>x.pid===t.pid&&x.parent===t.id);if(!k.length)return'open';return k.every(x=>x.stat==='done')?'done':k.some(x=>x.stat==='prog'||x.stat==='done')?'prog':k.some(x=>x.stat==='pend')?'pend':'open'};
const stc=t=>{const ph=t.type==='phase',k=ph?pst(t):t.stat;return `<span class='c-sx'>${ph?`<b class='sx' data-st='${k}'>${ST[k]}</b>`:`<select class='sx' data-sf='${t.id}' data-st='${k}'>${Object.keys(ST).map(o=>`<option value='${o}'${o===k?' selected':''}>${ST[o]}</option>`).join('')}</select>`}</span>`};
const projProg=()=>{const lv=tasks().filter(t=>t.type!=='phase'),L=t=>(pd(t.end)-pd(t.start))/DAY+1,w=lv.reduce((s,t)=>s+L(t),0)||1;return Math.round(lv.reduce((s,t)=>s+pg(t)*L(t),0)/w)};
function critSet(all){const T=all.filter(t=>t.type!=='phase'),by={},C=new Set();T.forEach(t=>by[t.num]=t);if(!T.length)return C;
  const fin=Math.max(...T.map(t=>pd(t.end))),walk=t=>{if(C.has(t.id))return;C.add(t.id);preds(t).forEach(([n,l,y])=>{const p=by[n];if(p&&p!==t&&nextWork(pcon(t,p,l,y))===pd(t.start))walk(p)})};
  T.filter(t=>pd(t.end)===fin).forEach(walk);return C}
function tlScale(minD,maxD,Z,fitW,fitAll){
  const dt=t=>new Date(t),q=s=>esc(s).replace(/'/g,'&#39;');
  const d0=Math.min(today,isFinite(minD)?minD:today),d1=Math.max(today,isFinite(maxD)?maxD:today+14*DAY);
  let a,b;
  if(fitAll){
    a=d0-2*DAY;b=d1+2*DAY;
    if(b-a<7*DAY)b=a+7*DAY;
  }else if(Z==='quarter'){
    const sy=dt(d0).getUTCFullYear(),sm=dt(d0).getUTCMonth();
    const ey=dt(d1).getUTCFullYear(),em=dt(d1).getUTCMonth();
    a=Date.UTC(sy,Math.floor(sm/3)*3,1);
    const eQEnd=Date.UTC(ey,Math.floor(em/3)*3+3,0);
    b=Math.max(eQEnd,a+364*DAY);
    const by=dt(b).getUTCFullYear(),bm=dt(b).getUTCMonth();
    b=Date.UTC(by,Math.floor(bm/3)*3+3,0);
  }else if(Z==='day'){
    a=d0-3*DAY;b=d1+5*DAY;
    a-=((dt(a).getUTCDay()+6)%7)*DAY;
    if(b-a<20*DAY)b=a+20*DAY;
    b+=((7-(Math.round((b-a)/DAY)+1)%7)%7)*DAY;
  }else{
    a=d0-3*DAY;b=d1+7*DAY;
    a-=((dt(a).getUTCDay()+6)%7)*DAY;
    if(b-a<91*DAY)b=a+91*DAY;
    b+=((7-(Math.round((b-a)/DAY)+1)%7)%7)*DAY;
  }
  const n=Math.max(1,Math.round((b-a)/DAY)+1);
  let dw;
  if(fitAll)dw=Math.max(0.55,Math.min(96,fitW/n));
  else if(Z==='day')dw=30;
  else if(Z==='week')dw=Math.min(24,Math.max(7,fitW/n));
  else if(Z==='month')dw=Math.min(10,Math.max(2.5,fitW/n));
  else dw=Math.min(4.8,Math.max(0.85,fitW/n));
  const hdr=fitAll?(dw>=20?'day':dw>=6.5?'week':dw>=2.2?'month':'quarter'):Z;
  const W=fitAll?Math.max(240,Math.floor(fitW)):n*dw;
  const dwEff=W/n;
  const cells=(kf,lf,cf)=>{let h='',x=0;for(let i=0;i<n;){const k=kf(i);let c=1;while(i+c<n&&kf(i+c)===k)c++;const nx=i+c===n?W:x+c*dwEff;h+=`<div class='${cf(i,c)}' style='width:${(nx-x).toFixed(2)}px'>${lf(a+i*DAY,nx-x)}</div>`;x=nx;i+=c}return h};
  const ykey=i=>dt(a+i*DAY).getUTCFullYear();
  const mkey=i=>dt(a+i*DAY).getUTCFullYear()*12+dt(a+i*DAY).getUTCMonth();
  const wkey=i=>mkey(Math.floor(i/7)*7);
  const qkey=i=>dt(a+i*DAY).getUTCFullYear()*4+Math.floor(dt(a+i*DAY).getUTCMonth()/3);
  const tY=dt(today).getUTCFullYear(),tM=dt(today).getUTCMonth(),tQ=tY*4+Math.floor(tM/3),tMK=tY*12+tM;
  const qLbl=['Jan–Mar','Apr–Jun','Jul–Sep','Okt–Des'];
  const topH=hdr==='quarter'?cells(ykey,t=>dt(t).getUTCFullYear(),()=>'mcell')
    :hdr==='month'?cells(ykey,t=>dt(t).getUTCFullYear(),()=>'mcell')
    :hdr==='week'?cells(wkey,t=>lbl(t,{month:'short',year:'numeric'}),()=>'mcell')
    :cells(mkey,t=>lbl(t,{month:'long',year:'numeric'}),()=>'mcell');
  const botH=hdr==='quarter'?cells(qkey,(t,w)=>{const d=dt(t),qi=Math.floor(d.getUTCMonth()/3);return `<span title='Q${qi+1} ${d.getUTCFullYear()} · ${qLbl[qi]}'>Q${qi+1}${w>=86?' '+qLbl[qi]:''}</span>`},i=>'dcell qc'+(qkey(i)===tQ?' curq':''))
    :hdr==='month'?cells(mkey,(t,w)=>w>=28?lbl(t,{month:'short'}):lbl(t,{month:'short'}).slice(0,1),i=>'dcell wk mc'+(mkey(i)===tMK?' curm':''))
    :hdr==='week'?cells(i=>Math.floor(i/7),t=>Math.floor((dt(t).getUTCDate()-1)/7)+1,()=>'dcell wk wc')
    :cells(i=>i,t=>HM[fd(t)]?`<span title='${q(HM[fd(t)].name)}'>${dt(t).getUTCDate()}</span>`:dt(t).getUTCDate(),i=>{const t=a+i*DAY;return 'dcell'+(t===today?' today':HM[fd(t)]?' hol':!S.par.work.includes(dt(t).getUTCDay())?' we':'')});
  let off='',run=null;
  if(hdr==='day'){
    for(let i=0;i<=n;i++){const t=a+i*DAY,h=i<n&&HM[fd(t)],w=i<n&&!S.par.work.includes(dt(t).getUTCDay()),k=h?'h':w?'w':'';
      if(run&&run.k!==k){off+=`<i class='off ${run.k}' style='left:${run.i*dw}px;width:${(i-run.i)*dw}px'></i>`;run=null}
      if(k&&!run)run={i,k}}
  }else if(hdr==='quarter'){
    let prev=qkey(0);for(let i=1;i<n;i++){const cur=qkey(i);if(cur!==prev){off+=`<i class='off ql' style='left:${i*dw}px'></i>`;prev=cur}}
  }else if(hdr==='month'){
    let prev=mkey(0);for(let i=1;i<n;i++){const cur=mkey(i);if(cur!==prev){off+=`<i class='off ml' style='left:${i*dw}px'></i>`;prev=cur}}
  }
  const bgStyle=(hdr==='month'||hdr==='quarter')?'background-image:none':'background-size:'+(hdr==='day'?dwEff:7*dwEff)+'px 100%';
  return{a,b,n,dw:dwEff,W,hdr,topH,botH,off,bgStyle,dt,q};
}
function tlFitW(LW){
  const v=$('#view');
  if(!v)return 640;
  const cs=getComputedStyle(v);
  const pl=parseFloat(cs.paddingLeft)||0,pr=parseFloat(cs.paddingRight)||0;
  const sb=(typeof window.__tlFitSB==='number'&&window.__tlFitSB>0)?window.__tlFitSB:0;
  return Math.max(220,Math.floor(v.clientWidth-pl-pr-LW-2-sb));
}
function tlLabelSide(txt,barLeft,barRight,W){
  const est=Math.min(240,Math.max(46,String(txt||'').length*7.1+10));
  const rightRoom=W-barRight-8;
  const leftRoom=barLeft-10;
  return (rightRoom>=est||rightRoom>=leftRoom)?'right':'left';
}
function tlBarLabel(txt,barLeft,barRight,W,attr,styleExtra){
  const safe=esc(txt);
  const side=tlLabelSide(txt,barLeft,barRight,W);
  const ex=styleExtra?';'+styleExtra:'';
  if(side==='right'){
    const mw=Math.max(36,Math.floor(W-barRight-10));
    return `<span class='ml'${attr?' '+attr:''} style='left:${Math.round(barRight+6)}px;max-width:${mw}px${ex}'>${safe}</span>`;
  }
  const mw=Math.max(36,Math.floor(barLeft-14));
  return `<span class='ml ml-l'${attr?' '+attr:''} style='right:${Math.round(W-barLeft+6)}px;max-width:${mw}px${ex}'>${safe}</span>`;
}
function fitTlHeight(){
  const box=$('#tl'),v=$('#view');
  if(!box||!v)return;
  const vRect=v.getBoundingClientRect(),bRect=box.getBoundingClientRect();
  const pb=parseFloat(getComputedStyle(v).paddingBottom)||12;
  const h=Math.max(220,Math.floor(vRect.bottom-bRect.top-pb));
  box.style.maxHeight=h+'px';
}
const tlZoomBar=(Z,fitAll)=>{
  const opts=[['day','Hari'],['week','Pekan'],['month','Bulan'],['quarter','Kuartal']];
  const fitIco=`<svg width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M15 3h6v6'/><path d='M9 21H3v-6'/><path d='M21 3l-7 7'/><path d='M3 21l7-7'/></svg>`;
  return `<div class='seg tl-zoom' role='group' aria-label='Skala waktu timeline'>${opts.map(([k,l])=>`<button type='button' data-z='${k}' class='${!fitAll&&k===Z?'on':''}' aria-pressed='${!fitAll&&k===Z?'true':'false'}'>${l}</button>`).join('')}</div><div class='tb-nav'><button type='button' class='btn ghost' id='goToday' title='Geser ke garis hari ini'>Ke hari ini</button><button type='button' class='btn ghost${fitAll?' on':''}' id='fitAll' title='Tampilkan seluruh rentang proyek dalam satu layar' aria-pressed='${fitAll?'true':'false'}'>${fitIco}<span>Fit semua</span></button></div>`;
};
function parentTimeline(p){
  S.collapsed=S.collapsed||{};
  const ob=$('#tl'),sk=ob&&!RESET?[ob.scrollLeft,ob.scrollTop]:null,Z=S.zoom||'day',FIT=!!S.fitAll,RH=ROWH(),LW=curLW();
  const st=parentStats(p),kids=st.children;
  if(!kids.length){
    $('#view').innerHTML=`<div class='empty'>Belum ada Child Project di <b>${esc(p.name)}</b>.<br>Tambahkan Child Project terlebih dahulu untuk melihat Consolidated Gantt Chart.<br><br><button class='btn' id='pdAddChild' type='button'>+ Tambah Child Project</button></div>`;
    return;
  }
  const cRows=[],childRows=[],ef={};let minD=Infinity,maxD=-Infinity;
  const byKidTask={};
  const parKey='__pg_'+p.id,parExp=!S.collapsed[parKey],hasParDates=st.n>0&&isFinite(st.s0)&&isFinite(st.e0);
  if(hasParDates){minD=Math.min(minD,st.s0);maxD=Math.max(maxD,st.e0)}
  kids.forEach(x=>{
    const c=x.p,cs=x.s,locked=!!cs.locked,cgKey='__cg_'+c.id;
    const allC=locked?[]:S.tasks.filter(t=>t.pid===c.id).sort(byOrd);
    allC.forEach(t=>{ef[t.id]=eff(t)});
    const visC=t=>(!Q||tr(t.title).toLowerCase().includes(Q)||c.name.toLowerCase().includes(Q)||(t.who||'').toLowerCase().includes(Q))&&(!FS||(FS==='__late'?(window.rcLate?window.rcLate(t)>0:(t.stat!=='done'&&pd(t.end)<today)):t.stat===FS));
    const topC=allC.filter(t=>!t.parent||!allC.some(ph=>ph.id===t.parent)).filter(t=>t.type==='phase'?(!Q&&!FS)||allC.some(k=>k.parent===t.id&&visC(k)):visC(t));
    if((Q||FS)&&!topC.length&&!c.name.toLowerCase().includes(Q))return;
    const hasDates=!locked&&cs.n>0&&isFinite(cs.s0)&&isFinite(cs.e0);
    if(hasDates){minD=Math.min(minD,cs.s0);maxD=Math.max(maxD,cs.e0)}
    const isExp=!S.collapsed[cgKey];
    childRows.push({kind:'child',c,cs,pst:x.pst,cgKey,isExp,hasDates,allC});
    if(isExp&&!locked){
      topC.forEach(t=>{
        childRows.push({kind:'task',c,t,l:2});
        byKidTask[c.key+'-'+t.num]=t;
        if(t.type==='phase'&&!S.collapsed[t.id]){
          allC.filter(k=>k.parent===t.id&&visC(k)).forEach(k=>{childRows.push({kind:'task',c,t:k,l:3});byKidTask[c.key+'-'+k.num]=k});
        }
      });
    }
  });
  if((!Q&&!FS)||childRows.length>0||p.name.toLowerCase().includes(Q)){
    cRows.push({kind:'parent',p,st,parKey,isExp:parExp,hasDates:hasParDates,childCount:kids.length});
    if(parExp)cRows.push(...childRows);
  }
  const fitW=tlFitW(LW);
  const {a,dw,W,hdr,topH,botH,off,bgStyle,q}=tlScale(minD,maxD,Z,fitW,FIT);
  const dd=t=>lbl(t,{day:'numeric',month:'short'}),pos={};
  const body=cRows.map((row,i)=>{
    if(row.kind==='parent'){
      const parSt=row.st,late=parSt.lateChildren.length>0,pKey=projectStatus(p),stCol=SC[pKey]||'#0C66E4',stTxt=ST[pKey]||'Open';
      let bar='';
      if(row.hasDates){
        const x=(parSt.s0-a)/DAY*dw,w=Math.max((parSt.e0-parSt.s0)/DAY*dw+dw,10);
        const tip=q(p.name)+' (Parent · '+dd(parSt.s0)+' – '+dd(parSt.e0)+', '+parSt.prog+'%)';
        bar=`<div class='sum pg-sum${late?' late':''}' title='${tip}' style='left:${x}px;width:${w}px;background:${late?'#C9372C':'#0B2A5B'}'><i style='width:${parSt.prog}%'></i></div>`+tlBarLabel(`${p.name} (${parSt.prog}%)${late?' · Terlambat':''}`,x,x+w,W,'',`font-weight:700;color:${late?'#AE2E24':'#0B2A5B'}`);
      }
      return `<div class='tl-row pg'><div class='tl-left'><span class='idc'><i style='background:#0C66E422;color:#0C66E4;font-weight:700;border-radius:4px;padding:1px 5px;font-style:normal'>${esc(p.key||'PRJ')}</i></span><span class='nm'><button type='button' class='tg' data-ptog='${p.id}' data-x='${row.isExp?'1':'0'}' aria-expanded='${row.isExp?'true':'false'}' aria-label='Buka atau tutup Parent Project'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button><span class='pg-title' title='${q(p.name)}'>${esc(p.name)}</span><span class='pg-badge'>Parent</span></span><span class='c-dur cg-pic' title='PIC: ${q(p.pic||'–')}'>${esc(p.pic||'–')}</span><span class='c-st'>${row.hasDates?dmy(parSt.s0):'–'}</span><span class='c-en${late?' rc-late':''}'>${row.hasDates?dmy(parSt.e0):'–'}</span><span class='c-pc'>${parSt.prog}%</span><span class='c-pr'>${row.childCount} Child</span><span class='c-sx'><b class='sx' data-st='${pKey}'>${stTxt}</b></span></div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}</div></div>`;
    }
    if(row.kind==='child'){
      const c=row.c,cs=row.cs,locked=!!cs.locked,late=cs.st==='late',cRkOp=locked?[]:rkOpen(c);
      let bar='';
      if(row.hasDates){
        const x=(cs.s0-a)/DAY*dw,w=Math.max((cs.e0-cs.s0)/DAY*dw+dw,8);
        const tip=q(c.name)+' ('+dd(cs.s0)+' – '+dd(cs.e0)+', '+cs.prog+'%)';
        bar=`<button type='button' class='sum cg-sum${late?' late':''}' data-open-child='${c.id}' title='${tip}' style='left:${x}px;width:${w}px;background:${late?'#C9372C':c.color}'><i style='width:${cs.prog}%'></i></button>`+tlBarLabel(`${c.name} (${cs.prog}%)${late?' · Terlambat':''}`,x,x+w,W,'',`font-weight:600;color:${late?'#AE2E24':'var(--text)'}`);
      }
      const stKey=row.pst,stTxt=ST[stKey]||'Terkunci';
      const cRkTag=cRkOp.length&&typeof rkChipHTML==='function'?rkChipHTML(cRkOp,'',c.id,'tab'):'';
      return `<div class='tl-row cg ind'><div class='tl-left'><span class='idc'><i style='background:${c.color}22;color:${c.color};font-weight:700;border-radius:4px;padding:1px 5px;font-style:normal'>${esc(c.key)}</i></span><span class='nm'><button type='button' class='tg' data-ctog='${c.id}' data-x='${row.isExp?'1':'0'}' aria-expanded='${row.isExp?'true':'false'}' aria-label='Buka atau tutup Child Project'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button><button type='button' class='cg-link' data-open-child='${c.id}' title='Buka Child Project: ${q(c.name)}'>${esc(c.name)}${locked?' '+ICO_LOCK:''}</button>${cRkTag}</span><span class='c-dur cg-pic' title='PIC: ${q(c.pic||'–')}'>${esc(c.pic||'–')}</span><span class='c-st'>${row.hasDates?dmy(cs.s0):'–'}</span><span class='c-en${late?' rc-late':''}'>${row.hasDates?dmy(cs.e0):'–'}</span><span class='c-pc'>${locked?'–':cs.prog+'%'}</span><span class='c-pr'>${locked?ICO_LOCK:cs.done+'/'+cs.n}</span><span class='c-sx'><b class='sx' data-st='${stKey}'>${stTxt}</b></span></div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}</div></div>`;
    }
    const c=row.c,t=row.t,f=ef[t.id],ph=t.type==='phase',ms=t.type==='milestone';
    const x=(f.s-a)/DAY*dw,w=Math.max((f.e-f.s)/DAY*dw+dw,6),clr=ph?'#172B4D':SC[t.stat],cx=x+dw/2;
    pos[t.id]={xs:ms?cx-10:x,xe:ms?cx+10:x+w,y:i*RH+RH/2};
    const late=!ph&&t.stat!=='done'&&f.e<today;
    const tRk=(!ph&&typeof rkByTask==='function')?(rkByTask(c)[t.id]||[]):[];
    const tRkTag=tRk.length&&typeof rkChipHTML==='function'?rkChipHTML(tRk,t.id,c.id):'';
    const tip=q(c.key+'-'+t.num+' '+t.title)+' ('+dd(f.s)+(ms?'':' – '+dd(f.e))+', '+f.p+'%)'+(tRk.length?' · '+tRk.length+' risiko/isu terbuka':'');
    let bar;
    if(ms)bar=`<button type='button' class='ms' data-cg-task='${t.id}' data-cg-pid='${c.id}' title='${tip}' style='left:${cx-7}px;background:${clr}'></button>`+tlBarLabel(t.title,cx-10,cx+10,W);
    else if(ph)bar=`<button type='button' class='sum' data-cg-task='${t.id}' data-cg-pid='${c.id}' title='${tip}' style='left:${x}px;width:${w}px'><i style='width:${f.p}%'></i></button>`+tlBarLabel(t.title,x,x+w,W);
    else bar=`<button type='button' class='bar${late?' late':''}' data-cg-task='${t.id}' data-cg-pid='${c.id}' title='${tip}' style='left:${x}px;width:${w}px;background:${clr}'><i class='fill' style='width:${f.p}%'></i>${w>=120?'<b>'+esc(t.title)+'</b>':''}</button>`+(w<120?tlBarLabel(t.title,x,x+w,W):'');
    const stKey=ph?pst(t):t.stat;
    return `<div class='tl-row${ph?' ph':''} ${row.l===3?'ind3':'ind2'}'><div class='tl-left' data-cg-task='${t.id}' data-cg-pid='${c.id}' style='cursor:pointer' title='Klik untuk membuka aktivitas di Child Project ${q(c.name)}'><span class='idc'><i>${esc(c.key+'-'+t.num)}</i></span><span class='nm'>${ph?`<button type='button' class='tg' data-tog='${t.id}' data-x='${S.collapsed[t.id]?'0':'1'}' aria-expanded='${S.collapsed[t.id]?'false':'true'}' aria-label='Buka atau tutup fase'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button>`:ms?'◆ ':''}<span style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>${esc(tr(t.title))}</span>${tRkTag}</span><span class='c-dur cg-pic' title='${q(t.who||'–')}'>${esc(t.who||(ms?'0 hr':workdays(f.s,f.e)+' hr'))}</span><span class='c-st'>${dmy(f.s)}</span><span class='c-en${late?' rc-late':''}'>${dmy(f.e)}</span><span class='c-pc'>${f.p}%</span><span class='c-pr'>${esc(ph?'':t.pred||'')}</span><span class='c-sx'><b class='sx' data-st='${stKey}'>${ST[stKey]}</b></span></div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}</div></div>`;
  }).join('');
  let arr='';
  cRows.forEach(row=>{
    if(row.kind!=='task'||!row.t.pred)return;
    const t=row.t,c=row.c;
    String(t.pred||'').split(',').map(s=>s.trim()).filter(Boolean).forEach(raw=>{
      let target=null,ty='FS';
      const xm=/^([A-Z0-9]+-\d+)\s*(FS|SS|FF|SF)?/i.exec(raw);
      if(xm){target=byKidTask[xm[1].toUpperCase()];ty=(xm[2]||'FS').toUpperCase()}
      else{
        const nm=/^(\d+)\s*(FS|SS|FF|SF)?/i.exec(raw);
        if(nm){target=byKidTask[c.key+'-'+nm[1]];ty=(nm[2]||'FS').toUpperCase()}
      }
      const A=target&&target!==t&&pos[target.id],B=pos[t.id];if(!A||!B)return;
      const x1=ty==='SS'||ty==='SF'?A.xs:A.xe,y1=A.y,x2=ty==='FF'||ty==='SF'?B.xe:B.xs,y2=B.y,ym=y2>y1?y2-RH/2:y2+RH/2;
      const d=ty==='SS'?`M${x1} ${y1}H${Math.min(x1,x2)-6}V${y2}H${x2-1}`:ty==='FF'?`M${x1} ${y1}H${Math.max(x1,x2)+6}V${y2}H${x2+1}`:ty==='SF'?`M${x1} ${y1}H${x1-6}V${y2}H${x2+1}`:x2>=x1+12?`M${x1} ${y1}H${x1+6}V${y2}H${x2-1}`:`M${x1} ${y1}H${x1+6}V${ym}H${x2-8}V${y2}H${x2-1}`;
      arr+=`<path d='${d}' marker-end='url(#ah)'/>`;
    });
  });
  TX=(today-a)/DAY*dw+dw/2;
  const anyKidOpen=parExp&&kids.some(x=>!S.collapsed['__cg_'+x.p.id]);
  const MT=['split','chart','list'].includes(S.mobTl)?S.mobTl:'split';
  $('#view').innerHTML=`<div class='tb'>${tlZoomBar(Z,FIT)}<div class='seg mob-tl-seg' role='group' aria-label='Mode tampilan timeline'>${[['split','Split'],['chart','Grafik'],['list','Daftar']].map(([m,lbl])=>`<button type='button' data-mobtl='${m}' class='${MT===m?'on':''}'>${lbl}</button>`).join('')}</div><button class='btn ghost' id='lwBtn' title='Ciutkan atau lebarkan tabel di kiri.'>${LW>260?'⇤ Ciutkan tabel':'⇥ Lebarkan tabel'}</button><button class='btn ghost' id='colAllChildren'>${anyKidOpen?'Tutup semua Child':'Buka semua Child'}</button><span class='hint'>Overall Progress: <b>${st.prog}%</b> · Klik nama Child Project untuk membuka detail</span><span class='legend'><span>◆ Milestone</span><span><i style='background:#0B2A5B'></i>Parent</span><span><i style='background:#172B4D'></i>Child / Fase</span><span><i style='background:#C9372C'></i>Terlambat</span><span>→ Predecessor</span></span></div>
  <div class='tl tl-parent mob-${MT}${FIT?' fit-all':''}' id='tl'><div class='tl-in ${lvl(LW)}${hdr==='day'?'':' zc'}${FIT?' fit-all':''}' data-dw='${dw}' style='width:${FIT?LW+W+'px':'calc(var(--lw) + '+W+'px)'};--lw:${LW}px'><div class='tl-head'><div class='tl-corner tl-left hd'><span>ID</span><span>Parent / Child / Aktivitas</span><span class='c-dur'>PIC / Dur</span><span class='c-st'>Mulai</span><span class='c-en'>Selesai</span><span class='c-pc'>%</span><span class='c-pr'>Info</span><span class='c-sx'>Status</span></div><div class='tl-days' style='width:${W}px'><div class='mrow'>${topH}</div><div class='drow'>${botH}</div></div></div><div class='rows'><div class='offs' style='left:var(--lw);width:${W}px'>${off}</div>${body||`<div class='empty' style='padding:24px'>Tidak ada aktivitas yang cocok dengan filter pencarian.</div>`}<svg class='dep' width='${W}' height='${Math.max(1,cRows.length)*RH}'><defs><marker id='ah' markerWidth='6' markerHeight='6' refX='5' refY='3' orient='auto'><path d='M0 0L6 3L0 6z' style='fill:#626F86;stroke:none'/></marker></defs>${arr}</svg><div class='todayline' style='left:calc(var(--lw) + ${Math.min(W-2,Math.max(0,TX-1))}px)'></div></div></div></div>`;
  const box=$('#tl');fitTlHeight();requestAnimationFrame(fitTlHeight);
  if(FIT&&!window.__tlFitRetry){
    const sb=Math.max(0,box.offsetWidth-box.clientWidth-2);
    if(sb!==(window.__tlFitSB||0)){window.__tlFitSB=sb;window.__tlFitRetry=1;try{return parentTimeline(p)}finally{window.__tlFitRetry=0}}
  }
  if(sk&&!FIT){box.scrollLeft=sk[0];box.scrollTop=sk[1]}else if(FIT){box.scrollLeft=0;if(sk)box.scrollTop=sk[1]}else box.scrollLeft=Math.max(0,TX-Math.max(60,box.clientWidth-LW)/3);
  RESET=0;BOT=0;
}
function timeline(){
  if(isParent(proj()))return parentTimeline(proj());
  S.collapsed=S.collapsed||{};
  const ob=$('#tl'),sk=ob&&!RESET?[ob.scrollLeft,ob.scrollTop]:null,Z=S.zoom||'day',FIT=!!S.fitAll,RH=ROWH(),LW=curLW();
  const all=tasks().sort(byOrd),RKM=typeof rkByTask==='function'?rkByTask(proj()):{};
  if(typeof bulkPrune==='function')bulkPrune(all);
  const BK_ON=typeof BULK_ON!=='undefined'&&BULK_ON&&!document.body.classList.contains('ro');
  
  const ef={};all.forEach(t=>ef[t.id]=eff(t));const E=Object.values(ef).filter(f=>f&&Number.isFinite(f.s)&&Number.isFinite(f.e));
  const minD=E.length?Math.min(...E.map(f=>f.s)):today,maxD=E.length?Math.max(...E.map(f=>f.e)):today+14*DAY;
  const fitW=tlFitW(LW);
  const {a,dw,W,hdr,topH,botH,off,bgStyle,q}=tlScale(minD,maxD,Z,fitW,FIT);
  const col={todo:'var(--todo)',doing:'var(--doing)',done:'var(--done)'},dd=t=>lbl(t,{day:'numeric',month:'short'});
  const CR=S.crit?critSet(all):null,BB=(proj().bls||[]).find(x=>x.id===proj().bsel),BL=t=>{const m=BB&&BB.m[t.id];return m&&t.type!=='phase'?`<i class='bl' title='Baseline: ${dmy(pd(m[0]))} – ${dmy(pd(m[1]))}' style='left:${(pd(m[0])-a)/DAY*dw}px;width:${Math.max((pd(m[1])-pd(m[0]))/DAY*dw+dw,6)}px;background:${pd(t.end)>pd(m[1])?'#E56910':'#9AA5B5'}'></i>`:''},rows=[];
  all.filter(t=>!t.parent||!all.some(p=>p.id===t.parent)).filter(t=>t.type==='phase'?(!Q&&!FS)||all.some(k=>k.parent===t.id&&vis(k)):vis(t)).forEach(t=>{rows.push({t,l:0});if(t.type==='phase'&&!S.collapsed[t.id])all.filter(k=>k.parent===t.id&&vis(k)).forEach(k=>rows.push({t:k,l:1}))});
  ROWS=rows;
  const visTaskIds=rows.filter(r=>r.t.type!=='phase').map(r=>r.t.id);
  const allSel=BK_ON&&visTaskIds.length>0&&visTaskIds.every(id=>BULK_SEL.has(id));
  const pos={};
  const body=rows.map(({t,l},i)=>{
    const f=ef[t.id],ph=t.type==='phase',ms=t.type==='milestone',x=(f.s-a)/DAY*dw,w=Math.max((f.e-f.s)/DAY*dw+dw,6),c=ph?'#172B4D':CR&&CR.has(t.id)?'#C9372C':SC[t.stat],cx=x+dw/2;
    pos[t.id]={xs:ms?cx-10:x,xe:ms?cx+10:x+w,y:i*RH+RH/2};
    const rkL=ph?[]:(RKM[t.id]||[]);
    const tip=q(t.title)+' ('+dd(f.s)+(ms?'':' – '+dd(f.e))+', '+f.p+'%)'+(rkL.length?' · '+rkL.length+' risiko/isu terbuka':''),dur=ms?'0 hari':workdays(f.s,f.e)+' hari';
    const rkTag=rkL.length&&typeof rkChipHTML==='function'?rkChipHTML(rkL,t.id):'';
    let bar,rkBar='';
    if(ms){
      const side=tlLabelSide(t.title,cx-10,cx+10,W);
      bar=`<button class='ms' data-id='${t.id}' title='${tip}' style='left:${cx-7}px;background:${c}'></button>`+tlBarLabel(t.title,cx-10,cx+10,W,`data-id='${t.id}'`);
      if(rkL.length&&typeof rkChipHTML==='function'){
        const rkX=side==='right'?(cx>=46?cx-42:-1):(cx+40<=W?cx+12:-1);
        if(rkX>=0)rkBar=rkChipHTML(rkL,t.id,'','bar',rkX);
      }
    }
    else if(ph)bar=`<button class='sum' data-id='${t.id}' title='${tip}' style='left:${x}px;width:${w}px'><i style='width:${f.p}%'></i></button>`+tlBarLabel(t.title,x,x+w,W,`data-id='${t.id}'`);
    else{
      const barRight=x+w;
      const side=w<120?tlLabelSide(t.title,x,barRight,W):'inside';
      bar=`<button class='bar${t.stat!=='done'&&f.e<today?' late':''}' data-id='${t.id}' title='${tip}' style='left:${x}px;width:${w}px;background:${c}'><i class='fill' style='width:${f.p}%'></i>${w>=120?'<b>'+esc(t.title)+'</b>':''}</button>`+(w<120?tlBarLabel(t.title,x,barRight,W,`data-id='${t.id}'`):'');
      if(rkL.length&&typeof rkChipHTML==='function'){
        const rkX=side==='right'?(x>=36?x-34:-1):side==='left'?(barRight+34<=W?barRight+6:-1):(barRight+34<=W?barRight+6:(x>=36?x-34:-1));
        if(rkX>=0)rkBar=rkChipHTML(rkL,t.id,'','bar',rkX);
      }
    }
    let cb='',selCls='';
    if(BK_ON){
      if(ph){
        const kIds=all.filter(k=>k.parent===t.id&&k.type!=='phase'&&vis(k)).map(k=>k.id);
        const kAll=kIds.length>0&&kIds.every(id=>BULK_SEL.has(id));
        cb=`<input type='checkbox' class='bk-cb' data-bulk-ph='${t.id}'${kAll?' checked':''}${kIds.length?'':' disabled'} title='Pilih semua aktivitas di fase ini' aria-label='Pilih fase ${q(t.title)}'>`;
      }else{
        const on=BULK_SEL.has(t.id);if(on)selCls=' bk-sel';
        cb=`<input type='checkbox' class='bk-cb' data-bulk='${t.id}'${on?' checked':''} title='Pilih aktivitas (Shift+klik untuk rentang)' aria-label='Pilih ${q(t.title)}'>`;
      }
    }
    return `<div class='tl-row${ph?' ph':''}${l?' ind':''}${selCls}' data-row-id='${t.id}'><div class='tl-left' data-id='${t.id}'><span class='idc'>${cb}<button class='gr' data-gr='${t.id}' title='Seret untuk menyusun ulang (atau tekan ↑ ↓)' aria-label='Susun ulang: ${q(t.title)}'><svg width='10' height='14' viewBox='0 0 10 14' fill='currentColor' aria-hidden='true'><circle cx='2.5' cy='2.5' r='1.4'/><circle cx='7.5' cy='2.5' r='1.4'/><circle cx='2.5' cy='7' r='1.4'/><circle cx='7.5' cy='7' r='1.4'/><circle cx='2.5' cy='11.5' r='1.4'/><circle cx='7.5' cy='11.5' r='1.4'/></svg></button><i>${t.num}</i></span><span class='nm'>${ph?`<button class='tg' data-tog='${t.id}' data-x='${S.collapsed[t.id]?'0':'1'}' aria-expanded='${S.collapsed[t.id]?'false':'true'}' aria-label='Buka atau tutup fase'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button>`:ms?'◆ ':''}<input class='ce' data-f='title' data-v='${qa(tr(t.title))}' value='${qa(tr(t.title))}'>${rkTag}</span>${ce('dur',durTxt(ms?0:workdays(f.s,f.e)),ph||ms,'c-dur')}${ce('start',dmy(f.s),ph||preds(t).length>0,'c-st')}${ce('end',dmy(f.e),ph||ms,'c-en')}${ce('prog',f.p+'%',ph||ms,'c-pc')}${ce('pred',ph?'':t.pred||'',ph,'c-pr')}${stc(t)}</div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}${rkBar}${BL(t)}</div></div>`}).join('');
  let arr='';
  rows.forEach(({t})=>String(t.pred||'').split(',').map(x=>x.trim().replace(/^(\d+).*$/,'$1')).forEach(s=>{
    const p=all.find(x=>String(x.num)===s.trim()),A=p&&p!==t&&pos[p.id],B=pos[t.id];if(!A)return;
    const ty=((/^\d+\s*(SS|FF|SF)/i.exec(s.trim())||[])[1]||'FS').toUpperCase(),x1=ty==='SS'||ty==='SF'?A.xs:A.xe,y1=A.y,x2=ty==='FF'||ty==='SF'?B.xe:B.xs,y2=B.y,ym=y2>y1?y2-RH/2:y2+RH/2;
    const d=ty==='SS'?`M${x1} ${y1}H${Math.min(x1,x2)-6}V${y2}H${x2-1}`:ty==='FF'?`M${x1} ${y1}H${Math.max(x1,x2)+6}V${y2}H${x2+1}`:ty==='SF'?`M${x1} ${y1}H${x1-6}V${y2}H${x2+1}`:x2>=x1+12?`M${x1} ${y1}H${x1+6}V${y2}H${x2-1}`:`M${x1} ${y1}H${x1+6}V${ym}H${x2-8}V${y2}H${x2-1}`;
    arr+=`<path d='${d}' marker-end='url(#ah)'/>`}));
  TX=(today-a)/DAY*dw+dw/2;
  const MT=['split','chart','list'].includes(S.mobTl)?S.mobTl:'split';
  const bkBarHtml=BK_ON&&typeof bulkBarHTML==='function'?bulkBarHTML(all,visTaskIds):'';
  const hdId=BK_ON?`<span class='idc'><input type='checkbox' class='bk-cb' id='bulkAll'${allSel?' checked':''} title='Pilih semua aktivitas terlihat' aria-label='Pilih semua aktivitas'><i>ID</i></span>`:`<span>ID</span>`;
  const blList=proj().bls||[],blSelId=proj().bsel||'',blCur=blList.find(b=>b.id===blSelId);
  const phAnyOpen=tasks().filter(t=>t.type==='phase').some(p=>!S.collapsed[p.id]);
  $('#view').innerHTML=`<div class='tb tl-tb'>${tlZoomBar(Z,FIT)}<div class='seg mob-tl-seg' role='group' aria-label='Mode tampilan timeline'>${[['split','Split'],['chart','Grafik'],['list','Daftar']].map(([m,lbl])=>`<button type='button' data-mobtl='${m}' class='${MT===m?'on':''}'>${lbl}</button>`).join('')}</div><div class='tl-tb-acts'><button type='button' class='btn ghost${BK_ON?' on':''}' id='bulkToggle' title='Pilih tugas untuk edit, geser tanggal, atau hapus sekaligus'>Pilih${BK_ON&&BULK_SEL.size?' ('+BULK_SEL.size+')':''}</button><div class='tl-pop-wrap' data-tlpop='atur'><button type='button' class='btn ghost tl-pop-btn' data-tlpop-btn='atur' aria-haspopup='true' aria-expanded='false'><span>Atur</span><span aria-hidden='true'>▾</span></button><div class='tl-pop' role='menu' aria-label='Pengaturan tampilan & jadwal'><div class='tl-pop-lbl'>Tampilan tabel</div><button type='button' class='btn ghost' id='lwBtn' title='Ciutkan atau lebarkan tabel di kiri. Batas tabel juga bisa digeser.'>${LW>260?'⇤ Ciutkan tabel':'⇥ Lebarkan tabel'}</button><button type='button' class='btn ghost' id='colAll'>${phAnyOpen?'▸ Tutup semua fase':'▾ Buka semua fase'}</button><div class='tl-pop-sep'></div><div class='tl-pop-lbl'>Penjadwalan proyek</div><button type='button' class='btn ghost' id='shiftBtn' title='Geser seluruh jadwal proyek atau mulai dari tugas tertentu (bisa lewati tugas yang sudah selesai)'>⇄ Geser semua jadwal…</button></div></div><div class='tl-pop-wrap' data-tlpop='bl'><button type='button' class='btn ghost tl-pop-btn${blCur?' has-val':''}' data-tlpop-btn='bl' aria-haspopup='true' aria-expanded='false'>${blCur?`<i class='tl-pop-dot' aria-hidden='true'></i>`:''}<span>${blCur?'Baseline aktif':'Baseline'}</span><span aria-hidden='true'>▾</span></button><div class='tl-pop' role='menu' aria-label='Baseline proyek'><div class='tl-pop-lbl'>Bandingkan dengan baseline</div><select id='blSel' title='Bandingkan jadwal dengan baseline' aria-label='Pilih baseline pembanding'><option value=''>Tanpa baseline</option>${blList.map(b=>`<option value='${b.id}'${b.id===blSelId?' selected':''}>${esc(b.name)} · ${stamp(b.t)}</option>`).join('')}</select><div class='tl-pop-sep'></div><button type='button' class='btn ghost' id='blBtn' title='Simpan dan kelola baseline (rencana awal pembanding)'>Kelola baseline…</button></div></div></div><div class='tl-tb-meta'><span class='tl-prog-chip' title='Persentase selesai proyek'><b>${projProg()}%</b> selesai</span><div class='tl-pop-wrap' data-tlpop='leg'><button type='button' class='btn ghost tl-pop-btn' data-tlpop-btn='leg' aria-haspopup='true' aria-expanded='false' title='Keterangan simbol timeline'><span>Legenda</span><span aria-hidden='true'>▾</span></button><div class='tl-pop align-r tl-pop-leg' role='region' aria-label='Legenda simbol timeline'><div class='tl-pop-lbl' style='padding:0 0 2px'>Keterangan simbol</div><div class='tl-leg-row'><span class='tl-leg-ico'>◆</span><span>Milestone</span></div><div class='tl-leg-row'><i style='background:#172B4D'></i><span>Fase (ringkasan)</span></div><div class='tl-leg-row'><span class='tl-leg-ico'>→</span><span>Predecessor</span></div><div class='tl-leg-row'><i style='background:#FFEBE6;border:1px solid #F5C6BE'></i><span>Hari non-kerja</span></div><div class='tl-pop-sep'></div><small class='mut' style='font-size:11.5px;line-height:1.4'>Seret bar untuk geser jadwal, tarik tepi kanan untuk ubah durasi, atau seret ikon titik di kiri untuk susun ulang.</small></div></div></div></div>${bkBarHtml}
  <div class='tl mob-${MT}${BK_ON?' bulk-on':''}${FIT?' fit-all':''}' id='tl'><div class='tl-in ${lvl(LW)}${hdr==='day'?'':' zc'}${FIT?' fit-all':''}' data-dw='${dw}' style='width:${FIT?LW+W+'px':'calc(var(--lw) + '+W+'px)'};--lw:${LW}px'><div class='tl-head'><div class='tl-corner tl-left hd'>${hdId}<span>Nama aktivitas</span><span class='c-dur'>Durasi</span><span class='c-st'>Mulai</span><span class='c-en'>Selesai</span><span class='c-pc'>%</span><span class='c-pr'>Pred.</span><span class='c-sx'>Status</span></div><div class='tl-days' style='width:${W}px'><div class='mrow'>${topH}</div><div class='drow'>${botH}</div></div></div><div class='rows'><div class='offs' style='left:var(--lw);width:${W}px'>${off}</div>${body}<div class='tl-row addrow'><div class='tl-left addl'><button class='qa-plus' id='qaPlus' aria-label='Tambah aktivitas' title='Tambah aktivitas'>+</button><span class='nm'><input id='qaName' class='ce' maxlength='120' placeholder='${innerWidth<=760&&MT==="split"?"Tambah cepat…":"Tambah aktivitas, lalu tekan Enter"}' aria-label='Nama aktivitas baru'></span><span class='c-dur'><input class='ce' id='qaDur' placeholder='3 hari' aria-label='Durasi'></span><span class='c-st'><input class='ce' id='qaSt' placeholder='dd/mm/yyyy' aria-label='Mulai'></span><span class='c-en'><input class='ce' id='qaEn' placeholder='dd/mm/yyyy' aria-label='Selesai'></span><span class='c-pc'><select id='qaType' aria-label='Jenis'><option value='task'>Aktivitas</option><option value='milestone'>Milestone</option><option value='phase'>Fase</option></select></span><span class='c-pr'><input class='ce' id='qaPred' placeholder='Pred.' aria-label='Pred.'></span><span class='c-sx'><select id='qaStat' aria-label='Status' style='width:100%;font-size:11px;border:1px solid var(--line);border-radius:4px;background:#fff;color:var(--muted)'>${Object.keys(ST).map(o=>`<option value='${o}'>${ST[o]}</option>`).join('')}</select></span></div><div class='tl-track' style='width:${W}px'></div></div><svg class='dep' width='${W}' height='${rows.length*RH}'><defs><marker id='ah' markerWidth='6' markerHeight='6' refX='5' refY='3' orient='auto'><path d='M0 0L6 3L0 6z' style='fill:#626F86;stroke:none'/></marker></defs>${arr}</svg><div class='todayline' style='left:calc(var(--lw) + ${Math.min(W-2,Math.max(0,TX-1))}px)'></div></div></div></div>`;
  const box=$('#tl');fitTlHeight();requestAnimationFrame(fitTlHeight);
  if(FIT&&!window.__tlFitRetry){
    const sb=Math.max(0,box.offsetWidth-box.clientWidth-2);
    if(sb!==(window.__tlFitSB||0)){window.__tlFitSB=sb;window.__tlFitRetry=1;try{return timeline()}finally{window.__tlFitRetry=0}}
  }
  if(typeof bulkSyncUI==='function'&&BK_ON)bulkSyncUI();
  if(sk&&!FIT){box.scrollLeft=sk[0];box.scrollTop=BOT?1e9:sk[1]}else if(FIT){box.scrollLeft=0;if(sk)box.scrollTop=BOT?1e9:sk[1]}else box.scrollLeft=Math.max(0,TX-Math.max(60,box.clientWidth-LW)/3);
  RESET=0;BOT=0;
}
if(!window.__tlFitRszBound){window.__tlFitRszBound=1;let __tlFitT=0;window.addEventListener('resize',()=>{if(typeof S==='undefined'||S.view!=='timeline')return;fitTlHeight();if(!S.fitAll)return;clearTimeout(__tlFitT);__tlFitT=setTimeout(()=>{if(S.view==='timeline'&&S.fitAll){window.__tlFitSB=0;timeline()}},120)})}
function calcTimelineLayout(P,opts){
  const D=864e5,u=t=>new Date(t);
  const G=[],list=[],msAll=[];
  if(P&&P.flat){
    P.rows.forEach(r=>{list.push({r,ph:false,g:null});if(r.type==='milestone')msAll.push(r)});
  }else{
    let cur=null;
    P.rows.forEach(r=>{
      if(r.type==='phase'){cur={ph:r,rows:[],name:r.title};G.push(cur)}
      else if(r.l===1&&cur)cur.rows.push(r);
      else{if(!cur||cur.ph){cur={ph:null,rows:[],name:'Aktivitas Lainnya'};G.push(cur)}cur.rows.push(r)}
    });
    {const hasPh=G.some(g=>g.ph);G.forEach(g=>{if(!g.ph)g.name=hasPh?'Aktivitas Lainnya':'Aktivitas'})}
    G.forEach(g=>{const pts=[g.ph].concat(g.rows).filter(Boolean);g.s=Math.min(...pts.map(r=>r.s));g.e=Math.max(...pts.map(r=>r.e));
      const h=g.ph||{title:g.name,type:'phase',s:g.s,e:g.e,n:null,hk:null};g.head=h;list.push({r:h,ph:true,g});g.rows.forEach(r=>{list.push({r,ph:false,g});if(r.type==='milestone')msAll.push(r)})});
  }
  const hasPhRows=list.some(it=>it.ph),hasMsRows=msAll.length>0;
  let lastMs=null;msAll.forEach(m=>{if(!lastMs||m.s>=lastMs.s)lastMs=m});
  let lo=Infinity,hi=-Infinity;P.rows.forEach(r=>{lo=Math.min(lo,r.s,r.bs!=null?r.bs:r.s);hi=Math.max(hi,r.e,r.be!=null?r.be:r.e)});
  const a=lo-((u(lo).getUTCDay()+6)%7)*D,bEnd=hi+(6-(u(hi).getUTCDay()+6)%7)*D,nw=Math.max(12,Math.round(((bEnd-a)/D+1)/7));
  const hasLegend=hasPhRows||hasMsRows||!!(P&&P.crit)||!!(P&&P.bl);
  const HY=1.5,HH=.52,LY=HY+HH,BOT=hasLegend?.74:.54,n=list.length;
  let H=7.5,rh=Math.min(.3,(H-LY-BOT)/Math.max(n,1));
  if(P&&P.flat&&!(opts&&opts.fixedMinH)&&LY+BOT+n*rh<H){H=Math.max(3.6,LY+BOT+n*rh)}
  if(rh<.17){rh=.17;H=LY+BOT+n*rh}
  return {G,list,msAll,lastMs,a,nw,HY,HH,LY,BOT,n,H,rh,hasPhRows,hasMsRows,hasLegend};
}
function addTimelineSlide(pres,P,opts){
  const D=864e5,MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],MONF=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],u=t=>new Date(t),pad=n=>String(n).padStart(2,'0');
  const dm=t=>pad(u(t).getUTCDate())+'/'+pad(u(t).getUTCMonth()+1)+'/'+u(t).getUTCFullYear();
  const NAVY='172B4D',DEEP='0B2A5B',MUT='626F86',ACC='0C66E4',RED='C9372C',GOLD='F2A900',F='Inter',LG=P.logo&&P.logo.replace(/^data:/,''),LR=571/140;
  const SC={open:'8590A2',prog:'1D7AFC',pend:'E56910',done:'22A06B'},SN={open:'Open',prog:'On Progress',pend:'Pending',done:'Done'},PAL=['1D7AFC','22A06B','E56910','6E5DC6','0C8599','B7791F'];
  const T=(s,t,x,y,w,h,o)=>s.addText(t,Object.assign({x,y,w,h,margin:0,fontFace:F,valign:'middle',isTextBox:true},o));
  const B=(s,k,x,y,w,h,c,o)=>s.addShape(k,Object.assign({x,y,w,h,fill:{color:c},line:{color:c,width:0}},o));
  const L=(s,x,y,w,h,c,wd,dash)=>s.addShape('line',{x,y,w,h,line:{color:c,width:wd,dashType:dash}});
  const SH=()=>({type:'outer',color:'0B2A5B',opacity:.2,blur:3,offset:1,angle:90});
  const nd=(a,b)=>Math.round((b-a)/D)+1,tr=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
  const dur=r=>(r.hk!=null?r.hk:nd(r.s,r.e))+' hari';
  const LYT=(opts&&opts.layout)||calcTimelineLayout(P);
  const {G,list,msAll,lastMs,a,nw,HY,HH,LY,n,H,rh}=LYT;
  const hasPhRows=typeof LYT.hasPhRows==='boolean'?LYT.hasPhRows:list.some(it=>it.ph);
  const hasMsRows=typeof LYT.hasMsRows==='boolean'?LYT.hasMsRows:msAll.length>0;
  const wk=i=>a+i*7*D,wn=i=>Math.floor((u(wk(i)).getUTCDate()-1)/7)+1,mk=i=>u(wk(i)).getUTCFullYear()*12+u(wk(i)).getUTCMonth();
  const ti=Math.floor((P.today-a)/(7*D)),hasToday=ti>=0&&ti<nw;
  const LX=.45,RX=12.88,TW=RX-LX,CI=0,CN=3.1,CDu=.62,CM=.88,CS=.88,CP=0,CSt=.98,LW=CI+CN+CDu+CM+CS+CP,GX=LX+LW,GW=TW-LW-CSt,GR=GX+GW,ww=GW/nw;
  const cI=LX,cN=cI+CI,cDu=cN+CN,cM=cDu+CDu,cS=cM+CM,cP=cS+CS;
  const fs=rh>=.28?9:rh>=.24?8.5:rh>=.2?8:7.5,fm=fs-.5,cw=fs*.0078,xo=t=>GX+(t-a)/D/(nw*7)*GW,yEnd=LY+n*rh;
  const s=pres.addSlide();s.background={color:'FFFFFF'};
  B(s,'rect',0,0,13.33,.08,ACC);
  // ---- judul
  T(s,P.kicker||'TIMELINE PROYEK',LX,.3,5,.22,{fontSize:8.5,bold:true,color:ACC,charSpacing:2});
  T(s,P.name,LX,.52,7.9,.5,{fontSize:22,bold:true,color:NAVY,fit:'shrink'});
  T(s,dm(P.min)+'  –  '+dm(P.max)+'   ·   '+nd(P.min,P.max)+' hari kalender',LX,1.02,7.9,.22,{fontSize:10.5,color:MUT});
  const lw=1.65,txPill=LG?RX-lw-.25-2.35:RX-2.35;if(LG)s.addImage({data:LG,x:RX-lw,y:.3,w:lw,h:lw/LR});
  B(s,'roundRect',txPill,.38,2.35,.36,'EAF1FE',{rectRadius:.18});
  T(s,'Target selesai  '+dm(P.max),txPill,.38,2.35,.36,{fontSize:9.5,bold:true,color:ACC,align:'center'});
  // ---- header tabel
  B(s,'rect',LX,HY,TW,HH,'F4F6FA');
  const hd=(t,x,w,al)=>T(s,t,x+(al?0:.08),HY,w-(al?0:.08),HH,{fontSize:8,bold:true,color:'44546A',align:al||'left'});
  hd('Nama aktivitas',cN,CN);hd('Durasi',cDu,CDu,'center');hd('Mulai',cM,CM,'center');hd('Selesai',cS,CS,'center');hd('Status',GR,CSt,'center');
  for(let i=0;i<nw;){let c=1;while(i+c<nw&&mk(i+c)===mk(i))c++;
    const x=GX+i*ww,w=c*ww,d=u(wk(i));
    const lbl=w>=1.5?MONF[d.getUTCMonth()]+' '+d.getUTCFullYear():w>=.95?MONF[d.getUTCMonth()]:w>=.4?MON[d.getUTCMonth()]:'';
    if(lbl)T(s,lbl,x,HY,w,.26,{fontSize:8.5,bold:true,color:NAVY,align:'center'});
    L(s,x,HY,0,.26,'D5DBE6',.6);i+=c}
  L(s,GX,HY+.26,GW,0,'E3E8F0',.5);
  for(let i=0;i<nw;i++){const now=hasToday&&i===ti;
    if(now)B(s,'roundRect',GX+i*ww+.02,HY+.29,ww-.04,.2,ACC,{rectRadius:.05});
    if(ww>=.12)T(s,ww>=.22?'W'+wn(i):String(wn(i)),GX+i*ww,HY+.26,ww,.26,{fontSize:ww>=.3?7.5:ww>=.22?6.5:5,bold:now,color:now?'FFFFFF':'7A879B',align:'center'})}
  // ---- grup, warna, WBS
  const info=list.map(()=>null);{const cnt=new Map();list.forEach((it,i)=>{const gi=Math.max(0,G.indexOf(it.g)),col=PAL[gi%PAL.length];let w;if(it.ph)w=String(gi+1);else{const k=(cnt.get(it.g)||0)+1;cnt.set(it.g,k);w=(gi+1)+'.'+k}info[i]={col,w}})}
  // ---- latar baris
  list.forEach((it,i)=>{const y=LY+i*rh;
    if(it.ph)B(s,'rect',LX,y,TW,rh,'F1F4F9');else if(it.r===lastMs)B(s,'rect',LX,y,TW,rh,'FFF8E1')});
  if(hasToday)B(s,'rect',GX+ti*ww,LY,ww,yEnd-LY,'E8F0FD');
  for(let i=0;i<=nw;i++){const mb=i>0&&i<nw&&mk(i)!==mk(i-1);L(s,GX+i*ww,LY,0,yEnd-LY,mb?'CBD3E1':'EEF1F6',mb?.75:.4)}
  for(let i=1;i<n;i++)L(s,LX,LY+i*rh,TW,0,'EEF1F6',.4);
  B(s,'rect',LX,LY,TW,yEnd-LY,'FFFFFF',{fill:{type:'none'},line:{color:'D5DBE6',width:.75}});
  [cDu,cM,cS].forEach(x=>L(s,x,LY,0,yEnd-LY,'E8ECF3',.5));L(s,GX,LY,0,yEnd-LY,'CBD3E1',.8);
  // ---- aksen warna grup (garis kiri)
  if(hasPhRows)G.forEach((g,gi)=>{const f=list.findIndex(it=>it.g===g);if(f<0)return;let c=0;list.forEach(it=>{if(it.g===g)c++});B(s,'rect',LX,LY+f*rh,.05,c*rh,PAL[gi%PAL.length])});
  // ---- teks tabel
  list.forEach((it,i)=>{const r=it.r,y=LY+i*rh,ph=it.ph,ms=r.type==='milestone'&&!ph,last=r===lastMs,{col,w:wbs}=info[i],st=r.stat||'open';
    const ind=ph?.08:(hasPhRows?.2:.04)+(ms?.17:0),nW=CN-ind-.06;
    if(ms){const sz=.12;B(s,'diamond',cN+(hasPhRows?.2:.08),y+rh/2-sz/2,sz,sz,last?GOLD:(r.crit?RED:SC[st]))}
    T(s,tr(r.title,Math.floor(nW/(cw*(ph?1.08:1)))),cN+.08+ind,y,nW,rh,{fontSize:ph?fs+.3:fs,bold:ph||last,color:NAVY,wrap:false});
    T(s,dur(r),cDu,y,CDu,rh,{fontSize:fm,color:ph?NAVY:MUT,bold:ph,align:'center'});
    T(s,dm(r.s),cM,y,CM,rh,{fontSize:fm,color:ph?NAVY:MUT,bold:ph,align:'center'});
    T(s,dm(r.e),cS,y,CS,rh,{fontSize:fm,color:ph?NAVY:MUT,bold:ph,align:'center'});
    const ph2=Math.min(rh*.64,.2);B(s,'roundRect',GR+.11,y+(rh-ph2)/2,CSt-.22,ph2,SC[st],{rectRadius:ph2/2});
    T(s,SN[st],GR+.11,y+(rh-ph2)/2,CSt-.22,ph2,{fontSize:6.5,bold:true,color:'FFFFFF',align:'center'})});
  // ---- garis hari ini
  if(hasToday){const tx=xo(P.today+D/2),pw=.95,px=Math.min(Math.max(tx-pw/2,GX),GR-pw);
    L(s,tx,LY,0,yEnd-LY,'0B1F44',1,'dash');
    B(s,'roundRect',px,HY-.25,pw,.2,'0B1F44',{rectRadius:.1});T(s,'Hari ini',px,HY-.25,pw,.2,{fontSize:7.5,bold:true,color:'FFFFFF',align:'center'});
    B(s,'triangle',tx-.05,HY-.05,.1,.05,'0B1F44',{flipV:true})}
  // ---- bar
  list.forEach((it,i)=>{const r=it.r,y=LY+i*rh,cy=y+rh/2,ph=it.ph,ms=r.type==='milestone'&&!ph,x1=xo(r.s),x2=xo(r.e+D),w=Math.max(x2-x1,.08),st=r.stat||'open',c=r.crit?RED:SC[st];
    if(ph){const bh=.06;B(s,'rect',x1,cy-bh/2-.02,w,bh,ACC);B(s,'triangle',x1,cy+.01,.1,.08,ACC,{flipV:true});B(s,'triangle',x1+w-.1,cy+.01,.1,.08,ACC,{flipV:true})}
    else if(ms){const cx=x1+(x2-x1)/2;
      if(r===lastMs){const sz=Math.min(.24,rh*.8),hz=sz*1.75;B(s,'ellipse',cx-hz/2,cy-hz/2,hz,hz,'FDE7A6');B(s,'diamond',cx-sz/2,cy-sz/2,sz,sz,GOLD,{line:{color:'FFFFFF',width:1.25},shadow:SH()})}
      else{const sz=Math.max(.15,rh*.6);B(s,'diamond',cx-sz/2,cy-sz/2,sz,sz,c,{line:{color:'FFFFFF',width:1.25},shadow:SH()})}}
    else{const bh=Math.min(rh*.5,.16);B(s,'roundRect',x1,cy-bh/2,w,bh,c,{rectRadius:bh/2,shadow:SH()})}
    if(r.bs!=null&&!ph){const b1=xo(r.bs),b2=xo(r.be+D);B(s,'roundRect',b1,cy+rh*.3,Math.max(b2-b1,.06),.03,r.e>r.be?'E56910':'9AA5B5',{rectRadius:.015})}});
  // ---- legenda
  {let lx=LX;const ly=yEnd+.14;
    const items=[];
    if(hasPhRows)items.push(['ph',ACC,'Fase',.3,.28]);
    if(hasMsRows)items.push(['dia',NAVY,'Milestone',.58,.2]);
    if(hasMsRows&&lastMs)items.push(['last',GOLD,'Milestone akhir',.98,.2]);
    if(P.crit)items.push(['bar',RED,'Jalur kritis',.7,.28]);
    if(P.bl)items.push(['bar','9AA5B5','Baseline',.55,.28]);
    if(items.length&&hasToday)items.push(['now','0B1F44','Hari ini',.5,.1]);
    items.forEach(([k,c,t,w,mw])=>{
      if(k==='dot')B(s,'ellipse',lx,ly+.06,.12,.12,c);
      else if(k==='bar')B(s,'roundRect',lx,ly+.07,.28,.1,c,{rectRadius:.05});
      else if(k==='ph'){B(s,'rect',lx,ly+.06,.28,.06,c);B(s,'triangle',lx,ly+.11,.08,.07,c,{flipV:true});B(s,'triangle',lx+.2,ly+.11,.08,.07,c,{flipV:true})}
      else if(k==='dia')B(s,'diamond',lx+.02,ly+.04,.16,.16,c);
      else if(k==='last'){B(s,'ellipse',lx-.02,ly,.24,.24,'FDE7A6');B(s,'diamond',lx+.03,ly+.05,.14,.14,c)}
      else L(s,lx+.05,ly+.01,0,.22,c,1,'dash');
      T(s,t,lx+mw+.08,ly,w+.1,.24,{fontSize:8,color:'333F55',wrap:false});lx+=mw+.08+w+.2})}
  // ---- footer
  L(s,LX,H-.4,TW,0,'E3E8F0',.5);
  T(s,'Data per '+dm(P.today)+'  ·  Durasi dalam hari kerja',LX,H-.36,8,.24,{fontSize:7.5,color:MUT});
  if(opts&&opts.pageLabel&&opts.pageLabel!=='1')T(s,opts.pageLabel,11.9,H-.36,.98,.24,{fontSize:7.5,color:MUT,align:'right'});
  return s;
}
function buildTimelinePPT(P){
  const pres=new PptxGenJS();pres.title='Timeline — '+P.name;pres.author='Rencala';
  const lyt=calcTimelineLayout(P);
  pres.defineLayout({name:'TL',width:13.33,height:lyt.H});pres.layout='TL';
  addTimelineSlide(pres,P,{layout:lyt,pageLabel:'1'});
  return pres;
}
function buildPPT(P,mode){
  if(mode!=='progress')return buildTimelinePPT(P);
  const pres=new PptxGenJS();pres.title='Progress — '+P.name;pres.author='Rencala';
  const lyt=calcTimelineLayout(P,{fixedMinH:true}),H=lyt.H;
  pres.defineLayout({name:'TL',width:13.33,height:H});pres.layout='TL';
  const u=t=>new Date(t),pad=n=>String(n).padStart(2,'0');
  const dm=t=>pad(u(t).getUTCDate())+'/'+pad(u(t).getUTCMonth()+1)+'/'+u(t).getUTCFullYear();
  const COL={open:'8590A2',prog:'1D7AFC',pend:'E56910',done:'22A06B'},NM={open:'Open',prog:'On Progress',pend:'Pending',done:'Done'};
  const NAVY='172B4D',DEEP='0B2A5B',MUT='626F86',ACC='0C66E4',RED='C9372C',F='Inter',LG=P.logo&&P.logo.replace(/^data:/,''),LR=571/140;
  const T=(s,t,x,y,w,h,o)=>s.addText(t,Object.assign({x,y,w,h,margin:0,fontFace:F,valign:'middle',isTextBox:true},o));
  const B=(s,k,x,y,w,h,c,o)=>s.addShape(k,Object.assign({x,y,w,h,fill:{color:c},line:{color:c,width:0}},o));
  const SH=()=>({type:'outer',color:'000000',opacity:.1,blur:8,offset:2,angle:90});
  const S=P.sum,TOT=3,unit=P.itemUnit||'aktivitas';
  const foot=(s,n,dark)=>{B(s,'rect',0,H-.08,13.33,.08,ACC);T(s,'Rencala · Data per '+dm(P.today),.4,H-.42,5,.25,{fontSize:8,color:dark?'9FB3D6':MUT});T(s,n+' / '+TOT,11.9,H-.42,1.03,.25,{fontSize:8,color:MUT,align:'right'})};
  // ---- 1. sampul
  let s=pres.addSlide();s.background={color:'FFFFFF'};
  B(s,'rect',8.4,0,4.93,H,DEEP);
  B(s,'roundRect',8.9,.7,3.9,.55,'1D7AFC',{rectRadius:.27});B(s,'roundRect',9.4,1.4,3.9,.55,ACC,{rectRadius:.27});B(s,'roundRect',8.9,2.1,2.4,.55,'5BC0F8',{rectRadius:.27});B(s,'ellipse',11.5,2.1,.55,.55,'5BC0F8');
  T(s,'PERSENTASE SELESAI',9.0,3.45,3.6,.3,{fontSize:10,bold:true,color:'9FB3D6',charSpacing:2});
  T(s,P.prog+'%',9.0,3.75,3.6,1.1,{fontSize:60,bold:true,color:'FFFFFF'});
  B(s,'roundRect',9.0,4.95,3.6,.14,'1E3F78',{rectRadius:.07});if(P.prog>0)B(s,'roundRect',9.0,4.95,Math.max(.14,3.6*P.prog/100),.14,'22A06B',{rectRadius:.07});
  [[S.n+' '+unit,'5BC0F8'],[S.late+' terlambat',S.late?'FF8F73':'22A06B'],[S.soon+' jatuh tempo 7 hari','F5A623']].forEach(([t,c],i)=>{B(s,'ellipse',9.0,5.5+i*.4,.13,.13,c);T(s,t,9.25,5.42+i*.4,3.4,.3,{fontSize:12,color:'FFFFFF'})});
  if(LG)s.addImage({data:LG,x:.7,y:.7,w:3.2,h:3.2/LR});
  T(s,P.coverKicker||'LAPORAN PROGRESS PROYEK',.7,2.75,7,.3,{fontSize:11,bold:true,color:ACC,charSpacing:3});
  T(s,P.name,.7,3.1,7.2,1.5,{fontSize:38,bold:true,color:NAVY,valign:'top',fit:'shrink'});
  B(s,'rect',.7,4.75,.9,.07,ACC);
  T(s,'Periode '+dm(P.min)+' – '+dm(P.max),.7,4.95,7,.35,{fontSize:14,color:MUT});
  B(s,'roundRect',.7,5.55,2.9,.38,'EAF1FE',{rectRadius:.19});T(s,'Data per '+dm(P.today),.7,5.55,2.9,.38,{fontSize:10,bold:true,color:ACC,align:'center'});
  foot(s,1);
  // ---- 2. ringkasan
  s=pres.addSlide();s.background={color:'F4F6FA'};
  T(s,P.sumTitle||'Ringkasan Proyek',.6,.35,7,.5,{fontSize:26,bold:true,color:NAVY});T(s,P.name,.6,.85,7,.3,{fontSize:12,color:MUT});
  if(LG)s.addImage({data:LG,x:11.2,y:.4,w:1.7,h:1.7/LR});
  [['Persentase selesai',P.prog+'%',ACC],[P.totLabel||'Total aktivitas',String(S.n),NAVY],['Terlambat',String(S.late),S.late?RED:NAVY],['Jatuh tempo 7 hari',String(S.soon),'E56910']].forEach(([l,v,c],i)=>{
    const x=.6+i*3.07;B(s,'roundRect',x,1.45,2.87,1.3,'FFFFFF',{rectRadius:.1,shadow:SH()});B(s,'rect',x,1.7,.07,.8,c);
    T(s,l,x+.3,1.58,2.4,.3,{fontSize:10,bold:true,color:MUT});T(s,v,x+.3,1.9,2.4,.7,{fontSize:32,bold:true,color:c})});
  B(s,'roundRect',.6,3.0,6.0,3.75,'FFFFFF',{rectRadius:.1,shadow:SH()});T(s,'Sebaran status',.9,3.2,5,.35,{fontSize:14,bold:true,color:NAVY});
  let bx=.9;const tot=Math.max(1,S.n);['open','prog','pend','done'].forEach(k=>{const c=S.cnt[k];if(!c)return;const w=5.4*c/tot;B(s,'rect',bx,3.75,w,.5,COL[k],{line:{color:'FFFFFF',width:1.5}});if(w>.3)T(s,String(c),bx,3.75,w,.5,{fontSize:12,bold:true,color:'FFFFFF',align:'center'});bx+=w});
  ['open','prog','pend','done'].forEach((k,i)=>{const x=.9+(i%2)*2.8,y=4.6+Math.floor(i/2)*.95;B(s,'ellipse',x,y+.07,.15,.15,COL[k]);T(s,NM[k],x+.25,y,2,.3,{fontSize:11,color:NAVY});T(s,S.cnt[k]+' '+unit+' · '+Math.round(S.cnt[k]*100/tot)+'%',x+.25,y+.3,2.4,.3,{fontSize:9,color:MUT})});
  B(s,'roundRect',6.8,3.0,5.93,3.75,'FFFFFF',{rectRadius:.1,shadow:SH()});
  if(P.showMs!==false){
    T(s,'Milestone terdekat',7.1,3.2,5,.35,{fontSize:14,bold:true,color:NAVY});
    if(!S.ms.length)T(s,'Belum ada milestone.',7.1,3.8,5,.4,{fontSize:11,color:MUT});
    S.ms.slice(0,6).forEach((m,i)=>{const y=3.75+i*.48;B(s,'diamond',7.1,y+.1,.22,.22,COL[m.stat]);T(s,m.title.length>30?m.title.slice(0,29)+'…':m.title,7.45,y,2.75,.42,{fontSize:11,bold:true,color:NAVY});T(s,dm(m.date),10.1,y,1.5,.42,{fontSize:9,color:MUT,align:'right'});B(s,'roundRect',11.7,y+.09,.85,.24,COL[m.stat],{rectRadius:.12});T(s,NM[m.stat],11.7,y+.09,.85,.24,{fontSize:7,bold:true,color:'FFFFFF',align:'center'})});
  }else{
    const upList=S.upcoming||[];
    T(s,P.upTitle||'Tenggat terdekat',7.1,3.2,5,.35,{fontSize:14,bold:true,color:NAVY});
    if(!upList.length)T(s,'Semua '+unit+' sudah selesai atau belum ada tenggat.',7.1,3.8,5,.4,{fontSize:11,color:MUT});
    upList.slice(0,6).forEach((m,i)=>{const y=3.75+i*.48;B(s,'ellipse',7.13,y+.12,.16,.16,COL[m.stat]);T(s,m.title.length>32?m.title.slice(0,31)+'…':m.title,7.45,y,2.75,.42,{fontSize:10.5,bold:true,color:NAVY});T(s,dm(m.date),10.1,y,1.5,.42,{fontSize:9,color:m.date<P.today?RED:MUT,align:'right'});B(s,'roundRect',11.7,y+.09,.85,.24,COL[m.stat],{rectRadius:.12});T(s,NM[m.stat],11.7,y+.09,.85,.24,{fontSize:7,bold:true,color:'FFFFFF',align:'center'})});
  }
  foot(s,2);
  // ---- 3. timeline (sama persis dengan buildTimelinePPT)
  addTimelineSlide(pres,P,{layout:lyt,pageLabel:'3 / '+TOT});
  return pres;
}
const safeFile=nm=>((nm||'Proyek').replace(/[^\w\- ]/g,'').trim()||'Proyek');
const safeName=()=>safeFile(proj()&&proj().name);
function pptData(opts){
  const cur=proj(),root=(opts&&opts.root)||cur;if(!root)return null;
  const par=isParent(root)?root:parentOf(root);
  const scope=(opts&&opts.scope)||(par&&isParent(cur)?'consolidated':'child');
  const showPhase=opts&&typeof opts.showPhase==='boolean'?opts.showPhase:false;
  const showMs=opts&&typeof opts.showMs==='boolean'?opts.showMs:false;
  const consMode=opts&&opts.consMode==='prefix'?'prefix':'header';
  const statFilter=opts&&(opts.statFilter==='open_only'||opts.statFilter==='late')?opts.statFilter:'all';
  const matchStat=t=>statFilter==='all'?true:statFilter==='open_only'?t.stat!=='done':(t.stat!=='done'&&pd(t.end)<today);
  const fSuffix=statFilter==='late'?' - Terlambat':statFilter==='open_only'?' - Belum Selesai':'';
  const suffix=(!showPhase?' - Ringkas':'')+fSuffix;
  const buildUpcoming=items=>items.filter(x=>x.stat!=='done'&&isFinite(x.date)).sort((x,y)=>{
    const xo=x.date<today?0:1,yo=y.date<today?0:1;
    if(xo!==yo)return xo-yo;
    return xo===0?y.date-x.date:x.date-y.date;
  }).slice(0,6);
  if(par&&scope==='parent'){
    const st=parentStats(par),unlocked=st.children.filter(x=>!x.s.locked);
    const dated=unlocked.filter(x=>x.s.n>0&&isFinite(x.s.s0)&&isFinite(x.s.e0)&&(statFilter==='all'?true:statFilter==='open_only'?x.pst!=='done':x.s.st==='late'));
    if(!dated.length)return statFilter==='all'?null:{empty:true};
    const min=Math.min(...dated.map(x=>x.s.s0)),max=Math.max(...dated.map(x=>x.s.e0));
    const Rw=[];
    if(showPhase)Rw.push({title:par.name,type:'phase',l:0,s:min,e:max,p:st.prog,stat:projectStatus(par),n:null,pred:'',crit:false,bs:null,be:null,hk:workdays(min,max)});
    dated.forEach(x=>{const c=x.p,cs=x.s;Rw.push({title:`[${c.key}] ${c.name}`,type:'task',l:showPhase?1:0,s:cs.s0,e:cs.e0,p:cs.prog,stat:projectStatus(c),n:null,pred:'',crit:false,bs:null,be:null,hk:workdays(cs.s0,cs.e0)})});
    const mm=[];if(showMs)dated.forEach(x=>{tasksOf(x.p.id).filter(t=>t.type==='milestone'&&matchStat(t)).forEach(t=>mm.push({title:`[${x.p.key}] ${tr(t.title)}`,date:pd(t.end),stat:t.stat}))});
    const up=mm.filter(m=>m.date>=today).sort((x,y)=>x.date-y.date),ps=mm.filter(m=>m.date<today).sort((x,y)=>y.date-x.date);
    const upcoming=buildUpcoming(dated.map(x=>({title:`[${x.p.key}] ${x.p.name}`,date:x.s.e0,stat:x.pst})));
    const a=min-((new Date(min).getUTCDay()+6)%7)*DAY,bb=Math.max(max+(6-(new Date(max).getUTCDay()+6)%7)*DAY,a+90*DAY);
    const sum={n:dated.length,late:dated.filter(x=>x.s.st==='late').length,soon:dated.filter(x=>x.pst!=='done'&&isFinite(x.s.e0)&&x.s.e0>=today&&x.s.e0<=today+7*DAY).length,cnt:Object.fromEntries(Object.keys(ST).map(k=>[k,dated.filter(x=>x.pst===k).length])),ms:showMs?[...up,...ps].slice(0,6):[],upcoming};
    return {logo:null,name:par.name,fileBase:safeFile(par.name)+' - Parent'+suffix,kicker:'RINGKASAN PARENT PROJECT',coverKicker:'LAPORAN PROGRESS PARENT PROJECT',sumTitle:'Ringkasan Parent Project',upTitle:'Child Project mendekati tenggat',totLabel:'Total Child Project',itemUnit:'Child Project',rows:Rw,itemCount:dated.length,a,b:bb,min,max,today,prog:st.prog,sum,nms:mm.length,crit:false,bl:null,showPhase,showMs,flat:!showPhase,consMode,statFilter};
  }
  if(par&&scope==='consolidated'){
    const st=parentStats(par),kids=st.children.filter(x=>!x.s.locked);
    const useChildHead=showPhase||consMode==='header';
    const Rw=[],lvAll=[];
    kids.forEach(x=>{
      const c=x.p,cs=x.s,allC=tasksOf(c.id).sort(byOrd);
      if(!allC.length)return;
      const efC={};allC.forEach(t=>efC[t.id]=eff(t));
      const cItems=[];
      allC.forEach(t=>{
        if(t.type==='phase'){
          if(!showPhase)return;
          const phKids=allC.filter(k=>k.parent===t.id&&(showMs||k.type!=='milestone')&&matchStat(k));
          if(statFilter==='all'||phKids.length)cItems.push(t);
        }else if((showMs||t.type!=='milestone')&&matchStat(t)){
          cItems.push(t);
        }
      });
      if(!cItems.length)return;
      const cMin=Math.min(...cItems.map(t=>efC[t.id].s));
      const cMax=Math.max(...cItems.map(t=>efC[t.id].e));
      if(useChildHead){
        Rw.push({title:`[${c.key}] ${c.name}`,type:'phase',l:0,s:cMin,e:cMax,p:cs.prog,stat:projectStatus(c),n:null,pred:'',crit:false,bs:null,be:null,hk:workdays(cMin,cMax)});
      }
      cItems.forEach(t=>{
        if(t.type!=='phase')lvAll.push({t,key:c.key});
        const ttl=useChildHead?tr(t.title):`[${c.key}] ${tr(t.title)}`;
        Rw.push({title:ttl,type:t.type==='phase'?'task':t.type,l:useChildHead?1:0,s:efC[t.id].s,e:efC[t.id].e,p:efC[t.id].p,stat:t.type==='phase'?pst(t):t.stat,n:t.num,pred:t.pred||'',crit:false,bs:null,be:null,hk:t.type==='milestone'?0:workdays(efC[t.id].s,efC[t.id].e)});
      });
    });
    if(!Rw.length)return {empty:true};
    const lv=lvAll.map(x=>x.t);
    const min=Math.min(...Rw.map(r=>r.s)),max=Math.max(...Rw.map(r=>r.e)),
      a=min-((new Date(min).getUTCDay()+6)%7)*DAY,bb=Math.max(max+(6-(new Date(max).getUTCDay()+6)%7)*DAY,a+90*DAY),
      Ln=t=>Math.max(1,(pd(t.end)-pd(t.start))/DAY+1),wt=lv.reduce((x,t)=>x+Ln(t),0)||1,
      prog=lv.length?Math.round(lv.reduce((x,t)=>x+pg(t)*Ln(t),0)/wt):st.prog,
      mm=showMs?lv.filter(t=>t.type==='milestone'):[],up=mm.filter(t=>pd(t.end)>=today).sort((x,y)=>pd(x.end)-pd(y.end)),ps=mm.filter(t=>pd(t.end)<today).sort((x,y)=>pd(y.end)-pd(x.end)),
      upcoming=buildUpcoming(lvAll.filter(x=>x.t.type!=='milestone').map(x=>({title:`[${x.key}] ${tr(x.t.title)}`,date:pd(x.t.end),stat:x.t.stat}))),
      sum={n:lv.length,late:lv.filter(t=>t.stat!=='done'&&pd(t.end)<today).length,soon:lv.filter(t=>t.stat!=='done'&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY).length,cnt:Object.fromEntries(Object.keys(ST).map(k=>[k,lv.filter(t=>t.stat===k).length])),ms:showMs?[...up,...ps].slice(0,6).map(t=>({title:tr(t.title),date:pd(t.end),stat:t.stat})):[],upcoming};
    return {logo:null,name:par.name,fileBase:safeFile(par.name)+' - Konsolidasi'+suffix,kicker:'CONSOLIDATED TIMELINE',coverKicker:'LAPORAN PROGRESS KONSOLIDASI',sumTitle:'Ringkasan Proyek (Konsolidasi)',upTitle:'Aktivitas mendekati tenggat',rows:Rw,itemCount:lv.length,a,b:bb,min,max,today,prog,sum,nms:mm.length,crit:false,bl:null,showPhase,showMs,flat:!useChildHead,consMode,statFilter};
  }
  const target=par?(childrenOf(par.id).find(c=>c.id===(opts&&opts.childId))||childrenOf(par.id)[0]):root;
  if(!target)return null;
  {const lk=LK[target.id];if(lk&&lk.locked&&!lk.ok)return {lockedTarget:target}}
  const all=tasksOf(target.id).sort(byOrd);if(!all.length)return null;
  const ef={},rows=[];all.forEach(t=>ef[t.id]=eff(t));
  all.filter(t=>!t.parent||!all.some(q=>q.id===t.parent)).forEach(t=>{
    if(t.type==='phase'){
      const phKids=all.filter(k=>k.parent===t.id&&(showMs||k.type!=='milestone')&&matchStat(k));
      if(showPhase&&(statFilter==='all'||phKids.length))rows.push({t,l:0});
      phKids.forEach(k=>rows.push({t:k,l:showPhase?1:0}));
    }else if((showMs||t.type!=='milestone')&&matchStat(t)){
      rows.push({t,l:0});
    }
  });
  if(!rows.length)return {empty:true};
  const CR=S.crit?critSet(all):null,BB=(target.bls||[]).find(x=>x.id===target.bsel);
  const Rw=rows.map(({t,l})=>{const m=BB&&t.type!=='phase'&&BB.m[t.id];return{title:tr(t.title),type:t.type,l,s:ef[t.id].s,e:ef[t.id].e,p:ef[t.id].p,stat:t.type==='phase'?pst(t):t.stat,n:t.num,pred:t.pred||'',crit:!!(CR&&CR.has(t.id)),bs:m?pd(m[0]):null,be:m?pd(m[1]):null,hk:t.type==='milestone'?0:workdays(ef[t.id].s,ef[t.id].e)}});
  const min=Math.min(...Rw.map(r=>r.s)),max=Math.max(...Rw.map(r=>r.e)),
    a=min-((new Date(min).getUTCDay()+6)%7)*DAY,bb=Math.max(max+(6-(new Date(max).getUTCDay()+6)%7)*DAY,a+90*DAY),
    lv=rows.map(x=>x.t).filter(t=>t.type!=='phase'),Ln=t=>Math.max(1,(pd(t.end)-pd(t.start))/DAY+1),wt=lv.reduce((x,t)=>x+Ln(t),0)||1,
    prog=lv.length?Math.round(lv.reduce((x,t)=>x+pg(t)*Ln(t),0)/wt):0,
    mm=showMs?lv.filter(t=>t.type==='milestone'):[],up=mm.filter(t=>pd(t.end)>=today).sort((x,y)=>pd(x.end)-pd(y.end)),ps=mm.filter(t=>pd(t.end)<today).sort((x,y)=>pd(y.end)-pd(x.end)),
    upcoming=buildUpcoming(lv.filter(t=>t.type!=='milestone').map(t=>({title:tr(t.title),date:pd(t.end),stat:t.stat}))),
    sum={n:lv.length,late:lv.filter(t=>t.stat!=='done'&&pd(t.end)<today).length,soon:lv.filter(t=>t.stat!=='done'&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY).length,cnt:Object.fromEntries(Object.keys(ST).map(k=>[k,lv.filter(t=>t.stat===k).length])),ms:showMs?[...up,...ps].slice(0,6).map(t=>({title:tr(t.title),date:pd(t.end),stat:t.stat})):[],upcoming};
  return {logo:null,name:target.name,fileBase:safeFile(target.name)+suffix,kicker:isChild(target)?'TIMELINE CHILD PROJECT':'TIMELINE PROYEK',upTitle:'Aktivitas mendekati tenggat',rows:Rw,itemCount:lv.length,a,b:bb,min,max,today,prog,sum,nms:mm.length,crit:!!S.crit,bl:BB&&BB.name,showPhase,showMs,flat:!showPhase,consMode,statFilter};
}
function setExpBtnBusy(busy,label){
  const b=$('#dlExport');if(!b)return;
  b.disabled=!!busy;
  let tn=[...b.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());
  if(!tn){tn=document.createTextNode('');b.appendChild(tn)}
  if(busy){if(!b.dataset.origLbl)b.dataset.origLbl=tn.nodeValue;tn.nodeValue=label||'Menyiapkan…'}
  else{tn.nodeValue=label||b.dataset.origLbl||'Ekspor PPT / PNG…';delete b.dataset.origLbl}
}
window.setExpBtnBusy=setExpBtnBusy;
async function runPpt(mode,expOpts){
  const P=pptData(expOpts);
  if(!P){toast('Belum ada aktivitas terjadwal untuk diekspor.');return}
  if(P.empty){toast('Tidak ada aktivitas yang cocok dengan kriteria ekspor.');return}
  if(P.lockedTarget){toast('Proyek "'+P.lockedTarget.name+'" sedang terkunci. Buka kuncinya dulu.');return}
  setExpBtnBusy(true,'Menyiapkan PPT…');
  try{
    await loadPptx();if(typeof PptxGenJS==='undefined')throw 0;
    const pres=buildPPT(P,mode),fn=(mode==='progress'?'Progress - ':'Timeline - ')+(P.fileBase||safeName())+'.pptx',
      dl=window.claude&&claude.use?await claude.use('downloads'):null;
    if(dl)await dl.save({filename:fn,data:await pres.write({outputType:'blob'})});else await pres.writeFile({fileName:fn});
    setExpBtnBusy(false);
  }catch(e){
    setExpBtnBusy(false);
    if(!(e&&e.code==='declined'))toast('Gagal mengekspor PPT. Silakan coba lagi.');
  }
}
const EXP_PREF_KEY='rencala_exp_opts_v2';
function loadExpPrefs(){
  try{const raw=localStorage.getItem(EXP_PREF_KEY);if(!raw)return{};const p=JSON.parse(raw);return p&&typeof p==='object'?p:{}}catch(e){return{}}
}
function saveExpPrefs(){
  try{localStorage.setItem(EXP_PREF_KEY,JSON.stringify({showPhase:!!EXP.showPhase,showMs:!!EXP.showMs,consMode:EXP.consMode==='prefix'?'prefix':'header',statFilter:EXP.statFilter==='open_only'||EXP.statFilter==='late'?EXP.statFilter:'all'}))}catch(e){}
}
const _expPref=loadExpPrefs();
let EXP={root:null,fmt:'ppt-timeline',scope:'parent',childId:'',showPhase:typeof _expPref.showPhase==='boolean'?_expPref.showPhase:false,showMs:typeof _expPref.showMs==='boolean'?_expPref.showMs:false,consMode:_expPref.consMode==='prefix'?'prefix':'header',statFilter:_expPref.statFilter==='open_only'||_expPref.statFilter==='late'?_expPref.statFilter:'all',detailOpen:false};
function currentExpOpts(){
  return {root:EXP.root,scope:EXP.scope,childId:EXP.childId,showPhase:!!EXP.showPhase,showMs:!!EXP.showMs,consMode:EXP.consMode==='prefix'?'prefix':'header',statFilter:EXP.statFilter==='open_only'||EXP.statFilter==='late'?EXP.statFilter:'all'};
}
function syncExportModalUI(){
  const root=EXP.root,par=root&&(isParent(root)?root:parentOf(root)),kids=par?childrenOf(par.id):[];
  const isPdf=EXP.fmt==='pdf';
  document.querySelectorAll('#expFmts .exp-fmt').forEach(b=>b.classList.toggle('on',b.dataset.expfmt===EXP.fmt));
  if($('#expScopes'))$('#expScopes').hidden=!par;
  document.querySelectorAll('#expScopes .pr-opt').forEach(b=>{
    const sc=b.dataset.expscope;
    b.hidden=!par&&sc!=='child';
    b.classList.toggle('on',sc===EXP.scope);
  });
  const showChildSel=!!(par&&EXP.scope==='child');
  if($('#expChildWrap'))$('#expChildWrap').hidden=!showChildSel;
  if($('#expCriteria'))$('#expCriteria').hidden=isPdf;
  const presetKey=(!EXP.showPhase&&!EXP.showMs)?'compact':(EXP.showPhase&&EXP.showMs)?'full':'custom';
  document.querySelectorAll('#expPresets .exp-preset').forEach(b=>b.classList.toggle('on',b.dataset.exppreset===presetKey));
  if($('#expShowPhase'))$('#expShowPhase').checked=!!EXP.showPhase;
  if($('#expShowMs'))$('#expShowMs').checked=!!EXP.showMs;
  if($('#expStatFilter'))$('#expStatFilter').value=EXP.statFilter||'all';
  const showDetail=!!(EXP.detailOpen||presetKey==='custom'||EXP.statFilter!=='all');
  if($('#expDetailWrap'))$('#expDetailWrap').hidden=!showDetail;
  if($('#expDetailToggle')){
    $('#expDetailToggle').setAttribute('aria-expanded',String(showDetail));
    $('#expDetailToggle').textContent=showDetail?'Tutup detail ▴':'Atur detail ▾';
  }
  const showCons=!!(!isPdf&&par&&EXP.scope==='consolidated'&&!EXP.showPhase);
  if($('#expConsWrap'))$('#expConsWrap').hidden=!showCons;
  document.querySelectorAll('#expConsMode .exp-seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.expcons===EXP.consMode));
  const fmtLabel=isPdf?'PDF (Laporan A4 Landscape)':EXP.fmt==='ppt-progress'?'PPT (Progress keseluruhan)':EXP.fmt==='png'?'PNG (Gambar Timeline)':'PPT (Timeline saja)';
  let tgtLabel='–',canGo=true;
  if(!par){
    tgtLabel=root?root.name:'Proyek aktif';
  }else if(EXP.scope==='parent'){
    tgtLabel=`Parent Project "${par.name}" (ringkasan ${kids.length} Child Project)`;
    canGo=kids.length>0;
  }else if(EXP.scope==='consolidated'){
    tgtLabel=`Konsolidasi "${par.name}" (${kids.length} Child Project)`;
    canGo=kids.length>0;
  }else{
    const c=kids.find(x=>x.id===EXP.childId)||kids[0];
    tgtLabel=c?`Child Project "${c.name}" (${c.key})`:'Belum ada Child Project';
    canGo=!!c;
  }
  let critLabel='';
  if(isPdf){
    critLabel='Laporan lengkap A4 Landscape (info, progress, tabel, dan Gantt)';
  }else if(!EXP.showPhase&&!EXP.showMs){
    critLabel=showCons&&EXP.consMode==='header'?'Ringkas (header Child saja, tanpa sub-fase & milestone)':'Ringkas (hanya aktivitas)';
  }else if(EXP.showPhase&&EXP.showMs){
    critLabel='Lengkap (fase & milestone)';
  }else{
    critLabel=EXP.showPhase?'Kustom (dengan fase, tanpa milestone)':(showCons&&EXP.consMode==='header'?'Kustom (header Child & milestone)':'Kustom (tanpa fase, dengan milestone)');
  }
  const fltLabel=!isPdf?(EXP.statFilter==='late'?' · Filter: Terlambat saja':EXP.statFilter==='open_only'?' · Filter: Belum selesai saja':''):'';
  let warnMsg='',countTxt='';
  if(canGo&&!isPdf){
    try{
      const prev=pptData(currentExpOpts());
      if(!prev){canGo=false;warnMsg='Belum ada aktivitas terjadwal pada cakupan ini.'}
      else if(prev.empty){canGo=false;warnMsg='Tidak ada aktivitas yang cocok dengan filter yang dipilih.'}
      else if(prev.lockedTarget){canGo=false;warnMsg=`Proyek "${prev.lockedTarget.name}" sedang terkunci.`}
      else{const unit=prev.itemUnit||'aktivitas';countTxt=` · ${prev.itemCount!=null?prev.itemCount:prev.rows.length} ${unit}`}
    }catch(e){}
  }
  if($('#expSummary'))$('#expSummary').innerHTML=`<b>Materi:</b> ${esc(fmtLabel)}<br><b>Target:</b> ${esc(tgtLabel)}<br><b>Tampilan:</b> ${esc(critLabel)}${esc(fltLabel)}${esc(countTxt)}${warnMsg?`<span class="exp-warn">${esc(warnMsg)}</span>`:''}`;
  const pdfPrev=$('#expPdfPrev');
  if(pdfPrev){pdfPrev.hidden=!isPdf;pdfPrev.disabled=!canGo}
  const go=$('#expGo');
  if(go){
    go.disabled=!canGo;
    go.textContent=isPdf?'Cetak / Simpan PDF':EXP.fmt==='png'?'Unduh PNG':'Unduh PPT';
  }
}
function openExportModal(defaultFmt){
  const cur=proj();if(!cur)return;
  const par=isParent(cur)?cur:parentOf(cur);
  EXP.root=par||cur;
  EXP.fmt=defaultFmt||'ppt-timeline';
  EXP.detailOpen=(EXP.showPhase!==EXP.showMs||EXP.statFilter!=='all');
  if(EXP.fmt!=='png'&&EXP.fmt!=='pdf')loadPptx().catch(()=>{});
  if(par){
    const kids=childrenOf(par.id);
    EXP.scope=isParent(cur)?'parent':'child';
    const firstUnlocked=kids.find(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok))||kids[0];
    EXP.childId=!isParent(cur)?cur.id:(firstUnlocked?firstUnlocked.id:'');
    if($('#expChildSel')){
      $('#expChildSel').innerHTML=kids.length?kids.map(c=>{
        const lk=LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok;
        return `<option value='${c.id}'>${esc(c.name)} (${esc(c.key)})${lk?' (Terkunci)':''}</option>`;
      }).join(''):`<option value=''>Belum ada Child Project</option>`;
      if(EXP.childId)$('#expChildSel').value=EXP.childId;
    }
    if($('#expHint'))$('#expHint').textContent=`Pilih format, cakupan dari "${par.name}", dan mode tampilan.`;
  }else{
    EXP.scope='child';EXP.childId=cur.id;
    if($('#expHint'))$('#expHint').textContent=`Pilih format dan mode tampilan ekspor untuk "${cur.name}".`;
  }
  syncExportModalUI();
  closeAll();
  if($('#ovExport'))$('#ovExport').classList.add('on');
}
window.openExportModal=openExportModal;
if($('#expFmts'))$('#expFmts').onclick=e=>{const b=e.target.closest('[data-expfmt]');if(!b)return;EXP.fmt=b.dataset.expfmt;if(EXP.fmt!=='png'&&EXP.fmt!=='pdf')loadPptx().catch(()=>{});syncExportModalUI()};
if($('#expScopes'))$('#expScopes').onclick=e=>{const b=e.target.closest('[data-expscope]');if(!b)return;EXP.scope=b.dataset.expscope;syncExportModalUI()};
if($('#expChildSel'))$('#expChildSel').onchange=e=>{EXP.childId=e.target.value;syncExportModalUI()};
if($('#expPresets'))$('#expPresets').onclick=e=>{
  const b=e.target.closest('[data-exppreset]');if(!b)return;
  if(b.dataset.exppreset==='full'){EXP.showPhase=true;EXP.showMs=true}
  else{EXP.showPhase=false;EXP.showMs=false}
  saveExpPrefs();syncExportModalUI();
};
if($('#expDetailToggle'))$('#expDetailToggle').onclick=()=>{EXP.detailOpen=!EXP.detailOpen;syncExportModalUI()};
if($('#expShowPhase'))$('#expShowPhase').onchange=e=>{EXP.showPhase=!!e.target.checked;EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expShowMs'))$('#expShowMs').onchange=e=>{EXP.showMs=!!e.target.checked;EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expStatFilter'))$('#expStatFilter').onchange=e=>{const v=e.target.value;EXP.statFilter=(v==='open_only'||v==='late')?v:'all';EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expConsMode'))$('#expConsMode').onclick=e=>{const b=e.target.closest('[data-expcons]');if(!b)return;EXP.consMode=b.dataset.expcons==='prefix'?'prefix':'header';saveExpPrefs();syncExportModalUI()};
if($('#expPdfPrev'))$('#expPdfPrev').onclick=()=>{openPrintModal(EXP.scope,EXP.childId)};
if($('#expGo'))$('#expGo').onclick=()=>{
  const opts=currentExpOpts();
  const fmt=EXP.fmt;
  closeAll();
  if(fmt==='pdf'){
    const html=buildPrintReport(opts.root,opts.scope,opts.childId);
    const sh=$('#rcPrintSheet');if(!sh)return;
    sh.innerHTML=html;
    document.body.classList.add('rc-printing');
    const cleanup=()=>{document.body.classList.remove('rc-printing')};
    window.addEventListener('afterprint',cleanup,{once:true});
    setTimeout(()=>{try{window.print()}catch(_){}setTimeout(cleanup,600)},40);
  }else if(fmt==='png'){if(typeof window.rcRunPng==='function')window.rcRunPng(opts)}
  else runPpt(fmt==='ppt-progress'?'progress':'timeline',opts);
};
if($('#dlExport'))$('#dlExport').onclick=()=>{loadPptx().catch(()=>{});openExportModal('ppt-timeline')};

/* modal aktivitas */
let editing=null;
window.getActiveTasks=()=>tasks();
function syncTaskModalUI(progOnly){
  const p=Math.max(0,Math.min(100,parseInt($('#fProg').value,10)||0));
  if($('#fProgRange'))$('#fProgRange').value=String(p);
  if($('#fProgLbl'))$('#fProgLbl').textContent=p+'%';
  document.querySelectorAll('#fProgChips .ov-qbtn').forEach(b=>b.classList.toggle('on',+b.dataset.fp===p));
  if(!progOnly){
    const st=$('#fStatus').value;
    document.querySelectorAll('#fStatSeg .ov-seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.fs===st));
  }
}
if($('#fStatSeg'))$('#fStatSeg').addEventListener('click',e=>{
  const b=e.target.closest('[data-fs]');if(!b||$('#ovTask').classList.contains('ro-ov'))return;
  const st=b.dataset.fs;$('#fStatus').value=st;
  if($('#fType').value!=='milestone'){const pv=parseInt($('#fProg').value,10)||0;if(st==='done'&&pv<100)$('#fProg').value=100;else if(st==='open'&&pv>=100)$('#fProg').value=0;else if(st==='prog'&&pv>=100)$('#fProg').value=90}
  syncTaskModalUI(false);
});
if($('#fProgChips'))$('#fProgChips').addEventListener('click',e=>{
  const b=e.target.closest('[data-fp]');if(!b||$('#ovTask').classList.contains('ro-ov'))return;
  const v=+b.dataset.fp;$('#fProg').value=v;
  if($('#fStatus').value!=='pend'||v===100||v===0)$('#fStatus').value=v>=100?'done':v>0?'prog':'open';
  syncTaskModalUI(false);
});
if($('#fProgRange'))$('#fProgRange').addEventListener('input',e=>{
  if($('#ovTask').classList.contains('ro-ov'))return;
  const v=+e.target.value;$('#fProg').value=v;
  if($('#fStatus').value!=='pend'||v===100||v===0)$('#fStatus').value=v>=100?'done':v>0?'prog':'open';
  syncTaskModalUI(false);
});
$('#fProg').addEventListener('input',()=>{
  const raw=parseInt($('#fProg').value,10);
  const v=isNaN(raw)?0:Math.max(0,Math.min(100,raw));
  if($('#fStatus').value!=='pend'||v===100||v===0)$('#fStatus').value=v>=100?'done':v>0?'prog':'open';
  syncTaskModalUI(false);
});
function openTask(id,status){
  const t=id&&S.tasks.find(x=>x.id===id); editing=t||null;
  $("#mt").textContent=t?keyOf(t):"Buat aktivitas";
  $("#fTitle").value=t?tr(t.title):""; $("#fStatus").value=t?t.stat:(status||"open");
  $("#fPrio").value=t?t.prio:"sedang";
  $("#fStart").value=dmy(t?pd(t.start):today); $("#fEnd").value=dmy(t?pd(t.end):today+3*DAY);
  if($("#fWho"))$("#fWho").value=t?(t.who||""):"";
  $('#fNote').value=t?(t.note||''):'';CKL=t?JSON.parse(JSON.stringify(t.chk||[])):[];CMT=t?JSON.parse(JSON.stringify(t.cm||[])):[];drawCK(); $("#tErr").textContent="";
  $('#fType').value=t?(t.type||'task'):'task';
  $('#fParent').innerHTML=`<option value=''>(Tanpa fase)</option>`+tasks().filter(x=>x.type==='phase'&&x!==t).map(x=>`<option value='${x.id}'>${esc(x.title)}</option>`).join('');
  $('#fParent').value=t?(t.parent||''):'';
  $('#fProg').value=t?pg(t):0; $('#fPred').value=t?(t.pred||''):'';
  $('#fPred').dataset.taskNum=String(t?t.num:((proj()&&proj().n)||0)+1);
  $('#fPred').dataset.taskId=t?String(t.id):'';
  syncFields();syncTaskModalUI(false);
  if(typeof drawTaskRisks==='function')drawTaskRisks(t);
  if(typeof window.setTaskTab==='function')window.setTaskTab('detail');
  $("#delTask").style.display=t?"":"none";$('#dupTask').style.display=$('#shiftFrom').style.display=t?'':'none';
  $("#ovTask").classList.add("on");if(!t||innerWidth>760)$("#fTitle").focus();
}
$("#saveTask").onclick=()=>{
  if($('#ckNew')&&$('#ckNew').value.trim())addCK();if($('#cmNew')&&$('#cmNew').value.trim())addCM();
  const type=$('#fType').value, title=$("#fTitle").value.trim(), s0=pDMY($("#fStart").value), e0=type==='milestone'?s0:pDMY($("#fEnd").value), s=s0==null?'':fd(s0), e=e0==null?'':fd(e0);
  if(!title){if(typeof window.setTaskTab==='function')window.setTaskTab('detail');$("#tErr").textContent="Isi judul aktivitas dulu.";return $("#fTitle").focus()}
  if(!s||!e){if(typeof window.setTaskTab==='function')window.setTaskTab('detail');return $("#tErr").textContent="Isi tanggal mulai dan selesai dengan format dd/mm/yyyy."}
  if(e<s){if(typeof window.setTaskTab==='function')window.setTaskTab('detail');return $("#tErr").textContent="Tanggal selesai tidak boleh sebelum tanggal mulai."}
  const who=$("#fWho")?$("#fWho").value.trim():(editing?(editing.who||""):"");
  const v={type,title,stat:$("#fStatus").value,prio:$("#fPrio").value,start:s,end:e,who,parent:type==='phase'?'':$('#fParent').value,pred:$('#fPred').value.replace(/[^A-Za-z0-9,+\- ]/g,''),prog:Math.max(0,Math.min(100,parseInt($('#fProg').value)||0)),note:$('#fNote').value.trim(),chk:CKL.filter(x=>x.t),cm:CMT};
  if(type==='phase'){v.pred='';v.prog=0}
  v.status=v.prog>=100?'done':v.prog>0?'doing':'todo';
  v.dur=type==='milestone'?0:Math.max(1,workdays(pd(s),pd(e)));
  const manual=editing?(v.stat!==editing.stat):(v.stat!=='open'),progChg=editing?(v.prog!==pg(editing)):false;
  let tk;
  if(editing){Object.assign(editing,v);tk=editing}
  else{const p=proj();p.n=(p.n||0)+1;tk=Object.assign({id:uid(),pid:p.id,num:p.n,ord:maxOrd()+1},v);S.tasks.push(tk)}
  if(type!=='phase'){
    if(manual){tk.sm=true;delete tk.sa}                       // status dipilih sendiri: dihormati
    else if(progChg){delete tk.sm;applyAuto(tk,true)}         // persentase diubah: status mengikuti persentase
  }
  closeAll(); render();
};
$("#delTask").onclick=async()=>{
  if(!editing)return;
  const target=editing,pid=target.pid;
  const rp=window.RencalaPatch;
  if(rp&&rp.planTaskDeletion&&rp.applyTaskDeletion){
    const pTasks=S.tasks.filter(t=>t.pid===pid);
    const plan=rp.planTaskDeletion(pTasks,target.id);
    if(plan&&(plan.children.length>0||plan.dependents.length>0)){
      const parts=[];
      if(plan.children.length)parts.push(plan.children.length+' aktivitas anak akan dilepas dari fase ini');
      if(plan.dependents.length)parts.push(plan.dependents.length+' referensi predecessor akan dibersihkan otomatis');
      const ok=await rcConfirm('Hapus "'+(target.title||'aktivitas')+'"?',parts.join(', ')+'. Lanjutkan?','Hapus aktivitas',true);
      if(!ok)return;
    }
    const next=rp.applyTaskDeletion(pTasks,target.id,{deleteChildren:false});
    S.tasks=S.tasks.filter(t=>t.pid!==pid).concat(next);
  }else{
    S.tasks.forEach(t=>{if(t.parent===target.id)t.parent=''});
    S.tasks=S.tasks.filter(t=>t!==target);
  }
  {const pr=S.projects.find(x=>x.id===pid);if(pr&&pr.risks)pr.risks.forEach(r=>{if(r.tk===target.id)r.tk=''})}
  if(typeof BULK_SEL!=='undefined'&&BULK_SEL.has(target.id))BULK_SEL.delete(target.id);
  closeAll();render();
};

/* modal proyek & hierarki Parent/Child */
let newProjCtx={mode:'normal',parentId:''};
let draftChildren=[];
function nextChildProjectId(parentProjId,existingList){
  const base=normalizeProjectId(parentProjId,false,false);
  if(!base)return '';
  let maxSeq=0;
  const rx=new RegExp('^'+base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'-(\\d{1,2})$');
  (existingList||[]).forEach(item=>{
    const pid=String((item&&item.projectId)||'').toUpperCase().trim();
    const m=pid.match(rx);
    if(m){const n=parseInt(m[1],10);if(!isNaN(n)&&n>maxSeq)maxSeq=n}
  });
  return base+'-'+String(maxSeq+1).padStart(2,'0');
}
function normalizeParentKind(pid){
  if(!pid)return;
  const p=S.projects.find(x=>x.id===pid);
  if(p&&isParent(p)&&childrenOf(pid).length===0){
    p.kind='standalone';
    p.parentId='';
    delete p.weight;
  }
}
function fillParentSelect(sel,excludeId,emptyLbl){
  if(!sel)return;
  const pars=S.projects.filter(x=>!x.ph&&isParent(x)&&x.id!==excludeId).sort((a,b)=>a.name.localeCompare(b.name,'id'));
  sel.innerHTML=`<option value=''>${esc(emptyLbl||'– Pilih Parent Project –')}</option>`+pars.map(x=>`<option value='${x.id}'>${esc(x.name)} (${esc(x.key)})</option>`).join('');
}
function syncDraftChildIds(updateDomOnly){
  const base=normalizeProjectId($('#pProjId')?$('#pProjId').value:'',false,false);
  const used=new Set();
  draftChildren.forEach(c=>{if(c.autoPid===false&&c.projectId)used.add(c.projectId.toUpperCase())});
  let seq=1;
  draftChildren.forEach((c,i)=>{
    if(c.autoPid!==false){
      if(base){
        let cand=base+'-'+String(seq).padStart(2,'0');
        while(used.has(cand)){seq++;cand=base+'-'+String(seq).padStart(2,'0')}
        c.projectId=cand;used.add(cand);seq++;
      }else{
        c.projectId='';
      }
    }
    if(updateDomOnly){
      const inp=document.querySelector(`#pChildDraftList [data-drow="${i}"] [data-df="projectId"]`);
      if(inp){
        inp.value=c.projectId||'';
        inp.placeholder=(base||'IDPROYEK')+'-'+String(i+1).padStart(2,'0');
      }
    }
  });
}
function renderDraftChildren(){
  const box=$('#pChildDraftList');if(!box)return;
  if(!draftChildren.length){box.hidden=true;box.innerHTML='';return}
  syncDraftChildIds(false);
  const base=normalizeProjectId($('#pProjId')?$('#pProjId').value:'',false,false);
  const tplOpts=$('#pTpl')?$('#pTpl').innerHTML:'<option value="">Kosong</option>';
  box.hidden=false;
  box.innerHTML=draftChildren.map((c,i)=>{
    const ph=(base||'IDPROYEK')+'-'+String(i+1).padStart(2,'0');
    return `<div class="p-draft-item" data-drow="${i}">
      <div class="p-draft-h"><span class="p-draft-badge">Child ${String(i+1).padStart(2,'0')}</span><button type="button" class="p-draft-del" data-del-draft="${i}" title="Hapus Child ini">× Hapus</button></div>
      <div class="p-draft-grid">
        <label class="f"><span>Nama Child Project</span><input data-df="name" maxlength="60" value="${esc(c.name||'')}" placeholder="Nama Child #${i+1}" autocomplete="off"></label>
        <label class="f"><span>Project ID Child</span><input data-df="projectId" maxlength="13" value="${esc(c.projectId||'')}" placeholder="${esc(ph)}" autocomplete="off"></label>
      </div>
      <div class="p-draft-sub">
        <label class="f"><span>CR ID</span><input data-df="crId" maxlength="10" value="${esc(c.crId||'')}" placeholder="Opsional" autocomplete="off"></label>
        <label class="f"><span>PIC (opsional)</span><input data-df="pic" maxlength="60" value="${esc(c.pic||'')}" placeholder="Nama PIC" autocomplete="off"></label>
        <label class="f"><span>Template</span><select data-df="tpl">${tplOpts}</select></label>
      </div>
    </div>`;
  }).join('');
  draftChildren.forEach((c,i)=>{
    const sel=box.querySelector(`[data-drow="${i}"] [data-df="tpl"]`);
    if(sel)sel.value=c.tpl||'';
  });
}
function syncNewProjModal(){
  const isC=newProjCtx.mode==='child'&&!!newProjCtx.parentId;
  const par=isC?S.projects.find(x=>x.id===newProjCtx.parentId):null;
  const hasDrafts=!isC&&draftChildren.length>0;
  const ov=$('#ovProj');if(ov)ov.classList.toggle('has-drafts',hasDrafts);
  const bnr=$('#pChildBanner');
  if(bnr){
    if(isC&&par){
      const wasPar=isParent(par),exCnt=wasPar?0:S.tasks.filter(t=>t.pid===par.id).length;
      bnr.hidden=false;
      bnr.innerHTML=`<b>Child Project</b> di bawah <b>${esc(par.name)}</b>`+(par.projectId?` (<code>${esc(par.projectId)}</code>)`:'')+'.'+(wasPar?'':` Proyek ini akan otomatis menjadi <b>Parent Project</b>.`)+(exCnt>0?`<br><span>${exCnt} aktivitas yang sudah ada di <b>${esc(par.name)}</b> akan dipindahkan ke Child Project pertama <b>“${esc(par.name)} (Utama)”</b>`+(par.projectId?` (<code>${esc(par.projectId)}-01</code>)`:'')+` agar jadwal tetap aman.</span>`:'');
    }else{
      bnr.hidden=true;
      bnr.innerHTML='';
    }
  }
  const pidInp=$('#pProjId');
  if(pidInp){
    pidInp.maxLength=isC?13:10;
    pidInp.placeholder=isC&&par&&par.projectId?nextChildProjectId(par.projectId,childrenOf(par.id)):'mis. CR202601 / P12345';
  }
  if($('#pChildDraftSection'))$('#pChildDraftSection').hidden=isC;
  if($('#pChildDraftHint'))$('#pChildDraftHint').textContent=hasDrafts?`${draftChildren.length} Child siap dibuat sebagai Parent Project`:'Opsional: buat Child berurutan (mis. IDPROYEK-01, -02, …)';
  if($('#pWeightWrap'))$('#pWeightWrap').hidden=!isC;
  if($('#pTplWrap'))$('#pTplWrap').hidden=hasDrafts;
  if($('#mp'))$('#mp').textContent=isC?'Tambah Child Project':hasDrafts?'Buat Parent Project':'Proyek baru';
  if($('#savePj'))$('#savePj').textContent=isC?'Buat Child Project':hasDrafts?`Buat Parent & ${draftChildren.length} Child`:'Buat proyek';
}
function openNewProjectModal(presetKind,presetParentId){
  let pid=presetParentId||'';
  if(presetKind==='child'){
    if(!pid){const cur=proj();if(cur&&!isChild(cur))pid=cur.id}
    const tgt=pid?S.projects.find(x=>x.id===pid):null;
    if(tgt&&isChild(tgt))pid=tgt.parentId||'';
  }
  newProjCtx=(presetKind==='child'&&pid)?{mode:'child',parentId:pid}:{mode:'normal',parentId:''};
  draftChildren=[];
  const par=(newProjCtx.mode==='child')?S.projects.find(x=>x.id===newProjCtx.parentId):null;
  let autoChildPid='';
  if(par&&par.projectId){
    const existing=childrenOf(par.id).slice();
    const willMigrate=!isParent(par)&&(S.tasks.some(t=>t.pid===par.id)||(Array.isArray(par.bls)&&par.bls.length>0));
    if(willMigrate)existing.push({projectId:nextChildProjectId(par.projectId,existing)});
    autoChildPid=nextChildProjectId(par.projectId,existing);
  }
  $("#pName").value="";$("#pProjId").value=autoChildPid;$("#pCrId").value="";$("#pDesc").value="";$('#pStart').value='';
  if($('#pPic'))$('#pPic').value='';
  if($('#pWeight'))$('#pWeight').value='';
  if($('#pTpl'))$('#pTpl').value='';
  $("#pErr").textContent="";
  renderDraftChildren();
  syncNewProjModal();
  $("#ovProj").classList.add("on");
  $("#pName").focus();
}
if($('#pAddChildDraft'))$('#pAddChildDraft').onclick=()=>{
  const tplFirst=draftChildren.length===0&&$('#pTpl')?$('#pTpl').value:'';
  if(tplFirst&&$('#pTpl'))$('#pTpl').value='';
  draftChildren.push({name:'',projectId:'',crId:'',pic:'',tpl:tplFirst,autoPid:true});
  syncDraftChildIds(false);
  renderDraftChildren();
  syncNewProjModal();
  const idx=draftChildren.length-1;
  const nm=document.querySelector(`#pChildDraftList [data-drow="${idx}"] [data-df="name"]`);
  if(nm)nm.focus();
};
if($('#pChildDraftList')){
  $('#pChildDraftList').addEventListener('click',e=>{
    const d=e.target.closest&&e.target.closest('[data-del-draft]');
    if(!d)return;
    const i=parseInt(d.dataset.delDraft,10);
    if(!isNaN(i)){
      draftChildren.splice(i,1);
      renderDraftChildren();
      syncNewProjModal();
    }
  });
  $('#pChildDraftList').addEventListener('input',e=>{
    const row=e.target.closest&&e.target.closest('[data-drow]');if(!row)return;
    const i=parseInt(row.dataset.drow,10),f=e.target.dataset.df,c=draftChildren[i];
    if(!c||!f)return;
    if(f==='projectId'){
      const v=normalizeProjectId(e.target.value,true,true);
      if(v!==e.target.value)e.target.value=v;
      c.projectId=v;c.autoPid=(v==='');
    }else if(f==='crId'){
      const v=normalizeCrId(e.target.value,true);
      if(v!==e.target.value)e.target.value=v;
      c.crId=v;
    }else c[f]=e.target.value;
  });
  $('#pChildDraftList').addEventListener('focusout',e=>{
    const row=e.target.closest&&e.target.closest('[data-drow]');if(!row)return;
    const i=parseInt(row.dataset.drow,10),f=e.target.dataset.df,c=draftChildren[i];
    if(!c)return;
    if(f==='projectId'){
      const v=normalizeProjectId(e.target.value,true,false);
      e.target.value=v;c.projectId=v;c.autoPid=(v==='');
    }else if(f==='crId'){
      const v=normalizeCrId(e.target.value,false);
      e.target.value=v;c.crId=v;
    }
  });
}
if($('#pProjId'))$('#pProjId').addEventListener('input',()=>{
  if(newProjCtx.mode==='normal'&&draftChildren.length){
    syncDraftChildIds(true);
    syncNewProjModal();
  }
});
$("#addProj").onclick=()=>openNewProjectModal('normal');
if($('#addChildBtn'))$('#addChildBtn').onclick=()=>{const p=proj();if(p&&!isChild(p))openNewProjectModal('child',p.id)};
$("#savePj").onclick=()=>{
  const isChildMode=newProjCtx.mode==='child'&&!!newProjCtx.parentId;
  const targetPar=isChildMode?S.projects.find(x=>x.id===newProjCtx.parentId):null;
  if(isChildMode&&!targetPar)return $("#pErr").textContent="Parent Project tidak ditemukan.";
  if(isChildMode&&isChild(targetPar))return $("#pErr").textContent="Child Project tidak dapat dijadikan induk lagi.";
  const name=$("#pName").value.trim(); if(!name)return $("#pErr").textContent="Isi nama proyek dulu.";
  if($('#pStart').value.trim()&&pDMY($('#pStart').value)==null)return $("#pErr").textContent="Tanggal mulai harus berformat dd/mm/yyyy.";
  const projectId=normalizeProjectId($("#pProjId").value,isChildMode,false),crId=normalizeCrId($("#pCrId").value),desc=$("#pDesc").value.trim();
  const pic=$('#pPic')?$('#pPic').value.trim():'';
  const wRaw=$('#pWeight')?$('#pWeight').value.trim():'',wNum=wRaw===''?null:parseFloat(wRaw);
  if(isChildMode&&wRaw!==''&&(isNaN(wNum)||wNum<0))return $("#pErr").textContent="Bobot harus angka >= 0.";
  if(crId&&crOwner(crId)){return $("#pErr").textContent="CR ID "+crId+" sudah dipakai proyek \""+crOwner(crId).name+"\". CR ID harus unik."}

  if(!isChildMode&&draftChildren.length>0){
    const usedCr=new Set(crId?[crId]:[]);
    for(let i=0;i<draftChildren.length;i++){
      const c=draftChildren[i],cn=String(c.name||'').trim();
      if(!cn){
        const inp=document.querySelector(`#pChildDraftList [data-drow="${i}"] [data-df="name"]`);if(inp)inp.focus();
        return $("#pErr").textContent="Isi nama untuk Child "+String(i+1).padStart(2,'0')+" (atau hapus barisnya).";
      }
      const cCr=normalizeCrId(c.crId||'');
      if(cCr){
        if(crOwner(cCr))return $("#pErr").textContent="CR ID "+cCr+" sudah dipakai proyek \""+crOwner(cCr).name+"\". CR ID harus unik.";
        if(usedCr.has(cCr))return $("#pErr").textContent="CR ID "+cCr+" duplikat antar Parent/Child di form ini.";
        usedCr.add(cCr);
      }
    }
    let pKey=(crId||projectId||name).replace(/[^A-Za-z0-9 ]/g,"").split(/\s+/).map(w=>w[0]).join("").toUpperCase().slice(0,4)||"PRJ";
    const parProj={id:uid(),name,projectId,crId,desc,pic,kind:'parent',parentId:'',key:pKey,color:COLORS[S.projects.length%COLORS.length],n:0};
    S.projects.push(parProj);
    const createdKids=[];
    draftChildren.forEach((c,i)=>{
      const cn=String(c.name||'').trim();
      const cCr=normalizeCrId(c.crId||'');
      let cPid=normalizeProjectId(c.projectId||'',true,false);
      if(!cPid&&projectId)cPid=nextChildProjectId(projectId,createdKids);
      const cPic=String(c.pic||'').trim()||pic;
      let cKey=(cCr||cPid||cn).replace(/[^A-Za-z0-9 ]/g,"").split(/\s+/).map(w=>w[0]).join("").toUpperCase().slice(0,4)||("CH"+(i+1));
      const ch={id:uid(),name:cn,projectId:cPid,crId:cCr,desc:'',pic:cPic,kind:'child',parentId:parProj.id,key:cKey,color:COLORS[S.projects.length%COLORS.length],n:0};
      S.projects.push(ch);createdKids.push(ch);
      if(c.tpl)applyTpl(ch,c.tpl);
    });
    S.sideCollapsed=S.sideCollapsed||{};S.sideCollapsed[parProj.id]=false;
    S.cur=parProj.id;if(S.view==='home')S.view='dash';
    RESET=1;closeAll();render();
    toast('Parent Project & '+createdKids.length+' Child Project dibuat');
    return;
  }

  let promoted=false,migratedName='';
  if(isChildMode&&targetPar){
    if(!isParent(targetPar)){
      promoted=true;
      const exTasks=S.tasks.filter(t=>t.pid===targetPar.id);
      const hasBls=Array.isArray(targetPar.bls)&&targetPar.bls.length>0;
      if(exTasks.length||hasBls){
        const baseKey=((targetPar.key||'PRJ').replace(/[^A-Za-z0-9]/g,'').slice(0,3)||'PR')+'1';
        const c1Pid=targetPar.projectId?nextChildProjectId(targetPar.projectId,[]):'';
        const c1={
          id:uid(),
          name:targetPar.name+' (Utama)',
          projectId:c1Pid,
          crId:'',
          desc:targetPar.desc||'',
          pic:targetPar.pic||'',
          prio:targetPar.prio||'',
          notes:targetPar.notes||'',
          kind:'child',
          parentId:targetPar.id,
          key:baseKey,
          color:COLORS[S.projects.length%COLORS.length],
          n:targetPar.n||exTasks.reduce((m,t)=>Math.max(m,t.num||0),0)
        };
        if(hasBls){c1.bls=clone(targetPar.bls);if(targetPar.bsel)c1.bsel=targetPar.bsel;delete targetPar.bls;delete targetPar.bsel}
        exTasks.forEach(t=>{t.pid=c1.id});
        (S.snaps||[]).forEach(sn=>{if(sn&&sn.p&&sn.p.id===targetPar.id)sn.p.id=c1.id});
        targetPar.n=0;
        S.projects.push(c1);
        migratedName=c1.name;
      }
      targetPar.kind='parent';
      targetPar.parentId='';
      delete targetPar.weight;
    }
    S.sideCollapsed=S.sideCollapsed||{};
    S.sideCollapsed[targetPar.id]=false;
  }

  const kind=isChildMode?'child':'standalone';
  const parentId=isChildMode?targetPar.id:'';
  const finalPid=(isChildMode&&!projectId&&targetPar&&targetPar.projectId)?nextChildProjectId(targetPar.projectId,childrenOf(targetPar.id)):projectId;
  let key=(crId||finalPid||name).replace(/[^A-Za-z0-9 ]/g,"").split(/\s+/).map(w=>w[0]).join("").toUpperCase().slice(0,4)||"PRJ";
  const p={id:uid(),name,projectId:finalPid,crId,desc,pic,kind,parentId,key,color:COLORS[S.projects.length%COLORS.length],n:0};
  if(isChildMode&&wNum!=null&&!isNaN(wNum))p.weight=wNum;
  S.projects.push(p);S.cur=p.id;
  applyTpl(p,$('#pTpl').value);
  if(S.view==='home')S.view='dash';
  RESET=1;closeAll();render();
  if(migratedName)toast('“'+targetPar.name+'” jadi Parent Project · aktivitas lama dipindah ke “'+migratedName+'”');
  else if(promoted)toast('“'+targetPar.name+'” otomatis menjadi Parent Project');
};
if($('#piParentProj'))$('#piParentProj').addEventListener('change',()=>{
  if($('#piWeightWrap'))$('#piWeightWrap').hidden=!$('#piParentProj').value;
});
$("#infoProj").onclick=()=>{
  const p=proj();if(!p)return;
  const par=isParent(p),ch=parentOf(p);
  if($('#piKindBanner')){
    $('#piKindBanner').innerHTML=par
      ?`<b>Parent Project</b> · Menampung ${childrenOf(p.id).length} Child Project. Periode dan overall progress dihitung otomatis.`
      :ch?`<b>Child Project</b> · Bagian dari Parent Project <b>${esc(ch.name)}</b>.`:`<b>Proyek Tunggal</b> · Klik tombol <b>+</b> di bawah Project ID atau header untuk menambah Child Project.`;
  }
  $("#piName").value=p.name||"";
  $("#piProjId").value=p.projectId||"";
  $("#piCrId").value=p.crId||"";
  $("#piPrio").value=p.prio||"";
  if($("#piPic"))$("#piPic").value=p.pic||"";
  if($("#piHierRow")){
    $('#piHierRow').hidden=par;
    if($('#piRelAdv'))$('#piRelAdv').open=false;
    if(!par){
      fillParentSelect($('#piParentProj'),p.id,'(Tidak ada — Proyek Tunggal)');
      $('#piParentProj').value=ch?ch.id:'';
      if($('#piWeightWrap'))$('#piWeightWrap').hidden=!ch;
      if($('#piWeight'))$('#piWeight').value=p.weight!=null&&p.weight!==''?String(p.weight):'';
    }
  }
  $("#piDesc").value=p.desc||"";
  $("#piNotes").value=p.notes||"";
  $("#piErr").textContent="";
  $("#ovProjInfo").classList.add("on");
  $("#piName").focus();
};
$("#savePi").onclick=()=>{
  const p=proj();if(!p)return;
  const name=$("#piName").value.trim();if(!name)return $("#piErr").textContent="Isi nama proyek dulu.";
  {const nc=normalizeCrId($("#piCrId").value),o=crOwner(nc,p.id);if(o)return $("#piErr").textContent="CR ID "+nc+" sudah dipakai proyek \""+o.name+"\". CR ID harus unik."}
  const oldParent=isChild(p)?p.parentId:'';
  if(!isParent(p)&&$('#piParentProj')){
    const np=$('#piParentProj').value;
    const wRaw=$('#piWeight')?$('#piWeight').value.trim():'',wNum=wRaw===''?null:parseFloat(wRaw);
    if(np&&wRaw!==''&&(isNaN(wNum)||wNum<0))return $("#piErr").textContent="Bobot harus angka >= 0.";
    if(np&&np!==p.id){p.kind='child';p.parentId=np;if(wNum!=null&&!isNaN(wNum))p.weight=wNum;else delete p.weight}
    else{p.kind='standalone';p.parentId='';delete p.weight}
  }
  if(oldParent&&oldParent!==p.parentId)normalizeParentKind(oldParent);
  p.name=name;
  p.projectId=normalizeProjectId($("#piProjId").value,isChild(p),false);
  p.crId=normalizeCrId($("#piCrId").value);
  p.prio=$("#piPrio").value;
  if($("#piPic"))p.pic=$("#piPic").value.trim();
  p.desc=$("#piDesc").value.trim();
  p.notes=$("#piNotes").value.trim();
  closeAll();render();toast("Info proyek disimpan");
};
let pendingParentDelId=null;
$("#delProj").onclick=()=>{
  const p=proj(); if(!confirmDel(p))return;
};
let armed=null;
const delRq=()=>!!(window.ROLE&&!ROLE.isAdm()&&!ROLE.state.legacy);   // bukan admin: hanya boleh mengajukan
const delLabel=()=>delRq()?"Ajukan penghapusan":"Hapus proyek";
function executeDeleteProject(p,cascadeChildren){
  if(!p)return;
  const oldParent=isChild(p)?p.parentId:'';
  const kids=isParent(p)?childrenOf(p.id):[];
  if(isParent(p)&&kids.length){
    if(cascadeChildren){
      kids.forEach(c=>{
        S.tasks=S.tasks.filter(t=>t.pid!==c.id);
        S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===c.id));
        S.projects=S.projects.filter(x=>x.id!==c.id);
        if(!delRq()){cloudDelete(c.id);if(typeof setAdminCode==='function')setAdminCode(c.id,'');}
      });
    }else{
      kids.forEach(c=>{c.kind='standalone';c.parentId='';delete c.weight});
    }
  }
  S.tasks=S.tasks.filter(t=>t.pid!==p.id);S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===p.id));S.projects=S.projects.filter(x=>x.id!==p.id);
  if(oldParent)normalizeParentKind(oldParent);
  if(!delRq()){cloudDelete(p.id);if(typeof setAdminCode==='function')setAdminCode(p.id,'');}
  S.view='home';
  render();
}
function renderDelKidList(el,kids){
  if(!el)return;
  el.innerHTML=kids.map(k=>{
    const lk=!!(LK[k.id]&&LK[k.id].locked);
    const tc=lk?null:S.tasks.filter(t=>t.pid===k.id&&t.type!=='phase').length;
    const meta=[k.key||'',lk?'Terkunci':(tc+' aktivitas')].filter(Boolean).join(' · ');
    return `<li><span class="del-kid-name">${esc(k.name||'Tanpa nama')}</span><span class="del-kid-meta">${esc(meta)}</span></li>`;
  }).join('');
}
function syncParentDelModal(){
  const p=S.projects.find(x=>x.id===pendingParentDelId);
  const kids=p?childrenOf(p.id):[];
  const cascade=!!document.querySelector('#pdelChoices input[name="pdelMode"][value="cascade"]:checked');
  document.querySelectorAll('#pdelChoices .del-choice').forEach(lbl=>{
    const inp=lbl.querySelector('input');
    lbl.classList.toggle('is-selected',!!(inp&&inp.checked));
  });
  const warnEl=$('#pdelWarn'),btn=$('#pdelGo');
  if(warnEl){
    warnEl.hidden=!cascade;
    if(cascade)warnEl.textContent=`Perhatian: Parent "${p?p.name:''}" dan ${kids.length} Child Project di atas beserta seluruh aktivitas, risiko, dan versinya akan dihapus permanen.`;
  }
  if(btn){
    btn.textContent=cascade?`Hapus Parent & ${kids.length} Child`:'Hapus Parent & Lepas Child';
    btn.classList.toggle('danger-solid',cascade);
  }
}
function confirmDel(p){
  if(!p)return false;
  if(isParent(p)&&childrenOf(p.id).length>0&&!(delRq()&&SYNCED[p.id]!==undefined)){
    const kids=childrenOf(p.id);
    pendingParentDelId=p.id;
    if($('#pdelLead'))$('#pdelLead').textContent=`Parent Project "${p.name||'Tanpa nama'}" membawahi ${kids.length} Child Project. Tentukan nasib Child Project sebelum menghapus Parent.`;
    if($('#pdelKidCount'))$('#pdelKidCount').textContent=`${kids.length} proyek`;
    renderDelKidList($('#pdelKidList'),kids);
    const def=document.querySelector('#pdelChoices input[name="pdelMode"][value="detach"]');
    if(def)def.checked=true;
    syncParentDelModal();
    if(typeof closeMore==='function')closeMore();
    closeAll();
    if($('#ovParentDel'))$('#ovParentDel').classList.add('on');
    return false;
  }
  const b=$("#delProj");
  if(armed!==p.id){armed=p.id;b.textContent=delRq()?"Klik lagi untuk ajukan":"Klik lagi untuk hapus";b.classList.add("danger");setTimeout(()=>{armed=null;b.textContent=delLabel();b.classList.remove("danger")},3000);return false}
  armed=null;b.textContent=delLabel();b.classList.remove("danger");
  if(delRq()&&SYNCED[p.id]!==undefined){ROLE.requestDelete(p);return false}   // sudah ada di server: kirim permintaan ke admin
  executeDeleteProject(p,false);
  return true;
}
if($('#pdelChoices'))$('#pdelChoices').addEventListener('change',syncParentDelModal);
if($('#pdelGo'))$('#pdelGo').onclick=()=>{
  const p=S.projects.find(x=>x.id===pendingParentDelId);pendingParentDelId=null;
  const cascade=!!document.querySelector('#pdelChoices input[name="pdelMode"][value="cascade"]:checked');
  closeAll();
  if(p){
    executeDeleteProject(p,cascade);
    toast(cascade?'Parent Project & seluruh Child Project dihapus.':'Parent Project dihapus. Child Project tetap aman sebagai Proyek Tunggal.');
  }
};
function closeAll(){document.querySelectorAll(".ov").forEach(o=>o.classList.remove("on"));if(window.rcHideImpact)window.rcHideImpact(true)}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeAll);
document.querySelectorAll(".ov").forEach(o=>o.addEventListener("mousedown",e=>{if(e.target===o)closeAll()}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAll();if(e.key==="Enter"&&e.target.closest&&e.target.closest("#ovTask")&&e.target.tagName==="INPUT")$("#saveTask").click();if(e.key==="Enter"&&e.target.id==="pName")$("#savePj").click();if(e.key==="Enter"&&e.target.classList.contains("card"))openTask(e.target.dataset.id)});

/* klik & navigasi hierarki */
$("#addTask").onclick=()=>openTask();
if($('#backParentBtn'))$('#backParentBtn').onclick=()=>{const par=parentOf(proj());if(par){S.cur=par.id;RESET=1;S.view='dash';render()}};
document.querySelector(".crumb").onclick=e=>{
  const a=e.target.closest("[data-crumb]");if(!a)return;
  e.preventDefault();
  const c=a.dataset.crumb;
  if(c==='home'){S.view='home';render()}
  else{S.cur=c;RESET=1;S.view='dash';render()}
};
document.querySelector(".tabs").onclick=e=>{const b=e.target.closest(".tab");if(b){S.view=b.dataset.v;render()}};
$("#projects").onclick=e=>{
  const addc=e.target.closest("[data-add-child]");
  if(addc){e.stopPropagation();openNewProjectModal('child',addc.dataset.addChild);return}
  const stg=e.target.closest("[data-sidetog]");
  if(stg){S.sideCollapsed=S.sideCollapsed||{};S.sideCollapsed[stg.dataset.sidetog]=!S.sideCollapsed[stg.dataset.sidetog];$('#projects').innerHTML=sideHTML();save();return}
  if(e.target.closest("[data-home]")){S.view='home';render();return}
  const b=e.target.closest("[data-p]");if(b){const sw=S.cur!==b.dataset.p||['params','home','admin'].includes(S.view);S.cur=b.dataset.p;RESET=1;if(sw)S.view='dash';render()}
};
$("#view").onclick=e=>{if(DRAG||e.target.closest('input,select,.gr,.bk-cb,#bulkBar,.rk-ind,.rk-tk-link'))return;
  if(e.target.closest('#bulkToggle')){if(typeof toggleBulkMode==='function')toggleBulkMode();return}
  const kbm=e.target.closest('[data-kbmob]');if(kbm){KB_MOB_COL=kbm.dataset.kbmob;return renderLite()}
  const qp=e.target.closest('[data-qp]');
  if(qp){
    e.stopPropagation();
    const tk=S.tasks.find(x=>x.id===qp.dataset.qp);if(!tk)return;
    try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(tk.pid)){toast('Mode lihat saja. Minta akses edit ke admin atau buat proyek baru.');return}}catch(_){}
    if(typeof window.rcOpenQuickProg==='function')return window.rcOpenQuickProg(tk.id);
    return openTask(tk.id);
  }
  if(e.target.closest('#ovAddChild')){const p=proj();if(p&&!isChild(p))openNewProjectModal('child',p.id);return}
  if(e.target.closest('#pdAddChild')){const p=proj();if(p&&!isChild(p))openNewProjectModal('child',p.id);return}
  const pdo=e.target.closest('[data-pdopen]');if(pdo){S.cur=pdo.dataset.pdopen;RESET=1;S.view='dash';return render()}
  const pdg=e.target.closest('[data-pdgantt]');if(pdg){S.cur=pdg.dataset.pdgantt;RESET=1;S.view='timeline';return render()}
  const pdp=e.target.closest('[data-pdprint]');if(pdp){return openPrintModal('child',pdp.dataset.pdprint)}
  const ptog=e.target.closest('[data-ptog]');if(ptog){S.collapsed=S.collapsed||{};const k='__pg_'+ptog.dataset.ptog;S.collapsed[k]=!S.collapsed[k];return render()}
  const ctog=e.target.closest('[data-ctog]');if(ctog){S.collapsed=S.collapsed||{};const k='__cg_'+ctog.dataset.ctog;S.collapsed[k]=!S.collapsed[k];return render()}
  if(e.target.closest('#colAllChildren')){S.collapsed=S.collapsed||{};const pid=proj().id,ks=childrenOf(pid).map(c=>'__cg_'+c.id),any=!S.collapsed['__pg_'+pid]&&ks.some(k=>!S.collapsed[k]);if(!any)S.collapsed['__pg_'+pid]=false;ks.forEach(k=>S.collapsed[k]=any);return render()}
  const och=e.target.closest('[data-open-child]');if(och){S.cur=och.dataset.openChild;RESET=1;S.view='dash';return render()}
  const cgt=e.target.closest('[data-cg-task]');if(cgt&&cgt.dataset.cgPid){
    if(e.target.closest('[data-tog]')){const tg2=e.target.closest('[data-tog]');S.collapsed[tg2.dataset.tog]=!S.collapsed[tg2.dataset.tog];return render()}
    S.cur=cgt.dataset.cgPid;RESET=1;S.view='timeline';render();
    if(!LOCKED())openTask(cgt.dataset.cgTask);
    return;
  }
  const add=e.target.closest("[data-add]"); if(add)return openTask(null,add.dataset.add);
  const tg=e.target.closest('[data-tog]'); if(tg){S.collapsed[tg.dataset.tog]=!S.collapsed[tg.dataset.tog];return render()}
  const z=e.target.closest('[data-z]'); if(z){S.zoom=z.dataset.z;S.fitAll=false;RESET=1;return render()}
  if(e.target.closest('#fitAll')){S.fitAll=!S.fitAll;RESET=1;return render()}
  const mt=e.target.closest('[data-mobtl]'); if(mt){S.mobTl=mt.dataset.mobtl;RESET=0;return render()}
  if(e.target.closest('#lwBtn')){const c=curLW();if(c>260){S.lw0=c;S.lw=220}else S.lw=S.lw0>260?S.lw0:defLW();RESET=0;return render()}
  if(e.target.closest('#goToday')){if(S.fitAll){S.fitAll=false;RESET=1;render();return}const bx=$('#tl');bx.scrollLeft=Math.max(0,TX-Math.max(60,bx.clientWidth-curLW())/3);return}
  if(e.target.closest('#critBtn')){S.crit=!S.crit;return render()}
  if(e.target.closest('#colAll')){const ph=tasks().filter(t=>t.type==='phase'),any=ph.some(p=>!S.collapsed[p.id]);ph.forEach(p=>S.collapsed[p.id]=any);return render()}
  const el=e.target.closest("[data-id]"); if(el)openTask(el.dataset.id);
};
$('#view').addEventListener('input',e=>{if(e.target&&e.target.id==='pdQ'){PDQ=e.target.value;if(isParent(proj()))parentDash(proj())}});
$('#view').addEventListener('change',e=>{if(e.target&&e.target.id==='pdF'){PDF=e.target.value;if(isParent(proj()))parentDash(proj())}});

/* ===== susun ulang baris, ubah lebar tabel, geser grafik ===== */
let ROWS=[];
const byOrd=(x,y)=>(x.ord!=null?x.ord:x.num)-(y.ord!=null?y.ord:y.num);
const maxOrd=()=>tasks().reduce((m,t)=>Math.max(m,t.ord!=null?t.ord:t.num),0);
const defLW=()=>{const b=(S.zoom||'day')==='day'?680:550;return innerWidth<=1100?Math.min(b,Math.max(300,Math.round(innerWidth*.4))):b};
function ROWH(){return innerWidth<=760||(innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight)?54:32}
const isMobLS=()=>innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight;
const curLW=()=>{
  const mt=['split','chart','list'].includes(S.mobTl)?S.mobTl:'split';
  const parMode=(typeof isParent==='function'&&typeof proj==='function'&&isParent(proj()));
  const chW=parMode?62:38;
  if(isMobLS())return mt==='chart'?chW:mt==='list'?Math.max(300,($('#view')?.clientWidth||innerWidth)-24):Math.round(Math.max(parMode?220:200,Math.min(parMode?296:280,innerWidth*.36)));
  if(innerWidth<=760)return mt==='chart'?chW:mt==='list'?Math.max(260,($('#view')?.clientWidth||innerWidth)-24):Math.round(Math.max(parMode?176:154,Math.min(parMode?210:182,innerWidth*(parMode?.48:.44))));
  return Math.round(S.lw!=null?S.lw:defLW());
};
const lvl=w=>w>=640?'l3':w>=500?'l2':w>=300?'l1':'l0';

function hier(){
  const ord=tasks().sort(byOrd),ph=new Set(ord.filter(x=>x.type==='phase').map(x=>x.id));
  const top=ord.filter(x=>!x.parent||!ph.has(x.parent)),kids={};
  ord.filter(x=>x.parent&&ph.has(x.parent)).forEach(x=>(kids[x.parent]=kids[x.parent]||[]).push(x));
  return{top,kids};
}
function moveTask(id,parent,beforeId){
  const t=S.tasks.find(x=>x.id===id);if(!t)return;
  const{top,kids}=hier(),np=t.type==='phase'?'':(parent||'');
  const out=top.indexOf(t);if(out>=0)top.splice(out,1);else if(kids[t.parent]){const k=kids[t.parent];k.splice(k.indexOf(t),1)}
  const list=np?(kids[np]=kids[np]||[]):top;
  let i=beforeId?list.findIndex(x=>x.id===beforeId):-1;if(i<0)i=list.length;
  list.splice(i,0,t);t.parent=np;if(np)S.collapsed[np]=false;
  let k=0;top.forEach(x=>{x.ord=++k;(kids[x.id]||[]).forEach(c=>c.ord=++k)});
}
function nudge(id,dir){
  const t=S.tasks.find(x=>x.id===id);if(!t)return;
  const{top,kids}=hier(),sib=top.includes(t)?top:(kids[t.parent]||[]),i=sib.indexOf(t),j=i+dir;
  if(i<0||j<0||j>=sib.length)return;
  moveTask(id,t.parent,dir<0?sib[j].id:(sib[j+1]?sib[j+1].id:null));
  render();const g=document.querySelector(`[data-gr='${id}']`);if(g)g.focus();
}
$('#view').addEventListener('keydown',e=>{
  const g=e.target.closest&&e.target.closest('.gr');if(!g)return;
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();nudge(g.dataset.gr,e.key==='ArrowUp'?-1:1)}
});

$('#view').addEventListener('pointerdown',e=>{
  const g=e.target.closest('.gr');if(!g||e.button)return;
  const t=S.tasks.find(x=>x.id===g.dataset.gr),box=$('#tl'),rowsEl=box&&box.querySelector('.rows');if(!t||!rowsEl)return;
  e.preventDefault();
  const RH=ROWH(),isPh=t.type==='phase',rowEls=[...rowsEl.querySelectorAll(':scope > .tl-row:not(.addrow)')];
  const mine=new Set([t.id]);if(isPh)ROWS.forEach(r=>{if(r.t.parent===t.id)mine.add(r.t.id)});
  const ghost=document.createElement('div');ghost.className='dragghost';document.body.appendChild(ghost);
  const line=document.createElement('div');line.className='dropline';rowsEl.appendChild(line);
  let tgt=null,moved=false,cy=e.clientY,dead=false;
  const isTopRow=r=>!r.t.parent||!ROWS.some(x=>x.t.id===r.t.parent);
  const calc=y=>{
    const rel=y-rowsEl.getBoundingClientRect().top,n=ROWS.length;
    if(rel>=n*RH)return{parent:'',before:null,line:n,di:0,hint:'Jadikan aktivitas utama, di paling bawah'};
    const i=Math.max(0,Math.floor(rel/RH)),f=Math.max(0,rel-i*RH)/RH,r=ROWS[i],rt=r.t;
    if(mine.has(rt.id))return null;
    if(isPh){
      const head=isTopRow(r)?r:ROWS.find(x=>x.t.id===rt.parent),hi=ROWS.indexOf(head);
      let li=hi;while(li+1<n&&ROWS[li+1].t.parent===head.t.id)li++;
      if(mine.has(head.t.id))return null;
      if((rel-hi*RH)/((li-hi+1)*RH)<.5)return{parent:'',before:head.t.id,line:hi,di:0,hint:'Pindah ke sebelum fase “'+head.t.title+'”'};
      const nx=ROWS.slice(li+1).find(isTopRow);
      return{parent:'',before:nx?nx.t.id:null,line:li+1,di:0,hint:'Pindah ke sesudah fase “'+head.t.title+'”'};
    }
    if(rt.type==='phase'){
      if(f<.3)return{parent:'',before:rt.id,line:i,di:0,hint:'Jadikan aktivitas utama, sebelum “'+rt.title+'”'};
      return{parent:rt.id,before:null,into:i,hint:'Masukkan ke fase “'+rt.title+'”'};
    }
    const par=rt.parent&&ROWS.some(x=>x.t.id===rt.parent)?rt.parent:'',pt=par?ROWS.find(x=>x.t.id===par).t:null;
    if(f<.5)return{parent:par,before:rt.id,line:i,di:par?26:0,hint:par?'Di dalam fase “'+pt.title+'”':'Jadikan aktivitas utama'};
    const norm=x=>x.t.parent&&ROWS.some(z=>z.t.id===x.t.parent)?x.t.parent:'';
    const nx=ROWS.slice(i+1).find(x=>norm(x)===par&&!mine.has(x.t.id));
    return{parent:par,before:nx?nx.t.id:null,line:i+1,di:par?26:0,hint:par?'Di dalam fase “'+pt.title+'”':'Jadikan aktivitas utama'};
  };
  const paint=(x,y)=>{
    ghost.style.left=x+14+'px';ghost.style.top=y+14+'px';
    rowEls.forEach(el=>el.classList.remove('into'));
    tgt=calc(y);
    if(!tgt){line.style.display='none';ghost.innerHTML=esc(t.title)+'<small>Lepas di sini = tidak berubah</small>';return}
    ghost.innerHTML=esc(t.title)+'<small>'+esc(tgt.hint)+'</small>';
    if(tgt.into!=null){line.style.display='none';rowEls[tgt.into].classList.add('into')}
    else{line.style.display='';line.style.top=tgt.line*RH-1+'px';line.style.setProperty('--di',tgt.di+'px')}
  };
  const tick=setInterval(()=>{if(!moved)return;const r=box.getBoundingClientRect(),hh=box.querySelector('.tl-head').offsetHeight,top=r.top+hh+28,bot=r.bottom-28;
    if(cy<top)box.scrollTop-=Math.min(18,(top-cy)/2+2);else if(cy>bot)box.scrollTop+=Math.min(18,(cy-bot)/2+2)},16);
  const x0=e.clientX,y0=e.clientY;
  const mv=ev=>{cy=ev.clientY;
    if(!moved){if(Math.hypot(ev.clientX-x0,ev.clientY-y0)<4)return;moved=true;document.body.style.cursor='grabbing';
      rowEls.forEach((el,i)=>{if(mine.has(ROWS[i].t.id))el.classList.add('dragging')})}
    paint(ev.clientX,ev.clientY)};
  const end=ok=>{
    clearInterval(tick);g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',cancel);document.removeEventListener('keydown',key,true);
    ghost.remove();line.remove();document.body.style.cursor='';rowEls.forEach(el=>el.classList.remove('dragging','into'));
    if(moved){DRAG=1;setTimeout(()=>DRAG=0)}
    if(ok&&moved&&tgt){moveTask(t.id,tgt.parent,tgt.before);if(tgt.parent){const p=S.tasks.find(x=>x.id===tgt.parent);if(p)toast('Dipindahkan ke fase “'+p.title+'”')}render()}};
  const up=()=>end(!dead),cancel=()=>end(false),key=ev=>{if(ev.key==='Escape'){dead=true;ev.stopPropagation();end(false)}};
  g.setPointerCapture(e.pointerId);
  g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',cancel);document.addEventListener('keydown',key,true);
  ghost.style.display='none';
  const show=ev=>{ghost.style.display='';g.removeEventListener('pointermove',show)};g.addEventListener('pointermove',show);
});

/* seret batas tabel */
$('#view').addEventListener('pointerdown',e=>{
  const L=e.target.closest&&e.target.closest('.tl-left');
  if(!L||e.button||innerWidth<=760||e.target!==L||e.clientX<L.getBoundingClientRect().right-7)return;
  const box=$('#tl'),inEl=box.querySelector('.tl-in'),x0=e.clientX,w0=curLW(),max=Math.max(240,$('#view').clientWidth-150);
  let w=w0;e.preventDefault();L.setPointerCapture(e.pointerId);box.classList.add('rsz');
  const mv=ev=>{w=Math.round(Math.max(170,Math.min(max,w0+ev.clientX-x0)));inEl.style.setProperty('--lw',w+'px');inEl.classList.remove('l0','l1','l2','l3');inEl.classList.add(lvl(w))};
  const up=()=>{L.removeEventListener('pointermove',mv);L.removeEventListener('pointerup',up);L.removeEventListener('pointercancel',up);box.classList.remove('rsz');
    DRAG=1;setTimeout(()=>DRAG=0);if(w!==w0){S.lw=w;render()}};
  L.addEventListener('pointermove',mv);L.addEventListener('pointerup',up);L.addEventListener('pointercancel',up);
});
$('#view').addEventListener('dblclick',e=>{
  const L=e.target.closest&&e.target.closest('.tl-left');
  if(L&&e.target===L&&innerWidth>760&&e.clientX>=L.getBoundingClientRect().right-7){const c=curLW();if(c>260){S.lw0=c;S.lw=220}else S.lw=S.lw0>260?S.lw0:defLW();RESET=0;render()}
});

/* geser grafik dengan klik-tahan pada area kosong */
$('#view').addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button)return;
  const tl=e.target.closest&&e.target.closest('#tl');
  if(!tl||e.target.closest('.bar,.ms,.ml,.sum,.tl-left,.gr,input,select,button'))return;
  if(!e.target.closest('.tl-track,.tl-days,.rows'))return;
  const x0=e.clientX,y0=e.clientY,sl=tl.scrollLeft,st=tl.scrollTop;let moved=false;
  const mv=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;
    if(!moved){if(Math.hypot(dx,dy)<4)return;moved=true;tl.classList.add('pan');tl.setPointerCapture(e.pointerId)}
    tl.scrollLeft=sl-dx;tl.scrollTop=st-dy};
  const up=()=>{tl.removeEventListener('pointermove',mv);tl.removeEventListener('pointerup',up);tl.removeEventListener('pointercancel',up);tl.classList.remove('pan');if(moved){DRAG=1;setTimeout(()=>DRAG=0)}};
  tl.addEventListener('pointermove',mv);tl.addEventListener('pointerup',up);tl.addEventListener('pointercancel',up);
});

/* seret kartu antar kolom */
let dragId=null;
$("#view").addEventListener("dragstart",e=>{const c=e.target.closest(".card");if(!c)return;dragId=c.dataset.id;c.classList.add("drag");e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",dragId)}catch(_){}});
$("#view").addEventListener("dragend",e=>{dragId=null;document.querySelectorAll(".drag,.over").forEach(x=>x.classList.remove("drag","over"))});
$("#view").addEventListener("dragover",e=>{const c=e.target.closest(".col");if(c&&dragId){e.preventDefault();document.querySelectorAll(".over").forEach(x=>x!==c&&x.classList.remove("over"));c.classList.add("over")}});
$("#view").addEventListener("drop",e=>{
  const c=e.target.closest(".col"); if(!c||!dragId)return; e.preventDefault();
  const t=S.tasks.find(x=>x.id===dragId); if(t&&t.stat!==c.dataset.s){rcApplyStat(t,c.dataset.s);render()}
});
/* --- Beranda: klik, ketik, pilih --- */
$('#goHome').onclick=()=>{S.view='home';render()};
$('#addProjHome').onclick=()=>$('#addProj').click();
$('#view').addEventListener('click',e=>{
  if(S.view!=='home')return;
  if(e.target.closest('#bnEmptyNew,#rcEmptyNew')){e.preventDefault();$('#addProj').click();return}
  const bnAdd=e.target.closest('[data-bnaddchild]');
  if(bnAdd){e.preventDefault();e.stopPropagation();openNewProjectModal('child',bnAdd.dataset.bnaddchild);return}
  const pin=e.target.closest('[data-bnpin]');
  if(pin){const p=S.projects.find(x=>x.id===pin.dataset.bnpin);if(p){if(p.pin)delete p.pin;else p.pin=true;render()}return}
  const f=e.target.closest('[data-bnf]');if(f){const k=f.dataset.bnf,hp=bnP();hp.f=(f.dataset.kpi&&hp.f===k&&k!=='all')?'all':k;render();if(f.dataset.kpi){const tl=$('.bn-tool');if(tl)tl.scrollIntoView({behavior:'smooth',block:'start'})}return}
  const m=e.target.closest('[data-bnm]');if(m){bnP().mode=m.dataset.bnm;render();return}
  const rr=e.target.closest('[data-bnr]');if(rr){S.cur=rr.dataset.bnr;RESET=1;S.view='risk';render();return}
  const t=e.target.closest('[data-bnt]');if(t){bnOpen(t.dataset.bnp,t.dataset.bnt);return}
  const bnRest=e.target.closest('[data-bnrestore]');
  if(bnRest){e.preventDefault();e.stopPropagation();if(typeof toggleArchiveProject==='function')toggleArchiveProject(bnRest.dataset.bnrestore,true);return}
  const o=e.target.closest('[data-bnopen]');if(o){e.preventDefault();bnOpen(o.dataset.bnopen);return}
  if(e.target.closest('[data-bnclear]')){bnQ='';bnP().f='all';render()}
});
$('#view').addEventListener('keydown',e=>{
  if(S.view!=='home')return;
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-bnopen]')){e.preventDefault();bnOpen(e.target.dataset.bnopen)}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-kpi]')){e.preventDefault();e.target.click()}
});
$('#view').addEventListener('input',e=>{if(S.view==='home'&&e.target.id==='bnq'){bnQ=e.target.value;const r=$('#bnres');if(r){r.innerHTML=bnRes();if(typeof bindIdInputs==='function')bindIdInputs(r);if(window.ROLE&&typeof ROLE.paint==='function')ROLE.paint()}}});
$('#view').addEventListener('change',e=>{if(S.view==='home'&&e.target.id==='bnsort'){bnP().sort=e.target.value;render()}});
/* --- isian inline Beranda: simpan tanpa menggambar ulang (fokus & Tab aman) --- */
$('#view').addEventListener('focusout',e=>{
  if(S.view!=='home')return;
  const inp=e.target.closest&&e.target.closest('[data-crf]');if(!inp)return;
  const tr=inp.closest('[data-crp]'),p=tr&&S.projects.find(x=>x.id===tr.dataset.crp);if(!p)return;
  const f=inp.dataset.crf;
  let val=inp.value.trim();
  if(f==='projectId')val=normalizeProjectId(val,isChild(p),false);else if(f==='crId')val=normalizeCrId(val);
  if(val===(p[f]||''))return;
  if(f==='crId'&&val){
    const o=crOwner(val,p.id);
    if(o){toast('CR ID '+val+' sudah dipakai proyek "'+o.name+'". CR ID harus unik.');inp.value=p.crId||'';inp.closest('label').classList.add('dup');return}
  }
  p[f]=val;inp.value=val;
  const lb=inp.closest('label');if(lb&&(f==='projectId'||f==='crId')){lb.classList.toggle('miss',!val);lb.classList.remove('dup')}
  const w=tr.querySelector('.bn-warn');if(w)w.innerHTML=bnWarn(p);
  save();
});
$('#view').addEventListener('keydown',e=>{
  if(S.view==='home'&&e.key==='Enter'&&e.target.matches&&e.target.matches('[data-crf]')){e.preventDefault();e.target.blur()}
});
/* ===== Fitur tambahan: undo/redo, filter PIC, template, mode gelap, cetak ===== */
var H=[],HR=[],HL,HX=0,HP_PREV={},HP_REDO={};
function _rcClone(v){return typeof structuredClone==='function'?structuredClone(v):JSON.parse(JSON.stringify(v))}
function _inProjView(){return !!(S&&S.cur&&S.view&&S.view!=='home'&&S.view!=='admin'&&S.view!=='params')}
function _projSnap(pid){return{tasks:S.tasks.filter(t=>t.pid===pid),meta:S.projects.find(p=>p.id===pid)||null}}
function _applyProjSnap(pid,snap){
  const tasks=Array.isArray(snap)?snap:(snap&&Array.isArray(snap.tasks)?snap.tasks:[]);
  S.tasks=S.tasks.filter(t=>t.pid!==pid).concat(_rcClone(tasks));
  if(snap&&!Array.isArray(snap)&&snap.meta){
    const idx=S.projects.findIndex(p=>p.id===pid);
    if(idx>=0)S.projects[idx]=_rcClone(snap.meta);
  }
}
function hist(){
  if(!S||!S.tasks)return;
  const pid=S.cur;
  if(pid){
    const pj=JSON.stringify(_projSnap(pid));
    if(HX||HP_PREV[pid]===undefined){HP_PREV[pid]=pj}
    else if(pj!==HP_PREV[pid]){
      try{if(window.RencalaPatch&&window.RencalaPatch.pushProjectUndo)window.RencalaPatch.pushProjectUndo(pid,JSON.parse(HP_PREV[pid]))}catch(_){}
      HP_REDO[pid]=[];
      HP_PREV[pid]=pj;
    }
  }
  const j=JSON.stringify([S.tasks,S.projects]);if(HL===undefined||HX){HL=j;return}if(j===HL)return;H.push(HL);if(H.length>50)H.shift();HR=[];HL=j;
}
function undo(re){
  if(_inProjView()&&window.RencalaPatch&&window.RencalaPatch.popProjectUndo){
    const pid=S.cur,curSnap=_projSnap(pid);
    if(!re){
      const prev=window.RencalaPatch.popProjectUndo(pid);
      if(prev){
        (HP_REDO[pid]=HP_REDO[pid]||[]).push(_rcClone(curSnap));
        _applyProjSnap(pid,prev);
        HP_PREV[pid]=JSON.stringify(_projSnap(pid));
        H=[];HR=[];HL=JSON.stringify([S.tasks,S.projects]);
        HX=1;try{render()}finally{HX=0}
        return toast('Dibatalkan di proyek ini');
      }
    }else{
      const rlist=HP_REDO[pid];
      if(rlist&&rlist.length){
        const next=rlist.pop();
        window.RencalaPatch.pushProjectUndo(pid,curSnap);
        _applyProjSnap(pid,next);
        HP_PREV[pid]=JSON.stringify(_projSnap(pid));
        H=[];HR=[];HL=JSON.stringify([S.tasks,S.projects]);
        HX=1;try{render()}finally{HX=0}
        return toast('Diulang di proyek ini');
      }
    }
    return toast('Tidak ada yang bisa '+(re?'diulang':'dibatalkan')+' di proyek ini');
  }
  const a=re?HR:H,b=re?H:HR;if(!a.length)return toast('Tidak ada yang bisa '+(re?'diulang':'dibatalkan'));b.push(HL);const j=a.pop();[S.tasks,S.projects]=JSON.parse(j);HP_PREV={};HP_REDO={};HX=1;try{render()}finally{HX=0}toast(re?'Diulang':'Dibatalkan');
}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&/^[zy]$/i.test(e.key)&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();undo(e.key.toLowerCase()==='y'||e.shiftKey)}});
const TPL={app:[['Perencanaan',[['Kickoff dan kebutuhan',0,3],['Desain UI',3,5]]],['Pengembangan',[['Frontend',8,10],['Backend',8,12]]],['Pengujian',[['UAT',20,5],['Perbaikan bug',25,4]]],['Rilis',[['Rilis ke toko aplikasi',30,0]]]],event:[['Persiapan',[['Konsep dan anggaran',0,4],['Venue dan vendor',4,6]]],['Promosi',[['Materi kreatif',6,5],['Kampanye media sosial',11,10]]],['Hari-H',[['Setup lokasi',21,1],['Event berlangsung',22,0]]],['Evaluasi',[['Laporan akhir',24,3]]]]};
/* Template siklus CR: [no urut, judul, durasi hari kerja, predecessor (no urut, dipisah koma)]. Durasi 0 = milestone. */
const CRT=[
 ['Requirement Gathering',[[1,'CR Form create',3,''],[2,'Review dan persetujuan CR',2,'1']]],
 ['Architecture',[[3,'Pengajuan ARF Form (Architecture Review Forum)',2,'2'],[4,'Pelaksanaan ARF dan Notulen ARF',2,'3']]],
 ['FSD',[[5,'Penyusunan FSD',5,'4'],[6,'Review dan persetujuan FSD',2,'5']]],
 ['TSD',[[7,'Penyusunan TSD',4,'6'],[8,'Review dan persetujuan TSD',2,'7']]],
 ['Development',[[9,'Coding',10,'8'],[10,'Unit test dan perbaikan',3,'9'],[11,'Code review dan impact analysis',2,'10'],[12,'Delivery Form',1,'11']]],
 ['SIT',[[13,'Penyusunan Testing Management Plan (TMP)',2,'8'],[14,'Persiapan skenario dan data SIT',3,'8'],[15,'Eksekusi SIT',5,'12,13,14'],[16,'Perbaikan defect SIT',3,'15'],[17,'Performance test dan BA Performance (jika diperlukan)',3,'15'],[18,'Berita Acara SIT (BA SIT)',1,'16,17']]],
 ['UAT',[[19,'Eksekusi UAT',5,'18'],[20,'Perbaikan defect UAT',3,'19'],[21,'Berita Acara UAT (BA UAT)',1,'20'],[22,'Sign-off UAT',0,'21']]],
 ['Deployment Preparation',[[23,'Promotion Process (PP) / code versioning',2,'22'],[24,'Application Operations Document (AOD)',3,'22'],[25,'Deployment Management Plan (DMP) Form',2,'22'],[26,'CISO Security Control Checklist',2,'22'],[27,'Application Manual (AM)',3,'22']]],
 ['PTR',[[28,'Pengajuan dan persetujuan PTR',3,'23,24,25,26,27']]],
 ['Deployment',[[29,'Deployment ke produksi',1,'28'],[30,'Verifikasi pasca-deployment',1,'29'],[31,'CR selesai',0,'30']]]
];
/* Template SDLC: fase dan draft aktivitas, bisa diubah setelah proyek dibuat. */
const SDLCT=[
 ['Requirement Analysis',[[1,'Create CR Form',3,''],[2,'CR Form disetujui',0,'1']]],
 ['Development',[[3,'FSD',5,'2'],[4,'TSD',4,'3'],[5,'Development',10,'4'],[6,'Internal Testing',3,'5'],[7,'Development selesai',0,'6']]],
 ['Testing',[[8,'SIT',5,'7'],[9,'UAT',5,'8'],[10,'Security Testing (SAST, DAST, Pentest)',8,'8'],[11,'Testing selesai',0,'9,10']]],
 ['Deployment',[[12,'Request PP',2,'11'],[13,'RCB',2,'12'],[14,'Go Live',0,'13']]]
];
function applyTpl(p,k){
  const sd=pDMY(($('#pStart')||{value:''}).value||''),base=nextWork(sd==null?today:sd),s0=fd(base);
  const mk=x=>Object.assign({id:uid(),pid:p.id,stat:'open',status:'todo',prio:'sedang',who:'',parent:'',pred:'',prog:0,dur:1},x);
  const pt=$('#pTpl');
  if(k&&(String(k).startsWith('custom:')||String(k).startsWith('srv:'))){
    const tpls=window.RencalaPatch&&typeof window.RencalaPatch.loadCustomTemplates==='function'?window.RencalaPatch.loadCustomTemplates():[];
    const tpl=tpls.find(x=>x.id===k);
    if(tpl&&Array.isArray(tpl.tasks)){
      const idMap={},numMap={};let o=0;
      const ordered=tpl.tasks.slice().sort((a,b)=>(a.type==='phase'?0:1)-(b.type==='phase'?0:1));
      ordered.forEach(item=>{const nid=uid(),nnum=++p.n;if(item.id!=null)idMap[String(item.id)]=nid;if(item.num!=null)numMap[String(item.num)]=nnum;});
      tpl.tasks.forEach((item,idx)=>{
        const nid=(item.id!=null&&idMap[String(item.id)])||uid();
        const nnum=(item.num!=null&&numMap[String(item.num)])||(++p.n);
        const type=item.type||'task';
        const dur=type==='milestone'?0:Math.max(1,Number(item.dur)||1);
        const startTs=base,endTs=dur>0?stepWork(startTs,dur-1):startTs;
        const rawPred=String(item.pred||'').split(',').map(s=>/^(\d+)\s*(FS|SS|FF|SF)?\s*([+-]\d+)?$/i.exec(s.trim())).filter(Boolean).map(m=>{
          const mapped=numMap[String(m[1])];
          if(!mapped)return'';
          return mapped+(m[2]?m[2].toUpperCase():'')+(m[3]||'');
        }).filter(Boolean).join(',');
        const parId=type==='phase'?'':((item.parent!=null&&idMap[String(item.parent)])||'');
        S.tasks.push(mk({id:nid,num:nnum,ord:++o,type,title:item.title||('Aktivitas '+(idx+1)),prio:item.prio||'sedang',dur,start:fd(startTs),end:fd(endTs),parent:parId,pred:type==='phase'?'':rawPred,note:item.note||''}));
      });
      if(pt&&pt.value===k)pt.value='';
    }
    return;
  }
  if(k==='cr'||k==='sdlc'){
    let o=0;const num={};
    (k==='cr'?CRT:SDLCT).forEach(([ph,items])=>{
      const P=mk({num:++p.n,ord:++o,type:'phase',title:ph,start:s0,end:s0});S.tasks.push(P);
      items.forEach(([i,t,d,pr])=>{num[i]=p.n+1;
        S.tasks.push(mk({num:++p.n,ord:++o,type:d?'task':'milestone',title:t,parent:P.id,dur:d,start:s0,end:s0,prio:d?'sedang':'tinggi',pred:pr.split(',').filter(Boolean).map(x=>num[x]).join(',')}))})});
    if(pt&&pt.value===k)pt.value='';return}
  const T=TPL[k];if(!T)return;let o=0;
  T.forEach(([ph,ch])=>{const P=mk({num:++p.n,ord:++o,type:'phase',title:ph,start:fd(base+ch[0][1]*DAY),end:fd(base+Math.max(...ch.map(c=>c[1]+Math.max(c[2],1)-1))*DAY)});S.tasks.push(P);
    ch.forEach(([t,off,d])=>S.tasks.push(mk({num:++p.n,ord:++o,type:d?'task':'milestone',title:t,parent:P.id,start:fd(base+off*DAY),end:fd(base+(off+Math.max(d,1)-1)*DAY),dur:d})))});if(pt&&pt.value===k)pt.value=''}
/* ===== Sinkron: pengaman bentrok + riwayat versi di server ===== */
var REV={},CONF={},REMX={},FORCE={},NOS2=0;
async function loadRevs(){try{const r=await rpc('proj_revs');if(r&&typeof r==='object')Object.keys(r).forEach(k=>{if(r[k]&&r[k].rev!=null)REV[k]=r[k].rev})}catch(e){console.warn('proj_revs gagal',e)}}
async function saveP(id,d,keep){const a={p_id:id,p_pw:PW[id]||null,p_name:d.name,p_meta:d.meta,p_tasks:d.tasks,p_snaps:d.snaps};
  const bodyObj=Object.assign(a,{p_base:REV[id]||0,p_force:!!FORCE[id]});
  const bodyStr=JSON.stringify(bodyObj);
  const byteLen=new TextEncoder().encode(bodyStr).length;
  const safeKeep=!!keep&&byteLen<=56*1024;
  if(keep&&!safeKeep){
    try{
      if(typeof markDirty==='function')markDirty(id);
      const prev=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'{}')||{};
      const ids=Array.from(new Set([...(Array.isArray(prev.ids)?prev.ids:prev.id?[prev.id]:[]),id]));
      localStorage.setItem('rencala_pending_sync_v1',JSON.stringify({ids,savedAt:Date.now(),bytes:byteLen}));
    }catch(_){}
    return rpc('proj_save2',bodyObj,false).then(r=>{
      if(r&&r.ok){
        try{
          const cur=JSON.parse(localStorage.getItem('rencala_pending_sync_v1')||'{}')||{};
          const left=(Array.isArray(cur.ids)?cur.ids:[]).filter(x=>x!==id);
          if(left.length)localStorage.setItem('rencala_pending_sync_v1',JSON.stringify({ids:left,savedAt:cur.savedAt||Date.now()}));
          else localStorage.removeItem('rencala_pending_sync_v1');
        }catch(_){}
      }
      return r;
    });
  }
  return rpc('proj_save2',bodyObj,safeKeep)}
function onConflict(id){CONF[id]=1;syncBar()}
function putP(id,g){if(isSummaryResp(g)){warnOldServer();return}if(LK[id])delete LK[id].stale;const m=Object.assign({},g.meta,{id});S.projects=S.projects.map(x=>x.id===id?m:x);S.tasks=S.tasks.filter(t=>t.pid!==id).concat(g.tasks||[]);S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===id)).concat(g.snaps||[])}
async function reloadP(id){try{const g=await rpc('proj_get',{p_id:id,p_pw:PW[id]||null});if(isSummaryResp(g)){warnOldServer();return}if(!g.ok)return toast('Gagal memuat ulang');await loadRevs();putP(id,g);delete CONF[id];delete REMX[id];SYNCED[id]=JSON.stringify(pay(id));HX=1;try{render()}finally{HX=0}toast('Proyek dimuat ulang dari server')}catch(e){toast('Gagal memuat ulang')}}
function syncBar(){let b=$('#syncBar');if(!b){b=document.createElement('div');b.id='syncBar';b.hidden=true;b.innerHTML='<span id="sbT"></span><button class="btn" id="sbR">Muat ulang</button><button class="btn ghost" id="sbF">Timpa dengan versi saya</button>';document.body.appendChild(b);
    $('#sbR').onclick=()=>reloadP(proj().id);$('#sbF').onclick=()=>{const id=proj().id;FORCE[id]=1;delete CONF[id];b.hidden=true;cloudPush()}}
  const p=proj(),c=p&&CONF[p.id],r=p&&REMX[p.id];b.hidden=!(c||r);
  if(c||r){$('#sbT').textContent=c?'Proyek ini sudah diubah dari perangkat lain, dan ada perubahan di perangkat ini yang belum tersimpan. Muat ulang akan membuang perubahan di perangkat ini.':'Proyek ini sudah diubah dari perangkat lain. Muat ulang?';$('#sbF').hidden=!c}
  const hb=$('#hBtn');if(hb)hb.hidden=$('#verBtn').hidden||NOS2||!SB_ON}
async function pollRevs(){if(!SB_ON||!cloudReady||NOS2||pushing||cloudTimer||document.hidden)return;try{const r=await rpc('proj_revs'),p=proj();if(p&&r[p.id]&&r[p.id].rev>(REV[p.id]||0)&&!CONF[p.id]){REMX[p.id]=1;syncBar()}}catch(e){warn('pollRevs',e)}}
setInterval(pollRevs,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollRevs()});
function histUI(){const p=proj();let o=$('#ovHist');if(!o){o=document.createElement('div');o.className='ov';o.id='ovHist';
    o.innerHTML='<div class="modal wide" role="dialog" aria-modal="true"><h3><svg class="ov-hico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg><span>Riwayat versi di server</span></h3><p style="margin:0 0 8px;color:#626F86;font-size:13px">Setiap simpan ke server dicatat otomatis (30 versi terakhir). Memulihkan menjadi versi terbaru, jadi masih bisa dibatalkan dari riwayat ini.</p><div id="hBody"></div><div class="acts"><button type="button" class="btn ghost" id="hClose" data-close="true">Tutup</button></div></div>';document.body.appendChild(o);$('#hClose').onclick=closeAll;
    $('#hBody').onclick=async e=>{const b=e.target.closest('[data-rv]');if(!b)return;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Klik lagi untuk memulihkan';return}
      const q=proj();try{const g=await rpc('proj_version_get',{p_id:q.id,p_pw:PW[q.id]||null,p_rev:+b.dataset.rv});if(!g.ok)return toast('Gagal memuat versi');putP(q.id,g.data);closeAll();render();toast('Versi dipulihkan')}catch(x){toast('Gagal memulihkan')}}}
  $('#hBody').textContent='Memuat…';o.classList.add('on');
  rpc('proj_versions',{p_id:p.id,p_pw:PW[p.id]||null}).then(r=>{const h=$('#hBody');if(!r.ok)return h.textContent='Tidak bisa memuat riwayat.';h.innerHTML=r.items.length?r.items.map(i=>`<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${stamp(Date.parse(i.saved_at))} · ${i.n_tasks} aktivitas</span><button class="btn ghost" data-rv="${i.rev}">Pulihkan</button></div>`).join(''):'Belum ada riwayat. Riwayat mulai tercatat dari simpan berikutnya.'}).catch(()=>{$('#hBody').textContent='Tidak bisa memuat riwayat.'})}
{const hb=document.createElement('button');hb.id='hBtn';hb.className='btn ghost';hb.title='30 versi simpan otomatis terakhir di server';hb.innerHTML=ICO_HIST+' <span>Autosave server</span>';hb.onclick=histUI;$('#verBtn').before(hb)}
/* ===== Checklist dan komentar per aktivitas ===== */
var CKL=[],CMT=[],CKEDIT=null;
function drawCK(){const b=$('#ckBox');if(!b)return;const w0=$('#ckW')?$('#ckW').value:'',u0=$('#ckU')?$('#ckU').value:'',k0=$('#ckNew')?$('#ckNew').value:'',m0=$('#cmNew')?$('#cmNew').value:'';let by=$('#cmBy')?$('#cmBy').value:'';if(!by)try{by=localStorage.getItem('rencala.me')||''}catch(e){}
  const d=CKL.filter(x=>x.d).length;
  const srvCm=(Array.isArray(window.__rcCloudCmts)?window.__rcCloudCmts:[]).map(c=>({srv:true,id:c.id,by:c.author||'',t:c.body||'',at:Date.parse(c.created_at)||0,canDel:!!c.can_delete}));
  const locCm=(Array.isArray(CMT)?CMT:[]).map((x,i)=>({srv:false,i,by:x.by||'',t:x.t||'',at:x.at||0,canDel:true}));
  const allCm=locCm.concat(srvCm).sort((a,b)=>(a.at||0)-(b.at||0));
  const cmHint=window.__rcCloudCmtReady&&typeof editing!=='undefined'&&editing&&editing.id?' <small class="mut" style="font-weight:500">· tersinkron</small>':'';
  b.innerHTML=`<div class="tk-pane tk-ck-pane" data-tk-p="chk"><span>Checklist dokumen${CKL.length?' ('+d+'/'+CKL.length+')':''}</span><small class="mut" style="display:block;margin:-2px 0 8px">Daftar dokumen yang harus lengkap untuk aktivitas ini (mis. FSD, BRD, UAT sign-off). Centang bila sudah tersedia.</small><div>${CKL.map((x,i)=>`<label class="ckr"><input type="checkbox" data-ck="${i}"${x.d?' checked':''}><span class="${x.d?'dn':''}">${x.u?`<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a>`:esc(x.t)}${x.w?`<small class="ckw"> · ${esc(x.w)}</small>`:''}</span><button type="button" class="ckx" data-cke="${i}" title="Ubah" aria-label="Ubah dokumen"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button><button type="button" class="ckx" data-ckx="${i}" aria-label="Hapus dokumen">×</button></label>`).join('')||'<small class="mut" style="display:block;margin-bottom:8px">Belum ada item checklist dokumen.</small>'}</div><div class="ckadd"><input id="ckNew" maxlength="120" placeholder="Nama dokumen, lalu Enter"><button type="button" class="btn ghost" id="ckAdd">${CKEDIT!=null?'Simpan':'Tambah'}</button></div><div class="ckadd"><input id="ckW" maxlength="40" placeholder="PIC (opsional)"><input id="ckU" maxlength="300" placeholder="Tautan dokumen (opsional)"></div></div>`
   +`<div class="tk-pane tk-cm-pane" data-tk-p="cmt"><span>Komentar${allCm.length?' ('+allCm.length+')':''}${cmHint}</span><div>${allCm.map(x=>`<div class="cmr"><small>${x.by?esc(x.by)+' · ':''}${stamp(x.at)}</small><div>${esc(x.t)}</div>${x.canDel?`<button type="button" class="ckx" ${x.srv?`data-ccmx="${esc(x.id)}"`:`data-cmx="${x.i}"`} aria-label="Hapus komentar">×</button>`:''}</div>`).join('')||'<small class="mut" style="display:block;margin-bottom:8px">Belum ada komentar.</small>'}</div><div class="ckadd"><input id="cmBy" maxlength="40" placeholder="Nama Anda" value="${esc(by)}"><input id="cmNew" maxlength="1000" placeholder="Tulis komentar, lalu Enter"><button type="button" class="btn ghost" id="cmAdd">Kirim</button></div></div>`;
  const ckBadge=$('#tkTabCkN'),cmBadge=$('#tkTabCmN');
  if(ckBadge)ckBadge.textContent=CKL.length?(d+'/'+CKL.length):'0';
  if(cmBadge)cmBadge.textContent=String(allCm.length);
  $('#ckNew').value=k0;$('#ckW').value=w0;$('#ckU').value=u0;$('#cmNew').value=m0}
function addCK(){const v=$('#ckNew').value.trim();if(!v)return;let u=$('#ckU').value.trim();if(/^[a-z][a-z0-9+.-]*:/i.test(u)&&!/^https?:\/\//i.test(u))u='';if(u&&!/^https?:\/\//i.test(u))u='https://'+u;if(u&&!/^https?:\/\/[^\s]+$/i.test(u))u='';const w=$('#ckW').value.trim(),it={id:uid(),t:v,d:false,w,u};if(CKEDIT!=null&&CKL[CKEDIT]){it.id=CKL[CKEDIT].id;it.d=CKL[CKEDIT].d;CKL[CKEDIT]=it}else CKL.push(it);CKEDIT=null;$('#ckNew').value=$('#ckW').value=$('#ckU').value='';drawCK();$('#ckNew').focus()}
function addCM(){const v=$('#cmNew').value.trim(),by=$('#cmBy').value.trim();if(!v)return;try{localStorage.setItem('rencala.me',by)}catch(e){}
  const p=typeof proj==='function'?proj():null,tid=typeof editing!=='undefined'&&editing&&editing.id?String(editing.id):'';
  $('#cmNew').value='';
  if(p&&tid&&typeof window.__rcAddTaskComment==='function'&&window.__rcCanUseCloudCmt&&window.__rcCanUseCloudCmt()){
    window.__rcAddTaskComment(p.id,tid,by||'Anggota tim',v).then(ok=>{if(!ok){CMT.push({id:uid(),t:v,by,at:Date.now()});drawCK();if(typeof toast==='function')toast('Komentar disimpan lokal (server belum siap / mode offline).')}});
    return;
  }
  CMT.push({id:uid(),t:v,by,at:Date.now()});drawCK();$('#cmNew').focus()}
{const b=$('#ckBox');
  b.addEventListener('change',e=>{const i=e.target.dataset.ck;if(i!=null){CKL[+i].d=e.target.checked;drawCK()}});
  b.addEventListener('click',e=>{const t=e.target;if(t.dataset.cke!=null){const it=CKL[+t.dataset.cke];if(it){CKEDIT=+t.dataset.cke;drawCK();$('#ckNew').value=it.t;$('#ckW').value=it.w||'';$('#ckU').value=it.u||'';$('#ckNew').focus()}}else if(t.dataset.ckx!=null){CKEDIT=null;CKL.splice(+t.dataset.ckx,1);drawCK()}else if(t.dataset.cmx!=null){CMT.splice(+t.dataset.cmx,1);drawCK()}else if(t.dataset.ccmx!=null){if(typeof window.__rcDelTaskComment==='function')window.__rcDelTaskComment(t.dataset.ccmx)}else if(t.id==='ckAdd')addCK();else if(t.id==='cmAdd')addCM()});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='ckNew'||e.target.id==='ckW'||e.target.id==='ckU'||e.target.id==='cmNew')){e.preventDefault();e.stopPropagation();e.target.id==='cmNew'?addCM():addCK()}})}

/* ===== Geser jadwal massal, risiko dan isu, duplikat ===== */
const predStr=a=>a.map(([n,l,y])=>n+(y&&y!=='FS'?y:'')+(l?(l>0?'+':'')+l:'')).join(',');
const flatOrd=()=>{const{top,kids}=hier(),r=[];top.forEach(t=>{r.push(t);(kids[t.id]||[]).forEach(k=>r.push(k))});return r};
const renum=()=>{let k=0;flatOrd().forEach(t=>t.ord=++k)};

/* -- geser jadwal -- */
function shiftSel(){
  const F=flatOrd();let L=F;
  if($('#shMode').value==='from'){const i=F.findIndex(t=>t.id===$('#shFrom').value);L=i<0?[]:F.slice(i)}
  L=L.filter(t=>t.type!=='phase');
  if($('#shSkip').checked)L=L.filter(t=>t.stat!=='done');
  return L}
function shiftKinds(sel){
  const ids=new Set(sel.map(t=>t.id)),by={};tasks().filter(t=>t.type!=='phase').forEach(t=>by[t.num]=t);
  return sel.map(t=>{const ps=preds(t),ef=ps.filter(([n])=>by[n]&&by[n]!==t);
    if(!ef.length)return{t,k:'start'};
    const out=new Set(ef.filter(([n])=>!ids.has(by[n].id)).map(x=>x[0]));
    return out.size?{t,k:'lag',out,ps}:{t,k:'follow'}})}
function shiftInfo(){
  const n=parseInt($('#shN').value),sel=shiftSel(),k=shiftKinds(sel),f=k.filter(x=>x.k==='follow').length;
  $('#shErr').textContent='';
  $('#shInfo').textContent=!n?'Isi jumlah hari kerja (bukan nol).':!sel.length?'Tidak ada aktivitas yang terkena.':sel.length+' aktivitas terkena, '+(sel.length-f)+' digeser langsung dan '+f+' ikut bergeser lewat predecessor.'}
function openShift(fromId){
  const F=flatOrd();
  $('#shFrom').innerHTML=F.map(t=>`<option value='${t.id}'>${t.type==='phase'?'▸ ':'\u00A0\u00A0'}${t.num}. ${esc(t.title)}</option>`).join('');
  $('#shMode').value=fromId?'from':'all';if(fromId)$('#shFrom').value=fromId;
  $('#shFromWrap').hidden=!fromId;$('#shSkip').checked=true;
  if(!$('#shN').value)$('#shN').value=5;
  closeAll();shiftInfo();$('#ovShift').classList.add('on');setTimeout(()=>$('#shN').focus(),0)}
$('#shMode').onchange=()=>{$('#shFromWrap').hidden=$('#shMode').value!=='from';shiftInfo()};
['shN','shFrom','shSkip'].forEach(i=>{$('#'+i).addEventListener('input',shiftInfo);$('#'+i).addEventListener('change',shiftInfo)});
$('#shN').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#shGo').click()}});
$('#shGo').onclick=()=>{
  const n=parseInt($('#shN').value);if(!n)return $('#shErr').textContent='Isi jumlah hari kerja (bukan nol).';
  const sel=shiftSel();if(!sel.length)return $('#shErr').textContent='Tidak ada aktivitas yang terkena.';
  const K=shiftKinds(sel);let d=0,f=0;
  K.forEach(({t,k,out,ps})=>{
    if(k==='start'){t.start=fd(stepWork(nextWork(pd(t.start)),n));d++}
    else if(k==='lag'){t.pred=predStr(ps.map(([m,l,y])=>out.has(m)?[m,l+n,y]:[m,l,y]));d++}
    else f++});
  closeAll();render();
  toast(d+' aktivitas digeser '+(n>0?'+':'')+n+' hari kerja'+(f?', '+f+' ikut lewat predecessor':''))};

/* -- duplikat aktivitas -- */
function dupTask(){
  if(!editing)return;const t=editing,p=proj();
  const grp=t.type==='phase'?[t].concat(S.tasks.filter(x=>x.parent===t.id).sort(byOrd)):[t],nm={};
  grp.forEach(x=>nm[x.num]=++p.n);
  const base=t.ord!=null?t.ord:t.num;
  const ids={};grp.forEach(x=>ids[x.id]=uid());
  grp.forEach((x,i)=>{
    const c=clone(x);c.id=ids[x.id];c.num=nm[x.num];c.ord=base+.5+i*.01;
    if(x===t)c.title=x.title+' (salinan)';else c.parent=ids[t.id];
    c.pred=predStr(preds(x).map(([n,l,y])=>[nm[n]||n,l,y]));
    c.stat='open';c.status='todo';c.prog=0;c.chk=(c.chk||[]).map(z=>Object.assign({},z,{d:false}));c.cm=[];
    S.tasks.push(c)});
  if(t.parent)S.collapsed[t.parent]=false;
  renum();closeAll();render();toast(t.type==='phase'?'Fase dan isinya diduplikat':'Aktivitas diduplikat')}
$('#dupTask').onclick=dupTask;
$('#shiftFrom').onclick=()=>{if(editing)openShift(editing.id)};
$('#view').addEventListener('click',e=>{if(e.target.closest('#shiftBtn'))openShift()});

/* -- duplikat proyek -- */
$('#dupProj').onclick=()=>{const p=proj();if(!p)return;
  $('#dpName').value=p.name+' (salinan)';$('#dpStart').value='';$('#dpReset').checked=true;$('#dpRisk').checked=false;$('#dpErr').textContent='';
  $('#ovDup').classList.add('on');setTimeout(()=>{$('#dpName').focus();$('#dpName').select()},0)};
$('#dpGo').onclick=()=>{
  const src=proj(),name=$('#dpName').value.trim(),sv=$('#dpStart').value.trim(),sd=sv?pDMY(sv):null;
  if(!name)return $('#dpErr').textContent='Isi nama proyek dulu.';
  if(sv&&sd==null)return $('#dpErr').textContent='Tanggal mulai harus berformat dd/mm/yyyy.';
  const nid=uid(),T=clone(tasks()),map={},reset=$('#dpReset').checked;
  T.forEach(t=>map[t.id]=uid());
  const p=Object.assign(clone(src),{id:nid,name,color:COLORS[S.projects.length%COLORS.length]});
  delete p.bls;delete p.bsel;delete p.pin;p.crId='';   // CR ID harus unik, isi ulang untuk salinan
  if($('#dpRisk').checked&&p.risks)p.risks=p.risks.map(r=>Object.assign({},r,{id:uid(),tk:r.tk&&map[r.tk]||''}));else delete p.risks;
  T.forEach(t=>{t.id=map[t.id];t.pid=nid;t.parent=t.parent?(map[t.parent]||''):'';
    if(reset){t.stat='open';t.status='todo';t.prog=0;t.chk=(t.chk||[]).map(z=>Object.assign({},z,{d:false}));t.cm=[]}});
  const L=T.filter(t=>t.type!=='phase');
  if(sd!=null&&L.length){const dl=sd-Math.min(...L.map(t=>pd(t.start)));T.forEach(t=>{t.start=fd(pd(t.start)+dl);t.end=fd(pd(t.end)+dl)})}
  S.projects.push(p);S.tasks.push(...T);S.cur=nid;
  if(S.view==='home'||S.view==='params')S.view='dash';
  RESET=1;closeAll();render();toast('Proyek diduplikat: '+name+'. CR ID dikosongkan, isi CR ID baru.')};
$('#dpName').addEventListener('keydown',e=>{if(e.key==='Enter')$('#dpGo').click()});

/* -- risiko dan isu -- */
const RK_I={tinggi:['Tinggi','#B91C1C','#FEF2F2'],sedang:['Sedang','#B45309','#FFFBEB'],rendah:['Rendah','#15803D','#ECFDF5']},RK_S={open:'Terbuka',act:'Ditangani',done:'Selesai'},RK_T={risk:'Risiko',issue:'Isu'};
const rkOpen=p=>((p&&p.risks)||[]).filter(r=>r.s!=='done');
function riskBadge(){
  const tb=document.querySelector('.tab[data-v="risk"]'),p=S.projects.find(x=>x.id===S.cur);
  let n=0;
  if(!LOCKED()&&p){
    n=rkOpen(p).length;
    if(isParent(p))childrenOf(p.id).forEach(c=>{const l=LK[c.id];if(!(l&&l.locked&&!l.ok))n+=rkOpen(c).length});
  }
  if(tb)tb.textContent='Risiko & isu'+(n?' ('+n+')':'');
  if(typeof window.syncMobBotNav==='function')window.syncMobBotNav(n);
  if(S.view==='risk')$('#addTask').hidden=true;
  $('#infoProj').hidden=$('#delProj').hidden;
  $('#dupProj').hidden=$('#infoProj').hidden||(p&&isParent(p));
}
function riskView(){
  const p=proj(),R=p.risks||[],rk={tinggi:0,sedang:1,rendah:2},ft=S.rkT||'',all=!!S.rkAll,cell=S.rkCell||null,tk={};
  const isPar=isParent(p);
  const childRisks=[];
  if(isPar){
    childrenOf(p.id).forEach(c=>{
      const l=LK[c.id];if(l&&l.locked&&!l.ok)return;
      const cTk={};S.tasks.filter(t=>t.pid===c.id).forEach(t=>cTk[t.id]=t);
      (c.risks||[]).forEach(r=>childRisks.push({c,r,t:r.tk?cTk[r.tk]:null}));
    });
  }
  const allScope=R.concat(childRisks.map(x=>x.r)).filter(r=>!ft||r.k===ft);
  const mxRows=[['tinggi','Tinggi'],['sedang','Sedang'],['rendah','Rendah']];
  const mxCols=[['open','Terbuka'],['act','Ditangani'],['done','Selesai']];
  const mxCounts={};
  mxRows.forEach(([ri])=>mxCols.forEach(([si])=>{mxCounts[ri+'|'+si]=0}));
  allScope.forEach(r=>{const k=(r.i||'sedang')+'|'+(r.s||'open');if(mxCounts[k]!=null)mxCounts[k]++});
  const toneCls=(ri,si)=>si==='done'?'t-done':ri==='tinggi'?'t-high-'+si:ri==='sedang'?'t-med-'+si:'t-low-'+si;
  const mxHtml=`<div class='rk-mx-card' role='region' aria-label='Matriks risiko 3 kali 3'>
    <div class='rk-mx-head'>
      <div class='rk-mx-title'>Matriks Risiko 3×3 <small>${cell?`Filter: ${(RK_I[cell.i]||[''])[0]} · ${RK_S[cell.s]||''}`:'Klik sel untuk menyaring daftar'}</small></div>
      ${cell?`<button type='button' class='rk-mx-reset' id='rkMxReset'>Reset filter matriks ×</button>`:''}
    </div>
    <div class='rk-mx-grid'>
      <div></div>${mxCols.map(([,sl])=>`<div class='rk-mx-ch'>${sl}</div>`).join('')}
      ${mxRows.map(([ri,rl])=>`<div class='rk-mx-rh'>${rl}</div>`+mxCols.map(([si,sl])=>{
        const cnt=mxCounts[ri+'|'+si]||0,on=!!(cell&&cell.i===ri&&cell.s===si);
        return `<button type='button' class='rk-mx-cell ${toneCls(ri,si)}${cnt===0?' is-zero':''}${on?' on':''}' data-rkmx-i='${ri}' data-rkmx-s='${si}' aria-pressed='${on?'true':'false'}' title='Filter ${rl} · ${sl} (${cnt})'><span>${cnt}</span><small>${sl}</small></button>`;
      }).join('')).join('')}
    </div>
  </div>`;
  const op=rkOpen(p).concat(childRisks.filter(x=>x.r.s!=='done').map(x=>x.r));
  tasks().forEach(t=>tk[t.id]=t);
  const matchF=r=>{
    if(ft&&r.k!==ft)return false;
    if(cell)return (r.i||'sedang')===cell.i&&(r.s||'open')===cell.s;
    return all||r.s!=='done';
  };
  const od=op.filter(r=>r.due&&pd(r.due)<today),
    L=R.filter(matchF).sort((a,b)=>((a.s==='done')-(b.s==='done'))||rk[a.i]-rk[b.i]||((a.due?pd(a.due):9e15)-(b.due?pd(b.due):9e15)));
  const row=r=>{const c=RK_I[r.i]||RK_I.sedang,t=r.tk&&tk[r.tk],late=r.s!=='done'&&r.due&&pd(r.due)<today;
    const tkCell=t?`<button type='button' class='rk-tk-link' data-rk-goto='${t.id}' data-rk-pid='${p.id}' title='Lihat ${qa(t.title)} di Timeline'>${esc(keyOf(t))}</button>`:'–';
    return `<tr data-rk='${r.id}' class='${r.s==='done'?'dim':''}' tabindex='0'><td>${RK_T[r.k]||'Risiko'}</td><td class='rk-t'><b>${esc(r.t)}</b></td><td><span class='rkc' style='color:${c[1]};background:${c[2]}'>${c[0]}</span></td><td class='rk-a'>${esc(r.a||'–')}</td><td>${esc(r.w||'–')}</td><td class='${late?'rk-late':''}'>${r.due?dmy(pd(r.due)):'–'}${late?' · lewat':''}</td><td>${RK_S[r.s]||'Terbuka'}</td><td>${tkCell}</td></tr>`};
  const childFiltered=childRisks.filter(({r})=>matchF(r)).sort((a,b)=>((a.r.s==='done')-(b.r.s==='done'))||rk[a.r.i]-rk[b.r.i]||((a.r.due?pd(a.r.due):9e15)-(b.r.due?pd(b.r.due):9e15)));
  const cRow=({c,r,t})=>{const col=RK_I[r.i]||RK_I.sedang,late=r.s!=='done'&&r.due&&pd(r.due)<today;
    const tkCell=t?`<button type='button' class='rk-tk-link' data-rk-goto='${t.id}' data-rk-pid='${c.id}' title='Lihat ${qa(t.title)} di Timeline ${qa(c.name)}'>${esc(keyOf(t,c))}</button>`:'–';
    return `<tr data-rkc-pid='${c.id}' class='${r.s==='done'?'dim':''}' tabindex='0' title='Klik untuk membuka tab Risiko di Child Project ${esc(c.name)}'><td><span class='badge' style='background:#F3F0FF;color:#5E4DB2'>${esc(c.key)}</span> ${esc(c.name)}</td><td>${RK_T[r.k]||'Risiko'}</td><td class='rk-t'><b>${esc(r.t)}</b></td><td><span class='rkc' style='color:${col[1]};background:${col[2]}'>${col[0]}</span></td><td>${esc(r.w||'–')}</td><td class='${late?'rk-late':''}'>${r.due?dmy(pd(r.due)):'–'}${late?' · lewat':''}</td><td>${RK_S[r.s]||'Terbuka'}</td><td>${tkCell}</td></tr>`};
  $('#view').innerHTML=`<div class='kpis rk'><div class='kpi'><small>Risiko terbuka</small><strong>${op.filter(r=>r.k==='risk').length}</strong></div><div class='kpi'><small>Isu terbuka</small><strong>${op.filter(r=>r.k==='issue').length}</strong></div><div class='kpi${op.some(r=>r.i==='tinggi')?' bad':''}'><small>Dampak tinggi (terbuka)</small><strong>${op.filter(r=>r.i==='tinggi').length}</strong></div><div class='kpi${od.length?' bad':''}'><small>Lewat target</small><strong>${od.length}</strong></div></div>
  ${mxHtml}
  <div class='tb'><button class='btn' id='rkAdd'>+ Tambah risiko / isu</button><div class='seg'>${[['','Semua'],['risk','Risiko'],['issue','Isu']].map(([k,n])=>`<button data-rkt='${k}' class='${k===ft?'on':''}'>${n}</button>`).join('')}</div><label class='sw' style='margin:0'><input type='checkbox' id='rkAll' ${all?'checked':''}> Tampilkan yang selesai</label><span class='hint'>${isPar?'Klik baris Child untuk membuka detail risikonya di Child Project.':'Klik baris untuk mengubah.'}</span></div>
  ${L.length?`<div class='rk-wrap'><table class='rk-tb'><thead><tr><th>Jenis</th><th>Uraian</th><th>Dampak</th><th>Tindak lanjut</th><th>PIC</th><th>Target</th><th>Status</th><th>Aktivitas</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`:`<div class='empty'>${R.length?(ft||cell?'Tidak ada yang cocok dengan filter ini.':'Semua risiko dan isu di proyek ini sudah selesai.'):(isPar?'Belum ada risiko atau isu langsung di level Parent Project.':'Belum ada risiko atau isu. Catat yang menghambat proyek di sini supaya tidak tercecer di chat.')}</div>`}
  ${isPar?`<div style='margin-top:16px'><h3 style='font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:0 0 8px'>Risiko &amp; Isu dari Child Project (${childFiltered.length})</h3>${childFiltered.length?`<div class='rk-wrap'><table class='rk-tb'><thead><tr><th>Child Project</th><th>Jenis</th><th>Uraian</th><th>Dampak</th><th>PIC</th><th>Target</th><th>Status</th><th>Aktivitas</th></tr></thead><tbody>${childFiltered.map(cRow).join('')}</tbody></table></div>`:`<div class='empty' style='padding:18px'>Tidak ada risiko atau isu yang cocok di Child Project.</div>`}</div>`:''}`;
}
let rkEd=null,rkRetTask=null;
function openRisk(id,presetTid,fromTaskOv){
  const p=proj(),r=id&&(p.risks||[]).find(x=>x.id===id);rkEd=r||null;
  rkRetTask=fromTaskOv?((r&&r.tk)||presetTid||null):null;
  $('#mrk').textContent=r?'Ubah risiko / isu':'Tambah risiko / isu';
  $('#rkType').value=r?r.k:'risk';$('#rkTitle').value=r?r.t:'';$('#rkImp').value=r?r.i:'sedang';$('#rkAct').value=r?(r.a||''):'';$('#rkPIC').value=r?(r.w||''):'';
  $('#rkDue').value=r&&r.due?dmy(pd(r.due)):'';$('#rkSt').value=r?r.s:'open';
  $('#rkTask').innerHTML=`<option value=''>(Tidak terkait)</option>`+flatOrd().filter(t=>t.type!=='phase').map(t=>`<option value='${t.id}'>${esc(keyOf(t))} ${esc(t.title)}</option>`).join('');
  $('#rkTask').value=r?(r.tk||''):(presetTid||'');
  $('#rkErr').textContent='';$('#rkDel').style.display=r?'':'none';
  if(fromTaskOv)$('#ovTask').classList.remove('on');
  $('#ovRisk').classList.add('on');setTimeout(()=>$('#rkTitle').focus(),0)}
$('#rkSave').onclick=()=>{
  const p=proj(),t=$('#rkTitle').value.trim(),dv=$('#rkDue').value.trim(),dp=dv?pDMY(dv):null;
  if(!t)return $('#rkErr').textContent='Isi uraian dulu.';
  if(dv&&dp==null)return $('#rkErr').textContent='Target harus berformat dd/mm/yyyy.';
  const v={k:$('#rkType').value,t,i:$('#rkImp').value,a:$('#rkAct').value.trim(),w:$('#rkPIC').value.trim(),due:dp==null?'':fd(dp),s:$('#rkSt').value,tk:$('#rkTask').value};
  p.risks=p.risks||[];
  if(rkEd)Object.assign(rkEd,v);else p.risks.push(Object.assign({id:uid(),c:Date.now()},v));
  const backTid=rkRetTask;rkRetTask=null;
  closeAll();render();if(backTid&&S.tasks.some(x=>x.id===backTid))openTask(backTid)};
$('#rkDel').onclick=()=>{if(!rkEd)return;const p=proj();p.risks=(p.risks||[]).filter(r=>r!==rkEd);const backTid=rkRetTask;rkRetTask=null;closeAll();render();if(backTid&&S.tasks.some(x=>x.id===backTid))openTask(backTid)};
['rkTitle','rkDue'].forEach(i=>$('#'+i).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#rkSave').click()}}));
$('#view').addEventListener('click',e=>{if(S.view!=='risk')return;
  if(e.target.closest('.rk-tk-link'))return;
  if(e.target.closest('#rkAdd'))return openRisk();
  if(e.target.closest('#rkMxReset')){S.rkCell=null;return render()}
  const mx=e.target.closest('[data-rkmx-i]');
  if(mx){const i=mx.dataset.rkmxI,s=mx.dataset.rkmxS;S.rkCell=(S.rkCell&&S.rkCell.i===i&&S.rkCell.s===s)?null:{i,s};return render()}
  const t=e.target.closest('[data-rkt]');if(t){S.rkT=t.dataset.rkt;return render()}
  const cr=e.target.closest('[data-rkc-pid]');if(cr){S.cur=cr.dataset.rkcPid;RESET=1;S.view='risk';return render()}
  const r=e.target.closest('[data-rk]');if(r)openRisk(r.dataset.rk)});
$('#view').addEventListener('change',e=>{if(S.view==='risk'&&e.target.id==='rkAll'){S.rkAll=e.target.checked;render()}});
$('#view').addEventListener('keydown',e=>{const r=e.target.closest&&e.target.closest('[data-rk]');if(S.view==='risk'&&r&&e.key==='Enter')openRisk(r.dataset.rk)});
/* ===== Patch UX: format Project ID / CR ID dan kalender tanggal ===== */
const normalizeProjectId = (value, allowSuffix, keepTrailingDash) => {
  let raw=String(value||'').toUpperCase().replace(/[^A-Z0-9-]/g,'');
  if(!raw)return '';
  const parts=raw.split('-');
  const base=(parts[0]||'').replace(/[^A-Z0-9]/g,'').slice(0,10);
  if(!base)return '';
  if(!allowSuffix||parts.length<2)return base;
  const suf=parts.slice(1).join('').replace(/\D/g,'').slice(0,2);
  if(!suf&&!keepTrailingDash)return base;
  return base+'-'+suf;
};
const normalizeCrId = (value, keepTrailingDash) => {
  let raw=String(value||'').toUpperCase().replace(/[^A-Z0-9-]/g,'').replace(/^-+/,'').replace(/-{2,}/g,'-').slice(0,10);
  if(!keepTrailingDash)raw=raw.replace(/-+$/,'');
  return raw;
};
function bindIdInputs(root=document){
  const allowSuf=el=>{
    if(!el)return false;
    if(el.id==='pProjId')return typeof newProjCtx!=='undefined'&&newProjCtx.mode==='child';
    if(el.id==='piProjId'){const p=typeof proj==='function'?proj():null;return !!(p&&typeof isChild==='function'&&isChild(p))||!!($('#piParentProj')&&$('#piParentProj').value)}
    if(el.dataset&&el.dataset.crf==='projectId'){const tr=el.closest('[data-crp]'),rp=tr&&typeof S!=='undefined'&&S.projects.find(x=>x.id===tr.dataset.crp);return !!(rp&&typeof isChild==='function'&&isChild(rp))}
    return false;
  };
  root.querySelectorAll('#pProjId,#piProjId').forEach(el=>{
    if(el.dataset.idFormatBound)return;el.dataset.idFormatBound='1';
    const syncLen=()=>{el.maxLength=allowSuf(el)?13:10};
    syncLen();
    el.addEventListener('focus',syncLen);
    el.addEventListener('input',()=>{syncLen();const pos=el.selectionStart;const v=normalizeProjectId(el.value,allowSuf(el),true);if(v!==el.value){el.value=v;try{el.setSelectionRange(Math.min(pos,v.length),Math.min(pos,v.length))}catch(_){}}});
    el.addEventListener('blur',()=>{el.value=normalizeProjectId(el.value,allowSuf(el),false)});
  });
  root.querySelectorAll('#pCrId,#piCrId,[data-crf="crId"]').forEach(el=>{
    if(el.dataset.idFormatBound)return;el.dataset.idFormatBound='1';
    el.setAttribute('maxlength','10');el.removeAttribute('inputmode');
    el.addEventListener('input',()=>{const pos=el.selectionStart;const v=normalizeCrId(el.value,true);if(v!==el.value){el.value=v;try{el.setSelectionRange(Math.min(pos,v.length),Math.min(pos,v.length))}catch(_){}}});
    el.addEventListener('blur',()=>{el.value=normalizeCrId(el.value,false)});
  });
  root.querySelectorAll('[data-crf="projectId"]').forEach(el=>{
    if(el.dataset.idFormatBound)return;el.dataset.idFormatBound='1';
    const syncLen=()=>{el.maxLength=allowSuf(el)?13:10};
    syncLen();
    el.addEventListener('focus',syncLen);
    el.addEventListener('input',()=>{syncLen();const pos=el.selectionStart;const v=normalizeProjectId(el.value,allowSuf(el),true);if(v!==el.value){el.value=v;try{el.setSelectionRange(Math.min(pos,v.length),Math.min(pos,v.length))}catch(_){}}});
    el.addEventListener('blur',()=>{el.value=normalizeProjectId(el.value,allowSuf(el),false)});
  });
}
function dateToISO(value){
  const v=String(value||'').trim();if(!v)return '';
  if(/^\d{4}-\d{2}-\d{2}$/.test(v))return v;
  const d=pDMY(v);return d==null?'':fd(d);
}
function isoToDMY(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return '';
  const [y,m,d]=value.split('-');return `${d}/${m}/${y}`;
}
let rDateInput=null,rDateMonth=null;
const rDateNames=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function rDateISO(t){const d=new Date(t);return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`}
function rDateDraw(){
  const pop=document.getElementById('rDatePop');if(!pop||!rDateMonth)return;
  const y=rDateMonth.getUTCFullYear(),m=rDateMonth.getUTCMonth();
  const first=new Date(Date.UTC(y,m,1)),offset=(first.getUTCDay()+6)%7;
  const selected=rDateInput?dateToISO(rDateInput.value):'',todayISO=rDateISO(today);
  let cells='';
  for(let i=0;i<42;i++){
    const d=new Date(Date.UTC(y,m,1-offset+i)),iso=rDateISO(d),outside=d.getUTCMonth()!==m;
    const holiday=!!(HM&&HM[iso]),weeklyOff=!(S.par.work||[1,2,3,4,5]).includes(d.getUTCDay());
    const blocked=holiday||weeklyOff,holidayName=holiday?(HM[iso].name||'Hari non-kerja'):(weeklyOff?'Di luar hari kerja':'');
    const classes=`r-date-day${outside?' muted':''}${iso===todayISO?' today':''}${iso===selected?' selected':''}${blocked?' holiday':''}`;
    cells+=`<button type="button" class="${classes}" data-rdate="${iso}" ${blocked?'disabled':''} title="${blocked?holidayName:'Pilih tanggal'}" aria-label="${d.getUTCDate()} ${rDateNames[d.getUTCMonth()]} ${d.getUTCFullYear()}${blocked?', '+holidayName:''}">${d.getUTCDate()}</button>`;
  }
  const todayBlocked=!!(HM&&HM[todayISO])||!(S.par.work||[1,2,3,4,5]).includes(new Date(today).getUTCDay());
  pop.innerHTML=`<div class="r-date-head"><div class="r-date-month">${rDateNames[m]} ${y}</div><div class="r-date-nav"><button type="button" data-rmonth="-1" aria-label="Bulan sebelumnya">‹</button><button type="button" data-rmonth="1" aria-label="Bulan berikutnya">›</button></div></div><div class="r-date-grid">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>`<span class="r-date-week">${x}</span>`).join('')}${cells}</div><div class="r-date-foot"><span class="r-date-legend"><i></i> Libur / cuti / non-kerja</span><div><button type="button" data-rdate-clear>Hapus</button><button type="button" data-rdate-today ${todayBlocked?'disabled title="Hari ini termasuk hari non-kerja"':''}>Hari ini</button></div></div>`;
}
function rDatePosition(){
  const pop=document.getElementById('rDatePop');if(!pop||!rDateInput)return;
  const vv=window.visualViewport,vw=vv?vv.width:innerWidth,vh=vv?vv.height:innerHeight,vTop=vv?vv.offsetTop:0,vLeft=vv?vv.offsetLeft:0;
  const a=rDateInput.getBoundingClientRect(),w=Math.min(264,Math.max(220,vw-16)),h=Math.min(pop.offsetHeight||310,Math.max(200,vh-16));
  pop.style.width=w+'px';
  let left=Math.max(vLeft+8,Math.min(a.left,vLeft+vw-w-8));
  let top=a.bottom+7;if(top+h>vTop+vh-8)top=Math.max(vTop+8,a.top-h-7);
  pop.style.left=left+'px';pop.style.top=top+'px';
}
function rDateOpen(input){
  const pop=document.getElementById('rDatePop');if(!pop)return;
  rDateInput=input;const val=dateToISO(input.value),d=val?new Date(val+'T00:00:00Z'):new Date(today);
  rDateMonth=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1));
  rDateDraw();pop.classList.add('open');rDatePosition();
}
function rDateClose(){const pop=document.getElementById('rDatePop');if(pop)pop.classList.remove('open');rDateInput=null}
function rDateSet(iso){if(!rDateInput)return;const input=rDateInput;input.value=iso?isoToDMY(iso):'';input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new Event('focusout',{bubbles:true}));rDateClose();input.focus()}
function enhanceDateInputs(root=document){
  const selector='#fStart,#fEnd,#pStart,#dpStart,#rkDue,#hDate,#qaSt,#qaEn,input[placeholder="dd/mm/yyyy"],input[data-f="start"],input[data-f="end"]';
  root.querySelectorAll(selector).forEach(input=>{
    if(input.dataset.calendarReady||input.readOnly||input.type==='date')return;
    input.dataset.calendarReady='1';
    const wrap=document.createElement('span');wrap.className='date-field';
    input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
    input.title='Ketik tanggal atau klik untuk memilih dari kalender';
    input.addEventListener('click',()=>rDateOpen(input));
    input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&(e.altKey||e.ctrlKey)){e.preventDefault();rDateOpen(input)}});
  });
  if(!document.getElementById('rDatePop')){
    const pop=document.createElement('div');pop.id='rDatePop';pop.className='r-date-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Pilih tanggal');document.body.appendChild(pop);
    pop.addEventListener('click',e=>{
      const nav=e.target.closest('[data-rmonth]');if(nav){rDateMonth.setUTCMonth(rDateMonth.getUTCMonth()+Number(nav.dataset.rmonth));rDateDraw();rDatePosition();return}
      const day=e.target.closest('[data-rdate]');if(day){if(day.disabled)return;rDateSet(day.dataset.rdate);return}
      if(e.target.closest('[data-rdate-today]')){const iso=rDateISO(today),d=new Date(today);if(!(HM&&HM[iso])&&(S.par.work||[1,2,3,4,5]).includes(d.getUTCDay()))rDateSet(iso);return}
      if(e.target.closest('[data-rdate-clear]'))rDateSet('');
    });
    document.addEventListener('pointerdown',e=>{if(pop.classList.contains('open')&&!pop.contains(e.target)&&e.target!==rDateInput)rDateClose()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pop.classList.contains('open'))rDateClose()});
    window.addEventListener('resize',()=>{if(pop.classList.contains('open'))rDatePosition()});
    window.addEventListener('scroll',()=>{if(pop.classList.contains('open'))rDatePosition()},true);
  }
}
function refreshEnhancements(){bindIdInputs();enhanceDateInputs()}
refreshEnhancements();
const _uxPending=new Set();let _uxQueued=false;
const uxFlush=()=>{_uxQueued=false;_uxPending.forEach(node=>{if(!node.isConnected)return;enhanceDateInputs(node);bindIdInputs(node)});_uxPending.clear()};
const uxObserver=new MutationObserver(records=>{
  for(const rec of records){for(const node of rec.addedNodes){
    if(node.nodeType!==1)continue;
    if(node.matches&&node.matches('.ov,section,div,form')&&(node.tagName==='INPUT'||(node.querySelector&&node.querySelector('input')))){
      _uxPending.add(node);
    }
  }}
  if(_uxPending.size&&!_uxQueued){_uxQueued=true;queueMicrotask(uxFlush)}
});
{const vw=document.getElementById('view');if(vw)uxObserver.observe(vw,{childList:true,subtree:false})}
uxObserver.observe(document.body,{childList:true,subtree:false});

// ===== RENCALA ADMIN AUTH (Supabase Auth + server-side role check) =====
let ADMIN_SESSION=null,ADMIN_EMAIL='';
function syncAdminVars(){const a=AUTH.admin();ADMIN_SESSION=a||null;ADMIN_EMAIL=(a&&a.email)||''}
AUTH.onChange(syncAdminVars);syncAdminVars();
/* log Admin (dulu di blok terpisah + pembungkus adminSignIn/adminUnlock; sekarang langsung di fungsinya) */
const DEVID=(()=>{try{return(localStorage.getItem('rencala.dev')||'').slice(0,6)}catch(e){return''}})();
const devInfo=()=>{const u=navigator.userAgent||'',b=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'Browser',o=/Windows/.test(u)?'Windows':/Android/.test(u)?'Android':/iPhone|iPad/.test(u)?'iOS':/Mac OS/.test(u)?'macOS':/Linux/.test(u)?'Linux':'OS';return b+' · '+o+(DEVID?' · #'+DEVID:'')};
const logEv=(action,pid)=>{const p=S.projects.find(x=>x.id===pid);return adminRpc('admin_log_event',{p_action:action,p_project_id:pid||'',p_project_name:p?p.name:'',p_device:devInfo()}).catch(e=>{console.warn('log admin gagal ('+action+')',e);})};
async function adminSignIn(email,password){
  const s=await AUTH.passwordSignIn(email,password);
  let ok;
  try{ok=await AUTH.rpcWith(s.access_token,'rc_is_admin')}
  catch(e){
    if(e.status===404){
      try{ok=await AUTH.rpcWith(s.access_token,'is_super_admin')}
      catch(e2){throw new Error('Tidak dapat memverifikasi hak Admin. Jalankan supabase-editor-approval.sql di Supabase.')}
    }else throw new Error('Tidak dapat memverifikasi hak Admin ('+e.message+').');
  }
  if(ok!==true)throw new Error('Akun ini tidak memiliki akses Admin.');
  AUTH.setAdmin(Object.assign(s,{email}));      // hanya di tab ini (sessionStorage), umur maks 12 jam, idle 30 menit
  if(window.ROLE)await ROLE.load();
  if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
  logEv('login');
  return true;
}
async function adminSignOut(reason){
  if(window.ROLE)ROLE.reset();                  // reset peran DULU supaya tidak ada panggilan admin dgn token anon
  try{if(typeof cloudPush==='function'&&cloudReady)await Promise.race([cloudPush(),new Promise(r=>setTimeout(r,4000))])}catch(e){warn('simpan sebelum keluar',e)}
  await AUTH.logoutAdmin();                     // cabut sesi di server + hapus dari browser
  try{localStorage.removeItem('rencala.role.cache');localStorage.removeItem(typeof ADM_CODE_KEY==='string'?ADM_CODE_KEY:'rencala.adm.codes')}catch(e){}
  S.view='home';render();
  try{if(typeof cloudLoad==='function'&&cloudReady)await cloudLoad()}catch(e){warn('muat ulang setelah keluar',e)}   // buang proyek khusus Admin dari tampilan tanpa perlu hard refresh
  if(window.ROLE)await ROLE.load();
  if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
  render();
  if(reason==='expired'&&typeof toast==='function')toast('Sesi Admin berakhir. Silakan masuk kembali.');
}
/* batas sesi Admin: aktivitas pengguna memperpanjang masa idle; umur mutlak 12 jam tidak bisa diperpanjang */
(function(){
  ['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>AUTH.touch(),{passive:true,capture:true}));
  const chk=()=>{if(AUTH.admin()&&AUTH.adminExpired())adminSignOut('expired')};
  setInterval(chk,15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});
})();
/* ===== Kode akses proyek (pengunjung) & kontrol visibilitas (Admin) ===== */
function codeBar(){return `<div class="codebar"><div><b>Punya kode akses proyek?</b><span>Masukkan kode untuk membuka timeline proyek (hanya lihat).</span></div><button class="btn" id="openCode" type="button">Masukkan kode</button></div>`}
function visKey(id){const v=(VIS[id]&&VIS[id].vis)||'private';return v==='public'?'public':v==='listed'?'listed':'private'}
function visShort(id){const k=visKey(id);return k==='public'?'Publik':k==='listed'?'Terdaftar':'Privat'}
function visLbl(id){const v=VIS[id]||{},a=[visShort(id)];if(v.code)a.push('Kode aktif');return a.join(' · ')}
/* .codebar styles sudah terpusat di <style> utama */
function openCodeModal(){
  let o=document.getElementById('ovCode');
  if(!o){
    o=document.createElement('div');o.className='ov';o.id='ovCode';
    o.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="Masukkan kode akses"><div class="gs-head"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"></path><path d="m21 2-9.6 9.6"></path><circle cx="7.5" cy="15.5" r="5.5"></circle></svg><input id="acCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXXX" aria-label="Kode akses proyek"/><button type="button" class="gs-esc" data-close="true" aria-label="Tutup">Esc</button></div><div class="ac-body"><p class="ac-note">Masukkan kode 5–6 karakter dari pemilik proyek untuk membuka dalam mode lihat saja.</p><p class="err" id="acErr" role="alert"></p></div><div class="gs-foot ac-foot"><button class="btn ac-go" id="acGo" type="button">Buka proyek</button></div></div>';
    document.body.appendChild(o);
    const inp=o.querySelector('#acCode');
    inp.addEventListener('input',()=>{const raw=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);inp.value=raw});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')redeemCode()});
    o.querySelector('#acGo').onclick=redeemCode;
  }
  closeAll();document.getElementById('acErr').textContent='';o.classList.add('on');
  setTimeout(()=>{const i=document.getElementById('acCode');if(i)i.focus()},50);
}
async function redeemCode(){
  const inp=document.getElementById('acCode'),err=document.getElementById('acErr'),btn=document.getElementById('acGo');
  if(!inp||btn.disabled)return;
  {const n=inp.value.replace(/[^A-Za-z0-9]/g,'').length;if(n<5||n>6){err.textContent='Kode terdiri dari 5–6 huruf/angka, contoh: A7K2P.';return}}
  btn.disabled=true;err.textContent='Memeriksa…';
  try{
    const r=await rpc('access_redeem',{p_code:inp.value});
    if(r&&r.ok){
      inp.value='';closeAll();await cloudLoad();
      if(window.ROLE)await ROLE.load();
      if(S.projects.some(p=>p.id===r.project)){S.cur=r.project;RESET=1;S.view='dash'}
      render();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
      toast('Akses lihat dibuka: '+(r.name||'proyek'));
    }else if(r&&r.locked)err.textContent=lockMsg(r);
    else if(r&&r.err==='format')err.textContent='Format kode tidak sesuai.';
    else if(r&&r.err==='auth')err.textContent='Sesi belum siap. Muat ulang halaman lalu coba lagi.';
    else err.textContent='Kode tidak dikenali atau sudah diganti. Minta kode terbaru ke pemilik proyek.';
  }catch(e){err.textContent='Tidak dapat menghubungi server ('+((e&&e.message)||'error')+').'}
  finally{btn.disabled=false}
}
function rcConfirm(title,msg,okTxt,danger){
  return new Promise(res=>{
    const d=document.createElement('div');d.className='rcdlg on';
    d.innerHTML=`<div class="rcdlg-box" role="alertdialog" aria-modal="true"><h3>${esc(title||'Konfirmasi')}</h3><p>${esc(msg||'').replace(/\n/g,'<br>')}</p><div class="acts"><button class="btn ghost" id="rcCfNo" type="button">Batal</button><button class="btn ${danger?'danger':''}" id="rcCfOk" type="button">${esc(okTxt||'Ya, lanjutkan')}</button></div></div>`;
    document.body.appendChild(d);
    const done=v=>{d.remove();res(v)};
    d.querySelector('#rcCfNo').onclick=()=>done(false);
    d.querySelector('#rcCfOk').onclick=()=>done(true);
    d.addEventListener('mousedown',e=>{if(e.target===d)done(false)});
    d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();done(false)}if(e.key==='Enter'){e.preventDefault();done(true)}});
    setTimeout(()=>{const b=d.querySelector('#rcCfOk');if(b)b.focus()},10);
  });
}
const ADM_CODE_KEY='rencala.adm.codes';
function loadAdminCodes(){try{return JSON.parse(localStorage.getItem(ADM_CODE_KEY)||'{}')||{}}catch(e){return{}}}
function getAdminCode(id){const m=loadAdminCodes();return(m&&typeof m[id]==='string')?m[id]:''}
function setAdminCode(id,code){
  try{
    const m=loadAdminCodes();
    if(code)m[id]=String(code);else delete m[id];
    localStorage.setItem(ADM_CODE_KEY,JSON.stringify(m));
  }catch(e){}
}
async function copyAdminCode(code){
  if(!code)return toast('Belum ada kode untuk disalin');
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(code)}
    else{const t=document.createElement('textarea');t.value=code;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}
    toast('Kode akses '+code+' disalin');
  }catch(e){toast('Gagal menyalin otomatis. Salin kode dari kotak teks.')}
}
async function releaseAccess(){
  const p=proj();if(!p||!(VIS[p.id]&&VIS[p.id].grant))return;
  if(!(await rcConfirm('Lepas akses lihat','Lepas akses lihat ke "'+p.name+'" di perangkat ini? Anda perlu memasukkan kodenya lagi untuk membukanya.','Lepas akses',true)))return;
  try{await rpc('access_release',{p_project:p.id});await cloudLoad();if(window.ROLE)await ROLE.load();S.view='home';render();if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');toast('Akses dilepas')}
  catch(e){toast('Gagal melepas akses')}
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#openCode,#goCode'))openCodeModal()});
function adminSmp(id){
  const p=S.projects.find(x=>x.id===id);if(!p)return;
  if(!p.smp&&!(VIS[id]&&VIS[id].vis==='public'))return toast('Jadikan publik dulu');
  if(p.smp)delete p.smp;else p.smp=true;
  render();toast(p.smp?'Ditandai sebagai proyek contoh':'Tidak lagi proyek contoh');
}
let admVisCurId=null,admVisSel='private';
function syncAdmVisOpts(){
  document.querySelectorAll('#admVisOpts [data-vis-opt]').forEach(b=>{
    const on=b.dataset.visOpt===admVisSel;
    b.classList.toggle('on',on);
    b.setAttribute('aria-checked',on?'true':'false');
  });
  const rw=$('#admVisRevokeWrap'),cur=admVisCurId?visKey(admVisCurId):'private';
  if(rw)rw.hidden=!(admVisSel==='private'&&cur!=='private');
}
function adminVis(id){
  const p=S.projects.find(x=>x.id===id);if(!p)return;
  const ov=$('#ovAdmVis');if(!ov)return;
  admVisCurId=id;admVisSel=visKey(id);
  const info=$('#admVisInfo'),err=$('#admVisErr'),rk=$('#admVisRevoke');
  if(info)info.textContent='Pilih siapa saja yang bisa melihat "'+(p.name||id)+'" di Cari cepat dan workspace.';
  if(err)err.textContent='';
  if(rk)rk.checked=false;
  syncAdmVisOpts();
  ov.classList.add('on');
  setTimeout(()=>{const f=ov.querySelector('#admVisOpts [data-vis-opt].on')||ov.querySelector('#admVisOpts [data-vis-opt]');if(f)f.focus()},20);
}
document.addEventListener('click',e=>{
  const opt=e.target.closest&&e.target.closest('#admVisOpts [data-vis-opt]');
  if(opt){admVisSel=opt.dataset.visOpt;syncAdmVisOpts();const err=$('#admVisErr');if(err)err.textContent='';}
});
if($('#admVisSave'))$('#admVisSave').onclick=async()=>{
  const id=admVisCurId,nx=admVisSel,p=S.projects.find(x=>x.id===id);
  const cur=visKey(id),btn=$('#admVisSave'),err=$('#admVisErr');
  const revokeViews=!!(nx==='private'&&$('#admVisRevoke')&&$('#admVisRevoke').checked);
  if(!id)return;
  if(nx===cur){closeAll();return}
  if(nx==='public'&&!(await rcConfirm('Jadikan proyek publik?','Jadikan "'+(p?p.name:id)+'" PUBLIK?\n\nSiapa pun yang tahu alamat web bisa melihat seluruh isinya (aktivitas, jadwal, risiko) dan menyalinnya. Pastikan ini proyek contoh berisi data karangan, bukan proyek asli.','Jadikan publik',false)))return;
  if(nx==='private'){
    const msg=revokeViews
      ?'Kembalikan "'+(p?p.name:id)+'" ke PRIVAT dan cabut SEMUA akses lihat yang sebelumnya sudah disetujui? Viewer lama tidak lagi dapat membuka proyek ini.'
      :'Kembalikan "'+(p?p.name:id)+'" ke PRIVAT? Proyek tidak lagi muncul di Cari cepat bagi pengguna baru. Viewer yang sudah disetujui tetap bisa membaca sampai dicabut manual.';
    if(!(await rcConfirm('Kembalikan ke privat?',msg,'Jadikan privat',revokeViews)))return;
  }
  btn.disabled=true;if(err)err.textContent='';
  try{
    let r;
    try{
      r=await adminRpc('admin_set_visibility',{p_project:id,p_visibility:nx,p_revoke_views:revokeViews});
    }catch(e0){
      const m0=(e0&&e0.message)||'';
      if(/404|could not find|function/i.test(m0)){
        r=await adminRpc('admin_set_visibility',{p_project:id,p_visibility:nx});
        if(revokeViews)toast('Opsi cabut otomatis memerlukan update supabase-visibility-directory.sql.');
      }else throw e0;
    }
    if(!r||r.ok!==true){
      if(nx==='listed'&&r&&(r.err==='badvis'||r.err==='bad_visibility'))throw new Error('Server belum mendukung opsi Terdaftar. Jalankan supabase-visibility-directory.sql di SQL Editor Supabase terlebih dulu.');
      throw new Error('Server menolak perubahan.');
    }
    VIS[id]=Object.assign(VIS[id]||{},{vis:nx});
    if(typeof window.rcInvalidateDir==='function')window.rcInvalidateDir();
    closeAll();render();
    const revN=r&&typeof r.revoked_views==='number'?r.revoked_views:0;
    toast(nx==='public'?'Proyek kini publik (baca saja)':nx==='listed'?'Proyek kini Terdaftar (minta akses) di Cari cepat':revN>0?`Proyek kini privat · ${revN} akses lihat dicabut`:'Proyek kini privat (tersembunyi)');
  }catch(e){
    const msg=(e&&e.message)||'Gagal mengubah visibilitas.';
    if(err)err.textContent=(nx==='listed'&&/badvis|constraint|check|visibility|404/i.test(msg))
      ?'Opsi Terdaftar belum aktif di database. Jalankan supabase-visibility-directory.sql di Supabase SQL Editor dulu.'
      :msg;
  }finally{btn.disabled=false}
};
let admCodeCurId=null;
function syncAdmCodeModal(){
  const id=admCodeCurId,p=S.projects.find(x=>x.id===id),v=VIS[id]||{};
  const has=!!v.code,known=has?getAdminCode(id):'';
  const info=$('#admCodeInfo'),val=$('#admCodeVal'),cp=$('#admCodeCopy'),rf=$('#admCodeRefresh'),cl=$('#admCodeClear'),err=$('#admCodeErr');
  if(err)err.textContent='';
  if(info)info.textContent=p?('Kelola kode akses lihat untuk "'+(p.name||id)+'".'):'';
  if(val){
    val.value=known||'';
    val.placeholder=has?'Kode aktif (klik Buat kode baru untuk tampilkan)':'Belum ada kode';
  }
  if(cp)cp.disabled=!known;
  if(rf)rf.textContent=has?'↻ Buat kode baru':'+ Buat kode akses';
  if(cl)cl.hidden=!has;
}
function adminCode(id){
  admCodeCurId=id;
  syncAdmCodeModal();
  const ov=$('#ovAdmCode');if(ov)ov.classList.add('on');
}
async function adminNewCode(id){
  const has=!!(VIS[id]&&VIS[id].code);
  if(has){
    const ok=await rcConfirm('Buat kode akses baru?','Kode lama dan semua akses lihat yang dibuka dengannya akan langsung tidak berlaku.','Buat kode baru',false);
    if(!ok)return null;
  }
  const r=await adminRpc('admin_new_access_code',{p_project:id});
  if(!r||!r.ok||!r.code){
    console.warn('admin_new_access_code respons:',r);
    throw new Error('Server menolak pembuatan kode.'+(r&&(r.err||r.error||r.message)?' ('+(r.err||r.error||r.message)+')':''));
  }
  VIS[id]=Object.assign(VIS[id]||{},{code:true});
  setAdminCode(id,r.code);
  render();
  if(admCodeCurId===id&&$('#ovAdmCode')&&$('#ovAdmCode').classList.contains('on'))syncAdmCodeModal();
  toast('Kode akses baru dibuat: '+r.code);
  return r.code;
}
async function adminClearCode(id){
  if(!(VIS[id]&&VIS[id].code))return false;
  const ok=await rcConfirm('Hapus kode akses?','Pengunjung yang menggunakan kode ini tidak akan bisa membuka proyek lagi.','Hapus kode',true);
  if(!ok)return false;
  await adminRpc('admin_clear_access_code',{p_project:id});
  VIS[id]=Object.assign(VIS[id]||{},{code:false});
  setAdminCode(id,'');
  render();
  if(admCodeCurId===id&&$('#ovAdmCode')&&$('#ovAdmCode').classList.contains('on'))syncAdmCodeModal();
  toast('Kode akses dihapus');
  return true;
}
if($('#admCodeCopy'))$('#admCodeCopy').onclick=()=>copyAdminCode($('#admCodeVal')?$('#admCodeVal').value:'');
if($('#admCodeRefresh'))$('#admCodeRefresh').onclick=async()=>{
  const id=admCodeCurId,btn=$('#admCodeRefresh'),err=$('#admCodeErr');if(!id)return;
  btn.disabled=true;if(err)err.textContent='';
  try{await adminNewCode(id)}catch(e){if(err)err.textContent=(e&&e.message)||'Gagal membuat kode akses.'}finally{btn.disabled=false;syncAdmCodeModal()}
};
if($('#admCodeClear'))$('#admCodeClear').onclick=async()=>{
  const id=admCodeCurId,btn=$('#admCodeClear'),err=$('#admCodeErr');if(!id)return;
  btn.disabled=true;if(err)err.textContent='';
  try{await adminClearCode(id)}catch(e){if(err)err.textContent=(e&&e.message)||'Gagal menghapus kode.'}finally{btn.disabled=false;syncAdmCodeModal()}
};
async function adminRpc(fn,args){
  const expired='Sesi Admin berakhir. Silakan masuk kembali.';
  if(!AUTH.admin())throw new Error(expired);
  if(AUTH.adminExpired()){adminSignOut('expired');throw new Error(expired)}
  AUTH.touch();
  try{await AUTH.ensure()}catch(e){throw new Error(expired)}
  if(!AUTH.admin())throw new Error(expired);
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:AUTH.headers(),body:JSON.stringify(args||{})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.message||d.details||('RPC gagal ('+r.status+')'));
  return d;
}
function adminLoginOpen(){const ov=document.getElementById('ovAdminLogin'),err=document.getElementById('adminLoginErr'),pw=document.getElementById('adminPassword'),eye=document.getElementById('adminPwEye');if(err)err.textContent='';if(pw)pw.type='password';if(eye){eye.setAttribute('aria-pressed','false');eye.setAttribute('aria-label','Tampilkan password');eye.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'}ov.classList.add('on');setTimeout(()=>document.getElementById('adminEmail').focus(),30)}
let ADMQ='',ADM_COLLAPSED={},ADM_TAB='active';
function admRowHTML(p,isChildRow,parProj,kidCount,collapsed,isLastChild){
  const l=!!(LK[p.id]&&LK[p.id].locked);
  const par=isParent(p),arch=!!p.archived;
  const kindTxt=par?`<span class="adm-kind">Parent · ${kidCount} Child</span>`:isChildRow?`<span class="adm-kind child">Child · ${esc(parProj?parProj.name:'Parent')}</span>`:`<span class="adm-kind solo">Tunggal</span>`;
  const archTxt=arch?` <span class="arch-tag">Arsip${p.archAt?' · '+dmy(p.archAt):''}</span>`:'';
  const n=l?null:S.tasks.filter(t=>t.pid===p.id&&t.type!=='phase').length;
  const ids=[p.projectId?'Project ID '+p.projectId:'',p.crId?'CR '+p.crId:''].filter(Boolean).join(' · ');
  const b=(a,t,c,dis,tip)=>`<button class="btn ${c==null?'ghost':c}" data-pa="${a}" data-pid="${esc(p.id)}"${dis?' disabled':''}${tip?` title="${qa(tip)}"`:''}>${t}</button>`;
  const hasCode=!!(VIS[p.id]&&VIS[p.id].code),knownCode=hasCode?getAdminCode(p.id):'';
  const codePh=hasCode?'Kode aktif (↻ refresh)':'Belum ada kode';
  const codeRow=`<div class="adm-code-row"><input type="text" class="adm-code-inp" readonly value="${esc(knownCode)}" placeholder="${esc(codePh)}" aria-label="Kode akses ${qa(p.name||p.id)}" title="${hasCode?(knownCode?'Kode akses (tidak bisa diedit langsung)':'Kode aktif di server. Klik ↻ untuk membuat kode baru agar tampil.'):'Belum ada kode akses. Klik Buat untuk membuat kode.'}">${knownCode?`<button type="button" class="btn ghost adm-code-btn" data-adm-copycode="${esc(p.id)}" title="Salin kode akses">Salin</button>`:''}<button type="button" class="btn ghost adm-code-btn" data-adm-refreshcode="${esc(p.id)}" title="${hasCode?'Buat ulang (refresh) kode akses baru':'Buat kode akses baru'}">${hasCode?'↻':'+ Buat'}</button>${hasCode?`<button type="button" class="btn ghost adm-code-btn danger" data-adm-clearcode="${esc(p.id)}" title="Hapus kode akses">×</button>`:''}<button type="button" class="btn ghost adm-code-btn" data-adm-share="${esc(p.id)}" title="Kelola link share (khusus Admin)">Link</button></div>`;
  const prefix=par&&kidCount>0
    ?`<button type="button" class="adm-exp" data-adm-tog="${esc(p.id)}" aria-expanded="${collapsed?'false':'true'}" title="${collapsed?'Tampilkan':'Sembunyikan'} ${kidCount} Child Project">${collapsed?'▸':'▾'}</button>`
    :isChildRow
      ?`<span class="adm-tree" aria-hidden="true">${isLastChild?'└':'├'}</span>`
      :'';
  const rowCls=par?'adm-row-parent':isChildRow?'adm-row-child':'';
  const acts=arch
    ?`${l?`<button hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-unlock="${esc(p.id)}">Buka kunci</button>`:`<button hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-relock="${esc(p.id)}">Kunci ulang</button>`}${b('restore','Pulihkan','ghost',l,'Buka kunci dulu untuk memulihkan dari arsip')}<button type="button" class="btn ghost adm-more" data-adm-more="${esc(p.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Menu lainnya" title="Menu lainnya">⋯</button>`
    :`${l?`<button hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-unlock="${esc(p.id)}">Buka kunci</button>`:''}${b('info','Info','ghost',l,'Buka kunci dulu untuk mengubah info')}${par?'':b('dup','Duplikat','ghost',l,'Buka kunci dulu untuk menduplikat')}${l?'':`<button hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-relock="${esc(p.id)}">Kunci ulang</button>`}<button type="button" class="btn ghost adm-more" data-adm-more="${esc(p.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Menu lainnya" title="Menu lainnya">⋯</button>`;
  const vk=visKey(p.id),vCls=vk==='public'?' pub':vk==='listed'?' listed':'';
  return `<tr${rowCls?` class="${rowCls}"`:''}><td><div class="adm-pcell">${prefix}<div class="adm-proj adm-open" role="button" tabindex="0" data-pa="open" data-pid="${esc(p.id)}" title="Klik untuk membuka proyek"><span class="adm-av${isChildRow?' sm':''}" style="background:${esc(p.color||'#6B778C')}">${esc(String(p.key||'?').slice(0,2).toUpperCase())}</span><div class="adm-pt"><b>${esc(p.name||'Tanpa nama')}</b> ${kindTxt}${archTxt}<div class="mut">${esc(p.key||'')} · ${esc(p.id)}</div></div></div></div></td><td>${esc(ids||'—')}<div class="mut">${par?kidCount+' Child Project':n==null?'Isi tidak dimuat (terkunci)':n+' aktivitas'}</div></td><td><div class="adm-acc"><span class="admin-status ${l?'locked':'open'}">${l?'Terkunci':'Tidak terkunci'}</span><span class="adm-vis${vCls}">${visLbl(p.id)}</span>${codeRow}</div></td><td><div class="admin-actions adm3">${acts}</div></td></tr>`;
}
function admRows(){
  const q=ADMQ.trim().toLowerCase();
  const byName=(a,b)=>String(a.name||'').localeCompare(String(b.name||''),'id');
  const match=p=>[p.name,p.key,p.projectId,p.crId,p.id].some(v=>String(v||'').toLowerCase().includes(q));
  const allP=(S.projects||[]).filter(p=>!p.ph);
  const ps=ADM_TAB==='arch'?allP.filter(p=>!!p.archived):allP.filter(p=>!p.archived);
  if(ADM_TAB==='arch'){
    const list=ps.filter(p=>!q||match(p)).sort((a,b)=>(b.archAt||0)-(a.archAt||0)||byName(a,b));
    if(!list.length){
      return '<tr><td colspan="4"><div class="adm-scope-arch-empty">'+(q?'<strong>Tidak ditemukan</strong>Tidak ada proyek arsip yang cocok dengan pencarian.':'<strong>Arsip masih kosong</strong>Proyek yang diarsipkan Admin akan tampil di sini dan bisa dipulihkan kapan saja.')+'</div></td></tr>';
    }
    return list.map(p=>{
      const parRef=isChild(p)?parentOf(p):null;
      const kids=isParent(p)?childrenOf(p.id).filter(c=>c.archived):[];
      return admRowHTML(p,isChild(p),parRef,kids.length,false,false);
    }).join('');
  }
  const roots=ps.filter(p=>!isChild(p)).sort((a,b)=>{
    const pa=isParent(a)?0:1,pb=isParent(b)?0:1;
    return pa!==pb?pa-pb:byName(a,b);
  });
  const html=[];
  for(const p of roots){
    const kids=isParent(p)?childrenOf(p.id).filter(c=>!c.archived).slice().sort(byName):[];
    if(q){
      const pMatch=match(p);
      const kMatch=kids.filter(match);
      if(!pMatch&&!kMatch.length)continue;
      const shownKids=kMatch.length?kMatch:kids;
      html.push(admRowHTML(p,false,null,kids.length,false,false));
      shownKids.forEach((c,idx)=>html.push(admRowHTML(c,true,p,0,false,idx===shownKids.length-1)));
    }else{
      const collapsed=!!(isParent(p)&&kids.length&&ADM_COLLAPSED[p.id]);
      html.push(admRowHTML(p,false,null,kids.length,collapsed,false));
      if(!collapsed)kids.forEach((c,idx)=>html.push(admRowHTML(c,true,p,0,false,idx===kids.length-1)));
    }
  }
  if(!html.length)return '<tr><td colspan="4"><div class="admin-empty">'+(q?'Tidak ada proyek yang cocok.':'Belum ada proyek aktif.')+'</div></td></tr>';
  return html.join('');
}
function adminView(){
  const allP=(S.projects||[]).filter(p=>!p.ph);
  const ps=allP.filter(p=>!p.archived),archP=allP.filter(p=>!!p.archived);
  const locked=allP.filter(p=>LK[p.id]&&LK[p.id].locked).length;
  const parents=ps.filter(isParent).length,children=ps.filter(isChild).length,solo=Math.max(0,ps.length-parents-children);
  $('#view').innerHTML=`<div class="admin-wrap"><div class="admin-head"><div><h2>Admin Control Center</h2></div><span class="admin-user">${esc(ADMIN_EMAIL)}</span><button class="btn ghost" id="adminLogout">Keluar</button></div><details class="admin-panel adm-guide"><summary>Panduan Admin</summary><div class="adm-gd">
<div class="adm-gc"><h4>Masuk &amp; sesi</h4><ul><li>Masuk lewat <strong>Pengaturan → Admin</strong>.</li><li>Sesi berlaku maksimal 12 jam di tab aktif dan berakhir otomatis setelah 30 menit tanpa aktivitas.</li><li>Tombol <strong>Keluar</strong> mengakhiri sesi di server.</li></ul></div>
<div class="adm-gc"><h4>Kelola proyek &amp; Arsip</h4><ul><li>Parent &amp; Child Project tampil berkelompok. Klik <strong>▾/▸</strong> untuk melipat atau membuka Child Project.</li><li>Hanya <strong>Admin</strong> yang dapat mengarsipkan atau memulihkan proyek (baik dari tab <strong>Arsip</strong> di sini maupun menu <strong>Aksi</strong> di dalam proyek).</li><li>Menu <strong>⋯</strong> berisi ubah Key, buka kunci, visibilitas, arsip/pulihkan, kunci ulang, dan hapus permanen.</li></ul></div>
<div class="adm-gc"><h4>Password &amp; kunci</h4><ul><li><strong>Buka kunci</strong> menghapus password di server; <strong>Kunci ulang</strong> membuat password baru.</li><li>Salah password 8 kali dikunci sementara 15 menit.</li></ul></div>
<div class="adm-gc"><h4>Kode akses</h4><ul><li>Dikelola langsung di kolom <strong>Akses</strong> lewat tombol <strong>Salin</strong>, <strong>↻</strong> / <strong>+ Buat</strong>, dan <strong>×</strong>.</li><li>Membuat kode baru otomatis menonaktifkan kode sebelumnya.</li></ul></div>
<div class="adm-gc"><h4>Persetujuan</h4><ul><li><strong>Persetujuan editor:</strong> setujui, tolak, atau cabut akses edit per proyek.</li><li><strong>Permintaan hapus:</strong> setujui atau tolak pengajuan hapus dari non-admin.</li></ul></div>
<div class="adm-gc"><h4>Log aktivitas</h4><ul><li>Mencatat aktivitas login, buka kunci, perubahan, dan penghapusan proyek.</li></ul></div>
</div></details><div class="admin-kpis"><div class="admin-kpi"><small>Proyek aktif</small><strong>${ps.length}</strong><div class="mut" style="font-size:11.5px;margin-top:3px">${parents} Parent · ${children} Child · ${solo} Tunggal</div></div><div class="admin-kpi"><small>Diarsipkan</small><strong>${archP.length}</strong><div class="mut" style="font-size:11.5px;margin-top:3px">Khusus kelola Admin</div></div><div class="admin-kpi"><small>Proyek terkunci</small><strong>${locked}</strong></div><div class="admin-kpi"><small>Role</small><strong style="font-size:18px">Super Admin</strong></div></div><section class="admin-panel"><div class="adm-phead"><h3 style="margin:0">${ADM_TAB==='arch'?'Arsip proyek':'Kelola proyek'}</h3><div class="adm-scope" role="tablist" aria-label="Menu proyek Admin"><button type="button" data-adm-tab="active" role="tab" aria-selected="${ADM_TAB==='active'}" class="${ADM_TAB==='active'?'on':''}">Aktif <b>${ps.length}</b></button><button type="button" data-adm-tab="arch" role="tab" aria-selected="${ADM_TAB==='arch'}" class="${ADM_TAB==='arch'?'on':''}">Arsip <b>${archP.length}</b></button></div><span style="flex:1"></span><input id="admQ" type="search" class="adm-search" placeholder="Cari nama, key, Project ID, CR ID…" aria-label="Cari proyek" value="${esc(ADMQ)}" autocomplete="off"></div><div style="overflow:auto"><table class="admin-table adm-projs"><thead><tr><th>Proyek</th><th>Info</th><th>Akses</th><th style="text-align:right">Tindakan</th></tr></thead><tbody id="admRows">${admRows()}</tbody></table></div></section></div>`;
}
async function adminUnlock(id,button){
  const was=!!(LK[id]&&LK[id].locked);
  if(!(await rcConfirm('Buka kunci proyek?','Password proyek akan dihapus dari server dan semua aktivitas dapat dibuka tanpa password.','Buka kunci',false)))return;
  button.disabled=true;button.textContent='Memproses…';badge('membuka kunci proyek…',true);
  try{const result=await adminRpc('admin_unlock_project',{p_id:id});if(!result||result.ok!==true)throw new Error(result&&result.err==='notfound'?'Proyek tidak ditemukan di server.':'Server menolak pembukaan kunci.');
    delete LK[id];delPW(id);
    // Muat ulang data proyek tanpa password setelah password server dihapus
    const g=await rpc('proj_get',{p_id:id,p_pw:''});
    if(g&&g.ok){const p=S.projects.find(x=>x.id===id);if(p&&g.meta)Object.assign(p,g.meta,{id});S.tasks=S.tasks.filter(t=>t.pid!==id).concat(g.tasks||[]);S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===id)).concat(g.snaps||[]);LK[id]={locked:false,ok:true};SYNCED[id]=JSON.stringify(pay(id));if(was)logEv('unlock',id);}
    else{await cloudLoad()}   // server sudah terbuka tapi isi gagal dimuat: sinkronkan ulang agar status kunci tidak salah tampil
    render();badge('Proyek berhasil dibuka',true);
  }catch(e){toast(e.message||'Gagal membuka kunci proyek.');button.disabled=false;button.textContent='Buka kunci'}
}
document.getElementById('goAdmin').addEventListener('click',()=>{if(!ADMIN_SESSION){adminLoginOpen();return}S.view='admin';render()});
const RC_EYE_ON='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const RC_EYE_OFF='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
window.resetPwEyes=function(root){
  (root||document).querySelectorAll('.pw-eye[data-pw-for]').forEach(btn=>{
    const inp=document.getElementById(btn.dataset.pwFor);
    if(inp)inp.type='password';
    btn.setAttribute('aria-pressed','false');
    btn.setAttribute('aria-label','Tampilkan password');
    btn.innerHTML=RC_EYE_ON;
  });
};
document.addEventListener('click',e=>{
  const eye=e.target&&e.target.closest&&e.target.closest('.pw-eye[data-pw-for]');
  if(!eye)return;
  const inp=document.getElementById(eye.dataset.pwFor);
  if(!inp)return;
  const show=inp.type==='password';
  inp.type=show?'text':'password';
  eye.setAttribute('aria-pressed',show?'true':'false');
  eye.setAttribute('aria-label',show?'Sembunyikan password':'Tampilkan password');
  eye.innerHTML=show?RC_EYE_OFF:RC_EYE_ON;
  inp.focus({preventScroll:true});
});
const initAdminLogin=()=>{
  const submit=document.getElementById('adminLoginSubmit');
  const email=document.getElementById('adminEmail');
  const password=document.getElementById('adminPassword');
  if(submit)submit.addEventListener('click',async()=>{const b=submit,err=document.getElementById('adminLoginErr');b.disabled=true;b.textContent='Memeriksa…';err.textContent='';try{await adminSignIn(email.value.trim(),password.value);document.getElementById('ovAdminLogin').classList.remove('on');password.value='';window.resetPwEyes(document.getElementById('ovAdminLogin'));S.view='admin';render();badge('memuat proyek Admin…',true);await cloudLoad();if(window.ROLE)await ROLE.load();if(S.view==='admin')render()}catch(e){err.textContent=e.message||'Login gagal.'}finally{b.disabled=false;b.textContent='Masuk'}});
  if(email)email.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(password&&!password.value)password.focus();else if(submit)submit.click()}});
  if(password)password.addEventListener('keydown',e=>{if(e.key==='Enter'&&submit)submit.click()});
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAdminLogin);
else initAdminLogin();
document.getElementById('view').addEventListener('click',e=>{if(e.target.closest('#adminLogout')){adminSignOut();return}const b=e.target.closest('[data-admin-unlock]');if(b)adminUnlock(b.dataset.adminUnlock,b)});

S.view='home';   // aplikasi selalu dibuka di Beranda
/* ===== Peningkatan: navigasi HP (drawer), menu aksi, pencarian proyek, muat library PPT saat perlu ===== */
let PPTP=null;
const PPT_SRC=['https://cdn.jsdelivr.net/npm/pptxgenjs@4.0.1/dist/pptxgen.bundle.js','https://unpkg.com/pptxgenjs@4.0.1/dist/pptxgen.bundle.js'];
function loadPptx(){
  if(typeof PptxGenJS!=='undefined')return Promise.resolve();
  if(PPTP)return PPTP;
  const one=u=>new Promise((res,rej)=>{const e=document.createElement('script');e.src=u;e.async=true;e.onload=()=>typeof PptxGenJS!=='undefined'?res():(e.remove(),rej(new Error('pptx')));e.onerror=()=>{e.remove();rej(new Error('pptx'))};document.head.appendChild(e)});
  return PPTP=PPT_SRC.reduce((p,u)=>p.catch(()=>one(u)),Promise.reject()).catch(x=>{PPTP=null;throw x});
}
function closeMore(){const h=$('#hMore'),b=$('#moreBtn');if(h)h.classList.remove('open');if(b)b.setAttribute('aria-expanded','false')}
const isMobDrawer=()=>innerWidth<=760||(innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight);
function syncSidebarBtn(){
  const mb=$('#menuBtn'),sb=$('#sideMinBtn'),min=document.body.classList.contains('side-min');
  const mob=isMobDrawer(),on=document.body.classList.contains('drawer');
  if(mb){
    if(mob){
      mb.setAttribute('aria-expanded',String(on));
      mb.setAttribute('aria-label',on?'Tutup menu navigasi':'Buka menu navigasi');
      mb.title=on?'Tutup menu':'Buka menu';
    }else{
      mb.setAttribute('aria-expanded',String(!min));
    }
  }
  if(sb){
    if(mob){
      sb.setAttribute('aria-expanded',String(on));
      sb.setAttribute('aria-label',on?'Tutup menu navigasi':'Buka menu navigasi');
      sb.title=on?'Tutup menu':'Buka menu';
    }else{
      sb.setAttribute('aria-expanded',String(!min));
      sb.setAttribute('aria-label',min?'Perluas sidebar':'Kecilkan sidebar');
      sb.title=(min?'Perluas sidebar':'Kecilkan sidebar')+' (Ctrl+B)';
    }
  }
}
function setDrawer(on){document.body.classList.toggle('drawer',on);syncSidebarBtn()}
let _sideRelayoutTm=0;
function setSideMin(min,skipSave){
  document.body.classList.toggle('side-min',!!min);
  if(!min)document.body.classList.remove('side-peek');
  if(!skipSave)try{localStorage.setItem('rencala.sideMin',min?'1':'0')}catch(_){}
  syncSidebarBtn();
  clearTimeout(_sideRelayoutTm);
  _sideRelayoutTm=setTimeout(()=>{
    if(!isMobDrawer()&&S.view==='timeline'){
      RESET=0;
      try{timeline();if(window.ROLE&&typeof ROLE.paint==='function')ROLE.paint()}catch(_){}
    }
  },215);
}
function syncHeaderSections(){
  const box=$('#hMore');
  const isProj=typeof S!=='undefined'&&(S.view==='dash'||S.view==='board'||S.view==='timeline'||S.view==='risk');
  let any=0;
  if(box)box.querySelectorAll('.hsec').forEach(sec=>{
    const vis=isProj&&[...sec.querySelectorAll('button.btn')].some(b=>!b.hidden&&b.closest('.hsec')===sec);
    if(sec.hidden===vis)sec.hidden=!vis;
    if(vis)any++;
  });
  const mb=$('#moreBtn');if(mb){const show=isProj&&any>0;if(mb.hidden===show)mb.hidden=!show;if(!show)closeMore()}
}
/* ===== 3-Level Independent Print System (Parent / Child / Consolidated, A4 Landscape) ===== */
let PR={root:null,mode:'child',childId:''};
function buildChildPrintSection(c,par){
  const cs=singleStats(c);
  if(cs.locked)return `<section class="pr-page"><div class="pr-head"><div><div class="pr-kicker">CHILD PROJECT${par?' · '+esc(par.name):''}</div><h2>${esc(c.name)}</h2></div><div class="pr-meta">Terkunci</div></div><p>Proyek ini sedang terkunci password.</p></section>`;
  const all=S.tasks.filter(t=>t.pid===c.id).sort(byOrd),lv=all.filter(t=>t.type!=='phase');
  const ef={};all.forEach(t=>ef[t.id]=eff(t));
  const hasD=lv.length>0&&isFinite(cs.s0)&&isFinite(cs.e0);
  const per=hasD?dmy(cs.s0)+' – '+dmy(cs.e0):'–';
  const sA=hasD?Math.min(cs.s0,today)-2*DAY:today-7*DAY,eB=hasD?Math.max(cs.e0,today)+3*DAY:today+21*DAY;
  const span=Math.max(DAY,eB-sA);
  const pctX=t=>Math.max(0,Math.min(100,(t-sA)/span*100));
  const pctW=(s,e)=>Math.max(1.2,Math.min(100-pctX(s),(e-s+DAY)/span*100));
  const todayP=pctX(today);
  const msList=lv.filter(t=>t.type==='milestone');
  const tRows=all.map(t=>{
    const f=ef[t.id],ph=t.type==='phase',ms=t.type==='milestone',st=ph?pst(t):t.stat,late=!ph&&t.stat!=='done'&&f.e<today;
    const stCol=SC[st]||'#626F86';
    return `<tr class="${ph?'pr-ph':''}">
      <td><b>${esc(c.key+'-'+t.num)}</b></td>
      <td style="${t.parent?'padding-left:18px':''}">${ms?'◆ ':''}${esc(tr(t.title))}</td>
      <td>${esc(t.who||'–')}</td>
      <td>${dmy(f.s)}</td>
      <td style="${late?'color:#AE2E24;font-weight:700':''}">${dmy(f.e)}</td>
      <td><b>${f.p}%</b></td>
      <td><span class="pr-badge" style="background:${stCol}22;color:${stCol}">${ST[st]||st}${late?' · Terlambat':''}</span></td>
    </tr>`;
  }).join('');
  const gRows=all.map(t=>{
    const f=ef[t.id],ph=t.type==='phase',ms=t.type==='milestone',st=ph?pst(t):t.stat,late=!ph&&t.stat!=='done'&&f.e<today;
    const col=ph?'#172B4D':late?'#C9372C':SC[st];
    const x=pctX(f.s),w=pctW(f.s,f.e);
    const bar=ms
      ?`<div class="pr-g-ms" style="left:${x}%;background:${col}"></div>`
      :`<div class="pr-g-bar" style="left:${x}%;width:${w}%;background:${col}"><i style="width:${f.p}%"></i></div>`;
    return `<div class="pr-g-row${ph?' ph':''}"><div class="pr-g-lbl" title="${esc(t.title)}">${esc(c.key+'-'+t.num)} ${esc(tr(t.title))}</div><div class="pr-g-trk">${bar}<div class="pr-today" style="left:${todayP}%"></div></div></div>`;
  }).join('');
  return `<section class="pr-page">
    <div class="pr-head">
      <div><div class="pr-kicker">${par?'CHILD PROJECT · INDUK: '+esc(par.name):'LAPORAN PROYEK'}</div><h2>${esc(c.name)}</h2><div style="font-size:11px;color:#44546F;margin-top:2px">${esc(c.desc||'')}</div></div>
      <div class="pr-meta"><div><b>Key:</b> ${esc(c.key)} ${c.projectId?'· <b>ID:</b> '+esc(c.projectId):''} ${c.crId?'· <b>CR:</b> '+esc(c.crId):''}</div><div><b>PIC:</b> ${esc(c.pic||'–')} · <b>Periode:</b> ${per}</div><div><b>Dicetak:</b> ${dmy(today)}</div></div>
    </div>
    <div class="pr-kpis">
      <div class="pr-kpi"><small>Progress</small><b>${cs.prog}%</b></div>
      <div class="pr-kpi"><small>Aktivitas</small><b>${cs.done} / ${cs.n}</b></div>
      <div class="pr-kpi"><small>Terlambat</small><b style="${cs.od?'color:#AE2E24':''}">${cs.od}</b></div>
      <div class="pr-kpi"><small>Status</small><b>${ST[projectStatus(c)]||'Open'}</b></div>
    </div>
    ${msList.length?`<div class="pr-sec-t">Milestone (${msList.length})</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">${msList.map(m=>`<span class="pr-badge" style="background:${SC[m.stat]}20;color:${SC[m.stat]};border:1px solid ${SC[m.stat]}44">◆ ${esc(m.title)} (${dmy(pd(m.end))})</span>`).join('')}</div>`:''}
    <div class="pr-sec-t">Daftar Aktivitas &amp; Fase</div>
    ${all.length?`<table class="pr-tbl"><thead><tr><th>ID</th><th>Aktivitas</th><th>PIC</th><th>Mulai</th><th>Selesai</th><th>%</th><th>Status</th></tr></thead><tbody>${tRows}</tbody></table>`:`<p style="font-size:11px;color:#626F86">Belum ada aktivitas.</p>`}
    ${all.length?`<div class="pr-sec-t">Gantt Chart (${per})</div><div class="pr-gantt"><div class="pr-g-row hd"><div class="pr-g-lbl">Aktivitas</div><div class="pr-g-trk"><span>${dmy(sA)}</span><span>${dmy(Math.round((sA+eB)/2))}</span><span>${dmy(eB)}</span></div></div>${gRows}</div>`:''}
  </section>`;
}
function buildParentPrintSection(p){
  const st=parentStats(p),kids=st.children;
  const hasD=isFinite(st.s0)&&isFinite(st.e0),per=hasD?dmy(st.s0)+' – '+dmy(st.e0):'–';
  const sA=hasD?Math.min(st.s0,today)-2*DAY:today-7*DAY,eB=hasD?Math.max(st.e0,today)+3*DAY:today+21*DAY;
  const span=Math.max(DAY,eB-sA),pctX=t=>Math.max(0,Math.min(100,(t-sA)/span*100)),pctW=(s,e)=>Math.max(1.2,Math.min(100-pctX(s),(e-s+DAY)/span*100)),todayP=pctX(today);
  const cRows=kids.map(x=>{
    const c=x.p,cs=x.s,locked=!!cs.locked;
    const cPer=!locked&&cs.n>0&&isFinite(cs.s0)&&isFinite(cs.e0)?dmy(cs.s0)+' – '+dmy(cs.e0):'–';
    const wTxt=st.weightMode==='equal'?'Sama rata':(st.wSum>0?Math.round((x.effWeight||0)*100/st.wSum)+'%':'–');
    return `<tr>
      <td><b>${esc(c.name)}</b> <span style="color:#626F86">(${esc(c.key)})</span></td>
      <td>${esc(c.pic||'–')}</td>
      <td>${cPer}</td>
      <td>${wTxt}</td>
      <td><b>${locked?ICO_LOCK:cs.prog+'%'}</b></td>
      <td>${locked?'Terkunci':cs.done+'/'+cs.n}${cs.od?' <span style="color:#AE2E24;font-weight:700">('+cs.od+' terlambat)</span>':''}</td>
      <td><span class="pr-badge" style="background:${(SC[x.pst]||'#626F86')}22;color:${SC[x.pst]||'#626F86'}">${ST[x.pst]||'Terkunci'}</span></td>
    </tr>`;
  }).join('');
  let gRows='';
  if(hasD){
    const pLate=st.lateChildren.length>0,pCol=pLate?'#C9372C':'#0B2A5B';
    gRows+=`<div class="pr-g-row ph"><div class="pr-g-lbl"><b>[PARENT] ${esc(p.name)}</b></div><div class="pr-g-trk"><div class="pr-g-bar" style="left:${pctX(st.s0)}%;width:${pctW(st.s0,st.e0)}%;background:${pCol}"><i style="width:${st.prog}%"></i></div><div class="pr-today" style="left:${todayP}%"></div></div></div>`;
  }
  kids.forEach(x=>{
    const c=x.p,cs=x.s;
    if(!cs.locked&&cs.n>0&&isFinite(cs.s0)&&isFinite(cs.e0)){
      const late=cs.st==='late',col=late?'#C9372C':c.color;
      gRows+=`<div class="pr-g-row ph"><div class="pr-g-lbl" style="padding-left:8px"><b>[${esc(c.key)}] ${esc(c.name)}</b></div><div class="pr-g-trk"><div class="pr-g-bar" style="left:${pctX(cs.s0)}%;width:${pctW(cs.s0,cs.e0)}%;background:${col}"><i style="width:${cs.prog}%"></i></div><div class="pr-today" style="left:${todayP}%"></div></div></div>`;
    }
    if(!cs.locked){
      S.tasks.filter(t=>t.pid===c.id).sort(byOrd).forEach(t=>{
        const f=eff(t),ph=t.type==='phase',ms=t.type==='milestone',stt=ph?pst(t):t.stat,late=!ph&&t.stat!=='done'&&f.e<today;
        const col=ph?'#172B4D':late?'#C9372C':SC[stt];
        const bar=ms?`<div class="pr-g-ms" style="left:${pctX(f.s)}%;background:${col}"></div>`:`<div class="pr-g-bar" style="left:${pctX(f.s)}%;width:${pctW(f.s,f.e)}%;background:${col}"><i style="width:${f.p}%"></i></div>`;
        gRows+=`<div class="pr-g-row"><div class="pr-g-lbl" style="padding-left:18px">${esc(c.key+'-'+t.num)} ${esc(tr(t.title))}</div><div class="pr-g-trk">${bar}<div class="pr-today" style="left:${todayP}%"></div></div></div>`;
      });
    }
  });
  return `<section class="pr-page">
    <div class="pr-head">
      <div><div class="pr-kicker">PARENT PROJECT MONITORING REPORT</div><h2>${esc(p.name)}</h2><div style="font-size:11px;color:#44546F;margin-top:2px">${esc(p.desc||'')}</div></div>
      <div class="pr-meta"><div><b>Key:</b> ${esc(p.key)} ${p.projectId?'· <b>ID:</b> '+esc(p.projectId):''} ${p.crId?'· <b>CR:</b> '+esc(p.crId):''}</div><div><b>PIC:</b> ${esc(p.pic||'–')} · <b>Periode:</b> ${per}</div><div><b>Dicetak:</b> ${dmy(today)}</div></div>
    </div>
    <div class="pr-kpis">
      <div class="pr-kpi"><small>Overall Progress</small><b>${st.prog}%</b></div>
      <div class="pr-kpi"><small>Total Child Project</small><b>${st.childCount}</b></div>
      <div class="pr-kpi"><small>Child Terlambat</small><b style="${st.lateChildren.length?'color:#AE2E24':''}">${st.lateChildren.length}</b></div>
      <div class="pr-kpi"><small>Overall Status</small><b>${ST[projectStatus(p)]||'Open'}</b></div>
    </div>
    <div class="pr-sec-t">Ringkasan Status &amp; Daftar Child Project</div>
    ${kids.length?`<table class="pr-tbl"><thead><tr><th>Child Project</th><th>PIC</th><th>Periode</th><th>Bobot</th><th>Progress</th><th>Aktivitas</th><th>Status</th></tr></thead><tbody>${cRows}</tbody></table>`:`<p style="font-size:11px;color:#626F86">Belum ada Child Project.</p>`}
    ${gRows?`<div class="pr-sec-t">Consolidated Gantt Chart (${per})</div><div class="pr-gantt"><div class="pr-g-row hd"><div class="pr-g-lbl">Child Project / Aktivitas</div><div class="pr-g-trk"><span>${dmy(sA)}</span><span>${dmy(Math.round((sA+eB)/2))}</span><span>${dmy(eB)}</span></div></div>${gRows}</div>`:''}
  </section>`;
}
function buildPrintReport(rootP,mode,childId){
  if(!rootP)return '';
  if(mode==='parent'&&isParent(rootP))return buildParentPrintSection(rootP);
  if(mode==='consolidated'&&isParent(rootP)){
    const kids=childrenOf(rootP.id);
    return buildParentPrintSection(rootP)+kids.map(c=>buildChildPrintSection(c,rootP)).join('');
  }
  const target=isParent(rootP)?(childrenOf(rootP.id).find(c=>c.id===childId)||childrenOf(rootP.id)[0]):rootP;
  if(!target)return `<section class="pr-page"><p>Belum ada Child Project untuk dicetak.</p></section>`;
  return buildChildPrintSection(target,parentOf(target));
}
function syncPrintModalUI(){
  const root=PR.root,par=root&&isParent(root);
  document.querySelectorAll('#prOpts .pr-opt').forEach(btn=>{
    const m=btn.dataset.prmode;
    btn.hidden=!par&&m!=='child';
    btn.classList.toggle('on',m===PR.mode);
  });
  const showChildSel=!!(par&&PR.mode==='child');
  if($('#prChildWrap'))$('#prChildWrap').hidden=!showChildSel;
  if($('#prPreview'))$('#prPreview').innerHTML=buildPrintReport(root,PR.mode,PR.childId);
}
function openPrintModal(defaultMode,defaultChildId){
  const cur=proj();if(!cur)return;
  const par=isParent(cur)?cur:parentOf(cur);
  PR.root=par||cur;
  if(par){
    const kids=childrenOf(par.id);
    PR.mode=defaultMode||(isParent(cur)?'parent':'child');
    PR.childId=defaultChildId||(!isParent(cur)?cur.id:(kids[0]?kids[0].id:''));
    if($('#prChildSel')){
      $('#prChildSel').innerHTML=kids.length?kids.map(c=>`<option value='${c.id}'>${esc(c.name)} (${esc(c.key)})</option>`).join(''):`<option value=''>Belum ada Child Project</option>`;
      if(PR.childId)$('#prChildSel').value=PR.childId;
    }
    if($('#prHint'))$('#prHint').textContent=`Pilih level cetakan untuk hierarki "${par.name}".`;
  }else{
    PR.mode='child';PR.childId=cur.id;
    if($('#prHint'))$('#prHint').textContent=`Pratinjau laporan A4 Landscape untuk "${cur.name}".`;
  }
  syncPrintModalUI();
  closeAll();
  if($('#ovPrint'))$('#ovPrint').classList.add('on');
}
if($('#prOpts'))$('#prOpts').onclick=e=>{const b=e.target.closest('[data-prmode]');if(!b)return;PR.mode=b.dataset.prmode;syncPrintModalUI()};
if($('#prChildSel'))$('#prChildSel').onchange=e=>{PR.childId=e.target.value;syncPrintModalUI()};
if($('#prGo'))$('#prGo').onclick=()=>{
  const html=buildPrintReport(PR.root,PR.mode,PR.childId);
  const sh=$('#rcPrintSheet');if(!sh)return;
  sh.innerHTML=html;
  closeAll();
  document.body.classList.add('rc-printing');
  const cleanup=()=>{document.body.classList.remove('rc-printing')};
  window.addEventListener('afterprint',cleanup,{once:true});
  setTimeout(()=>{try{window.print()}catch(_){}setTimeout(cleanup,600)},40);
};

/* Toolbar atas disesuaikan per halaman: tombol hanya muncul di halaman yang memerlukannya */
function syncToolbar(){
  const v=S.view,lk=LOCKED(),pj=v==='dash'||v==='board'||v==='timeline'||v==='risk';
  const p=proj(),par=!!(p&&isParent(p)),ch=!!(p&&isChild(p));
  const show=(id,on)=>{const e=document.getElementById(id);if(e&&e.hidden===on)e.hidden=!on};
  show('addTask',(v==='board'||v==='timeline')&&!lk&&!par);
  show('addChildBtn',pj&&!ch&&!lk);
  show('backParentBtn',pj&&ch);
  show('infoProj',pj);show('dupProj',pj&&!par);
  show('archProj',pj&&!lk&&(typeof isArchAdmin==='function'&&isArchAdmin()));
  show('rcSaveTplBtn',pj&&!lk&&!par);
  show('logBtn',pj&&!lk&&!par);
  show('verBtn',(v==='dash'||v==='timeline')&&!lk&&!par);
  show('delProj',pj&&!lk);
  show('dlExport',pj&&!lk);
  if(!pj)['pwBtn','lockNowBtn','lkChip','moreBtn'].forEach(i=>show(i,false));
  syncHeaderSections();
}
function syncChrome(){
  syncToolbar();
  $('#psq').hidden=S.projects.length<=5&&!PSQ;
}
{
  try{document.body.classList.toggle('side-min',localStorage.getItem('rencala.sideMin')!=='0')}catch(_){}
  syncSidebarBtn();
  $('#menuBtn').onclick=()=>{if(isMobDrawer())setDrawer(!document.body.classList.contains('drawer'));else setSideMin(!document.body.classList.contains('side-min'))};
  if($('#sideMinBtn'))$('#sideMinBtn').onclick=()=>{if(isMobDrawer())setDrawer(!document.body.classList.contains('drawer'));else setSideMin(!document.body.classList.contains('side-min'))};
  const grpSetSum=$('#grpSet summary');
  if(grpSetSum)grpSetSum.addEventListener('click',e=>{
    if(!isMobDrawer()&&document.body.classList.contains('side-min')){
      e.preventDefault();
      setSideMin(false);
      $('#grpSet').open=true;
    }
  });
  $('#scrim').onclick=()=>setDrawer(false);
  $('#moreBtn').onclick=e=>{
    e.stopPropagation();
    if(typeof window.syncActionMenuIcons==='function')window.syncActionMenuIcons();
    const h=$('#hMore'),o=!h.classList.contains('open');
    h.classList.toggle('open',o);
    h.style.transform='';
    $('#moreBtn').setAttribute('aria-expanded',String(o));
    if(o){
      const rect=h.getBoundingClientRect();
      if(rect.left<8)h.style.transform=`translateX(${Math.ceil(8-rect.left)}px)`;
      else if(rect.right>innerWidth-8)h.style.transform=`translateX(${Math.floor(innerWidth-8-rect.right)}px)`;
      const dl=$('#dlExport');
      if(dl&&!dl.hidden)loadPptx().catch(()=>{});
    }
  };
  $('#hMore').addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.id==='delProj'){
      // Biarkan menu tetap terbuka saat langkah 1 ("Klik lagi untuk hapus")
      setTimeout(()=>{if(armed)return;closeMore()},0);
      return;
    }
    closeMore();
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('#hMore,#moreBtn'))closeMore();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.body.classList.contains('drawer')){setDrawer(false);$('#menuBtn').focus()}closeMore()}});
  addEventListener('resize',()=>{if(!isMobDrawer())setDrawer(false);syncSidebarBtn()});
  $('#side').addEventListener('click',e=>{
    if(e.target.closest('[data-p]')&&PSQ){PSQ='';$('#psq').value='';$('#projects').innerHTML=sideHTML()}
    if(isMobDrawer()&&e.target.closest('button')&&!e.target.closest('summary,[data-sidetog],#sideMinBtn'))setTimeout(()=>setDrawer(false),0)});
  $('#psq').addEventListener('input',e=>{PSQ=e.target.value;$('#projects').innerHTML=sideHTML();syncChrome()});
}

render();
cloudLoad();

/* ======================================================================
   [2/9] Popup (Batal/Tutup/Esc) dan bar proses
   ====================================================================== */
/* Popup: Batal/Tutup, klik di luar, dan Esc. Memakai delegasi supaya popup yang dimuat belakangan (mis. login admin) juga ikut. */
(function(){
  const closeOv=()=>{if(typeof closeAll==='function')closeAll();else document.querySelectorAll('.ov').forEach(o=>o.classList.remove('on'))};
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.ov [data-close]'))closeOv()});
  document.addEventListener('mousedown',e=>{if(e.target.classList&&e.target.classList.contains('ov')&&e.target.classList.contains('on'))closeOv()});
})();
/* Bar biru di atas layar saat ada proses berjalan (sinkron cloud, login, ekspor). Muncul setelah 150 ms supaya tidak berkedip; polling latar belakang tidak ditampilkan. */
(function(){
  const bar=document.getElementById('rcBar');let n=0,t=null;
  const sync=()=>{if(n>0){if(!t&&!bar.classList.contains('on'))t=setTimeout(()=>{t=null;if(n>0){bar.classList.add('on');bar.setAttribute('aria-hidden','false')}},150)}
    else{if(t){clearTimeout(t);t=null}bar.classList.remove('on');bar.setAttribute('aria-hidden','true')}};
  window.rcBusy=async function(p){n++;sync();try{return await p}finally{n=Math.max(0,n-1);sync()}};
  if(window.fetch){const of=window.fetch.bind(window);window.fetch=function(u,o){const q=String(u&&u.url||u||'');if(q.indexOf('/rpc/proj_revs')>-1||q.indexOf('/rpc/presence_')>-1||q.indexOf('/rpc/proj_directory')>-1||q.indexOf('/rpc/view_access_mine')>-1||(o&&o.keepalive))return of.apply(null,arguments);return window.rcBusy(of.apply(null,arguments))}}
  if(typeof runPpt==='function'){const or=runPpt;runPpt=function(){return window.rcBusy(or.apply(this,arguments))}}
})();

/* ======================================================================
   [3/9] Nama editor, "terakhir diubah oleh", penanda "sedang dibuka"
   ====================================================================== */
/* ===== Nama editor, "terakhir diubah oleh", dan penanda "sedang dibuka" ===== */
(function(){
  const ME='rencala.me',DV='rencala.dev';
  const myName=()=>{try{return(localStorage.getItem(ME)||'').trim()}catch(e){return''}};
  const DEV=(()=>{try{let d=localStorage.getItem(DV);if(!d){d=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(DV,d)}return d}catch(e){return'x'+Math.random().toString(36).slice(2)}})();

  /* --- 1. nama editor --- */
  function meLabel(){
    let c=document.getElementById('rcMe');
    if(!c){const tr=document.querySelector('.title-row');if(!tr)return;c=document.createElement('button');c.id='rcMe';c.type='button';c.onclick=nameUI;const ha=document.getElementById('hActions');ha?tr.insertBefore(c,ha):tr.appendChild(c)}
    const n=myName();
    if(!n){c.className='rc-me empty';c.title='Isi nama Anda';c.innerHTML='<span class="rc-av">?</span><span class="rc-tx"><b>Isi nama Anda</b><small>Belum diatur</small></span>';return}
    const ini=n.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase(),hue=[...n].reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,7)%360;
    c.className='rc-me';c.title='Anda mengedit sebagai '+n+'. Klik untuk mengganti nama.';
    c.innerHTML='<span class="rc-av" style="background:hsl('+hue+' 55% 42%)">'+esc(ini)+'</span><span class="rc-tx"><b>'+esc(n)+'</b><small><i></i>Sedang mengedit</small></span>';
  }
  function nameUI(after){after=typeof after==='function'?after:null;
    let o=document.getElementById('ovName');
    if(!o){
      o=document.createElement('div');o.className='ov';o.id='ovName';
      o.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mnm"><h3 id="mnm">Siapa nama Anda?</h3><p class="hint">Ditampilkan sebagai penanda pembuat perubahan dan komentar.</p><label class="f"><span>Nama</span><input id="meName" maxlength="30" autocomplete="name" placeholder="Nama Anda"></label><div class="acts"><button class="btn ghost" data-close type="button">Batal</button><button class="btn" id="meSave" type="button">Simpan</button></div></div>';
      document.body.appendChild(o);
      const saveMe=()=>{const v=o.querySelector('#meName').value.trim();if(!v)return;try{localStorage.setItem(ME,v)}catch(e){}o.classList.remove('on');if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');if(typeof toast==='function')toast('Nama disimpan: '+v);const f=o._after;o._after=null;if(f)setTimeout(f,60)};
      o.querySelector('#meSave').onclick=saveMe;
      o.querySelector('#meName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveMe()}});
    }
    o._after=after;o.querySelector('#meName').value=myName();o.classList.add('on');setTimeout(()=>o.querySelector('#meName').focus(),30);
  }
  window.rcRefreshMe=()=>{meLabel();try{if(typeof renderLite==='function')renderLite();else if(typeof render==='function')render()}catch(e){};try{if(typeof listNow==='function')listNow()}catch(e){}};
  meLabel();window.rcAskName=nameUI;
  {const askIfNeed=()=>{if(myName()||(typeof gateEl!=='undefined'&&gateEl)||window.__rcWelPending||window.__rcWelSeenThisLoad)return;setTimeout(()=>{if(!myName()&&!window.__rcWelPending&&!window.__rcWelSeenThisLoad&&window.ROLE&&ROLE.isEditor())nameUI()},800)};window.addEventListener('rencala:gate-off',askIfNeed,{once:true});if(typeof gateEl==='undefined'||!gateEl)setTimeout(askIfNeed,900)}

  /* --- 2. terakhir diubah oleh --- */
  const stable=o=>Array.isArray(o)?'['+o.map(stable).join(',')+']':(o&&typeof o==='object')?'{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+stable(o[k])).join(',')+'}':JSON.stringify(o);
  const strip=t=>{const o=Object.assign({},t);delete o.mby;delete o.mat;delete o.log;return stable(o)};
  const cache={};
  function baseOf(pid){
    const js=SYNCED[pid];if(!js)return null;
    const c=cache[pid];if(c&&c.js===js)return c.map;
    try{const d=JSON.parse(js),m={},ob={};(d.tasks||[]).forEach(t=>{m[t.id]=strip(t);ob[t.id]=t});cache[pid]={js,map:m,ob};return m}catch(e){return null}
  }
  function stampChanged(){
    const me=myName(),now=Date.now();
    S.projects.forEach(p=>{
      const l=LK[p.id];if((l&&l.locked&&!l.ok)||CONF[p.id])return;
      const base=baseOf(p.id);if(!base)return;
      S.tasks.forEach(t=>{if(t.pid!==p.id)return;const b=base[t.id];if(b===undefined||b!==strip(t)){const en=window.rcDiff(((cache[p.id]||{}).ob||{})[t.id],t,me,now);if(en){t.log=(t.log||[]).concat([en]).slice(-15)}t.mby=me;t.mat=now}});
    });
  }
  {const orig=cloudPush;cloudPush=function(){try{stampChanged()}catch(e){warn('stampChanged',e)}return orig.apply(this,arguments)}}

  let hdr=null;
  function header(){
    if(!hdr){const tr=document.querySelector('.title-row');if(!tr)return;hdr=document.createElement('div');hdr.className='rc-last';hdr.hidden=true;tr.insertAdjacentElement('afterend',hdr)}
    let best=null;
    if(['dash','board','timeline','risk'].includes(S.view)&&!LOCKED()){S.tasks.forEach(t=>{if(t.pid===S.cur&&t.mat&&(!best||t.mat>best.mat))best=t})}
    hdr.hidden=!best;
    if(best)hdr.textContent='Terakhir diubah'+(best.mby?' oleh '+best.mby:'')+' · '+stamp(best.mat)+' · '+keyOf(best);
  }

  /* --- 3. sedang dibuka (butuh SQL presence di Supabase; tanpa itu fitur ini mati diam-diam) --- */
  let PRES={},OFF=false,PT=null,PTASK=null,PPROJ=null,PCUR=null;
  const toMap=l=>{const m={};(Array.isArray(l)?l:[]).forEach(x=>{const k=String(x.task_id);(m[k]=m[k]||[]).push(x.editor||'Seseorang')});return m};
  const prpc=(fn,a,keep)=>{if(OFF||!SB_ON||!cloudReady)return Promise.reject(new Error('off'));return rpc(fn,a,keep).catch(e=>{if(e&&e.message==='404')OFF=true;throw e})};
  let warnEl=null,by=null;
  function popupEls(){
    if(warnEl)return;const mt=document.getElementById('mt');if(!mt)return;
    by=document.createElement('small');by.className='rc-by';by.hidden=true;
    warnEl=document.createElement('div');warnEl.className='rc-warn';warnEl.hidden=true;
    mt.insertAdjacentElement('afterend',by);by.insertAdjacentElement('afterend',warnEl);
  }
  function showWarn(){
    popupEls();if(!warnEl)return;
    const n=editing&&PRES[String(editing.id)];
    warnEl.hidden=!(n&&n.length);
    if(n&&n.length)warnEl.innerHTML=ICO_WARN+' '+esc(n.join(', '))+' sedang membuka aktivitas ini. Perubahan bisa saling menimpa, koordinasikan dulu.';
  }
  function decorate(){
    document.querySelectorAll('.rcpres').forEach(e=>e.remove());
    Object.keys(PRES).forEach(id=>{
      const txt='● '+PRES[id].join(', '),tip=PRES[id].join(', ')+' sedang membuka aktivitas ini',q=window.CSS&&CSS.escape?CSS.escape(id):id;
      const mk=()=>{const b=document.createElement('span');b.className='rcpres';b.textContent=txt;b.title=tip;return b};
      const c=document.querySelector('.card[data-id="'+q+'"]');if(c)c.insertAdjacentElement('afterbegin',mk());
      const r=document.querySelector('.tl-left[data-id="'+q+'"] .nm');if(r)r.appendChild(mk());
    });
  }
  function ping(){
    const p=proj();if(!p||PTASK==null)return;
    prpc('presence_ping',{p_project:PPROJ,p_task:PTASK,p_editor:myName()||'Seseorang',p_device:DEV}).then(l=>{PRES=toMap(l);showWarn();decorate()}).catch(()=>{});
  }
  function listNow(){
    const p=proj();if(!p||document.hidden||PTASK!=null||!['board','timeline'].includes(S.view)||LOCKED())return;
    prpc('presence_list',{p_project:p.id,p_device:DEV}).then(l=>{PRES=toMap(l);decorate()}).catch(()=>{});
  }
  function presStart(){if(!editing)return;PTASK=String(editing.id);PPROJ=S.cur;ping();clearInterval(PT);PT=setInterval(ping,25000)}
  function presStop(){
    clearInterval(PT);PT=null;
    if(PTASK!=null){prpc('presence_leave',{p_project:PPROJ,p_task:PTASK,p_device:DEV},true).catch(()=>{});PTASK=null}
    if(warnEl)warnEl.hidden=true;
    setTimeout(listNow,600);
  }
  setInterval(listNow,30000);
  addEventListener('pagehide',()=>{if(PTASK!=null)presStop()});

  /* popup aktivitas: isi baris "terakhir diubah", mulai/stop presence */
  {const ov=document.getElementById('ovTask');let was=false,asked=false;
    new MutationObserver(()=>{
      const on=ov.classList.contains('on');
      if(on&&!was){was=true;popupEls();
        if(by){by.hidden=!(editing&&editing.mat);if(editing&&editing.mat)by.textContent='Terakhir diubah'+(editing.mby?' oleh '+editing.mby:'')+' · '+stamp(editing.mat)}
        if(warnEl)warnEl.hidden=true;
        if(editing)presStart()}
      else if(!on&&was){was=false;presStop();if(!myName()&&!asked){asked=true;setTimeout(nameUI,300)}}
    }).observe(ov,{attributes:true,attributeFilter:['class']})}


  /* --- penanda di kartu & timeline: Terlambat, progres checklist dokumen, selisih baseline --- */
  window.rcLate=t=>{if(!t||t.type==='phase'||t.stat==='done')return 0;const e=eff(t).e;return e<today?Math.round((today-e)/DAY):0};
  function decorTasks(){
    document.querySelectorAll('.rcb').forEach(e=>e.remove());
    const pj=S.projects.find(x=>x.id===S.cur),bl=pj&&(pj.bls||[]).find(b=>b.id===pj.bsel);
    const put=(host,t,tl)=>{
      const add=(cls,txt,tip)=>{const b=document.createElement('span');b.className='rcb '+cls;b.textContent=txt;if(tip)b.title=tip;host.appendChild(b)};
      const late=tl?0:rcLate(t);if(late)add('late','Terlambat '+late+' hari','Lewat tanggal selesai dan belum Done');
      const ck=t.chk||[];if(ck.length)add('ck','Doc '+ck.filter(x=>x.d).length+'/'+ck.length,'Checklist dokumen');
      const m=bl&&t.type!=='phase'&&bl.m[t.id];
      if(m){const d=Math.round((eff(t).e-pd(m[1]))/DAY);if(d)add(d>0?'var':'ahead',(d>0?'+':'')+d+' hari','Selisih tanggal selesai terhadap baseline')}
    };
    const find=id=>S.tasks.find(x=>String(x.id)===id);
    document.querySelectorAll('.tl-left .c-en.rc-late').forEach(e=>{e.classList.remove('rc-late');e.removeAttribute('title')});
    document.querySelectorAll('.tl-left[data-id] .nm').forEach(n=>{const t=find(n.parentElement.dataset.id);if(!t)return;put(n,t,true);const L=rcLate(t),en=n.parentElement.querySelector('.c-en');if(L&&en){en.classList.add('rc-late');en.title='Terlambat '+L+' hari'}});
  }

  /* --- konfirmasi "Buang perubahan?" saat popup ditutup lewat klik di luar / Esc --- */
  const FORMS=['ovTask','ovProj','ovProjInfo','ovRisk','ovShift','ovDup'],base0={};
  const snap=ov=>{let a=[...ov.querySelectorAll('input,select,textarea')].map(e=>e.type==='checkbox'||e.type==='radio'?e.checked:e.value).join('\u0001');if(ov.id==='ovTask'&&typeof CKL!=='undefined')a+=JSON.stringify([CKL,CMT]);return a};
  FORMS.forEach(id=>{const ov=document.getElementById(id);if(!ov)return;new MutationObserver(()=>{if(ov.classList.contains('on'))setTimeout(()=>{base0[id]=snap(ov)},80);else delete base0[id]}).observe(ov,{attributes:true,attributeFilter:['class']})});
  const topOv=()=>{const l=[...document.querySelectorAll('.ov.on')];return l[l.length-1]};
  const dirty=()=>{const o=topOv();return !!(o&&base0[o.id]!==undefined&&snap(o)!==base0[o.id])};
  let dlg=null;const dlgOn=()=>dlg&&dlg.classList.contains('on'),dlgHide=()=>dlg&&dlg.classList.remove('on');
  function askDiscard(){
    if(!dlg){dlg=document.createElement('div');dlg.className='rcdlg';
      dlg.innerHTML='<div class="rcdlg-box" role="alertdialog" aria-modal="true" aria-labelledby="rcdt"><h3 id="rcdt">Buang perubahan?</h3><p>Isian yang belum disimpan akan hilang.</p><div class="acts"><button class="btn ghost danger" id="rcdDrop" type="button">Buang</button><button class="btn" id="rcdKeep" type="button">Lanjut mengedit</button></div></div>';
      document.body.appendChild(dlg);
      dlg.querySelector('#rcdKeep').onclick=dlgHide;dlg.querySelector('#rcdDrop').onclick=()=>{dlgHide();window.rcHideImpact&&window.rcHideImpact(true);closeAll()};
      dlg.addEventListener('mousedown',e=>{if(e.target===dlg)dlgHide()})}
    window.rcHideImpact&&window.rcHideImpact(true);
    dlg.classList.add('on');setTimeout(()=>dlg.querySelector('#rcdKeep').focus(),20);
  }
  document.addEventListener('mousedown',e=>{const t=e.target;if(!dlgOn()&&t.classList&&t.classList.contains('ov')&&t.classList.contains('on')&&dirty()){e.stopImmediatePropagation();e.preventDefault();askDiscard()}},true);
  document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(dlgOn()){e.stopImmediatePropagation();e.preventDefault();dlgHide();return}{const im=document.getElementById('rcImpact');if(im&&im.classList.contains('on')){e.stopImmediatePropagation();e.preventDefault();window.rcHideImpact&&window.rcHideImpact();return}}if(dirty()){e.stopImmediatePropagation();e.preventDefault();askDiscard()}},true);

  /* setelah setiap render */
  {const orig=render;render=function(){const r=orig.apply(this,arguments);try{meLabel();decorTasks();header();if(S.cur!==PCUR){PCUR=S.cur;PRES={};setTimeout(listNow,400)}decorate()}catch(e){warn('render presence',e)}return r}}
  try{decorTasks();header();decorate()}catch(e){warn('init presence',e)}
})();

/* ======================================================================
   [4/9] Admin: log aktivitas dan kunci ulang
   ====================================================================== */
/* ===== Admin: log aktivitas + kunci ulang ===== */
(function(){
  const xe=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const iso=()=>new Date().toISOString().slice(0,10);
  const slug=n=>String(n||'rencala').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'rencala';

  {const ov=document.getElementById('ovTask');let was=false;new MutationObserver(()=>{const on=ov.classList.contains('on');if(on&&!was)CKEDIT=null;was=on}).observe(ov,{attributes:true,attributeFilter:['class']})}

  /* log Admin */

  const askPw=()=>new Promise(res=>{
    const d=document.createElement('div');d.className='rcdlg on';
    d.innerHTML='<div class="rcdlg-box" role="dialog" aria-modal="true"><h3><svg class="ov-hico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>Kunci ulang proyek</span></h3><p>Buat password baru. Proyek akan terkunci di server dan di perangkat ini.</p><label class="f"><span>Password baru</span><div class="pw-wrap"><input id="rlP1" type="password" autocomplete="new-password"><button type="button" class="pw-eye" data-pw-for="rlP1" aria-label="Tampilkan password" aria-pressed="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label><label class="f"><span>Ulangi password</span><div class="pw-wrap"><input id="rlP2" type="password" autocomplete="new-password"><button type="button" class="pw-eye" data-pw-for="rlP2" aria-label="Tampilkan password" aria-pressed="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label><p class="err" id="rlE"></p><div class="acts"><button class="btn ghost" id="rlNo" type="button">Batal</button><button class="btn" id="rlOk" type="button">Kunci</button></div></div>';
    document.body.appendChild(d);const q=i=>d.querySelector(i),end=v=>{d.remove();res(v)};
    q('#rlP1').focus();q('#rlNo').onclick=()=>end(null);
    const ok=()=>{const a=q('#rlP1').value;if(a.length<8)return q('#rlE').textContent='Password minimal 8 karakter.';if(a!==q('#rlP2').value)return q('#rlE').textContent='Ulangi password tidak sama.';end(a)};
    q('#rlOk').onclick=ok;d.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok()}if(e.key==='Escape'){e.stopPropagation();end(null)}});
  });
  async function relock(id,btn){
    const pw=await askPw();if(pw==null)return;
    btn.disabled=true;btn.textContent='Memproses…';
    try{
      await cloudPush();while(pushing)await new Promise(r=>setTimeout(r,100));
      const r=await rpc('proj_set_pw',{p_id:id,p_old:'',p_new:pw});if(!r||!r.ok)throw new Error(r&&r.locked?lockMsg(r):'Server menolak pemasangan password.');
      S.tasks=S.tasks.filter(t=>t.pid!==id);S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===id));delPW(id);LK[id]={locked:true,ok:false};
      logEv('relock',id);render();badge('Proyek dikunci ulang',true);
    }catch(e){toast(e.message||'Gagal mengunci ulang.');btn.disabled=false;btn.textContent='Kunci ulang'}
  }
  const fmt=t=>{const d=new Date(t);return isNaN(d)?'':stamp(d.getTime())};
  const AL={login:'Masuk Admin',unlock:'Buka kunci',relock:'Kunci ulang',edit:'Ubah info',delete:'Hapus proyek',duplicate:'Duplikat'};
  const LOGF=[['all','Semua aktivitas'],['changes','Perubahan data (tanpa masuk)'],['login','Masuk Admin'],['lock','Buka / kunci ulang'],['edit','Ubah info'],['delete','Hapus proyek']];
  const LG={rows:[],more:false,before:null,filter:'all',q:'',loading:false,legacy:false,all:null};
  const dkey=t=>{const d=new Date(t);return isNaN(d)?'':d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
  const dlabel=t=>{const d=new Date(t);if(isNaN(d))return'';const k=dkey(t),n=new Date(),y=new Date(n.getTime()-864e5);
    if(k===dkey(n))return'Hari ini';if(k===dkey(y))return'Kemarin';
    return d.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
  const hm=t=>{const d=new Date(t);return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
  const lgMatch=r=>{
    const f=LG.filter,a=r.action;
    if(f==='changes'&&a==='login')return false;
    if(f==='login'&&a!=='login')return false;
    if(f==='lock'&&a!=='unlock'&&a!=='relock')return false;
    if(f==='edit'&&a!=='edit'&&a!=='duplicate')return false;
    if(f==='delete'&&a!=='delete')return false;
    const q=LG.q.trim().toLowerCase();
    return !q||[r.admin_email,r.project_name,r.device].some(v=>String(v||'').toLowerCase().includes(q));
  };
  function lgDraw(box){
    if(!LG.rows.length){box.innerHTML='<div class="admin-empty">'+(LG.filter==='all'&&!LG.q.trim()?'Belum ada aktivitas tercatat.':'Tidak ada aktivitas yang cocok.')+'</div>';return}
    let last='',h='';
    LG.rows.forEach(r=>{
      const k=dkey(r.at);
      if(k!==last){last=k;h+='<tr class="lg-day"><td colspan="5">'+esc(dlabel(r.at))+'</td></tr>'}
      h+='<tr><td>'+esc(hm(r.at))+'</td><td>'+esc(r.admin_email||'')+'</td><td><span class="adm-act '+esc(r.action)+'">'+esc(AL[r.action]||r.action)+'</span></td><td>'+esc(r.project_name||'—')+'</td><td>'+esc(r.device||'')+(r.ip?'<div class="mut">IP '+esc(r.ip)+'</div>':'')+'</td></tr>';
    });
    box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Jam</th><th>Admin</th><th>Aksi</th><th>Proyek</th><th>Perangkat</th></tr></thead><tbody>'+h+'</tbody></table></div>'
      +'<div class="lg-foot"><span class="mut">Menampilkan '+LG.rows.length+' aktivitas'+(LG.more?'':' · sudah semuanya')+'</span>'+(LG.more?'<button class="btn ghost" id="lgMore" type="button">Tampilkan 20 lagi</button>':'')+'</div>';
  }
  async function logFetch(reset){
    const box=document.getElementById('rcLogBox');if(!box||LG.loading)return;
    LG.loading=true;
    if(reset){LG.rows=[];LG.before=null;LG.more=false;box.innerHTML='<div class="mut" style="padding:8px 0">Memuat log…</div>'}
    const more=document.getElementById('lgMore');if(more){more.disabled=true;more.textContent='Memuat…'}
    try{
      if(!LG.legacy){
        try{
          const r=await adminRpc('admin_log_page',{p_limit:reset?10:20,p_before:LG.before,p_filter:LG.filter,p_q:LG.q.trim()||null});
          const rows=Array.isArray(r&&r.rows)?r.rows:[];
          LG.rows=LG.rows.concat(rows);LG.more=!!(r&&r.more);
          if(rows.length)LG.before=rows[rows.length-1].id;
        }catch(e){
          if(/could not find|schema cache|404/i.test(String(e.message)))LG.legacy=true;else throw e;
        }
      }
      if(LG.legacy){   // fungsi admin_log_page belum ada: pakai log lama dan paging di browser
        if(!LG.all){const L=await adminRpc('admin_list_log',{p_limit:300});LG.all=(Array.isArray(L)?L:[]).slice().sort((a,b)=>new Date(b.at)-new Date(a.at))}
        const f=LG.all.filter(lgMatch),n=reset?10:LG.rows.length+20;
        LG.rows=f.slice(0,n);LG.more=f.length>n;
      }
      lgDraw(box);
    }catch(e){
      box.innerHTML='<div class="admin-empty">Log belum aktif di server. Jalankan <b>supabase-admin-log.sql</b> dan <b>supabase-admin-center.sql</b> di Supabase SQL Editor, lalu muat ulang.</div>';
    }finally{LG.loading=false}
  }
  function decorAdmin(){
    document.querySelectorAll('.admin-table:not(.adm-log) tbody tr').forEach(tr=>{
      const act=tr.querySelector('.admin-actions');if(!act||act.querySelector('[data-admin-unlock],[data-admin-relock]'))return;
      const id=((tr.querySelector('.mut')||{}).textContent||'').split(' · ').pop().trim();
      if(!id||!S.projects.some(p=>p.id===id))return;
      act.insertAdjacentHTML('afterbegin','<button class="btn ghost" data-admin-relock="'+esc(id)+'">Kunci ulang</button>');
    });
    const wrap=document.querySelector('.admin-wrap');if(!wrap||wrap.querySelector('#rcLog'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcLog';
    sec.innerHTML='<div style="display:flex;align-items:center;gap:8px"><h3 style="margin:0;flex:1">Log aktivitas Admin</h3><button class="btn ghost" id="rcLogReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Riwayat login, buka kunci, perubahan, dan penghapusan proyek.</p>'
      +'<div class="lg-tools"><select id="lgFilter" aria-label="Filter aktivitas">'+LOGF.map(f=>'<option value="'+f[0]+'">'+f[1]+'</option>').join('')+'</select>'
      +'<input id="lgQ" type="search" placeholder="Cari admin, proyek, perangkat…" aria-label="Cari log" autocomplete="off"></div><div id="rcLogBox"></div>';
    wrap.appendChild(sec);
    sec.querySelector('#lgFilter').value=LG.filter;sec.querySelector('#lgQ').value=LG.q;
    logFetch(true);
  }
  {
    const vw=document.getElementById('view');let lgT=null;
    vw.addEventListener('click',e=>{
      const b=e.target.closest('[data-admin-relock]');if(b)relock(b.dataset.adminRelock,b);
      if(e.target.closest('#rcLogReload')){LG.all=null;logFetch(true)}
      if(e.target.closest('#lgMore'))logFetch(false);
      if(e.target.closest('[data-admin-unlock]'))setTimeout(()=>{if(S.view==='admin'){LG.all=null;logFetch(true)}},2500);
    });
    vw.addEventListener('change',e=>{if(e.target.id==='lgFilter'){LG.filter=e.target.value;logFetch(true)}});
    vw.addEventListener('input',e=>{if(e.target.id==='lgQ'){clearTimeout(lgT);lgT=setTimeout(()=>{LG.q=e.target.value;logFetch(true)},300)}});
  }
  {const o=render;render=function(){const r=o.apply(this,arguments);try{if(S.view==='admin')decorAdmin()}catch(e){console.warn('decorAdmin gagal',e)}return r}}
  try{if(S.view==='admin')decorAdmin()}catch(e){warn('decorAdmin awal',e)}
})();

/* ======================================================================
   [5/9] v3: monitoring Beranda, WBS, dampak tanggal, log perubahan
   ====================================================================== */
/* ===== v3: monitoring Beranda, empty state, WBS & warna fase, dampak tanggal, log aktivitas ===== */
(function(){
  const COLS=['#0C66E4','#22A06B','#E56910','#8270DB','#C9372C','#1D9AAA'];
  const me=()=>{try{return(localStorage.getItem('rencala.me')||'').trim()}catch(e){return''}};
  const hue=n=>[...n].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%360;
  const ini=n=>n.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
  const av=n=>'<span class="rc-av" style="background:hsl('+hue(n||'?')+' 55% 42%)">'+esc(ini(n||'?'))+'</span>';
  const open=t=>{const l=LK[t.pid];return !(l&&l.locked&&!l.ok)};

  /* --- log perubahan: dipanggil dari blok penanda "terakhir diubah" --- */
  const FL=[['title','Judul'],['stat','Status'],['prio','Prioritas'],['start','Mulai'],['end','Selesai'],['pred','Predecessor'],['prog','Persentase'],['parent','Fase'],['type','Tipe']];
  const val=(k,v,t)=>v==null||v===''?'—':k==='stat'?(ST[v]||v):(k==='start'||k==='end')?dmy(pd(v)):k==='prog'?v+'%':k==='parent'?((S.tasks.find(x=>x.id===v)||{}).title||'—'):String(v);
  window.rcDiff=function(o,t,by,at){
    if(!o)return{a:at,b:by,n:1};
    const c=[];FL.forEach(([k,l])=>{if(String(o[k]||'')!==String(t[k]||''))c.push([l,val(k,o[k]),val(k,t[k])])});
    if(String(o.note||'')!==String(t.note||''))c.push(['Catatan','','diubah']);
    const a=(o.chk||[]).length,b=(t.chk||[]).length;if(a!==b)c.push(['Dokumen',a,b]);
    return c.length?{a:at,b:by,c}:null;
  };
  const logBtn=document.createElement('button');logBtn.type='button';logBtn.className='btn ghost';logBtn.id='logBtn';logBtn.title='Log siapa mengubah apa dan kapan';logBtn.textContent='Catatan perubahan';logBtn.hidden=true;
  document.getElementById('verBtn').before(logBtn);
  function openLog(){
    let o=document.getElementById('ovLog');
    if(!o){o=document.createElement('div');o.className='ov';o.id='ovLog';o.innerHTML='<div class="modal lgm" role="dialog" aria-modal="true" aria-labelledby="lgh"><h3 id="lgh">Catatan perubahan</h3><div id="lgBody"></div><div class="acts"><button class="btn ghost" data-close type="button">Tutup</button></div></div>';document.body.appendChild(o)}
    const E=[];S.tasks.filter(t=>t.pid===S.cur).forEach(t=>(t.log||[]).forEach(e=>E.push([e,t])));
    E.sort((x,y)=>y[0].a-x[0].a);
    const day=ms=>{const d=stamp(ms).slice(0,10),n=stamp(Date.now()).slice(0,10),y=stamp(Date.now()-864e5).slice(0,10);return d===n?'Hari ini':d===y?'Kemarin':d};
    let last='',h='';
    E.slice(0,80).forEach(([e,t])=>{
      const d=day(e.a);if(d!==last){h+='<div class="lgd">'+esc(d)+'</div>';last=d}
      h+='<div class="lgr">'+av(e.b)+'<div class="lgb"><div class="lgt"><b>'+esc(e.b||'Seseorang')+'</b> '+(e.n?'membuat':'mengubah')+' <b>'+esc(keyOf(t))+'</b> '+esc(t.title)+'<time>'+esc(stamp(e.a).slice(11))+'</time></div>'
        +(e.c?'<div class="lgc">'+e.c.map(c=>'<span><em>'+esc(c[0])+'</em>'+(c[1]===''?'':esc(c[1])+' → ')+esc(c[2])+'</span>').join('')+'</div>':'')+'</div></div>';
    });
    o.querySelector('#lgBody').innerHTML=h||'<div class="empty">Belum ada perubahan tercatat.<br>Perubahan yang disimpan mulai sekarang akan muncul di sini.</div>';
    o.classList.add('on');
  }
  logBtn.onclick=openLog;

  /* --- dampak perubahan tanggal ke aktivitas turunan --- */
  const succs=t=>{const out=[],seen=new Set([t.id]),q=[t];while(q.length){const c=q.shift();S.tasks.forEach(u=>{if(u.pid===t.pid&&!seen.has(u.id)&&preds(u).some(p=>p[0]===c.num)){seen.add(u.id);out.push(u);q.push(u)}})}return out};
  const iso=v=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);return m?m[3]+'-'+m[2]+'-'+m[1]:v};
  let skip=false,dlg=null,curNo=null;
  window.rcSuccs=succs;
  /* dialog konfirmasi dampak: dipakai popup detail dan edit langsung di tabel timeline */
  function hideImpact(silent){if(!dlg||!dlg.classList.contains('on'))return;dlg.classList.remove('on');const f=curNo;curNo=null;if(!silent&&f)f()}
  window.rcHideImpact=hideImpact;
  window.rcAskImpact=(L,onGo,onNo)=>{
    if(!dlg){dlg=document.createElement('div');dlg.className='rcdlg';dlg.id='rcImpact';document.body.appendChild(dlg);
      dlg.addEventListener('mousedown',e=>{if(e.target===dlg)hideImpact()})}
    dlg.innerHTML='<div class="rcdlg-box" role="alertdialog" aria-modal="true"><h3>Perubahan tanggal berdampak</h3><p>Aktivitas ini punya '+L.length+' aktivitas turunan. Jadwalnya akan ikut bergeser otomatis:</p><ul>'+L.slice(0,6).map(u=>'<li><b>'+esc(keyOf(u))+'</b> '+esc(u.title)+'</li>').join('')+(L.length>6?'<li>dan '+(L.length-6)+' lainnya</li>':'')+'</ul><div class="acts"><button class="btn ghost" id="impNo" type="button">Batal</button><button class="btn" id="impGo" type="button">Lanjut simpan</button></div></div>';
    curNo=onNo||null;dlg.classList.add('on');
    dlg.querySelector('#impNo').onclick=()=>hideImpact();
    dlg.querySelector('#impGo').onclick=()=>{curNo=null;dlg.classList.remove('on');onGo()};
    setTimeout(()=>{const g=dlg.querySelector('#impGo');if(g)g.focus()},20);
  };
  document.addEventListener('click',e=>{
    if(skip||!e.target.closest||!e.target.closest('#saveTask'))return;
    if(typeof window.rcValidatePredCycle==='function'&&window.rcValidatePredCycle()){
      e.stopImmediatePropagation();e.preventDefault();return;
    }
    if(!editing)return;
    {const a=pDMY($('#fStart').value),b=$('#fType').value==='milestone'?a:pDMY($('#fEnd').value);
     /* input belum valid: biarkan validasi simpan yang menolak, jangan tampilkan dampak */
     if(a==null||b==null)return;
     /* bandingkan hasil akhirnya (tanggal sudah dinormalisasi ke hari kerja), bukan teks yang diketik */
     if(fd(a)===editing.start&&fd(b)===editing.end)return;
     if(fd(nextWork(a))===editing.start&&fd(b)===editing.end)return}
    const L=succs(editing);if(!L.length)return;
    e.stopImmediatePropagation();e.preventDefault();
    window.rcAskImpact(L,()=>{skip=true;try{document.getElementById('saveTask').click()}finally{skip=false}});
  },true);

  /* --- Beranda: empty state saat belum ada proyek nyata --- */
  function home2(){
    const V=document.getElementById('view');
    if(!V)return;
    if(S.projects.length<=1&&!S.tasks.length&&(S.projects[0]||{}).name==='Proyek pertama'){
      const RR=window.ROLE&&ROLE.state,canNew=!RR||(RR.legacy||RR.admin||RR.canCreate);
      V.innerHTML='<div class="rc-empty"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect x="14" y="22" width="92" height="76" rx="10" fill="#F1F5F9" stroke="#E4E7EC" stroke-width="1.5"/><rect x="26" y="40" width="40" height="8" rx="4" fill="#0F172A"/><rect x="40" y="56" width="52" height="8" rx="4" fill="#1D4ED8"/><rect x="30" y="72" width="30" height="8" rx="4" fill="#CBD5E1"/><circle cx="92" cy="30" r="14" fill="#0F172A"/><path d="M92 24v12M86 30h12" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>'+(canNew?'<h3>Belum ada proyek</h3>':'<h3>Belum ada proyek yang terlihat</h3>')+'<p>Buat proyek baru atau masukkan kode akses untuk mulai bekerja.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn" id="rcEmptyNew" type="button">+ Proyek baru</button><button class="btn ghost" id="openCode" type="button">Masukkan kode akses</button></div></div>';
    }
  }

  /* --- timeline: ID berwarna sesuai fase (satu nomor saja, dipakai kolom Pred.) --- */
  function wbs(){
    const all=S.tasks.filter(t=>t.pid===S.cur).sort(byOrd),m={};let k=-1;
    all.forEach(t=>{if(t.type==='phase'){k++;m[t.id]=COLS[k%COLS.length]}else if(t.parent&&m[t.parent])m[t.id]=m[t.parent]});
    document.querySelectorAll('.tl-left[data-id]').forEach(r=>{
      const c=m[r.dataset.id],i=r.querySelector('.idc i');if(!i)return;
      r.style.boxShadow='';
      i.style.cssText=c?'background:'+c+'1A;color:'+c+';font-weight:700;border-radius:6px;padding:0 6px;font-style:normal':'';
    });
  }

  const o=render;render=function(){
    S.tasks.forEach(t=>{if(t.stat==='rev')t.stat='prog'});
    const r=o.apply(this,arguments);
    try{
      const on=['dash','board','timeline','risk'].includes(S.view)&&!LOCKED()&&!(proj()&&isParent(proj()));logBtn.hidden=!on;if(typeof syncHeaderSections==='function')syncHeaderSections();
      if(S.view==='home')home2();
      if(S.view==='timeline')wbs();
    }catch(e){console.error(e)}
    return r};
  if(S.view==='home')home2();
  else if(S.view==='timeline')wbs();
})();

/* ======================================================================
   [6/9] Unduh PNG timeline
   ====================================================================== */
/* ===== Unduh PNG timeline: menggambar slide "Timeline saja" yang sama persis dengan PPT ke canvas ===== */
(function(){
  const DPI=240,hex=h=>'#'+h,pt=(v,k)=>v/72*k;
  class Slide{constructor(){this.ops=[];this.background={color:'FFFFFF'}}
    addShape(k,o){this.ops.push(['s',k,o||{}]);return this}
    addText(t,o){this.ops.push(['t',String(t),o||{}]);return this}
    addImage(o){this.ops.push(['i',o]);return this}}
  function trace(c,kind,x,y,w,h,o,k){
    c.beginPath();
    if(kind==='roundRect'){const r=Math.min((o.rectRadius||0)*k,w/2,h/2);c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
    else if(kind==='ellipse')c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
    else if(kind==='diamond'){c.moveTo(x+w/2,y);c.lineTo(x+w,y+h/2);c.lineTo(x+w/2,y+h);c.lineTo(x,y+h/2);c.closePath()}
    else if(kind==='triangle'){if(o.flipV){c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w/2,y+h)}else{c.moveTo(x+w/2,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h)}c.closePath()}
    else if(kind==='star5'){const cx=x+w/2,cy=y+h/2+h*.025;for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.382:1,px=cx+Math.cos(a)*r*w/2,py=cy+Math.sin(a)*r*h/2*.96;i?c.lineTo(px,py):c.moveTo(px,py)}c.closePath()}
    else c.rect(x,y,w,h);
  }
  async function draw(W,H,sl){
    const k=DPI,cv=document.createElement('canvas');cv.width=Math.round(W*k);cv.height=Math.round(H*k);
    const c=cv.getContext('2d');c.fillStyle=hex(sl.background.color);c.fillRect(0,0,cv.width,cv.height);
    const imgs=new Map();
    await Promise.all(sl.ops.filter(o=>o[0]==='i').map(async o=>{const im=new Image();im.src='data:'+o[1].data;try{await im.decode()}catch(e){}imgs.set(o[1],im)}));
    try{await document.fonts.load('700 20px Inter');await document.fonts.load('400 20px Inter')}catch(e){}
    const FF='Inter,"Segoe UI",Arial,sans-serif';
    for(const op of sl.ops){
      if(op[0]==='i'){const o=op[1],im=imgs.get(o);if(im&&im.naturalWidth)c.drawImage(im,o.x*k,o.y*k,o.w*k,o.h*k);continue}
      const o=op[op.length-1],x=o.x*k,y=o.y*k,w=o.w*k,h=o.h*k;
      if(op[0]==='s'){
        const kind=op[1],ln=o.line||{},lw=pt(ln.width||0,k),fillNone=o.fill&&o.fill.type==='none';
        c.save();
        if(kind==='line'){
          const sx=o.flipH?x+w:x,ex=o.flipH?x:x+w,sy=o.flipV?y+h:y,ey=o.flipV?y:y+h;
          c.strokeStyle=hex(ln.color||'000000');c.lineWidth=Math.max(lw,1);
          c.setLineDash(ln.dashType==='dash'?[lw*4,lw*3]:ln.dashType==='sysDot'?[lw,lw]:[]);
          c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();
          if(ln.endArrowType){const a=Math.atan2(ey-sy,ex-sx),L=lw*4.2,Wd=lw*2.6;c.setLineDash([]);c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-Math.cos(a)*L+Math.sin(a)*Wd,ey-Math.sin(a)*L-Math.cos(a)*Wd);c.lineTo(ex-Math.cos(a)*L-Math.sin(a)*Wd,ey-Math.sin(a)*L+Math.cos(a)*Wd);c.closePath();c.fill()}
        }else{
          trace(c,kind,x,y,w,h,o,k);
          if(!fillNone&&o.fill&&o.fill.color){
            if(o.shadow){const sh=o.shadow,a=(sh.angle==null?90:sh.angle)*Math.PI/180,off=pt(sh.offset||0,k),al=sh.opacity==null?.3:sh.opacity;
              c.shadowColor='rgba(0,0,0,'+al+')';c.shadowBlur=pt(sh.blur||0,k);c.shadowOffsetX=Math.cos(a)*off;c.shadowOffsetY=Math.sin(a)*off}
            c.fillStyle=hex(o.fill.color);c.fill();c.shadowColor='transparent'}
          if(lw>0&&ln.color){c.strokeStyle=hex(ln.color);c.lineWidth=lw;c.lineJoin='round';c.stroke()}
        }
        c.restore();
      }else{
        const txt=op[1];if(!txt)continue;
        let fs=pt(o.fontSize||12,k);const set=()=>{c.font=(o.bold?700:400)+' '+fs+'px '+FF};set();
        if('letterSpacing' in c)c.letterSpacing=pt(o.charSpacing||0,k)+'px';
        if(o.fit==='shrink'){while(c.measureText(txt).width>w&&fs>pt(6,k)){fs*=.95;set()}}
        c.fillStyle=hex(o.color||'000000');c.textBaseline='middle';
        const al=o.align||'left';c.textAlign=al==='center'?'center':al==='right'?'right':'left';
        const tx=al==='center'?x+w/2:al==='right'?x+w:x;
        let lines=[txt];
        if(o.wrap!==false&&c.measureText(txt).width>w){lines=[];let cur='';txt.split(' ').forEach(wd=>{const t=cur?cur+' '+wd:wd;if(c.measureText(t).width>w&&cur){lines.push(cur);cur=wd}else cur=t});if(cur)lines.push(cur)}
        const lh=fs*1.2,top=y+h/2-(lines.length-1)*lh/2;
        lines.forEach((ln,i)=>c.fillText(ln,tx,top+i*lh));
      }
    }
    return cv;
  }
  async function runPng(expOpts){
    const P=pptData(expOpts);
    if(!P){toast('Belum ada aktivitas untuk diunduh');return}
    if(P.empty){toast('Tidak ada aktivitas yang cocok dengan kriteria ekspor.');return}
    if(P.lockedTarget){toast('Proyek "'+P.lockedTarget.name+'" sedang terkunci. Buka kuncinya dulu.');return}
    if(typeof window.setExpBtnBusy==='function')window.setExpBtnBusy(true,'Menyiapkan PNG…');
    try{
      const lyt=calcTimelineLayout(P),pres={sl:null,addSlide(){return this.sl=new Slide()}};
      addTimelineSlide(pres,P,{layout:lyt,pageLabel:'1'});
      const cv=await draw(13.33,lyt.H,pres.sl),blob=await new Promise(r=>cv.toBlob(r,'image/png')),fn='Timeline - '+(P.fileBase||safeName())+'.png',
        dl=window.claude&&claude.use?await claude.use('downloads'):null;
      if(dl)await dl.save({filename:fn,data:blob});
      else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
      if(typeof window.setExpBtnBusy==='function')window.setExpBtnBusy(false);
    }catch(e){
      if(typeof window.setExpBtnBusy==='function')window.setExpBtnBusy(false);
      if(!(e&&e.code==='declined'))toast('Gagal mengekspor PNG. Silakan coba lagi.');
    }
  }
  window.rcRunPng=runPng;
})();

/* ======================================================================
   [7/9] Patch v2: tanggal WIB, siklus predecessor, simpan saat tutup tab, template kustom
   ====================================================================== */
(() => {
  'use strict';

  const WIB_TZ = 'Asia/Jakarta';
  const KEEPALIVE_SAFE_BYTES = 56 * 1024; // Buffer aman di bawah plafon ~64 KB browser
  const CUSTOM_TPL_KEY = 'rencala_custom_templates_v1';
  const PENDING_SYNC_KEY = 'rencala_pending_sync_v1';
  const LEGACY_PW_PATTERNS = [/proj.*pw/i, /password/i, /remember.*pw/i];

  /* -------------------------------------------------------------------------
   * 1. Tanggal "Hari ini" berbasis WIB (UTC+7) + pembaruan otomatis tengah malam
   * ------------------------------------------------------------------------- */
  function getWibParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: WIB_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(date);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return map;
  }

  function wibTodayISO(date = new Date()) {
    const p = getWibParts(date);
    return `${p.year}-${p.month}-${p.day}`;
  }

  function wibTodayDMY(date = new Date()) {
    const p = getWibParts(date);
    return `${p.day}/${p.month}/${p.year}`;
  }

  function msUntilNextWibMidnight(now = new Date()) {
    const p = getWibParts(now);
    const hh = Number(p.hour) % 24;
    const mm = Number(p.minute);
    const ss = Number(p.second);
    const elapsedMs = ((hh * 3600) + (mm * 60) + ss) * 1000 + now.getMilliseconds();
    return Math.max(1000, (86400 * 1000) - elapsedMs + 5000);
  }

  let activeWibDay = wibTodayISO();
  let midnightTimer = null;

  function checkWibRollover(force = false) {
    const current = wibTodayISO();
    if (force || current !== activeWibDay) {
      activeWibDay = current;
      document.documentElement.dataset.wibToday = current;
      window.dispatchEvent(new CustomEvent('rencala:day-rollover', {
        detail: { iso: current, dmy: wibTodayDMY() }
      }));
      if (typeof window.render === 'function') {
        try { window.render(); } catch (e) { warn('render rollover', e); }
      }
    }
  }

  function scheduleMidnightTick() {
    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(() => {
      checkWibRollover(true);
      scheduleMidnightTick();
    }, msUntilNextWibMidnight());
  }

  document.documentElement.dataset.wibToday = activeWibDay;
  scheduleMidnightTick();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkWibRollover(false);
      scheduleMidnightTick();
    }
  });
  window.addEventListener('focus', () => checkWibRollover(false));

  /* -------------------------------------------------------------------------
   * 2. Predecessor melingkar (DFS), konfirmasi hapus aktivitas & fase
   * ------------------------------------------------------------------------- */
  function parsePredTokens(raw) {
    if (!raw || typeof raw !== 'string') return [];
    const tokens = [];
    const re = /(\d+)\s*(FS|SS|FF|SF)?\s*([+-]\s*\d+)?/gi;
    let m;
    while ((m = re.exec(raw)) !== null) {
      tokens.push({
        raw: m[0].trim(),
        id: Number(m[1]),
        type: (m[2] || 'FS').toUpperCase(),
        lag: m[3] ? Number(m[3].replace(/\s+/g, '')) : 0
      });
    }
    return tokens;
  }

  function formatPredTokens(tokens) {
    return tokens.map(t => {
      const tp = t.type && t.type !== 'FS' ? t.type : '';
      const lg = t.lag ? (t.lag > 0 ? `+${t.lag}` : `${t.lag}`) : '';
      return `${t.id}${tp}${lg}`;
    }).join(', ');
  }

  function detectCircularPredecessor(tasks, editedId, candidateRawPred) {
    const rawKey = String(editedId ?? '');
    const list = tasks || [];
    const matched = list.find(t => String(t.id) === rawKey || (t.num != null && String(t.num) === rawKey));
    const numId = matched && matched.num != null ? Number(matched.num) : Number(editedId);
    if (!Number.isFinite(numId) || numId <= 0) return null;

    const graph = new Map();
    for (const t of list) {
      const tid = t.num != null ? Number(t.num) : Number(t.id);
      if (!Number.isFinite(tid)) continue;
      const isTarget = matched ? t === matched : tid === numId;
      const raw = isTarget ? candidateRawPred : (t.pred || t.predecessor || '');
      graph.set(tid, parsePredTokens(String(raw)).map(x => x.id));
    }
    if (!graph.has(numId)) {
      graph.set(numId, parsePredTokens(String(candidateRawPred)).map(x => x.id));
    }

    const direct = graph.get(numId) || [];
    if (direct.includes(numId)) {
      return [numId, numId];
    }

    // DFS mencari lintasan dari numId kembali ke numId
    const visited = new Set();
    const stack = [];
    function dfs(curr) {
      if (curr === numId && stack.length > 0) return [...stack, numId];
      if (visited.has(curr)) return null;
      visited.add(curr);
      stack.push(curr);
      for (const next of graph.get(curr) || []) {
        const hit = dfs(next);
        if (hit) return hit;
      }
      stack.pop();
      return null;
    }
    return dfs(numId);
  }

  function planTaskDeletion(tasks, targetId) {
    const key = String(targetId ?? '');
    const list = tasks || [];
    const target = list.find(t => String(t.id) === key || (t.num != null && String(t.num) === key));
    if (!target) return null;

    const tid = String(target.id);
    const tnum = target.num != null ? Number(target.num) : Number(target.id);
    const children = list.filter(t => String(t.parent ?? t.parentId ?? '') === tid);
    const dependents = list.filter(t => {
      if (String(t.id) === tid) return false;
      return Number.isFinite(tnum) && parsePredTokens(String(t.pred || t.predecessor || '')).some(p => p.id === tnum);
    });

    return { target, children, dependents };
  }

  function applyTaskDeletion(tasks, targetId, { deleteChildren = false } = {}) {
    const key = String(targetId ?? '');
    const list = tasks || [];
    const target = list.find(t => String(t.id) === key || (t.num != null && String(t.num) === key));
    const removedIds = new Set(target ? [String(target.id)] : [key]);
    const removedNums = new Set();
    if (target && target.num != null && Number.isFinite(Number(target.num))) removedNums.add(Number(target.num));
    else if (Number.isFinite(Number(targetId))) removedNums.add(Number(targetId));

    if (deleteChildren) {
      let changed = true;
      while (changed) {
        changed = false;
        for (const t of list) {
          const pid = String(t.parent ?? t.parentId ?? '');
          const tid = String(t.id);
          if (pid && removedIds.has(pid) && !removedIds.has(tid)) {
            removedIds.add(tid);
            if (t.num != null && Number.isFinite(Number(t.num))) removedNums.add(Number(t.num));
            else if (Number.isFinite(Number(t.id))) removedNums.add(Number(t.id));
            changed = true;
          }
        }
      }
    }

    return list
      .filter(t => !removedIds.has(String(t.id)))
      .map(t => {
        const next = { ...t };
        const pid = String(next.parent ?? next.parentId ?? '');
        if (!deleteChildren && pid && removedIds.has(pid)) {
          next.parent = '';
          if ('parentId' in next) next.parentId = null;
        }
        const field = next.pred !== undefined ? 'pred' : (next.predecessor !== undefined ? 'predecessor' : null);
        if (field && next[field]) {
          const filtered = parsePredTokens(String(next[field])).filter(p => !removedNums.has(p.id));
          next[field] = formatPredTokens(filtered);
        }
        return next;
      });
  }

  // Kaitkan validasi siklus langsung pada input #fPred dan tombol #saveTask
  function wirePredecessorGuard() {
    const predInput = document.getElementById('fPred');
    const errEl = document.getElementById('tErr');
    const saveBtn = document.getElementById('saveTask');
    if (!predInput || !saveBtn) return;

    function validateNow() {
      const typeEl = document.getElementById('fType');
      if (typeEl && typeEl.value === 'phase') {
        if (errEl && errEl.textContent.startsWith('Predecessor melingkar')) errEl.textContent = '';
        return null;
      }
      const taskList = typeof window.getActiveTasks === 'function' ? window.getActiveTasks() : (typeof tasks === 'function' ? tasks() : []);
      const curEdit = typeof editing !== 'undefined' ? editing : null;
      const editedNum = Number(predInput.dataset.taskNum || (curEdit && curEdit.num) || 0);
      if (!editedNum || !taskList.length) return null;
      const cycle = detectCircularPredecessor(taskList, editedNum, predInput.value);
      if (cycle && errEl) {
        errEl.textContent = `Predecessor melingkar terdeteksi: ${cycle.map(id => `#${id}`).join(' → ')}. Simpan dibatalkan agar tanggal tidak rusak.`;
      } else if (errEl && errEl.textContent.startsWith('Predecessor melingkar')) {
        errEl.textContent = '';
      }
      return cycle;
    }

    window.rcValidatePredCycle = validateNow;
    predInput.addEventListener('blur', validateNow);
    predInput.addEventListener('input', validateNow);
    saveBtn.addEventListener('click', ev => {
      if (validateNow()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    }, true);
  }

  /* -------------------------------------------------------------------------
   * 3. Simpan saat tab ditutup (hindari plafon ~64 KB keepalive dengan memisahkan snaps)
   * ------------------------------------------------------------------------- */
  function utf8ByteLength(str) {
    return new TextEncoder().encode(str).length;
  }

  function buildCompactProjectPayload(project) {
    // Versi/snapshot (snaps) disimpan terpisah ke tabel proj_ver, bukan ikut di beacon unload.
    const { snaps, versions, history, ...compact } = project || {};
    return compact;
  }

  function flushOnUnload(url, headers, project) {
    const body = JSON.stringify(buildCompactProjectPayload(project));
    const size = utf8ByteLength(body);

    if (size <= KEEPALIVE_SAFE_BYTES && typeof fetch === 'function') {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body,
        keepalive: true
      }).catch(() => queuePendingSync(url, headers, body));
      return { sentVia: 'keepalive', bytes: size };
    }

    // Payload besar (>56 KB): simpan antrean lokal dan kirim fetch reguler tanpa keepalive.
    queuePendingSync(url, headers, body);
    if (typeof fetch === 'function') {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body
      }).then(res => {
        if (res.ok) clearPendingSync();
      }).catch(() => {});
    }
    return { sentVia: 'queued-fallback', bytes: size };
  }

  function queuePendingSync(url, headers, body) {
    safeStorageSet(PENDING_SYNC_KEY, JSON.stringify({
      url,
      headers,
      body,
      savedAtWib: `${wibTodayDMY()} WIB`
    }));
  }

  function clearPendingSync() {
    try { localStorage.removeItem(PENDING_SYNC_KEY); } catch (_) {}
  }

  /* -------------------------------------------------------------------------
   * 4. Kuota penyimpanan browser: pangkas snapshot lama & tampilkan peringatan
   * ------------------------------------------------------------------------- */
  function isQuotaError(err) {
    return Boolean(err && (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    ));
  }

  function pruneStoredSnapshots(keepLatest = 3) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || (k !== 'alurkerja.v2' && !k.includes('rencala') && !k.includes('app_state'))) continue;
        const raw = localStorage.getItem(k);
        if (!raw || raw[0] !== '{') continue;
        const parsed = JSON.parse(raw);
        let modified = false;
        const trimArr = obj => {
          if (Array.isArray(obj?.snaps) && obj.snaps.length > keepLatest) {
            obj.snaps = obj.snaps.slice(-keepLatest);
            modified = true;
          }
        };
        trimArr(parsed);
        if (Array.isArray(parsed.projects)) parsed.projects.forEach(trimArr);
        if (modified) localStorage.setItem(k, JSON.stringify(parsed));
      }
    } catch (_) {}
  }

  function showQuotaBanner(message) {
    let el = document.getElementById('rcQuotaBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rcQuotaBanner';
      el.setAttribute('role', 'alert');
      el.innerHTML = `
        <div class="rc-qb-msg"></div>
        <button type="button" data-rc-bkp>Cadangkan JSON</button>
        <button type="button" data-rc-close aria-label="Tutup peringatan">Tutup</button>
      `;
      el.querySelector('[data-rc-bkp]').addEventListener('click', () => {
        document.getElementById('bkp')?.click();
      });
      el.querySelector('[data-rc-close]').addEventListener('click', () => {
        el.hidden = true;
      });
      document.body.appendChild(el);
    }
    el.querySelector('.rc-qb-msg').textContent = message;
    el.hidden = false;
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (err) {
      if (!isQuotaError(err)) throw err;
      pruneStoredSnapshots(3);
      try {
        localStorage.setItem(key, value);
        showQuotaBanner('Penyimpanan browser sempat penuh. Versi lama dipangkas otomatis menjadi 3 versi terbaru agar perubahan tetap tersimpan.');
        return true;
      } catch (err2) {
        showQuotaBanner('Penyimpanan browser penuh dan perubahan terakhir belum tersimpan lokal. Unduh cadangan JSON sekarang lalu bersihkan versi proyek lama.');
        return false;
      }
    }
  }

  /* -------------------------------------------------------------------------
   * 5a. Undo (Ctrl+Z) terisolasi per proyek aktif
   * ------------------------------------------------------------------------- */
  const projectUndoStacks = new Map();
  const MAX_UNDO_PER_PROJECT = 30;

  function safeClone(val) {
    return typeof structuredClone === 'function' ? structuredClone(val) : JSON.parse(JSON.stringify(val));
  }
  function pushProjectUndo(projectId, snapshot) {
    if (!projectId) return;
    const key = String(projectId);
    const list = projectUndoStacks.get(key) || [];
    list.push(safeClone(snapshot));
    if (list.length > MAX_UNDO_PER_PROJECT) list.shift();
    projectUndoStacks.set(key, list);
  }

  function popProjectUndo(projectId) {
    const key = String(projectId || '');
    const list = projectUndoStacks.get(key);
    if (!list || !list.length) return null;
    return list.pop();
  }

  /* -------------------------------------------------------------------------
   * Keamanan klien: bersihkan password plaintext lama di localStorage
   * ------------------------------------------------------------------------- */
  function scrubPlaintextProjectPasswords() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && LEGACY_PW_PATTERNS.some(re => re.test(k))) toRemove.push(k);
      }
      toRemove.forEach(k => localStorage.removeItem(k));
    } catch (_) {}
  }

  scrubPlaintextProjectPasswords();

  function wireAdminSessionAutoRefresh() {
    // Sesi admin dikelola melalui modul AUTH & adminRpc di scope inti.
  }

  /* -------------------------------------------------------------------------
   * Enhancement 1: Panel "Ritme & Kesiapan Jadwal"
   * ------------------------------------------------------------------------- */
  function normalizeToIso(value) {
    if (value == null || value === '') return '';
    if (typeof value === 'number' && Number.isFinite(value)) {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
    }
    const s = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    }
    const parsed = Date.parse(s);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString().slice(0, 10) : '';
  }

  function evaluateScheduleRhythm(tasks, todayIso = wibTodayISO()) {
    const items = (tasks || []).filter(t => t.type !== 'phase');
    const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
    const dayMs = 86400 * 1000;

    let overdue = 0;
    let dueSoon = 0;
    let unlinked = 0;
    let completed = 0;

    const referencedIds = new Set();
    for (const t of items) {
      for (const p of parsePredTokens(String(t.pred || t.predecessor || ''))) {
        referencedIds.add(p.id);
      }
    }

    for (const t of items) {
      const rawStatus = String(t.stat || t.status || '').toLowerCase();
      if (rawStatus === 'done') {
        completed++;
        continue;
      }
      const endIso = normalizeToIso(t.end || t.selesai);
      if (endIso) {
        const diffDays = Math.round((Date.parse(`${endIso}T00:00:00Z`) - todayMs) / dayMs);
        if (diffDays < 0) overdue++;
        else if (diffDays <= 3) dueSoon++;
      }
      const hasPred = parsePredTokens(String(t.pred || t.predecessor || '')).length > 0;
      const tNum = t.num != null ? Number(t.num) : Number(t.id);
      const hasSucc = Number.isFinite(tNum) && referencedIds.has(tNum);
      if (!hasPred && !hasSucc && items.length > 1) unlinked++;
    }

    let tone = 'calm';
    let label = 'Ritme Terjaga';
    let narrative = 'Alur kerja bergerak selaras dengan rencana tanpa hambatan tenggat yang mendesak.';
    if (overdue > 0) {
      tone = overdue >= 3 ? 'alert' : 'watch';
      label = overdue >= 3 ? 'Perlu Perhatian Segera' : 'Perlu Penyesuaian Halus';
      narrative = `${overdue} aktivitas melewati tanggal rencana (acuan ${wibTodayDMY()} WIB). Pertimbangkan penyesuaian urutan atau geser jadwal bertahap.`;
    } else if (dueSoon > 0 || unlinked > 2) {
      tone = 'watch';
      label = 'Menjelang Titik Pantau';
      narrative = `${dueSoon} aktivitas mendekati tenggat dalam 3 hari ke depan dan ${unlinked} aktivitas berdiri tanpa predecessor.`;
    }

    return { tone, label, narrative, overdue, dueSoon, unlinked, completed, total: items.length };
  }

  function renderScheduleRhythmPanel(tasks) {
    const r = evaluateScheduleRhythm(tasks);
    const wrap = document.createElement('section');
    wrap.className = 'rc-pulse-card';
    wrap.innerHTML = `
      <div class="rc-pulse-head">
        <h3>Ritme &amp; Kesiapan Jadwal</h3>
        <span class="rc-pulse-pill ${r.tone}">${r.label}</span>
      </div>
      <p class="rc-pulse-lead">${r.narrative}</p>
      <div class="rc-pulse-grid">
        <div class="rc-pulse-item"><small>Melewati tenggat</small><b>${r.overdue} aktivitas</b></div>
        <div class="rc-pulse-item"><small>Tenggat ≤ 3 hari</small><b>${r.dueSoon} aktivitas</b></div>
        <div class="rc-pulse-item"><small>Belum tertaut rantai</small><b>${r.unlinked} aktivitas</b></div>
        <div class="rc-pulse-item"><small>Tuntas</small><b>${r.completed} / ${r.total}</b></div>
      </div>
    `;
    return wrap;
  }

  /* -------------------------------------------------------------------------
   * Enhancement 2: Simpan proyek aktif sebagai template kustom
   * ------------------------------------------------------------------------- */
  function loadLocalTemplates() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_TPL_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function loadCustomTemplates() {
    const srv = Array.isArray(window.__rcSrvTemplates) ? window.__rcSrvTemplates : [];
    const loc = loadLocalTemplates().map(t => Object.assign({}, t, { source: t.source || 'local' }));
    return [...srv, ...loc];
  }

  function buildTemplateTasks(taskList) {
    const sorted = (taskList || []).slice().sort((a, b) => {
      const ao = a.ord != null ? a.ord : (a.num || 0);
      const bo = b.ord != null ? b.ord : (b.num || 0);
      return ao - bo;
    });
    return sorted.map(t => ({
      id: t.id,
      num: t.num,
      type: t.type || 'task',
      parent: t.parent ?? t.parentId ?? null,
      title: t.title || '',
      prio: t.prio || 'sedang',
      dur: t.type === 'milestone' ? 0 : (t.dur || 1),
      pred: t.pred || t.predecessor || '',
      note: t.note || ''
    }));
  }

  function saveProjectAsTemplate(name, taskList) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return null;
    const id = `custom:${Date.now()}`;
    const templateTasks = buildTemplateTasks(taskList);
    const next = [...loadLocalTemplates(), { id, name: cleanName, tasks: templateTasks, createdAt: wibTodayISO(), source: 'local' }];
    if (!safeStorageSet(CUSTOM_TPL_KEY, JSON.stringify(next))) return null;
    syncCustomTemplatesIntoDropdown();
    return { id, name: cleanName, count: templateTasks.length, source: 'local' };
  }

  function deleteLocalTemplate(id) {
    const next = loadLocalTemplates().filter(t => t.id !== id);
    safeStorageSet(CUSTOM_TPL_KEY, JSON.stringify(next));
    syncCustomTemplatesIntoDropdown();
  }

  function syncCustomTemplatesIntoDropdown() {
    const sel = document.getElementById('pTpl');
    if (!sel) return;
    sel.querySelectorAll('option[data-custom-tpl]').forEach(o => o.remove());
    for (const tpl of loadCustomTemplates()) {
      const opt = document.createElement('option');
      opt.value = tpl.id;
      opt.dataset.customTpl = '1';
      const prefix = tpl.source === 'server' ? 'Template tim (server)' : 'Template lokal';
      const cnt = Array.isArray(tpl.tasks) ? tpl.tasks.length : 0;
      opt.textContent = `${prefix}: ${tpl.name} (${cnt} item)`;
      sel.appendChild(opt);
    }
  }

  function openSaveTplModal() {
    const ov = document.getElementById('ovSaveTpl');
    const inp = document.getElementById('saveTplName');
    const err = document.getElementById('saveTplErr');
    const taskList = typeof window.getActiveTasks === 'function' ? window.getActiveTasks() : (typeof tasks === 'function' ? tasks() : []);
    if (!taskList.length) {
      if (typeof toast === 'function') toast('Tambahkan minimal 1 aktivitas sebelum menyimpan template.');
      return;
    }
    const defaultName = (document.getElementById('ptitle')?.textContent || 'Template CR').trim();
    if (!ov || !inp) return;
    inp.value = defaultName;
    if (err) err.textContent = '';
    ov.classList.add('on');
    setTimeout(() => { inp.focus(); inp.select(); }, 20);
  }

  function wireSaveTplModal() {
    const go = document.getElementById('saveTplGo');
    const inp = document.getElementById('saveTplName');
    const err = document.getElementById('saveTplErr');
    const ov = document.getElementById('ovSaveTpl');
    if (!go || !inp || go.dataset.rcWired) return;
    go.dataset.rcWired = '1';

    async function submit() {
      const name = inp.value.trim();
      if (!name) {
        if (err) err.textContent = 'Isi nama template terlebih dahulu.';
        inp.focus();
        return;
      }
      const taskList = typeof window.getActiveTasks === 'function' ? window.getActiveTasks() : (typeof tasks === 'function' ? tasks() : []);
      if (!taskList.length) {
        if (err) err.textContent = 'Proyek belum memiliki aktivitas untuk disimpan.';
        return;
      }
      go.disabled = true;
      if (err) err.textContent = '';
      try {
        if (typeof window.__rcSaveServerTemplate === 'function') {
          const srv = await window.__rcSaveServerTemplate(name, buildTemplateTasks(taskList));
          if (srv && srv.ok) {
            syncCustomTemplatesIntoDropdown();
            if (ov) ov.classList.remove('on');
            if (typeof toast === 'function') toast(`Template "${srv.name}" tersimpan di server (${srv.count} item) dan tersedia untuk semua perangkat.`);
            return;
          }
        }
        const saved = saveProjectAsTemplate(name, taskList);
        if (saved) {
          if (ov) ov.classList.remove('on');
          if (typeof toast === 'function') toast(`Template "${saved.name}" tersimpan lokal di browser (${saved.count} item).`);
        } else if (err) {
          err.textContent = 'Gagal menyimpan template.';
        }
      } finally {
        go.disabled = false;
      }
    }

    go.addEventListener('click', submit);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
  }

  function injectHeaderButtons() {
    const more = document.getElementById('hMore');
    if (!more || more.dataset.rcPatched) return;
    more.dataset.rcPatched = '1';

    const saveTplBtn = document.createElement('button');
    saveTplBtn.type = 'button';
    saveTplBtn.className = 'btn ghost';
    saveTplBtn.id = 'rcSaveTplBtn';
    saveTplBtn.textContent = 'Simpan sebagai template';
    saveTplBtn.hidden = true;
    saveTplBtn.addEventListener('click', openSaveTplModal);

    const projSec = document.getElementById('hSecProj') || more;
    projSec.appendChild(saveTplBtn);
    if (typeof syncToolbar === 'function') syncToolbar();
    else if (typeof syncHeaderSections === 'function') syncHeaderSections();
  }

  function init() {
    wirePredecessorGuard();
    syncCustomTemplatesIntoDropdown();
    wireSaveTplModal();
    injectHeaderButtons();
    if (typeof S !== 'undefined' && S.view === 'dash' && typeof renderLite === 'function') {
      try { renderLite(); } catch (_) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // API publik untuk dihubungkan ke handler inti index.html
  window.RencalaPatch = {
    wibTodayISO,
    wibTodayDMY,
    parsePredTokens,
    detectCircularPredecessor,
    planTaskDeletion,
    applyTaskDeletion,
    buildCompactProjectPayload,
    flushOnUnload,
    showQuotaBanner,
    safeStorageSet,
    pushProjectUndo,
    popProjectUndo,
    wireAdminSessionAutoRefresh,
    evaluateScheduleRhythm,
    renderScheduleRhythmPanel,
    loadCustomTemplates,
    loadLocalTemplates,
    deleteLocalTemplate,
    syncCustomTemplatesIntoDropdown,
    buildTemplateTasks,
    saveProjectAsTemplate
  };
})();

/* ======================================================================
   [8/9] Hardening v2: peringatan siklus dan pengaman anti-freeze
   ====================================================================== */
(function(){
  // Peringatan siklus predecessor bila terdeteksi setelah render
  let lastCycKey='';
  const origSched=window.schedule;
  if(typeof origSched==='function'){
    window.schedule=function(){
      origSched.apply(this,arguments);
      const k=Array.isArray(window.SCHED_CYCLES)?window.SCHED_CYCLES.join(','):'';
      if(k&&k!==lastCycKey&&typeof toast==='function'){
        lastCycKey=k;
        toast('Siklus predecessor terdeteksi pada ID: '+k+'. Perbaiki agar tanggal tidak melompat.');
      }else if(!k){lastCycKey='';}
    };
  }
  // Pengaman anti-freeze bila ada overlay/pointer-events tertinggal
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      document.body.style.pointerEvents='';
      const bg=document.getElementById('bootGate');if(bg)bg.remove();
    }
  });
})();

/* ======================================================================
   [9/9] Panel Help (tombol ? dan Esc)
   ====================================================================== */
(function initRencalaHelp(){
  const trigger=document.getElementById("btnRencalaHelp");
  const backdrop=document.getElementById("rencalaHelpBackdrop");
  const closeBtn=document.getElementById("btnCloseRencalaHelp");
  const doneBtn=document.getElementById("btnDoneRencalaHelp");
  if(!trigger||!backdrop)return;
  const tabsEl=document.getElementById("rcHelpTabs"),bodyEl=document.getElementById("rcHelpBody");
  function ensureHelpBody(){
    const tpl=document.getElementById("rcHelpBodyTpl");
    if(tpl&&bodyEl&&!bodyEl.childElementCount){bodyEl.appendChild(tpl.content.cloneNode(true));tpl.remove()}
  }
  function showTab(k){
    ensureHelpBody();
    if(!tabsEl||!bodyEl)return;
    tabsEl.querySelectorAll(".rc-help-tab").forEach(b=>{const on=b.dataset.tab===k;b.classList.toggle("is-active",on);b.setAttribute("aria-selected",on?"true":"false")});
    bodyEl.querySelectorAll(".rc-help-panel").forEach(x=>x.classList.toggle("is-active",x.dataset.panel===k));
    bodyEl.scrollTop=0;
  }
  if(tabsEl)tabsEl.addEventListener("click",e=>{const b=e.target.closest(".rc-help-tab");if(b)showTab(b.dataset.tab)});
  function openHelp(){
    ensureHelpBody();
    showTab("mulai");
    if(typeof setDrawer==="function")setDrawer(false);
    document.body.classList.remove("drawer");
    const side=document.getElementById("side");
    if(side)side.classList.remove("open");
    const mb=document.getElementById("menuBtn");
    if(mb)mb.setAttribute("aria-expanded","false");
    backdrop.classList.add("is-open");
    if(closeBtn)closeBtn.focus();
  }
  function closeHelp(){
    backdrop.classList.remove("is-open");
    const wel=document.getElementById("rcWelcome");
    if(wel&&!wel.hidden){const wh=document.getElementById("rcWelHelp");if(wh)wh.focus();return}
    trigger.focus();
  }
  trigger.addEventListener("click",openHelp);
  if(closeBtn)closeBtn.addEventListener("click",closeHelp);
  if(doneBtn)doneBtn.addEventListener("click",closeHelp);
  backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeHelp()});
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&backdrop.classList.contains("is-open")){e.preventDefault();closeHelp();return}
    const el=e.target,tag=(el&&el.tagName)||"";
    const typing=tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||Boolean(el&&el.isContentEditable);
    if(e.key==="?"&&!typing&&!backdrop.classList.contains("is-open")){e.preventDefault();openHelp();}
  });
})();
;
/* ======================================================================
   [10] Peran Viewer / Editor per proyek (disetujui Admin)
   - Semua orang membuka link yang sama dan otomatis jadi Viewer.
   - "Minta akses edit" mengirim permintaan per proyek; Admin menyetujui di menu Admin.
   - Izin dicek di SERVER (fungsi rc_guard di Supabase). Bagian di bawah hanya
     menyesuaikan tampilan supaya Viewer tidak melihat tombol yang tidak bisa dipakai.
   ====================================================================== */
(function(){
  const R={loaded:false,legacy:false,uid:null,admin:false,canCreate:false,map:{},del:{},err:null,pending:0};
  const CK='rencala.role.cache',NAME='rencala.me';
  const ST={pending:'Menunggu',approved:'Disetujui',rejected:'Ditolak',revoked:'Dicabut'};
  const KEEP=new Set(['bnq','bnsort','rkAll','blSel','pYear','unlockPw','unlockRem','pdQ','pdF','prChildSel']);
  const RO_VIEW=['ovTask','ovRisk'];
  const RO_BLOCK=['ovShift','ovDup','ovProjInfo','ovPw','ovVer'];
  let EDF='pending',loading=false,again=false,warned=false,first=true;

  const myName=()=>{try{return(localStorage.getItem(NAME)||'').trim()}catch(e){return''}};
  const setName=v=>{try{localStorage.setItem(NAME,v)}catch(e){}};
  const noteSql=()=>{if(!warned){warned=true;toast('Fungsi approval belum ada di Supabase. Jalankan supabase-editor-approval.sql.')}};

  function stOf(id){if(R.admin)return'admin';const e=R.map[id];return e?e.status:'none'}
  function canEdit(id){
    if(typeof LK!=='undefined'&&LK[id]&&LK[id].stale)return false;   // data belum termuat penuh (server lama): jangan pernah kirim perubahan
    if(R.legacy)return true;
    if(!R.loaded)return false;
    if(R.admin)return true;
    const e=R.map[id];if(e&&e.status==='approved')return true;
    return !!id&&typeof SYNCED!=='undefined'&&SYNCED[id]===undefined&&R.canCreate;   // proyek baru milik pembuatnya
  }
  const anyEdit=()=>R.legacy||(R.loaded&&(R.admin||R.canCreate));           // boleh membuat proyek baru
  const isAdm=()=>R.legacy||(R.loaded&&R.admin);                            // kalender/parameter: admin saja
  const isEditor=()=>R.legacy||(R.loaded&&(R.admin||Object.values(R.map).some(e=>e&&e.status==='approved')));
  const ctxId=()=>(S.view==='home'||S.view==='admin')?null:(S.view==='params'?'*':(S.cur||null));
  const isRO=()=>{const c=ctxId();if(c===null)return false;if(c==='*')return !isAdm();return !canEdit(c)};
  const deny=()=>toast('Mode lihat saja. Minta akses edit ke admin dulu.');

  /* ---------- muat peran dari server ---------- */
  async function load(){
    if(loading){again=true;return}
    loading=true;
    const was=R.loaded,prevMap=R.map,prevKey=JSON.stringify([R.admin,R.map,R.canCreate,R.legacy,R.del]);
    try{
      await AUTH.ensure();
      let w=await rpc('editor_whoami',{},true);
      if(AUTH.admin()&&!w.is_admin){AUTH.setAdmin(null);w=await rpc('editor_whoami',{},true)}   // sesi admin tersimpan sudah tidak berlaku
      R.uid=w.uid;R.admin=!!w.is_admin;R.canCreate=!!w.can_create;R.map=w.projects||{};R.del=w.del_requests||{};
      R.loaded=true;R.legacy=false;R.err=null;
      try{localStorage.setItem(CK,JSON.stringify({uid:w.uid,admin:R.admin,canCreate:R.canCreate,map:R.map}))}catch(e){}
    }catch(e){
      {
        R.err=(e&&e.message)||'gagal';
        if(!R.loaded){   // offline: pakai peran terakhir yang diketahui; server tetap menolak kalau salah
          try{const c=JSON.parse(localStorage.getItem(CK)||'null');
            if(c&&c.uid&&c.uid===AUTH.uid())Object.assign(R,{uid:c.uid,admin:!!c.admin&&!!AUTH.admin(),canCreate:!!c.canCreate,map:c.map||{},loaded:true})}catch(x){warn('cache peran',x)}
        }
      }
    }finally{loading=false}
    const key=JSON.stringify([R.admin,R.map,R.canCreate,R.legacy,R.del]);
    const id=S.cur,b=prevMap[id]&&prevMap[id].status,a=R.map[id]&&R.map[id].status;
    if(was&&id&&b!==a){
      if(a==='approved')toast('Akses edit proyek ini disetujui');
      else if(a==='revoked')toast('Akses edit proyek ini dicabut admin');
      else if(a==='rejected')toast('Permintaan akses edit ditolak admin');
    }
    if(R.admin)await pend();else if(R.pending){R.pending=0;badge0()}
    window.__rld=window.__rld||{};
    if(key!==prevKey||first){
      const changed=was&&key!==prevKey;
      first=false;
      try{renderLite()}catch(e){paint()}
      document.querySelectorAll('.ov.on').forEach(o=>{try{guardOverlay(o)}catch(e){}});
      if(changed&&typeof cloudLoad==='function'&&typeof SB_ON!=='undefined'&&SB_ON){
        try{await cloudLoad()}catch(e){}
      }else if(typeof cloudPush==='function'&&typeof cloudReady!=='undefined'&&cloudReady){
        cloudPush();
      }
    }
    if(again){again=false;load()}
  }
  function reset(){Object.assign(R,{loaded:false,legacy:false,uid:null,admin:false,canCreate:false,map:{},del:{},pending:0});badge0()}

  /* ---------- tampilan ---------- */
  function paint(){
    const ro=isRO();
    document.body.classList.toggle('ro',ro);
    document.body.classList.toggle('nocreate',!anyEdit());
    {const hm=document.getElementById('hMore');
     if(hm){
       hm.querySelectorAll('#hSecProj .btn,#hSecVer .btn,#hSecSec .btn,#hSecDanger .btn').forEach(b=>{
         b.disabled=ro;
         if(ro){if(b.dataset.t0===undefined)b.dataset.t0=b.title||'';b.title='Hanya editor proyek yang bisa memakai ini'}
         else if(b.dataset.t0!==undefined){b.title=b.dataset.t0;delete b.dataset.t0}
       });
       const db=document.getElementById('delProj');
       if(db&&!db.classList.contains('danger')){
         if(!R.legacy&&!R.admin){
           if(!ro&&R.del[S.cur]==='pending'){db.disabled=true;db.textContent='Penghapusan menunggu admin'}
           else if(!ro)db.textContent='Ajukan penghapusan';
         }else if(db.textContent!=='Hapus proyek')db.textContent='Hapus proyek';
       }
       let n=document.getElementById('roMenuNote');
       if(ro&&R.loaded&&!R.legacy&&S.view!=='params'){
         if(!n){n=document.createElement('div');n.id='roMenuNote';n.className='ro-note';hm.prepend(n);n.addEventListener('click',e=>{if(e.target.closest('button'))openReq()})}
         const st=stOf(S.cur);
         n.hidden=false;
         n.innerHTML='<span>'+ICO_EYE+' Mode lihat saja. Menu ini hanya aktif untuk editor proyek.</span>'+(st==='pending'?'<span>Permintaan Anda menunggu persetujuan admin.</span>':'<button type="button">'+(st==='rejected'||st==='revoked'?'Ajukan akses edit lagi':'Minta akses edit')+'</button>');
       }else if(n)n.hidden=true;
     }}
    const v=document.getElementById('view');
    if(v){
      if(ro){
        v.querySelectorAll('input,select,textarea').forEach(el=>{if(!KEEP.has(el.id)&&!el.disabled){el.disabled=true;el.dataset.roDis='1'}});
        v.querySelectorAll('[draggable="true"]').forEach(el=>{el.draggable=false;el.dataset.roDrag='1'});
      }else{
        v.querySelectorAll('[data-ro-dis="1"]').forEach(el=>{el.disabled=false;delete el.dataset.roDis});
        v.querySelectorAll('[data-ro-drag="1"]').forEach(el=>{el.draggable=true;delete el.dataset.roDrag});
      }
      if(S.view==='home'){
        v.querySelectorAll('[data-crp]').forEach(tr=>{const ok=canEdit(tr.dataset.crp);tr.querySelectorAll('.cr-in').forEach(i=>{i.disabled=!ok})});
        v.querySelectorAll('[data-bnaddchild]').forEach(b=>{b.hidden=!canEdit(b.dataset.bnaddchild)||!anyEdit()});
      }
    }
    const prjBox=document.getElementById('projects');
    if(prjBox)prjBox.querySelectorAll('[data-add-child]').forEach(b=>{b.hidden=!canEdit(b.dataset.addChild)||!anyEdit()});
    chip();
    if(S.view==='admin')decorEd();
  }
  function chip(){
    const lk=document.getElementById('lkChip');if(!lk)return;
    let c=document.getElementById('roChip');
    if(!c){
      c=document.createElement('span');c.id='roChip';c.className='rochip';c.hidden=true;lk.after(c);
      c.addEventListener('click',e=>{const bt=e.target.closest('button');if(!bt)return;if(bt.dataset.act==='release')releaseAccess();else openReq()});
    }
    const id=ctxId();
    if(R.legacy||id===null){c.hidden=true;return}
    let cls='',txt='',ico='',btn='',tip='',rel='';
    if(id==='*'){
      if(!R.loaded||isAdm()){c.hidden=true;return}
      ico=ICO_EYE;txt='Hanya lihat · kalender hanya bisa diubah admin';
    }else if(!R.loaded){
      if(!R.err){c.hidden=true;return}
      ico=ICO_WARN;txt='Izin belum termuat';cls='warn';tip=R.err;
    }else{
      const s=stOf(id);
      if(s==='admin'){ico=ICO_KEY;txt='Admin';cls='ok'}
      else if(canEdit(id)){ico=ICO_EDIT;txt='Editor';cls='ok'}
      else if(s==='pending'){ico=ICO_HIST;txt='Menunggu persetujuan admin';cls='wait'}
      else if(s==='rejected'){txt='Permintaan ditolak';btn='Ajukan lagi'}
      else if(s==='revoked'){txt='Akses edit dicabut';btn='Ajukan lagi'}
      else{const vi=VIS[id]||{},pr=proj();if(vi.vis==='public'){ico=ICO_GLOBE;txt=pr&&pr.smp?'Contoh publik · hanya lihat':'Publik · hanya lihat'}else if(vi.grant){ico=ICO_KEY;txt='Akses lihat · hanya baca'}else if(vi.vis==='listed'){ico=ICO_EYE;txt='Akses disetujui · hanya lihat'}else{ico=ICO_EYE;txt='Hanya lihat'}btn='Minta akses edit';if(vi.grant)rel='<button type="button" data-act="release">Lepas akses</button>'}
    }
    c.hidden=false;c.className='rochip'+(cls?' '+cls:'');c.title=tip;
    c.innerHTML='<span>'+(ico?ico+' ':'')+esc(txt)+'</span>'+(btn?'<button type="button">'+esc(btn)+'</button>':'')+rel;
  }

  /* ---------- minta akses edit ---------- */
  function openReq(){
    const p=proj();if(!p)return;
    if(!R.loaded){toast('Belum terhubung ke server. Coba lagi sebentar.');return}
    document.getElementById('edReqInfo').textContent='Proyek: '+p.name+'. Admin akan menerima permintaan ini dan menyetujuinya dari menu Admin.';
    document.getElementById('edReqName').value=myName();
    document.getElementById('edReqErr').textContent='';
    document.getElementById('ovEdReq').classList.add('on');
    setTimeout(()=>document.getElementById('edReqName').focus(),30);
  }
  async function submitReq(){
    const p=proj(),inp=document.getElementById('edReqName'),err=document.getElementById('edReqErr'),btn=document.getElementById('edReqGo');
    const nm=inp.value.trim();
    if(nm.length<2){err.textContent='Isi nama Anda (minimal 2 huruf) agar admin mengenali Anda.';return}
    btn.disabled=true;err.textContent='';
    try{
      const r=await rpc('editor_request',{p_project:p.id,p_name:nm});
      if(!r||r.ok!==true){
        err.textContent=r&&r.err==='notfound'?'Proyek ini belum tersimpan di server. Tunggu badge hijau "tersimpan", lalu coba lagi.'
          :r&&r.err==='name'?'Nama harus 2 sampai 40 huruf.'
          :r&&r.err==='auth'?'Perangkat belum punya identitas. Muat ulang halaman lalu coba lagi.':'Permintaan gagal dikirim.';
        return;
      }
      if(nm)setName(nm);
      if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');
      closeAll();
      toast(r.status==='approved'?'Anda sudah menjadi editor proyek ini':'Permintaan terkirim. Tunggu persetujuan admin.');
      await load();
      if(r.status==='approved'&&typeof cloudLoad==='function'&&SB_ON)await cloudLoad();
    }catch(e){err.textContent='Tidak dapat menghubungi server ('+((e&&e.message)||'error')+').'}
    finally{btn.disabled=false}
  }

  /* ---------- panel persetujuan di menu Admin ---------- */
  function badge0(){const b=document.getElementById('goAdmin');const s=b&&b.querySelector('.edbadge');if(s)s.remove()}
  async function pend(){
    const before=R.pending;
    /* Panggil RPC admin hanya dengan token ADMIN yang masih aktif. Kalau sesi admin sudah
       hilang (logout / login sedang berganti), jangan kirim apa pun -> tidak ada 403. */
    let tok=null;
    try{await AUTH.ensure()}catch(e){}
    const a0=AUTH.admin();tok=a0&&a0.access_token;
    if(!tok||!R.admin){R.pending=0;badge0();return}
    const still=()=>{const a=AUTH.admin();return !!(a&&a.access_token===tok)};
    const call=(fn,args)=>AUTH.rpcWith(tok,fn,args);
    try{const l=await call('admin_editor_list',{p_status:'pending'});R.pending=Array.isArray(l)?l.length:0}catch(e){R.pending=0}
    if(!still()){R.pending=0;badge0();return}
    try{const d=await call('admin_delete_list',{});R.pending+=Array.isArray(d)?d.length:0}catch(e){warn('admin_delete_list',e)}
    if(!still()){R.pending=0;badge0();return}
    try{const vr=await call('admin_view_req_list',{p_status:'pending'});R.pending+=Array.isArray(vr)?vr.length:0}catch(e){}
    if(!still()){R.pending=0;badge0();return}
    const b=document.getElementById('goAdmin');
    if(b){
      let s=b.querySelector('.edbadge');
      if(R.pending>0){if(!s){s=document.createElement('span');s.className='edbadge';b.appendChild(s)}s.textContent=R.pending;s.title=R.pending+' permintaan menunggu (akses lihat / edit / hapus proyek)'}
      else if(s)s.remove();
    }
    if(R.pending!==before&&S.view==='admin'){if(document.getElementById('rcEd'))adminList();if(document.getElementById('rcDel'))delList();if(document.getElementById('rcViewReq'))vrList();}
  }
  function decorEd(){
    const wrap=document.querySelector('.admin-wrap');
    if(!wrap||wrap.querySelector('#rcEd'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcEd';
    sec.innerHTML='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Persetujuan editor</h3>'
      +'<select id="edFilter" aria-label="Filter status"><option value="pending">Menunggu</option><option value="approved">Disetujui</option><option value="">Semua</option></select>'
      +'<button class="btn ghost" id="edReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Setujui atau cabut izin edit perangkat untuk setiap proyek.</p>'
      +'<div id="edBox"></div>';
    const k=wrap.querySelector('.admin-kpis');k?k.after(sec):wrap.appendChild(sec);
    const f=sec.querySelector('#edFilter');f.value=EDF;
    f.addEventListener('change',()=>{EDF=f.value;adminList()});
    sec.querySelector('#edReload').addEventListener('click',()=>{adminList();pend()});
    adminList();
    decorDel();
  }
  const pname=id=>{const p=S.projects.find(x=>x.id===id);return p?p.name:id+' (tidak ada di perangkat ini)'};
  const when=s=>{try{return new Date(s).toLocaleString('id-ID',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return s||''}};
  function acts(r){
    const a=(st,l,c)=>'<button class="btn'+(c?' '+c:'')+'" data-ed="'+st+'" data-ep="'+esc(r.project_id)+'" data-eu="'+esc(r.user_id)+'">'+l+'</button>';
    if(r.status==='pending')return a('approved','Setujui')+a('rejected','Tolak','ghost');
    if(r.status==='approved')return a('revoked','Cabut','ghost');
    return a('approved','Setujui','ghost');
  }
  function decorDel(){
    const wrap=document.querySelector('.admin-wrap');
    if(!wrap||wrap.querySelector('#rcDel'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcDel';
    sec.innerHTML='<div class="admin-ph"><h3>Permintaan hapus proyek</h3><button class="btn ghost" id="delReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Setujui atau tolak pengajuan hapus proyek dari editor.</p><div id="delBox"></div>';
    const ed=wrap.querySelector('#rcEd');ed?ed.after(sec):wrap.appendChild(sec);
    sec.querySelector('#delReload').addEventListener('click',()=>{delList();pend()});
    delList();
    decorVR();
  }
  let VRF='pending';
  function decorVR(){
    const wrap=document.querySelector('.admin-wrap');
    if(!wrap||wrap.querySelector('#rcViewReq'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcViewReq';
    sec.innerHTML='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Permintaan akses lihat</h3>'
      +'<select id="vrFilter" aria-label="Filter status akses lihat"><option value="pending">Menunggu</option><option value="approved">Disetujui</option><option value="">Semua</option></select>'
      +'<button class="btn ghost" id="vrReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Setujui atau tolak permintaan akses lihat dari Cari cepat untuk proyek berstatus Terdaftar (minta akses).</p>'
      +'<div id="vrBox"></div>';
    const anchor=wrap.querySelector('#rcDel')||wrap.querySelector('#rcEd');
    anchor?anchor.after(sec):wrap.appendChild(sec);
    const f=sec.querySelector('#vrFilter');f.value=VRF;
    f.addEventListener('change',()=>{VRF=f.value;vrList()});
    sec.querySelector('#vrReload').addEventListener('click',()=>{vrList();pend()});
    vrList();
  }
  function vrActs(r){
    const a=(st,l,c)=>'<button class="btn'+(c?' '+c:'')+'" data-vr="'+st+'" data-vp="'+esc(r.project_id)+'" data-vu="'+esc(r.user_id)+'">'+l+'</button>';
    if(r.status==='pending')return a('approved','Setujui')+a('rejected','Tolak','ghost');
    if(r.status==='approved')return a('revoked','Cabut','ghost');
    return a('approved','Setujui','ghost');
  }
  async function vrList(){
    const box=document.getElementById('vrBox');if(!box)return;
    box.innerHTML='<div class="admin-empty">Memuat…</div>';
    try{
      const L=await adminRpc('admin_view_req_list',{p_status:VRF||null});
      if(!Array.isArray(L)||!L.length){box.innerHTML='<div class="admin-empty">'+(VRF==='pending'?'Tidak ada permintaan akses lihat yang menunggu.':'Belum ada data.')+'</div>';return}
      box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Proyek &amp; peminta</th><th>Diminta</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'
        +L.map(r=>'<tr><td><b>'+esc(r.project_name||pname(r.project_id))+(r.project_key?' <span class="mut">['+esc(r.project_key)+']</span>':'')+'</b><div class="mut">'+esc(r.name||'Tanpa nama')+' · perangkat '+esc(String(r.user_id).slice(0,8))+'</div>'+(r.note&&String(r.note).trim()?'<div class="vr-note-disp">'+esc(String(r.note).trim())+'</div>':'')+'</td>'
          +'<td>'+esc(when(r.requested_at))+'</td>'
          +'<td><span class="admin-status '+(r.status==='approved'?'open':(r.status==='pending'?'':'locked'))+'">'+esc(ST[r.status]||r.status)+'</span></td>'
          +'<td><div class="admin-actions">'+vrActs(r)+'</div></td></tr>').join('')
        +'</tbody></table></div>';
    }catch(e){
      const msg=(e&&e.message)||'error';
      if(/404|not found|could not find/i.test(msg)){
        box.innerHTML='<div class="admin-empty">Fitur direktori belum aktif di server. Jalankan <b>supabase-visibility-directory.sql</b> di Supabase SQL Editor untuk mengaktifkan persetujuan akses lihat.</div>';
      }else{
        box.innerHTML='<div class="admin-empty">Gagal memuat: '+esc(msg)+'. Pastikan supabase-visibility-directory.sql sudah dijalankan.</div>';
      }
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-vr]');if(!b)return;
    const st=b.dataset.vr;
    if(st==='revoked'&&!(await rcConfirm('Cabut akses lihat?','Cabut izin lihat perangkat ini untuk proyek tersebut?','Cabut akses',true)))return;
    b.disabled=true;
    try{
      const r=await adminRpc('admin_view_req_decide',{p_project:b.dataset.vp,p_user:b.dataset.vu,p_status:st});
      if(!r||r.ok!==true)throw new Error('Server menolak perubahan.');
      toast(st==='approved'?'Akses lihat disetujui':st==='rejected'?'Permintaan ditolak':'Akses lihat dicabut');
      if(typeof window.rcInvalidateDir==='function')window.rcInvalidateDir();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
    }catch(err){toast(err.message||'Gagal memproses.')}
    vrList();pend();
  });
  async function delList(){
    const box=document.getElementById('delBox');if(!box)return;
    box.innerHTML='<div class="admin-empty">Memuat…</div>';
    try{
      const L=await adminRpc('admin_delete_list',{});
      if(!Array.isArray(L)||!L.length){box.innerHTML='<div class="admin-empty">Tidak ada permintaan hapus yang menunggu.</div>';return}
      box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Proyek &amp; peminta</th><th>Diminta</th><th style="text-align:right">Aksi</th></tr></thead><tbody>'
        +L.map(r=>'<tr><td><b>'+esc(r.project_name||pname(r.project_id))+'</b><div class="mut">'+esc(r.name||'Tanpa nama')+' · perangkat '+esc(String(r.user_id).slice(0,8))+'</div></td>'
          +'<td>'+esc(when(r.requested_at))+'</td>'
          +'<td><div class="admin-actions"><button class="btn danger-solid" data-dl="approved" data-dp="'+esc(r.project_id)+'" data-du="'+esc(r.user_id)+'">Hapus proyek</button><button class="btn ghost" data-dl="rejected" data-dp="'+esc(r.project_id)+'" data-du="'+esc(r.user_id)+'">Tolak</button></div></td></tr>').join('')
        +'</tbody></table></div>';
    }catch(e){
      box.innerHTML='<div class="admin-empty">Gagal memuat: '+esc(e.message||'error')+'. Pastikan rencala-delete-approval.sql sudah dijalankan.</div>';
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-dl]');if(!b)return;
    const st=b.dataset.dl,id=b.dataset.dp;
    if(st==='approved'&&!(await rcConfirm('Hapus proyek permanen?','Hapus proyek ini PERMANEN dari server? Tindakan ini tidak bisa dibatalkan.','Hapus permanen',true)))return;
    b.disabled=true;
    try{
      const r=await adminRpc('admin_delete_decide',{p_project:id,p_user:b.dataset.du,p_status:st});
      if(!r||r.ok!==true)throw new Error('Server menolak perubahan.');
      if(st==='approved'){
        const delT=S.projects.find(x=>x.id===id),oldP=delT&&isChild(delT)?delT.parentId:'';
        S.projects.forEach(c=>{if(c.kind==='child'&&c.parentId===id){c.kind='standalone';c.parentId='';delete c.weight}});
        S.tasks=S.tasks.filter(t=>t.pid!==id);S.projects=S.projects.filter(x=>x.id!==id);
        if(oldP&&typeof normalizeParentKind==='function')normalizeParentKind(oldP);
        delete SYNCED[id];delete LK[id];try{delPW(id)}catch(x){}
        if(S.cur===id){S.cur=(S.projects[0]||{}).id;if(S.view!=='admin')S.view='home'}
        try{save()}catch(x){warn('save setelah hapus',x)}
        toast('Proyek dihapus');render();
        if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
      }else toast('Permintaan hapus ditolak');
    }catch(err){toast(err.message||'Gagal memproses.')}
    delList();pend();
  });
  async function adminList(){
    const box=document.getElementById('edBox');if(!box)return;
    box.innerHTML='<div class="admin-empty">Memuat…</div>';
    try{
      const L=await adminRpc('admin_editor_list',{p_status:EDF||null});
      if(!Array.isArray(L)||!L.length){box.innerHTML='<div class="admin-empty">'+(EDF==='pending'?'Tidak ada permintaan yang menunggu.':'Belum ada data.')+'</div>';return}
      box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Proyek &amp; peminta</th><th>Diminta</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'
        +L.map(r=>'<tr><td><b>'+esc(pname(r.project_id))+'</b><div class="mut">'+esc(r.name||'Tanpa nama')+' · perangkat '+esc(String(r.user_id).slice(0,8))+'</div></td>'
          +'<td>'+esc(when(r.requested_at))+'</td>'
          +'<td><span class="admin-status '+(r.status==='approved'?'open':(r.status==='pending'?'':'locked'))+'">'+esc(ST[r.status]||r.status)+'</span></td>'
          +'<td><div class="admin-actions">'+acts(r)+'</div></td></tr>').join('')
        +'</tbody></table></div>';
    }catch(e){
      box.innerHTML='<div class="admin-empty">Gagal memuat: '+esc(e.message||'error')+'. Pastikan supabase-editor-approval.sql sudah dijalankan.</div>';
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-ed]');if(!b)return;
    const st=b.dataset.ed;
    if(st==='revoked'&&!(await rcConfirm('Cabut akses edit?','Cabut akses edit perangkat ini untuk proyek tersebut?','Cabut akses',true)))return;
    b.disabled=true;
    try{
      const r=await adminRpc('admin_editor_decide',{p_project:b.dataset.ep,p_user:b.dataset.eu,p_status:st});
      if(!r||r.ok!==true)throw new Error('Server menolak perubahan.');
      toast(st==='approved'?'Akses edit disetujui':st==='rejected'?'Permintaan ditolak':'Akses edit dicabut');
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
      await load();
    }catch(err){toast(err.message||'Gagal memproses.')}
    adminList();pend();
  });

  /* ---------- pengaman interaksi untuk Viewer (lapis kedua; lapis utama ada di server) ---------- */
  const inView=t=>{const v=document.getElementById('view');return !!(v&&t&&t.nodeType===1&&v.contains(t))};
  const stop=(e,say)=>{e.stopImmediatePropagation();e.preventDefault();if(say!==false)deny()};
  document.addEventListener('pointerdown',e=>{
    if(!isRO()||!inView(e.target))return;
    if(e.target.closest('.bar,.ms,.sum,.gr'))e.stopImmediatePropagation();   // tanpa preventDefault: klik tetap membuka detail
  },true);
  document.addEventListener('dragstart',e=>{if(isRO()&&inView(e.target))stop(e,false)},true);
  ['dragover','drop'].forEach(n=>document.addEventListener(n,e=>{if(isRO()&&inView(e.target))e.stopImmediatePropagation()},true));
  document.addEventListener('click',e=>{
    const t=e.target;if(!t||!t.closest||!inView(t))return;
    if(isRO()){
      if(t.closest('#qaPlus,#shiftBtn,#blBtn,#rkAdd,#bulkToggle,#archProj,#archRestoreBtn'))return stop(e);
      if(S.view==='params'&&t.closest('#pReset,[data-hdel],#hAdd'))return stop(e);
    }
    const pin=t.closest('[data-bnpin]');
    if(pin&&!canEdit(pin.dataset.bnpin))return stop(e);
    const bnc=t.closest('[data-bnaddchild]');
    if(bnc&&(!canEdit(bnc.dataset.bnaddchild)||!anyEdit()))return stop(e);
  },true);
  document.addEventListener('click',e=>{
    const sdc=e.target&&e.target.closest&&e.target.closest('[data-add-child]');
    if(sdc&&(!canEdit(sdc.dataset.addChild)||!anyEdit()))return stop(e);
  },true);
  document.addEventListener('keydown',e=>{
    if(!isRO())return;
    const t=e.target;
    if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)&&!/INPUT|TEXTAREA|SELECT/.test((t&&t.tagName)||'')){e.stopImmediatePropagation();e.preventDefault();return}
    if(inView(t)&&t.closest&&t.closest('.gr')&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.stopImmediatePropagation();e.preventDefault()}
  },true);

  /* wajib isi nama dulu sebelum membuat proyek baru, sekaligus beri pesan jelas jika batas non-admin tercapai */
  let nameBypass=false;
  document.addEventListener('click',e=>{
    if(nameBypass)return;
    const t=e.target&&e.target.closest&&e.target.closest('#addProj,#addProjHome,#rcEmptyNew,#bnEmptyNew,#addChildBtn,#pdAddChild,#ovAddChild,[data-add-child],[data-bnaddchild]');
    if(!t)return;
    if(!anyEdit()){
      e.stopImmediatePropagation();e.preventDefault();
      toast(R.loaded?'Batas pembuatan proyek non-admin (maks. 3 proyek) tercapai. Masuk sebagai Admin di Pengaturan → Admin untuk membuat proyek lagi.':'Sedang menghubungkan ke server. Coba lagi sebentar.');
      return;
    }
    if(myName())return;
    e.stopImmediatePropagation();e.preventDefault();
    toast('Isi nama Anda dulu sebelum membuat proyek');
    if(typeof window.rcAskName==='function')window.rcAskName(()=>{nameBypass=true;try{t.click()}finally{nameBypass=false}});
  },true);

  /* editor mengajukan penghapusan proyek; admin yang menyetujui */
  async function requestDelete(p){
    try{
      const r=await rpc('delete_request',{p_project:p.id,p_reason:'',p_name:myName()});
      if(r&&r.ok){R.del[p.id]='pending';toast('Permintaan hapus terkirim. Menunggu persetujuan admin.');paint()}
      else toast(r&&r.err==='notfound'?'Proyek belum tersimpan di server. Tunggu badge "tersimpan".':r&&r.err==='forbidden'?'Hanya editor proyek ini yang bisa mengajukan penghapusan.':'Permintaan gagal dikirim.');
    }catch(e){toast('Tidak dapat menghubungi server ('+((e&&e.message)||'error')+').')}
  }

  /* popup: detail aktivitas/risiko boleh dibuka tapi dikunci; popup pengubah data ditutup */
  function guardOverlay(o){
    const id=o.id;
    if(id==='ovPrint'||id==='ovExport')return;
    if(id==='ovProj'){if(!anyEdit()){closeAll();toast(R.loaded?'Batas pembuatan proyek tercapai. Hubungi admin untuk menambah.':'Belum terhubung ke server. Coba lagi sebentar.')}return}
    const ro=!canEdit(S.cur);
    o.classList.toggle('ro-ov',ro);
    if(!ro){
      if(RO_VIEW.includes(id))o.querySelectorAll('[data-ro-ov-dis="1"]').forEach(el=>{el.disabled=false;delete el.dataset.roOvDis});
      return;
    }
    if(RO_BLOCK.includes(id)){closeAll();deny();return}
    if(RO_VIEW.includes(id)){
      const lock=()=>o.querySelectorAll('input,select,textarea').forEach(el=>{if(!el.disabled){el.disabled=true;el.dataset.roOvDis='1'}});
      lock();setTimeout(lock,60);
    }
  }
  const mo=new MutationObserver(ms=>ms.forEach(m=>{if(m.target.classList&&m.target.classList.contains('on'))guardOverlay(m.target)}));
  document.querySelectorAll('.ov').forEach(o=>mo.observe(o,{attributes:true,attributeFilter:['class']}));

  /* formulir permintaan */
  document.getElementById('edReqGo').addEventListener('click',submitReq);
  document.getElementById('edReqName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitReq()}});

  /* render ulang: terapkan peran setelah tiap render */
  {const o=render;render=function(){const r=o.apply(this,arguments);try{paint()}catch(e){console.error(e)}return r}}

  /* proyek baru yang berhasil disimpan: pembuatnya otomatis editor (dicatat server), langsung dianggap editor di sini */
  if(typeof cloudPush==='function'){
    const o=cloudPush;
    cloudPush=async function(){
      const before=new Set(Object.keys(SYNCED));
      const r=await o.apply(this,arguments);
      const made=Object.keys(SYNCED).filter(k=>k!=='__s'&&!before.has(k));
      if(made.length){if(!R.admin&&R.canCreate)made.forEach(k=>{R.map[k]={status:'approved',name:'(pembuat project)'}});load()}
      return r;
    };
  }

  window.ROLE={load,reset,canEdit,anyEdit,isAdm,isEditor,requestDelete,paint,state:R};
  const syncChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('rencala-sync-bus'):null;
  window.rcBroadcast=kind=>{try{if(syncChannel)syncChannel.postMessage({kind:kind||'role',at:Date.now()})}catch(e){}};
  if(syncChannel)syncChannel.onmessage=ev=>{
    const k=ev&&ev.data&&ev.data.kind;
    if(k==='name'){if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();return}
    if(typeof SB_ON!=='undefined'&&SB_ON){load()}
  };
  window.addEventListener('storage',e=>{if(e.key===NAME&&typeof window.rcRefreshMe==='function')window.rcRefreshMe()});
  AUTH.onChange(()=>{if(R.loaded||R.err)load()});
  const hasPending=()=>Object.values(R.map||{}).some(x=>x&&x.status==='pending')||Object.values(R.del||{}).some(v=>v==='pending');
  const schedulePoll=()=>setTimeout(()=>{if(!document.hidden&&typeof SB_ON!=='undefined'&&SB_ON)load();schedulePoll()},hasPending()?5000:12000);
  schedulePoll();
  window.addEventListener('focus',()=>{if(typeof SB_ON!=='undefined'&&SB_ON)load()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&typeof SB_ON!=='undefined'&&SB_ON)load()});
  if(location.hash==='#admin')setTimeout(()=>{const b=document.getElementById('goAdmin');if(b)b.click()},700);
  paint();
  load();
})();

/* ======================================================================
   [11] Admin Center: aksi proyek (buka, ubah info, duplikat, hapus)
   ====================================================================== */
(function(){
  const logEv2=(action,pid,name)=>{
    const a={p_action:action,p_project_id:pid||'',p_project_name:name||'',p_device:devInfo()};
    return adminRpc('rc_log',a).catch(()=>adminRpc('admin_log_event',a)).catch(e=>console.warn('log admin gagal ('+action+')',e));
  };
  const reloadLog=()=>{if(S.view==='admin'){const b=document.getElementById('rcLogReload');if(b)b.click()}};

  /* --- tombol di tabel Kelola proyek --- */
  document.addEventListener('click',async e=>{
    const tg=e.target.closest&&e.target.closest('[data-adm-tog]');
    if(tg){
      const id=tg.dataset.admTog;
      ADM_COLLAPSED[id]=!ADM_COLLAPSED[id];
      const tb=document.getElementById('admRows');if(tb)tb.innerHTML=admRows();
      return;
    }
    const cp=e.target.closest&&e.target.closest('[data-adm-copycode]');
    if(cp){const id=cp.dataset.admCopycode;copyAdminCode(getAdminCode(id));return}
    const rf=e.target.closest&&e.target.closest('[data-adm-refreshcode]');
    if(rf){
      const id=rf.dataset.admRefreshcode;rf.disabled=true;
      try{await adminNewCode(id)}catch(err){toast((err&&err.message)||'Gagal membuat kode akses.')}finally{rf.disabled=false}
      return;
    }
    const cl=e.target.closest&&e.target.closest('[data-adm-clearcode]');
    if(cl){
      const id=cl.dataset.admClearcode;cl.disabled=true;
      try{await adminClearCode(id)}catch(err){toast((err&&err.message)||'Gagal menghapus kode akses.')}finally{cl.disabled=false}
      return;
    }
    const sh=e.target.closest&&e.target.closest('[data-adm-share]');
    if(sh){if(typeof window.openAdmShare==='function')window.openAdmShare(sh.dataset.admShare);return}
    const admTab=e.target.closest&&e.target.closest('[data-adm-tab]');
    if(admTab){ADM_TAB=admTab.dataset.admTab==='arch'?'arch':'active';render();return}
    const b=e.target.closest&&e.target.closest('[data-pa]');if(!b||b.disabled)return;
    const id=b.dataset.pid,a=b.dataset.pa;
    if(!S.projects.some(p=>p.id===id))return;
    if(a==='open'){S.cur=id;RESET=1;S.view='dash';render();return}
    if(a==='info'){S.cur=id;document.getElementById('infoProj').click();return}
    if(a==='dup'){S.cur=id;document.getElementById('dupProj').click();return}
    if(a==='share'){if(typeof window.openAdmShare==='function')window.openAdmShare(id);return}
    if(a==='vis')adminVis(id);if(a==='smp')adminSmp(id);if(a==='pfx')prefixOpen(id);if(a==='del')delOpen(id);
    if((a==='archive'||a==='restore')&&typeof toggleArchiveProject==='function')toggleArchiveProject(id,a==='restore');
  });
  document.addEventListener('input',e=>{
    if(e.target&&e.target.id==='admQ'){ADMQ=e.target.value;const t=document.getElementById('admRows');if(t)t.innerHTML=admRows()}
  });

  /* --- ubah info di Admin Center: catat ke log admin --- */
  {
    const sp=document.getElementById('savePi'),os=sp.onclick;
    sp.onclick=function(){
      const p=proj();if(!p)return;
      const id=p.id;
      os.apply(this,arguments);
      if(document.getElementById('ovProjInfo').classList.contains('on'))return;
      if(S.view==='admin'&&ADMIN_SESSION){logEv2('edit',id,p.name).then(reloadLog)}
    };
  }

  /* --- ubah Key proyek di Admin Center --- */
  let prefixEditId=null;
  function prefixOpen(id){
    const p=S.projects.find(x=>x.id===id);if(!p)return;
    prefixEditId=id;
    const info=document.getElementById('prjPrefixInfo');
    if(info)info.textContent=`Proyek "${p.name||'Tanpa nama'}" · Key saat ini: ${p.key||'-'}`;
    const inp=document.getElementById('prjPrefixInput');
    if(inp)inp.value=p.key||'';
    const err=document.getElementById('prjPrefixErr');
    if(err)err.textContent='';
    const ov=document.getElementById('ovPrjPrefix');
    if(ov)ov.classList.add('on');
    setTimeout(()=>{if(inp){inp.focus();inp.select()}},30);
  }
  function prefixSave(){
    const p=S.projects.find(x=>x.id===prefixEditId);if(!p)return;
    const inp=document.getElementById('prjPrefixInput'),err=document.getElementById('prjPrefixErr');
    const nk=(inp?inp.value:'').trim().toUpperCase();
    if(!/^[A-Z0-9]{2,6}$/.test(nk)){
      if(err)err.textContent='Key proyek harus 2 sampai 6 huruf atau angka.';
      if(inp)inp.focus();
      return;
    }
    const changed=nk!==(p.key||'');
    p.key=nk;
    closeAll();
    if(changed){
      render();
      if(S.view==='admin'&&ADMIN_SESSION){logEv2('edit',p.id,p.name).then(reloadLog)}
      toast('Key proyek diperbarui');
    }
  }
  const prjPrefixSave=document.getElementById('prjPrefixSave');
  if(prjPrefixSave)prjPrefixSave.addEventListener('click',prefixSave);
  const prjPrefixInput=document.getElementById('prjPrefixInput');
  if(prjPrefixInput)prjPrefixInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();prefixSave()}});

  /* --- hapus proyek (konfirmasi dengan mengetik nama + opsi Parent/Child) --- */
  let delId=null;
  function syncAdmDelModal(){
    const p=S.projects.find(x=>x.id===delId);
    const kids=p&&isParent(p)?childrenOf(p.id):[];
    const cascade=!!(kids.length&&document.querySelector('#admDelChoices input[name="admDelMode"][value="cascade"]:checked'));
    document.querySelectorAll('#admDelChoices .del-choice').forEach(lbl=>{
      const inp=lbl.querySelector('input');
      lbl.classList.toggle('is-selected',!!(inp&&inp.checked));
    });
    const warnEl=document.getElementById('admDelWarn'),btn=document.getElementById('admDelGo');
    if(warnEl){
      warnEl.hidden=!cascade;
      if(cascade)warnEl.textContent=`Perhatian: Parent "${p?p.name:''}" beserta ${kids.length} Child Project di atas akan dihapus permanen dari server dan tidak dapat dipulihkan.`;
    }
    if(btn){
      btn.textContent=kids.length?(cascade?`Hapus Parent & ${kids.length} Child`:'Hapus Parent & Lepas Child'):'Hapus permanen';
      btn.classList.toggle('danger-solid',!kids.length||cascade);
    }
  }
  function delOpen(id){
    const p=S.projects.find(x=>x.id===id);if(!p)return;
    delId=id;
    const l=!!(LK[id]&&LK[id].locked),kids=isParent(p)?childrenOf(p.id):[],par=parentOf(p);
    document.getElementById('admDelT').textContent=kids.length?'Hapus Parent Project':'Hapus proyek';
    document.getElementById('admDelInfo').textContent=kids.length
      ?`Parent Project "${p.name||'Tanpa nama'}" membawahi ${kids.length} Child Project. Pilih cara penanganan Child Project sebelum menghapus dari server.`
      :(par?`Child Project "${p.name||'Tanpa nama'}" (di bawah Parent "${par.name}") `:`Proyek "${p.name||'Tanpa nama'}" `)
        +'beserta semua aktivitas, risiko, dan versinya akan dihapus permanen dari server.'+(l?' Proyek ini terkunci password; Admin tetap bisa menghapusnya.':'');
    const wrap=document.getElementById('admDelKidsWrap'),choices=document.getElementById('admDelChoices');
    if(wrap)wrap.hidden=!kids.length;
    if(choices)choices.hidden=!kids.length;
    if(kids.length){
      const cnt=document.getElementById('admDelKidsCount');if(cnt)cnt.textContent=`${kids.length} proyek`;
      renderDelKidList(document.getElementById('admDelKidsList'),kids);
      const def=document.querySelector('#admDelChoices input[name="admDelMode"][value="detach"]');
      if(def)def.checked=true;
    }
    syncAdmDelModal();
    const tgt=document.getElementById('admDelTarget');if(tgt)tgt.textContent=p.name||'Tanpa nama';
    document.getElementById('admDelName').value='';
    document.getElementById('admDelErr').textContent='';
    document.getElementById('ovAdmDel').classList.add('on');
    setTimeout(()=>document.getElementById('admDelName').focus(),30);
  }
  async function delGo(){
    const id=delId,p=S.projects.find(x=>x.id===id),err=document.getElementById('admDelErr'),btn=document.getElementById('admDelGo');
    if(!p)return;
    if(document.getElementById('admDelName').value.trim().toLowerCase()!==String(p.name||'').trim().toLowerCase()){err.textContent='Nama yang diketik belum sama dengan nama proyek.';return}
    const kids=isParent(p)?childrenOf(p.id):[];
    const cascade=!!(kids.length&&document.querySelector('#admDelChoices input[name="admDelMode"][value="cascade"]:checked'));
    btn.disabled=true;err.textContent='';
    try{
      if(cascade){
        for(const c of kids){
          if(LK[c.id]||SYNCED[c.id]!==undefined){
            const cr=await adminRpc('admin_delete_project',{p_project:c.id});
            if(!cr||cr.ok!==true)throw new Error(`Server menolak penghapusan Child "${c.name||c.id}".`);
            await logEv2('delete',c.id,c.name);
            adminRpc('rc_after_project_delete',{p_project:c.id}).catch(()=>{});
          }
          S.tasks=S.tasks.filter(t=>t.pid!==c.id);
          S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===c.id));
          S.projects=S.projects.filter(x=>x.id!==c.id);
          delete SYNCED[c.id];delete LK[c.id];delPW(c.id);
          setAdminCode(c.id,'');
        }
      }
      if(LK[id]||SYNCED[id]!==undefined){
        const r=await adminRpc('admin_delete_project',{p_project:id});
        if(!r||r.ok!==true)throw new Error('Server menolak penghapusan.');
        await logEv2('delete',id,p.name);
        adminRpc('rc_after_project_delete',{p_project:id}).catch(()=>{});
        rpc('proj_cleanup').catch(()=>{});
      }else if(cascade){
        rpc('proj_cleanup').catch(()=>{});
      }
      const oldP=isChild(p)?p.parentId:'';
      if(!cascade&&kids.length){
        kids.forEach(c=>{c.kind='standalone';c.parentId='';delete c.weight});
      }
      S.tasks=S.tasks.filter(t=>t.pid!==id);
      S.snaps=(S.snaps||[]).filter(x=>!(x.p&&x.p.id===id));
      S.projects=S.projects.filter(x=>x.id!==id);
      if(oldP&&typeof normalizeParentKind==='function')normalizeParentKind(oldP);
      delete SYNCED[id];delete LK[id];delPW(id);setAdminCode(id,'');
      if(S.cur===id||(cascade&&kids.some(c=>c.id===S.cur)))S.cur=(S.projects[0]||{}).id;
      closeAll();render();
      if(!cascade&&kids.length&&typeof cloudPush==='function'&&SB_ON&&cloudReady)cloudPush();
      toast(cascade?'Parent Project & seluruh Child Project dihapus':(kids.length?'Parent Project dihapus & Child menjadi Proyek Tunggal':'Proyek dihapus'));
      setTimeout(reloadLog,400);
    }catch(e){err.textContent=e.message||'Gagal menghapus proyek.'}
    finally{btn.disabled=false}
  }
  const admDelChoices=document.getElementById('admDelChoices');
  if(admDelChoices)admDelChoices.addEventListener('change',syncAdmDelModal);
  document.getElementById('admDelGo').addEventListener('click',delGo);
  document.getElementById('admDelName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();delGo()}});
})();

(function(){
  let menu=null,trig=null;
  function close(){if(menu){menu.remove();menu=null}if(trig){trig.setAttribute('aria-expanded','false');trig=null}}
  const admIcon=(d,extra='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra}</svg>`;
  const ICONS={
    unlock:admIcon('<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>'),
    tag:admIcon('<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>'),
    lock:admIcon('<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
    globe:admIcon('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'),
    star:admIcon('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'),
    refresh:admIcon('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'),
    link:admIcon('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    archive:admIcon('<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>'),
    trash:admIcon('<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>')
  };
  function items(p){
    const v=VIS[p.id]||{},l=!!(LK[p.id]&&LK[p.id].locked),vk=visKey(p.id),pub=vk==='public',arch=!!p.archived;
    return [
      l?{u:1,i:ICONS.unlock,t:'Buka kunci',d:'Hapus password proyek di server agar isinya bisa dibuka'}:null,
      {a:'share',i:ICONS.link,t:'Kelola link share',d:'Buat banyak link, atur masa berlaku & statistik buka'},
      {a:'pfx',i:ICONS.tag,t:'Ubah Key proyek',d:l?'Buka kunci dulu untuk mengubah Key':'Prefix ID aktivitas (mis. ODL-1) & inisial ikon',dis:l},
      {a:'vis',i:pub?ICONS.globe:ICONS.lock,t:'Atur visibilitas',d:'Saat ini: '+visShort(p.id)},
      {a:'smp',i:ICONS.star,t:p.smp?'Bukan contoh':'Jadikan contoh',d:l?'Buka kunci dulu':pub?'Tampil di paling atas daftar untuk semua orang':'Jadikan publik dulu agar bisa menjadi contoh',dis:l||!pub},
      l?null:{r:1,i:ICONS.refresh,t:'Kunci ulang',d:'Buat password baru dan kunci proyek di server'},
      'hr',
      {a:arch?'restore':'archive',i:ICONS.archive,t:arch?'Pulihkan dari arsip':'Arsipkan proyek',d:l?'Buka kunci dulu untuk mengubah status arsip':arch?'Kembalikan ke daftar proyek aktif':'Pindahkan ke menu Arsip (khusus Admin)',dis:l},
      {a:'del',i:ICONS.trash,t:'Hapus permanen',d:'Menghapus proyek dari server',danger:1}
    ].filter(Boolean);
  }
  function openMenu(btn){
    const id=btn.dataset.admMore,p=(S.projects||[]).find(x=>x.id===id);if(!p)return;
    close();trig=btn;btn.setAttribute('aria-expanded','true');
    const m=document.createElement('div');m.className='adm-menu';m.setAttribute('role','menu');
    m.innerHTML=items(p).map(it=>it==='hr'?'<hr>':
      '<button type="button" role="menuitem"'+(it.danger?' class="danger"':'')+(it.a?' data-pa="'+it.a+'" data-pid="'+esc(id)+'"':' data-adm-go="'+esc(id)+'"')+(it.dis?' disabled':'')+'><span class="mi">'+it.i+'</span><span><b>'+it.t+'</b><small>'+it.d+'</small></span></button>').join('');
    m.style.visibility='hidden';document.body.appendChild(m);menu=m;
    const r=btn.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;
    let top=r.bottom+6;if(top+h>innerHeight-8)top=Math.max(8,r.top-h-6);
    m.style.top=top+'px';m.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';m.style.visibility='';
    const f=m.querySelector('button:not(:disabled)');if(f)f.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const t=e.target.closest&&e.target.closest('[data-adm-more]');
    if(t){const same=trig===t;close();if(!same)openMenu(t);return}
    const go=e.target.closest&&e.target.closest('[data-adm-go]');
    if(go){const gid=CSS.escape(go.dataset.admGo),h=document.querySelector('#view [data-admin-relock="'+gid+'"],#view [data-admin-unlock="'+gid+'"]');close();if(h)h.click();return}
    if(menu){if(e.target.closest('.adm-menu'))setTimeout(close,0);else close()}
  });
  document.addEventListener('keydown',e=>{
    if(menu){
      if(e.key==='Escape'){const b=trig;close();if(b)b.focus();return}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();const bs=[...menu.querySelectorAll('button:not(:disabled)')],i=bs.indexOf(document.activeElement);
        bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length].focus();
      }
    }
    const o=e.target.classList&&e.target.classList.contains('adm-open');
    if(o&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.click()}
  });
  window.addEventListener('resize',close);window.addEventListener('scroll',close,true);
  document.addEventListener('input',e=>{if(e.target&&e.target.id==='admQ')close()});
})();

/* ===== v-mobile: ringkasan jadwal bersih + tombol cepat 1-tap progres ===== */
(function(){
  const val=(r,c)=>{const el=r.querySelector('.'+c);if(!el)return '';const i=el.querySelector('input');const txt=(i?i.value:el.textContent||'').trim();return txt==='–'||txt==='-'?'':txt};
  const BL=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const sd=v=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);return m?(+m[1])+' '+BL[+m[2]-1]:(v||'–')};
  const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  function fill(){
    document.querySelectorAll('.tl-left .tg').forEach(b=>{if(b.dataset.x==='0'||b.dataset.x==='1')return;const x=b.textContent.trim()==='▾'?'1':'0';b.dataset.x=x;b.setAttribute('aria-expanded',x==='1'?'true':'false')});
    document.querySelectorAll('.tl-row:not(.addrow) > .tl-left').forEach(l=>{
      if(l.classList.contains('hd')||!l.querySelector('.c-st'))return;
      const st=val(l,'c-st'),en=val(l,'c-en'),pc=val(l,'c-pc'),pr=val(l,'c-pr');
      const rowEl=l.closest('.tl-row'),isPh=rowEl&&(rowEl.classList.contains('ph')||rowEl.classList.contains('pg')||rowEl.classList.contains('cg'));
      const id=l.dataset.id||'';
      const tk=id&&typeof S!=='undefined'&&S.tasks?S.tasks.find(x=>x.id===id):null;
      const isMs=tk&&tk.type==='milestone';
      let m=l.querySelector(':scope > .mm');if(!m){m=document.createElement('small');m.className='mm';l.appendChild(m)}
      const isParGrp=rowEl&&(rowEl.classList.contains('pg')||rowEl.classList.contains('cg'));
      const prTxt=pr?(isParGrp?esc(pr):'Pred '+esc(pr)):'';
      const h=(st||en?'<span class="mm-dt">'+sd(st)+' → '+sd(en)+'</span>':'')+(prTxt?'<span class="mm-pr">'+prTxt+'</span>':'');
      if(m.__h!==h){m.innerHTML=h;m.__h=h}
      let qp=l.querySelector(':scope > .tl-qp'),phPct=l.querySelector(':scope > .tl-ph-pct');
      if(!isPh&&!isMs&&pc&&id){
        if(phPct)phPct.remove();
        const num=Math.max(0,Math.min(100,parseInt(pc,10)||0));
        const cls=num>=100?'done':num>0?'prog':'';
        if(!qp){qp=document.createElement('button');qp.type='button';qp.className='tl-qp';l.appendChild(qp)}
        qp.dataset.qp=id;
        qp.className='tl-qp'+(cls?' '+cls:'');
        qp.setAttribute('aria-label','Ubah progres '+num+'%');
        const qh=num+'%<i><b style="width:'+num+'%"></b></i>';
        if(qp.__qh!==qh){qp.innerHTML=qh;qp.__qh=qh}
      }else if((isPh||(!id&&!isMs))&&pc){
        if(qp)qp.remove();
        if(!phPct){phPct=document.createElement('span');phPct.className='tl-ph-pct';l.appendChild(phPct)}
        if(phPct.textContent!==pc)phPct.textContent=pc;
      }else{
        if(qp)qp.remove();
        if(phPct)phPct.remove();
      }
    });
  }
  let q=0;const run=()=>{cancelAnimationFrame(q);q=requestAnimationFrame(fill)};
  if(typeof render==='function'){const oR=render;render=function(){const r=oR.apply(this,arguments);if(typeof S==='undefined'||S.view==='timeline')run();return r}}
  addEventListener('orientationchange',()=>setTimeout(()=>dispatchEvent(new Event('resize')),250));
  if(typeof S==='undefined'||S.view==='timeline')run();
})();

/* ===== autosave pengaman: simpan tiap 60 dtk bila ada perubahan, dan saat app ditinggalkan ===== */
(function(){
  let dirty=false;
  try{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='alurkerja.v2')dirty=true;return o.apply(this,arguments)}}catch(e){}
  const flush=keep=>{if(!dirty)return;try{if(typeof cloudPush==='function'&&typeof cloudReady!=='undefined'&&cloudReady){dirty=false;const r=cloudPush(keep);if(r&&r.catch)r.catch(()=>{dirty=true})}}catch(e){dirty=true}};
  setInterval(()=>flush(),60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush(true)});
  addEventListener('online',()=>{dirty=true;flush()});
})();

/* ===== indikator belum tersinkron + peringatan sebelum menutup ===== */
(function(){
  window.__rcDirty=false;let since=0,tm=0;
  try{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k){if(k==='alurkerja.v2'){if(!window.__rcDirty)since=Date.now();window.__rcDirty=true;clearTimeout(tm);tm=setTimeout(()=>{if(window.__rcDirty&&typeof SB_ON!=='undefined'&&SB_ON&&typeof cloudReady!=='undefined'&&cloudReady&&typeof badge==='function')badge('Menyimpan…','warn')},2500)}return o.apply(this,arguments)}}catch(e){}
  addEventListener('beforeunload',e=>{if(window.__rcDirty&&Date.now()-since>3000&&typeof SB_ON!=='undefined'&&SB_ON){e.preventDefault();e.returnValue=''}});
})();

/* ===== cadangan otomatis harian (IndexedDB, 7 hari terakhir) ===== */
(function(){
  const DB='rencala-bk';
  const open=()=>new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('snap',{keyPath:'d'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  const tx=(db,m)=>db.transaction('snap',m).objectStore('snap');
  const day=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  async function snap(){try{
    if(typeof S==='undefined'||!S||!S.projects||!S.projects.length)return;
    const db=await open(),json=JSON.stringify(S);
    await new Promise((res,rej)=>{const q=tx(db,'readwrite').put({d:day(),at:Date.now(),p:S.projects.filter(p=>!p.ph).length,t:(S.tasks||[]).length,json});q.onsuccess=res;q.onerror=()=>rej(q.error)});
    const all=await new Promise(res=>{const q=tx(db,'readonly').getAll();q.onsuccess=()=>res(q.result||[])});
    all.sort((a,b)=>a.d<b.d?1:-1).slice(7).forEach(x=>tx(db,'readwrite').delete(x.d));
  }catch(e){}}
  setTimeout(snap,8000);setInterval(snap,20*60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')snap()});
  async function show(){
    const db=await open(),all=await new Promise(res=>{const q=tx(db,'readonly').getAll();q.onsuccess=()=>res(q.result||[])});
    all.sort((a,b)=>a.d<b.d?1:-1);
    const o=document.createElement('div');o.id='abOv';
    o.innerHTML='<div class="ab-box"><h4>Cadangan otomatis</h4><p>Salinan harian disimpan di browser ini (7 hari terakhir). Unduh salah satunya, lalu pulihkan lewat menu <b>Pulihkan data</b> bila diperlukan.</p>'+
      (all.length?all.map(x=>'<div class="ab-row"><div>'+new Date(x.at).toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'<small>'+new Date(x.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})+' · '+x.p+' proyek · '+x.t+' aktivitas</small></div><button data-d="'+x.d+'">Unduh</button></div>').join(''):'<p>Belum ada cadangan. Cadangan pertama dibuat beberapa detik setelah aplikasi dibuka.</p>')+
      '<button class="ab-x">Tutup</button></div>';
    const closeAb=()=>{document.removeEventListener('keydown',onAbKey);o.remove()};
    const onAbKey=e=>{if(e.key==='Escape')closeAb()};
    document.addEventListener('keydown',onAbKey);
    document.body.appendChild(o);
    o.addEventListener('click',e=>{
      if(e.target===o||e.target.closest('.ab-x'))return closeAb();
      const b=e.target.closest('button[data-d]');if(!b)return;
      const x=all.find(y=>y.d===b.dataset.d);if(!x)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x.json],{type:'application/json'}));a.download='Cadangan Rencala '+x.d+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
    });
  }
  const bkp=document.getElementById('bkp');
  if(bkp&&!document.getElementById('abBtn')){const c=bkp.cloneNode(true);c.id='abBtn';c.title='Cadangan otomatis';c.setAttribute('aria-label','Cadangan otomatis');const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n,last;while(n=w.nextNode())if(n.nodeValue.trim())last=n;if(last)last.nodeValue='Cadangan otomatis';c.addEventListener('click',e=>{e.stopPropagation();show()});bkp.insertAdjacentElement('afterend',c)}
})();

/* ===== pita "Urungkan" (snackbar): muncul sesaat setelah menghapus aktivitas/proyek ===== */
(function(){
  let last=0,tm=0,el=null;
  const hide=()=>{if(el){el.classList.remove('on');const e=el;setTimeout(()=>e.remove(),250);el=null}clearTimeout(tm)};
  function show(msg){
    hide();el=document.createElement('div');el.id='undoBar';el.setAttribute('role','status');
    el.innerHTML='<span></span><button type="button">Urungkan</button>';el.firstChild.textContent=msg;
    el.querySelector('button').onclick=()=>{try{undo(false)}catch(e){}hide()};
    document.body.appendChild(el);requestAnimationFrame(()=>el&&el.classList.add('on'));tm=setTimeout(hide,6000);
  }
  try{last=H.length}catch(e){}
  function checkUndo(){try{
    const n=H.length;if(n<=last){last=n;return}
    last=n;if(typeof HX!=='undefined'&&HX)return;
    const prev=JSON.parse(H[n-1]),pt=prev[0]||[],pp=prev[1]||[];
    const dt=pt.length-S.tasks.length,dp=pp.length-S.projects.length;
    if(dp>0)show(dp>1?dp+' proyek dihapus':'Proyek dihapus');
    else if(dt>0)show(dt>1?dt+' aktivitas dihapus':'Aktivitas dihapus');
  }catch(e){}}
  if(typeof hist==='function'){const oHist=hist;hist=function(){const r=oHist.apply(this,arguments);checkUndo();return r}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
})();

/* ===== edit cepat 1-tap & tekan-tahan -> ubah % & status langsung di HP/Kanban ===== */
(function(){
  const root=document.getElementById('view');if(!root)return;
  const mobile=()=>innerWidth<=760||(innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight);
  let tm=0,sx=0,sy=0,fired=false;
  const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function open(id){
    const t0=S.tasks.find(x=>x.id===id);if(!t0)return;
    try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(t0.pid)){toast('Mode lihat saja. Minta akses edit ke admin atau buat proyek baru.');return}}catch(e){}
    const prev=document.getElementById('qeOv');if(prev)prev.remove();
    const o=document.createElement('div');o.id='qeOv';document.body.appendChild(o);
    const close=()=>o.remove();
    function draw(){
      const t=S.tasks.find(x=>x.id===id);if(!t)return close();
      const canProg=t.type!=='phase'&&t.type!=='milestone';
      const p=t.type==='phase'?0:(t.stat==='done'?100:(t.prog||0));
      const cur=t.stat||'open';
      const statKeys=typeof ST!=='undefined'?Object.keys(ST):['open','prog','pend','done'];
      o.innerHTML='<div class="qe-sheet" role="dialog" aria-modal="true"><div class="qe-grab"></div>'+
        '<div class="qe-head"><h4>'+esc(t.title)+'</h4>'+(canProg?'<b class="qe-val">'+p+'%</b>':'')+'</div>'+
        '<small>Perubahan langsung tersimpan otomatis</small>'+
        (canProg?'<input type="range" min="0" max="100" step="5" value="'+p+'" aria-label="Geser progres">'+
          '<div class="qe-step-row"><button type="button" data-step="-10">-10%</button><button type="button" data-step="-5">-5%</button><button type="button" data-step="5">+5%</button><button type="button" data-step="10">+10%</button></div>'+
          '<div class="qe-chips" style="margin-top:8px">'+[0,25,50,75,100].map(v=>'<button type="button" data-p="'+v+'" class="'+(v===p?'on':'')+'">'+v+'%</button>').join('')+'</div>':'')+
        (t.type!=='phase'?'<div class="qe-lab"><span>Status</span></div><div class="qe-chips">'+statKeys.map(k=>'<button type="button" data-s="'+esc(k)+'" class="'+(k===cur?'on':'')+'">'+esc(ST[k])+'</button>').join('')+'</div>':'')+
        (t.type==='phase'?'<p style="font-size:13px;color:#64748B;margin:14px 0 0">Progres fase dihitung otomatis dari seluruh aktivitas di dalamnya.</p>':'')+
        '<div class="qe-act"><button type="button" data-a="d">Edit lengkap</button><button type="button" class="pri" data-a="x">Selesai</button></div></div>';
    }
    draw();
    const setP=v=>{
      const nv=Math.max(0,Math.min(100,Math.round(v)));
      const tk=S.tasks.find(x=>x.id===id);if(!tk)return;
      tk.prog=nv;
      if(tk.stat==='pend'&&tk.sm){
        if(typeof rcSyncLegacyStat==='function')rcSyncLegacyStat(tk);
      }else{
        if(nv===100||nv===0)delete tk.sm;
        if(typeof applyAuto==='function')applyAuto(tk,true);
        else tk.status=nv>=100?'done':nv>0?'doing':'todo';
      }
      render();
      draw();
    };
    o.addEventListener('click',e=>{
      if(e.target===o)return close();
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.step!=null){
        const tk=S.tasks.find(x=>x.id===id);if(!tk)return;
        const curP=tk.stat==='done'?100:(tk.prog||0);
        return setP(curP+(+b.dataset.step));
      }
      if(b.dataset.p!=null)return setP(+b.dataset.p);
      if(b.dataset.s!=null){
        const tk=S.tasks.find(x=>x.id===id);if(!tk)return;
        if(typeof rcApplyStat==='function')rcApplyStat(tk,b.dataset.s);else{tk.stat=b.dataset.s;tk.sm=true;delete tk.sa}
        render();draw();return;
      }
      if(b.dataset.a==='x')return close();
      if(b.dataset.a==='d'){close();if(typeof openTask==='function')openTask(id);return}
    });
    o.addEventListener('change',e=>{if(e.target.type==='range')setP(+e.target.value)});
    o.addEventListener('input',e=>{if(e.target.type==='range'){const b=o.querySelector('.qe-val');if(b)b.textContent=e.target.value+'%'}});
  }
  window.rcOpenQuickProg=open;
  root.addEventListener('pointerdown',e=>{
    fired=false;clearTimeout(tm);
    if(e.pointerType==='mouse'||!mobile())return;
    const l=e.target.closest&&e.target.closest('.tl-left[data-id]');
    if(!l||e.target.closest('button,select,.tg,.tl-qp'))return;
    sx=e.clientX;sy=e.clientY;const id=l.dataset.id;
    tm=setTimeout(()=>{fired=true;if(navigator.vibrate)try{navigator.vibrate(12)}catch(_){}open(id)},460);
  });
  root.addEventListener('pointermove',e=>{if(tm&&Math.hypot(e.clientX-sx,e.clientY-sy)>8){clearTimeout(tm);tm=0}});
  ['pointerup','pointercancel'].forEach(t=>root.addEventListener(t,()=>{clearTimeout(tm);tm=0}));
  root.addEventListener('click',e=>{if(fired){e.stopPropagation();e.preventDefault();fired=false}},true);
  root.addEventListener('contextmenu',e=>{if(mobile()&&e.target.closest&&e.target.closest('.tl-left'))e.preventDefault()});
})();

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#cloudBadge');if(!b||b.classList.contains('warn')||b.classList.contains('err'))return;b.classList.remove('mini');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.add('mini'),2400)});

/* ======================================================================
   [10/9] Welcome screen interaktif kunjungan pertama (#rcWelcome)
   ====================================================================== */
(function initRencalaWelcome(){
  const WEL_KEY='rencala.welcomed.v1';
  const NAME_KEY='rencala.me';
  const el=document.getElementById('rcWelcome');
  if(!el)return;

  const escH=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const st={tab:'timeline',tlFocus:'api',tlProg:65,tlUat:0,kb:[{id:'k1',title:'Review CR & FSD',col:0},{id:'k2',title:'Integrasi API & DB',col:1},{id:'k3',title:'Sign-off UAT',col:2}],c1:70,c2:40};

  const ICO_CAL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3M13 17h3"/></svg>';
  const ICO_KB='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/></svg>';
  const ICO_TREE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5.5" r="2.5"/><circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M12 8v4M12 12l-4.6 4.5M12 12l4.6 4.5"/></svg>';
  const ICO_USER='<svg class="rc-wel-inpico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 12a4.2 4.2 0 1 0-4.2-4.2A4.2 4.2 0 0 0 12 12Zm0 2c-4.2 0-7.5 2.1-7.5 4.8a1.2 1.2 0 0 0 1.2 1.2h12.6a1.2 1.2 0 0 0 1.2-1.2C19.5 16.1 16.2 14 12 14Z"/></svg>';
  const ICO_SHIELD='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2 4.2 5.4v5.8c0 5 3.3 9.4 7.8 10.6 4.5-1.2 7.8-5.6 7.8-10.6V5.4L12 2.2Zm-1.2 13.6-3.3-3.3 1.4-1.4 1.9 1.9 4.5-4.5 1.4 1.4-5.9 5.9Z"/></svg>';

  function renderStage(){
    const stage=el.querySelector('#rcWelStage');
    if(!stage)return;
    el.querySelectorAll('.rc-wel-tab').forEach(b=>{
      const on=b.dataset.wtab===st.tab;
      b.classList.toggle('on',on);
      b.setAttribute('aria-selected',on?'true':'false');
    });
    if(st.tab==='timeline'){
      const phPct=Math.round((st.tlProg+st.tlUat)/2);
      const isUat=st.tlFocus==='uat';
      const ctrlLbl=isUat?'Status UAT Ready (Milestone)':st.tlFocus==='phase'?'Progres Fase (otomatis dari API)':'Progres API &amp; Integrasi';
      const sVal=isUat?st.tlUat:st.tlProg;
      const cueTxt=isUat?'Geser ke kanan (100%) untuk menandai milestone UAT selesai.':st.tlFocus==='phase'?'Progres Rollout QRIS dihitung otomatis dari aktivitas &amp; milestone.':'Klik baris lain atau geser slider untuk mencoba pratinjau.';
      stage.innerHTML=`
        <div class="rc-wel-st-top"><b>Rollout QRIS</b><span id="rcWelTopPct">${phPct}%</span></div>
        <div class="rc-wel-ggrid">
          <div class="rc-wel-gdates" aria-hidden="true"><span></span><span>Des 15</span><span>Des 22</span><span>Des 29</span><span>Jan 05</span><span>Jan 12</span></div>
          <div class="rc-wel-gbody">
            <div class="rc-wel-grow${st.tlFocus==='phase'?' on':''}" data-wrow="phase" tabindex="0">
              <div class="rc-wel-glbl"><i class="rc-wel-gdot"></i><span>Pengembangan</span></div>
              <div class="rc-wel-gtrk"><span class="rc-wel-gbar" style="left:2%;width:44%"><i style="width:${phPct}%"></i></span></div>
            </div>
            <div class="rc-wel-grow${st.tlFocus==='api'?' on':''}" data-wrow="api" tabindex="0">
              <div class="rc-wel-glbl"><i class="rc-wel-gdot sky"></i><span>API &amp; Integrasi</span></div>
              <div class="rc-wel-gtrk"><span class="rc-wel-gbar sky" style="left:20%;width:52%"><i style="width:${st.tlProg}%"></i></span></div>
            </div>
            <div class="rc-wel-grow${st.tlFocus==='uat'?' on':''}" data-wrow="uat" tabindex="0">
              <div class="rc-wel-glbl"><i class="rc-wel-gdot deep"></i><span>UAT Ready</span></div>
              <div class="rc-wel-gtrk"><span class="rc-wel-gbar deep" style="left:66%;width:21%"></span><span class="rc-wel-gms${st.tlUat>=100?' done':''}" style="left:91%" title="Milestone UAT Ready"></span></div>
            </div>
          </div>
        </div>
        <div class="rc-wel-ctrl">
          <label for="rcWelSlider">${ctrlLbl}</label>
          <input id="rcWelSlider" type="range" min="0" max="100" step="${isUat?100:5}" value="${sVal}">
          <b id="rcWelPct">${isUat?(st.tlUat>=100?'Selesai':'Belum'):sVal+'%'}</b>
        </div>
        <p class="rc-wel-cue">${cueTxt}</p>`;
      return;
    }
    if(st.tab==='kanban'){
      const cols=['Open','On Progress','Done'];
      const doneN=st.kb.filter(x=>x.col===2).length;
      stage.innerHTML=`
        <div class="rc-wel-st-top"><b>Papan Kanban</b><span id="rcWelTopPct">${doneN}/${st.kb.length} selesai</span></div>
        <div class="rc-wel-kb">${cols.map((nm,ci)=>{
          const cards=st.kb.filter(c=>c.col===ci);
          return `<div class="rc-wel-kbcol"><h4><span>${nm}</span><b>${cards.length}</b></h4>${cards.map(c=>`<button type="button" class="rc-wel-kbcard" data-wkb="${c.id}"><b>${escH(c.title)}</b><small>${ci===0?'0% · klik geser →':ci===1?'55% · klik selesai →':'100% · klik ulang ↺'}</small></button>`).join('')||'<small class="rc-wel-cue" style="padding:8px 2px">Kosong</small>'}</div>`;
        }).join('')}</div>
        <p class="rc-wel-cue">Klik kartu untuk memindahkan status aktivitas antar kolom.</p>`;
      return;
    }
    const avg=Math.round((st.c1+st.c2)/2);
    stage.innerHTML=`
      <div class="rc-wel-st-top"><b>Parent–Child Project</b><span id="rcWelTopPct">${avg}%</span></div>
      <div class="rc-wel-par">
        <div class="rc-wel-parhead">
          <div class="rc-wel-parhead-r"><b>Parent · Platform Pembayaran</b><span id="rcWelParPct">${avg}%</span></div>
          <div class="rc-wel-pbar"><i style="width:${avg}%"></i></div>
        </div>
        <div class="rc-wel-child">
          <div><b>Child 1 · Backend Settlement</b><small>Progres ${st.c1}% · Bobot sama rata</small></div>
          <button type="button" class="rc-wel-stepbtn" data-wchild="c1">+15%</button>
        </div>
        <div class="rc-wel-child">
          <div><b>Child 2 · Aplikasi Mobile</b><small>Progres ${st.c2}% · Bobot sama rata</small></div>
          <button type="button" class="rc-wel-stepbtn" data-wchild="c2">+15%</button>
        </div>
      </div>
      <p class="rc-wel-cue">Klik +15% pada Child untuk melihat agregasi progres Parent.</p>`;
  }

  function setWelErr(msg){
    const inp=el.querySelector('#rcWelName'),err=el.querySelector('#rcWelErr');
    if(err){err.textContent=msg||'';err.hidden=!msg}
    if(inp)inp.classList.toggle('is-err',!!msg);
  }
  function syncWelEnter(){
    const inp=el.querySelector('#rcWelName'),go=el.querySelector('#rcWelEnter');
    const ok=!!(inp&&inp.value.trim().length>0);
    if(go)go.disabled=!ok;
    if(ok)setWelErr('');
    return ok;
  }

  function buildShell(){
    if(el.childElementCount)return;
    const logoSrc=(typeof LOGO==='string'&&LOGO)?LOGO:'';
    el.innerHTML=`<img class="rc-wel-hero-art" src="assets/img-ed29ba87.webp" alt="" aria-hidden="true"><div class="rc-wel-card">
      <div class="rc-wel-left">
        <div>
          <div class="rc-wel-head">${logoSrc?`<img class="rc-wel-logo" src="${logoSrc}" alt="Rencala" width="196" height="48">`:'<span style="font-size:24px;font-weight:800;color:#0B1F44">Rencala</span>'}</div>
          <div class="rc-wel-eye">Ruang Kerja Proyek</div>
          <h1 id="rcWelTitle">Kelola proyek lebih terarah. Eksekusi lebih terkendali.</h1>
          <p class="rc-wel-lead">Pantau jadwal, aktivitas, risiko, dan proyek turunan dalam satu workspace yang sinkron.</p>
          <label class="rc-wel-name">
            <span>Nama Anda<span class="rc-wel-req" aria-hidden="true">*</span></span>
            <div class="rc-wel-inpwrap">${ICO_USER}<input id="rcWelName" maxlength="30" required autocomplete="name" placeholder="Masukkan nama Anda" value=""></div>
          </label>
          <p class="rc-wel-err" id="rcWelErr" role="alert" hidden></p>
        </div>
        <div>
          <div class="rc-wel-acts">
            <button type="button" class="btn rc-wel-go" id="rcWelEnter" disabled>Masuk ke Beranda <span aria-hidden="true">→</span></button>
            <button type="button" class="btn ghost" id="rcWelHelp">Panduan singkat</button>
          </div>
          <div class="rc-wel-trust">${ICO_SHIELD}<span>Perubahan tersimpan otomatis dan sinkron antar perangkat.</span></div>
        </div>
      </div>
      <div class="rc-wel-right">
        <div class="rc-wel-rhead">
          <h2>Workspace Rencala</h2>
          <span class="rc-wel-live">Pratinjau interaktif</span>
        </div>
        <div class="rc-wel-tabs" role="tablist" aria-label="Pratinjau fitur Rencala">
          <button type="button" class="rc-wel-tab on" role="tab" aria-selected="true" data-wtab="timeline">${ICO_CAL}<span>Timeline</span></button>
          <button type="button" class="rc-wel-tab" role="tab" aria-selected="false" data-wtab="kanban">${ICO_KB}<span>Kanban</span></button>
          <button type="button" class="rc-wel-tab" role="tab" aria-selected="false" data-wtab="parent">${ICO_TREE}<span>Parent–Child</span></button>
        </div>
        <div class="rc-wel-stage" id="rcWelStage"></div>
      </div>
    </div>`;
    renderStage();
  }

  function openWelcome(manual){
    buildShell();
    window.__rcWelPending=true;
    const inp=el.querySelector('#rcWelName');
    if(inp){
      if(manual){
        try{inp.value=(localStorage.getItem(NAME_KEY)||'').trim()}catch(_){inp.value=''}
      }else{
        inp.value='';
      }
    }
    setWelErr('');
    syncWelEnter();
    el.hidden=false;
    requestAnimationFrame(()=>el.classList.add('on'));
    setTimeout(()=>{if(inp)inp.focus({preventScroll:true})},40);
  }

  function closeWelcome(openHelpAfter){
    const inp=el.querySelector('#rcWelName');
    const nm=inp?inp.value.trim():'';
    if(!nm){
      setWelErr('Silakan isi nama Anda terlebih dahulu sebelum masuk ke Beranda.');
      syncWelEnter();
      if(inp)inp.focus({preventScroll:true});
      return false;
    }
    try{localStorage.setItem(WEL_KEY,'1')}catch(_){}
    let prev='';try{prev=(localStorage.getItem(NAME_KEY)||'').trim()}catch(_){}
    if(nm!==prev){
      try{localStorage.setItem(NAME_KEY,nm)}catch(_){}
      if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');
    }
    window.__rcWelPending=false;
    window.__rcWelSeenThisLoad=true;
    el.classList.remove('on');
    setTimeout(()=>{
      el.hidden=true;
      if(openHelpAfter){
        const hb=document.getElementById('btnRencalaHelp');
        if(hb)hb.click();
      }else{
        const home=document.getElementById('goHome');
        if(home&&home.offsetParent)home.focus({preventScroll:true});
      }
    },210);
    return true;
  }

  el.addEventListener('click',e=>{
    const tab=e.target.closest('[data-wtab]');
    if(tab){st.tab=tab.dataset.wtab;renderStage();return}
    const row=e.target.closest('[data-wrow]');
    if(row){st.tlFocus=row.dataset.wrow;renderStage();return}
    const kb=e.target.closest('[data-wkb]');
    if(kb){const c=st.kb.find(x=>x.id===kb.dataset.wkb);if(c){c.col=(c.col+1)%3;renderStage()}return}
    const ch=e.target.closest('[data-wchild]');
    if(ch){const k=ch.dataset.wchild;st[k]=st[k]>=100?15:Math.min(100,st[k]+15);renderStage();return}
    if(e.target.closest('#rcWelEnter')){closeWelcome(false);return}
    if(e.target.closest('#rcWelHelp')){const hb=document.getElementById('btnRencalaHelp');if(hb)hb.click();return}
  });
  el.addEventListener('input',e=>{
    if(e.target&&e.target.id==='rcWelName'){syncWelEnter();return}
    if(e.target&&e.target.id==='rcWelSlider'){
      if(st.tlFocus==='uat'){
        st.tlUat=+e.target.value>=50?100:0;
        const pctEl=el.querySelector('#rcWelPct');if(pctEl)pctEl.textContent=st.tlUat>=100?'Selesai':'Belum';
        const ms=el.querySelector('.rc-wel-gms');if(ms)ms.classList.toggle('done',st.tlUat>=100);
      }else{
        st.tlProg=+e.target.value;
        const pctEl=el.querySelector('#rcWelPct');if(pctEl)pctEl.textContent=st.tlProg+'%';
        const bars=el.querySelectorAll('.rc-wel-gbar i');
        if(bars[1])bars[1].style.width=st.tlProg+'%';
      }
      const phPct=Math.round((st.tlProg+st.tlUat)/2);
      const bars=el.querySelectorAll('.rc-wel-gbar i');
      if(bars[0])bars[0].style.width=phPct+'%';
      const top=el.querySelector('#rcWelTopPct');
      if(top)top.textContent=phPct+'%';
    }
  });
  el.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target&&e.target.id==='rcWelName'){e.preventDefault();closeWelcome(false);return}
    const row=e.target&&e.target.closest&&e.target.closest('[data-wrow]');
    if(row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();st.tlFocus=row.dataset.wrow;renderStage()}
  });
  document.addEventListener('keydown',e=>{
    const hb=document.getElementById('rencalaHelpBackdrop');
    if(hb&&hb.classList.contains('is-open'))return;
    if(e.key==='Escape'&&!e.defaultPrevented&&!el.hidden){
      e.preventDefault();
      setWelErr('Isi nama Anda terlebih dahulu untuk masuk ke Beranda.');
      const inp=el.querySelector('#rcWelName');if(inp)inp.focus({preventScroll:true});
    }
  });

  const replayBtn=document.getElementById('btnReplayWelcome');
  if(replayBtn){
    replayBtn.addEventListener('click',()=>{
      const hb=document.getElementById('rencalaHelpBackdrop');
      if(hb)hb.classList.remove('is-open');
      if(el.hidden)openWelcome(true);
      else{const inp=el.querySelector('#rcWelName');if(inp)inp.focus({preventScroll:true})}
    });
  }

  window.rcOpenWelcome=()=>openWelcome(true);

  const hasShareHash=/^#share=[A-Za-z0-9_-]{16,128}$/.test(String(location.hash||''));
  if(!hasShareHash&&!window.__rcShareOpening){
    window.__rcWelPending=true;
    requestAnimationFrame(()=>{if(!window.__rcShareOpening)openWelcome(false)});
  }
})();

/* ======================================================================
   [21] Admin Share Links Manager (multi-link, expiry, revoke, logs)
        + Pembuka link otomatis (#share=<token>) baca-saja
   ====================================================================== */
(function(){
  const TAB_LABEL={dash:'Overview',timeline:'Timeline',board:'Papan Kanban',risk:'Risiko & isu'};
  const ST_LABEL={active:'Aktif',expired:'Kadaluarsa',revoked:'Dicabut'};
  const TOKEN_RE=/^[A-Za-z0-9_-]{16,128}$/;
  const escHtml=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shareUrl=tok=>`${location.origin}${location.pathname}#share=${encodeURIComponent(tok)}`;
  const fmtDT=iso=>{
    if(!iso)return '';
    const d=new Date(iso);
    if(isNaN(d))return '';
    try{return d.toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
    catch(_){return d.toISOString().slice(0,16).replace('T',' ')}
  };
  const fmtDate=iso=>{
    if(!iso)return 'Tanpa batas';
    const d=new Date(iso);
    if(isNaN(d))return '—';
    try{return 's/d '+d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}
    catch(_){return 's/d '+d.toISOString().slice(0,10)}
  };
  const isMissingRpc=e=>/404|Could not find the function|admin_share_|share_redeem/i.test(String(e&&e.message||e||''));
  async function copyText(text,okMsg){
    if(!text)return;
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(text);
      else{const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}
      if(typeof toast==='function')toast(okMsg||'Link share disalin');
    }catch(_){if(typeof toast==='function')toast('Gagal menyalin otomatis. Salin link dari kotak teks.')}
  }

  let curPid=null,links=[],openLogs={},logsData={};
  const ov=()=>document.getElementById('ovAdmShare');
  const errEl=()=>document.getElementById('admShareErr');
  const noteEl=()=>document.getElementById('admShareNote');
  const listEl=()=>document.getElementById('admShareList');
  const sumEl=()=>document.getElementById('admShareSum');
  const setErr=m=>{const el=errEl();if(el)el.textContent=m||''};
  const setNote=(m,warn)=>{const el=noteEl();if(!el)return;el.hidden=!m;el.textContent=m||'';el.classList.toggle('warn',!!warn)};

  function isAdminPanel(){
    return typeof AUTH!=='undefined'&&AUTH.admin()&&!AUTH.adminExpired()&&S.view==='admin'&&ADMIN_SESSION;
  }

  function renderList(){
    const box=listEl(),sm=sumEl();
    if(!box)return;
    const activeCount=links.filter(x=>x.status==='active').length;
    const totalOpens=links.reduce((a,x)=>a+(Number(x.open_count)||0),0);
    if(sm)sm.textContent=links.length?`${links.length} link · ${activeCount} aktif · ${totalOpens} total pembukaan`:'';
    if(!links.length){
      box.innerHTML='<div class="sh-empty">Belum ada link share untuk proyek ini. Buat link pertama di atas untuk mulai membagikan tampilan baca-saja.</div>';
      return;
    }
    box.innerHTML=links.map(l=>{
      const url=shareUrl(l.token);
      const st=ST_LABEL[l.status]?l.status:'active';
      const tabLbl=TAB_LABEL[l.default_tab]||'Timeline';
      const opens=Number(l.open_count)||0;
      const lastTxt=l.last_opened_at?fmtDT(l.last_opened_at):'Belum pernah dibuka';
      const logOpen=!!openLogs[l.id];
      const lgArr=logsData[l.id];
      const logHTML=logOpen?`<div class="sh-logs">${
        lgArr===undefined?'<small>Memuat riwayat pembukaan…</small>':
        !lgArr.length?'<small>Belum ada riwayat pembukaan untuk link ini.</small>':
        lgArr.map(x=>`<div class="sh-log-row"><span>${escHtml(fmtDT(x.opened_at))}</span><small>${escHtml(x.viewer_uid?String(x.viewer_uid).slice(0,8)+'…':'anon')}</small></div>`).join('')
      }</div>`:'';
      return `<div class="sh-card is-${st}" data-sh-card="${escHtml(l.id)}">
        <div class="sh-top">
          <div class="sh-ttl"><b>${escHtml(l.label||'Link share')}</b><span class="sh-st ${st}">${escHtml(ST_LABEL[st])}</span></div>
          <small style="color:#64748B;font-size:11px">${escHtml(tabLbl)}</small>
        </div>
        <div class="sh-meta">
          <span>Masa berlaku: <b>${escHtml(fmtDate(l.expires_at))}</b></span>
          <span>Dibuka: <b>${opens}×</b></span>
          <span>Terakhir: <b>${escHtml(lastTxt)}</b></span>
        </div>
        <div class="sh-url-row">
          <input type="text" class="sh-url-inp" readonly value="${escHtml(url)}" aria-label="URL share ${escHtml(l.label||'Link share')}"/>
          <button type="button" class="btn ghost adm-code-btn" data-sh-copy="${escHtml(l.id)}">Salin link</button>
        </div>
        <div class="sh-acts">
          <button type="button" class="btn ghost" data-sh-log="${escHtml(l.id)}">${logOpen?'Tutup riwayat':'Riwayat buka'}</button>
          <button type="button" class="btn ghost" data-sh-ext="${escHtml(l.id)}" title="Perpanjang masa berlaku 30 hari dari sekarang">+30 hari</button>
          <button type="button" class="btn ghost" data-sh-rev="${escHtml(l.id)}" data-sh-restore="${st==='revoked'?'1':'0'}">${st==='revoked'?'Aktifkan ulang':'Cabut link'}</button>
          <button type="button" class="btn ghost danger" data-sh-del="${escHtml(l.id)}">Hapus</button>
        </div>
        ${logHTML}
      </div>`;
    }).join('');
  }

  async function loadLinks(){
    if(!curPid||!isAdminPanel())return;
    setErr('');
    const box=listEl();
    if(box)box.innerHTML='<div class="sh-empty">Memuat daftar link share…</div>';
    try{
      const r=await adminRpc('admin_share_list',{p_project:curPid});
      links=Array.isArray(r&&r.links)?r.links:[];
      renderList();
    }catch(e){
      links=[];
      if(box)box.innerHTML='<div class="sh-empty">Daftar link belum tersedia.</div>';
      if(isMissingRpc(e)){
        setNote('Migrasi SQL belum dijalankan di Supabase. Jalankan file supabase-share-links.sql di Supabase SQL Editor lalu klik Muat ulang.',true);
      }else{
        setErr((e&&e.message)||'Gagal memuat daftar link share.');
      }
    }
  }

  async function openAdmShare(id){
    if(!isAdminPanel()){
      if(typeof toast==='function')toast('Fitur Link Share hanya dapat diakses oleh Admin di Panel Admin.');
      return;
    }
    const p=(S.projects||[]).find(x=>x.id===id);
    if(!p)return;
    curPid=id;links=[];openLogs={};logsData={};
    const vk=typeof visKey==='function'?visKey(id):((VIS[id]&&VIS[id].vis)||'private');
    const isPub=vk==='public',isListed=vk==='listed';
    const tEl=document.getElementById('admShareTitle');
    const iEl=document.getElementById('admShareInfo');
    const vEl=document.getElementById('admShareVis');
    const lInp=document.getElementById('shLabel');
    if(tEl)tEl.textContent='Link Share · '+(p.name||p.id);
    if(iEl)iEl.textContent='Kelola link baca-saja untuk proyek ini. Setiap link bisa punya label, tab awal, masa berlaku, dan dicabut terpisah.';
    if(vEl){vEl.textContent=isPub?'Publik':isListed?'Terdaftar':'Privat';vEl.classList.toggle('pub',isPub);vEl.classList.toggle('listed',isListed)}
    if(lInp)lInp.value='';
    setErr('');
    setNote(isPub?'':isListed?'Proyek ini berstatus Terdaftar (muncul tanpa isi di Cari cepat agar pengguna dapat minta izin). Password/kode akses tetap terpisah.':'Proyek ini berstatus Privat. Pastikan hook grant di supabase-share-links.sql sudah dihubungkan agar penerima link otomatis mendapat akses baca tanpa kode.',false);
    const modal=ov();if(modal)modal.classList.add('on');
    await loadLinks();
  }

  async function createLink(){
    if(!curPid||!isAdminPanel())return;
    const btn=document.getElementById('shCreateBtn');
    const lbl=(document.getElementById('shLabel')?.value||'').trim()||'Link share';
    const tab=document.getElementById('shTab')?.value||'timeline';
    const expDays=Number(document.getElementById('shExp')?.value??30);
    setErr('');
    if(btn)btn.disabled=true;
    try{
      const r=await adminRpc('admin_share_create',{
        p_project:curPid,p_label:lbl,p_default_tab:tab,p_expires_days:expDays
      });
      if(!r||!r.ok||!r.link)throw new Error('Server gagal membuat link share.');
      links.unshift(r.link);
      if(document.getElementById('shLabel'))document.getElementById('shLabel').value='';
      renderList();
      await copyText(shareUrl(r.link.token),'Link share dibuat & disalin');
    }catch(e){
      if(isMissingRpc(e))setNote('Migrasi SQL belum dijalankan di Supabase. Jalankan file supabase-share-links.sql di Supabase SQL Editor lalu klik Muat ulang.',true);
      else setErr((e&&e.message)||'Gagal membuat link share.');
    }finally{if(btn)btn.disabled=false}
  }

  const crBtn=document.getElementById('shCreateBtn');
  if(crBtn)crBtn.addEventListener('click',createLink);
  const rlBtn=document.getElementById('admShareReload');
  if(rlBtn)rlBtn.addEventListener('click',loadLinks);

  const lContainer=listEl();
  if(lContainer){
    lContainer.addEventListener('click',async e=>{
      const cp=e.target.closest('[data-sh-copy]');
      if(cp){const l=links.find(x=>x.id===cp.dataset.shCopy);if(l)await copyText(shareUrl(l.token),'Link "'+l.label+'" disalin');return}
      const lg=e.target.closest('[data-sh-log]');
      if(lg){
        const lid=lg.dataset.shLog;
        openLogs[lid]=!openLogs[lid];
        renderList();
        if(openLogs[lid]&&logsData[lid]===undefined){
          try{
            const r=await adminRpc('admin_share_logs',{p_link_id:lid,p_limit:20});
            logsData[lid]=Array.isArray(r&&r.logs)?r.logs:[];
          }catch(_){logsData[lid]=[]}
          renderList();
        }
        return;
      }
      const ex=e.target.closest('[data-sh-ext]');
      if(ex){
        const lid=ex.dataset.shExt;ex.disabled=true;setErr('');
        try{
          const r=await adminRpc('admin_share_update',{p_id:lid,p_expires_days:30,p_keep_expiry:false});
          if(!r||!r.ok||!r.link)throw new Error('Gagal memperpanjang link.');
          links=links.map(x=>x.id===lid?r.link:x);
          renderList();
          if(typeof toast==='function')toast('Masa berlaku diperpanjang 30 hari');
        }catch(err){setErr((err&&err.message)||'Gagal memperpanjang link.')}
        finally{ex.disabled=false}
        return;
      }
      const rv=e.target.closest('[data-sh-rev]');
      if(rv){
        const lid=rv.dataset.shRev,restore=rv.dataset.shRestore==='1';
        if(!restore&&typeof rcConfirm==='function'){
          const ok=await rcConfirm('Cabut link share?','Link ini akan langsung berhenti bekerja bagi penerima. Link lain pada proyek ini tidak terpengaruh.','Cabut link',true);
          if(!ok)return;
        }
        rv.disabled=true;setErr('');
        try{
          const r=await adminRpc('admin_share_revoke',{p_id:lid,p_restore:restore});
          if(!r||!r.ok)throw new Error('Gagal mengubah status link.');
          await loadLinks();
          if(typeof toast==='function')toast(restore?'Link diaktifkan kembali':'Link dicabut');
        }catch(err){setErr((err&&err.message)||'Gagal mengubah status link.')}
        finally{rv.disabled=false}
        return;
      }
      const dl=e.target.closest('[data-sh-del]');
      if(dl){
        const lid=dl.dataset.shDel;
        const ok=typeof rcConfirm==='function'?await rcConfirm('Hapus link share?','Link dan seluruh riwayat pembukaannya akan dihapus permanen.','Hapus',true):false;
        if(!ok)return;
        dl.disabled=true;setErr('');
        try{
          const r=await adminRpc('admin_share_delete',{p_id:lid});
          if(!r||!r.ok)throw new Error('Gagal menghapus link.');
          links=links.filter(x=>x.id!==lid);
          delete openLogs[lid];delete logsData[lid];
          renderList();
          if(typeof toast==='function')toast('Link share dihapus');
        }catch(err){setErr((err&&err.message)||'Gagal menghapus link.')}
        finally{dl.disabled=false}
      }
    });
  }

  window.openAdmShare=openAdmShare;

  /* ---------- Pembuka otomatis link share (#share=<token>) ---------- */
  async function redeemHashIfPresent(){
    const rawHash=String(location.hash||'');
    const m=/^#share=([^&]+)$/.exec(rawHash);
    if(!m)return;
    let tok='';
    try{tok=decodeURIComponent(m[1]).trim()}catch(_){tok=''}
    // Hapus token dari address bar secepatnya agar tidak tertinggal di screenshot/riwayat
    try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}
    if(!TOKEN_RE.test(tok)){
      if(typeof toast==='function')toast('Format link share tidak valid.');
      return;
    }
    window.__rcShareOpening=true;
    const wel=document.getElementById('rcWelcome');
    if(wel)wel.hidden=true;
    if(typeof SB_ON==='undefined'||!SB_ON){
      if(typeof toast==='function')toast('Koneksi Supabase belum aktif untuk membuka link share.');
      window.__rcShareOpening=false;
      return;
    }
    try{
      const r=await rpc('share_redeem',{p_token:tok});
      if(!r||!r.ok){
        const msg=r&&r.err==='expired'?'Link share ini sudah melewati masa berlaku. Minta link baru ke Admin.':
                  r&&r.err==='revoked'?'Link share ini telah dicabut oleh Admin.':
                  'Link share tidak valid atau sudah dihapus.';
        if(typeof rcAlert==='function')rcAlert('Link Share Tidak Aktif',msg);
        else if(typeof toast==='function')toast(msg);
        return;
      }
      if(!S.projects.some(p=>p.id===r.project)){
        await cloudLoad();
      }
      if(window.ROLE&&typeof ROLE.load==='function'){
        try{await ROLE.load()}catch(_){}
      }
      if(S.projects.some(p=>p.id===r.project)){
        S.cur=r.project;
        RESET=1;
        S.view=TAB_LABEL[r.default_tab]?r.default_tab:'timeline';
        render();
        if(typeof toast==='function')toast('Membuka via link share: '+(r.label||'Proyek'));
      }else{
        const msg='Link share valid ('+(r.label||'Proyek')+'), tetapi proyek Privat belum dapat dibuka otomatis. Hubungkan hook grant di supabase-share-links.sql atau gunakan kode akses.';
        if(typeof toast==='function')toast(msg);
      }
    }catch(e){
      if(isMissingRpc(e)){
        if(typeof toast==='function')toast('Server belum menjalankan migrasi supabase-share-links.sql.');
      }else{
        if(typeof toast==='function')toast('Gagal membuka link share. Periksa koneksi Anda.');
      }
    }finally{
      window.__rcShareOpening=false;
    }
  }

  if(/^#share=/.test(String(location.hash||''))){
    window.__rcShareOpening=true;
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(redeemHashIfPresent,150),{once:true});
    else setTimeout(redeemHashIfPresent,150);
  }
  window.addEventListener('hashchange',redeemHashIfPresent);
})();

/* ======================================================================
   [22] Template Server, Cloud Comments & Lampiran Storage, Realtime Sync
   ====================================================================== */
(function(){
  let tplSrvReady=true;
  window.__rcCloudCmtReady=false;
  window.__rcCloudCmts=[];
  let activePid='',activeTid='';

  const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isMissing=e=>/404|PGRST202|Could not find the function|tpl_|task_comment_|project_signal_/i.test(String(e&&(e.message||e.status)||e||''));
  const isEdOrAdm=()=>Boolean((typeof ROLE!=='undefined'&&((ROLE.isAdm&&ROLE.isAdm())||(ROLE.isEditor&&ROLE.isEditor())))||(typeof AUTH!=='undefined'&&AUTH.admin&&AUTH.admin()));

  /* --- A. Template Proyek Tersinkron di Server --- */
  window.__rcSrvTemplates=[];
  async function loadServerTemplates(){
    if(typeof SB_ON==='undefined'||!SB_ON||typeof rpc!=='function')return;
    try{
      const r=await rpc('tpl_list',{});
      if(r&&r.ok&&Array.isArray(r.items)){
        tplSrvReady=true;
        window.__rcSrvTemplates=r.items.map(x=>Object.assign({},x,{source:'server'}));
        if(window.RencalaPatch&&typeof window.RencalaPatch.syncCustomTemplatesIntoDropdown==='function'){
          window.RencalaPatch.syncCustomTemplatesIntoDropdown();
        }
        renderTplManager();
      }
    }catch(e){
      if(isMissing(e))tplSrvReady=false;
    }
  }

  window.__rcSaveServerTemplate=async function(name,taskList){
    if(typeof SB_ON==='undefined'||!SB_ON||!tplSrvReady)return{ok:false};
    const isEd=(typeof ROLE!=='undefined'&&((ROLE.isAdm&&ROLE.isAdm())||(ROLE.isEditor&&ROLE.isEditor())))||(typeof AUTH!=='undefined'&&AUTH.admin&&AUTH.admin());
    if(!isEd)return{ok:false};
    try{
      const r=await rpc('tpl_save',{p_name:name,p_tasks:taskList});
      if(r&&r.ok&&r.item){
        window.__rcSrvTemplates=[r.item,...window.__rcSrvTemplates.filter(x=>x.db_id!==r.item.db_id)];
        renderTplManager();
        return{ok:true,id:r.item.id,name:r.item.name,count:Array.isArray(r.item.tasks)?r.item.tasks.length:taskList.length};
      }
    }catch(e){
      if(isMissing(e))tplSrvReady=false;
    }
    return{ok:false};
  };

  function renderTplManager(){
    const wrap=document.getElementById('tplMgrWrap');
    if(!wrap)return;
    const all=(window.RencalaPatch&&typeof window.RencalaPatch.loadCustomTemplates==='function')?window.RencalaPatch.loadCustomTemplates():[];
    const rows=all.map(t=>{
      const isSrv=t.source==='server';
      const cnt=Array.isArray(t.tasks)?t.tasks.length:0;
      const canDel=isSrv?Boolean(t.can_delete):true;
      return `<div class="tpl-item">
        <div class="tpl-meta">
          <span class="tpl-name" title="${escH(t.name)}">${escH(t.name)}</span>
          <span class="tpl-sub"><span class="tpl-badge ${isSrv?'srv':'loc'}">${isSrv?'Server':'Lokal'}</span><span>${cnt} aktivitas</span></span>
        </div>
        ${canDel?`<button type="button" class="btn ghost" data-tpl-del="${escH(t.id)}" data-tpl-src="${isSrv?'srv':'loc'}" data-tpl-db="${escH(t.db_id||'')}">Hapus</button>`:''}
      </div>`;
    }).join('');
    wrap.innerHTML=`<div class="tpl-mgr-h"><span>Template tersimpan (${all.length})</span><small style="font-weight:500;color:#64748B">${tplSrvReady?'Sinkron server aktif':'Mode lokal'}</small></div>
      <div class="tpl-list">${rows||'<div class="tpl-empty">Belum ada template kustom.</div>'}</div>`;
  }

  document.addEventListener('click',async e=>{
    const b=e.target&&e.target.closest&&e.target.closest('[data-tpl-del]');
    if(!b)return;
    const src=b.dataset.tplSrc,id=b.dataset.tplDel,dbId=b.dataset.tplDb;
    if(src==='srv'&&dbId){
      b.disabled=true;
      try{
        const r=await rpc('tpl_delete',{p_id:dbId});
        if(r&&r.ok){
          window.__rcSrvTemplates=window.__rcSrvTemplates.filter(x=>x.db_id!==dbId);
          if(window.RencalaPatch&&window.RencalaPatch.syncCustomTemplatesIntoDropdown)window.RencalaPatch.syncCustomTemplatesIntoDropdown();
          renderTplManager();
          if(typeof toast==='function')toast('Template server dihapus.');
        }else{
          b.disabled=false;
          if(typeof toast==='function')toast('Tidak dapat menghapus template ini.');
        }
      }catch(_){b.disabled=false;if(typeof toast==='function')toast('Gagal menghapus template server.')}
    }else if(window.RencalaPatch&&window.RencalaPatch.deleteLocalTemplate){
      window.RencalaPatch.deleteLocalTemplate(id);
      renderTplManager();
      if(typeof toast==='function')toast('Template lokal dihapus.');
    }
  });

  {
    const ovTpl=document.getElementById('ovSaveTpl');
    if(ovTpl&&typeof MutationObserver!=='undefined'){
      let was=false;
      new MutationObserver(()=>{
        const on=ovTpl.classList.contains('on');
        if(on&&!was){renderTplManager();loadServerTemplates();}
        was=on;
      }).observe(ovTpl,{attributes:true,attributeFilter:['class']});
    }
  }

  /* --- B. Komentar Tersinkron Terpadu (rc_task_comments + fallback t.cm) --- */
  window.__rcCanUseCloudCmt=()=>typeof SB_ON!=='undefined'&&SB_ON&&Boolean(window.__rcCloudCmtReady)&&isEdOrAdm();

  async function loadCloudComments(){
    if(typeof SB_ON==='undefined'||!SB_ON||!activePid||!activeTid){
      window.__rcCloudCmts=[];return;
    }
    const reqPid=activePid,reqTid=activeTid;
    try{
      const r=await rpc('task_comment_list',{p_project:reqPid,p_task:reqTid});
      if(activePid!==reqPid||activeTid!==reqTid)return;
      window.__rcCloudCmtReady=true;
      window.__rcCloudCmts=(r&&r.ok&&Array.isArray(r.items))?r.items:[];
      if(typeof drawCK==='function')drawCK();
    }catch(e){
      if(isMissing(e))window.__rcCloudCmtReady=false;
      if(activePid===reqPid&&activeTid===reqTid){
        window.__rcCloudCmts=[];
        if(typeof drawCK==='function')drawCK();
      }
    }
  }

  window.__rcAddTaskComment=async function(pid,tid,author,body){
    if(typeof SB_ON==='undefined'||!SB_ON||!pid||!tid||!body)return false;
    try{
      const r=await rpc('task_comment_add',{p_project:pid,p_task:tid,p_author:author||'Anggota tim',p_body:body});
      if(r&&r.ok&&r.item){
        window.__rcCloudCmtReady=true;
        if(activePid===pid&&activeTid===tid){
          window.__rcCloudCmts=[...(window.__rcCloudCmts||[]),r.item];
          if(typeof drawCK==='function')drawCK();
          const inp=document.getElementById('cmNew');if(inp)inp.focus();
        }
        return true;
      }
    }catch(e){
      if(isMissing(e))window.__rcCloudCmtReady=false;
    }
    return false;
  };

  window.__rcDelTaskComment=async function(id){
    if(!id)return;
    try{
      const r=await rpc('task_comment_delete',{p_id:id});
      if(r&&r.ok){
        window.__rcCloudCmts=(window.__rcCloudCmts||[]).filter(x=>x.id!==id);
        if(typeof drawCK==='function')drawCK();
      }else if(typeof toast==='function'){
        toast('Tidak dapat menghapus komentar ini.');
      }
    }catch(_){
      if(typeof toast==='function')toast('Gagal menghapus komentar.');
    }
  };

  {
    const ovT=document.getElementById('ovTask');
    if(ovT&&typeof MutationObserver!=='undefined'){
      let was=false;
      new MutationObserver(()=>{
        const on=ovT.classList.contains('on');
        if(on&&!was){
          const p=typeof proj==='function'?proj():null;
          activePid=(p&&p.id)||'';
          activeTid=(typeof editing!=='undefined'&&editing&&editing.id)?String(editing.id):'';
          window.__rcCloudCmts=[];
          if(activePid&&activeTid)loadCloudComments();
        }else if(!on&&was){
          activePid='';activeTid='';window.__rcCloudCmts=[];
        }
        was=on;
      }).observe(ovT,{attributes:true,attributeFilter:['class']});
    }
  }

  /* --- C. Supabase Realtime Signals (fallback otomatis ke polling 30 detik) --- */
  let rtWs=null,rtBeat=0,rtRetry=0,rtRef=1,rtBackoff=5000,rtDisabled=false;
  window.__rcBumpSignal=function(pid,rev){
    if(typeof SB_ON==='undefined'||!SB_ON||!pid||rtDisabled)return;
    try{
      if(typeof rpc==='function')rpc('project_signal_bump',{p_project:pid,p_rev:Number(rev)||0}).catch(e=>{if(isMissing(e))rtDisabled=true;});
    }catch(_){}
  };

  function connectRealtime(){
    if(rtDisabled||typeof SB_ON==='undefined'||!SB_ON||typeof WebSocket==='undefined'||rtWs)return;
    try{
      const wsBase=SB_URL.replace(/^http/i,'ws').replace(/\/+$/,'');
      const ws=new WebSocket(`${wsBase}/realtime/v1/websocket?apikey=${encodeURIComponent(SB_KEY)}&vsn=1.0.0`);
      rtWs=ws;
      ws.onopen=()=>{
        rtBackoff=5000;
        const joinRef=String(rtRef++);
        ws.send(JSON.stringify({
          topic:'realtime:public:rc_project_signals',
          event:'phx_join',
          payload:{config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[{event:'*',schema:'public',table:'rc_project_signals'}]}},
          ref:joinRef
        }));
        clearInterval(rtBeat);
        rtBeat=setInterval(()=>{
          if(ws.readyState===1)ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(rtRef++)}));
        },25000);
      };
      ws.onmessage=ev=>{
        try{
          const msg=JSON.parse(ev.data);
          if(msg&&msg.event==='phx_reply'&&msg.payload&&msg.payload.status==='error'&&msg.topic==='realtime:public:rc_project_signals'){
            rtDisabled=true;try{ws.close()}catch(_){}return;
          }
          if(msg&&msg.event==='postgres_changes'&&msg.payload&&msg.payload.data&&msg.payload.data.record){
            const rec=msg.payload.data.record;
            const p=typeof proj==='function'?proj():null;
            if(p&&rec.project_id===p.id&&Number(rec.rev)>(REV[p.id]||0)&&!pushing&&!cloudTimer&&!CONF[p.id]){
              REMX[p.id]=1;
              if(typeof syncBar==='function')syncBar();
            }
          }
        }catch(_){}
      };
      ws.onclose=()=>{
        clearInterval(rtBeat);rtWs=null;
        if(!document.hidden&&!rtDisabled){
          clearTimeout(rtRetry);
          rtRetry=setTimeout(connectRealtime,rtBackoff);
          rtBackoff=Math.min(rtBackoff*1.8,60000);
        }
      };
      ws.onerror=()=>{try{ws.close()}catch(_){}};
    }catch(_){rtWs=null;}
  }

  function initUpgrades(){
    loadServerTemplates();
    if(typeof AUTH!=='undefined'&&AUTH.onChange)AUTH.onChange(()=>loadServerTemplates());
    setTimeout(connectRealtime,1800);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!rtWs)connectRealtime()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initUpgrades,{once:true});
  else initUpgrades();
})();
