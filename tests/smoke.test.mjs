import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');

function loadStatusHelpers() {
  const src = fs.readFileSync(path.join(pub, '01-core-sync.js'), 'utf8');
  const start = src.indexOf('function rcSyncLegacyStat(');
  const end = src.indexOf('function applyAuto(');
  assert.ok(start > -1 && end > start, 'rcSyncLegacyStat/rcApplyStat must exist in 01-core-sync.js');
  const snippet = src.slice(start, end);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(snippet, ctx, { filename: '01-core-sync.js' });
  return ctx;
}

function createStore() {
  const S = { projects: [], tasks: [], cur: null };
  let seq = 0;
  const uid = () => `id_${++seq}`;

  function createProject({ name, key, color = '#1D4ED8' }) {
    const p = { id: uid(), name: name.trim(), key: key.trim().toUpperCase(), color, n: 0 };
    S.projects.push(p);
    S.cur = p.id;
    return p;
  }

  function addTask(pid, { title, type = 'task', stat = 'open', prog = 0, parent = '' }) {
    const p = S.projects.find((x) => x.id === pid);
    assert.ok(p, `project ${pid} must exist`);
    p.n = (p.n || 0) + 1;
    const ord = S.tasks.filter((t) => t.pid === pid).reduce((m, t) => Math.max(m, t.ord || 0), 0) + 1;
    const t = {
      id: uid(),
      pid,
      num: p.n,
      ord,
      type,
      title: title.trim(),
      stat,
      status: stat === 'done' ? 'done' : stat === 'prog' ? 'doing' : 'todo',
      prog,
      parent,
    };
    S.tasks.push(t);
    return t;
  }

  return { S, createProject, addTask };
}

test('alur buat proyek menambahkan proyek baru dan mengaktifkannya', () => {
  const { S, createProject } = createStore();
  const p1 = createProject({ name: 'Peluncuran Q1', key: 'lq1' });
  const p2 = createProject({ name: 'Migrasi Data', key: 'mig' });

  assert.equal(S.projects.length, 2);
  assert.equal(p1.key, 'LQ1');
  assert.equal(p2.key, 'MIG');
  assert.notEqual(p1.id, p2.id);
  assert.equal(S.cur, p2.id);
});

test('alur tambah aktivitas menaikkan nomor urut per proyek secara terpisah', () => {
  const { S, createProject, addTask } = createStore();
  const p1 = createProject({ name: 'Proyek A', key: 'PRA' });
  const p2 = createProject({ name: 'Proyek B', key: 'PRB' });

  const ph = addTask(p1.id, { title: 'Perencanaan', type: 'phase' });
  const t1 = addTask(p1.id, { title: 'Riset kebutuhan', parent: ph.id });
  const t2 = addTask(p2.id, { title: 'Setup server', stat: 'prog', prog: 40 });

  assert.equal(ph.num, 1);
  assert.equal(t1.num, 2);
  assert.equal(t1.parent, ph.id);
  assert.equal(t2.num, 1);
  assert.equal(t2.status, 'doing');
  assert.equal(S.tasks.filter((t) => t.pid === p1.id).length, 2);
  assert.equal(S.tasks.filter((t) => t.pid === p2.id).length, 1);
});

test('alur pindah status memakai rcApplyStat asli dari 01-core-sync.js', () => {
  const { rcApplyStat } = loadStatusHelpers();
  const { createProject, addTask } = createStore();
  const p = createProject({ name: 'Uji Kanban', key: 'KBN' });
  const task = addTask(p.id, { title: 'Desain UI', stat: 'open', prog: 0 });
  task.sa = 'open';

  // open -> prog
  rcApplyStat(task, 'prog');
  assert.equal(task.stat, 'prog');
  assert.equal(task.status, 'doing');
  assert.equal(task.sm, true);
  assert.equal('sa' in task, false);

  // prog -> done (otomatis 100%)
  rcApplyStat(task, 'done');
  assert.equal(task.stat, 'done');
  assert.equal(task.status, 'done');
  assert.equal(task.prog, 100);

  // done -> prog (turun ke 90%)
  rcApplyStat(task, 'prog');
  assert.equal(task.stat, 'prog');
  assert.equal(task.status, 'doing');
  assert.equal(task.prog, 90);

  // done -> open (reset progres ke 0)
  rcApplyStat(task, 'done');
  rcApplyStat(task, 'open');
  assert.equal(task.stat, 'open');
  assert.equal(task.status, 'todo');
  assert.equal(task.prog, 0);

  // milestone tidak diubah progresnya
  const ms = addTask(p.id, { title: 'Go-Live', type: 'milestone', stat: 'open', prog: 0 });
  rcApplyStat(ms, 'done');
  assert.equal(ms.stat, 'done');
  assert.equal(ms.status, 'done');
  assert.equal(ms.prog, 0);
});

