/* Pemandu interaktif di halaman Bantuan */
(function(){
  const tabs=document.getElementById('rcHelpTabs'),body=document.getElementById('rcHelpBody');
  if(!tabs||!body)return;
  const WHO={renca:'Renca',cala:'Cala'};
  const G={
    mulai:['renca',['Haii, aku Renca! Aku yang bantuin soal rencana, jadwal, baseline, dan keamanan proyek. Pertama, klik “Isi nama Anda” dulu biar semua perubahan tercatat jelas.','Dan aku Cala! Tugasku bantuin alur kerja, pantau risiko, cari cepat, sampai siapin laporan. Habis isi nama, bikin proyek dengan Project ID & CR ID maks. 10 karakter (CR ID jangan kembar).','Saat Timeline proyek baru masih kosong, kami ikut bantu bikin fase atau aktivitas pertama — habis itu langsung minggir biar Timeline aktif & Kanban tetap bersih dan lega!','Kalau CR-nya banyak dalam satu program, kumpulin aja di Parent Project — progres dan Status Child Project langsung terpantau bareng!']],
    alur:['cala',['Sepuluh tahap? Tenang, nggak serem kok! Mulai dari bikin proyek, lalu atur kalender kerja.','Cal, jangan lupa info proyeknya (PIC & prioritas) serta cek Status Jadwal di Overview — sekarang bahasanya jelas: Sesuai jadwal, Perlu dicek, atau Ada keterlambatan.','Siap! Libur juga masukin ke kalender biar durasi nggak meleset. Di Overview, Sebaran status juga bisa diklik buat langsung menyaring Timeline!']],
    proyek:['renca',['Cal, proyekku udah numpuk nih. Cara cari yang telat gimana?','Gampang! Klik kartu ringkasan di Beranda. Di Proyek Induk, donat Status Child Project juga bisa diklik buat menyaring tabel Child (termasuk yang Terkunci).','Mantap! Yang penting aku kasih pin biar nangkring di paling atas. Pas pindah proyek, filter lama juga otomatis bersih jadi nggak bikin bingung!','Bonus: CR baru mirip yang lama? Duplikat aja. Aktivitasnya ikut, CR ID-nya dikosongkan.']],
    timeline:['cala',['Baris tambah cepat sudah dirapikan: pilihan Aktivitas / Milestone / Fase ada di sebelah nama, dan kolom % khusus buat progres awal. Kalau Timeline masih kosong, kami bantu langkah pertamanya lalu otomatis minggir.','Nomor ID juga sudah lebih rapi — pil solid untuk Fase, chip netral beraksen kiri untuk Aktivitas, dan warna fasenya aman biar nggak dikira status!','Isi Predecessor juga biar aktivitas turunannya ikut geser. Di Overview, bar Progres per fase selaras dengan selesai/total, plus kartu Terlambat & Jatuh tempo 7 hari punya badge hari dan +X lainnya.','Header modal detail aktivitas juga sudah rapi & menempel saat di-scroll. Kalau ada hambatan, tulis di tab Risiko & isu ya!']],
    pintasan:['cala',['Intip titik dekat judul: hijau aman, oranye lagi nyimpan, merah berarti perlu dicek.','Mau cepat? Tekan Ctrl+Shift+F untuk cari proyek, aktivitas, atau risiko. Kalau hasil kosong, aku atau Renca ikut nyapa!','Salah ubah? Ctrl+Z untuk membatalkan, Ctrl+Y untuk mengulangi. Kartu tips kami juga bisa disembunyikan jadi tombol kecil kapan saja.']]
  };
  const POSE={'cala-tunjuk':'/cala-tunjuk.webp','cala-tunjuk-shut':'/cala-tunjuk-shut.webp','cala-tunjuk-blink':'/cala-tunjuk-blink.webp','renca-rayakan':'/renca-rayakan.webp','renca-rayakan-shut':'/renca-rayakan-shut.webp','renca-rayakan-blink':'/renca-rayakan-blink.webp','renca-catat':'/renca-catat.webp','renca-catat-shut':'/renca-catat-shut.webp','renca-catat-blink':'/renca-catat-blink.webp','cala-cari':'/cala-cari.webp','cala-cari-shut':'/cala-cari-shut.webp','cala-cari-blink':'/cala-cari-blink.webp','cala-serius':'/cala-serius.webp','cala-serius-shut':'/cala-serius.webp','cala-serius-blink':'/cala-serius-blink.webp','renca-sapa':'/renca-sapa.webp','renca-sapa-shut':'/renca-sapa-shut.webp','renca-sapa-blink':'/renca-sapa-blink.webp','renca-diskusi':'/renca-diskusi.webp','renca-diskusi-shut':'/renca-diskusi-shut.webp','renca-diskusi-blink':'/renca-diskusi-blink.webp','renca-semangat':'/renca-semangat.webp','renca-semangat-shut':'/renca-semangat-shut.webp','renca-semangat-blink':'/renca-semangat-blink.webp','renca-presentasi':'/renca.webp','renca-presentasi-shut':'/renca-shut.webp','renca-presentasi-blink':'/renca-blink.webp','renca-tunjuk':'/renca-tunjuk.webp','renca-tunjuk-shut':'/renca-tunjuk-shut.webp','renca-tunjuk-blink':'/renca-tunjuk-blink.webp','renca-kopi':'/renca-kopi.webp','renca-kopi-shut':'/renca-kopi-shut.webp','renca-kopi-blink':'/renca-kopi-blink.webp','renca-cari':'/renca-cari.webp','renca-cari-shut':'/renca-cari-shut.webp','renca-cari-blink':'/renca-cari-blink.webp','renca-kunci':'/renca-kunci.webp','renca-kunci-shut':'/renca-kunci-shut.webp','renca-kunci-blink':'/renca-kunci-blink.webp','cala-sapa':'/cala-sapa.webp','cala-sapa-shut':'/cala-sapa-shut.webp','cala-sapa-blink':'/cala-sapa-blink.webp','cala-diskusi':'/cala-diskusi.webp','cala-diskusi-shut':'/cala-diskusi-shut.webp','cala-diskusi-blink':'/cala-diskusi-blink.webp','cala-semangat':'/cala-semangat.webp','cala-semangat-shut':'/cala-semangat-shut.webp','cala-semangat-blink':'/cala-semangat-blink.webp','cala-presentasi':'/cala.webp','cala-presentasi-shut':'/cala-shut.webp','cala-presentasi-blink':'/cala-blink.webp','cala-kopi':'/cala-kopi.webp','cala-kopi-shut':'/cala-kopi-shut.webp','cala-kopi-blink':'/cala-kopi-blink.webp','cala-catat':'/cala-catat.webp','cala-catat-shut':'/cala-catat-shut.webp','cala-catat-blink':'/cala-catat-blink.webp','cala-tablet':'/cala-tablet.webp','cala-tablet-shut':'/cala-tablet.webp','cala-tablet-blink':'/cala-tablet-blink.webp','cala-panduan':'/cala-panduan.webp','cala-panduan-shut':'/cala-panduan-shut.webp','cala-panduan-blink':'/cala-panduan-blink.webp','cala-unduh':'/cala-unduh.webp','cala-unduh-shut':'/cala-unduh-shut.webp','cala-unduh-blink':'/cala-unduh-blink.webp'};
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
#rcHelpBody[data-tab=alur],#rcHelpBody[data-tab=pintasan]{--tc:var(--ok);--tint:var(--ok-bg);--tline:var(--ok-border)}
#rcHelpBody[data-tab=proyek]{--tc:var(--indigo);--tint:var(--indigo-bg);--tline:var(--indigo-border)}
#rcHelpBody[data-tab=timeline]{--tc:var(--warn);--tint:var(--warn-bg);--tline:var(--warn-border)}
#rcHelpBody .rc-manual-heading{font-size:20px;border-bottom:2px solid var(--tline)}
#rcHelpBody .rc-mini-shot{border-color:var(--tline)!important;background:var(--surface)!important}
#rcHelpBody .rc-mini-top{background:var(--tint)!important;border-color:var(--tline)}
#rcHelpBody .rc-group-hd{display:flex;align-items:flex-end;gap:10px;color:var(--tc)}
.rcg-face:not(.on){display:none}.rcg[data-side=cala]{flex-direction:row-reverse}
.rcg-say{min-height:66px}
.rcg-tip.kanan{flex-direction:row-reverse}
.rcg-tip.putih{background:var(--surface)}
.rcg-tip.tengah{flex-direction:column-reverse;align-items:center;gap:4px;text-align:center}.rcg-tip.tengah>div{align-self:stretch;flex:none;padding:4px 0 0}.rcg-tip.tengah>img{width:120px;height:150px}
.rcg-end.ringkas{align-items:center;padding:12px 16px}.rcg-end.ringkas>div{padding:0;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.rcg-end.ringkas button{margin:0}.rcg-end.ringkas br{display:none}
.rcg-isi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;flex:none}
.rcg-isi button{display:flex;align-items:flex-end;gap:10px;min-height:64px;padding:6px 12px 0;border:1px solid var(--tline);border-radius:12px;background:var(--tint);font:600 13px/1.35 inherit;font-family:inherit;color:var(--text);text-align:left;cursor:pointer;overflow:hidden}
.rcg-isi img{width:40px;height:56px;object-fit:contain;object-position:bottom;flex:none}.rcg-isi span{align-self:center;padding-bottom:6px}
.rcg-isi button:hover{border-color:var(--tc)}
.rcg-peek{width:48px;height:64px;object-fit:contain;object-position:bottom;flex:none}
.rcg-tip,.rcg-end{display:flex;align-items:flex-end;gap:14px;flex:none;background:var(--tint);border:1px solid var(--tline);border-radius:16px;padding:12px 16px 0;overflow:hidden}
.rcg-tip>img,.rcg-end>img{width:84px;height:112px;object-fit:contain;object-position:bottom;flex:none}
.rcg-tip>div,.rcg-end>div{align-self:center;padding-bottom:12px;font-size:14px;line-height:1.55;color:var(--text);flex:1;min-width:0}
.rcg-tip b,.rcg-end b{display:block;color:var(--tc);font-size:14px}
.rcg-end button{margin-top:8px}
@media(max-width:520px){.rcg{flex-wrap:wrap;justify-content:center}.rcg-main{order:-1;flex-basis:100%}.rcg-face{height:140px;width:104px}}
@media(prefers-reduced-motion:reduce){.rcg-face,.rcg-face img{animation:none!important;transition:none}}
.adm-guide>summary{gap:10px}.adm-sum-av{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#eef2ff 0%,#e0f2fe 100%);border:1px solid #c7d2fe;display:inline-flex;align-items:flex-end;justify-content:center;overflow:hidden;flex:none}.adm-sum-av img{width:32px;height:36px;object-fit:contain;object-position:bottom}
.adm-sum-tx{display:flex;flex-direction:column;line-height:1.25;min-width:0}.adm-sum-tx small{margin-top:2px;font-weight:500;color:var(--muted);font-size:12px}
.adm-rcg{margin:2px 20px 14px;background:linear-gradient(125deg,#f4f7ff 0%,#eef2ff 52%,#f0f9ff 100%);border-color:#c7d2fe;--tc:#3730a3;--tline:#c7d2fe}.adm-rcg .rcg-face{width:118px;height:158px}.adm-rcg .rcg-say{min-height:58px}
.adm-gc{position:relative;border-color:var(--ac-b,var(--line));background:linear-gradient(180deg,var(--ac-bg,var(--surface-2)) 0%,var(--surface,#fff) 54%)}
.adm-gc-hd{display:flex;align-items:flex-end;gap:10px;margin:0 0 8px;padding-bottom:6px;border-bottom:1px solid var(--ac-b,var(--line))}
.adm-gc-hd img{width:44px;height:52px;object-fit:contain;object-position:bottom;flex:none;margin:-4px 0 -6px}
.adm-gc-hd h4{margin:0!important;font-size:14px;color:var(--ac-t,var(--text));line-height:1.3}
.adm-gc[data-mk="0"]{--ac-t:#1d4ed8;--ac-bg:#eff6ff;--ac-b:#bfdbfe}
.adm-gc[data-mk="1"]{--ac-t:#4338ca;--ac-bg:#eef2ff;--ac-b:#c7d2fe}
.adm-gc[data-mk="2"]{--ac-t:#6d28d9;--ac-bg:#f5f3ff;--ac-b:#ddd6fe}
.adm-gc[data-mk="3"]{--ac-t:#047857;--ac-bg:#ecfdf5;--ac-b:#a7f3d0}
.adm-gc[data-mk="4"]{--ac-t:#0369a1;--ac-bg:#f0f9ff;--ac-b:#bae6fd}
.adm-gc[data-mk="5"]{--ac-t:#b45309;--ac-bg:#fffbeb;--ac-b:#fde68a}
.adm-gc[data-mk="6"]{--ac-t:#334155;--ac-bg:#f8fafc;--ac-b:#cbd5e1}
.adm-gc-tip{display:flex;align-items:flex-end;gap:12px;border:1px solid #a7f3d0;border-radius:12px;padding:12px 14px 0;background:linear-gradient(135deg,#ecfdf5 0%,#eff6ff 100%);overflow:hidden}
.adm-gc-tip img{width:76px;height:96px;object-fit:contain;object-position:bottom;flex:none}
.adm-gc-tip>div{align-self:center;padding-bottom:12px;min-width:0;flex:1;font-size:12px;line-height:1.55;color:var(--text-2)}
.adm-gc-tip b{display:block;font-size:14px;color:#047857;margin-bottom:3px}
@media(max-width:700px){.adm-rcg{margin:2px 14px 12px}.adm-rcg .rcg-face{width:96px;height:132px}}
.rcg-duo{margin:14px 0;padding:16px 18px;border-radius:16px;border:1px solid #C7D2FE;background:linear-gradient(135deg,#F8FAFF 0%,#EEF2FF 55%,#F0F9FF 100%)}
.rcg-duo-hd{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.rcg-duo-hd h3{margin:0!important;font-size:16px;color:#0F2744;font-weight:800}
.rcg-duo-lead{margin:0 0 12px;font-size:14px;line-height:1.5;color:#475569}
.rcg-duo-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.rcg-char{display:flex;align-items:flex-end;gap:12px;padding:12px 14px 0;border-radius:14px;background:#FFFFFF;border:1px solid #DCE5F2;overflow:hidden}
.rcg-char.is-cala{border-color:#C7D2FE;background:linear-gradient(180deg,#FFFFFF 0%,#F5F7FF 100%)}
.rcg-char.is-renca{border-color:#BFDBFE;background:linear-gradient(180deg,#FFFFFF 0%,#F3F8FF 100%)}
.rcg-char>img{width:78px;height:104px;object-fit:contain;object-position:bottom;flex:none}
.rcg-char>div{align-self:center;padding-bottom:12px;min-width:0;flex:1}
.rcg-char b{display:block;font-size:14px;color:#1D4ED8;line-height:1.2}
.rcg-char.is-cala b{color:#4338CA}
.rcg-char small{display:block;font-size:12px;font-weight:700;color:#64748B;margin:2px 0 5px}
.rcg-char p{margin:0;font-size:12px;line-height:1.48;color:#334155}
.rcg-duo-note{margin-top:12px;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.85);border:1px solid #DCE5F2;font-size:12px;line-height:1.5;color:#334155}
@media(max-width:640px){.rcg-duo-grid{grid-template-columns:1fr}.rcg-char>img{width:68px;height:90px}}`;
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
    const pose=who=>!i?'sapa':i===lines.length-1?'semangat':urutan[who][(Object.keys(G).indexOf(key)*2+i-1)%urutan[who].length];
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
    pintasan:['renca-kopi','Renca','Pakai Ctrl+Shift+F buat cari cepat, dan tekan ? kapan saja buat buka Bantuan.','tengah putih']};
  const pic=(n,c='')=>`<img class="${c}" src="/${n}.webp" alt="">`;
  function decorate(){
    const keys=Object.keys(G);
    body.querySelectorAll('.rc-help-panel').forEach(p=>{
      const k=p.dataset.panel;if(p.dataset.rcg||!TIP[k])return;p.dataset.rcg=1;
      const judul=(sel,n,t)=>{const el=p.querySelectorAll(':scope > '+sel)[n];if(el)el.insertAdjacentHTML('beforebegin',`<div class="rc-group-hd">${t}</div>`)};
      if(k==='mulai'){judul('.rc-mini-shot',0,'Kenali tampilan');judul('.rc-step-grid',0,'Langkah pertama');judul('.rc-callout',0,'Biar makin cepat')}
      if(k==='pintasan'){judul('.rc-card',0,'Simpan &amp; sinkronisasi');judul('.rc-card',1,'Pintasan keyboard')}
      const grup=[...p.querySelectorAll('.rc-group-hd')],head=p.querySelector('.rc-manual-heading');
      if(head&&grup.length>1){
        const nav=document.createElement('nav');nav.className='rcg-isi';nav.setAttribute('aria-label','Isi bab ini');
        grup.forEach((g,n)=>{const b=document.createElement('button');b.type='button';
          b.innerHTML=pic(['cala-tunjuk','renca-catat','cala-cari','renca-semangat'][n%4])+'<span></span>';
          b.lastChild.textContent=g.textContent.replace(/\(.*?\)|Baru/g,'').replace(/^Tahap \d+ · /,'').trim();
          b.onclick=()=>g.scrollIntoView({behavior:'smooth',block:'start'});nav.appendChild(b)});
        head.after(nav);
      }
      grup.forEach((h,n)=>h.insertAdjacentHTML('afterbegin',pic(['renca-catat','cala-tunjuk','cala-cari','renca-semangat','cala-catat','renca-tunjuk'][(n+keys.indexOf(k))%6],'rcg-peek')));
      const [f,who,x,gaya]=TIP[k],kids=p.children;
      const tipHtml=`<div class="rcg-tip ${gaya}">${pic(f)}<div><b>Tips dari ${who}</b>${x}</div></div>`;
      if(grup[1])grup[1].insertAdjacentHTML('beforebegin',tipHtml);else kids[Math.min(2,kids.length-1)].insertAdjacentHTML('afterend',tipHtml);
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
  const ADM_LINES=[
    ['renca','sapa','Halo Admin! Di sini pusat kontrol semua proyek, izin akses, dan keamanan data tim.'],
    ['cala','serius','Atur visibilitas dengan teliti. Kode akses untuk lihat saja, sedangkan Password mengunci isi proyek di server.'],
    ['renca','kunci','Jangan lupa cek Persetujuan rutin—mulai dari editor baru, akses lihat, sampai pengajuan hapus proyek.'],
    ['cala','unduh','Sebelum ubah massal atau deploy, pastikan titik simpan hijau lalu unduh Cadangkan data JSON. Aman terus!']
  ];
  const ADM_CARDS=[
    ['renca-sapa','Masuk & sesi'],
    ['cala-serius','Visibilitas'],
    ['renca-kunci','Kode & password'],
    ['renca-tunjuk','Kelola & arsip'],
    ['cala-tablet','Persetujuan'],
    ['cala-unduh','Riwayat & cadangan'],
    ['cala-catat','Log aktivitas']
  ];
  let admTimer;
  function decorateAdminGuide(){
    const g=document.querySelector('.adm-guide');
    if(!g||g.dataset.admMk)return;
    g.dataset.admMk='1';
    const sum=g.querySelector(':scope > summary');
    if(sum){
      const label=(sum.textContent||'Panduan Admin').trim();
      sum.innerHTML=`<span class="adm-sum-av" aria-hidden="true">${pic('cala-panduan')}</span><span class="adm-sum-tx"><span>${label}</span><small>Ringkasan kontrol &amp; keamanan bareng Renca &amp; Cala</small></span>`;
    }
    const gd=g.querySelector('.adm-gd');
    if(!gd)return;
    gd.querySelectorAll('.adm-gc').forEach((card,idx)=>{
      card.dataset.mk=String(idx);
      const h4=card.querySelector('h4');
      const info=ADM_CARDS[idx];
      if(h4&&info&&!card.querySelector('.adm-gc-hd')){
        const hd=document.createElement('div');
        hd.className='adm-gc-hd';
        const img=document.createElement('img');
        img.src=POSE[info[0]]||`/${info[0]}.webp`;
        img.alt='';
        img.loading='eager';
        img.decoding='sync';
        hd.appendChild(img);
        h4.before(hd);
        hd.appendChild(h4);
      }
    });
    if(!gd.querySelector('.adm-gc-tip')){
      gd.insertAdjacentHTML('beforeend',`<div class="adm-gc-tip">${pic('renca-rayakan')}<div><b>Tips keamanan dari Renca &amp; Cala</b>Sebelum ubah massal, cabut akses, atau deploy versi baru, pastikan indikator simpan berwarna hijau dan unduh <em>Cadangkan data</em> JSON dari Pengaturan.</div></div>`);
    }
    const abox=document.createElement('div');
    abox.className='rcg adm-rcg';
    abox.innerHTML='<button type="button" class="rcg-face" data-who="renca" aria-label="Renca, penjelasan berikutnya"><span><img class="base" alt="" loading="eager" decoding="sync"><img class="shut" alt="" loading="eager" decoding="sync"><img class="blink" alt="" loading="eager" decoding="sync"></span></button><div class="rcg-main"><b></b><p class="rcg-say" aria-live="polite"></p><div class="rcg-nav"><button type="button" data-d="-1">Kembali</button><button type="button" data-d="1">Lanjut</button><span class="rcg-count"></span></div></div><button type="button" class="rcg-face" data-who="cala" aria-label="Cala, penjelasan berikutnya"><span><img class="base" alt="" loading="eager" decoding="sync"><img class="shut" alt="" loading="eager" decoding="sync"><img class="blink" alt="" loading="eager" decoding="sync"></span></button>';
    gd.before(abox);
    let ai=0;
    function drawAdm(animate){
      const [w,pName,t]=ADM_LINES[ai];
      abox.querySelectorAll('.rcg-face').forEach(f=>{
        f.classList.remove('talk');
        const active=f.dataset.who===w;
        const n=active?`${w}-${pName}`:`${f.dataset.who}-sapa`;
        f.querySelector('.base').src=POSE[n];
        f.querySelector('.shut').src=POSE[n+'-shut']||POSE[n];
        const bl=f.querySelector('.blink');
        bl.hidden=!POSE[n+'-blink'];
        if(!bl.hidden)bl.src=POSE[n+'-blink'];
        f.classList.toggle('on',active);
      });
      abox.querySelector('b').textContent=WHO[w];
      abox.dataset.side=w;
      const p=abox.querySelector('.rcg-say'),sp=abox.querySelector('.rcg-face.on');
      clearInterval(admTimer);
      if(still||!animate){p.textContent=t;}else{
        let n=0;p.textContent='';sp.classList.add('talk');
        admTimer=setInterval(()=>{p.textContent=t.slice(0,n+=2);if(n>=t.length){clearInterval(admTimer);sp.classList.remove('talk')}},40);
      }
      abox.querySelector('[data-d="-1"]').disabled=!ai;
      abox.querySelector('[data-d="1"]').textContent=ai===ADM_LINES.length-1?'Ulangi':'Lanjut';
      abox.querySelector('.rcg-count').textContent=(ai+1)+' dari '+ADM_LINES.length;
    }
    abox.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const n=ADM_LINES.length;
      ai=(ai+(+b.dataset.d||1)+n)%n;
      drawAdm(true);
    });
    g.addEventListener('toggle',()=>{
      if(g.open){drawAdm(true);}else{clearInterval(admTimer);abox.querySelectorAll('.rcg-face').forEach(f=>f.classList.remove('talk'));}
    });
    drawAdm(g.open);
  }
  const viewRoot=document.getElementById('view');
  if(viewRoot)new MutationObserver(decorateAdminGuide).observe(viewRoot,{childList:true});
  decorateAdminGuide();
})();
