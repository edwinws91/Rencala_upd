/* ======================================================================
   [27] PWA: Service Worker, Tombol Pasang Aplikasi & Indikator Offline
   ====================================================================== */
(function () {
  'use strict';

  var ua = (navigator.userAgent || '').toLowerCase();
  var deferredPrompt = null;
  var isInstalled = false;
  var isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /android/.test(ua);
  var isMobile = isIOS || isAndroid || /mobile/.test(ua);
  var isInApp =
    /whatsapp|instagram|fban|fbav|line\/|tiktok|musical_ly|micromessenger|snapchat|twitter|gsa\//.test(
      ua
    ) ||
    (isAndroid && /; wv\)/.test(ua));
  var DISMISS_KEY = 'rencala.pwaBarDismissed';
  var installBtn = null;
  var mobBar = null;
  var offlineBar = null;
  var updateBar = null;
  var waitingWorker = null;
  var wasOffline = false;

  function checkStandalone() {
    try {
      return (
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
      );
    } catch (_) {
      return false;
    }
  }

  function isMobDismissed() {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function dismissMobBar() {
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch (_) {}
    if (mobBar) mobBar.hidden = true;
  }

  isInstalled = checkStandalone();

  function showToast(msg) {
    if (typeof window.toast === 'function') {
      window.toast(msg);
      return;
    }
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  /* ---------- 1. Modal panduan pasang (iOS, Android, in-app browser) ---------- */
  function openInstallGuide() {
    var existing = document.getElementById('rcPwaIosOv');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var title = 'Pasang Rencala di HP';
    var subtitle = 'Buka lebih cepat langsung dari layar utama.';
    var steps = '';

    if (isInApp) {
      title = 'Buka di browser utama dulu';
      subtitle = 'Browser bawaan aplikasi (WhatsApp/Instagram/dll) tidak mendukung pemasangan aplikasi.';
      steps =
        '<li>Ketuk menu titik tiga (<strong>⋮</strong>) atau tombol <strong>Bagikan</strong> di pojok layar.</li>' +
        '<li>Pilih <strong>Buka di Chrome</strong> (Android) atau <strong>Buka di Safari</strong> (iPhone/iPad).</li>' +
        '<li>Setelah terbuka di Chrome/Safari, tekan <strong>Pasang</strong>.</li>';
    } else if (isIOS) {
      title = 'Pasang Rencala di iPhone / iPad';
      steps =
        '<li>Pastikan halaman dibuka di <strong>Safari</strong> (bukan browser dalam aplikasi).</li>' +
        '<li>Ketuk tombol <strong>Bagikan</strong> (ikon kotak dengan panah ke atas).</li>' +
        '<li>Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama</strong>.</li>' +
        '<li>Ketuk <strong>Tambah</strong> di pojok kanan atas.</li>';
    } else {
      title = 'Pasang Rencala di Android';
      steps =
        '<li>Pastikan halaman dibuka di <strong>Chrome</strong> atau <strong>Edge</strong> (bukan mode samaran/incognito).</li>' +
        '<li>Ketuk menu titik tiga (<strong>⋮</strong>) di pojok kanan atas browser.</li>' +
        '<li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>';
    }

    var ov = document.createElement('div');
    ov.id = 'rcPwaIosOv';
    ov.className = 'rc-pwa-ios-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'rcPwaIosTitle');
    ov.innerHTML =
      '<div class="rc-pwa-ios-card">' +
      '<div class="rc-pwa-ios-head">' +
      '<img src="/icon-192.png" alt="Rencala" width="40" height="40">' +
      '<div><h3 id="rcPwaIosTitle">' + title + '</h3>' +
      '<p>' + subtitle + '</p></div>' +
      '</div>' +
      '<ol class="rc-pwa-ios-steps">' + steps + '</ol>' +
      '<button type="button" class="rc-btn-primary rc-pwa-ios-close">Mengerti</button>' +
      '</div>';
    ov.addEventListener('click', function (e) {
      if (e.target === ov || (e.target.closest && e.target.closest('.rc-pwa-ios-close'))) {
        ov.hidden = true;
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !ov.hidden) ov.hidden = true;
    });
    document.body.appendChild(ov);
  }

  var PROD_ORIGIN = 'https://rencala.vercel.app';
  var isVercelPreview =
    /^rencala-.+\.vercel\.app$/i.test(window.location.hostname || '') &&
    (window.location.hostname || '').toLowerCase() !== 'rencala.vercel.app';

  function openPreviewWarningModal(onContinueHere) {
    var existing = document.getElementById('rcPwaIosOv');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var ov = document.createElement('div');
    ov.id = 'rcPwaIosOv';
    ov.className = 'rc-pwa-ios-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'rcPwaPrevTitle');
    ov.innerHTML =
      '<div class="rc-pwa-ios-card">' +
      '<div class="rc-pwa-ios-head">' +
      '<img src="/icon-192.png" alt="Rencala" width="40" height="40">' +
      '<div><h3 id="rcPwaPrevTitle">Anda membuka link preview</h3>' +
      '<p>Sebaiknya pasang dari alamat utama supaya selalu aktif &amp; terbaru.</p></div>' +
      '</div>' +
      '<p class="rc-pwa-prev-txt">Alamat saat ini: <strong>' +
      String(window.location.hostname || '').replace(/[&<>"]/g, '') +
      '</strong>.<br>Browser akan menginstal alamat yang sedang dibuka. Untuk alamat utama, gunakan <strong>rencala.vercel.app</strong>.</p>' +
      '<a class="rc-btn-primary rc-pwa-ios-link" href="' + PROD_ORIGIN + '">Buka rencana.vercel.app</a>' +
      '<button type="button" class="btn ghost rc-pwa-prev-here">Tetap pasang dari link ini</button>' +
      '</div>';
    ov.addEventListener('click', function (e) {
      if (e.target === ov) ov.hidden = true;
    });
    var hereBtn = ov.querySelector('.rc-pwa-prev-here');
    if (hereBtn) {
      hereBtn.addEventListener('click', function () {
        ov.hidden = true;
        if (typeof onContinueHere === 'function') onContinueHere();
      });
    }
    var onKey = function (e) {
      if (!ov.isConnected) {
        document.removeEventListener('keydown', onKey);
        return;
      }
      if (e.key === 'Escape' && !ov.hidden) ov.hidden = true;
    };
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
  }

  function runInstallPrompt() {
    if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
      var p = deferredPrompt;
      deferredPrompt = null;
      p.prompt();
      p.userChoice
        .then(function (res) {
          if (res && res.outcome === 'accepted') {
            isInstalled = true;
            showToast('Rencala berhasil dipasang.');
          }
          renderInstallUI();
        })
        .catch(function () {
          renderInstallUI();
        });
      return;
    }
    openInstallGuide();
  }

  function triggerInstall() {
    if (isVercelPreview) {
      openPreviewWarningModal(runInstallPrompt);
      return;
    }
    runInstallPrompt();
  }

  /* ---------- 2. Tombol pasang di dalam menu Pengaturan & bar ringkas di HP ---------- */
  function renderInstallUI() {
    if (isInstalled) {
      if (installBtn && installBtn.parentNode) installBtn.parentNode.removeChild(installBtn);
      if (mobBar && mobBar.parentNode) mobBar.parentNode.removeChild(mobBar);
      installBtn = null;
      mobBar = null;
      return;
    }

    var canShowSidebar = Boolean(deferredPrompt) || isIOS || isMobile;
    if (!canShowSidebar) {
      if (installBtn) installBtn.hidden = true;
    } else {
      if (!installBtn) {
        var grp = document.getElementById('grpSet');
        var adminBtn = document.getElementById('goAdmin');
        var fallbackAnchor = document.getElementById('btnRencalaHelp');
        installBtn = document.createElement('button');
        installBtn.type = 'button';
        installBtn.id = 'btnRencalaInstall';
        installBtn.className = 'proj rc-pwa-install-btn';
        installBtn.title = isIOS ? 'Cara pasang di iPhone / iPad' : 'Pasang aplikasi Rencala';
        installBtn.innerHTML =
          '<span class="pic" style="background:#0F766E" aria-hidden="true">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M12 3v12"></path><path d="m7 10 5 5 5-5"></path>' +
          '<path d="M5 21h14"></path></svg>' +
          '</span>' +
          '<span class="side-txt">' +
          (isIOS ? 'Pasang di iOS' : 'Pasang aplikasi') +
          '</span>';
        installBtn.addEventListener('click', triggerInstall);
        if (grp && adminBtn && adminBtn.parentNode === grp) {
          grp.insertBefore(installBtn, adminBtn);
        } else if (grp) {
          grp.appendChild(installBtn);
        } else if (fallbackAnchor && fallbackAnchor.parentNode) {
          fallbackAnchor.parentNode.insertBefore(installBtn, fallbackAnchor.nextSibling);
        }
      }
      if (installBtn) installBtn.hidden = false;
    }

    // Mobile install bar (tampil otomatis di HP selama belum dipasang & belum ditutup)
    var showMob = isMobile && !isMobDismissed();
    if (!showMob) {
      if (mobBar) mobBar.hidden = true;
      return;
    }
    if (!mobBar) {
      mobBar = document.createElement('div');
      mobBar.id = 'rcPwaMobBar';
      mobBar.className = 'rc-pwa-mob-bar';
      mobBar.setAttribute('role', 'region');
      mobBar.setAttribute('aria-label', 'Pasang aplikasi Rencala');
      mobBar.innerHTML =
        '<img src="/icon-192.png" alt="Rencala" width="30" height="30">' +
        '<div class="rc-pwa-mob-txt"><b>Pasang Rencala</b><span>' +
        (isInApp
          ? 'Buka di Chrome/Safari untuk pasang'
          : isVercelPreview
            ? 'Buka dari rencana.vercel.app'
            : 'Akses cepat dari layar utama') +
        '</span></div>' +
        '<button type="button" class="rc-pwa-mob-go">' +
        (isVercelPreview ? 'Buka utama' : deferredPrompt ? 'Pasang' : 'Cara pasang') +
        '</button>' +
        '<button type="button" class="rc-pwa-mob-x" aria-label="Tutup">×</button>';
      mobBar.querySelector('.rc-pwa-mob-go').addEventListener('click', triggerInstall);
      mobBar.querySelector('.rc-pwa-mob-x').addEventListener('click', dismissMobBar);
      document.body.appendChild(mobBar);
    } else {
      var goBtn = mobBar.querySelector('.rc-pwa-mob-go');
      if (goBtn) {
        goBtn.textContent = isVercelPreview ? 'Buka utama' : deferredPrompt ? 'Pasang' : 'Cara pasang';
      }
    }
    mobBar.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    renderInstallUI();
  });

  window.addEventListener('appinstalled', function () {
    isInstalled = true;
    deferredPrompt = null;
    renderInstallUI();
  });

  /* ---------- 3. Indikator koneksi Offline / Antrean Sinkronisasi ---------- */
  var isSyncingNow = false;

  function getPendingCount() {
    try {
      if (typeof window.rcPendingSyncCount === 'function') {
        return Math.max(0, Number(window.rcPendingSyncCount()) || 0);
      }
      var set = {};
      var dk = JSON.parse(localStorage.getItem('alurkerja.dirty') || '{}');
      if (dk && typeof dk === 'object') {
        Object.keys(dk).forEach(function (k) {
          if (k) set[k] = 1;
        });
      }
      var pend = JSON.parse(localStorage.getItem('rencala_pending_sync_v1') || 'null');
      if (pend) {
        var ids = Array.isArray(pend.ids) ? pend.ids : pend.id ? [pend.id] : [];
        ids.forEach(function (k) {
          if (k) set[k] = 1;
        });
      }
      return Object.keys(set).length;
    } catch (_) {
      return 0;
    }
  }

  function handleSyncNowClick() {
    if (isSyncingNow) return;
    if (navigator.onLine === false) {
      showToast('Masih offline — perubahan aman tersimpan di browser.');
      return;
    }
    if (typeof window.rcSyncNow !== 'function') {
      showToast('Sinkronisasi belum siap, coba beberapa saat lagi.');
      return;
    }
    isSyncingNow = true;
    updateOnlineState();
    Promise.resolve(window.rcSyncNow())
      .then(function (res) {
        isSyncingNow = false;
        var left = res && typeof res.count === 'number' ? res.count : getPendingCount();
        if (left === 0) {
          showToast('Semua perubahan berhasil disinkronkan.');
        } else if (res && res.offline) {
          showToast('Masih offline — ' + left + ' proyek menunggu sinkronisasi.');
        } else {
          showToast(left + ' proyek belum terkirim. Coba lagi saat koneksi stabil.');
        }
        updateOnlineState();
      })
      .catch(function () {
        isSyncingNow = false;
        showToast('Gagal menyinkronkan. Coba lagi sebentar lagi.');
        updateOnlineState();
      });
  }

  function ensureOfflineBar() {
    if (offlineBar) return offlineBar;
    offlineBar = document.createElement('div');
    offlineBar.id = 'rcPwaNetBar';
    offlineBar.className = 'rc-pwa-net';
    offlineBar.setAttribute('role', 'status');
    offlineBar.setAttribute('aria-live', 'polite');
    offlineBar.innerHTML =
      '<span class="rc-pwa-net-dot" aria-hidden="true"></span>' +
      '<span class="rc-pwa-net-msg"></span>' +
      '<button type="button" class="rc-pwa-sync-btn" hidden>Sinkronkan sekarang</button>';
    offlineBar.querySelector('.rc-pwa-sync-btn').addEventListener('click', handleSyncNowClick);
    offlineBar.hidden = true;
    document.body.appendChild(offlineBar);
    return offlineBar;
  }

  function updateOnlineState() {
    var online = navigator.onLine !== false;
    var pending = getPendingCount();
    var bar = ensureOfflineBar();
    var msgEl = bar.querySelector('.rc-pwa-net-msg');
    var btn = bar.querySelector('.rc-pwa-sync-btn');

    if (!online) {
      wasOffline = true;
      bar.classList.remove('is-pending');
      if (msgEl) {
        msgEl.textContent =
          pending > 0
            ? 'Mode offline · ' + pending + ' proyek menunggu sinkronisasi.'
            : 'Mode offline — menampilkan data tersimpan.';
      }
      if (btn) btn.hidden = true;
      bar.hidden = false;
      return;
    }

    if (wasOffline) {
      wasOffline = false;
      showToast('Kembali online — koneksi pulih.');
      try {
        if (typeof window.rcBroadcast === 'function') window.rcBroadcast('online');
      } catch (_) {}
      if (pending > 0 && typeof window.rcSyncNow === 'function' && !isSyncingNow) {
        handleSyncNowClick();
        return;
      }
      try {
        if (typeof window.schedule === 'function' && window.__rcDirty) window.schedule();
      } catch (_) {}
    }

    if (pending > 0 || isSyncingNow) {
      bar.classList.add('is-pending');
      if (msgEl) {
        msgEl.textContent = isSyncingNow
          ? 'Menyinkronkan perubahan ke Supabase…'
          : pending + ' proyek belum tersinkron ke Supabase.';
      }
      if (btn) {
        btn.hidden = false;
        btn.disabled = isSyncingNow;
        btn.textContent = isSyncingNow ? 'Menyinkronkan…' : 'Sinkronkan sekarang';
      }
      bar.hidden = false;
    } else {
      bar.hidden = true;
      bar.classList.remove('is-pending');
      if (btn) btn.hidden = true;
    }
  }

  window.addEventListener('online', updateOnlineState);
  window.addEventListener('offline', updateOnlineState);
  window.addEventListener('rencala:sync-queue', updateOnlineState);

  /* ---------- 4. Notifikasi versi baru dari Service Worker ---------- */
  var mintaMuatUlang = false;

  function showUpdateBanner(worker) {
    waitingWorker = worker;
    if (updateBar) {
      updateBar.hidden = false;
      return;
    }
    updateBar = document.createElement('div');
    updateBar.id = 'rcPwaUpdateBar';
    updateBar.className = 'rc-pwa-update';
    updateBar.setAttribute('role', 'status');
    updateBar.innerHTML =
      '<span>Pembaruan Rencala tersedia.</span>' +
      '<button type="button" class="rc-pwa-update-btn">Muat ulang</button>' +
      '<button type="button" class="rc-pwa-update-x" aria-label="Tutup">×</button>';
    updateBar.querySelector('.rc-pwa-update-btn').addEventListener('click', function () {
      if (waitingWorker) {
        mintaMuatUlang = true;
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }
    });
    updateBar.querySelector('.rc-pwa-update-x').addEventListener('click', function () {
      updateBar.hidden = true;
    });
    document.body.appendChild(updateBar);
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (
      window.location.protocol !== 'https:' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      return;
    }
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then(function (reg) {
        if (typeof reg.update === 'function') reg.update().catch(function () {});
        if (reg.waiting) {
          showUpdateBanner(reg.waiting);
        }
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdateBanner(nw);
            }
          });
        });
      })
      .catch(function () {
        /* Abaikan diam-diam bila lingkungan tidak mendukung service worker */
      });

    var refreshing = false;
    // Muat ulang hanya bila pengguna menekan tombol di banner pembaruan.
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing || !mintaMuatUlang) return;
      refreshing = true;
      window.location.reload();
    });
  }

  function init() {
    renderInstallUI();
    updateOnlineState();
    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
