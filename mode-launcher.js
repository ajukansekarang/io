/* =========================================================
   mode-launcher.js (v275) — Menu Utama (Launcher) & 3 Mode Presisi
   1. 'live'     : Mode Live (Original layout utuh + ‹ Mode rapi di pojok kiri atas)
   2. 'live_cam' : Live + Kamera (Kamera default OFF, sumber kamera/webcam, sumber mic,
                   kualitas 480p/720p/1080p, efek beauty GPU, stabilisasi, ketinggian Y,
                   zoom & mirror; Kontrol + Komen normal seperti Live Biasa)
   3. 'compact'  : Kalkulator Ringkas (Kartu rincian besar: Nama, OTR, DP+%, Cicilan,
                   Setara/hari, Total Bayar, input Ketik DP, slider DP & Cicilan, tenor;
                   Komen & Promo disembunyikan)
   Pure Matte Sculpted Emboss Dual-Tone · 120fps Pure GPU (0 transition:all)
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_MODE = 'honda_app_mode_v265';
  var STORAGE_REMEMBER = 'honda_app_mode_remember_v265';
  var STORAGE_CAM_CFG = 'honda_cam_cfg_v268';

  var currentMode = 'live';
  var rememberLast = false;
  var wsLiveOk = false;
  var ttsEngineTxt = 'TTS';
  var savedAfkEnabled = null;

  // Camera & Mic state (DEFAULT: OFF saat masuk mode live_cam)
  var camEnabled = false;
  var camStream = null;
  var camDevices = [];
  var micDevices = [];
  var camCfg = {
    deviceId: '',
    micId: '',
    facingMode: 'user',
    quality: '720p',   // 'auto' | '480p' | '720p' | '1080p'
    beauty: 0,         // 0 .. 100 (crisp studio tone)
    stabilize: false,
    posY: 42,          // % vertical object-position (0=atas, 100=bawah)
    zoom: 1.0,         // 1.0 .. 2.2
    mirror: true
  };

  try {
    if (localStorage.getItem(STORAGE_REMEMBER) === '1') rememberLast = true;
    var sm = localStorage.getItem(STORAGE_MODE);
    if (sm === 'live' || sm === 'live_cam' || sm === 'compact') currentMode = sm;
    var rawCfg = localStorage.getItem(STORAGE_CAM_CFG);
    if (rawCfg) {
      var parsed = JSON.parse(rawCfg);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.deviceId === 'string') camCfg.deviceId = parsed.deviceId;
        if (typeof parsed.micId === 'string') camCfg.micId = parsed.micId;
        if (parsed.facingMode === 'user' || parsed.facingMode === 'environment') camCfg.facingMode = parsed.facingMode;
        if (parsed.quality === 'auto' || parsed.quality === '480p' || parsed.quality === '720p' || parsed.quality === '1080p') camCfg.quality = parsed.quality;
        if (typeof parsed.beauty === 'number' && isFinite(parsed.beauty)) camCfg.beauty = Math.max(0, Math.min(100, parsed.beauty));
        if (typeof parsed.stabilize === 'boolean') camCfg.stabilize = parsed.stabilize;
        if (typeof parsed.posY === 'number' && isFinite(parsed.posY)) camCfg.posY = Math.max(0, Math.min(100, parsed.posY));
        if (typeof parsed.zoom === 'number' && isFinite(parsed.zoom)) camCfg.zoom = Math.max(1.0, Math.min(2.2, parsed.zoom));
        if (typeof parsed.mirror === 'boolean') camCfg.mirror = parsed.mirror;
      }
    }
  } catch (e) {}

  function saveCamCfg() {
    try { localStorage.setItem(STORAGE_CAM_CFG, JSON.stringify(camCfg)); } catch (e) {}
  }

  function formatRp(num) {
    var n = Math.round(Number(num) || 0);
    return 'Rp ' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function parseRupiahDigits(str) {
    if (!str) return 0;
    var digits = String(str).replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function parseUserDpInput(raw) {
    if (!raw) return 0;
    var s = String(raw).trim().toLowerCase().replace(/\s+/g, '');
    var mJt = s.match(/^([\d]+(?:[.,]\d+)?)\s*(jt|juta|m)$/);
    if (mJt) return Math.round(parseFloat(mJt[1].replace(',', '.')) * 1000000);
    var mRb = s.match(/^([\d]+(?:[.,]\d+)?)\s*(rb|ribu|k)$/);
    if (mRb) return Math.round(parseFloat(mRb[1].replace(',', '.')) * 1000);
    return parseRupiahDigits(s);
  }

  // Sensor zoom capability tracking (for real hardware ultrawide 0.5x/0.6x if supported by phone/browser)
  var hwZoomCaps = null; // { min, max, step } or null
  var hwZoomVal = 1.0;

  function applyHardwareZoom(targetZoom) {
    hwZoomVal = targetZoom;
    var lbl = document.getElementById('hlcSensorInfo');
    if (!camStream) return;
    var track = camStream.getVideoTracks && camStream.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    if (hwZoomCaps) {
      var clamped = Math.max(hwZoomCaps.min, Math.min(hwZoomCaps.max, targetZoom));
      track.applyConstraints({ advanced: [{ zoom: clamped }] })
        .then(function () {
          if (lbl) lbl.textContent = 'Sensor lensa aktif: ' + clamped.toFixed(1) + '× (rentang ' + hwZoomCaps.min.toFixed(1) + '×–' + hwZoomCaps.max.toFixed(1) + '×)';
        })
        .catch(function () {
          if (lbl) lbl.textContent = 'Browser menolak zoom lensa · pakai framing digital';
        });
    } else if (lbl) {
      lbl.textContent = 'Sensor ultrawide 0.5× tidak dibuka browser di lensa ini · coba pilih lensa lain di Sumber Kamera';
    }
  }

  function detectSensorCaps(stream) {
    hwZoomCaps = null;
    var lbl = document.getElementById('hlcSensorInfo');
    if (!stream || !stream.getVideoTracks) return;
    var track = stream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') {
      if (lbl) lbl.textContent = 'Info sensor tidak tersedia di browser ini';
      return;
    }
    try {
      var caps = track.getCapabilities() || {};
      if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
        hwZoomCaps = { min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step || 0.1 };
        if (lbl) lbl.textContent = 'Sensor lensa terdeteksi: ' + hwZoomCaps.min.toFixed(1) + '× – ' + hwZoomCaps.max.toFixed(1) + '×' + (hwZoomCaps.min < 0.9 ? ' (Ultrawide tersedia!)' : '');
      } else {
        if (lbl) lbl.textContent = 'Lensa aktif belum mendukung zoom hardware · coba ganti kamera di atas';
      }
    } catch (e) {
      if (lbl) lbl.textContent = 'Info sensor tidak tersedia di browser ini';
    }
  }

  function buildBeautyFilter(val) {
    // Cerah Bersih & Tajam: TANPA menurunkan kontras (agar kamera tidak butek/kabur)
    var v = Math.max(0, Math.min(100, Number(val) || 0));
    if (v <= 0) return 'none';
    var t = v / 100;
    var br = (1.00 + t * 0.12).toFixed(3);  // 1.00 -> 1.12 (lebih cerah)
    var co = (1.00 + t * 0.06).toFixed(3);  // 1.00 -> 1.06 (tetap tajam!)
    var sa = (1.00 + t * 0.08).toFixed(3);  // 1.00 -> 1.08 (warna segar)
    return 'brightness(' + br + ') contrast(' + co + ') saturate(' + sa + ')';
  }

  function applyCamVisualVars() {
    var band = document.getElementById('hondaLiveCamBand');
    var vid = document.getElementById('hondaLiveCamVideo');
    if (!band) return;
    var effZoom = camCfg.zoom * (camCfg.stabilize ? 1.08 : 1.0);
    band.style.setProperty('--hml-cam-y', camCfg.posY + '%');
    band.style.setProperty('--hml-cam-zoom', effZoom.toFixed(3));
    band.style.setProperty('--hml-cam-flip', camCfg.mirror ? '-1' : '1');
    band.classList.toggle('is-cam-on', camEnabled && !!camStream);
    band.classList.toggle('is-cam-off', !camEnabled);
    band.classList.toggle('is-stabilized', !!camCfg.stabilize);
    if (vid) vid.style.filter = buildBeautyFilter(camCfg.beauty);

    var yLbl = document.getElementById('hlcPosYVal');
    var zLbl = document.getElementById('hlcZoomVal');
    var bLbl = document.getElementById('hlcBeautyVal');
    var yInp = document.getElementById('hlcPosYRange');
    var zInp = document.getElementById('hlcZoomRange');
    var bInp = document.getElementById('hlcBeautyRange');
    var qSel = document.getElementById('hlcQualitySelect');
    var swMir = document.getElementById('hlcMirrorSw');
    var swStab = document.getElementById('hlcStabSw');
    var swMirSet = document.getElementById('swHmlMirror');
    if (yLbl) yLbl.textContent = Math.round(camCfg.posY) + '%';
    if (zLbl) zLbl.textContent = Math.round(camCfg.zoom * 100) + '%';
    if (bLbl) bLbl.textContent = camCfg.beauty === 0 ? 'Normal' : Math.round(camCfg.beauty) + '%';
    if (yInp && document.activeElement !== yInp) yInp.value = String(Math.round(camCfg.posY));
    if (zInp && document.activeElement !== zInp) zInp.value = String(Math.round(camCfg.zoom * 100));
    if (bInp && document.activeElement !== bInp) bInp.value = String(Math.round(camCfg.beauty));
    if (qSel && qSel.value !== camCfg.quality) qSel.value = camCfg.quality;
    if (swMir) swMir.classList.toggle('is-on', camCfg.mirror);
    if (swStab) swStab.classList.toggle('is-on', camCfg.stabilize);
    if (swMirSet) swMirSet.classList.toggle('is-on', camCfg.mirror);

    var togBtn = document.getElementById('hlcToggleCamBtn');
    var togTxt = document.getElementById('hlcToggleCamTxt');
    if (togBtn) togBtn.classList.toggle('is-on', camEnabled);
    if (togTxt) togTxt.textContent = camEnabled ? 'Matikan' : 'Kamera';

    var bFront = document.getElementById('hlcFaceFront');
    var bBack = document.getElementById('hlcFaceBack');
    if (bFront) bFront.classList.toggle('is-on', !camCfg.deviceId && camCfg.facingMode === 'user');
    if (bBack) bBack.classList.toggle('is-on', !camCfg.deviceId && camCfg.facingMode === 'environment');
  }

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
      'html body.hml-is-open #honda-ios-reply-toast,',
      'html body.hml-is-open #hlcSheet,',
      'html body.hml-is-open #hlcTopBar,',
      'html body.hml-is-open #hmlQuickHomeBtn,',
      'html body.hml-is-open #hmlCompactTitle,',
      'html body.hml-is-open #hmlCalcSummary { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',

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

      /* ---- Global Back Button ‹ Mode (DO NOT push .header in 'live'!) ---- */
      '#hmlQuickHomeBtn {',
      '  display: inline-flex; position: fixed; top: max(12px, calc(env(safe-area-inset-top, 8px) + 4px)); left: 10px;',
      '  z-index: 2147483630; align-items: center; gap: 3px;',
      '  height: 24px; padding: 0 10px 0 8px; border-radius: 999px; border: 0; cursor: pointer;',
      '  font-size: 10.5px; font-weight: 700; color: #FFFFFF;',
      '  background: rgba(18,20,25,0.82);',
      '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 2px 8px rgba(0,0,0,0.42);',
      '  -webkit-tap-highlight-color: transparent;',
      '  transition: transform 0.12s ease, opacity 0.15s ease;',
      '}',
      '#hmlQuickHomeBtn:active { transform: scale(0.94); }',
      'html body.has-live-cam #hmlQuickHomeBtn { display: none !important; }',
      'html body.has-compact-mode #hmlQuickHomeBtn { height: 26px; font-size: 10.5px; top: max(12px, calc(env(safe-area-inset-top, 8px) + 4px)); }',

      '#hmlCompactTitle {',
      '  display: none; position: fixed; top: max(12px, calc(env(safe-area-inset-top, 8px) + 4px)); left: 50%; transform: translateX(-50%);',
      '  z-index: 2147483630; font-size: 13px; font-weight: 800; letter-spacing: -0.02em;',
      '  color: rgba(255,255,255,0.94); pointer-events: none; line-height: 26px;',
      '}',
      'html body.has-compact-mode #hmlCompactTitle { display: block; }',

      /* ---- Mode: Live + Kamera (Slim top bar + Camera Band + Zero-overlap stage) ---- */
      '#hlcTopBar {',
      '  display: none; position: fixed; top: 0; left: 0; right: 0;',
      '  height: calc(max(8px, env(safe-area-inset-top, 8px)) + 34px);',
      '  padding: max(8px, env(safe-area-inset-top, 8px)) 10px 6px;',
      '  z-index: 2147483635; align-items: center; justify-content: space-between; gap: 8px;',
      '  background: linear-gradient(180deg, rgba(14,15,18,0.88) 0%, rgba(14,15,18,0.45) 75%, transparent 100%);',
      '  box-sizing: border-box;',
      '}',
      'html body.has-live-cam #hlcTopBar { display: flex; }',
      '.hlc-bar-btn {',
      '  display: inline-flex; align-items: center; gap: 5px;',
      '  height: 28px; padding: 0 11px; border-radius: 999px; border: 0; cursor: pointer;',
      '  font-size: 11px; font-weight: 700; color: #FFFFFF;',
      '  background: rgba(22,24,29,0.82);',
      '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 3px 10px rgba(0,0,0,0.38);',
      '  -webkit-tap-highlight-color: transparent;',
      '  transition: transform 0.12s ease, background-color 0.18s ease;',
      '}',
      '.hlc-bar-btn:active { transform: scale(0.95); }',
      '.hlc-bar-right { display: inline-flex; align-items: center; gap: 6px; }',
      '.hlc-bar-dot { width: 7px; height: 7px; border-radius: 50%; background: #8E8E93; }',
      '#hlcToggleCamBtn.is-on { background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); }',
      '#hlcToggleCamBtn.is-on .hlc-bar-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.85); }',
      '.hlc-bar-icon { padding: 0; width: 28px; justify-content: center; }',

      '#hondaLiveCamBand {',
      '  display: none; position: fixed; top: 0; left: 0; right: 0;',
      '  height: clamp(216px, 24.5vh, 248px);',
      '  z-index: 2; overflow: hidden; background: #0E0F12;',
      '  --hml-cam-y: 42%; --hml-cam-zoom: 1; --hml-cam-flip: -1;',
      '}',
      'html body.has-live-cam #hondaLiveCamBand { display: block; }',
      '#hondaLiveCamVideo {',
      '  width: 100%; height: 100%; display: block;',
      '  object-fit: cover; object-position: center var(--hml-cam-y, 42%);',
      '  transform-origin: center var(--hml-cam-y, 42%);',
      '  transform: scaleX(var(--hml-cam-flip, -1)) scale(var(--hml-cam-zoom, 1));',
      '  opacity: 0; transition: opacity 0.2s ease, transform 0.14s ease-out;',
      '  will-change: transform;',
      '  pointer-events: none;',
      '}',
      '#hondaLiveCamBand.is-cam-on #hondaLiveCamVideo { opacity: 1; }',
      '.hlc-fade {',
      '  position: absolute; inset: 0; pointer-events: none;',
      '  background: linear-gradient(180deg, rgba(14,15,18,0.22) 0%, rgba(14,15,18,0.0) 26%, rgba(14,15,18,0.06) 46%, rgba(14,15,18,0.34) 66%, rgba(14,15,18,0.74) 84%, #0E0F12 100%);',
      '}',
      '.hlc-badge {',
      '  display: none; position: absolute; left: 12px; bottom: 8px;',
      '  align-items: center; gap: 5px; pointer-events: none;',
      '  padding: 2.5px 9px; border-radius: 999px;',
      '  font-size: 9px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;',
      '  color: #FFFFFF; background: rgba(14,15,18,0.72);',
      '}',
      '#hondaLiveCamBand.is-cam-on .hlc-badge { display: inline-flex; }',
      '.hlc-dot { width: 6px; height: 6px; border-radius: 50%; background: #FF3B30; }',

      '.hlc-off-panel {',
      '  position: absolute; inset: 0; padding-top: 30px;',
      '  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;',
      '  background: radial-gradient(ellipse 80% 70% at 50% 48%, rgba(255,255,255,0.06) 0%, transparent 72%), #0E0F12;',
      '  color: rgba(255,255,255,0.78); text-align: center;',
      '}',
      '#hondaLiveCamBand.is-cam-on .hlc-off-panel { display: none; }',
      '.hlc-off-title { font-size: 12px; font-weight: 700; color: rgba(255,255,255,0.82); }',
      '.hlc-off-sub { font-size: 10.5px; color: rgba(255,255,255,0.5); max-width: 250px; line-height: 1.35; }',
      '.hlc-start-btn {',
      '  margin-top: 2px; height: 32px; padding: 0 16px; border-radius: 999px; border: 0; cursor: pointer;',
      '  background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); color: #FFFFFF;',
      '  font-size: 11.5px; font-weight: 700; letter-spacing: 0.01em;',
      '  box-shadow: 0 4px 12px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.18);',
      '}',
      '.hlc-start-btn:active { transform: scale(0.96); }',

      /* Camera & Mic settings bottom sheet (Scrollable, Pure Matte Sculpted Emboss) */
      '#hlcSheet {',
      '  position: fixed; left: 10px; right: 10px; bottom: max(10px, env(safe-area-inset-bottom, 10px));',
      '  max-height: 62vh; overflow-y: auto; -webkit-overflow-scrolling: touch;',
      '  z-index: 2147483640; border-radius: 22px; padding: 14px 14px 16px;',
      '  background: #DFE3EA; color: #16181D;',
      '  box-shadow: 0 -10px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.85);',
      '  transform: translateY(120%); opacity: 0; visibility: hidden; pointer-events: none;',
      '  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, visibility 0.2s ease;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;',
      '}',
      '#hlcSheet.is-open { transform: translateY(0); opacity: 1; visibility: visible; pointer-events: auto; }',
      '.hlc-sh-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; position: sticky; top: -14px; background: #DFE3EA; padding: 4px 0 6px; z-index: 2; }',
      '.hlc-sh-title { font-size: 14px; font-weight: 800; letter-spacing: -0.02em; }',
      '.hlc-sh-close {',
      '  width: 28px; height: 28px; border-radius: 999px; border: 0; cursor: pointer;',
      '  background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%); color: #16181D;',
      '  box-shadow: 2px 2px 6px rgba(140,150,168,0.48), -2px -2px 5px rgba(255,255,255,0.85);',
      '  font-size: 14px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;',
      '}',
      '.hlc-sh-group { margin-bottom: 10px; }',
      '.hlc-sh-lbl { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; color: #3B424D; margin-bottom: 5px; }',
      '.hlc-sh-row { display: flex; gap: 8px; align-items: center; }',
      '.hlc-sh-select {',
      '  flex: 1 1 auto; min-width: 0; height: 34px; border-radius: 11px; border: 0; padding: 0 10px;',
      '  font-size: 11.5px; font-weight: 600; color: #16181D;',
      '  background: #D2D7E0; box-shadow: inset 2px 2px 4px rgba(140,150,168,0.52), inset -2px -2px 4px rgba(255,255,255,0.72);',
      '}',
      '.hlc-sh-btn {',
      '  flex: 0 0 auto; height: 32px; padding: 0 11px; border-radius: 11px; border: 0; cursor: pointer;',
      '  font-size: 10.5px; font-weight: 700; color: #16181D;',
      '  background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%);',
      '  box-shadow: 3px 3px 7px rgba(140,150,168,0.46), -2px -2px 6px rgba(255,255,255,0.82);',
      '}',
      '.hlc-sh-btn.is-on { background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); color: #FFFFFF; box-shadow: 2px 3px 8px rgba(74,17,32,0.34); }',
      '.hlc-sh-range {',
      '  width: 100%; -webkit-appearance: none; appearance: none; height: 6px; border-radius: 999px;',
      '  background: #C9D0DC; box-shadow: inset 1px 1px 3px rgba(125,136,154,0.6), inset -1px -1px 2px rgba(255,255,255,0.75);',
      '  outline: none;',
      '}',
      '.hlc-sh-range::-webkit-slider-thumb {',
      '  -webkit-appearance: none; appearance: none; width: 22px; height: 22px; border-radius: 50%;',
      '  background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); border: 2px solid #F2F5F8;',
      '  box-shadow: 0 2px 6px rgba(0,0,0,0.28); cursor: pointer;',
      '}',
      '.hlc-sh-hint { font-size: 10px; color: #5C6470; line-height: 1.35; margin-top: 6px; }',

      /* Exact vertical rhythm for Live + Kamera: tight, clean, zero gap, full normal Kontrol & Komen deck */
      'html body.has-live-cam #hsDualSpotlights,',
      'html body.has-live-cam #hsEdgePeek,',
      'html body.has-live-cam #honda-nm-ticker,',
      'html body.has-live-cam #psdTickerBox,',
      'html body.has-live-cam #psdStageMeta,',
      'html body.has-live-cam #iosDealerBar,',
      'html body.has-live-cam .live-ios-dealer-strip,',
      'html body.has-live-cam.has-ps-deck .header { display: none !important; }',

      'html body.has-live-cam.has-ps-deck .main {',
      '  padding-top: calc(clamp(216px, 24.5vh, 248px) - 8px) !important;',
      '  padding-left: 0 !important; padding-right: 0 !important; padding-bottom: 0 !important;',
      '  background: linear-gradient(180deg, #0E0F12 0%, #0E0F12 276px, #DFE3EA 276px, #DFE3EA 100%) !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .main .stack {',
      '  margin: 0 !important; padding: 0 !important; gap: 6px !important; max-width: none !important; width: 100% !important;',
      '  background: transparent !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .main .stack > #openPicker {',
      '  width: 100% !important; margin: 0 !important; padding: 2px 10px 24px !important; min-height: 0 !important;',
      '  border-radius: 0 !important; background: #0E0F12 !important; box-shadow: none !important; position: relative !important;',
      '  display: flex !important; flex-direction: column !important; align-items: center !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .hs-specs-row {',
      '  order: 0 !important; position: relative !important; top: auto !important; left: auto !important; right: auto !important;',
      '  display: flex !important; justify-content: center !important; gap: 5px !important; margin: 2px 0 4px !important; z-index: 14 !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .hs-vchip { font-size: 9px !important; padding: 2px 7px !important; }',
      'html body.has-live-cam.has-ps-deck .hs-stage-head { order: 1 !important; margin: 0 0 2px !important; padding: 0 !important; position: relative !important; z-index: 13 !important; }',
      'html body.has-live-cam.has-ps-deck .hs-bike-stage {',
      '  order: 2 !important; width: min(94vw, 390px) !important; height: clamp(138px, 16.5dvh, 168px) !important;',
      '  margin: 0 !important; padding: 0 !important; position: relative !important; z-index: 9 !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .hs-bike-img { max-height: 100% !important; width: auto !important; }',
      'html body.has-live-cam.has-ps-deck #hsStatusBadge,',
      'html body.has-live-cam.has-ps-deck .hs-status-badge {',
      '  display: inline-flex !important; position: absolute !important; bottom: 4px !important; left: 50% !important; transform: translateX(-50%) !important;',
      '  font-size: 9.5px !important; padding: 2.5px 11px !important; z-index: 16 !important; margin: 0 !important;',
      '}',
      'html body.has-live-cam.has-ps-deck .hs-watermark { display: none !important; }',
      'html body.has-live-cam.has-ps-deck #resultCard {',
      '  width: calc(100% - 24px) !important; box-sizing: border-box !important;',
      '  height: 78px !important; min-height: 78px !important; max-height: 78px !important;',
      '  padding: 8px 14px !important; margin: 2px 12px 0 !important; position: relative !important; z-index: 10 !important;',
      '  border-radius: 16px !important;',
      '}',
      'html body.has-live-cam.has-ps-deck #honda-ps-deck {',
      '  position: fixed !important; left: 0 !important; right: 0 !important; bottom: 0 !important;',
      '  z-index: 30 !important;',
      '  padding: 6px 8px max(16px, calc(env(safe-area-inset-bottom, 10px) + 6px)) !important;',
      '}',
      '@media (max-height: 820px) {',
      '  html body.has-live-cam #hondaLiveCamBand { height: clamp(190px, 23dvh, 214px) !important; }',
      '  html body.has-live-cam.has-ps-deck .main { padding-top: calc(clamp(190px, 23dvh, 214px) - 6px) !important; }',
      '  html body.has-live-cam.has-ps-deck .hs-bike-stage { height: clamp(118px, 14.5dvh, 140px) !important; }',
      '}',
      'html body.has-live-cam.has-ps-deck .psd-slide-ctrl { padding: 5px 8px 6px !important; gap: 5px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-sliders { gap: 5px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-sbox { padding: 6px 10px !important; }',

      /* 1-HP Live + Kamera: sembunyikan tombol Mic web app (sudah ada mic TikTok Live), rapikan AFK & Atur 2 kolom */
      'html body.has-live-cam.has-ps-deck #psdBtnSuara { display: none !important; }',
      'html body.has-live-cam.has-ps-deck .psd-actions-3 { grid-template-columns: 1fr 1fr !important; }',

      /* Live popup zone anti-tabrakan (live_cam): rapi di bawah #hlcTopBar, tidak menutupi wajah/motor/resultCard */
      'html body.has-live-cam #honda-ios-chat-toast,',
      'html body.has-live-cam #honda-ios-reply-toast,',
      'html body.has-live-cam #honda-afk-banner {',
      '  top: calc(max(12px, calc(env(safe-area-inset-top, 8px) + 4px)) + 34px) !important;',
      '  bottom: auto !important;',
      '  left: 50% !important;',
      '  right: auto !important;',
      '  transform: translateX(-50%) !important;',
      '  max-width: calc(100vw - 24px) !important;',
      '  z-index: 2147483632 !important;',
      '}',
      'html body.has-live-cam:has(#honda-ios-chat-toast.is-visible) #honda-afk-banner,',
      'html body.has-live-cam:has(#honda-ios-reply-toast.is-visible) #honda-afk-banner,',
      'html body.has-live-cam:has(#hlcSheet.is-open) #honda-ios-chat-toast,',
      'html body.has-live-cam:has(#hlcSheet.is-open) #honda-ios-reply-toast,',
      'html body.has-live-cam:has(#hlcSheet.is-open) #honda-afk-banner { opacity: 0 !important; pointer-events: none !important; }',

      /* Live biasa: beri ruang agar #honda-afk-banner tidak menyentuh tombol ‹ Mode di kiri atas */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-afk-banner {',
      '  max-width: calc(100vw - 160px) !important;',
      '  top: max(12px, calc(env(safe-area-inset-top, 8px) + 4px)) !important;',
      '}',

      /* ---- Mode: Kalkulator Ringkas (Full summary card + Ketik DP + clean sliders) ---- */
      'html body.has-compact-mode #hondaLiveCamBand,',
      'html body.has-compact-mode #hlcTopBar,',
      'html body.has-compact-mode #hlcSheet,',
      'html body.has-compact-mode #hsDualSpotlights,',
      'html body.has-compact-mode #hsEdgePeek,',
      'html body.has-compact-mode #honda-afk-banner,',
      'html body.has-compact-mode #honda-ios-chat-toast,',
      'html body.has-compact-mode #honda-ios-reply-toast,',
      'html body.has-compact-mode #honda-stickman-actor,',
      'html body.has-compact-mode #honda-stickman-bubble,',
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
      'html body.has-compact-mode .header .brand-text,',
      'html body.has-compact-mode .header .brand-logo,',
      'html body.has-compact-mode .header #ctaBtn,',
      'html body.has-compact-mode .header .cta,',
      'html body.has-compact-mode #resultCard,',
      'html body.has-compact-mode .psd-label-row,',
      'html body.has-compact-mode .psd-page-tabs,',
      'html body.has-compact-mode .psd-ptabs,',
      'html body.has-compact-mode .psd-status-pair,',
      'html body.has-compact-mode #psdFlamePromoBtn,',
      'html body.has-compact-mode #psdWsBadge,',
      'html body.has-compact-mode #psdTtsBadge,',
      'html body.has-compact-mode .psd-actions,',
      'html body.has-compact-mode #psdBtnSuara,',
      'html body.has-compact-mode #psdQuickAfk,',
      'html body.has-compact-mode #psdOpenSettings { display: none !important; }',

      'html body.has-compact-mode.has-ps-deck .header {',
      '  min-height: calc(max(8px, env(safe-area-inset-top, 8px)) + 34px) !important;',
      '  height: calc(max(8px, env(safe-area-inset-top, 8px)) + 34px) !important;',
      '  padding: 0 !important; background: transparent !important; box-shadow: none !important;',
      '}',
      'html body.has-compact-mode.has-ps-deck .main { padding-top: 2px !important; }',
      'html body.has-compact-mode.has-ps-deck .main .stack { margin-top: 0 !important; padding-top: 0 !important; gap: 8px !important; }',
      'html body.has-compact-mode.has-ps-deck .hs-bike-stage { height: clamp(148px, 19.5vh, 186px) !important; }',
      'html body.has-compact-mode.has-ps-deck #honda-ps-deck {',
      '  padding: 8px 10px max(16px, env(safe-area-inset-bottom, 14px)) !important;',
      '}',
      'html body.has-compact-mode.has-ps-deck .psd-slide-ctrl { gap: 8px !important; padding: 6px 8px 4px !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-sliders { gap: 8px !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-sbox { padding: 9px 12px !important; }',

      /* Spacious Kalkulator Summary Card (fills dead space cleanly with full details + Ketik DP) */
      '#hmlCalcSummary {',
      '  display: none; order: 2; margin: 0 12px 6px; padding: 14px 14px 12px;',
      '  border-radius: 20px;',
      '  background: linear-gradient(155deg, #16181E 0%, #0E0F12 100%);',
      '  color: #FFFFFF;',
      '  box-shadow: 0 10px 26px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.10);',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;',
      '}',
      'html body.has-compact-mode #hmlCalcSummary { display: block; }',
      '.hcs-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }',
      '.hcs-motor { font-size: 13px; font-weight: 800; color: rgba(255,255,255,0.92); letter-spacing: -0.015em; }',
      '.hcs-tenor-pill {',
      '  flex: 0 0 auto; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 800;',
      '  background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); color: #FFFFFF;',
      '}',
      '.hcs-hero { display: flex; align-items: baseline; gap: 6px; margin-bottom: 2px; }',
      '.hcs-cicil { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; color: #FFFFFF; line-height: 1.1; }',
      '.hcs-per { font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.58); }',
      '.hcs-daily { font-size: 10.5px; font-weight: 600; color: rgba(255,255,255,0.68); margin-bottom: 10px; }',
      '.hcs-grid {',
      '  display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;',
      '  padding: 10px 0; border-top: 1px solid rgba(255,255,255,0.10); border-bottom: 1px solid rgba(255,255,255,0.10);',
      '}',
      '.hcs-cell-lbl { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: rgba(255,255,255,0.48); margin-bottom: 3px; }',
      '.hcs-cell-val { font-size: 12px; font-weight: 800; color: #FFFFFF; line-height: 1.15; }',
      '.hcs-cell-sub { font-size: 9.5px; font-weight: 600; color: rgba(255,255,255,0.52); margin-top: 1px; }',
      '.hcs-dp-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; }',
      '.hcs-dp-input {',
      '  flex: 1 1 auto; min-width: 0; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14);',
      '  background: rgba(255,255,255,0.08); color: #FFFFFF; padding: 0 11px;',
      '  font-size: 12px; font-weight: 700; outline: none;',
      '}',
      '.hcs-dp-input::placeholder { color: rgba(255,255,255,0.42); font-weight: 500; }',
      '.hcs-dp-apply {',
      '  flex: 0 0 auto; height: 34px; padding: 0 14px; border-radius: 10px; border: 0; cursor: pointer;',
      '  background: linear-gradient(145deg, #62162A 0%, #440E1D 100%); color: #FFFFFF;',
      '  font-size: 11.5px; font-weight: 800; letter-spacing: 0.01em;',
      '}',
      '.hcs-dp-apply:active { transform: scale(0.96); }'
    ].join('\n');

    var style = document.createElement('style');
    style.id = 'honda-mode-launcher-css';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ---- Live Sync for Kalkulator Ringkas Summary Card ---- */
  function syncCalcSummary() {
    var box = document.getElementById('hmlCalcSummary');
    if (!box) return;
    var motorName = ((document.getElementById('motorName') || {}).textContent || '—').trim();
    var resValRaw = ((document.getElementById('resultValue') || {}).textContent || '—').replace('/bln', '').trim();
    var dpValRaw = ((document.getElementById('dpValue') || {}).textContent || '—').trim();
    var tenorRaw = ((document.getElementById('resultTenor') || {}).textContent || '—').trim();

    var rcText = ((document.getElementById('resultCard') || {}).textContent || '');
    var otrMatch = rcText.match(/OTR[\s\S]{0,18}?(Rp\s*[\d.,]+)/i);
    var otrRaw = otrMatch ? otrMatch[1].trim() : '—';

    var cicilNum = parseRupiahDigits(resValRaw);
    var dpNum = parseRupiahDigits(dpValRaw);
    var otrNum = parseRupiahDigits(otrRaw);
    var tenorNum = parseInt(tenorRaw.replace(/[^\d]/g, ''), 10) || 0;

    var elMotor = document.getElementById('hcsMotor');
    var elTenor = document.getElementById('hcsTenor');
    var elCicil = document.getElementById('hcsCicil');
    var elDaily = document.getElementById('hcsDaily');
    var elOtr = document.getElementById('hcsOtr');
    var elDp = document.getElementById('hcsDp');
    var elDpPct = document.getElementById('hcsDpPct');
    var elTotal = document.getElementById('hcsTotal');

    if (elMotor) elMotor.textContent = motorName;
    if (elTenor) elTenor.textContent = tenorNum ? (tenorNum + ' bln') : tenorRaw;
    if (elCicil) elCicil.textContent = cicilNum ? formatRp(cicilNum) : resValRaw;
    if (elDaily) elDaily.textContent = cicilNum ? ('Setara ' + formatRp(Math.round(cicilNum / 30)) + ' / hari') : '—';
    if (elOtr) elOtr.textContent = otrNum ? formatRp(otrNum) : otrRaw;
    if (elDp) elDp.textContent = dpNum ? formatRp(dpNum) : dpValRaw;
    if (elDpPct) elDpPct.textContent = (otrNum > 0 && dpNum > 0) ? (Math.round((dpNum / otrNum) * 100) + '% dari OTR') : '';
    if (elTotal) elTotal.textContent = (cicilNum > 0 && tenorNum > 0) ? formatRp(dpNum + (cicilNum * tenorNum)) : '—';
  }

  function applyTypedDp() {
    var inp = document.getElementById('hcsDpInput');
    if (!inp) return;
    var target = parseUserDpInput(inp.value);
    if (!target) return;
    var slider = document.getElementById('dpSlider');
    var dpLbl = document.getElementById('dpValue');
    if (!slider || !dpLbl) return;

    var min = parseInt(slider.min, 10) || 0;
    var max = parseInt(slider.max, 10) || 0;
    var bestIdx = parseInt(slider.value, 10) || min;
    var bestDiff = Infinity;

    for (var i = min; i <= max; i++) {
      slider.value = String(i);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      var cur = parseRupiahDigits(dpLbl.textContent);
      var diff = Math.abs(cur - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
      if (diff === 0) break;
    }

    slider.value = String(bestIdx);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    inp.blur();
    inp.value = '';
    syncCalcSummary();
  }

  function buildCalcSummary() {
    if (document.getElementById('hmlCalcSummary')) return;
    var stack = document.querySelector('.main .stack');
    if (!stack) return;
    var box = document.createElement('div');
    box.id = 'hmlCalcSummary';
    box.innerHTML = [
      '<div class="hcs-top">',
      '  <span class="hcs-motor" id="hcsMotor">—</span>',
      '  <span class="hcs-tenor-pill" id="hcsTenor">—</span>',
      '</div>',
      '<div class="hcs-hero">',
      '  <span class="hcs-cicil" id="hcsCicil">—</span>',
      '  <span class="hcs-per">/ bulan</span>',
      '</div>',
      '<div class="hcs-daily" id="hcsDaily">—</div>',
      '<div class="hcs-grid">',
      '  <div><div class="hcs-cell-lbl">Cash OTR</div><div class="hcs-cell-val" id="hcsOtr">—</div></div>',
      '  <div><div class="hcs-cell-lbl">DP Sistem</div><div class="hcs-cell-val" id="hcsDp">—</div><div class="hcs-cell-sub" id="hcsDpPct"></div></div>',
      '  <div><div class="hcs-cell-lbl">Total Bayar</div><div class="hcs-cell-val" id="hcsTotal">—</div><div class="hcs-cell-sub">DP + angsuran</div></div>',
      '</div>',
      '<div class="hcs-dp-row">',
      '  <input type="text" inputmode="numeric" class="hcs-dp-input" id="hcsDpInput" placeholder="Ketik DP (mis. 3jt / 3.500.000)">',
      '  <button type="button" class="hcs-dp-apply" id="hcsDpApply">Set DP</button>',
      '</div>'
    ].join('');

    var rc = document.getElementById('resultCard');
    if (rc && rc.parentNode === stack) {
      stack.insertBefore(box, rc.nextSibling);
    } else {
      stack.appendChild(box);
    }

    document.getElementById('hcsDpApply').addEventListener('click', applyTypedDp);
    document.getElementById('hcsDpInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyTypedDp(); }
    });

    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(syncCalcSummary);
      if (rc) obs.observe(rc, { childList: true, subtree: true, characterData: true });
      var mn = document.getElementById('motorName');
      if (mn) obs.observe(mn, { childList: true, subtree: true, characterData: true });
    }
    syncCalcSummary();
  }

  /* ---- Camera & Mic Logic ---- */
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
    camEnabled = false;
    applyCamVisualVars();
  }

  function populateMediaDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices()
      .then(function (list) {
        var arr = list || [];
        camDevices = arr.filter(function (d) { return d.kind === 'videoinput'; });
        micDevices = arr.filter(function (d) { return d.kind === 'audioinput'; });

        var selCam = document.getElementById('hlcDeviceSelect');
        if (selCam) {
          var ch = '<option value="">Otomatis (' + (camCfg.facingMode === 'environment' ? 'Belakang' : 'Depan') + ')</option>';
          camDevices.forEach(function (d, idx) {
            var lbl = d.label && d.label.trim() ? d.label.trim() : ('Kamera #' + (idx + 1));
            var sel = (camCfg.deviceId && camCfg.deviceId === d.deviceId) ? ' selected' : '';
            ch += '<option value="' + d.deviceId.replace(/"/g, '&quot;') + '"' + sel + '>' + lbl.replace(/</g, '&lt;') + '</option>';
          });
          selCam.innerHTML = ch;
        }

        var selMic = document.getElementById('hlcMicSelect');
        if (selMic) {
          var mh = '<option value="">Otomatis (Default HP)</option>';
          micDevices.forEach(function (d, idx) {
            var lbl = d.label && d.label.trim() ? d.label.trim() : ('Mic #' + (idx + 1));
            var sel = (camCfg.micId && camCfg.micId === d.deviceId) ? ' selected' : '';
            mh += '<option value="' + d.deviceId.replace(/"/g, '&quot;') + '"' + sel + '>' + lbl.replace(/</g, '&lt;') + '</option>';
          });
          selMic.innerHTML = mh;
        }
      })
      .catch(function () {});
  }

  function getQualityConstraint() {
    if (camCfg.quality === '480p') return { width: { ideal: 854 }, height: { ideal: 480 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } };
    if (camCfg.quality === '720p') return { width: { ideal: 1280 }, height: { ideal: 720 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } };
    if (camCfg.quality === '1080p') return { width: { ideal: 1920 }, height: { ideal: 1080 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } };
    return { aspectRatio: { ideal: 16 / 9 } };
  }

  function startCamera() {
    var sub = document.getElementById('hlcOffSub');
    var vid = document.getElementById('hondaLiveCamVideo');
    if (!vid) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (sub) sub.textContent = 'Browser ini tidak mendukung akses kamera.';
      return;
    }
    stopCamera();
    camEnabled = true;
    applyCamVisualVars();

    var q = getQualityConstraint();
    var videoConstraint = camCfg.deviceId
      ? Object.assign({ deviceId: { exact: camCfg.deviceId } }, q)
      : Object.assign({ facingMode: { ideal: camCfg.facingMode } }, q);

    navigator.mediaDevices.getUserMedia({ video: videoConstraint, audio: false })
      .then(function (stream) {
        if (currentMode !== 'live_cam' || !camEnabled) {
          stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          return;
        }
        camStream = stream;
        vid.srcObject = stream;
        var p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
        detectSensorCaps(stream);
        applyCamVisualVars();
        populateMediaDevices();
      })
      .catch(function () {
        if (camCfg.deviceId) {
          camCfg.deviceId = '';
          saveCamCfg();
          var fbConstraint = Object.assign({ facingMode: { ideal: camCfg.facingMode } }, q);
          navigator.mediaDevices.getUserMedia({ video: fbConstraint, audio: false })
            .then(function (stream) {
              if (currentMode !== 'live_cam' || !camEnabled) {
                stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
                return;
              }
              camStream = stream;
              vid.srcObject = stream;
              var p = vid.play();
              if (p && typeof p.catch === 'function') p.catch(function () {});
              applyCamVisualVars();
              populateMediaDevices();
            })
            .catch(function () {
              camEnabled = false;
              if (sub) sub.textContent = 'Izin kamera belum aktif. Cek izin browser lalu coba lagi.';
              applyCamVisualVars();
            });
          return;
        }
        camEnabled = false;
        if (sub) sub.textContent = 'Izin kamera belum aktif. Cek izin browser lalu coba lagi.';
        applyCamVisualVars();
      });
  }

  function openCamSheet() {
    populateMediaDevices();
    var sh = document.getElementById('hlcSheet');
    if (sh) sh.classList.add('is-open');
  }

  function closeCamSheet() {
    var sh = document.getElementById('hlcSheet');
    if (sh) sh.classList.remove('is-open');
  }

  function forceControlSlide() {
    try {
      var deck = document.getElementById('honda-ps-deck');
      if (deck) deck.classList.remove('is-inbox-page');
      var trk = document.getElementById('psdSlidesTrack');
      if (trk) trk.style.transform = 'translate3d(0,0,0)';
    } catch (e) {}
  }

  function applyMode(mode, opts) {
    if (mode !== 'live' && mode !== 'live_cam' && mode !== 'compact') mode = 'live';
    var prev = currentMode;
    currentMode = mode;
    try { localStorage.setItem(STORAGE_MODE, mode); } catch (e) {}

    var body = document.body;
    body.classList.toggle('has-live-cam', mode === 'live_cam');
    body.classList.toggle('has-compact-mode', mode === 'compact');

    stopCamera();
    closeCamSheet();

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
      forceControlSlide();
      setTimeout(syncCalcSummary, 120);
    } else if (prev === 'compact' && mode !== 'compact' && savedAfkEnabled !== null) {
      try {
        if (window.HondaAfkMode && typeof window.HondaAfkMode.setEnabled === 'function') {
          window.HondaAfkMode.setEnabled(savedAfkEnabled);
        }
      } catch (e) {}
      savedAfkEnabled = null;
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

    applyCamVisualVars();

    if (opts && opts.keepLauncherOpen) openLauncher();
    else closeLauncher();
  }

  function openLauncher() {
    closeCamSheet();
    stopCamera();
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

  function buildCameraUI() {
    if (!document.getElementById('hlcTopBar')) {
      var bar = document.createElement('div');
      bar.id = 'hlcTopBar';
      bar.innerHTML = [
        '<button type="button" class="hlc-bar-btn" id="hlcHomeBtn"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg><span>Mode</span></button>',
        '<div class="hlc-bar-right">',
        '  <button type="button" class="hlc-bar-btn" id="hlcToggleCamBtn"><span class="hlc-bar-dot"></span><span id="hlcToggleCamTxt">Kamera</span></button>',
        '  <button type="button" class="hlc-bar-btn hlc-bar-icon" id="hlcOpenSetBtn" aria-label="Pengaturan Kamera"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button>',
        '</div>'
      ].join('');
      document.body.appendChild(bar);
      document.getElementById('hlcHomeBtn').addEventListener('click', openLauncher);
      document.getElementById('hlcToggleCamBtn').addEventListener('click', function () {
        if (camEnabled) stopCamera();
        else startCamera();
      });
      document.getElementById('hlcOpenSetBtn').addEventListener('click', function () {
        var sh = document.getElementById('hlcSheet');
        if (sh && sh.classList.contains('is-open')) closeCamSheet();
        else openCamSheet();
      });
    }

    if (!document.getElementById('hondaLiveCamBand')) {
      var band = document.createElement('div');
      band.id = 'hondaLiveCamBand';
      band.className = 'is-cam-off';
      band.innerHTML = [
        '<video id="hondaLiveCamVideo" autoplay playsinline muted></video>',
        '<div class="hlc-fade"></div>',
        '<div class="hlc-badge"><span class="hlc-dot"></span><span>LIVE · CIBIRU</span></div>',
        '<div class="hlc-off-panel">',
        '  <div class="hlc-off-title">Kamera Mati</div>',
        '  <div class="hlc-off-sub" id="hlcOffSub">Pilih kamera, kualitas &amp; posisi lewat tombol ⚙ di kanan atas.</div>',
        '  <button type="button" class="hlc-start-btn" id="hlcStartBtn">Nyalakan Kamera</button>',
        '</div>'
      ].join('');
      document.body.insertBefore(band, document.body.firstChild);
      document.getElementById('hlcStartBtn').addEventListener('click', startCamera);
    }

    if (!document.getElementById('hlcSheet')) {
      var sh = document.createElement('div');
      sh.id = 'hlcSheet';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-label', 'Pengaturan Kamera');
      sh.innerHTML = [
        '<div class="hlc-sh-head">',
        '  <div class="hlc-sh-title">Pengaturan Kamera</div>',
        '  <button type="button" class="hlc-sh-close" id="hlcSheetClose" aria-label="Tutup">×</button>',
        '</div>',
        '<div class="hlc-sh-group">',
        '  <div class="hlc-sh-lbl"><span>Sumber Kamera</span><span>HP / Webcam USB / Virtual</span></div>',
        '  <div class="hlc-sh-row">',
        '    <select id="hlcDeviceSelect" class="hlc-sh-select"><option value="">Otomatis (Depan)</option></select>',
        '    <button type="button" class="hlc-sh-btn" id="hlcRefreshDevBtn">Scan</button>',
        '  </div>',
        '  <div class="hlc-sh-row" style="margin-top:7px;">',
        '    <button type="button" class="hlc-sh-btn" id="hlcFaceFront" style="flex:1;">Kamera Depan</button>',
        '    <button type="button" class="hlc-sh-btn" id="hlcFaceBack" style="flex:1;">Kamera Belakang</button>',
        '  </div>',
        '</div>',
        '<div class="hlc-sh-group">',
        '  <div class="hlc-sh-lbl"><span>Kualitas Video</span><span>Resolusi live</span></div>',
        '  <select id="hlcQualitySelect" class="hlc-sh-select" style="width:100%;">',
        '    <option value="auto">Otomatis (Sesuai HP)</option>',
        '    <option value="480p">480p · Hemat Daya &amp; Panas</option>',
        '    <option value="720p">720p HD · Seimbang (Disarankan)</option>',
        '    <option value="1080p">1080p Full HD · Paling Tajam</option>',
        '  </select>',
        '</div>',
        '<div class="hlc-sh-group">',
        '  <div class="hlc-sh-lbl"><span>Cerah &amp; Tajam (Tone)</span><span id="hlcBeautyVal">0%</span></div>',
        '  <input type="range" class="hlc-sh-range" id="hlcBeautyRange" min="0" max="100" step="5" value="0">',
        '</div>',
        '<div class="hlc-sh-group">',
        '  <div class="hlc-sh-lbl"><span>Ketinggian / Posisi Vertikal</span><span id="hlcPosYVal">42%</span></div>',
        '  <input type="range" class="hlc-sh-range" id="hlcPosYRange" min="0" max="100" step="1" value="42">',
        '</div>',
        '<div class="hlc-sh-group">',
        '  <div class="hlc-sh-lbl"><span>Lensa / Ultrawide Sensor</span><span id="hlcZoomVal">100%</span></div>',
        '  <div class="hlc-sh-row" style="margin-bottom:6px;gap:6px;">',
        '    <button type="button" class="hlc-sh-btn hlc-lens-btn" data-z="0.6" style="flex:1;">0.6× Ultra</button>',
        '    <button type="button" class="hlc-sh-btn hlc-lens-btn" data-z="1.0" style="flex:1;">1× Normal</button>',
        '    <button type="button" class="hlc-sh-btn hlc-lens-btn" data-z="1.5" style="flex:1;">1.5×</button>',
        '  </div>',
        '  <input type="range" class="hlc-sh-range" id="hlcZoomRange" min="100" max="220" step="5" value="100">',
        '  <div class="hlc-sh-hint" id="hlcSensorInfo" style="margin-top:4px;">Nyalakan kamera untuk cek sensor lensa ultrawide HP.</div>',
        '</div>',
        '<div class="hlc-sh-row" style="justify-content:space-between;margin-top:6px;flex-wrap:wrap;gap:6px;">',
        '  <button type="button" class="hlc-sh-btn" id="hlcStabSw">Stabilisasi</button>',
        '  <button type="button" class="hlc-sh-btn" id="hlcMirrorSw">Mirror</button>',
        '  <button type="button" class="hlc-sh-btn" id="hlcResetCamBtn">Reset</button>',
        '</div>',
        '<div class="hlc-sh-hint">Tip: untuk webcam eksternal/HP lain, sambungkan via USB/UVC, DroidCam, Iriun, atau OBS Virtual Camera lalu ketuk <b>Scan</b>. Tutup panel ini (<b>×</b>) untuk memakai tab <b>Kontrol &amp; Komen</b> seperti biasa.</div>'
      ].join('');
      document.body.appendChild(sh);

      document.getElementById('hlcSheetClose').addEventListener('click', closeCamSheet);
      document.getElementById('hlcRefreshDevBtn').addEventListener('click', populateMediaDevices);

      document.getElementById('hlcDeviceSelect').addEventListener('change', function (e) {
        camCfg.deviceId = e.target.value || '';
        saveCamCfg();
        applyCamVisualVars();
        if (camEnabled) startCamera();
      });
      var _micSel = document.getElementById('hlcMicSelect'); if (_micSel) _micSel.addEventListener('change', function (e) {
        camCfg.micId = e.target.value || '';
        saveCamCfg();
      });
      document.getElementById('hlcQualitySelect').addEventListener('change', function (e) {
        camCfg.quality = e.target.value || '720p';
        saveCamCfg();
        if (camEnabled) startCamera();
      });
      document.getElementById('hlcFaceFront').addEventListener('click', function () {
        camCfg.deviceId = '';
        camCfg.facingMode = 'user';
        camCfg.mirror = true;
        saveCamCfg();
        applyCamVisualVars();
        if (camEnabled) startCamera();
      });
      document.getElementById('hlcFaceBack').addEventListener('click', function () {
        camCfg.deviceId = '';
        camCfg.facingMode = 'environment';
        camCfg.mirror = false;
        saveCamCfg();
        applyCamVisualVars();
        if (camEnabled) startCamera();
      });
      document.getElementById('hlcBeautyRange').addEventListener('input', function (e) {
        camCfg.beauty = Number(e.target.value) || 0;
        saveCamCfg();
        applyCamVisualVars();
      });
      document.getElementById('hlcPosYRange').addEventListener('input', function (e) {
        camCfg.posY = Number(e.target.value) || 0;
        saveCamCfg();
        applyCamVisualVars();
      });
      document.getElementById('hlcZoomRange').addEventListener('input', function (e) {
        camCfg.zoom = (Number(e.target.value) || 100) / 100;
        saveCamCfg();
        applyCamVisualVars();
      });
      document.getElementById('hlcStabSw').addEventListener('click', function () {
        camCfg.stabilize = !camCfg.stabilize;
        saveCamCfg();
        applyCamVisualVars();
      });
      document.getElementById('hlcMirrorSw').addEventListener('click', function () {
        camCfg.mirror = !camCfg.mirror;
        saveCamCfg();
        applyCamVisualVars();
      });
      document.querySelectorAll('.hlc-lens-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var z = parseFloat(btn.getAttribute('data-z')) || 1.0;
          if (z < 1.0) {
            camCfg.zoom = 1.0;
            applyHardwareZoom(hwZoomCaps ? hwZoomCaps.min : z);
          } else {
            camCfg.zoom = 1.0;
            applyHardwareZoom(z);
          }
          saveCamCfg();
          applyCamVisualVars();
        });
      });
      document.getElementById('hlcResetCamBtn').addEventListener('click', function () {
        camCfg.posY = 42;
        camCfg.zoom = 1.0;
        camCfg.beauty = 0;
        camCfg.stabilize = false;
        applyHardwareZoom(1.0);
        saveCamCfg();
        applyCamVisualVars();
      });
    }
  }

  function buildLauncher() {
    if (document.getElementById('hondaModeLauncher')) return;
    var wrap = document.createElement('div');
    wrap.id = 'hondaModeLauncher';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'Pilih Mode Aplikasi');
    wrap.innerHTML = [
      '<div class="hml-top">',
      '  <img class="hml-wing" src="logo-honda-wing.png?v=275" alt="Honda">',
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
      '        <span class="hml-desc">Sumber Kamera · HD · Cahaya · Stabilisasi</span>',
      '      </span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '    <button type="button" class="hml-card" data-mode="compact">',
      '      <span class="hml-ico is-cmp"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="10" y2="10"/><line x1="12" x2="12" y1="10" y2="10"/><line x1="16" x2="16" y1="10" y2="10"/><line x1="8" x2="8" y1="14" y2="14"/><line x1="12" x2="12" y1="14" y2="14"/><line x1="16" x2="16" y1="14" y2="14"/><line x1="8" x2="16" y1="18" y2="18"/></svg></span>',
      '      <span class="hml-meta">',
      '        <span class="hml-name-row"><span class="hml-name">Kalkulator Ringkas</span></span>',
      '        <span class="hml-desc">Rincian OTR, DP, Total &amp; Input Ketik DP</span>',
      '      </span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '  </div>',
      '  <div class="hml-footer">',
      '    <button type="button" class="hml-rem-pill' + (rememberLast ? ' is-on' : '') + '" id="hmlRememberBtn">',
      '      <span>Ingat pilihan terakhir</span>',
      '      <span class="hml-sw" aria-hidden="true"></span>',
      '    </button>',
      '    <div class="hml-credit">Dion Prayoga · 0851-5507-0692 · v275</div>',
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
      '<button type="button" class="ios-sw' + (camCfg.mirror ? ' is-on' : '') + '" id="swHmlMirror" aria-label="Toggle Mirror Kamera"></button>'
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
        camCfg.mirror = !camCfg.mirror;
        saveCamCfg();
        applyCamVisualVars();
      });
    }
  }

  function boot() {
    injectStyles();
    buildCameraUI();
    buildCalcSummary();
    buildLauncher();
    applyMode(currentMode, { keepLauncherOpen: !rememberLast });
    updateStatusPill();

    injectSettingsRows();
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      injectSettingsRows();
      syncCalcSummary();
      if (document.getElementById('hmlSettingsRow') && tries > 4) clearInterval(iv);
      if (tries > 20) clearInterval(iv);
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
    getMode: function () { return currentMode; },
    startCamera: startCamera,
    stopCamera: stopCamera,
    openCameraSettings: openCamSheet,
    getSelectedMicId: function () { return camCfg.micId || ''; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
