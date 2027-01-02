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
  if(!id&&window.ROLE&&!window.ROLE.canEdit(S.cur)){if(typeof toast==="function")toast("Mode lihat saja: kamu belum punya hak edit proyek ini.");return}
  const t=id&&S.tasks.find(x=>x.id===id); editing=t||null;
  $("#mt").textContent=t?keyOf(t):"Buat aktivitas";
  $("#fTitle").value=t?tr(t.title):""; $("#fStatus").value=t?t.stat:(status||"open");
  $("#fPrio").value=t?t.prio:"sedang";
  $("#fStart").value=dmy(t?pd(t.start):today); $("#fEnd").value=dmy(t?pd(t.end):today+3*DAY);
  if($("#fWho"))$("#fWho").value=t?(t.who||""):"";
  $('#fNote').value=t?(t.note||''):'';CKL=t?JSON.parse(JSON.stringify(t.chk||[])):[];CMT=t?JSON.parse(JSON.stringify(t.cm||[])):[];drawCK(); $("#tErr").textContent="";
  $('#fType').value=t?(t.type||'task'):'task';
  syncMsToggle();
  $('#fParent').innerHTML=`<option value=''>(Tanpa fase)</option>`+tasks().filter(x=>x.type==='phase'&&x!==t).map(x=>`<option value='${x.id}'>${esc(x.title)}</option>`).join('');
  $('#fParent').value=t?(t.parent||''):'';
  $('#fProg').value=t?pg(t):0; $('#fPred').value=t?(t.pred||''):'';
  $('#fPred').dataset.taskNum=String(t?t.num:((proj()&&proj().n)||0)+1);
  $('#fPred').dataset.taskId=t?String(t.id):'';
  renderPredRows(t);
  syncFields();syncTaskModalUI(false);
  if($('#tkAdv'))$('#tkAdv').open=!!($('#fPred').value||$('#fParent').value);
  if(typeof drawTaskRisks==='function')drawTaskRisks(t);
  if(typeof window.setTaskTab==='function')window.setTaskTab('detail');
  $("#delTask").style.display=t?"":"none";$('#dupTask').style.display=$('#shiftFrom').style.display=t?'':'none';
  $("#ovTask").classList.add("on");if(!t||innerWidth>760)$("#fTitle").focus();
}
let confirmOpen=false;
/* Log perubahan per aktivitas: siapa, mengubah apa, kapan (maks. 30 entri terakhir) */
function logChange(t,before){
  let who='—';try{who=localStorage.getItem('rencala.me')||'—'}catch(_){}
  const L=t.log=Array.isArray(t.log)?t.log:[];
  const at=Date.now(), f=v=>(v===undefined||v===null||v==='')?'—':String(v);
  if(!before){L.push({at,who,msg:'Dibuat'})}
  else{
    if(before.stat!==t.stat)L.push({at,who,msg:`Status ${f(before.stat)} → ${f(t.stat)}`});
    if((before.prog||0)!==(t.prog||0))L.push({at,who,msg:`Progres ${before.prog||0}% → ${t.prog||0}%`});
    if(before.start!==t.start||before.end!==t.end)L.push({at,who,msg:`Jadwal ${f(before.start)}–${f(before.end)} → ${f(t.start)}–${f(t.end)}`});
    if(before.title!==undefined&&before.title!==t.title)L.push({at,who,msg:`Judul “${f(before.title)}” → “${f(t.title)}”`});
    if((before.who||'')!==(t.who||''))L.push({at,who,msg:`PIC ${f(before.who)} → ${f(t.who)}`});
  }
  if(L.length>30)L.splice(0,L.length-30);
}
$("#saveTask").onclick=async()=>{
  if($('#ckNew')&&$('#ckNew').value.trim())addCK();if($('#cmNew')&&$('#cmNew').value.trim())addCM();
  const type=$('#fType').value, title=$("#fTitle").value.trim(), s0=pDMY($("#fStart").value), e0=type==='milestone'?s0:pDMY($("#fEnd").value), s=s0==null?'':fd(s0), e=e0==null?'':fd(e0);
  if(!title){if(typeof window.setTaskTab==='function')window.setTaskTab('detail');$("#tErr").textContent="Isi judul aktivitas dulu.";return $("#fTitle").focus()}
  if(!s||!e){if(typeof window.setTaskTab==='function')window.setTaskTab('detail');return $("#tErr").textContent="Isi tanggal mulai dan selesai dengan format dd/mm/yyyy."}
  if(e<s){if(typeof window.setTaskTab==='function')window.setTaskTab('detail');return $("#tErr").textContent="Tanggal selesai tidak boleh sebelum tanggal mulai."}
  const who=$("#fWho")?$("#fWho").value.trim():(editing?(editing.who||""):"");
  const v={type,title,stat:$("#fStatus").value,prio:$("#fPrio").value,start:s,end:e,who,parent:type==='phase'?'':$('#fParent').value,pred:normPred($('#fPred').value),prog:Math.max(0,Math.min(100,parseInt($('#fProg').value)||0)),note:$('#fNote').value.trim(),chk:CKL.filter(x=>x.t),cm:CMT};
  if(type==='phase'){v.pred='';v.prog=0}
  v.status=v.prog>=100?'done':v.prog>0?'doing':'todo';
  v.dur=type==='milestone'?0:Math.max(1,workdays(pd(s),pd(e)));
  const manual=editing?(v.stat!==editing.stat):(v.stat!=='open'),progChg=editing?(v.prog!==pg(editing)):false;
  const before=editing?{title:editing.title,stat:editing.stat,prog:editing.prog,start:editing.start,end:editing.end,who:editing.who}:null;
  /* Konfirmasi: tahap ditandai selesai padahal masih ada sub-aktivitas terbuka */
  if(type==='phase'&&editing&&v.stat==='done'&&editing.stat!=='done'){
    const openKids=S.tasks.filter(t=>t.pid===editing.pid&&t.parent===editing.id&&t.stat!=='done'&&t.status!=='done').length;
    if(openKids){
      if(confirmOpen)return;       // cegah dialog ganda saat tombol diklik berulang
      confirmOpen=true;
      let ok=false;
      try{ok=await rcConfirm('Tandai tahap selesai?',`Masih ada ${openKids} sub-aktivitas yang belum selesai. Tetap tandai tahap ini selesai?`,'Ya, tandai selesai',false)}finally{confirmOpen=false}
      if(!ok)return;
    }
  }
  let tk;
  if(editing){Object.assign(editing,v);tk=editing}
  else{const p=proj();p.n=(p.n||0)+1;tk=Object.assign({id:uid(),pid:p.id,num:p.n,ord:maxOrd()+1},v);S.tasks.push(tk)}
  logChange(tk,before);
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
      :ch?`<b>Child Project</b> · Bagian dari Parent Project <b>${esc(ch.name)}</b>.`:`<b>Proyek Tunggal</b> · <span class='rc-desk-only'>Klik</span><span class='rc-mob-only'>Ketuk</span> tombol <b>+</b> di bawah Project ID atau header untuk menambah Child Project.`;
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
  if(armed!==p.id){
    if(typeof closeMore==='function')closeMore();
    const n=S.tasks.filter(t=>t.pid===p.id&&t.type!=='phase').length,rq=delRq()&&SYNCED[p.id]!==undefined;
    rcConfirm(rq?'Ajukan penghapusan?':'Hapus proyek ini?',rq?`Permintaan hapus “${p.name}” akan dikirim ke Admin.`:`“${p.name}” dan ${n} aktivitasnya akan dihapus. Tindakan ini tidak bisa dibatalkan.`,rq?'Ajukan':'Hapus proyek',true).then(ok=>{if(ok&&document.body.contains(b)&&proj()&&proj().id===p.id){armed=p.id;b.click()}});
    return false}
  armed=null;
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
const clearProjFilters=()=>{FS='';Q='';if(typeof PDQ!=='undefined')PDQ='';if(typeof PDF!=='undefined')PDF='all';if($('#q'))$('#q').value='';if($('#fs'))$('#fs').value=''};
if($('#backParentBtn'))$('#backParentBtn').onclick=()=>{const par=parentOf(proj());if(par){clearProjFilters();S.cur=par.id;RESET=1;S.view='dash';render()}};
document.querySelector(".crumb").onclick=e=>{
  const a=e.target.closest("[data-crumb]");if(!a)return;
  e.preventDefault();
  const c=a.dataset.crumb;
  if(c==='home'){S.view='home';render()}
  else{if(S.cur!==c)clearProjFilters();S.cur=c;RESET=1;S.view='dash';render()}
};
document.querySelector(".tabs").onclick=e=>{const b=e.target.closest(".tab");if(b){S.view=b.dataset.v;render()}};
$("#projects").onclick=e=>{
  const addc=e.target.closest("[data-add-child]");
  if(addc){e.stopPropagation();openNewProjectModal('child',addc.dataset.addChild);return}
  const stg=e.target.closest("[data-sidetog]");
  if(stg){S.sideCollapsed=S.sideCollapsed||{};S.sideCollapsed[stg.dataset.sidetog]=!S.sideCollapsed[stg.dataset.sidetog];$('#projects').innerHTML=sideHTML();save();return}
  if(e.target.closest("[data-home]")){S.view='home';render();return}
  const b=e.target.closest("[data-p]");if(b){const sw=S.cur!==b.dataset.p||['params','home','admin'].includes(S.view);if(S.cur!==b.dataset.p)clearProjFilters();S.cur=b.dataset.p;RESET=1;if(sw)S.view='dash';render()}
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
  const pdo=e.target.closest('[data-pdopen]');if(pdo){if(S.cur!==pdo.dataset.pdopen)clearProjFilters();S.cur=pdo.dataset.pdopen;RESET=1;S.view='dash';return render()}
  const pdg=e.target.closest('[data-pdgantt]');if(pdg){if(S.cur!==pdg.dataset.pdgantt)clearProjFilters();S.cur=pdg.dataset.pdgantt;RESET=1;S.view='timeline';return render()}
  const pdp=e.target.closest('[data-pdprint]');if(pdp){return openPrintModal('child',pdp.dataset.pdprint)}
  const ptog=e.target.closest('[data-ptog]');if(ptog){S.collapsed=S.collapsed||{};const k='__pg_'+ptog.dataset.ptog;S.collapsed[k]=!S.collapsed[k];return render()}
  const ctog=e.target.closest('[data-ctog]');if(ctog){S.collapsed=S.collapsed||{};const k='__cg_'+ctog.dataset.ctog;S.collapsed[k]=!S.collapsed[k];return render()}
  if(e.target.closest('#colAllChildren')){S.collapsed=S.collapsed||{};const pid=proj().id,ks=childrenOf(pid).map(c=>'__cg_'+c.id),any=!S.collapsed['__pg_'+pid]&&ks.some(k=>!S.collapsed[k]);if(!any)S.collapsed['__pg_'+pid]=false;ks.forEach(k=>S.collapsed[k]=any);return render()}
  const och=e.target.closest('[data-open-child]');if(och){if(S.cur!==och.dataset.openChild)clearProjFilters();S.cur=och.dataset.openChild;RESET=1;S.view='dash';return render()}
  const cgt=e.target.closest('[data-cg-task]');if(cgt&&cgt.dataset.cgPid){
    if(e.target.closest('[data-tog]')){const tg2=e.target.closest('[data-tog]');S.collapsed[tg2.dataset.tog]=!S.collapsed[tg2.dataset.tog];return render()}
    if(S.cur!==cgt.dataset.cgPid)clearProjFilters();
    S.cur=cgt.dataset.cgPid;RESET=1;S.view='timeline';render();
    if(!LOCKED())openTask(cgt.dataset.cgTask);
    return;
  }
  const add=e.target.closest("[data-add]"); if(add)return openTask(null,add.dataset.add);
  const tg=e.target.closest('[data-tog]'); if(tg){S.collapsed[tg.dataset.tog]=!S.collapsed[tg.dataset.tog];return render()}
  const z=e.target.closest('[data-z]'); if(z){S.zoom=z.dataset.z;S.fitAll=false;RESET=1;return render()}
  if(e.target.closest('#fitAll')){S.fitAll=!S.fitAll;RESET=1;return render()}
  if(e.target.closest('[data-tlopts]')){document.body.classList.toggle('tl-opts');return}
  const mt=e.target.closest('[data-mobtl]'); if(mt){S.mobTl=mt.dataset.mobtl;RESET=0;return render()}
  if(e.target.closest('#lwBtn')){const c=curLW();if(c>260){S.lw0=c;S.lw=220}else S.lw=S.lw0>260?S.lw0:defLW();RESET=0;return render()}
  if(e.target.closest('#goToday')){if(S.fitAll){S.fitAll=false;RESET=1;render();return}const bx=$('#tl');bx.scrollLeft=Math.max(0,TX-Math.max(60,bx.clientWidth-curLW())/3);return}
  if(e.target.closest('#critBtn')){S.crit=!S.crit;return render()}
  if(e.target.closest('#colAll')){const ph=tasks().filter(t=>t.type==='phase'),any=ph.some(p=>!S.collapsed[p.id]);ph.forEach(p=>S.collapsed[p.id]=any);return render()}
  const ovf=e.target.closest('[data-ovfilter]');
  if(ovf){
    const val=ovf.dataset.ovfilter||'';
    FS=val;Q='';if($('#q'))$('#q').value='';if($('#fs'))$('#fs').value=FS;
    S.view='timeline';RESET=1;return render();
  }
  const pdf=e.target.closest('[data-pdfilter]');
  if(pdf){
    const val=pdf.dataset.pdfilter||'all';
    PDF=(PDF===val&&val!=='all')?'all':val;
    if(isParent(proj())){parentDash(proj());const tbl=document.querySelector('#view .pd-card');if(tbl)tbl.scrollIntoView({behavior:'smooth',block:'nearest'})}
    return;
  }
  const el=e.target.closest("[data-id]"); if(el)openTask(el.dataset.id);
};
$('#view').addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const hit=e.target.closest('[data-ovfilter],[data-pdfilter]');
  if(!hit)return;
  e.preventDefault();
  hit.dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
$('#view').addEventListener('input',e=>{if(e.target&&e.target.id==='pdQ'){PDQ=e.target.value;if(isParent(proj()))parentDash(proj())}});
$('#view').addEventListener('change',e=>{if(e.target&&e.target.id==='pdF'){PDF=e.target.value;if(isParent(proj()))parentDash(proj())}});


/* HP: Duplikat, Geser, dan Hapus dipindah ke menu ⋯ di header modal aktivitas */
(()=>{
  const ov=$('#ovTask'),head=ov&&ov.querySelector('.modal h3'),util=ov&&ov.querySelector('.acts-util');
  if(!head||!util)return;
  const home=util.parentNode;
  const btn=document.createElement('button');
  btn.type='button';btn.id='tkMoreBtn';btn.className='tk-more';btn.textContent='⋯';
  btn.setAttribute('aria-label','Aksi aktivitas lainnya');btn.setAttribute('aria-expanded','false');
  head.appendChild(btn);
  const toggle=on=>{util.classList.toggle('open',on);btn.setAttribute('aria-expanded',String(on))};
  const mq=matchMedia('(max-width:760px),(orientation:landscape) and (max-height:520px) and (max-width:1000px)');
  const place=()=>{toggle(false);if(mq.matches)head.appendChild(util);else home.insertBefore(util,home.firstChild)};
  mq.addEventListener('change',place);place();
  btn.addEventListener('click',e=>{e.stopPropagation();toggle(!util.classList.contains('open'))});
  ov.addEventListener('click',()=>toggle(false));
  /* modal ditutup atau dibuka ulang: menu selalu mulai tertutup */
  new MutationObserver(()=>{if(!ov.classList.contains('on'))toggle(false)}).observe(ov,{attributes:true,attributeFilter:['class']});
  /* aktivitas baru belum punya aksi apa pun */
  const sync=()=>{btn.hidden=$('#delTask').style.display==='none'};
  new MutationObserver(sync).observe($('#delTask'),{attributes:true,attributeFilter:['style']});sync();
})();

/* Simpan aktif hanya bila ada perubahan; perubahan yang belum disimpan tidak dibuang tanpa konfirmasi */
(()=>{
  const ov=$('#ovTask'),save=$('#saveTask');
  if(!ov||!save)return;
  const snap=()=>JSON.stringify([['fTitle','fStatus','fPrio','fStart','fEnd','fType','fParent','fPred','fProg','fWho','fNote','ckNew','cmNew'].map(id=>{const el=document.getElementById(id);return el?el.value.trim():''}),CKL,CMT]);
  let base='',wasOn=false;
  const dirty=()=>wasOn&&base!==''&&snap()!==base;
  const sync=()=>{save.disabled=!!editing&&base!==''&&!dirty()};
  new MutationObserver(()=>{
    const on=ov.classList.contains('on');
    if(on===wasOn)return;
    wasOn=on;base='';save.disabled=false;
    if(on)setTimeout(()=>{base=snap();sync()},0);
  }).observe(ov,{attributes:true,attributeFilter:['class']});
  ['input','change','click','keyup','drop','pointerup'].forEach(t=>ov.addEventListener(t,()=>setTimeout(sync,0)));

  let asking=false;
  const guard=(e,proceed)=>{
    if(!dirty()||ov.classList.contains('ro-ov'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(asking)return;asking=true;
    rcConfirm('Buang perubahan?','Perubahan pada aktivitas ini belum disimpan.','Buang',true).then(ok=>{asking=false;if(ok)proceed()});
  };
  window.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('#ovTask [data-close],#dupTask,#shiftFrom,#taskRiskBox button');
    if(b)guard(e,()=>{base=snap();b.click()});
  },true);
  window.addEventListener('mousedown',e=>{if(e.target===ov)guard(e,closeAll)},true);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&ov.classList.contains('on')&&!document.querySelector('.rcdlg.on'))guard(e,closeAll);
  },true);
})();

