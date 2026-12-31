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

  function nameMeta(n){
    const ini=n.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    const hue=[...n].reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,7)%360;
    return {ini,hue};
  }
  function meLabel(){
    const oldSb=document.getElementById('sideMeBtn');
    if(oldSb&&oldSb.parentNode)oldSb.parentNode.removeChild(oldSb);
    let c=document.getElementById('rcMe');
    if(!c){const tr=document.querySelector('.title-row');if(!tr)return;c=document.createElement('button');c.id='rcMe';c.type='button';c.onclick=nameUI;const ha=document.getElementById('hActions');ha?tr.insertBefore(c,ha):tr.appendChild(c)}
    const n=myName();
    if(!n){
      c.className='rc-me empty';c.title='Isi nama Anda';c.innerHTML='<span class="rc-av">?</span><span class="rc-tx"><b>Isi nama Anda</b><small>Belum diatur</small></span>';
      return;
    }
    const {ini,hue}=nameMeta(n);
    c.className='rc-me';c.title='Anda mengedit sebagai '+n+'. Pilih untuk mengganti nama.';
    c.innerHTML='<span class="rc-av" style="background:hsl('+hue+' 55% 42%)">'+esc(ini)+'</span><span class="rc-tx"><b>'+esc(n)+'</b><small><i></i>Sedang mengedit</small></span>';
  }
  function nameUI(after){after=typeof after==='function'?after:null;
    let o=document.getElementById('ovName');
    if(!o){
      o=document.createElement('div');o.className='ov';o.id='ovName';
      o.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mnm"><h3 id="mnm">Ganti nama pengguna</h3><p class="hint">Ditampilkan sebagai penanda pembuat perubahan, komentar, dan kehadiran.</p><label class="f"><span>Nama</span><input id="meName" maxlength="30" autocomplete="name" placeholder="Nama Anda"></label><p class="err" id="meErr" hidden></p><div class="acts acts-split"><div class="acts-grp"><button class="btn ghost" id="meWelcome" type="button">Halaman awal</button></div><div class="acts-grp acts-commit"><button class="btn ghost" data-close type="button">Batal</button><button class="btn" id="meSave" type="button">Simpan</button></div></div></div>';
      document.body.appendChild(o);
      const errEl=o.querySelector('#meErr');
      const saveMe=()=>{const v=o.querySelector('#meName').value.trim();if(!v){if(errEl){errEl.textContent='Silakan isi nama terlebih dahulu.';errEl.hidden=false}o.querySelector('#meName').focus();return}if(errEl)errEl.hidden=true;try{localStorage.setItem(ME,v);localStorage.setItem('rencala.welcomed.v1','1')}catch(e){}o.classList.remove('on');if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');if(typeof toast==='function')toast('Nama disimpan: '+v);const f=o._after;o._after=null;if(f)setTimeout(f,60)};
      o.querySelector('#meSave').onclick=saveMe;
      const wb=o.querySelector('#meWelcome');
      if(wb)wb.onclick=()=>{o.classList.remove('on');if(typeof window.rcOpenWelcome==='function')window.rcOpenWelcome()};
      o.querySelector('#meName').addEventListener('input',()=>{if(errEl)errEl.hidden=true});
      o.querySelector('#meName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveMe()}});
    }
    const errEl=o.querySelector('#meErr');if(errEl)errEl.hidden=true;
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
    if(!hdr){const box=document.getElementById('rcInfo');if(!box)return;hdr=document.createElement('div');hdr.className='rc-last';hdr.hidden=true;box.appendChild(hdr)}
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
    const hd=mt.closest('h3')||mt;
    by=document.createElement('small');by.className='rc-by';by.hidden=true;
    warnEl=document.createElement('div');warnEl.className='rc-warn';warnEl.hidden=true;
    hd.insertAdjacentElement('afterend',by);by.insertAdjacentElement('afterend',warnEl);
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
  const iso=()=>typeof fd==='function'&&typeof wibTodayMs==='function'?fd(wibTodayMs()):new Date().toISOString().slice(0,10);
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
      box.innerHTML='<div class="admin-empty">Log belum aktif di server. Jalankan migrasi di <b>supabase/migrations/</b> melalui Supabase SQL Editor, lalu muat ulang.</div>';
    }finally{LG.loading=false}
  }
  function decorAdmin(){
    document.querySelectorAll('.admin-table:not(.adm-log) tbody tr').forEach(tr=>{
      const act=tr.querySelector('.admin-actions');if(!act||act.querySelector('[data-admin-unlock],[data-admin-relock]'))return;
      const id=((tr.querySelector('.mut')||{}).textContent||'').split(' · ').pop().trim();
      if(!id||!S.projects.some(p=>p.id===id))return;
      act.insertAdjacentHTML('afterbegin','<button type="button" class="btn ghost" data-admin-relock="'+esc(id)+'">Kunci ulang</button>');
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

  /* --- timeline: ID rapi & bebas salah paham warna status (satu nomor unik, dipakai kolom Pred.) --- */
  const PHASE_COLS=['#3B5BDB','#0E7490','#6D28D9','#475569','#0369A1','#86198F'];
  function wbs(){
    const all=S.tasks.filter(t=>t.pid===S.cur).sort(byOrd),m={},byId={},nm={};let k=-1;
    all.forEach(t=>{byId[t.id]=t;if(t.type==='phase'){k++;m[t.id]=PHASE_COLS[k%PHASE_COLS.length];nm[t.id]=tr(t.title)}else if(t.parent&&m[t.parent])m[t.id]=m[t.parent]});
    document.querySelectorAll('.tl-left[data-id]').forEach(r=>{
      const t=byId[r.dataset.id],c=m[r.dataset.id],i=r.querySelector('.idc i');if(!i||!t)return;
      const isPh=t.type==='phase';
      r.style.boxShadow='';
      i.style.cssText='';
      i.classList.toggle('is-phase',isPh&&!!c);
      i.classList.toggle('is-child',!isPh&&!!c);
      i.classList.toggle('is-plain',!c);
      if(c)i.style.setProperty('--ph-c',c);
      else i.style.removeProperty('--ph-c');
      const full=keyOf(t);
      const pName=!isPh&&t.parent?nm[t.parent]:'';
      i.title=isPh?`Fase · ID ${t.num} (${full})`:`ID ${t.num} (${full})${pName?' · Fase: '+pName:''}`;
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
          if(lw>0&&ln.color){c.strokeStyle=hex(ln.color);c.lineWidth=lw;c.lineJoin='round';c.setLineDash(ln.dashType==='dash'?[lw*4,lw*3]:[]);c.stroke()}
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
    P.noStatus=!(expOpts&&expOpts.showStatus!==false);
    if(P.empty){toast('Tidak ada aktivitas yang cocok dengan kriteria ekspor.');return}
    if(P.lockedTarget){toast('Proyek "'+P.lockedTarget.name+'" sedang terkunci. Buka kuncinya dulu.');return}
    if(typeof window.setExpBtnBusy==='function')window.setExpBtnBusy(true,'Menyiapkan gambar…');
    try{
      P.noToday=!!(expOpts&&expOpts.noToday);
      P.tlStyle=expOpts&&expOpts.tlStyle==='report'?'report':'std';
      const ext=expOpts&&expOpts.imgType==='png'?'png':'jpg';
      const lyt=calcTimelineLayout(P),pres={sl:null,addSlide(){return this.sl=new Slide()}};if(P.tlStyle==='report')lyt.H=7.5;
      renderTimelineSlide(pres,P,{layout:lyt,pageLabel:'1'});
      const cv=await draw(13.33,lyt.H,pres.sl),blob=await new Promise(r=>cv.toBlob(r,ext==='png'?'image/png':'image/jpeg',.95)),fn='Timeline - '+(P.fileBase||safeName())+'.'+ext,
        dl=window.claude&&claude.use?await claude.use('downloads'):null;
      if(dl)await dl.save({filename:fn,data:blob});
      else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
      if(typeof window.setExpBtnBusy==='function')window.setExpBtnBusy(false);
      toast('Berhasil diunduh: '+fn);
    }catch(e){
      if(typeof window.setExpBtnBusy==='function')window.setExpBtnBusy(false);
      if(!(e&&e.code==='declined'))toast('Gagal mengekspor gambar. Silakan coba lagi.');
    }
  }
  window.rcRunPng=runPng;
})();

