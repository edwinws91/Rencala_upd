
/* ======================================================================
   [24] Multi-Select Bulk Edit Aktivitas & Tautan Risiko/Isu ↔ Aktivitas
   ====================================================================== */
const RK_WARN_SVG=`<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2 2.4 20h19.2L12 3.2Zm0 5.3a1 1 0 0 1 1 1v4.4a1 1 0 1 1-2 0V9.5a1 1 0 0 1 1-1Zm0 9.1a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z"/></svg>`;
const RK_RANK={tinggi:0,sedang:1,rendah:2};

function rkByTask(p){
  const m={};
  if(!p||!Array.isArray(p.risks))return m;
  p.risks.forEach(r=>{
    if(!r||r.s==='done'||!r.tk)return;
    (m[r.tk]=m[r.tk]||[]).push(r);
  });
  Object.keys(m).forEach(k=>{
    m[k].sort((a,b)=>((RK_RANK[a.i]??1)-(RK_RANK[b.i]??1))||((a.due?pd(a.due):9e15)-(b.due?pd(b.due):9e15)));
  });
  return m;
}
function rkMaxImp(list){
  let best='rendah';
  for(const r of list){
    if((RK_RANK[r.i]??1)<(RK_RANK[best]??2))best=r.i;
  }
  return RK_I[best]?best:'sedang';
}
function rkTipText(list,mode){
  const max=rkMaxImp(list),ml=(RK_I[max]||RK_I.sedang)[0];
  const head=mode==='tab'
    ?`${list.length} risiko/isu terbuka di Child ini (tertinggi: ${ml})`
    :`${list.length} risiko/isu terbuka (tertinggi: ${ml})`;
  const lines=list.slice(0,3).map(r=>`• [${RK_T[r.k]||'Risiko'} · ${(RK_I[r.i]||RK_I.sedang)[0]}] ${r.t}${r.due?' (target '+dShort(pd(r.due))+')':''}`);
  if(list.length>3)lines.push(`… dan ${list.length-3} lainnya`);
  return [head].concat(lines).join('\n');
}
function rkChipHTML(list,taskId,pid,mode,leftPx){
  if(!list||!list.length)return '';
  const max=rkMaxImp(list),first=list[0],tip=rkTipText(list,mode);
  const isBar=mode==='bar';
  const cls=`rk-ind imp-${max}${isBar?' rk-bar-ind':''}`;
  const st=isBar?` style="left:${Math.max(2,Math.round(leftPx||0))}px"`:'';
  const attrs=mode==='tab'
    ?`data-rk-tab-pid="${esc(pid||'')}"`
    :`data-rk-jump="${esc(first.id)}" data-rk-tid="${esc(taskId||'')}"${pid?` data-rk-pid="${esc(pid)}"`:''} data-rk-cnt="${list.length}"`;
  return `<button type="button" class="${cls}" ${attrs}${st} title="${qa(tip)}" aria-label="${qa(tip)}">${RK_WARN_SVG}<b>${list.length}</b></button>`;
}