test('regresi UI: label Kanban konsisten, CSS seimbang, dan PRECACHE_URLS valid', () => {
  const core = fs.readFileSync(path.join(pub, '01-core-sync.js'), 'utf8');
  assert.equal(core.includes('+ Buat aktivitas'), false, 'tombol Kanban harus "+ Aktivitas"');
  assert.ok(core.includes('+ Aktivitas'), 'tombol "+ Aktivitas" harus ada di 01-core-sync.js');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const stripped = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
  const openB = (stripped.match(/\{/g) || []).length;
  const closeB = (stripped.match(/\}/g) || []).length;
  assert.equal(openB, closeB, `CSS brace mismatch: ${openB} vs ${closeB}`);

  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  const m = sw.match(/const\s+PRECACHE_URLS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(m, 'PRECACHE_URLS must exist in sw.js');
  const urls = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
  assert.equal(urls.length, new Set(urls).size, 'PRECACHE_URLS tidak boleh duplikat');
  for (const u of urls) {
    if (u === '/' || u === './') continue;
    const rel = u.replace(/^\.\//, '').replace(/^\//, '');
    const target = rel === 'index.html' ? path.join(root, 'index.html') : path.join(pub, rel);
    assert.ok(fs.existsSync(target), `precache asset hilang: ${u}`);
  }
});

test('regresi maskot & empty state: tombol tidak menempel ke teks & popup pakai mkClose', () => {
  const mk = fs.readFileSync(path.join(pub, '15-maskot.js'), 'utf8');
  assert.equal(mk.includes("['Tutup',close]"), false, 'popup 100% harus memakai mkClose');
  assert.equal(mk.includes("['Mengerti',close]"), false, 'popup error harus memakai mkClose');
  const detachIdx = mk.indexOf("el.querySelectorAll('button').forEach(x=>acts.appendChild(x));");
  const readIdx = mk.indexOf("let judul=(h?h.textContent:el.textContent)");
  assert.ok(detachIdx > -1 && readIdx > detachIdx, 'button harus dipindah sebelum membaca el.textContent');

  const hg = fs.readFileSync(path.join(pub, '02-home-gantt.js'), 'utf8');
  assert.equal(hg.includes('</b>.<br>Tambahkan Child Project'), false, 'gunakan <h3> dan <p> agar teks tidak menempel');
  assert.ok(hg.includes('<h3>Belum ada proyek di Arsip</h3>'), 'arsip kosong harus punya state tanpa tombol Hapus filter');
});

function loadDeletionHelpers() {
  const src = fs.readFileSync(path.join(pub, '08-patches-roles.js'), 'utf8');
  const start = src.indexOf('  function parsePredTokens(');
  const end = src.indexOf('  // Kaitkan validasi siklus langsung');
  assert.ok(start > -1 && end > start, 'parsePredTokens/applyTaskDeletion must exist in 08-patches-roles.js');
  const snippet = src.slice(start, end);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(snippet, ctx, { filename: '08-patches-roles.js' });
  return ctx;
}

test('alur hapus aktivitas membersihkan referensi predecessor dan anak fase dengan aman', () => {
  const { applyTaskDeletion } = loadDeletionHelpers();
  const initial = [
    { id: 'ph1', num: 1, type: 'phase', title: 'Fase 1', parent: '' },
    { id: 't2', num: 2, type: 'task', title: 'Analisis', parent: 'ph1', pred: '' },
    { id: 't3', num: 3, type: 'task', title: 'Desain', parent: 'ph1', pred: '2' },
    { id: 't4', num: 4, type: 'task', title: 'Dev', parent: '', pred: '2, 3+1' },
  ];

  // Hapus t2: referensi predecessor "2" di t3 dan t4 dibersihkan, "3+1" tetap utuh
  const afterDelTask = applyTaskDeletion(initial, 't2', { deleteChildren: false });
  assert.equal(afterDelTask.some((t) => t.id === 't2'), false);
  assert.equal(afterDelTask.find((t) => t.id === 't3').pred, '');
  assert.equal(afterDelTask.find((t) => t.id === 't4').pred, '3+1');

  // Hapus fase tanpa hapus anak: anak dilepas dari parent
  const afterDelPhaseKeep = applyTaskDeletion(initial, 'ph1', { deleteChildren: false });
  assert.equal(afterDelPhaseKeep.find((t) => t.id === 't2').parent, '');
  assert.equal(afterDelPhaseKeep.find((t) => t.id === 't3').parent, '');

  // Hapus fase beserta anak-anaknya
  const afterDelPhaseAll = applyTaskDeletion(initial, 'ph1', { deleteChildren: true });
  assert.deepEqual(afterDelPhaseAll.map((t) => t.id), ['t4']);
  assert.equal(afterDelPhaseAll[0].pred, '');
});

test('alur Tambah dari template melakukan rollback S.tasks saat error dan menambah ord dengan benar', () => {
  const src = fs.readFileSync(path.join(pub, '19-template.js'), 'utf8');
  const els = {
    '#tpaSel': { value: 'tpl1', options: [{ value: 'tpl1' }], innerHTML: '', selectedIndex: 0, onchange: null },
    '#tpaStart': { value: '01/05/2026', oninput: null },
    '#tpaInfo': { textContent: '' },
    '#tpaErr': { textContent: '' },
    '#tpaOk': { disabled: false, onclick: null },
    '#pStart': { value: '15/01/2026' },
    '#pTpl': { innerHTML: '<option value="tpl1">Standar</option>' },
    '#ovTplAdd': { classList: { add() {} } },
    '#tplAddBtn': { onclick: null },
  };
  let shouldThrow = true;
  const ctx = {
    S: { cur: 'p1', projects: [{ id: 'p1', n: 1 }], tasks: [{ id: 'old', pid: 'p1', num: 1, ord: 5, title: 'Lama' }] },
    today: Date.UTC(2026, 4, 1),
    window: { ROLE: { canEdit: () => true } },
    $: (s) => els[s] || null,
    proj: () => ctx.S.projects[0],
    LOCKED: () => false,
    isParent: () => false,
    pDMY: (v) => (/^\d{2}\/\d{2}\/\d{4}$/.test(v) ? 1 : null),
    dmy: () => '01/05/2026',
    toast: () => {},
    closeAll: () => {},
    render: () => {},
    applyTpl: (salin) => {
      salin.n += 1;
      ctx.S.tasks.push({ id: 'tmp1', pid: salin.id, num: salin.n, ord: 1, title: 'Sebagian' });
      if (shouldThrow) throw new Error('Template rusak');
      salin.n += 1;
      ctx.S.tasks.push({ id: 'tmp2', pid: salin.id, num: salin.n, ord: 2, title: 'Lengkap' });
    },
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: '19-template.js' });

  // Skenario gagal: rollback S.tasks & pulihkan #pStart.value
  ctx.window.openTplAdd();
  assert.equal(ctx.S.tasks.length, 1, 'S.tasks harus bersih setelah applyTpl error');
  assert.equal(els['#pStart'].value, '15/01/2026', '#pStart.value harus dipulihkan');
  assert.equal(els['#tpaOk'].disabled, true);
  assert.match(els['#tpaErr'].textContent, /gagal dimuat/i);

  // Skenario sukses: preview bersih, lalu submit menambah 2 item dengan ord bergeser di atas 5
  shouldThrow = false;
  els['#tpaStart'].oninput();
  assert.equal(ctx.S.tasks.length, 1, 'preview tidak boleh menyimpan permanen ke S.tasks');
  assert.equal(els['#tpaOk'].disabled, false);
  els['#tpaOk'].onclick();
  assert.equal(ctx.S.tasks.length, 3);
  assert.equal(ctx.S.tasks[1].ord, 6);
  assert.equal(ctx.S.tasks[2].ord, 7);
  assert.equal(ctx.S.projects[0].n, 3);
});

test('regresi v131: dropdown Kanban HP 44px & tanggal libur kustom aman', () => {
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.equal(css.includes('.kc-ft>.kc-mob-stat select{width:auto;min-height:32px'), false, 'select status Kanban HP tidak boleh 32px');
  assert.ok(css.includes('.kc-ft>.kc-mob-stat select{width:auto;min-height:44px;height:44px'), 'select status Kanban HP harus 44px');
  const core = fs.readFileSync(path.join(pub, '01-core-sync.js'), 'utf8');
  assert.ok(core.includes('Number.isFinite(pd(h.date))'), 'tanggal libur kustom harus memakai guard Number.isFinite');
});

test('regresi v132: header tabel Timeline (ID, nama aktivitas) proporsional & bulk-select disembunyikan di HP', () => {
  const hg = fs.readFileSync(path.join(pub, '02-home-gantt.js'), 'utf8');
  assert.ok(hg.includes("&&innerWidth>760;"), 'bulk-select harus nonaktif di viewport HP (<=760px)');
  assert.equal(hg.includes("><i>ID</i></span>"), false, 'header bulk ID tidak boleh memakai <i>ID</i> yang mewarisi gaya pill');
  assert.ok(hg.includes("<b class='hd-id-lbl'>ID</b>"), 'header bulk ID harus memakai .hd-id-lbl netral');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('#bulkToggle,#bulkBar,.bk-cb{display:none!important}'), 'kontrol bulk-select harus disembunyikan di HP');
  assert.ok(css.includes('.tl.bulk-on .l3 .tl-left{grid-template-columns:64px 1fr'), 'kolom ID bulk-on desktop harus 64px agar checkbox & ID proporsional');
  assert.ok(css.includes('.tl.mob-list:not(.tl-parent) .tl-left.hd>span:nth-child(2){padding-left:2px!important}'), 'header Nama aktivitas HP harus sejajar dengan judul baris');
});

