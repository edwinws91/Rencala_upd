import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const cut = (src, from, to) => {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  assert.ok(a > -1 && b > a, `potongan ${from} tidak ditemukan`);
  return src.slice(a, b);
};

function form(type) {
  const rows = ['ms', 'end', 'prog', 'start'].map((k) => ({ dataset: { k }, hidden: false }));
  const label = { textContent: 'Mulai' };
  const ctx = {
    editing: null, S: { tasks: [] },
    $: () => ({ value: type, textContent: '' }),
    document: { querySelectorAll: () => rows, querySelector: () => label },
  };
  vm.runInNewContext(cut(read('01-core-sync.js'), 'function syncFields', "$('#fType').addEventListener") + 'syncFields()', ctx);
  return { hidden: rows.filter((r) => r.hidden).map((r) => r.dataset.k), label: label.textContent };
}

test('form: Fase tidak punya checkbox milestone', () => {
  assert.ok(form('phase').hidden.includes('ms'));
});

test('form: milestone cukup satu tanggal', () => {
  assert.deepEqual(form('milestone'), { hidden: ['end', 'prog'], label: 'Tanggal' });
  assert.deepEqual(form('task'), { hidden: [], label: 'Mulai' });
});

test('timeline kosong: tombol tambah hanya untuk yang boleh edit', () => {
  const src = cut(read('02-home-gantt.js'), 'function emptyTimelineHTML', 'function timeline()');
  const html = (ro) => vm.runInNewContext(src + 'emptyTimelineHTML()', { document: { body: { classList: { contains: () => ro } } } });
  assert.match(html(false), /Tambah aktivitas pertama/);
  assert.doesNotMatch(html(true), /<button/);
});

test('pratinjau geser massal menghitung yang dipilih dan yang ikut', () => {
  const box = { textContent: '' };
  const els = { bkShiftN: { value: '2' }, bkShiftGo: {}, bkShiftPreview: box };
  const ctx = {
    window: {}, document: { getElementById: (id) => els[id] },
    tasks: () => [{ id: 'a' }, { id: 'b' }], BULK_SEL: new Set(['a']),
    shiftKinds: () => new Map([['a', { k: 'start' }], ['b', { k: 'follow' }]]),
  };
  const src = cut(read('13-digest-modals.js'), 'window.updateShiftPreview=function', 'if(!window.__shiftPreviewBound)');
  vm.runInNewContext(src + 'window.updateShiftPreview()', ctx);
  assert.equal(box.textContent, '1 aktivitas akan bergeser +2 hari kerja · 1 ikut lewat predecessor.');
  els.bkShiftN.value = '';
  ctx.window.updateShiftPreview();
  assert.match(box.textContent, /bukan nol/);
});

test('Urungkan: geser massal memakai pita yang sama', () => {
  assert.match(read('09-admin-welcome.js'), /window\.showUndoBar=show;/);
  assert.match(read('13-digest-modals.js'), /window\.showUndoBar\(msg\)/);
});

test('bantuan Renca & Cala: dialog dan titik tempelnya ada di index.html', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const src = cut(read('15-maskot.js'), 'const MODAL_TIPS=', 'function modalDecor');
  const tips = vm.runInNewContext(src + 'MODAL_TIPS');
  for (const id of ['ovTask', 'ovShift', 'ovVer', 'ovProjInfo']) assert.ok(tips.some((t) => t[0] === '#' + id), id);
  for (const t of tips.filter((x) => x[0] !== '#ovName')) assert.ok(html.includes(`id="${t[0].slice(1)}"`), t[0]);
  assert.ok(html.includes('id="predHint"'));
});

test('pendamping dialog acak: kedua tokoh punya gambar untuk setiap pose', () => {
  const src = cut(read('15-maskot.js'), 'const MODAL_TIPS=', 'function modalDecor');
  const { tips, poseUntuk } = vm.runInNewContext(src + '({tips:MODAL_TIPS,poseUntuk})');
  for (const t of tips) for (const who of ['renca', 'cala']) {
    const nama = poseUntuk(who, t[2]);
    assert.ok(fs.existsSync(new URL(`../public/${nama}.webp`, import.meta.url)), nama);
  }
});

test('maskot acak per slide: semua gambar pose tersedia', () => {
  const src = read('15-maskot.js');
  const poses = vm.runInNewContext(cut(src, 'const POSE_ACAK=', 'function gantiMaskot') + 'POSE_ACAK');
  for (const who of ['renca', 'cala']) for (const p of poses)
    assert.ok(fs.existsSync(new URL(`../public/${who}-${p}.webp`, import.meta.url)), `${who}-${p}`);
});

test('banner halaman: tokoh berganti hanya saat slide berpindah', () => {
  const f = vm.runInNewContext(cut(read('15-maskot.js'), 'const slideTerakhir', 'function buildBuddyDOM') + 'tokohSlide');
  assert.deepEqual([f('a', 0, 'renca'), f('a', 0, 'renca'), f('a', 1, 'renca'), f('a', 0, 'renca')], ['renca', 'renca', 'cala', 'renca']);
});
