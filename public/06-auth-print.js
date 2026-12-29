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
      catch(e2){throw new Error('Tidak dapat memverifikasi hak Admin. Pastikan migrasi di supabase/migrations/ sudah dijalankan di Supabase SQL Editor.')}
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
        if(revokeViews)toast('Opsi cabut otomatis memerlukan migrasi terbaru dari supabase/migrations/ di Supabase SQL Editor.');
      }else throw e0;
    }
    if(!r||r.ok!==true){
      if(nx==='listed'&&r&&(r.err==='badvis'||r.err==='bad_visibility'))throw new Error('Server belum mendukung opsi Terdaftar. Jalankan migrasi di supabase/migrations/ pada Supabase SQL Editor terlebih dulu.');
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
      ?'Opsi Terdaftar belum aktif di database. Jalankan migrasi di supabase/migrations/ pada Supabase SQL Editor dulu.'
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
  const b=(a,t,c,dis,tip)=>`<button type="button" class="btn ${c==null?'ghost':c}" data-pa="${a}" data-pid="${esc(p.id)}"${dis?' disabled':''}${tip?` title="${qa(tip)}"`:''}>${t}</button>`;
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
    ?`${l?`<button type="button" hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-unlock="${esc(p.id)}">Buka kunci</button>`:`<button type="button" hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-relock="${esc(p.id)}">Kunci ulang</button>`}${b('restore','Pulihkan','ghost',l,'Buka kunci dulu untuk memulihkan dari arsip')}<button type="button" class="btn ghost adm-more" data-adm-more="${esc(p.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Menu lainnya" title="Menu lainnya">⋯</button>`
    :`${l?`<button type="button" hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-unlock="${esc(p.id)}">Buka kunci</button>`:''}${b('info','Info','ghost',l,'Buka kunci dulu untuk mengubah info')}${par?'':b('dup','Duplikat','ghost',l,'Buka kunci dulu untuk menduplikat')}${l?'':`<button type="button" hidden class="adm-hid" tabindex="-1" aria-hidden="true" data-admin-relock="${esc(p.id)}">Kunci ulang</button>`}<button type="button" class="btn ghost adm-more" data-adm-more="${esc(p.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Menu lainnya" title="Menu lainnya">⋯</button>`;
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
  $('#view').innerHTML=`<div class="admin-wrap"><div class="admin-head"><div><h2>Admin Control Center</h2></div><span class="admin-user">${esc(ADMIN_EMAIL)} · Super Admin</span><button type="button" class="btn ghost" id="adminLogout">Keluar</button></div><div class="admin-kpis"><div class="admin-kpi"><small>Proyek aktif</small><strong>${ps.length}</strong><div class="mut" style="font-size:11.5px;margin-top:3px">${parents} Parent · ${children} Child · ${solo} Tunggal</div></div><div class="admin-kpi"><small>Diarsipkan</small><strong>${archP.length}</strong><div class="mut" style="font-size:11.5px;margin-top:3px">Khusus kelola Admin</div></div><div class="admin-kpi"><small>Proyek terkunci</small><strong>${locked}</strong></div></div><section class="admin-panel"><div class="adm-phead"><h3 style="margin:0">${ADM_TAB==='arch'?'Arsip proyek':'Kelola proyek'}</h3><div class="adm-scope" role="tablist" aria-label="Menu proyek Admin"><button type="button" data-adm-tab="active" role="tab" aria-selected="${ADM_TAB==='active'}" class="${ADM_TAB==='active'?'on':''}">Aktif <b>${ps.length}</b></button><button type="button" data-adm-tab="arch" role="tab" aria-selected="${ADM_TAB==='arch'}" class="${ADM_TAB==='arch'?'on':''}">Arsip <b>${archP.length}</b></button></div><span style="flex:1"></span><input id="admQ" type="search" class="adm-search" placeholder="Cari proyek, ID, atau CR…" aria-label="Cari proyek" value="${esc(ADMQ)}" autocomplete="off"></div><div style="overflow:auto"><table class="admin-table adm-projs"><thead><tr><th>Proyek</th><th>Info</th><th>Akses</th><th style="text-align:right">Tindakan</th></tr></thead><tbody id="admRows">${admRows()}</tbody></table></div></section><details class="admin-panel adm-guide"><summary>Panduan Admin</summary><div class="adm-gd">
<div class="adm-gc"><h4>Masuk &amp; sesi</h4><ul><li>Masuk lewat <strong>Pengaturan → Admin</strong>.</li><li>Sesi berlaku maksimal 12 jam di tab aktif dan berakhir otomatis setelah 30 menit tanpa aktivitas.</li><li>Tombol <strong>Keluar</strong> mengakhiri sesi di server.</li></ul></div>
<div class="adm-gc"><h4>Visibilitas &amp; akses lihat</h4><ul><li><strong>Privat:</strong> tersembunyi dari Cari cepat, khusus pemilik akses, pemegang kode, atau Admin. Saat kembali ke Privat, tersedia opsi mencabut akses lihat lama.</li><li><strong>Terdaftar:</strong> nama &amp; key tampil di Cari cepat; isi tetap terlindungi dan pengguna bisa kirim <em>Minta akses lihat</em> (dengan alasan opsional maks. 160 karakter).</li><li><strong>Publik:</strong> langsung dapat dibuka siapa saja dalam mode baca saja (cocok untuk proyek contoh).</li></ul></div>
<div class="adm-gc"><h4>Kode akses, Password &amp; Link Share</h4><ul><li><strong>Kode akses (5–6 karakter):</strong> dikelola di kolom <strong>Akses</strong> (<strong>Salin</strong>, <strong>↻ / + Buat</strong>, <strong>×</strong>) untuk mode lihat saja; membuat kode baru menonaktifkan kode lama.</li><li><strong>Password proyek:</strong> mengunci isi proyek di server. <strong>Buka kunci</strong> menghapus password; <strong>Kunci ulang</strong> membuat password baru (salah 8× dikunci sementara 15 menit).</li><li><strong>Link Share:</strong> dari menu <strong>⋯ → Kelola link share</strong>, buat tautan berbagi dengan label, tab awal, dan masa berlaku (7 hari–tanpa batas).</li></ul></div>
<div class="adm-gc"><h4>Kelola proyek &amp; Arsip</h4><ul><li>Parent &amp; Child Project tampil berkelompok. Klik <strong>▾/▸</strong> untuk melipat atau membuka Child Project.</li><li>Hanya <strong>Admin</strong> yang dapat mengarsipkan atau memulihkan proyek (baik dari tab <strong>Arsip</strong> di sini maupun menu <strong>Aksi</strong> di dalam proyek).</li><li>Menu <strong>⋯</strong> berisi ubah Key, link share, visibilitas, buka/kunci ulang, arsip/pulihkan, dan hapus permanen.</li></ul></div>
<div class="adm-gc"><h4>Persetujuan</h4><ul><li><strong>Persetujuan editor:</strong> setujui, tolak, atau cabut akses edit per proyek.</li><li><strong>Permintaan akses lihat:</strong> tinjau nama dan alasan pemohon dari proyek <em>Terdaftar</em>.</li><li><strong>Permintaan hapus:</strong> setujui atau tolak pengajuan hapus dari non-admin.</li></ul></div>
<div class="adm-gc"><h4>Riwayat, versi &amp; cadangan data</h4><ul><li><strong>Aksi → Riwayat &amp; Versi:</strong> terdiri dari <strong>Catatan perubahan</strong> (log siapa mengubah apa), <strong>Autosave server</strong> (30 simpanan otomatis terakhir — klik <strong>Pulihkan</strong> dua kali untuk balik), dan <strong>Simpan versi manual</strong>.</li><li><strong>Pengaturan → Cadangkan data / Pulihkan data:</strong> ekspor dan impor semua proyek dalam format JSON (disarankan sebelum ubah massal atau deploy).</li><li><strong>Pengaturan → Cadangan otomatis:</strong> salinan harian di browser (7 hari terakhir, tiap 20 menit). Pastikan indikator simpan berwarna hijau sebelum deploy versi baru.</li></ul></div>
<div class="adm-gc"><h4>Log aktivitas</h4><ul><li>Mencatat aktivitas login, buka kunci, perubahan proyek, dan penghapusan permanen.</li></ul></div>
</div></details></div>`;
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
const PPT_SRC=['/pptxgen.bundle.js'];   // pptxgenjs 4.0.1, disimpan di repo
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
    const col=ph?'#0F172A':late?'#C9372C':SC[st];
    const x=pctX(f.s),w=pctW(f.s,f.e);
    const bar=ms
      ?`<div class="pr-g-ms" style="left:${x}%;background:${col}"></div>`
      :`<div class="pr-g-bar" style="left:${x}%;width:${w}%;background:${col}"><i style="width:${f.p}%"></i></div>`;
    const BB=(c.bls||[]).find(b=>b.id===c.bsel),bm=BB&&!ph&&BB.m[t.id];
    let base='';
    if(bm){const bs=pd(bm[0]),be=pd(bm[1]),cls=f.e>be?' late':'';
      base=ms?`<div class="pr-g-bl ms${cls}" style="left:${pctX(bs)}%"></div>`:`<div class="pr-g-bl${cls}" style="left:${pctX(bs)}%;width:${pctW(bs,be)}%"></div>`}
    return `<div class="pr-g-row${ph?' ph':''}"><div class="pr-g-lbl" title="${esc(t.title)}">${esc(c.key+'-'+t.num)} ${esc(tr(t.title))}</div><div class="pr-g-trk">${bar}${base}<div class="pr-today" style="left:${todayP}%"></div></div></div>`;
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
    ${all.length?`<div class="pr-sec-t">Gantt Chart (${per})${(c.bls||[]).some(b=>b.id===c.bsel)?' · kotak putus-putus = baseline':''}</div><div class="pr-gantt"><div class="pr-g-row hd"><div class="pr-g-lbl">Aktivitas</div><div class="pr-g-trk"><span>${dmy(sA)}</span><span>${dmy(Math.round((sA+eB)/2))}</span><span>${dmy(eB)}</span></div></div>${gRows}</div>`:''}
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
        const col=ph?'#0F172A':late?'#C9372C':SC[stt];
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
  show('addTask',pj&&!lk&&!par);
  show('addChildBtn',pj&&!ch&&!lk);
  show('backParentBtn',pj&&ch);
  show('infoProj',pj);show('dupProj',pj&&!par);
  show('archProj',pj&&!lk&&(typeof isArchAdmin==='function'&&isArchAdmin()));
  show('tplAddBtn',pj&&!lk&&!par&&(!window.ROLE||window.ROLE.canEdit(S.cur)));
  show('rcSaveTplBtn',pj&&!lk&&!par);
  show('logBtn',pj&&!lk&&!par);
  show('verBtn',(v==='dash'||v==='timeline')&&!lk&&!par);
  show('delProj',pj&&!lk);
  show('dlExport',pj&&!lk);
  show('shareBtn',pj&&!!AUTH.admin()&&!AUTH.adminExpired());
  if(!pj)['pwBtn','lockNowBtn','lkChip','moreBtn'].forEach(i=>show(i,false));
  syncHeaderSections();
}
function syncChrome(){
  syncToolbar();
}
{
  try{document.body.classList.toggle('side-min',(localStorage.getItem('rencala.sideMin')||'1')!=='0')}catch(_){}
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
  $('#shareBtn').onclick=()=>{if(typeof window.openAdmShare==='function')window.openAdmShare(S.cur)};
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
    if(isMobDrawer()&&e.target.closest('button')&&!e.target.closest('summary,[data-sidetog],#sideMinBtn'))setTimeout(()=>setDrawer(false),0)});
}

try{render()}catch(e){console.warn('[rencala] initial render fallback',e);try{S.view='home';render()}catch(e2){console.error('[rencala] render failed',e2)}}
if(typeof window.__rcBootDone==='function')window.__rcBootDone();
else document.body.classList.remove('app-booting');
cloudLoad();