function drawTaskRisks(t){
  const box=document.getElementById('taskRiskBox');
  if(!box)return;
  if(!t||t.type==='phase'){box.hidden=true;box.innerHTML='';return}
  const p=proj();
  const all=(p&&Array.isArray(p.risks)?p.risks:[]).filter(r=>r.tk===t.id);
  const open=all.filter(r=>r.s!=='done').sort((a,b)=>((RK_RANK[a.i]??1)-(RK_RANK[b.i]??1))||((a.due?pd(a.due):9e15)-(b.due?pd(b.due):9e15)));
  const doneCnt=all.length-open.length;
  const rowsHtml=open.length
    ?`<div class="tk-rk-list">`+open.map(r=>{
        const col=RK_I[r.i]||RK_I.sedang,late=r.due&&pd(r.due)<today;
        return `<button type="button" class="tk-rk-item" data-tk-rk-open="${esc(r.id)}" title="Buka detail risiko/isu">`
          +`<span class="tk-rk-tag" style="color:${col[1]};background:${col[2]}">${esc(RK_T[r.k]||'Risiko')} · ${esc(col[0])}</span>`
          +`<span class="tk-rk-txt">${esc(r.t)}</span>`
          +(r.due?`<span class="tk-rk-due${late?' late':''}">${dShort(pd(r.due))}${late?' · lewat':''}</span>`:'')
          +`</button>`;
      }).join('')+`</div>`
    :`<p class="tk-rk-empty">Belum ada risiko atau isu terbuka pada aktivitas ini${doneCnt?` (${doneCnt} sudah selesai)`:''}.</p>`;
  box.hidden=false;
  const cntTxt=open.length?`${open.length} terbuka${doneCnt?' · '+doneCnt+' selesai':''}`:(doneCnt?`${doneCnt} selesai`:'0 terbuka');
  box.innerHTML=`<div class="tk-rk-head"><strong><span class="tk-rk-ico" aria-hidden="true">${RK_WARN_SVG}</span><span class="tk-rk-title">Risiko &amp; isu terkait</span><span class="tk-rk-cnt${open.length?' has-open':''}">${cntTxt}</span></strong><button type="button" class="tk-rk-add" data-tk-rk-new="${esc(t.id)}">+ Catat risiko</button></div>${rowsHtml}`;
}

function gotoTimelineTask(tid,pid){
  if(!tid)return;
  if(pid&&S.cur!==pid){S.cur=pid;RESET=1}
  const tk=S.tasks.find(x=>x.id===tid);
  if(tk&&tk.parent){S.collapsed=S.collapsed||{};S.collapsed[tk.parent]=false}
  S.view='timeline';
  render();
  setTimeout(()=>{
    const row=document.querySelector(`.tl-row[data-row-id="${tid}"]`)||document.querySelector(`.tl-left[data-id="${tid}"]`)?.closest('.tl-row');
    if(!row)return;
    try{row.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){row.scrollIntoView()}
    row.classList.remove('rk-flash');
    void row.offsetWidth;
    row.classList.add('rk-flash');
    setTimeout(()=>row.classList.remove('rk-flash'),2400);
  },60);
}

