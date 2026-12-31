
/* ======================================================================
   [26] Ringkasan Mingguan (1-Klik) & Header Esc Modal Seragam
   ====================================================================== */
let DG_FMT='wa',DG_PID=null;

function buildWeeklyDigest(p,fmt){
  if(!p)return '';
  const wa=fmt!=='plain';
  const B=s=>wa?`*${s}*`:s;
  const isPar=isParent(p);
  const sources=isPar
    ?childrenOf(p.id).filter(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok))
    :[p];
  const lockedKids=isPar?childrenOf(p.id).filter(c=>LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok).length:0;

  const allT=[];
  const risks=[];
  sources.forEach(sp=>{
    S.tasks.filter(t=>t.pid===sp.id&&t.type!=='phase').forEach(t=>allT.push({t,p:sp}));
    (sp.risks||[]).filter(r=>r.s!=='done').forEach(r=>risks.push({r,p:sp}));
  });
  if(isPar)(p.risks||[]).filter(r=>r.s!=='done').forEach(r=>risks.push({r,p}));

  const st=isPar?parentStats(p):pstats(p);
  const doneAll=allT.filter(x=>x.t.stat==='done').length;
  const prog=st.prog||0;
  const stLbl=st.st==='late'?'Terlambat':st.st==='done'?'Done':st.st==='empty'?'Belum ada jadwal':st.st==='plan'?'Terencana':st.st==='locked'?'Terkunci':'Sesuai jadwal';
  const weekAgo=today-6*DAY;
  const doneWeek=allT.filter(x=>{
    if(x.t.stat!=='done'||!x.t.end)return false;
    const ed=pd(x.t.end);
    return isFinite(ed)&&ed>=weekAgo&&ed<=today;
  }).sort((a,b)=>pd(b.t.end)-pd(a.t.end));
  const late=allT.filter(x=>x.t.stat!=='done'&&x.t.end&&pd(x.t.end)<today).sort((a,b)=>pd(a.t.end)-pd(b.t.end));
  const msOpen=allT.filter(x=>x.t.type==='milestone'&&x.t.stat!=='done'&&x.t.end).sort((a,b)=>pd(a.t.end)-pd(b.t.end));
  const rkRank={tinggi:0,sedang:1,rendah:2};
  risks.sort((a,b)=>(rkRank[a.r.i]??1)-(rkRank[b.r.i]??1)||((a.r.due?pd(a.r.due):9e15)-(b.r.due?pd(b.r.due):9e15)));

  const tag=x=>{
    const code=(x.p.key||'PRJ')+'-'+x.t.num;
    return isPar?`${code} (${x.p.name})`:code;
  };
  const ids=[p.projectId&&`ID: ${p.projectId}`,p.crId&&`CR: ${p.crId}`].filter(Boolean).join(' | ');
  const per=isFinite(st.s0)&&isFinite(st.e0)?`${dShort(st.s0)} – ${dShort(st.e0)}`:'';
  const prod=st.prodDate?dShort(st.prodDate):'';

  const L=[];
  L.push(B(`Update Mingguan: ${p.name}`));
  L.push(`Tanggal: ${dmy(today)}${ids?' · '+ids:''}`);
  L.push(`Status: ${stLbl} · Progres: ${prog}% (${doneAll}/${allT.length} aktivitas selesai)`);
  if(per)L.push(`Periode: ${per}${prod?' · Target akhir: '+prod:''}`);
  if(lockedKids)L.push(`Catatan: ${lockedKids} Child Project terkunci tidak disertakan.`);

  L.push('');
  L.push(B(`Selesai 7 hari terakhir (${doneWeek.length})`));
  if(doneWeek.length){
    doneWeek.slice(0,5).forEach(x=>L.push(`• ${tag(x)} — ${x.t.title} (${dShort(pd(x.t.end))})`));
    if(doneWeek.length>5)L.push(`• +${doneWeek.length-5} aktivitas lainnya`);
  }else{
    L.push('• Belum ada aktivitas selesai pada jadwal 7 hari terakhir');
  }

  L.push('');
  L.push(B(`Terlambat (${late.length})`));
  if(late.length){
    late.slice(0,6).forEach(x=>{
      const d=Math.max(1,Math.round((today-pd(x.t.end))/DAY));
      L.push(`• ${tag(x)} — ${x.t.title} (lewat ${d} hr · ${dShort(pd(x.t.end))})`);
    });
    if(late.length>6)L.push(`• +${late.length-6} aktivitas lainnya`);
  }else{
    L.push('• Tidak ada');
  }

  L.push('');
  L.push(B('Milestone terdekat'));
  if(msOpen.length){
    msOpen.slice(0,4).forEach(x=>{
      const ed=pd(x.t.end);
      const diff=Math.round((ed-today)/DAY);
      const rel=diff<0?`lewat ${Math.abs(diff)} hr`:diff===0?'hari ini':`H-${diff}`;
      L.push(`• ${x.t.title} — ${dShort(ed)} (${rel})`);
    });
  }else{
    L.push('• Tidak ada milestone terbuka');
  }

  L.push('');
  const rkHi=risks.filter(x=>x.r.i==='tinggi').length;
  L.push(B(`Risiko & isu terbuka (${risks.length}${rkHi?', '+rkHi+' tinggi':''})`));
  if(risks.length){
    risks.slice(0,5).forEach(x=>{
      const imp=x.r.i==='tinggi'?'Tinggi':x.r.i==='rendah'?'Rendah':'Sedang';
      const tk=x.r.tk?S.tasks.find(t=>t.id===x.r.tk):null;
      const tkTxt=tk?` [terkait ${(x.p.key||'PRJ')+'-'+tk.num}]`:'';
      L.push(`• [${imp}] ${x.r.t}${tkTxt}`);
    });
    if(risks.length>5)L.push(`• +${risks.length-5} risiko/isu lainnya`);
  }else{
    L.push('• Tidak ada');
  }

  return L.join('\n');
}

