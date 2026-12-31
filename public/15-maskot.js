/* Maskot Rencala: Renca & Cala. Muncul hanya saat pengguna bingung atau baru berhasil. */
(()=>{
const $q=s=>document.querySelector(s),img=(n,w)=>face(n,w);
const TUTUP=['renca-serius','cala-serius','cala-tablet','renca-hapus'],MELEK=['cala-rayakan'];
const face=(f,w)=>{const serius=f.endsWith('-serius'),diam=TUTUP.includes(f),src=(s,c)=>`<img class="${c}" src="/${f}${s}.webp" alt="" loading="eager" decoding="sync">`;
  return `<span class="mk-face${serius||diam?'':' talk'}" style="width:${w}px">${src('','base')}${diam?'':src('-shut','shut')}${MELEK.includes(f)?'':src('-blink','blink')}</span>`};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=k=>{try{localStorage.setItem(k,'1')}catch(e){}};
const vis=e=>e&&e.getClientRects().length>0;
const nav=v=>[...document.querySelectorAll(`.tab[data-v="${v}"],[data-mbv="${v}"]`)].find(vis);
const tapVerb=()=>((window.innerWidth<=760||(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches))?'Ketuk':'Klik');
const css=document.createElement('style');css.textContent=`
.mk-say{color:var(--text,#0f172a);font-size:14px;line-height:1.55;text-align:left;min-width:0}
.mk-say b{display:block;font-size:12px;font-weight:700;color:var(--accent,#1d4ed8);margin-bottom:2px}
.mk-say small{display:block;margin-top:6px;font-size:12px;color:var(--muted,#64748b)}
.mk-row{display:flex;align-items:center;gap:10px;justify-content:center}.mk-face{position:relative;flex:none;aspect-ratio:3/4;display:block}
.mk-face img{position:absolute;inset:0;width:100%;height:100%}.mk-face .shut,.mk-face .blink{opacity:0}
.mk-face .blink{animation:mk-blink 3.5s infinite}.mk-face.talk .shut{animation:mk-talk .32s 8}
@keyframes mk-blink{0%,93%,100%{opacity:0}94%,98%{opacity:1}}@keyframes mk-talk{0%,49%{opacity:0}50%,100%{opacity:1}}
@media(prefers-reduced-motion:reduce){.mk-face img{animation:none!important}}
.mk-mini{margin:10px auto;max-width:360px}
.mk-pop{position:fixed;z-index:10050;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(360px,calc(100vw - 32px));background:var(--surface,#fff);color:var(--text,#0f172a);border:1px solid var(--line,#e4e7ec);border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(15,23,42,.14)}
.mk-pop>img{display:block;width:100%;height:auto}.mk-pop>.mk-say{padding:12px 16px 0}
.mk-pop .mk-row{align-items:flex-end;justify-content:flex-start;gap:14px;padding:16px 16px 0}
.mk-pop .mk-row .mk-say{flex:1;align-self:center;padding-bottom:16px}
.mk-btns{display:flex;justify-content:flex-end;gap:8px;padding:12px 16px;border-top:1px solid var(--line,#e4e7ec)}
.mk-target{box-shadow:0 0 0 2px #1d4ed8,0 0 0 5px rgba(29,78,216,.14)!important;outline:0!important;border-radius:8px;position:relative;z-index:2}
.mk-card{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:flex-end!important;justify-content:flex-start!important;gap:24px!important;box-sizing:border-box;width:auto;max-width:600px!important;min-height:0;margin:24px auto!important;padding:20px 28px 0!important;background:var(--surface,#fff)!important;border:1px solid var(--line,#e4e7ec)!important;border-radius:16px!important;text-align:left!important;overflow:hidden}
.mk-card .mk-col{flex:1;min-width:0;align-self:center;padding:4px 0 24px;text-align:left}
.mk-card .mk-who{display:block;font-size:12px;font-weight:700;color:var(--accent,#1d4ed8);margin-bottom:4px}
.mk-card .mk-title{display:block;font-size:16px;font-weight:700;line-height:1.35;color:var(--text,#0f172a)}
.mk-card .mk-col p{margin:6px 0 0!important;font-size:14px;line-height:1.55;color:var(--muted,#64748b);text-align:left}
.mk-card .mk-acts{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:8px;margin-top:16px}
@media(max-width:700px){.mk-pop{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}
@media(max-width:560px){.mk-card{flex-direction:column!important;align-items:center!important;gap:12px!important;padding:18px 18px 0!important}.mk-card .mk-col{order:-1;padding-bottom:0;align-self:stretch}}
.bn-att-rail.has-mk{position:relative;margin-top:34px}
.mk-att-peek{position:absolute;left:14px;top:-33px;z-index:2;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(15,39,68,.16))}
.mk-att-peek img{animation:none;opacity:0}.mk-att-peek img.base,.mk-att-peek img.on{opacity:1}
.bn-att-rail.has-mk .bn-att>summary{box-sizing:border-box;padding:10px 16px 10px 92px;min-height:58px;gap:10px;align-items:center}
.bn-att-rail.has-mk .bn-att>summary .bn-att-ico{display:none}
.bn-att-rail.has-mk .bn-att>summary::after{flex:0 0 auto}
.bn-att-rail.has-mk .bn-att-title{flex:1 1 auto;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-width:0;line-height:1.25}
.bn-att-rail.has-mk .bn-att-title small.mk-att-sub{font-size:12px;font-weight:500;color:#475569;letter-spacing:0;white-space:normal;line-height:1.3}
.bn-att-rail.has-mk .bn-att-sum{flex:0 0 auto;white-space:nowrap}
.bn-att-rail.has-mk.is-late .bn-att{border-color:#FECDD3}
.bn-att-rail.has-mk.is-late .bn-att>summary{background:linear-gradient(90deg,#FFF1F2 0%,#FFF9FA 100%);border-bottom-color:#FFE4E6}
.bn-att-rail.has-mk.is-late .bn-att-sum{color:#BE123C;border-color:#FECDD3}
.bn-att-rail.has-mk.is-soon .bn-att{border-color:#FDE68A}
.bn-att-rail.has-mk.is-soon .bn-att>summary{background:linear-gradient(90deg,#FFFBEB 0%,#FFFDF5 100%);border-bottom-color:#FEF3C7}
.bn-att-rail.has-mk.is-soon .bn-att-sum{color:#B45309;border-color:#FDE68A}
.bn-att-rail.has-mk.is-risk .bn-att{border-color:#C7D2FE}
.bn-att-rail.has-mk.is-risk .bn-att>summary{background:linear-gradient(90deg,#EEF2FF 0%,#F8FAFF 100%);border-bottom-color:#E0E7FF}
.bn-att-rail.has-mk.is-risk .bn-att-sum{color:#4338CA;border-color:#C7D2FE}
@media print{.mk-att-peek{display:none!important}.bn-att-rail.has-mk{margin-top:0!important}}
.mk-guide{display:flex;align-items:center;gap:10px;padding:6px 18px;cursor:pointer;background:none;border:0;width:100%;font:inherit;color:inherit}`;
document.head.appendChild(css);
const say=(who,text)=>`<div class="mk-say" role="status"><b>${who}</b>${text}</div>`;
const row=(pic,who,text,w=72,cls='')=>`<div class="mk-row ${cls}">${img(pic,w)}${say(who,text)}</div>`;

let pop,popKind;
function mkClose(){document.querySelectorAll('.mk-target').forEach(e=>e.classList.remove('mk-target'));if(pop)pop.remove();pop=null;popKind=''}
function mkOpen(kind,html,buttons){mkClose();popKind=kind;pop=document.createElement('div');pop.className='mk-pop';pop.innerHTML=html+'<div class="mk-btns"></div>';
  buttons.forEach(([label,fn,ghost])=>{const b=document.createElement('button');b.type='button';b.className='btn'+(ghost?' ghost':'');b.textContent=label;b.onclick=fn;pop.lastChild.appendChild(b)});
  document.body.appendChild(pop)}

/* 1. Keadaan kosong: satu kartu berisi karakter, judul, teks asli aplikasi, dan tombolnya */
const KOSONG={
 cari:['renca-cari','cala-cari','cala-bingung','renca-bingung'],
 risiko:['cala-catat','renca-catat','renca-kopi','cala-semangat','renca-diskusi'],
 proyek:['cala-sapa','renca-tunjuk','renca-sapa'],
 aktivitas:['renca-tunjuk','cala-catat','cala-kopi']};
let kunciLama='',pilihan;
function ambil(k){const id=k+'|'+((document.getElementById('ptitle')||{}).textContent||'');
  if(id!==kunciLama){kunciLama=id;const pool=KOSONG[k].filter(x=>x!==pilihan);pilihan=pool[Math.floor(Math.random()*pool.length)]}return pilihan}
const tombol=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.onclick=fn;return b};
function empties(){
  const onWorkCanvas=typeof S!=='undefined'&&(S.view==='timeline'||S.view==='board');
  if(onWorkCanvas)return;
  document.querySelectorAll('#view .rc-empty,#view .bn-yours-empty,#view .empty,.side-empty').forEach(el=>{
    if(el.dataset.mk)return;const t=el.textContent;
    const k=/cocok|ditemukan/i.test(t)?'cari':/risiko/i.test(t)&&!/Belum ada proyek|proyek yang terlihat/i.test(t)?'risiko':/Belum ada proyek/i.test(t)?'proyek':/Belum ada aktivitas/i.test(t)?'aktivitas':'';
    if(!k)return;el.dataset.mk=1;
    if(el.classList.contains('side-empty')){const pose=Math.random()<.5?'renca-bingung':'cala-bingung';el.insertAdjacentHTML('afterbegin',`<div class="mk-row mk-mini">${face(pose,52)}</div>`);return}
    const pose=ambil(k),col=document.createElement('div'),acts=document.createElement('div');
    col.className='mk-col';acts.className='mk-acts';
    el.querySelectorAll('button').forEach(x=>acts.appendChild(x));
    el.querySelectorAll('br').forEach(br=>br.replaceWith(' '));
    const h=el.querySelector('h3'),p=el.querySelector('p');
    let judul=(h?h.textContent:el.textContent).replace(/\s+/g,' ').trim(),isi=h&&p?p.textContent.replace(/\s+/g,' ').trim():'';
    if(!h){const m=judul.match(/^(.+?)\.\s+(.+)$/);if(m){judul=m[1];isi=m[2]}else judul=judul.replace(/\.$/,'')}
    const tl=nav('timeline');
    const boleh=typeof S!=='undefined'&&S.view==='dash'&&typeof openTask==='function'&&!!(window.ROLE&&window.ROLE.canEdit&&window.ROLE.canEdit(S.cur));
    if(k==='aktivitas'&&boleh){
      el.classList.add('mk-aktivitas');
      acts.append(tombol('+ Aktivitas pertama',()=>openTask(null)));
      isi='Ringkasan dan grafik progres akan terisi otomatis.';
      if(window.openTplAdd){const b=tombol('Pakai template',()=>window.openTplAdd());b.classList.add('ghost');acts.append(b)}
    }else if(k==='aktivitas'&&vis(tl)&&!/\b(active|on|is-active)\b/.test(tl.className)){
      acts.append(tombol('Buka Timeline',()=>tl.click()));
    }
    for(const [tag,cls,teks] of [['span','mk-who',pose.startsWith('cala')?'Cala':'Renca'],['b','mk-title',judul],['p','',isi]]){
      if(!teks)continue;const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=teks;col.appendChild(n)}
    if(acts.children.length)col.appendChild(acts);
    el.textContent='';el.classList.add('mk-card');el.insertAdjacentHTML('afterbegin',face(pose,150));el.appendChild(col);
  });
}

/* Sapaan mengintip di Beranda: satu pesan sesuai kondisi, bisa ditutup untuk hari ini */
let siapa='';
/* gerak acak: kedip, bicara, atau senyum sambil merem */
function gerak(el){
  if(!el||el.dataset.mkAnim)return;
  el.dataset.mkAnim='1';
  const [buka,diam,merem]=el.querySelectorAll('img');
  const ready=i=>!!(i&&i.complete&&i.naturalWidth>0);
  const tampil=g=>{
    const target=g===buka||ready(g)?g:buka;
    [diam,merem].forEach(i=>i&&i.classList.toggle('on',i===target));
    if(buka)buka.classList.add('on');
  };
  [buka,diam,merem].forEach(i=>{if(i&&i.decode)i.decode().catch(()=>{})});
  tampil(diam);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const tunggu=ms=>new Promise(r=>setTimeout(r,ms));
  (async()=>{
    await tunggu(600);
    while(el.isConnected){
      const acak=Math.random();
      if(acak<.45){tampil(merem);await tunggu(160)}
      else if(acak<.8){for(let n=3+Math.floor(Math.random()*5);n&&el.isConnected;n--){tampil(n%2?buka:diam);await tunggu(170)}}
      else{tampil(merem);await tunggu(650)}
      tampil(diam);await tunggu(900+Math.random()*2200);
    }
  })();
}
function greet(){
  const rail=$q('#view .bn .bn-att-rail'),att=$q('#view .bn .bn-att'),kpis=$q('#view .bn .kpis');
  if(!$q('#view .bn'))siapa='';
  if(!rail||!att||!kpis)return;
  const existingPeek=rail.querySelector('.mk-att-peek .mk-face');
  if(existingPeek){gerak(existingPeek);return}
  if(att.classList.contains('bn-att-clear'))return;
  const cntAtt=sel=>parseInt((att.querySelector(sel)||{}).textContent,10)||0;
  const late=cntAtt('.att-late h3 small'),soon=cntAtt('.att-soon h3 small'),risk=cntAtt('.att-risk h3 small');
  if(!late&&!soon&&!risk)return;
  if(!siapa){
    siapa=Math.random()<.5?'Cala':'Renca';
  }
  const who=siapa,f=who.toLowerCase()+'-intip';
  const [tone,sub]=late
    ?['is-late','Cek yang terlambat dulu, yuk']
    :soon
      ?['is-soon','Ada tenggat minggu ini']
      :['is-risk','Pantau risiko yang terbuka'];
  rail.classList.add('has-mk',tone);
  const title=att.querySelector('.bn-att-title');
  if(title&&!title.querySelector('.mk-att-sub')){
    const s=document.createElement('small');s.className='mk-att-sub';s.textContent=sub;title.appendChild(s);
  }
  const wrap=document.createElement('div');wrap.className='mk-att-peek';wrap.setAttribute('aria-hidden','true');
  wrap.innerHTML=face(f,68).replace(' talk','');
  rail.prepend(wrap);
  gerak(wrap.querySelector('.mk-face'));
}

/* 2. Tur singkat: 3 langkah, sekali saja */
const steps=[
  [()=>[...document.querySelectorAll('button')].find(b=>vis(b)&&/^\s*\+.*aktivitas/i.test(b.textContent))||nav('timeline'),'renca-tunjuk','Renca','Tambah aktivitas lewat tombol + Aktivitas, dari tab mana saja.'],
  [()=>nav('timeline'),'cala-tunjuk','Cala','Di Timeline kamu bisa lihat jadwal dan progresnya.'],
  [()=>nav('risk'),'renca-catat','Renca','Catat kendala di Risiko & isu supaya tidak terlewat.']];
function tour(i){
  const [find,pic,who,text]=steps[i],done=()=>{set('rencala.mk.tour');mkClose()},last=i===steps.length-1;
  mkOpen('tour',row(pic,who,`${text}<small>${i+1} dari ${steps.length}</small>`,100),
    [['Lewati',done,true],[last?'Selesai':'Lanjut',()=>last?done():tour(i+1)]]);
  const t=find();if(t)t.classList.add('mk-target');
}
document.addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('.tab,[data-mbv]')){document.querySelectorAll('.mk-target').forEach(x=>x.classList.remove('mk-target'))}},true);

