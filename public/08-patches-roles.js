/* ======================================================================
   [7/9] Patch v2: tanggal WIB, siklus predecessor, simpan saat tutup tab, template kustom
   ====================================================================== */
(() => {
  'use strict';

  const WIB_TZ = 'Asia/Jakarta';
  const KEEPALIVE_SAFE_BYTES = 56 * 1024; // Buffer aman di bawah plafon ~64 KB browser
  const CUSTOM_TPL_KEY = 'rencala_custom_templates_v1';
  const PENDING_SYNC_KEY = 'rencala_pending_sync_v1';
  const LEGACY_PW_PATTERNS = [/proj.*pw/i, /password/i, /remember.*pw/i];

  /* -------------------------------------------------------------------------
   * 1. Tanggal "Hari ini" berbasis WIB (UTC+7) + pembaruan otomatis tengah malam
   * ------------------------------------------------------------------------- */
  function getWibParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: WIB_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(date);
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return map;
  }

  function wibTodayISO(date = new Date()) {
    const p = getWibParts(date);
    return `${p.year}-${p.month}-${p.day}`;
  }

  function wibTodayDMY(date = new Date()) {
    const p = getWibParts(date);
    return `${p.day}/${p.month}/${p.year}`;
  }

  function msUntilNextWibMidnight(now = new Date()) {
    const p = getWibParts(now);
    const hh = Number(p.hour) % 24;
    const mm = Number(p.minute);
    const ss = Number(p.second);
    const elapsedMs = ((hh * 3600) + (mm * 60) + ss) * 1000 + now.getMilliseconds();
    return Math.max(1000, (86400 * 1000) - elapsedMs + 5000);
  }

  let activeWibDay = wibTodayISO();
  let midnightTimer = null;

  function checkWibRollover(force = false) {
    const current = wibTodayISO();
    if (force || current !== activeWibDay) {
      activeWibDay = current;
      document.documentElement.dataset.wibToday = current;
      window.dispatchEvent(new CustomEvent('rencala:day-rollover', {
        detail: { iso: current, dmy: wibTodayDMY() }
      }));
      if (typeof window.render === 'function') {
        try { window.render(); } catch (e) { warn('render rollover', e); }
      }
    }
  }

  function scheduleMidnightTick() {
    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(() => {
      checkWibRollover(true);
      scheduleMidnightTick();
    }, msUntilNextWibMidnight());
  }

  document.documentElement.dataset.wibToday = activeWibDay;
  scheduleMidnightTick();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkWibRollover(false);
      scheduleMidnightTick();
    }
  });
  window.addEventListener('focus', () => checkWibRollover(false));

  /* -------------------------------------------------------------------------
   * 2. Predecessor melingkar (DFS), konfirmasi hapus aktivitas & fase
   * ------------------------------------------------------------------------- */
  function parsePredTokens(raw) {
    if (!raw || typeof raw !== 'string') return [];
    const tokens = [];
    const re = /(\d+)\s*(FS|SS|FF|SF)?\s*([+-]\s*\d+)?/gi;
    let m;
    while ((m = re.exec(raw)) !== null) {
      tokens.push({
        raw: m[0].trim(),
        id: Number(m[1]),
        type: (m[2] || 'FS').toUpperCase(),
        lag: m[3] ? Number(m[3].replace(/\s+/g, '')) : 0
      });
    }
    return tokens;
  }

  function formatPredTokens(tokens) {
    return tokens.map(t => {
      const tp = t.type && t.type !== 'FS' ? t.type : '';
      const lg = t.lag ? (t.lag > 0 ? `+${t.lag}` : `${t.lag}`) : '';
      return `${t.id}${tp}${lg}`;
    }).join(', ');
  }

  function detectCircularPredecessor(tasks, editedId, candidateRawPred) {
    const rawKey = String(editedId ?? '');
    const list = tasks || [];
    const matched = list.find(t => String(t.id) === rawKey || (t.num != null && String(t.num) === rawKey));
    const numId = matched && matched.num != null ? Number(matched.num) : Number(editedId);
    if (!Number.isFinite(numId) || numId <= 0) return null;

    const graph = new Map();
    for (const t of list) {
      const tid = t.num != null ? Number(t.num) : Number(t.id);
      if (!Number.isFinite(tid)) continue;
      const isTarget = matched ? t === matched : tid === numId;
      const raw = isTarget ? candidateRawPred : (t.pred || t.predecessor || '');
      graph.set(tid, parsePredTokens(String(raw)).map(x => x.id));
    }
    if (!graph.has(numId)) {
      graph.set(numId, parsePredTokens(String(candidateRawPred)).map(x => x.id));
    }

    const direct = graph.get(numId) || [];
    if (direct.includes(numId)) {
      return [numId, numId];
    }

    // DFS mencari lintasan dari numId kembali ke numId
    const visited = new Set();
    const stack = [];
    function dfs(curr) {
      if (curr === numId && stack.length > 0) return [...stack, numId];
      if (visited.has(curr)) return null;
      visited.add(curr);
      stack.push(curr);
      for (const next of graph.get(curr) || []) {
        const hit = dfs(next);
        if (hit) return hit;
      }
      stack.pop();
      return null;
    }
    return dfs(numId);
  }

  function planTaskDeletion(tasks, targetId) {
    const key = String(targetId ?? '');
    const list = tasks || [];
    const target = list.find(t => String(t.id) === key || (t.num != null && String(t.num) === key));
    if (!target) return null;

    const tid = String(target.id);
    const tnum = target.num != null ? Number(target.num) : Number(target.id);
    const children = list.filter(t => String(t.parent ?? t.parentId ?? '') === tid);
    const dependents = list.filter(t => {
      if (String(t.id) === tid) return false;
      return Number.isFinite(tnum) && parsePredTokens(String(t.pred || t.predecessor || '')).some(p => p.id === tnum);
    });

    return { target, children, dependents };
  }

  function applyTaskDeletion(tasks, targetId, { deleteChildren = false } = {}) {
    const key = String(targetId ?? '');
    const list = tasks || [];
    const target = list.find(t => String(t.id) === key || (t.num != null && String(t.num) === key));
    const removedIds = new Set(target ? [String(target.id)] : [key]);
    const removedNums = new Set();
    if (target && target.num != null && Number.isFinite(Number(target.num))) removedNums.add(Number(target.num));
    else if (Number.isFinite(Number(targetId))) removedNums.add(Number(targetId));

    if (deleteChildren) {
      let changed = true;
      while (changed) {
        changed = false;
        for (const t of list) {
          const pid = String(t.parent ?? t.parentId ?? '');
          const tid = String(t.id);
          if (pid && removedIds.has(pid) && !removedIds.has(tid)) {
            removedIds.add(tid);
            if (t.num != null && Number.isFinite(Number(t.num))) removedNums.add(Number(t.num));
            else if (Number.isFinite(Number(t.id))) removedNums.add(Number(t.id));
            changed = true;
          }
        }
      }
    }

    return list
      .filter(t => !removedIds.has(String(t.id)))
      .map(t => {
        const next = { ...t };
        const pid = String(next.parent ?? next.parentId ?? '');
        if (!deleteChildren && pid && removedIds.has(pid)) {
          next.parent = '';
          if ('parentId' in next) next.parentId = null;
        }
        const field = next.pred !== undefined ? 'pred' : (next.predecessor !== undefined ? 'predecessor' : null);
        if (field && next[field]) {
          const filtered = parsePredTokens(String(next[field])).filter(p => !removedNums.has(p.id));
          next[field] = formatPredTokens(filtered);
        }
        return next;
      });
  }

  // Kaitkan validasi siklus langsung pada input #fPred dan tombol #saveTask
  function wirePredecessorGuard() {
    const predInput = document.getElementById('fPred');
    const errEl = document.getElementById('tErr');
    const saveBtn = document.getElementById('saveTask');
    if (!predInput || !saveBtn) return;

    function validateNow() {
      const typeEl = document.getElementById('fType');
      if (typeEl && typeEl.value === 'phase') {
        if (errEl && errEl.textContent.startsWith('Predecessor melingkar')) errEl.textContent = '';
        return null;
      }
      const taskList = typeof window.getActiveTasks === 'function' ? window.getActiveTasks() : (typeof tasks === 'function' ? tasks() : []);
      const curEdit = typeof editing !== 'undefined' ? editing : null;
      const editedNum = Number(predInput.dataset.taskNum || (curEdit && curEdit.num) || 0);
      if (!editedNum || !taskList.length) return null;
      const cycle = detectCircularPredecessor(taskList, editedNum, predInput.value);
      if (cycle && errEl) {
        errEl.textContent = `Predecessor melingkar terdeteksi: ${cycle.map(id => `#${id}`).join(' → ')}. Simpan dibatalkan agar tanggal tidak rusak.`;
      } else if (errEl && errEl.textContent.startsWith('Predecessor melingkar')) {
        errEl.textContent = '';
      }
      return cycle;
    }

    window.rcValidatePredCycle = validateNow;
    predInput.addEventListener('blur', validateNow);
    predInput.addEventListener('input', validateNow);
    saveBtn.addEventListener('click', ev => {
      if (validateNow()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    }, true);
  }

  /* -------------------------------------------------------------------------
   * 3. Simpan saat tab ditutup (hindari plafon ~64 KB keepalive dengan memisahkan snaps)
   * ------------------------------------------------------------------------- */
  function utf8ByteLength(str) {
    return new TextEncoder().encode(str).length;
  }

  function buildCompactProjectPayload(project) {
    // Versi/snapshot (snaps) disimpan terpisah ke tabel proj_ver, bukan ikut di beacon unload.
    const { snaps, versions, history, ...compact } = project || {};
    return compact;
  }

  function flushOnUnload(url, headers, project) {
    const body = JSON.stringify(buildCompactProjectPayload(project));
    const size = utf8ByteLength(body);

    if (size <= KEEPALIVE_SAFE_BYTES && typeof fetch === 'function') {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body,
        keepalive: true
      }).catch(() => queuePendingSync(url, headers, body));
      return { sentVia: 'keepalive', bytes: size };
    }

    // Payload besar (>56 KB): simpan antrean lokal dan kirim fetch reguler tanpa keepalive.
    queuePendingSync(url, headers, body);
    if (typeof fetch === 'function') {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body
      }).then(res => {
        if (res.ok) clearPendingSync();
      }).catch(() => {});
    }
    return { sentVia: 'queued-fallback', bytes: size };
  }

  function queuePendingSync(url, headers, body) {
    safeStorageSet(PENDING_SYNC_KEY, JSON.stringify({
      url,
      headers,
      body,
      savedAtWib: `${wibTodayDMY()} WIB`
    }));
  }

  function clearPendingSync() {
    try { localStorage.removeItem(PENDING_SYNC_KEY); } catch (_) {}
  }

  /* -------------------------------------------------------------------------
   * 4. Kuota penyimpanan browser: pangkas snapshot lama & tampilkan peringatan
   * ------------------------------------------------------------------------- */
  function isQuotaError(err) {
    return Boolean(err && (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    ));
  }

  function pruneStoredSnapshots(keepLatest = 3) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || (k !== 'alurkerja.v2' && !k.includes('rencala') && !k.includes('app_state'))) continue;
        const raw = localStorage.getItem(k);
        if (!raw || raw[0] !== '{') continue;
        const parsed = JSON.parse(raw);
        let modified = false;
        const trimArr = obj => {
          if (Array.isArray(obj?.snaps) && obj.snaps.length > keepLatest) {
            obj.snaps = obj.snaps.slice(-keepLatest);
            modified = true;
          }
        };
        trimArr(parsed);
        if (Array.isArray(parsed.projects)) parsed.projects.forEach(trimArr);
        if (modified) localStorage.setItem(k, JSON.stringify(parsed));
      }
    } catch (_) {}
  }

  function showQuotaBanner(message) {
    let el = document.getElementById('rcQuotaBanner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rcQuotaBanner';
      el.setAttribute('role', 'alert');
      el.innerHTML = `
        <div class="rc-qb-msg"></div>
        <button type="button" data-rc-bkp>Cadangkan JSON</button>
        <button type="button" data-rc-close aria-label="Tutup peringatan">Tutup</button>
      `;
      el.querySelector('[data-rc-bkp]').addEventListener('click', () => {
        document.getElementById('bkp')?.click();
      });
      el.querySelector('[data-rc-close]').addEventListener('click', () => {
        el.hidden = true;
      });
      document.body.appendChild(el);
    }
    el.querySelector('.rc-qb-msg').textContent = message;
    el.hidden = false;
  }

  function safeStorageSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (err) {
      if (!isQuotaError(err)) throw err;
      pruneStoredSnapshots(3);
      try {
        localStorage.setItem(key, value);
        showQuotaBanner('Penyimpanan browser sempat penuh. Versi lama dipangkas otomatis menjadi 3 versi terbaru agar perubahan tetap tersimpan.');
        return true;
      } catch (err2) {
        showQuotaBanner('Penyimpanan browser penuh dan perubahan terakhir belum tersimpan lokal. Unduh cadangan JSON sekarang lalu bersihkan versi proyek lama.');
        return false;
      }
    }
  }

  /* -------------------------------------------------------------------------
   * 5a. Undo (Ctrl+Z) terisolasi per proyek aktif
   * ------------------------------------------------------------------------- */
  const projectUndoStacks = new Map();
  const MAX_UNDO_PER_PROJECT = 30;

  function safeClone(val) {
    return typeof structuredClone === 'function' ? structuredClone(val) : JSON.parse(JSON.stringify(val));
  }
  function pushProjectUndo(projectId, snapshot) {
    if (!projectId) return;
    const key = String(projectId);
    const list = projectUndoStacks.get(key) || [];
    list.push(safeClone(snapshot));
    if (list.length > MAX_UNDO_PER_PROJECT) list.shift();
    projectUndoStacks.set(key, list);
  }

  function popProjectUndo(projectId) {
    const key = String(projectId || '');
    const list = projectUndoStacks.get(key);
    if (!list || !list.length) return null;
    return list.pop();
  }

  /* -------------------------------------------------------------------------
   * Keamanan klien: bersihkan password plaintext lama di localStorage
   * ------------------------------------------------------------------------- */
  function scrubPlaintextProjectPasswords() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && LEGACY_PW_PATTERNS.some(re => re.test(k))) toRemove.push(k);
      }
      toRemove.forEach(k => localStorage.removeItem(k));
    } catch (_) {}
  }

  scrubPlaintextProjectPasswords();

  function wireAdminSessionAutoRefresh() {
    // Sesi admin dikelola melalui modul AUTH & adminRpc di scope inti.
  }

  /* -------------------------------------------------------------------------
   * Enhancement 1: Panel "Status Jadwal"
   * ------------------------------------------------------------------------- */
  function normalizeToIso(value) {
    if (value == null || value === '') return '';
    if (typeof value === 'number' && Number.isFinite(value)) {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
    }
    const s = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    }
    const parsed = Date.parse(s);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString().slice(0, 10) : '';
  }

  function evaluateScheduleRhythm(tasks, todayIso = wibTodayISO()) {
    const items = (tasks || []).filter(t => t.type !== 'phase');
    const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
    const dayMs = 86400 * 1000;

    let overdue = 0;
    let dueSoon = 0;
    let unlinked = 0;
    let completed = 0;

    const referencedIds = new Set();
    for (const t of items) {
      for (const p of parsePredTokens(String(t.pred || t.predecessor || ''))) {
        referencedIds.add(p.id);
      }
    }

    for (const t of items) {
      const rawStatus = String(t.stat || t.status || '').toLowerCase();
      if (rawStatus === 'done') {
        completed++;
        continue;
      }
      const endIso = normalizeToIso(t.end || t.selesai);
      if (endIso) {
        const diffDays = Math.round((Date.parse(`${endIso}T00:00:00Z`) - todayMs) / dayMs);
        if (diffDays < 0) overdue++;
        else if (diffDays <= 3) dueSoon++;
      }
      const hasPred = parsePredTokens(String(t.pred || t.predecessor || '')).length > 0;
      const tNum = t.num != null ? Number(t.num) : Number(t.id);
      const hasSucc = Number.isFinite(tNum) && referencedIds.has(tNum);
      if (!hasPred && !hasSucc && items.length > 1) unlinked++;
    }

    let tone = 'calm';
    let label = 'Sesuai jadwal';
    let narrative = 'Semua aktivitas berjalan sesuai jadwal dan belum ada yang melewati tenggat.';
    if (overdue > 0) {
      tone = overdue >= 3 ? 'alert' : 'watch';
      label = overdue >= 3 ? 'Perlu tindakan segera' : 'Ada keterlambatan';
      narrative = `${overdue} aktivitas sudah lewat tenggat (per ${wibTodayDMY()} WIB). Sebaiknya cek prioritas atau perbarui jadwalnya.`;
    } else if (dueSoon > 0 || unlinked > 2) {
      tone = 'watch';
      label = 'Perlu dicek';
      if (dueSoon > 0 && unlinked > 2) {
        narrative = `${dueSoon} aktivitas jatuh tempo dalam 3 hari ke depan dan ${unlinked} aktivitas belum memiliki keterkaitan (predecessor).`;
      } else if (dueSoon > 0) {
        narrative = `${dueSoon} aktivitas jatuh tempo dalam 3 hari ke depan. Pastikan progresnya tetap aman.`;
      } else {
        narrative = `${unlinked} aktivitas belum memiliki keterkaitan (predecessor) dengan aktivitas lain.`;
      }
    }

    return { tone, label, narrative, overdue, dueSoon, unlinked, completed, total: items.length };
  }

  function renderScheduleRhythmPanel(tasks) {
    const r = evaluateScheduleRhythm(tasks);
    const wrap = document.createElement('section');
    wrap.className = 'rc-pulse-card';
    wrap.innerHTML = `
      <div class="rc-pulse-head">
        <h3>Status Jadwal</h3>
        <span class="rc-pulse-pill ${r.tone}">${r.label}</span>
      </div>
      <p class="rc-pulse-lead">${r.narrative}</p>
      <div class="rc-pulse-grid">
        <div class="rc-pulse-item"><small>Terlambat</small><b>${r.overdue} aktivitas</b></div>
        <div class="rc-pulse-item"><small>Jatuh tempo ≤ 3 hari</small><b>${r.dueSoon} aktivitas</b></div>
        <div class="rc-pulse-item" title="Aktivitas tanpa predecessor maupun successor"><small>Tanpa keterkaitan</small><b>${r.unlinked} aktivitas</b></div>
        <div class="rc-pulse-item"><small>Selesai</small><b>${r.completed} / ${r.total}</b></div>
      </div>
    `;
    return wrap;
  }

  /* -------------------------------------------------------------------------
   * Enhancement 2: Simpan proyek aktif sebagai template kustom
   * ------------------------------------------------------------------------- */
  function loadLocalTemplates() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_TPL_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function loadCustomTemplates() {
    const srv = Array.isArray(window.__rcSrvTemplates) ? window.__rcSrvTemplates : [];
    const loc = loadLocalTemplates().map(t => Object.assign({}, t, { source: t.source || 'local' }));
    return [...srv, ...loc];
  }

  function buildTemplateTasks(taskList) {
    const sorted = (taskList || []).slice().sort((a, b) => {
      const ao = a.ord != null ? a.ord : (a.num || 0);
      const bo = b.ord != null ? b.ord : (b.num || 0);
      return ao - bo;
    });
    return sorted.map(t => ({
      id: t.id,
      num: t.num,
      type: t.type || 'task',
      parent: t.parent ?? t.parentId ?? null,
      title: t.title || '',
      prio: t.prio || 'sedang',
      dur: t.type === 'milestone' ? 0 : (t.dur || 1),
      pred: t.pred || t.predecessor || '',
      note: t.note || ''
    }));
  }

  function saveProjectAsTemplate(name, taskList) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return null;
    const id = `custom:${Date.now()}`;
    const templateTasks = buildTemplateTasks(taskList);
    const next = [...loadLocalTemplates(), { id, name: cleanName, tasks: templateTasks, createdAt: wibTodayISO(), source: 'local' }];
    if (!safeStorageSet(CUSTOM_TPL_KEY, JSON.stringify(next))) return null;
    syncCustomTemplatesIntoDropdown();
    return { id, name: cleanName, count: templateTasks.length, source: 'local' };
  }

  function deleteLocalTemplate(id) {
    const next = loadLocalTemplates().filter(t => t.id !== id);
    safeStorageSet(CUSTOM_TPL_KEY, JSON.stringify(next));
    syncCustomTemplatesIntoDropdown();
  }

  function syncCustomTemplatesIntoDropdown() {
    const sel = document.getElementById('pTpl');
    if (!sel) return;
    sel.querySelectorAll('option[data-custom-tpl]').forEach(o => o.remove());
    for (const tpl of loadCustomTemplates()) {
      const opt = document.createElement('option');
      opt.value = tpl.id;
      opt.dataset.customTpl = '1';
      const prefix = tpl.source === 'server' ? 'Template tim (server)' : 'Template lokal';
      const cnt = Array.isArray(tpl.tasks) ? tpl.tasks.length : 0;
      opt.textContent = `${prefix}: ${tpl.name} (${cnt} item)`;
      sel.appendChild(opt);
    }
  }

  function openSaveTplModal() {
    const ov = document.getElementById('ovSaveTpl');
    const inp = document.getElementById('saveTplName');
    const err = document.getElementById('saveTplErr');
    const taskList = typeof window.getActiveTasks === 'function' ? window.getActiveTasks() : (typeof tasks === 'function' ? tasks() : []);
    if (!taskList.length) {
      if (typeof toast === 'function') toast('Tambahkan minimal 1 aktivitas sebelum menyimpan template.');
      return;
    }
    const defaultName = (document.getElementById('ptitle')?.textContent || 'Template CR').trim();
    if (!ov || !inp) return;
    inp.value = defaultName;
    if (err) err.textContent = '';
    ov.classList.add('on');
    setTimeout(() => { inp.focus(); inp.select(); }, 20);
  }

  function wireSaveTplModal() {
    const go = document.getElementById('saveTplGo');
    const inp = document.getElementById('saveTplName');
    const err = document.getElementById('saveTplErr');
    const ov = document.getElementById('ovSaveTpl');
    if (!go || !inp || go.dataset.rcWired) return;
    go.dataset.rcWired = '1';

    async function submit() {
      const name = inp.value.trim();
      if (!name) {
        if (err) err.textContent = 'Isi nama template terlebih dahulu.';
        inp.focus();
        return;
      }
      const taskList = typeof window.getActiveTasks === 'function' ? window.getActiveTasks() : (typeof tasks === 'function' ? tasks() : []);
      if (!taskList.length) {
        if (err) err.textContent = 'Proyek belum memiliki aktivitas untuk disimpan.';
        return;
      }
      go.disabled = true;
      if (err) err.textContent = '';
      try {
        if (typeof window.__rcSaveServerTemplate === 'function') {
          const srv = await window.__rcSaveServerTemplate(name, buildTemplateTasks(taskList));
          if (srv && srv.ok) {
            syncCustomTemplatesIntoDropdown();
            if (ov) ov.classList.remove('on');
            if (typeof toast === 'function') toast(`Template "${srv.name}" tersimpan di server (${srv.count} item) dan tersedia untuk semua perangkat.`);
            return;
          }
        }
        const saved = saveProjectAsTemplate(name, taskList);
        if (saved) {
          if (ov) ov.classList.remove('on');
          if (typeof toast === 'function') toast(`Template "${saved.name}" tersimpan lokal di browser (${saved.count} item).`);
        } else if (err) {
          err.textContent = 'Gagal menyimpan template.';
        }
      } finally {
        go.disabled = false;
      }
    }

    go.addEventListener('click', submit);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
  }

  function injectHeaderButtons() {
    const more = document.getElementById('hMore');
    if (!more || more.dataset.rcPatched) return;
    more.dataset.rcPatched = '1';

    const saveTplBtn = document.createElement('button');
    saveTplBtn.type = 'button';
    saveTplBtn.className = 'btn ghost';
    saveTplBtn.id = 'rcSaveTplBtn';
    saveTplBtn.textContent = 'Simpan sebagai template';
    saveTplBtn.hidden = true;
    saveTplBtn.addEventListener('click', openSaveTplModal);

    const projSec = document.getElementById('hSecProj') || more;
    projSec.appendChild(saveTplBtn);
    if (typeof syncToolbar === 'function') syncToolbar();
    else if (typeof syncHeaderSections === 'function') syncHeaderSections();
  }

  function init() {
    wirePredecessorGuard();
    syncCustomTemplatesIntoDropdown();
    wireSaveTplModal();
    injectHeaderButtons();
    if (typeof S !== 'undefined' && S.view === 'dash' && typeof renderLite === 'function') {
      try { renderLite(); } catch (_) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // API publik untuk dihubungkan ke handler inti index.html
  window.RencalaPatch = {
    wibTodayISO,
    wibTodayDMY,
    parsePredTokens,
    detectCircularPredecessor,
    planTaskDeletion,
    applyTaskDeletion,
    buildCompactProjectPayload,
    flushOnUnload,
    showQuotaBanner,
    safeStorageSet,
    pushProjectUndo,
    popProjectUndo,
    wireAdminSessionAutoRefresh,
    evaluateScheduleRhythm,
    renderScheduleRhythmPanel,
    loadCustomTemplates,
    loadLocalTemplates,
    deleteLocalTemplate,
    syncCustomTemplatesIntoDropdown,
    buildTemplateTasks,
    saveProjectAsTemplate
  };
})();

