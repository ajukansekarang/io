/* =========================================================
   mode-launcher.js (v267) — Menu Utama (Launcher) & 3 Mode Presisi
   1. 'live'     : Mode Live (Default v264 Showroom Obsidian + Dual Spotlight)
   2. 'live_cam' : Live + Kamera (Proporsional 1 layar: Kamera + Motor + Harga + WA + Deck)
   3. 'compact'  : Kalkulator Ringkas (Bersih, ergonomis, 100% fokus sales harian)
   Pure Matte Sculpted Emboss Dual-Tone · 120fps Pure GPU (0 transition:all)
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_MODE = 'honda_app_mode_v265';
  var STORAGE_REMEMBER = 'honda_app_mode_remember_v265';
  var STORAGE_MIRROR = 'honda_cam_mirror_v265';

  var currentMode = 'live';
  var rememberLast = false;
  var camMirror = true;
  var camStream = null;
  var wsLiveOk = false;
  var ttsEngineTxt = 'TTS';
  var savedAfkEnabled = null;

  try {
    if (localStorage.getItem(STORAGE_REMEMBER) === '1') rememberLast = true;
    if (localStorage.getItem(STORAGE_MIRROR) === '0') camMirror = false;
    var sm = localStorage.getItem(STORAGE_MODE);
    if (sm === 'live' || sm === 'live_cam' || sm === 'compact') currentMode = sm;
  } catch (e) {}

  function injectStyles() {
    var old = document.getElementById('honda-mode-launcher-css');
    if (old) old.remove();
    var css = [
      /* ---- Launcher Overlay (strictly above mascot & banners) ---- */
      '#hondaModeLauncher {',
      '  position: fixed; inset: 0; z-index: 2147483647 !important;',
      '  display: flex; flex-direction: column;',
      '  background: #DFE3EA;',
      '  opacity: 0; visibility: hidden; pointer-events: none;',
      '  transition: opacity 0.22s ease, visibility 0.22s ease;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;',
      '  -webkit-font-smoothing: antialiased;',
      '  overflow-y: auto;',
      '}',
      '#hondaModeLauncher.is-open { opacity: 1; visibility: visible; pointer-events: auto; }',
      'html body.hml-is-open #hsEdgePeek,',
      'html body.hml-is-open #honda-afk-banner,',
      'html body.hml-is-open #honda-stickman-actor,',
      'html body.hml-is-open #honda-stickman-bubble,',
      'html body.hml-is-open #honda-ios-chat-toast,',
      'html body.hml-is-open #honda-ios-reply-toast { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',

      '.hml-top {',
      '  position: relative; flex: 0 0 auto;',
      '  min-height: 36vh; padding: max(46px, env(safe-area-inset-top, 24px)) 24px 28px;',
      '  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;',
      '  background: radial-gradient(ellipse 90% 70% at 50% 18%, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.02) 48%, transparent 75%), linear-gradient(180deg, #0E0F12 0%, #14161A 100%);',
      '  color: #FFFFFF;',
      '}',
      '.hml-wing { width: 82px; height: auto; display: block; margin-bottom: 18px; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.45)); }',
      '.hml-brand { font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(255,255,255,0.58); margin-bottom: 8px; }',
      '.hml-title { font-size: 27px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.15; color: #FFFFFF; margin: 0 0 16px; }',
      '.hml-status-pill {',
      '  display: inline-flex; align-items: center; gap: 7px;',
      '  padding: 6px 14px; border-radius: 999px;',
      '  font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,0.82);',
      '  background: rgba(255,255,255,0.07);',
      '  box-shadow: inset 1px 1px 2px rgba(255,255,255,0.09), inset -1px -1px 2px rgba(0,0,0,0.45);',
      '}',
      '.hml-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #8E8E93; }',
      '.hml-status-dot.is-ok { background: #30D158; }',

      '.hml-body {',
      '  flex: 1 1 auto; display: flex; flex-direction: column; justify-content: space-between;',
      '  padding: 26px 18px max(22px, env(safe-area-inset-bottom, 16px));',
      '  background: #DFE3EA; gap: 18px;',
      '}',
      '.hml-cards { display: flex; flex-direction: column; gap: 14px; }',
      '.hml-card {',
      '  display: flex; align-items: center; gap: 14px;',
      '  width: 100%; text-align: left; border: 0; border-radius: 20px;',
      '  padding: 15px 16px; cursor: pointer;',
      '  background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%);',
      '  box-shadow: 6px 6px 14px rgba(163,172,186,0.52), -5px -5px 12px rgba(255,255,255,0.82);',
      '  color: #16181D;',
      '  transition: transform 0.14s ease, box-shadow 0.14s ease;',
      '  -webkit-tap-highlight-color: transparent;',
      '}',
      '.hml-card:active {',
      '  transform: scale(0.985);',
      '  box-shadow: inset 3px 3px 7px rgba(163,172,186,0.52), inset -3px -3px 7px rgba(255,255,255,0.78);',
      '}',
      '.hml-card.is-selected {',
      '  box-shadow: inset 2px 2px 6px rgba(163,172,186,0.45), inset -2px -2px 6px rgba(255,255,255,0.85), 0 0 0 1.5px rgba(74,17,32,0.34);',
      '}',
      '.hml-ico {',
      '  flex: 0 0 46px; width: 46px; height: 46px; border-radius: 14px;',
      '  display: flex; align-items: center; justify-content: center; color: #FFFFFF;',
      '  box-shadow: 3px 4px 10px rgba(0,0,0,0.22);',
      '}',
      '.hml-ico.is-live { background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); }',
      '.hml-ico.is-cam  { background: linear-gradient(145deg, #252830 0%, #111317 100%); }',
      '.hml-ico.is-cmp  { background: linear-gradient(145deg, #5C6470 0%, #3F4651 100%); }',
      '.hml-meta { flex: 1 1 auto; min-width: 0; }',
      '.hml-name-row { display: flex; align-items: center; gap: 7px; margin-bottom: 3px; }',
      '.hml-name { font-size: 16px; font-weight: 800; letter-spacing: -0.02em; color: #16181D; }',
      '.hml-badge {',
      '  display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 6px;',
      '  font-size: 9px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;',
      '  background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); color: #FFFFFF;',
      '}',
      '.hml-desc { font-size: 12px; font-weight: 500; color: #545B66; line-height: 1.3; }',
      '.hml-chev { flex: 0 0 auto; color: #8A92A0; }',

      '.hml-footer { display: flex; flex-direction: column; align-items: center; gap: 12px; }',
      '.hml-rem-pill {',
      '  display: inline-flex; align-items: center; gap: 10px;',
      '  padding: 9px 14px; border-radius: 999px; border: 0; cursor: pointer;',
      '  background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%);',
      '  box-shadow: 4px 4px 10px rgba(163,172,186,0.48), -4px -4px 10px rgba(255,255,255,0.82);',
      '  font-size: 12px; font-weight: 600; color: #2D323A;',
      '}',
      '.hml-sw {',
      '  position: relative; width: 38px; height: 22px; border-radius: 999px;',
      '  background: #CDD3DC; box-shadow: inset 2px 2px 4px rgba(145,155,170,0.6), inset -2px -2px 4px rgba(255,255,255,0.7);',
      '  transition: background 0.18s ease;',
      '}',
      '.hml-sw::after {',
      '  content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%;',
      '  background: linear-gradient(145deg, #F5F7FA 0%, #D6DCE5 100%);',
      '  box-shadow: 1px 2px 4px rgba(0,0,0,0.22);',
      '  transition: transform 0.18s ease;',
      '}',
      '.hml-rem-pill.is-on .hml-sw { background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); box-shadow: inset 1px 1px 3px rgba(0,0,0,0.35); }',
      '.hml-rem-pill.is-on .hml-sw::after { transform: translateX(16px); }',
      '.hml-credit { font-size: 11px; font-weight: 600; color: #6B7280; letter-spacing: 0.01em; }',

      /* ---- Mode: Live + Kamera (Proportional single-screen: Cam + Bike + Price + WA + Deck) ---- */
      '#hondaLiveCamBand {',
      '  display: none; position: fixed; top: 0; left: 0; right: 0;',
      '  height: clamp(178px, 23vh, 218px);',
      '  z-index: 2; overflow: hidden; background: #0E0F12; pointer-events: none;',
      '}',
      'html body.has-live-cam #hondaLiveCamBand { display: block; }',
      '#hondaLiveCamVideo {',
      '  width: 100%; height: 100%; object-fit: cover; object-position: center 22%;',
      '  display: block; transform: scaleX(-1);',
      '}',
      '#hondaLiveCamBand.no-mirror #hondaLiveCamVideo { transform: scaleX(1); }',
      '.hlc-fade {',
      '  position: absolute; inset: 0; pointer-events: none;',
      '  background: linear-gradient(180deg, rgba(14,15,18,0.52) 0%, rgba(14,15,18,0.06) 30%, rgba(14,15,18,0.08) 60%, rgba(14,15,18,0.88) 90%, #0E0F12 100%);',
      '}',
      '.hlc-badge {',
      '  position: absolute; left: 12px; bottom: 10px;',
      '  display: inline-flex; align-items: center; gap: 5px;',
      '  padding: 3px 9px; border-radius: 999px;',
      '  font-size: 9px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;',
      '  color: #FFFFFF; background: rgba(14,15,18,0.72);',
      '}',
      '.hlc-dot { width: 6px; height: 6px; border-radius: 50%; background: #FF3B30; }',
      '.hlc-msg {',
      '  display: none; position: absolute; inset: 0; padding: 16px;',
      '  align-items: center; justify-content: center; text-align: center;',
      '  font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,0.82);',
      '  background: #0E0F12; pointer-events: auto; cursor: pointer;',
      '}',
      '#hondaLiveCamBand.is-error .hlc-msg { display: flex; }',
      '#hondaLiveCamBand.is-error #hondaLiveCamVideo { opacity: 0; }',

      /* Exact vertical rhythm so Cam + Bike + Price + WA + Deck ALL fit on 1 screen with ZERO overlap */
      'html body.has-live-cam #hsDualSpotlights,',
      'html body.has-live-cam #hsEdgePeek,',
      'html body.has-live-cam #honda-nm-ticker,',
      'html body.has-live-cam #psdTickerBox,',
      'html body.has-live-cam #honda-afk-banner { display: none !important; }',
      'html body.has-live-cam.has-ps-deck .header {',
      '  background: transparent !important; box-shadow: none !important; z-index: 25 !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .header .live-info-btn,',
      'html body.has-live-cam.has-ps-deck .header #ctaBtn,',
      'html body.has-live-cam.has-ps-deck .header .cta,',
      'html body.has-live-cam.has-ps-deck #psdStageMeta { display: none !important; }',
      'html body.has-live-cam.has-ps-deck .main .stack {',
      '  margin-top: clamp(136px, 18.2vh, 172px) !important;',
      '  gap: 5px !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .main .stack > #openPicker {',
      '  margin-top: 0 !important; padding-top: 2px !important; padding-bottom: 2px !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .hs-bike-stage { height: 132px !important; }',
      'html body.has-live-cam.has-ps-deck .hs-watermark { font-size: 36px !important; top: 8px !important; }',
      'html body.has-live-cam.has-ps-deck .hs-specs-row { display: none !important; }',
      'html body.has-live-cam.has-ps-deck .hs-status-badge { bottom: 4px !important; font-size: 9px !important; padding: 2.5px 10px !important; }',
      'html body.has-live-cam.has-ps-deck #resultCard { height: 74px !important; min-height: 74px !important; max-height: 74px !important; padding: 8px 14px !important; }',
      'html body.has-live-cam.has-ps-deck .live-ios-dealer-strip,',
      'html body.has-live-cam.has-ps-deck #iosDealerBar { padding: 5px 10px !important; min-height: 40px !important; }',
      'html body.has-live-cam.has-ps-deck #honda-ps-deck { padding: 6px 12px max(8px, env(safe-area-inset-bottom, 6px)) !important; }',
      'html body.has-live-cam.has-ps-deck .psd-sliders { gap: 5px !important; margin-bottom: 5px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-sbox { padding: 6px 10px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-tenors { margin-bottom: 6px !important; }',

      /* ---- Mode: Kalkulator Ringkas (Ultra-clean, ergonomic daily sales tool) ---- */
      'html body.has-compact-mode #hondaLiveCamBand,',
      'html body.has-compact-mode #hsDualSpotlights,',
      'html body.has-compact-mode #hsEdgePeek,',
      'html body.has-compact-mode #honda-afk-banner,',
      'html body.has-compact-mode #honda-dynamic-island-host,',
      'html body.has-compact-mode #psdTickerBox,',
      'html body.has-compact-mode #psdStageMeta,',
      'html body.has-compact-mode #honda-nm-ticker,',
      'html body.has-compact-mode #iosDealerBar,',
      'html body.has-compact-mode .live-ios-dealer-strip,',
      'html body.has-compact-mode #hsStatusBadge,',
      'html body.has-compact-mode .hs-ghost,',
      'html body.has-compact-mode .hs-specs-row,',
      'html body.has-compact-mode .header .live-info-btn,',
      'html body.has-compact-mode .header #ctaBtn,',
      'html body.has-compact-mode .header .cta,',
      'html body.has-compact-mode .psd-top .psd-ptabs,',
      'html body.has-compact-mode .psd-ptabs,',
      'html body.has-compact-mode #psdWsBadge,',
      'html body.has-compact-mode #psdTtsBadge,',
      'html body.has-compact-mode #psdBtnSuara,',
      'html body.has-compact-mode #psdQuickAfk { display: none !important; }',
      'html body.has-compact-mode.has-ps-deck .header .brand-logo { opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-compact-mode.has-ps-deck .main .stack { margin-top: 2px !important; gap: 10px !important; }',
      'html body.has-compact-mode.has-ps-deck .hs-bike-stage { height: 224px !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-actions-3 { grid-template-columns: 1fr !important; }',
      'html body.has-compact-mode.has-ps-deck #psdOpenSettings { width: 100% !important; height: 42px !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-top { justify-content: flex-end !important; min-height: 28px !important; margin-bottom: 4px !important; }',

      /* Compact clean header pill bar (‹ Mode | Title | Promo hint) */
      '#hmlCompactTitle {',
      '  display: none; position: fixed; top: max(12px, env(safe-area-inset-top, 10px)); left: 50%; transform: translateX(-50%);',
      '  z-index: 2147483630; font-size: 13.5px; font-weight: 800; letter-spacing: -0.02em;',
      '  color: rgba(255,255,255,0.92); pointer-events: none; line-height: 28px;',
      '}',
      'html body.has-compact-mode #hmlCompactTitle { display: block; }',
      '#hmlQuickHomeBtn {',
      '  display: none; position: fixed; top: max(12px, env(safe-area-inset-top, 10px)); left: 12px;',
      '  z-index: 2147483630; align-items: center; gap: 4px;',
      '  height: 28px; padding: 0 11px; border-radius: 999px; border: 0; cursor: pointer;',
      '  font-size: 11px; font-weight: 700; color: #FFFFFF;',
      '  background: rgba(255,255,255,0.12);',
      '  box-shadow: inset 1px 1px 2px rgba(255,255,255,0.12), 0 3px 10px rgba(0,0,0,0.32);',
      '}',
      'html body.has-compact-mode #hmlQuickHomeBtn { display: inline-flex; }'
    ].join('\n');

    var style = document.createElement('style');
    style.id = 'honda-mode-launcher-css';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function stopCamera() {
    if (camStream) {
      try {
        camStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      } catch (e) {}
      camStream = null;
    }
    var vid = document.getElementById('hondaLiveCamVideo');
    if (vid) {
      try { vid.srcObject = null; } catch (e) {}
    }
  }

  function startCamera() {
    var band = document.getElementById('hondaLiveCamBand');
    var vid = document.getElementById('hondaLiveCamVideo');
    var msg = document.getElementById('hondaLiveCamMsg');
    if (!band || !vid) return;
    band.classList.toggle('no-mirror', !camMirror);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      band.classList.add('is-error');
      if (msg) msg.textContent = 'Kamera tidak didukung di browser ini · ketuk untuk coba lagi';
      return;
    }
    if (camStream) return;
    band.classList.remove('is-error');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then(function (stream) {
        if (currentMode !== 'live_cam') {
          stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          return;
        }
        camStream = stream;
        vid.srcObject = stream;
        var p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      })
      .catch(function () {
        band.classList.add('is-error');
        if (msg) msg.textContent = 'Izin kamera belum aktif · ketuk di sini untuk mengaktifkan';
      });
  }

  function applyMode(mode, opts) {
    if (mode !== 'live' && mode !== 'live_cam' && mode !== 'compact') mode = 'live';
    var prev = currentMode;
    currentMode = mode;
    try { localStorage.setItem(STORAGE_MODE, mode); } catch (e) {}

    var body = document.body;
    body.classList.toggle('has-live-cam', mode === 'live_cam');
    body.classList.toggle('has-compact-mode', mode === 'compact');

    if (mode === 'live_cam') {
      startCamera();
    } else {
      stopCamera();
    }

    // Auto-mute AFK voice while in daily calculator ('compact'), including cold-reload when remembered
    function muteAfkIfNeeded() {
      if (currentMode !== 'compact') return;
      try {
        if (window.HondaAfkMode && typeof window.HondaAfkMode.isEnabled === 'function') {
          var isOn = !!window.HondaAfkMode.isEnabled();
          if (savedAfkEnabled === null && isOn) savedAfkEnabled = true;
          if (isOn && typeof window.HondaAfkMode.setEnabled === 'function') {
            window.HondaAfkMode.setEnabled(false);
          }
        }
      } catch (e) {}
    }
    if (mode === 'compact') {
      muteAfkIfNeeded();
      setTimeout(muteAfkIfNeeded, 650);
    } else if (prev === 'compact' && mode !== 'compact' && savedAfkEnabled !== null) {
      try {
        if (window.HondaAfkMode && typeof window.HondaAfkMode.setEnabled === 'function') {
          window.HondaAfkMode.setEnabled(savedAfkEnabled);
        }
      } catch (e) {}
      savedAfkEnabled = null;
    }

    // Keep slides track on Kontrol (page 0) when switching into compact calculator
    if (mode === 'compact') {
      try {
        var trk = document.getElementById('psdSlidesTrack');
        if (trk) trk.style.transform = 'translate3d(0,0,0)';
      } catch (e) {}
    }

    var cards = document.querySelectorAll('#hondaModeLauncher .hml-card');
    cards.forEach(function (c) {
      c.classList.toggle('is-selected', c.getAttribute('data-mode') === mode);
    });
    var mirRow = document.getElementById('hmlMirrorRow');
    if (mirRow) mirRow.style.display = (mode === 'live_cam') ? 'flex' : 'none';
    var modeLabel = document.getElementById('hmlCurModeLbl');
    if (modeLabel) {
      modeLabel.textContent = mode === 'live_cam' ? 'Aktif: Live + Kamera' : (mode === 'compact' ? 'Aktif: Kalkulator Ringkas' : 'Aktif: Mode Live');
    }

    if (opts && opts.keepLauncherOpen) {
      openLauncher();
    } else {
      closeLauncher();
    }
  }

  function openLauncher() {
    var el = document.getElementById('hondaModeLauncher');
    if (el) el.classList.add('is-open');
    document.body.classList.add('hml-is-open');
  }

  function closeLauncher() {
    var el = document.getElementById('hondaModeLauncher');
    if (el) el.classList.remove('is-open');
    document.body.classList.remove('hml-is-open');
  }

  function updateStatusPill() {
    var dot = document.getElementById('hmlStatusDot');
    var txt = document.getElementById('hmlStatusTxt');
    if (dot) dot.classList.toggle('is-ok', wsLiveOk);
    if (txt) txt.textContent = (wsLiveOk ? 'TikTok LIVE' : 'TikTok WS') + ' · ' + ttsEngineTxt;
  }

  function buildCameraBand() {
    if (document.getElementById('hondaLiveCamBand')) return;
    var band = document.createElement('div');
    band.id = 'hondaLiveCamBand';
    band.innerHTML = [
      '<video id="hondaLiveCamVideo" autoplay playsinline muted></video>',
      '<div class="hlc-fade"></div>',
      '<div class="hlc-badge"><span class="hlc-dot"></span><span>LIVE · CIBIRU</span></div>',
      '<div class="hlc-msg" id="hondaLiveCamMsg">Menyiapkan kamera...</div>'
    ].join('');
    document.body.insertBefore(band, document.body.firstChild);
    var msg = document.getElementById('hondaLiveCamMsg');
    if (msg) msg.addEventListener('click', startCamera);
  }

  function buildLauncher() {
    if (document.getElementById('hondaModeLauncher')) return;
    var wrap = document.createElement('div');
    wrap.id = 'hondaModeLauncher';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'Pilih Mode Aplikasi');
    wrap.innerHTML = [
      '<div class="hml-top">',
      '  <img class="hml-wing" src="logo-honda-wing.png?v=267" alt="Honda">',
      '  <div class="hml-brand">Daya Motor Cibiru · Bandung</div>',
      '  <h1 class="hml-title">Pilih Mode Aplikasi</h1>',
      '  <div class="hml-status-pill"><span class="hml-status-dot" id="hmlStatusDot"></span><span id="hmlStatusTxt">TikTok WS · TTS</span></div>',
      '</div>',
      '<div class="hml-body">',
      '  <div class="hml-cards">',
      '    <button type="button" class="hml-card" data-mode="live">',
      '      <span class="hml-ico is-live"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg></span>',
      '      <span class="hml-meta">',
      '        <span class="hml-name-row"><span class="hml-name">Mode Live</span><span class="hml-badge">LIVE</span></span>',
      '        <span class="hml-desc">Showroom Obsidian · Auto Komentar &amp; TTS</span>',
      '      </span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '    <button type="button" class="hml-card" data-mode="live_cam">',
      '      <span class="hml-ico is-cam"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2" ry="2"/></svg></span>',
      '      <span class="hml-meta">',
      '        <span class="hml-name-row"><span class="hml-name">Live + Kamera</span></span>',
      '        <span class="hml-desc">Kamera Host · Motor · Harga · WA 1 Layar</span>',
      '      </span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '    <button type="button" class="hml-card" data-mode="compact">',
      '      <span class="hml-ico is-cmp"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="10" y2="10"/><line x1="12" x2="12" y1="10" y2="10"/><line x1="16" x2="16" y1="10" y2="10"/><line x1="8" x2="8" y1="14" y2="14"/><line x1="12" x2="12" y1="14" y2="14"/><line x1="16" x2="16" y1="14" y2="14"/><line x1="8" x2="16" y1="18" y2="18"/></svg></span>',
      '      <span class="hml-meta">',
      '        <span class="hml-name-row"><span class="hml-name">Kalkulator Ringkas</span></span>',
      '        <span class="hml-desc">Cek Cepat DP, Cicilan &amp; Cash · Tanpa Suara</span>',
      '      </span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '  </div>',
      '  <div class="hml-footer">',
      '    <button type="button" class="hml-rem-pill' + (rememberLast ? ' is-on' : '') + '" id="hmlRememberBtn">',
      '      <span>Ingat pilihan terakhir</span>',
      '      <span class="hml-sw" aria-hidden="true"></span>',
      '    </button>',
      '    <div class="hml-credit">Dion Prayoga · 0851-5507-0692 · v267</div>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);

    wrap.querySelectorAll('.hml-card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyMode(btn.getAttribute('data-mode') || 'live');
      });
    });

    var remBtn = document.getElementById('hmlRememberBtn');
    if (remBtn) {
      remBtn.addEventListener('click', function () {
        rememberLast = !rememberLast;
        remBtn.classList.toggle('is-on', rememberLast);
        try { localStorage.setItem(STORAGE_REMEMBER, rememberLast ? '1' : '0'); } catch (e) {}
      });
    }

    if (!document.getElementById('hmlQuickHomeBtn')) {
      var qh = document.createElement('button');
      qh.type = 'button';
      qh.id = 'hmlQuickHomeBtn';
      qh.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg><span>Mode</span>';
      qh.addEventListener('click', openLauncher);
      document.body.appendChild(qh);
    }
    if (!document.getElementById('hmlCompactTitle')) {
      var ct = document.createElement('div');
      ct.id = 'hmlCompactTitle';
      ct.textContent = 'Kalkulator Cicilan';
      document.body.appendChild(ct);
    }
  }

  function injectSettingsRows() {
    var list = document.querySelector('#psSettingsSheet .pss-list');
    if (!list || document.getElementById('hmlSettingsRow')) return;

    var modeRow = document.createElement('div');
    modeRow.className = 'pss-row';
    modeRow.id = 'hmlSettingsRow';
    modeRow.innerHTML = [
      '<div class="pss-info"><div class="pss-name">Mode Aplikasi</div><div class="pss-desc" id="hmlCurModeLbl">Aktif: Mode Live</div></div>',
      '<button type="button" class="pss-action-btn" id="hmlOpenLauncherBtn">Ganti Mode</button>'
    ].join('');

    var mirRow = document.createElement('div');
    mirRow.className = 'pss-row';
    mirRow.id = 'hmlMirrorRow';
    mirRow.style.display = (currentMode === 'live_cam') ? 'flex' : 'none';
    mirRow.innerHTML = [
      '<div class="pss-info"><div class="pss-name">Mirror Kamera</div><div class="pss-desc">Balik horizontal feed kamera depan</div></div>',
      '<button type="button" class="ios-sw' + (camMirror ? ' is-on' : '') + '" id="swHmlMirror" aria-label="Toggle Mirror Kamera"></button>'
    ].join('');

    var stats = list.querySelector('.pss-stats');
    if (stats && stats.nextSibling) {
      list.insertBefore(mirRow, stats.nextSibling);
      list.insertBefore(modeRow, mirRow);
    } else {
      list.insertBefore(mirRow, list.firstChild);
      list.insertBefore(modeRow, mirRow);
    }

    var openBtn = document.getElementById('hmlOpenLauncherBtn');
    if (openBtn) {
      openBtn.addEventListener('click', function () {
        var closeBtn = document.getElementById('pssCloseBtn');
        if (closeBtn) closeBtn.click();
        openLauncher();
      });
    }

    var swMir = document.getElementById('swHmlMirror');
    if (swMir) {
      swMir.addEventListener('click', function () {
        camMirror = !camMirror;
        swMir.classList.toggle('is-on', camMirror);
        try { localStorage.setItem(STORAGE_MIRROR, camMirror ? '1' : '0'); } catch (e) {}
        var band = document.getElementById('hondaLiveCamBand');
        if (band) band.classList.toggle('no-mirror', !camMirror);
      });
    }
  }

  function boot() {
    injectStyles();
    buildCameraBand();
    buildLauncher();
    applyMode(currentMode, { keepLauncherOpen: !rememberLast });
    updateStatusPill();

    injectSettingsRows();
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      injectSettingsRows();
      if (document.getElementById('hmlSettingsRow') || tries > 20) clearInterval(iv);
    }, 300);

    window.addEventListener('honda:ws-state', function (e) {
      var d = (e && e.detail) || {};
      wsLiveOk = !!(d.connected && d.tiktokConnected);
      updateStatusPill();
    });
    window.addEventListener('honda:tts-state', function (e) {
      var d = (e && e.detail) || {};
      var eng = String(d.engine || '').toLowerCase();
      if (eng.indexOf('gemini') >= 0) ttsEngineTxt = 'Gemini Zephyr';
      else if (eng.indexOf('google') >= 0) ttsEngineTxt = 'Google ID';
      else if (eng.indexOf('clip') >= 0) ttsEngineTxt = 'Klip Lokal';
      else ttsEngineTxt = d.online ? 'Server TTS' : 'TTS Lokal';
      updateStatusPill();
    });
  }

  window.HondaModeLauncher = {
    open: openLauncher,
    close: closeLauncher,
    setMode: function (m) { applyMode(m); },
    getMode: function () { return currentMode; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
