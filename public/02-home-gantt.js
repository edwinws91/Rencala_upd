/* ===== BERANDA: halaman utama semua proyek ===== */
const bnP=()=>{const d=S.hp||(S.hp={f:'all',sort:'prod',mode:'list'});d.mode='list';return d;};
let bnQ='',BA=[],bnWas=false;
const bnF=[['all','Semua'],['run','Berjalan'],['ok','Sesuai jadwal'],['late','Terlambat'],['prod30','Produksi ≤ 30 hari'],['soon','Jatuh tempo 7 hari'],['risk','Ada risiko'],['plan','Belum mulai'],['done','Done'],['gap','Data belum lengkap'],['locked','Terkunci']];
const bnB={ok:['Sesuai jadwal','#15803D','#ECFDF5','#16A34A'],late:['Terlambat','#B91C1C','#FEF2F2','#DC2626'],plan:['Belum mulai','#475569','#F1F5F9','#94A3B8'],empty:['Belum ada aktivitas','#475569','#F1F5F9','#CBD5E1'],done:['Done','#1D4ED8','#EFF6FF','#1D4ED8'],locked:['Terkunci','#475569','#F1F5F9','#64748B']};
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
  const fin=a=>a.map(t=>pd(t.end)).filter(Number.isFinite);
  const deployEnds=fin(T.filter(t=>deployRe.test(t.title)));
  if(deployEnds.length)return Math.max(...deployEnds);
  const allEnds=fin(T);
  return allEnds.length?Math.max(...allEnds):null;
}
function singleStats(p){
  const l=LK[p.id];if(l&&l.locked&&!l.ok)return{st:'locked',locked:1,n:0,prog:0,od:0,soon:0,prodDate:null};
  const T=S.tasks.filter(t=>t.pid===p.id&&t.type!=='phase'),n=T.length;
  if(!n)return{st:'empty',n:0,prog:0,od:0,soon:0,done:0,prodDate:null};
  const L=t=>{const s=pd(t.start),e=pd(t.end);return Number.isFinite(s)&&Number.isFinite(e)?Math.max(1,(e-s)/DAY+1):1};
  const w=T.reduce((a,t)=>a+L(t),0)||1,prog=Math.round(T.reduce((a,t)=>a+pg(t)*L(t),0)/w);
  const open=T.filter(t=>t.stat!=='done');
  const odL=open.filter(t=>{const e=pd(t.end);return Number.isFinite(e)&&e<today});
  const soonL=open.filter(t=>{const e=pd(t.end);return Number.isFinite(e)&&e>=today&&e<=today+7*DAY});
  const starts=T.map(t=>pd(t.start)).filter(Number.isFinite),ends=T.map(t=>pd(t.end)).filter(Number.isFinite);
  const s0=starts.length?Math.min(...starts):Infinity,e0=ends.length?Math.max(...ends):-Infinity,cnt={};
  Object.keys(ST).forEach(k=>cnt[k]=T.filter(t=>t.stat===k).length);
  const nx=open.filter(t=>{const e=pd(t.end);return Number.isFinite(e)&&e>=today}).sort((a,b)=>pd(a.end)-pd(b.end))[0];
  const st=!open.length?'done':odL.length?'late':(Number.isFinite(s0)&&s0>today&&!T.some(t=>t.stat!=='open'||pg(t)>0))?'plan':'ok';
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
  return `<button type="button" class="proj${o.child?' is-child':''}${on?' on':''}" data-p="${p.id}" title="${esc(p.name)}${p.pic?' · PIC: '+esc(p.pic):''}"><span class="pic" style="background:${p.color}">${esc(String(p.key||'').slice(0,2))}</span><span class="proj-title-txt">${p.pin?ICO_PIN_ON+' ':''}${esc(p.name)}${LK[p.id]&&LK[p.id].locked?' '+ICO_LOCK:''}</span>${badge}</button>`;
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
  if(smp.length){h+='<div class="side-sub">Contoh</div>'+smp.map(sideGroup).join('');if(pin.length||rest.length)h+='<div class="side-sep"></div>'}
  if(pin.length){h+='<div class="side-sub">Disematkan</div>'+pin.map(sideGroup).join('');if(rest.length)h+='<div class="side-sub">Semua proyek</div>'}
  h+=rest.map(sideGroup).join('');
  if(archP.length){
    const openArch=(archP.some(p=>p.id===S.cur)||window.__sideArchOpen)?' open':'';
    const sortedArch=archP.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'id',{numeric:true,sensitivity:'base'}));
    h+=`<details class="side-arch" id="sideArch"${openArch}><summary><span>Arsip (${archP.length})</span><span aria-hidden="true">▾</span></summary>${sortedArch.map(p=>sideItem(p,{search:true})).join('')}</details>`;
  }
  return h;
}
function bnPin(p){return `<button type="button" class="pin${p.pin?' on':''}" data-bnpin="${p.id}" aria-pressed="${!!p.pin}" aria-label="${p.pin?'Lepas sematan':'Sematkan'}: ${esc(p.name)}" title="${p.pin?'Lepas sematan':'Sematkan di atas'}">${p.pin?ICO_PIN_ON:ICO_PIN_OFF}</button>`}
function bnCard({p,s}){
  const lk=LK[p.id]&&LK[p.id].locked?ICO_LOCK+' ':'',par=isParent(p),parRef=parentOf(p),arch=!!p.archived;
  const ids=[p.projectId,p.crId].filter(Boolean).join(' · ');
  const kindTxt=par?'Parent':parRef?'Child':'Tunggal';
  const subTxt=s.locked?'Dilindungi password':lk+(ids?esc(ids)+' · ':'')+(par?s.childCount+' Child · '+s.n+' aktivitas':esc(p.key)+' · '+s.n+' aktivitas')+' · '+kindTxt;
  const addAct=!arch&&!parRef&&!s.locked?`<button type="button" class="id-add-btn card-add" data-bnaddchild="${p.id}" title="${par?'Tambah Child Project':'Tambah Child Project (jadikan Parent Project)'}"><span class="id-add-plus">+</span><span>${par?'Tambah Child':'Child'}</span></button>`:'';
  const archTag=arch?` <span class="arch-tag">Arsip</span>`:'';
  const canArchEd=typeof isArchAdmin==='function'&&isArchAdmin();
  const archAct=arch&&!s.locked&&canArchEd?`<div class="pc-arch-act"><button type="button" class="btn ghost" data-bnrestore="${p.id}">Pulihkan ke aktif</button></div>`:'';
  const head=`<div class="pc-h"><span class="pic big" style="background:${p.color}">${esc(String(p.key||'').slice(0,2))}</span><div class="pc-t"><b>${esc(p.name)}${archTag}</b><small>${subTxt}</small></div>${arch?'':bnPin(p)}</div>`;
  const open=`data-bnopen="${p.id}" tabindex="0" role="button" aria-label="Buka proyek ${esc(p.name)}"`;
  if(s.locked)return `<article class="pc" ${open}>${head}<div>${projectStatusBadge(p)}</div><div class="pc-lock">Buka proyek untuk memasukkan password. Isinya belum dimuat di perangkat ini.</div></article>`;
  if(s.st==='empty')return `<article class="pc" ${open}>${head}<div>${projectStatusBadge(p)}</div><div class="pc-note">${p.desc?esc(p.desc):(par?'Buka Parent Project untuk menambah Child Project.':'Buka proyek lalu tambahkan aktivitas pertama.')}</div>${addAct}${archAct}</article>`;
  const stack=Object.keys(ST).map(k=>s.cnt[k]?`<i style="flex:${s.cnt[k]};background:${SC[k]}" title="${ST[k]}: ${s.cnt[k]}"></i>`:'').join('');
  const per=isFinite(s.s0)&&isFinite(s.e0)?dShort(s.s0)+' – '+dShort(s.e0):'–';
  const ac=par?[]:bnActive(p).act;
  const third=par?`<dd>${s.childCount} Child (${s.byStatus.prog||0} aktif, ${s.byStatus.done||0} selesai)</dd>`:(ac.length?`<dd title="${esc(ac.map(t=>t.title).join(', '))}">${esc(ac[0].title)}${ac.length>1?' +'+(ac.length-1)+' lainnya':''}</dd>`:s.st==='done'?'<dd>Semua selesai</dd>':'<dd>Belum ada yang berjalan</dd>');
  const late=s.od?`<div class="w2"><dt>Terlambat</dt><dd class="bad">${s.od} aktivitas</dd></div>`:'';
  return `<article class="pc${s.st==='late'&&!arch?' late':''}" ${open}>${head}<div>${projectStatusBadge(p)} <span class="mut" style="font-size:12px;margin-left:5px">Jadwal: ${bnBdg(s)}</span></div><div class="pc-p"><div class="pbar"><i style="width:${s.prog}%;background:${s.st==='done'?'var(--done)':'var(--accent)'}"></i></div><b>${s.prog}%</b></div><div class="pc-stack">${stack}</div><dl class="pc-m"><div><dt>Periode</dt><dd>${per}</dd></div><div><dt>Prod. Plan</dt><dd>${s.prodDate?dShort(s.prodDate):'–'}</dd></div><div class="w2"><dt>${par?'Ringkasan Child':'Sedang dikerjakan'}</dt>${third}</div>${late}</dl>${addAct}${archAct}</article>`;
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
  if(s.st==='done')return '<span class="bn-cd ok">Done</span>';
  const d=Math.round((s.prodDate-today)/DAY);
  if(d<0)return `<span class="bn-cd bad">Terlambat ${-d} hari</span>`;
  if(d===0)return '<span class="bn-cd warn">Hari ini</span>';
  if(d<=14)return `<span class="bn-cd warn">H-${d}</span>`;
  return `<span class="bn-cd info">${d} hari lagi</span>`;
}
function bnNow(p,s){
  if(s.locked)return `<span class="mut bn-now-one">${ICO_LOCK} Dilindungi password</span>`;
  if(isParent(p)){
    if(!s.childCount)return '<span class="mut bn-now-one">Belum ada Child Project</span>';
    const lateNote=s.lateChildren.length?` · <em class="bn-now-late">${s.lateChildren.length} terlambat</em>`:'';
    return `<div class="bn-now-line"><span class="bn-now-txt">${s.childCount} Child (${s.byStatus.done||0} selesai${lateNote})</span></div>`;
  }
  const {T,open,act}=bnActive(p);
  if(!T.length)return '<span class="mut bn-now-one">Belum ada aktivitas</span>';
  if(!open.length)return '<span class="bn-ok bn-now-one">Semua selesai</span>';
  if(!act.length){
    const nx=open.filter(t=>pd(t.start)>today).sort((a,b)=>pd(a.start)-pd(b.start))[0];
    if(nx)return `<div class="bn-now-line" title="${qa(nx.title)}"><span class="bn-now-txt">Berikutnya: ${esc(nx.title)}</span><em>${dShort(pd(nx.start))}</em></div>`;
    return '<span class="mut bn-now-one">Tidak ada aktivitas hari ini</span>';
  }
  const t0=act[0];
  return `<div class="bn-now-line" title="${qa(act.map(t=>t.title).join(', '))}"><i style="background:${SC[t0.stat]}"></i><span class="bn-now-txt">${esc(t0.title)}</span><em>s/d ${dShort(pd(t0.end))}</em></div>`+(act.length>1?`<small class="mut bn-more">+${act.length-1} aktivitas lain</small>`:'');
}
function bnCrTable(L){
  const hd=`<div class="bn-hd"><span>Proyek</span><span>Fokus saat ini</span><span>Progres</span><span>Target rilis</span><span>Status</span></div>`;
  const sepH=(a,b)=>`<div class="bn-sep"><b>${a}</b>${b?`<span>${b}</span>`:''}</div>`;
  const rows=L.map(({p,s})=>{
    const par=isParent(p),parRef=parentOf(p),locked=!!s.locked,arch=!!p.archived;
    const canEd=!!(window.ROLE&&typeof window.ROLE.canEdit==='function'&&window.ROLE.canEdit(p.id));
    const has=!locked&&(par?s.childCount>0&&s.n>0:s.n>0);
    const col=s.st==='late'?'#DC2626':s.st==='done'?'#15803D':'#1D4ED8';
    const rk=locked?0:(par?[p].concat(childrenOf(p.id)).filter(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok)).reduce((a,c)=>a+rkOpen(c).length,0):rkOpen(p).length);
    const kindTxt=par?'Parent':parRef?'Child':'Tunggal';
    const idInline=!parRef&&p.crId?esc(p.crId):(p.projectId?esc(p.projectId):'');
    const metaParts=[];
    if(idInline)metaParts.push(idInline);
    if(locked)metaParts.push('Terkunci');
    else if(par)metaParts.push(s.childCount+' Child');
    else metaParts.push(has?s.n+' aktivitas':'Kosong');
    metaParts.push(kindTxt);
    if(p.pic)metaParts.push(esc(p.pic));
    const metaParent=parRef?` · <a href="#" class="bn-parent-link" data-bnopen="${parRef.id}">${esc(parRef.name)}</a>`:'';
    const hasDup=!!(p.crId&&crOwner(p.crId,p.id));
    const hasGap=canEd&&!locked&&!arch&&(hasDup||(!par&&(!p.projectId||!p.crId)));
    const gapTitle=hasDup?'CR ID duplikat — klik Atur untuk memperbaiki':'ID proyek belum lengkap — klik Atur';
    const warnDot=hasGap?`<span class="bn-gap-dot${hasDup?' is-dup':''}" title="${gapTitle}" aria-label="${gapTitle}"></span>`:'';
    const condNotes=[];
    if(has&&s.soon)condNotes.push(`${s.soon} jatuh tempo`);
    if(rk)condNotes.push(`<span class="bn-cn-rk">${rk} risiko</span>`);
    const condSub=condNotes.length?`<div class="bn-cond-sub">${condNotes.join(' · ')}</div>`:'';
    const editBtn=canEd&&!locked?`<button type="button" class="bn-ed-btn" data-bned="${p.id}" aria-expanded="false" title="Ubah ID, deskripsi, atau Child Project" aria-label="Atur ${qa(p.name)}">${ICO_EDIT}</button>`:'';
    const archTag=arch?` <span class="bn-arch-txt">· Arsip</span>`:'';
    const drawerHTML=canEd&&!locked?`<div class="bn-row-drawer" hidden>
      <div class="bn-dr-grid">
        <label class="bn-dr-f${!par&&!p.projectId?' miss':''}"><span>Project ID</span><input class="cr-in" data-crf="projectId" maxlength="${isChild(p)?13:10}" value="${esc(p.projectId||'')}" placeholder="mis. CR202601" aria-label="Project ID"></label>
        <label class="bn-dr-f${!par&&!p.crId?' miss':hasDup?' dup':''}"><span>CR ID</span><input class="cr-in" data-crf="crId" maxlength="10" value="${esc(p.crId||'')}" placeholder="mis. CR00001" aria-label="CR ID"></label>
        <label class="bn-dr-f bn-dr-desc"><span>Deskripsi</span><input class="cr-in" data-crf="desc" value="${esc(p.desc||'')}" placeholder="Ringkasan singkat proyek…" aria-label="Deskripsi"></label>
      </div>
      <div class="bn-dr-foot">
        <div class="bn-warn">${bnWarn(p)}</div>
        ${!arch&&!parRef?`<button type="button" class="id-add-btn" data-bnaddchild="${p.id}" title="${par?'Tambah Child Project di bawah Parent ini':'Tambah Child Project &amp; otomatis jadikan Parent Project'}" aria-label="Tambah Child Project di bawah ${qa(p.name)}"><span class="id-add-plus">+</span><span>Child Project</span></button>`:''}
        ${arch&&typeof isArchAdmin==='function'&&isArchAdmin()?`<button type="button" class="btn ghost" data-bnrestore="${p.id}">Pulihkan ke aktif</button>`:''}
      </div>
    </div>`:(arch&&!locked&&typeof isArchAdmin==='function'&&isArchAdmin()?`<div class="bn-row-drawer is-slim"><button type="button" class="btn ghost" data-bnrestore="${p.id}">Pulihkan ke aktif</button></div>`:'');
    return `<article class="bn-r st-${locked?'locked':s.st}${par?' is-parent':''}" data-crp="${p.id}">
      <div class="bn-row-main">
        <div class="bn-c bn-c-name">
          <div class="bn-nm">
            <button type="button" class="pic bn-pic-btn" style="background:${p.color}" data-bnopen="${p.id}" aria-label="Buka ${qa(p.name)}">${esc(String(p.key||'').slice(0,2))}</button>
            <div class="bn-nt">
              <div class="bn-title-line"><a href="#" class="cr-link" data-bnopen="${p.id}" title="${qa(p.name)}">${esc(p.name)}${archTag}</a>${warnDot}</div>
              <div class="bn-meta-line">
                <span class="bn-meta">${metaParts.join(' · ')}${metaParent}</span>
                ${!locked?`<span class="bn-qacts" aria-label="Pintasan cepat ${qa(p.name)}"><button type="button" class="bn-qa" data-bnjump="${p.id}" data-bnv="timeline" title="Buka Timeline">Timeline</button><button type="button" class="bn-qa" data-bnjump="${p.id}" data-bnv="board" title="Buka Papan Kanban">Kanban</button><button type="button" class="bn-qa" data-bnjump="${p.id}" data-bnv="risk" title="Buka Risiko &amp; isu">Risiko</button></span>`:''}
              </div>
            </div>
          </div>
        </div>
        <div class="bn-c bn-c-stg"><span class="bn-lb">${par?'Ringkasan':'Fokus'}</span>${bnNow(p,s)}</div>
        <div class="bn-c bn-c-prog"><span class="bn-lb">Progres</span>
          <div class="bn-pwrap">
            <div class="bn-phead"><b class="bn-pct">${has||(par&&s.childCount)?s.prog+'%':'–'}</b><small>${has?`${s.done}/${s.n}`:(par&&s.childCount?`${s.byStatus.done||0}/${s.childCount}`:'—')}</small></div>
            <div class="bn-pbar"><i style="width:${has||(par&&s.childCount)?s.prog:0}%;background:${col}"></i></div>
          </div>
        </div>
        <div class="bn-c bn-c-prod"><span class="bn-lb">Target rilis</span>
          ${!locked&&s.prodDate?`<b class="bn-date">${dShort(s.prodDate)}</b>${bnProdChip(s)}`:'<span class="mut bn-now-one">—</span>'}
        </div>
        <div class="bn-c bn-c-cond"><span class="bn-lb">Status</span>
          <div class="bn-cond-row">
            <div class="bn-cond-txt">${bnBdg(s)}${condSub}</div>
            <div class="bn-row-acts">${editBtn}${arch?'':bnPin(p)}</div>
          </div>
        </div>
      </div>
      ${drawerHTML}
    </article>`;
  });
  const hasSmp=L.some(x=>isSmp(x.p));
  let bodyH='';
  if(hasSmp){
    bodyH+=sepH('Proyek contoh','')+hd;
    let switched=false;
    L.forEach((x,i)=>{
      const sm=isSmp(x.p);
      if(!sm&&!switched){switched=true;bodyH+=sepH('Proyek Anda','');}
      bodyH+=rows[i];
    });
  }else{
    bodyH=hd+rows.join('');
  }
  return `<div class="bn-rows">${bodyH}</div>`;
}
function bnEmptySVG(){
  return '<svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect x="14" y="22" width="92" height="76" rx="10" fill="#F1F5F9" stroke="#E4E7EC" stroke-width="1.5"/><rect x="26" y="40" width="40" height="8" rx="4" fill="#0F172A"/><rect x="40" y="56" width="52" height="8" rx="4" fill="#1D4ED8"/><rect x="30" y="72" width="30" height="8" rx="4" fill="#CBD5E1"/><circle cx="92" cy="30" r="14" fill="#0F172A"/><path d="M92 24v12M86 30h12" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';
}
function bnYourEmptyBox(){
  return `<section class="bn-yours-empty"><div class="bn-yours-copy"><div class="bn-yours-eye">Proyek Anda</div><h3>Belum ada proyek tim</h3><p>Buat proyek baru atau masukkan kode akses untuk mulai mengelola jadwal tim.</p></div><div class="bn-yours-acts"><button class="btn" id="bnEmptyNew" type="button">+ Proyek baru</button><button class="btn ghost" id="openCode" type="button">Masukkan kode akses</button></div></section>`;
}
function bnRes(){
  const hp=bnP(),sc=window.bnScope==='arch'?'arch':'active';
  const realCount=BA.filter(x=>!isSmp(x.p)).length;
  const L=bnSort(BA.filter(x=>(sc==='arch'?true:(hp.f==='all'||(!isSmp(x.p)&&bnIn(x.s,hp.f))))),hp.sort);
  if(!L.length){
    const filtered=!!(hp.f&&hp.f!=='all')||!!(typeof q!=='undefined'&&q);
    if(sc==='arch'&&!filtered)return `<div class="bn-empty-res empty"><h3>Belum ada proyek di Arsip</h3><p>Proyek yang diarsipkan akan tampil di sini.</p></div>`;
    return `<div class="bn-empty-res empty"><h3>Tidak ada proyek yang cocok dengan filter ini</h3><p>Coba ubah kata kunci atau hapus filter untuk melihat proyek lain.</p><button type="button" class="btn" data-bnclear>Hapus filter</button></div>`;
  }
  const countTxt=sc==='arch'?`${L.length} proyek di Arsip`:(realCount===0?`${L.length} proyek contoh · belum ada proyek Anda`:`${L.length} proyek${L.length!==BA.length?' dari '+BA.length:''}${L.some(x=>x.p.pin)?' · disematkan di atas':''}`);
  const hasFilter=sc==='active'&&hp.f!=='all';
  const resetLink=hasFilter?` <button type="button" class="bn-reset-link" data-bnclear>Reset filter</button>`:'';
  const yourBox=(sc==='active'&&realCount===0&&!q&&hp.f==='all')?bnYourEmptyBox():'';
  return `<div class="bn-count"><span>${countTxt}</span>${resetLink}</div>`+(hp.mode==='card'?`<div class="pcs">${L.map(bnCard).join('')}</div>`:bnCrTable(L))+yourBox;
}
function bnUserName(){
  try{return (localStorage.getItem('rencala.me')||'').trim().split(/\s+/)[0]||''}catch(_){return ''}
}
function bnGreeting(){
  const h=new Date().getHours();
  const sapa=h<11?'Selamat pagi':h<15?'Selamat siang':h<18?'Selamat sore':'Selamat malam';
  const nm=bnUserName();
  return nm?`${sapa}, ${esc(nm)}`:`${sapa}!`;
}
function bnTodayLabel(){
  try{return new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(_){return dmy(today)}
}
/* Kalimat penyemangat di Beranda: satu per hari, berganti tengah malam (waktu perangkat) */
const BN_QUOTES=[
  'Proyek tidak selesai sendiri. Sudah ditunggu semalaman, tetap sama.',
  'Satu tugas beres hari ini, satu alasan tidur lebih nyenyak.',
  'Rencana tanpa dikerjakan itu cuma dongeng berwarna-warni.',
  'Mulai saja dulu. Semangat biasanya datang telat.',
  'Deadline tidak pernah ghosting. Dia pasti datang.',
  'Pelan tidak apa-apa. Siput juga sampai, asal tidak rebahan.',
  'Kalimat “nanti saja” sudah terlalu banyak makan korban.',
  'Selesai dulu, kinclong kemudian.',
  'Masalah yang diceritakan lebih cepat kempes daripada yang dipendam.',
  'Kopi boleh habis, niat menyelesaikan jangan.',
  'Proyek besar itu cuma tugas kecil yang datang rombongan.',
  'Cicil hari ini, biar besok tidak kebut semalam.',
  'Kalau semuanya mendesak, tarik napas, lalu pilih satu.',
  'File bernama final_fix_banget.docx adalah tanda kita pantang menyerah.',
  'Tinggal sedikit lagi. Ya, memang sudah bilang begitu sejak Senin.',
  'Rapat selesai, kerjaannya belum. Yuk, giliran kerjaannya.',
  'Jangan lupa tanya kabar tugas yang sudah lama diam.',
  'Yang susah bukan tugasnya, tapi membuka berkasnya.',
  'Setiap centang adalah tepuk tangan kecil untuk diri sendiri.',
  'Jadwal mundur sedikit bukan kiamat. Menyerah baru repot.',
  'Bantu teman satu tugas, proyeknya maju, pahalanya juga.',
  'Catat risikonya sekarang, sebelum dia bikin kejutan ulang tahun.',
  'Istirahat sebentar boleh. Menghilang jangan.',
  'Tugas yang ditunda tidak mengecil, malah beranak.',
  'Kamu sudah sejauh ini. Sayang kalau garis akhirnya dianggurin.',
  'Orang sabar disayang tim. Orang yang update progres lebih disayang lagi.',
  'Hari Senin juga bisa produktif. Katanya sih, ayo kita buktikan.',
  'Kerjakan yang penting dulu, rapikan warna tabelnya belakangan.',
  'Proyek selesai rasanya seperti lepas sepatu sempit. Lega!',
  'Hari ini maju selangkah. Besok tinggal lanjut, bukan mulai.',
];
function bnHeroLine(sc){
  if(sc==='arch')return 'Arsip proyek tersimpan rapi untuk referensi kapan saja.';
  const d=new Date(),hari=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
  const NM=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][d.getDay()];
  const pool=BN_QUOTES.filter(q=>{const m=q.match(/Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu/);return !m||m[0]===NM});
  return pool[hari%pool.length];
}
let bnHeroPick=null;
let bnTrFilter='';
let bnAttWho='',bnAttOpen=null;
if(!window.__bnAttTogBound){
  window.__bnAttTogBound=true;
  document.addEventListener('toggle',e=>{
    const t=e.target;
    if(t&&t.isConnected&&t.matches&&t.matches('#view .bn details.bn-att'))bnAttOpen=t.open;
  },true);
}
/* Maskot Beranda: ganti tiap kunjungan, header dan kartu selalu beda karakter dan pose */
const BN_MK_KEY='rencala.mk.hero';
let bnClearPose='';
const bnAcak=a=>a[Math.floor(Math.random()*a.length)];
const bnLawan=w=>w==='renca'?'cala':'renca';
function bnPickHero(nLate,soon,sc){
  let prev=bnHeroPick;
  if(!prev)try{prev=JSON.parse(localStorage.getItem(BN_MK_KEY)||'null')}catch(_){}
  const who=prev&&prev.who?bnLawan(prev.who):bnAcak(['renca','cala']);
  const pool=sc==='arch'?['cari']:((nLate>0||soon>0)?['semangat','tunjuk','kopi']:['sapa','semangat','tunjuk','kopi']);
  const sisa=pool.filter(x=>!prev||x!==prev.pose);
  const pose=bnAcak(sisa.length?sisa:pool);
  bnHeroPick={who,pose,sc};
  bnClearPose=bnAcak(['kopi','semangat','sapa','tunjuk'].filter(x=>x!==pose&&x!==bnClearPose));
  try{localStorage.setItem(BN_MK_KEY,JSON.stringify(bnHeroPick))}catch(_){}
  return bnHeroPick;
}
function bnHeroMascot(nLate,soon,sc){
  if(!bnHeroPick||bnHeroPick.sc!==sc)bnPickHero(nLate,soon,sc);
  const {who,pose}=bnHeroPick;
  const name=who==='renca'?'Renca':'Cala';
  const alt=sc==='arch'?`${name} memeriksa arsip proyek`:pose==='semangat'?`${name} memberi semangat`:pose==='tunjuk'?`${name} mengajak cek proyek`:pose==='kopi'?`${name} menyapa santai`:`${name} menyapa`;
  return `<button type="button" class="bn-mk-sprite" data-bnmkswap="1" title="${name} · klik untuk ganti maskot" aria-label="${alt}"><img class="bn-hero-mk is-base" src="${who}-${pose}.webp" alt="" width="112" height="149" loading="eager"><img class="bn-hero-mk is-shut" src="${who}-${pose}-shut.webp" alt="" width="112" height="149" loading="eager"><img class="bn-hero-mk is-blink" src="${who}-${pose}-blink.webp" alt="" width="112" height="149" loading="eager"></button>`;
}
function home(){
  const hp=bnP();
  S.projects.forEach(p=>{delete p.manualStatus;delete p.processStage});
  const ALL_P=S.projects.filter(p=>!p.ph);
  const actList=ALL_P.filter(p=>!p.archived),archList=ALL_P.filter(p=>!!p.archived);
  if(window.bnScope==='arch'&&!archList.length)window.bnScope='active';
  const sc=window.bnScope==='arch'?'arch':'active';
  if(sc==='arch')bnTrFilter='';
  const baseList=sc==='arch'?archList:actList;
  BA=baseList.map(p=>{
    const s=pstats(p);
    s.rk=s.locked?0:(isParent(p)?[p].concat(childrenOf(p.id)).filter(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok)).reduce((a,c)=>a+rkOpen(c).length,0):rkOpen(p).length);
    s.gap=isParent(p)?!!(p.crId&&crOwner(p.crId,p.id)):(!p.projectId||!p.crId||!!crOwner(p.crId,p.id));
    return{p,s};
  });
  if(!ALL_P.length){
    bnTrFilter='';
    const RR=window.ROLE&&ROLE.state,canNew=!RR||(RR.legacy||RR.admin||RR.canCreate);
    $('#view').innerHTML=`<div id="vrHomeBar" class="vr-hbar" hidden></div><div class="rc-empty">${bnEmptySVG()}<h3>${canNew?'Belum ada proyek':'Belum ada proyek yang terlihat'}</h3><p>Buat proyek baru atau masukkan kode akses untuk mulai bekerja.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn" id="bnEmptyNew" type="button">+ Proyek baru</button><button class="btn ghost" id="openCode" type="button">Masukkan kode akses</button></div></div>`;
    if(typeof window.rcRenderVrHome==='function')window.rcRenderVrHome();
    if(!bnWas)$('#view').scrollTop=0;bnWas=true;
    return;
  }
  const CT=BA.filter(x=>!isSmp(x.p));   // proyek contoh tidak ikut dihitung di dashboard
  const n=k=>CT.filter(x=>bnIn(x.s,k)).length;
  const leafBA=CT.filter(x=>!isParent(x.p));
  const od=leafBA.reduce((a,x)=>a+(x.s.od||0),0),soon=leafBA.reduce((a,x)=>a+(x.s.soon||0),0),sp=leafBA.filter(x=>x.s.soon).length,lk=n('locked');
  const lateL=[],soonL=[];leafBA.forEach(x=>{(x.s.odL||[]).forEach(t=>lateL.push([x.p,t]));(x.s.soonL||[]).forEach(t=>soonL.push([x.p,t]))});
  const byEnd=(a,b)=>pd(a[1].end)-pd(b[1].end);lateL.sort(byEnd);soonL.sort(byEnd);
  const li=(a,cls)=>a.length?a.slice(0,5).map(([p,t])=>`<li class="${cls||''}" data-bnp="${p.id}" data-bnt="${t.id}" title="${qa(p.name)}"><div class="bn-ai-main"><b>${esc(p.key+'-'+t.num)}</b><em class="bn-tt">${esc(t.title)}</em></div><span class="bn-att-date">${dShort(pd(t.end))}</span></li>`).join('')+(a.length>5?`<li class="mut">+${a.length-5} lainnya</li>`:''):`<li class="mut">Tidak ada</li>`;
  const dist=Object.keys(bnB).map(k=>{const c=CT.filter(x=>x.s.st===k).length;return c?`<i style="flex:${c};background:${bnB[k][3]}" title="${bnB[k][0]}: ${c}"></i>`:''}).join('');
  const nLate=n('late'),nOk=CT.filter(x=>x.s.st==='ok').length;
  const rkL=[];leafBA.forEach(x=>{if(x.s.locked)return;rkOpen(x.p).forEach(r=>rkL.push([x.p,r]))});
  CT.filter(x=>isParent(x.p)&&!x.s.locked).forEach(x=>rkOpen(x.p).forEach(r=>rkL.push([x.p,r])));
  const rkRank={tinggi:0,sedang:1,rendah:2};rkL.sort((a,b)=>rkRank[a[1].i]-rkRank[b[1].i]||((a[1].due?pd(a[1].due):9e15)-(b[1].due?pd(b[1].due):9e15)));
  const rkHi=rkL.filter(([p,r])=>r.i==='tinggi').length,rkP=new Set(rkL.map(([p])=>p.id)).size;
  const rli=rkL.length?rkL.slice(0,5).map(([p,r])=>{const c=RK_I[r.i]||RK_I.sedang;const scCls=r.i==='tinggi'?'is-high':r.i==='rendah'?'is-low':'is-med';return `<li class="att-li-risk" data-bnr="${p.id}" title="${qa(p.name)}"><div class="bn-ai-main"><b>${esc(p.key)}</b><em class="bn-tt">${esc(r.t)}</em></div><span class="bn-rkl ${scCls}">${c[0]}</span></li>`}).join('')+(rkL.length>5?`<li class="mut">+${rkL.length-5} lainnya di tab Risiko &amp; isu</li>`:''):`<li class="mut">Tidak ada</li>`;
  const chips=sc==='arch'?'':bnF.filter(([k])=>!['late','soon','risk'].includes(k)).filter(([k])=>k==='all'||k===hp.f||n(k)).map(([k,l])=>`<button type="button" class="bn-chip${hp.f===k?' on':''}" data-bnf="${k}" aria-pressed="${hp.f===k}">${l}<b>${n(k)}</b></button>`).join('');
  const sortO=[['prod','Target rilis terdekat'],['recent','Terakhir dibuka'],['name','Nama A–Z'],['late','Paling banyak terlambat'],['due','Jatuh tempo terdekat']].map(([v,l])=>`<option value="${v}"${hp.sort===v?' selected':''}>${l}</option>`).join('');
  const scopeBtn=archList.length?`<div class="bn-scope" role="tablist" aria-label="Cakupan proyek"><button type="button" data-bnscope="active" class="${sc==='active'?'on':''}">Aktif <b>${actList.length}</b></button><button type="button" data-bnscope="arch" class="${sc==='arch'?'on':''}">Arsip <b>${archList.length}</b></button></div>`:'';
  const sumLine=bnHeroLine(sc);
  const attCols=(od?1:0)+(soon?1:0)+(rkL.length?1:0);
  const hasAttItems=sc==='active'&&(od||soon||rkL.length);
  const hasAtt=sc==='active'&&(od||soon||lk||rkL.length);
  if(!bnWas||!bnHeroPick||bnHeroPick.sc!==sc)bnPickHero(nLate,soon,sc);
  bnAttWho=bnLawan(bnHeroPick.who);
  const attOkIco='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>';
  const attBellIco='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  let attPeekTone='',attPeekSub='',attPeekHTML='';
  const attClear=sc==='active'&&!hasAtt;
  if(hasAttItems){
    attPeekTone=od?'is-late':soon?'is-soon':'is-risk';
    attPeekSub=od?'Cek yang terlambat dulu, yuk':soon?'Ada tenggat minggu ini':'Pantau risiko yang terbuka';
    const af=bnAttWho+'-intip';
    attPeekHTML=`<div class="mk-att-peek" aria-hidden="true"><span class="mk-face" style="width:68px"><img class="base on" src="${af}.webp" alt="" loading="eager" decoding="sync"><img class="shut on" src="${af}-shut.webp" alt="" loading="eager" decoding="sync"><img class="blink" src="${af}-blink.webp" alt="" loading="eager" decoding="sync"></span></div>`;
  }
  /* kartu "Semua terkendali": jumlah yang dipantau + tenggat terdekat */
  let clearHTML='';
  if(attClear){
    const who=bnAttWho,f=who+'-'+(bnClearPose||'sapa');
    const jml=leafBA.reduce((a,x)=>a+(x.s.n||0),0),beres=leafBA.reduce((a,x)=>a+(x.s.done||0),0);
    const nx=leafBA.filter(x=>x.s.nx).map(x=>[x.p,x.s.nx]).sort(byEnd)[0];
    let info='Belum ada aktivitas terjadwal.';
    if(nx){
      const [p,k]=nx,em=pd(k.end),hasD=Number.isFinite(em),hari=hasD?Math.round((em-today)/DAY):0;
      const tgl=hasD?dShort(em):'';
      const hLbl=hari===0?'hari ini':hari===1?'besok':hari<0?`terlambat ${Math.abs(hari)} hari`:`${hari} hari lagi`;
      info=`<button type="button" class="bn-clear-next" data-bnp="${p.id}" data-bnt="${k.id}"><small>Jatuh tempo terdekat${hasD?` · ${tgl} (${hLbl})`:''}</small><b>${esc(k.title)}</b><span>${esc(p.name)}</span></button>`;
    }else if(jml&&beres===jml)info=`Semua ${jml} aktivitas sudah selesai.`;
    clearHTML=`<div class="bn-att bn-att-clear bn-clear" role="region" aria-label="Status perhatian"><span class="mk-face bn-clear-mk" aria-hidden="true"><img class="base on" src="${f}.webp" alt=""></span><div class="bn-clear-body"><em>${who==='cala'?'Cala':'Renca'}</em><h3>Semua terkendali</h3><p>Tidak ada yang terlambat atau berisiko.${jml&&beres<jml?` <span>${beres} dari ${jml} aktivitas selesai.</span>`:''}</p><div class="bn-clear-info">${info}</div></div></div>`;
  }
  const attOpenAttr=(bnAttOpen!==null?bnAttOpen:innerWidth>760)?' open':'';
  const attHTML=sc==='active'?(hasAtt
    ?`<details class="bn-att"${attOpenAttr}><summary><span class="bn-att-title"><span class="bn-att-ico">${attBellIco}</span>Perlu perhatian${attPeekSub?`<small class="mk-att-sub">${attPeekSub}</small>`:''}</span><span class="bn-att-sum">${od+soon+rkL.length} item</span></summary><div class="grid2 cols-${Math.max(1,attCols)}">${od?`<section class="att-late"><h3><i class="att-dot"></i>Terlambat <small>${od}</small></h3><ul>${li(lateL,'att-li-late')}</ul></section>`:''}${soon?`<section class="att-soon"><h3><i class="att-dot"></i>Jatuh tempo 7 hari <small>${soon}</small></h3><ul>${li(soonL,'att-li-soon')}</ul></section>`:''}${rkL.length?`<section class="att-risk"><h3><i class="att-dot"></i>Risiko &amp; isu <small>${rkL.length}</small></h3><ul>${rli}</ul></section>`:''}</div>${lk?`<p class="mut bn-att-lk">${ICO_LOCK} ${lk} proyek terkunci, tenggatnya disembunyikan.</p>`:''}</details>`
    :clearHTML):'';
  const searchIco='<svg class="bn-qico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const icAll='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
  const icLate='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';
  const icSoon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
  const icRisk='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
  /* Live Jira-style task tracker metrics from unlocked active projects */
  let trackerHTML='';
  if(sc==='active'){
    const unlockedIds=new Set(leafBA.filter(x=>!x.s.locked).map(x=>x.p.id));
    const pById={};leafBA.forEach(x=>{pById[x.p.id]=x.p});
    const allTasks=S.tasks.filter(t=>unlockedIds.has(t.pid)&&t.type!=='phase');
    const stCnt={done:0,prog:0,pend:0,open:0};
    const prCnt={tinggi:0,sedang:0,rendah:0};
    let openTot=0;
    allTasks.forEach(t=>{
      const sk=stCnt[t.stat]!==undefined?t.stat:'open';
      stCnt[sk]++;
      if(sk!=='done'){
        openTot++;
        const pr=String(t.prio||'sedang').toLowerCase();
        if(pr==='tinggi'||pr==='high')prCnt.tinggi++;
        else if(pr==='rendah'||pr==='low')prCnt.rendah++;
        else prCnt.sedang++;
      }
    });
    const tTot=allTasks.length;
    const donePct=tTot?Math.round((stCnt.done/tTot)*100):0;
    const segOrder=[
      ['open','Open','#94A3B8'],
      ['prog','On Progress','#1D4ED8'],
      ['pend','Pending','#D97706'],
      ['done','Done','#15803D']
    ];
    const r=41,circ=2*Math.PI*r;
    let off=0;
    const trF=(sc==='active'&&bnTrFilter)?bnTrFilter:'';
    const segs=tTot?segOrder.map(([k,lbl,col])=>{
      const v=stCnt[k];if(!v)return '';
      const frac=v/tTot;
      const len=Math.max(frac*circ-(tTot>v?2.2:0),1.5);
      const isOn=trF==='stat:'+k;
      const isDim=trF&&trF.startsWith('stat:')&&!isOn;
      const out=`<circle class="bn-donut-seg${isOn?' is-on':''}${isDim?' is-dim':''}" cx="54" cy="54" r="${r}" fill="none" stroke="${col}" stroke-width="${isOn?13.5:11}" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" stroke-linecap="butt" data-trfilter="stat:${k}"><title>${lbl}: ${v} aktivitas (klik untuk lihat)</title></circle>`;
      off+=frac*circ;
      return out;
    }).join(''):'';
    const activeSt=trF.startsWith('stat:')?trF.slice(5):'';
    const centerNum=activeSt?(stCnt[activeSt]||0):tTot;
    const centerLbl=activeSt?((segOrder.find(x=>x[0]===activeSt)||[])[1]||'aktivitas'):'aktivitas';
    const donutSVG=`<div class="bn-tr-donut"><svg viewBox="0 0 108 108" width="112" height="112" role="img" aria-label="Diagram sebaran status aktivitas"><circle cx="54" cy="54" r="${r}" fill="none" stroke="#E8EEF6" stroke-width="11"/><g transform="rotate(-90 54 54)">${segs}</g></svg><div class="bn-tr-center"><strong>${centerNum}</strong><span>${esc(centerLbl)}</span></div></div>`;
    const legendHTML=segOrder.map(([k,lbl,col])=>{
      const v=stCnt[k];
      const pct=tTot?Math.round((v/tTot)*100):0;
      const isOn=trF==='stat:'+k;
      return `<div class="bn-lg-row is-click${isOn?' is-on':''}" data-trfilter="stat:${k}" role="button" tabindex="0" aria-pressed="${isOn}" title="Tampilkan aktivitas berstatus ${lbl}"><span class="bn-lg-name"><i style="background:${col}"></i>${lbl}</span><div class="bn-lg-track"><b style="width:${pct}%;background:${col}"></b></div><span class="bn-lg-num">${v}</span><span class="bn-lg-pct">${pct}%</span></div>`;
    }).join('');
    const prioRows=[
      ['tinggi','Tinggi','#DC2626','is-hi'],
      ['sedang','Sedang','#D97706','is-md'],
      ['rendah','Rendah','#15803D','is-lo']
    ].map(([k,lbl,col,cls])=>{
      const v=prCnt[k];
      const pct=openTot?Math.round((v/openTot)*100):0;
      const isOn=trF==='prio:'+k;
      return `<div class="bn-pr-row is-click ${cls}${isOn?' is-on':''}" data-trfilter="prio:${k}" role="button" tabindex="0" aria-pressed="${isOn}" title="Tampilkan aktivitas belum selesai berprioritas ${lbl}"><span class="bn-pr-lbl"><i></i>${lbl}</span><div class="bn-pr-track"><b style="width:${pct}%;background:${col}"></b></div><span class="bn-pr-val">${v}</span><span class="bn-pr-pct">${pct}%</span></div>`;
    }).join('');
    /* Beban tim (Asana Workload / Jira Assignee Statistics) */
    const whoMap=new Map();
    let unassignedOpen=0;
    allTasks.forEach(t=>{
      const raw=(t.who||'').trim();
      const sk=stCnt[t.stat]!==undefined?t.stat:'open';
      if(!raw){if(sk!=='done')unassignedOpen++;return}
      const key=raw.toLowerCase();
      if(!whoMap.has(key))whoMap.set(key,{name:raw,done:0,prog:0,pend:0,open:0,late:0,tot:0});
      const o=whoMap.get(key);
      o[sk]++;o.tot++;
      if(sk!=='done'&&t.end&&pd(t.end)<today)o.late++;
    });
    const whoList=[...whoMap.values()].sort((a,b)=>((b.tot-b.done)-(a.tot-a.done))||(b.late-a.late)||a.name.localeCompare(b.name,'id'));
    const whoMaxOpen=Math.max(1,...whoList.map(o=>o.tot-o.done),...whoList.map(o=>o.tot));
    const whoIni=nm=>nm.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
    const avCols=['#1D4ED8','#0F766E','#4338CA','#B45309','#BE123C','#0369A1'];
    const whoAvCol=nm=>{let h=0;for(let i=0;i<nm.length;i++)h=(h*31+nm.charCodeAt(i))>>>0;return avCols[h%avCols.length]};
    const whoOpenCnt=o=>o.tot-o.done;
    let trDrawerHTML='';
    if(trF){
      const sepIdx=trF.indexOf(':');
      const fk=sepIdx>-1?trF.slice(0,sepIdx):trF;
      const fv=sepIdx>-1?trF.slice(sepIdx+1):'';
      const taskPrio=t=>{const pr=String(t.prio||'sedang').toLowerCase();return pr==='tinggi'||pr==='high'?'tinggi':pr==='rendah'||pr==='low'?'rendah':'sedang'};
      const stMeta=Object.fromEntries(segOrder.map(([k,l,c])=>[k,[l,c]]));
      const prMeta={tinggi:['Tinggi','#DC2626'],sedang:['Sedang','#D97706'],rendah:['Rendah','#15803D']};
      const whoTarget=fk==='who'?decodeURIComponent(fv):'';
      const whoEntry=fk==='who'&&whoTarget!=='__none'?whoMap.get(whoTarget.toLowerCase()):null;
      const matches=allTasks.filter(t=>{
        const sk=stCnt[t.stat]!==undefined?t.stat:'open';
        if(fk==='stat')return sk===fv;
        if(fk==='prio')return sk!=='done'&&taskPrio(t)===fv;
        if(fk==='who'){
          const raw=(t.who||'').trim().toLowerCase();
          return whoTarget==='__none'?(sk!=='done'&&!raw):(raw===whoTarget.toLowerCase());
        }
        return false;
      }).sort((a,b)=>((a.stat==='done')-(b.stat==='done'))||((a.end?pd(a.end):9e15)-(b.end?pd(b.end):9e15))||String(a.title||'').localeCompare(String(b.title||'')));
      const dTitle=fk==='stat'?`Status: ${(stMeta[fv]||[fv])[0]}`:fk==='who'?(whoTarget==='__none'?'Belum ada PIC (terbuka)':`Tugas: ${whoEntry?whoEntry.name:whoTarget}`):`Prioritas ${(prMeta[fv]||[fv])[0]} (belum selesai)`;
      const dCol=fk==='stat'?(stMeta[fv]||['','#1D4ED8'])[1]:fk==='who'?(whoTarget==='__none'?'#64748B':whoAvCol(whoEntry?whoEntry.name:whoTarget)):(prMeta[fv]||['','#1D4ED8'])[1];
      const rowsHTML=matches.length?matches.slice(0,15).map(t=>{
        const p=pById[t.pid];if(!p)return '';
        const sk=stCnt[t.stat]!==undefined?t.stat:'open';
        const em=t.end?pd(t.end):NaN,okEnd=Number.isFinite(em);
        const isLate=sk!=='done'&&okEnd&&em<today;
        const dTxt=okEnd?dShort(em):'–';
        const pr=taskPrio(t);
        const tagTxt=fk==='stat'?((prMeta[pr]||['Sedang'])[0]):((stMeta[sk]||['Open'])[0]);
        const tagCol=fk==='stat'?((prMeta[pr]||['','#64748B'])[1]):((stMeta[sk]||['','#64748B'])[1]);
        return `<button type="button" class="bn-td-row" data-bnp="${p.id}" data-bnt="${t.id}" title="Buka ${qa(t.title)} di ${qa(p.name)}">
          <span class="bn-td-key">${esc(p.key+'-'+t.num)}</span>
          <span class="bn-td-title">${esc(t.title)}</span>
          <span class="bn-td-proj">${esc(p.name)}</span>
          <span class="bn-td-tag" style="--tc:${tagCol}">${esc(tagTxt)}</span>
          <span class="bn-td-date${isLate?' is-late':''}">${dTxt}${isLate?' · lewat':''}</span>
        </button>`;
      }).join(''):`<div class="bn-td-empty">Tidak ada aktivitas yang cocok dengan filter ini.</div>`;
      const moreTxt=matches.length>15?`<div class="bn-td-more">+${matches.length-15} aktivitas lainnya — buka proyek untuk daftar lengkap.</div>`:'';
      trDrawerHTML=`<div class="bn-tr-drawer" role="region" aria-label="Daftar aktivitas terfilter">
        <div class="bn-td-head">
          <div class="bn-td-hl"><i style="background:${dCol}"></i><b>${esc(dTitle)}</b><span class="bn-td-cnt">${matches.length} aktivitas</span></div>
          <button type="button" class="bn-td-close" data-trclose="1" aria-label="Tutup daftar aktivitas">Tutup ×</button>
        </div>
        <div class="bn-td-list">${rowsHTML}</div>${moreTxt}
      </div>`;
    }
    const whoShow=whoList.slice(0,4);
    const whoRowsHTML=whoShow.length?whoShow.map(o=>{
      const enc=encodeURIComponent(o.name.toLowerCase());
      const isOn=trF==='who:'+enc;
      const openN=whoOpenCnt(o);
      const wScale=Math.max(12,Math.round((o.tot/whoMaxOpen)*100));
      const segsW=[['open','#94A3B8',o.open],['prog','#1D4ED8',o.prog],['pend','#D97706',o.pend],['done','#15803D',o.done]]
        .filter(x=>x[2]>0).map(([k,c,v])=>`<i style="flex:${v};background:${c}" title="${ST[k]}: ${v}"></i>`).join('');
      const metaSub=o.late?`${openN} aktif · <em class="is-late">${o.late} lewat</em>`:`${openN} aktif · ${o.done} selesai`;
      return `<button type="button" class="bn-who-row${isOn?' is-on':''}" data-trfilter="who:${enc}" aria-pressed="${isOn}" title="Lihat semua aktivitas ${qa(o.name)}">
        <span class="bn-who-av" style="background:${whoAvCol(o.name)}" aria-hidden="true">${esc(whoIni(o.name))}</span>
        <span class="bn-who-main">
          <span class="bn-who-top"><b class="bn-who-nm">${esc(o.name)}</b><span class="bn-who-meta">${metaSub}</span></span>
          <span class="bn-who-bar"><span class="bn-who-fill" style="width:${wScale}%">${segsW}</span></span>
        </span>
      </button>`;
    }).join(''):'';
    const whoUnassignedHTML=unassignedOpen>0?`<button type="button" class="bn-who-un${trF==='who:__none'?' is-on':''}" data-trfilter="who:__none" aria-pressed="${trF==='who:__none'}"><span>${unassignedOpen} aktivitas terbuka belum ada PIC</span><span aria-hidden="true">Lihat →</span></button>`:'';
    const openTasks=allTasks.filter(t=>t.stat!=='done'&&t.end&&Number.isFinite(pd(t.end)));
    const msUp=openTasks.filter(t=>t.type==='milestone'&&pd(t.end)>=today).sort((a,b)=>pd(a.end)-pd(b.end));
    const tkUp=openTasks.filter(t=>t.type!=='milestone'&&pd(t.end)>=today).sort((a,b)=>pd(a.end)-pd(b.end));
    const upPick=msUp.concat(tkUp).slice(0,3);
    const upHTML=upPick.length?upPick.map(t=>{
      const p=pById[t.pid];if(!p)return '';
      const isMs=t.type==='milestone';
      const em=pd(t.end);
      const dDiff=Math.round((em-today)/DAY);
      const dLbl=dDiff===0?'Hari ini':dDiff===1?'Besok':dShort(em);
      return `<div class="bn-up-item" data-bnp="${p.id}" data-bnt="${t.id}" role="button" tabindex="0" title="${qa(p.name+' · '+t.title)}"><span class="bn-up-ico${isMs?' is-ms':''}" aria-hidden="true">${isMs?'◆':'•'}</span><b class="bn-up-key">${esc(p.key+'-'+t.num)}</b><span class="bn-up-t">${esc(t.title)}</span><em class="bn-up-d${dDiff<=3?' is-soon':''}">${dLbl}</em></div>`;
    }).join(''):`<div class="bn-up-empty">Belum ada jadwal mendatang.</div>`;
    /* Portfolio Mini-Timeline (Jira Plans / Linear Initiatives style) */
    const rmItems=CT.filter(x=>!x.s.locked&&x.s.n>0&&isFinite(x.s.s0)&&isFinite(x.s.e0))
      .sort((a,b)=>((a.s.prodDate||a.s.e0)-(b.s.prodDate||b.s.e0))).slice(0,6);
    let roadmapHTML='';
    if(rmItems.length){
      const minT=Math.min(today,...rmItems.map(x=>x.s.s0))-3*DAY;
      const maxT=Math.max(today+14*DAY,...rmItems.map(x=>Math.max(x.s.e0,x.s.prodDate||x.s.e0)))+5*DAY;
      const span=Math.max(14*DAY,maxT-minT);
      const pctOf=t=>Math.max(0,Math.min(100,((t-minT)/span)*100));
      const todayPct=pctOf(today);
      const mTicks=[];
      const tdStart=new Date(minT);tdStart.setDate(1);
      if(tdStart.getTime()<minT)tdStart.setMonth(tdStart.getMonth()+1);
      const mNames=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
      while(tdStart.getTime()<=maxT&&mTicks.length<7){
        const mp=pctOf(tdStart.getTime());
        if(mp>4&&mp<96)mTicks.push(`<span class="bn-rm-tick" style="left:${mp.toFixed(1)}%">${mNames[tdStart.getMonth()]}</span>`);
        tdStart.setMonth(tdStart.getMonth()+1);
      }
      const rmRows=rmItems.map(({p,s})=>{
        const lPct=pctOf(s.s0);
        const endRef=Math.max(s.e0,s.prodDate||s.e0);
        const rPct=pctOf(endRef);
        const wPct=Math.max(4,rPct-lPct);
        const barCol=s.st==='late'?'#DC2626':s.st==='done'?'#15803D':p.color||'#1D4ED8';
        const dTxt=s.prodDate?dShort(s.prodDate):dShort(s.e0);
        const stTxt=s.st==='late'?`${s.od} telat`:s.st==='done'?'Done':`${s.prog}%`;
        return `<button type="button" class="bn-rm-row" data-bnopen="${p.id}" title="Buka ${qa(p.name)} (${s.prog}%)">
          <span class="bn-rm-proj"><i class="bn-rm-dot" style="background:${p.color||'#1D4ED8'}"></i><span class="bn-rm-nm">${esc(p.name)}</span></span>
          <span class="bn-rm-lane">
            <span class="bn-rm-today" style="left:${todayPct.toFixed(1)}%" aria-hidden="true"></span>
            <span class="bn-rm-bar" style="left:${lPct.toFixed(1)}%;width:${wPct.toFixed(1)}%;background:color-mix(in srgb,${barCol} 20%,#F1F5F9);border-color:color-mix(in srgb,${barCol} 45%,transparent)">
              <i style="width:${Math.max(0,Math.min(100,s.prog||0))}%;background:${barCol}"></i>
            </span>
          </span>
          <span class="bn-rm-end"><b class="${s.st==='late'?'is-late':s.st==='done'?'is-done':''}">${stTxt}</b> · ${dTxt}</span>
        </button>`;
      }).join('');
      const rmCountExtra=CT.filter(x=>!x.s.locked&&x.s.n>0&&isFinite(x.s.s0)&&isFinite(x.s.e0)).length-rmItems.length;
      const icMap='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h7"/><path d="M8 12h10"/><path d="M13 17h8"/></svg>';
      roadmapHTML=`<section class="bn-roadmap" aria-label="Peta jadwal proyek">
        <div class="bn-rm-head">
          <span class="bn-tr-title"><span class="bn-tr-ico is-teal">${icMap}</span>Peta jadwal proyek</span>
          <span class="bn-rm-legend"><i class="bn-rm-tline" aria-hidden="true"></i>Hari ini (${dShort(today)})${rmCountExtra>0?` · +${rmCountExtra} proyek lain`:''}</span>
        </div>
        <div class="bn-rm-scale"><span></span><div class="bn-rm-axis">${mTicks.join('')}<span class="bn-rm-today-lbl" style="left:${todayPct.toFixed(1)}%">Hari ini</span></div><span></span></div>
        <div class="bn-rm-list">${rmRows}</div>
      </section>`;
    }
    const icChart='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10Z"/></svg>';
    const icFlag='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>';
    const icUsers='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
    const whoCardHTML=whoShow.length
      ?`<div class="bn-tr-card bn-tr-who">
          <div class="bn-tr-head"><span class="bn-tr-title"><span class="bn-tr-ico is-teal">${icUsers}</span>Beban tim</span><span class="bn-tr-meta">${whoList.length} PIC</span></div>
          <div class="bn-who-list">${whoRowsHTML}</div>${whoUnassignedHTML}
        </div>`
      :'';
    if(tTot>0){
      const stLateCnt=allTasks.filter(t=>t.stat!=='done'&&t.end&&pd(t.end)<today).length;
      const stSoonCnt=allTasks.filter(t=>t.stat!=='done'&&t.end&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY).length;
      const sumFootHTML=`<div class="bn-tr-sumfoot">
        <div class="bn-tr-sf"><small>Done</small><b class="${stCnt.done?'is-ok':''}">${stCnt.done}/${tTot}</b></div>
      </div>`;
      trackerHTML=`<section class="bn-tracker${whoShow.length?' has-who':''}" aria-label="Pelacak ringkasan proyek">
        <div class="bn-tr-card">
          <div class="bn-tr-head"><span class="bn-tr-title"><span class="bn-tr-ico is-blue">${icChart}</span>Ringkasan status</span><span class="bn-tr-meta">${donePct}% selesai</span></div>
          <div class="bn-tr-body">${donutSVG}<div class="bn-tr-legend">${legendHTML}</div></div>
          ${sumFootHTML}
        </div>
        <div class="bn-tr-card">
          <div class="bn-tr-head"><span class="bn-tr-title"><span class="bn-tr-ico is-indigo">${icFlag}</span>Prioritas &amp; target</span><span class="bn-tr-meta">${openTot} terbuka</span></div>
          <div class="bn-tr-prio">${prioRows}</div>
          <div class="bn-tr-up"><div class="bn-tr-uplbl">Target berikutnya</div>${upHTML}</div>
        </div>
        ${whoCardHTML}
        ${trDrawerHTML}
      </section>${roadmapHTML}`;
    }
  }
  const setNameBtn=!bnUserName()&&typeof window.rcAskName==='function'?`<button type="button" class="bn-setname" data-bnaskname="1">Atur namamu</button>`:'';
  const heroArt=`<svg class="bn-hero-art" viewBox="0 0 380 146" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice"><line x1="40" y1="0" x2="40" y2="146" stroke="#1D4ED8" stroke-opacity=".09" stroke-dasharray="3 5"/><line x1="120" y1="0" x2="120" y2="146" stroke="#1D4ED8" stroke-opacity=".09" stroke-dasharray="3 5"/><line x1="200" y1="0" x2="200" y2="146" stroke="#1D4ED8" stroke-opacity=".22"/><line x1="280" y1="0" x2="280" y2="146" stroke="#1D4ED8" stroke-opacity=".09" stroke-dasharray="3 5"/><line x1="340" y1="0" x2="340" y2="146" stroke="#1D4ED8" stroke-opacity=".07" stroke-dasharray="3 5"/><rect x="64" y="24" width="118" height="14" rx="7" fill="#3B82F6" fill-opacity=".22"/><rect x="64" y="24" width="66" height="14" rx="7" fill="#2563EB" fill-opacity=".34"/><rect x="134" y="50" width="152" height="14" rx="7" fill="#10B981" fill-opacity=".22"/><rect x="134" y="50" width="84" height="14" rx="7" fill="#059669" fill-opacity=".32"/><rect x="88" y="76" width="96" height="14" rx="7" fill="#F59E0B" fill-opacity=".24"/><rect x="214" y="76" width="124" height="14" rx="7" fill="#6366F1" fill-opacity=".22"/><rect x="214" y="76" width="54" height="14" rx="7" fill="#4F46E5" fill-opacity=".28"/><rect x="176" y="102" width="136" height="14" rx="7" fill="#0EA5E9" fill-opacity=".20"/><circle cx="200" cy="20" r="3.5" fill="#1D4ED8" fill-opacity=".55"/><path d="M200 116 L207 123 L200 130 L193 123 Z" fill="#F59E0B" fill-opacity=".68"/><path d="M312 49 L318 55 L312 61 L306 55 Z" fill="#10B981" fill-opacity=".62"/><circle cx="326" cy="109" r="4" fill="#6366F1" fill-opacity=".42"/></svg>`;
  const heroHTML=`<section class="bn-hero">
    <div class="bn-hero-left">
      <div class="bn-hero-mk-wrap">${bnHeroMascot(nLate,soon,sc)}</div>
      <div class="bn-hero-copy">
        <div class="bn-hero-kicker">${bnTodayLabel()}${setNameBtn?'<span class="bn-kdot" aria-hidden="true">·</span>'+setNameBtn:''}</div>
        <h1 class="bn-hero-title">${bnGreeting()}</h1>
        <p class="bn-hero-sub">${sumLine}</p>
      </div>
    </div>
    ${heroArt}
  </section>`;
  const kpiHTML=sc==='active'?`<div class="kpis" role="region" aria-label="Ringkasan proyek">
    <div class="kpi click t-blue${hp.f==='all'?' on':''}" data-bnf="all" data-kpi="1" role="button" tabindex="0" title="Tampilkan semua proyek">
      <div class="kpi-top"><small>Proyek aktif</small><span class="kpi-ico">${icAll}</span></div>
      <strong>${CT.length}</strong>
      <div class="kpi-foot"><span class="bn-sub">${nOk} sesuai jadwal${lk?' · '+lk+' terkunci':''}</span><div class="bn-dist" role="img" aria-label="Sebaran status proyek">${dist}</div></div>
    </div>
    <div class="kpi click ${nLate?'t-bad bad':'t-ok'}${hp.f==='late'?' on':''}" data-bnf="late" data-kpi="1" role="button" tabindex="0" title="Filter: proyek terlambat">
      <div class="kpi-top"><small>Terlambat</small><span class="kpi-ico">${icLate}</span></div>
      <strong>${nLate}</strong>
      <div class="kpi-foot"><span class="bn-sub">${od?od+' aktivitas lewat tenggat':'Semua sesuai jadwal'}</span></div>
    </div>
    <div class="kpi click ${soon?'t-warn':'t-muted'}${hp.f==='soon'?' on':''}" data-bnf="soon" data-kpi="1" role="button" tabindex="0" title="Filter: ada aktivitas jatuh tempo 7 hari">
      <div class="kpi-top"><small>Jatuh tempo 7 hari</small><span class="kpi-ico">${icSoon}</span></div>
      <strong>${soon}</strong>
      <div class="kpi-foot"><span class="bn-sub">${sp?'di '+sp+' proyek minggu ini':'Tidak ada tenggat dekat'}</span></div>
    </div>
    <div class="kpi click ${rkHi?'t-bad bad':rkL.length?'t-indigo':'t-muted'}${hp.f==='risk'?' on':''}" data-bnf="risk" data-kpi="1" role="button" tabindex="0" title="Filter: proyek dengan risiko terbuka">
      <div class="kpi-top"><small>Risiko &amp; isu</small><span class="kpi-ico">${icRisk}</span></div>
      <strong>${rkL.length}</strong>
      <div class="kpi-foot"><span class="bn-sub">${rkL.length?(rkHi?rkHi+' tinggi · ':'')+rkP+' proyek terbuka':'Tidak ada risiko terbuka'}</span></div>
    </div>
  </div>`:'';
  const mainHTML=`<div class="bn-main">
    <div class="bn-tool">${scopeBtn}<label class="bn-sort">Urutkan <select id="bnsort" aria-label="Urutkan proyek">${sortO}</select></label>${chips?`<div class="bn-chips" role="group" aria-label="Filter status proyek">${chips}</div>`:''}</div>
    <div id="bnres">${bnRes()}</div>
  </div>`;
  const attRail=attHTML?`<div class="bn-att-rail${attPeekHTML?' has-mk '+attPeekTone:''}">${attPeekHTML}${attHTML}</div>`:'';
  $('#view').innerHTML=`<div class="bn"><div class="bn-print">Daftar proyek <small>dicetak ${dmy(today)}</small></div><div id="vrHomeBar" class="vr-hbar" hidden></div>${heroHTML}${kpiHTML}${trackerHTML}<div class="bn-body${sc==='active'?' has-att':''}">${mainHTML}${attRail}</div></div>`;
  if(typeof window.rcRenderVrHome==='function')window.rcRenderVrHome();
  if(!bnWas)$('#view').scrollTop=0;bnWas=true;
}
function bnOpen(id,tid){S.cur=id;RESET=1;S.view='dash';render();if(tid)openTask(tid)}
let PDQ='',PDF='all';
function ovStatusDonutCard(o){
  const total=o.total||0,r=42,circ=2*Math.PI*r;let off=0;
  const segs=total?o.items.map(it=>{
    const v=it.val||0;if(!v)return '';
    const frac=v/total,len=Math.max(frac*circ-(total>v?2.4:0),1.5);
    const act=o.active===it.key?' is-on':o.active&&o.active!=='all'?' is-dim':'';
    const dAttr=o.attr?` ${o.attr}='${it.key}' role='button' tabindex='0'`:'';
    const out=`<circle class='ov-st-seg${o.attr?' is-click':''}${act}' cx='54' cy='54' r='${r}' fill='none' stroke='${it.col}' stroke-width='${o.active===it.key?13:11}' stroke-dasharray='${len.toFixed(2)} ${circ.toFixed(2)}' stroke-dashoffset='${(-off).toFixed(2)}' stroke-linecap='butt'${dAttr}><title>${it.label}: ${v} ${o.unit} (${Math.round(frac*100)}%)${o.attr?' · klik untuk filter':''}</title></circle>`;
    off+=frac*circ;
    return out;
  }).join(''):'';
  const rows=o.items.map(it=>{
    const v=it.val||0,pct=total?Math.round((v/total)*100):0;
    const isOn=o.active===it.key;
    const dAttr=o.attr?` ${o.attr}='${it.key}' role='button' tabindex='0' aria-pressed='${isOn}' title='Lihat ${o.unit} berstatus ${it.label}'`:'';
    return `<div class='ov-st-row${o.attr?' is-click':''}${isOn?' is-on':''}'${dAttr}><span class='ov-st-name'><i style='background:${it.col}'></i>${it.label}</span><div class='ov-st-track'><b style='width:${pct}%;background:${it.col}'></b></div><strong class='ov-st-num'>${v}</strong><span class='ov-st-pct'>${pct}%</span></div>`;
  }).join('');
  const sumHTML=o.summary.map(s=>`<div><small>${s.label}</small><strong class='${s.cls||''}'>${s.val}</strong></div>`).join('');
  const hint=o.attr?`<span class='ov-st-hint'><span class='rc-desk-only'>Klik</span><span class='rc-mob-only'>Ketuk</span> status untuk menyaring</span>`:'';
  return `<section class='ov-st-card'><div class='ov-st-head'><h3>${o.title}</h3><span class='ov-st-meta'>${o.meta}</span></div><div class='ov-st-top'><div class='ov-st-donut'><svg viewBox='0 0 108 108' width='118' height='118' role='img' aria-label='${esc(o.title)}'><circle cx='54' cy='54' r='${r}' fill='none' stroke='#E8EEF6' stroke-width='11'/><g transform='rotate(-90 54 54)'>${segs}</g></svg><div class='ov-st-center'><strong>${total}</strong><span>${o.unit}</span></div></div><div class='ov-st-summary'>${sumHTML}</div></div><div class='ov-st-rows'>${rows}</div>${hint}</section>`;
}
function parentDash(p){
  if(window.RencalaPeta&&window.RencalaPeta.getMode()==='peta')return window.RencalaPeta.render(p);
  const had=document.activeElement&&document.activeElement.id==='pdQ',ss=had?document.activeElement.selectionStart:0;
  const st=parentStats(p),kids=st.children;
  const ids=[p.projectId&&'ID: '+p.projectId,p.crId&&'CR: '+p.crId,p.prio&&'Prioritas: '+p.prio,p.pic&&'PIC: '+p.pic,p.key&&'Key: '+p.key].filter(Boolean);
  const hasSpan=isFinite(st.s0)&&isFinite(st.e0);
  const per=hasSpan?dShort(st.s0)+' – '+dShort(st.e0):'–';
  const spanDays=hasSpan?Math.round((st.e0-st.s0)/DAY)+1:0;
  const prod=st.prodDate?dShort(st.prodDate):'–';
  const rOpen=[p].concat(kids.filter(x=>!x.s.locked).map(x=>x.p)).reduce((a,x)=>a+rkOpen(x).length,0);
  const extraNotes=[p.desc&&esc(p.desc),p.notes&&`<b>Catatan:</b> ${esc(p.notes)}`].filter(Boolean).join('<br>');
  const pmTog=window.RencalaPeta?window.RencalaPeta.toggleHTML():'';
  const dgActs=!LOCKED()?`<div class='ov-head-acts'>${pmTog}<button type='button' class='dg-btn' data-dg-quick='${p.id}' title='Salin ringkasan mingguan siap tempel ke WhatsApp/Email/Teams'><svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect width='14' height='14' x='8' y='8' rx='2'/><path d='M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'/></svg><span>Salin ringkasan</span></button><button type='button' class='dg-prev-btn' data-dg-prev='${p.id}' title='Pratinjau &amp; pilih format ringkasan'>Pratinjau</button></div>`:(pmTog?`<div class='ov-head-acts'>${pmTog}</div>`:'');
  const strip=`<section class='ov-strip'><div class='ov-strip-h'><div class='ov-head-l'><h3>Parent Project Dashboard</h3><div class='ov-meta'>${ids.map(x=>`<span class='ov-tag'>${esc(x)}</span>`).join('')}${projectStatusBadge(p)}<span class='mut' style='font-size:12px'>Jadwal: ${bnBdg(st)}</span></div></div>${dgActs}</div><div class='ov-grid'><div class='ov-item'><small>Periode proyek (agregasi)</small><b>${per}</b></div><div class='ov-item'><small>Target akhir / Prod. Plan</small><b>${prod}</b></div><div class='ov-item'><small>Status keseluruhan</small><b>${projectStatusBadge(p)}</b></div><div class='ov-item'><small>Risiko &amp; isu gabungan</small><b>${rOpen} terbuka</b></div></div>${extraNotes?`<div class='ov-desc'>${extraNotes}</div>`:''}</section>`;
  if(!kids.length){
    $('#view').innerHTML=`<div class='dash'>${strip}<div class='empty'><h3>Belum ada Child Project di dalam ${esc(p.name)}</h3><p>Tambahkan Child Project agar progress, status, dan Consolidated Gantt terbentuk otomatis.</p><button class='btn' id='pdAddChild' type='button'>+ Tambah Child Project</button></div></div>`;
    return;
  }
  const pdItems=[
    {key:'open',label:'Open',col:SC.open,val:st.byStatus.open||0},
    {key:'prog',label:'On Progress',col:SC.prog,val:st.byStatus.prog||0},
    {key:'pend',label:'Pending',col:SC.pend,val:st.byStatus.pend||0},
    {key:'done',label:'Done',col:SC.done,val:st.byStatus.done||0}
  ];
  if(st.byStatus.locked)pdItems.push({key:'locked',label:'Terkunci',col:'#626F86',val:st.byStatus.locked});
  const pdStatusCard=ovStatusDonutCard({
    title:'Status Child Project',
    meta:`${st.byStatus.done||0}/${st.childCount} selesai`,
    total:st.childCount,
    unit:'Child',
    attr:'data-pdfilter',
    active:PDF!=='all'&&PDF!=='late'?PDF:'',
    items:pdItems,
    summary:[
      {label:'Belum selesai',val:st.childCount-(st.byStatus.done||0)},
      {label:'Sedang berjalan',val:st.byStatus.prog||0},
      {label:'Terlambat',val:st.lateChildren.length,cls:st.lateChildren.length?'is-late':''}
    ]
  });
  const lateList=st.lateChildren.length
    ?st.lateChildren.slice(0,6).map(x=>`<li data-pdopen='${x.p.id}'><span class='ov-li-main'><b>${esc(x.p.key)}</b> ${esc(x.p.name)}${x.p.pic?' <em class="mut">('+esc(x.p.pic)+')</em>':''}</span><span class='ov-due-tag is-late'>${x.s.od} terlambat</span></li>`).join('')
    :`<li class='mut'>Semua Child Project sesuai jadwal.</li>`;
  const lateMore=st.lateChildren.length>6?`<button type='button' class='ov-card-more' data-pdfilter='late'>+${st.lateChildren.length-6} lainnya · Tampilkan di tabel</button>`:'';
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
    const cPer=!locked&&cs.n>0&&isFinite(cs.s0)&&isFinite(cs.e0)?dShort(cs.s0)+' – '+dShort(cs.e0):'–';
    const wPct=st.weightMode==='equal'?'Sama rata':(st.wSum>0?Math.round((x.effWeight||0)*100/st.wSum)+'%':'–')+(Number(c.weight)>0?' ('+c.weight+')':' (otomatis)');
    const progVal=locked?0:(cs.prog||0);
    const barCol=cs.st==='late'?'#C9372C':cs.st==='done'?'#22A06B':'var(--accent)';
    const schTag=locked?'':cs.st==='late'?`<div class='pd-late-tag'>Terlambat (${cs.od})</div>`:cs.st==='done'?`<div class='pd-ok-tag'>Done</div>`:'';
    return `<tr>
      <td><button type='button' class='pd-child-link' data-pdopen='${c.id}'><span class='pic' style='background:${c.color}'>${esc(String(c.key||'').slice(0,2))}</span><span>${esc(c.name)}</span></button><div class='pd-sub-row'><span>${esc(c.key)}</span>${c.projectId?`<span>· ${esc(c.projectId)}</span>`:''}<span>· ${locked?'Terkunci':(cs.done||0)+'/'+(cs.n||0)+' aktivitas'}</span></div></td>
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
    <div class='kpi'><small>Periode Proyek</small><strong style='font-size:20px;line-height:1.3'>${per}</strong><span class='bn-sub'>${spanDays?spanDays+' hari kalender':'Belum ada jadwal'}</span></div>
    <div class='kpi'><small>Total Child Project</small><strong>${st.childCount}</strong><span class='bn-sub'>${st.byStatus.done||0} selesai · ${st.byStatus.prog||0} berjalan</span></div>
    <div class='kpi${st.lateChildren.length?' bad':''}'><small>Child Terlambat</small><strong>${st.lateChildren.length}</strong><span class='bn-sub'>${st.od?st.od+' aktivitas lewat tenggat':'Semua sesuai tenggat'}</span></div>
  </div>
  <div id='rcRhythmSlot'></div>
  <div class='grid2'>
    ${pdStatusCard}
    <section class='ov-list-card'><div class='ov-card-h'><h3>Child Project Terlambat</h3><span class='ov-card-cnt${st.lateChildren.length?' is-late':''}'>${st.lateChildren.length}</span></div><ul>${lateList}</ul>${lateMore}</section>
  </div>
  <section class='pd-card'>
    <div class='pd-card-h'><h3>Daftar Child Project (${kids.length})</h3>
      <div class='pd-tools'><input id='pdQ' type='search' placeholder='Cari child project atau PIC…' value='${esc(PDQ)}' autocomplete='off'><select id='pdF' aria-label='Filter Child Project'><option value='all'${PDF==='all'?' selected':''}>Semua status (${kids.length})</option><option value='late'${PDF==='late'?' selected':''}>Terlambat (${st.lateChildren.length})</option><option value='open'${PDF==='open'?' selected':''}>Open (${st.byStatus.open||0})</option><option value='prog'${PDF==='prog'?' selected':''}>On Progress (${st.byStatus.prog||0})</option><option value='pend'${PDF==='pend'?' selected':''}>Pending (${st.byStatus.pend||0})</option><option value='done'${PDF==='done'?' selected':''}>Done (${st.byStatus.done||0})</option>${st.byStatus.locked?`<option value='locked'${PDF==='locked'?' selected':''}>Terkunci (${st.byStatus.locked})</option>`:''}</select><button type='button' class='btn' id='pdAddChild'>+ Child project</button></div>
    </div>
    <div class='pd-tbl-wrap'>${filt.length?`<table class='pd-tbl'><thead><tr><th>Child Project</th><th>PIC</th><th>Periode</th><th>Bobot</th><th>Progress</th><th>Status</th><th style='text-align:right'>Aksi</th></tr></thead><tbody>${rowsH}</tbody></table>`:`<div class='empty' style='padding:24px'>Tidak ada Child Project yang cocok dengan filter ini.</div>`}</div>
  </section></div>`;
  {const slot=$('#rcRhythmSlot');if(slot&&st.n>0&&window.RencalaPatch&&typeof window.RencalaPatch.renderScheduleRhythmPanel==='function'){const kidsTasks=kids.filter(x=>!x.s.locked).flatMap(x=>S.tasks.filter(t=>t.pid===x.p.id&&t.type!=='phase'));slot.replaceWith(window.RencalaPatch.renderScheduleRhythmPanel(kidsTasks))}else if(slot)slot.remove()}
  if(had){const i=$('#pdQ');if(i){i.focus();try{i.setSelectionRange(ss,ss)}catch(_){}}}
}
function dash(){
  const p=proj();if(isParent(p))return parentDash(p);
  if(window.RencalaPeta&&window.RencalaPeta.getMode()==='peta')return window.RencalaPeta.render(p);
  const st=pstats(p),allT=tasks().sort(byOrd),T=allT.filter(t=>t.type!=='phase'),n=T.length,cnt=k=>T.filter(t=>t.stat===k).length;
  const endMsOf=t=>pd(t.end),validEnd=t=>Number.isFinite(endMsOf(t));
  const od=T.filter(t=>t.stat!=='done'&&validEnd(t)&&endMsOf(t)<today).sort((a,b)=>endMsOf(a)-endMsOf(b));
  const soon=T.filter(t=>t.stat!=='done'&&validEnd(t)&&endMsOf(t)>=today&&endMsOf(t)<=today+7*DAY).sort((a,b)=>endMsOf(a)-endMsOf(b));
  const pp=projProg();
  const li=(a,mode)=>a.length?a.slice(0,6).map(t=>{
    const em=endMsOf(t),ok=Number.isFinite(em),dt=ok?dShort(em):'–';
    let badge='';
    if(ok&&mode==='late'){const d=Math.max(1,Math.round((today-em)/DAY));badge=`<em class='ov-due-tag is-late'>telat ${d} hr</em>`}
    else if(ok&&mode==='soon'){const d=Math.round((em-today)/DAY);badge=`<em class='ov-due-tag ${d===0?'is-today':'is-soon'}'>${d===0?'hari ini':d===1?'besok':d+' hr lagi'}</em>`}
    return `<li data-id='${t.id}'><span class='ov-li-main'><b>${esc(keyOf(t))}</b> ${esc(t.title)}</span><span class='ov-li-end'>${badge}<span>${dt}</span></span></li>`;
  }).join(''):`<li class='mut'>Tidak ada</li>`;
  const moreBtn=(a,flt,lbl)=>a.length>6?`<button type='button' class='ov-card-more' data-ovfilter='${flt}'>+${a.length-6} lainnya · ${lbl}</button>`:'';
  const phases=allT.filter(t=>t.type==='phase');
  const phaseStats=phases.map(ph=>{
    const k=T.filter(x=>x.parent===ph.id),tot=k.length;
    const d=k.filter(x=>x.stat==='done').length;
    const pr=k.filter(x=>x.stat==='prog').length;
    const pe=k.filter(x=>x.stat==='pend').length;
    const op=Math.max(0,tot-d-pr-pe);
    const wPct=tot?eff(ph).p:0;
    const isDone=tot>0&&d===tot;
    const isRun=tot>0&&!isDone&&(pr>0||d>0);
    const isPend=tot>0&&!isDone&&!isRun&&pe>0;
    const stLbl=isDone?'Done':isRun?'On Progress':isPend?'Pending':'Open';
    const stCls=isDone?'is-done':isRun?'is-run':isPend?'is-pend':'is-open';
    const tip=`${ph.title}: Open ${op} · On Progress ${pr} · Pending ${pe} · Done ${d}/${tot} (progres rata-rata ${wPct}%)`;
    // panjang bar = progres fase (sama dengan angkanya), warna = status fase
    const segs=wPct>0?`<b class='ov-ph-seg' style='width:${wPct}%;background:${isDone?SC.done:isRun?SC.prog:isPend?SC.pend:SC.open||'#64748B'}'></b>`:'';
    return {ph,tot,d,wPct,isDone,isRun,isPend,stLbl,stCls,tip,segs};
  });
  const phDoneCnt=phaseStats.filter(x=>x.isDone).length;
  const phRunCnt=phaseStats.filter(x=>x.isRun||x.isPend).length;
  const phAvgPct=phaseStats.length?Math.round(phaseStats.reduce((s,x)=>s+x.wPct,0)/phaseStats.length):0;
  const phaseCard=phases.length
    ?`<section class='ov-ph-card'><div class='ov-ph-head'><h3>Progres per fase <small class='mut'>(selesai/total)</small></h3><span class='ov-ph-lg'><span><i style='background:#64748B'></i>Open</span><span><i style='background:${SC.prog}'></i>On Progress</span><span><i style='background:${SC.pend}'></i>Pending</span><span><i style='background:${SC.done}'></i>Done</span></span></div><div class='ov-ph-list'>${phaseStats.map(x=>`<div class='ov-ph-item' title='${esc(x.tip)}'><div class='ov-ph-top'><span class='ov-ph-name' title='${esc(x.ph.title)}'>${esc(x.ph.title)}</span><span class='ov-ph-meta'><em class='ov-ph-st ${x.stCls}'>${x.stLbl}</em><strong class='ov-ph-pct'>${x.wPct}%</strong><span class='ov-ph-cnt'>${x.d}/${x.tot}</span></span></div><div class='ov-ph-track' role='progressbar' aria-label='${esc(x.ph.title)}: ${x.stLbl}' aria-valuemin='0' aria-valuemax='100' aria-valuenow='${x.wPct}'>${x.segs}</div></div>`).join('')}</div><div class='ov-ph-sumfoot'><div class='ov-ph-sf'><small>Fase selesai</small><b class='${phDoneCnt===phases.length?'is-ok':''}'>${phDoneCnt}/${phases.length}</b></div><div class='ov-ph-sf'><small>Aktif berjalan</small><b>${phRunCnt}</b></div><div class='ov-ph-sf'><small>Rata-rata progres</small><b>${phAvgPct}%</b></div></div></section>`
    :`<section class='ov-list-card'><div class='ov-card-h'><h3>Milestone</h3><span class='ov-card-cnt'>${T.filter(t=>t.type==='milestone').length}</span></div><ul>${li(T.filter(t=>t.type==='milestone'))}</ul></section>`;
  const ids=[p.projectId&&'ID: '+p.projectId,p.crId&&'CR: '+p.crId,p.prio&&'Prioritas: '+p.prio,p.pic&&'PIC: '+p.pic,p.key&&'Key: '+p.key].filter(Boolean);
  const parRef=parentOf(p);
  const per=n&&isFinite(st.s0)&&isFinite(st.e0)?dShort(st.s0)+' – '+dShort(st.e0):'–';
  const prod=n&&st.prodDate?dShort(st.prodDate):'–';
  const rOpen=rkOpen(p).length;
  const extraNotes=[p.desc&&esc(p.desc),p.notes&&`<b>Catatan:</b> ${esc(p.notes)}`].filter(Boolean).join('<br>');
  const pmTog=window.RencalaPeta?window.RencalaPeta.toggleHTML():'';
  const dgActs=!LOCKED()?`<button type='button' class='dg-btn' data-dg-quick='${p.id}' title='Salin ringkasan mingguan siap tempel ke WhatsApp/Email/Teams'><svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect width='14' height='14' x='8' y='8' rx='2'/><path d='M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'/></svg><span>Salin ringkasan</span></button><button type='button' class='dg-prev-btn' data-dg-prev='${p.id}' title='Pratinjau &amp; pilih format ringkasan'>Pratinjau</button>`:'';
  const ovActs=(pmTog||dgActs)?`<div class='ov-head-acts'>${pmTog}${dgActs}</div>`:'';
  const strip=`<section class='ov-strip'><div class='ov-strip-h'><div class='ov-head-l'><h3>${parRef?'Ringkasan Child Project':'Ringkasan proyek'}</h3><div class='ov-meta'>${parRef?`<span class='ov-tag ov-induk'>Induk: ${esc(parRef.name)}</span>`:''}${ids.map(x=>`<span class='ov-tag'>${esc(x)}</span>`).join('')}${projectStatusBadge(p)}<span class='mut' style='font-size:12px'>Jadwal: ${bnBdg(st)}</span></div></div>${ovActs}</div><div class='ov-grid'><div class='ov-item'><small>Periode proyek</small><b>${per}</b></div><div class='ov-item'><small>Production plan</small><b>${prod}</b></div><div class='ov-item'><small>PIC proyek</small><b>${esc(p.pic||'–')}</b></div><div class='ov-item'><small>Risiko &amp; isu terbuka</small><b>${rOpen} terbuka</b></div></div>${extraNotes?`<div class='ov-desc'>${extraNotes}</div>`:''}</section>`;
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
      ?`<ul class='bl-list'>${diffs.slice(0,5).map(x=>`<li data-id='${x.t.id}'><span class='bl-nm'><b>${esc(keyOf(x.t))}</b>${esc(x.t.title)}</span><span class='bl-dt'><span>${dShort(x.be)} → ${dShort(x.ce)}</span><span class='bl-pill late'>+${x.d} hr</span></span></li>`).join('')}</ul>`
      :`<p class='bl-ok-msg'>Semua aktivitas sesuai atau lebih cepat dari baseline ini.</p>`;
    return `<section class='bl-card'><div class='bl-card-h'><div class='bl-card-t'><h3>Perbandingan Baseline</h3><small>${esc(BB.name)} · ${stamp(BB.t)}</small></div><span class='bl-pill ${endCls}'>${endTxt}</span></div><div class='bl-stats'><span><b class='${nLate?'is-late':''}'>${nLate}</b> molor</span><span><b>${nOk}</b> sesuai jadwal</span><span><b class='${nAhead?'is-ahead':''}'>${nAhead}</b> lebih cepat</span></div>${rows}</section>`;
  })();
  const doneCnt=cnt('done'),openRemain=n-doneCnt,activeCnt=cnt('prog');
  const statusCard=ovStatusDonutCard({
    title:'Sebaran status',
    meta:`${doneCnt}/${n} selesai`,
    total:n,
    unit:'aktivitas',
    attr:'data-ovfilter',
    active:'',
    items:Object.keys(ST).map(k=>({key:k,label:ST[k],col:SC[k],val:cnt(k)})),
    summary:[
      {label:'Belum selesai',val:openRemain},
      {label:'Sedang berjalan',val:activeCnt}
    ]
  });
  const lateAct=od.length?`<button type='button' class='ov-card-lnk' data-ovfilter='__late'>Lihat di Timeline</button>`:'';
  const soonAct=soon.length?`<button type='button' class='ov-card-lnk' data-ovfilter=''>Buka Timeline</button>`:'';
  $('#view').innerHTML=`<div class='dash'>${strip}<div class='kpis'><div class='kpi'><small>Persentase selesai</small><strong>${pp}%</strong><div class='pbar'><i style='width:${pp}%;background:${st.st==='late'?'#C9372C':st.st==='done'?'var(--done)':'var(--accent)'}'></i></div><span class='kpi-note'>${cnt('done')} dari ${n} selesai</span></div><div class='kpi'><small>Total aktivitas</small><strong>${n}</strong></div><div class='kpi${od.length?' bad':''}'><small>Terlambat</small><strong>${od.length}</strong></div><div class='kpi'><small>Jatuh tempo 7 hari</small><strong>${soon.length}</strong></div></div>${blCard}<div id='rcRhythmSlot'></div>
  <div class='grid2'>${phaseCard}
  ${statusCard}
  <section class='ov-list-card'><div class='ov-card-h'><h3>Terlambat</h3><span class='ov-card-cnt${od.length?' is-late':''}'>${od.length}</span>${lateAct}</div><ul>${li(od,'late')}</ul>${moreBtn(od,'__late','Lihat semua di Timeline')}</section><section class='ov-list-card'><div class='ov-card-h'><h3>Jatuh tempo 7 hari ke depan</h3><span class='ov-card-cnt${soon.length?' is-soon':''}'>${soon.length}</span>${soonAct}</div><ul>${li(soon,'soon')}</ul>${moreBtn(soon,'','Lihat semua di Timeline')}</section></div></div>`;
  {const slot=$('#rcRhythmSlot');if(slot&&window.RencalaPatch&&typeof window.RencalaPatch.renderScheduleRhythmPanel==='function')slot.replaceWith(window.RencalaPatch.renderScheduleRhythmPanel(T));else if(slot)slot.remove()}
}
const pst=t=>{const k=S.tasks.filter(x=>x.pid===t.pid&&x.parent===t.id);if(!k.length)return'open';return k.every(x=>x.stat==='done')?'done':k.some(x=>x.stat==='prog'||x.stat==='done')?'prog':k.some(x=>x.stat==='pend')?'pend':'open'};
const stc=t=>{const ph=t.type==='phase',k=ph?pst(t):t.stat;return `<span class='c-sx'>${ph?`<b class='sx' data-st='${k}'>${ST[k]}</b>`:`<select class='sx' data-sf='${t.id}' data-st='${k}'>${Object.keys(ST).map(o=>`<option value='${o}'${o===k?' selected':''}>${ST[o]}</option>`).join('')}</select>`}</span>`};
const projectProgress=()=>{const P=proj();if(!P)return 0;return isParent(P)?parentStats(P).prog:pstats(P).prog};
const projProg=()=>{const lv=tasks().filter(t=>t.type!=='phase'),L=t=>{const s=pd(t.start),e=pd(t.end);return Number.isFinite(s)&&Number.isFinite(e)?Math.max(1,(e-s)/DAY+1):1},w=lv.reduce((s,t)=>s+L(t),0)||1;return Math.round(lv.reduce((s,t)=>s+pg(t)*L(t),0)/w)};
function critSet(all){const T=all.filter(t=>t.type!=='phase'),by={},C=new Set();T.forEach(t=>by[t.num]=t);if(!T.length)return C;
  const ends=T.map(t=>pd(t.end)).filter(Number.isFinite);if(!ends.length)return C;
  const fin=Math.max(...ends),walk=t=>{if(C.has(t.id))return;C.add(t.id);preds(t).forEach(([n,l,y])=>{const p=by[n];if(p&&p!==t&&nextWork(pcon(t,p,l,y))===pd(t.start))walk(p)})};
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
  const ob=$('#tl'),sk=ob&&!RESET?[ob.scrollLeft,ob.scrollTop]:null,Z=S.zoom||'day',FIT=S.fitAll==null?true:!!S.fitAll,RH=ROWH(),LW=curLW();
  const st=parentStats(p),kids=st.children;
  if(!kids.length){
    $('#view').innerHTML=`<div class='empty'><h3>Belum ada Child Project di ${esc(p.name)}</h3><p>Tambahkan Child Project terlebih dahulu untuk melihat Consolidated Gantt Chart.</p><p style='font-size:12px;color:#64748B'>Child Project adalah proyek di bawah Parent. Setiap Child punya aktivitas dan jadwalnya sendiri, lalu digabung di sini.</p><button class='btn' id='pdAddChild' type='button'>+ Tambah Child Project</button></div>`;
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
        bar=`<div class='sum pg-sum${late?' late':''}' title='${tip}' style='left:${x}px;width:${w}px'><i style='width:${parSt.prog}%'></i></div>`+tlBarLabel(`${p.name} (${parSt.prog}%)${late?' · Terlambat':''}`,x,x+w,W,`tl-pg-lbl${late?' is-late':''}`);
      }
      return `<div class='tl-row pg'><div class='tl-left'><span class='idc'><i class='tl-pg-key'>${esc(p.key||'PRJ')}</i></span><span class='nm'><button type='button' class='tg' data-ptog='${p.id}' data-x='${row.isExp?'1':'0'}' aria-expanded='${row.isExp?'true':'false'}' aria-label='Buka atau tutup Parent Project'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button><span class='pg-title' title='${q(p.name)}'>${esc(p.name)}</span><span class='pg-badge'>Parent</span></span><span class='c-dur cg-pic' title='PIC: ${q(p.pic||'–')}'>${esc(p.pic||'–')}</span><span class='c-st'>${row.hasDates?dShort(parSt.s0):'–'}</span><span class='c-en${late?' rc-late':''}'>${row.hasDates?dShort(parSt.e0):'–'}</span><span class='c-pc'>${parSt.prog}%</span><span class='c-pr'>${row.childCount} Child</span><span class='c-sx'><b class='sx' data-st='${pKey}'>${stTxt}</b></span></div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}</div></div>`;
    }
    if(row.kind==='child'){
      const c=row.c,cs=row.cs,locked=!!cs.locked,late=cs.st==='late',cRkOp=locked?[]:rkOpen(c);
      let bar='';
      if(row.hasDates){
        const x=(cs.s0-a)/DAY*dw,w=Math.max((cs.e0-cs.s0)/DAY*dw+dw,8);
        const tip=q(c.name)+' ('+dd(cs.s0)+' – '+dd(cs.e0)+', '+cs.prog+'%)';
        bar=`<button type='button' class='sum cg-sum${late?' late':''}' data-open-child='${c.id}' title='${tip}' style='left:${x}px;width:${w}px;background:${late?'#C9372C':c.color}'><i style='width:${cs.prog}%'></i></button>`+tlBarLabel(`${c.name} (${cs.prog}%)${late?' · Terlambat':''}`,x,x+w,W,`tl-cg-lbl${late?' is-late':''}`);
      }
      const stKey=row.pst,stTxt=ST[stKey]||'Terkunci';
      const cRkTag=cRkOp.length&&typeof rkChipHTML==='function'?rkChipHTML(cRkOp,'',c.id,'tab'):'';
      return `<div class='tl-row cg ind'><div class='tl-left'><span class='idc'><i class='tl-cg-key' style='background:${c.color}22;color:${c.color}'>${esc(c.key)}</i></span><span class='nm'><button type='button' class='tg' data-ctog='${c.id}' data-x='${row.isExp?'1':'0'}' aria-expanded='${row.isExp?'true':'false'}' aria-label='Buka atau tutup Child Project'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button><button type='button' class='cg-link' data-open-child='${c.id}' title='Buka Child Project: ${q(c.name)}'>${esc(c.name)}${locked?' '+ICO_LOCK:''}</button>${cRkTag}</span><span class='c-dur cg-pic' title='PIC: ${q(c.pic||'–')}'>${esc(c.pic||'–')}</span><span class='c-st'>${row.hasDates?dShort(cs.s0):'–'}</span><span class='c-en${late?' rc-late':''}'>${row.hasDates?dShort(cs.e0):'–'}</span><span class='c-pc'>${locked?'–':cs.prog+'%'}</span><span class='c-pr'>${locked?ICO_LOCK:cs.done+'/'+cs.n}</span><span class='c-sx'><b class='sx' data-st='${stKey}'>${stTxt}</b></span></div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}</div></div>`;
    }
    const c=row.c,t=row.t,f=ef[t.id],ph=t.type==='phase',ms=t.type==='milestone';
    const x=(f.s-a)/DAY*dw,w=Math.max((f.e-f.s)/DAY*dw+dw,6),clr=ph?'#0F172A':SC[t.stat],cx=x+dw/2;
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
    return `<div class='tl-row${ph?' ph':''} ${row.l===3?'ind3':'ind2'}'><div class='tl-left tl-cg-left' data-cg-task='${t.id}' data-cg-pid='${c.id}' title='Buka aktivitas di Child Project ${q(c.name)}'><span class='idc'><i>${esc(c.key+'-'+t.num)}</i></span><span class='nm'>${ph?`<button type='button' class='tg' data-tog='${t.id}' data-x='${S.collapsed[t.id]?'0':'1'}' aria-expanded='${S.collapsed[t.id]?'false':'true'}' aria-label='Buka atau tutup fase'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button>`:ms?'◆ ':''}<span class='tl-pt-nm'>${esc(tr(t.title))}</span>${tRkTag}</span><span class='c-dur cg-pic' title='${q(t.who||'–')}'>${esc(t.who||(ms?'0 hr':workdays(f.s,f.e)+' hr'))}</span><span class='c-st'>${dShort(f.s)}</span><span class='c-en${late?' rc-late':''}'>${dShort(f.e)}</span><span class='c-pc'>${f.p}%</span><span class='c-pr'>${esc(ph?'':t.pred||'')}</span><span class='c-sx'><b class='sx' data-st='${stKey}'>${ST[stKey]}</b></span></div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}</div></div>`;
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
  const MT=['split','chart','list'].includes(S.mobTl)?S.mobTl:(innerWidth<=760?'list':'split');
  $('#view').innerHTML=`<div class='tb'>${tlZoomBar(Z,FIT)}<div class='seg mob-tl-seg' role='group' aria-label='Mode tampilan timeline'>${[['split','Split'],['chart','Grafik'],['list','Daftar']].map(([m,lbl])=>`<button type='button' data-mobtl='${m}' class='${MT===m?'on':''}'>${lbl}</button>`).join('')}</div><button type='button' class='btn ghost tl-opt-btn' data-tlopts>Opsi tampilan ▾</button><button type="button" class='btn ghost' id='lwBtn' title='Ciutkan atau lebarkan tabel di kiri.'>${LW>260?'⇤ Ciutkan tabel':'⇥ Lebarkan tabel'}</button><button type="button" class='btn ghost' id='colAllChildren'>${anyKidOpen?'Tutup semua Child':'Buka semua Child'}</button><span class='hint'>Overall Progress: <b>${st.prog}%</b> · <span class='rc-desk-only'>Klik</span><span class='rc-mob-only'>Ketuk</span> nama Child Project untuk membuka detail</span><span class='legend'><span>◆ Milestone</span><span><i style='background:#0B2A5B'></i>Parent</span><span><i style='background:#0F172A'></i>Child / Fase</span><span><i style='background:#C9372C'></i>Terlambat</span><span>→ Predecessor</span></span></div>
  <div class='tl tl-parent mob-${MT}${FIT?' fit-all':''}' id='tl'><div class='tl-in ${lvl(LW)}${hdr==='day'?'':' zc'}${FIT?' fit-all':''}' data-dw='${dw}' style='width:${FIT?LW+W+'px':'calc(var(--lw) + '+W+'px)'};--lw:${LW}px'><div class='tl-head'><div class='tl-corner tl-left hd'><span>ID</span><span>Parent / Child / Aktivitas</span><span class='c-dur'>PIC / Dur</span><span class='c-st'>Mulai</span><span class='c-en'>Selesai</span><span class='c-pc'>%</span><span class='c-pr'>Info</span><span class='c-sx'>Status</span></div><div class='tl-days' style='width:${W}px'><div class='mrow'>${topH}</div><div class='drow'>${botH}</div></div></div><div class='rows'><div class='offs' style='left:var(--lw);width:${W}px'>${off}</div>${body||`<div class='empty' style='padding:24px'>Tidak ada aktivitas yang cocok dengan filter pencarian.</div>`}<svg class='dep' width='${W}' height='${Math.max(1,cRows.length)*RH}'><defs><marker id='ah' markerWidth='6' markerHeight='6' refX='5' refY='3' orient='auto'><path d='M0 0L6 3L0 6z' style='fill:#626F86;stroke:none'/></marker></defs>${arr}</svg><div class='todayline' style='left:calc(var(--lw) + ${Math.min(W-2,Math.max(0,TX-1))}px)'></div></div></div></div>`;
  const box=$('#tl');fitTlHeight();requestAnimationFrame(fitTlHeight);
  if(FIT&&!window.__tlFitRetry){
    const sb=Math.max(0,box.offsetWidth-box.clientWidth-2);
    if(sb!==(window.__tlFitSB||0)){window.__tlFitSB=sb;window.__tlFitRetry=1;try{return parentTimeline(p)}finally{window.__tlFitRetry=0}}
  }
  if(sk&&!FIT){box.scrollLeft=sk[0];box.scrollTop=sk[1]}else if(FIT){box.scrollLeft=0;if(sk)box.scrollTop=sk[1]}else box.scrollLeft=Math.max(0,TX-Math.max(60,box.clientWidth-LW)/3);
  RESET=0;BOT=0;
}
function emptyTimelineHTML(){
  const ro=document.body.classList.contains('ro');
  const act=ro?'<p style="margin:0;font-size:13px;color:#64748B">Anda hanya bisa melihat. Minta editor untuk menambahkan aktivitas.</p>':'<button type="button" class="btn primary" onclick="var a=document.getElementById(\'addTask\');if(a)a.click()">+ Tambah aktivitas pertama</button>';
  return `<section class="tl-empty" role="status" style="margin:32px auto;max-width:480px;padding:24px;text-align:center;border:1px dashed #CBD5E1;border-radius:14px;background:#fff">
    <h3 style="margin:0 0 6px;font-size:16px;color:#0F172A">Belum ada aktivitas di proyek ini</h3>
    <p style="margin:0 0 14px;font-size:13px;color:#475569;line-height:1.5">Tambahkan aktivitas pertama. Setiap aktivitas punya tanggal, durasi, dan predecessor, lalu muncul otomatis di Gantt.</p>
    <p style="margin:0 0 14px;font-size:12px;color:#64748B;line-height:1.5">Setelah ada aktivitas, kontrol zoom (Hari, Minggu, Bulan, Fit semua) dan mode Split / Grafik / Daftar muncul di atas Gantt.</p>
    ${act}
  </section>`;
}
function timeline(){
  if(isParent(proj()))return parentTimeline(proj());
  S.collapsed=S.collapsed||{};
  const ob=$('#tl'),sk=ob&&!RESET?[ob.scrollLeft,ob.scrollTop]:null,Z=S.zoom||'day',FIT=S.fitAll==null?true:!!S.fitAll,RH=ROWH(),LW=curLW();
  const all=tasks().sort(byOrd),RKM=typeof rkByTask==='function'?rkByTask(proj()):{};
  if(!all.length){const v=$('#view');if(v)v.innerHTML=emptyTimelineHTML();return}
  if(typeof bulkPrune==='function')bulkPrune(all);
  const BK_ON=typeof BULK_ON!=='undefined'&&BULK_ON&&!document.body.classList.contains('ro')&&innerWidth>760;
  
  const ef={};all.forEach(t=>ef[t.id]=eff(t));const E=Object.values(ef).filter(f=>f&&Number.isFinite(f.s)&&Number.isFinite(f.e));
  const minD=E.length?Math.min(...E.map(f=>f.s)):today,maxD=E.length?Math.max(...E.map(f=>f.e)):today+14*DAY;
  const fitW=tlFitW(LW);
  const {a,dw,W,hdr,topH,botH,off,bgStyle,q}=tlScale(minD,maxD,Z,fitW,FIT);
  const col={todo:'var(--todo)',doing:'var(--doing)',done:'var(--done)'},dd=t=>lbl(t,{day:'numeric',month:'short'});
  const CR=S.crit?critSet(all):null,BB=(proj().bls||[]).find(x=>x.id===proj().bsel),BL=t=>{const m=BB&&BB.m[t.id];return m&&t.type!=='phase'?`<i class='bl${pd(t.end)>pd(m[1])?' is-late':' is-ok'}' title='Baseline: ${dShort(pd(m[0]))} – ${dShort(pd(m[1]))}' style='left:${(pd(m[0])-a)/DAY*dw}px;width:${Math.max((pd(m[1])-pd(m[0]))/DAY*dw+dw,6)}px'></i>`:''},rows=[];
  all.filter(t=>!t.parent||!all.some(p=>p.id===t.parent)).filter(t=>t.type==='phase'?(!Q&&!FS)||all.some(k=>k.parent===t.id&&vis(k)):vis(t)).forEach(t=>{rows.push({t,l:0});if(t.type==='phase'&&!S.collapsed[t.id])all.filter(k=>k.parent===t.id&&vis(k)).forEach(k=>rows.push({t:k,l:1}))});
  ROWS=rows;
  const visTaskIds=rows.filter(r=>r.t.type!=='phase').map(r=>r.t.id);
  const allSel=BK_ON&&visTaskIds.length>0&&visTaskIds.every(id=>BULK_SEL.has(id));
  const pos={};
  const body=rows.map(({t,l},i)=>{
    const f=ef[t.id],ph=t.type==='phase',ms=t.type==='milestone',x=(f.s-a)/DAY*dw,w=Math.max((f.e-f.s)/DAY*dw+dw,6),c=ph?'#0F172A':CR&&CR.has(t.id)?'#C9372C':SC[t.stat],cx=x+dw/2;
    pos[t.id]={xs:ms?cx-10:x,xe:ms?cx+10:x+w,y:i*RH+RH/2};
    const rkL=ph?[]:(RKM[t.id]||[]);
    const tip=q(t.title)+' ('+dd(f.s)+(ms?'':' – '+dd(f.e))+', '+f.p+'%)'+(rkL.length?' · '+rkL.length+' risiko/isu terbuka':''),dur=ms?'0 hari':workdays(f.s,f.e)+' hari';
    const rkTag=rkL.length&&typeof rkChipHTML==='function'?rkChipHTML(rkL,t.id):'';
    let bar,rkBar='';
    if(ms){
      const side=tlLabelSide(t.title,cx-10,cx+10,W);
      bar=`<button type="button" class='ms' data-id='${t.id}' title='${tip}' style='left:${cx-7}px;background:${c}'></button>`+tlBarLabel(t.title,cx-10,cx+10,W,`data-id='${t.id}'`);
      if(rkL.length&&typeof rkChipHTML==='function'){
        const rkX=side==='right'?(cx>=46?cx-42:-1):(cx+40<=W?cx+12:-1);
        if(rkX>=0)rkBar=rkChipHTML(rkL,t.id,'','bar',rkX);
      }
    }
    else if(ph)bar=`<button type="button" class='sum' data-id='${t.id}' title='${tip}' style='left:${x}px;width:${w}px'><i style='width:${f.p}%'></i></button>`+tlBarLabel(t.title,x,x+w,W,`data-id='${t.id}'`);
    else{
      const barRight=x+w;
      const side=w<120?tlLabelSide(t.title,x,barRight,W):'inside';
      bar=`<button type="button" class='bar${t.stat!=='done'&&f.e<today?' late':''}' data-id='${t.id}' title='${tip}' style='left:${x}px;width:${w}px;background:${c}'><i class='fill' style='width:${f.p}%'></i>${w>=120?'<b>'+esc(t.title)+'</b>':''}</button>`+(w<120?tlBarLabel(t.title,x,barRight,W,`data-id='${t.id}'`):'');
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
    return `<div class='tl-row${ph?' ph':''}${l?' ind':''}${selCls}' data-row-id='${t.id}'><div class='tl-left' data-id='${t.id}'><span class='idc'>${cb}<button type="button" class='gr' data-gr='${t.id}' title='Seret untuk menyusun ulang (atau tekan ↑ ↓)' aria-label='Susun ulang: ${q(t.title)}'><svg width='10' height='14' viewBox='0 0 10 14' fill='currentColor' aria-hidden='true'><circle cx='2.5' cy='2.5' r='1.4'/><circle cx='7.5' cy='2.5' r='1.4'/><circle cx='2.5' cy='7' r='1.4'/><circle cx='7.5' cy='7' r='1.4'/><circle cx='2.5' cy='11.5' r='1.4'/><circle cx='7.5' cy='11.5' r='1.4'/></svg></button><i title='${q(keyOf(t))}'>${t.num}</i></span><span class='nm'>${ph?`<button type="button" class='tg' data-tog='${t.id}' data-x='${S.collapsed[t.id]?'0':'1'}' aria-expanded='${S.collapsed[t.id]?'false':'true'}' aria-label='Buka atau tutup fase'><svg width='11' height='11' viewBox='0 0 12 12' fill='currentColor' aria-hidden='true'><path d='M2.2 4.35a.55.55 0 0 1 .44-.23h6.72a.55.55 0 0 1 .44.88L6.44 8.75a.55.55 0 0 1-.88 0L2.2 5a.55.55 0 0 1 0-.65Z'/></svg></button>`:ms?'◆ ':''}<input class='ce' data-f='title' data-v='${qa(tr(t.title))}' value='${qa(tr(t.title))}'>${rkTag}</span>${ce('dur',durTxt(ms?0:workdays(f.s,f.e)),ph||ms,'c-dur')}${ce('start',dmy(f.s),ph||preds(t).length>0,'c-st')}${ce('end',dmy(f.e),ph||ms,'c-en')}${ce('prog',f.p+'%',ph||ms,'c-pc')}${ce('pred',ph?'':t.pred||'',ph,'c-pr')}${stc(t)}</div><div class='tl-track' style='width:${W}px;${bgStyle}'>${bar}${rkBar}${BL(t)}</div></div>`}).join('');
  let arr='';
  rows.forEach(({t})=>String(t.pred||'').split(',').map(x=>x.trim().replace(/^(\d+).*$/,'$1')).forEach(s=>{
    const p=all.find(x=>String(x.num)===s.trim()),A=p&&p!==t&&pos[p.id],B=pos[t.id];if(!A)return;
    const ty=((/^\d+\s*(SS|FF|SF)/i.exec(s.trim())||[])[1]||'FS').toUpperCase(),x1=ty==='SS'||ty==='SF'?A.xs:A.xe,y1=A.y,x2=ty==='FF'||ty==='SF'?B.xe:B.xs,y2=B.y,ym=y2>y1?y2-RH/2:y2+RH/2;
    const d=ty==='SS'?`M${x1} ${y1}H${Math.min(x1,x2)-6}V${y2}H${x2-1}`:ty==='FF'?`M${x1} ${y1}H${Math.max(x1,x2)+6}V${y2}H${x2+1}`:ty==='SF'?`M${x1} ${y1}H${x1-6}V${y2}H${x2+1}`:x2>=x1+12?`M${x1} ${y1}H${x1+6}V${y2}H${x2-1}`:`M${x1} ${y1}H${x1+6}V${ym}H${x2-8}V${y2}H${x2-1}`;
    arr+=`<path d='${d}' marker-end='url(#ah)'/>`}));
  TX=(today-a)/DAY*dw+dw/2;
  const MT=['split','chart','list'].includes(S.mobTl)?S.mobTl:(innerWidth<=760?'list':'split');
  const bkBarHtml=BK_ON&&typeof bulkBarHTML==='function'?bulkBarHTML(all,visTaskIds):'';
  const hdId=BK_ON?`<span class='idc hd-id-bulk' title='Nomor urut unik (dipakai kolom Pred. · format penuh di Overview & detail: KEY-ID)'><input type='checkbox' class='bk-cb' id='bulkAll'${allSel?' checked':''} title='Pilih semua aktivitas terlihat' aria-label='Pilih semua aktivitas'><b class='hd-id-lbl'>ID</b></span>`:`<span class='hd-id' title='Nomor urut unik (dipakai kolom Pred. · format penuh di Overview & detail: KEY-ID)'>ID</span>`;
  const blList=proj().bls||[],blSelId=proj().bsel||'',blCur=blList.find(b=>b.id===blSelId);
  const phAnyOpen=tasks().filter(t=>t.type==='phase').some(p=>!S.collapsed[p.id]);
  $('#view').innerHTML=`<div class='tb tl-tb'>${tlZoomBar(Z,FIT)}<div class='seg mob-tl-seg' role='group' aria-label='Mode tampilan timeline'>${[['split','Split'],['chart','Grafik'],['list','Daftar']].map(([m,lbl])=>`<button type='button' data-mobtl='${m}' class='${MT===m?'on':''}'>${lbl}</button>`).join('')}</div><button type='button' class='btn ghost tl-opt-btn' data-tlopts>Opsi tampilan ▾</button><div class='tl-tb-acts'><button type='button' class='btn ghost${BK_ON?' on':''}' id='bulkToggle' title='Pilih aktivitas untuk edit, geser tanggal, atau hapus sekaligus'>Pilih${BK_ON&&BULK_SEL.size?' ('+BULK_SEL.size+')':''}</button><div class='tl-pop-wrap' data-tlpop='atur'><button type='button' class='btn ghost tl-pop-btn' data-tlpop-btn='atur' aria-haspopup='true' aria-expanded='false'><span>Atur</span><span aria-hidden='true'>▾</span></button><div class='tl-pop' role='menu' aria-label='Pengaturan tampilan & jadwal'><div class='tl-pop-lbl'>Tampilan tabel</div><button type='button' class='btn ghost' id='lwBtn' title='Ciutkan atau lebarkan tabel di kiri. Batas tabel juga bisa digeser.'>${LW>260?'⇤ Ciutkan tabel':'⇥ Lebarkan tabel'}</button><button type='button' class='btn ghost' id='colAll'>${phAnyOpen?'▸ Tutup semua fase':'▾ Buka semua fase'}</button><div class='tl-pop-sep'></div><div class='tl-pop-lbl'>Penjadwalan proyek</div><button type='button' class='btn ghost' id='shiftBtn' title='Geser seluruh jadwal proyek atau mulai dari aktivitas tertentu (bisa lewati aktivitas yang sudah selesai)'>⇄ Geser semua jadwal…</button></div></div><div class='tl-pop-wrap' data-tlpop='bl'><button type='button' class='btn ghost tl-pop-btn${blCur?' has-val':''}' data-tlpop-btn='bl' aria-haspopup='true' aria-expanded='false'>${blCur?`<i class='tl-pop-dot' aria-hidden='true'></i>`:''}<span>${blCur?'Baseline aktif':'Baseline'}</span><span aria-hidden='true'>▾</span></button><div class='tl-pop' role='menu' aria-label='Baseline proyek'><div class='tl-pop-lbl'>Bandingkan dengan baseline</div><select id='blSel' title='Bandingkan jadwal dengan baseline' aria-label='Pilih baseline pembanding'><option value=''>Tanpa baseline</option>${blList.map(b=>`<option value='${b.id}'${b.id===blSelId?' selected':''}>${esc(b.name)} · ${stamp(b.t)}</option>`).join('')}</select><div class='tl-pop-sep'></div><button type='button' class='btn ghost' id='blBtn' title='Simpan dan kelola baseline (rencana awal pembanding)'>Kelola baseline…</button></div></div></div><div class='tl-tb-meta'><span class='tl-prog-chip' title='Persentase selesai proyek'><b>${projectProgress()}%</b> selesai</span><div class='tl-pop-wrap' data-tlpop='leg'><button type='button' class='btn ghost tl-pop-btn' data-tlpop-btn='leg' aria-haspopup='true' aria-expanded='false' title='Keterangan simbol timeline'><span>Legenda</span><span aria-hidden='true'>▾</span></button><div class='tl-pop align-r tl-pop-leg' role='region' aria-label='Legenda simbol timeline'><div class='tl-pop-lbl tl-leg-lbl'>Keterangan simbol</div><div class='tl-leg-row'><span class='tl-leg-ico'>◆</span><span>Milestone</span></div><div class='tl-leg-row'><i class='tl-leg-ph'></i><span>Fase (ringkasan)</span></div><div class='tl-leg-row'><span class='tl-leg-ico'>→</span><span>Predecessor</span></div><div class='tl-leg-row'><i class='tl-leg-off'></i><span>Hari non-kerja</span></div><div class='tl-pop-sep'></div><small class='mut tl-leg-note'>Seret bar untuk geser jadwal, tarik tepi kanan untuk ubah durasi, atau seret ikon titik di kiri untuk susun ulang.</small></div></div></div></div>${bkBarHtml}
  <div class='tl mob-${MT}${BK_ON?' bulk-on':''}${FIT?' fit-all':''}' id='tl'><div class='tl-in ${lvl(LW)}${hdr==='day'?'':' zc'}${FIT?' fit-all':''}' data-dw='${dw}' style='width:${FIT?LW+W+'px':'calc(var(--lw) + '+W+'px)'};--lw:${LW}px'><div class='tl-head'><div class='tl-corner tl-left hd'>${hdId}<span>Nama aktivitas</span><span class='c-dur'>Durasi</span><span class='c-st'>Mulai</span><span class='c-en'>Selesai</span><span class='c-pc'>%</span><span class='c-pr'>Pred.</span><span class='c-sx'>Status</span></div><div class='tl-days' style='width:${W}px'><div class='mrow'>${topH}</div><div class='drow'>${botH}</div></div></div><div class='rows'><div class='offs' style='left:var(--lw);width:${W}px'>${off}</div>${body}<div class='tl-row addrow'><div class='tl-left addl'><button type="button" class='qa-plus' id='qaPlus' aria-label='Tambah aktivitas' title='Tambah aktivitas'>+</button><span class='nm qa-nm'><input id='qaName' class='ce' maxlength='120' placeholder='${innerWidth<=760&&MT==="split"?"Tambah cepat…":"Tambah aktivitas, lalu tekan Enter"}' aria-label='Nama aktivitas baru'><select id='qaType' title='Jenis item yang ditambahkan' aria-label='Jenis'><option value='task'>Aktivitas</option><option value='milestone'>Milestone</option><option value='phase'>Fase</option></select></span><span class='c-dur'><input class='ce' id='qaDur' placeholder='3 hari' aria-label='Durasi'></span><span class='c-st'><input class='ce' id='qaSt' placeholder='dd/mm/yyyy' aria-label='Mulai'></span><span class='c-en'><input class='ce' id='qaEn' placeholder='dd/mm/yyyy' aria-label='Selesai'></span><span class='c-pc'><input class='ce qa-prog' id='qaProg' type='number' min='0' max='100' inputmode='numeric' placeholder='0%' title='Persentase selesai awal (0–100)' aria-label='Persentase awal'></span><span class='c-pr'><input class='ce' id='qaPred' placeholder='Pred.' aria-label='Pred.'></span><span class='c-sx'><select id='qaStat' class='qa-stat-sel' aria-label='Status'>${Object.keys(ST).map(o=>`<option value='${o}'>${ST[o]}</option>`).join('')}</select></span></div><div class='tl-track' style='width:${W}px'></div></div><svg class='dep' width='${W}' height='${rows.length*RH}'><defs><marker id='ah' markerWidth='6' markerHeight='6' refX='5' refY='3' orient='auto'><path d='M0 0L6 3L0 6z' style='fill:#626F86;stroke:none'/></marker></defs>${arr}</svg><div class='todayline' style='left:calc(var(--lw) + ${Math.min(W-2,Math.max(0,TX-1))}px)'></div></div></div></div>`;
  const box=$('#tl');fitTlHeight();requestAnimationFrame(fitTlHeight);
  if(FIT&&!window.__tlFitRetry){
    const sb=Math.max(0,box.offsetWidth-box.clientWidth-2);
    if(sb!==(window.__tlFitSB||0)){window.__tlFitSB=sb;window.__tlFitRetry=1;try{return timeline()}finally{window.__tlFitRetry=0}}
  }
  if(typeof bulkSyncUI==='function'&&BK_ON)bulkSyncUI();
  if(sk&&!FIT){box.scrollLeft=sk[0];box.scrollTop=BOT?1e9:sk[1]}else if(FIT){box.scrollLeft=0;if(sk)box.scrollTop=BOT?1e9:sk[1]}else box.scrollLeft=Math.max(0,TX-Math.max(60,box.clientWidth-LW)/3);
  RESET=0;BOT=0;
}
if(!window.__tlFitRszBound){window.__tlFitRszBound=1;let __tlFitT=0;window.addEventListener('resize',()=>{if(typeof S==='undefined'||S.view!=='timeline')return;fitTlHeight();if(!S.fitAll)return;clearTimeout(__tlFitT);__tlFitT=setTimeout(()=>{if(S.view==='timeline'&&S.fitAll){window.__tlFitSB=0;renderLite()}},120)})}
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