/* ======================================================================
   [8/9] Hardening v2: peringatan siklus dan pengaman anti-freeze
   ====================================================================== */
(function(){
  // Peringatan siklus predecessor bila terdeteksi setelah render
  let lastCycKey='';
  const origSched=window.schedule;
  if(typeof origSched==='function'){
    window.schedule=function(){
      origSched.apply(this,arguments);
      const k=Array.isArray(window.SCHED_CYCLES)?window.SCHED_CYCLES.join(','):'';
      if(k&&k!==lastCycKey&&typeof toast==='function'){
        lastCycKey=k;
        toast('Siklus predecessor terdeteksi pada ID: '+k+'. Perbaiki agar tanggal tidak melompat.');
      }else if(!k){lastCycKey='';}
    };
  }
  // Pengaman anti-freeze bila ada overlay/pointer-events tertinggal
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      document.body.style.pointerEvents='';
      const bg=document.getElementById('bootGate');if(bg)bg.remove();
    }
  });
})();

/* ======================================================================
   [9/9] Panel Help (tombol ? dan Esc)
   ====================================================================== */
(function initRencalaHelp(){
  const trigger=document.getElementById("btnRencalaHelp");
  const backdrop=document.getElementById("rencalaHelpBackdrop");
  const closeBtn=document.getElementById("btnCloseRencalaHelp");
  const doneBtn=document.getElementById("btnDoneRencalaHelp");
  if(!trigger||!backdrop)return;
  const tabsEl=document.getElementById("rcHelpTabs"),bodyEl=document.getElementById("rcHelpBody");
  function ensureHelpBody(){
    const tpl=document.getElementById("rcHelpBodyTpl");
    if(tpl&&bodyEl&&!bodyEl.childElementCount){bodyEl.appendChild(tpl.content.cloneNode(true));tpl.remove()}
  }
  function showTab(k){
    ensureHelpBody();
    if(!tabsEl||!bodyEl)return;
    tabsEl.querySelectorAll(".rc-help-tab").forEach(b=>{const on=b.dataset.tab===k;b.classList.toggle("is-active",on);b.setAttribute("aria-selected",on?"true":"false")});
    bodyEl.querySelectorAll(".rc-help-panel").forEach(x=>x.classList.toggle("is-active",x.dataset.panel===k));
    bodyEl.scrollTop=0;
  }
  if(tabsEl)tabsEl.addEventListener("click",e=>{const b=e.target.closest(".rc-help-tab");if(b)showTab(b.dataset.tab)});
  function openHelp(){
    ensureHelpBody();
    showTab("mulai");
    if(typeof setDrawer==="function")setDrawer(false);
    document.body.classList.remove("drawer");
    const side=document.getElementById("side");
    if(side)side.classList.remove("open");
    const mb=document.getElementById("menuBtn");
    if(mb)mb.setAttribute("aria-expanded","false");
    backdrop.classList.add("is-open");
    if(closeBtn)closeBtn.focus();
  }
  function closeHelp(){
    backdrop.classList.remove("is-open");
    const wel=document.getElementById("rcWelcome");
    if(wel&&!wel.hidden){const wh=document.getElementById("rcWelHelp");if(wh)wh.focus();return}
    trigger.focus();
  }
  trigger.addEventListener("click",openHelp);
  if(closeBtn)closeBtn.addEventListener("click",closeHelp);
  if(doneBtn)doneBtn.addEventListener("click",closeHelp);
  backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeHelp()});
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&backdrop.classList.contains("is-open")){e.preventDefault();closeHelp();return}
    const el=e.target,tag=(el&&el.tagName)||"";
    const typing=tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||Boolean(el&&el.isContentEditable);
    if(e.key==="?"&&!typing&&!backdrop.classList.contains("is-open")){e.preventDefault();openHelp();}
  });
})();
;
/* ======================================================================
   [10] Peran Viewer / Editor per proyek (disetujui Admin)
   - Semua orang membuka link yang sama dan otomatis jadi Viewer.
   - "Minta akses edit" mengirim permintaan per proyek; Admin menyetujui di menu Admin.
   - Izin dicek di SERVER (fungsi rc_guard di Supabase). Bagian di bawah hanya
     menyesuaikan tampilan supaya Viewer tidak melihat tombol yang tidak bisa dipakai.
   ====================================================================== */