test('regresi v133: field search HP (.rc-info #q) proporsional 44px dan tidak kolaps', () => {
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.equal(css.includes('.rc-info.on-board #q{flex-basis:0!important}'), false, 'aturan flex-basis:0!important yang mengecilkan search HP harus dihapus');
  assert.ok(css.includes('flex:1 1 170px;') && css.includes('min-width:150px;'), 'field search HP harus punya lebar minimum 150px agar tidak mengecil');
  assert.ok(css.includes('padding:0 12px 0 34px;'), 'field search HP harus punya ruang ikon kaca pembesar');
});

test('v134: link Editor wajib berbatas waktu & jumlah orang', () => {
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/004_link_share_editor.sql'), 'utf8');
  assert.ok(sql.includes("role = 'viewer' or expires_at is not null"));
  assert.ok(sql.includes('max_uses between 1 and 50'));
  assert.ok(sql.includes('for update'), 'kuota link harus dikunci saat redeem');
});

test('v137: persetujuan manual melepas via_link', () => {
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/005_admin_approve_reset_via_link.sql'), 'utf8');
  assert.ok(sql.includes("via_link   = case when p_status = 'approved' then null else via_link end"));
});

test('v136-v137: menu aksi, penjaga perubahan, dan label sidebar', () => {
  const tm = fs.readFileSync(path.join(pub, '04-task-modal.js'), 'utf8');
  assert.ok(tm.includes("btn.id='tkMoreBtn'"));
  assert.ok(tm.includes("rcConfirm('Buang perubahan?'"));
  const hg = fs.readFileSync(path.join(pub, '02-home-gantt.js'), 'utf8');
  assert.equal(hg.includes('<div class="side-sub">Proyek</div>'), false);
});

test('v138+: form aktivitas ringkas & sidebar hover-peek', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="tkAdv"'));
  assert.ok(html.indexOf('id="tkAdv"') < html.indexOf('id="fPred"'), 'Predecessor ada di Opsi lanjutan');
  const js = fs.readFileSync(path.join(pub, '13-digest-modals.js'), 'utf8');
  assert.equal(js.includes("classList.add('side-peek')"), true);
});

test('v139: baseline putus-putus di unduhan, opsi JPG & Hari ini', () => {
  const ppt = fs.readFileSync(path.join(pub, '03-export-ppt.js'), 'utf8');
  assert.ok(ppt.includes("dashType:'dash'") && ppt.includes('!P.noToday'));
  assert.ok(fs.readFileSync(path.join(pub, '07-collab-logs.js'), 'utf8').includes("'image/jpeg'"));
  assert.ok(fs.readFileSync(path.join(pub, '06-auth-print.js'), 'utf8').includes('pr-g-bl'));
  assert.ok(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('id="expToday"'));
});

test('antrean sinkron asli: clearDirty menghapus id dan mencatat error', () => {
  const src = fs.readFileSync(path.join(pub, '01-core-sync.js'), 'utf8');
  const line = src.split('\n').find(l => l.startsWith('const clearDirty='));
  let d = { a: 1, b: 2 }; const logs = [];
  const ctx = vm.createContext({
    dirtyGet: () => ({ ...d }), dirtySet: x => { d = x; }, emitSyncQueue: () => {},
    warn: t => logs.push(t), localStorage: { getItem: () => '{rusak' }
  });
  vm.runInContext(line + '\nclearDirty("a")', ctx);
  assert.deepEqual(Object.keys(d), ['b']);
  assert.equal(logs.length, 1);
});

