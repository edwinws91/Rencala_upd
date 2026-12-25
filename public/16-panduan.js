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
  const POSE={'cala-tunjuk':'/cala-tunjuk.webp','cala-tunjuk-shut':'/cala-tunjuk-shut.webp','cala-tunjuk-blink':'/cala-tunjuk-blink.webp','renca-rayakan':'/renca-rayakan.webp','renca-rayakan-shut':'/renca-rayakan-shut.webp','renca-rayakan-blink':'/renca-rayakan-blink.webp','renca-catat':'/renca-catat.webp','renca-catat-shut':'/renca-catat-shut.webp','renca-catat-blink':'/renca-catat-blink.webp','cala-cari':'/cala-cari.webp','cala-cari-shut':'/cala-cari-shut.webp','cala-cari-blink':'/cala-cari-blink.webp','cala-serius':'/cala-serius.webp','cala-serius-shut':'/cala-serius.webp','cala-serius-blink':'/cala-serius-blink.webp','renca-sapa':'/renca-sapa.webp','renca-sapa-shut':'/renca-sapa-shut.webp','renca-sapa-blink':'/renca-sapa-blink.webp','renca-diskusi':'/renca-diskusi.webp','renca-diskusi-shut':'/renca-diskusi-shut.webp','renca-diskusi-blink':'/renca-diskusi-blink.webp','renca-semangat':'/renca-semangat.webp','renca-semangat-shut':'/renca-semangat-shut.webp','renca-semangat-blink':'/renca-semangat-blink.webp','renca-presentasi':'/renca.webp','renca-presentasi-shut':'/renca-shut.webp','renca-presentasi-blink':'/renca-blink.webp','renca-tunjuk':'/renca-tunjuk.webp','renca-tunjuk-shut':'/renca-tunjuk-shut.webp','renca-tunjuk-blink':'/renca-tunjuk-blink.webp','renca-kopi':'/renca-kopi.webp','renca-kopi-shut':'/renca-kopi-shut.webp','renca-kopi-blink':'/renca-kopi-blink.webp','renca-cari':'/renca-cari.webp','renca-cari-shut':'/renca-cari-shut.webp','renca-cari-blink':'/renca-cari-blink.webp','cala-sapa':'/cala-sapa.webp','cala-sapa-shut':'/cala-sapa-shut.webp','cala-sapa-blink':'/cala-sapa-blink.webp','cala-diskusi':'/cala-diskusi.webp','cala-diskusi-shut':'/cala-diskusi-shut.webp','cala-diskusi-blink':'/cala-diskusi-blink.webp','cala-semangat':'/cala-semangat.webp','cala-semangat-shut':'/cala-semangat-shut.webp','cala-semangat-blink':'/cala-semangat-blink.webp','cala-presentasi':'/cala.webp','cala-presentasi-shut':'/cala-shut.webp','cala-presentasi-blink':'/cala-blink.webp','cala-kopi':'/cala-kopi.webp','cala-kopi-shut':'/cala-kopi-shut.webp','cala-kopi-blink':'/cala-kopi-blink.webp','cala-catat':'/cala-catat.webp','cala-catat-shut':'/cala-catat-shut.webp','cala-catat-blink':'/cala-catat-blink.webp','cala-tablet':'/cala-tablet.webp','cala-tablet-shut':'/cala-tablet.webp','cala-tablet-blink':'/cala-tablet-blink.webp'};
  const css=document.createElement('style');
  css.textContent=`.rcg{display:flex;gap:12px;align-items:flex-end;margin:0 0 16px;padding:14px 10px 0;border-radius:16px;background:var(--surface,#fff);border:1px solid var(--line,#e4e7ec);color:var(--text,#0f172a)}
.rcg-face{flex:none;width:130px;height:180px;border:0;background:none;padding:0;cursor:pointer;opacity:.6;transform:scale(.9);transform-origin:bottom;transition:.3s}
.rcg-face span{display:block;position:relative;width:100%;height:100%}.rcg-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:bottom;transform-origin:bottom}
.rcg-face:hover{opacity:1}.rcg-face.on{opacity:1;transform:none}.rcg-face.on{opacity:1;transform:none}.rcg-face .shut,.rcg-face .blink{opacity:0}
.rcg-face .blink{animation:rcg-blink 3.5s infinite}.rcg-face[data-who=cala] .blink{animation-delay:1.3s}.rcg-face.talk .shut{animation:rcg-talk .32s infinite}
@keyframes rcg-blink{0%,93%,100%{opacity:0}94%,98%{opacity:1}}@keyframes rcg-talk{0%,49%{opacity:0}50%,100%{opacity:1}}
.rcg-face img[hidden]{display:none}.rcg-main{margin-bottom:12px;flex:1;min-width:0;align-self:center;padding:0 6px}
.rcg-main>b{font-size:12px;color:var(--accent,#1d4ed8)}
.rcg-say{margin:4px 0 10px;font-size:14px;line-height:1.5;min-height:84px}
.rcg-nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.rcg-nav button{border:1px solid var(--line,#e4e7ec);background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:8px;padding:6px 12px;cursor:pointer}
.rcg-nav button:disabled{opacity:.4;cursor:default}
.rcg{background:var(--tint,var(--accent-bg));border-color:var(--tline,var(--accent-border))}
.rcg-main{background:var(--surface);border-radius:12px;padding:12px 14px;border:1px solid var(--tline,var(--line))}
.rcg-main>b{color:var(--tc,var(--accent))}.rcg-nav button[data-d="1"]{background:var(--ink);border-color:var(--ink);color:#fff}
#rcHelpBody{--tc:var(--accent);--tint:var(--accent-bg);--tline:var(--accent-border)}
#rcHelpBody[data-tab=alur],#rcHelpBody[data-tab=versi]{--tc:var(--ok);--tint:var(--ok-bg);--tline:var(--ok-border)}
#rcHelpBody[data-tab=proyek],#rcHelpBody[data-tab=akses]{--tc:var(--indigo);--tint:var(--indigo-bg);--tline:var(--indigo-border)}
#rcHelpBody[data-tab=timeline]{--tc:var(--warn);--tint:var(--warn-bg);--tline:var(--warn-border)}
#rcHelpBody .rc-manual-heading{font-size:18px;border-bottom:2px solid var(--tline)}
#rcHelpBody .rc-mini-shot{border-color:var(--tline)!important;background:var(--surface)!important}
#rcHelpBody .rc-mini-top{background:var(--tint)!important;border-color:var(--tline)}
#rcHelpBody .rc-group-hd{display:flex;align-items:flex-end;gap:10px;color:var(--tc)}
.rcg-face:not(.on){display:none}.rcg[data-side=cala]{flex-direction:row-reverse}
.rcg-say{min-height:66px}
.rcg-tip.kanan{flex-direction:row-reverse}
.rcg-tip.putih{background:var(--surface)}
.rcg-tip.tengah{flex-direction:column-reverse;align-items:center;gap:4px;text-align:center}.rcg-tip.tengah>div{align-self:stretch;flex:none;padding:4px 0 0}.rcg-tip.tengah>img{width:120px;height:150px}
.rcg-end.ringkas{align-items:center;padding:12px 16px}.rcg-end.ringkas>div{padding:0;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.rcg-end.ringkas button{margin:0}.rcg-end.ringkas br{display:none}
.rcg-peek{width:48px;height:64px;object-fit:contain;object-position:bottom;flex:none}
.rcg-tip,.rcg-end{display:flex;align-items:flex-end;gap:14px;flex:none;background:var(--tint);border:1px solid var(--tline);border-radius:16px;padding:12px 16px 0;overflow:hidden}
.rcg-tip>img,.rcg-end>img{width:84px;height:112px;object-fit:contain;object-position:bottom;flex:none}
.rcg-tip>div,.rcg-end>div{align-self:center;padding-bottom:12px;font-size:13.5px;line-height:1.55;color:var(--text);flex:1;min-width:0}
.rcg-tip b,.rcg-end b{display:block;color:var(--tc);font-size:13px}
.rcg-end button{margin-top:8px}
@media(max-width:520px){.rcg{flex-wrap:wrap;justify-content:center}.rcg-main{order:-1;flex-basis:100%}.rcg-face{height:140px;width:104px}}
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
    const urutan={renca:['diskusi','presentasi','tunjuk','kopi','catat','cari'],cala:['diskusi','presentasi','catat','tunjuk','tablet','cari']};
    const pose=who=>key==='akses'&&who==='cala'?'serius':!i?'sapa':i===lines.length-1?'semangat':urutan[who][(Object.keys(G).indexOf(key)*2+i-1)%urutan[who].length];
    box.querySelectorAll('.rcg-face').forEach(f=>{f.classList.remove('talk');
      const n=f.dataset.who+'-'+pose(f.dataset.who);f.querySelector('.base').src=POSE[n];f.querySelector('.shut').src=POSE[n+'-shut'];
      const bl=f.querySelector('.blink');bl.hidden=!POSE[n+'-blink'];if(!bl.hidden)bl.src=POSE[n+'-blink'];f.classList.toggle('on',f.dataset.who===w)});
    $('b').textContent=WHO[w];box.dataset.side=w;
    const p=$('.rcg-say'),t=lines[i],sp=box.querySelector('.rcg-face.on');clearInterval(timer);
    if(still)p.textContent=t;else{let n=0;p.textContent='';sp.classList.add('talk');timer=setInterval(()=>{p.textContent=t.slice(0,n+=2);if(n>=t.length){clearInterval(timer);sp.classList.remove('talk')}},45)}
    $('[data-d="-1"]').disabled=!i;$('[data-d="1"]').textContent=i===lines.length-1?'Ulangi':'Lanjut';
    $('.rcg-count').textContent=(i+1)+' dari '+lines.length;
  }
  box.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const n=G[key][1].length;i=(i+(+b.dataset.d||1)+n)%n;draw();
  });
  const TIP={
    mulai:['cala-sapa','Cala','Isi nama Anda dulu, supaya jelas siapa yang mengubah data.',''],
    alur:['renca-catat','Renca','Nggak harus selesai sekali duduk. Ikuti tahapnya satu per satu.','kanan'],
    proyek:['cala-cari','Cala','CR baru mirip yang lama? Cari proyeknya, lalu pakai Duplikat proyek.','tengah'],
    timeline:['cala-tunjuk','Cala','Status dan persentase diisi terpisah. Cek dua-duanya.','kanan'],
    akses:['cala-serius','Cala','Proyek rahasia? Pasang Password supaya isinya terlindungi.','putih'],
    versi:['renca-kopi','Renca','Cadangkan JSON di Pengaturan secara berkala.','tengah putih']};
  const pic=(n,c='')=>`<img class="${c}" src="/${n}.webp" alt="">`;
  function decorate(){
    const keys=Object.keys(G);
    body.querySelectorAll('.rc-help-panel').forEach(p=>{
      const k=p.dataset.panel;if(p.dataset.rcg||!TIP[k])return;p.dataset.rcg=1;
      p.querySelectorAll('.rc-group-hd').forEach((h,n)=>h.insertAdjacentHTML('afterbegin',pic(['renca-catat','cala-tunjuk','cala-cari','renca-semangat','cala-catat','renca-tunjuk'][(n+keys.indexOf(k))%6],'rcg-peek')));
      const [f,who,x,gaya]=TIP[k],kids=p.children;
      kids[Math.min(2,kids.length-1)].insertAdjacentHTML('afterend',`<div class="rcg-tip ${gaya}">${pic(f)}<div><b>Tips dari ${who}</b>${x}</div></div>`);
      const next=keys[keys.indexOf(k)+1];
      p.insertAdjacentHTML('beforeend',`<div class="rcg-end${next?' ringkas':''}">${next?'':pic('renca-rayakan')}<div><b>${next?'Satu bab beres!':'Semua bab sudah dibaca!'}</b>${next?'':'Selamat merencanakan bersama Rencala.'}<br><button type="button" class="btn" data-next="${next||keys[0]}">${next?'Bab berikutnya':'Ke Mulai Cepat'}</button></div></div>`);
    });
  }
  body.addEventListener('click',e=>{const b=e.target.closest('[data-next]');if(!b)return;
    const t=tabs.querySelector(`.rc-help-tab[data-tab="${b.dataset.next}"]`);if(t){t.click();body.scrollTop=0}});
  function sync(){
    const t=tabs.querySelector('.rc-help-tab.is-active');
    if(!t||!G[t.dataset.tab]||!body.querySelector('.rc-help-panel'))return;
    if(key!==t.dataset.tab){key=t.dataset.tab;i=0}
    body.dataset.tab=key;decorate();
    if(body.firstElementChild!==box)body.prepend(box);
    draw();
  }
  new MutationObserver(sync).observe(tabs,{subtree:true,attributes:true,attributeFilter:['class','aria-selected']});
  sync();
})();
