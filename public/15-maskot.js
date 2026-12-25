/* Maskot Rencala: Renca & Cala. Muncul hanya saat pengguna bingung atau baru berhasil. */
(()=>{
const $q=s=>document.querySelector(s),img=(n,w)=>face(n,w);
const TUTUP=['renca-serius','cala-serius','cala-tablet','renca-hapus'],MELEK=['cala-rayakan'];
const face=(f,w)=>{const serius=f.endsWith('-serius'),diam=TUTUP.includes(f),src=(s,c)=>`<img class="${c}" src="/${f}${s}.webp" alt="">`;
  return `<span class="mk-face${serius||diam?'':' talk'}" style="width:${w}px">${src('','base')}${diam?'':src('-shut','shut')}${MELEK.includes(f)?'':src('-blink','blink')}</span>`};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=k=>{try{localStorage.setItem(k,'1')}catch(e){}};
const vis=e=>e&&e.getClientRects().length>0;
const nav=v=>[...document.querySelectorAll(`.tab[data-v="${v}"],[data-mbv="${v}"]`)].find(vis);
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
.mk-card .mk-title{display:block;font-size:17px;font-weight:700;line-height:1.35;color:var(--text,#0f172a)}
.mk-card .mk-col p{margin:6px 0 0!important;font-size:13.5px;line-height:1.55;color:var(--muted,#64748b);text-align:left}
.mk-card .mk-acts{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:8px;margin-top:16px}
@media(max-width:700px){.mk-pop{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}
@media(max-width:560px){.mk-card{flex-direction:column!important;align-items:center!important;gap:12px!important;padding:18px 18px 0!important}.mk-card .mk-col{order:-1;padding-bottom:0;align-self:stretch}}
.mk-hi{position:relative;margin:82px 0 14px;padding:18px 48px 10px 20px;min-height:58px;display:flex;align-items:center;background:var(--surface,#fff);border:1px solid var(--line,#e4e7ec);border-radius:12px}
.mk-hi>.mk-face,.mk-hi>img{position:absolute;left:16px;top:-93px;width:80px;pointer-events:none}
.mk-hi-txt{flex:1;min-width:0;background:none;border:0;padding:0;font:inherit;font-size:14px;text-align:left;color:var(--text,#0f172a);cursor:pointer}
.mk-hi-txt b{display:block;font-size:12px;color:var(--accent,#1d4ed8)}.mk-hi-txt:hover span{text-decoration:underline}
.mk-hi-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:32px;height:32px;border:0;background:none;color:var(--muted,#64748b);font-size:20px;cursor:pointer;border-radius:8px}
.mk-hi .mk-face img{animation:none;opacity:0}.mk-hi .mk-face img.on{opacity:1}
@media print{.mk-hi{display:none}}
.mk-guide{display:flex;align-items:center;gap:10px;padding:6px 18px;cursor:pointer;background:none;border:0;width:100%;font:inherit;color:inherit}`;
document.head.appendChild(css);
const say=(who,text)=>`<div class="mk-say" role="status"><b>${who}</b>${text}</div>`;
const row=(pic,who,text,w=72,cls='')=>`<div class="mk-row ${cls}">${img(pic,w)}${say(who,text)}</div>`;

let pop,popKind;
function close(){document.querySelectorAll('.mk-target').forEach(e=>e.classList.remove('mk-target'));if(pop)pop.remove();pop=null;popKind=''}
function open(kind,html,buttons){close();popKind=kind;pop=document.createElement('div');pop.className='mk-pop';pop.innerHTML=html+'<div class="mk-btns"></div>';
  buttons.forEach(([label,fn,ghost])=>{const b=document.createElement('button');b.type='button';b.className='btn'+(ghost?' ghost':'');b.textContent=label;b.onclick=fn;pop.lastChild.appendChild(b)});
  document.body.appendChild(pop)}

/* 1. Keadaan kosong: satu kartu berisi karakter, judul, teks asli aplikasi, dan tombolnya */
const KOSONG={
 cari:['renca-cari','cala-cari','cala-bingung','renca-bingung'],
 risiko:['cala-catat','renca-catat','renca-kopi','cala-semangat','renca-diskusi'],
 proyek:['cala-sapa','renca-tunjuk','renca-sapa'],
 aktivitas:['renca-tunjuk','cala-catat','cala-kopi']};
let urut=new Date().getDate(),kunciLama='',pilihan;
function ambil(k){const id=k+'|'+((document.getElementById('ptitle')||{}).textContent||'');
  if(id!==kunciLama){kunciLama=id;pilihan=KOSONG[k][urut++%KOSONG[k].length]}return pilihan}
const tombol=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.onclick=fn;return b};
function empties(){
  document.querySelectorAll('#view .rc-empty,#view .bn-yours-empty,#view .empty,.side-empty').forEach(el=>{
    if(el.dataset.mk)return;const t=el.textContent;
    const k=/cocok|ditemukan/i.test(t)?'cari':/risiko/i.test(t)&&!/Belum ada proyek|proyek yang terlihat/i.test(t)?'risiko':/Belum ada proyek/i.test(t)?'proyek':/Belum ada aktivitas/i.test(t)?'aktivitas':'';
    if(!k)return;el.dataset.mk=1;
    if(el.classList.contains('side-empty')){el.insertAdjacentHTML('afterbegin',`<div class="mk-row mk-mini">${face('renca-bingung',52)}</div>`);return}
    const pose=ambil(k),col=document.createElement('div'),acts=document.createElement('div');
    col.className='mk-col';acts.className='mk-acts';
    const h=el.querySelector('h3'),p=el.querySelector('p');
    let judul=(h?h.textContent:el.textContent).trim(),isi=h&&p?p.textContent.trim():'';
    if(!h){const m=judul.match(/^(.+?)\.\s+(.+)$/);if(m){judul=m[1];isi=m[2]}else judul=judul.replace(/\.$/,'')}
    el.querySelectorAll('button').forEach(x=>acts.appendChild(x));
    const add=document.getElementById('rkAdd'),tl=nav('timeline');
    if(k==='risiko'&&vis(add))acts.append(tombol('Tambah risiko / isu',()=>add.click()));
    if(k==='aktivitas'&&vis(tl)&&!/\b(active|on|is-active)\b/.test(tl.className))acts.append(tombol('Buka Timeline',()=>tl.click()));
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
  const [buka,diam,merem]=el.querySelectorAll('img'),tampil=g=>[buka,diam,merem].forEach(i=>i.classList.toggle('on',i===g));
  tampil(diam);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const tunggu=ms=>new Promise(r=>setTimeout(r,ms));
  (async()=>{
    await tunggu(600);
    while(el.isConnected){
      const acak=Math.random();
      if(acak<.45){tampil(merem);await tunggu(160)}
      else if(acak<.8){for(let n=3+Math.floor(Math.random()*5);n&&el.isConnected;n--){tampil(n%2?buka:diam);await tunggu(170)}}
      else{tampil(merem);await tunggu(900)}
      tampil(diam);await tunggu(900+Math.random()*2200);
    }
  })();
}
function greet(){
  if($q('#view .bn .bn-hero-mk'))return;
  const kpis=$q('#view .bn .kpis'),hari=new Date().toDateString();
  if(!$q('#view .bn'))siapa='';
  if(!kpis||$q('#view .mk-hi')||get('rencala.mk.hi')===hari)return;
  const angka=k=>parseInt((kpis.querySelector(`[data-bnf="${k}"] strong`)||{}).textContent,10)||0;
  const late=angka('late'),soon=angka('soon');
  if(!siapa)siapa=Math.random()<.5?'Cala':'Renca';
  const who=siapa,f=who.toLowerCase()+'-intip';
  const [text,filter]=late?[`Ada ${late} proyek terlambat. Cek dulu, yuk.`,'late']
    :soon?[`${soon} aktivitas jatuh tempo dalam 7 hari.`,'soon']:['Semua sesuai jadwal. Mantap!','all'];
  const box=document.createElement('div');box.className='mk-hi';
  box.innerHTML=face(f,80).replace(' talk','')+`<button type="button" class="mk-hi-txt"><b>${who}</b><span></span></button><button type="button" class="mk-hi-x" aria-label="Sembunyikan untuk hari ini" title="Sembunyikan untuk hari ini">×</button>`;
  box.querySelector('.mk-hi-txt span').textContent=text;
  box.querySelector('.mk-hi-txt').onclick=()=>{const k=$q(`#view .kpi[data-bnf="${filter}"]`);if(k&&!k.classList.contains('on'))k.click();setTimeout(()=>$q('#bnres')?.scrollIntoView({behavior:'smooth',block:'start'}),50)};
  box.querySelector('.mk-hi-x').onclick=()=>{try{localStorage.setItem('rencala.mk.hi',hari)}catch(e){}box.remove()};
  kpis.before(box);
  gerak(box.querySelector('.mk-face'));
}

/* 2. Tur singkat: 3 langkah, sekali saja */
const steps=[
  [()=>[...document.querySelectorAll('button')].find(b=>vis(b)&&/^\s*\+.*aktivitas/i.test(b.textContent))||nav('timeline'),'renca-tunjuk','Renca','Mulai dari sini: buka Timeline, lalu tambahkan aktivitas.'],
  [()=>nav('timeline'),'cala-tunjuk','Cala','Di Timeline kamu bisa lihat jadwal dan progresnya.'],
  [()=>nav('risk'),'renca-catat','Renca','Catat kendala di Risiko & isu supaya tidak terlewat.']];
function tour(i){
  const [find,pic,who,text]=steps[i],done=()=>{set('rencala.mk.tour');close()},last=i===steps.length-1;
  open('tour',row(pic,who,`${text}<small>${i+1} dari ${steps.length}</small>`,100),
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
      open('yay',`<img src="/maskot-sukses.webp" alt="Renca dan Cala memberi jempol">${say('Renca & Cala','')}`,[['Tutup',close]]);
      pop.querySelector('.mk-say').append(`Selamat! Proyek “${p.name}” sudah 100%.`);
      const me=pop;setTimeout(()=>{if(pop===me)close()},7000)}
    prev[p.id]=s.prog});
}

/* 4. Offline atau gagal simpan: serius, tanpa bercanda */
let lastErr='';
function trouble(){
  const b=$q('#cloudBadge'),t=b&&b.classList.contains('err')?b.textContent:'';
  const kind=!navigator.onLine||/offline/i.test(t)?'off':/gagal/i.test(t)?'save':'';
  if(kind===lastErr)return;lastErr=kind;
  if(!kind){if(popKind==='err')close();return}
  open('err',row(kind==='off'?'renca-serius':'cala-serius',kind==='off'?'Renca':'Cala',kind==='off'
    ?'Koneksi ke server terputus. Sambungkan internet, lalu muat ulang dan cek perubahan terakhirmu sudah tersimpan.'
    :'Sebagian perubahan gagal disimpan ke server. Data masih ada di browser ini. Jangan hapus data browser; cek koneksi lalu coba lagi.',100),[['Mengerti',close]]);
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
      e.insertAdjacentHTML('afterend',`<div class="mk-panel mk-danger">${face('renca-kunci',84)}<div><b>Kodenya belum cocok</b><p></p></div></div>`);
      e.nextElementSibling.dataset.t=e.textContent;e.nextElementSibling.querySelector('p').textContent=e.textContent}
    e.classList.toggle('mk-hide',salah)}
}
let kartu,kartuT;
function unduhan(nama){
  kartu?.remove();clearTimeout(kartuT);
  kartu=document.createElement('div');kartu.className='mk-panel mk-dl';kartu.setAttribute('role','status');
  kartu.innerHTML=face('cala-unduh',76)+'<div><b>Unduhan dimulai</b><p></p></div>';
  kartu.querySelector('p').textContent=nama;document.body.appendChild(kartu);
  kartuT=setTimeout(()=>kartu.remove(),4500);
}
/* semua unduhan (PPT, cadangan, CSV, dll.) lewat <a download>.click() */
const klik=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){if(this.download)unduhan(this.download);return klik.apply(this,arguments)};
css.textContent+=`
.mk-panel{display:flex;align-items:flex-end;gap:14px;text-align:left;padding:10px 16px 0 12px;background:var(--surface,#fff);border:1px solid var(--line,#e4e7ec);border-radius:14px;overflow:hidden}
.mk-panel>div{align-self:center;min-width:0;padding:6px 0 14px}.mk-panel b,.mk-panel h3{display:block;margin:0 0 4px!important;padding:0!important;border:0!important;font-size:15px;color:var(--text,#0f172a)}
.mk-panel p{margin:0!important;padding:0!important;font-size:13px;line-height:1.5;color:var(--muted,#64748b);overflow-wrap:anywhere}
.mk-danger{background:color-mix(in srgb,#dc2626 7%,var(--surface,#fff));border-color:color-mix(in srgb,#dc2626 22%,transparent);margin-top:10px}
.rcdlg-box>.mk-danger{margin:14px 14px 12px}.mk-hide{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.mk-dl{position:fixed;z-index:10060;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(320px,calc(100vw - 32px));box-shadow:0 12px 32px rgba(15,23,42,.18)}
@media(max-width:700px){.mk-dl{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}`;
new MutationObserver(extras).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});

function tick(){
  empties();greet();trouble();celebrate();
  const isRo=document.body.classList.contains('ro')||(typeof S!=='undefined'&&typeof ROLE!=='undefined'&&ROLE.canEdit&&S.cur&&!ROLE.canEdit(S.cur));
  if(popKind==='tour'&&isRo)close();
  const w=$q('#rcWelcome'),busy=$q('#rencalaHelpBackdrop.is-open')||(w&&getComputedStyle(w).display!=='none'&&getComputedStyle(w).visibility!=='hidden');
  if(!pop&&!busy&&!isRo&&!get('rencala.mk.tour')&&nav('timeline'))tour(0);
}
const viewEl=document.getElementById('view');if(viewEl)new MutationObserver(()=>{empties();greet()}).observe(viewEl,{childList:true,subtree:true});setInterval(tick,1200);
})();