test('v149: status seragam & urut, format tanggal dShort, rata kiri Overview, Klik/Ketuk, bar Done Kanban', () => {
  const core = fs.readFileSync(path.join(pub, '01-core-sync.js'), 'utf8');
  assert.ok(core.includes("const MON_S=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];"), 'MON_S harus ada');
  assert.ok(core.includes("const dShort=t=>"), 'dShort helper harus ada');
  assert.ok(core.includes("ms||t.stat==='done'?'':"), 'kartu Kanban Done harus menyembunyikan progress bar');

  const hg = fs.readFileSync(path.join(pub, '02-home-gantt.js'), 'utf8');
  assert.ok(
    hg.indexOf("['open','Open','#94A3B8']") < hg.indexOf("['prog','On Progress','#1D4ED8']") &&
      hg.indexOf("['prog','On Progress','#1D4ED8']") < hg.indexOf("['pend','Pending','#D97706']") &&
      hg.indexOf("['pend','Pending','#D97706']") < hg.indexOf("['done','Done','#15803D']"),
    'segOrder Beranda harus Open -> On Progress -> Pending -> Done'
  );
  assert.equal(hg.includes("['done','Selesai','#15803D']"), false, 'Beranda tidak boleh memakai label status Selesai');
  assert.ok(hg.includes("<small>Done</small>"), 'ringkasan footer status Beranda harus menulis Done');
  assert.ok(hg.includes("<span class='rc-desk-only'>Klik</span><span class='rc-mob-only'>Ketuk</span> status untuk menyaring"), 'hint status harus responsif Klik/Ketuk');

  const vf = fs.readFileSync(path.join(pub, '05-views-features.js'), 'utf8');
  assert.ok(vf.includes("L.length||(isPar&&childFiltered.length)?`<span class='hint'>"), 'hint baris tab Risiko hanya tampil jika ada baris');
  assert.ok(vf.includes("<span class='rc-mob-only'>Ketuk</span> baris untuk mengubah."), 'hint tab Risiko harus menulis Ketuk di HP');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('.dash .ov-list-card li>.ov-li-main{flex:1 1 auto;min-width:0;text-align:left'), 'isi kartu Overview harus rata kiri');
  assert.ok(css.includes('.rc-mob-only{display:inline}'), 'kelas responsif Ketuk di HP harus ada');

  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.match(sw, /rencala-static-v\d+/, 'CACHE_NAME sw.js harus berformat rencala-static-vN');
});

test('v150: helper tanggal fungsional, maskot Klik/Ketuk, migrasi SQL bersih, tsconfig & README terbaru', () => {
  const core = fs.readFileSync(path.join(pub, '01-core-sync.js'), 'utf8');
  const dmyLine = core.split('\n').find((l) => l.startsWith('const dmy='));
  const monLine = core.split('\n').find((l) => l.startsWith('const MON_S='));
  const dShortLine = core.split('\n').find((l) => l.startsWith('const dShort='));
  const pDMYLine = core.split('\n').find((l) => l.startsWith('const pDMY='));
  assert.ok(dmyLine && monLine && dShortLine && pDMYLine, 'helper tanggal harus ada di 01-core-sync.js');
  const ctx = vm.createContext({});
  vm.runInContext(
    `${dmyLine}\n${monLine}\n${dShortLine}\n${pDMYLine}\nthis.res = { ts: pDMY('31/12/2026'), dmy: dmy(Date.UTC(2026, 11, 31)), short: dShort(Date.UTC(2026, 11, 31)), bad: pDMY('31/02/2026') };`,
    ctx
  );
  assert.equal(ctx.res.ts, Date.UTC(2026, 11, 31));
  assert.equal(ctx.res.dmy, '31/12/2026');
  assert.equal(ctx.res.short, '31 Des');
  assert.equal(ctx.res.bad, null);

  const mk = fs.readFileSync(path.join(pub, '15-maskot.js'), 'utf8');
  assert.ok(mk.includes('const tapVerb='), '15-maskot.js harus punya helper tapVerb()');
  assert.ok(mk.includes('dShort(pd(nx.end))'), '15-maskot.js harus memakai dShort');
  assert.equal(mk.includes("sub:'Klik “Salin ringkasan”"), false, '15-maskot.js tidak boleh hardcode Klik');

  const br = fs.readFileSync(path.join(pub, '11-bulk-risk.js'), 'utf8');
  assert.ok(br.includes('dShort(pd(r.due))'), 'tooltip risiko harus memakai dShort');

  const dg = fs.readFileSync(path.join(pub, '13-digest-modals.js'), 'utf8');
  assert.ok(dg.includes("st.st==='done'?'Done'"), 'digest harus memakai status Done');
  assert.ok(dg.includes('dShort(st.s0)') && dg.includes('dShort(ed)'), 'digest harus memakai dShort');
  assert.ok(dg.includes('Tanggal: ${dmy(today)}'), 'header Tanggal digest tetap menyertakan tahun');

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('<em>Done</em>'), 'panduan Overview harus menulis Done');
  assert.ok(html.includes('Open, On Progress, Pending, dan Done;'), 'panduan Beranda harus urut Open -> Done');

  const legacySqlRe = /supabase-(editor-approval|visibility-directory|admin-log|admin-center|share-links|email-approval)\.sql|rencala-delete-approval\.sql/;
  const jsFiles = fs.readdirSync(pub).filter((f) => /^(0|1)\d-.*\.js$/.test(f));
  for (const f of jsFiles) {
    const content = fs.readFileSync(path.join(pub, f), 'utf8');
    assert.equal(legacySqlRe.test(content), false, `nama file SQL lama tidak boleh ada di public/${f}`);
  }

  const tsconfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
  assert.ok(tsconfig.exclude.includes('public/pptxgen.bundle.js'), 'tsconfig harus mengecualikan pptxgen.bundle.js');

  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.ok(readme.includes('19-*.js') && readme.includes('npm test'), 'README harus menyebut 19-*.js dan npm test');

  assert.equal(fs.existsSync(path.join(root, 'rencala-v149.patch')), false, 'file patch sementara harus dibersihkan');

  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.match(sw, /rencala-static-v\d+/, 'CACHE_NAME sw.js harus berformat rencala-static-vN');
});