/* --- Multi-Select / Bulk Edit Aktivitas --- */
var BULK_ON=false,BULK_SEL=new Set(),BULK_PID='',BULK_LAST='';
function bulkPrune(all){
  if(BULK_PID!==S.cur){BULK_PID=S.cur;BULK_SEL.clear();BULK_LAST='';BULK_ON=false;return}
  const valid=new Set((all||[]).filter(t=>t.type!=='phase').map(t=>t.id));
  for(const id of Array.from(BULK_SEL)){if(!valid.has(id))BULK_SEL.delete(id)}
}
function toggleBulkMode(){
  try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(S.cur))return toast('Mode lihat saja. Tidak bisa ubah massal.')}catch(_){}
  BULK_ON=!BULK_ON;
  BULK_PID=S.cur;
  if(!BULK_ON){BULK_SEL.clear();BULK_LAST=''}
  render();
}
function bulkBarHTML(all,visTaskIds){
  const pics=[...new Set(all.map(t=>(t.who||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'));
  const phases=all.filter(t=>t.type==='phase');
  const n=BULK_SEL.size;
  return `<div class="bulk-bar" id="bulkBar" role="region" aria-label="Aksi massal aktivitas">
    <div class="bulk-meta">
      <span class="bulk-cnt"><b id="bkCnt">${n}</b> aktivitas dipilih</span>
      <span class="bulk-hint" id="bkHint"${n?' hidden=""':''}>· Centang kotak di kiri aktivitas</span>
      <button type="button" class="bulk-lnk" id="bkSelAll">Pilih semua (${visTaskIds.length})</button>
      <button type="button" class="bulk-lnk" id="bkClear"${n?'':' hidden=""'}>Reset</button>
    </div>
    <span class="bulk-sep" aria-hidden="true"></span>
    <div class="bulk-acts">
      <div class="tl-pop-wrap" data-tlpop="bkedit">
        <button type="button" class="btn bk-trig" id="bkEditBtn" data-tlpop-btn="bkedit" aria-haspopup="true" aria-expanded="false" disabled=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg><span>Edit</span><span aria-hidden="true">▾</span></button>
        <div class="tl-pop bk-pop" role="dialog" aria-label="Edit properti aktivitas terpilih">
          <div class="tl-pop-lbl" style="padding:0">Ubah properti aktivitas terpilih</div>
          <p class="bk-pop-sub">Biarkan &ldquo;Tetap&rdquo; untuk kolom yang tidak ingin diubah.</p>
          <div class="bk-pop-grid">
            <label class="bk-pf">Status aktivitas
              <select id="bkStat" aria-label="Ubah status massal">
                <option value="">– Tetap –</option>
                ${Object.keys(ST).map(k=>`<option value="${k}">${ST[k]}</option>`).join('')}
              </select>
            </label>
            <label class="bk-pf">PIC / Penanggung jawab
              <select id="bkWho" aria-label="Ubah PIC massal">
                <option value="">– Tetap –</option>
                <option value="__CLEAR__">(Kosongkan PIC)</option>
                ${pics.map(nm=>`<option value="${qa(nm)}">${esc(nm)}</option>`).join('')}
                <option value="__NEW__">+ Tambah nama baru…</option>
              </select>
              <input id="bkWhoNew" hidden="" maxLength="60" placeholder="Nama PIC baru" aria-label="Nama PIC baru">
            </label>
            <label class="bk-pf">Prioritas
              <select id="bkPrio" aria-label="Ubah prioritas massal">
                <option value="">– Tetap –</option>
                <option value="tinggi">Tinggi</option>
                <option value="sedang">Sedang</option>
                <option value="rendah">Rendah</option>
              </select>
            </label>
            <label class="bk-pf">Pindahkan ke fase
              <select id="bkPhase" aria-label="Pindah fase massal">
                <option value="">– Tetap –</option>
                <option value="__NONE__">(Tanpa fase)</option>
                ${phases.map(ph=>`<option value="${esc(ph.id)}">${esc(ph.title)}</option>`).join('')}
              </select>
            </label>
          </div>
          <button type="button" class="btn primary-bk" id="bkApply" disabled="" style="width:100%;justify-content:center">Terapkan perubahan</button>
        </div>
      </div>
      <div class="tl-pop-wrap" data-tlpop="bkshift">
        <button type="button" class="btn bk-trig" id="bkShiftBtn" data-tlpop-btn="bkshift" aria-haspopup="true" aria-expanded="false" disabled=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg><span>Geser tanggal</span><span aria-hidden="true">▾</span></button>
        <div class="tl-pop bk-pop bk-pop-shift" role="dialog" aria-label="Geser jadwal aktivitas terpilih">
          <div class="tl-pop-lbl" style="padding:0">Geser tanggal mulai &amp; selesai</div>
          <p class="bk-pop-sub">Gunakan (−) untuk memundurkan atau (+) untuk memajukan hari kerja.</p>
          <div class="bk-sh-chips">
            <button type="button" class="bk-sh-chip" data-bksh="-5">−5 hr</button>
            <button type="button" class="bk-sh-chip" data-bksh="-1">−1 hr</button>
            <button type="button" class="bk-sh-chip" data-bksh="1">+1 hr</button>
            <button type="button" class="bk-sh-chip" data-bksh="5">+5 hr</button>
          </div>
          <div class="bk-sh-row">
            <input id="bkShiftN" type="number" step="1" value="5" aria-label="Jumlah hari kerja untuk menggeser jadwal">
            <span>hari kerja</span>
          </div>
          <button type="button" class="btn primary-bk" id="bkShiftGo" disabled="" style="width:100%;justify-content:center">Geser tanggal</button>
        </div>
      </div>
      <button type="button" class="btn danger-bk" id="bkDel" disabled="" title="Hapus semua aktivitas terpilih"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span>Hapus</span></button>
    </div>
    <div class="bulk-end">
      <button type="button" class="btn ghost-bk" id="bkDone">Selesai</button>
    </div>
  </div>`;
}
function bulkSyncUI(){
  const n=BULK_SEL.size;
  const cnt=document.getElementById('bkCnt');if(cnt)cnt.textContent=String(n);
  const hint=document.getElementById('bkHint');if(hint)hint.hidden=n>0;
  const tbtn=document.getElementById('bulkToggle');if(tbtn)tbtn.textContent='Pilih'+(n?' ('+n+')':'');
  const clearBtn=document.getElementById('bkClear');if(clearBtn)clearBtn.hidden=n===0;
  const who=document.getElementById('bkWho'),whoNew=document.getElementById('bkWhoNew');
  const stat=document.getElementById('bkStat'),prio=document.getElementById('bkPrio'),phase=document.getElementById('bkPhase');
  const isNewWho=who&&who.value==='__NEW__';
  if(whoNew)whoNew.hidden=!isNewWho;
  const hasChange=Boolean(
    (stat&&stat.value)||
    (prio&&prio.value)||
    (phase&&phase.value)||
    (who&&who.value&&(!isNewWho||(whoNew&&whoNew.value.trim())))
  );
  const edBtn=document.getElementById('bkEditBtn');
  if(edBtn){edBtn.disabled=n===0;edBtn.classList.toggle('has-val',n>0&&hasChange)}
  const shBtn=document.getElementById('bkShiftBtn');if(shBtn)shBtn.disabled=n===0;
  const ap=document.getElementById('bkApply');
  if(ap){
    ap.disabled=(n===0||!hasChange);
    ap.textContent=n>0?`Terapkan ke ${n} aktivitas`:'Terapkan perubahan';
  }
  const sh=document.getElementById('bkShiftGo');
  if(sh){
    sh.disabled=n===0;
    sh.textContent=n>0?`Geser ${n} aktivitas`:'Geser tanggal';
  }
  if(typeof window.updateShiftPreview==='function')window.updateShiftPreview();
  const dl=document.getElementById('bkDel');if(dl)dl.disabled=n===0;
  if(n===0){
    document.querySelectorAll('#bulkBar .tl-pop-wrap.open').forEach(w=>{
      w.classList.remove('open');
      const b=w.querySelector('[data-tlpop-btn]');if(b)b.setAttribute('aria-expanded','false');
    });
  }
  const visCbs=Array.from(document.querySelectorAll('#tl input.bk-cb[data-bulk]'));
  const allCb=document.getElementById('bulkAll');
  if(allCb){
    const allOn=visCbs.length>0&&visCbs.every(c=>c.checked);
    const someOn=visCbs.some(c=>c.checked);
    allCb.checked=allOn;allCb.indeterminate=!allOn&&someOn;
  }
  document.querySelectorAll('#tl input.bk-cb[data-bulk-ph]').forEach(pc=>{
    const pid=pc.dataset.bulkPh;
    const kids=tasks().filter(k=>k.parent===pid&&k.type!=='phase'&&vis(k));
    const onK=kids.filter(k=>BULK_SEL.has(k.id)).length;
    pc.checked=kids.length>0&&onK===kids.length;
    pc.indeterminate=onK>0&&onK<kids.length;
  });
}
function applyBulkEdit(){
  try{if(typeof ROLE!=='undefined'&&ROLE.canEdit&&!ROLE.canEdit(S.cur))return toast('Mode lihat saja. Tidak bisa ubah massal.')}catch(_){}
  if(!BULK_SEL.size)return toast('Pilih minimal satu aktivitas dulu.');
  const who=document.getElementById('bkWho'),whoNew=document.getElementById('bkWhoNew');
  const stat=document.getElementById('bkStat'),prio=document.getElementById('bkPrio'),phase=document.getElementById('bkPhase');
  const wVal=who?who.value:'';
  const wNew=wVal==='__NEW__'?(whoNew?whoNew.value.trim():''):wVal==='__CLEAR__'?'':wVal;
  const doWho=Boolean(wVal&&(wVal!=='__NEW__'||wNew));
  const doStat=Boolean(stat&&stat.value);
  const doPrio=Boolean(prio&&prio.value);
  const doPhase=Boolean(phase&&phase.value);
  if(!doWho&&!doStat&&!doPrio&&!doPhase)return toast('Pilih minimal satu perubahan untuk diterapkan.');
  const pId=doPhase?(phase.value==='__NONE__'?'':phase.value):'';
  const selected=tasks().filter(t=>t.type!=='phase'&&BULK_SEL.has(t.id));
  if(!selected.length)return;
  selected.forEach(t=>{
    if(doWho)t.who=wNew;
    if(doPrio)t.prio=prio.value;
    if(doStat){
      const ns=stat.value;
      t.stat=ns;t.sm=true;delete t.sa;
      if(typeof rcSyncLegacyStat==='function')rcSyncLegacyStat(t);
      if(t.type!=='milestone'){
        if(ns==='done')t.prog=100;
        else if(ns==='open'&&(t.prog||0)===100)t.prog=0;
      }
    }
    if(doPhase){
      t.parent=pId;
      if(pId){S.collapsed=S.collapsed||{};S.collapsed[pId]=false}
    }
  });
  const parts=[];
  if(doWho)parts.push('PIC: '+(wNew||'dikosongkan'));
  if(doStat)parts.push('Status: '+ST[stat.value]);
  if(doPrio)parts.push('Prioritas: '+prio.value);
  if(doPhase){const ph=S.tasks.find(x=>x.id===pId);parts.push('Fase: '+(ph?ph.title:'Tanpa fase'))}
  BULK_SEL.clear();BULK_LAST='';
  render();
  toast(`${selected.length} aktivitas diperbarui (${parts.join(', ')}). Tekan Ctrl+Z untuk membatalkan.`);
}

/* --- Delegated listeners (capture guard agar tidak bentrok dengan drag timeline) --- */
document.addEventListener('pointerdown',e=>{
  if(e.target&&e.target.closest&&e.target.closest('#view .bk-cb,#view .rk-ind,#view .rk-tk-link,#bulkBar'))e.stopPropagation();
},true);

document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  // Klik indikator risiko di Timeline / Parent Timeline / Kanban
  const rkTab=t.closest('[data-rk-tab-pid]');
  if(rkTab){e.stopPropagation();e.preventDefault();S.cur=rkTab.dataset.rkTabPid;RESET=1;S.view='risk';return render()}
  const rkJump=t.closest('[data-rk-jump]');
  if(rkJump){
    e.stopPropagation();e.preventDefault();
    const pid=rkJump.dataset.rkPid,tid=rkJump.dataset.rkTid,rid=rkJump.dataset.rkJump,cnt=Number(rkJump.dataset.rkCnt)||1;
    if(pid&&S.cur!==pid){S.cur=pid;RESET=1;S.view='timeline';render()}
    if(cnt>1&&tid){openTask(tid);setTimeout(()=>{const b=document.getElementById('taskRiskBox');if(b)b.scrollIntoView({block:'nearest',behavior:'smooth'})},40)}
    else openRisk(rid);
    return;
  }
  // Klik link aktivitas di tab Risiko & isu
  const rkGo=t.closest('[data-rk-goto]');
  if(rkGo){e.stopPropagation();e.preventDefault();return gotoTimelineTask(rkGo.dataset.rkGoto,rkGo.dataset.rkPid)}
  // Klik item risiko / tombol + Catat risiko di dalam #ovTask
  const tkOpen=t.closest('[data-tk-rk-open]');
  if(tkOpen){e.stopPropagation();e.preventDefault();return openRisk(tkOpen.dataset.tkRkOpen,null,true)}
  const tkNew=t.closest('[data-tk-rk-new]');
  if(tkNew){e.stopPropagation();e.preventDefault();return openRisk(null,tkNew.dataset.tkRkNew,true)}
  // Tombol bar Bulk Edit
  if(t.closest('#bkSelAll')){
    ROWS.forEach(r=>{if(r.t&&r.t.type!=='phase')BULK_SEL.add(r.t.id)});
    document.querySelectorAll('#tl input.bk-cb[data-bulk]').forEach(c=>{c.checked=true;c.closest('.tl-row')?.classList.add('bk-sel')});
    return bulkSyncUI();
  }
  if(t.closest('#bkClear')){
    BULK_SEL.clear();BULK_LAST='';
    document.querySelectorAll('#tl input.bk-cb[data-bulk]').forEach(c=>{c.checked=false;c.closest('.tl-row')?.classList.remove('bk-sel')});
    return bulkSyncUI();
  }
  if(t.closest('#bkShiftGo'))return bulkShiftSelected();
  if(t.closest('#bkDel'))return bulkDeleteSelected();
  if(t.closest('#bkApply'))return applyBulkEdit();
  if(t.closest('#bkDone')){BULK_ON=false;BULK_SEL.clear();BULK_LAST='';return render()}
  // Shift+click range pada checkbox aktivitas
  const cb=t.closest('#tl input.bk-cb[data-bulk]');
  if(cb&&e.shiftKey&&BULK_LAST){
    const visIds=ROWS.filter(r=>r.t&&r.t.type!=='phase').map(r=>r.t.id);
    const i1=visIds.indexOf(BULK_LAST),i2=visIds.indexOf(cb.dataset.bulk);
    if(i1>=0&&i2>=0){
      const [lo,hi]=i1<i2?[i1,i2]:[i2,i1];
      const want=cb.checked;
      for(let i=lo;i<=hi;i++){
        const id=visIds[i];
        if(want)BULK_SEL.add(id);else BULK_SEL.delete(id);
      }
      document.querySelectorAll('#tl input.bk-cb[data-bulk]').forEach(c=>{
        const on=BULK_SEL.has(c.dataset.bulk);c.checked=on;c.closest('.tl-row')?.classList.toggle('bk-sel',on);
      });
      bulkSyncUI();
    }
  }
});

document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if(t.id==='bulkAll'){
    const visIds=ROWS.filter(r=>r.t&&r.t.type!=='phase').map(r=>r.t.id);
    visIds.forEach(id=>{if(t.checked)BULK_SEL.add(id);else BULK_SEL.delete(id)});
    document.querySelectorAll('#tl input.bk-cb[data-bulk]').forEach(c=>{
      const on=BULK_SEL.has(c.dataset.bulk);c.checked=on;c.closest('.tl-row')?.classList.toggle('bk-sel',on);
    });
    return bulkSyncUI();
  }
  if(t.matches&&t.matches('#tl input.bk-cb[data-bulk-ph]')){
    const pid=t.dataset.bulkPh;
    tasks().filter(k=>k.parent===pid&&k.type!=='phase'&&vis(k)).forEach(k=>{
      if(t.checked)BULK_SEL.add(k.id);else BULK_SEL.delete(k.id);
    });
    document.querySelectorAll('#tl input.bk-cb[data-bulk]').forEach(c=>{
      const on=BULK_SEL.has(c.dataset.bulk);c.checked=on;c.closest('.tl-row')?.classList.toggle('bk-sel',on);
    });
    return bulkSyncUI();
  }
  if(t.matches&&t.matches('#tl input.bk-cb[data-bulk]')){
    const id=t.dataset.bulk;
    if(t.checked)BULK_SEL.add(id);else BULK_SEL.delete(id);
    BULK_LAST=id;
    t.closest('.tl-row')?.classList.toggle('bk-sel',t.checked);
    return bulkSyncUI();
  }
  if(t.closest&&t.closest('#bulkBar')){
    bulkSyncUI();
    if(t.id==='bkWho'&&t.value==='__NEW__'){setTimeout(()=>document.getElementById('bkWhoNew')?.focus(),0)}
  }
});

document.addEventListener('input',e=>{
  if(e.target&&e.target.id==='bkWhoNew')bulkSyncUI();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.getElementById('ovRisk')?.classList.contains('on')&&rkRetTask){
    const tid=rkRetTask;rkRetTask=null;
    setTimeout(()=>{if(S.tasks.some(x=>x.id===tid))openTask(tid)},0);
  }
});
document.addEventListener('click',e=>{
  if(rkRetTask&&e.target&&e.target.closest&&e.target.closest('#ovRisk [data-close]')){
    const tid=rkRetTask;rkRetTask=null;
    setTimeout(()=>{if(S.tasks.some(x=>x.id===tid))openTask(tid)},0);
  }
});
document.addEventListener('mousedown',e=>{
  if(rkRetTask&&e.target&&e.target.id==='ovRisk'){
    const tid=rkRetTask;rkRetTask=null;
    setTimeout(()=>{if(S.tasks.some(x=>x.id===tid))openTask(tid)},0);
  }
});