/* 3. Progres 100% */
const prev={};
function celebrate(){
  if(typeof S==='undefined'||typeof pstats!=='function')return;
  S.projects.forEach(p=>{let s;try{s=pstats(p)}catch(e){return}
    if(s.locked)return;
    if(prev[p.id]!==undefined&&prev[p.id]<100&&s.prog>=100){
      mkOpen('yay',`<img src="/maskot-sukses.webp" alt="Renca dan Cala memberi jempol">${say('Renca & Cala','')}`,[['Tutup',mkClose]]);
      pop.querySelector('.mk-say').append(`Selamat! Proyek “${p.name}” sudah 100%.`);
      const me=pop;setTimeout(()=>{if(pop===me)mkClose()},7000)}
    prev[p.id]=s.prog});
}

/* 4. Offline atau gagal simpan: serius, tanpa bercanda */
let lastErr='';
function trouble(){
  const b=$q('#cloudBadge'),t=b&&b.classList.contains('err')?b.textContent:'';
  const kind=!navigator.onLine||/offline/i.test(t)?'off':/gagal/i.test(t)?'save':'';
  if(kind===lastErr)return;lastErr=kind;
  if(!kind||kind==='off'){if(popKind==='err')mkClose();return} /* offline cukup lewat notifikasi kecil */
  mkOpen('err',row(kind==='off'?'renca-serius':'cala-serius',kind==='off'?'Renca':'Cala',kind==='off'
    ?'Koneksi ke server terputus. Sambungkan internet, lalu muat ulang dan cek perubahan terakhirmu sudah tersimpan.'
    :'Sebagian perubahan gagal disimpan ke server. Data masih ada di browser ini. Jangan hapus data browser; cek koneksi lalu coba lagi.',100),[['Mengerti',mkClose]]);
}