test('v151: istilah aktivitas seragam, Timeline Parent dShort & class CSS, Klik/Ketuk netral', () => {
  const br = fs.readFileSync(path.join(pub, '11-bulk-risk.js'), 'utf8');
  assert.equal(/\btugas\b/i.test(br), false, 'panel aksi massal tidak boleh memakai kata tugas');
  assert.ok(br.includes('aktivitas dipilih'), 'panel aksi massal harus menulis aktivitas dipilih');
  assert.ok(br.includes('title="Buka detail risiko/isu"'), 'tooltip detail risiko harus netral');

  const hg = fs.readFileSync(path.join(pub, '02-home-gantt.js'), 'utf8');
  assert.ok(hg.includes('aktivitas terbuka belum ada PIC'), 'Beranda harus menulis aktivitas terbuka');
  assert.ok(hg.includes("row.hasDates?dShort(parSt.s0):'–'"), 'Timeline Parent harus memakai dShort');
  assert.ok(hg.includes("row.hasDates?dShort(cs.s0):'–'"), 'Timeline Child row harus memakai dShort');
  assert.ok(hg.includes("<span class='c-st'>${dShort(f.s)}</span>"), 'baris aktivitas Timeline Parent harus memakai dShort');
  assert.ok(hg.includes("class='tl-pg-key'") && hg.includes("class='tl-left tl-cg-left'"), 'inline style Timeline Parent harus diekstrak ke class CSS');
  assert.ok(hg.includes("class='bl${pd(t.end)>pd(m[1])?' is-late':' is-ok'}'"), 'warna baseline harus memakai class CSS');
  assert.ok(hg.includes("class='qa-stat-sel'"), 'select status Tambah Cepat harus memakai class CSS');

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.equal(html.includes('3 tugas dipilih'), false, 'ilustrasi panduan harus menulis aktivitas');
  assert.ok(html.includes('3 aktivitas dipilih'), 'ilustrasi panduan harus menulis 3 aktivitas dipilih');
  assert.ok(html.includes('Gunakan <strong>Pilih</strong>'), 'panduan Pilih harus netral tanpa Klik');

  const wel = fs.readFileSync(path.join(pub, '09-admin-welcome.js'), 'utf8');
  assert.equal(wel.includes('Klik kartu untuk memindahkan'), false, 'welcome screen tidak boleh hardcode Klik');
  assert.ok(wel.includes('Pilih kartu untuk memindahkan'), 'welcome screen harus netral Pilih');

  const mk = fs.readFileSync(path.join(pub, '15-maskot.js'), 'utf8');
  assert.ok(mk.includes('title="${tapVerb()} untuk melihat catatan berikutnya"'), 'tooltip avatar maskot harus memakai tapVerb()');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('.tl-pg-key,.tl-cg-key{') && css.includes('.bl.is-late{background:#E56910}'), 'class CSS v151 harus ada di styles.css');
  assert.ok(css.includes('transform:none!important;height:22px!important'), 'aturan transform:none badge persen HP (v146) wajib dipertahankan agar tidak menumpuk badge risiko');

  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(Number(sw.match(/rencala-static-v(\d+)/)[1]) >= 153, 'CACHE_NAME sw.js minimal v153');
});

test('v153: header bersih seragam (Opsi 2) & guard isMobDrawer di 13-digest-modals.js', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="addChildBtn"') && html.includes('class="acb-long"'), '#addChildBtn harus mendukung label ringkas + Child');

  const dm = fs.readFileSync(path.join(pub, '13-digest-modals.js'), 'utf8');
  assert.ok(dm.includes("const isMob=()=>typeof isMobDrawer==='function'"), '13-digest-modals.js harus memiliki guard isMob aman');
  assert.ok(dm.includes('syncMobHeaderBtns'), '13-digest-modals.js harus memindahkan tombol child/parent ke #rcInfo di HP');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('/* v153: Header bersih seragam (Opsi 2 — Web & HP) */'), 'blok CSS v153 harus ada di styles.css');
  assert.ok(css.includes('header .title-row .more-btn .hcaret{display:none!important}'), 'panah caret tombol Aksi harus disembunyikan');
  assert.ok(css.includes('overflow-wrap:normal!important'), 'judul proyek HP tidak boleh terpotong di tengah kata');
  assert.ok(css.includes('transform:none!important;height:22px!important'), 'aturan v146 badge Timeline HP tetap harus aman');
});

test('v156: lag predecessor menerima d/hari dan w/minggu', () => {
  const src = fs.readFileSync(new URL('../public/01-core-sync.js', import.meta.url), 'utf8');
  const line = src.split('\n').find(l => l.startsWith('const normPred='));
  const normPred = new Function('S', line + '; return normPred;')({ par: { work: [1,2,3,4,5] } });
  assert.strictEqual(normPred('13FS+6d'), '13FS+6');
  assert.strictEqual(normPred('13FS +1w, 4SS-2 hari'), '13FS +5, 4SS-2');
  assert.strictEqual(normPred('2, 3SS+1'), '2, 3SS+1');
});

test('v191: header Peta Proyek 1:1 identik dengan Standar .ov-strip + toolbar filter terpisah', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  assert.equal(/\btugas\b/i.test(pm), false, 'Peta Proyek tidak boleh memakai kata tugas (gunakan aktivitas)');
  assert.equal(pm.includes('pm-hud-emblem'), false, 'ikon kotak besar pm-hud-emblem harus dihapus');
  assert.equal(pm.includes("ov-strip pm-hud"), false, 'jangan campur class .pm-hud (display:flex) pada .ov-strip');
  assert.equal(pm.includes('<h3>${safeEsc(p.name)}</h3>'), false, 'judul proyek tidak boleh diulang di kartu Peta');
  assert.ok(pm.includes("class='ov-strip pm-strip'") && pm.includes("class='ov-grid'"), 'header Peta Proyek harus memakai .ov-strip.pm-strip');
  assert.ok(pm.includes("class='ov-head-acts'>${toggleHTML()}${dgActs}</div>"), 'tombol kanan header Peta harus identik 1:1 dengan Standar Overview');
  assert.ok(pm.includes('data-dg-prev='), 'tombol Pratinjau harus ada agar posisi tombol sama persis dengan Standar');
  assert.ok(pm.includes("class='pm-toolbar'") && pm.includes("class='pm-filter-chip'"), 'filter Hanya bermasalah harus berada di .pm-toolbar di atas diorama');
  assert.ok(pm.includes("safeEsc(p.pic||'–')"), 'PIC kosong harus ditampilkan sebagai – seperti Standar Overview');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('.dash.pm-wrap>.pm-strip{display:block;width:100%'), '.pm-strip harus display:block lebar penuh');
  assert.ok(css.includes('.pm-filter-chip[aria-pressed="true"]'), 'filter chip aktif harus memakai aksen biru Rencala');

  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-(v19[6-9]|v2\d{2})-/.test(sw), 'CACHE_NAME sw.js harus minimal v196');
});

test('v192: hapus bar bawah .pm-ticker & bagi rata kolom kiri-kanan Peta Proyek', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  assert.equal(pm.includes('pm-ticker'), false, 'bar ringkasan bawah .pm-ticker yang berulang harus dihapus');
  assert.equal(pm.includes('summaryText'), false, 'variabel summaryText untuk .pm-ticker harus dibersihkan');
  const railL = pm.match(/<aside class='pm-rail-l'[\s\S]*?<\/aside>/)?.[0] || '';
  const railR = pm.match(/<aside class='pm-rail-r'[\s\S]*?<\/aside>/)?.[0] || '';
  assert.ok(railL.includes('pm-sdlc-card'), 'panel kiri harus berisi kartu TAHAP SDLC');
  assert.ok(railR.includes('pm-sheet-card'), 'panel kanan harus berisi kartu Detail tahap');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.equal(css.includes('.pm-ticker'), false, 'CSS .pm-ticker yang tidak dipakai harus dihapus');
  assert.ok(css.includes('.pm-stage-3{display:grid;grid-template-columns:240px minmax(0,1fr) 240px'), 'kolom kiri dan kanan .pm-stage-3 harus simetris 240px');
  assert.ok(css.includes('.pm-rail-l .pm-sdlc-card .pm-panel-h'), 'aturan mobile tidak boleh menyembunyikan judul kartu lain');
});