async function copyPlainText(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    await navigator.clipboard.writeText(txt);
    return;
  }
  const ta=document.createElement('textarea');
  ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();
  document.execCommand('copy');ta.remove();
}

async function quickCopyDigest(pid,btn){
  const p=S.projects.find(x=>x.id===pid&&!x.ph)||proj();
  if(!p)return;
  const txt=buildWeeklyDigest(p,DG_FMT);
  try{
    await copyPlainText(txt);
    toast(`Ringkasan mingguan "${p.name}" disalin.`);
    if(btn){
      const sp=btn.querySelector('span');
      const old=sp?sp.textContent:btn.textContent;
      btn.classList.add('copied');
      if(sp)sp.textContent='Tersalin ✓';
      setTimeout(()=>{btn.classList.remove('copied');if(sp)sp.textContent=old},1800);
    }
  }catch(_){
    openDigestModal(p.id);
    toast('Clipboard ditolak browser — salin manual dari kotak pratinjau.');
  }
}

function updateDigestPreview(){
  const p=S.projects.find(x=>x.id===DG_PID&&!x.ph)||proj();
  const ta=document.getElementById('dgText'),meta=document.getElementById('dgMeta');
  if(!p||!ta)return;
  const txt=buildWeeklyDigest(p,DG_FMT);
  ta.value=txt;
  if(meta)meta.textContent=`${txt.length} karakter · siap ditempel ke ${DG_FMT==='wa'?'WhatsApp':'Email / Teams'}`;
}

function openDigestModal(pid){
  const p=S.projects.find(x=>x.id===pid&&!x.ph)||proj();
  const ov=document.getElementById('ovDigest');
  if(!p||!ov)return;
  DG_PID=p.id;
  if(typeof closeAll==='function')closeAll();
  ov.querySelectorAll('[data-dg-fmt]').forEach(b=>b.classList.toggle('on',b.dataset.dgFmt===DG_FMT));
  updateDigestPreview();
  ov.classList.add('on');
  setTimeout(()=>{const ta=document.getElementById('dgText');if(ta)ta.focus()},0);
}

/* --- Tombol Esc seragam di header modal hanya jika belum ada tombol Batal/Tutup --- */
function decorateModalClose(root){
  const scope=root||document;
  const list=scope.nodeType===1&&scope.matches('.ov')
    ?[...scope.querySelectorAll('.modal')].filter(()=>!scope.matches('#ovGlobalSearch,#ovCode,#ovDigest'))
    :[...scope.querySelectorAll('.ov:not(#ovGlobalSearch):not(#ovCode):not(#ovDigest) .modal')];
  list.forEach(m=>{
    const h=m.querySelector('.rc-mbody>h3:first-child, :scope>h3:first-child');
    if(!h)return;
    const hasFooterClose=!!m.querySelector('.acts [data-close]');
    const oldEsc=h.querySelector('.rc-m-esc');
    if(hasFooterClose){
      if(oldEsc){
        oldEsc.remove();
        const sp=h.querySelector(':scope>.rc-m-title');
        if(sp){while(sp.firstChild)h.insertBefore(sp.firstChild,sp);sp.remove()}
      }
      return;
    }
    if(oldEsc||h.querySelector('button'))return;
    const sp=document.createElement('span');
    sp.className='rc-m-title';
    while(h.firstChild)sp.appendChild(h.firstChild);
    const x=document.createElement('button');
    x.type='button';x.className='rc-m-esc';x.setAttribute('data-close','true');x.setAttribute('aria-label','Tutup');
    x.textContent='Esc';
    h.appendChild(sp);h.appendChild(x);
  });
}

