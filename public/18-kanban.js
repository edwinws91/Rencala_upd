/* ===== Kanban: filter ringkas, pilih banyak, batas WIP, seret interaktif, selebrasi ===== */
(function(){
  const view=document.getElementById('view'),sel=new Set();
  const WKEY=()=>'rencala.wip.'+S.cur,DEF={open:5,prog:3,pend:2,done:0};
  const wip=()=>{try{return{...DEF,...JSON.parse(localStorage.getItem(WKEY()))}}catch(_){return{...DEF}}};
  const canEd=()=>!window.ROLE||ROLE.canEdit(S.cur);
  const h=(tag,cls,html)=>{const e=document.createElement(tag);e.className=cls;if(html!=null)e.innerHTML=html;return e};
  const opt=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  const people=()=>[...new Set(tasks().filter(t=>t.type!=='phase'&&t.type!=='milestone').map(t=>(t.who||'').trim()).filter(Boolean))].sort();
  let lastProj='';
  const mascot=pose=>`./${Math.random()<.5?'cala':'renca'}-${pose}.webp`,idle={};

  const oBoard=board;
  board=function(){
    if(lastProj!==S.cur){sel.clear();lastProj=S.cur}
    const fs=document.getElementById('fs');
    if(fs){if(FS){FS='';fs.value=''}fs.style.setProperty('display','none','important')}
    oBoard.apply(this,arguments);
    const W=wip(),ed=canEd();
    view.querySelectorAll('.board .col').forEach(col=>{
      const s=col.dataset.s,c=col.querySelector('h3 .cnt'),n=tasks().filter(t=>t.stat===s&&t.type!=='phase'&&t.type!=='milestone').length;
      if(!c)return;
      const b=h('button','cnt kbn-wip'+(W[s]&&n>W[s]?' over-wip':''),!W[s]?String(n):n>W[s]?`Melebihi batas: ${n} dari ${W[s]}`:`${n} / ${W[s]}`);
      b.type='button';b.dataset.wip=s;b.title='Atur batas WIP';c.replaceWith(b);
    });
    view.querySelectorAll('.board .card').forEach(card=>{
      if(!ed)return;
      const x=h('input','kbx');x.type='checkbox';x.checked=sel.has(card.dataset.id);x.setAttribute('aria-label','Pilih aktivitas');
      card.classList.toggle('kbn-sel',x.checked);card.appendChild(x);
    });
    view.querySelectorAll('.board .kc-empty').forEach(e=>{const k=e.closest('.col').dataset.s;idle[k]=idle[k]||mascot('kopi');e.classList.add('kbn-empty');e.innerHTML='<img src="'+idle[k]+'" alt=""><div><b>Lagi santai, nih</b><span>'+(ed?'Geser kartu ke sini.':'Belum ada aktivitas.')+'</span></div>'});
    bar();
  };

  function bar(){
    let b=document.getElementById('kbnBar');
    if(!sel.size||S.view!=='board'){if(b)b.remove();return}
    if(!b){b=h('div','');b.id='kbnBar';document.body.appendChild(b)}
    b.innerHTML=`<b>${sel.size} dipilih</b><select data-kbn="stat" aria-label="Ubah status">${opt('','Ubah status','')}${Object.keys(ST).map(k=>opt(k,ST[k],'')).join('')}</select>
    <select data-kbn="pic" aria-label="Ubah PIC">${opt('','Ubah PIC','')}${people().map(n=>opt(n,n,'')).join('')}</select><button type="button" data-kbn="x">Batal</button>`;
  }

  function move(ids,stat,pic){
    if(!canEd())return;
    const L=ids.map(id=>S.tasks.find(t=>t.id===id)).filter(t=>t&&(stat?t.stat!==stat:(t.who||'')!==pic));
    sel.clear();
    if(!L.length){renderLite();return}
    const before=L.map(t=>[t,{...t}]);
    L.forEach(t=>{if(stat)rcApplyStat(t,stat);else t.who=pic});
    render();
    toastDone(stat,pic,L,()=>{before.forEach(([t,o])=>{Object.keys(t).forEach(k=>{if(!(k in o))delete t[k]});Object.assign(t,o)});render()});
  }

  let tm;
  function toastDone(stat,pic,L,undoFn){
    document.getElementById('kbnToast')?.remove();clearTimeout(tm);
    const done=stat==='done',t=h('div','');t.id='kbnToast';t.setAttribute('role','status');
    const what=L.length>1?L.length+' aktivitas':L[0].title;
    t.innerHTML=`${done?'<img src="'+mascot('rayakan')+'" alt="">':''}<div><b>${done?(L.length>1?'Yeay, '+L.length+' selesai!':'Yeay, satu selesai!'):'Tersimpan'}</b><span>${esc(what)} ${stat?'masuk '+esc(ST[stat]):'dipegang '+esc(pic)}</span></div><button type="button">Urungkan</button>`;
    t.querySelector('button').onclick=()=>{undoFn();t.remove()};
    document.body.appendChild(t);tm=setTimeout(()=>t.remove(),6000);
    if(done&&!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<110;i++){
      const c=h('i','kbn-conf');c.style.cssText=`left:${Math.random()*100}vw;background:${['#2563EB','#D97706','#15803D','#E11D48','#FACC15'][i%5]};animation-duration:${1.8+Math.random()*1.4}s;animation-delay:${Math.random()*.5}s;--x:${Math.random()*160-80}px`;
      c.onanimationend=()=>c.remove();document.body.appendChild(c)}
  }

  document.addEventListener('change',e=>{
    const x=e.target;
    if(x.classList.contains('kbx')){const id=x.closest('.card').dataset.id;x.checked?sel.add(id):sel.delete(id);x.closest('.card').classList.toggle('kbn-sel',x.checked);bar();return}
    const k=x.dataset.kbn;if(!k)return;
    if(k==='who'||k==='grp')sel.clear();
    if(k==='who'){KB_WHO=x.value;renderLite()}else if(k==='grp'){KB_GRP=x.value;renderLite()}
    else if(x.value)move([...sel],k==='stat'?x.value:null,k==='pic'?x.value:null);
  });
  let swallow=false;
  function closeWipDlg(){document.getElementById('kbnWipOv')?.remove()}
  function openWipDlg(col){
    closeWipDlg();
    const W=wip(),cur=W[col]??0,ov=h('div','');
    ov.id='kbnWipOv';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','kbnWipTitle');
    ov.innerHTML=`<form class="kbn-wip-dlg" novalidate>
      <h4 id="kbnWipTitle">Batas WIP · ${esc(ST[col]||col)}</h4>
      <p>Jumlah maksimal kartu di kolom ini. Isi 0 atau pilih Tanpa batas untuk menonaktifkan.</p>
      <input type="number" min="0" step="1" inputmode="numeric" value="${cur}" aria-label="Batas WIP ${esc(ST[col]||col)}">
      <div class="kbn-wip-err" role="alert">Masukkan angka bulat 0 atau lebih.</div>
      <div class="kbn-wip-act">
        <button type="button" data-wip-act="off">Tanpa batas</button>
        <button type="button" data-wip-act="cancel">Batal</button>
        <button type="submit" data-wip-act="save">Simpan</button>
      </div>
    </form>`;
    const save=n=>{W[col]=n;try{localStorage.setItem(WKEY(),JSON.stringify(W))}catch(_){}closeWipDlg();renderLite()};
    const inp=ov.querySelector('input'),err=ov.querySelector('.kbn-wip-err');
    ov.querySelector('form').addEventListener('submit',ev=>{
      ev.preventDefault();
      const raw=inp.value.trim();
      if(!/^\d+$/.test(raw)){err.classList.add('on');inp.focus();return}
      save(+raw);
    });
    inp.addEventListener('input',()=>err.classList.remove('on'));
    ov.addEventListener('click',ev=>{
      if(ev.target===ov||ev.target.dataset.wipAct==='cancel')closeWipDlg();
      else if(ev.target.dataset.wipAct==='off')save(0);
    });
    ov.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.stopPropagation();closeWipDlg()}});
    document.body.appendChild(ov);
    inp.focus();inp.select();
  }
  document.addEventListener('click',e=>{
    if(swallow){e.stopPropagation();e.preventDefault();swallow=false;return}
    if(e.target.classList.contains('kbx')){e.stopPropagation();return}
    if(e.target.dataset.kbn==='x'){sel.clear();renderLite();return}
    const w=e.target.closest('[data-wip]');
    if(w){e.preventDefault();openWipDlg(w.dataset.wip)}
  },true);
  document.getElementById('goHome').addEventListener('click',()=>{sel.clear();closeWipDlg();bar()});
  new MutationObserver(()=>{if(S.view!=='board'){closeWipDlg();bar();document.getElementById('fs')?.style.removeProperty('display')}}).observe(view,{childList:true});

  /* seret: mouse langsung, sentuh tekan lama */
  let p=null;
  const zone=(x,y)=>document.elementFromPoint(x,y)?.closest('#view .col[data-s],#view [data-kbmob]:not([data-kbmob="all"]),.kbn-dock [data-kbdrop]');
  const stOf=z=>z&&(z.dataset.s||z.dataset.kbmob||z.dataset.kbdrop);
  const clearOver=()=>{document.querySelectorAll('.kbn-over').forEach(x=>x.classList.remove('kbn-over'));document.querySelectorAll('.kbn-drop').forEach(x=>x.remove())};
  function start(){
    if(!p)return;p.on=true;clearTimeout(p.t);
    p.ids=sel.has(p.id)?[...sel]:[p.id];
    const t=S.tasks.find(x=>x.id===p.id);
    p.g=h('div','kbn-ghost');p.g.textContent=p.ids.length>1?p.ids.length+' aktivitas':(t?t.title:'');document.body.appendChild(p.g);
    view.querySelectorAll('.card').forEach(c=>p.ids.includes(c.dataset.id)&&c.classList.add('kbn-lift'));
    if(p.touch||innerWidth<=760){p.dock=h('div','kbn-dock',Object.keys(ST).map(k=>`<div data-kbdrop="${k}">${esc(ST[k])}</div>`).join(''));document.body.appendChild(p.dock)}
    navigator.vibrate?.(30);at(p.x,p.y);
  }
  function at(x,y){
    p.g.style.left=x+'px';p.g.style.top=y+'px';
    const z=zone(x,y);
    if(z!==p.z){p.z=z;clearOver();
      if(z){z.classList.add('kbn-over');
        if(z.dataset.s){const d=h('div','kbn-drop','<img src="'+mascot('semangat')+'" alt=""><b>Lepas di sini!</b>');z.querySelector('h3')?.after(d)}}}
    if(y>innerHeight-70)scrollBy(0,14);else if(y<70)scrollBy(0,-14);
  }
  function end(ok,e){
    if(!p)return;const d=p;p=null;clearTimeout(d.t);if(!d.on)return;
    const z=ok&&zone(e.clientX,e.clientY);
    d.g.remove();d.dock?.remove();clearOver();view.querySelectorAll('.kbn-lift').forEach(c=>c.classList.remove('kbn-lift'));
    swallow=true;setTimeout(()=>swallow=false,60);
    if(stOf(z))move(d.ids,stOf(z));
  }
  view.addEventListener('pointerdown',e=>{
    const c=e.target.closest('.board .card');
    if(!c||e.button||e.target.closest('input,select,button'))return;
    if(!canEd()){const x=e.clientX,y=e.clientY,mv=m=>{if(Math.hypot(m.clientX-x,m.clientY-y)>24&&m.pointerType==='mouse'){off();toast('Mode lihat saja. Minta akses edit untuk menggeser kartu.')}},off=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',off)};addEventListener('pointermove',mv);addEventListener('pointerup',off);return}
    p={id:c.dataset.id,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'};
    if(p.touch)p.t=setTimeout(start,350);
  });
  addEventListener('pointermove',e=>{
    if(!p)return;if(p.on)return at(e.clientX,e.clientY);
    if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>8){if(p.touch)end(false);else{start();at(e.clientX,e.clientY)}}
  });
  addEventListener('pointerup',e=>end(true,e));
  addEventListener('pointercancel',e=>end(false,e));
  addEventListener('touchmove',e=>{if(p&&p.on)e.preventDefault()},{passive:false});
  view.addEventListener('contextmenu',e=>{if(e.target.closest('.board .card'))e.preventDefault()});
  if(S.view==='board')render();
})();