test('v193: revisi penuh Peta Proyek (satuan konsisten, tanpa teks terpotong/overlap, .pm-bottom-2, aksesibilitas)', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  assert.ok(pm.includes('fase terlambat (${data.lateTasks} aktivitas)'), 'satuan fase vs aktivitas terlambat harus eksplisit');
  assert.equal(pm.includes('pm-rail-note'), false, 'ringkasan berulang di kaki kartu TAHAP SDLC harus dihapus');
  assert.ok(pm.includes('Hanya bermasalah (${badCount})'), 'tombol filter harus menampilkan jumlah bermasalah');
  assert.ok(pm.includes("class='pm-here-chip'"), 'penanda Di sini harus menyatu di kartu ruangan agar tidak memotong konektor');
  assert.equal(pm.includes("class='pm-here'"), false, 'penanda melayang lama .pm-here harus dihapus');
  assert.ok(pm.includes("class='pm-bottom-2'"), 'MILESTONE dan RISIKO & ISU harus berada di baris bawah 50/50 .pm-bottom-2');
  assert.ok(pm.includes("class='pm-ins-act-sec'"), 'tombol Buka di Timeline harus memakai gaya penuh .pm-ins-act-sec');
  assert.ok(pm.includes("class='pm-tk-late'"), 'aktivitas terlambat harus punya label teks ! Terlambat');
  assert.ok(pm.includes("class='pm-ms-st'"), 'milestone selesai harus punya penanda Selesai');
  assert.ok(pm.includes('berstatus selesai · progres rata-rata'), 'fase disetujui <100% harus dijelaskan jelas di inspector');
  assert.ok(pm.includes('shortTxt(stage.title,26)'), 'judul kartu ruangan tidak boleh dipotong terlalu pendek');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('.pm-bottom-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'), 'baris bawah harus grid 2 kolom seimbang');
  const tcMatch = css.match(/\.pm-top-card\{[^}]*z-index:(\d+)[^}]*min-width:(\d+)px;max-width:(\d+)px/);
  assert.ok(tcMatch && Number(tcMatch[1]) >= 6 && Number(tcMatch[2]) >= 120 && Number(tcMatch[3]) >= 148, 'kartu diorama harus proporsional dan seragam');
});

test('v194: karakter baru Renca/Cala (.webp), capping +N, bug UX & mobile backdrop', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  ['pm-char-work-m.webp', 'pm-char-work-f.webp', 'pm-char-delay.webp', 'pm-char-delay-m.webp', 'pm-char-cheer.webp'].forEach(f => {
    assert.ok(pm.includes(f), `20-peta-proyek.js harus memakai sprite baru ${f}`);
    assert.ok(fs.existsSync(path.join(pub, f)), `aset ${f} harus ada di public/`);
  });
  assert.ok(pm.includes('data-pm-unstuck'), 'harus ada tombol Lihat semua saat filter tertahan aktif');
  assert.ok(pm.includes("class='pm-sheet-backdrop'"), 'bottom sheet mobile harus punya backdrop klik luar');
  assert.ok(pm.includes("e.key==='Escape'&&window.__pmSheet"), 'Escape harus menutup bottom sheet mobile');
  assert.ok(pm.includes('pm-ms-dt'), 'milestone harus menampilkan tanggal target');
  assert.ok(pm.includes('milestone lainnya'), 'overflow milestone harus menampilkan +N lainnya');
  assert.ok(pm.includes('risiko lainnya'), 'overflow risiko harus menampilkan +N lainnya');
  assert.ok(pm.includes('if(p.id!==lastPid)'), 'filter peta harus di-reset saat pindah proyek');

  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  assert.ok(css.includes('aspect-ratio:1376/768'), 'rasio peta di HP harus tepat 1376/768');
  assert.ok(css.includes('.pm-filter-chip:disabled'), 'tombol filter (0) harus punya gaya disabled');
});

test('v195: sprite karakter tim pilihan pengguna (berdiri + duduk 4-frame m2/f2)', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  const standFiles = [
    'pm-char-work-m.webp', 'pm-char-work-f.webp',
    'pm-char-delay.webp', 'pm-char-delay-m.webp',
    'pm-char-cheer.webp', 'pm-char-cheer-f.webp',
    'pm-char-wait-m.webp', 'pm-char-wait-f.webp'
  ];
  standFiles.forEach(f => {
    assert.ok(fs.existsSync(path.join(pub, f)), `aset ${f} harus ada di public/`);
    assert.ok(pm.includes(f), `20-peta-proyek.js harus memakai ${f}`);
    assert.ok(sw.includes(f), `sw.js harus precache ${f}`);
  });
  ['m2', 'f2'].forEach(who => {
    ['type', 'back', 'read', 'cheer'].forEach(kind => {
      const f = `pm-s-${who}-${kind}.webp`;
      assert.ok(fs.existsSync(path.join(pub, f)), `strip duduk ${f} harus ada di public/`);
      assert.ok(pm.includes(`'${who}-${kind}':`), `SIT_SIZE harus berisi ${who}-${kind}`);
      assert.ok(sw.includes(f), `sw.js harus precache ${f}`);
    });
  });
});

test('v196: papan peringatan risiko 3D clay (pm-risk-sign.webp) menggantikan SVG batu', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(fs.existsSync(path.join(pub, 'pm-risk-sign.webp')), 'aset pm-risk-sign.webp harus ada di public/');
  assert.ok(pm.includes("src='pm-risk-sign.webp'"), 'renderRiskBoulder harus memakai pm-risk-sign.webp');
  assert.equal(pm.includes('viewBox=\'0 0 64 52\''), false, 'SVG batu risiko lama harus dihapus');
  assert.ok(css.includes('.pm-risk-img'), 'styles.css harus punya gaya .pm-risk-img');
  assert.ok(sw.includes('./pm-risk-sign.webp'), 'sw.js harus precache pm-risk-sign.webp');
});

