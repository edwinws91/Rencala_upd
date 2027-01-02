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
  /* bulan sama cukup ditulis sekali supaya status & Pred muat di HP */
  const range=(a,b)=>{const x=sd(a),y=sd(b),m=x.split(' ')[1];return m&&m===y.split(' ')[1]?x.split(' ')[0]+'–'+y:x+' → '+y};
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
      /* status sama persis dengan kolom Kanban (sumber: t.stat) */
      const sk=l.dataset.id||l.dataset.cgTask,sx=sk&&typeof S!=='undefined'?S.tasks.find(x=>x.id===sk):null;
      const stTag=!isPh&&sx&&ST[sx.stat]?'<span class="mm-st" style="color:'+SC[sx.stat]+'">'+ST[sx.stat]+'</span>':'';
      const h=(st||en?'<span class="mm-dt">'+range(st,en)+'</span>':'')+stTag+(prTxt?'<span class="mm-pr">'+prTxt+'</span>':'');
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
      (all.length?all.map(x=>'<div class="ab-row"><div>'+new Date(x.at).toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})+'<small>'+new Date(x.at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})+' · '+x.p+' proyek · '+x.t+' aktivitas</small></div><button type="button" data-d="'+x.d+'">Unduh</button></div>').join(''):'<p>Belum ada cadangan. Cadangan pertama dibuat beberapa detik setelah aplikasi dibuka.</p>')+
      '<button type="button" class="ab-x">Tutup</button></div>';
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
  window.showUndoBar=show;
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
        (t.type==='phase'?'<p style="font-size:14px;color:#64748B;margin:14px 0 0">Progres fase dihitung otomatis dari seluruh aktivitas di dalamnya.</p>':'')+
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
  /* Sudah masuk di sesi tab ini: muat ulang tidak kembali ke layar depan */
  const SESI_KEY='rencala.welcome.sesi';
  const tandaiMasuk=()=>{try{sessionStorage.setItem(SESI_KEY,'1')}catch(_){}};
  const sudahMasuk=()=>{try{return sessionStorage.getItem(SESI_KEY)==='1'&&!!(localStorage.getItem('rencala.me')||'').trim()}catch(_){return false}};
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
      const cueTxt=isUat?'Geser ke kanan (100%) untuk menandai milestone UAT selesai.':st.tlFocus==='phase'?'Progres Rollout QRIS dihitung otomatis dari aktivitas &amp; milestone.':'Pilih baris lain atau geser slider untuk mencoba pratinjau.';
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
          return `<div class="rc-wel-kbcol"><h4><span>${nm}</span><b>${cards.length}</b></h4>${cards.map(c=>`<button type="button" class="rc-wel-kbcard" data-wkb="${c.id}"><b>${escH(c.title)}</b><small>${ci===0?'0% · geser →':ci===1?'55% · selesai →':'100% · ulang ↺'}</small></button>`).join('')||'<small class="rc-wel-cue" style="padding:8px 2px">Kosong</small>'}</div>`;
        }).join('')}</div>
        <p class="rc-wel-cue">Pilih kartu untuk memindahkan status aktivitas antar kolom.</p>`;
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
      <p class="rc-wel-cue">Pilih +15% pada Child untuk melihat agregasi progres Parent.</p>`;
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
    el.innerHTML=`<img class="rc-wel-hero-art" src="/welcome-tim.webp" alt="Renca dan Cala berkolaborasi mengelola jadwal proyek dan papan Kanban"><div class="rc-wel-card">
      <div class="rc-wel-left">
        <div>
          <div class="rc-wel-head">${logoSrc?`<img class="rc-wel-logo" src="${logoSrc}" alt="Rencala" width="196" height="48">`:'<span style="font-size:24px;font-weight:800;color:#0B1F44">Rencala</span>'}</div>
          <div class="rc-wel-eye">Ruang Kerja Proyek</div>
          <h1 id="rcWelTitle">Kelola proyek lebih terarah. Eksekusi lebih terkendali.</h1>
          <p class="rc-wel-lead">Pantau jadwal, aktivitas, risiko, dan proyek turunan dalam satu workspace yang sinkron.</p>
          <div class="rc-wel-resume" id="rcWelResume" hidden>
            <span class="rc-wel-rav" id="rcWelRav" aria-hidden="true">?</span>
            <div class="rc-wel-rtxt">
              <b id="rcWelRname">Lanjut sebagai…</b>
              <small>Pakai nama tersimpan atau ganti ke pengguna lain.</small>
            </div>
            <div class="rc-wel-racts">
              <button type="button" class="btn rc-wel-rgo" id="rcWelContinue">Lanjut →</button>
              <button type="button" class="btn ghost rc-wel-rsw" id="rcWelSwitch">Ganti nama</button>
            </div>
          </div>
          <label class="rc-wel-name" id="rcWelNameWrap">
            <span>Nama Anda<span class="rc-wel-req" aria-hidden="true">*</span></span>
            <div class="rc-wel-inpwrap">${ICO_USER}<input id="rcWelName" maxlength="30" required autocomplete="name" placeholder="Masukkan nama Anda" value=""></div>
          </label>
          <p class="rc-wel-err" id="rcWelErr" role="alert" hidden></p>
        </div>
        <div>
          <div class="rc-wel-acts">
            <button type="button" class="btn rc-wel-go" id="rcWelEnter" disabled>Masuk ke Beranda <span aria-hidden="true">→</span></button>
            <button type="button" class="btn ghost" id="rcWelHelp" title="Buka panduan bersama Renca &amp; Cala">Panduan singkat</button>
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

  function renderResumeCard(savedName){
    const box=el.querySelector('#rcWelResume');
    const nameWrap=el.querySelector('#rcWelNameWrap');
    const acts=el.querySelector('.rc-wel-acts');
    if(!box)return;
    if(!savedName){
      box.hidden=true;
      if(nameWrap)nameWrap.hidden=false;
      if(acts)acts.hidden=false;
      return;
    }
    const ini=savedName.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    const hue=[...savedName].reduce((a,ch)=>(a*31+ch.charCodeAt(0))>>>0,7)%360;
    const av=el.querySelector('#rcWelRav');
    const nm=el.querySelector('#rcWelRname');
    const go=el.querySelector('#rcWelContinue');
    if(av){av.textContent=ini||'?';av.style.background='hsl('+hue+' 55% 42%)'}
    if(nm)nm.textContent='Lanjut sebagai '+savedName+'?';
    if(go)go.textContent='Lanjut sebagai '+savedName+' →';
    box.hidden=false;
    if(nameWrap)nameWrap.hidden=true;
    if(acts)acts.hidden=true;
  }

  function isBogusSavedName(nm){
    const s=String(nm||'').trim().toLowerCase();
    if(!s||s.length>30||/[\r\n\t]/.test(s))return true;
    try{
      if(typeof S!=='undefined'&&S){
        const projs=Array.isArray(S.projects)?S.projects:[];
        for(let i=0;i<projs.length;i++){
          const p=projs[i];
          if(p&&String(p.name||'').trim().toLowerCase()===s)return true;
          const rs=Array.isArray(p&&p.risks)?p.risks:[];
          for(let j=0;j<rs.length;j++){
            if(rs[j]&&String(rs[j].t||'').trim().toLowerCase()===s)return true;
          }
        }
        const ts=Array.isArray(S.tasks)?S.tasks:[];
        for(let i=0;i<ts.length;i++){
          if(ts[i]&&String(ts[i].title||'').trim().toLowerCase()===s)return true;
        }
      }
    }catch(_){}
    return false;
  }

  function openWelcome(manual,instant){
    buildShell();
    window.__rcWelPending=true;
    let saved='';
    try{saved=(localStorage.getItem(NAME_KEY)||'').trim()}catch(_){saved=''}
    if(saved&&isBogusSavedName(saved)){
      try{localStorage.removeItem(NAME_KEY)}catch(_){}
      saved='';
    }
    const inp=el.querySelector('#rcWelName');
    if(inp)inp.value=manual?saved:'';
    if(manual&&saved){
      renderResumeCard(saved);
    }else{
      renderResumeCard('');
    }
    setWelErr('');
    syncWelEnter();
    el.hidden=false;
    if(instant){
      el.classList.add('is-instant','on');
    }else{
      el.classList.remove('is-instant');
      requestAnimationFrame(()=>el.classList.add('on'));
    }
    setTimeout(()=>{
      const cbtn=el.querySelector('#rcWelContinue');
      const box=el.querySelector('#rcWelResume');
      if(box&&!box.hidden&&cbtn)cbtn.focus({preventScroll:true});
      else if(inp)inp.focus({preventScroll:true});
    },40);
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
    tandaiMasuk();
    let prev='';try{prev=(localStorage.getItem(NAME_KEY)||'').trim()}catch(_){}
    if(nm!==prev){
      try{localStorage.setItem(NAME_KEY,nm)}catch(_){}
      if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');
    }
    window.__rcWelPending=false;
    window.__rcWelSeenThisLoad=true;
    document.body.classList.remove('entry-hold');
    el.classList.remove('on','is-instant');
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
    if(e.target.closest('#rcWelContinue')){closeWelcome(false);return}
    if(e.target.closest('#rcWelSwitch')){
      renderResumeCard('');
      const inp=el.querySelector('#rcWelName');
      if(inp){inp.value='';setWelErr('');syncWelEnter();setTimeout(()=>inp.focus({preventScroll:true}),20)}
      return;
    }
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
      let saved='';try{saved=(localStorage.getItem(NAME_KEY)||'').trim()}catch(_){}
      if(saved){
        e.preventDefault();
        tandaiMasuk();
        window.__rcWelPending=false;
        document.body.classList.remove('entry-hold');
        el.classList.remove('on','is-instant');
        setTimeout(()=>{el.hidden=true},210);
        return;
      }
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

  const hasShareHash=/^#(share|approve)=[A-Za-z0-9_-]{16,128}(?:&d=(approved|rejected))?$/.test(String(location.hash||''));
  if(!hasShareHash&&!window.__rcShareOpening&&!sudahMasuk()){
    openWelcome(true,true);
  }else{
    document.body.classList.remove('entry-hold');
  }
})();

