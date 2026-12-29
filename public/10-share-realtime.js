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
    return typeof AUTH!=='undefined'&&AUTH.admin()&&!AUTH.adminExpired()&&!!ADMIN_SESSION;
  }

  function renderList(){
    const box=listEl(),sm=sumEl();
    if(!box)return;
    const activeCount=links.filter(x=>x.status==='active').length;
    const totalOpens=links.reduce((a,x)=>a+(Number(x.open_count)||0),0);
    if(sm)sm.textContent=links.length?`${links.length} link · ${activeCount} aktif · ${totalOpens} total pembukaan`:'';
    if(!links.length){
      box.innerHTML='<div class="sh-empty">Belum ada link share untuk proyek ini. Buat link pertama di atas.</div>';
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
          <div class="sh-ttl"><b>${escHtml(l.label||'Link share')}</b><span class="sh-role ${l.role==='editor'?'ed':''}">${l.role==='editor'?'Editor':'Viewer'}</span><span class="sh-st ${st}">${escHtml(ST_LABEL[st])}</span></div>
          <small style="color:#64748B;font-size:12px">${escHtml(tabLbl)}</small>
        </div>
        <div class="sh-meta">
          <span>Masa berlaku: <b>${escHtml(fmtDate(l.expires_at))}</b></span>
          ${l.role==='editor'?`<span>Editor masuk: <b>${Number(l.used)||0} dari ${Number(l.max_uses)||1}</b></span>`:''}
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
      if(typeof toast==='function')toast('Hanya Admin yang dapat membagikan link. Masuk sebagai Admin dulu.');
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
    if(iEl)iEl.textContent='Pilih Viewer (hanya lihat) atau Editor (bisa langsung mengubah). Setiap link bisa dicabut terpisah.';
    if(vEl){vEl.textContent=isPub?'Publik':isListed?'Terdaftar':'Privat';vEl.classList.toggle('pub',isPub);vEl.classList.toggle('listed',isListed)}
    if(lInp)lInp.value='';
    const rEl=document.getElementById('shRole');
    if(rEl){rEl.value='viewer';syncRole()}
    setErr('');
    setNote(isPub?'':isListed?'Proyek ini berstatus Terdaftar (muncul tanpa isi di Cari cepat agar pengguna dapat minta izin). Password/kode akses tetap terpisah.':'Proyek ini berstatus Privat. Penerima link share aktif akan otomatis mendapat akses baca-saja tanpa kode.',false);
    const modal=ov();if(modal)modal.classList.add('on');
    await loadLinks();
  }

  // Link Editor: wajib berbatas waktu (maks. 30 hari) dan berbatas jumlah orang
  function syncRole(){
    const ed=document.getElementById('shRole')?.value==='editor';
    const exp=document.getElementById('shExp'),wrap=document.getElementById('shMaxWrap'),hint=document.getElementById('shRoleHint');
    if(exp){
      [...exp.options].forEach(o=>{const off=ed&&(o.value==='0'||Number(o.value)>30);o.disabled=off;o.hidden=off});
      exp.value=ed?'7':'30';
    }
    if(wrap)wrap.hidden=!ed;
    if(hint)hint.hidden=!ed;
  }
  const roleSel=document.getElementById('shRole');
  if(roleSel)roleSel.addEventListener('change',syncRole);

  async function createLink(){
    if(!curPid||!isAdminPanel())return;
    const btn=document.getElementById('shCreateBtn');
    const lbl=(document.getElementById('shLabel')?.value||'').trim()||'Link share';
    const tab=document.getElementById('shTab')?.value||'timeline';
    const expDays=Number(document.getElementById('shExp')?.value??30);
    const role=document.getElementById('shRole')?.value==='editor'?'editor':'viewer';
    const maxUses=Math.min(50,Math.max(1,parseInt(document.getElementById('shMax')?.value,10)||1));
    setErr('');
    if(btn)btn.disabled=true;
    try{
      const r=await adminRpc('admin_share_create',{
        p_project:curPid,p_label:lbl,p_default_tab:tab,p_expires_days:expDays,p_role:role,p_max_uses:maxUses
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
          links=links.map(x=>x.id===lid?Object.assign({},x,r.link):x);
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
          const ok=await rcConfirm('Cabut link share?',links.find(x=>x.id===lid)?.role==='editor'?'Link berhenti bekerja dan hak edit orang yang masuk lewat link ini ikut dicabut.':'Link ini akan langsung berhenti bekerja bagi penerima. Link lain pada proyek ini tidak terpengaruh.','Cabut link',true);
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
        const ok=typeof rcConfirm==='function'?await rcConfirm('Hapus link share?','Link dan riwayat pembukaannya dihapus permanen. Hak edit yang didapat dari link ini ikut dicabut.','Hapus',true):false;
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

  /* ---------- Nama penerima link Editor ---------- */
  function askName(label){
    return new Promise(res=>{
      const d=document.createElement('div');d.className='rcdlg on';
      d.innerHTML=`<div class="rcdlg-box" role="dialog" aria-modal="true" aria-labelledby="shNmT"><h3 id="shNmT">Masuk sebagai Editor</h3><p>Anda diundang mengedit lewat link “${escHtml(label||'Link share')}”. Isi nama agar Admin mengenali Anda.</p><label class="f"><span>Nama Anda</span><input id="shNm" maxlength="40" autocomplete="name"></label><p class="err" id="shNmErr"></p><div class="acts"><button type="button" class="btn ghost" id="shNmNo">Batal</button><button type="button" class="btn" id="shNmOk">Mulai mengedit</button></div></div>`;
      document.body.appendChild(d);
      const inp=d.querySelector('#shNm');
      const done=v=>{d.remove();res(v)};
      const ok=()=>{const v=inp.value.trim();if(v.length<2){d.querySelector('#shNmErr').textContent='Nama minimal 2 huruf.';return}done(v)};
      d.querySelector('#shNmOk').onclick=ok;
      d.querySelector('#shNmNo').onclick=()=>done('');
      inp.addEventListener('keydown',e=>{if(e.key==='Enter')ok()});
      setTimeout(()=>inp.focus(),30);
    });
  }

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
      let r=await rpc('share_redeem',{p_token:tok});
      if(r&&r.err==='name'){
        const nm=await askName(r.label);
        if(!nm)return;
        r=await rpc('share_redeem',{p_token:tok,p_name:nm});
      }
      if(!r||!r.ok){
        const msg=r&&r.err==='expired'?'Link share ini sudah melewati masa berlaku. Minta link baru ke Admin.':
                  r&&r.err==='revoked'?'Link share ini telah dicabut oleh Admin.':
                  r&&r.err==='full'?'Kuota Editor link ini sudah penuh. Minta link baru ke Admin.':
                  r&&r.err==='denied'?'Akses edit Anda untuk proyek ini sudah ditolak atau dicabut. Hubungi Admin.':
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
        const msg='Link share valid ('+(r.label||'Proyek')+'), tetapi proyek belum dapat dimuat. Coba muat ulang halaman atau hubungi Admin.';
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

  const curJwt=()=>{try{const s=typeof AUTH!=='undefined'&&AUTH.cur&&AUTH.cur();return(s&&s.access_token)||''}catch(_){return''}};
  function pushRtAuth(){
    if(!rtWs||rtWs.readyState!==1)return;
    const tok=curJwt();
    if(!tok)return;
    try{rtWs.send(JSON.stringify({topic:'realtime:public:rc_project_signals',event:'access_token',payload:{access_token:tok},ref:String(rtRef++)}))}catch(_){}
  }

  function connectRealtime(){
    if(rtDisabled||typeof SB_ON==='undefined'||!SB_ON||typeof WebSocket==='undefined'||rtWs)return;
    try{
      const wsBase=SB_URL.replace(/^http/i,'ws').replace(/\/+$/,'');
      const ws=new WebSocket(`${wsBase}/realtime/v1/websocket?apikey=${encodeURIComponent(SB_KEY)}&vsn=1.0.0`);
      rtWs=ws;
      ws.onopen=()=>{
        rtBackoff=5000;
        const joinRef=String(rtRef++);
        const tok=curJwt();
        const joinPayload={config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[{event:'*',schema:'public',table:'rc_project_signals'}]}};
        if(tok)joinPayload.access_token=tok;
        ws.send(JSON.stringify({
          topic:'realtime:public:rc_project_signals',
          event:'phx_join',
          payload:joinPayload,
          ref:joinRef
        }));
        clearInterval(rtBeat);
        rtBeat=setInterval(()=>{
          if(ws.readyState===1){
            pushRtAuth();
            ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(rtRef++)}));
          }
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
    if(typeof AUTH!=='undefined'&&AUTH.onChange)AUTH.onChange(()=>{loadServerTemplates();pushRtAuth()});
    setTimeout(connectRealtime,1800);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!rtWs)connectRealtime()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initUpgrades,{once:true});
  else initUpgrades();
})();
