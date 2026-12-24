/* ======================================================================
   [27] PWA: Service Worker, Tombol Pasang Aplikasi & Indikator Offline
   ====================================================================== */
(function () {
  'use strict';

  var deferredPrompt = null;
  var isInstalled = false;
  var isIOS = /iphone|ipad|ipod/.test((navigator.userAgent || '').toLowerCase());
  var installBtn = null;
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

  /* ---------- 1. Modal panduan pasang di iOS Safari ---------- */
  function openIOSGuide() {
    var existing = document.getElementById('rcPwaIosOv');
    if (existing) {
      existing.hidden = false;
      return;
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
      '<img src="assets/icon-192.png" alt="Rencala" width="40" height="40">' +
      '<div><h3 id="rcPwaIosTitle">Pasang Rencala di iPhone / iPad</h3>' +
      '<p>Buka lebih cepat langsung dari layar utama.</p></div>' +
      '</div>' +
      '<ol class="rc-pwa-ios-steps">' +
      '<li>Ketuk tombol <strong>Bagikan</strong> (ikon kotak dengan panah ke atas) di Safari.</li>' +
      '<li>Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama</strong>.</li>' +
      '<li>Ketuk <strong>Tambah</strong> di pojok kanan atas.</li>' +
      '</ol>' +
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

  /* ---------- 2. Tombol pasang di sidebar ---------- */
  function renderInstallButton() {
    if (isInstalled) {
      if (installBtn && installBtn.parentNode) installBtn.parentNode.removeChild(installBtn);
      installBtn = null;
      return;
    }
    var canShow = Boolean(deferredPrompt) || isIOS;
    if (!canShow) {
      if (installBtn) installBtn.hidden = true;
      return;
    }
    if (!installBtn) {
      var anchor = document.getElementById('btnRencalaHelp');
      if (!anchor || !anchor.parentNode) return;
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
      installBtn.addEventListener('click', function () {
        if (deferredPrompt) {
          var p = deferredPrompt;
          deferredPrompt = null;
          p.prompt();
          p.userChoice
            .then(function (res) {
              if (res && res.outcome === 'accepted') {
                isInstalled = true;
                showToast('Rencala berhasil dipasang.');
              }
              renderInstallButton();
            })
            .catch(function () {
              renderInstallButton();
            });
        } else if (isIOS) {
          openIOSGuide();
        }
      });
      anchor.parentNode.insertBefore(installBtn, anchor.nextSibling);
    }
    installBtn.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    renderInstallButton();
  });

  window.addEventListener('appinstalled', function () {
    isInstalled = true;
    deferredPrompt = null;
    renderInstallButton();
  });

  /* ---------- 3. Indikator koneksi Offline / Online ---------- */
  function ensureOfflineBar() {
    if (offlineBar) return offlineBar;
    offlineBar = document.createElement('div');
    offlineBar.id = 'rcPwaNetBar';
    offlineBar.className = 'rc-pwa-net';
    offlineBar.setAttribute('role', 'status');
    offlineBar.setAttribute('aria-live', 'polite');
    offlineBar.innerHTML =
      '<span class="rc-pwa-net-dot" aria-hidden="true"></span>' +
      '<span>Mode offline — menampilkan data tersimpan. Perubahan akan disinkronkan saat koneksi kembali.</span>';
    offlineBar.hidden = true;
    document.body.appendChild(offlineBar);
    return offlineBar;
  }

  function updateOnlineState() {
    var online = navigator.onLine !== false;
    var bar = ensureOfflineBar();
    bar.hidden = online;
    if (!online) {
      wasOffline = true;
    } else if (wasOffline) {
      wasOffline = false;
      showToast('Kembali online — koneksi pulih.');
      try {
        if (typeof window.rcBroadcast === 'function') window.rcBroadcast('online');
      } catch (_) {}
      try {
        if (typeof window.schedule === 'function' && window.__rcDirty) window.schedule();
      } catch (_) {}
    }
  }

  window.addEventListener('online', updateOnlineState);
  window.addEventListener('offline', updateOnlineState);

  /* ---------- 4. Notifikasi versi baru dari Service Worker ---------- */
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
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return;
    }
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then(function (reg) {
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
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }

  function init() {
    renderInstallButton();
    updateOnlineState();
    registerSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