/* 5. Kartu maskot: hapus, kode akses, dan semua unduhan */
function extras(){
  const box=$q('.rcdlg.on .btn.danger')?.closest('.rcdlg-box');
  if(box&&!box.dataset.mk){box.dataset.mk=1;
    const panel=document.createElement('div'),teks=document.createElement('div');panel.className='mk-panel mk-danger';
    panel.innerHTML=face('renca-hapus',84);const h3=box.querySelector('h3'),p=box.querySelector('p');if(h3)teks.append(h3);if(p)teks.append(p);panel.appendChild(teks);box.prepend(panel)}
  const e=$q('#acErr');
  if(e){const salah=/tidak dikenali|tidak sesuai|Kode terdiri/.test(e.textContent),next=e.nextElementSibling,ada=next?.classList.contains('mk-panel');
    if(ada&&(!salah||next.dataset.t!==e.textContent))next.remove();
    if(salah&&!e.nextElementSibling?.classList.contains('mk-panel')){
      e.insertAdjacentHTML('afterend',`<div class="mk-panel mk-danger">${face('renca-kunci',84)}<div><b>Renca · Kodenya belum cocok</b><p></p></div></div>`);
      e.nextElementSibling.dataset.t=e.textContent;e.nextElementSibling.querySelector('p').textContent=e.textContent}
    e.classList.toggle('mk-hide',salah)}
}
let kartu,kartuT;
function unduhan(nama){
  kartu?.remove();clearTimeout(kartuT);
  kartu=document.createElement('div');kartu.className='mk-panel mk-dl';kartu.setAttribute('role','status');
  kartu.innerHTML=face('cala-unduh',76)+'<div><b>Cala · Unduhan dimulai</b><p></p></div>';
  kartu.querySelector('p').textContent=nama;document.body.appendChild(kartu);
  kartuT=setTimeout(()=>kartu.remove(),4500);
}
/* semua unduhan (PPT, cadangan, CSV, dll.) lewat <a download>.click() */
const klik=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){if(this.download)unduhan(this.download);return klik.apply(this,arguments)};
css.textContent+=`
.mk-panel{display:flex;align-items:flex-end;gap:14px;text-align:left;padding:10px 16px 0 12px;background:var(--surface,#fff);border:1px solid var(--line,#e4e7ec);border-radius:14px;overflow:hidden}
.mk-panel>div{align-self:center;min-width:0;padding:6px 0 14px}.mk-panel b,.mk-panel h3{display:block;margin:0 0 4px!important;padding:0!important;border:0!important;font-size:16px;color:var(--text,#0f172a)}
.mk-panel p{margin:0!important;padding:0!important;font-size:14px;line-height:1.5;color:var(--muted,#64748b);overflow-wrap:anywhere}
.mk-danger{background:color-mix(in srgb,#dc2626 7%,var(--surface,#fff));border-color:color-mix(in srgb,#dc2626 22%,transparent);margin-top:10px}
.rcdlg-box>.mk-danger{margin:14px 14px 12px}.mk-hide{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mk-dl{position:fixed;z-index:10060;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(320px,calc(100vw - 32px));box-shadow:0 12px 32px rgba(15,23,42,.18)}
@media(max-width:700px){.mk-dl{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}`;
new MutationObserver(extras).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});

/* 6. Pendamping interaktif Renca & Cala di Overview & Risiko & Isu */
const getVal=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const setVal=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const escMk=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const randWho=()=>Math.random()<.5?'cala':'renca';
let ovWho=randWho(),rkWho=randWho();
let ovSlide=0,rkSlide=0,ovPid='',rkPid='',rkHover=null;
function poseFor(who,mood){
  if(mood==='lock')return 'renca-kunci';
  if(mood==='yay')return who==='cala'?'cala-rayakan':'renca-rayakan';
  if(mood==='serious')return who==='cala'?'cala-serius':'renca-serius';
  if(mood==='warn')return who==='cala'?'cala-bingung':'renca-tunggu';
  if(mood==='point')return who==='cala'?'cala-tunjuk':'renca-tunjuk';
  if(mood==='note')return who==='cala'?'cala-catat':'renca-catat';
  if(mood==='discuss')return who==='cala'?'cala-diskusi':'renca-diskusi';
  if(mood==='cheer')return who==='cala'?'cala-semangat':'renca-semangat';
  if(mood==='coffee')return who==='cala'?'cala-kopi':'renca-kopi';
  if(mood==='search')return who==='cala'?'cala-cari':'renca-cari';
  if(mood==='guide')return who==='cala'?'cala-panduan':'renca-sapa';
  return who==='cala'?'cala-sapa':'renca-sapa';
}
function pulseEl(el){
  if(!el)return;
  el.scrollIntoView({behavior:'smooth',block:'center'});
  el.classList.remove('mk-pulse');void el.offsetWidth;el.classList.add('mk-pulse');
  setTimeout(()=>el.classList.remove('mk-pulse'),1700);
}
css.textContent+=`
.mk-buddy{
  position:relative;display:flex;align-items:flex-end;gap:22px;
  box-sizing:border-box;width:100%;height:146px;
  margin:0 0 16px;padding:0 28px 0 22px;border-radius:18px;
  border:1px solid #D6E3F4;background:linear-gradient(122deg,#FFFFFF 0%,#F3F8FF 52%,#EFF6FF 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 6px 18px -10px rgba(15,39,68,.12);
  overflow:hidden;isolation:isolate;
  transition:border-color .2s ease,background .2s ease,box-shadow .2s ease;
}
.mk-buddy.is-ok{border-color:#A7F3D0;background:linear-gradient(122deg,#FFFFFF 0%,#F2FDF8 52%,#ECFDF5 100%)}
.mk-buddy.is-warn{border-color:#FDE68A;background:linear-gradient(122deg,#FFFFFF 0%,#FFFDF2 52%,#FFFBEB 100%)}
.mk-buddy.is-bad{border-color:#FECDD3;background:linear-gradient(122deg,#FFFFFF 0%,#FFF6F7 52%,#FFF1F2 100%)}
.mk-buddy.is-indigo{border-color:#C7D2FE;background:linear-gradient(122deg,#FFFFFF 0%,#F5F7FF 52%,#EEF2FF 100%)}
.mk-buddy.is-lock{border-color:#CBD5E1;background:linear-gradient(122deg,#FFFFFF 0%,#F8FAFC 52%,#F1F5F9 100%)}
.mk-buddy-ava{
  position:relative;flex:0 0 auto;width:112px;height:146px;padding:4px 0 0;margin:0;
  border:0;background:none;display:flex;align-items:flex-end;justify-content:center;
  line-height:0;cursor:default;
}
.mk-buddy-ava.is-click{cursor:pointer}
.mk-buddy-ava::before{
  content:"";position:absolute;width:108px;height:108px;bottom:6px;border-radius:999px;
  background:radial-gradient(circle,rgba(191,219,254,.55) 0%,rgba(224,231,255,.26) 56%,transparent 74%);
  pointer-events:none;
}
.mk-buddy.is-ok .mk-buddy-ava::before{background:radial-gradient(circle,rgba(167,243,208,.55) 0%,rgba(209,250,229,.22) 56%,transparent 74%)}
.mk-buddy.is-warn .mk-buddy-ava::before{background:radial-gradient(circle,rgba(253,230,138,.55) 0%,rgba(254,243,199,.24) 56%,transparent 74%)}
.mk-buddy.is-bad .mk-buddy-ava::before{background:radial-gradient(circle,rgba(254,205,211,.58) 0%,rgba(255,228,230,.24) 56%,transparent 74%)}
.mk-buddy.is-indigo .mk-buddy-ava::before{background:radial-gradient(circle,rgba(199,210,254,.58) 0%,rgba(224,231,255,.24) 56%,transparent 74%)}
.mk-buddy-ava .mk-face{
  position:relative;z-index:1;width:108px!important;aspect-ratio:3/4;
  transform-origin:bottom center;filter:drop-shadow(0 8px 12px rgba(15,39,68,.16));
  transition:transform .2s cubic-bezier(.34,1.56,.64,1);
}
.mk-buddy-ava.is-click:hover .mk-face{transform:scale(1.03)}
.mk-buddy-ava .mk-face img{object-fit:contain;object-position:bottom center}
.mk-buddy-ava.pop .mk-face{animation:mk-pop-in .32s cubic-bezier(.34,1.56,.64,1)}
@keyframes mk-pop-in{0%{transform:scale(.9) translateY(5px);opacity:.8}65%{transform:scale(1.04) translateY(-1px);opacity:1}100%{transform:scale(1) translateY(0);opacity:1}}
.mk-buddy-body{
  flex:1;min-width:0;align-self:center;display:flex;flex-direction:column;gap:4px;
  padding:14px 20px 14px 0;
}
.mk-buddy-top{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
.mk-buddy-name{font-size:12px;font-weight:800;color:#1D4ED8;letter-spacing:.01em}
.mk-buddy.is-ok .mk-buddy-name{color:#047857}
.mk-buddy.is-warn .mk-buddy-name{color:#B45309}
.mk-buddy.is-bad .mk-buddy-name{color:#BE123C}
.mk-buddy.is-indigo .mk-buddy-name{color:#4338CA}
.mk-buddy.is-lock .mk-buddy-name{color:#475569}
.mk-buddy-tag{
  font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;
  background:rgba(255,255,255,.86);border:1px solid rgba(15,23,42,.08);color:#334155;
}
.mk-buddy-title{
  margin:0;font-size:16px;font-weight:750;line-height:1.3;color:#0F172A;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.mk-buddy-sub{
  margin:0;font-size:14px;line-height:1.4;color:#475569;max-width:72ch;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
}
.mk-buddy-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px;min-height:26px}
.mk-buddy-acts{display:flex;align-items:center;flex-wrap:nowrap;gap:6px;overflow:hidden}
.mk-bact{
  appearance:none;border:1px solid rgba(15,23,42,.12);background:rgba(255,255,255,.9);
  color:#1E293B;font:inherit;font-size:12px;font-weight:700;line-height:1;white-space:nowrap;
  padding:6px 10px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;
  transition:background-color .15s ease,border-color .15s ease,color .15s ease,transform .12s ease;
}
.mk-bact:hover{background:#fff;border-color:#93C5FD;color:#1D4ED8;transform:translateY(-1px)}
.mk-bact.pri{background:#1D4ED8;border-color:#1D4ED8;color:#fff}
.mk-bact.pri:hover{background:#1E40AF;border-color:#1E40AF;color:#fff}
.mk-buddy.is-bad .mk-bact.pri{background:#BE123C;border-color:#BE123C}
.mk-buddy.is-bad .mk-bact.pri:hover{background:#9F1239;border-color:#9F1239}
.mk-buddy.is-warn .mk-bact.pri{background:#B45309;border-color:#B45309}
.mk-buddy.is-warn .mk-bact.pri:hover{background:#92400E;border-color:#92400E}
.mk-buddy.is-indigo .mk-bact.pri{background:#4338CA;border-color:#4338CA}
.mk-buddy.is-indigo .mk-bact.pri:hover{background:#3730A3;border-color:#3730A3}
.mk-buddy.is-ok .mk-bact.pri{background:#047857;border-color:#047857}
.mk-buddy-dots{display:inline-flex;align-items:center;gap:5px;flex:0 0 auto}
.mk-bdot{
  width:7px;height:7px;border-radius:999px;border:0;padding:0;cursor:pointer;
  background:rgba(15,23,42,.18);transition:width .18s ease,background-color .18s ease;
}
.mk-bdot.on{width:18px;background:#1D4ED8}
.mk-buddy.is-ok .mk-bdot.on{background:#047857}
.mk-buddy.is-warn .mk-bdot.on{background:#B45309}
.mk-buddy.is-bad .mk-bdot.on{background:#BE123C}
.mk-buddy.is-indigo .mk-bdot.on{background:#4338CA}
.mk-buddy-close{
  position:absolute;top:12px;right:12px;width:26px;height:26px;border-radius:999px;
  border:0;background:rgba(255,255,255,.72);color:#64748B;font-size:16px;line-height:1;
  display:inline-flex;align-items:center;justify-content:center;cursor:pointer;
  transition:background-color .15s ease,color .15s ease;
}
.mk-buddy-close:hover{background:#fff;color:#0F172A}
.mk-buddy-pill{
  display:inline-flex;align-items:center;gap:8px;margin:0 0 12px;padding:4px 12px 4px 6px;
  border-radius:999px;border:1px solid #DBEAFE;background:#F8FBFF;color:#1E3A8A;
  font:inherit;font-size:12px;font-weight:700;cursor:pointer;
  box-shadow:0 2px 8px rgba(15,39,68,.06);transition:border-color .15s ease,transform .14s ease,box-shadow .15s ease;
}
.mk-buddy-pill:hover{border-color:#93C5FD;transform:translateY(-1px);box-shadow:0 4px 12px rgba(29,78,216,.14)}
.mk-buddy-pill .mk-face{border-radius:999px;overflow:hidden;background:#EFF6FF}
.mk-buddy-pill .mk-face img{object-fit:contain;object-position:bottom center}
.mk-pulse{animation:mk-pulse-ring 1.5s ease-out}
@keyframes mk-pulse-ring{
  0%{box-shadow:0 0 0 0 rgba(29,78,216,.42)}
  45%{box-shadow:0 0 0 6px rgba(29,78,216,.16)}
  100%{box-shadow:0 0 0 0 rgba(29,78,216,0)}
}
@media(max-width:760px){
  .mk-buddy{height:136px;gap:12px;padding:0 12px 0 10px;border-radius:16px}
  .mk-buddy-ava{width:100px;height:136px;padding-top:0}
  .mk-buddy-ava::before{width:92px;height:92px;bottom:6px}
  .mk-buddy-ava .mk-face{width:96px!important}
  .mk-buddy-body{padding:10px 18px 10px 0;gap:3px}
  .mk-buddy-title{font-size:14px}
  .mk-buddy-sub{font-size:12px;-webkit-line-clamp:2}
  .mk-buddy-acts{overflow-x:auto;scrollbar-width:none}
  .mk-buddy-acts::-webkit-scrollbar{display:none}
  .mk-bact{font-size:12px;padding:5px 8px}
  .mk-buddy-dots{display:none}
}
@media(prefers-reduced-motion:reduce){.mk-buddy-ava .mk-face,.mk-buddy-ava.pop .mk-face,.mk-pulse{animation:none!important;transition:none!important}}
@media print{.mk-buddy,.mk-buddy-pill{display:none!important}}`;

