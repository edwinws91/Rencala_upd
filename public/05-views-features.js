/* ===== susun ulang baris, ubah lebar tabel, geser grafik ===== */
let ROWS=[];
const byOrd=(x,y)=>(x.ord!=null?x.ord:x.num)-(y.ord!=null?y.ord:y.num);
const maxOrd=()=>tasks().reduce((m,t)=>Math.max(m,t.ord!=null?t.ord:t.num),0);
const defLW=()=>{const b=(S.zoom||'day')==='day'?680:550;return innerWidth<=1100?Math.min(b,Math.max(300,Math.round(innerWidth*.4))):b};
function ROWH(){return innerWidth<=760||(innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight)?54:32}
const isMobLS=()=>innerHeight<=520&&innerWidth<=1000&&innerWidth>innerHeight;
const curLW=()=>{
  const mt=['split','chart','list'].includes(S.mobTl)?S.mobTl:(innerWidth<=760?'list':'split');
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
  const bnJump=e.target.closest('[data-bnjump]');
  if(bnJump){e.preventDefault();e.stopPropagation();const pid=bnJump.dataset.bnjump,vw=bnJump.dataset.bnv||'dash';S.cur=pid;RESET=1;S.view=vw;render();return}
  const trF=e.target.closest('[data-trfilter]');
  if(trF){e.preventDefault();const v=trF.dataset.trfilter;bnTrFilter=(bnTrFilter===v?'':v);render();return}
  if(e.target.closest('[data-trclose]')){e.preventDefault();bnTrFilter='';render();return}
  const t=e.target.closest('[data-bnt]');if(t){bnOpen(t.dataset.bnp,t.dataset.bnt);return}
  const bnRest=e.target.closest('[data-bnrestore]');
  if(bnRest){e.preventDefault();e.stopPropagation();if(typeof toggleArchiveProject==='function')toggleArchiveProject(bnRest.dataset.bnrestore,true);return}
  const bnEd=e.target.closest('[data-bned]');
  if(bnEd){e.preventDefault();e.stopPropagation();const row=bnEd.closest('[data-crp]'),dr=row&&row.querySelector('.bn-row-drawer');if(dr){const open=dr.hidden;dr.hidden=!open;bnEd.setAttribute('aria-expanded',String(open));row.classList.toggle('is-open',open);if(open){const inp=dr.querySelector('input');if(inp)setTimeout(()=>inp.focus(),30)}}return}
  const bnAsk=e.target.closest('[data-bnaskname]');
  if(bnAsk){e.preventDefault();if(typeof window.rcAskName==='function')window.rcAskName();return}
  const bnMk=e.target.closest('[data-bnmkswap]');
  if(bnMk){e.preventDefault();if(typeof bnPickHero==='function'){const sc=window.bnScope==='arch'?'arch':'active';const nLate=BA.filter(x=>bnIn(x.s,'late')).length;const soon=BA.filter(x=>!isParent(x.p)).reduce((a,x)=>a+(x.s.soon||0),0);bnPickHero(nLate,soon,sc,true);render();const nw=document.querySelector('#view .bn-mk-sprite');if(nw){nw.classList.add('is-pop');setTimeout(()=>nw.classList.remove('is-pop'),420)}}return}
  const o=e.target.closest('[data-bnopen]');if(o){e.preventDefault();bnOpen(o.dataset.bnopen);return}
  if(e.target.closest('[data-bnclear]')){bnQ='';bnP().f='all';render()}
});
$('#view').addEventListener('keydown',e=>{
  if(S.view!=='home')return;
  if(e.key==='Escape'&&bnTrFilter){e.preventDefault();bnTrFilter='';render();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-bnopen]')){e.preventDefault();bnOpen(e.target.dataset.bnopen)}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-kpi]')){e.preventDefault();e.target.click()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.bn-up-item,[data-trfilter]')){e.preventDefault();e.target.click()}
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
function syncBar(){let b=$('#syncBar');if(!b){b=document.createElement('div');b.id='syncBar';b.hidden=true;b.innerHTML='<span id="sbT"></span><button type="button" class="btn" id="sbR">Muat ulang</button><button type="button" class="btn ghost" id="sbF">Timpa dengan versi saya</button>';document.body.appendChild(b);
    $('#sbR').onclick=()=>reloadP(proj().id);$('#sbF').onclick=()=>{const id=proj().id;FORCE[id]=1;delete CONF[id];b.hidden=true;cloudPush()}}
  const p=proj(),c=p&&CONF[p.id],r=p&&REMX[p.id];b.hidden=!(c||r);
  if(c||r){$('#sbT').textContent=c?'Proyek ini sudah diubah dari perangkat lain, dan ada perubahan di perangkat ini yang belum tersimpan. Muat ulang akan membuang perubahan di perangkat ini.':'Proyek ini sudah diubah dari perangkat lain. Muat ulang?';$('#sbF').hidden=!c}
  const hb=$('#hBtn');if(hb)hb.hidden=$('#verBtn').hidden||NOS2||!SB_ON}
async function pollRevs(){if(!SB_ON||!cloudReady||NOS2||pushing||cloudTimer||document.hidden)return;try{const r=await rpc('proj_revs'),p=proj();if(p&&r[p.id]&&r[p.id].rev>(REV[p.id]||0)&&!CONF[p.id]){REMX[p.id]=1;syncBar()}}catch(e){warn('pollRevs',e)}}
setInterval(pollRevs,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollRevs()});
function histUI(){const p=proj();let o=$('#ovHist');if(!o){o=document.createElement('div');o.className='ov';o.id='ovHist';
    o.innerHTML='<div class="modal wide" role="dialog" aria-modal="true"><h3><svg class="ov-hico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg><span>Riwayat versi di server</span></h3><p style="margin:0 0 8px;color:#626F86;font-size:14px">Setiap simpan ke server dicatat otomatis (30 versi terakhir). Memulihkan menjadi versi terbaru, jadi masih bisa dibatalkan dari riwayat ini.</p><div id="hBody"></div><div class="acts"><button type="button" class="btn ghost" id="hClose" data-close="true">Tutup</button></div></div>';document.body.appendChild(o);$('#hClose').onclick=closeAll;
    $('#hBody').onclick=async e=>{const b=e.target.closest('[data-rv]');if(!b)return;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Klik lagi untuk memulihkan';return}
      const q=proj();try{const g=await rpc('proj_version_get',{p_id:q.id,p_pw:PW[q.id]||null,p_rev:+b.dataset.rv});if(!g.ok)return toast('Gagal memuat versi');putP(q.id,g.data);closeAll();render();toast('Versi dipulihkan')}catch(x){toast('Gagal memulihkan')}}}
  $('#hBody').textContent='Memuat…';o.classList.add('on');
  rpc('proj_versions',{p_id:p.id,p_pw:PW[p.id]||null}).then(r=>{const h=$('#hBody');if(!r.ok)return h.textContent='Tidak bisa memuat riwayat.';h.innerHTML=r.items.length?r.items.map(i=>`<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${stamp(Date.parse(i.saved_at))} · ${i.n_tasks} aktivitas</span><button type="button" class="btn ghost" data-rv="${i.rev}">Pulihkan</button></div>`).join(''):'Belum ada riwayat. Riwayat mulai tercatat dari simpan berikutnya.'}).catch(()=>{$('#hBody').textContent='Tidak bisa memuat riwayat.'})}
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
  const kosong=!R.length&&!childRisks.length;
  $('#view').innerHTML=`<div class='rk-page${kosong?' rk-kosong':''}'><div class='kpis rk'><div class='kpi'><small>Risiko terbuka</small><strong>${op.filter(r=>r.k==='risk').length}</strong></div><div class='kpi'><small>Isu terbuka</small><strong>${op.filter(r=>r.k==='issue').length}</strong></div><div class='kpi${op.some(r=>r.i==='tinggi')?' bad':''}'><small>Dampak tinggi (terbuka)</small><strong>${op.filter(r=>r.i==='tinggi').length}</strong></div><div class='kpi${od.length?' bad':''}'><small>Lewat target</small><strong>${od.length}</strong></div></div>
  ${mxHtml}
  <div class='tb'><button type="button" class='btn' id='rkAdd'>+ Tambah risiko / isu</button><div class='seg'>${[['','Semua'],['risk','Risiko'],['issue','Isu']].map(([k,n])=>`<button type="button" data-rkt='${k}' class='${k===ft?'on':''}'>${n}</button>`).join('')}</div><label class='sw' style='margin:0'><input type='checkbox' id='rkAll' ${all?'checked':''}> Tampilkan yang selesai</label><span class='hint'>${isPar?'Klik baris Child untuk membuka detail risikonya di Child Project.':'Klik baris untuk mengubah.'}</span></div>
  ${L.length?`<div class='rk-wrap'><table class='rk-tb'><thead><tr><th>Jenis</th><th>Uraian</th><th>Dampak</th><th>Tindak lanjut</th><th>PIC</th><th>Target</th><th>Status</th><th>Aktivitas</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`:`<div class='empty'>${R.length?(ft||cell?'Tidak ada yang cocok dengan filter ini.':'Semua risiko dan isu di proyek ini sudah selesai.'):(isPar?'Belum ada risiko atau isu langsung di level Parent Project.':'Belum ada risiko atau isu. Catat yang menghambat proyek di sini supaya tidak tercecer di chat.')}</div>`}
  ${isPar?`<div style='margin-top:16px'><h3 style='font-size:14px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin:0 0 8px'>Risiko &amp; Isu dari Child Project (${childFiltered.length})</h3>${childFiltered.length?`<div class='rk-wrap'><table class='rk-tb'><thead><tr><th>Child Project</th><th>Jenis</th><th>Uraian</th><th>Dampak</th><th>PIC</th><th>Target</th><th>Status</th><th>Aktivitas</th></tr></thead><tbody>${childFiltered.map(cRow).join('')}</tbody></table></div>`:`<div class='empty' style='padding:18px'>Tidak ada risiko atau isu yang cocok di Child Project.</div>`}</div>`:''}</div>`;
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