test('v197: perbaikan bug pejalan Ruang 3-5, hapus duplikat & PNG lama, konektor SDLC, pause & unlinkedRisks', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.equal(fs.existsSync(path.join(pub, '20-peta-proyek copy.js')), false, 'file duplikat 20-peta-proyek copy.js harus dihapus');
  const leftPng = fs.readdirSync(pub).filter(f => /^pm-.*\.png$/.test(f));
  assert.deepEqual(leftPng, [], 'file pm-*.png lama harus sudah dihapus');
  assert.equal(/\.\/pm-[^']+\.png/.test(sw), false, 'sw.js tidak boleh lagi mem-precache pm-*.png lama');
  assert.ok(/rencala-static-(v19[7-9]|v2\d{2})-/.test(sw), 'CACHE_NAME sw.js harus minimal v197');
  assert.equal(pm.includes('i>=WALK_PATHS.length'), false, 'renderCorridorWalkers harus mengecek seluruh 5 ruang SDLC');
  assert.equal(pm.includes('floorByPid'), false, 'dead code floorByPid harus dibersihkan');
    assert.ok(pm.includes('data-pm-pause'), 'tombol jeda animasi harus tersedia');
  assert.ok(pm.includes('data-pm-add-phase'), 'tombol tambah fase SDLC langsung harus tersedia');
  assert.ok(pm.includes('pm-ins-unlinked'), 'risiko umum belum terhubung fase harus ditampilkan');
  assert.ok(css.includes('.pm-wrap.is-paused'), 'styles.css harus punya gaya pause');
});

test('v198: posisi karakter, papan risiko & lounge presisi', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-(v19[89]|v2\d{2})-/.test(sw), 'CACHE_NAME sw.js harus minimal v198');
  assert.ok(pm.includes('BOULDER_POS={x:70.0,y:56.8}'), 'papan risiko harus berdiri di koridor kanan');
  assert.ok(pm.includes('LOUNGE_POS={x:76.0,y:66.2}'), 'badge piala harus tepat di atas ruang kopi');
  assert.ok(css.includes('touch-action:manipulation'), 'CSS v198 harus terpasang');
});

test('v199: hapus jalur koridor & pejalan mengikuti posisi ruangan SDLC aktif (1-5)', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-(v199|v2\d{2})-/.test(sw), 'CACHE_NAME sw.js harus minimal v199');
  assert.equal(pm.includes('renderFlowConnectors'), false, 'jalur koridor harus sudah dihapus');
  assert.equal(css.includes('pm-flow-'), false, 'CSS jalur koridor harus sudah dihapus');
  assert.ok(pm.includes('WALK_PATHS[i]'), 'pejalan harus memilih jalur sesuai indeks ruangan aktif');
  assert.equal(pm.includes('WALK_PATHS[walkers.length%WALK_PATHS.length]'), false, 'pejalan tidak boleh selalu memakai WALK_PATHS[0]');
  const walkBlock = (pm.match(/const WALK_PATHS=\[([\s\S]*?)\];/) || ['', ''])[1];
  const count = (walkBlock.match(/x1:/g) || []).length;
  assert.equal(count, 5, 'WALK_PATHS harus memiliki 5 jalur (satu per ruangan SDLC)');
});

test('v200: optimasi peta-hq.webp (-89%), fix scroll mobile, navigasi ruang, prioritas risiko & klik selesai', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.equal(fs.existsSync(path.join(pub, 'peta-hq.jpg')), false, 'peta-hq.jpg lama harus diganti webp');
  assert.ok(fs.existsSync(path.join(pub, 'peta-hq.webp')), 'peta-hq.webp harus tersedia');
  assert.ok(/rencala-static-v2\d{2}-/.test(sw) && sw.includes('./peta-hq.webp'), 'sw.js harus minimal v200 dan precache peta-hq.webp');
  assert.equal(pm.includes('peta-hq.jpg'), false, 'tidak boleh ada sisa referensi peta-hq.jpg');
  assert.equal(pm.includes('data-pm-step'), false, 'tombol Sebelumnya/Berikutnya dihapus sesuai permintaan v208');
  assert.ok(pm.includes('data-pm-jump-late'), 'tombol loncat ke fase terlambat harus tersedia');
  assert.ok(css.includes('.pm-room-nav') && css.includes('@media print'), 'CSS v200 harus memuat navigasi ruang & aturan print');
  assert.equal(css.includes('.pm-floor-btn'), false, 'CSS mati .pm-floor-btn harus dibersihkan');
});

test('v201: hapus kotak abu backdrop-filter di ruang kosong, rapikan antrean R3-R5, kursi R3 & pejalan', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(0[1-9]|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v201');
  assert.equal(css.includes('backdrop-filter:grayscale'), false, 'backdrop-filter + clip-path tidak boleh dipakai di .pm-room-off');
  assert.ok(pm.includes("<img class='pm-map-img pm-room-off' src='peta-hq.webp'"), 'ruang kosong harus memakai cutout img peta-hq.webp yang presisi');
  assert.ok(pm.includes('x:74.6,y:42.4'), 'kursi ke-3 Ruang 3 harus turun pas ke bantalan kursi');
  assert.ok(pm.includes("if(s.state==='prog'&&walkers.length<2)"), 'pejalan koridor tidak boleh menabrak antrean late di depan pintu');
});

test('v202: auto-scroll daftar SDLC kiri, Escape keepScroll, label done<100%, navigasi keyboard panah', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(0[2-9]|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v202');
  assert.ok(pm.includes("if(fromTree)needAutoScroll=true;"), 'klik daftar SDLC kiri harus mengaktifkan auto-scroll di HP');
  assert.ok(pm.includes("window.innerWidth<=760){const p=proj();if(p)render(p,true);}"), 'Escape harus keepScroll & hanya re-render di HP');
  assert.ok(pm.includes("pct<100&&stage.total>0?"), 'badge done dengan pct<100 harus memperjelas jumlah tugas selesai');
  assert.ok(pm.includes("ArrowLeft") && pm.includes("ArrowRight"), 'navigasi keyboard ArrowLeft/ArrowRight harus tersedia');
});