const slideTerakhir={};
function tokohSlide(id,idx,who){
  const l=slideTerakhir[id];
  if(!l)slideTerakhir[id]={idx,who};
  else if(l.idx!==idx)slideTerakhir[id]={idx,who:l.who==='cala'?'renca':'cala'};
  return slideTerakhir[id].who;
}
function buildBuddyDOM(opts){
  const {id,who,tone,tag,mood,title,sub,acts,count,activeIdx,onAva,onDot,onHide,pop}=opts;
  /* banner halaman: tiap pindah slide, tokohnya berganti. Slide proyek terkunci tetap Renca. */
  const tokoh=count>1&&mood!=='lock'?tokohSlide(id,activeIdx,who):who;
  const name=tokoh==='cala'?'Cala':'Renca';
  const el=document.createElement('section');
  el.className=`mk-buddy is-${tone}`;
  el.id=id;
  el.setAttribute('aria-label',`Pendamping ${name}`);
  const dotsHtml=count>1?`<div class="mk-buddy-dots" role="tablist" aria-label="Pilih catatan">${Array.from({length:count},(_,i)=>`<button type="button" class="mk-bdot${i===activeIdx?' on':''}" data-mkdot="${i}" aria-label="Catatan ${i+1} dari ${count}" aria-selected="${i===activeIdx}"></button>`).join('')}</div>`:'';
  const actsHtml=(acts||[]).map((a,i)=>`<button type="button" class="mk-bact${a.pri?' pri':''}" data-mkact="${i}">${escMk(a.label)}</button>`).join('');
  const avaInner=count>1&&onAva
    ?`<button type="button" class="mk-buddy-ava is-click${pop?' pop':''}" data-mkava="1" title="${tapVerb()} untuk melihat catatan berikutnya" aria-label="Catatan berikutnya dari ${name}">${face(poseFor(tokoh,mood),108)}</button>`
    :`<div class="mk-buddy-ava${pop?' pop':''}" aria-hidden="true">${face(poseFor(tokoh,mood),108)}</div>`;
  el.innerHTML=`${avaInner}
    <div class="mk-buddy-body">
      <div class="mk-buddy-top"><span class="mk-buddy-name">${name}</span><span class="mk-buddy-tag">${escMk(tag)}</span></div>
      <p class="mk-buddy-title">${escMk(title)}</p>
      <p class="mk-buddy-sub">${escMk(sub)}</p>
      <div class="mk-buddy-foot"><div class="mk-buddy-acts">${actsHtml}</div>${dotsHtml}</div>
    </div>
    <button type="button" class="mk-buddy-close" data-mkhide="1" title="Sembunyikan sementara" aria-label="Sembunyikan ${name}">×</button>`;
  const avaBtn=el.querySelector('[data-mkava]');
  if(avaBtn&&onAva)avaBtn.onclick=()=>{onAva()};
  el.querySelector('[data-mkhide]').onclick=()=>{onHide()};
  el.querySelectorAll('[data-mkact]').forEach(btn=>{
    const a=acts[Number(btn.dataset.mkact)];
    if(a&&a.fn)btn.onclick=a.fn;
  });
  el.querySelectorAll('[data-mkdot]').forEach(btn=>{
    btn.onclick=()=>onDot(Number(btn.dataset.mkdot));
  });
  gerak(el.querySelector('.mk-face'));
  return el;
}

function buildPillDOM(id,who,label,onShow){
  const b=document.createElement('button');
  b.type='button';b.id=id;b.className='mk-buddy-pill';
  b.innerHTML=`${face(poseFor(who,'guide'),28)}<span>${escMk(label)}</span>`;
  b.onclick=onShow;
  return b;
}

