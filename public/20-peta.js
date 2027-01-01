/* Overview: pilihan tampilan Peta (ruangan = fase) */
(function(){
const R=[{hit:'318 340 615 205 913 345 913 590 612 692 318 545',lab:[615,215],gate:[760,565]},
{hit:'985 395 1285 258 1586 410 1586 600 1285 745 985 600',lab:[1285,245],gate:[1425,620]},
{hit:'1646 450 1945 322 2243 462 2243 660 1945 803 1646 655',lab:[1945,315],gate:[1795,680]},
{hit:'358 875 662 728 960 875 960 1070 662 1217 358 1065',lab:[560,745],gate:[803,1095]},
{hit:'1026 925 1328 778 1630 925 1630 1115 1328 1265 1026 1110',lab:[1330,760],gate:[1180,1140]}],
PATH=[[[748,618],[958,722],[1138,668]],[[1432,668],[1630,767],[1818,712]],[[1138,668],[958,722],[830,790]],[[792,1132],[1030,1250],[1188,1176]]],
SPOT=[[[500,545],[640,625],[720,545],[560,480]],[[1150,590],[1290,545],[1400,600],[1230,505]],[[1850,665],[1975,615],[2100,640],[1900,575]],[[560,1060],[690,1010],[800,1045],[620,975]],[[1190,1080],[1290,1040],[1400,1095],[1470,1030]]],
M=[[55, 94, 1, 0.61, 0.48, "peta/orang1.png"], [45, 96, -1, 0.73, 0.5, "peta/orang2.png"], [50, 92, -1, 0.6, 0.52, "peta/orang3.png"]];
const KEY='rencala.ovMode',view=document.getElementById('view'),still=matchMedia('(prefers-reduced-motion:reduce)');
let mode='ringkas',sel=null,page=0,route=null,raf=0;
try{if(localStorage.getItem(KEY)==='peta')mode='peta'}catch(_){}
const TXT={done:'Selesai',late:'Telat',lock:'Menunggu',on:'Berjalan'},COL={done:'#16794a',late:'#b52f25',lock:'#56627d',on:'#1d4ed8'};
function person([w,h,face,hip,cx,src],k){const hy=h*hip,mx=w*cx;
const part=(x,y,pw,ph)=>`<svg x="${x}" y="${y}" width="${pw}" height="${ph}" viewBox="${x} ${y} ${pw} ${ph}" preserveAspectRatio="none"><image href="${src}" width="${w}" height="${h}" preserveAspectRatio="none"/></svg>`;
const leg=(c,x,pw)=>`<g transform="translate(${mx} ${hy})"><g class="${c}"><g transform="translate(${-mx} ${-hy})">${part(x,hy-4,pw,h-hy+4)}</g></g></g>`;
return`<g class="walker" data-k="${k}" data-face="${face}" pointer-events="none"><ellipse rx="22" ry="7" fill="#1b2a55" opacity=".2"/><g class="body"><g transform="scale(1.3) translate(${-mx} ${-h+3})">${leg('legF',0,mx+1)}${leg('legB',mx-1,w-mx+1)}${part(0,0,w,hy+3)}</g></g></g>`}

function phases(){const p=proj(),all=S.tasks.filter(t=>t.pid===p.id);
  return all.filter(t=>t.type==='phase').map(ph=>({ph,k:all.filter(t=>t.parent===ph.id&&t.type!=='phase')}))}
function states(F){return F.map((f,i)=>{const n=f.k.length,done=n&&f.k.every(t=>t.stat==='done');
  if(done)return'done';
  if(f.k.some(t=>t.stat!=='done'&&pd(t.end)<today))return'late';
  const prev=i&&F[i-1].k,prevDone=!i||(prev.length&&prev.every(t=>t.stat==='done'));
  return !prevDone&&!f.k.some(t=>t.stat==='prog'||t.stat==='done')?'lock':'on'})}
function scene(F,st){
  let o=`<svg viewBox="280 150 2060 1180" role="group" aria-label="Peta fase proyek"><image href="peta/kantor.jpg" width="2576" height="1449"/>`;
  R.forEach((r,i)=>{const f=F[i];if(!f){o+=`<polygon points="${r.hit}" fill="#dfe3f7" opacity=".7"/>`;return}
    const s=st[i],[x,y]=r.lab,[gx,gy]=r.gate,name=f.ph.title.length>17?f.ph.title.slice(0,16)+'…':f.ph.title;
    o+=`<g class="room" data-room="${i}" tabindex="0" role="button" aria-pressed="${sel===i}" aria-label="${esc(f.ph.title)}, ${TXT[s]}"><polygon points="${r.hit}" fill="${s==='lock'?'#c9cde0':'transparent'}" fill-opacity=".45"/><rect class="pill" x="${x-170}" y="${y-48}" width="340" height="96" rx="26" fill="#fff" stroke="#ccd4ee" stroke-width="2"/><text x="${x}" y="${y-8}" text-anchor="middle" font-size="34" font-weight="800" fill="#17213a">${esc(name)}</text><text x="${x}" y="${y+32}" text-anchor="middle" font-size="29" font-weight="700" fill="${COL[s]}">${TXT[s]} ${f.k.length?eff(f.ph).p:0}%</text>${s==='on'?'':`<circle cx="${gx}" cy="${gy}" r="46" fill="#fff" stroke="${COL[s]}" stroke-width="7"/><text x="${gx}" y="${gy+17}" text-anchor="middle" font-size="48" font-weight="900" fill="${COL[s]}">${s==='done'?'✓':s==='late'?'!':'🔒'}</text>`}</g>`;
    if(s==='on'||s==='late')f.k.filter(t=>t.stat!=='done').slice(0,4).forEach((t,k)=>{const[px,py]=SPOT[i][k],[w,h,,,,src]=M[(i+k)%M.length];
      o+=`<g transform="translate(${px} ${py})" pointer-events="none"><ellipse rx="22" ry="7" fill="#1b2a55" opacity=".2"/><image href="${src}" x="${-w*.65}" y="${-h*1.3+4}" width="${w*1.3}" height="${h*1.3}"/></g>`})});
  const cur=st.findIndex(s=>s!=='done');route=cur>0?PATH[cur-1]:null;
  if(route)M.forEach((m,k)=>o+=person(m,k));
  return o+'</svg>'}
function walk(t){raf=0;if(!route||!view.querySelector('.walker'))return;
  view.querySelectorAll('.walker').forEach(el=>{const q=route,L=q.slice(1).map((b,i)=>Math.hypot(b[0]-q[i][0],b[1]-q[i][1])),T=L.reduce((a,b)=>a+b);
    const dist=still.matches?T*(.25+el.dataset.k*.25):(t*.07+el.dataset.k*T/3)%T;let r=dist,i=0;while(i<L.length-1&&r>L[i])r-=L[i++];
    const a=q[i],b=q[i+1],u=r/L[i],ph=still.matches?0:dist/56*Math.PI*2,sw=(1-Math.cos(ph))*18;
    el.setAttribute('transform',`translate(${a[0]+(b[0]-a[0])*u} ${a[1]+(b[1]-a[1])*u})`);
    el.style.opacity=Math.max(0,Math.min(1,dist/35,(T-dist)/35));
    el.querySelector('.body').setAttribute('transform',`scale(${(b[0]<a[0]?-1:1)*el.dataset.face} 1)`);
    el.querySelector('.legF').setAttribute('transform',`rotate(${-sw})`);el.querySelector('.legB').setAttribute('transform',`rotate(${sw})`)});
  if(!still.matches)raf=requestAnimationFrame(walk)}
function body(box){const all=phases(),pages=Math.ceil(all.length/5)||1;page=Math.min(page,pages-1);
  if(!all.length){box.innerHTML=`<p class="mut">Peta butuh fase. Tambahkan fase di tab Timeline.</p>`;return}
  const F=all.slice(page*5,page*5+5),st=states(F),old=box.querySelector('.peta-map'),sx=old?old.scrollLeft:0;
  const f=sel===null?null:F[sel];
  box.innerHTML=(pages>1?`<div class="peta-pages">${Array.from({length:pages},(_,i)=>`<button type="button" data-page="${i}" aria-pressed="${i===page}">Fase ${i*5+1}–${Math.min(all.length,i*5+5)}</button>`).join('')}</div>`:'')+`<div class="peta-map">${scene(F,st)}</div>`+(f?`<section class="ov-list-card"><div class="ov-card-h"><h3>${esc(f.ph.title)}</h3><span class="ov-card-cnt">${f.k.length}</span></div><ul>${f.k.map(t=>`<li data-pt="${esc(t.id)}" tabindex="0"><span class="ov-li-main">${esc(t.title)}</span><span class="ov-li-end">${t.stat==='done'?'Selesai':t.stat==='prog'?'Berjalan':t.stat==='pend'?'Pending':'Open'}</span></li>`).join('')||'<li class="mut">Belum ada aktivitas</li>'}</ul></section>`:'<p class="mut">Klik ruangan untuk melihat aktivitasnya.</p>');
  box.querySelector('.peta-map').scrollLeft=sx;
  if(route&&!raf)raf=requestAnimationFrame(walk)}
function mount(){const dash=view.querySelector(':scope>.dash');
  if(!dash||S.view!=='dash'||isParent(proj())||dash.querySelector(':scope>.peta-tabs'))return;
  const tabs=document.createElement('div'),box=document.createElement('div');tabs.className='peta-tabs';box.className='peta';
  const paint=()=>{dash.classList.toggle('peta-on',mode==='peta');
    tabs.innerHTML=['ringkas','peta'].map(m=>`<button type="button" data-mode="${m}" aria-pressed="${mode===m}">${m==='peta'?'Peta':'Ringkas'}</button>`).join('');
    if(mode==='peta')body(box);else box.innerHTML=''};
  const act=e=>{const q=s=>e.target.closest(s);let x;
    if(x=q('[data-mode]')){mode=x.dataset.mode;try{localStorage.setItem(KEY,mode)}catch(_){}paint()}
    else if(x=q('[data-page]')){page=+x.dataset.page;sel=null;body(box)}
    else if(x=q('[data-room]')){sel=+x.dataset.room;body(box)}
    else if(x=q('[data-pt]')){openTask(x.dataset.pt)}else return;
    e.stopPropagation()};
  tabs.onclick=box.onclick=act;box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(e)}};
  dash.prepend(tabs,box);paint()}
let last=null;
new MutationObserver(()=>{const id=S&&S.cur;if(id!==last){last=id;sel=null;page=0}mount()}).observe(view,{childList:true});
mount();
})();
