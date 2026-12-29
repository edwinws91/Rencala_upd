
/* ======================================================================
   [25] Arsip Proyek (Admin) & Cari Cepat
   ====================================================================== */
window.bnScope='active';
window.__sideArchOpen=false;

function isArch(p){return !!(p&&p.archived)}
function isArchAdmin(){
  try{
    if(typeof AUTH!=='undefined'&&typeof AUTH.admin==='function'&&AUTH.admin()&&!(typeof AUTH.adminExpired==='function'&&AUTH.adminExpired()))return true;
    if(typeof ROLE!=='undefined'&&ROLE.state&&ROLE.state.loaded&&ROLE.state.admin===true)return true;
    if(typeof ADMIN_SESSION!=='undefined'&&ADMIN_SESSION)return true;
  }catch(_){}
  return false;
}
function markDirtyArch(p){
  try{if(typeof markDirty==='function'&&p&&p.id)markDirty(p.id)}catch(_){}
}
async function toggleArchiveProject(pid,forceRestore){
  const p=S.projects.find(x=>x.id===pid&&!x.ph);
  if(!p)return;
  if(!isArchAdmin())return toast('Hanya Admin yang dapat mengarsipkan atau memulihkan proyek.');
  const l=LK[p.id];
  if(l&&l.locked&&!l.ok)return toast('Buka password proyek terlebih dahulu sebelum mengarsipkan atau memulihkan.');
  const restoring=typeof forceRestore==='boolean'?forceRestore:isArch(p);
  const kids=isParent(p)?childrenOf(p.id).filter(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok)):[];
  if(!restoring){
    const msg=kids.length
      ?`"${p.name}" dan ${kids.length} Child Project di dalamnya akan dipindahkan ke Arsip. Hanya Admin yang bisa memulihkannya kembali.`
      :`"${p.name}" akan dipindahkan ke Arsip dan disembunyikan dari daftar proyek aktif & ringkasan Beranda. Hanya Admin yang bisa memulihkannya kembali.`;
    const ok=await rcConfirm('Arsipkan proyek?',msg,'Arsipkan',false);
    if(!ok)return;
    const ts=Date.now();
    p.archived=true;p.archAt=ts;markDirtyArch(p);
    kids.forEach(c=>{c.archived=true;c.archAt=ts;markDirtyArch(c)});
    window.__sideArchOpen=true;
    render();
    toast(`"${p.name}" dipindahkan ke Arsip.`);
  }else{
    p.archived=false;delete p.archAt;markDirtyArch(p);
    const par=parentOf(p);
    if(par&&par.archived){par.archived=false;delete par.archAt;markDirtyArch(par)}
    kids.forEach(c=>{if(c.archived){c.archived=false;delete c.archAt;markDirtyArch(c)}});
    render();
    toast(`"${p.name}" dipulihkan ke proyek aktif.`);
  }
}