let ovPop=false,rkPop=false;
function overviewBuddy(){
  if(typeof S==='undefined'||S.view!=='dash'||typeof proj!=='function')return;
  const p=proj();if(!p)return;
  const strip=$q('#view .dash .ov-strip');if(!strip)return;
  if(ovPid!==p.id){ovPid=p.id;ovSlide=0;ovWho=randWho()}
  const hidden=getVal('rencala.mk.ovHide')==='1';
  const par=typeof isParent==='function'&&isParent(p);
  const st=par&&typeof parentStats==='function'?parentStats(p):(typeof pstats==='function'?pstats(p):{});
  const isLock=!!st.locked;
  const rOpenCount=typeof rkOpen==='function'
    ?(par?[p].concat((st.children||[]).filter(x=>!x.s.locked).map(x=>x.p)).reduce((a,x)=>a+rkOpen(x).length,0):rkOpen(p).length)
    :0;
  const rHighCount=typeof rkOpen==='function'
    ?(par?[p].concat((st.children||[]).filter(x=>!x.s.locked).map(x=>x.p)).reduce((a,x)=>a+rkOpen(x).filter(r=>r.i==='tinggi').length,0):rkOpen(p).filter(r=>r.i==='tinggi').length)
    :0;
  const allT=!par&&typeof tasks==='function'?tasks().filter(t=>t.type!=='phase'):[];
  const odList=allT.filter(t=>t.stat!=='done'&&typeof pd==='function'&&typeof today!=='undefined'&&pd(t.end)<today);
  const soonList=allT.filter(t=>t.stat!=='done'&&typeof pd==='function'&&typeof today!=='undefined'&&typeof DAY!=='undefined'&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY);
  const progVal=par?(st.prog||0):(typeof projectProgress==='function'?projectProgress():(st.prog||0));
  const odCount=par?(st.od||0):odList.length;
  const nTotal=par?(st.n||0):allT.length;
  /* Proyek masih kosong: cukup satu kartu (empty state), tanpa pendamping ganda */
  if(!isLock&&!par&&nTotal===0){const x=$q('#mkOvBuddy')||$q('#mkOvPill');if(x)x.remove();return}
  const slides=[];
  const nm=ovWho==='cala'?'Cala':'Renca';
  if(isLock){
    slides.push({tone:'lock',tag:'Proyek terkunci',mood:'lock',
      title:'Proyek ini terkunci',
      sub:'Masukkan kode akses untuk melihat detailnya.'});
  }else if(nTotal===0&&!par){
    slides.push({tone:'info',tag:'Baru mulai',mood:'point',
      title:'Isi aktivitas pertamamu',
      sub:'Tambahkan di Timeline, ringkasan terisi otomatis.'});
  }else if(progVal>=100){
    slides.push({tone:'ok',tag:'Selesai 100%',mood:'yay',
      title:`Keren! “${p.name}” sudah selesai 100%`,
      sub:rOpenCount?`Tinggal tutup ${rOpenCount} risiko/isu terbuka.`:'Semua beres, siap dibagikan ke tim.'});
  }else{
    if(odCount>0){
      const sample=par?(st.lateChildren&&st.lateChildren[0]?st.lateChildren[0].p.name:''):(odList[0]?odList[0].title:'');
      slides.push({tone:'bad',tag:'Perlu dicek',mood:'serious',
        title:`Ada ${odCount} ${par?'aktivitas lintas Child':'aktivitas'} lewat tenggat`,
        sub:sample?`Paling mendesak: “${sample}”. Cek kartu Terlambat di bawah atau sesuaikan jadwal di Timeline.`:'Buka bagian Terlambat di bawah untuk meninjau prioritasnya lebih dulu.'});
    }
    if(rHighCount>0){
      slides.push({tone:'indigo',tag:'Waspada risiko',mood:'discuss',
        title:`${rHighCount} risiko dampak tinggi masih terbuka`,
        sub:'Pastikan PIC dan tindak lanjutnya jelas.'});
    }else if(rOpenCount>0){
      slides.push({tone:'indigo',tag:'Pantauan risiko',mood:'note',
        title:`Ada ${rOpenCount} risiko / isu yang sedang dipantau`,
        sub:'Perbarui status setelah mitigasi selesai.'});
    }
    if(soonList.length>0){
      const nx=soonList.slice().sort((a,b)=>pd(a.end)-pd(b.end))[0];
      const nxTxt=nx?(typeof dShort==='function'?dShort(pd(nx.end)):typeof dmy==='function'?dmy(pd(nx.end)):''):'';
      slides.push({tone:'warn',tag:'7 hari ke depan',mood:'point',
        title:`${soonList.length} target jatuh tempo minggu ini`,
        sub:nxTxt?`Terdekat: “${nx.title}” (${nxTxt}).`:'Pastikan aktivitas minggu ini berjalan sesuai rencana.'});
    }
    if(!odCount&&!soonList.length&&!rHighCount){
      slides.push({tone:'ok',tag:'Sesuai jalur',mood:'cheer',
        title:`Mantap! Progres ${progVal}% berjalan lancar`,
        sub:par?`${st.childCount} Child Project terpantau aman tanpa tenggat terlambat.`:'Tidak ada yang terlambat. Pertahankan!'});
    }
    slides.push({tone:'info',tag:'Tips cepat',mood:'coffee',
      title:progVal<50?'Bagikan update ke tim':'Jaga fokus sampai garis finis',
      sub:`${tapVerb()} “Salin ringkasan” untuk WhatsApp atau Email.`});
  }
  const idx=((ovSlide%slides.length)+slides.length)%slides.length;
  const cur=slides[idx];
  const sig=[p.id,ovWho,idx,hidden?1:0,odCount,rOpenCount,rHighCount,soonList.length,progVal,nTotal,isLock?1:0].join('|');
  const existing=$q('#mkOvBuddy')||$q('#mkOvPill');
  if(existing&&existing.dataset.mkSig===sig)return;
  if(existing)existing.remove();
  if(hidden){
    const pill=buildPillDOM('mkOvPill',ovWho,`Tanya ${nm}`,()=>{setVal('rencala.mk.ovHide','0');ovPop=true;overviewBuddy()});
    pill.dataset.mkSig=sig;
    strip.insertAdjacentElement('afterend',pill);
    return;
  }
  const acts=[];
  if(!isLock){
    if(odCount>0)acts.push({label:'Lihat terlambat',pri:true,fn:()=>{
      const sec=[...document.querySelectorAll('#view .dash .grid2 section')].find(x=>/Terlambat/i.test((x.querySelector('h3')||{}).textContent||''));
      pulseEl(sec);
    }});
    if(rOpenCount>0)acts.push({label:`Cek risiko (${rOpenCount})`,pri:odCount===0&&rHighCount>0,fn:()=>{const t=nav('risk');if(t)t.click()}});
    if(nTotal===0&&!par)acts.push({label:'Buka Timeline',pri:true,fn:()=>{const t=nav('timeline');if(t)t.click()}});
    if(slides.length>1)acts.push({label:`Info lain (${idx+1}/${slides.length})`,fn:()=>{ovSlide=(idx+1)%slides.length;ovPop=true;overviewBuddy()}});
  }
  const el=buildBuddyDOM({
    id:'mkOvBuddy',who:cur.mood==='lock'?'renca':ovWho,tone:cur.tone,tag:cur.tag,mood:cur.mood,
    title:cur.title,sub:cur.sub,acts,count:slides.length,activeIdx:idx,pop:ovPop,
    onAva:slides.length>1?()=>{ovSlide=(idx+1)%slides.length;ovPop=true;overviewBuddy()}:null,
    onDot:i=>{ovSlide=i;ovPop=true;overviewBuddy()},
    onHide:()=>{setVal('rencala.mk.ovHide','1');overviewBuddy()}
  });
  ovPop=false;
  el.dataset.mkSig=sig;
  strip.insertAdjacentElement('afterend',el);
}

function bindRiskHover(mx){
  if(!mx||mx.dataset.mkHover)return;
  mx.dataset.mkHover='1';
  mx.addEventListener('mouseover',e=>{
    const cell=e.target.closest('[data-rkmx-i]');
    if(!cell)return;
    const key=cell.dataset.rkmxI+'|'+cell.dataset.rkmxS;
    if(rkHover&&rkHover.key===key)return;
    const cnt=parseInt((cell.querySelector('span')||{}).textContent,10)||0;
    rkHover={key,i:cell.dataset.rkmxI,s:cell.dataset.rkmxS,cnt};
    riskBuddy();
  });
  mx.addEventListener('mouseleave',()=>{
    if(!rkHover)return;
    rkHover=null;
    riskBuddy();
  });
}

