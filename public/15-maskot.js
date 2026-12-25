/* Maskot Rencala: Renca & Cala. Muncul hanya saat pengguna bingung atau baru berhasil. */
(()=>{
const $q=s=>document.querySelector(s),img=(n,w)=>face(n,w);
const TUTUP=['renca-serius','cala-tablet'],MELEK=['cala-rayakan'];
const face=(f,w)=>{const serius=f==='renca-serius',diam=TUTUP.includes(f),src=(s,c)=>`<img class="${c}" src="/${f}${s}.webp" alt="">`;
  return `<span class="mk-face${serius||diam?'':' talk'}" style="width:${w}px">${src('','base')}${diam?'':src('-shut','shut')}${MELEK.includes(f)?'':src('-blink','blink')}</span>`};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=k=>{try{localStorage.setItem(k,'1')}catch(e){}};
const vis=e=>e&&e.getClientRects().length>0;
const nav=v=>[...document.querySelectorAll(`.tab[data-v="${v}"],[data-mbv="${v}"]`)].find(vis);
const css=document.createElement('style');css.textContent=`
.mk-say{background:var(--card,#fff);color:var(--ink,#16241d);border:1.5px solid #3f7d5c;border-radius:14px;padding:10px 14px;font-size:14px;line-height:1.45;text-align:left}
.mk-say b{display:block;font-size:12px;color:#3f7d5c}
.mk-row{display:flex;align-items:center;gap:10px;justify-content:center}.mk-face{position:relative;flex:none;aspect-ratio:3/4;display:block}
.mk-face img{position:absolute;inset:0;width:100%;height:100%}.mk-face .shut,.mk-face .blink{opacity:0}
.mk-face .blink{animation:mk-blink 3.5s infinite}.mk-face.talk .shut{animation:mk-talk .32s 8}
@keyframes mk-blink{0%,93%,100%{opacity:0}94%,98%{opacity:1}}@keyframes mk-talk{0%,49%{opacity:0}50%,100%{opacity:1}}
@media(prefers-reduced-motion:reduce){.mk-face img{animation:none!important}}
.mk-mini{margin:10px auto;max-width:360px}
.mk-pop{position:fixed;z-index:10050;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(360px,calc(100vw - 32px));background:var(--card,#fff);color:var(--ink,#16241d);border-radius:18px;padding:12px;box-shadow:0 12px 36px #0004}
.mk-pop>img{width:100%;height:auto;border-radius:12px}
.mk-btns{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}
.mk-target{outline:3px solid #e8a33d!important;outline-offset:3px;border-radius:8px}
.mk-card{display:flex!important;flex-direction:row!important;align-items:flex-end!important;justify-content:center;gap:24px;max-width:640px;width:auto;margin:24px auto!important;padding:20px 28px 0!important;background:linear-gradient(90deg,#DDEBFB,#F8F0E4)!important;border:0!important;border-radius:20px;text-align:left!important;overflow:hidden;min-height:0}
.mk-card .mk-col{flex:1;min-width:0;align-self:center;padding-bottom:20px;color:#172b4d;font-size:14px;line-height:1.55}
.mk-card .mk-col *{color:#172b4d;text-align:left;margin-left:0}.mk-card .mk-col>div{justify-content:flex-start!important}
.mk-card .mk-col .btn:not(.ghost){color:#fff;background:#1d4ed8;border-color:#1d4ed8}.mk-card .mk-col .btn{margin-top:4px}
.mk-card .mk-title{display:block;font-size:18px;line-height:1.35;margin-bottom:6px}
@media(max-width:560px){.mk-card{flex-direction:column!important;align-items:center!important;gap:12px;padding:18px 18px 0!important}.mk-card .mk-col{order:-1;padding-bottom:0;align-self:stretch}}
@media(max-width:700px){.mk-pop{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}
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
 cari:[['renca-cari','Sudah kucari, belum ketemu'],['cala-bingung','Hmm, yang cocok belum ada'],['renca-bingung','Lho, kok kosong?']],
 risiko:[['cala-catat','Aman, belum ada hambatan'],['renca-kopi','Santai dulu, daftarnya bersih'],['cala-semangat','Belum ada yang perlu dicemaskan'],['renca-diskusi','Kalau ada kendala, catat di sini']],
 proyek:[['cala-sapa','Yuk bikin proyek pertama!'],['renca-tunjuk','Mulai dari sini, yuk!'],['renca-sapa','Halo! Siap mulai?']],
 aktivitas:[['renca-tunjuk','Lembar baru!'],['cala-catat','Apa yang mau dikerjakan dulu?'],['cala-kopi','Rencanakan pelan-pelan saja']]};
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
    const [pose,judul]=ambil(k),col=document.createElement('div');col.className='mk-col';
    el.querySelectorAll(':scope > svg').forEach(s=>s.remove());
    while(el.firstChild)col.appendChild(el.firstChild);
    col.querySelectorAll(':scope > h3').forEach(h=>h.remove());
    col.insertAdjacentHTML('afterbegin',`<b class="mk-title">${judul}</b>`);
    const add=document.getElementById('rkAdd'),tl=nav('timeline');
    if(k==='risiko'&&vis(add))col.append(document.createElement('br'),tombol('Tambah risiko / isu',()=>add.click()));
    if(k==='aktivitas'&&vis(tl)&&!/\b(active|on|is-active)\b/.test(tl.className))col.append(document.createElement('br'),tombol('Buka Timeline',()=>tl.click()));
    el.classList.add('mk-card');el.insertAdjacentHTML('afterbegin',face(pose,170));el.appendChild(col);
  });
}

/* 2. Tur singkat: 3 langkah, sekali saja */
const steps=[
  [()=>[...document.querySelectorAll('button')].find(b=>vis(b)&&/^\s*\+.*aktivitas/i.test(b.textContent))||nav('timeline'),'renca-tunjuk','Renca','Mulai dari sini: buka Timeline, lalu tambahkan aktivitas.'],
  [()=>nav('timeline'),'cala-catat','Cala','Di Timeline kamu bisa lihat jadwal dan progresnya.'],
  [()=>nav('risk'),'renca-diskusi','Renca','Catat kendala di Risiko & isu supaya tidak terlewat.']];
function tour(i){
  const [find,pic,who,text]=steps[i],done=()=>{set('rencala.mk.tour');close()},last=i===steps.length-1;
  open('tour',row(pic,who,`${text}<br><small>${i+1} dari ${steps.length}</small>`,100),
    [['Lewati',done,true],[last?'Selesai':'Lanjut',()=>last?done():tour(i+1)]]);
  const t=find();if(t)t.classList.add('mk-target');
}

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
  open('err',row('renca-serius','Renca',kind==='off'
    ?'Koneksi ke server terputus. Sambungkan internet, lalu muat ulang dan cek perubahan terakhirmu sudah tersimpan.'
    :'Sebagian perubahan gagal disimpan ke server. Data masih ada di browser ini. Jangan hapus data browser; cek koneksi lalu coba lagi.',100),[['Mengerti',close]]);
}

function tick(){
  empties();trouble();celebrate();
  const w=$q('#rcWelcome'),busy=$q('#rencalaHelpBackdrop.is-open')||(w&&getComputedStyle(w).display!=='none'&&getComputedStyle(w).visibility!=='hidden');
  if(!pop&&!busy&&!get('rencala.mk.tour')&&nav('timeline'))tour(0);
}
new MutationObserver(empties).observe(document.getElementById('view'),{childList:true,subtree:true});setInterval(tick,1200);
})();
