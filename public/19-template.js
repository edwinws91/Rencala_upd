/* Tambah aktivitas dari template ke proyek yang sudah ada. Aktivitas lama tidak diubah. */
(function(){
  const sel=$('#tpaSel'),tgl=$('#tpaStart'),info=$('#tpaInfo'),err=$('#tpaErr'),ok=$('#tpaOk');
  let pid=null;
  const boleh=()=>{const p=proj();return !!p&&!LOCKED()&&!isParent(p)&&(!window.ROLE||window.ROLE.canEdit(p.id))};
  /* Susun aktivitas lewat applyTpl (sama dengan saat membuat proyek), lalu keluarkan lagi dari S.tasks */
  function susun(p){
    const ps=$('#pStart'),lama=ps.value,awal=S.tasks.length,salin={id:p.id,n:p.n||0};
    ps.value=tgl.value;
    try{applyTpl(salin,sel.value)}finally{ps.value=lama}
    return {baru:S.tasks.splice(awal),n:salin.n};
  }
  function cek(){
    const p=S.projects.find(x=>x.id===pid);if(!p)return null;
    const v=tgl.value.trim(),salah=v&&pDMY(v)==null;
    err.textContent=salah?'Tanggal mulai harus dd/mm/yyyy.':'';
    const hasil=salah?null:susun(p),jml=hasil?hasil.baru.length:0,ada=S.tasks.filter(t=>t.pid===pid).length;
    info.textContent=jml?`${jml} item akan ditambahkan.`+(ada?` ${ada} yang sudah ada tidak diubah. Template yang sama bisa membuat aktivitas dobel.`:''):'';
    ok.disabled=!jml;
    return jml?hasil:null;
  }
  window.openTplAdd=function(){
    if(!boleh())return toast('Kamu belum bisa mengubah proyek ini.');
    pid=S.cur;
    sel.innerHTML=$('#pTpl').innerHTML;
    [...sel.options].forEach(o=>{if(!o.value)o.remove()});
    sel.selectedIndex=0;
    tgl.value=dmy(today);
    cek();
    $('#ovTplAdd').classList.add('on');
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