test('v205: fix posisi kartu ruang kosong, badge proporsional, legenda seragam & kompatibel v204 gembok', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(0[5-9]|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v205');
  assert.ok(pm.includes('const SEAT_NEW=') && pm.includes('const LOCKS='), 'pose duduk baru & gembok v204 harus tetap utuh');
  assert.ok(css.includes('.pm-room-empty:not(.is-sel){transform:translate(-50%,-50%) scale(.9)'), 'kartu ruang kosong unselected harus tetap terpusat');
  assert.ok(css.includes('.pm-q-badge,.pm-qa-badge,.pm-more-n,.pm-boulder-tag{font-size:10px}'), 'ukuran font badge Peta harus proporsional');
  assert.ok(pm.includes("<span><i class='is-done'></i>Selesai</span>"), 'label legenda peta harus seragam dengan rail kiri');
});

test('v206: fix z-index meja depan, DESK_FRONT[0] bersih, antrean terpisah, micro chip & focus ring', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(0[6-9]|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v206');
  assert.ok(css.includes('.pm-map-img.pm-desk-front{position:absolute;inset:0;z-index:4;pointer-events:none}'), 'potongan meja depan harus z-index:4 di belakang antrean');
  assert.ok(css.includes('.pm-char-pin.is-seated{transform:translate(-50%,-62%);transform-origin:50% 62%;z-index:3}'), 'karakter duduk harus z-index:3 di belakang meja');
  assert.equal(pm.includes('24.2% 34.1%'), false, 'DESK_FRONT[0] tidak boleh memotong dinding biru di belakang tumpukan buku');
  assert.ok(pm.includes('! ${lateN}'), 'badge terlambat di antrean harus ringkas (! N)');
  assert.equal(pm.includes('! Terlambat ${lateN}'), false, 'badge teks panjang ! Terlambat N harus diringkas');
  assert.ok(css.includes('.pm-top-card.is-late.is-sel{border-color:#DC2626'), 'ring fokus kartu terlambat harus selaras merah tanpa double border');
});

test('v207: sanitasi nama welcome, mobile estetis tanpa kotak atas, header di atas peta & akses Sample Timeline', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const wel = fs.readFileSync(path.join(pub, '09-admin-welcome.js'), 'utf8');
  const vf = fs.readFileSync(path.join(pub, '05-views-features.js'), 'utf8');
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(0[7-9]|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v207');
  assert.ok(html.includes('id="rkTitle" maxLength="160" autocomplete="off"'), 'input risiko harus autocomplete=off');
  assert.ok(vf.includes("if(by.length>=2&&by.length<=30)try{localStorage.setItem('rencala.me',by)}"), 'addCM tidak boleh menimpa rencana.me dengan string kosong/panjang');
  assert.ok(wel.includes('function isBogusSavedName(nm)'), 'welcome harus membersihkan rencana.me yang sama dengan judul risiko/aktivitas/proyek');
  assert.ok(pm.includes('function isSampleProj(p)') && pm.includes('if(isSampleProj(cur))return true;'), 'Peta harus terbuka untuk Sample Timeline');
  assert.ok(pm.includes("data-slot='${slotDef.slot}'"), 'kartu ruangan harus memiliki data-slot untuk posisi aman di mobile');
  assert.equal(css.includes('padding-top:44px'), false, 'kotak kosong 44px di atas peta mobile harus dihapus');
  assert.ok(css.includes('.dash.pm-wrap>.pm-strip{order:0!important'), 'header Peta proyek harus berada di atas gambar peta di mobile');
  assert.ok(css.includes(".pm-top-card[data-slot='1']"), 'kartu ruang mobile harus dikunci aman di dalam bidang peta');
});

test('v208: hapus Sebelumnya/Berikutnya, label Tahap aktif, ikon risiko proporsional & tombol Esc seragam', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(0[89]|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v208');
  assert.equal(pm.includes('pm-room-nav'), false, 'bar tombol Sebelumnya/Berikutnya harus dihapus');
  assert.ok(pm.includes('>Tahap aktif</span>') && !pm.includes('>Di sini</span>'), 'chip Di sini harus diganti Tahap aktif');
  assert.ok(pm.includes("width='28' height='28'") && css.includes('width:28px;height:28px'), 'ikon risiko harus proporsional 28x28');
  assert.ok(pm.includes('renderRiskBoulder(data.risks,roomGroups)'), 'tooltip risiko harus menampilkan ruang terkait');
  assert.ok(pm.includes("class='gs-esc pm-sheet-close'"), 'tombol Esc detail ruang harus memakai gaya .gs-esc seperti Cari cepat');
});

test('v209: ukuran kartu SDLC seragam, indikator risiko per ruangan & label fase disetujui', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(/rencala-static-v2(09|[1-9]\d)-/.test(sw), 'CACHE_NAME sw.js harus minimal v209');
  assert.ok(pm.includes('umum proyek') && pm.includes('RISK_POS') && pm.includes('riskRooms'), 'risiko ruangan dan risiko umum harus punya papan terpisah');
  assert.ok(pm.includes('<small>fase disetujui</small>') && !pm.includes('<small>fase ACC</small>'), 'badge piala ruang kopi harus memakai fase disetujui');
  assert.equal(fs.existsSync(path.join(pub, 'styles copy.css')), false, 'file duplikat styles copy.css harus dihapus');
});

test('v210: kartu SDLC kecil proporsional dengan ellipsis (...) & risiko menyatu di header kartu tanpa notif melayang', () => {
  const pm = fs.readFileSync(path.join(pub, '20-peta-proyek.js'), 'utf8');
  const css = fs.readFileSync(path.join(pub, 'styles.css'), 'utf8');
  const sw = fs.readFileSync(path.join(pub, 'sw.js'), 'utf8');
  assert.ok(Number(sw.match(/rencala-static-v(\d+)/)[1]) >= 210, 'CACHE_NAME sw.js minimal v210');
  assert.ok(css.includes('width:19.8%;min-width:128px;max-width:158px'), 'kartu SDLC harus kecil, seragam & proporsional');
  assert.ok(css.includes('.pm-tc-title{flex:1;min-width:0;font-size:9px;line-height:1.2;font-weight:800;color:#0F2744;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'), 'judul kartu harus satu baris dengan ellipsis (...)');
  assert.equal(pm.includes('pm-room-risk-pin'), false, 'pin risiko melayang yang menutupi ruang harus dihapus');
  assert.ok(pm.includes("class='pm-tc-risk") && css.includes('.pm-tc-risk{'), 'indikator risiko harus menyatu rapi di dalam header kartu');
  assert.ok(pm.includes('gRiskTxt'), 'daftar SDLC kiri harus menampilkan jumlah risiko per ruangan');
});