document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  const qk=t.closest('[data-dg-quick]');
  if(qk){e.preventDefault();return quickCopyDigest(qk.dataset.dgQuick,qk)}
  const pv=t.closest('[data-dg-prev]');
  if(pv){e.preventDefault();return openDigestModal(pv.dataset.dgPrev)}
  const fmt=t.closest('[data-dg-fmt]');
  if(fmt){
    DG_FMT=fmt.dataset.dgFmt==='plain'?'plain':'wa';
    document.querySelectorAll('#ovDigest [data-dg-fmt]').forEach(b=>b.classList.toggle('on',b===fmt));
    updateDigestPreview();
    return;
  }
  if(t.closest('#dgCopyGo')){
    const ta=document.getElementById('dgText'),btn=document.getElementById('dgCopyGo');
    if(!ta)return;
    copyPlainText(ta.value).then(()=>{
      toast('Ringkasan mingguan disalin.');
      if(btn){const old=btn.textContent;btn.textContent='Tersalin ✓';setTimeout(()=>btn.textContent=old,1600)}
    }).catch(()=>{ta.focus();ta.select();toast('Tekan Ctrl+C untuk menyalin teks.')});
    return;
  }
});
document.addEventListener('input',e=>{
  if(e.target&&e.target.id==='dgText'){
    const meta=document.getElementById('dgMeta');
    if(meta)meta.textContent=`${e.target.value.length} karakter · teks disesuaikan manual`;
  }
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>decorateModalClose());
else decorateModalClose();
try{
  new MutationObserver(ms=>{
    ms.forEach(m=>{
      if(m.type==='attributes'){
        if(m.target&&m.target.nodeType===1&&m.target.classList.contains('ov')&&m.target.classList.contains('on'))decorateModalClose(m.target);
        return;
      }
      m.addedNodes.forEach(n=>{
        if(n.nodeType===1&&(n.matches('.ov')||n.querySelector&&n.querySelector('.ov')))decorateModalClose(n);
      });
    });
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
}catch(_){}

/* ===== [Enhancement Batch] Tabs #ovTask, Mobile Bottom Nav, Timeline Popovers, Smart Sidebar, Focus Trap, Bulk Shift/Delete ===== */
(function(){
  /* 1. Task modal tabs (#ovTask) */
  window.setTaskTab=function(tab){
    const ov=document.getElementById('ovTask');
    if(!ov)return;
    const t=['detail','chk','cmt'].includes(tab)?tab:'detail';
    ov.dataset.tkTab=t;
    ov.querySelectorAll('[data-tk-tab-btn]').forEach(b=>{
      const on=b.dataset.tkTabBtn===t;
      b.classList.toggle('on',on);
      b.setAttribute('aria-selected',on?'true':'false');
    });
  };
  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest&&e.target.closest('#ovTask [data-tk-tab-btn]');
    if(!b)return;
    const t=b.dataset.tkTabBtn;
    window.setTaskTab(t);
    setTimeout(()=>{
      if(t==='chk'){const x=document.getElementById('ckNew');if(x)x.focus()}
      else if(t==='cmt'){const x=document.getElementById('cmNew');if(x)x.focus()}
    },10);
  });

  /* 2. Mobile bottom navigation bar */
  window.syncMobBotNav=function(riskCnt){
    const nav=document.getElementById('mobBotNav');
    if(!nav||typeof S==='undefined')return;
    const pj=['dash','board','timeline','risk'].includes(S.view)&&!(typeof LOCKED==='function'&&LOCKED());
    document.body.classList.toggle('mob-bnav-on',pj);
    if(!pj)return;
    const curP=typeof proj==='function'?proj():null;
    const par=!!(curP&&typeof isParent==='function'&&isParent(curP));
    nav.classList.toggle('has-3',par);
    const bBoard=nav.querySelector('[data-mbv="board"]');
    if(bBoard)bBoard.hidden=par;
    const lDash=nav.querySelector('[data-mbv-lbl="dash"]');
    if(lDash)lDash.textContent=par?'Dashboard':'Overview';
    const lTl=nav.querySelector('[data-mbv-lbl="timeline"]');
    if(lTl)lTl.textContent=par?'Gantt':'Timeline';
    nav.querySelectorAll('[data-mbv]').forEach(btn=>{
      const on=btn.dataset.mbv===S.view;
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-current',on?'page':'false');
    });
    const bdg=document.getElementById('mobRkBdg');
    if(bdg){
      const n=typeof riskCnt==='number'?riskCnt:0;
      bdg.textContent=n>99?'99+':String(n);
      bdg.hidden=n<=0;
    }
  };
  try{
    const _p=typeof S!=='undefined'&&S.projects?S.projects.find(x=>x.id===S.cur):null;
    let _rn=0;
    if(_p&&!(typeof LOCKED==='function'&&LOCKED())&&typeof rkOpen==='function'){
      _rn=rkOpen(_p).length;
      if(typeof isParent==='function'&&isParent(_p)&&typeof childrenOf==='function'){
        childrenOf(_p.id).forEach(c=>{const l=typeof LK!=='undefined'?LK[c.id]:null;if(!(l&&l.locked&&!l.ok))_rn+=rkOpen(c).length});
      }
    }
    window.syncMobBotNav(_rn);
  }catch(_){}
  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest&&e.target.closest('#mobBotNav [data-mbv]');
    if(!b)return;
    const v=b.dataset.mbv;
    if(S.view!==v){S.view=v;render();window.scrollTo({top:0,behavior:'auto'})}
  });

  /* 3. Grouped Timeline toolbar popovers */
  const closeTlPops=()=>{
    document.querySelectorAll('.tl-pop-wrap.open').forEach(w=>{
      w.classList.remove('open');
      const btn=w.querySelector('[data-tlpop-btn]');
      if(btn)btn.setAttribute('aria-expanded','false');
    });
  };
  document.addEventListener('click',e=>{
    const btn=e.target&&e.target.closest&&e.target.closest('[data-tlpop-btn]');
    if(btn){
      e.preventDefault();e.stopPropagation();
      const wrap=btn.closest('.tl-pop-wrap');
      const willOpen=wrap&&!wrap.classList.contains('open');
      closeTlPops();
      if(wrap&&willOpen){wrap.classList.add('open');btn.setAttribute('aria-expanded','true')}
      return;
    }
    const inPop=e.target&&e.target.closest&&e.target.closest('.tl-pop');
    if(inPop){
      if(e.target.closest('button.btn'))setTimeout(closeTlPops,0);
      return;
    }
    closeTlPops();
  });

  /* 4. Smart Sidebar: Ctrl+B, auto-collapse <1100px, hover-peek */
  let _sbAutoMin=false,_sbManualNarrow=false,_sbPeekIn=0,_sbPeekOut=0;
  const isNarrowDesk=()=>innerWidth>760&&innerWidth<1100;
  const isMob=()=>typeof isMobDrawer==='function'?isMobDrawer():(innerWidth<=760||(innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight));
  const applySmartSide=()=>{
    if(isMob()){document.body.classList.remove('side-peek');return}
    if(isNarrowDesk()){
      if(!_sbManualNarrow&&!document.body.classList.contains('side-min')){
        _sbAutoMin=true;
        document.body.classList.add('side-min');
        document.body.classList.remove('side-peek');
        if(typeof syncSidebarBtn==='function')syncSidebarBtn();
      }
    }else{
      _sbManualNarrow=false;
      if(_sbAutoMin){
        _sbAutoMin=false;
        let saved=true;try{saved=localStorage.getItem('rencala.sideMin')!=='0'}catch(_){}
        document.body.classList.toggle('side-min',saved);
        if(!saved)document.body.classList.remove('side-peek');
        if(typeof syncSidebarBtn==='function')syncSidebarBtn();
      }
    }
  };
  const syncMobHeaderBtns=()=>{
    const ha=document.getElementById('hActions');
    const info=document.getElementById('rcInfo');
    const acb=document.getElementById('addChildBtn');
    const bp=document.getElementById('backParentBtn');
    const at=document.getElementById('addTask');
    if(!ha||!info)return;
    const mob=innerWidth<=760;
    [bp,acb].forEach(btn=>{
      if(!btn)return;
      if(mob){
        if(btn.parentNode!==info)info.appendChild(btn);
      }else if(btn.parentNode!==ha){
        ha.insertBefore(btn,at||null);
      }
    });
  };
  applySmartSide();
  syncMobHeaderBtns();
  window.addEventListener('resize',()=>{applySmartSide();syncMobHeaderBtns()});
  const markManualSide=()=>{_sbAutoMin=false;if(isNarrowDesk())_sbManualNarrow=true};
  ['#menuBtn','#sideMinBtn'].forEach(sel=>{
    const el=document.querySelector(sel);
    if(el)el.addEventListener('click',()=>{if(!isMob())markManualSide()},true);
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==='b'||e.key==='B')){
      const ae=document.activeElement;
      const typing=ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)||ae&&ae.isContentEditable;
      const anyDlg=document.querySelector('.ov.on,.rcdlg.on,#rencalaHelpBackdrop.is-open');
      if(typing||anyDlg||isMob())return;
      e.preventDefault();
      markManualSide();
      setSideMin(!document.body.classList.contains('side-min'));
    }
  });
  const sideEl=document.getElementById('side');
  if(sideEl){
    const canPeek=()=>!isMob()&&document.body.classList.contains('side-min')&&!document.querySelector('.ov.on,.rcdlg.on,#rencalaHelpBackdrop.is-open')&&matchMedia('(hover:hover) and (pointer:fine)').matches;
    sideEl.addEventListener('mouseenter',()=>{
      clearTimeout(_sbPeekOut);
      clearTimeout(_sbPeekIn);
      if(canPeek())_sbPeekIn=setTimeout(()=>{if(canPeek())document.body.classList.add('side-peek')},150);
    });
    sideEl.addEventListener('mouseleave',()=>{
      clearTimeout(_sbPeekIn);
      clearTimeout(_sbPeekOut);
      _sbPeekOut=setTimeout(()=>document.body.classList.remove('side-peek'),180);
    });
    sideEl.addEventListener('click',e=>{
      if(e.target.closest('#sideMinBtn'))document.body.classList.remove('side-peek');
    });
  }
  document.addEventListener('click',e=>{
    const chip=e.target&&e.target.closest&&e.target.closest('[data-bksh]');
    if(!chip)return;
    const inp=document.getElementById('bkShiftN');
    if(inp){inp.value=chip.dataset.bksh;inp.focus()}
  });

  /* 8. Real inline SVG icons for #hMore Actions menu (safe under CSP) */
  const HM_ICONS={
    shareBtn:`<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>`,
    dlExport:`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>`,
    infoProj:`<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>`,
    dupProj:`<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15h6"/>`,
    rcSaveTplBtn:`<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>`,
    archProj:`<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>`,
    logBtn:`<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>`,
    verBtn:`<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>`,
    lockNowBtn:`<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
    delProj:`<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`
  };
  window.syncActionMenuIcons=function(){
    Object.keys(HM_ICONS).forEach(id=>{
      const b=document.getElementById(id);
      if(!b||b.querySelector('svg.hm-ico'))return;
      const svg=`<svg class="hm-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HM_ICONS[id]}</svg>`;
      b.insertAdjacentHTML('afterbegin',svg);
    });
  };
  window.syncActionMenuIcons();

  /* 5. Focus trap on active modals + Escape closes timeline popovers */
  const FOCUSABLE='button:not([disabled]),[href],input:not([type="hidden"]):not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  const getTopDialog=()=>{
    const help=document.querySelector('#rencalaHelpBackdrop.is-open .rc-help-modal');
    if(help)return help;
    const dlgs=Array.from(document.querySelectorAll('.rcdlg.on .rcdlg-box,.ov.on .modal'));
    return dlgs.length?dlgs[dlgs.length-1]:null;
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&document.querySelector('.tl-pop-wrap.open')){
      closeTlPops();
      e.stopPropagation();
      return;
    }
    if(e.key!=='Tab')return;
    const dlg=getTopDialog();
    if(!dlg)return;
    const els=Array.from(dlg.querySelectorAll(FOCUSABLE)).filter(el=>{
      if(el.closest('[hidden]')||el.closest('[aria-hidden="true"]'))return false;
      const r=el.getBoundingClientRect();
      return r.width>0&&r.height>0;
    });
    if(!els.length){e.preventDefault();return}
    const first=els[0],last=els[els.length-1],ae=document.activeElement;
    if(!dlg.contains(ae)){e.preventDefault();first.focus();return}
    if(e.shiftKey&&ae===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&ae===last){e.preventDefault();first.focus()}
  },true);

  /* 7. Bulk Shift & Bulk Delete in Timeline */
  window.bulkShiftSelected=function(){
    try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(S.cur))return toast('Mode lihat saja. Tidak bisa geser massal.')}catch(_){}
    if(!BULK_SEL.size)return toast('Pilih minimal satu aktivitas dulu.');
    const inp=document.getElementById('bkShiftN');
    const n=parseInt(inp?inp.value:'0',10);
    if(!n)return toast('Isi jumlah hari kerja (bukan nol).');
    const sel=tasks().filter(t=>t.type!=='phase'&&BULK_SEL.has(t.id));
    if(!sel.length)return;
    const K=shiftKinds(sel);let d=0,f=0;
    K.forEach(({t,k,out,ps})=>{
      if(k==='start'){t.start=fd(stepWork(nextWork(pd(t.start)),n));d++}
      else if(k==='lag'){t.pred=predStr(ps.map(([m,l,y])=>out.has(m)?[m,l+n,y]:[m,l,y]));d++}
      else f++;
    });
    render();
    const msg=`${d} aktivitas digeser ${n>0?'+':''}${n} hari kerja${f?', '+f+' ikut lewat predecessor':''}`;
    if(typeof window.showUndoBar==='function')window.showUndoBar(msg);else toast(msg+'. Tekan Ctrl+Z untuk membatalkan.');
  };
  window.updateShiftPreview=function(){
    const inp=document.getElementById('bkShiftN'),btn=document.getElementById('bkShiftGo');
    if(!inp||!btn)return;
    let box=document.getElementById('bkShiftPreview');
    if(!box){box=document.createElement('p');box.id='bkShiftPreview';box.setAttribute('aria-live','polite');box.style.cssText='margin:6px 0 8px;font-size:12px;color:#475569;line-height:1.4';btn.parentNode.insertBefore(box,btn)}
    const n=parseInt(inp.value,10),sel=tasks().filter(t=>t.type!=='phase'&&BULK_SEL.has(t.id));
    if(!n||!sel.length){box.textContent=sel.length?'Isi jumlah hari kerja (bukan nol).':'Pilih aktivitas dulu untuk melihat pratinjau.';return}
    const K=shiftKinds(sel);let d=0,f=0;K.forEach(({k})=>{if(k==='start'||k==='lag')d++;else f++});
    box.textContent=`${d} aktivitas akan bergeser ${n>0?'+':''}${n} hari kerja`+(f?` · ${f} ikut lewat predecessor`:'')+'.';
  };
  if(!window.__shiftPreviewBound){window.__shiftPreviewBound=true;document.addEventListener('input',e=>{if(e.target&&e.target.id==='bkShiftN'&&window.updateShiftPreview)window.updateShiftPreview()});document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-bksh]'))setTimeout(()=>window.updateShiftPreview&&window.updateShiftPreview(),0)})}
  window.bulkDeleteSelected=async function(){
    try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(S.cur))return toast('Mode lihat saja. Tidak bisa hapus massal.')}catch(_){}
    if(!BULK_SEL.size)return toast('Pilih minimal satu aktivitas dulu.');
    const sel=tasks().filter(t=>t.type!=='phase'&&BULK_SEL.has(t.id));
    if(!sel.length)return;
    const ok=typeof rcConfirm==='function'
      ?await rcConfirm(`Hapus ${sel.length} aktivitas terpilih?`,'Referensi predecessor yang menunjuk ke aktivitas ini akan dibersihkan otomatis. Anda tetap bisa menekan Ctrl+Z untuk membatalkan.','Hapus '+sel.length+' aktivitas',true)
      :false;
    if(typeof rcConfirm!=='function')return toast('Dialog konfirmasi belum siap. Coba muat ulang halaman.');
    if(!ok)return;
    const pid=S.cur,ids=new Set(sel.map(t=>t.id));
    const rp=window.RencalaPatch;
    if(rp&&rp.applyTaskDeletion){
      let pTasks=S.tasks.filter(t=>t.pid===pid);
      sel.forEach(t=>{pTasks=rp.applyTaskDeletion(pTasks,t.id,{deleteChildren:false})});
      S.tasks=S.tasks.filter(t=>t.pid!==pid).concat(pTasks);
    }else{
      S.tasks=S.tasks.filter(t=>!ids.has(t.id));
    }
    BULK_SEL.clear();BULK_LAST='';
    render();
    toast(`${sel.length} aktivitas dihapus. Tekan Ctrl+Z untuk membatalkan.`);
  };
})();