function riskBuddy(){
  if(typeof S==='undefined'||S.view!=='risk'||typeof proj!=='function')return;
  const p=proj();if(!p)return;
  const mx=$q('#view .rk-mx');if(!mx)return;
  bindRiskHover(mx);
  if(rkPid!==p.id){rkPid=p.id;rkSlide=0;rkHover=null;rkWho=randWho()}
  const hidden=getVal('rencala.mk.rkHide')==='1';
  const par=typeof isParent==='function'&&isParent(p);
  const childRisks=par&&typeof parentStats==='function'
    ?(parentStats(p).children||[]).filter(x=>!x.s.locked).flatMap(x=>(x.p.risks||[]).map(r=>({r,p:x.p})))
    :[];
  const allR=(p.risks||[]).map(r=>({r,p})).concat(childRisks);
  if(!allR.length){
    const ex=$q('#mkRkBuddy')||$q('#mkRkPill');if(ex)ex.remove();
    return;
  }
  const openR=allR.filter(x=>x.r.s!=='done');
  const highOpen=openR.filter(x=>x.r.i==='tinggi');
  const odR=openR.filter(x=>x.r.due&&typeof pd==='function'&&typeof today!=='undefined'&&pd(x.r.due)<today);
  const noPic=openR.filter(x=>!(x.r.w||'').trim());
  const noTask=openR.filter(x=>!x.r.tk);
  const doneCnt=allR.length-openR.length;
  const nm=rkWho==='cala'?'Cala':'Renca';
  const selCell=S.rkCell||null;
  const reactCell=rkHover||selCell;

  const slides=[];
  if(reactCell){
    const impLbl=(typeof RK_I!=='undefined'&&RK_I[reactCell.i]?RK_I[reactCell.i][0]:reactCell.i);
    const stLbl=(typeof RK_S!=='undefined'&&RK_S[reactCell.s]?RK_S[reactCell.s]:reactCell.s);
    const cnt=reactCell.cnt!=null?reactCell.cnt:allR.filter(x=>(x.r.i||'sedang')===reactCell.i&&(x.r.s||'open')===reactCell.s).length;
    const isHov=!!rkHover;
    const mood=reactCell.s==='done'?'yay':(reactCell.i==='tinggi'&&cnt>0?'serious':cnt>0?'search':'coffee');
    const tone=reactCell.s==='done'?'ok':(reactCell.i==='tinggi'&&cnt>0?'bad':reactCell.i==='sedang'&&cnt>0?'warn':'indigo');
    slides.push({tone,tag:isHov?'Pratinjau sel':'Filter matriks aktif',mood,
      title:`${impLbl} · ${stLbl} — ${cnt} item`,
      sub:cnt===0?'Sel ini kosong! Mantap, tidak ada item pada kategori ini.':(isHov?`${tapVerb()} sel ini untuk langsung menyaring daftar risiko di bawah.`:`Daftar di bawah sedang menampilkan khusus ${cnt} item ${impLbl.toLowerCase()} (${stLbl.toLowerCase()}).`)});
  }else{
    if(!openR.length){
      slides.push({tone:'ok',tag:'Semua selesai',mood:'yay',
        title:`Semua ${doneCnt} risiko & isu sudah selesai!`,
        sub:'Lihat riwayat lewat “Tampilkan yang selesai”.'});
    }else if(highOpen.length>0){
      const top=highOpen[0].r;
      slides.push({tone:'bad',tag:'Prioritas utama',mood:'serious',
        title:`Ada ${highOpen.length} risiko dampak tinggi yang masih terbuka`,
        sub:`Fokus dulu pada “${top.t}”. ${tapVerb()} tombol di bawah untuk langsung menyaring dampak tinggi.`});
    }else if(odR.length>0){
      const top=odR[0].r;
      slides.push({tone:'warn',tag:'Lewat target',mood:'warn',
        title:`${odR.length} tindak lanjut sudah melewati target tanggal`,
        sub:`Cek “${top.t}” — perbarui target baru atau tandai selesai bila kendalanya sudah teratasi.`});
    }else{
      slides.push({tone:'indigo',tag:'Terkendali',mood:'note',
        title:`${openR.length} risiko & isu aktif dalam pantauan`,
        sub:`Belum ada dampak tinggi. ${tapVerb()} sel matriks untuk menyaring.`});
    }
    if(noPic.length>0){
      slides.push({tone:'warn',tag:'Lengkapi PIC',mood:'discuss',
        title:`${noPic.length} item terbuka belum punya PIC`,
        sub:'Tentukan PIC agar cepat ditindaklanjuti.'});
    }
    if(noTask.length>0){
      slides.push({tone:'info',tag:'Hubungkan aktivitas',mood:'point',
        title:`${noTask.length} item belum dikaitkan ke aktivitas Timeline`,
        sub:'Kaitkan agar terlihat di detail jadwal.'});
    }
    if(doneCnt>0&&openR.length>0){
      slides.push({tone:'ok',tag:'Progres bagus',mood:'cheer',
        title:`${doneCnt} item sudah berhasil diselesaikan`,
        sub:`Tinggal ${openR.length} lagi.`});
    }
  }
  const idx=((rkSlide%slides.length)+slides.length)%slides.length;
  const cur=slides[idx];
  const cellSig=reactCell?(rkHover?'h:':'s:')+reactCell.i+':'+reactCell.s:'';
  const sig=[p.id,rkWho,idx,hidden?1:0,cellSig,allR.length,openR.length,highOpen.length,odR.length,noPic.length,doneCnt].join('|');
  const existing=$q('#mkRkBuddy')||$q('#mkRkPill');
  if(existing&&existing.dataset.mkSig===sig)return;
  if(existing)existing.remove();
  if(hidden){
    const pill=buildPillDOM('mkRkPill',rkWho,`Pantauan ${nm}`,()=>{setVal('rencala.mk.rkHide','0');rkPop=true;riskBuddy()});
    pill.dataset.mkSig=sig;
    mx.insertAdjacentElement('beforebegin',pill);
    return;
  }
  const acts=[];
  if(selCell&&!rkHover){
    acts.push({label:'Reset filter matriks',pri:true,fn:()=>{S.rkCell=null;if(typeof render==='function')render()}});
  }else{
    if(highOpen.length>0)acts.push({label:`Fokus Tinggi (${highOpen.length})`,pri:true,fn:()=>{
      S.rkCell={i:'tinggi',s:'open'};if(typeof render==='function')render();
    }});
    if(odR.length>0)acts.push({label:'Sorot lewat target',fn:()=>{
      const td=$q('#view .rk-tb .rk-late');pulseEl(td?td.closest('tr'):null);
    }});
    const addBtn=document.getElementById('rkAdd');
    if(vis(addBtn))acts.push({label:'+ Catat baru',fn:()=>addBtn.click()});
    if(slides.length>1)acts.push({label:`Tips lain (${idx+1}/${slides.length})`,fn:()=>{rkSlide=(idx+1)%slides.length;rkPop=true;riskBuddy()}});
  }
  const el=buildBuddyDOM({
    id:'mkRkBuddy',who:rkWho,tone:cur.tone,tag:cur.tag,mood:cur.mood,
    title:cur.title,sub:cur.sub,acts,count:slides.length,activeIdx:idx,pop:rkPop,
    onAva:slides.length>1?()=>{rkSlide=(idx+1)%slides.length;rkPop=true;riskBuddy()}:null,
    onDot:i=>{rkSlide=i;rkPop=true;riskBuddy()},
    onHide:()=>{setVal('rencala.mk.rkHide','1');riskBuddy()}
  });
  rkPop=false;
  el.dataset.mkSig=sig;
  mx.insertAdjacentElement('beforebegin',el);
}

/* 7. Pendamping Renca & Cala di Kalender Proyek, Admin Panel, Global Search & dialog pendukung */
css.textContent+=`
.mk-mhead{
  display:flex;align-items:flex-end;gap:12px;margin:0 0 12px;padding:6px 14px 0 10px;
  border-radius:12px;border:1px solid #DBEAFE;
  background:linear-gradient(125deg,#F8FAFC 0%,#EFF6FF 62%,#E0EEFF 100%);
  overflow:hidden;
}
.mk-mhead.is-cala{
  border-color:#A7F3D0;
  background:linear-gradient(125deg,#F8FAFC 0%,#ECFDF5 62%,#D1FAE5 100%);
}
.mk-mhead .mk-face{flex:none;margin-bottom:0}
.mk-mhead .mk-mhtx{align-self:center;padding:8px 0;min-width:0;flex:1;font-size:12px;line-height:1.4;color:#334155}
.mk-mhead .mk-mhtx b{display:block;font-size:12px;font-weight:800;color:#1D4ED8;margin-bottom:1px;letter-spacing:.01em}
.mk-mhead.is-cala .mk-mhtx b{color:#047857}
#ovDigest .mk-mhead{margin:10px 14px 0}
.mk-gs-empty{
  display:flex;align-items:flex-end;justify-content:center;gap:12px;
  padding:14px 16px 0;margin:8px 12px;border-radius:12px;
  border:1px solid #E2E8F0;background:linear-gradient(135deg,#F8FAFC 0%,#EFF6FF 100%);
  overflow:hidden;
}
.mk-gs-empty>div{align-self:center;padding-bottom:14px;text-align:left;min-width:0}
.mk-gs-empty b{display:block;font-size:12px;font-weight:800;color:#1D4ED8;margin-bottom:2px}
.mk-gs-empty span{display:block;font-size:12px;color:#475569;line-height:1.45}
@media print{.mk-mhead,.mk-gs-empty,#mkTlStartBuddy,#mkTlStartPill{display:none!important}}
#mkTlStartBuddy,#mkTlStartPill{margin:0 0 10px}`;

let parWho=randWho(),parSlide=0,parPop=false;
function paramsBuddy(){
  if(typeof S==='undefined'||S.view!=='params')return;
  const bar=$q('#view .calbar');if(!bar)return;
  const hidden=getVal('rencala.mk.parHide')==='1';
  const ed=typeof PD!=='undefined'&&!!PD;
  const P=ed?PD:((typeof S!=='undefined'&&S.par)||{work:[1,2,3,4,5],cuti:true});
  const wdCount=Array.isArray(P.work)?P.work.length:5;
  const yr=String(S.hy||new Date().getFullYear());
  const nm=parWho==='cala'?'Cala':'Renca';
  const slides=[
    {tone:ed?'warn':'info',tag:ed?'Mode edit aktif':'Kalender terkunci',mood:ed?'note':'point',
      title:ed?'Jangan lupa simpan perubahan kalender':'Atur hari kerja & libur agar jadwal akurat',
      sub:`Saat ini ${wdCount} hari kerja/minggu (${yr}) · Cuti bersama ${P.cuti?'aktif sebagai libur':'tetap dihitung kerja'}.`},
    {tone:'ok',tag:'Tips jadwal',mood:'coffee',
      title:'Perubahan kalender langsung dipakai proyek',
      sub:'Hari libur otomatis dilewati saat menghitung durasi.'}
  ];
  const idx=((parSlide%slides.length)+slides.length)%slides.length;
  const cur=slides[idx];
  const sig=['par',parWho,idx,hidden?1:0,ed?1:0,wdCount,yr,P.cuti?1:0].join('|');
  const existing=$q('#mkParBuddy')||$q('#mkParPill');
  if(existing&&existing.dataset.mkSig===sig)return;
  if(existing)existing.remove();
  if(hidden){
    const pill=buildPillDOM('mkParPill',parWho,`Tips ${nm}`,()=>{setVal('rencala.mk.parHide','0');parPop=true;paramsBuddy()});
    pill.dataset.mkSig=sig;
    bar.insertAdjacentElement('beforebegin',pill);
    return;
  }
  const acts=[];
  const edBtn=document.getElementById('parEdit');
  if(!ed&&vis(edBtn))acts.push({label:'Ubah kalender',pri:true,fn:()=>edBtn.click()});
  if(slides.length>1)acts.push({label:`Tips lain (${idx+1}/${slides.length})`,fn:()=>{parSlide=(idx+1)%slides.length;parPop=true;paramsBuddy()}});
  const el=buildBuddyDOM({
    id:'mkParBuddy',who:parWho,tone:cur.tone,tag:cur.tag,mood:cur.mood,
    title:cur.title,sub:cur.sub,acts,count:slides.length,activeIdx:idx,pop:parPop,
    onAva:()=>{parSlide=(idx+1)%slides.length;parPop=true;paramsBuddy()},
    onDot:i=>{parSlide=i;parPop=true;paramsBuddy()},
    onHide:()=>{setVal('rencala.mk.parHide','1');paramsBuddy()}
  });
  parPop=false;
  el.dataset.mkSig=sig;
  bar.insertAdjacentElement('beforebegin',el);
}