(function(){
  const R={loaded:false,legacy:false,uid:null,admin:false,canCreate:false,map:{},del:{},err:null,pending:0};
  const CK='rencala.role.cache',NAME='rencala.me';
  const ST={pending:'Menunggu',approved:'Disetujui',rejected:'Ditolak',revoked:'Dicabut'};
  const KEEP=new Set(['bnq','bnsort','rkAll','blSel','pYear','unlockPw','unlockRem','pdQ','pdF','prChildSel']);
  const RO_VIEW=['ovTask','ovRisk'];
  const RO_BLOCK=['ovShift','ovDup','ovProjInfo','ovPw','ovVer'];
  let EDF='pending',loading=false,again=false,warned=false,first=true;

  const myName=()=>{try{return(localStorage.getItem(NAME)||'').trim()}catch(e){return''}};
  const setName=v=>{try{localStorage.setItem(NAME,v)}catch(e){}};
  const noteSql=()=>{if(!warned){warned=true;toast('Fungsi approval belum ada di Supabase. Jalankan supabase-editor-approval.sql.')}};

  function stOf(id){if(R.admin)return'admin';const e=R.map[id];return e?e.status:'none'}
  function canEdit(id){
    if(typeof LK!=='undefined'&&LK[id]&&LK[id].stale)return false;   // data belum termuat penuh (server lama): jangan pernah kirim perubahan
    if(!R.admin&&typeof isSmp==='function'&&isSmp(S.projects.find(p=>p.id===id)))return false;   // proyek contoh dibekukan
    if(R.legacy)return true;
    if(!R.loaded)return false;
    if(R.admin)return true;
    const e=R.map[id];if(e&&e.status==='approved')return true;
    return !!id&&typeof SYNCED!=='undefined'&&SYNCED[id]===undefined&&R.canCreate;   // proyek baru milik pembuatnya
  }
  const anyEdit=()=>R.legacy||(R.loaded&&(R.admin||R.canCreate));           // boleh membuat proyek baru
  const isAdm=()=>R.legacy||(R.loaded&&R.admin);                            // kalender/parameter: admin saja
  const isEditor=()=>R.legacy||(R.loaded&&(R.admin||Object.values(R.map).some(e=>e&&e.status==='approved')));
  const ctxId=()=>(S.view==='home'||S.view==='admin')?null:(S.view==='params'?'*':(S.cur||null));
  const isRO=()=>{const c=ctxId();if(c===null)return false;if(c==='*')return !isAdm();return !canEdit(c)};
  const deny=()=>toast('Mode lihat saja. Minta akses edit ke admin dulu.');

  /* ---------- muat peran dari server ---------- */
  async function load(){
    if(loading){again=true;return}
    loading=true;
    const was=R.loaded,prevMap=R.map,prevKey=JSON.stringify([R.admin,R.map,R.canCreate,R.legacy,R.del]);
    try{
      await AUTH.ensure();
      let w=await rpc('editor_whoami',{},true);
      if(AUTH.admin()&&!w.is_admin){AUTH.setAdmin(null);w=await rpc('editor_whoami',{},true)}   // sesi admin tersimpan sudah tidak berlaku
      R.uid=w.uid;R.admin=!!w.is_admin;R.canCreate=!!w.can_create;R.map=w.projects||{};R.del=w.del_requests||{};
      R.loaded=true;R.legacy=false;R.err=null;
      try{localStorage.setItem(CK,JSON.stringify({uid:w.uid,admin:R.admin,canCreate:R.canCreate,map:R.map}))}catch(e){}
    }catch(e){
      {
        R.err=(e&&e.message)||'gagal';
        if(!R.loaded){   // offline: pakai peran terakhir yang diketahui; server tetap menolak kalau salah
          try{const c=JSON.parse(localStorage.getItem(CK)||'null');
            if(c&&c.uid&&c.uid===AUTH.uid())Object.assign(R,{uid:c.uid,admin:!!c.admin&&!!AUTH.admin(),canCreate:!!c.canCreate,map:c.map||{},loaded:true})}catch(x){warn('cache peran',x)}
        }
      }
    }finally{loading=false}
    const key=JSON.stringify([R.admin,R.map,R.canCreate,R.legacy,R.del]);
    const id=S.cur,b=prevMap[id]&&prevMap[id].status,a=R.map[id]&&R.map[id].status;
    if(was&&id&&b!==a){
      if(a==='approved')toast('Akses edit proyek ini disetujui');
      else if(a==='revoked')toast('Akses edit proyek ini dicabut admin');
      else if(a==='rejected')toast('Permintaan akses edit ditolak admin');
    }
    if(R.admin)await pend();else if(R.pending){R.pending=0;badge0()}
    window.__rld=window.__rld||{};
    if(key!==prevKey||first){
      const changed=was&&key!==prevKey;
      first=false;
      try{renderLite()}catch(e){paint()}
      document.querySelectorAll('.ov.on').forEach(o=>{try{guardOverlay(o)}catch(e){}});
      if(changed&&typeof cloudLoad==='function'&&typeof SB_ON!=='undefined'&&SB_ON){
        try{await cloudLoad()}catch(e){}
      }else if(typeof cloudPush==='function'&&typeof cloudReady!=='undefined'&&cloudReady){
        cloudPush();
      }
    }
    if(again){again=false;load()}
  }
  function reset(){Object.assign(R,{loaded:false,legacy:false,uid:null,admin:false,canCreate:false,map:{},del:{},pending:0});badge0()}

  /* ---------- tampilan ---------- */
  function paint(){
    const ro=isRO();
    document.body.classList.toggle('ro',ro);
    document.body.classList.toggle('nocreate',!anyEdit());
    {const hm=document.getElementById('hMore');
     if(hm){
       hm.querySelectorAll('#hSecProj .btn,#hSecVer .btn,#hSecSec .btn,#hSecDanger .btn').forEach(b=>{
         b.disabled=ro;
         if(ro){if(b.dataset.t0===undefined)b.dataset.t0=b.title||'';b.title='Hanya editor proyek yang bisa memakai ini'}
         else if(b.dataset.t0!==undefined){b.title=b.dataset.t0;delete b.dataset.t0}
       });
       const db=document.getElementById('delProj');
       if(db&&!db.classList.contains('danger')){
         if(!R.legacy&&!R.admin){
           if(!ro&&R.del[S.cur]==='pending'){db.disabled=true;db.textContent='Penghapusan menunggu admin'}
           else if(!ro)db.textContent='Ajukan penghapusan';
         }else if(db.textContent!=='Hapus proyek')db.textContent='Hapus proyek';
       }
       let n=document.getElementById('roMenuNote');
       if(ro&&R.loaded&&!R.legacy&&S.view!=='params'){
         if(!n){n=document.createElement('div');n.id='roMenuNote';n.className='ro-note';hm.prepend(n);n.addEventListener('click',e=>{if(e.target.closest('button'))openReq()})}
         const st=stOf(S.cur);
         n.hidden=false;
         n.innerHTML='<span>'+ICO_EYE+' Mode lihat saja. Menu ini hanya aktif untuk editor proyek.</span>'+(st==='pending'?'<span>Permintaan Anda menunggu persetujuan admin.</span>':'<button type="button">'+(st==='rejected'||st==='revoked'?'Ajukan akses edit lagi':'Minta akses edit')+'</button>');
       }else if(n)n.hidden=true;
     }}
    const v=document.getElementById('view');
    if(v){
      if(ro){
        v.querySelectorAll('input,select,textarea').forEach(el=>{if(!KEEP.has(el.id)&&!el.disabled){el.disabled=true;el.dataset.roDis='1'}});
        v.querySelectorAll('[draggable="true"]').forEach(el=>{el.draggable=false;el.dataset.roDrag='1'});
      }else{
        v.querySelectorAll('[data-ro-dis="1"]').forEach(el=>{el.disabled=false;delete el.dataset.roDis});
        v.querySelectorAll('[data-ro-drag="1"]').forEach(el=>{el.draggable=true;delete el.dataset.roDrag});
      }
      if(S.view==='home'){
        v.querySelectorAll('[data-crp]').forEach(tr=>{const ok=canEdit(tr.dataset.crp);tr.querySelectorAll('.cr-in').forEach(i=>{i.disabled=!ok})});
        v.querySelectorAll('[data-bnaddchild]').forEach(b=>{b.hidden=!canEdit(b.dataset.bnaddchild)||!anyEdit()});
      }
    }
    const prjBox=document.getElementById('projects');
    if(prjBox)prjBox.querySelectorAll('[data-add-child]').forEach(b=>{b.hidden=!canEdit(b.dataset.addChild)||!anyEdit()});
    chip();
    if(S.view==='admin')decorEd();
  }
  function chip(){
    const lk=document.getElementById('lkChip');if(!lk)return;
    let c=document.getElementById('roChip');
    if(!c){
      c=document.createElement('span');c.id='roChip';c.className='rochip';c.hidden=true;lk.after(c);
      c.addEventListener('click',e=>{const bt=e.target.closest('button');if(!bt)return;if(bt.dataset.act==='release')releaseAccess();else openReq()});
    }
    const id=ctxId();
    if(R.legacy||id===null){c.hidden=true;return}
    let cls='',txt='',ico='',btn='',tip='',rel='';
    if(id==='*'){
      if(!R.loaded||isAdm()){c.hidden=true;return}
      ico=ICO_EYE;txt='Hanya lihat · kalender hanya bisa diubah admin';
    }else if(!R.loaded){
      if(!R.err){c.hidden=true;return}
      ico=ICO_WARN;txt='Hak akses belum bisa dicek';cls='warn';tip='Periksa koneksi internet, lalu muat ulang halaman.';
    }else{
      const s=stOf(id);
      if(s==='admin'){ico=ICO_KEY;txt='Admin';cls='ok'}
      else if(canEdit(id)){ico=ICO_EDIT;txt='Editor';cls='ok'}
      else if(s==='pending'){ico=ICO_HIST;txt='Menunggu persetujuan admin';cls='wait'}
      else if(s==='rejected'){txt='Permintaan ditolak';btn='Ajukan lagi'}
      else if(s==='revoked'){txt='Akses edit dicabut';btn='Ajukan lagi'}
      else{const vi=VIS[id]||{},pr=proj();if(vi.vis==='public'){ico=ICO_GLOBE;txt=pr&&pr.smp?'Contoh publik · hanya lihat':'Publik · hanya lihat'}else if(vi.grant){ico=ICO_KEY;txt='Akses lihat · hanya baca'}else if(vi.vis==='listed'){ico=ICO_EYE;txt='Akses disetujui · hanya lihat'}else{ico=ICO_EYE;txt='Hanya lihat'}btn='Minta akses edit';if(vi.grant)rel='<button type="button" data-act="release">Lepas akses</button>'}
    }
    c.hidden=false;c.className='rochip'+(cls?' '+cls:'');c.title=tip;
    c.innerHTML='<span>'+(ico?ico+' ':'')+esc(txt)+'</span>'+(btn?'<button type="button">'+esc(btn)+'</button>':'')+rel;
  }

  /* ---------- minta akses edit ---------- */
  function openReq(){
    const p=proj();if(!p)return;
    if(!R.loaded){toast('Belum terhubung ke server. Coba lagi sebentar.');return}
    document.getElementById('edReqInfo').textContent='Proyek: '+p.name+'. Admin akan menerima notifikasi email & dapat menyetujui permintaan ini dari menu Admin.';
    document.getElementById('edReqName').value=myName();
    document.getElementById('edReqErr').textContent='';
    document.getElementById('ovEdReq').classList.add('on');
    setTimeout(()=>document.getElementById('edReqName').focus(),30);
  }
  async function submitReq(){
    const p=proj(),inp=document.getElementById('edReqName'),err=document.getElementById('edReqErr'),btn=document.getElementById('edReqGo');
    const nm=inp.value.trim();
    if(nm.length<2){err.textContent='Isi nama Anda (minimal 2 huruf) agar admin mengenali Anda.';return}
    btn.disabled=true;err.textContent='';
    try{
      const r=await rpc('editor_request',{p_project:p.id,p_name:nm});
      if(!r||r.ok!==true){
        err.textContent=r&&r.err==='notfound'?'Proyek ini belum tersimpan di server. Tunggu badge hijau "tersimpan", lalu coba lagi.'
          :r&&r.err==='name'?'Nama harus 2 sampai 40 huruf.'
          :r&&r.err==='auth'?'Perangkat belum punya identitas. Muat ulang halaman lalu coba lagi.':'Permintaan gagal dikirim.';
        return;
      }
      if(nm)setName(nm);
      if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('name');
      closeAll();
      toast(r.status==='approved'?'Anda sudah menjadi editor proyek ini':'Permintaan terkirim. Tunggu persetujuan admin.');
      await load();
      if(r.status==='approved'&&typeof cloudLoad==='function'&&SB_ON)await cloudLoad();
    }catch(e){err.textContent='Tidak dapat menghubungi server ('+((e&&e.message)||'error')+').'}
    finally{btn.disabled=false}
  }

  /* ---------- panel persetujuan di menu Admin ---------- */
  function badge0(){
    const b=document.getElementById('goAdmin');const s=b&&b.querySelector('.edbadge');if(s)s.remove();
    const sm=document.querySelector('#grpSet > summary .set-edbadge');if(sm)sm.remove();
  }
  async function pend(){
    const before=R.pending;
    /* Panggil RPC admin hanya dengan token ADMIN yang masih aktif. Kalau sesi admin sudah
       hilang (logout / login sedang berganti), jangan kirim apa pun -> tidak ada 403. */
    let tok=null;
    try{await AUTH.ensure()}catch(e){}
    const a0=AUTH.admin();tok=a0&&a0.access_token;
    if(!tok||!R.admin){R.pending=0;badge0();return}
    const still=()=>{const a=AUTH.admin();return !!(a&&a.access_token===tok)};
    const call=(fn,args)=>AUTH.rpcWith(tok,fn,args);
    try{const l=await call('admin_editor_list',{p_status:'pending'});R.pending=Array.isArray(l)?l.length:0}catch(e){R.pending=0}
    if(!still()){R.pending=0;badge0();return}
    try{const d=await call('admin_delete_list',{});R.pending+=Array.isArray(d)?d.length:0}catch(e){warn('admin_delete_list',e)}
    if(!still()){R.pending=0;badge0();return}
    try{const vr=await call('admin_view_req_list',{p_status:'pending'});R.pending+=Array.isArray(vr)?vr.length:0}catch(e){}
    if(!still()){R.pending=0;badge0();return}
    const b=document.getElementById('goAdmin');
    if(b){
      let s=b.querySelector('.edbadge');
      if(R.pending>0){if(!s){s=document.createElement('span');s.className='edbadge';b.appendChild(s)}s.textContent=R.pending;s.title=R.pending+' permintaan menunggu (akses lihat / edit / hapus proyek)'}
      else if(s)s.remove();
    }
    const sm=document.querySelector('#grpSet > summary');
    if(sm){
      let sb=sm.querySelector('.set-edbadge');
      if(R.pending>0){if(!sb){sb=document.createElement('span');sb.className='edbadge set-edbadge';sm.appendChild(sb)}sb.textContent=R.pending;sb.title=R.pending+' permintaan menunggu di menu Admin'}
      else if(sb)sb.remove();
    }
    if(R.pending!==before&&S.view==='admin'){if(document.getElementById('rcEd'))adminList();if(document.getElementById('rcDel'))delList();if(document.getElementById('rcViewReq'))vrList();}
  }
  function decorEd(){
    const wrap=document.querySelector('.admin-wrap');
    if(!wrap||wrap.querySelector('#rcEd'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcEd';
    sec.innerHTML='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Persetujuan editor</h3>'
      +'<select id="edFilter" aria-label="Filter status"><option value="pending">Menunggu</option><option value="approved">Disetujui</option><option value="">Semua</option></select>'
      +'<button class="btn ghost" id="edReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Setujui atau cabut izin edit perangkat untuk setiap proyek.</p>'
      +'<div id="edBox"></div>';
    const k=wrap.querySelector('.admin-kpis');k?k.after(sec):wrap.appendChild(sec);
    const f=sec.querySelector('#edFilter');f.value=EDF;
    f.addEventListener('change',()=>{EDF=f.value;adminList()});
    sec.querySelector('#edReload').addEventListener('click',()=>{adminList();pend()});
    adminList();
    decorDel();
  }
  const pname=id=>{const p=S.projects.find(x=>x.id===id);return p?p.name:id+' (tidak ada di perangkat ini)'};
  const when=s=>{try{return new Date(s).toLocaleString('id-ID',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return s||''}};
  function acts(r){
    const a=(st,l,c)=>'<button type="button" class="btn'+(c?' '+c:'')+'" data-ed="'+st+'" data-ep="'+esc(r.project_id)+'" data-eu="'+esc(r.user_id)+'">'+l+'</button>';
    if(r.status==='pending')return a('approved','Setujui')+a('rejected','Tolak','ghost');
    if(r.status==='approved')return a('revoked','Cabut','ghost');
    return a('approved','Setujui','ghost');
  }
  function decorDel(){
    const wrap=document.querySelector('.admin-wrap');
    if(!wrap||wrap.querySelector('#rcDel'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcDel';
    sec.innerHTML='<div class="admin-ph"><h3>Permintaan hapus proyek</h3><button class="btn ghost" id="delReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Setujui atau tolak pengajuan hapus proyek dari editor.</p><div id="delBox"></div>';
    const ed=wrap.querySelector('#rcEd');ed?ed.after(sec):wrap.appendChild(sec);
    sec.querySelector('#delReload').addEventListener('click',()=>{delList();pend()});
    delList();
    decorVR();
  }
  let VRF='pending';
  function decorVR(){
    const wrap=document.querySelector('.admin-wrap');
    if(!wrap||wrap.querySelector('#rcViewReq'))return;
    const sec=document.createElement('section');sec.className='admin-panel';sec.id='rcViewReq';
    sec.innerHTML='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;flex:1">Permintaan akses lihat</h3>'
      +'<select id="vrFilter" aria-label="Filter status akses lihat"><option value="pending">Menunggu</option><option value="approved">Disetujui</option><option value="">Semua</option></select>'
      +'<button class="btn ghost" id="vrReload" type="button">Muat ulang</button></div>'
      +'<p class="admin-note">Setujui atau tolak permintaan akses lihat dari Cari cepat untuk proyek berstatus Terdaftar (minta akses).</p>'
      +'<div id="vrBox"></div>';
    const anchor=wrap.querySelector('#rcDel')||wrap.querySelector('#rcEd');
    anchor?anchor.after(sec):wrap.appendChild(sec);
    const f=sec.querySelector('#vrFilter');f.value=VRF;
    f.addEventListener('change',()=>{VRF=f.value;vrList()});
    sec.querySelector('#vrReload').addEventListener('click',()=>{vrList();pend()});
    vrList();
  }
  function vrActs(r){
    const a=(st,l,c)=>'<button type="button" class="btn'+(c?' '+c:'')+'" data-vr="'+st+'" data-vp="'+esc(r.project_id)+'" data-vu="'+esc(r.user_id)+'">'+l+'</button>';
    if(r.status==='pending')return a('approved','Setujui')+a('rejected','Tolak','ghost');
    if(r.status==='approved')return a('revoked','Cabut','ghost');
    return a('approved','Setujui','ghost');
  }
  async function vrList(){
    const box=document.getElementById('vrBox');if(!box)return;
    box.innerHTML='<div class="admin-empty">Memuat…</div>';
    try{
      const L=await adminRpc('admin_view_req_list',{p_status:VRF||null});
      if(!Array.isArray(L)||!L.length){box.innerHTML='<div class="admin-empty">'+(VRF==='pending'?'Tidak ada permintaan akses lihat yang menunggu.':'Belum ada data.')+'</div>';return}
      box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Proyek &amp; peminta</th><th>Diminta</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'
        +L.map(r=>'<tr><td><b>'+esc(r.project_name||pname(r.project_id))+(r.project_key?' <span class="mut">['+esc(r.project_key)+']</span>':'')+'</b><div class="mut">'+esc(r.name||'Tanpa nama')+' · perangkat '+esc(String(r.user_id).slice(0,8))+'</div>'+(r.note&&String(r.note).trim()?'<div class="vr-note-disp">'+esc(String(r.note).trim())+'</div>':'')+'</td>'
          +'<td>'+esc(when(r.requested_at))+'</td>'
          +'<td><span class="admin-status '+(r.status==='approved'?'open':(r.status==='pending'?'':'locked'))+'">'+esc(ST[r.status]||r.status)+'</span></td>'
          +'<td><div class="admin-actions">'+vrActs(r)+'</div></td></tr>').join('')
        +'</tbody></table></div>';
    }catch(e){
      const msg=(e&&e.message)||'error';
      if(/404|not found|could not find/i.test(msg)){
        box.innerHTML='<div class="admin-empty">Fitur direktori belum aktif di server. Jalankan <b>supabase-visibility-directory.sql</b> di Supabase SQL Editor untuk mengaktifkan persetujuan akses lihat.</div>';
      }else{
        box.innerHTML='<div class="admin-empty">Gagal memuat: '+esc(msg)+'. Pastikan supabase-visibility-directory.sql sudah dijalankan.</div>';
      }
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-vr]');if(!b)return;
    const st=b.dataset.vr;
    if(st==='revoked'&&!(await rcConfirm('Cabut akses lihat?','Cabut izin lihat perangkat ini untuk proyek tersebut?','Cabut akses',true)))return;
    b.disabled=true;
    try{
      const r=await adminRpc('admin_view_req_decide',{p_project:b.dataset.vp,p_user:b.dataset.vu,p_status:st});
      if(!r||r.ok!==true)throw new Error('Server menolak perubahan.');
      toast(st==='approved'?'Akses lihat disetujui':st==='rejected'?'Permintaan ditolak':'Akses lihat dicabut');
      if(typeof window.rcInvalidateDir==='function')window.rcInvalidateDir();
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
    }catch(err){toast(err.message||'Gagal memproses.')}
    vrList();pend();
  });
  async function delList(){
    const box=document.getElementById('delBox');if(!box)return;
    box.innerHTML='<div class="admin-empty">Memuat…</div>';
    try{
      const L=await adminRpc('admin_delete_list',{});
      if(!Array.isArray(L)||!L.length){box.innerHTML='<div class="admin-empty">Tidak ada permintaan hapus yang menunggu.</div>';return}
      box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Proyek &amp; peminta</th><th>Diminta</th><th style="text-align:right">Aksi</th></tr></thead><tbody>'
        +L.map(r=>'<tr><td><b>'+esc(r.project_name||pname(r.project_id))+'</b><div class="mut">'+esc(r.name||'Tanpa nama')+' · perangkat '+esc(String(r.user_id).slice(0,8))+'</div></td>'
          +'<td>'+esc(when(r.requested_at))+'</td>'
          +'<td><div class="admin-actions"><button type="button" class="btn danger-solid" data-dl="approved" data-dp="'+esc(r.project_id)+'" data-du="'+esc(r.user_id)+'">Hapus proyek</button><button type="button" class="btn ghost" data-dl="rejected" data-dp="'+esc(r.project_id)+'" data-du="'+esc(r.user_id)+'">Tolak</button></div></td></tr>').join('')
        +'</tbody></table></div>';
    }catch(e){
      box.innerHTML='<div class="admin-empty">Gagal memuat: '+esc(e.message||'error')+'. Pastikan rencala-delete-approval.sql sudah dijalankan.</div>';
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-dl]');if(!b)return;
    const st=b.dataset.dl,id=b.dataset.dp;
    if(st==='approved'&&!(await rcConfirm('Hapus proyek permanen?','Hapus proyek ini PERMANEN dari server? Tindakan ini tidak bisa dibatalkan.','Hapus permanen',true)))return;
    b.disabled=true;
    try{
      const r=await adminRpc('admin_delete_decide',{p_project:id,p_user:b.dataset.du,p_status:st});
      if(!r||r.ok!==true)throw new Error('Server menolak perubahan.');
      if(st==='approved'){
        const delT=S.projects.find(x=>x.id===id),oldP=delT&&isChild(delT)?delT.parentId:'';
        S.projects.forEach(c=>{if(c.kind==='child'&&c.parentId===id){c.kind='standalone';c.parentId='';delete c.weight}});
        S.tasks=S.tasks.filter(t=>t.pid!==id);S.projects=S.projects.filter(x=>x.id!==id);
        if(oldP&&typeof normalizeParentKind==='function')normalizeParentKind(oldP);
        delete SYNCED[id];delete LK[id];try{delPW(id)}catch(x){}
        if(S.cur===id){S.cur=(S.projects[0]||{}).id;if(S.view!=='admin')S.view='home'}
        try{save()}catch(x){warn('save setelah hapus',x)}
        toast('Proyek dihapus');render();
        if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
      }else toast('Permintaan hapus ditolak');
    }catch(err){toast(err.message||'Gagal memproses.')}
    delList();pend();
  });
  async function adminList(){
    const box=document.getElementById('edBox');if(!box)return;
    box.innerHTML='<div class="admin-empty">Memuat…</div>';
    try{
      const L=await adminRpc('admin_editor_list',{p_status:EDF||null});
      if(!Array.isArray(L)||!L.length){box.innerHTML='<div class="admin-empty">'+(EDF==='pending'?'Tidak ada permintaan yang menunggu.':'Belum ada data.')+'</div>';return}
      box.innerHTML='<div style="overflow:auto"><table class="admin-table adm-log"><thead><tr><th>Proyek &amp; peminta</th><th>Diminta</th><th>Status</th><th>Aksi</th></tr></thead><tbody>'
        +L.map(r=>'<tr><td><b>'+esc(pname(r.project_id))+'</b><div class="mut">'+esc(r.name||'Tanpa nama')+' · perangkat '+esc(String(r.user_id).slice(0,8))+'</div></td>'
          +'<td>'+esc(when(r.requested_at))+'</td>'
          +'<td><span class="admin-status '+(r.status==='approved'?'open':(r.status==='pending'?'':'locked'))+'">'+esc(ST[r.status]||r.status)+'</span></td>'
          +'<td><div class="admin-actions">'+acts(r)+'</div></td></tr>').join('')
        +'</tbody></table></div>';
    }catch(e){
      box.innerHTML='<div class="admin-empty">Gagal memuat: '+esc(e.message||'error')+'. Pastikan supabase-editor-approval.sql sudah dijalankan.</div>';
    }
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest&&e.target.closest('[data-ed]');if(!b)return;
    const st=b.dataset.ed;
    if(st==='revoked'&&!(await rcConfirm('Cabut akses edit?','Cabut akses edit perangkat ini untuk proyek tersebut?','Cabut akses',true)))return;
    b.disabled=true;
    try{
      const r=await adminRpc('admin_editor_decide',{p_project:b.dataset.ep,p_user:b.dataset.eu,p_status:st});
      if(!r||r.ok!==true)throw new Error('Server menolak perubahan.');
      toast(st==='approved'?'Akses edit disetujui':st==='rejected'?'Permintaan ditolak':'Akses edit dicabut');
      if(typeof window.rcBroadcast==='function')window.rcBroadcast('role');
      await load();
    }catch(err){toast(err.message||'Gagal memproses.')}
    adminList();pend();
  });

  /* ---------- pengaman interaksi untuk Viewer (lapis kedua; lapis utama ada di server) ---------- */
  const inView=t=>{const v=document.getElementById('view');return !!(v&&t&&t.nodeType===1&&v.contains(t))};
  const stop=(e,say)=>{e.stopImmediatePropagation();e.preventDefault();if(say!==false)deny()};
  document.addEventListener('pointerdown',e=>{
    if(!isRO()||!inView(e.target))return;
    if(e.target.closest('.bar,.ms,.sum,.gr'))e.stopImmediatePropagation();   // tanpa preventDefault: klik tetap membuka detail
  },true);
  document.addEventListener('dragstart',e=>{if(isRO()&&inView(e.target))stop(e,false)},true);
  ['dragover','drop'].forEach(n=>document.addEventListener(n,e=>{if(isRO()&&inView(e.target))e.stopImmediatePropagation()},true));
  document.addEventListener('click',e=>{
    const t=e.target;if(!t||!t.closest||!inView(t))return;
    if(isRO()){
      if(t.closest('#qaPlus,#shiftBtn,#blBtn,#rkAdd,#bulkToggle,#archProj,#archRestoreBtn'))return stop(e);
      if(S.view==='params'&&t.closest('#pReset,[data-hdel],#hAdd'))return stop(e);
    }
    const pin=t.closest('[data-bnpin]');
    if(pin&&!canEdit(pin.dataset.bnpin))return stop(e);
    const bnc=t.closest('[data-bnaddchild]');
    if(bnc&&(!canEdit(bnc.dataset.bnaddchild)||!anyEdit()))return stop(e);
  },true);
  document.addEventListener('click',e=>{
    const sdc=e.target&&e.target.closest&&e.target.closest('[data-add-child]');
    if(sdc&&(!canEdit(sdc.dataset.addChild)||!anyEdit()))return stop(e);
  },true);
  document.addEventListener('keydown',e=>{
    if(!isRO())return;
    const t=e.target;
    if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)&&!/INPUT|TEXTAREA|SELECT/.test((t&&t.tagName)||'')){e.stopImmediatePropagation();e.preventDefault();return}
    if(inView(t)&&t.closest&&t.closest('.gr')&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.stopImmediatePropagation();e.preventDefault()}
  },true);

  /* wajib isi nama dulu sebelum membuat proyek baru, sekaligus beri pesan jelas jika batas non-admin tercapai */
  let nameBypass=false;
  document.addEventListener('click',e=>{
    if(nameBypass)return;
    const t=e.target&&e.target.closest&&e.target.closest('#addProj,#addProjHome,#rcEmptyNew,#bnEmptyNew,#addChildBtn,#pdAddChild,#ovAddChild,[data-add-child],[data-bnaddchild]');
    if(!t)return;
    if(!anyEdit()){
      e.stopImmediatePropagation();e.preventDefault();
      toast(R.loaded?'Batas pembuatan proyek non-admin (maks. 3 proyek) tercapai. Masuk sebagai Admin di Pengaturan → Admin untuk membuat proyek lagi.':'Sedang menghubungkan ke server. Coba lagi sebentar.');
      return;
    }
    if(myName())return;
    e.stopImmediatePropagation();e.preventDefault();
    toast('Isi nama Anda dulu sebelum membuat proyek');
    if(typeof window.rcAskName==='function')window.rcAskName(()=>{nameBypass=true;try{t.click()}finally{nameBypass=false}});
  },true);

  /* editor mengajukan penghapusan proyek; admin yang menyetujui */
  async function requestDelete(p){
    try{
      const r=await rpc('delete_request',{p_project:p.id,p_reason:'',p_name:myName()});
      if(r&&r.ok){R.del[p.id]='pending';toast('Permintaan hapus terkirim. Menunggu persetujuan admin.');paint()}
      else toast(r&&r.err==='notfound'?'Proyek belum tersimpan di server. Tunggu badge "tersimpan".':r&&r.err==='forbidden'?'Hanya editor proyek ini yang bisa mengajukan penghapusan.':'Permintaan gagal dikirim.');
    }catch(e){toast('Tidak dapat menghubungi server ('+((e&&e.message)||'error')+').')}
  }

  /* popup: detail aktivitas/risiko boleh dibuka tapi dikunci; popup pengubah data ditutup */
  function guardOverlay(o){
    const id=o.id;
    if(id==='ovPrint'||id==='ovExport')return;
    if(id==='ovProj'){if(!anyEdit()){closeAll();toast(R.loaded?'Batas pembuatan proyek tercapai. Hubungi admin untuk menambah.':'Belum terhubung ke server. Coba lagi sebentar.')}return}
    const ro=!canEdit(S.cur);
    o.classList.toggle('ro-ov',ro);
    if(!ro){
      if(RO_VIEW.includes(id))o.querySelectorAll('[data-ro-ov-dis="1"]').forEach(el=>{el.disabled=false;delete el.dataset.roOvDis});
      return;
    }
    if(RO_BLOCK.includes(id)){closeAll();deny();return}
    if(RO_VIEW.includes(id)){
      const lock=()=>o.querySelectorAll('input,select,textarea').forEach(el=>{if(!el.disabled){el.disabled=true;el.dataset.roOvDis='1'}});
      lock();setTimeout(lock,60);
    }
  }
  const mo=new MutationObserver(ms=>ms.forEach(m=>{if(m.target.classList&&m.target.classList.contains('on'))guardOverlay(m.target)}));
  document.querySelectorAll('.ov').forEach(o=>mo.observe(o,{attributes:true,attributeFilter:['class']}));

  /* formulir permintaan */
  document.getElementById('edReqGo').addEventListener('click',submitReq);
  document.getElementById('edReqName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitReq()}});

  /* render ulang: terapkan peran setelah tiap render */
  {const o=render;render=function(){const r=o.apply(this,arguments);try{paint()}catch(e){console.error(e)}return r}}

  /* proyek baru yang berhasil disimpan: pembuatnya otomatis editor (dicatat server), langsung dianggap editor di sini */
  if(typeof cloudPush==='function'){
    const o=cloudPush;
    cloudPush=async function(){
      const before=new Set(Object.keys(SYNCED));
      const r=await o.apply(this,arguments);
      const made=Object.keys(SYNCED).filter(k=>k!=='__s'&&!before.has(k));
      if(made.length){if(!R.admin&&R.canCreate)made.forEach(k=>{R.map[k]={status:'approved',name:'(pembuat project)'}});load()}
      return r;
    };
  }

  window.ROLE={load,reset,canEdit,anyEdit,isAdm,isEditor,requestDelete,paint,state:R};
  const syncChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('rencala-sync-bus'):null;
  window.rcBroadcast=kind=>{try{if(syncChannel)syncChannel.postMessage({kind:kind||'role',at:Date.now()})}catch(e){}};
  if(syncChannel)syncChannel.onmessage=ev=>{
    const k=ev&&ev.data&&ev.data.kind;
    if(k==='name'){if(typeof window.rcRefreshMe==='function')window.rcRefreshMe();return}
    if(typeof SB_ON!=='undefined'&&SB_ON){load()}
  };
  window.addEventListener('storage',e=>{if(e.key===NAME&&typeof window.rcRefreshMe==='function')window.rcRefreshMe()});
  AUTH.onChange(()=>{if(R.loaded||R.err)load()});
  const hasPending=()=>R.pending>0||Object.values(R.map||{}).some(x=>x&&x.status==='pending')||Object.values(R.del||{}).some(v=>v==='pending');
  const schedulePoll=()=>setTimeout(()=>{if(!document.hidden&&typeof SB_ON!=='undefined'&&SB_ON)load();schedulePoll()},hasPending()?5000:12000);
  schedulePoll();
  window.addEventListener('focus',()=>{if(typeof SB_ON!=='undefined'&&SB_ON)load()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&typeof SB_ON!=='undefined'&&SB_ON)load()});
  if(location.hash==='#admin')setTimeout(()=>{const b=document.getElementById('goAdmin');if(b)b.click()},700);
  paint();
  load();
})();

