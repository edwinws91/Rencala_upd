/* ======================================================================
   [20] Mode Peta Proyek — Diorama 3D Clay SDLC 1–5 + Karakter Full-Body
   ====================================================================== */
(function(){
  'use strict';

  const MODE_KEY='rc_ov_mode';
  const PAUSE_KEY='rc_ov_peta_pause';

  // Definisi urutan ruang SDLC persis standar proyek
  const SDLC_META=[
    {num:1,name:'Perencanaan',en:'Planning',desc:'Menentukan ruang lingkup, tujuan, anggaran, jadwal, tim, dan risiko awal.',rx:/rencana|plan|scope|brd|inisiasi|analisis|analisa|req|kick|survey|discover|tujuan/i},
    {num:2,name:'Desain',en:'Design',desc:'Menyusun arsitektur sistem, basis data, keamanan, dan UI/UX.',rx:/desain|design|rancang|arsitek|architect|blueprint|\bui\b|\bux\b|wireframe|basis data|database|skema|\bfs\b|spesifikasi|prototip/i},
    {num:3,name:'Implementasi',en:'Implementation',desc:'Menulis kode dan membangun komponen sistem sesuai spesifikasi.',rx:/kembang|pengembang|pembangun|pengode|pembuat|develop|\bdev\b|build|cod|prog|implem|buat|konfig|integrasi|konstruksi|\bapi\b|backend|frontend/i},
    {num:4,name:'Pengujian',en:'Testing',desc:'Mengecek fungsi, bug, performa, dan keamanan sebelum dipakai pengguna.',rx:/uji|test|\bqa\b|uat|sit|bug|verif|valid|review|audit|performa|keamanan|sec/i},
    {num:5,name:'Deployment',en:'Penerapan',desc:'Merilis sistem ke lingkungan produksi dan mengintegrasikannya dengan layanan lain.',rx:/luncur|deploy|rilis|release|go.?live|prod|migras|serah|handover|operas|cut.?over|launch|\blive\b/i}
  ];

  // Koordinat % terverifikasi visual pada peta-hq.webp (diorama 3D clay SDLC, 1376x768)
  // Kursi memakai anchor pinggul (mode:'sit', translate(-50%,-62%)) + clipB utk kaki di balik meja
  // Karakter berdiri/jalan memakai anchor telapak kaki (mode:'stand', translate(-50%,-95%))
  const ROOM_SLOTS=[
    {
      slot:1,sdlc:SDLC_META[0],
      hit:{l:15.5,t:21.5,w:20.2,h:30.5},
      card:{x:25.5,y:15.4},
      seats:[
        {x:31.1,y:41.2,h:10.6,mode:'sit',clipB:36,flip:false,pose:'sp:m-type',cheer:'sp:m-cheer'},
        {x:23.2,y:46.8,h:10.6,mode:'stand',clipB:0,flip:false,pose:'pm-char-work-f.webp',cheer:'pm-char-cheer-f.webp'}
      ],
      qline:[{x:34.0,y:58.6},{x:37.0,y:56.6},{x:40.0,y:54.6}],
      accent:'#2563EB'
    },
    {
      slot:2,sdlc:SDLC_META[1],
      hit:{l:38.0,t:16.8,w:23.5,h:34.0},
      card:{x:50.0,y:11.6},
      seats:[
        {x:56.1,y:40.4,h:10.6,mode:'sit',clipB:38,flip:false,pose:'sp:f2-type',cheer:'sp:f2-cheer'},
        {x:48.8,y:44.4,h:10.6,mode:'stand',clipB:0,flip:false,pose:'pm-char-work-m.webp',cheer:'pm-char-cheer.webp'}
      ],
      qline:[{x:45.6,y:59.0},{x:48.6,y:57.0},{x:51.6,y:55.0}],
      accent:'#D97706'
    },
    {
      slot:3,sdlc:SDLC_META[2],
      hit:{l:63.5,t:19.2,w:23.2,h:34.0},
      card:{x:75.5,y:13.6},
      seats:[
        {x:67.7,y:43.8,h:10.4,mode:'sit',clipB:0,flip:false,type:true,pose:'sp:m-back',cheer:'sp:m-cheer'},
        {x:72.1,y:47.0,h:10.4,mode:'sit',clipB:0,flip:false,type:true,pose:'sp:f2-back',cheer:'sp:f2-cheer'},
        {x:74.6,y:42.4,h:10.4,mode:'sit',clipB:0,flip:false,type:true,pose:'sp:f-back',cheer:'sp:f-cheer'},
        {x:80.5,y:42.6,h:10.4,mode:'sit',clipB:0,flip:false,type:true,pose:'sp:m2-back',cheer:'sp:m2-cheer'}
      ],
      qline:[{x:60.0,y:62.0},{x:63.2,y:64.0},{x:66.4,y:66.0}],
      accent:'#16A34A'
    },
    {
      slot:4,sdlc:SDLC_META[3],
      hit:{l:5.8,t:48.8,w:25.2,h:34.5},
      card:{x:16,y:88.0},
      seats:[
        {x:12.2,y:68.4,h:11.2,mode:'sit',clipB:35,flip:false,inspect:true,pose:'sp:f-read',cheer:'sp:f-cheer'},
        {x:16.5,y:65.8,h:10.6,mode:'sit',clipB:36,flip:true,inspect:true,pose:'sp:m2-read',cheer:'sp:m2-cheer'}
      ],
      qline:[{x:29.8,y:67.4},{x:32.2,y:65.2}],
      accent:'#DC2626'
    },
    {
      slot:5,sdlc:SDLC_META[4],
      hit:{l:35.0,t:55.2,w:26.2,h:35.0},
      card:{x:49,y:91.0},
      seats:[
        {x:48.6,y:84.8,h:10.8,mode:'stand',clipB:0,flip:false,pose:'pm-char-work-m.webp',cheer:'pm-char-cheer.webp'},
        {x:57.4,y:80.0,h:10.6,mode:'stand',clipB:0,flip:false,pose:'pm-char-work-f.webp',cheer:'pm-char-cheer-f.webp'}
      ],
      qline:[{x:35.4,y:69.6},{x:38.2,y:67.4}],
      accent:'#7C3AED'
    }
  ];

  /* Kursi duduk memakai strip 4 frame pm-s-<m|f|m2|f2>-<pose>.webp */
  const SIT_SIZE={
    'm-type':'115/229','m-back':'113/211','m-read':'116/230','m-cheer':'139/230',
    'f-type':'118/228','f-back':'116/209','f-read':'117/227','f-cheer':'133/228',
    'm2-type':'114/228','m2-back':'120/210','m2-read':'116/228','m2-cheer':'140/228',
    'f2-type':'116/228','f2-back':'120/210','f2-read':'116/228','f2-cheer':'134/228'
  };
  const SEAT_WHO={1:['m'],2:['f2'],3:['m','f2','f','m2'],4:['f','m2']};
  ROOM_SLOTS.forEach(r=>r.seats.forEach((pt,i)=>{
    if(pt.mode==='sit'){
      const list=SEAT_WHO[r.slot]||['m','f'];
      const who=list[i%list.length];
      const kind=r.slot===3?'back':(r.slot===1&&i===0)||r.slot===2?'type':'read';
      Object.assign(pt,{pose:`sp:${who}-${kind}`,cheer:`sp:${who}-cheer`});
    }
  }));

  /* Pose duduk baru (gambar utuh + kursi): [karakter, arah, x%, y%] per kursi */
  const SEAT_NEW={
    1:[['m','fl',31.0,41.1]],
    2:[['f2','fl',55.7,38.7]],
    3:[['m','br',68.2,45.0],['f2','br',72.8,48.6],['f','br',78.0,41.9],['m2','br',81.2,42.1]],
    4:[['f','fr',12.9,69.2],['m2','fr',16.4,66.2]]
  };
  ROOM_SLOTS.forEach(r=>(SEAT_NEW[r.slot]||[]).forEach(([who,dir,x,y],i)=>{
    const src=`pm-d-${who}-${dir}.webp`;
    Object.assign(r.seats[i],{x,y,h:12.8,clipB:0,flip:false,pose:src,cheer:src,ar:`${{fl:172,fr:171,br:183}[dir]}/300`});
  }));
  /* Kursi yang punya 4 frame gerak (pm-f-<karakter>-<gerak>-<arah>.webp) */
  [{room:1,i:0,f:'m-mix-fl',x:31.0,y:41.4,h:11.8,w:170},
   {room:3,i:3,f:'m2-keys-br',x:81.2,y:42.4,h:11.8,w:170},
   {room:4,i:1,f:'m2-write-fr',x:16.4,y:66.5,h:11.8,w:165},
   {room:2,i:0,f:'f2-tab-fl',x:55.7,y:39.0,h:11.8,w:174},
   {room:3,i:0,f:'m-type-br',x:68.3,y:45.3,h:11.8,w:189},
   {room:3,i:1,f:'f2-tab-br',x:72.8,y:48.9,h:11.9,w:175},
   {room:3,i:2,f:'f-write-br',x:78.0,y:42.1,h:12.0,w:169},
   {room:4,i:0,f:'f-write-fr',x:12.9,y:69.5,h:11.8,w:169}].forEach(a=>{
    const r=ROOM_SLOTS.find(r=>r.slot===a.room),src='fr:'+a.f;
    Object.assign(r.seats[a.i],{x:a.x,y:a.y,h:a.h,pose:src,cheer:src,ar:a.w+'/300'});
  });
  /* Pose berdiri lama → strip 4 frame */
  const STAND_FR={'pm-char-work-f.webp':'f2-stand','pm-char-cheer-f.webp':'f-stand','pm-char-wait-f.webp':'f-stand',
    'pm-char-work-m.webp':'m-stand','pm-char-wait-m.webp':'m-stand','pm-char-cheer.webp':'m2-stand',
    'pm-char-delay.webp':'m2-stand','pm-char-delay-m.webp':'m-stand'};

  /* Meja digambar ulang di depan karakter yang duduk di belakangnya */
  const DESK_FRONT={
    0:'23.3% 38.7%,24.2% 37.6%,24.2% 35.3%,25.7% 34.0%,27.1% 35.3%,27.1% 37.8%,28.6% 38.9%,32.4% 43.2%,32.4% 44.1%,32.3% 47.4%,30.3% 49.0%,23.4% 42.8%',
    1:'50.4% 38.7%,52.3% 36.5%,57.3% 40.8%,57.3% 41.5%,57.1% 45.1%,55.2% 46.6%,50.7% 42.4%,50.4% 39.2%',
    3:'11.3% 72.3%,20.9% 63.0%,22.5% 63.9%,22.5% 68.9%,13.4% 77.9%,11.5% 76.0%'
  };

  /* Gembok pagar ruang 4 & 5: terbuka begitu ada tahap di ruang itu yang sudah mulai */
  const LOCKS=[
    {room:3,left:24.35,top:72.45,topBuka:72.04,width:2.32},
    {room:4,left:42.59,top:77.03,topBuka:76.59,width:2.45}
  ];

  /* Antrean: maks 2 orang per ruang, diberi jarak supaya tidak menumpuk */
  const QLINE={1:[[36,55],[40.5,52]],2:[[47,58],[51.5,55]],3:[[62,62],[66.8,65]],4:[[32,64.5],[36.5,61.5]],5:[[33,72],[37.4,69]]};
  ROOM_SLOTS.forEach(r=>{r.qline=QLINE[r.slot].map(([x,y])=>({x,y}))});

  /* Karakter berdiri diacak sekali per reload; yang berdekatan tidak boleh kembar */
  const ACAK=['m','f','m2','f2'].map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
  function acakKarakter(root){
    const xy=el=>[parseFloat(el.style.left)*13.76,parseFloat(el.style.top)*7.68];
    const pakai=[],berdiri=[];
    root.querySelectorAll('.pm-char-pin,.pm-q-person').forEach(el=>{
      const art=el.querySelector('.pm-fr');
      const m=art&&art.className.match(/fr-(m2|m|f2|f)-(stand)?/);
      if(!m)return;
      if(m[2])berdiri.push([el,art,m[1]]);else pakai.push([m[1],...xy(el)]);
    });
    berdiri.forEach(([el,art,lama])=>{
      const [x,y]=xy(el);
      const jarak=k=>Math.min(9999,...pakai.filter(a=>a[0]===k).map(a=>Math.hypot(a[1]-x,a[2]-y)));
      const total=k=>pakai.filter(a=>a[0]===k).length;
      const k=ACAK.slice().sort((a,b)=>Math.min(jarak(b),170)-Math.min(jarak(a),170)||total(a)-total(b))[0];
      art.classList.replace(`fr-${lama}-stand`,`fr-${k}-stand`);
      art.style.backgroundImage=`url(pm-f-${k}-stand.webp)`;
      pakai.push([k,x,y]);
    });
  }

  /* Urutan lapisan mengikuti posisi kaki: yang lebih bawah tampil di depan, termasuk yang sedang berjalan */
  let timerDalam=0;
  function urutkanKedalaman(root){
    clearInterval(timerDalam);
    const orang=[...root.querySelectorAll('.pm-char-pin.is-standing,.pm-q-person,.pm-walker')];
    if(!orang.length)return;
    const wrap=orang[0].parentElement;
    [...wrap.children].forEach(el=>{ /* label & kartu tetap di atas semua orang */
      if(el.matches('.pm-char-pin,.pm-q-person,.pm-walker,img,.pm-room-hit'))return;
      const z=parseInt(getComputedStyle(el).zIndex,10);
      if(z>=5&&z<200)el.style.zIndex=z+200;
    });
    const atur=()=>orang.forEach(el=>{el.style.zIndex=10+Math.round(el.offsetTop/(wrap.clientHeight||1)*100)});
    atur();
    if(orang.some(el=>el.classList.contains('pm-walker')))
      timerDalam=setInterval(()=>{if(wrap.isConnected)atur();else clearInterval(timerDalam)},150);
  }

  // 5 jalur pejalan koridor terikat per ruangan SDLC (0..4) — bebas halangan & tidak lagi menumpuk di tengah!
  const WALK_PATHS=[
    {x1:31.4,y1:58.6,x2:36.8,y2:55.4,x3:36.0,y3:56.0,x4:32.0,y4:59.0}, // Ruang 1 Perencanaan
    {x1:41.0,y1:58.8,x2:47.0,y2:55.2,x3:46.2,y3:55.8,x4:41.6,y4:59.2}, // Ruang 2 Desain
    {x1:58.4,y1:59.6,x2:67.4,y2:64.6,x3:66.4,y3:65.2,x4:57.6,y4:60.4}, // Ruang 3 Implementasi
    {x1:28.8,y1:64.8,x2:34.4,y2:61.6,x3:33.6,y3:62.2,x4:29.4,y4:65.2}, // Ruang 4 Pengujian
    {x1:32.2,y1:66.8,x2:38.8,y2:62.6,x3:38.0,y3:63.2,x4:33.0,y4:67.2}  // Ruang 5 Deployment
  ];

  const LOUNGE_POS={x:76.0,y:66.2};
  const BOULDER_POS={x:70.0,y:56.8};

  let selStageByPid={};
  let selEmptySdlcByPid={};
  let lastPid='';
  let needAutoScroll=false;
  function isPaused(){try{return localStorage.getItem(PAUSE_KEY)==='1'}catch(_){return false}}
  function togglePause(){const next=!isPaused();try{localStorage.setItem(PAUSE_KEY,next?'1':'0')}catch(_){};const p=proj();if(p)render(p,true);}

  /* Peta terbuka untuk proyek contoh (Sample Timeline) & admin. Proyek lain menunggu rilis berikutnya. */
  function isSampleProj(p){
    return !!(p&&typeof isSmp==='function'&&isSmp(p));
  }
  function bolehPeta(p){
    const cur=p||(typeof proj==='function'?proj():null);
    if(isSampleProj(cur))return true;
    return typeof AUTH!=='undefined'&&AUTH.admin()&&!AUTH.adminExpired();
  }
  function infoSegera(){
    let d=document.getElementById('pmSoon');
    if(!d){
      d=document.createElement('div');d.id='pmSoon';d.className='ov';
      d.innerHTML=`<div class='modal pm-soon' role='dialog' aria-modal='true' aria-labelledby='pmSoonT'><img src='renca-tunggu.webp' alt='' width='110' style='height:auto'><h3 id='pmSoonT'>Peta Proyek lagi disiapkan</h3><p>Saat ini Peta Proyek baru bisa dicoba di proyek contoh (Sample Timeline). Untuk proyek lainnya masih dalam pengembangan di rilis berikutnya, ya.</p><div class='acts'><button type='button' class='btn' data-pm-soon-x>Oke, ditunggu</button></div></div>`;
      document.body.appendChild(d);
      const tutup=()=>d.classList.remove('on');
      d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-pm-soon-x]'))tutup()});
      d.addEventListener('keydown',e=>{if(e.key==='Escape')tutup()});
    }
    d.classList.add('on');
    d.querySelector('button').focus();
  }
  function getMode(){
    if(!bolehPeta())return 'standar';
    try{return localStorage.getItem(MODE_KEY)==='peta'?'peta':'standar'}catch(_){return 'standar'}
  }
  function setMode(m){
    if(m==='peta'&&!bolehPeta()){infoSegera();return}
    const v=m==='peta'?'peta':'standar';
    try{localStorage.setItem(MODE_KEY,v)}catch(_){}
    if(typeof window.render==='function')window.render();
  }

  function toggleHTML(){
    const m=getMode();
    return `<div class='pm-seg' role='group' aria-label='Tampilan Overview'>`+
      `<button type='button' class='pm-seg-btn${m==='standar'?' is-on':''}' data-ovmode='standar' aria-pressed='${m==='standar'}'>Standar</button>`+
      `<button type='button' class='pm-seg-btn${m==='peta'?' is-on':''}' data-ovmode='peta' aria-pressed='${m==='peta'}'>`+
      `<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><polygon points='12 2 2 7 12 12 22 7 12 2'/><polyline points='2 17 12 22 22 17'/><polyline points='2 12 12 17 22 12'/></svg>`+
      `<span>Peta</span>${bolehPeta()?'':`<em class='pm-soon-tag'>Segera</em>`}</button></div>`;
  }

  function safeEsc(s){
    return typeof esc==='function'
      ?esc(String(s??''))
      :String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function shortTxt(s,max){
    const t=String(s||'').trim();
    return t.length>max?t.slice(0,max-1).trimEnd()+'…':t;
  }
  function fmtShort(ms){return Number.isFinite(ms)&&typeof dShort==='function'?dShort(ms):'–'}

  /* Aturan prioritas: sub-aktivitas masuk ke tahap induknya sesuai daftar yang disepakati */
  /* Bentuk tiap ruangan (% dari peta-hq.webp) untuk efek lampu mati */
  const ROOM_SHAPE=[
    '15.8% 31.7%,26.7% 22.3%,36.6% 31.2%,36.6% 46.3%,26.2% 55.5%,15.8% 46.3%',
    '37.5% 30.7%,50.0% 19.2%,62.4% 30.7%,62.4% 43.3%,50.0% 54.8%,37.5% 43.3%',
    '63.1% 31.2%,74.6% 21.0%,86.4% 31.7%,86.4% 45.3%,74.3% 56.3%,63.1% 45.8%',
    '4.7% 59.7%,16.2% 48.5%,26.2% 57.6%,28.3% 64.4%,31.7% 66.5%,32.2% 75.4%,19.7% 87.6%,4.7% 73.3%',
    '35.7% 68.8%,50.0% 54.9%,64.5% 68.8%,64.5% 79.2%,50.0% 92.8%,35.7% 79.2%'
  ];

  const ROOM_PRIORITY=[
    {room:4,rx:/\b(deployment|deploy|go.?live|ptr|production readiness|peluncuran|rilis|release)\b/i},
    {room:2,rx:/\b(fsd|tsd)\b|functional spec|technical spec|development|develipment/i},
    {room:3,rx:/\b(sit|uat|security|sast|dast)\b|testing|pengujian/i}
  ];

  /* Kelompokkan SEMUA tahap ke 5 ruangan (satu ruangan boleh berisi banyak tahap, tanpa lantai) */
  function groupStagesToRooms(stages){
    const groups=[[],[],[],[],[]];
    let last=0;
    stages.forEach(s=>{
      let r=-1;
      for(const pr of ROOM_PRIORITY){if(pr.rx.test(s.title)){r=pr.room;break}}
      if(r<0){
        for(let i=0;i<SDLC_META.length;i++){if(SDLC_META[i].rx.test(s.title)){r=i;break}}
      }
      if(r<0)r=last;
      groups[r].push(s);
      last=r;
    });
    return groups;
  }

  /* Tahap yang ditampilkan di kartu ruangan: prioritas yang paling perlu perhatian */
  function pickPrimaryStage(group){
    if(!group.length)return null;
    const order=['late','prog','pend','open','locked','done'];
    for(const st of order){const hit=group.find(x=>x.state===st);if(hit)return hit}
    return group[group.length-1];
  }

  /* Data nyata proyek → tahap (Fase, Child Project, atau kelompok status) */
  function buildStages(p){
    const par=typeof isParent==='function'&&isParent(p);
    if(par){
      const st=parentStats(p);
      const kids=(st.children||[]).slice();
      const allRisks=[p].concat(kids.filter(x=>!x.s.locked).map(x=>x.p))
        .flatMap(x=>rkOpen(x).map(r=>({...r,_pid:x.id,_pname:x.name})));
      const stages=kids.map((x,idx)=>{
        const c=x.p,cs=x.s,locked=!!cs.locked;
        const pct=locked?0:(cs.prog||0);
        const state=locked?'locked':cs.st==='done'?'done':cs.st==='late'?'late':x.pst==='pend'?'pend':(x.pst==='prog'||pct>0)?'prog':'open';
        return {
          id:'child:'+c.id,idx:idx+1,kind:'child',childId:c.id,
          title:c.name,key:c.key||('C-0'+(idx+1)),
          sub:c.pic?`PIC: ${c.pic}`:`${locked?'Terkunci':(cs.done||0)+'/'+(cs.n||0)+' selesai'}`,
          pct,done:locked?0:(cs.done||0),total:locked?0:(cs.n||0),late:locked?0:(cs.od||0),
          s0:locked?NaN:cs.s0,e0:locked?NaN:cs.e0,
          state,locked,tasks:[],
          risks:locked?[]:rkOpen(c).map(r=>({...r,_pid:c.id,_pname:c.name}))
        };
      });
      const milestones=[];
      kids.filter(x=>!x.s.locked).forEach(x=>{
        S.tasks.filter(t=>t.pid===x.p.id&&t.type==='milestone').forEach(t=>{
          milestones.push({t,label:t.title,key:x.p.key,end:pd(t.end),done:t.stat==='done',pid:x.p.id});
        });
      });
      milestones.sort((a,b)=>(Number.isFinite(a.end)?a.end:9e15)-(Number.isFinite(b.end)?b.end:9e15));
      return {
        isParent:true,prog:st.prog||0,doneCount:st.done||0,totalTasks:st.n||0,lateTasks:st.od||0,
        stages,risks:allRisks,
        unlinkedRisks:rkOpen(p).map(r=>({...r,_pid:p.id,_pname:p.name})),
        milestones
      };
    }

    const allT=tasks().sort(byOrd);
    const leaf=allT.filter(t=>t.type!=='phase');
    const phases=allT.filter(t=>t.type==='phase');
    const openR=rkOpen(p).slice();
    const taskPhase={};
    leaf.forEach(t=>{taskPhase[t.id]=t.parent||''});

    let stages=[];
    if(phases.length){
      stages=phases.map((ph,idx)=>{
        const k=leaf.filter(t=>t.parent===ph.id);
        const tot=k.length,done=k.filter(t=>t.stat==='done').length;
        const late=k.filter(t=>t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)<today).length;
        const progCnt=k.filter(t=>t.stat==='prog').length;
        const pendCnt=k.filter(t=>t.stat==='pend').length;
        const f=eff(ph),pct=tot?f.p:0;
        const state=(tot>0&&done===tot)?'done':late>0?'late':(progCnt>0||done>0)?'prog':pendCnt>0?'pend':'open';
        return {
          id:'ph:'+ph.id,idx:idx+1,kind:'phase',title:ph.title,key:`F-${String(idx+1).padStart(2,'0')}`,
          sub:`${done}/${tot} selesai`,pct,done,total:tot,late,
          s0:tot?f.s:NaN,e0:tot?f.e:NaN,state,locked:false,tasks:k,
          risks:openR.filter(r=>r.tk&&taskPhase[r.tk]===ph.id)
        };
      });
      const orphans=leaf.filter(t=>!t.parent||!phases.some(ph=>ph.id===t.parent));
      if(orphans.length){
        const tot=orphans.length,done=orphans.filter(t=>t.stat==='done').length;
        const late=orphans.filter(t=>t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)<today).length;
        const progCnt=orphans.filter(t=>t.stat==='prog').length;
        const pendCnt=orphans.filter(t=>t.stat==='pend').length;
        const pct=Math.round(orphans.reduce((s,t)=>s+pg(t),0)/tot);
        const sArr=orphans.map(t=>eff(t).s).filter(Number.isFinite);
        const eArr=orphans.map(t=>eff(t).e).filter(Number.isFinite);
        stages.push({
          id:'ph:__other',idx:stages.length+1,kind:'phase',title:'Aktivitas lainnya',key:'LAIN',
          sub:`${done}/${tot} selesai`,pct,done,total:tot,late,
          s0:sArr.length?Math.min(...sArr):NaN,e0:eArr.length?Math.max(...eArr):NaN,
          state:done===tot?'done':late>0?'late':(progCnt>0||done>0)?'prog':pendCnt>0?'pend':'open',
          locked:false,tasks:orphans,
          risks:openR.filter(r=>r.tk&&orphans.some(t=>t.id===r.tk))
        });
      }
    }else if(leaf.length){
      const defs=[
        {id:'st:open',title:'Belum mulai',filter:t=>t.stat==='open',state:'open'},
        {id:'st:prog',title:'Sedang berjalan',filter:t=>t.stat==='prog',state:'prog'},
        {id:'st:pend',title:'Pending',filter:t=>t.stat==='pend',state:'pend'},
        {id:'st:done',title:'Selesai',filter:t=>t.stat==='done',state:'done'}
      ];
      let idx=0;
      defs.forEach(def=>{
        const k=leaf.filter(def.filter);
        if(!k.length)return;
        idx++;
        const late=k.filter(t=>t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)<today).length;
        const pct=def.state==='done'?100:Math.round(k.reduce((s,t)=>s+pg(t),0)/k.length);
        const sArr=k.map(t=>eff(t).s).filter(Number.isFinite);
        const eArr=k.map(t=>eff(t).e).filter(Number.isFinite);
        stages.push({
          id:def.id,idx,kind:'group',title:def.title,key:`T-${idx}`,
          sub:`${k.length} aktivitas`,pct,done:def.state==='done'?k.length:0,total:k.length,late,
          s0:sArr.length?Math.min(...sArr):NaN,e0:eArr.length?Math.max(...eArr):NaN,
          state:late>0?'late':def.state,locked:false,tasks:k,
          risks:openR.filter(r=>r.tk&&k.some(t=>t.id===r.tk))
        });
      });
    }

    const linkedIds=new Set(stages.flatMap(s=>s.risks.map(r=>r.id)));
    const milestones=leaf.filter(t=>t.type==='milestone').map(t=>({
      t,label:t.title,key:keyOf(t),end:pd(t.end),done:t.stat==='done',pid:p.id
    })).sort((a,b)=>(Number.isFinite(a.end)?a.end:9e15)-(Number.isFinite(b.end)?b.end:9e15));

    return {
      isParent:false,prog:projProg(),
      doneCount:leaf.filter(t=>t.stat==='done').length,
      totalTasks:leaf.length,
      lateTasks:leaf.filter(t=>t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)<today).length,
      stages,risks:openR,
      unlinkedRisks:openR.filter(r=>!linkedIds.has(r.id)),
      milestones
    };
  }

  const STATE_LABEL={
    done:'Disetujui',
    prog:'Berjalan',
    late:'Terlambat',
    pend:'Menunggu',
    open:'Menunggu',
    locked:'Terkunci'
  };

  /* Karakter 3D clay FULL-BODY dengan kaki, sepatu, pose duduk, mengetik, memeriksa QA & berjalan */
  function charImg(src,opts){
    const o=opts||{};
    const cls='pm-char-img'+(o.flip?' is-flip':'');
    const st=o.clipB?` style='clip-path:inset(0 0 ${o.clipB}% 0)'`:'';
    const fr=src.startsWith('fr:')?src.slice(3):STAND_FR[src];
    if(fr)return `<i class='${cls} pm-fr fr-${fr}' style='background-image:url(pm-f-${fr}.webp)'></i>`;
    if(src.startsWith('sp:')){
      const k=src.slice(3);
      return `<i class='${cls} pm-sit-sp is-${k.slice(2)}' style='aspect-ratio:${SIT_SIZE[k]};background-image:url(pm-s-${k}.webp);${o.clipB?`clip-path:inset(0 0 ${o.clipB}% 0)`:''}'></i>`;
    }
    return `<img class='${cls}' src='${src}' alt='' draggable='false' aria-hidden='true'${st}>`;
  }

  /* Antrean berdiri di koridor / tim duduk & bekerja sesuai furnitur ruangan */
  function renderActorsForRoom(slotDef,stage){
    if(!stage)return '';
    const st=stage.state;

    // 1. ON PROGRESS → jumlah orang mengikuti aktivitas (1–kapasitas ruangan) + badge +N bila lebih
    if(st==='prog'){
      const maxCap=slotDef.seats.length;
      const totalAct=Math.max(1,stage.total||1);
      const count=Math.min(maxCap,totalAct);
      const extra=totalAct>count?totalAct-count:0;
      const activeList=(stage.tasks||[]).filter(t=>t.stat!=='done');
      return slotDef.seats.slice(0,count).map((pt,i)=>{
        const isSit=pt.mode==='sit';
        const actTask=activeList[i]||activeList[0]||(stage.tasks&&stage.tasks[i]);
        const tip=actTask?safeEsc(actTask.title+' ('+pg(actTask)+'%) — klik untuk buka'):safeEsc(stage.title+' — klik untuk detail');
        const attr=actTask&&stage.kind!=='child'?`data-pm-task='${safeEsc(actTask.id)}'`:`data-pm-stage='${safeEsc(stage.id)}'`;
        const anim=pt.inspect?'is-inspect':pt.type?'is-type':isSit?'is-sit':'is-work';
        const badge=i===0
          ?(slotDef.slot===4
            ?`<span class='pm-qa-badge' aria-hidden='true'>Uji${extra?` · +${extra}`:''}</span>`
            :`<span class='pm-work-dots' aria-hidden='true'><i></i><i></i><i></i>${extra?`<b class='pm-more-n'>+${extra}</b>`:''}</span>`)
          :'';
        const shadow=isSit?'':`<span class='pm-shoe-shadow'></span>`;
        return `<button type='button' class='pm-char-pin is-btn ${isSit?'is-seated':'is-standing'} ${anim}' ${attr} style='left:${pt.x}%;top:${pt.y}%;height:${pt.h}%;${pt.ar?`aspect-ratio:${pt.ar};`:''}--d:${(i*0.28).toFixed(2)}s' title='${tip}' aria-label='${tip}'>${badge}${charImg(pt.pose,{flip:pt.flip,clipB:pt.clipB})}${shadow}</button>`;
      }).join('');
    }

    // 2. SELESAI (100% ACC) → tetap DUDUK/berdiri merayakan dengan centang hijau!
    if(st==='done'){
      const doneCap=Math.min(slotDef.seats.length,Math.max(1,Math.min(2,stage.total||2)));
      const doneTasks=(stage.tasks||[]).filter(t=>t.stat==='done');
      return slotDef.seats.slice(0,doneCap).map((pt,i)=>{
        const isSit=pt.mode==='sit';
        const pop=i===0?`<span class='pm-cheer-pop' aria-hidden='true'>✓</span>`:'';
        const shadow=isSit?'':`<span class='pm-shoe-shadow'></span>`;
        const cheerSrc=pt.cheer||pt.pose||'pm-char-cheer.webp';
        const showFlip=isSit?pt.flip:false;
        const showClip=isSit?pt.clipB:0;
        const anim=isSit?'is-seated is-sit-cheer':'is-standing is-cheer';
        const dt=doneTasks[i]||doneTasks[0];
        const dTip=dt?safeEsc(dt.title+' (Selesai) — klik untuk buka'):safeEsc(stage.title+' (Selesai) — klik untuk detail');
        const dAttr=dt&&stage.kind!=='child'?`data-pm-task='${safeEsc(dt.id)}'`:`data-pm-stage='${safeEsc(stage.id)}'`;
        return `<button type='button' class='pm-char-pin is-btn ${anim}' ${dAttr} style='left:${pt.x}%;top:${pt.y}%;height:${pt.h}%;${pt.ar?`aspect-ratio:${pt.ar};`:''}--d:${(i*0.24).toFixed(2)}s' title='${dTip}' aria-label='${dTip}'>${pop}${charImg(cheerSrc,{flip:showFlip,clipB:showClip})}${shadow}</button>`;
      }).join('');
    }

    // 3. DELAY / TERLAMBAT → tim di dalam bekerja + karakter cek jam sesuai jumlah terlambat!
    if(st==='late'){
      const insideSeats=slotDef.seats.filter(pt=>pt.mode==='sit');
      const insideCount=slotDef.slot===3?Math.min(insideSeats.length,(stage.pct>0||stage.done>0)?3:1):Math.min(insideSeats.length,1);
      const insideHTML=insideSeats.slice(0,insideCount).map((pt,i)=>{
        const anim=pt.inspect?'is-inspect':pt.type?'is-type':'is-sit';
        const dot=i===0?`<span class='pm-work-dots is-late' aria-hidden='true'><i></i><i></i><i></i></span>`:'';
        const rawLate=(stage.tasks||[]).filter(t=>t.stat!=='done');
        const lateList=rawLate.slice().sort((a,b)=>{
          const ao=Number.isFinite(pd(a.end))&&pd(a.end)<today?0:1;
          const bo=Number.isFinite(pd(b.end))&&pd(b.end)<today?0:1;
          if(ao!==bo)return ao-bo;
          return (Number.isFinite(pd(a.end))?pd(a.end):9e15)-(Number.isFinite(pd(b.end))?pd(b.end):9e15);
        });
        const lt=lateList[i]||lateList[0];
        const lTip=lt?safeEsc(lt.title+' ('+pg(lt)+'%) — klik untuk buka'):safeEsc(stage.title+' — klik untuk detail');
        const lAttr=lt&&stage.kind!=='child'?`data-pm-task='${safeEsc(lt.id)}'`:`data-pm-stage='${safeEsc(stage.id)}'`;
        return `<button type='button' class='pm-char-pin is-btn is-seated ${anim}' ${lAttr} style='left:${pt.x}%;top:${pt.y}%;height:${pt.h}%;${pt.ar?`aspect-ratio:${pt.ar};`:''}--d:${(i*0.26).toFixed(2)}s' title='${lTip}' aria-label='${lTip}'>${dot}${charImg(pt.pose,{flip:pt.flip,clipB:pt.clipB})}</button>`;
      }).join('');
      const lateN=Math.max(1,stage.late||1);
      const qCount=Math.min(slotDef.qline.length,lateN);
      const poses=['pm-char-delay.webp','pm-char-delay-m.webp','pm-char-delay.webp'];
      const queueHTML=slotDef.qline.slice(0,qCount).map((pt,i)=>{
        const badge=i===0?`<span class='pm-q-badge is-late' aria-hidden='true'>! ${lateN}</span>`:'';
        const qOverdue=(stage.tasks||[]).filter(t=>t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)<today).sort((a,b)=>pd(a.end)-pd(b.end));
        const qt=qOverdue[i]||qOverdue[0];
        const qTitle=qt?`${qt.title} (terlambat) — klik untuk buka`:(`Ada ${lateN} aktivitas terlambat — klik untuk lihat yang tertahan`);
        return `<button type='button' class='pm-q-person is-rush' data-pm-stage='${safeEsc(stage.id)}' style='left:${pt.x}%;top:${pt.y}%;height:10.4%;--d:${(i*0.22).toFixed(2)}s' title='${safeEsc(qTitle)}' aria-label='${safeEsc(qTitle)}'>${badge}${charImg(poses[i%poses.length])}<span class='pm-shoe-shadow'></span></button>`;
      }).join('');
      return insideHTML+queueHTML;
    }

    // 4. OPEN / PENDING / LOCKED → antrean karakter mengikuti sisa aktivitas (+N bila > kapasitas)
    const rem=Math.max(1,(stage.total-stage.done)||1);
    const qCount=Math.min(1,rem); // antrean menunggu: 1 orang, sisanya di badge +N
    const qExtra=rem>qCount?rem-qCount:0;
    const poses=['pm-char-wait-m.webp','pm-char-wait-f.webp','pm-char-work-m.webp'];
    const qTxt=st==='locked'?'Terkunci':'Menunggu';
    const qChip=st==='locked'?'🔒':(qExtra?`+${qExtra}`:'');
    return slotDef.qline.slice(0,qCount).map((pt,i)=>{
      const badge=i===0&&qChip?`<span class='pm-q-badge' aria-hidden='true'>${qChip}</span>`:'';
      const wTip=`${qTxt} di ${stage.title} (${rem} aktivitas) — klik untuk detail`;
      return `<button type='button' class='pm-q-person is-wait' data-pm-stage='${safeEsc(stage.id)}' style='left:${pt.x}%;top:${pt.y}%;height:10.4%;--d:${(i*0.36).toFixed(2)}s' title='${safeEsc(wTip)}' aria-label='${safeEsc(wTip)}'>${badge}${charImg(poses[i%poses.length])}<span class='pm-shoe-shadow'></span></button>`;
    }).join('');
  }

  /* Overlay satu ruangan interaktif — SEMUA ruang 1–5 (termasuk yang kosong!) BISA DIKLIK */
  function renderRoomOverlay(slotDef,stage,isSel,isEmptySel,floorIdx,group,isHere){
    const groupCount=Array.isArray(group)?group.length:(group||0);
    const grpDone=Array.isArray(group)?group.reduce((s,x)=>s+(x.done||0),0):0;
    const grpTot=Array.isArray(group)?group.reduce((s,x)=>s+(x.total||0),0):0;
    const sdlc=slotDef.sdlc;

    // Ruang kosong SDLC tetap bisa diklik untuk melihat penjelasan & tambah fase!
    if(!stage){
      return `<button type='button' class='pm-room-hit is-empty${isEmptySel?' is-sel':''}' data-pm-sdlc='${sdlc.num}' style='left:${slotDef.hit.l}%;top:${slotDef.hit.t}%;width:${slotDef.hit.w}%;height:${slotDef.hit.h}%' aria-label='Ruang ${sdlc.num} ${sdlc.name} (belum ada fase) — klik untuk detail' aria-pressed='${isEmptySel}'></button>
      <button type='button' class='pm-room-empty${isEmptySel?' is-sel':''}' data-pm-sdlc='${sdlc.num}' style='left:${slotDef.hit.l+slotDef.hit.w/2}%;top:${slotDef.hit.t+slotDef.hit.h*.58}%' title='${safeEsc(sdlc.name+' ('+sdlc.en+'): '+sdlc.desc)}'>
        <span class='pm-re-top'><b>${sdlc.num}</b><span>${sdlc.name}</span></span><small>${LOCKED()?'Belum ada fase':'+ Tambah fase'}</small>
      </button>`;
    }

    const pct=Math.max(0,Math.min(100,stage.pct||0));
    const isDone=stage.state==='done';
    const isLate=stage.state==='late';
    const isPend=stage.state==='pend';
    const isProg=stage.state==='prog';
    const isLock=stage.state==='locked';
    const barCol=isDone?'#16A34A':isLate?'#DC2626':isPend?'#D97706':isProg?'#2563EB':'#94A3B8';
    const dueDays=(stage.e0&&!isNaN(stage.e0)&&Number.isFinite(stage.e0))?Math.round((new Date(stage.e0).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5):null;
    const dueOk=dueDays!==null&&Math.abs(dueDays)<=730;   // tanggal di luar rentang wajar: jangan tampilkan hitungan
    const dueTxt=(!isDone&&dueOk)?(dueDays<0?`Terlambat ${-dueDays} hari`:dueDays===0?'Jatuh tempo hari ini':`${dueDays} hari lagi`):null;
    const stTag=dueTxt||(isDone?(pct<100&&stage.total>0?`${stage.done}/${stage.total} selesai`:'Disetujui ✓'):isLate?`${stage.late} terlambat`:isPend?'Menunggu':isProg?'Aktif':isLock?'Terkunci':'Menunggu');
    const grpSummary=groupCount>1&&grpTot?` (${grpDone}/${grpTot})`:'';
    const sdlcSub=(floorIdx===0?sdlc.name:`Tahap ${stage.idx}`)+(groupCount>1?` · +${groupCount-1} sub${grpSummary}`:'');
    const doneNote=isDone&&pct<100&&stage.total>0?` (${stage.done}/${stage.total} aktivitas selesai)`:'';

    const seenR=new Set();
    const roomRisks=(Array.isArray(group)?group:[]).flatMap(x=>(x&&Array.isArray(x.risks)?x.risks:[])).filter(r=>{
      if(!r||seenR.has(r.id))return false;
      seenR.add(r.id);return true;
    });
    const roomRiskHi=roomRisks.some(r=>r.i==='tinggi');
    const riskNote=roomRisks.length?` · ${roomRisks.length} risiko`:'';
    const roomRiskChip=roomRisks.length
      ?`<span class='pm-tc-risk${roomRiskHi?' is-high':''}' title='${safeEsc(`${roomRisks.length} risiko terbuka di Ruang ${sdlc.num} (${sdlc.name})`)}' aria-hidden='true'>⚠${roomRisks.length}</span>`
      :'';

    return `<button type='button' class='pm-room-hit${isSel?' is-sel':''} is-${stage.state}' data-pm-stage='${safeEsc(stage.id)}' style='left:${slotDef.hit.l}%;top:${slotDef.hit.t}%;width:${slotDef.hit.w}%;height:${slotDef.hit.h}%' title='${safeEsc(stage.title)} · ${pct}% · ${STATE_LABEL[stage.state]||'Menunggu'}${stage.total?' · '+stage.done+'/'+stage.total+' aktivitas selesai':''}${riskNote}${stage.who?' · PIC '+safeEsc(stage.who):''}' aria-label='Ruang ${sdlc.num} ${sdlc.name}: ${safeEsc(stage.title)}, ${pct}% (${stTag}${doneNote}${riskNote})' aria-pressed='${isSel}'></button>
    <button type='button' class='pm-top-card${isSel?' is-sel':''}${isHere?' is-here':''} is-${stage.state}' data-pm-stage='${safeEsc(stage.id)}' data-slot='${slotDef.slot}' style='left:${slotDef.card.x}%;top:${slotDef.card.y}%' title='${safeEsc(sdlc.name+' ('+sdlc.en+'): '+sdlc.desc+doneNote+riskNote)}' tabindex='-1'>
      <span class='pm-tc-top'>
        <span class='pm-tc-sdlc'>${safeEsc(sdlcSub)}</span>
        <span class='pm-tc-chips'>${roomRiskChip}${isHere?`<span class='pm-here-chip' title='Tahap proyek yang sedang berjalan saat ini'>Tahap aktif</span>`:`<em class='pm-tc-st is-${stage.state}'>${stTag}</em>`}</span>
      </span>
      <span class='pm-tc-head'>
        <b class='pm-tc-num' style='background:${barCol}'>${sdlc.num}</b>
        <span class='pm-tc-title'>${safeEsc(shortTxt(stage.title,26))}</span>
      </span>
      <span class='pm-tc-prog'>
        <span class='pm-tc-bar'><i style='width:${pct}%;background:${barCol}'></i></span>
        <strong class='pm-tc-pct'>${isLock?'🔒':pct+'%'}</strong>
      </span>
    </button>
    ${renderActorsForRoom(slotDef,stage)}`;
  }

  /* Walker 3D clay full-body dengan putaran 360° mulus (Kanan → Depan → Kiri → Belakang → Kanan) */
  /* who: 'm' atau 'f'. Tiap arah satu strip frame (pm-w-<who>-<arah>.webp) */
  const WALK_FRAMES={m:{f:6,b:6},f:{f:4,b:6}};
  function walkerMarkup(path,dur,delay,who){
    const ang=(cls,dir)=>{const n=WALK_FRAMES[who][dir[0]==='f'?'f':'b'];
      return `<span class='pm-wk-ang ${cls}'><i class='pm-sp' style='--n:${n};background-image:url(pm-w-${who}-${dir}.webp)'></i></span>`};
    return `<span class='pm-walker' style='--x1:${path.x1}%;--y1:${path.y1}%;--x2:${path.x2}%;--y2:${path.y2}%;--x3:${path.x3}%;--y3:${path.y3}%;--x4:${path.x4}%;--y4:${path.y4}%;--dur:${dur}s;--delay:${delay}s' aria-hidden='true'>`+
      `<span class='pm-wk-3d'>`+ang('is-fr','fr')+ang('is-f0','fl')+ang('is-fl','fl')+ang('is-bl','bl')+ang('is-br','br')+`</span>`+
      `<span class='pm-shoe-shadow pm-wk-shad'></span>`+
    `</span>`;
  }

  function renderCorridorWalkers(slottedStages){
    const walkers=[];
    slottedStages.forEach((s,i)=>{
      if(!s||!WALK_PATHS[i])return;
      if(s.state==='prog'&&walkers.length<2){
        walkers.push(walkerMarkup(WALK_PATHS[i],(10.4+walkers.length*2.0).toFixed(1),(-walkers.length*4.2).toFixed(1),walkers.length?'f':'m'));
      }
    });
    if(!walkers.length){
      const doneSlots=slottedStages.map((s,i)=>(s&&s.state==='done'?i:-1)).filter(i=>i>=0);
      const lastDone=doneSlots.length?doneSlots[doneSlots.length-1]:-1;
      if(lastDone>=0&&WALK_PATHS[lastDone]){
        walkers.push(walkerMarkup(WALK_PATHS[lastDone],'11.2','0','m'));
      }
    }
    return walkers.join('');
  }

  /* Papan peringatan risiko: satu di depan setiap ruang yang punya risiko terbuka.
     Ruang ditentukan dari aktivitas terkait; bila belum ditautkan, dari kata kunci yang hanya cocok
     dengan satu ruang. Sisanya dikumpulkan di satu papan "umum". */
  const RISK_POS=[{x:26.5,y:53.5},{x:40,y:51},{x:80,y:57},{x:10,y:75},{x:30.5,y:86.5}];
  function riskRooms(risks,roomGroups){
    const rooms=ROOM_SLOTS.map(()=>[]),general=[],done=new Set();
    (roomGroups||[]).forEach((g,i)=>g.forEach(st=>((st&&st.risks)||[]).forEach(r=>{
      if(rooms[i]&&!done.has(r.id)){done.add(r.id);rooms[i].push(r)}})));
    risks.forEach(r=>{
      if(done.has(r.id))return;
      const hit=SDLC_META.map((m,i)=>m.rx.test(String(r.t||''))?i:-1).filter(i=>i>=0);
      (hit.length===1?rooms[hit[0]]:general).push(r);
    });
    return {rooms,general};
  }
  function riskSign(list,pos,where){
    if(!list.length)return '';
    const rank=r=>r.i==='tinggi'?0:r.i==='sedang'?1:2;
    const r0=list.slice().sort((a,b)=>rank(a)-rank(b))[0];
    const tip=list.length>1?`${list.length} risiko terbuka ${where} (tertinggi: ${r0.t}) — klik untuk lihat semua`:`Risiko ${where}: ${r0.t} — klik untuk detail`;
    const act=list.length>1?`data-pm-tab='risk'`:`data-pm-risk='${safeEsc(r0.id)}'`;
    return `<button type='button' class='pm-boulder${r0.i==='tinggi'?' is-high':''}' ${act} style='left:${pos.x}%;top:${pos.y}%' title='${safeEsc(tip)}' aria-label='${safeEsc(tip)}'>
      <img class='pm-risk-img' src='pm-risk-sign.webp' width='28' height='28' alt='' draggable='false' aria-hidden='true'>
      <span class='pm-boulder-tag'>${list.length} ${where==='umum proyek'?'umum':'risiko'}</span>
    </button>`;
  }
  function renderRiskBoulder(risks,roomGroups){
    if(!risks||!risks.length)return '';
    const {rooms,general}=riskRooms(risks,roomGroups);
    return rooms.map((l,i)=>riskSign(l,RISK_POS[i],`di Ruang ${i+1} (${SDLC_META[i].name})`)).join('')
      +riskSign(general,BOULDER_POS,'umum proyek');
  }

  function renderInspector(p,data,stage,emptySdlcNum,slotIdxOfStage,group){
    if(emptySdlcNum){
      const meta=SDLC_META[emptySdlcNum-1];
      return `<div class='pm-ins-kicker'>RUANG ${meta.num} · ${meta.name.toUpperCase()} (${meta.en.toUpperCase()})</div>
        <h4 class='pm-ins-title'>Belum ada fase di tahap ini</h4>
        <p class='pm-ins-sdlc'>${safeEsc(meta.desc)}</p>
        <div class='pm-ins-note'>Proyek ini belum memiliki fase khusus untuk tahap <b>${safeEsc(meta.name)}</b>. Kamu bisa menambahkannya di tab Timeline agar ruangan ini langsung terisi.</div>
        <div class='pm-ins-foot'>${LOCKED()?"<button type='button' class='pm-ins-act' data-pm-tab='timeline'>Lihat di Timeline</button>":`<button type='button' class='pm-ins-act' data-pm-add-phase='${safeEsc(meta.name)}'>+ Tambah fase ${safeEsc(meta.name)}</button>`}</div>`;
    }

    if(!stage){
      return `<div class='pm-ins-empty'>
        <div class='pm-empty-ic' aria-hidden='true'><svg width='26' height='26' viewBox='0 0 24 24' fill='none' stroke='#1D4ED8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polygon points='12 2 2 7 12 12 22 7 12 2'/><polyline points='2 17 12 22 22 17'/><polyline points='2 12 12 17 22 12'/></svg></div>
        <h4>Belum ada tahap</h4>
        <p>Tambahkan fase di tab Timeline supaya ruangan SDLC 1–5 terisi otomatis.</p>
        <button type='button' class='btn' data-pm-tab='timeline'>Buka Timeline</button>
      </div>`;
    }
    const sdlc=slotIdxOfStage>=0&&slotIdxOfStage<5?SDLC_META[slotIdxOfStage]:null;
    const per=(Number.isFinite(stage.s0)&&Number.isFinite(stage.e0))?`${fmtShort(stage.s0)} – ${fmtShort(stage.e0)}`:'Belum dijadwalkan';
    const barCol=stage.state==='done'?'#16A34A':stage.state==='late'?'#DC2626':stage.state==='pend'?'#D97706':'#1D4ED8';
    const queueNote=stage.state==='late'
      ?`<div class='pm-ins-note is-late'>${stage.late} aktivitas terlambat — antrean tertahan di pintu ruang ini.</div>`
      :stage.state==='prog'
      ?`<div class='pm-ins-note is-prog'>Tahap aktif — tim sedang bekerja di dalam ruangan.</div>`
      :stage.state==='done'
      ?`<div class='pm-ins-note is-done'>${stage.total>0&&stage.pct<100?`Semua aktivitas (${stage.done}/${stage.total}) berstatus selesai · progres rata-rata ${stage.pct}%.`:'Semua aktivitas selesai dan disetujui.'}</div>`
      :`<div class='pm-ins-note'>Masih menunggu giliran di antrean depan ruangan.</div>`;

    const held=window.__pmStuck?stage.tasks.filter(t=>t.stat!=='done'&&(stage.state!=='late'||(Number.isFinite(pd(t.end))&&pd(t.end)<today))):stage.tasks;
    const childMs=stage.kind==='child'?data.milestones.filter(m=>m.pid===stage.childId).slice(0,3):[];
    const childMsHTML=childMs.length?`<div class='pm-ins-subsec'><h6>Milestone (${childMs.length})</h6><ul class='pm-ms-list'>${childMs.map(ms=>`<li><span class='pm-ms-row${ms.done?' is-done':''}'><span class='pm-ms-mark'>${ms.done?'✓':'◆'}</span><span class='pm-ms-nm'>${safeEsc(ms.label)}</span>${ms.done?`<small class='pm-ms-st'>Selesai</small>`:(Number.isFinite(ms.end)?`<small class='pm-ms-dt'>${safeEsc(fmtShort(ms.end))}</small>`:'')}</span></li>`).join('')}</ul></div>`:'';
    const taskRows=stage.kind==='child'
      ?`<div class='pm-child-meta'><span><b>${stage.done}/${stage.total}</b> aktivitas selesai</span>${stage.late?`<span class='pm-tk-late'>! ${stage.late} terlambat</span>`:''}</div>${childMsHTML}<button type='button' class='pm-ins-act' data-pdopen='${safeEsc(stage.childId)}'>Buka Child Project</button>`
      :(held.length
        ?`<ul class='pm-task-list'>${held.slice(0,5).map(t=>{
          const late=t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)<today;
          return `<li><button type='button' class='pm-task-row' data-pm-task='${safeEsc(t.id)}'>
            <span class='pm-tk-main'><span class='pm-tk-k'><b>${safeEsc(keyOf(t))}</b>${late?`<i class='pm-tk-late'>! Terlambat</i>`:''}</span><span>${safeEsc(t.title)}</span></span>
            <span class='pm-tk-meta${late?' is-late':t.stat==='done'?' is-done':''}'>${pg(t)}%</span>
          </button></li>`;
        }).join('')}</ul>${held.length>5?`<p class='pm-ins-more'>+${held.length-5} aktivitas lainnya</p>`:''}`
        :`<p class='pm-ins-more'>Belum ada aktivitas di tahap ini.</p>`);

    const riskSec=stage.risks.length
      ?`<div class='pm-ins-sec'><h5>Risiko tahap ini (${stage.risks.length})</h5><ul class='pm-risk-list'>${stage.risks.slice(0,3).map(r=>{
        const imp=(typeof RK_I!=='undefined'&&RK_I[r.i])?RK_I[r.i][0]:'Sedang';
        return `<li><button type='button' class='pm-risk-row${r.i==='tinggi'?' is-high':''}' data-pm-risk='${safeEsc(r.id)}'><span>${safeEsc(r.t)}</span><small>${safeEsc(imp)}</small></button></li>`;
      }).join('')}</ul></div>`:'';

    const tkRow=(stage&&stage.kind==='phase'&&stage.id.startsWith('ph:'))?S.tasks.find(t=>t.id===stage.id.slice(3)):null;
    const logList=(tkRow&&Array.isArray(tkRow.log))?tkRow.log.slice(-4).reverse():[];
    const logSec=(!logList.length&&tkRow)?`<div class='pm-ins-sec'><h5>Riwayat tahap</h5><p class='pm-log-empty'>Belum ada riwayat. Perubahan status, progres, jadwal, PIC, dan judul akan tercatat di sini.</p></div>`:logList.length?`<div class='pm-ins-sec'><h5>Riwayat tahap</h5><ul class='pm-log-list'>${logList.map(l=>`<li><span class='pm-log-t'>${safeEsc(new Date(l.at).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}))} · ${safeEsc(l.who||'—')}</span><span class='pm-log-m'>${safeEsc(l.msg)}</span></li>`).join('')}</ul></div>`:'';
    const checklist=(group&&group.length>1)?`<div class='pm-ins-sec'><h5>Tahap dalam ruang ini (${group.length})</h5><ul class='pm-task-list'>${group.map(x=>`<li><button type='button' class='pm-task-row${x.id===stage.id?' is-sel':''}' data-pm-stage='${safeEsc(x.id)}'><span class='pm-tk-main'><b>${safeEsc(x.title)}</b><span>${STATE_LABEL[x.state]||'Menunggu'}</span></span><span class='pm-tk-meta${x.state==='done'?' is-done':x.state==='late'?' is-late':''}'>${x.pct}%</span></button><button type='button' class='pm-tk-go' data-pm-tab='timeline' title='Buka di Timeline' aria-label='Buka ${safeEsc(x.title)} di Timeline'>↗</button></li>`).join('')}</ul></div>`:'';
    const stuckBar=(window.__pmStuck&&stage.kind!=='child')
      ?`<div class='pm-stuck-bar'><span>Menampilkan aktivitas tertahan saja</span><button type='button' class='pm-lnk' data-pm-unstuck>Lihat semua</button></div>`:'';
    const unlinkedSec=(data.unlinkedRisks&&data.unlinkedRisks.length)
      ?`<div class='pm-ins-sec pm-ins-unlinked'><h5>Risiko umum / belum terhubung fase (${data.unlinkedRisks.length})</h5><ul class='pm-risk-list'>${data.unlinkedRisks.slice(0,2).map(r=>{
        const imp=(typeof RK_I!=='undefined'&&RK_I[r.i])?RK_I[r.i][0]:'Sedang';
        return `<li><button type='button' class='pm-risk-row${r.i==='tinggi'?' is-high':''}' data-pm-risk='${safeEsc(r.id)}'><span>${safeEsc(r.t)}</span><small>${safeEsc(imp)}</small></button></li>`;
      }).join('')}</ul>${data.unlinkedRisks.length>2?`<p class='pm-ins-more'>+${data.unlinkedRisks.length-2} lainnya · <button type='button' class='pm-lnk' data-pm-tab='risk'>Lihat semua</button></p>`:''}</div>`:'';
    return `<div class='pm-ins-kicker'>${sdlc?`RUANG ${sdlc.num} · ${sdlc.name.toUpperCase()} (${sdlc.en.toUpperCase()})`:`TAHAP ${stage.idx}`}</div>
      <h4 class='pm-ins-title'>${safeEsc(stage.title)}</h4>
      ${sdlc?`<p class='pm-ins-sdlc'>${safeEsc(sdlc.desc)}</p>`:''}
      <div class='pm-ins-sub'>${safeEsc(per)} · ${stage.pct}%</div>
      <div class='pm-ins-bar'><i style='width:${stage.pct}%;background:${barCol}'></i></div>
      ${queueNote}
      ${stuckBar}
      <div class='pm-ins-sec'><h5>${stage.kind==='child'?'Tindakan':window.__pmStuck?'Aktivitas yang tertahan':'Aktivitas di tahap ini'}</h5>${taskRows}</div>
      ${checklist}
      ${logSec}
      ${riskSec}
      ${unlinkedSec}
      ${stage.kind==='child'?'':`<div class='pm-ins-foot'><button type='button' class='pm-ins-act-sec' data-pm-tab='timeline'>Buka di Timeline</button></div>`}`;
  }

  function render(p,keepScroll){
    const view=$('#view');if(!view)return;
    if(p.id!==lastPid){
      lastPid=p.id;
      window.__pmBad=false;
      window.__pmStuck=false;
      window.__pmSheet=false;
      needAutoScroll=true;
    }
    const data=buildStages(p);
    const doneStages=data.stages.filter(s=>s.state==='done').length;
    const waitStages=data.stages.filter(s=>s.state==='open'||s.state==='locked'||s.state==='pend').length;
    const projDone=data.stages.length>0&&data.prog>=100;

    let emptySdlcNum=selEmptySdlcByPid[p.id]||0;
    let activeId=selStageByPid[p.id];
    if(!emptySdlcNum&&!data.stages.some(s=>s.id===activeId)){
      const isMobRoom=window.matchMedia&&window.matchMedia('(max-width:760px)').matches;
      const pick=(isMobRoom?(data.stages.find(s=>s.state==='prog')||data.stages.find(s=>s.state==='late')):data.stages.find(s=>s.state==='late')||data.stages.find(s=>s.state==='prog'))||data.stages.find(s=>s.state==='pend')||data.stages.find(s=>s.state==='open')||data.stages[0];
      activeId=pick?pick.id:'';
      selStageByPid[p.id]=activeId;
    }
    const activeStage=emptySdlcNum?null:(data.stages.find(s=>s.id===activeId)||null);

    const roomGroups=groupStagesToRooms(data.stages);
    const slottedStages=roomGroups.map(pickPrimaryStage);
    const slotIdxOfStage=activeStage?roomGroups.findIndex(g=>g.some(x=>x.id===activeStage.id)):-1;

    const here=data.stages.find(s=>s.state==='prog')||data.stages.find(s=>s.state==='late');
    const bad=s=>s&&(s.state==='late'||s.risks.length);

    const roomOverlays=ROOM_SLOTS.map((slotDef,i)=>{
      const st=slottedStages[i]||null;
      const inRoom=roomGroups[i].some(x=>x.id===activeId)&&!emptySdlcNum;
      const isHere=!!(here&&roomGroups[i].includes(here));
      const h=renderRoomOverlay(slotDef,st,inRoom,emptySdlcNum===slotDef.sdlc.num,0,roomGroups[i],isHere);
      return `<div class='pm-slot${window.__pmBad&&!roomGroups[i].some(bad)?' is-dim':''}'>${h}</div>`;
    }).join('');

    const legendHTML=`<div class='pm-legend' aria-label='Legenda peta'>
      <span><i class='is-done'></i>Selesai</span>
      <span><i class='is-prog'></i>Aktif</span>
      <span><i class='is-wait'></i>Menunggu</span>
      <span><i class='is-late'></i>Terlambat</span>
    </div>`;

    const dioramaHTML=data.stages.length
      ?`<div class='pm-dio-scroll'>
          <div class='pm-map-wrap'>
            <img class='pm-map-img' src='peta-hq.webp' srcset='peta-2x.webp 2752w, peta-hq.webp 4128w' sizes='(max-width:760px) 660px, 100vw' alt='Peta diorama kantor 3D clay SDLC proyek ${safeEsc(p.name)}' draggable='false'>
            ${ROOM_SHAPE.map((shape,n)=>roomGroups[n].length?'':`<img class='pm-map-img pm-room-off' src='peta-hq.webp' srcset='peta-2x.webp 2752w, peta-hq.webp 4128w' sizes='(max-width:760px) 660px, 100vw' alt='' aria-hidden='true' draggable='false' style='clip-path:polygon(${shape})'>`).join('')}
            ${LOCKS.map(L=>{const buka=roomGroups[L.room].some(x=>x.state!=='open'&&x.state!=='locked');
              return `<img class='pm-lock' src='pm-lock-${buka?'buka':'tutup'}-${L.room+1}.webp' alt='${buka?'Gembok terbuka':'Gembok terkunci'}, ruang ${L.room+1}' draggable='false' style='left:${L.left}%;top:${buka?L.topBuka:L.top}%;width:${L.width}%'>`}).join('')}
            ${renderCorridorWalkers(slottedStages)}
            ${roomOverlays}
            ${Object.entries(DESK_FRONT).map(([n,shape])=>roomGroups[n].length?`<img class='pm-map-img pm-desk-front' src='peta-hq.webp' srcset='peta-2x.webp 2752w, peta-hq.webp 4128w' sizes='(max-width:760px) 660px, 100vw' alt='' aria-hidden='true' draggable='false' style='clip-path:polygon(${shape})'>`:'').join('')}
            ${renderRiskBoulder(data.risks,roomGroups)}
            <div class='pm-lounge-tag' style='left:${LOUNGE_POS.x}%;top:${LOUNGE_POS.y}%' aria-label='Piala fase disetujui'>
              <span>🏆</span><b>${doneStages}/${data.stages.length}</b><small>fase disetujui</small>
            </div>
          </div>
        </div>
        ${legendHTML}
        <div class='pm-dio-hint'>Ketuk ruangan di peta untuk melihat detail.</div>`
      :`<div class='pm-empty'>
          <div class='pm-empty-ic lg' aria-hidden='true'><svg width='34' height='34' viewBox='0 0 24 24' fill='none' stroke='#1D4ED8' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><polygon points='12 2 2 7 12 12 22 7 12 2'/><polyline points='2 17 12 22 22 17'/><polyline points='2 12 12 17 22 12'/></svg></div>
          <h3>Peta SDLC siap diisi</h3>
          <p>Tambahkan fase dan aktivitas di tab <b>Timeline</b> untuk mengisi ruang Perencanaan, Desain, Implementasi, Pengujian, dan Deployment.</p>
          <button type='button' class='btn' data-pm-tab='timeline'>Buka Timeline</button>
        </div>`;

    // Hierarki SDLC kiri — tampilkan selalu urutan SDLC 1–5 yang jelas & bisa diklik
    const treeHTML=`<ul class='pm-tree'>${SDLC_META.map((meta,idx)=>{
        const g=roomGroups[idx]||[];
        if(!g.length){
          return `<li><button type='button' class='pm-tree-item is-empty${emptySdlcNum===meta.num?' is-sel':''}' data-pm-sdlc='${meta.num}'>
            <span class='pm-ti-ic' aria-hidden='true'>${meta.num}</span>
            <span class='pm-ti-txt'><strong>${meta.name}</strong><small>Belum ada fase</small></span>
          </button></li>`;
        }
        const s=pickPrimaryStage(g);
        const icon=s.state==='done'?'✓':s.state==='late'?'!':s.state==='prog'?'▸':s.state==='pend'?'◷':s.state==='locked'?'🔒':'•';
        const more=g.length>1?` · +${g.length-1} sub`:'';
        const isTreeSel=g.some(x=>x.id===activeId)&&!emptySdlcNum;
        const doneSub=s.kind==='child'?s.sub:(s.total?`${s.done}/${s.total} selesai · `:'');
        const gRiskN=new Set(g.flatMap(x=>(x&&Array.isArray(x.risks)?x.risks.map(r=>r.id):[]))).size;
        const gRiskTxt=gRiskN?` · ⚠ ${gRiskN} risiko`:'';
        const subMeta=(s.kind==='child'?`${s.pct}% · ${doneSub}`:`${s.pct}% · ${doneSub}${STATE_LABEL[s.state]||'Menunggu'}${more}`)+gRiskTxt;
        return `<li class='${window.__pmBad&&!g.some(bad)?'is-dim':''}'><button type='button' class='pm-tree-item ${s.state}${isTreeSel?' is-sel':''}' data-pm-stage='${safeEsc(s.id)}'${isTreeSel?" aria-current='true'":''}>
          <span class='pm-ti-ic' aria-hidden='true'>${icon}</span>
          <span class='pm-ti-txt'><strong>${meta.num}. ${safeEsc(s.title)}</strong><small>${safeEsc(subMeta)}</small></span>
        </button></li>`;
      }).join('')}</ul>`;

    const msHTML=data.milestones.length
      ?`<ul class='pm-ms-list'>${data.milestones.slice(0,4).map(ms=>{
          const msLate=!ms.done&&Number.isFinite(ms.end)&&ms.end<today;
          const msDt=Number.isFinite(ms.end)?fmtShort(ms.end):'';
          return `<li>
          <button type='button' class='pm-ms-row${ms.done?' is-done':''}' ${ms.pid===p.id?`data-pm-task='${safeEsc(ms.t.id)}'`:`data-pdopen='${safeEsc(ms.pid)}'`}>
            <span class='pm-ms-mark'>${ms.done?'✓':'◆'}</span>
            <span class='pm-ms-nm'>${safeEsc(ms.label)}</span>
            ${ms.done?`<small class='pm-ms-st'>Selesai</small>`:(msDt?`<small class='pm-ms-dt${msLate?' is-late':''}'>${msLate?'! ':''}${safeEsc(msDt)}</small>`:'')}
          </button>
        </li>`;
        }).join('')}</ul>${data.milestones.length>4?`<p class='pm-ins-more'>+${data.milestones.length-4} milestone lainnya · <button type='button' class='pm-lnk' data-pm-tab='timeline'>Lihat di Timeline</button></p>`:''}`
      :`<p class='pm-ins-more'>Belum ada milestone.</p>`;

    const allRiskHTML=data.risks.length
      ?`<ul class='pm-risk-list'>${data.risks.slice(0,3).map(r=>{
        const imp=(typeof RK_I!=='undefined'&&RK_I[r.i])?RK_I[r.i][0]:'Sedang';
        return `<li><button type='button' class='pm-risk-row${r.i==='tinggi'?' is-high':''}' data-pm-risk='${safeEsc(r.id)}'><span>${safeEsc(r.t)}</span><small>${safeEsc(imp)}</small></button></li>`;
      }).join('')}</ul>${data.risks.length>3?`<p class='pm-ins-more'>+${data.risks.length-3} risiko lainnya · <button type='button' class='pm-lnk' data-pm-tab='risk'>Lihat semua</button></p>`:''}`
      :`<p class='pm-ins-more'>Tidak ada risiko terbuka.</p>`;

    const dgActs=!LOCKED()?`<button type='button' class='dg-btn' data-dg-quick='${safeEsc(p.id)}' title='Salin ringkasan mingguan siap tempel ke WhatsApp/Email/Teams'><svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect width='14' height='14' x='8' y='8' rx='2'/><path d='M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'/></svg><span>Salin ringkasan</span></button><button type='button' class='dg-prev-btn' data-dg-prev='${safeEsc(p.id)}' title='Pratinjau &amp; pilih format ringkasan'>Pratinjau</button>`:'';

    const ids=[p.projectId&&'ID: '+p.projectId,p.crId&&'CR: '+p.crId,p.prio&&'Prioritas: '+p.prio,p.pic&&'PIC: '+p.pic,p.key&&'Key: '+p.key].filter(Boolean);
    const parRef=typeof parentOf==='function'?parentOf(p):null;
    const pSt=typeof pstats==='function'&&!data.isParent?pstats(p):null;
    const schedHTML=(typeof bnBdg==='function'&&pSt)?`<span class='mut pm-sched'>Jadwal: ${bnBdg(pSt)}</span>`:'';
    const pStat=(typeof projectStatusBadge==='function')?projectStatusBadge(p):'';
    const pBarCol=data.lateTasks>0?'#C9372C':projDone?'var(--done)':'var(--accent)';
    const allLeaf=data.isParent
      ?((typeof childrenOf==='function'?childrenOf(p):[]).filter(c=>!(typeof LK!=='undefined'&&LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok)).flatMap(c=>S.tasks.filter(t=>t.pid===c.id&&t.type!=='phase')))
      :(typeof tasks==='function'?tasks().filter(t=>t.type!=='phase'):[]);
    const soonCnt=allLeaf.filter(t=>t.stat!=='done'&&Number.isFinite(pd(t.end))&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY).length;
    const extraNotes=[p.desc&&safeEsc(p.desc),p.notes&&`<b>Catatan:</b> ${safeEsc(p.notes)}`].filter(Boolean).join('<br>');
    const headTitle=data.isParent?'Peta Parent Project':parRef?'Peta Child Project':'Peta proyek';
    const activeStages=data.stages.filter(s=>s.state==='prog').length;
    const lateStages=data.stages.filter(s=>s.state==='late').length;
    const badCount=data.stages.filter(bad).length;
    if(!badCount)window.__pmBad=false;
    const tbParts=[
      `${doneStages}/${data.stages.length} fase disetujui`,
      activeStages?`${activeStages} fase aktif`:'',
      waitStages?`${waitStages} fase menunggu`:'',
      lateStages?`<button type='button' class='pm-tb-late is-btn' data-pm-jump-late title='Loncat ke fase terlambat pertama'>${lateStages} fase terlambat (${data.lateTasks} aktivitas)</button>`:(data.lateTasks?`<button type='button' class='pm-tb-late is-btn' data-pm-jump-late title='Loncat ke fase terlambat pertama'>${data.lateTasks} aktivitas terlambat</button>`:'')
    ].filter(Boolean);
    const tbMeta=tbParts.join(' · ');

    const paused=isPaused();
    const unlinkedBadge=(data.unlinkedRisks&&data.unlinkedRisks.length)?` <span class='pm-unlinked-pill' title='Risiko belum terhubung ke fase'>${data.unlinkedRisks.length} umum</span>`:'';
    const petaLama=[...view.querySelectorAll('img.pm-map-img')];
    /* Render ulang di tempat: pertahankan banner Cala dan posisi gulir supaya peta tidak melompat */
    const diPeta=view.querySelector('.pm-wrap'),banner=diPeta&&diPeta.querySelector(':scope > .mk-buddy');
    const gulirView=view.scrollTop,gulirHal=window.scrollY;
    view.innerHTML=`<div class='dash pm-wrap${paused?' is-paused':''}'>
      <section class='ov-strip pm-strip'>
        <div class='ov-strip-h'>
          <div class='ov-head-l'>
            <h3>${headTitle}</h3>
            <div class='ov-meta'>${parRef?`<span class='ov-tag ov-induk'>Induk: ${safeEsc(parRef.name)}</span>`:''}${ids.map(x=>`<span class='ov-tag'>${safeEsc(x)}</span>`).join('')}${pStat}${schedHTML}</div>
          </div>
          <div class='ov-head-acts'>${toggleHTML()}${dgActs}</div>
        </div>
        <div class='ov-grid'>
          <div class='ov-item'><small>Menunggu</small><b>${waitStages} fase</b></div>
          <div class='ov-item'><small>Disetujui</small><b class='${doneStages===data.stages.length&&data.stages.length>0?'pm-ov-done':''}'>${doneStages}/${data.stages.length} fase</b></div>
          <div class='ov-item'><small>PIC proyek</small><b>${safeEsc(p.pic||'–')}</b></div>
          <div class='ov-item'><small>Risiko &amp; isu terbuka</small><b><button type='button' class='pm-ov-lnk' data-pm-tab='risk'>${data.risks.length} terbuka</button></b></div>
        </div>
        ${extraNotes?`<div class='ov-desc'>${extraNotes}</div>`:''}
      </section>
      <div class='kpis' role='region' aria-label='Ringkasan Peta Proyek'>
        <div class='kpi'><small>Persentase selesai</small><strong>${data.prog}%</strong><div class='pbar'><i style='width:${data.prog}%;background:${pBarCol}'></i></div><span class='kpi-note'>${data.doneCount} dari ${data.totalTasks} selesai</span></div>
        <div class='kpi'><small>Total aktivitas</small><strong>${data.totalTasks}</strong></div>
        <div class='kpi${data.lateTasks?' bad':''}'><small>Terlambat</small><strong>${data.lateTasks}</strong></div>
        <div class='kpi'><small>Jatuh tempo 7 hari</small><strong>${soonCnt}</strong></div>
      </div>

      <div class='pm-toolbar' role='toolbar' aria-label='Kontrol tampilan Peta Proyek'>
        <span class='pm-tb-info'>Alur SDLC · ${tbMeta}</span>
        <div class='pm-tb-acts'>
          <button type='button' class='pm-filter-chip' data-pm-pause aria-pressed='${paused}' title='Hentikan sementara animasi untuk menghemat baterai'>${paused?'Lanjutkan animasi':'Jeda animasi'}</button>
          <button type='button' class='pm-filter-chip' data-pm-filter aria-pressed='${!!window.__pmBad}'${badCount?'':` disabled title='Tidak ada tahap bermasalah'`}>Hanya bermasalah (${badCount})</button>
        </div>
      </div>

      <div class='pm-stage-3${window.__pmSheet?' is-sheet-open':''}'>
        <aside class='pm-rail-l' aria-label='Alur SDLC'>
          <div class='pm-rcard pm-sdlc-card'>
            <div class='pm-panel-h'><h4>TAHAP SDLC</h4><span>${roomGroups.filter(g=>g.length).length}/5 ruang</span></div>
            ${treeHTML}
            <div class='pm-rail-legend' aria-label='Arti warna'><span><i class='is-ok'></i>Selesai</span><span><i class='is-act'></i>Aktif</span><span><i class='is-wait'></i>Menunggu</span><span><i class='is-late'></i>Terlambat</span></div>
          </div>
        </aside>

        <section class='pm-dio-card' aria-label='Peta diorama kantor SDLC'>
          ${dioramaHTML}
        </section>

        <div class='pm-sheet-backdrop' data-pm-sheet-close aria-hidden='true'></div>
        <aside class='pm-rail-r' aria-label='Detail tahap'>
          <div class='pm-rcard pm-sheet-card'><button type='button' class='gs-esc pm-sheet-close' data-pm-sheet-close aria-label='Tutup detail ruang (Esc)' title='Tutup (Esc)'>Esc</button>${renderInspector(p,data,activeStage,emptySdlcNum,slotIdxOfStage,roomGroups[slotIdxOfStage]||[])}</div>
        </aside>
      </div>

      <div class='pm-bottom-2' aria-label='Milestone dan risiko proyek'>
        <div class='pm-rcard pm-ms-card'>
          <div class='pm-panel-h'><h4>MILESTONE</h4><span>${data.milestones.filter(m=>m.done).length}/${data.milestones.length}</span></div>
          ${msHTML}
        </div>
        <div class='pm-rcard pm-risk-card'>
          <div class='pm-panel-h'><h4>RISIKO &amp; ISU${unlinkedBadge}</h4><button type='button' class='pm-lnk' data-pm-tab='risk'>${data.risks.length?'Semua':'+ Tambah'}</button></div>
          ${allRiskHTML}
        </div>
      </div>
    </div>`;
    /* Pakai lagi gambar peta yang sudah ter-decode, supaya background tidak berkedip saat render ulang */
    view.querySelectorAll('img.pm-map-img').forEach(baru=>{
      const lama=petaLama.shift();
      if(!lama)return;
      lama.className=baru.className;lama.style.cssText=baru.style.cssText;
      baru.replaceWith(lama);
    });
    acakKarakter(view);
    urutkanKedalaman(view);
    if(diPeta){
      const kpi=view.querySelector('.pm-wrap > .kpis');
      if(banner&&kpi)kpi.before(banner);
      view.scrollTop=gulirView;
      if(window.scrollY!==gulirHal)window.scrollTo(0,gulirHal);
    }
    if(needAutoScroll&&!keepScroll){
      needAutoScroll=false;
      const sc=view.querySelector('.pm-dio-scroll');
      const targetSlot=slotIdxOfStage>=0?slotIdxOfStage:slottedStages.findIndex(s=>s&&(s.state==='late'||s.state==='prog'));
      if(sc&&sc.scrollWidth>sc.clientWidth+12&&targetSlot>=0&&ROOM_SLOTS[targetSlot]){
        const def=ROOM_SLOTS[targetSlot];
        const centerPct=(def.hit.l+def.hit.w/2)/100;
        const targetX=Math.max(0,Math.round(sc.scrollWidth*centerPct-sc.clientWidth/2));
        requestAnimationFrame(()=>{try{sc.scrollTo({left:targetX,behavior:'smooth'})}catch(_){sc.scrollLeft=targetX}});
      }
    }
  }

  function bind(){
    const view=document.getElementById('view');
    if(!view||view.__pmBound)return;
    view.__pmBound=1;

    document.addEventListener('click',e=>{
      const mBtn=e.target.closest&&e.target.closest('[data-ovmode]');
      if(mBtn){setMode(mBtn.dataset.ovmode);return}
      if(e.target.closest&&e.target.closest('[data-pm-pause]')){togglePause();return}
      if(e.target.closest&&e.target.closest('[data-pm-jump-late]')){
        const p=proj();if(!p)return;
        const data=buildStages(p);
        const lateSt=data.stages.find(s=>s.state==='late');
        if(lateSt){selEmptySdlcByPid[p.id]=0;selStageByPid[p.id]=lateSt.id;window.__pmSheet=true;needAutoScroll=true;render(p);}
        return;
      }
      const ap=e.target.closest&&e.target.closest('[data-pm-add-phase]');
      if(ap){
        const phName=ap.dataset.pmAddPhase||'';
        if(typeof openTask==='function'){
          openTask();
          const ft=document.getElementById('fType');
          const fi=document.getElementById('fTitle');
          if(ft){ft.value='phase';if(typeof syncMsToggle==='function')syncMsToggle();if(typeof syncFields==='function')syncFields();}
          if(fi){fi.value=phName;fi.focus();if(fi.select)fi.select();}
        }else{S.view='timeline';if(typeof window.render==='function')window.render();}
        return;
      }
      const rk=e.target.closest&&e.target.closest('[data-pm-risk]');
      if(rk){
        e.stopPropagation();
        if(typeof openRisk==='function')openRisk(rk.dataset.pmRisk);
        else{S.view='risk';if(typeof window.render==='function')window.render();}
        return;
      }
      if(e.target.closest&&e.target.closest('[data-pm-unstuck]')){window.__pmStuck=false;const p=proj();if(p)render(p,true);return}
      if(e.target.closest&&e.target.closest('[data-pm-filter]')){const btn=e.target.closest('[data-pm-filter]');if(btn.disabled)return;window.__pmBad=!window.__pmBad;const p=proj();if(p)render(p,true);return}
      const sc=e.target.closest&&e.target.closest('[data-pm-sheet-close]');
      if(sc){window.__pmSheet=false;const p=proj();if(p)render(p,true);return}
      const eAdd=e.target.closest&&e.target.closest('.pm-room-empty');
      if(eAdd&&!LOCKED()){
        e.preventDefault();
        const meta=SDLC_META.find(m=>String(m.num)===eAdd.dataset.pmSdlc);
        if(typeof openTask==='function'){
          openTask();
          const ft=document.getElementById('fType'),fi=document.getElementById('fTitle');
          if(ft){ft.value='phase';if(typeof syncMsToggle==='function')syncMsToggle();if(typeof syncFields==='function')syncFields();}
          if(fi){fi.value=meta?meta.name:'';fi.focus();if(fi.select)fi.select();}
        }
        return;
      }
      const em=e.target.closest&&e.target.closest('[data-pm-sdlc]');
      if(em){
        window.__pmSheet=true;
        const p=proj();if(!p)return;
        const num=parseInt(em.dataset.pmSdlc,10);
        if(Number.isFinite(num)){
          selEmptySdlcByPid[p.id]=num;
          render(p);
        }
        return;
      }
      const st=e.target.closest&&e.target.closest('[data-pm-stage]');
      if(st){
        const fromTree=!!e.target.closest('.pm-tree-item');
        window.__pmStuck=!!e.target.closest('.pm-q-person.is-rush');
        const p=proj();if(!p)return;
        const id=st.dataset.pmStage;
        const isMobTap=window.matchMedia&&window.matchMedia('(max-width:760px)').matches;
        const wasSel=selStageByPid[p.id]===id&&!selEmptySdlcByPid[p.id];
        window.__pmSheet=fromTree||!isMobTap||wasSel;
        selEmptySdlcByPid[p.id]=0;
        selStageByPid[p.id]=id;
        if(fromTree)needAutoScroll=true;
        render(p,!fromTree);
        return;
      }
      const tk=e.target.closest&&e.target.closest('[data-pm-task]');
      if(tk&&typeof openTask==='function'){openTask(tk.dataset.pmTask);return}
      const tb=e.target.closest&&e.target.closest('[data-pm-tab]');
      if(tb){
        S.view=tb.dataset.pmTab;
        if(typeof window.render==='function')window.render();
        return;
      }
    });

    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&window.__pmSheet){
        window.__pmSheet=false;
        if(window.innerWidth<=760){const p=proj();if(p)render(p,true);}
        return;
      }
      if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&getMode()==='peta'){
        const tg=e.target;
        const inField=tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName||'');
        const inMap=tg&&tg.closest&&tg.closest('.pm-wrap');
        if(!inField&&inMap&&!document.querySelector('.ov.on')){
          e.preventDefault();
          const p=proj();if(!p)return;
          const dir=e.key==='ArrowRight'?1:-1;
          const data=buildStages(p);
          const groups=groupStagesToRooms(data.stages);
          const curEmpty=selEmptySdlcByPid[p.id]||0;
          let curIdx=curEmpty?curEmpty-1:groups.findIndex(g=>g.some(x=>x.id===selStageByPid[p.id]));
          if(curIdx<0)curIdx=0;
          const nextIdx=(curIdx+dir+5)%5;
          const g=groups[nextIdx]||[];
          if(g.length){const pick=pickPrimaryStage(g);selEmptySdlcByPid[p.id]=0;selStageByPid[p.id]=pick.id;}
          else{selEmptySdlcByPid[p.id]=nextIdx+1;}
          needAutoScroll=true;
          render(p);
          return;
        }
      }
      if(e.key!=='Enter'&&e.key!==' ')return;
      const rk=e.target.closest&&e.target.closest('[data-pm-risk]');
      if(rk){
        e.preventDefault();
        if(typeof openRisk==='function')openRisk(rk.dataset.pmRisk);
        else{S.view='risk';if(typeof window.render==='function')window.render();}
        return;
      }
      const em=e.target.closest&&e.target.closest('[data-pm-sdlc]');
      if(em){
        window.__pmSheet=true;
        e.preventDefault();
        const p=proj();if(!p)return;
        selEmptySdlcByPid[p.id]=parseInt(em.dataset.pmSdlc,10)||0;
        render(p);
        return;
      }
      const st=e.target.closest&&e.target.closest('[data-pm-stage]');
      if(!st)return;
      window.__pmSheet=true;
      e.preventDefault();
      const p=proj();if(!p)return;
      selEmptySdlcByPid[p.id]=0;
      selStageByPid[p.id]=st.dataset.pmStage;
      render(p);
    });
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);
  else bind();

  /* Mobile: kartu ruang digeser otomatis agar tidak keluar dari tepi peta */
  function clampPmCards(){
    if(!(window.matchMedia&&window.matchMedia('(max-width:760px)').matches))return;
    const mapEl=document.querySelector('.pm-map-wrap');
    if(!mapEl)return;
    const mr=mapEl.getBoundingClientRect();
    document.querySelectorAll('.pm-top-card').forEach(c=>{
      c.style.translate='';
      const r=c.getBoundingClientRect();
      let dx=0,dy=0;
      if(r.left<mr.left+6)dx=mr.left+6-r.left;
      else if(r.right>mr.right-6)dx=mr.right-6-r.right;
      if(r.top<mr.top+4)dy=mr.top+4-r.top;
      if(dx||dy)c.style.translate=dx+'px '+dy+'px';
    });
  }
  let clampT=null;
  const clampObs=new MutationObserver(()=>{clearTimeout(clampT);clampT=setTimeout(clampPmCards,30)});
  function bindClamp(){
    const v=document.getElementById('view');
    if(v)clampObs.observe(v,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',()=>{clearTimeout(clampT);clampT=setTimeout(clampPmCards,60)});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindClamp);
  else bindClamp();

  window.RencalaPeta={getMode,setMode,toggleHTML,render};
})();
