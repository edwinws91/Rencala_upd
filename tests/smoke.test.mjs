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
