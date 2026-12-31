function addTimelineSlide(pres,P,opts){
  const D=864e5,MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],MONF=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],u=t=>new Date(t),pad=n=>String(n).padStart(2,'0');
  const dm=t=>pad(u(t).getUTCDate())+'/'+pad(u(t).getUTCMonth()+1)+'/'+u(t).getUTCFullYear();
  const NAVY='172B4D',DEEP='0B2A5B',MUT='626F86',ACC='0C66E4',RED='C9372C',GOLD='F2A900',F='Inter',LG=P.logo&&P.logo.replace(/^data:/,''),LR=571/140;
  const NS=!!P.noStatus,GREY='B4BCCB';
  const SC={open:'8590A2',prog:'1D7AFC',pend:'E56910',done:'22A06B'},SN={open:'Open',prog:'On Progress',pend:'Pending',done:'Done'},PAL=['1D7AFC','22A06B','E56910','6E5DC6','0C8599','B7791F'];
  const T=(s,t,x,y,w,h,o)=>s.addText(t,Object.assign({x,y,w,h,margin:0,fontFace:F,valign:'middle',isTextBox:true},o));
  const B=(s,k,x,y,w,h,c,o)=>s.addShape(k,Object.assign({x,y,w,h,fill:{color:c},line:{color:c,width:0}},o));
  const L=(s,x,y,w,h,c,wd,dash)=>s.addShape('line',{x,y,w,h,line:{color:c,width:wd,dashType:dash}});
  const SH=()=>({type:'outer',color:'0B2A5B',opacity:.2,blur:3,offset:1,angle:90});
  const nd=(a,b)=>Math.round((b-a)/D)+1,tr=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
  const dur=r=>(r.hk!=null?r.hk:nd(r.s,r.e))+' hari';
  const LYT=(opts&&opts.layout)||calcTimelineLayout(P);
  const {G,list,msAll,lastMs,a,nw,HY,HH,LY,n,H,rh}=LYT;
  const hasPhRows=typeof LYT.hasPhRows==='boolean'?LYT.hasPhRows:list.some(it=>it.ph);
  const hasMsRows=typeof LYT.hasMsRows==='boolean'?LYT.hasMsRows:msAll.length>0;
  const wk=i=>a+i*7*D,wn=i=>Math.floor((u(wk(i)).getUTCDate()-1)/7)+1,mk=i=>u(wk(i)).getUTCFullYear()*12+u(wk(i)).getUTCMonth();
  const ti=Math.floor((P.today-a)/(7*D)),hasToday=!P.noToday&&ti>=0&&ti<nw;
  const LX=.45,RX=12.88,TW=RX-LX,CI=0,CN=3.1,CDu=.62,CM=.88,CS=.88,CP=0,CSt=P.noStatus?0:.98,LW=CI+CN+CDu+CM+CS+CP,GX=LX+LW,GW=TW-LW-CSt,GR=GX+GW,ww=GW/nw;
  const cI=LX,cN=cI+CI,cDu=cN+CN,cM=cDu+CDu,cS=cM+CM,cP=cS+CS;
  const fs=rh>=.28?9:rh>=.24?8.5:rh>=.2?8:7.5,fm=fs-.5,cw=fs*.0078,xo=t=>GX+(t-a)/D/(nw*7)*GW,yEnd=LY+n*rh;
  const s=pres.addSlide();s.background={color:'FFFFFF'};
  B(s,'rect',0,0,13.33,.08,ACC);
  // ---- judul
  T(s,P.kicker||'TIMELINE PROYEK',LX,.3,5,.22,{fontSize:8.5,bold:true,color:ACC,charSpacing:2});
  T(s,P.name,LX,.52,7.9,.5,{fontSize:22,bold:true,color:NAVY,fit:'shrink'});
  T(s,dm(P.min)+'  –  '+dm(P.max)+'   ·   '+nd(P.min,P.max)+' hari kalender',LX,1.02,7.9,.22,{fontSize:10.5,color:MUT});
  const lw=1.65,txPill=LG?RX-lw-.25-2.35:RX-2.35;if(LG)s.addImage({data:LG,x:RX-lw,y:.3,w:lw,h:lw/LR});
  B(s,'roundRect',txPill,.38,2.35,.36,'EAF1FE',{rectRadius:.18});
  T(s,'Target selesai  '+dm(P.max),txPill,.38,2.35,.36,{fontSize:9.5,bold:true,color:ACC,align:'center'});
  // ---- header tabel
  B(s,'rect',LX,HY,TW,HH,'F4F6FA');
  const hd=(t,x,w,al)=>T(s,t,x+(al?0:.08),HY,w-(al?0:.08),HH,{fontSize:8,bold:true,color:'44546A',align:al||'left'});
  hd('Nama aktivitas',cN,CN);hd('Durasi',cDu,CDu,'center');hd('Mulai',cM,CM,'center');hd('Selesai',cS,CS,'center');if(!NS)hd('Status',GR,CSt,'center');
  for(let i=0;i<nw;){let c=1;while(i+c<nw&&mk(i+c)===mk(i))c++;
    const x=GX+i*ww,w=c*ww,d=u(wk(i));
    const lbl=w>=1.5?MONF[d.getUTCMonth()]+' '+d.getUTCFullYear():w>=.95?MONF[d.getUTCMonth()]:w>=.4?MON[d.getUTCMonth()]:'';
    if(lbl)T(s,lbl,x,HY,w,.26,{fontSize:8.5,bold:true,color:NAVY,align:'center'});
    L(s,x,HY,0,.26,'D5DBE6',.6);i+=c}
  L(s,GX,HY+.26,GW,0,'E3E8F0',.5);
  for(let i=0;i<nw;i++){const now=hasToday&&i===ti;
    if(now)B(s,'roundRect',GX+i*ww+.02,HY+.29,ww-.04,.2,ACC,{rectRadius:.05});
    if(ww>=.12)T(s,ww>=.22?'W'+wn(i):String(wn(i)),GX+i*ww,HY+.26,ww,.26,{fontSize:ww>=.3?7.5:ww>=.22?6.5:5,bold:now,color:now?'FFFFFF':'7A879B',align:'center'})}
  // ---- grup, warna, WBS
  const info=list.map(()=>null);{const cnt=new Map();list.forEach((it,i)=>{const gi=Math.max(0,G.indexOf(it.g)),col=PAL[gi%PAL.length];let w;if(it.ph)w=String(gi+1);else{const k=(cnt.get(it.g)||0)+1;cnt.set(it.g,k);w=(gi+1)+'.'+k}info[i]={col,w}})}
  // ---- latar baris
  list.forEach((it,i)=>{const y=LY+i*rh;
    if(it.ph)B(s,'rect',LX,y,TW,rh,'F1F4F9');else if(it.r===lastMs)B(s,'rect',LX,y,TW,rh,'FFF8E1')});
  if(hasToday)B(s,'rect',GX+ti*ww,LY,ww,yEnd-LY,'E8F0FD');
  for(let i=0;i<=nw;i++){const mb=i>0&&i<nw&&mk(i)!==mk(i-1);L(s,GX+i*ww,LY,0,yEnd-LY,mb?'CBD3E1':'EEF1F6',mb?.75:.4)}
  for(let i=1;i<n;i++)L(s,LX,LY+i*rh,TW,0,'EEF1F6',.4);
  B(s,'rect',LX,LY,TW,yEnd-LY,'FFFFFF',{fill:{type:'none'},line:{color:'D5DBE6',width:.75}});
  [cDu,cM,cS].forEach(x=>L(s,x,LY,0,yEnd-LY,'E8ECF3',.5));L(s,GX,LY,0,yEnd-LY,'CBD3E1',.8);
  // ---- aksen warna grup (garis kiri)
  if(hasPhRows)G.forEach((g,gi)=>{const f=list.findIndex(it=>it.g===g);if(f<0)return;let c=0;list.forEach(it=>{if(it.g===g)c++});B(s,'rect',LX,LY+f*rh,.05,c*rh,PAL[gi%PAL.length])});
  // ---- teks tabel
  list.forEach((it,i)=>{const r=it.r,y=LY+i*rh,ph=it.ph,ms=r.type==='milestone'&&!ph,last=r===lastMs,{col,w:wbs}=info[i],st=r.stat||'open';
    const ind=ph?.08:(hasPhRows?.2:.04)+(ms?.17:0),nW=CN-ind-.06;
    if(ms){const sz=.12;B(s,'diamond',cN+(hasPhRows?.2:.08),y+rh/2-sz/2,sz,sz,NS?GREY:last?GOLD:(r.crit?RED:SC[st]))}
    T(s,tr(r.title,Math.floor(nW/(cw*(ph?1.08:1)))),cN+.08+ind,y,nW,rh,{fontSize:ph?fs+.3:fs,bold:ph||last,color:NAVY,wrap:false});
    T(s,dur(r),cDu,y,CDu,rh,{fontSize:fm,color:ph?NAVY:MUT,bold:ph,align:'center'});
    T(s,dm(r.s),cM,y,CM,rh,{fontSize:fm,color:ph?NAVY:MUT,bold:ph,align:'center'});
    T(s,dm(r.e),cS,y,CS,rh,{fontSize:fm,color:ph?NAVY:MUT,bold:ph,align:'center'});
    if(!NS){const ph2=Math.min(rh*.64,.2);B(s,'roundRect',GR+.11,y+(rh-ph2)/2,CSt-.22,ph2,SC[st],{rectRadius:ph2/2});
    T(s,SN[st],GR+.11,y+(rh-ph2)/2,CSt-.22,ph2,{fontSize:6.5,bold:true,color:'FFFFFF',align:'center'})}});
  // ---- garis hari ini
  if(hasToday){const tx=xo(P.today+D/2),pw=.95,px=Math.min(Math.max(tx-pw/2,GX),GR-pw);
    L(s,tx,LY,0,yEnd-LY,'0B1F44',1,'dash');
    B(s,'roundRect',px,HY-.25,pw,.2,'0B1F44',{rectRadius:.1});T(s,'Hari ini',px,HY-.25,pw,.2,{fontSize:7.5,bold:true,color:'FFFFFF',align:'center'});
    B(s,'triangle',tx-.05,HY-.05,.1,.05,'0B1F44',{flipV:true})}
  // ---- bar
  list.forEach((it,i)=>{const r=it.r,y=LY+i*rh,cy=y+rh/2,ph=it.ph,ms=r.type==='milestone'&&!ph,x1=xo(r.s),x2=xo(r.e+D),w=Math.max(x2-x1,.08),st=r.stat||'open',c=NS?GREY:(r.crit?RED:SC[st]);
    if(ph){const bh=.06;B(s,'rect',x1,cy-bh/2-.02,w,bh,ACC);B(s,'triangle',x1,cy+.01,.1,.08,ACC,{flipV:true});B(s,'triangle',x1+w-.1,cy+.01,.1,.08,ACC,{flipV:true})}
    else if(ms){const cx=x1+(x2-x1)/2;
      if(r===lastMs){const sz=Math.min(.24,rh*.8),hz=sz*1.75;B(s,'ellipse',cx-hz/2,cy-hz/2,hz,hz,NS?'E6E9EF':'FDE7A6');B(s,'diamond',cx-sz/2,cy-sz/2,sz,sz,NS?GREY:GOLD,{line:{color:'FFFFFF',width:1.25},shadow:SH()})}
      else{const sz=Math.max(.15,rh*.6);B(s,'diamond',cx-sz/2,cy-sz/2,sz,sz,c,{line:{color:'FFFFFF',width:1.25},shadow:SH()})}}
    else{const bh=Math.min(rh*.5,.16);B(s,'roundRect',x1,cy-bh/2,w,bh,c,{rectRadius:bh/2,shadow:SH()})}
    // baseline: kotak putus-putus, hanya sedikit lebih besar dari bar
    if(r.bs!=null&&!ph){const b1=xo(r.bs),b2=xo(r.be+D),o={fill:{type:'none'},line:{color:r.e>r.be?'C2410C':'172B4D',width:.85,dashType:'dash'}};
      if(ms){const sz=Math.max(.15,rh*.6)+.03;B(s,'diamond',b1+(b2-b1)/2-sz/2,cy-sz/2,sz,sz,'FFFFFF',o)}
      else{const bh=Math.min(rh*.5,.16)+.02;B(s,'roundRect',b1,cy-bh/2,Math.max(b2-b1,.08),bh,'FFFFFF',Object.assign({rectRadius:.03},o))}}});
  // ---- legenda
  {let lx=LX;const ly=yEnd+.14;
    const items=[];
    if(hasPhRows)items.push(['ph',ACC,'Fase',.3,.28]);
    if(hasMsRows)items.push(['dia',NAVY,'Milestone',.58,.2]);
    if(hasMsRows&&lastMs)items.push(['last',NS?GREY:GOLD,NS?'Milestone terakhir':'Milestone akhir',.98,.2]);
    if(P.crit&&!NS)items.push(['bar',RED,'Jalur kritis',.7,.28]);
    if(P.bl)items.push(['bl','172B4D','Baseline',.55,.28]);
    if(items.length&&hasToday)items.push(['now','0B1F44','Hari ini',.5,.1]);
    items.forEach(([k,c,t,w,mw])=>{
      if(k==='dot')B(s,'ellipse',lx,ly+.06,.12,.12,c);
      else if(k==='bar')B(s,'roundRect',lx,ly+.07,.28,.1,c,{rectRadius:.05});
      else if(k==='bl')B(s,'roundRect',lx,ly+.05,.28,.14,'FFFFFF',{rectRadius:.03,fill:{type:'none'},line:{color:c,width:.85,dashType:'dash'}});
      else if(k==='ph'){B(s,'rect',lx,ly+.06,.28,.06,c);B(s,'triangle',lx,ly+.11,.08,.07,c,{flipV:true});B(s,'triangle',lx+.2,ly+.11,.08,.07,c,{flipV:true})}
      else if(k==='dia')B(s,'diamond',lx+.02,ly+.04,.16,.16,c);
      else if(k==='last'){B(s,'ellipse',lx-.02,ly,.24,.24,'FDE7A6');B(s,'diamond',lx+.03,ly+.05,.14,.14,c)}
      else L(s,lx+.05,ly+.01,0,.22,c,1,'dash');
      T(s,t,lx+mw+.08,ly,w+.1,.24,{fontSize:8,color:'333F55',wrap:false});lx+=mw+.08+w+.2})}
  // ---- footer
  L(s,LX,H-.4,TW,0,'E3E8F0',.5);
  T(s,'Data per '+dm(P.today)+'  ·  Durasi dalam hari kerja',LX,H-.36,8,.24,{fontSize:7.5,color:MUT});
  if(opts&&opts.pageLabel&&opts.pageLabel!=='1')T(s,opts.pageLabel,11.9,H-.36,.98,.24,{fontSize:7.5,color:MUT,align:'right'});
  return s;
}
function buildTimelinePPT(P){
  const pres=new PptxGenJS();pres.title='Timeline — '+P.name;pres.author='Rencala';
  const lyt=calcTimelineLayout(P);if(P.tlStyle==='report')lyt.H=7.5;
  pres.defineLayout({name:'TL',width:13.33,height:lyt.H});pres.layout='TL';
  renderTimelineSlide(pres,P,{layout:lyt,pageLabel:'1'});
  return pres;
}
function buildPPT(P,mode){
  if(mode!=='progress')return buildTimelinePPT(P);
  const pres=new PptxGenJS();pres.title='Progress — '+P.name;pres.author='Rencala';
  const lyt=calcTimelineLayout(P,{fixedMinH:true}),H=lyt.H;
  pres.defineLayout({name:'TL',width:13.33,height:H});pres.layout='TL';
  const u=t=>new Date(t),pad=n=>String(n).padStart(2,'0');
  const dm=t=>pad(u(t).getUTCDate())+'/'+pad(u(t).getUTCMonth()+1)+'/'+u(t).getUTCFullYear();
  const COL={open:'8590A2',prog:'1D7AFC',pend:'E56910',done:'22A06B'},NM={open:'Open',prog:'On Progress',pend:'Pending',done:'Done'};
  const NAVY='172B4D',DEEP='0B2A5B',MUT='626F86',ACC='0C66E4',RED='C9372C',F='Inter',LG=P.logo&&P.logo.replace(/^data:/,''),LR=571/140;
  const T=(s,t,x,y,w,h,o)=>s.addText(t,Object.assign({x,y,w,h,margin:0,fontFace:F,valign:'middle',isTextBox:true},o));
  const B=(s,k,x,y,w,h,c,o)=>s.addShape(k,Object.assign({x,y,w,h,fill:{color:c},line:{color:c,width:0}},o));
  const SH=()=>({type:'outer',color:'000000',opacity:.1,blur:8,offset:2,angle:90});
  const S=P.sum,TOT=3,unit=P.itemUnit||'aktivitas';
  const foot=(s,n,dark)=>{B(s,'rect',0,H-.08,13.33,.08,ACC);T(s,'Rencala · Data per '+dm(P.today),.4,H-.42,5,.25,{fontSize:8,color:dark?'9FB3D6':MUT});T(s,n+' / '+TOT,11.9,H-.42,1.03,.25,{fontSize:8,color:MUT,align:'right'})};
  // ---- 1. sampul
  let s=pres.addSlide();s.background={color:'FFFFFF'};
  B(s,'rect',8.4,0,4.93,H,DEEP);
  B(s,'roundRect',8.9,.7,3.9,.55,'1D7AFC',{rectRadius:.27});B(s,'roundRect',9.4,1.4,3.9,.55,ACC,{rectRadius:.27});B(s,'roundRect',8.9,2.1,2.4,.55,'5BC0F8',{rectRadius:.27});B(s,'ellipse',11.5,2.1,.55,.55,'5BC0F8');
  T(s,'PERSENTASE SELESAI',9.0,3.45,3.6,.3,{fontSize:10,bold:true,color:'9FB3D6',charSpacing:2});
  T(s,P.prog+'%',9.0,3.75,3.6,1.1,{fontSize:60,bold:true,color:'FFFFFF'});
  B(s,'roundRect',9.0,4.95,3.6,.14,'1E3F78',{rectRadius:.07});if(P.prog>0)B(s,'roundRect',9.0,4.95,Math.max(.14,3.6*P.prog/100),.14,'22A06B',{rectRadius:.07});
  [[S.n+' '+unit,'5BC0F8'],[S.late+' terlambat',S.late?'FF8F73':'22A06B'],[S.soon+' jatuh tempo 7 hari','F5A623']].forEach(([t,c],i)=>{B(s,'ellipse',9.0,5.5+i*.4,.13,.13,c);T(s,t,9.25,5.42+i*.4,3.4,.3,{fontSize:12,color:'FFFFFF'})});
  if(LG)s.addImage({data:LG,x:.7,y:.7,w:3.2,h:3.2/LR});
  T(s,P.coverKicker||'LAPORAN PROGRESS PROYEK',.7,2.75,7,.3,{fontSize:11,bold:true,color:ACC,charSpacing:3});
  T(s,P.name,.7,3.1,7.2,1.5,{fontSize:38,bold:true,color:NAVY,valign:'top',fit:'shrink'});
  B(s,'rect',.7,4.75,.9,.07,ACC);
  T(s,'Periode '+dm(P.min)+' – '+dm(P.max),.7,4.95,7,.35,{fontSize:14,color:MUT});
  B(s,'roundRect',.7,5.55,2.9,.38,'EAF1FE',{rectRadius:.19});T(s,'Data per '+dm(P.today),.7,5.55,2.9,.38,{fontSize:10,bold:true,color:ACC,align:'center'});
  foot(s,1);
  // ---- 2. ringkasan
  s=pres.addSlide();s.background={color:'F4F6FA'};
  T(s,P.sumTitle||'Ringkasan Proyek',.6,.35,7,.5,{fontSize:26,bold:true,color:NAVY});T(s,P.name,.6,.85,7,.3,{fontSize:12,color:MUT});
  if(LG)s.addImage({data:LG,x:11.2,y:.4,w:1.7,h:1.7/LR});
  [['Persentase selesai',P.prog+'%',ACC],[P.totLabel||'Total aktivitas',String(S.n),NAVY],['Terlambat',String(S.late),S.late?RED:NAVY],['Jatuh tempo 7 hari',String(S.soon),'E56910']].forEach(([l,v,c],i)=>{
    const x=.6+i*3.07;B(s,'roundRect',x,1.45,2.87,1.3,'FFFFFF',{rectRadius:.1,shadow:SH()});B(s,'rect',x,1.7,.07,.8,c);
    T(s,l,x+.3,1.58,2.4,.3,{fontSize:10,bold:true,color:MUT});T(s,v,x+.3,1.9,2.4,.7,{fontSize:32,bold:true,color:c})});
  B(s,'roundRect',.6,3.0,6.0,3.75,'FFFFFF',{rectRadius:.1,shadow:SH()});T(s,'Sebaran status',.9,3.2,5,.35,{fontSize:14,bold:true,color:NAVY});
  let bx=.9;const tot=Math.max(1,S.n);['open','prog','pend','done'].forEach(k=>{const c=S.cnt[k];if(!c)return;const w=5.4*c/tot;B(s,'rect',bx,3.75,w,.5,COL[k],{line:{color:'FFFFFF',width:1.5}});if(w>.3)T(s,String(c),bx,3.75,w,.5,{fontSize:12,bold:true,color:'FFFFFF',align:'center'});bx+=w});
  ['open','prog','pend','done'].forEach((k,i)=>{const x=.9+(i%2)*2.8,y=4.6+Math.floor(i/2)*.95;B(s,'ellipse',x,y+.07,.15,.15,COL[k]);T(s,NM[k],x+.25,y,2,.3,{fontSize:11,color:NAVY});T(s,S.cnt[k]+' '+unit+' · '+Math.round(S.cnt[k]*100/tot)+'%',x+.25,y+.3,2.4,.3,{fontSize:9,color:MUT})});
  B(s,'roundRect',6.8,3.0,5.93,3.75,'FFFFFF',{rectRadius:.1,shadow:SH()});
  if(P.showMs!==false){
    T(s,'Milestone terdekat',7.1,3.2,5,.35,{fontSize:14,bold:true,color:NAVY});
    if(!S.ms.length)T(s,'Belum ada milestone.',7.1,3.8,5,.4,{fontSize:11,color:MUT});
    S.ms.slice(0,6).forEach((m,i)=>{const y=3.75+i*.48;B(s,'diamond',7.1,y+.1,.22,.22,COL[m.stat]);T(s,m.title.length>30?m.title.slice(0,29)+'…':m.title,7.45,y,2.75,.42,{fontSize:11,bold:true,color:NAVY});T(s,dm(m.date),10.1,y,1.5,.42,{fontSize:9,color:MUT,align:'right'});B(s,'roundRect',11.7,y+.09,.85,.24,COL[m.stat],{rectRadius:.12});T(s,NM[m.stat],11.7,y+.09,.85,.24,{fontSize:7,bold:true,color:'FFFFFF',align:'center'})});
  }else{
    const upList=S.upcoming||[];
    T(s,P.upTitle||'Jatuh tempo terdekat',7.1,3.2,5,.35,{fontSize:14,bold:true,color:NAVY});
    if(!upList.length)T(s,'Semua '+unit+' sudah selesai atau belum ada tenggat.',7.1,3.8,5,.4,{fontSize:11,color:MUT});
    upList.slice(0,6).forEach((m,i)=>{const y=3.75+i*.48;B(s,'ellipse',7.13,y+.12,.16,.16,COL[m.stat]);T(s,m.title.length>32?m.title.slice(0,31)+'…':m.title,7.45,y,2.75,.42,{fontSize:10.5,bold:true,color:NAVY});T(s,dm(m.date),10.1,y,1.5,.42,{fontSize:9,color:m.date<P.today?RED:MUT,align:'right'});B(s,'roundRect',11.7,y+.09,.85,.24,COL[m.stat],{rectRadius:.12});T(s,NM[m.stat],11.7,y+.09,.85,.24,{fontSize:7,bold:true,color:'FFFFFF',align:'center'})});
  }
  foot(s,2);
  // ---- 3. timeline (sama persis dengan buildTimelinePPT)
  addTimelineSlide(pres,P,{layout:lyt,pageLabel:'3 / '+TOT});
  return pres;
}
const safeFile=nm=>((nm||'Proyek').replace(/[^\w\- ]/g,'').trim()||'Proyek');
const safeName=()=>safeFile(proj()&&proj().name);
function pptData(opts){
  const cur=proj(),root=(opts&&opts.root)||cur;if(!root)return null;
  const par=isParent(root)?root:parentOf(root);
  const scope=(opts&&opts.scope)||(par&&isParent(cur)?'consolidated':'child');
  const showPhase=opts&&typeof opts.showPhase==='boolean'?opts.showPhase:false;
  const showMs=opts&&typeof opts.showMs==='boolean'?opts.showMs:false;
  const consMode=opts&&opts.consMode==='prefix'?'prefix':'header';
  const statFilter=opts&&(opts.statFilter==='open_only'||opts.statFilter==='late')?opts.statFilter:'all';
  const matchStat=t=>statFilter==='all'?true:statFilter==='open_only'?t.stat!=='done':(t.stat!=='done'&&pd(t.end)<today);
  const fSuffix=statFilter==='late'?' - Terlambat':statFilter==='open_only'?' - Belum Selesai':'';
  const suffix=(!showPhase?' - Ringkas':'')+fSuffix;
  const buildUpcoming=items=>items.filter(x=>x.stat!=='done'&&isFinite(x.date)).sort((x,y)=>{
    const xo=x.date<today?0:1,yo=y.date<today?0:1;
    if(xo!==yo)return xo-yo;
    return xo===0?y.date-x.date:x.date-y.date;
  }).slice(0,6);
  if(par&&scope==='parent'){
    const st=parentStats(par),unlocked=st.children.filter(x=>!x.s.locked);
    const dated=unlocked.filter(x=>x.s.n>0&&isFinite(x.s.s0)&&isFinite(x.s.e0)&&(statFilter==='all'?true:statFilter==='open_only'?x.pst!=='done':x.s.st==='late'));
    if(!dated.length)return statFilter==='all'?null:{empty:true};
    const min=Math.min(...dated.map(x=>x.s.s0)),max=Math.max(...dated.map(x=>x.s.e0));
    const Rw=[];
    if(showPhase)Rw.push({title:par.name,type:'phase',l:0,s:min,e:max,p:st.prog,stat:projectStatus(par),n:null,pred:'',crit:false,bs:null,be:null,hk:workdays(min,max)});
    dated.forEach(x=>{const c=x.p,cs=x.s;Rw.push({title:`[${c.key}] ${c.name}`,type:'task',l:showPhase?1:0,s:cs.s0,e:cs.e0,p:cs.prog,stat:projectStatus(c),n:null,pred:'',crit:false,bs:null,be:null,hk:workdays(cs.s0,cs.e0)})});
    const mm=[];if(showMs)dated.forEach(x=>{tasksOf(x.p.id).filter(t=>t.type==='milestone'&&matchStat(t)).forEach(t=>mm.push({title:`[${x.p.key}] ${tr(t.title)}`,date:pd(t.end),stat:t.stat}))});
    const up=mm.filter(m=>m.date>=today).sort((x,y)=>x.date-y.date),ps=mm.filter(m=>m.date<today).sort((x,y)=>y.date-x.date);
    const upcoming=buildUpcoming(dated.map(x=>({title:`[${x.p.key}] ${x.p.name}`,date:x.s.e0,stat:x.pst})));
    const a=min-((new Date(min).getUTCDay()+6)%7)*DAY,bb=Math.max(max+(6-(new Date(max).getUTCDay()+6)%7)*DAY,a+90*DAY);
    const sum={n:dated.length,late:dated.filter(x=>x.s.st==='late').length,soon:dated.filter(x=>x.pst!=='done'&&isFinite(x.s.e0)&&x.s.e0>=today&&x.s.e0<=today+7*DAY).length,cnt:Object.fromEntries(Object.keys(ST).map(k=>[k,dated.filter(x=>x.pst===k).length])),ms:showMs?[...up,...ps].slice(0,6):[],upcoming};
    return {logo:null,name:par.name,fileBase:safeFile(par.name)+' - Parent'+suffix,kicker:'RINGKASAN PARENT PROJECT',coverKicker:'LAPORAN PROGRESS PARENT PROJECT',sumTitle:'Ringkasan Parent Project',upTitle:'Child Project mendekati tenggat',totLabel:'Total Child Project',itemUnit:'Child Project',rows:Rw,itemCount:dated.length,a,b:bb,min,max,today,prog:st.prog,sum,nms:mm.length,crit:false,bl:null,showPhase,showMs,flat:!showPhase,consMode,statFilter};
  }
  if(par&&scope==='consolidated'){
    const st=parentStats(par),kids=st.children.filter(x=>!x.s.locked);
    const useChildHead=showPhase||consMode==='header';
    const Rw=[],lvAll=[];
    kids.forEach(x=>{
      const c=x.p,cs=x.s,allC=tasksOf(c.id).sort(byOrd);
      if(!allC.length)return;
      const efC={};allC.forEach(t=>efC[t.id]=eff(t));
      const cItems=[];
      allC.forEach(t=>{
        if(t.type==='phase'){
          if(!showPhase)return;
          const phKids=allC.filter(k=>k.parent===t.id&&(showMs||k.type!=='milestone')&&matchStat(k));
          if(statFilter==='all'||phKids.length)cItems.push(t);
        }else if((showMs||t.type!=='milestone')&&matchStat(t)){
          cItems.push(t);
        }
      });
      if(!cItems.length)return;
      const cMin=Math.min(...cItems.map(t=>efC[t.id].s));
      const cMax=Math.max(...cItems.map(t=>efC[t.id].e));
      if(useChildHead){
        Rw.push({title:`[${c.key}] ${c.name}`,type:'phase',l:0,s:cMin,e:cMax,p:cs.prog,stat:projectStatus(c),n:null,pred:'',crit:false,bs:null,be:null,hk:workdays(cMin,cMax)});
      }
      cItems.forEach(t=>{
        if(t.type!=='phase')lvAll.push({t,key:c.key});
        const ttl=useChildHead?tr(t.title):`[${c.key}] ${tr(t.title)}`;
        Rw.push({title:ttl,type:t.type==='phase'?'task':t.type,l:useChildHead?1:0,s:efC[t.id].s,e:efC[t.id].e,p:efC[t.id].p,stat:t.type==='phase'?pst(t):t.stat,n:t.num,pred:t.pred||'',crit:false,bs:null,be:null,hk:t.type==='milestone'?0:workdays(efC[t.id].s,efC[t.id].e)});
      });
    });
    if(!Rw.length)return {empty:true};
    const lv=lvAll.map(x=>x.t);
    const min=Math.min(...Rw.map(r=>r.s)),max=Math.max(...Rw.map(r=>r.e)),
      a=min-((new Date(min).getUTCDay()+6)%7)*DAY,bb=Math.max(max+(6-(new Date(max).getUTCDay()+6)%7)*DAY,a+90*DAY),
      Ln=t=>Math.max(1,(pd(t.end)-pd(t.start))/DAY+1),wt=lv.reduce((x,t)=>x+Ln(t),0)||1,
      prog=lv.length?Math.round(lv.reduce((x,t)=>x+pg(t)*Ln(t),0)/wt):st.prog,
      mm=showMs?lv.filter(t=>t.type==='milestone'):[],up=mm.filter(t=>pd(t.end)>=today).sort((x,y)=>pd(x.end)-pd(y.end)),ps=mm.filter(t=>pd(t.end)<today).sort((x,y)=>pd(y.end)-pd(x.end)),
      upcoming=buildUpcoming(lvAll.filter(x=>x.t.type!=='milestone').map(x=>({title:`[${x.key}] ${tr(x.t.title)}`,date:pd(x.t.end),stat:x.t.stat}))),
      sum={n:lv.length,late:lv.filter(t=>t.stat!=='done'&&pd(t.end)<today).length,soon:lv.filter(t=>t.stat!=='done'&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY).length,cnt:Object.fromEntries(Object.keys(ST).map(k=>[k,lv.filter(t=>t.stat===k).length])),ms:showMs?[...up,...ps].slice(0,6).map(t=>({title:tr(t.title),date:pd(t.end),stat:t.stat})):[],upcoming};
    return {logo:null,name:par.name,fileBase:safeFile(par.name)+' - Konsolidasi'+suffix,kicker:'CONSOLIDATED TIMELINE',coverKicker:'LAPORAN PROGRESS KONSOLIDASI',sumTitle:'Ringkasan Proyek (Konsolidasi)',upTitle:'Aktivitas mendekati tenggat',rows:Rw,itemCount:lv.length,a,b:bb,min,max,today,prog,sum,nms:mm.length,crit:false,bl:null,showPhase,showMs,flat:!useChildHead,consMode,statFilter};
  }
  const target=par?(childrenOf(par.id).find(c=>c.id===(opts&&opts.childId))||childrenOf(par.id)[0]):root;
  if(!target)return null;
  {const lk=LK[target.id];if(lk&&lk.locked&&!lk.ok)return {lockedTarget:target}}
  const all=tasksOf(target.id).sort(byOrd);if(!all.length)return null;
  const ef={},rows=[];all.forEach(t=>ef[t.id]=eff(t));
  all.filter(t=>!t.parent||!all.some(q=>q.id===t.parent)).forEach(t=>{
    if(t.type==='phase'){
      const phKids=all.filter(k=>k.parent===t.id&&(showMs||k.type!=='milestone')&&matchStat(k));
      if(showPhase&&(statFilter==='all'||phKids.length))rows.push({t,l:0});
      phKids.forEach(k=>rows.push({t:k,l:showPhase?1:0}));
    }else if((showMs||t.type!=='milestone')&&matchStat(t)){
      rows.push({t,l:0});
    }
  });
  if(!rows.length)return {empty:true};
  const CR=S.crit?critSet(all):null,BB=(target.bls||[]).find(x=>x.id===(opts&&typeof opts.blId==='string'?opts.blId:target.bsel));
  const Rw=rows.map(({t,l})=>{const m=BB&&t.type!=='phase'&&BB.m[t.id];return{title:tr(t.title),type:t.type,l,s:ef[t.id].s,e:ef[t.id].e,p:ef[t.id].p,stat:t.type==='phase'?pst(t):t.stat,n:t.num,pred:t.pred||'',crit:!!(CR&&CR.has(t.id)),bs:m?pd(m[0]):null,be:m?pd(m[1]):null,hk:t.type==='milestone'?0:workdays(ef[t.id].s,ef[t.id].e)}});
  const min=Math.min(...Rw.map(r=>r.s)),max=Math.max(...Rw.map(r=>r.e)),
    a=min-((new Date(min).getUTCDay()+6)%7)*DAY,bb=Math.max(max+(6-(new Date(max).getUTCDay()+6)%7)*DAY,a+90*DAY),
    lv=rows.map(x=>x.t).filter(t=>t.type!=='phase'),Ln=t=>Math.max(1,(pd(t.end)-pd(t.start))/DAY+1),wt=lv.reduce((x,t)=>x+Ln(t),0)||1,
    prog=lv.length?Math.round(lv.reduce((x,t)=>x+pg(t)*Ln(t),0)/wt):0,
    mm=showMs?lv.filter(t=>t.type==='milestone'):[],up=mm.filter(t=>pd(t.end)>=today).sort((x,y)=>pd(x.end)-pd(y.end)),ps=mm.filter(t=>pd(t.end)<today).sort((x,y)=>pd(y.end)-pd(x.end)),
    upcoming=buildUpcoming(lv.filter(t=>t.type!=='milestone').map(t=>({title:tr(t.title),date:pd(t.end),stat:t.stat}))),
    sum={n:lv.length,late:lv.filter(t=>t.stat!=='done'&&pd(t.end)<today).length,soon:lv.filter(t=>t.stat!=='done'&&pd(t.end)>=today&&pd(t.end)<=today+7*DAY).length,cnt:Object.fromEntries(Object.keys(ST).map(k=>[k,lv.filter(t=>t.stat===k).length])),ms:showMs?[...up,...ps].slice(0,6).map(t=>({title:tr(t.title),date:pd(t.end),stat:t.stat})):[],upcoming};
  return {logo:null,name:target.name,fileBase:safeFile(target.name)+suffix,kicker:isChild(target)?'TIMELINE CHILD PROJECT':'TIMELINE PROYEK',upTitle:'Aktivitas mendekati tenggat',rows:Rw,itemCount:lv.length,a,b:bb,min,max,today,prog,sum,nms:mm.length,crit:!!S.crit,bl:BB&&BB.name,showPhase,showMs,flat:!showPhase,consMode,statFilter};
}
function setExpBtnBusy(busy,label){
  const b=$('#dlExport');if(!b)return;
  b.disabled=!!busy;
  let tn=[...b.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());
  if(!tn){tn=document.createTextNode('');b.appendChild(tn)}
  if(busy){if(!b.dataset.origLbl)b.dataset.origLbl=tn.nodeValue;tn.nodeValue=label||'Menyiapkan…'}
  else{tn.nodeValue=label||b.dataset.origLbl||'Ekspor PPT / PNG…';delete b.dataset.origLbl}
}
window.setExpBtnBusy=setExpBtnBusy;
async function runPpt(mode,expOpts){
  const P=pptData(expOpts);
  if(P)P.noStatus=!(expOpts&&expOpts.showStatus!==false);
  if(P)P.tlStyle=expOpts&&expOpts.tlStyle==='report'?'report':'std';
  if(!P){toast('Belum ada aktivitas terjadwal untuk diekspor.');return}
  if(P.empty){toast('Tidak ada aktivitas yang cocok dengan kriteria ekspor.');return}
  if(P.lockedTarget){toast('Proyek "'+P.lockedTarget.name+'" sedang terkunci. Buka kuncinya dulu.');return}
  setExpBtnBusy(true,'Menyiapkan PPT…');
  try{
    await loadPptx();if(typeof PptxGenJS==='undefined')throw 0;
    const pres=buildPPT(P,mode),fn=(mode==='progress'?'Progress - ':'Timeline - ')+(P.fileBase||safeName())+'.pptx',
      dl=window.claude&&claude.use?await claude.use('downloads'):null;
    if(dl)await dl.save({filename:fn,data:await pres.write({outputType:'blob'})});else await pres.writeFile({fileName:fn});
    setExpBtnBusy(false);
    toast('Berhasil diunduh: '+fn);
  }catch(e){
    setExpBtnBusy(false);
    if(!(e&&e.code==='declined'))toast('Gagal mengekspor PPT. Silakan coba lagi.');
  }
}
const EXP_PREF_KEY='rencala_exp_opts_v2';
function loadExpPrefs(){
  try{const raw=localStorage.getItem(EXP_PREF_KEY);if(!raw)return{};const p=JSON.parse(raw);return p&&typeof p==='object'?p:{}}catch(e){return{}}
}
function saveExpPrefs(){
  try{localStorage.setItem(EXP_PREF_KEY,JSON.stringify({showPhase:!!EXP.showPhase,showMs:!!EXP.showMs,showStatus:EXP.showStatus!==false,consMode:EXP.consMode==='prefix'?'prefix':'header',statFilter:EXP.statFilter==='open_only'||EXP.statFilter==='late'?EXP.statFilter:'all'}))}catch(e){}
}
const _expPref=loadExpPrefs();
let EXP={blId:null,blTarget:null,root:null,fmt:'ppt-timeline',scope:'parent',childId:'',showPhase:typeof _expPref.showPhase==='boolean'?_expPref.showPhase:false,showMs:typeof _expPref.showMs==='boolean'?_expPref.showMs:false,showStatus:_expPref.showStatus!==false,consMode:_expPref.consMode==='prefix'?'prefix':'header',statFilter:_expPref.statFilter==='open_only'||_expPref.statFilter==='late'?_expPref.statFilter:'all',detailOpen:false};
function currentExpOpts(){
  return {root:EXP.root,tlStyle:EXP.tlStyle==='report'?'report':'std',scope:EXP.scope,childId:EXP.childId,blId:typeof EXP.blId==='string'?EXP.blId:'',showPhase:!!EXP.showPhase,showMs:!!EXP.showMs,showStatus:EXP.showStatus!==false,consMode:EXP.consMode==='prefix'?'prefix':'header',statFilter:EXP.statFilter==='open_only'||EXP.statFilter==='late'?EXP.statFilter:'all'};
}
const imgType=()=>$('#expImgType')&&$('#expImgType').value==='png'?'png':'jpg';
function expBlTarget(){const root=EXP.root,par=root&&(isParent(root)?root:parentOf(root));if(!par)return root||null;const kids=childrenOf(par.id);return kids.find(c=>c.id===EXP.childId)||kids[0]||null}
function syncExpBaseline(){
  const root=EXP.root,par=root&&(isParent(root)?root:parentOf(root));
  const applies=!par||EXP.scope==='child';
  const bt=expBlTarget(),bls=applies&&bt?(bt.bls||[]):[];
  const tid=bt?bt.id:null;
  if(EXP.blTarget!==tid){EXP.blTarget=tid;EXP.blId=bt&&bt.bsel?bt.bsel:''}
  if(EXP.blId&&!bls.some(b=>b.id===EXP.blId))EXP.blId='';
  const sel=$('#expBaseline');
  if(!sel)return {name:''};
  if(!applies){
    sel.innerHTML=`<option value="">Tidak berlaku untuk Parent</option>`;
    sel.value='';sel.disabled=true;sel.title='Baseline hanya dipakai untuk satu Child Project';
    return {name:''};
  }
  sel.innerHTML=bls.length?`<option value="">Tanpa baseline</option>`+bls.map(b=>`<option value="${esc(b.id)}">${esc(b.name||'Baseline')} · ${esc(stamp(b.t))}</option>`).join(''):`<option value="">Belum ada baseline</option>`;
  sel.value=EXP.blId||'';sel.disabled=!bls.length;sel.title=bls.length?'':'Buat baseline dulu lewat menu Baseline';
  const cur=bls.find(b=>b.id===EXP.blId);
  return {name:cur?(cur.name||'Baseline'):''};
}
if($('#expTlStyle'))$('#expTlStyle').onchange=e=>{EXP.tlStyle=e.target.value;EXP.detailOpen=true;syncExportModalUI()};
if($('#expBaseline'))$('#expBaseline').onchange=e=>{EXP.blId=e.target.value;EXP.detailOpen=true;syncExportModalUI()};
function syncExportModalUI(){
  const blInfo=syncExpBaseline();
  const root=EXP.root,par=root&&(isParent(root)?root:parentOf(root)),kids=par?childrenOf(par.id):[];
  const isPdf=EXP.fmt==='pdf';
  document.querySelectorAll('#expFmts .exp-fmt').forEach(b=>b.classList.toggle('on',b.dataset.expfmt===EXP.fmt));
  if($('#expScopes'))$('#expScopes').hidden=!par;
  document.querySelectorAll('#expScopes .pr-opt').forEach(b=>{
    const sc=b.dataset.expscope;
    b.hidden=!par&&sc!=='child';
    b.classList.toggle('on',sc===EXP.scope);
  });
  const showChildSel=!!(par&&EXP.scope==='child');
  if($('#expChildWrap'))$('#expChildWrap').hidden=!showChildSel;
  if($('#expCriteria'))$('#expCriteria').hidden=isPdf;
  if($('#expImg'))$('#expImg').hidden=EXP.fmt!=='png';
  if($('#expTlWrap'))$('#expTlWrap').hidden=!(EXP.fmt==='png'||EXP.fmt==='ppt-timeline');
  if($('#expTlStyle'))$('#expTlStyle').value=EXP.tlStyle==='report'?'report':'std';
  const presetKey=(!EXP.showPhase&&!EXP.showMs)?'compact':(EXP.showPhase&&EXP.showMs)?'full':'custom';
  document.querySelectorAll('#expPresets .exp-preset').forEach(b=>b.classList.toggle('on',b.dataset.exppreset===presetKey));
  if($('#expShowPhase'))$('#expShowPhase').checked=!!EXP.showPhase;
  if($('#expShowMs'))$('#expShowMs').checked=!!EXP.showMs;
  if($('#expShowStatus'))$('#expShowStatus').checked=EXP.showStatus!==false;
  if($('#expStatFilter'))$('#expStatFilter').value=EXP.statFilter||'all';
  const showDetail=!!(EXP.detailOpen||presetKey==='custom'||EXP.statFilter!=='all');
  if($('#expDetailWrap'))$('#expDetailWrap').hidden=!showDetail;
  if($('#expDetailToggle')){
    $('#expDetailToggle').setAttribute('aria-expanded',String(showDetail));
    $('#expDetailToggle').textContent=showDetail?'Tutup detail ▴':'Atur detail ▾';
  }
  const showCons=!!(!isPdf&&par&&EXP.scope==='consolidated'&&!EXP.showPhase);
  if($('#expConsWrap'))$('#expConsWrap').hidden=!showCons;
  document.querySelectorAll('#expConsMode .exp-seg-btn').forEach(b=>b.classList.toggle('on',b.dataset.expcons===EXP.consMode));
  const fmtLabel=isPdf?'PDF (Laporan A4 Landscape)':EXP.fmt==='ppt-progress'?'PPT (Progress keseluruhan)':EXP.fmt==='png'?'Gambar Timeline ('+imgType().toUpperCase()+')':'PPT (Timeline saja)';
  let tgtLabel='–',canGo=true;
  if(!par){
    tgtLabel=root?root.name:'Proyek aktif';
  }else if(EXP.scope==='parent'){
    tgtLabel=`Parent Project "${par.name}" (ringkasan ${kids.length} Child Project)`;
    canGo=kids.length>0;
  }else if(EXP.scope==='consolidated'){
    tgtLabel=`Konsolidasi "${par.name}" (${kids.length} Child Project)`;
    canGo=kids.length>0;
  }else{
    const c=kids.find(x=>x.id===EXP.childId)||kids[0];
    tgtLabel=c?`Child Project "${c.name}" (${c.key})`:'Belum ada Child Project';
    canGo=!!c;
  }
  let critLabel='';
  if(isPdf){
    critLabel='Laporan lengkap A4 Landscape (info, progress, tabel, dan Gantt)';
  }else if(!EXP.showPhase&&!EXP.showMs){
    critLabel=showCons&&EXP.consMode==='header'?'Ringkas (header Child saja, tanpa sub-fase & milestone)':'Ringkas (hanya aktivitas)';
  }else if(EXP.showPhase&&EXP.showMs){
    critLabel='Lengkap (fase & milestone)';
  }else{
    critLabel=EXP.showPhase?'Kustom (dengan fase, tanpa milestone)':(showCons&&EXP.consMode==='header'?'Kustom (header Child & milestone)':'Kustom (tanpa fase, dengan milestone)');
  }
  const blLabel=!isPdf&&blInfo.name?' · Baseline: '+blInfo.name:'';
  const fltLabel=(!isPdf?(EXP.statFilter==='late'?' · Filter: Terlambat saja':EXP.statFilter==='open_only'?' · Filter: Belum selesai saja':''):'')+(!isPdf&&EXP.showStatus===false?' · Progres & status disembunyikan':'')+blLabel;
  let warnMsg='',countTxt='';
  if(canGo&&!isPdf){
    try{
      const prev=pptData(currentExpOpts());
      if(!prev){canGo=false;warnMsg='Belum ada aktivitas terjadwal pada cakupan ini.'}
      else if(prev.empty){canGo=false;warnMsg='Tidak ada aktivitas yang cocok dengan filter yang dipilih.'}
      else if(prev.lockedTarget){canGo=false;warnMsg=`Proyek "${prev.lockedTarget.name}" sedang terkunci.`}
      else{const unit=prev.itemUnit||'aktivitas';countTxt=` · ${prev.itemCount!=null?prev.itemCount:prev.rows.length} ${unit}`}
    }catch(e){}
  }
  if($('#expSummary'))$('#expSummary').innerHTML=`<b>Materi:</b> ${esc(fmtLabel)}<br><b>Target:</b> ${esc(tgtLabel)}<br><b>Tampilan:</b> ${esc(critLabel)}${esc(fltLabel)}${esc(countTxt)}${warnMsg?`<span class="exp-warn">${esc(warnMsg)}</span>`:''}`;
  const pdfPrev=$('#expPdfPrev');
  if(pdfPrev){pdfPrev.hidden=!isPdf;pdfPrev.disabled=!canGo}
  const go=$('#expGo');
  if(go){
    go.disabled=!canGo;
    go.textContent=isPdf?'Cetak / Simpan PDF':EXP.fmt==='png'?'Unduh '+imgType().toUpperCase():'Unduh PPT';
  }
}
function openExportModal(defaultFmt){
  const cur=proj();if(!cur)return;
  const par=isParent(cur)?cur:parentOf(cur);
  EXP.root=par||cur;
  EXP.blTarget=null;
  EXP.fmt=defaultFmt||'ppt-timeline';
  EXP.detailOpen=(EXP.showPhase!==EXP.showMs||EXP.statFilter!=='all'||defaultFmt==='png'||defaultFmt==='ppt-timeline');
  if(EXP.fmt!=='png'&&EXP.fmt!=='pdf')loadPptx().catch(()=>{});
  if(par){
    const kids=childrenOf(par.id);
    EXP.scope=isParent(cur)?'parent':'child';
    const firstUnlocked=kids.find(c=>!(LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok))||kids[0];
    EXP.childId=!isParent(cur)?cur.id:(firstUnlocked?firstUnlocked.id:'');
    if($('#expChildSel')){
      $('#expChildSel').innerHTML=kids.length?kids.map(c=>{
        const lk=LK[c.id]&&LK[c.id].locked&&!LK[c.id].ok;
        return `<option value='${c.id}'>${esc(c.name)} (${esc(c.key)})${lk?' (Terkunci)':''}</option>`;
      }).join(''):`<option value=''>Belum ada Child Project</option>`;
      if(EXP.childId)$('#expChildSel').value=EXP.childId;
    }
    if($('#expHint'))$('#expHint').textContent=`Pilih format, cakupan dari "${par.name}", dan mode tampilan.`;
  }else{
    EXP.scope='child';EXP.childId=cur.id;
    if($('#expHint'))$('#expHint').textContent=`Pilih format dan mode tampilan ekspor untuk "${cur.name}".`;
  }
  syncExportModalUI();
  closeAll();
  if($('#ovExport'))$('#ovExport').classList.add('on');
}
window.openExportModal=openExportModal;
if($('#expFmts'))$('#expFmts').onclick=e=>{const b=e.target.closest('[data-expfmt]');if(!b)return;EXP.fmt=b.dataset.expfmt;if(EXP.fmt==='png'||EXP.fmt==='ppt-timeline')EXP.detailOpen=true;if(EXP.fmt!=='png'&&EXP.fmt!=='pdf')loadPptx().catch(()=>{});syncExportModalUI()};
if($('#expScopes'))$('#expScopes').onclick=e=>{const b=e.target.closest('[data-expscope]');if(!b)return;EXP.scope=b.dataset.expscope;syncExportModalUI()};
if($('#expChildSel'))$('#expChildSel').onchange=e=>{EXP.childId=e.target.value;syncExportModalUI()};
if($('#expPresets'))$('#expPresets').onclick=e=>{
  const b=e.target.closest('[data-exppreset]');if(!b)return;
  if(b.dataset.exppreset==='full'){EXP.showPhase=true;EXP.showMs=true}
  else{EXP.showPhase=false;EXP.showMs=false}
  saveExpPrefs();syncExportModalUI();
};
if($('#expDetailToggle'))$('#expDetailToggle').onclick=()=>{EXP.detailOpen=!EXP.detailOpen;syncExportModalUI()};
if($('#expShowPhase'))$('#expShowPhase').onchange=e=>{EXP.showPhase=!!e.target.checked;EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expShowMs'))$('#expShowMs').onchange=e=>{EXP.showMs=!!e.target.checked;EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expShowStatus'))$('#expShowStatus').onchange=e=>{EXP.showStatus=!!e.target.checked;EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expStatFilter'))$('#expStatFilter').onchange=e=>{const v=e.target.value;EXP.statFilter=(v==='open_only'||v==='late')?v:'all';EXP.detailOpen=true;saveExpPrefs();syncExportModalUI()};
if($('#expConsMode'))$('#expConsMode').onclick=e=>{const b=e.target.closest('[data-expcons]');if(!b)return;EXP.consMode=b.dataset.expcons==='prefix'?'prefix':'header';saveExpPrefs();syncExportModalUI()};
if($('#expPdfPrev'))$('#expPdfPrev').onclick=()=>{openPrintModal(EXP.scope,EXP.childId)};
if($('#expGo'))$('#expGo').onclick=()=>{
  const opts=currentExpOpts();
  const fmt=EXP.fmt;
  closeAll();
  if(fmt==='pdf'){
    const html=buildPrintReport(opts.root,opts.scope,opts.childId);
    const sh=$('#rcPrintSheet');if(!sh)return;
    sh.innerHTML=html;
    document.body.classList.add('rc-printing');
    const cleanup=()=>{document.body.classList.remove('rc-printing')};
    window.addEventListener('afterprint',cleanup,{once:true});
    setTimeout(()=>{try{window.print()}catch(_){}setTimeout(cleanup,600)},40);
  }else if(fmt==='png'){if(typeof window.rcRunPng==='function')window.rcRunPng(Object.assign(opts,{imgType:imgType(),noToday:!!($('#expToday')&&!$('#expToday').checked)}))}
  else runPpt(fmt==='ppt-progress'?'progress':'timeline',opts);
};
if($('#dlExport'))$('#dlExport').onclick=()=>{loadPptx().catch(()=>{});openExportModal('ppt-timeline')};

if($('#expImgType'))$('#expImgType').onchange=()=>syncExportModalUI();

/* ===== Timeline Pelaporan: gaya Timeline MS Project (kotak waktu, batang bertumpuk berlabel, milestone di luar kotak, Mulai/Selesai, hari ini) ===== */
function addReportTimelineSlide(pres,P,opts){
  const D=864e5,MON=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],F='Inter';
  const pad=n=>String(n).padStart(2,'0'),dm=t=>{const d=new Date(t);return pad(d.getUTCDate())+'/'+pad(d.getUTCMonth()+1)+'/'+d.getUTCFullYear()};
  const sd=t=>{const d=new Date(t);return d.getUTCDate()+' '+MON[d.getUTCMonth()]},range=r=>r.s===r.e?sd(r.s):sd(r.s)+' – '+sd(r.e);
  const NAVY='172B4D',PHASE='53565A',BLUE='2E75B6',SOFT='BDD7EE',DONE='C5C9CE',RED='C9372C',TODAY='2F7D32',MUT='475569',AX='64748B',GRID='E2E8F0';
  const T=(s,t,x,y,w,h,o)=>s.addText(t,Object.assign({x,y,w,h,margin:0,fontFace:F,valign:'middle',isTextBox:true,wrap:false},o));
  const B=(s,k,x,y,w,h,c,o)=>s.addShape(k,Object.assign({x,y,w,h,fill:{color:c},line:{color:c,width:0}},o));
  const L=(s,x,y,w,h,c,wd,dash)=>s.addShape('line',{x,y,w,h,line:{color:c,width:wd,dashType:dash}});
  /* perkiraan lebar teks (inci) dan pemotongan per baris */
  const tw=(t,fs)=>t.length*fs*.0082;
  const fit=(t,w,fs,max)=>{const n=Math.max(3,Math.floor(w/(fs*.0082))),out=[];let cur='';
    String(t).split(/\s+/).forEach(wd=>{const nx=cur?cur+' '+wd:wd;if(nx.length<=n)cur=nx;else{if(cur)out.push(cur);cur=wd}});if(cur)out.push(cur);
    const cut=out.length>max;return out.slice(0,max).map((l,i)=>l.length>n||(cut&&i===max-1)?l.slice(0,n-1)+'…':l)};
  const s=pres.addSlide(); s.background={color:'FFFFFF'};
  const W=13.33,H=7.5,LX=1.3,RX=W-1.3,GW=RX-LX,ns=!!P.noStatus,today=P.today;
  const a=P.min,b=P.max+D,span=Math.max(D,b-a),xo=t=>LX+(Math.min(b,Math.max(a,t))-a)/span*GW;
  const late=r=>!ns&&r.stat!=='done'&&r.e<today;
  T(s,P.name||'Timeline',.45,.2,W-.9,.46,{fontSize:22,bold:true,color:NAVY});
  T(s,`Timeline pelaporan · Progres ${P.prog||0}%${P.bl?' · Baseline: '+P.bl:''} · Per ${dm(today)}`,.45,.68,W-.9,.26,{fontSize:11,color:MUT});

  /* milestone: keterangan besar di atas/bawah pita; baseline yang bergeser diberi panah */
  const HARI=['Min','Sen','Sel','Rab','Kam','Jum','Sab'],yy=t=>String(new Date(t).getUTCFullYear()).slice(2),long=t=>HARI[new Date(t).getUTCDay()]+', '+sd(t)+' '+yy(t);
  const DONEMS='15803D',LATE='B91C3C',EARLY='0F766E',CW=1.65,used={up:[],down:[]};
  const SIDE_MAX=2.15,showToday=!P.noToday&&today>=a&&today<b;
  if(showToday)used.down.push({cx:Math.max(LX+.34,Math.min(RX-.34,xo(today))),d:0,h:.3});
  const ms=(P.rows||[]).filter(r=>r.type==='milestone').sort((x,y)=>x.s-y.s).map((m,i)=>{
    const x=xo(m.s),cx=Math.min(W-CW/2-.05,Math.max(CW/2+.05,x));
    const moved=P.bl&&m.be!=null&&m.be!==m.e,done=!ns&&m.stat==='done';
    const head=fit((done?'✓ ':'')+m.title,CW-.1,12,2),base=moved?fit('Baseline: '+m.title,CW-.1,8.5,2):[];
    const h=head.length*.2+.2+(moved?base.length*.15+.2:0),start=moved?.34:.16;
    const at=side=>used[side].filter(u=>Math.abs(u.cx-cx)<CW-.05).sort((p,q)=>p.d-q.d).reduce((d,u)=>d<u.d+u.h+.05&&d+h+.05>u.d?u.d+u.h+.08:d,start);
    let side=i%2?'down':'up',d=at(side);const other=side==='up'?'down':'up';
    if(d>start&&at(other)<d){side=other;d=at(other)}
    const o={m,x,cx,side,d,h,head,base,moved,done};
    if(d+h>SIDE_MAX)o.d=-1;else used[side].push(o);
    return o;
  });
  const reach=k=>used[k].reduce((n,u)=>Math.max(n,u.d+u.h),0);
  const upH=Math.max(.3,reach('up')+.04),downH=Math.max(.1,reach('down')+.04);

  /* batang: satu lajur dipakai terus selama tanggalnya tidak bertabrakan; hanya yang paralel turun.
     Fase di lajur atas, aktivitas di bawahnya. Lebar label tidak ikut menentukan lajur. */
  const bars=(P.rows||[]).filter(r=>r.type!=='milestone').sort((x,y)=>(y.type==='phase')-(x.type==='phase')||x.s-y.s||x.e-y.e);
  const lanes=[];let floor=0,sawTask=false;
  const items=bars.map(r=>{
    if(r.type!=='phase'&&!sawTask){sawTask=true;floor=lanes.length}
    let i=floor;while(i<lanes.length&&!lanes[i].every(q=>r.s>q.e||r.e<q.s))i++;
    (lanes[i]=lanes[i]||[]).push(r);
    const x1=xo(r.s);return{r,i,x1,w:Math.max(.05,xo(r.e+D)-x1)};
  });
  /* label: di dalam batang bila muat utuh; kalau tidak, di ruang kosong lajur yang sama; kalau tidak ada, jadi catatan bernomor */
  const words=(t,w,fs)=>{const n=Math.floor(w/(fs*.0082)),out=[];let cur='';
    for(const wd of String(t).split(/\s+/)){if(wd.length>n)return null;const nx=cur?cur+' '+wd:wd;if(nx.length<=n)cur=nx;else{out.push(cur);cur=wd}}
    if(cur)out.push(cur);return out};
  const dates=(r,w)=>{const x=new Date(r.s),y=new Date(r.e),one=r.s!==r.e&&x.getUTCMonth()===y.getUTCMonth()&&x.getUTCFullYear()===y.getUTCFullYear()?x.getUTCDate()+'–'+sd(r.e):range(r);
    if(tw(one,7.5)<=w)return[one];
    const two=r.s===r.e?[sd(r.s)]:[sd(r.s)+' –',sd(r.e)];return two.every(l=>tw(l,7.5)<=w)?two:null};
  const notes=[];
  const place=(it,h)=>{
    const r=it.r,maxL=Math.floor((h-.04)/.155);
    for(const fs of[9,8,7]){const nm=words(r.title,it.w-.08,fs),dt=dates(r,it.w-.08);
      if(nm&&dt&&nm.length+dt.length<=maxL){it.fs=fs;it.name=nm;it.date=dt;it.inside=true;return}}
    const next=lanes[it.i].filter(q=>q.s>r.e).reduce((m,q)=>Math.min(m,xo(q.s)),W-.1),gap=next-(it.x1+it.w)-.1;
    for(const fs of[9,8]){const nm=words(r.title,gap,fs),dt=dates(r,gap);
      if(nm&&dt&&nm.length+dt.length<=maxL){it.fs=fs;it.name=nm;it.date=dt;it.gap=gap;return}}
    it.no=notes.push(`${r.title} (${range(r)})`);
  };
  const top0=1.05,footY=H-.4,MONTH=.28,TODAYH=.08,room=footY-.1-top0-upH-downH-MONTH-TODAYH-.1;
  let noteLines=[],n=0,laneH=.5;
  /* tinggi catatan memengaruhi tinggi lajur, jadi dihitung dua putaran */
  for(let pass=0;pass<2;pass++){
    const avail=room-noteLines.length*.18;
    n=Math.min(lanes.length,Math.max(1,Math.floor(avail/.3)));laneH=n?Math.min(.6,avail/n):.4;
    notes.length=0;items.forEach(it=>{delete it.inside;delete it.gap;delete it.no;if(it.i<n)place(it,laneH-.04)});
    noteLines=[];let cur='';
    notes.forEach((t,k)=>{const piece=`[${k+1}] ${t}`,nx=cur?cur+'    '+piece:piece;if(tw(nx,8.5)<=W-.9||!cur)cur=nx;else{noteLines.push(cur);cur=piece}});
    if(cur)noteLines.push(cur);
  }
  const boxH=MONTH+Math.max(1,n)*laneH+TODAYH,noteH=noteLines.length*.18;
  const spare=Math.max(0,footY-.1-top0-upH-downH-boxH-noteH),boxY=top0+spare*.45+upH,boxB=boxY+boxH;

  /* kotak waktu, bulan, Mulai/Selesai */
  s.addShape('rect',{x:LX,y:boxY,w:GW,h:boxH,fill:{color:'FFFFFF'},line:{color:AX,width:1}});
  const d0=new Date(a),months=[];
  for(let t=Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth(),1);t<b;){const d=new Date(t),nx=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);months.push({t,nx,d});t=nx}
  const step=Math.max(1,Math.ceil(months.length/14));
  months.forEach((mm,i)=>{
    const x=xo(mm.t),next=xo(mm.nx);
    if(mm.t>a){L(s,x,boxY,0,.14,AX,.75);L(s,x,boxY+MONTH,0,boxH-MONTH,GRID,.5)}
    const yr=i===0||mm.d.getUTCMonth()===0;if(i%step===0&&next-x>(yr?.75:.35))T(s,MON[mm.d.getUTCMonth()]+" '"+yy(mm.t),x+.06,boxY+.04,Math.max(.6,next-x-.08),.22,{fontSize:8,color:MUT});
  });
  [['Mulai',P.min,.1,'right'],['Selesai',P.max,RX+.1,'left']].forEach(([l,t,x,al])=>{
    const cy=boxY+boxH/2;
    T(s,l,x,cy-.2,1.1,.2,{fontSize:11,bold:true,color:NAVY,align:al});
    T(s,long(t),x,cy,1.1,.2,{fontSize:9,color:MUT,align:al});
  });

  /* batang */
  let hidden=0;
  items.forEach(it=>{
    if(it.i>=n){hidden++;return}
    const r=it.r,y=boxY+MONTH+it.i*laneH+.02,h=laneH-.04,ph=r.type==='phase';
    const c=ph?PHASE:late(r)?'F4B6B1':!ns&&r.stat==='done'?DONE:it.i%2?'DCEAF7':'A9CBEA',dark=ph;
    s.addShape('rect',{x:it.x1,y,w:it.w,h,fill:{color:c},line:{color:'FFFFFF',width:1}});
    if(it.no){const bw=Math.max(.2,it.w),bx=it.x1+it.w/2-bw/2;B(s,'rect',bx,y+h/2-.09,bw,.18,c);
      T(s,String(it.no),bx,y+h/2-.09,bw,.18,{fontSize:8,bold:true,color:dark?'FFFFFF':NAVY,align:'center'});return}
    const LH=.14,lines=[...it.name.map(l=>({l,b:true,f:it.fs})),...it.date.map(l=>({l,b:false,f:7.5}))];
    const tx=it.inside?it.x1+.04:it.x1+it.w+.06,wd=it.inside?it.w-.06:it.gap,ink=it.inside&&dark?'FFFFFF':NAVY;
    let ty=y+(h-lines.length*LH)/2;
    lines.forEach(o=>{T(s,o.l,tx,ty,wd,LH,{fontSize:o.f,bold:o.b,color:ink,align:'left'});ty+=LH});
  });
  noteLines.forEach((l,k)=>T(s,l,.45,boxB+downH+.08+k*.18,W-.9,.18,{fontSize:8.5,color:NAVY}));

  /* milestone: wajik di garis pita, panah baseline, keterangan di luar */
  ms.forEach(o=>{
    const up=o.side==='up',dir=up?-1:1,edge=up?boxY:boxY+boxH;
    const c=ns?NAVY:o.done?DONEMS:late(o.m)?LATE:o.m.stat==='done'?DONEMS:NAVY;
    if(o.moved){
      const bx=xo(o.m.be),later=o.m.e>o.m.be,ay=edge+dir*.18;
      B(s,'diamond',bx-.06,edge-.06,.12,.12,'64748B');
      L(s,bx,Math.min(edge,ay),0,.18,'94A3B8',.6);
      if(Math.abs(o.x-bx)>.05)s.addShape('line',{x:Math.min(bx,o.x),y:ay,w:Math.abs(o.x-bx),h:0,flipH:o.x<bx,line:{color:later?LATE:EARLY,width:2.5,endArrowType:'triangle'}});
    }
    if(o.d>=0){
      const far=edge+dir*o.d;
      L(s,o.x,Math.min(edge,far),0,Math.abs(far-edge),'94A3B8',.6);
      const blocks=[];
      if(o.moved){o.base.forEach(l=>blocks.push({l,h:.15,f:8.5,col:MUT}));blocks.push({l:long(o.m.be),h:.2,f:8.5,col:MUT})}
      const main=[...o.head.map(l=>({l,h:.2,f:12,col:c,b:true})),{l:long(o.m.s),h:.2,f:11,col:c,b:true}];
      let y=up?far-o.h:far;
      (up?[...main,...blocks]:[...blocks,...main]).forEach(k=>{T(s,k.l,o.cx-CW/2,y,CW,k.h,{fontSize:k.f,bold:!!k.b,color:k.col,align:'center'});y+=k.h});
    }
    B(s,'diamond',o.x-.08,edge-.08,.16,.16,'3F3F46');
  });

  /* hari ini: garis putus-putus menembus pita, labelnya di luar kotak (ruangnya sudah dipesan dari milestone) */
  if(showToday){
    const x=xo(today),fx=Math.max(LX,Math.min(RX-.68,x-.34)),edge=boxY+boxH;
    L(s,x,boxY,0,boxH+.06,TODAY,1.25,'dash');
    B(s,'rect',fx,edge+.06,.68,.2,TODAY);
    T(s,'Hari ini',fx,edge+.06,.68,.2,{fontSize:8,bold:true,color:'FFFFFF',align:'center'});
  }
  const lost=ms.filter(o=>o.lv<0).length;
  if(hidden||lost)T(s,`${hidden?hidden+' aktivitas':''}${hidden&&lost?' dan ':''}${lost?lost+' label milestone':''} tidak ditampilkan. Pakai Timeline Standar untuk daftar lengkap.`,.45,footY-.2,W-.9,.2,{fontSize:8,color:MUT});
  T(s,(ns?'Biru: aktivitas':'Biru: aktivitas · Abu: selesai · Merah muda: terlambat')+' · Abu tua: fase · ◆ milestone'+(P.bl?' · Panah merah: mundur dari baseline, hijau: lebih cepat':''),.45,footY,W-3.4,.28,{fontSize:9,color:MUT});
  T(s,'Dicetak '+dm(Date.now()),W-2.65,footY,2.2,.28,{fontSize:9,color:MUT,align:'right'});
}
function renderTimelineSlide(pres,P,opts){return P.tlStyle==='report'?addReportTimelineSlide(pres,P,opts):addTimelineSlide(pres,P,opts)}
