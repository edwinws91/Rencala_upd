/* Tambah aktivitas dari template ke proyek yang sudah ada. Aktivitas lama tidak diubah. */
(function(){
  const sel=$('#tpaSel'),tgl=$('#tpaStart'),info=$('#tpaInfo'),err=$('#tpaErr'),ok=$('#tpaOk');
  if(!sel||!tgl||!info||!err||!ok)return;
  let pid=null;
  const boleh=()=>{const p=proj();return !!p&&!LOCKED()&&!isParent(p)&&(!window.ROLE||window.ROLE.canEdit(p.id))};
  /* Susun aktivitas lewat applyTpl (sama dengan saat membuat proyek), lalu keluarkan lagi dari S.tasks */
  function susun(p){
    const ps=$('#pStart');
    if(!ps||!sel.value)return {baru:[],n:p.n||0};
    const lama=ps.value,awal=S.tasks.length,salin={id:p.id,n:p.n||0};
    ps.value=tgl.value;
    let selesai=false;
    try{
      applyTpl(salin,sel.value);
      selesai=true;
      return {baru:S.tasks.splice(awal),n:salin.n};
    }finally{
      ps.value=lama;
      if(!selesai)S.tasks.splice(awal);
    }
  }
  function cek(){
    const p=S.projects.find(x=>x.id===pid);if(!p)return null;
    if(!sel.options.length||!sel.value){
      err.textContent='Belum ada template yang tersedia.';
      info.textContent='';ok.disabled=true;return null;
    }
    const v=tgl.value.trim(),salah=v&&pDMY(v)==null;
    if(salah){
      err.textContent='Tanggal mulai harus dd/mm/yyyy.';
      info.textContent='';ok.disabled=true;return null;
    }
    err.textContent='';
    let hasil=null;
    try{hasil=susun(p)}catch(e){
      err.textContent='Template gagal dimuat. Coba pilih template lain.';
      info.textContent='';ok.disabled=true;return null;
    }
    const jml=hasil?hasil.baru.length:0,ada=S.tasks.filter(t=>t.pid===pid).length;
    info.textContent=jml?`${jml} item akan ditambahkan.`+(ada?` ${ada} yang sudah ada tidak diubah. Template yang sama bisa membuat aktivitas dobel.`:''):'';
    ok.disabled=!jml;
    return jml?hasil:null;
  }
  window.openTplAdd=function(){
    if(!boleh())return toast('Kamu belum bisa mengubah proyek ini.');
    const srcTpl=$('#pTpl'),ov=$('#ovTplAdd');
    if(!srcTpl||!ov)return toast('Form template belum siap. Coba muat ulang halaman.');
    pid=S.cur;
    sel.innerHTML=srcTpl.innerHTML;
    [...sel.options].forEach(o=>{if(!o.value)o.remove()});
    if(sel.options.length)sel.selectedIndex=0;
    tgl.value=dmy(today);
    cek();
    ov.classList.add('on');
  };
  sel.onchange=cek;tgl.oninput=cek;
  ok.onclick=()=>{
    if(!boleh()||S.cur!==pid)return;
    const p=proj(),hasil=cek();if(!hasil)return;
    const urut=S.tasks.filter(t=>t.pid===pid).reduce((m,t)=>Math.max(m,t.ord||0),0);
    hasil.baru.forEach(t=>{t.ord=(t.ord||0)+urut});
    S.tasks.push(...hasil.baru);p.n=hasil.n;
    closeAll();render();
    toast(hasil.baru.length+' item dari template ditambahkan');
  };
  const btn=$('#tplAddBtn');if(btn)btn.onclick=window.openTplAdd;
})();