/* HP: Status & Progres naik ke bawah Judul; tanggal dipilih dari kalender tanpa memunculkan keyboard */
(()=>{
  const card=$('#ovTask .ov-prog-card'),title=$('#fTitle')&&$('#fTitle').closest('label'),adv=$('#tkAdv');
  if(!card||!title)return;
  const home=card.parentNode,marker=document.createComment('status');
  home.insertBefore(marker,card);
  const mq=matchMedia('(max-width:760px),(orientation:landscape) and (max-height:520px) and (max-width:1000px)');
  const place=()=>{
    if(mq.matches)title.after(card);else marker.after(card);
    ['fStart','fEnd'].forEach(id=>$('#'+id).setAttribute('inputmode',mq.matches?'none':'numeric'));
  };
  mq.addEventListener('change',place);place();
  /* pesan error Predecessor: buka Opsi lanjutan agar isiannya terlihat */
  if(adv)new MutationObserver(()=>{if($('#tErr').textContent.includes('Predecessor'))adv.open=true}).observe($('#tErr'),{childList:true,characterData:true,subtree:true});
})();

/* ---------- Editor predecessor per baris (ala Microsoft Project) ----------
   #fPred tetap menjadi sumber nilai; baris di bawah hanya cara mengisinya. */
const PRED_TYPES=[['FS','Selesai → Mulai (FS)'],['SS','Mulai → Mulai (SS)'],['FF','Selesai → Selesai (FF)'],['SF','Mulai → Selesai (SF)']];
let PRED_LIST=[];
function renderPredRows(t){
  const box=$('#predRows');if(!box)return;
  const pid=t?t.pid:S.cur;
  PRED_LIST=S.tasks.filter(x=>x.pid===pid&&x.type!=='phase'&&x!==t).sort((a,b)=>a.num-b.num);
  box.innerHTML='';
  preds({pred:normPred($('#fPred').value)}).forEach(([n,l,y])=>addPredRow(n,y,l));
  predHint();
}
function addPredRow(num,type,lag){
  const row=document.createElement('div');row.className='pred-row';
  const known=PRED_LIST.some(x=>x.num===num);
  row.innerHTML=`<select class='pred-id' aria-label='Aktivitas pendahulu'><option value=''>Pilih aktivitas…</option>${num&&!known?`<option value='${num}'>${num} · (tidak ditemukan)</option>`:''}${PRED_LIST.map(x=>`<option value='${x.num}'>${x.num} · ${esc(x.title)}</option>`).join('')}</select><select class='pred-type' aria-label='Tipe hubungan'>${PRED_TYPES.map(([v,l])=>`<option value='${v}'>${l}</option>`).join('')}</select><label class='pred-lag' title='Jeda dalam hari kerja. Angka negatif = mulai lebih awal'><span title="Jeda hari kerja setelah predecessor selesai. Angka negatif berarti mulai lebih awal (overlap)">Lag</span><input type='number' step='1' inputmode='numeric' aria-label='Lag dalam hari kerja'><span>hari</span></label><button type='button' class='pred-del' aria-label='Hapus predecessor' title='Hapus'>×</button>`;
  row.querySelector('.pred-id').value=num||'';
  row.querySelector('.pred-type').value=type||'FS';
  row.querySelector('input').value=lag||0;
  $('#predRows').appendChild(row);
  return row;
}
function syncPred(){
  const v=[...document.querySelectorAll('#predRows .pred-row')].map(r=>{
    const n=r.querySelector('.pred-id').value;if(!n)return '';
    const y=r.querySelector('.pred-type').value,l=parseInt(r.querySelector('input').value,10)||0;
    return n+(y!=='FS'||l?y:'')+(l?(l>0?'+':'')+l:'');
  }).filter(Boolean).join(', ');
  const inp=$('#fPred');
  if(inp.value!==v){inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}
  predHint();
}
/* Perkiraan tanggal mulai, memakai rumus yang sama dengan penjadwal */
function predHint(){
  const el=$('#predHint');if(!el)return;
  const type=$('#fType').value,s0=pDMY($('#fStart').value),e0=pDMY($('#fEnd').value);
  const me={type,dur:type==='milestone'?0:(s0!=null&&e0!=null&&e0>=s0?Math.max(1,workdays(s0,e0)):1)};
  const at=preds({pred:$('#fPred').value}).map(([n,l,y])=>{const p=PRED_LIST.find(x=>x.num===n);return p?pcon(me,p,l,y):null}).filter(x=>x!=null);
  el.textContent=at.length?'Perkiraan mulai setelah disimpan: '+dmy(nextWork(Math.max(...at))):'Angka lag negatif berarti boleh mulai lebih awal (lead).';
}
$('#predAdd').onclick=()=>{const r=addPredRow(0,'FS',0);r.querySelector('.pred-id').focus()};
$('#predRows').addEventListener('input',syncPred);
$('#predRows').addEventListener('change',syncPred);
$('#predRows').addEventListener('click',e=>{const b=e.target.closest('.pred-del');if(b){b.closest('.pred-row').remove();syncPred()}});
['fStart','fEnd','fType'].forEach(i=>$('#'+i).addEventListener('change',predHint));
function syncMsToggle(){const c=document.getElementById('fMs'),ty=document.getElementById('fType');if(c&&ty)c.checked=ty.value==='milestone'}
if(document.getElementById('fMs'))document.getElementById('fMs').addEventListener('change',e=>{const ty=document.getElementById('fType');if(!ty)return;ty.value=e.target.checked?'milestone':'task';ty.dispatchEvent(new Event('change'))});
if(document.getElementById('fType'))document.getElementById('fType').addEventListener('change',syncMsToggle);