let admWho=randWho(),admSlide=0,admPop=false;
function adminBuddy(){
  if(typeof S==='undefined'||S.view!=='admin')return;
  const head=$q('#view .admin-wrap .admin-head');if(!head)return;
  const hidden=getVal('rencala.mk.admHide')==='1';
  const pend=(typeof ROLE!=='undefined'&&ROLE.state&&ROLE.state.pending)||0;
  const totP=typeof S!=='undefined'&&Array.isArray(S.projects)?S.projects.filter(p=>!p.ph).length:0;
  const nm=admWho==='cala'?'Cala':'Renca';
  const slides=[];
  if(pend>0){
    slides.push({tone:'warn',tag:'Perlu tinjauan',mood:'note',
      title:`Ada ${pend} permintaan akses menunggu persetujuan`,
      sub:'Cek tab Persetujuan di bawah.'});
  }
  slides.push({tone:'indigo',tag:'Pusat kontrol',mood:'guide',
    title:`${totP} proyek terpantau di Admin Control Center`,
    sub:'Kelola akses dan cadangan data di satu tempat.'});
  slides.push({tone:'ok',tag:'Tips keamanan',mood:'serious',
    title:'Unduh cadangan JSON sebelum ubah massal',
    sub:'Pastikan titik simpan di header sudah hijau.'});
  const idx=((admSlide%slides.length)+slides.length)%slides.length;
  const cur=slides[idx];
  const sig=['adm',admWho,idx,hidden?1:0,pend,totP].join('|');
  const existing=$q('#mkAdmBuddy')||$q('#mkAdmPill');
  if(existing&&existing.dataset.mkSig===sig)return;
  if(existing)existing.remove();
  if(hidden){
    const pill=buildPillDOM('mkAdmPill',admWho,`Tanya ${nm}`,()=>{setVal('rencala.mk.admHide','0');admPop=true;adminBuddy()});
    pill.dataset.mkSig=sig;
    head.insertAdjacentElement('afterend',pill);
    return;
  }
  const acts=[];
  const guideEl=$q('#view .adm-guide');
  if(guideEl)acts.push({label:'Panduan Admin',pri:pend===0,fn:()=>{guideEl.open=true;pulseEl(guideEl)}});
  if(slides.length>1)acts.push({label:`Info lain (${idx+1}/${slides.length})`,fn:()=>{admSlide=(idx+1)%slides.length;admPop=true;adminBuddy()}});
  const el=buildBuddyDOM({
    id:'mkAdmBuddy',who:admWho,tone:cur.tone,tag:cur.tag,mood:cur.mood,
    title:cur.title,sub:cur.sub,acts,count:slides.length,activeIdx:idx,pop:admPop,
    onAva:()=>{admSlide=(idx+1)%slides.length;admPop=true;adminBuddy()},
    onDot:i=>{admSlide=i;admPop=true;adminBuddy()},
    onHide:()=>{setVal('rencala.mk.admHide','1');adminBuddy()}
  });
  admPop=false;
  el.dataset.mkSig=sig;
  head.insertAdjacentElement('afterend',el);
}

const MODAL_TIPS=[
  ['#ovTask','cala','cala-panduan','Cala',[
    ['Judul','Tulis pekerjaan yang spesifik, misalnya “Buat CR Form”.'],
    ['Tanggal','Durasi dihitung dari hari kerja di kalender proyek.'],
    ['Prioritas','Pilih Tinggi untuk pekerjaan yang harus didahulukan.'],
    ['Milestone','Centang untuk capaian penting pada satu tanggal.'],
    ['Opsi lanjutan','Atur fase dan aktivitas yang harus selesai dulu.'],
    ['Status & progres','Status Done mengisi progres menjadi 100%.'],
    ['PIC & catatan','Isi penanggung jawab dan konteks tambahan.']
  ],'h3'],
  ['#ovRisk','renca','renca-catat','Renca',[
    ['Jenis','Risiko belum terjadi. Isu sudah terjadi.'],
    ['Dampak','Nilai pengaruhnya ke jadwal atau hasil proyek.'],
    ['Uraian','Tulis singkat, misalnya “Server UAT belum siap”.'],
    ['Tindak lanjut','Tulis langkah yang akan dilakukan.'],
    ['PIC & target','Tentukan penanggung jawab dan tanggal target.'],
    ['Aktivitas terkait','Hubungkan ke aktivitas yang terdampak.']
  ],'h3'],
  ['#ovProj','renca','renca-semangat','Renca',[
    ['ID proyek','Beri Project ID dan CR ID yang unik.'],
    ['PIC','Isi nama penanggung jawab proyek.'],
    ['Template','Pilih template untuk susunan aktivitas siap pakai.']
  ],'h3'],
  ['#ovProjInfo','renca','renca-sapa','Renca',[
    ['Identitas','Isi nama, Project ID, dan CR ID proyek.'],
    ['PIC & prioritas','Tentukan penanggung jawab dan tingkat prioritas.'],
    ['Deskripsi','Ringkas ruang lingkup proyek.']
  ],'h3'],
  ['#ovShift','renca','renca-catat','Renca',[
    ['Jumlah hari','Dihitung hari kerja. Angka negatif memajukan jadwal.'],
    ['Cakupan','Pilih semua aktivitas atau dari urutan tertentu.'],
    ['Predecessor','Aktivitas yang terhubung bisa ikut bergeser.']
  ],'h3'],
  ['#ovVer','cala','cala-tablet','Cala',[
    ['Baseline','Simpan baseline sebelum mengubah jadwal.'],
    ['Pembanding','Lihat jadwal yang bergeser dari rencana.']
  ],'h3'],
  ['#ovExport','cala','cala-unduh','Cala',[
    ['Format','Pilih format laporan yang sesuai kebutuhan.'],
    ['Opsi tampilan','Cek pilihan tampilan sebelum dibagikan.']
  ],'h3'],
  ['#ovPrint','renca','renca-catat','Renca',[
    ['Pratinjau','Cek orientasi halaman sebelum dicetak.'],
    ['Kolom tabel','Pastikan semua kolom terlihat rapi.']
  ],'h3'],
  ['#ovDigest','cala','cala-diskusi','Cala',[
    ['Ringkasan','Ringkasan mingguan proyek siap dibagikan.'],
    ['Bagikan','Tempel ke WhatsApp, Email, atau Teams.']
  ],'.gs-bar'],
  ['#ovEdReq','cala','cala-tablet','Cala',[
    ['Nama','Isi nama yang dikenali Admin.'],
    ['Alasan','Alasan singkat membantu Admin menyetujui.']
  ],'h3'],
  ['#ovViewReq','cala','cala-panduan','Cala',[
    ['Nama','Cantumkan nama yang dikenali tim.'],
    ['Akses lihat','Permintaanmu perlu disetujui lebih dulu.']
  ],'h3'],
  ['#ovAdminLogin','renca','renca-kunci','Renca',[
    ['Area Admin','Khusus untuk Admin Rencala.'],
    ['Pengaturan','Atur visibilitas, kode akses, dan keamanan.']
  ],'h3'],
  ['#ovName','renca','renca-sapa','Renca',[
    ['Nama panggilan','Pakai nama yang jelas dan dikenali tim.'],
    ['Riwayat','Nama ini tercatat di riwayat perubahan.']
  ],'h3']
];
/* pose yang hanya dimiliki satu tokoh, diganti pose lain untuk tokoh satunya */
const POSE_GANTI={renca:{panduan:'sapa',tablet:'catat',unduh:'semangat'},cala:{kunci:'catat'}};
const poseUntuk=(who,pose)=>{const p=pose.slice(pose.indexOf('-')+1);return who+'-'+(POSE_GANTI[who][p]||p)};
/* maskot berganti acak tiap pindah slide; semua pose ini tersedia untuk Renca dan Cala */
const POSE_ACAK=['catat','diskusi','sapa','semangat','cari','kopi','tunjuk'];
function gantiMaskot(strip){
  const lama=strip.querySelector('.mk-face'),asal=lama.querySelector('img').getAttribute('src');
  let who,nama;
  do{who=randWho();nama=who+'-'+POSE_ACAK[Math.floor(Math.random()*POSE_ACAK.length)]}while(asal==='/'+nama+'.webp');
  lama.outerHTML=face(nama,48);
  strip.classList.toggle('is-cala',who==='cala');
  strip.querySelector('.mk-mhtx>b').textContent=who==='cala'?'Cala':'Renca';
  gerak(strip.querySelector('.mk-face'));
}
/* tips per isian: mulai acak, ganti sendiri tiap 5 detik, titik atau usapan untuk pindah */
function geserTips(strip,isi,tips){
  let i=Math.floor(Math.random()*tips.length),x0=null,timer=0,tahan=false;
  strip.classList.add('has-tips');
  /* semua tips ditumpuk di satu sel supaya tinggi kotak tidak berubah saat berganti */
  const item=tips.map(([judul,teks])=>{
    const d=document.createElement('span'),h=document.createElement('strong');
    d.className='mk-tip';h.textContent=judul;d.append(h,teks);isi.appendChild(d);return d;
  });
  const nav=document.createElement('div');nav.className='mk-tipdots';
  const titik=tips.map((t,n)=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Tips '+t[0]);
    b.onclick=()=>{tampil(n);jalan()};nav.appendChild(b);return b;
  });
  let awal=true;
  const tampil=n=>{
    i=(n+tips.length)%tips.length;
    if(!awal)gantiMaskot(strip);
    awal=false;
    item.forEach((d,k)=>d.classList.toggle('on',k===i));
    titik.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-current',k===i?'true':'false')});
  };
  const jalan=()=>{
    clearInterval(timer);
    timer=setInterval(()=>{if(!strip.isConnected)return clearInterval(timer);if(!tahan)tampil(i+1)},5000);
  };
  /* berhenti sebentar selama kotak disorot, supaya sempat dibaca */
  strip.addEventListener('mouseenter',()=>{tahan=true});
  strip.addEventListener('mouseleave',()=>{tahan=false});
  strip.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  strip.addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(d)>40){tampil(i+(d<0?1:-1));jalan()}});
  isi.parentNode.appendChild(nav);tampil(i);jalan();
}
function modalDecor(){
  for(const [sel,,pose,,msg,anchorSel] of MODAL_TIPS){
    const ov=$q(sel);if(!ov)continue;
    const modal=ov.querySelector('.modal');if(!modal)continue;
    /* dialog ditutup: buang kotaknya supaya pendamping diacak lagi saat dibuka berikutnya */
    if(!ov.classList.contains('on')){
      if(modal.dataset.mkHead){const lama=modal.querySelector('.mk-mhead');if(lama)lama.remove();delete modal.dataset.mkHead}
      continue;
    }
    if(modal.dataset.mkHead)continue;
    const anchor=modal.querySelector(anchorSel);if(!anchor)continue;
    modal.dataset.mkHead='1';
    const who=randWho(),tips=Array.isArray(msg)?msg:null;
    const strip=document.createElement('div');
    strip.className='mk-mhead'+(who==='cala'?' is-cala':'');
    strip.innerHTML=`${face(poseUntuk(who,pose),48)}<div class="mk-mhtx"><b>${who==='cala'?'Cala':'Renca'}</b><span></span></div>`;
    const isi=strip.querySelector('.mk-mhtx span');
    if(tips)geserTips(strip,isi,tips);else isi.textContent=msg;
    anchor.insertAdjacentElement('afterend',strip);
    gerak(strip.querySelector('.mk-face'));
  }
}