/* --- Cari Cepat & Status Permintaan Akses di Beranda --- */
let GS_TYPE='all',GS_ITEMS=[],GS_IDX=-1;
let DIR_CACHE=[],DIR_TS=0,DIR_BUSY=false,DIR_ERR404=false,VR_CUR=null;
let VR_MINE=[],VR_MINE_TS=0,VR_MINE_BUSY=false,VR_MINE_404=false;
const VR_DISMISS_KEY='rencala.vrDismissed';
const GS_LOCK_SVG='<svg class="gs-lock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/></svg>';
function getVrDismiss(){try{return JSON.parse(localStorage.getItem(VR_DISMISS_KEY)||'{}')||{}}catch(_){return{}}}
function setVrDismiss(m){try{localStorage.setItem(VR_DISMISS_KEY,JSON.stringify(m||{}))}catch(_){}}
window.rcInvalidateDir=()=>{DIR_TS=0;DIR_ERR404=false;VR_MINE_TS=0;VR_MINE_404=false};
function vrSig(r){return (r.status||'')+'|'+(r.decided_at||r.requested_at||'')}
function renderVrHomeBar(){
  const bar=document.getElementById('vrHomeBar');if(!bar)return;
  if(!VR_MINE.length){bar.hidden=true;bar.innerHTML='';return}
  const dis=getVrDismiss();
  const isAdm=(()=>{try{return !!(typeof isArchAdmin==='function'&&isArchAdmin())}catch(_){return false}})();
  if(isAdm){bar.hidden=true;bar.innerHTML='';return}
  const dirMap=new Map(DIR_CACHE.map(d=>[d.id,d]));
  const items=VR_MINE.filter(r=>{
    if(!r||!r.project_id)return false;
    if(r.status==='pending')return true;
    return dis[r.project_id]!==vrSig(r);
  });
  if(!items.length){bar.hidden=true;bar.innerHTML='';return}
  const nPend=items.filter(x=>x.status==='pending').length;
  const nApp=items.filter(x=>x.status==='approved').length;
  const sum=[nPend?`${nPend} menunggu`:'',nApp?`${nApp} disetujui`:''].filter(Boolean).join(' · ');
  const chips=items.slice(0,6).map(r=>{
    const p=S.projects.find(x=>x.id===r.project_id);
    const d=dirMap.get(r.project_id);
    const nm=r.project_name||(p&&p.name)||(d&&d.name)||r.project_id;
    const ky=r.project_key||(p&&p.key)||(d&&d.key)||'';
    const label=ky?`${nm} [${ky}]`:nm;
    const stTxt=r.status==='pending'?'Menunggu':r.status==='approved'?'Disetujui':r.status==='rejected'?'Ditolak':'Dicabut';
    const act=r.status==='approved'&&p
      ?`<button type="button" class="vr-hchip-act" data-vr-open="${esc(r.project_id)}">Buka</button>`
      :r.status!=='approved'&&d
        ?`<button type="button" class="vr-hchip-act" data-vr-find="${esc(nm)}">${r.status==='pending'?'Lihat':'Ajukan lagi'}</button>`
        :'';
    const cls=r.status==='approved'?'approved':r.status==='pending'?'pending':r.status==='revoked'?'revoked':'rejected';
    const xBtn=r.status!=='pending'?`<button type="button" class="vr-hchip-x" data-vr-dismiss="${esc(r.project_id)}" aria-label="Tutup notifikasi ${esc(nm)}" title="Tutup">×</button>`:'';
    return `<span class="vr-hchip ${cls}"><span class="vr-hchip-t" title="${esc(label)}">${esc(label)}</span><span class="vr-hchip-s">· ${stTxt}</span>${act}${xBtn}</span>`;
  }).join('');
  bar.innerHTML=`<span class="vr-hbar-lbl">Permintaan akses${sum?` <small class="mut" style="font-weight:600">(${sum})</small>`:''}:</span>${chips}`;
  bar.hidden=false;
}
window.rcRenderVrHome=()=>{renderVrHomeBar();loadVrMine(false)};
async function loadVrMine(force){
  if(typeof SB_ON==='undefined'||!SB_ON||typeof rpc!=='function')return VR_MINE;
  const now=Date.now();
  if(!force&&VR_MINE_BUSY)return VR_MINE;
  if(!force&&VR_MINE_404&&(now-VR_MINE_TS)<60000)return VR_MINE;
  if(!force&&VR_MINE_TS&&(now-VR_MINE_TS)<20000)return VR_MINE;
  VR_MINE_BUSY=true;
  try{
    const prevPend=new Set(VR_MINE.filter(r=>r&&r.status==='pending').map(r=>r.project_id));
    const rows=await rpc('view_access_mine',{});
    VR_MINE_404=false;VR_MINE_TS=Date.now();
    VR_MINE=Array.isArray(rows)?rows.filter(r=>r&&r.project_id):[];
    const newlyApproved=VR_MINE.some(r=>r.status==='approved'&&prevPend.has(r.project_id)&&!(S.projects||[]).some(p=>p.id===r.project_id));
    if(newlyApproved&&typeof cloudLoad==='function'){
      await cloudLoad();
      if(window.ROLE&&typeof ROLE.load==='function')await ROLE.load();
      render();
      toast('Permintaan akses lihat disetujui. Proyek ditambahkan ke Proyek Anda.');
    }else{
      renderVrHomeBar();
    }
  }catch(e){
    VR_MINE_TS=Date.now();
    if(e&&/404/.test(String(e.message||'')))VR_MINE_404=true;
  }finally{VR_MINE_BUSY=false}
  return VR_MINE;
}
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  const op=t.closest('[data-vr-open]');
  if(op){const id=op.dataset.vrOpen;if(S.projects.some(p=>p.id===id)){S.cur=id;RESET=1;S.view='dash';render()}return}
  const fd=t.closest('[data-vr-find]');
  if(fd){openGlobalSearch(fd.dataset.vrFind||'');return}
  const dx=t.closest('[data-vr-dismiss]');
  if(dx){
    const id=dx.dataset.vrDismiss,row=VR_MINE.find(r=>r.project_id===id);
    if(row){const m=getVrDismiss();m[id]=vrSig(row);setVrDismiss(m)}
    renderVrHomeBar();
  }
});
async function loadDir(force){
  if(typeof SB_ON==='undefined'||!SB_ON||typeof rpc!=='function')return DIR_CACHE;
  const now=Date.now();
  if(!force&&DIR_BUSY)return DIR_CACHE;
  if(!force&&DIR_ERR404&&(now-DIR_TS)<60000)return DIR_CACHE;
  if(!force&&DIR_TS&&(now-DIR_TS)<20000)return DIR_CACHE;
  DIR_BUSY=true;
  try{
    const prevPending=DIR_CACHE.filter(d=>d&&d.req_status==='pending').map(d=>d.id);
    const rows=await rpc('proj_directory',{});
    DIR_ERR404=false;DIR_TS=Date.now();
    DIR_CACHE=Array.isArray(rows)?rows.filter(r=>r&&r.id&&r.id!=='__settings'):[];
    const nextIds=new Set(DIR_CACHE.map(d=>d.id));
    const vanished=prevPending.filter(id=>!nextIds.has(id)&&!(S.projects||[]).some(p=>p.id===id));
    if(vanished.length){
      try{
        const mine=await rpc('view_access_mine',{});
        if(Array.isArray(mine)){VR_MINE=mine;VR_MINE_TS=Date.now()}
        const approvedNow=Array.isArray(mine)&&mine.some(m=>vanished.includes(m.project_id)&&m.status==='approved');
        if(approvedNow&&typeof cloudLoad==='function'){
          await cloudLoad();
          if(window.ROLE&&typeof ROLE.load==='function')await ROLE.load();
          render();
          toast('Permintaan akses lihat disetujui. Proyek ditambahkan ke Proyek Anda.');
        }else{
          renderVrHomeBar();
        }
      }catch(_){}
    }
    const ov=document.getElementById('ovGlobalSearch');
    if(ov&&ov.classList.contains('on'))runGlobalSearch();
  }catch(e){
    DIR_TS=Date.now();
    if(e&&/404/.test(String(e.message||'')))DIR_ERR404=true;
  }finally{DIR_BUSY=false}
  return DIR_CACHE;
}
function dirItemsFiltered(projects){
  const own=new Set(projects.map(p=>p.id));
  (S.projects||[]).forEach(p=>{if(!p.ph)own.add(p.id)});
  return DIR_CACHE.filter(d=>d&&d.id&&!own.has(d.id)&&d.req_status!=='approved');
}
function openViewReqModal(it){
  const ov=document.getElementById('ovViewReq');if(!ov||!it)return;
  VR_CUR=it;
  const info=document.getElementById('vrInfo'),inp=document.getElementById('vrName'),note=document.getElementById('vrNote'),err=document.getElementById('vrErr');
  const label=it.key?`${it.title} [${it.key}]`:it.title;
  if(info)info.textContent=it.reqStatus==='pending'
    ?`Permintaan akses lihat untuk "${label}" sedang menunggu persetujuan Admin. Anda bisa memperbarui nama atau catatan bila perlu.`
    :`Ajukan permintaan akses lihat untuk proyek "${label}" kepada Admin. Setelah disetujui, proyek akan muncul di Proyek Anda (baca saja).`;
  let nm='';try{nm=(localStorage.getItem('rencala.me')||'').trim()}catch(e){}
  if(inp)inp.value=nm;
  if(note){
    const prev=VR_MINE.find(r=>r.project_id===it.pid);
    note.value=(prev&&prev.note)||'';
  }
  if(err)err.textContent='';
  ov.classList.add('on');
  setTimeout(()=>{if(inp&&!inp.value)inp.focus();else if(note)note.focus()},30);
}
if(document.getElementById('vrGo')){
  document.getElementById('vrGo').addEventListener('click',async()=>{
    const it=VR_CUR,inp=document.getElementById('vrName'),noteEl=document.getElementById('vrNote'),err=document.getElementById('vrErr'),btn=document.getElementById('vrGo');
    if(!it||!inp||btn.disabled)return;
    const nm=inp.value.trim();
    const note=noteEl?noteEl.value.trim().slice(0,160):'';
    if(nm.length<2){err.textContent='Isi nama Anda (minimal 2 huruf) agar admin mengenali Anda.';return}
    btn.disabled=true;err.textContent='';
    try{
      let r;
      try{
        r=await rpc('view_access_request',{p_project:it.pid,p_name:nm,p_note:note});
      }catch(e0){
        if(e0&&/404/.test(String(e0.message||''))){
          r=await rpc('view_access_request',{p_project:it.pid,p_name:nm});
        }else throw e0;
      }
      if(!r||r.ok!==true){
        err.textContent=r&&r.err==='notfound'?'Proyek tidak ditemukan di server.'
          :r&&r.err==='notlisted'?'Proyek ini sudah tidak lagi berstatus Terdaftar.'
          :r&&r.err==='name'?'Nama harus 2 sampai 40 huruf.'
          :r&&r.err==='auth'?'Perangkat belum punya identitas. Muat ulang halaman lalu coba lagi.'
          :'Permintaan gagal dikirim.';
        return;
      }
      try{localStorage.setItem('rencala.me',nm)}catch(e){}
      if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');
      const hit=DIR_CACHE.find(d=>d.id===it.pid);
      if(hit)hit.req_status=r.status||'pending';
      const mineRow={project_id:it.pid,project_name:it.title,project_key:it.key||'',status:r.status||'pending',note,requested_at:new Date().toISOString()};
      const mi=VR_MINE.findIndex(x=>x.project_id===it.pid);
      if(mi>=0)VR_MINE[mi]=Object.assign({},VR_MINE[mi],mineRow);else VR_MINE.unshift(mineRow);
      VR_MINE_TS=0;
      renderVrHomeBar();
      closeAll();
      if(r.status==='approved'){
        toast('Akses lihat Anda sudah disetujui. Memuat proyek…');
        DIR_TS=0;
        if(typeof cloudLoad==='function'&&typeof SB_ON!=='undefined'&&SB_ON){await cloudLoad();if(window.ROLE&&typeof ROLE.load==='function')await ROLE.load();render()}
      }else{
        toast('Permintaan akses lihat terkirim. Tunggu persetujuan admin.');
      }
    }catch(e){
      const msg=(e&&e.message)||'error';
      err.textContent=/404/.test(msg)
        ?'Fitur permintaan akses belum aktif di Supabase. Jalankan migrasi di supabase/migrations/ pada Supabase SQL Editor dulu.'
        :'Tidak dapat menghubungi server ('+msg+').';
    }finally{btn.disabled=false}
  });
}
if(document.getElementById('vrName')){
  document.getElementById('vrName').addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();document.getElementById('vrGo')?.click()}
  });
}
function gsEscReg(s){return String(s||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function gsHi(text,q){
  const raw=String(text||'');
  if(!q)return esc(raw);
  const re=new RegExp('('+gsEscReg(q)+')','ig');
  return raw.split(re).map((part,i)=>i%2===1?`<mark>${esc(part)}</mark>`:esc(part)).join('');
}
function openGlobalSearch(initialQ){
  const ov=document.getElementById('ovGlobalSearch'),inp=document.getElementById('gsInput');
  if(!ov||!inp)return;
  if(typeof closeAll==='function')closeAll();
  const hasArch=S.projects.some(p=>!p.ph&&p.archived);
  const aw=document.getElementById('gsArchWrap');
  if(aw)aw.hidden=!hasArch;
  ov.classList.add('on');
  if(typeof initialQ==='string')inp.value=initialQ;
  runGlobalSearch();
  loadDir(false);
  setTimeout(()=>{inp.focus();inp.select()},0);
}
function runGlobalSearch(){
  const inp=document.getElementById('gsInput'),res=document.getElementById('gsRes'),meta=document.getElementById('gsMeta');
  const hasArch=S.projects.some(p=>!p.ph&&p.archived);
  const aw=document.getElementById('gsArchWrap');
  if(aw)aw.hidden=!hasArch;
  const incArch=hasArch&&document.getElementById('gsIncArch')?.checked!==false;
  if(!inp||!res||!meta)return;
  const q=inp.value.trim();
  const ql=q.toLowerCase();
  const projects=S.projects.filter(p=>!p.ph&&(incArch||!p.archived));
  const lockedCnt=projects.filter(p=>LK[p.id]&&LK[p.id].locked&&!LK[p.id].ok).length;
  const dirAll=dirItemsFiltered(projects);
  GS_ITEMS=[];GS_IDX=-1;

  if(!q){
    if(GS_TYPE==='task'||GS_TYPE==='risk'){
      const lbl=GS_TYPE==='task'?'aktivitas atau milestone':'risiko atau isu';
      res.innerHTML=`<div class="gs-empty">Ketik kata kunci untuk mulai mencari ${lbl} di ${projects.length-lockedCnt} proyek Anda.</div>`;
      meta.textContent=`Filter: ${GS_TYPE==='task'?'Aktivitas':'Risiko & isu'} · ${projects.length-lockedCnt} proyek siap dicari`;
      return;
    }
    const rec=(S.recent||[]).map(id=>projects.find(p=>p.id===id)).filter(Boolean).slice(0,5);
    const list=rec.length?rec:projects.slice(0,6);
    const parts=[];
    if(list.length){
      parts.push(`<div class="gs-grp">Proyek Anda</div>`);
      list.forEach(p=>{
        const it={kind:'proj',pid:p.id,p,title:p.name,sub:[p.key,p.projectId,p.crId].filter(Boolean).join(' · ')||(isParent(p)?'Parent Project':'Proyek'),arch:!!p.archived};
        const idx=GS_ITEMS.length;GS_ITEMS.push(it);parts.push(gsItemHTML(it,idx,''));
      });
    }
    if((GS_TYPE==='all'||GS_TYPE==='proj')&&dirAll.length){
      const shownD=dirAll.slice(0,4);
      parts.push(`<div class="gs-grp gs-grp-lock">${GS_LOCK_SVG}<span>Proyek lain (perlu izin) · ${dirAll.length}</span></div>`);
      shownD.forEach(d=>{
        const it={kind:'dir',pid:d.id,key:d.key||'',color:d.color||'#64748B',title:d.name||d.id,sub:[d.key||'Proyek terdaftar','Akses terbatas · hanya nama & key'].filter(Boolean).join(' · '),reqStatus:d.req_status||''};
        const idx=GS_ITEMS.length;GS_ITEMS.push(it);parts.push(gsItemHTML(it,idx,''));
      });
    }
    if(GS_ITEMS.length){
      GS_IDX=0;
      res.innerHTML=parts.join('');
      res.querySelector('[data-gs-idx="0"]')?.classList.add('act');
    }else{
      res.innerHTML=`<div class="gs-empty">Belum ada proyek yang dapat dicari.</div>`;
    }
    meta.textContent=`${projects.length-lockedCnt} proyek Anda${lockedCnt?' · '+lockedCnt+' terkunci password':''}${dirAll.length?' · '+dirAll.length+' proyek lain (perlu izin)':''}`;
    return;
  }

  const hitsP=[],hitsT=[],hitsR=[],hitsD=[];
  projects.forEach(p=>{
    const locked=!!(LK[p.id]&&LK[p.id].locked&&!LK[p.id].ok);
    const par=parentOf(p);
    if(GS_TYPE==='all'||GS_TYPE==='proj'){
      const hay=[p.name,p.key,p.projectId,p.crId,p.desc,p.notes,par&&par.name].filter(Boolean).join(' ').toLowerCase();
      if(hay.includes(ql)){
        hitsP.push({kind:'proj',pid:p.id,p,title:p.name,sub:[p.key,p.projectId,p.crId,par&&('Induk: '+par.name)].filter(Boolean).join(' · ')||'Proyek',arch:!!p.archived,locked});
      }
    }
    if(locked)return;
    if(GS_TYPE==='all'||GS_TYPE==='task'){
      const pts=S.tasks.filter(t=>t.pid===p.id);
      pts.forEach(t=>{
        const code=(p.key||'PRJ')+'-'+t.num;
        const hay=[code,t.title,t.note,t.pred].filter(Boolean).join(' ').toLowerCase();
        if(hay.includes(ql)){
          hitsT.push({kind:'task',pid:p.id,tid:t.id,p,t,code,title:t.title,sub:[code,p.name,t.type==='milestone'?'Milestone':t.type==='phase'?'Fase':''].filter(Boolean).join(' · '),stat:t.stat,arch:!!p.archived});
        }
      });
    }
    if(GS_TYPE==='all'||GS_TYPE==='risk'){
      (p.risks||[]).forEach(r=>{
        const tk=r.tk?S.tasks.find(x=>x.id===r.tk):null;
        const tkCode=tk?((p.key||'PRJ')+'-'+tk.num):'';
        const hay=[r.t,r.a,tkCode,tk&&tk.title].filter(Boolean).join(' ').toLowerCase();
        if(hay.includes(ql)){
          hitsR.push({kind:'risk',pid:p.id,rid:r.id,p,r,title:r.t,sub:[p.name,tkCode&&('Terkait: '+tkCode),r.a].filter(Boolean).join(' · '),imp:r.i,done:r.s==='done',arch:!!p.archived});
        }
      });
    }
  });
  if(GS_TYPE==='all'||GS_TYPE==='proj'){
    dirAll.forEach(d=>{
      const hay=[d.name,d.key].filter(Boolean).join(' ').toLowerCase();
      if(hay.includes(ql)){
        hitsD.push({kind:'dir',pid:d.id,key:d.key||'',color:d.color||'#64748B',title:d.name||d.id,sub:[d.key||'Proyek terdaftar','Akses terbatas · hanya nama & key'].filter(Boolean).join(' · '),reqStatus:d.req_status||''});
      }
    });
  }

  const cap=25;
  const gP=hitsP.slice(0,cap),gT=hitsT.slice(0,cap),gR=hitsR.slice(0,cap),gD=hitsD.slice(0,cap);
  const parts=[];
  if(gP.length){
    parts.push(`<div class="gs-grp">Proyek Anda · ${hitsP.length}</div>`);
    gP.forEach(it=>{const idx=GS_ITEMS.length;GS_ITEMS.push(it);parts.push(gsItemHTML(it,idx,q))});
  }
  if(gT.length){
    parts.push(`<div class="gs-grp">Aktivitas &amp; Milestone · ${hitsT.length}</div>`);
    gT.forEach(it=>{const idx=GS_ITEMS.length;GS_ITEMS.push(it);parts.push(gsItemHTML(it,idx,q))});
  }
  if(gR.length){
    parts.push(`<div class="gs-grp">Risiko &amp; Isu · ${hitsR.length}</div>`);
    gR.forEach(it=>{const idx=GS_ITEMS.length;GS_ITEMS.push(it);parts.push(gsItemHTML(it,idx,q))});
  }
  if(gD.length){
    parts.push(`<div class="gs-grp gs-grp-lock">${GS_LOCK_SVG}<span>Proyek lain (perlu izin) · ${hitsD.length}</span></div>`);
    gD.forEach(it=>{const idx=GS_ITEMS.length;GS_ITEMS.push(it);parts.push(gsItemHTML(it,idx,q))});
  }
  if(!GS_ITEMS.length){
    res.innerHTML=`<div class="gs-empty">Tidak ditemukan hasil untuk “<b>${esc(q)}</b>”.${hasArch&&!incArch?'<br>Coba centang “Termasuk arsip”.':''}</div>`;
  }else{
    GS_IDX=0;
    res.innerHTML=parts.join('');
    res.querySelector('[data-gs-idx="0"]')?.classList.add('act');
  }
  const total=hitsP.length+hitsT.length+hitsR.length+hitsD.length;
  meta.textContent=`${total} hasil${hitsD.length?' ('+hitsD.length+' perlu izin)':''} di ${projects.length-lockedCnt} proyek Anda${total>GS_ITEMS.length?' · tampil '+GS_ITEMS.length+' teratas':''}`;
}
function gsItemHTML(it,idx,q){
  if(it.kind==='dir'){
    const st=it.reqStatus||'';
    const ico=(it.key||'P').slice(0,2).toUpperCase();
    const badge=st==='pending'
      ?`<span class="gs-req-btn wait">Menunggu</span>`
      :st==='rejected'||st==='revoked'
        ?`<span class="gs-req-btn rej">Ajukan lagi</span>`
        :`<span class="gs-req-btn">Minta akses</span>`;
    return `<button type="button" class="gs-item gs-locked" role="option" data-gs-idx="${idx}">
      <span class="gs-ico" style="background:${esc(it.color||'#64748B')}">${esc(ico)}</span>
      <span class="gs-body">
        <div class="gs-title" style="display:flex;align-items:center;gap:5px">${GS_LOCK_SVG}<span>${gsHi(it.title,q)}</span></div>
        <div class="gs-sub">${gsHi(it.sub,q)}</div>
      </span>
      <span class="gs-meta">${badge}</span>
    </button>`;
  }
  const isP=it.kind==='proj',isR=it.kind==='risk';
  const rc=isR?(RK_I[it.imp]||RK_I.sedang):null;
  const icoStyle=isR?`background:${rc[2]};color:${rc[1]}`:isP?`background:${it.p.color||'#1D4ED8'}`:`background:#EFF6FF;color:#1D4ED8`;
  const ico=isP?(it.p.key||'P').slice(0,2):it.kind==='task'?(it.t.type==='milestone'?'◆':it.t.type==='phase'?'▤':'≡'):'▲';
  const tags=[];
  if(it.arch)tags.push(`<span class="arch-tag">Arsip</span>`);
  if(it.locked)tags.push(`<span class="rkc" style="color:#475569;background:#F1F5F9">Terkunci</span>`);
  if(it.kind==='task'&&it.stat)tags.push(`<span class="sx" data-st="${esc(it.stat)}" style="font-size:12px">${esc(ST[it.stat]||it.stat)}</span>`);
  if(isR)tags.push(`<span class="rkc" style="color:${rc[1]};background:${rc[2]}">${esc(it.done?'Selesai':rc[0])}</span>`);
  return `<button type="button" class="gs-item" role="option" data-gs-idx="${idx}">
    <span class="gs-ico${isP?'':' soft'}" style="${icoStyle}">${esc(ico)}</span>
    <span class="gs-body">
      <div class="gs-title">${gsHi(it.title,q)}</div>
      <div class="gs-sub">${gsHi(it.sub,q)}</div>
    </span>
    <span class="gs-meta">${tags.join('')}<span class="gs-enter" aria-hidden="true">↵</span></span>
  </button>`;
}
function gsSelectItem(idx){
  const it=GS_ITEMS[idx];if(!it)return;
  const ov=document.getElementById('ovGlobalSearch');
  if(ov)ov.classList.remove('on');
  if(it.kind==='dir'){
    openViewReqModal(it);
  }else if(it.kind==='proj'){
    S.cur=it.pid;RESET=1;S.view='dash';render();
  }else if(it.kind==='task'){
    if(typeof gotoTimelineTask==='function')gotoTimelineTask(it.tid,it.pid);
    else{S.cur=it.pid;RESET=1;S.view='timeline';render();openTask(it.tid)}
  }else if(it.kind==='risk'){
    S.cur=it.pid;RESET=1;S.view='risk';render();
    setTimeout(()=>openRisk(it.rid),30);
  }
}

/* --- Wiring events Arsip & Pencarian Global --- */
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  const gsTrig=t.closest('#globalSearchBtn,[data-open-gs]');
  if(gsTrig){e.preventDefault();return openGlobalSearch(gsTrig.dataset.gsQ||'')}
  const gsPill=t.closest('[data-gs-t]');
  if(gsPill){
    GS_TYPE=gsPill.dataset.gsT||'all';
    document.querySelectorAll('#ovGlobalSearch [data-gs-t]').forEach(b=>b.classList.toggle('on',b===gsPill));
    runGlobalSearch();
    document.getElementById('gsInput')?.focus();
    return;
  }
  const gsIt=t.closest('[data-gs-idx]');
  if(gsIt){return gsSelectItem(Number(gsIt.dataset.gsIdx))}
  if(t.closest('#archProj')){const p=proj();if(p)toggleArchiveProject(p.id);return}
  if(t.closest('#archRestoreBtn')){const p=proj();if(p)toggleArchiveProject(p.id,true);return}
  const br=t.closest('[data-bnrestore]');
  if(br){e.stopPropagation();e.preventDefault();return toggleArchiveProject(br.dataset.bnrestore,true)}
  const bs=t.closest('[data-bnscope]');
  if(bs){e.preventDefault();window.bnScope=bs.dataset.bnscope==='arch'?'arch':'active';return render()}
});
document.addEventListener('toggle',e=>{
  if(e.target&&e.target.id==='sideArch')window.__sideArchOpen=e.target.open;
},true);
document.addEventListener('input',e=>{
  if(e.target&&e.target.id==='gsInput')runGlobalSearch();
});
document.addEventListener('change',e=>{
  if(e.target&&e.target.id==='gsIncArch')runGlobalSearch();
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='F'||e.key==='f')){
    e.preventDefault();openGlobalSearch();return;
  }
  const ov=document.getElementById('ovGlobalSearch');
  if(!ov||!ov.classList.contains('on'))return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    if(!GS_ITEMS.length)return;
    e.preventDefault();
    const dir=e.key==='ArrowDown'?1:-1;
    GS_IDX=(GS_IDX+dir+GS_ITEMS.length)%GS_ITEMS.length;
    ov.querySelectorAll('.gs-item').forEach((el,i)=>{
      const on=i===GS_IDX;el.classList.toggle('act',on);
      if(on)el.scrollIntoView({block:'nearest'});
    });
  }else if(e.key==='Enter'&&document.activeElement?.id==='gsInput'&&GS_IDX>=0){
    e.preventDefault();gsSelectItem(GS_IDX);
  }
});
