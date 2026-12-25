/* Pemandu interaktif di halaman Bantuan */
(function(){
  const tabs=document.getElementById('rcHelpTabs'),body=document.getElementById('rcHelpBody');
  if(!tabs||!body)return;
  const WHO={renca:'Renca',cala:'Cala'};
  const G={
    mulai:['renca',['Haii, aku Renca! Santai, kita kenalan pelan-pelan. Pertama, klik “Isi nama Anda” dulu, biar ketahuan siapa yang ngedit, hehe.','Aku Cala! Habis itu bikin proyek. Project ID & CR ID maksimal 10 karakter. CR ID jangan kembar, ya!','Nah, jadwalnya tinggal disusun di Kanban atau Timeline. Pilih yang paling enak di mata kamu.','Kalau CR-nya banyak dalam satu program, kumpulin aja di Parent Project. Progresnya langsung kelihatan bareng!']],
    alur:['cala',['Sepuluh tahap? Tenang, nggak serem kok! Mulai dari bikin proyek, lalu atur kalender kerja.','Cal, jangan lupa info proyeknya! PIC sama prioritas. Adanya di Aksi → Detail & info proyek.','Siap! Libur juga masukin ke kalender, biar durasi di Timeline nggak meleset. Sisanya intip di bawah, yuk.']],
    proyek:['renca',['Cal, proyekku udah numpuk nih. Cara cari yang telat gimana?','Gampang! Klik kartu ringkasan di Beranda. Yang telat atau berisiko langsung tersaring.','Mantap. Terus yang penting aku kasih pin, biar nangkring di paling atas!','Bonus: CR baru mirip yang lama? Duplikat aja. Aktivitasnya ikut, CR ID-nya dikosongkan.']],
    timeline:['cala',['Jadwal mundur? Jangan panik dulu. Seret aja bar-nya di Timeline.','Isi Predecessor juga, biar aktivitas turunannya ikut geser. Nggak perlu ubah satu-satu!','Oh iya, status sama persentase itu diisi terpisah. Cek dua-duanya, ya.','Kalau ada hambatan, jangan dipendam. Tulis di tab Risiko & isu biar tim ikut tahu.']],
    akses:['renca',['Lho, proyeknya Terdaftar, nggak bisa dibuka… Cari lewat Ctrl+Shift+F, terus klik Minta akses!','Atau kalau dikasih Kode akses, masukin lewat panel kiri. Tapi cuma bisa lihat-lihat, ya.','Proyek rahasia? Pasangin Password. Tanpa itu, isinya nggak bakal dimuat.']],
    versi:['cala',['Intip titik dekat judul: hijau aman, oranye lagi nyimpan, merah berarti ada masalah.','Waduh, salah edit! Eh tenang, ada di Aksi → Riwayat & Versi. 30 autosave terakhir bisa dipulihkan.','Tapi tetap cadangkan JSON di Pengaturan, ya. Sedia payung sebelum hujan!']]
  };
  const POSE={'renca-sapa':'/renca-sapa.webp','renca-sapa-shut':'/renca-sapa-shut.webp','renca-sapa-blink':'/renca-sapa-blink.webp','renca-diskusi':'/renca-diskusi.webp','renca-diskusi-shut':'/renca-diskusi-shut.webp','renca-diskusi-blink':'/renca-diskusi-blink.webp','renca-semangat':'/renca-semangat.webp','renca-semangat-shut':'/renca-semangat-shut.webp','renca-semangat-blink':'/renca-semangat-blink.webp','renca-presentasi':'/renca.webp','renca-presentasi-shut':'/renca-shut.webp','renca-presentasi-blink':'/renca-blink.webp','renca-tunjuk':'/renca-tunjuk.webp','renca-tunjuk-shut':'/renca-tunjuk-shut.webp','renca-tunjuk-blink':'/renca-tunjuk-blink.webp','renca-kopi':'/renca-kopi.webp','renca-kopi-shut':'/renca-kopi-shut.webp','renca-kopi-blink':'/renca-kopi-blink.webp','renca-cari':'/renca-cari.webp','renca-cari-shut':'/renca-cari-shut.webp','renca-cari-blink':'/renca-cari-blink.webp','cala-sapa':'/cala-sapa.webp','cala-sapa-shut':'/cala-sapa-shut.webp','cala-sapa-blink':'/cala-sapa-blink.webp','cala-diskusi':'/cala-diskusi.webp','cala-diskusi-shut':'/cala-diskusi-shut.webp','cala-diskusi-blink':'/cala-diskusi-blink.webp','cala-semangat':'/cala-semangat.webp','cala-semangat-shut':'/cala-semangat-shut.webp','cala-semangat-blink':'/cala-semangat-blink.webp','cala-presentasi':'/cala.webp','cala-presentasi-shut':'/cala-shut.webp','cala-presentasi-blink':'/cala-blink.webp','cala-kopi':'/cala-kopi.webp','cala-kopi-shut':'/cala-kopi-shut.webp','cala-kopi-blink':'/cala-kopi-blink.webp','cala-catat':'/cala-catat.webp','cala-catat-shut':'/cala-catat-shut.webp','cala-catat-blink':'/cala-catat-blink.webp','cala-tablet':'/cala-tablet.webp','cala-tablet-shut':'/cala-tablet.webp','cala-tablet-blink':'/cala-tablet-blink.webp'};
  const css=document.createElement('style');
  css.textContent=`.rcg{display:flex;gap:12px;align-items:flex-end;margin:0 0 16px;padding:14px 10px 0;border-radius:16px;background:linear-gradient(90deg,#DDEBFB,#F8F0E4);color:#172B4D}
.rcg-face{flex:none;width:130px;height:180px;border:0;background:none;padding:0;cursor:pointer;opacity:.6;transform:scale(.9);transform-origin:bottom;transition:.3s}
.rcg-face span{display:block;position:relative;width:100%;height:100%}.rcg-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:bottom;transform-origin:bottom}
.rcg-face:hover{opacity:1}.rcg-face.on{opacity:1;transform:none}.rcg-face.on{opacity:1;transform:none}.rcg-face .shut,.rcg-face .blink{opacity:0}
.rcg-face .blink{animation:rcg-blink 3.5s infinite}.rcg-face[data-who=cala] .blink{animation-delay:1.3s}.rcg-face.talk .shut{animation:rcg-talk .32s infinite}
@keyframes rcg-blink{0%,93%,100%{opacity:0}94%,98%{opacity:1}}@keyframes rcg-talk{0%,49%{opacity:0}50%,100%{opacity:1}}
.rcg-face img[hidden]{display:none}.rcg-main{margin-bottom:12px;flex:1;min-width:0;align-self:center;background:#fff;border-radius:14px;padding:12px 14px}
.rcg-say{margin:4px 0 10px;font-size:14px;line-height:1.5;min-height:84px}
.rcg-nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.rcg-nav button{border:1px solid #B3C7EE;background:#fff;color:#172B4D;border-radius:8px;padding:6px 12px;cursor:pointer}
.rcg-nav button:disabled{opacity:.4;cursor:default}
@media(max-width:520px){.rcg{flex-wrap:wrap;justify-content:space-between}.rcg-main{order:-1;flex-basis:100%}.rcg-face{height:140px;width:104px}}
@media(prefers-reduced-motion:reduce){.rcg-face,.rcg-face img{animation:none!important;transition:none}}`;
  document.head.appendChild(css);
  const box=document.createElement('div');box.className='rcg';
  box.innerHTML='<button type="button" class="rcg-face" data-who="renca" aria-label="Renca, penjelasan berikutnya"><span><img class="base" alt=""><img class="shut" alt=""><img class="blink" alt=""></span></button><div class="rcg-main"><b></b><p class="rcg-say" aria-live="polite"></p><div class="rcg-nav"><button type="button" data-d="-1">Kembali</button><button type="button" data-d="1">Lanjut</button><span class="rcg-count"></span></div></div><button type="button" class="rcg-face" data-who="cala" aria-label="Cala, penjelasan berikutnya"><span><img class="base" alt=""><img class="shut" alt=""><img class="blink" alt=""></span></button>';
  const $=s=>box.querySelector(s);
  let key='mulai',i=0;
  let timer;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function draw(){
    const [first,lines]=G[key],w=i%2?(first==='renca'?'cala':'renca'):first;
    const urutan={renca:['diskusi','presentasi','tunjuk','kopi','cari'],cala:['diskusi','presentasi','catat','kopi','tablet']};
    const pose=who=>!i?'sapa':i===lines.length-1?'semangat':urutan[who][(Object.keys(G).indexOf(key)*2+i-1)%urutan[who].length];
    box.querySelectorAll('.rcg-face').forEach(f=>{f.classList.remove('talk');
      const n=f.dataset.who+'-'+pose(f.dataset.who);f.querySelector('.base').src=POSE[n];f.querySelector('.shut').src=POSE[n+'-shut'];
      const bl=f.querySelector('.blink');bl.hidden=!POSE[n+'-blink'];if(!bl.hidden)bl.src=POSE[n+'-blink'];f.classList.toggle('on',f.dataset.who===w)});
    $('b').textContent=WHO[w];
    const p=$('.rcg-say'),t=lines[i],sp=box.querySelector('.rcg-face.on');clearInterval(timer);
    if(still)p.textContent=t;else{let n=0;p.textContent='';sp.classList.add('talk');timer=setInterval(()=>{p.textContent=t.slice(0,n+=2);if(n>=t.length){clearInterval(timer);sp.classList.remove('talk')}},45)}
    $('[data-d="-1"]').disabled=!i;$('[data-d="1"]').textContent=i===lines.length-1?'Ulangi':'Lanjut';
    $('.rcg-count').textContent=(i+1)+' dari '+lines.length;
  }
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const n=G[key][1].length;i=(i+(+b.dataset.d||1)+n)%n;draw();
  });
  function sync(){
    const t=tabs.querySelector('.rc-help-tab.is-active');
    if(!t||!G[t.dataset.tab]||!body.querySelector('.rc-help-panel'))return;
    if(key!==t.dataset.tab){key=t.dataset.tab;i=0}
    if(body.firstElementChild!==box)body.prepend(box);
    draw();
  }
  new MutationObserver(sync).observe(tabs,{subtree:true,attributes:true,attributeFilter:['class','aria-selected']});
})();