function searchEmpty(){
  const box=$q('#gsRes .gs-empty');
  if(!box||box.dataset.mkGs)return;
  box.dataset.mkGs='1';
  const html=(box.innerHTML||'').trim()||'Tidak ada hasil yang cocok.';
  const who=Math.random()<.5?'cala':'renca';
  const nm=who==='cala'?'Cala':'Renca';
  box.className='mk-gs-empty';
  box.innerHTML=`${face(who+'-cari',68)}<div><b>${nm}</b><span>${html}</span></div>`;
  gerak(box.querySelector('.mk-face'));
}

let tlStartPid='',tlStartWho=randWho(),tlStartSlide=0,tlStartPop=false;
function timelineStarterBuddy(){
  const ex=$q('#mkTlStartBuddy')||$q('#mkTlStartPill');
  if(typeof S==='undefined'||S.view!=='timeline'||typeof proj!=='function'||typeof tasks!=='function'){if(ex)ex.remove();return}
  const p=proj();
  const isRo=document.body.classList.contains('ro')||(typeof ROLE!=='undefined'&&ROLE.canEdit&&p&&!ROLE.canEdit(p.id));
  const isLk=typeof LOCKED==='function'&&LOCKED();
  const isPar=p&&typeof isParent==='function'&&isParent(p);
  const cnt=p?tasks().length:0;
  if(!p||isPar||isLk||isRo||cnt>0){if(ex){ex.remove();if(typeof fitTlHeight==='function')requestAnimationFrame(fitTlHeight)}return}
  const tb=$q('#view .tl-tb');if(!tb)return;
  if(tlStartPid!==p.id){tlStartPid=p.id;tlStartSlide=0;tlStartWho=randWho()}
  const hidden=getVal('rencala.mk.tlStartHide')==='1';
  const nm=tlStartWho==='cala'?'Cala':'Renca';
  const slides=[
    {tone:'info',tag:'Mulai Timeline',mood:'guide',
      title:'Timeline masih kosong',
      sub:'Buat fase dulu, lalu isi aktivitasnya.'},
    {tone:'indigo',tag:'Tips',mood:'note',
      title:'Tambah lebih cepat',
      sub:'Pilih tipe di samping nama. ID dipakai di kolom Pred.'}
  ];
  const idx=((tlStartSlide%slides.length)+slides.length)%slides.length;
  const cur=slides[idx];
  const sig=['tlStart',p.id,tlStartWho,idx,hidden?1:0].join('|');
  if(ex&&ex.dataset.mkSig===sig)return;
  if(ex)ex.remove();
  if(hidden){
    const pill=buildPillDOM('mkTlStartPill',tlStartWho,`Bantuan awal ${nm}`,()=>{setVal('rencala.mk.tlStartHide','0');tlStartPop=true;timelineStarterBuddy()});
    pill.dataset.mkSig=sig;
    tb.insertAdjacentElement('afterend',pill);
    if(typeof fitTlHeight==='function')requestAnimationFrame(fitTlHeight);
    return;
  }
  const focusQa=typeVal=>{
    const sel=$q('#qaType'),nmEl=$q('#qaName');
    if(sel&&typeVal){sel.value=typeVal;sel.dispatchEvent(new Event('change',{bubbles:true}))}
    if(nmEl){nmEl.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>nmEl.focus(),120)}
  };
  const acts=[
    {label:'+ Fase',pri:true,fn:()=>focusQa('phase')},
    {label:'+ Aktivitas',fn:()=>focusQa('task')}
  ];
  if(slides.length>1)acts.push({label:`Tips ${idx+1}/${slides.length}`,fn:()=>{tlStartSlide=(idx+1)%slides.length;tlStartPop=true;timelineStarterBuddy()}});
  const el=buildBuddyDOM({
    id:'mkTlStartBuddy',who:tlStartWho,tone:cur.tone,tag:cur.tag,mood:cur.mood,
    title:cur.title,sub:cur.sub,acts,count:slides.length,activeIdx:idx,pop:tlStartPop,
    onAva:()=>{tlStartSlide=(idx+1)%slides.length;tlStartPop=true;timelineStarterBuddy()},
    onDot:i=>{tlStartSlide=i;tlStartPop=true;timelineStarterBuddy()},
    onHide:()=>{setVal('rencala.mk.tlStartHide','1');timelineStarterBuddy()}
  });
  tlStartPop=false;
  el.dataset.mkSig=sig;
  tb.insertAdjacentElement('afterend',el);
  if(typeof fitTlHeight==='function')requestAnimationFrame(fitTlHeight);
}

function tick(){
  const onWorkCanvas=typeof S!=='undefined'&&(S.view==='timeline'||S.view==='board');
  empties();greet();overviewBuddy();riskBuddy();paramsBuddy();adminBuddy();timelineStarterBuddy();modalDecor();searchEmpty();trouble();celebrate();
  const isRo=document.body.classList.contains('ro')||(typeof S!=='undefined'&&typeof ROLE!=='undefined'&&ROLE.canEdit&&S.cur&&!ROLE.canEdit(S.cur));
  if(popKind==='tour'&&(isRo||onWorkCanvas))mkClose();
  const w=$q('#rcWelcome'),busy=$q('#rencalaHelpBackdrop.is-open')||(w&&getComputedStyle(w).display!=='none'&&getComputedStyle(w).visibility!=='hidden');
  if(!pop&&!busy&&!isRo&&!onWorkCanvas&&!get('rencala.mk.tour')&&S.view==='dash'&&typeof tasks==='function'&&tasks().length)tour(0);
}
const viewEl=document.getElementById('view');if(viewEl)new MutationObserver(()=>{empties();greet();overviewBuddy();riskBuddy();paramsBuddy();adminBuddy();timelineStarterBuddy()}).observe(viewEl,{childList:true,subtree:true});
const gsEl=document.getElementById('gsRes');if(gsEl)new MutationObserver(searchEmpty).observe(gsEl,{childList:true,subtree:true});
new MutationObserver(modalDecor).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class']});
setInterval(tick,1200);
})();