/* v110: HP = cari + Filter sebaris; desktop = baris info di bawah tab */
(function(){
  const $1=s=>document.querySelector(s),info=$1('#rcInfo'),view=$1('#view');
  if(!info||!view)return;
  const q=$1('#q'),fs=$1('#fs'),kind=$1('#rcKind'),lk=$1('#lkChip');
  const btn=document.createElement('button');
  btn.type='button';btn.id='kbFilterBtn';btn.hidden=true;
  btn.onclick=()=>{const f=view.querySelector('.kb-filter');if(f){f.click();sync()}};
  function place(){
    info.append(...[kind,q,fs,btn,lk,$1('.rc-last')].filter(Boolean));
  }
  function sync(){
    const f=view.querySelector('.kb-filter');
    btn.hidden=!f;
    if(f){btn.textContent=f.textContent;btn.setAttribute('aria-expanded',f.getAttribute('aria-expanded'))}
    info.classList.toggle('on-board',!!f);
    const off=info.hidden;if(kind.classList.contains('off')!==off)kind.classList.toggle('off',off);
  }
  new MutationObserver(sync).observe(view,{childList:true});
  new MutationObserver(sync).observe(info,{attributes:true,attributeFilter:['hidden']});
  place();sync();
})();

/* v121: HP = tombol tambah mengecil jadi kotak + saat di-scroll, melebar lagi di paling atas */
(function(){
  const set=on=>document.body.classList.toggle('fab-min',on);
  document.addEventListener('scroll',e=>{
    const el=e.target===document?document.scrollingElement:e.target;
    if(!el||(el!==document.scrollingElement&&!(el.closest&&el.closest('#view'))))return;
    if(el.scrollHeight<=el.clientHeight+1)return; /* geser ke samping (chip, grafik) diabaikan */
    if(el.scrollTop>48)set(true);else if(el.scrollTop<=8)set(false);
  },{capture:true,passive:true});
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.tab,[data-mbv],#projects .proj,#goHome'))set(false)});
})();
