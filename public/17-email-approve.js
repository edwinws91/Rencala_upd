/* ======================================================================
   [23] Eksekusi Persetujuan via Email (#approve=<token>&d=approved|rejected)
        - Token langsung dihapus dari URL bar & tidak disimpan di storage
        - Wajib akun Admin (diverifikasi di server oleh rc_is_admin())
        - Jika Admin sudah login & tombol di email sudah dipilih -> langsung eksekusi
        - Jika belum login Admin -> tampilkan form login Admin 1-langkah
   ====================================================================== */
(function () {
  'use strict';

  var TOKEN_RE = /^[A-Za-z0-9_-]{24,128}$/;
  var KIND_LABEL = {
    view: 'Permintaan Akses Lihat',
    editor: 'Permintaan Akses Edit',
    delete: 'Permintaan Hapus Proyek',
  };

  function fmtExpiry(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    try {
      return d.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (_) {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function isMissingRpc(e) {
    return /404|PGRST202|Could not find the function|email_action_/i.test(
      String((e && (e.message || e.status)) || e || '')
    );
  }

  function hasAdminSession() {
    return (
      typeof AUTH !== 'undefined' &&
      AUTH.admin &&
      !!AUTH.admin() &&
      !(AUTH.adminExpired && AUTH.adminExpired())
    );
  }

  function ensureStyles() {
    if (document.getElementById('rcMailAppCss')) return;
    var st = document.createElement('style');
    st.id = 'rcMailAppCss';
    st.textContent = [
      '.rc-ma-ov{position:fixed;inset:0;z-index:10100;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,23,42,.52);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
      '.rc-ma-box{width:min(450px,100%);background:var(--surface,#fff);color:var(--text,#0f172a);border:1px solid var(--line,#e4e7ec);border-radius:16px;box-shadow:0 24px 60px rgba(15,23,42,.24);overflow:hidden}',
      '.rc-ma-head{padding:18px 20px 14px;border-bottom:1px solid var(--line,#e4e7ec);display:flex;align-items:center;justify-content:space-between;gap:12px}',
      '.rc-ma-head h3{margin:0;font-size:16px;font-weight:750;letter-spacing:-.015em}',
      '.rc-ma-badge{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;white-space:nowrap}',
      '.rc-ma-badge.is-del{background:#fef2f2;color:#b91c1c;border-color:#fecaca}',
      '.rc-ma-badge.is-ok{background:#ecfdf5;color:#15803d;border-color:#a7f3d0}',
      '.rc-ma-body{padding:18px 20px;font-size:13.5px;line-height:1.55}',
      '.rc-ma-lead{margin:0 0 14px;color:var(--muted,#475569)}',
      '.rc-ma-grid{display:grid;grid-template-columns:104px minmax(0,1fr);gap:8px 12px;padding:12px 14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0}',
      '.rc-ma-k{font-size:12px;font-weight:600;color:#64748b}',
      '.rc-ma-v{font-size:13px;font-weight:600;color:#0f172a;overflow-wrap:anywhere}',
      '.rc-ma-form{margin-top:14px;display:flex;flex-direction:column;gap:10px}',
      '.rc-ma-fld{display:flex;flex-direction:column;gap:4px}',
      '.rc-ma-fld span{font-size:12px;font-weight:600;color:#334155}',
      '.rc-ma-fld input{height:38px;padding:0 11px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font:inherit;font-size:13.5px}',
      '.rc-ma-fld input:focus{outline:0;border-color:#1d4ed8;box-shadow:0 0 0 3px rgba(29,78,216,.14)}',
      '.rc-ma-ferr{margin:0;font-size:12px;font-weight:600;color:#b91c1c}',
      '.rc-ma-ferr[hidden]{display:none}',
      '.rc-ma-note{margin:10px 0 0;font-size:11.5px;color:#64748b}',
      '.rc-ma-err{margin:0;padding:12px 14px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;line-height:1.5}',
      '.rc-ma-ok{margin:0;padding:12px 14px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;color:#166534;font-size:13px;line-height:1.5}',
      '.rc-ma-foot{padding:14px 20px;border-top:1px solid var(--line,#e4e7ec);display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}',
      '.rc-ma-foot .btn.is-approve{background:#16a34a;color:#fff;border-color:#16a34a}',
      '.rc-ma-foot .btn.is-approve:hover:not(:disabled){background:#15803d;border-color:#15803d}',
      '@media(max-width:480px){.rc-ma-grid{grid-template-columns:1fr;gap:2px 0}.rc-ma-k{margin-top:6px}.rc-ma-k:first-child{margin-top:0}.rc-ma-foot{flex-direction:column-reverse;align-items:stretch}.rc-ma-foot .btn{width:100%;justify-content:center}}',
    ].join('');
    document.head.appendChild(st);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  var activeOv = null;
  function closeModal() {
    if (activeOv && activeOv.parentNode) activeOv.parentNode.removeChild(activeOv);
    activeOv = null;
    window.__rcShareOpening = false;
  }

  function mountShell(title, badgeText, badgeCls) {
    ensureStyles();
    closeModal();
    window.__rcShareOpening = true;
    var wel = document.getElementById('rcWelcome');
    if (wel) wel.hidden = true;

    var ov = el('div', 'rc-ma-ov');
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', title);

    var box = el('div', 'rc-ma-box');
    var head = el('div', 'rc-ma-head');
    head.appendChild(el('h3', '', title));
    if (badgeText) {
      head.appendChild(el('span', 'rc-ma-badge' + (badgeCls ? ' ' + badgeCls : ''), badgeText));
    }

    var body = el('div', 'rc-ma-body');
    var foot = el('div', 'rc-ma-foot');
    box.appendChild(head);
    box.appendChild(body);
    box.appendChild(foot);
    ov.appendChild(box);
    document.body.appendChild(ov);
    activeOv = ov;

    var onKey = function (e) {
      if (!ov.isConnected) {
        document.removeEventListener('keydown', onKey);
        return;
      }
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);

    return { body: body, foot: foot };
  }

  function addRow(grid, label, value) {
    grid.appendChild(el('div', 'rc-ma-k', label));
    grid.appendChild(el('div', 'rc-ma-v', value || '—'));
  }

  function renderStatus(title, msg, isOk) {
    var ui = mountShell(title, isOk ? 'Selesai' : 'Ditolak', isOk ? 'is-ok' : 'is-del');
    ui.body.appendChild(el('p', isOk ? 'rc-ma-ok' : 'rc-ma-err', msg));
    var btn = el('button', 'btn ghost', 'Tutup');
    btn.type = 'button';
    btn.onclick = closeModal;
    ui.foot.appendChild(btn);
  }

  function errorText(errCode) {
    if (errCode === 'not_admin') {
      return 'Hanya akun Admin yang dapat menyetujui atau menolak permintaan ini.';
    }
    if (errCode === 'expired') {
      return 'Link ini sudah melewati batas waktu (48 jam). Silakan proses langsung di Panel Admin.';
    }
    if (errCode === 'used') {
      return 'Link ini sudah pernah digunakan dan tidak berlaku lagi.';
    }
    if (errCode === 'already_decided') {
      return 'Permintaan ini sudah pernah diputuskan sebelumnya.';
    }
    if (errCode === 'bad_decision') {
      return 'Keputusan tidak valid.';
    }
    return 'Link persetujuan tidak valid atau sudah dihapus.';
  }

  async function executeDecision(tok, decision) {
    var isApprove = decision === 'approved';
    var loadingUi = mountShell(
      isApprove ? 'Menyetujui Permintaan…' : 'Menolak Permintaan…',
      'Memproses',
      isApprove ? '' : 'is-del'
    );
    loadingUi.body.appendChild(el('p', 'rc-ma-lead', 'Mohon tunggu sebentar…'));

    try {
      var res = await rpc('email_action_consume', {
        p_token: tok,
        p_decision: decision,
      });
      if (!res || !res.ok) {
        renderStatus('Tidak Dapat Diproses', errorText(res && res.err), false);
        return;
      }
      var kindLbl = KIND_LABEL[res.kind] || 'Permintaan';
      var extra =
        res.kind === 'delete' && isApprove
          ? ' Untuk keamanan, penghapusan permanen data proyek dapat diselesaikan dari Panel Admin.'
          : '';
      renderStatus(
        isApprove ? 'Permintaan Disetujui' : 'Permintaan Ditolak',
        kindLbl +
          ' untuk proyek “' +
          (res.project_name || res.project_id || 'Proyek') +
          '” sudah ' +
          (isApprove ? 'disetujui' : 'ditolak') +
          '.' +
          extra,
        true
      );
      if (typeof toast === 'function') {
        toast(isApprove ? 'Permintaan disetujui' : 'Permintaan ditolak');
      }
      if (typeof cloudLoad === 'function' && hasAdminSession()) {
        try { await cloudLoad(); } catch (_) {}
      }
    } catch (e) {
      if (isMissingRpc(e)) {
        renderStatus('Migrasi SQL Belum Aktif', 'Jalankan supabase-email-approval.sql terbaru di Supabase SQL Editor.', false);
      } else {
        renderStatus('Gagal Memproses', 'Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.', false);
      }
    }
  }

  function renderAdminLoginAndDecide(tok, data, presetDecision) {
    var kind = data.kind || 'view';
    var isPresetApp = presetDecision === 'approved';
    var isPresetRej = presetDecision === 'rejected';
    var title = isPresetApp
      ? 'Masuk Admin & Setujui'
      : isPresetRej
      ? 'Masuk Admin & Tolak'
      : KIND_LABEL[kind] || 'Konfirmasi Permintaan';

    var ui = mountShell(title, 'Khusus Admin', isPresetRej || kind === 'delete' ? 'is-del' : '');

    ui.body.appendChild(
      el(
        'p',
        'rc-ma-lead',
        'Demi keamanan, masuk dengan akun Admin Anda untuk memproses permintaan ini.'
      )
    );

    var grid = el('div', 'rc-ma-grid');
    addRow(grid, 'Jenis', KIND_LABEL[kind] || kind);
    addRow(grid, 'Proyek', data.project_name || data.project_id);
    addRow(grid, 'Pemohon', data.requester_name || 'Pengguna');
    if (data.note) addRow(grid, 'Catatan', data.note);
    addRow(grid, 'Berlaku s/d', fmtExpiry(data.expires_at));
    ui.body.appendChild(grid);

    var form = el('form', 'rc-ma-form');
    var emailLbl = el('label', 'rc-ma-fld');
    emailLbl.appendChild(el('span', '', 'Email Admin'));
    var emailInp = el('input');
    emailInp.type = 'email';
    emailInp.autocomplete = 'username';
    emailInp.placeholder = 'nama@email.com';
    emailLbl.appendChild(emailInp);

    var pwLbl = el('label', 'rc-ma-fld');
    pwLbl.appendChild(el('span', '', 'Password Admin'));
    var pwInp = el('input');
    pwInp.type = 'password';
    pwInp.autocomplete = 'current-password';
    pwInp.placeholder = 'Password akun Admin';
    pwLbl.appendChild(pwInp);

    var ferr = el('p', 'rc-ma-ferr');
    ferr.hidden = true;

    form.appendChild(emailLbl);
    form.appendChild(pwLbl);
    form.appendChild(ferr);
    var hiddenSubmit = el('button');
    hiddenSubmit.type = 'submit';
    hiddenSubmit.hidden = true;
    form.appendChild(hiddenSubmit);
    ui.body.appendChild(form);

    var closeBtn = el('button', 'btn ghost', 'Batal');
    closeBtn.type = 'button';
    closeBtn.onclick = closeModal;

    var submitWith = async function (dec, btns) {
      if (btns[0].disabled) return; // cegah kirim dobel
      var em = emailInp.value.trim();
      var pw = pwInp.value;
      if (!em || !pw) {
        ferr.textContent = 'Isi email dan password Admin dulu.';
        ferr.hidden = false;
        return;
      }
      if (typeof adminSignIn !== 'function') {
        ferr.textContent = 'Modul login Admin belum siap.';
        ferr.hidden = false;
        return;
      }
      ferr.hidden = true;
      btns.forEach(function (b) { b.disabled = true; });
      try {
        await adminSignIn(em, pw);
        pwInp.value = '';
        await executeDecision(tok, dec);
      } catch (err) {
        btns.forEach(function (b) { b.disabled = false; });
        ferr.textContent = (err && err.message) || 'Login Admin gagal.';
        ferr.hidden = false;
      }
    };

    var actionBtns = [closeBtn];
    if (isPresetApp || isPresetRej) {
      var goBtn = el(
        'button',
        'btn ' + (isPresetApp ? 'is-approve' : 'danger'),
        isPresetApp ? 'Masuk & Setujui' : 'Masuk & Tolak'
      );
      goBtn.type = 'button';
      actionBtns.push(goBtn);
      goBtn.onclick = function () { submitWith(presetDecision, actionBtns); };
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        submitWith(presetDecision, actionBtns);
      });
      ui.foot.appendChild(closeBtn);
      ui.foot.appendChild(goBtn);
    } else {
      var rejBtn = el('button', 'btn danger', 'Masuk & Tolak');
      rejBtn.type = 'button';
      var appBtn = el('button', 'btn is-approve', 'Masuk & Setujui');
      appBtn.type = 'button';
      actionBtns.push(rejBtn, appBtn);
      rejBtn.onclick = function () { submitWith('rejected', actionBtns); };
      appBtn.onclick = function () { submitWith('approved', actionBtns); };
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        submitWith('approved', actionBtns);
      });
      ui.foot.appendChild(closeBtn);
      ui.foot.appendChild(rejBtn);
      ui.foot.appendChild(appBtn);
    }

    setTimeout(function () { emailInp.focus(); }, 40);
  }

  function renderAdminChoice(tok, data) {
    var kind = data.kind || 'view';
    var ui = mountShell(KIND_LABEL[kind] || 'Konfirmasi Permintaan', 'Admin', kind === 'delete' ? 'is-del' : '');
    var grid = el('div', 'rc-ma-grid');
    addRow(grid, 'Jenis', KIND_LABEL[kind] || kind);
    addRow(grid, 'Proyek', data.project_name || data.project_id);
    addRow(grid, 'Pemohon', data.requester_name || 'Pengguna');
    if (data.note) addRow(grid, 'Catatan', data.note);
    addRow(grid, 'Berlaku s/d', fmtExpiry(data.expires_at));
    ui.body.appendChild(grid);

    var closeBtn = el('button', 'btn ghost', 'Batal');
    closeBtn.type = 'button';
    closeBtn.onclick = closeModal;
    var rejBtn = el('button', 'btn danger', 'Tolak');
    rejBtn.type = 'button';
    var appBtn = el('button', 'btn is-approve', 'Setujui');
    appBtn.type = 'button';
    rejBtn.onclick = function () { executeDecision(tok, 'rejected'); };
    appBtn.onclick = function () { executeDecision(tok, 'approved'); };
    ui.foot.appendChild(closeBtn);
    ui.foot.appendChild(rejBtn);
    ui.foot.appendChild(appBtn);
  }

  async function processHash() {
    var raw = String(location.hash || '');
    var m = /^#approve=([^&]+)(?:&d=(approved|rejected))?$/.exec(raw);
    if (!m) return;

    var tok = '';
    try { tok = decodeURIComponent(m[1]).trim(); } catch (_) { tok = ''; }
    var presetDecision = m[2] || '';

    // Hapus token dari address bar secepatnya agar tidak tertinggal di riwayat / referrer
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}

    if (!TOKEN_RE.test(tok)) {
      renderStatus('Format Link Tidak Valid', 'Link persetujuan email tidak lengkap atau rusak.', false);
      return;
    }

    if (typeof SB_ON === 'undefined' || !SB_ON || typeof rpc !== 'function') {
      renderStatus('Koneksi Belum Aktif', 'Koneksi Supabase belum tersedia untuk memproses persetujuan.', false);
      return;
    }

    // Jika Admin sudah login DAN tombol dari email sudah memilih Setujui/Tolak -> langsung eksekusi
    if (hasAdminSession() && (presetDecision === 'approved' || presetDecision === 'rejected')) {
      await executeDecision(tok, presetDecision);
      return;
    }

    var loadingUi = mountShell('Memeriksa Permintaan…', 'Aman', '');
    loadingUi.body.appendChild(el('p', 'rc-ma-lead', 'Mohon tunggu, sedang memverifikasi link…'));

    try {
      var res = await rpc('email_action_preview', { p_token: tok });
      if (!res || !res.ok) {
        renderStatus('Link Tidak Aktif', errorText(res && res.err), false);
        return;
      }
      if (hasAdminSession()) {
        renderAdminChoice(tok, res);
      } else {
        renderAdminLoginAndDecide(tok, res, presetDecision);
      }
    } catch (e) {
      if (isMissingRpc(e)) {
        renderStatus('Migrasi SQL Belum Aktif', 'Server belum menjalankan supabase-email-approval.sql di Supabase SQL Editor.', false);
      } else {
        renderStatus('Gagal Memuat', 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.', false);
      }
    }
  }

  if (/^#approve=/.test(String(location.hash || ''))) {
    window.__rcShareOpening = true;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(processHash, 120); }, { once: true });
    } else {
      setTimeout(processHash, 120);
    }
  }
  window.addEventListener('hashchange', processHash);
})();
