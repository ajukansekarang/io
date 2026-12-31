/* =========================================================
   mode-launcher.js (v293) — Menu Utama (Launcher) & 3 Mode Presisi
   1. 'live'     : Mode Live (2-HP Operator · Mic | AFK | Atur · Zero blur)
   2. 'live_cam' : Live + Kamera (1-HP Live · Kamera default OFF · 2-Tab Studio Control:
                   Camera Control + Video Proc Amp · Zero blur iOS · Popup anti-tabrakan)
   3. 'compact'  : Kalkulator Ringkas (Rincian OTR, DP+%, Cicilan, Total, Ketik DP)
   Pure Matte Sculpted Emboss Dual-Tone · 120fps Pure GPU (0 transition:all)
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_MODE = 'honda_app_mode_v265';
  var STORAGE_REMEMBER = 'honda_app_mode_remember_v265';
  var STORAGE_CAM_CFG = 'honda_cam_cfg_v286';

  var currentMode = 'live';
  var rememberLast = false;
  var wsLiveOk = false;
  var ttsEngineTxt = 'TTS';
  var savedAfkEnabled = null;

  var camEnabled = false;
  var camStream = null;
  var camDevices = [];
  var hwZoomCaps = null;
  var hwCaps = {};
  var activeSheetTab = 'cam'; // 'cam' | 'proc'

  var DEFAULT_CAM_CFG = {
    deviceId: '',
    facingMode: 'user',
    quality: '720p',
    // Camera Control
    panX: 50,          // 0..100 (%)
    posY: 42,          // Tilt Y 0..100 (%)
    roll: 0,           // -15..+15 (deg)
    zoom: 1.0,         // 1.0..2.2
    stabilize: false,
    mirror: true,
    // Video Proc Amp
    brightness: 100,   // 50..150 (%)
    contrast: 100,     // 50..150 (%)
    saturation: 100,   // 0..200 (%)
    hue: 0,            // -30..+30 (deg)
    whiteBalance: 0,   // -20 (cool) .. +20 (warm)
    backlight: 0,      // 0..100 (%)
    hdr: 50,           // 0..100 (non-linear highlight roll-off + shadow lift)
    smooth: 0,         // 0..100 (ultra-light optional skin softness, 0 = sharp)
    faceLift: 20,      // 0..100 (lift bayangan wajah biar ga hitam)
    flicker: '50'      // 'auto' | '50' | '60'
  };
  var STORAGE_PRESETS = 'honda_cam_presets_v286';
  var activePreset = 0;
  var DEFAULT_PRESETS = [
    { name: 'P1 · Bright', cfg: { brightness: 107, contrast: 101, saturation: 104, hue: -1, whiteBalance: -1, backlight: 16, hdr: 50, smooth: 0, faceLift: 38 } },
    { name: 'P2 · Malam', cfg: { brightness: 114, contrast: 101, saturation: 103, hue: -1, whiteBalance: -2, backlight: 30, hdr: 40, smooth: 0, faceLift: 46 } },
    { name: 'P3 · Studio', cfg: { brightness: 105, contrast: 104, saturation: 108, hue: 0, whiteBalance: 1, backlight: 14, hdr: 60, smooth: 0, faceLift: 22 } },
    { name: 'P4 · Asli', cfg: { brightness: 100, contrast: 100, saturation: 100, hue: 0, whiteBalance: 0, backlight: 0, hdr: 0, smooth: 0, faceLift: 0 } }
  ];
  var camPresets = DEFAULT_PRESETS.map(function (p) { return { name: p.name, cfg: Object.assign({}, DEFAULT_CAM_CFG, p.cfg) }; });
  try {
    var rp = localStorage.getItem(STORAGE_PRESETS);
    if (rp) {
      var parsedP = JSON.parse(rp);
      if (Array.isArray(parsedP) && parsedP.length === 4) camPresets = parsedP;
    }
  } catch (e) {}
  function savePresets() { try { localStorage.setItem(STORAGE_PRESETS, JSON.stringify(camPresets)); } catch (e) {} }

  var camCfg = Object.assign({}, DEFAULT_CAM_CFG);

  try {
    if (localStorage.getItem(STORAGE_REMEMBER) === '1') rememberLast = true;
    var sm = localStorage.getItem(STORAGE_MODE);
    if (sm === 'live' || sm === 'live_cam' || sm === 'compact') currentMode = sm;
    var rawCfg = localStorage.getItem(STORAGE_CAM_CFG) || localStorage.getItem('honda_cam_cfg_v268');
    if (rawCfg) {
      var parsed = JSON.parse(rawCfg);
      if (parsed && typeof parsed === 'object') {
        Object.keys(DEFAULT_CAM_CFG).forEach(function (k) {
          if (typeof parsed[k] === typeof DEFAULT_CAM_CFG[k]) {
            if (typeof parsed[k] === 'number' && !isFinite(parsed[k])) return;
            camCfg[k] = parsed[k];
          }
        });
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

  function updateHdrCurve(strengthPct) {
    var s = Math.max(0, Math.min(100, Number(strengthPct) || 0)) / 100;
    var vals = [];
    for (var k = 0; k <= 16; k++) {
      var x = k / 16;
      // Lift shadows softly (anti-hitam), compress harsh highlights above 0.58 (anti-silau)
      var lift = s * 0.14 * Math.sin(x * Math.PI) * (1 - x * 0.65);
      var roll = s * 0.24 * Math.pow(Math.max(0, (x - 0.55) / 0.45), 1.6);
      var y = Math.max(0, Math.min(1, x + lift - roll));
      vals.push(y.toFixed(3));
    }
    var tv = vals.join(' ');
    ['hlcHdrR', 'hlcHdrG', 'hlcHdrB'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.setAttribute('tableValues', tv);
    });
    return s;
  }

  function buildProcAmpFilter() {
    var hdrS = updateHdrCurve(camCfg.hdr);
    var blBoost = (camCfg.backlight || 0) * 0.22 + (camCfg.faceLift || 0) * 0.15;
    var br = Math.max(0.5, Math.min(1.8, (camCfg.brightness + blBoost) / 100));
    var co = Math.max(0.5, Math.min(1.6, camCfg.contrast / 100));
    var sa = Math.max(0, Math.min(2.2, camCfg.saturation / 100));
    var wb = Math.max(-20, Math.min(20, camCfg.whiteBalance || 0));
    var hue = (camCfg.hue || 0) + (wb < 0 ? wb * 0.8 : 0); // cool shift
    var sepia = wb > 0 ? Math.min(0.28, (wb / 20) * 0.22) : 0; // warm shift
    var parts = [];
    if (hdrS > 0.02) parts.push('url(#hlcHdrFilter)');
    parts.push('brightness(' + br.toFixed(3) + ')');
    parts.push('contrast(' + co.toFixed(3) + ')');
    parts.push('saturate(' + sa.toFixed(3) + ')');
    if (Math.abs(hue) >= 0.5) parts.push('hue-rotate(' + hue.toFixed(1) + 'deg)');
    if (sepia > 0.005) parts.push('sepia(' + sepia.toFixed(3) + ')');
    return parts.join(' ');
  }

  function applyCamVisualVars() {
    var band = document.getElementById('hondaLiveCamBand');
    var vid = document.getElementById('hondaLiveCamVideo');
    if (!band) return;
    var effZoom = camCfg.zoom * (camCfg.stabilize ? 1.08 : 1.0);
    band.style.setProperty('--hml-cam-x', camCfg.panX + '%');
    band.style.setProperty('--hml-cam-y', camCfg.posY + '%');
    band.style.setProperty('--hml-cam-zoom', effZoom.toFixed(3));
    band.style.setProperty('--hml-cam-roll', (camCfg.roll || 0) + 'deg');
    band.style.setProperty('--hml-cam-flip', camCfg.mirror ? '-1' : '1');
    band.classList.toggle('is-cam-on', camEnabled && !!camStream);
    band.classList.toggle('is-cam-off', !camEnabled);
    var filt = buildProcAmpFilter();
    var trf = 'scaleX(' + (camCfg.mirror ? -1 : 1) + ') scale(' + effZoom.toFixed(3) + ') rotate(' + (camCfg.roll || 0) + 'deg)';
    var objPos = camCfg.panX + '% ' + camCfg.posY + '%';
    if (vid) vid.style.filter = filt;
    var pBox = document.getElementById('hlcPreviewBox');
    var pVid = document.getElementById('hlcPreviewVideo');
    if (pBox) pBox.classList.toggle('is-on', camEnabled && !!camStream);
    if (pVid) {
      pVid.style.filter = filt;
      pVid.style.transform = trf;
      pVid.style.objectPosition = objPos;
      if (camEnabled && camStream && pVid.srcObject !== camStream) {
        pVid.srcObject = camStream;
        var pp = pVid.play(); if (pp && typeof pp.catch === 'function') pp.catch(function () {});
      } else if ((!camEnabled || !camStream) && pVid.srcObject) {
        try { pVid.srcObject = null; } catch (e) {}
      }
    }

    function sync(id, val, txt) {
      var el = document.getElementById(id);
      if (el && document.activeElement !== el) el.value = String(val);
      if (txt) {
        var lbl = document.getElementById(txt[0]);
        if (lbl) lbl.textContent = txt[1];
      }
    }
    sync('hlcPanXRange', Math.round(camCfg.panX), ['hlcPanXVal', Math.round(camCfg.panX) + '%']);
    sync('hlcPosYRange', Math.round(camCfg.posY), ['hlcPosYVal', Math.round(camCfg.posY) + '%']);
    sync('hlcRollRange', Math.round(camCfg.roll), ['hlcRollVal', Math.round(camCfg.roll) + '°']);
    sync('hlcZoomRange', Math.round(camCfg.zoom * 100), ['hlcZoomVal', Math.round(camCfg.zoom * 100) + '%']);
    sync('hlcBrightRange', Math.round(camCfg.brightness), ['hlcBrightVal', Math.round(camCfg.brightness) + '%']);
    sync('hlcContrastRange', Math.round(camCfg.contrast), ['hlcContrastVal', Math.round(camCfg.contrast) + '%']);
    sync('hlcSatRange', Math.round(camCfg.saturation), ['hlcSatVal', Math.round(camCfg.saturation) + '%']);
    sync('hlcHueRange', Math.round(camCfg.hue), ['hlcHueVal', Math.round(camCfg.hue) + '°']);
    sync('hlcWbRange', Math.round(camCfg.whiteBalance), ['hlcWbVal', camCfg.whiteBalance === 0 ? 'Netral' : (camCfg.whiteBalance > 0 ? 'Hangat +' + camCfg.whiteBalance : 'Dingin ' + camCfg.whiteBalance)]);
    sync('hlcBacklightRange', Math.round(camCfg.backlight), ['hlcBacklightVal', Math.round(camCfg.backlight) + '%']);
    sync('hlcHdrRange', Math.round(camCfg.hdr), ['hlcHdrVal', Math.round(camCfg.hdr) + '%']);
    sync('hlcSmoothRange', Math.round(camCfg.smooth), ['hlcSmoothVal', Math.round(camCfg.smooth) + '%']);
    sync('hlcFaceLiftRange', Math.round(camCfg.faceLift), ['hlcFaceLiftVal', Math.round(camCfg.faceLift) + '%']);
    var flkSel = document.getElementById('hlcFlickerSelect');
    if (flkSel && flkSel.value !== camCfg.flicker) flkSel.value = camCfg.flicker;
    ['hlcBeautyMask', 'hlcPreviewGlow'].forEach(function (maskId) {
      var mEl = document.getElementById(maskId);
      if (!mEl) return;
      var sm = Math.max(0, Math.min(100, Number(camCfg.smooth) || 0)) / 100;
      var fl = Math.max(0, Math.min(100, Number(camCfg.faceLift) || 0)) / 100;
      if (camEnabled && (fl > 0 || sm > 0)) {
        // Cool-porcelain brightening glow (makes face visibly fairer & brighter without blurring eyes/hair)
        mEl.style.opacity = Math.min(0.82, fl * 0.72 + sm * 0.14).toFixed(3);
        mEl.style.background = 'radial-gradient(ellipse 58% 68% at 50% 42%, rgba(252,250,255,0.78) 0%, rgba(246,244,252,0.42) 48%, rgba(255,255,255,0) 82%)';
        mEl.style.mixBlendMode = 'screen';
        var bVal = 'brightness(' + (1.02 + fl * 0.09).toFixed(3) + ')';
        if (sm > 0.08) bVal = 'blur(' + (sm * 0.65).toFixed(2) + 'px) ' + bVal;
        mEl.style.backdropFilter = bVal;
        mEl.style.webkitBackdropFilter = bVal;
      } else {
        mEl.style.opacity = '0';
        mEl.style.backdropFilter = 'none';
        mEl.style.webkitBackdropFilter = 'none';
      }
    });
    document.querySelectorAll('#hlcSheet .hlc-preset-btn').forEach(function (b, idx) {
      b.classList.toggle('is-on', idx === activePreset);
    });

    var qSel = document.getElementById('hlcQualitySelect');
    if (qSel && qSel.value !== camCfg.quality) qSel.value = camCfg.quality;
    var swMir = document.getElementById('hlcMirrorSw');
    var swStab = document.getElementById('hlcStabSw');
    var swMirSet = document.getElementById('swHmlMirror');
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

  function applyHwConstraint(key, val) {
    if (!camStream) return;
    var track = camStream.getVideoTracks && camStream.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    var obj = {};
    obj[key] = val;
    if (key === 'focusDistance') obj.focusMode = 'manual';
    if (key === 'exposureCompensation') obj.exposureMode = 'manual';
    track.applyConstraints({ advanced: [obj] }).catch(function () {});
  }

  function applyHardwareZoom(targetZoom) {
    var lbl = document.getElementById('hlcSensorInfo');
    if (!camStream) return;
    var track = camStream.getVideoTracks && camStream.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') return;
    if (hwZoomCaps) {
      var clamped = Math.max(hwZoomCaps.min, Math.min(hwZoomCaps.max, targetZoom));
      track.applyConstraints({ advanced: [{ zoom: clamped }] })
        .then(function () {
          if (lbl) lbl.textContent = 'Sensor lensa aktif: ' + clamped.toFixed(1) + '× (' + hwZoomCaps.min.toFixed(1) + '×–' + hwZoomCaps.max.toFixed(1) + '×)';
        })
        .catch(function () {
          if (lbl) lbl.textContent = 'Browser menolak zoom lensa · pakai zoom digital';
        });
    } else if (lbl) {
      lbl.textContent = 'Ultrawide 0.5× tidak dibuka browser di lensa ini · coba ganti Sumber Kamera';
    }
  }

  function detectSensorCaps(stream) {
    hwZoomCaps = null;
    hwCaps = {};
    var lbl = document.getElementById('hlcSensorInfo');
    var hwWrap = document.getElementById('hlcHwControls');
    if (hwWrap) hwWrap.innerHTML = '';
    if (!stream || !stream.getVideoTracks) return;
    var track = stream.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') {
      if (lbl) lbl.textContent = 'Info sensor tidak tersedia di browser ini';
      return;
    }
    try {
      var caps = track.getCapabilities() || {};
      hwCaps = caps;
      if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
        hwZoomCaps = { min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step || 0.1 };
        if (lbl) lbl.textContent = 'Sensor: Zoom ' + hwZoomCaps.min.toFixed(1) + '×–' + hwZoomCaps.max.toFixed(1) + '×' + (hwZoomCaps.min < 0.9 ? ' (Ultrawide aktif!)' : '');
      } else {
        if (lbl) lbl.textContent = 'Zoom hardware tidak dibuka · gunakan Pan/Tilt/Zoom di bawah';
      }

      // Hint continuous auto-focus / exposure / white balance like iPhone Camera pipeline
      var autoHint = {};
      if (caps.focusMode && caps.focusMode.indexOf('continuous') >= 0) autoHint.focusMode = 'continuous';
      if (caps.exposureMode && caps.exposureMode.indexOf('continuous') >= 0) autoHint.exposureMode = 'continuous';
      if (caps.whiteBalanceMode && caps.whiteBalanceMode.indexOf('continuous') >= 0) autoHint.whiteBalanceMode = 'continuous';
      if (Object.keys(autoHint).length > 0 && typeof track.applyConstraints === 'function') {
        track.applyConstraints({ advanced: [autoHint] }).catch(function () {});
      }

      // Render dynamic hardware Focus / Exposure / ISO sliders ONLY when supported by camera driver
      if (!hwWrap) return;
      var hwItems = [
        { key: 'focusDistance', label: 'Focus Hardware (Manual)' },
        { key: 'exposureCompensation', label: 'Exposure Hardware (EV)' },
        { key: 'iso', label: 'ISO / Gain Hardware' }
      ];
      var html = '';
      hwItems.forEach(function (it) {
        var c = caps[it.key];
        if (c && typeof c.min === 'number' && typeof c.max === 'number' && c.max > c.min) {
          var step = c.step || ((c.max - c.min) / 40);
          var mid = ((c.min + c.max) / 2);
          html += '<div class="hlc-sh-group">' +
            '<div class="hlc-sh-lbl"><span>' + it.label + '</span><span id="hwVal_' + it.key + '">Auto</span></div>' +
            '<input type="range" class="hlc-sh-range hlc-hw-range" data-hw="' + it.key + '" min="' + c.min + '" max="' + c.max + '" step="' + step + '" value="' + mid + '">' +
            '</div>';
        }
      });
      if (html) {
        hwWrap.innerHTML = html;
        hwWrap.querySelectorAll('.hlc-hw-range').forEach(function (inp) {
          inp.addEventListener('input', function (e) {
            var k = inp.getAttribute('data-hw');
            var v = parseFloat(e.target.value);
            var vl = document.getElementById('hwVal_' + k);
            if (vl) vl.textContent = Number.isInteger(v) ? String(v) : v.toFixed(1);
            applyHwConstraint(k, v);
          });
        });
      }
    } catch (e) {
      if (lbl) lbl.textContent = 'Info sensor tidak tersedia di browser ini';
    }
  }

  function injectStyles() {
    var old = document.getElementById('honda-mode-launcher-css');
    if (old) old.remove();
    var css = [
      /* ---- Kill ALL residual iOS frosted blur on top bars ---- */
      'html body.has-ps-deck .header,',
      'html body.has-ps-deck .topbar,',
      'html #hlcTopBar,',
      'html #hmlQuickHomeBtn,',
      'html #honda-afk-banner { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',

      /* ---- Launcher Overlay ---- */
      '#hondaModeLauncher {',
      '  position: fixed; inset: 0; z-index: 2147483647 !important;',
      '  display: flex; flex-direction: column; background: #DFE3EA;',
      '  opacity: 0; visibility: hidden; pointer-events: none;',
      '  transition: opacity 0.22s ease, visibility 0.22s ease;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;',
      '  -webkit-font-smoothing: antialiased; overflow-y: auto;',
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
      '.hml-status-pill { display: inline-flex; align-items: center; gap: 7px; padding: 6px 14px; border-radius: 999px; font-size: 11.5px; font-weight: 600; color: rgba(255,255,255,0.82); background: rgba(255,255,255,0.07); box-shadow: inset 1px 1px 2px rgba(255,255,255,0.09), inset -1px -1px 2px rgba(0,0,0,0.45); }',
      '.hml-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #8E8E93; }',
      '.hml-status-dot.is-ok { background: #30D158; }',

      '.hml-body { flex: 1 1 auto; display: flex; flex-direction: column; justify-content: space-between; padding: 26px 18px max(22px, env(safe-area-inset-bottom, 16px)); background: #DFE3EA; gap: 18px; }',
      '.hml-cards { display: flex; flex-direction: column; gap: 14px; }',
      '.hml-card { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; border: 0; border-radius: 20px; padding: 15px 16px; cursor: pointer; background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%); box-shadow: 6px 6px 14px rgba(163,172,186,0.52), -5px -5px 12px rgba(255,255,255,0.82); color: #16181D; transition: transform 0.14s ease, box-shadow 0.14s ease; -webkit-tap-highlight-color: transparent; }',
      '.hml-card:active { transform: scale(0.985); box-shadow: inset 3px 3px 7px rgba(163,172,186,0.52), inset -3px -3px 7px rgba(255,255,255,0.78); }',
      '.hml-card.is-selected { box-shadow: inset 2px 2px 6px rgba(163,172,186,0.45), inset -2px -2px 6px rgba(255,255,255,0.85), 0 0 0 1.5px rgba(74,17,32,0.34); }',
      '.hml-ico { flex: 0 0 46px; width: 46px; height: 46px; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: #FFFFFF; box-shadow: 3px 4px 10px rgba(0,0,0,0.22); }',
      '.hml-ico.is-live { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); }',
      '.hml-ico.is-cam  { background: linear-gradient(145deg, #252830 0%, #111317 100%); }',
      '.hml-ico.is-cmp  { background: linear-gradient(145deg, #5C6470 0%, #3F4651 100%); }',
      '.hml-meta { flex: 1 1 auto; min-width: 0; }',
      '.hml-name-row { display: flex; align-items: center; gap: 7px; margin-bottom: 3px; }',
      '.hml-name { font-size: 16px; font-weight: 800; letter-spacing: -0.02em; color: #16181D; }',
      '.hml-badge { display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 6px; font-size: 9px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; }',
      '.hml-desc { font-size: 12px; font-weight: 500; color: #545B66; line-height: 1.3; }',
      '.hml-chev { flex: 0 0 auto; color: #8A92A0; }',

      '.hml-footer { display: flex; flex-direction: column; align-items: center; gap: 12px; }',
      '.hml-rem-pill { display: inline-flex; align-items: center; gap: 10px; padding: 9px 14px; border-radius: 999px; border: 0; cursor: pointer; background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%); box-shadow: 4px 4px 10px rgba(163,172,186,0.48), -4px -4px 10px rgba(255,255,255,0.82); font-size: 12px; font-weight: 600; color: #2D323A; }',
      '.hml-sw { position: relative; width: 38px; height: 22px; border-radius: 999px; background: #CDD3DC; box-shadow: inset 2px 2px 4px rgba(145,155,170,0.6), inset -2px -2px 4px rgba(255,255,255,0.7); transition: background 0.18s ease; }',
      '.hml-sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: linear-gradient(145deg, #F5F7FA 0%, #D6DCE5 100%); box-shadow: 1px 2px 4px rgba(0,0,0,0.22); transition: transform 0.18s ease; }',
      '.hml-rem-pill.is-on .hml-sw { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); box-shadow: inset 1px 1px 3px rgba(0,0,0,0.35); }',
      '.hml-rem-pill.is-on .hml-sw::after { transform: translateX(16px); }',
      '.hml-credit { font-size: 11px; font-weight: 600; color: #6B7280; letter-spacing: 0.01em; }',

      /* ---- Global Back Button ‹ Mode (Crisp solid obsidian, NO iOS blur washout) ---- */
      '#hmlQuickHomeBtn {',
      '  display: inline-flex; position: fixed; top: max(46px, calc(env(safe-area-inset-top, 42px) + 4px)); left: 10px;',
      '  z-index: 2147483630; align-items: center; gap: 3px;',
      '  height: 24px; padding: 0 10px 0 8px; border-radius: 999px; border: 0; cursor: pointer;',
      '  font-size: 10.5px; font-weight: 700; color: #FFFFFF;',
      '  background: #1B1E24;',
      '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 2px 8px rgba(0,0,0,0.45);',
      '  -webkit-tap-highlight-color: transparent;',
      '  transition: transform 0.12s ease, opacity 0.15s ease;',
      '}',
      '#hmlQuickHomeBtn:active { transform: scale(0.94); }',
      'html body.has-live-cam #hmlQuickHomeBtn { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlQuickHomeBtn { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-compact-mode #hmlQuickHomeBtn { height: 26px; font-size: 10.5px; }',
      '#hmlCompactTitle {',
      '  display: none; position: fixed; top: max(46px, calc(env(safe-area-inset-top, 42px) + 4px)); left: 50%; transform: translateX(-50%);',
      '  z-index: 2147483630; font-size: 13px; font-weight: 800; letter-spacing: -0.02em;',
      '  color: #FFFFFF; pointer-events: none; line-height: 26px;',
      '}',
      'html body.has-compact-mode #hmlCompactTitle { display: block; }',

      /* ---- Mode: Live + Kamera Top Bar (solid obsidian, zero iOS blur) ---- */
      '#hlcTopBar {',
      '  display: none; position: fixed; top: 0; left: 0; right: 0; width: 100%;',
      '  height: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 36px);',
      '  padding: max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) 14px 6px;',
      '  z-index: 2147483635; align-items: center; justify-content: space-between; gap: 8px;',
      '  background: linear-gradient(180deg, rgba(14,15,18,0.48) 0%, rgba(14,15,18,0.18) 65%, transparent 100%);',
      '  box-sizing: border-box;',
      '}',
      'html body.has-live-cam #hlcTopBar { display: flex; }',
      '.hlc-bar-btn { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 11px; border-radius: 999px; border: 0; cursor: pointer; font-size: 11px; font-weight: 700; color: #FFFFFF; background: #1B1E24; box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 2px 8px rgba(0,0,0,0.28); -webkit-tap-highlight-color: transparent; transition: transform 0.12s ease, background-color 0.18s ease; }',
      '.hlc-bar-btn:active { transform: scale(0.95); }',
      '.hlc-bar-right { display: inline-flex; align-items: center; gap: 6px; }',
      '.hlc-bar-dot { width: 7px; height: 7px; border-radius: 50%; background: #8E8E93; }',
      '#hlcToggleCamBtn.is-on { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); }',
      '#hlcToggleCamBtn.is-on .hlc-bar-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.85); }',
      '.hlc-bar-icon { padding: 0; width: 28px; justify-content: center; }',

      '#hondaLiveCamBand {',
      '  display: none; position: fixed; top: 0; left: 0; right: 0;',
      '  height: 68dvh;',
      '  z-index: 2; overflow: hidden; background: #0E0F12;',
      '  --hml-cam-x: 50%; --hml-cam-y: 40%; --hml-cam-zoom: 1; --hml-cam-roll: 0deg; --hml-cam-flip: -1;',
      '}',
      'html body.has-live-cam #hondaLiveCamBand { display: block; }',
      '#hondaLiveCamVideo {',
      '  width: 100%; height: 100%; display: block;',
      '  object-fit: cover; object-position: var(--hml-cam-x, 50%) var(--hml-cam-y, 42%);',
      '  transform-origin: center center;',
      '  transform: scaleX(var(--hml-cam-flip, -1)) scale(var(--hml-cam-zoom, 1)) rotate(var(--hml-cam-roll, 0deg));',
      '  opacity: 0; transition: opacity 0.2s ease, transform 0.12s ease-out;',
      '  will-change: transform; pointer-events: none;',
      '}',
      '#hondaLiveCamBand.is-cam-on #hondaLiveCamVideo { opacity: 1; }',
      '#hlcBeautyMask { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.18s ease; mix-blend-mode: soft-light; }',
      '.hlc-preset-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 8px; }',
      '.hlc-preset-btn { height: 36px; border-radius: 10px; border: 0; cursor: pointer; font-size: 9.5px; font-weight: 700; color: #3B424D; background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%); box-shadow: 2px 2px 5px rgba(140,150,168,0.42), -1.5px -1.5px 4px rgba(255,255,255,0.8); padding: 0 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.hlc-preset-btn.is-on { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; box-shadow: 2px 2px 6px rgba(74,17,32,0.34); }',
      '.hlc-fade { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(14,15,18,0.08) 0%, rgba(14,15,18,0.0) 14%, rgba(14,15,18,0.0) 86%, rgba(14,15,18,0.22) 100%); }',
      '.hlc-badge { display: none; position: absolute; left: 14px; top: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 40px); bottom: auto; align-items: center; gap: 5px; pointer-events: none; padding: 2.5px 9px; border-radius: 999px; font-size: 9px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #FFFFFF; background: rgba(14,15,18,0.76); }',
      '#hondaLiveCamBand.is-cam-on .hlc-badge { display: none; }',
      '.hlc-dot { width: 6px; height: 6px; border-radius: 50%; background: #FF3B30; }',

      '.hlc-off-panel { position: absolute; inset: 0; padding-top: clamp(104px, 14dvh, 132px); display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 7px; background: radial-gradient(ellipse 80% 70% at 50% 34%, rgba(255,255,255,0.05) 0%, transparent 70%), #0E0F12; color: rgba(255,255,255,0.78); text-align: center; }',
      '#hondaLiveCamBand.is-cam-on .hlc-off-panel { display: none; }',
      '.hlc-off-title { font-size: 12px; font-weight: 700; color: rgba(255,255,255,0.85); }',
      '.hlc-off-sub { font-size: 10.5px; color: rgba(255,255,255,0.52); max-width: 260px; line-height: 1.35; }',
      '.hlc-start-btn { margin-top: 2px; height: 32px; padding: 0 16px; border-radius: 999px; border: 0; cursor: pointer; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; font-size: 11.5px; font-weight: 700; box-shadow: 0 4px 12px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.18); }',
      '.hlc-start-btn:active { transform: scale(0.96); }',

      /* ---- 2-Tab Studio Webcam Control Sheet (Camera Control + Video Proc Amp) ---- */
      '#hlcSheet {',
      '  position: fixed; left: 8px; right: 8px; bottom: max(10px, env(safe-area-inset-bottom, 10px));',
      '  max-height: 82dvh; overflow-y: auto; -webkit-overflow-scrolling: touch; touch-action: pan-y;',
      '  z-index: 2147483640; border-radius: 22px; padding: 14px 20px max(20px, env(safe-area-inset-bottom, 14px)) 16px;',
      '  background: #DFE3EA; color: #16181D;',
      '  box-shadow: 0 -10px 32px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.85);',
      '  transform: translateY(120%); opacity: 0; visibility: hidden; pointer-events: none;',
      '  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, visibility 0.2s ease;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;',
      '}',
      '#hlcSheet.is-open { transform: translateY(0); opacity: 1; visibility: visible; pointer-events: auto; }',
      '.hlc-sh-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; position: sticky; top: -14px; background: #DFE3EA; padding: 6px 0 8px; z-index: 3; touch-action: pan-y; }',
      '.hlc-sh-title { font-size: 14px; font-weight: 800; letter-spacing: -0.02em; }',
      '#hlcPreviewBox { position: relative; width: 100%; height: 146px; border-radius: 16px; overflow: hidden; background: #0E0F12; margin-bottom: 10px; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.14); touch-action: pan-y; }',
      '#hlcPreviewVideo { width: 100%; height: 100%; object-fit: cover; display: block; opacity: 0; transition: opacity 0.2s ease; pointer-events: none; }',
      '#hlcPreviewBox.is-on #hlcPreviewVideo { opacity: 1; }',
      '#hlcPreviewGlow { position: absolute; inset: 0; pointer-events: none; opacity: 0; mix-blend-mode: screen; transition: opacity 0.16s ease; }',
      '.hlc-pv-pill { position: absolute; top: 8px; left: 8px; display: inline-flex; align-items: center; gap: 5px; padding: 2.5px 9px; border-radius: 999px; font-size: 9.5px; font-weight: 800; letter-spacing: 0.04em; color: #FFFFFF; background: rgba(14,15,18,0.72); pointer-events: none; }',
      '.hlc-pv-dot { width: 6px; height: 6px; border-radius: 50%; background: #8E8E93; }',
      '#hlcPreviewBox.is-on .hlc-pv-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.85); }',
      '.hlc-pv-off { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; background: #14161B; color: rgba(255,255,255,0.78); font-size: 11px; font-weight: 600; }',
      '#hlcPreviewBox.is-on .hlc-pv-off { display: none; }',
      '.hlc-pv-btn { height: 32px; padding: 0 14px; border-radius: 999px; border: 0; cursor: pointer; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; font-size: 11px; font-weight: 700; }',
      '.hlc-sh-close { width: 34px; height: 34px; border-radius: 999px; border: 0; cursor: pointer; background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%); color: #16181D; box-shadow: 2px 2px 6px rgba(140,150,168,0.48), -2px -2px 5px rgba(255,255,255,0.85); font-size: 17px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }',
      '.hlc-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; padding: 4px; border-radius: 14px; background: #D2D7E0; box-shadow: inset 2px 2px 4px rgba(140,150,168,0.52), inset -2px -2px 4px rgba(255,255,255,0.72); touch-action: pan-y; }',
      '.hlc-tab { height: 38px; border-radius: 10px; border: 0; cursor: pointer; font-size: 11.5px; font-weight: 700; color: #4A515C; background: transparent; transition: background-color 0.16s ease, color 0.16s ease; }',
      '.hlc-tab.is-on { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; box-shadow: 2px 2px 6px rgba(0,0,0,0.24); }',
      '.hlc-pane { display: none; touch-action: pan-y; }',
      '.hlc-pane.is-on { display: block; }',
      '.hlc-sh-group { margin-bottom: 14px; touch-action: pan-y; }',
      '.hlc-sh-lbl { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 700; color: #3B424D; margin-bottom: 7px; touch-action: pan-y; }',
      '.hlc-sh-row { display: flex; gap: 8px; align-items: center; touch-action: pan-y; }',
      '.hlc-sh-select { flex: 1 1 auto; min-width: 0; height: 38px; border-radius: 12px; border: 0; padding: 0 12px; font-size: 12px; font-weight: 600; color: #16181D; background: #D2D7E0; box-shadow: inset 2px 2px 4px rgba(140,150,168,0.52), inset -2px -2px 4px rgba(255,255,255,0.72); }',
      '.hlc-sh-btn { flex: 0 0 auto; height: 38px; padding: 0 13px; border-radius: 12px; border: 0; cursor: pointer; font-size: 11px; font-weight: 700; color: #16181D; background: linear-gradient(145deg, #E8ECF2 0%, #D6DCE5 100%); box-shadow: 3px 3px 7px rgba(140,150,168,0.46), -2px -2px 6px rgba(255,255,255,0.82); }',
      '.hlc-sh-btn.is-on { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; box-shadow: 2px 3px 8px rgba(74,17,32,0.34); }',
      '.hlc-sh-range { width: 100%; -webkit-appearance: none; appearance: none; height: 7px; border-radius: 999px; background: #C9D0DC; box-shadow: inset 1px 1px 3px rgba(125,136,154,0.6), inset -1px -1px 2px rgba(255,255,255,0.75); outline: none; margin: 8px 0; pointer-events: none; touch-action: pan-y; }',
      '.hlc-sh-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 24px; height: 24px; border-radius: 50%; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); border: 2px solid #F2F5F8; box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer; pointer-events: auto; }',
      '.hlc-sh-range::-moz-range-thumb { width: 24px; height: 24px; border-radius: 50%; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); border: 2px solid #F2F5F8; box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer; pointer-events: auto; }',
      '.hlc-sh-hint { font-size: 10px; color: #5C6470; line-height: 1.35; margin-top: 6px; }',

      /* ---- Live + Kamera Layout (Full-bleed Obsidian, crisp specs, unclipped Ready Stok, 2-col AFK|Atur) ---- */
      'html body.has-live-cam #hsDualSpotlights,',
      'html body.has-live-cam #hsEdgePeek,',
      'html body.has-live-cam #honda-nm-ticker,',
      'html body.has-live-cam #psdTickerBox,',
      'html body.has-live-cam #psdStageMeta,',
      'html body.has-live-cam #iosDealerBar, html body.has-live-cam #honda-qa-strip,',
      'html body.has-live-cam .live-ios-dealer-strip,',
      'html body.has-live-cam.has-ps-deck .header { display: none !important; }',

      'html, body { max-width: 100vw !important; overflow-x: hidden !important; box-sizing: border-box !important; }',
      'html body.has-ps-deck { height: 100dvh !important; overflow: hidden !important; }',
      'html body.has-live-cam { background: linear-gradient(180deg, #0E0F12 0%, #0E0F12 58%, #DFE3EA 58%, #DFE3EA 100%) !important; }',
      'html body.has-live-cam.is-deck-collapsed { background: #0E0F12 !important; }',
      'html body.has-live-cam.is-deck-collapsed #hondaLiveCamBand { height: 100dvh !important; }',
      'html body.is-compare-mode .hs-bike-img, html body.is-compare-mode #hsStatusBadge, html body.is-compare-mode .hs-status-badge, html body.is-compare-mode .hs-ghost, html body.is-compare-mode .hs-watermark { opacity: 0 !important; pointer-events: none !important; }',
      '#hmlCompareStage { display: none; position: absolute; inset: 0; z-index: 14; align-items: center; justify-content: center; gap: 6px; padding: 4px 6px 2px; pointer-events: none; }',
      'html body.is-compare-mode #hmlCompareStage { display: flex !important; }',
      '.hcs2-slot { flex: 1 1 0; height: 100%; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }',
      '.hcs2-img { width: 100%; max-height: 82%; object-fit: contain; filter: drop-shadow(0 10px 14px rgba(0,0,0,0.55)); }',
      '.hcs2-lbl { margin-top: 2px; font-size: 9px; font-weight: 800; color: rgba(255,255,255,0.88); background: rgba(14,15,18,0.72); padding: 2px 7px; border-radius: 999px; max-width: 96%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      'html body.has-live-cam.has-ps-deck .main {',
      '  position: relative !important; z-index: 5 !important;',
      '  padding-top: clamp(118px, 15.5dvh, 156px) !important;',
      '  padding-left: 0 !important; padding-right: 0 !important; padding-bottom: 335px !important;',
      '  background: transparent !important;',
      '}',
      'html body.has-live-cam.has-ps-deck.is-deck-collapsed .main { padding-bottom: 76px !important; }',
      'html body.has-live-cam.has-ps-deck .main .stack { margin: 0 !important; padding: 0 !important; gap: 0 !important; max-width: none !important; width: 100% !important; background: transparent !important; }',
      'html body.has-live-cam.has-ps-deck .main .stack > #openPicker { width: 100% !important; margin: 0 !important; padding: 8px 10px 26px !important; min-height: 0 !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; position: relative !important; z-index: 15 !important; display: flex !important; flex-direction: column !important; align-items: center !important; overflow: visible !important; }',
      'html body.has-live-cam.has-ps-deck .main .stack > #openPicker::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; bottom: -18px; z-index: 2; pointer-events: none; background: linear-gradient(180deg, rgba(14,15,18,0.0) 0%, rgba(14,15,18,0.12) 45%, rgba(14,15,18,0.26) 100%); backdrop-filter: blur(12px) saturate(122%); -webkit-backdrop-filter: blur(12px) saturate(122%); -webkit-mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.65) 35%, #000 68%, #000 100%); mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.65) 35%, #000 68%, #000 100%); }',
      'html body.has-live-cam.has-ps-deck .hs-specs-row,',
      'html body.has-live-cam.has-ps-deck .hs-stage-head,',
      'html body.has-live-cam.has-ps-deck #openPicker #motorName,',
      'html body.has-live-cam.has-ps-deck .hs-ghost,',
      'html body.has-live-cam.has-ps-deck .hs-watermark { display: none !important; }',
      'html body.has-live-cam.has-ps-deck .hs-bike-stage { order: 1 !important; width: min(94vw, 390px) !important; height: clamp(102px, 12.8dvh, 128px) !important; margin: 0 !important; padding: 0 !important; position: relative !important; z-index: 9 !important; }',
      'html body.has-live-cam.has-ps-deck .hs-bike-img { max-height: 100% !important; width: auto !important; filter: drop-shadow(0 12px 18px rgba(0,0,0,0.55)) !important; }',
      'html body.has-live-cam.has-ps-deck #hsStatusBadge,',
      'html body.has-live-cam.has-ps-deck .hs-status-badge { display: inline-flex !important; position: absolute !important; bottom: 6px !important; left: 50% !important; transform: translateX(-50%) !important; font-size: 9.5px !important; padding: 2.5px 11px !important; z-index: 16 !important; margin: 0 !important; white-space: nowrap !important; }',
      'html body.has-live-cam.has-ps-deck #resultCard { display: none !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary { display: block !important; width: calc(100% - 20px) !important; box-sizing: border-box !important; margin: 0 10px 8px !important; padding: 8px 12px 7px !important; border-radius: 18px !important; position: relative !important; z-index: 18 !important; pointer-events: auto !important; box-shadow: 0 8px 20px rgba(0,0,0,0.20), inset 0 1px 0 rgba(255,255,255,0.08) !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-top { align-items: center !important; margin-bottom: 2px !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-motor-wrap { display: flex !important; align-items: center !important; flex-wrap: nowrap !important; gap: 5px !important; min-width: 0 !important; overflow: hidden !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-specs { display: inline-flex !important; align-items: center !important; gap: 3px !important; flex-wrap: nowrap !important; flex: 0 0 auto !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-hero { margin-bottom: 0 !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-cicil { font-size: 21px !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-daily { font-size: 9.5px !important; margin-bottom: 5px !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-grid { grid-template-columns: 1fr 1fr !important; padding: 6px 0 1px !important; border-bottom: 0 !important; gap: 10px !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-total-cell { display: none !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-cell-sub { display: none !important; }',
      'html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-dp-row { display: none !important; }',
      'html body.has-live-cam.has-ps-deck #honda-ps-deck { position: fixed !important; left: 0 !important; right: 0 !important; bottom: 0 !important; z-index: 30 !important; padding: 6px 10px max(18px, calc(env(safe-area-inset-bottom, 12px) + 6px)) !important; }',
      'html body.has-live-cam.has-ps-deck .psd-slide-ctrl { padding: 5px 8px 6px !important; gap: 5px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-sliders { gap: 5px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-sbox { padding: 6px 10px !important; }',
      'html body.has-live-cam.has-ps-deck #psdBtnSuara { display: none !important; }',
      'html body.has-live-cam.has-ps-deck .psd-actions-3 { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }',
      'html body.has-live-cam.has-ps-deck .psd-actions-3 > button { height: 40px !important; }',

      '@media (max-height: 820px) {',
      '  html body.has-live-cam #hondaLiveCamBand { height: 68dvh !important; }',
      '  html body.has-live-cam.has-ps-deck .main { padding-top: clamp(154px, 21dvh, 188px) !important; padding-bottom: 276px !important; }',
      '  html body.has-live-cam.has-ps-deck .hs-bike-stage { height: clamp(104px, 13dvh, 124px) !important; }',
      '  html body.has-live-cam.has-ps-deck #hmlCalcSummary { padding: 8px 11px 7px !important; }',
      '  html body.has-live-cam.has-ps-deck #hmlCalcSummary .hcs-cicil { font-size: 19px !important; }',
      '}',

      /* Anti-collision popup slot */
      'html body.has-live-cam #honda-ios-chat-toast,',
      'html body.has-live-cam #honda-ios-reply-toast,',
      'html body.has-live-cam #honda-afk-banner { top: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 34px) !important; bottom: auto !important; left: 50% !important; right: auto !important; transform: translateX(-50%) !important; max-width: calc(100vw - 24px) !important; z-index: 2147483632 !important; }',
      'html body.has-live-cam:has(#honda-ios-chat-toast.is-visible) #honda-afk-banner,',
      'html body.has-live-cam:has(#honda-ios-reply-toast.is-visible) #honda-afk-banner,',
      'html body.has-live-cam:has(#hlcSheet.is-open) #honda-ios-chat-toast,',
      'html body.has-live-cam:has(#hlcSheet.is-open) #honda-ios-reply-toast,',
      'html body.has-live-cam:has(#hlcSheet.is-open) #honda-afk-banner { opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-afk-banner { max-width: calc(100vw - 160px) !important; top: max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main { padding-top: max(54px, calc(env(safe-area-inset-top, 40px) + 12px)) !important; padding-bottom: 282px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-bottom: 76px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack { gap: 4px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack { background: transparent !important; border: 0 !important; box-shadow: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker { height: clamp(198px, 24dvh, 226px) !important; min-height: clamp(198px, 24dvh, 226px) !important; flex: 0 0 auto !important; justify-content: flex-end !important; margin-bottom: 0 !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker::before, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker::after { display: none !important; content: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage { position: relative !important; height: clamp(156px, 20dvh, 190px) !important; margin-bottom: 2px !important; background: transparent !important; border: 0 !important; box-shadow: none !important; overflow: visible !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-ghost { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-img { position: relative !important; z-index: 2 !important; max-height: 100% !important; transform: scale(1.06) !important; transform-origin: center bottom !important; filter: drop-shadow(0 14px 20px rgba(0,0,0,0.52)) contrast(1.04) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-watermark { left: 0 !important; right: 0 !important; width: 100% !important; text-align: center !important; top: 8px !important; bottom: auto !important; transform: translateY(0) !important; font-size: clamp(50px, 14.2vw, 68px) !important; line-height: 0.92 !important; color: rgba(255,255,255,0.16) !important; opacity: 0.95 !important; letter-spacing: 0.05em !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { margin-top: 22px !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { margin-top: 58px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header #ctaBtn, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .cta, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-text { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-afk-banner { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-dynamic-island-host { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      /* v346: Single clean matte black Hostlive pill with live animated waveform + hide inline AFK badge */
      '@keyframes hmlPillWave { 0%, 100% { transform: scaleY(0.28); } 50% { transform: scaleY(1); } }',
      '@keyframes hmlPillWaveIdle { 0%, 100% { transform: scaleY(0.32); } 50% { transform: scaleY(0.76); } }',
      '#hmlAfkInline, .hml-afk-inline, .hml-afk-inline.is-on { display: none !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon, html body.has-ps-deck.afk-is-on .live-ios-dealer-strip .ios-dealer-badge-icon, html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon.is-host-speaking, html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon.is-host-listening { position: relative !important; width: 38px !important; min-width: 38px !important; max-width: 38px !important; height: 22px !important; border-radius: 999px !important; border: 1px solid rgba(255,255,255,0.12) !important; background: linear-gradient(180deg, #1E2128 0%, #0E1014 100%) !important; box-shadow: 0 2px 6px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.14) !important; overflow: hidden !important; padding: 0 !important; flex-shrink: 0 !important; transform: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #iosDealerBar, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .live-ios-dealer-strip { display: none !important; }',
      'html body.has-live-cam #dionSalesCard, html body.has-compact-mode #dionSalesCard, html body.hml-is-open #dionSalesCard { display: none !important; }',
      '#dionSalesCard { display: flex; align-items: center; gap: 10px; width: calc(100% - 24px) !important; max-width: none !important; margin: 0 auto 0 !important; padding: 10px 12px 9px !important; border-radius: 22px 22px 0 0 !important; background: #FFFFFF !important; border: 0 !important; border-bottom: 1px solid rgba(15,23,42,0.06) !important; box-shadow: 0 -2px 12px rgba(15,23,42,0.04) !important; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif; box-sizing: border-box; flex: 0 0 auto; position: relative; z-index: 17; order: 3 !important; }',
      '#dionSalesCard .dsc-av { width: 42px; height: 42px; border-radius: 999px; flex-shrink: 0; overflow: hidden; background: #007AFF; border: 1.5px solid #FFFFFF; box-shadow: 0 0 0 1.5px rgba(0,122,255,0.26), 0 2px 8px rgba(0,0,0,0.10); transition: box-shadow 0.25s ease; }',
      '#dionSalesCard .dsc-av.is-speaking { box-shadow: 0 0 0 2.5px rgba(52,199,89,0.75), 0 2px 10px rgba(52,199,89,0.32); }',
      '#dionSalesCard .dsc-av.is-listening { box-shadow: 0 0 0 2.5px rgba(255,159,10,0.75), 0 2px 10px rgba(255,159,10,0.28); }',
      '#dionSalesCard .dsc-av img { width: 100%; height: 100%; object-fit: cover; object-position: center 18%; display: block; }',
      '#dionSalesCard .dsc-info { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }',
      '#dionSalesCard .dsc-name { display: inline-flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 700; color: #0F172A; letter-spacing: -0.015em; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#dionSalesCard .dsc-sub { font-size: 10.5px; font-weight: 500; color: #64748B; letter-spacing: -0.005em; line-height: 1.15; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#dionSalesCard .dsc-wa { height: 29px; padding: 0 11px; border-radius: 999px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; gap: 4.5px; border: 0.5px solid rgba(255,255,255,0.14); cursor: pointer; background: linear-gradient(180deg, #2C2C2E 0%, #1D1D1F 100%); box-shadow: 0 3px 8px rgba(15,23,42,0.18), inset 0 1px 0 rgba(255,255,255,0.12); color: #FFFFFF; font-size: 11px; font-weight: 600; letter-spacing: -0.01em; text-decoration: none; -webkit-tap-highlight-color: transparent; transition: transform 0.12s ease, filter 0.12s ease; }',
      '#dionSalesCard .dsc-wa:active { transform: scale(0.95); filter: brightness(0.96); }',
      '#dionSalesCard .dsc-wa svg { width: 12.5px; height: 12.5px; flex-shrink: 0; display: block; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave { position: absolute !important; inset: 0 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 2.5px !important; background: transparent !important; opacity: 1 !important; pointer-events: none !important; border-radius: 999px !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i { display: block !important; width: 2.2px !important; height: 12px !important; border-radius: 99px !important; background: #FFFFFF !important; opacity: 0.96 !important; transform-origin: center center !important; animation: hmlPillWaveIdle 1.6s ease-in-out infinite !important; transition: transform 0.09s ease-out !important; will-change: transform !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i:nth-child(1) { animation-delay: 0.00s !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i:nth-child(2) { animation-delay: 0.14s !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i:nth-child(3) { animation-delay: 0.28s !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i:nth-child(4) { animation-delay: 0.14s !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i:nth-child(5) { animation-delay: 0.00s !important; }',
      'html body.has-ps-deck.afk-is-on .live-ios-dealer-strip .ios-dealer-badge-icon .hml-avatar-wave i { animation-duration: 1.15s !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon.is-host-speaking .hml-avatar-wave i { animation: none !important; transform: scaleY(var(--hw, 0.34)) !important; }',
      'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-badge-icon.is-host-listening .hml-avatar-wave i { animation-name: hmlPillWave !important; animation-duration: 0.72s !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { margin-top: 48px !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { margin-top: 58px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header #ctaBtn, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .cta, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-text { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-afk-banner { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-dynamic-island-host { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hml-stage-cta { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      '.hml-stage-cta { display: none; }',
      '.hml-stage-left-badges { display: none; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hml-stage-left-badges { display: inline-flex !important; align-items: center; gap: 5px; position: absolute; left: 12px; top: -28px; z-index: 20; pointer-events: none; }',
      '#hmlUnitYearBadge { display: inline-flex; align-items: center; justify-content: center; padding: 3px 9px; border-radius: 999px; font-size: 9px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(255,255,255,0.90); background: rgba(20,23,29,0.88); border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 4px 10px rgba(0,0,0,0.30); white-space: nowrap; }',
      /* Clear, unmistakable ON state for #psdFlamePromoBtn */
      '#psdFlamePromoBtn { transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease !important; }',
      'html body.has-ps-deck #psdFlamePromoBtn.is-promo-armed, #psdFlamePromoBtn.is-promo-armed { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%) !important; color: #FFFFFF !important; border: 0 !important; box-shadow: 0 3px 10px rgba(0,122,255,0.38), inset 0 1px 0 rgba(255,255,255,0.24) !important; }',
      'html body.has-ps-deck #psdFlamePromoBtn.is-promo-armed .psd-fp-ico, #psdFlamePromoBtn.is-promo-armed .psd-fp-ico { color: #FFFFFF !important; fill: #FFE066 !important; }',
      'html body.has-ps-deck #psdFlamePromoBtn.is-promo-armed .psd-fp-dot, #psdFlamePromoBtn.is-promo-armed .psd-fp-dot { background: #4ADE80 !important; opacity: 1 !important; box-shadow: 0 0 6px rgba(74,222,128,0.85) !important; }',
      /* ---- v314: Animated GIF-style Promo Pill (60fps CSS Shimmer + Pulse + Marquee) ---- */
      '@keyframes hmlPromoShimmer { 0% { background-position: -180% 0; } 100% { background-position: 180% 0; } }',
      '@keyframes hmlPromoPulse { 0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,95,86,0.55), 0 4px 14px rgba(74,17,32,0.45); } 50% { transform: scale(1.03); box-shadow: 0 0 0 6px rgba(255,95,86,0), 0 6px 18px rgba(138,28,54,0.65); } }',
      '@keyframes hmlPromoDot { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.75); } }',
      '.hcs-tenor-strike { font-size: 9.5px !important; font-weight: 600 !important; opacity: 0.65 !important; text-decoration: line-through !important; margin-right: 3px !important; }',
      '.psd-tenor-strike { font-size: 9px !important; opacity: 0.58 !important; text-decoration: line-through !important; margin-right: 2px !important; font-weight: 600 !important; }',
      '#hcsOtr { white-space: nowrap !important; }',
      '.hcs-otr-strike { font-size: 10px !important; font-weight: 600 !important; color: rgba(255,255,255,0.48) !important; text-decoration: line-through !important; margin-right: 5px !important; font-variant-numeric: tabular-nums !important; }',
      '.hcs-otr-save { display: inline-block; font-size: 8.5px !important; font-weight: 800 !important; color: #4ADE80 !important; background: rgba(74,222,128,0.14) !important; border: 0.5px solid rgba(74,222,128,0.34) !important; padding: 1px 5px !important; border-radius: 99px !important; margin-left: 4px !important; vertical-align: middle !important; }',
      '.hcs-mid-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; }',
      '.hcs-mid-left { min-width: 0; flex: 1 1 auto; }',
      '.hcs-mid-left .hcs-hero { display: flex; align-items: baseline; flex-wrap: nowrap; gap: 4px; white-space: nowrap; }',
      '.hcs-mid-left .hcs-cicil { font-size: clamp(19px, 5.7vw, 23.5px) !important; white-space: nowrap !important; letter-spacing: -0.025em !important; }',
      '.hcs-mid-left .hcs-per { white-space: nowrap !important; font-size: 11px !important; }',
      '.hcs-mid-left .hcs-tenor-pill { white-space: nowrap !important; flex-shrink: 0 !important; padding: 2px 7px !important; font-size: 10px !important; }',
      '.hcs-specs-right { flex: 0 0 auto; display: flex; align-items: flex-start; justify-content: flex-end; padding-top: 4px; }',
      '.hcs-specs-right .hcs-specs { display: inline-flex !important; flex-wrap: wrap !important; justify-content: flex-end !important; gap: 3px !important; max-width: 102px; }',
      '.hcs-specs-right .hcs-specs > span { padding: 1.5px 5.5px !important; font-size: 8.5px !important; line-height: 1.2 !important; white-space: nowrap !important; }',
      '.hcs-grid > div { display: flex; flex-direction: column; justify-content: flex-start; min-width: 0; }',
      '.hcs-grid .hcs-cell-lbl { display: inline-flex; align-items: center; gap: 5px; min-height: 18px; line-height: 1; margin-bottom: 3px !important; }',
      '.hcs-grid .hcs-cell-val { display: flex; align-items: baseline; flex-wrap: nowrap; gap: 5px; min-height: 20px; line-height: 1.15; }',
      '.hcs-dp-lbl-row { display: inline-flex; align-items: center; gap: 5px; min-height: 18px; margin-bottom: 3px; }',
      '.hcs-dp-lbl-row .hcs-cell-lbl { margin-bottom: 0 !important; }',
      '.hcs-dp-lbl-row #hmlPromoAnimPill { display: none; align-items: center; gap: 4px; height: 15px; padding: 0 6px; border-radius: 999px; background: rgba(255,59,48,0.16); border: 0.5px solid rgba(255,69,58,0.42); color: #FF6961; font-size: 8px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap; pointer-events: none; animation: none;}',
      '.hcs-dp-lbl-row #hmlPromoAnimPill.is-active { display: inline-flex !important; }',
      '.hcs-dp-lbl-row #hmlPromoAnimPill .hpa-dot { width: 4px !important; height: 4px !important; }',
      '#hmlPromoAnimPill { display: none; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: rgba(255,59,48,0.16); color: #D70015; font-size: 8.5px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap; border: 0.5px solid rgba(255,59,48,0.34); pointer-events: none; animation: none; }',
      '#hmlPromoAnimPill.is-active { display: inline-flex !important; }',
      '#hmlPromoAnimPill .hpa-dot { width: 5.5px; height: 5.5px; border-radius: 50%; background: #FFE066; flex-shrink: 0; animation: hmlPromoDot 0.85s ease-in-out infinite; }',

      '.hml-afk-inline { display: none; align-items: center; gap: 3px; margin-left: 5px; padding: 1px 6px; border-radius: 999px; background: rgba(22,163,74,0.14); color: #15803D; font-size: 8px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; vertical-align: middle; }',
      '.hml-afk-inline.is-on { display: inline-flex; }',
      '.hml-afk-inline-dot { width: 5px; height: 5px; border-radius: 50%; background: #22C55E; box-shadow: 0 0 0 2px rgba(34,197,94,0.22); }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #iosDealerBar .ios-dealer-title { display: inline-flex !important; align-items: center !important; flex-wrap: nowrap !important; white-space: nowrap !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsStatusBadge, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-status-badge { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #iosDealerBar, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .live-ios-dealer-strip { flex: 0 0 auto !important; position: relative !important; left: 0 !important; right: 0 !important; transform: none !important; width: calc(100% - 24px) !important; max-width: calc(100% - 24px) !important; margin: 4px auto 0 !important; padding: 8px 11px 7px !important; min-height: 46px !important; border: 0 !important; border-bottom: 1px solid rgba(15,20,30,0.08) !important; border-radius: 16px 16px 0 0 !important; background: #E4E6EB !important; box-shadow: 0 -2px 8px rgba(255,255,255,0.70), 4px 0 10px rgba(15,20,30,0.08), -3px 0 8px rgba(255,255,255,0.65) !important; box-sizing: border-box !important; z-index: 17 !important; overflow: visible !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { flex: 1 0 auto !important; display: flex !important; flex-direction: column !important; justify-content: center !important; gap: 7px !important; position: relative !important; width: calc(100% - 24px) !important; max-width: none !important; margin: 0 auto 8px !important; padding: 9px 12px 11px !important; min-height: 82px !important; box-sizing: border-box !important; border-radius: 0 0 22px 22px !important; background: linear-gradient(180deg, #FAFBFD 0%, #FFFFFF 100%) !important; border: 0 !important; order: 4 !important; box-shadow: 0 8px 22px rgba(15,23,42,0.07) !important; z-index: 16 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) { background: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 420 290%27 preserveAspectRatio=%27xMidYMax slice%27%3E%3Cdefs%3E%3ClinearGradient id=%27sky%27 x1=%270%27 y1=%270%27 x2=%270%27 y2=%271%27%3E%3Cstop offset=%270%25%27 stop-color=%27%2319202B%27/%3E%3Cstop offset=%2762%25%27 stop-color=%27%2312161E%27/%3E%3Cstop offset=%27100%25%27 stop-color=%27%230C0F15%27/%3E%3C/linearGradient%3E%3CradialGradient id=%27backRim%27 cx=%2736%25%27 cy=%2752%25%27 r=%2742%25%27%3E%3Cstop offset=%270%25%27 stop-color=%27%23DCE8F8%27 stop-opacity=%270.20%27/%3E%3Cstop offset=%2755%25%27 stop-color=%27%2394A3B8%27 stop-opacity=%270.07%27/%3E%3Cstop offset=%27100%25%27 stop-color=%27%230C0F15%27 stop-opacity=%270%27/%3E%3C/radialGradient%3E%3CradialGradient id=%27frontKey%27 cx=%2788%25%27 cy=%2782%25%27 r=%2756%25%27%3E%3Cstop offset=%270%25%27 stop-color=%27%23FFF7E6%27 stop-opacity=%270.34%27/%3E%3Cstop offset=%2735%25%27 stop-color=%27%23E2E8F0%27 stop-opacity=%270.14%27/%3E%3Cstop offset=%27100%25%27 stop-color=%27%230C0F15%27 stop-opacity=%270%27/%3E%3C/radialGradient%3E%3ClinearGradient id=%27diagBeam%27 x1=%271%27 y1=%271%27 x2=%270.18%27 y2=%270.22%27%3E%3Cstop offset=%270%25%27 stop-color=%27%23FFF8EB%27 stop-opacity=%270.24%27/%3E%3Cstop offset=%2748%25%27 stop-color=%27%23E2E8F0%27 stop-opacity=%270.09%27/%3E%3Cstop offset=%27100%25%27 stop-color=%27%23E2E8F0%27 stop-opacity=%270%27/%3E%3C/linearGradient%3E%3ClinearGradient id=%27flr%27 x1=%270%27 y1=%270%27 x2=%270%27 y2=%271%27%3E%3Cstop offset=%270%25%27 stop-color=%27%23242B38%27 stop-opacity=%270.72%27/%3E%3Cstop offset=%27100%25%27 stop-color=%27%230C0F15%27 stop-opacity=%270.96%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%27420%27 height=%27290%27 fill=%27url(%23sky)%27/%3E%3C!-- Architectural glass facade & dealer fascia --%3E%3Cpolygon points=%270,56 420,56 420,76 0,76%27 fill=%27%23252E3D%27 opacity=%270.52%27/%3E%3Cline x1=%270%27 y1=%2776%27 x2=%27420%27 y2=%2776%27 stroke=%27%23E2E8F0%27 stroke-opacity=%270.14%27 stroke-width=%271%27/%3E%3Crect x=%2720%27 y=%2776%27 width=%279%27 height=%27136%27 fill=%27%230A0D12%27 opacity=%270.48%27/%3E%3Crect x=%27118%27 y=%2776%27 width=%275%27 height=%27136%27 fill=%27%230A0D12%27 opacity=%270.30%27/%3E%3Crect x=%27298%27 y=%2776%27 width=%275%27 height=%27136%27 fill=%27%230A0D12%27 opacity=%270.30%27/%3E%3Crect x=%27391%27 y=%2776%27 width=%279%27 height=%27136%27 fill=%27%230A0D12%27 opacity=%270.48%27/%3E%3C!-- Rear soft cool rim glow behind bike tail/seat --%3E%3Crect width=%27420%27 height=%27290%27 fill=%27url(%23backRim)%27/%3E%3C!-- Cinematic diagonal front key beam from lower-right toward front fairing --%3E%3Cpolygon points=%27420,255 375,275 88,68 232,54%27 fill=%27url(%23diagBeam)%27/%3E%3Crect width=%27420%27 height=%27290%27 fill=%27url(%23frontKey)%27/%3E%3C!-- Subtle polished showroom floor horizon & reflection --%3E%3Crect x=%270%27 y=%27212%27 width=%27420%27 height=%2778%27 fill=%27url(%23flr)%27/%3E%3Cline x1=%270%27 y1=%27212%27 x2=%27420%27 y2=%27212%27 stroke=%27%23FFFFFF%27 stroke-opacity=%270.12%27 stroke-width=%271%27/%3E%3Cellipse cx=%27222%27 cy=%27236%27 rx=%27146%27 ry=%2715%27 fill=%27%23F1F5F9%27 opacity=%270.09%27/%3E%3C/svg%3E") center top / 100% 38dvh no-repeat, linear-gradient(180deg, #1E2532 0%, #141922 35%, #F5F5F7 41%, #F5F5F7 100%) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck { height: auto !important; max-height: 49dvh !important; border-radius: 26px 26px 0 0 !important; border-top: 0 !important; background: #F5F5F7 !important; box-shadow: 0 -6px 24px rgba(15,23,42,0.06), inset 0 1px 0 rgba(255,255,255,0.92) !important; padding-bottom: max(12px, env(safe-area-inset-bottom, 12px)) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-grab-row { padding: 2px 0 1px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slides-vp { min-height: 248px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-inbox { min-height: 248px !important; height: auto !important; padding: 2px 6px 4px !important; box-sizing: border-box !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-inbox-inner { position: relative !important; inset: auto !important; width: 100% !important; min-height: 240px !important; height: 100% !important; display: flex !important; flex-direction: column !important; border-radius: 14px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-inbox-drawer { display: flex !important; flex-direction: column !important; flex: 1 1 auto !important; min-height: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-inbox-list { max-height: 210px !important; overflow-y: auto !important; -webkit-overflow-scrolling: touch !important; }',

      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-ctrl { padding: 3px 10px 4px !important; gap: 5px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-label-row { margin-bottom: 2px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-motor-mid, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-motor-nav { height: 33px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-range { height: 18px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-act { height: 34px !important; }',
      '#honda-qa-strip { display: none; }',
      '#honda-qa-strip.is-flash .hqa-a { box-shadow: 0 2px 10px rgba(0,122,255,0.18), inset 0 0 0 1px rgba(0,122,255,0.28) !important; transform: scale(1.01); transition: transform 0.18s ease, box-shadow 0.22s ease; }',
      '#honda-qa-strip .hqa-top { display: inline-flex; align-items: flex-start; gap: 6px; align-self: flex-start; max-width: 94%; background: #FFFFFF; padding: 6px 10px; border-radius: 4px 13px 13px 13px; box-shadow: 0 1.5px 4px rgba(15,20,30,0.10); min-width: 0; }',
      /* v502: replaced loud blue with editorial monochrome */
      /* v502: replaced loud blue with editorial monochrome */
      /* v502: replaced loud blue with editorial monochrome */
      /* v502: replaced loud blue with editorial monochrome */
      /* v502: replaced loud blue with editorial monochrome */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-tenor-pill { background: #007AFF !important; color: #FFFFFF !important; }',
      
      '#honda-qa-strip .hqa-badge { flex: 0 0 auto; padding: 1px 5px; border-radius: 999px; background: rgba(0,122,255,0.10); color: #007AFF; font-size: 7.5px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; line-height: 1.3; }',
      '#honda-qa-strip .hqa-badge.is-non-honda { background: rgba(75,85,99,0.14); color: #374151; }',
      '#honda-qa-strip .hqa-q { flex: 1 1 auto; min-width: 0; font-size: 9.5px; font-weight: 600; color: #374151; line-height: 1.24; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }',
      '#honda-qa-strip .hqa-a { align-self: flex-end; max-width: 97%; display: flex; align-items: flex-end; gap: 6px; background: #F1F3F6; border: 0.75px solid rgba(0,122,255,0.14); padding: 6px 10px 6px 11px; border-radius: 13px 4px 13px 13px; box-shadow: 0 1px 4px rgba(15,23,42,0.06); transition: transform 0.18s ease, box-shadow 0.22s ease; }',
      '#honda-qa-strip .hqa-a-txt { font-size: 10.8px; font-weight: 700; color: #111827; line-height: 1.32; min-height: 2.6em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }',
      '#honda-qa-strip .hqa-ticks { flex: 0 0 auto; font-size: 9.5px; font-weight: 900; color: #007AFF; line-height: 1; letter-spacing: -1.5px; margin-bottom: 1px; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #resultCard { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-specs-row, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-stage-head, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker #motorName { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary { flex: 0 0 auto !important; overflow: visible !important; display: block !important; width: calc(100% - 24px) !important; box-sizing: border-box !important; margin: -8px auto 8px !important; padding: 10px 14px 10px !important; border-radius: 22px !important; position: relative !important; z-index: 14 !important; border: 0 !important; order: 2 !important; background: linear-gradient(155deg, #242426 0%, #1D1D1F 100%) !important; box-shadow: 0 10px 26px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.10) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-top { align-items: center !important; margin-bottom: 4px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-motor-wrap { display: flex !important; align-items: center !important; flex-wrap: nowrap !important; gap: 5px !important; min-width: 0 !important; overflow: hidden !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-motor { font-size: 13.5px !important; font-weight: 800 !important; letter-spacing: -0.01em !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-specs { display: inline-flex !important; align-items: center !important; gap: 3px !important; flex: 0 0 auto !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cicil { font-size: 25px !important; font-weight: 900 !important; letter-spacing: -0.02em !important; font-variant-numeric: tabular-nums !important; line-height: 1.08 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-per { font-size: 11px !important; font-weight: 600 !important; color: rgba(255,255,255,0.72) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-daily { font-size: 9.5px !important; color: rgba(255,255,255,0.62) !important; margin-bottom: 4px !important; font-variant-numeric: tabular-nums !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid { grid-template-columns: 1fr 1fr !important; padding: 5px 0 0 !important; border-bottom: 0 !important; gap: 12px !important; border-top: 1px solid rgba(255,255,255,0.08) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-lbl { font-size: 8.5px !important; font-weight: 700 !important; letter-spacing: 0.08em !important; color: rgba(255,255,255,0.52) !important; margin-bottom: 2px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-val { font-size: 13.5px !important; font-weight: 800 !important; letter-spacing: -0.01em !important; font-variant-numeric: tabular-nums !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-total-cell, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-sub, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-row { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-tools { display: flex !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlPamerBtn { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-nm-ticker { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #psdStageMeta, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #psdTickerBox { display: none !important; }',
      '.hlc-adv { margin: 8px 0 4px; padding: 8px 10px; border-radius: 12px; background: #D2D7E0; box-shadow: inset 1.5px 1.5px 3px rgba(140,150,168,0.45), inset -1.5px -1.5px 3px rgba(255,255,255,0.68); touch-action: pan-y; }',
      '.hlc-adv summary { font-size: 11px; font-weight: 700; color: #3B424D; cursor: pointer; list-style: none; }',
      '.hlc-adv summary::-webkit-details-marker { display: none; }',
      '.hlc-adv[open] summary { margin-bottom: 8px; }',
      '#hmlPromoTag { display: none; position: fixed; top: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 42px); left: 50%; transform: translateX(-50%); z-index: 2147483625; padding: 4px 12px; border-radius: 999px; font-size: 10px; font-weight: 800; letter-spacing: 0.01em; color: #FFFFFF; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); box-shadow: 0 4px 12px rgba(0,0,0,0.34); white-space: nowrap; pointer-events: none; }',
      'html body.has-live-cam #hmlPromoTag.is-on, html body.has-compact-mode #hmlPromoTag.is-on, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlPromoTag.is-on { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlPromoTag { top: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 30px); }',
      '#hmlFaqTicker { display: none; position: fixed; top: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 60px) !important; left: 50% !important; transform: translateX(-50%) !important; max-width: calc(100vw - 44px) !important; z-index: 2147483620 !important; padding: 4px 13px !important; border-radius: 999px !important; font-size: 10px !important; font-weight: 700 !important; color: rgba(255,255,255,0.92) !important; background: rgba(22,25,31,0.92) !important; border: 1px solid rgba(255,255,255,0.09) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.34) !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; cursor: pointer !important; }',
      '/* v297: TikTok Live Safe Zone for #hsEdgePeek robot host + bubble */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: calc(max(46px, calc(env(safe-area-inset-top, 42px) + 4px)) + 106px) !important; bottom: auto !important; z-index: 22 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek.is-showing.side-right { transform: translate3d(-16px, 0, 0) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek.is-showing.side-left { transform: translate3d(12px, 0, 0) !important; }',
      '/* v297: Hide Budget, Banding (dormant), and Promo text pill (already have flame promo button) */',
      '#hmlPromoInline, #hmlPromoInline.is-on, #hmlBdgBtn, #hmlBudgetRow, #hmlBudgetRow.is-open, #hmlBudgetMsg, #hmlBudgetMsg.is-on, #hmlCmpBtn, #hmlCalcSummary .hcs-tools, html body.has-live-cam #hmlCalcSummary .hcs-tools, html body.has-compact-mode #hmlCalcSummary .hcs-tools, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-tools { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlFaqTicker { display: none !important; }',
      '#hmlPromoInline { display: none; margin-top: 5px; padding: 3px 9px; border-radius: 999px; font-size: 9.5px; font-weight: 700; color: #FFFFFF; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); width: fit-content; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hmlPromoInline.is-on { display: block; }',
      '#hmlCompareView { display: none; margin-top: 4px; }',
      '#hmlCalcSummary.is-compare .hcs-main-view { display: none !important; }',
      '#hmlCalcSummary.is-compare #hmlCompareView { display: block; }',
      '.hcs-tools { display: none; align-items: center; gap: 6px; margin-top: 7px; padding-top: 7px; border-top: 1px solid rgba(255,255,255,0.08); }',
      'html body.has-live-cam #hmlCalcSummary .hcs-tools, html body.has-compact-mode #hmlCalcSummary .hcs-tools { display: flex; }',
      '.hcs-tbtn { flex: 1 1 0; height: 28px; border-radius: 9px; border: 0; cursor: pointer; font-size: 10.5px; font-weight: 700; color: rgba(255,255,255,0.88); background: rgba(255,255,255,0.10); transition: background-color 0.15s ease; }',
      '.hcs-tbtn:active { background: rgba(255,255,255,0.20); }',
      '.hcs-tbtn.is-on { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; }',
      'html body.has-compact-mode #hmlPamerBtn { display: none; }',
      '#hmlBudgetRow { display: none; flex-direction: column; gap: 6px; margin-top: 7px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.08); }',
      '#hmlBudgetRow.is-open { display: flex; }',
      '.hbdg-lbl { font-size: 9.5px; font-weight: 700; color: rgba(255,255,255,0.72); }',
      '.hbdg-chips { display: flex; gap: 5px; flex-wrap: nowrap; overflow-x: auto; padding-bottom: 1px; }',
      '.hbdg-chip { flex: 1 0 auto; height: 24px; padding: 0 9px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.08); color: #FFFFFF; font-size: 10px; font-weight: 700; cursor: pointer; }',
      '.hbdg-chip:active, .hbdg-chip.is-on { background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); border-color: rgba(255,255,255,0.22); }',
      '.hbdg-inprow { display: flex; align-items: center; gap: 6px; }',
      '#hmlBudgetMsg { font-size: 9.5px; color: rgba(255,255,255,0.82); margin-top: 4px; line-height: 1.35; display: none; }',
      '#hmlBudgetMsg.is-on { display: block; }',
      '#hcmPickBtn { width: 100%; display: flex; align-items: center; gap: 8px; padding: 6px 10px; margin-bottom: 7px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.07); color: #FFFFFF; cursor: pointer; text-align: left; }',
      '#hcmPickThumb { width: 42px; height: 28px; object-fit: contain; flex: 0 0 auto; }',
      '#hcmPickName { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hcmPickTag { font-size: 9.5px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: rgba(255,255,255,0.14); flex: 0 0 auto; }',
      '#hcmPickerGrid { display: none; grid-template-columns: 1fr 1fr; gap: 6px; max-height: 175px; overflow-y: auto; margin-bottom: 7px; padding: 2px; }',
      '#hcmPickerGrid.is-open { display: grid; }',
      '.hcm-pcard { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 6px 5px; border-radius: 11px; border: 1px solid rgba(255,255,255,0.10); background: rgba(255,255,255,0.05); color: #FFFFFF; cursor: pointer; }',
      '.hcm-pcard.is-sel { border-color: #1D1D1F; background: rgba(29,29,31,0.08); }',
      '.hcm-pcard img { width: 64px; height: 38px; object-fit: contain; margin-bottom: 3px; }',
      '.hcm-pcard-n { font-size: 9.5px; font-weight: 800; line-height: 1.2; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.hcm-pcard-p { font-size: 8.5px; color: rgba(255,255,255,0.62); }',
      'html body.is-showcase-mode.has-live-cam #honda-ps-deck { transform: translateY(115%) !important; opacity: 0 !important; pointer-events: none !important; transition: transform 0.28s cubic-bezier(0.22,1,0.36,1), opacity 0.22s ease !important; }',
      '#hmlShowDeckPill { display: none; position: fixed; left: 50%; bottom: max(22px, env(safe-area-inset-bottom, 18px)); transform: translateX(-50%); z-index: 2147483634; height: 36px; padding: 0 18px; border-radius: 999px; border: 0; cursor: pointer; font-size: 12px; font-weight: 800; color: #FFFFFF; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); box-shadow: 0 6px 18px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.18); }',
      'html body.is-showcase-mode.has-live-cam #hmlShowDeckPill { display: none !important; }',
      '#hmlCompareModal { display: none; position: fixed; left: 10px; right: 10px; bottom: max(18px, env(safe-area-inset-bottom, 14px)); z-index: 2147483642; border-radius: 20px; padding: 13px 14px 12px; background: linear-gradient(155deg, #191C22 0%, #0E0F12 100%); color: #FFFFFF; box-shadow: 0 -10px 34px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.12); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; }',
      '#hmlCompareModal.is-open { display: block; }',
      '.hcm-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 9px; }',
      '.hcm-title { font-size: 12.5px; font-weight: 800; }',
      '.hcm-close { width: 28px; height: 28px; border-radius: 999px; border: 0; cursor: pointer; background: rgba(255,255,255,0.12); color: #FFFFFF; font-size: 15px; font-weight: 700; }',
      '.hcm-sel { width: 100%; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.08); color: #FFFFFF; padding: 0 10px; font-size: 11.5px; font-weight: 700; margin-bottom: 9px; }',
      '.hcm-sel option { background: #14161A; color: #FFFFFF; }',
      '.hcm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }',
      '.hcm-col { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 13px; padding: 9px 10px; display: flex; flex-direction: column; align-items: stretch; text-align: left; min-width: 0; }',
      '.hcm-rtop { display: flex; align-items: center; justify-content: space-between; gap: 4px; margin-bottom: 3px; }',
      '.hcm-rpill { font-size: 8.5px; font-weight: 800; padding: 1.5px 6px; border-radius: 999px; color: #FFFFFF; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); flex: 0 0 auto; }',
      '.hcm-rdaily { font-size: 8.5px; color: rgba(255,255,255,0.58); margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.hcm-rgrid { display: grid; grid-template-columns: 1fr; gap: 4px; padding-top: 5px; border-top: 1px solid rgba(255,255,255,0.08); }',
      '.hcm-rlbl { font-size: 7.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: rgba(255,255,255,0.48); }',
      '.hcm-rval { font-size: 10.5px; font-weight: 800; color: rgba(255,255,255,0.92); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.hcm-name { font-size: 10.5px; font-weight: 800; color: rgba(255,255,255,0.88); margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.hcm-price { font-size: 16px; font-weight: 900; color: #FFFFFF; margin-bottom: 2px; }',
      '.hcm-sub { font-size: 9.5px; color: rgba(255,255,255,0.62); line-height: 1.4; }',
      '.hcm-diff { margin-top: 8px; padding-top: 7px; border-top: 1px solid rgba(255,255,255,0.10); font-size: 10.5px; font-weight: 700; color: rgba(255,255,255,0.86); text-align: center; }',
      'html body.hml-is-open #hmlPromoTag, html body.hml-is-open #hmlFaqTicker, html body.hml-is-open #hmlShowDeckPill, html body.hml-is-open #hmlCompareModal { opacity: 0 !important; pointer-events: none !important; }',

      /* ---- Mode: Kalkulator Ringkas ---- */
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
      'html body.has-compact-mode #iosDealerBar, html body.has-compact-mode #honda-qa-strip,',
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
      'html body.has-compact-mode.has-ps-deck .header { min-height: calc(max(44px, calc(env(safe-area-inset-top, 40px) + 4px)) + 28px) !important; height: calc(max(44px, calc(env(safe-area-inset-top, 40px) + 4px)) + 28px) !important; padding: 0 !important; background: #0E0F12 !important; box-shadow: none !important; border-bottom: 0 !important; }',
      'html body.has-compact-mode #openPicker #motorName, html body.has-compact-mode .hs-stage-head { margin-top: 26px !important; margin-bottom: -14px !important; position: relative !important; z-index: 16 !important; }',
      'html body.has-compact-mode .hs-watermark { top: 24px !important; opacity: 0.42 !important; }',
      '/* Slim WA Bio bar directly under cicilan card in Live Kamera */',
      '#hlcWaUnderCalc { display: none; order: 3 !important; flex: 0 0 auto !important; width: calc(100% - 20px); margin: 0 10px 6px; padding: 6px 11px; border-radius: 12px; background: rgba(16,19,26,0.92); border: 1px solid rgba(255,255,255,0.16); box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 4px 12px rgba(0,0,0,0.38); align-items: center; justify-content: space-between; gap: 8px; box-sizing: border-box; position: relative; z-index: 18; }',
      'html body.has-live-cam.has-ps-deck #hlcWaUnderCalc { display: flex !important; }',
      '#hlcWaUnderCalc .hwc-l { min-width: 0; display: flex; flex-direction: column; gap: 1px; }',
      '#hlcWaUnderCalc .hwc-t { font-size: 10.5px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hlcWaUnderCalc .hwc-s { font-size: 9px; font-weight: 600; color: rgba(255,255,255,0.68); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hlcWaUnderCalc .hwc-b { flex-shrink: 0; padding: 5px 10px; border-radius: 999px; background: #16A34A; color: #fff; font-size: 10px; font-weight: 800; box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 2px 6px rgba(0,0,0,0.25); }',
      /* ---- v307: iPhone / iOS Safari Safe Zone & Viewport Fit (Android 100% Untouched) ---- */
      'html.is-ios { background-color: #0E0F12 !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam)::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: max(58px, calc(env(safe-area-inset-top, 59px) + 4px)); background: #0E0F12; z-index: 2147483630; pointer-events: none; }',
      'html.is-ios body.has-ps-deck #hmlModeBackBtn { top: max(68px, calc(env(safe-area-inset-top, 59px) + 14px)) !important; z-index: 2147483645 !important; }',
      'html.is-ios body.has-compact-mode #hmlCompactTitle { top: max(66px, calc(env(safe-area-inset-top, 59px) + 8px)) !important; z-index: 2147483635 !important; }',
      'html.is-ios body.has-live-cam #hlcTopBar, html.is-ios body.has-live-cam #hmlCamTopBar { top: 0 !important; height: calc(max(66px, calc(env(safe-area-inset-top, 59px) + 8px)) + 36px) !important; padding-top: max(66px, calc(env(safe-area-inset-top, 59px) + 8px)) !important; z-index: 2147483638 !important; }',
      'html.is-ios body.has-live-cam .hlc-badge { top: calc(max(66px, calc(env(safe-area-inset-top, 59px) + 8px)) + 40px) !important; }',
      'html.is-ios body.has-compact-mode.has-ps-deck .header { min-height: calc(max(66px, calc(env(safe-area-inset-top, 59px) + 8px)) + 28px) !important; height: calc(max(66px, calc(env(safe-area-inset-top, 59px) + 8px)) + 28px) !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main { padding-top: max(74px, calc(env(safe-area-inset-top, 59px) + 16px)) !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage { height: clamp(128px, 16.5dvh, 162px) !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck { padding-bottom: max(16px, env(safe-area-inset-bottom, 16px)) !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-ctrl { padding: 3px 10px 4px !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { gap: 4px !important; margin: 0 auto 2px !important; padding: 5px 9px 6px !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a { padding: 4px 8px 4px 9px !important; } html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a-txt { font-size: 10px !important; -webkit-line-clamp: 2 !important; line-height: 1.24 !important; }',
      'html.is-ios body.has-ps-deck #honda-ps-deck .psd-grab-row { padding: 2px 0 1px !important; }',
      'html.is-ios body.has-ps-deck #honda-ps-deck .psd-label-row { margin-bottom: 3px !important; }',
      'html.is-ios body.has-ps-deck #honda-ps-deck .psd-picker-row, html.is-ios body.has-ps-deck #honda-ps-deck .psd-tenor-row, html.is-ios body.has-ps-deck #honda-ps-deck .psd-slider-row { margin-bottom: 4px !important; }',
      'html.is-ios body.has-compact-mode.has-ps-deck #honda-ps-deck { padding-bottom: max(16px, env(safe-area-inset-bottom, 16px)) !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary { padding: 7px 12px 6px !important; }',
      'html.is-ios body.has-live-cam.has-ps-deck #hlcWaUnderCalc { padding: 5px 10px !important; margin-bottom: 4px !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #iosDealerBar { padding: 5px 9px !important; }',

      'html body.has-compact-mode.has-ps-deck .main { padding-top: 0 !important; padding-bottom: 292px !important; }',
      'html body.has-compact-mode.has-ps-deck.is-deck-collapsed .main { padding-bottom: 72px !important; }',
      'html body.has-compact-mode.has-ps-deck .main .stack { margin-top: 0 !important; padding-top: 0 !important; gap: 5px !important; }',
      'html body.has-compact-mode.has-ps-deck .main .stack > #openPicker { justify-content: flex-end !important; gap: 4px !important; padding-top: 8px !important; padding-bottom: 10px !important; }',
      'html body.has-compact-mode.has-ps-deck .hs-bike-stage { height: clamp(118px, 15.5dvh, 148px) !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary { padding: 9px 12px 8px !important; margin: 0 10px 4px !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-cicil { font-size: 22px !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-daily { margin-bottom: 4px !important; font-size: 9.5px !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-grid { padding: 5px 0 !important; gap: 6px !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-dp-row { margin-top: 6px !important; gap: 6px !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-dp-input, html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-dp-apply { height: 32px !important; }',
      'html body.has-compact-mode.has-ps-deck #hmlCalcSummary .hcs-tools { margin-top: 6px !important; padding-top: 6px !important; }',
      'html body.has-compact-mode.has-ps-deck #honda-ps-deck { padding: 8px 10px max(16px, env(safe-area-inset-bottom, 14px)) !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-slide-ctrl { gap: 8px !important; padding: 6px 8px 4px !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-sliders { gap: 8px !important; }',
      'html body.has-compact-mode.has-ps-deck .psd-sbox { padding: 9px 12px !important; }',

      '#hmlCalcSummary { display: none; order: 2 !important; margin: 0 12px 6px; padding: 14px 14px 12px; border-radius: 20px; background: linear-gradient(155deg, #16181E 0%, #0E0F12 100%); color: #FFFFFF; box-shadow: 0 10px 26px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.10); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; }',
      'html body.has-compact-mode #hmlCalcSummary { display: block; }',
      '.hcs-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }',
      '.hcs-motor-wrap { display: flex; align-items: center; gap: 6px; min-width: 0; }',
      '.hcs-motor { font-size: 13px; font-weight: 800; color: rgba(255,255,255,0.94); letter-spacing: -0.015em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.hcs-specs { display: none; align-items: center; gap: 4px; }',
      '.hcs-spec-pill { padding: 1.5px 6px; border-radius: 999px; font-size: 8.5px; font-weight: 800; letter-spacing: 0.03em; color: rgba(255,255,255,0.88); background: rgba(255,255,255,0.12); white-space: nowrap; }',
      '.hcs-tenor-pill { flex: 0 0 auto; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 800; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; }',
      '.hcs-hero { display: flex; align-items: center; flex-wrap: nowrap; gap: 7px; margin-bottom: 2px; }',
      '.hcs-hero .hcs-tenor-pill { margin-left: 2px; align-self: center; }',
      '#hcsStatusInline { display: none; align-items: center; gap: 4px; font-size: 9.5px; font-weight: 800; padding: 2.5px 9px; border-radius: 999px; white-space: nowrap; flex: 0 0 auto; background: rgba(18,140,74,0.22); border: 1px solid rgba(52,211,153,0.42); color: #86EFAC; }',
      '#hcsStatusInline::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #22C55E; flex: 0 0 auto; }',
      '#hcsStatusInline.is-inden { background: rgba(180,83,9,0.26); border-color: rgba(251,191,36,0.46); color: #FDE68A; }',
      '#hcsStatusInline.is-inden::before { background: #F59E0B; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hcsStatusInline { display: inline-flex !important; }',
      '.hcs-cicil { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; color: #FFFFFF; line-height: 1.1; }',
      '.hcs-per { font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.58); }',
      '.hcs-daily { font-size: 10.5px; font-weight: 600; color: rgba(255,255,255,0.68); margin-bottom: 10px; }',
      '.hcs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px 0; border-top: 1px solid rgba(255,255,255,0.10); border-bottom: 1px solid rgba(255,255,255,0.10); }',
      '.hcs-cell-lbl { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: rgba(255,255,255,0.48); margin-bottom: 3px; }',
      '.hcs-cell-val { font-size: 12px; font-weight: 800; color: #FFFFFF; line-height: 1.15; }',
      '.hcs-cell-sub { font-size: 9.5px; font-weight: 600; color: rgba(255,255,255,0.52); margin-top: 1px; }',
      '.hcs-dp-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; }',
      '.hcs-dp-input { flex: 1 1 auto; min-width: 0; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.08); color: #FFFFFF; padding: 0 11px; font-size: 12px; font-weight: 700; outline: none; }',
      '.hcs-dp-input::placeholder { color: rgba(255,255,255,0.42); font-weight: 500; }',
      '.hcs-dp-apply { flex: 0 0 auto; height: 34px; padding: 0 14px; border-radius: 10px; border: 0; cursor: pointer; background: linear-gradient(145deg, #1E90FF 0%, #007AFF 100%); color: #FFFFFF; font-size: 11.5px; font-weight: 800; }',
      '.hcs-dp-apply:active { transform: scale(0.96); }',
      /* ==== v501: Editorial Borderless x Apple iOS 27 Polish (Live Biasa ONLY) ==== */
      '#hmlStageStatusPill { display: none; }',
      'html:has(body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode)), html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) { background: #FFFFFF !important; background-color: #FFFFFF !important; color: #1D1D1F !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { position: relative !important; width: 100% !important; height: auto !important; min-height: 0 !important; background: #F4F5F7 !important; border: 0 !important; box-shadow: none !important; margin: 0 !important; padding: max(54px, calc(env(safe-area-inset-top, 42px) + 12px)) 16px 4px !important; z-index: 25 !important; display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important; overflow: visible !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { padding-top: max(64px, calc(env(safe-area-inset-top, 48px) + 14px)) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand { flex: 0 0 auto !important; width: auto !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { margin-top: 0 !important; width: fit-content !important; flex: 0 0 auto !important; height: 28px !important; padding: 4px 11px !important; border-radius: 999px !important; background: rgba(255,255,255,0.88) !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 2px 8px rgba(15,23,42,0.06), inset 0 1px 0 rgba(255,255,255,0.95) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo img { height: 18px !important; width: auto !important; filter: brightness(0) saturate(100%) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .theme-toggle { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill { display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 5px !important; width: fit-content !important; max-width: max-content !important; min-width: 0 !important; flex: 0 0 auto !important; margin-left: auto !important; height: 28px !important; padding: 0 12px !important; border-radius: 999px !important; background: rgba(255,255,255,0.88) !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 2px 8px rgba(15,23,42,0.06), inset 0 1px 0 rgba(255,255,255,0.95) !important; color: #166534 !important; font-size: 11px !important; font-weight: 700 !important; letter-spacing: -0.01em !important; white-space: nowrap !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill::before { content: ""; width: 6px !important; height: 6px !important; border-radius: 50% !important; background: #22C55E !important; flex-shrink: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill.is-inden { color: #92400E !important; background: rgba(255,251,235,0.92) !important; border-color: rgba(217,119,6,0.20) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill.is-inden::before { background: #F59E0B !important; }',
      /* Full-height flex column so white WA section reaches #honda-ps-deck with ZERO dead gray gap */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main { display: flex !important; flex-direction: column !important; min-height: calc(100dvh - 102px) !important; padding: 0 0 264px 0 !important; max-width: 100vw !important; overflow-x: hidden !important; background: #F4F5F7 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-bottom: 68px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack { flex: 1 1 auto !important; display: flex !important; flex-direction: column !important; gap: 0 !important; width: 100% !important; background: #F4F5F7 !important; margin: 0 !important; padding: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker { position: relative !important; flex: 0 0 auto !important; width: 100% !important; height: clamp(190px, 23.5dvh, 224px) !important; min-height: clamp(190px, 23.5dvh, 224px) !important; border-radius: 0 !important; padding: 0 12px 6px !important; background: #F4F5F7 !important; margin: 0 !important; border: 0 !important; box-shadow: none !important; overflow: visible !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-watermark { display: none !important; opacity: 0 !important; pointer-events: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage { height: clamp(168px, 21dvh, 204px) !important; margin: 0 !important; overflow: visible !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-img { transform: scale(1.06) !important; transform-origin: center bottom !important; filter: drop-shadow(0 14px 20px rgba(15,23,42,0.18)) contrast(1.02) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hml-stage-left-badges { position: absolute !important; left: auto !important; right: 14px !important; top: auto !important; bottom: 10px !important; z-index: 20 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlUnitYearBadge { padding: 3px 10px !important; font-size: 9px !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #1D1D1F !important; background: rgba(255,255,255,0.88) !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 2px 8px rgba(15,23,42,0.06), inset 0 1px 0 rgba(255,255,255,0.95) !important; }',
      /* Robot buddy + light frosted bubble positioned safely below lowered header */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: calc(max(66px, calc(env(safe-area-inset-top, 46px) + 20px)) + 42px) !important; z-index: 24 !important; }',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: calc(max(72px, calc(env(safe-area-inset-top, 52px) + 20px)) + 42px) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek .hs-peek-bubble, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek [class*="bub"], html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek [class*="msg"], html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek [class*="tip"], html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-stickman-bubble { background: rgba(255,255,255,0.92) !important; color: #1D1D1F !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 3px 12px rgba(15,23,42,0.08), inset 0 1px 0 rgba(255,255,255,0.95) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek [class*="bub"] *, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek [class*="msg"] * { color: #1D1D1F !important; }',
      /* Editorial Borderless #hmlCalcSummary with EXACT pixel-aligned DP BAYAR & CASH OTR */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary { flex: 0 0 auto !important; width: 100% !important; margin: 0 !important; padding: 13px 16px 11px !important; border-radius: 0 !important; background: #FFFFFF !important; border: 0 !important; border-top: 1px solid rgba(15,23,42,0.05) !important; border-bottom: 1px solid #ECECEE !important; box-shadow: none !important; color: #1D1D1F !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-main-view { display: grid !important; grid-template-columns: minmax(0, 1fr) auto !important; column-gap: 10px !important; row-gap: 2px !important; align-items: baseline !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-top,',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-motor-wrap,',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-mid-row,',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-mid-left,',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-specs-right { display: contents !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsStatusInline { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsMotor { grid-column: 1 !important; grid-row: 1 !important; font-size: 16.5px !important; font-weight: 800 !important; letter-spacing: -0.02em !important; color: #1D1D1F !important; line-height: 1.2 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-hero { display: contents !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil { grid-column: 2 !important; grid-row: 1 !important; justify-self: end !important; font-size: 19px !important; font-weight: 800 !important; letter-spacing: -0.025em !important; color: #1D1D1F !important; font-variant-numeric: tabular-nums !important; white-space: nowrap !important; line-height: 1.2 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDaily { grid-column: 1 !important; grid-row: 2 !important; font-size: 11px !important; font-weight: 500 !important; color: #6E6E73 !important; margin: 0 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; font-variant-numeric: tabular-nums !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-per { display: none !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsTenor { grid-column: 2 !important; grid-row: 2 !important; justify-self: end !important; background: transparent !important; color: #6E6E73 !important; padding: 0 !important; border-radius: 0 !important; font-size: 11px !important; font-weight: 600 !important; letter-spacing: -0.01em !important; white-space: nowrap !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsTenor::before { content: "/ bln · "; color: #8E8E93 !important; font-weight: 500 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs { grid-column: 1 / -1 !important; grid-row: 3 !important; display: flex !important; flex-wrap: nowrap !important; justify-content: flex-start !important; gap: 0 !important; max-width: none !important; padding: 1px 0 6px !important; font-size: 11px !important; font-weight: 500 !important; color: #8E8E93 !important; overflow: hidden !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs .hcs-spec-pill { background: transparent !important; border: 0 !important; padding: 0 !important; border-radius: 0 !important; color: #8E8E93 !important; font-size: 11px !important; font-weight: 500 !important; letter-spacing: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs .hcs-spec-pill + .hcs-spec-pill::before { content: " · "; color: #C7C7CC !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid { grid-column: 1 / -1 !important; grid-row: 4 !important; display: grid !important; grid-template-columns: 1fr 1fr !important; align-items: start !important; gap: 12px !important; padding: 10px 0 0 !important; border-top: 1px solid #ECECEE !important; border-bottom: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-lbl-row { display: inline-flex !important; align-items: center !important; gap: 5px !important; min-height: 15px !important; height: 15px !important; margin: 0 0 2px !important; padding: 0 !important; line-height: 1 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-lbl { display: inline-flex !important; align-items: center !important; font-size: 9px !important; font-weight: 700 !important; letter-spacing: 0.06em !important; color: #8E8E93 !important; min-height: 15px !important; height: 15px !important; margin: 0 0 2px !important; line-height: 1 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-lbl-row .hcs-cell-lbl { margin: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-val { font-size: 14.5px !important; font-weight: 800 !important; color: #1D1D1F !important; letter-spacing: -0.02em !important; font-variant-numeric: tabular-nums !important; line-height: 1.15 !important; min-height: 18px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-otr-strike { color: #8E8E93 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-otr-save { color: #166534 !important; background: rgba(22,163,74,0.12) !important; border-color: rgba(22,163,74,0.28) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-lbl-row #hmlPromoAnimPill { background: rgba(255,59,48,0.12) !important; border-color: rgba(255,59,48,0.34) !important; color: #D70015 !important; }',
      /* Extended seamless white Dion bar + QA/WA strip touching #honda-ps-deck flush */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard { flex: 0 0 auto !important; width: 100% !important; margin: 0 !important; padding: 12px 16px 8px !important; border-radius: 0 !important; border-bottom: 0 !important; box-shadow: none !important; background: #FFFFFF !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { flex: 1 1 auto !important; display: flex !important; flex-direction: column !important; justify-content: flex-start !important; gap: 8px !important; width: 100% !important; margin: 0 !important; padding: 6px 16px 26px !important; border-radius: 0 !important; box-shadow: none !important; background: #FFFFFF !important; min-height: 150px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-top { background: transparent !important; box-shadow: none !important; padding: 2px 0 !important; border-radius: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a { background: #F2F2F7 !important; border: 0 !important; box-shadow: none !important; border-radius: 14px 4px 14px 14px !important; padding: 9px 12px !important; }',
      /* Unified bottom panel (Kontrol & Komen) docked flush against white WA strip */
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck { background: #F5F5F7 !important; border-top: 1px solid rgba(15,23,42,0.08) !important; border-radius: 24px 24px 0 0 !important; box-shadow: 0 -6px 22px rgba(15,23,42,0.06) !important; padding-bottom: max(12px, env(safe-area-inset-bottom, 12px)) !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slides-vp { min-height: 238px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-inbox { min-height: 238px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-inbox-inner { min-height: 230px !important; }'
    ].join('\n');

    var style = document.createElement('style');
    style.id = 'honda-mode-launcher-css';
    style.textContent = css;
    document.head.appendChild(style);
  }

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
    function t(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }
    var pSt = (window.__isPromoActive && typeof window.__getHondaPromoState === 'function') ? window.__getHondaPromoState() : null;
    var finalCicil = (pSt && pSt.eligible && !pSt.isCash && pSt.newCicilan > 0) ? pSt.newCicilan : cicilNum;
    var finalDp = (pSt && pSt.eligible && !pSt.isCash) ? pSt.newDp : dpNum;
    var hasPotTenor = !!(pSt && pSt.eligible && !pSt.isCash && pSt.potTenor > 0 && pSt.newTenor > 0);
    t('hcsMotor', motorName);
    var hcsTenorEl = document.getElementById('hcsTenor');
    if (hcsTenorEl) {
      if (hasPotTenor) {
        hcsTenorEl.innerHTML = '<s class="hcs-tenor-strike">' + pSt.tenor + '</s>' + pSt.newTenor + ' bln';
      } else {
        hcsTenorEl.textContent = tenorNum ? (tenorNum + ' bln') : tenorRaw;
      }
    }
    t('hcsCicil', finalCicil ? formatRp(finalCicil) : resValRaw);
    t('hcsDaily', finalCicil ? ('Setara ' + formatRp(Math.round(finalCicil / 30)) + ' / hari') : '—');
    var dpLblEl = document.getElementById('hcsDpLbl');
    if (dpLblEl) dpLblEl.textContent = (pSt && pSt.eligible && !pSt.isCash) ? 'DP' : 'DP Bayar';
    var otrLblEl = document.getElementById('hcsOtrLbl');
    var otrEl = document.getElementById('hcsOtr');
    var showCashPromo = !!(pSt && pSt.eligible && pSt.cashDiscount > 0 && pSt.trueOtr > 0 && pSt.netOtr > 0);
    var saveLbl = showCashPromo ? (pSt.cashDiscount >= 1000000 ? ((pSt.cashDiscount / 1000000).toFixed(pSt.cashDiscount % 1000000 === 0 ? 0 : 1).replace('.', ',') + 'jt') : (Math.round(pSt.cashDiscount / 1000) + 'rb')) : '';
    if (otrLblEl) {
      otrLblEl.innerHTML = showCashPromo ? ('Cash Promo<span class="hcs-otr-save">-' + saveLbl + '</span>') : 'Cash OTR';
    }
    if (otrEl) {
      if (showCashPromo) {
        otrEl.innerHTML = '<s class="hcs-otr-strike">' + formatRp(pSt.trueOtr) + '</s>' + formatRp(pSt.netOtr);
      } else {
        otrEl.textContent = otrNum ? formatRp(otrNum) : otrRaw;
      }
    }
    var motorKeyUpper = String(motorName || '').trim().toUpperCase();
    var ruleDpRoot = (window.PROMO_RULES && (window.PROMO_RULES[motorName] || window.PROMO_RULES[motorKeyUpper])) || null;
    var ruleDpObj = (ruleDpRoot && ruleDpRoot.promos) ? ruleDpRoot.promos[String(tenorNum)] : null;
    var subDpAmt = Number((pSt && (pSt.subsidiDp || pSt.dpSubsidi || pSt.dpDiscount || pSt.discountDp)) || (ruleDpObj && ruleDpObj.subsidiDp) || 0);
    var rawOrigDp = Number((pSt && (pSt.trueDp || pSt.origDp || pSt.oldDp || pSt.baseDp || pSt.dp)) || 0);
    var origDp = (rawOrigDp > finalDp) ? rawOrigDp : ((dpNum > finalDp) ? dpNum : ((subDpAmt > 0 && finalDp > 0) ? (finalDp + subDpAmt) : 0));
    var hasDpPromo = !!(pSt && pSt.eligible && !pSt.isCash && finalDp > 0 && origDp > finalDp);
    var dpDiff = hasDpPromo ? (origDp - finalDp) : 0;
    var dpSaveLbl = hasDpPromo ? (dpDiff >= 1000000 ? ((dpDiff / 1000000).toFixed(dpDiff % 1000000 === 0 ? 0 : 1).replace('.', ',') + 'jt') : (Math.round(dpDiff / 1000) + 'rb')) : '';
    var hcsDpEl = document.getElementById('hcsDp');
    if (hcsDpEl) {
      hcsDpEl.textContent = finalDp ? formatRp(finalDp) : dpValRaw;
      var promoRow = document.getElementById('hcsDpPromoRow');
      if (!promoRow && hcsDpEl.parentNode) {
        promoRow = document.createElement('div');
        promoRow.id = 'hcsDpPromoRow';
        promoRow.className = 'hcs-dp-strike-row';
        hcsDpEl.parentNode.insertBefore(promoRow, hcsDpEl.nextSibling);
      }
      if (promoRow) {
        if (hasDpPromo) {
          promoRow.innerHTML = '<s class="hcs-dp-strike">' + formatRp(origDp) + '</s><span class="hcs-dp-save">-' + dpSaveLbl + '</span>';
          promoRow.style.display = 'flex';
        } else {
          promoRow.innerHTML = '';
          promoRow.style.display = 'none';
        }
      }
    }
    // Sinkronkan potongan tenor (29->28, 23->22) di chip tenor bawah saat promo aktif
    try {
      var ruleNow = (window.__isPromoActive && window.PROMO_RULES && window.PROMO_RULES[motorName]) ? window.PROMO_RULES[motorName] : null;
      document.querySelectorAll('#honda-ps-deck .psd-tenor').forEach(function (btn) {
        var bt = parseInt(btn.getAttribute('data-tenor') || btn.textContent.replace(/[^\d]/g, ''), 10) || 0;
        if (!bt) return;
        if (!btn.getAttribute('data-tenor')) btn.setAttribute('data-tenor', String(bt));
        var ptObj = (ruleNow && ruleNow.promos && ruleNow.promos[String(bt)]) ? ruleNow.promos[String(bt)] : null;
        var pt = (ptObj && ptObj.potonganTenor > 0) ? ptObj.potonganTenor : 0;
        if (pt > 0) {
          btn.innerHTML = '<span><s class="psd-tenor-strike">' + bt + '</s>' + (bt - pt) + '</span><small>bln</small>';
        } else {
          btn.innerHTML = bt + '<small>bln</small>';
        }
      });
    } catch (eT) {}
    var pPill = document.getElementById('hmlPromoAnimPill');
    var pTxt = document.getElementById('hpaText');
    if (pPill && pTxt) {
      if (pSt && pSt.eligible) {
        pTxt.textContent = pSt.isCash ? 'PROMO CASH' : 'PROMO';
        pPill.classList.add('is-active');
      } else {
        pPill.classList.remove('is-active');
      }
    }
    var fb = document.getElementById('psdFlamePromoBtn');
    if (fb) fb.classList.toggle('is-promo-armed', !!window.__isPromoArmed);
    t('hcsDpPct', (otrNum > 0 && dpNum > 0) ? (Math.round((dpNum / otrNum) * 100) + '% dari OTR') : '');
    t('hcsTotal', (cicilNum > 0 && tenorNum > 0) ? formatRp(dpNum + (cicilNum * tenorNum)) : '—');
    var stSrc = document.getElementById('hsStatusBadge');
    var stDst = document.getElementById('hcsStatusInline');
    if (stSrc && stDst) {
      var stTxt = (stSrc.textContent || 'Ready Stok').replace(/^[●•\s]+/, '').trim() || 'Ready Stok';
      stDst.textContent = stTxt;
      stDst.classList.toggle('is-inden', /inden/i.test(stTxt));
      var stTop = document.getElementById('hmlStageStatusPill');
      if (stTop) {
        var shortSt = stTxt.replace(/Est\.\s*/i, '').replace(/Minggu/i, 'mgg').trim();
        stTop.textContent = shortSt;
        stTop.classList.toggle('is-inden', /inden/i.test(stTxt));
      }
    }
    var spEl = document.getElementById('hcsSpecs');
    if (spEl) {
      var chips = [];
      document.querySelectorAll('.hs-specs-row .hs-vchip').forEach(function (c) {
        var txt = (c.textContent || '').trim();
        if (txt && chips.length < 4) chips.push(txt);
      });
      spEl.innerHTML = chips.map(function (c) {
        return '<span class="hcs-spec-pill">' + c.replace(/</g, '&lt;') + '</span>';
      }).join('');
    }
    var pi = document.getElementById('hmlPromoInline');
    if (pi) {
      var pr = (window.PROMO_RULES || {})[motorName];
      var minTrig = pr && pr.triggerDpMin ? pr.triggerDpMin : 0;
      if (pr && dpNum >= minTrig) {
        var cashTxt = pr.cashDiscount ? ('Diskon Cash ' + formatRp(pr.cashDiscount)) : 'Promo Khusus';
        var tp = tenorNum && pr.promos ? pr.promos[String(tenorNum)] : null;
        var extra = (tp && tp.diskonCicilan) ? (' · Pot. Angsuran ' + formatRp(tp.diskonCicilan)) : (tp && tp.subsidiDp ? (' · Sub. DP ' + formatRp(tp.subsidiDp)) : '');
        pi.textContent = 'Promo ' + cashTxt + extra;
        pi.classList.add('is-on');
      } else if (pr && dpNum > 0 && dpNum < minTrig) {
        pi.textContent = 'Promo aktif mulai DP ' + formatRp(minTrig);
        pi.classList.add('is-on');
      } else {
        pi.classList.remove('is-on');
      }
    }
    if (box.classList.contains('is-compare')) {
      var selNow = document.getElementById('hcmSelect');
      if (selNow && selNow.value) selNow.dispatchEvent(new Event('change'));
    }
  }

  function applyTypedDp() {
    var inp = document.getElementById('hcsDpInput');
    if (!inp) return;
    var target = parseUserDpInput(inp.value);
    if (!target) return;
    var motorNm = ((document.getElementById('motorName') || {}).textContent || '').trim();
    var uObj = (window.DATA_MOTOR || {})[motorNm];
    var min15 = uObj && uObj.harga ? Math.ceil(uObj.harga * 0.15) : 0;
    if (min15 && target < min15) target = min15;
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
      var diff = Math.abs(parseRupiahDigits(dpLbl.textContent) - target);
      if (diff < bestDiff) { bestDiff = diff; bestIdx = i; }
      if (diff === 0) break;
    }
    slider.value = String(bestIdx);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    inp.blur();
    inp.value = '';
    syncCalcSummary();
  }

  function getMotorHeroImg(name) {
    var n = String(name || '');
    var rules = [
      [/beat.*street/i, 'hero-beat-street.png?v=299'],
      [/beat.*(smart\s*key|\bsk\b)/i, 'hero-beat-sk.png?v=299'],
      [/beat.*iss/i, 'hero-beat-iss.png?v=299'],
      [/beat/i, 'hero-beat-cbs.png?v=299'],
      [/genio.*iss/i, 'hero-genio-iss.png?v=299'],
      [/genio/i, 'hero-genio-cbs.png?v=299'],
      [/scoopy.*(fashion|energetic)/i, 'hero-scoopy-fashion.png?v=299'],
      [/scoopy/i, 'hero-scoopy-ps.png?v=299'],
      [/vario.*street/i, 'hero-vario-street.png?v=299'],
      [/vario.*125.*iss/i, 'hero-vario-iss.png?v=299'],
      [/vario.*125/i, 'hero-vario-125.png?v=299'],
      [/vario.*nitro/i, 'hero-vario-evo-nitro.png?v=299'],
      [/vario.*160.*abs/i, 'hero-vario-evo-abs.png?v=299'],
      [/vario.*160/i, 'hero-vario-evo-cbs.png?v=299'],
      [/stylo.*cbs/i, 'hero-stylo-cbs.png?v=299'],
      [/stylo.*\bse\b/i, 'hero-stylo-se.png?v=299'],
      [/stylo/i, 'hero-stylo-160.png?v=299'],
      [/pcx.*road\s*sync/i, 'hero-pcx-roadsync.png?v=299'],
      [/pcx.*cbs/i, 'hero-pcx-cbs.png?v=299'],
      [/pcx/i, 'hero-pcx-160.png?v=299'],
      [/adv.*road\s*sync/i, 'hero-adv-roadsync.png?v=299'],
      [/adv.*cbs/i, 'hero-adv-cbs.png?v=299'],
      [/adv/i, 'hero-adv-abs.png?v=299']
    ];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i][0].test(n)) return rules[i][1];
    }
    return 'logo-honda-wing.png?v=535';
  }

  function findSiblingUnit(curName) {
    var db = window.DATA_MOTOR || {};
    var keys = Object.keys(db);
    if (!keys.length) return curName;
    var base = String(curName || '').replace(/\b(ABS|CBS|SE|ISS|STREET|ROADSYNC|NITRO|STD|SW|CW|DX|DELUXE|SMART KEY|FASHION|PRESTIGE|STYLISH)\b/gi, '').replace(/\s+/g, ' ').trim().toLowerCase();
    var parts = base.split(' ').filter(Boolean);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] === curName) continue;
      var low = keys[i].toLowerCase();
      if (parts.length && low.indexOf(parts[0]) >= 0 && (parts.length < 2 || low.indexOf(parts[1]) >= 0)) {
        return keys[i];
      }
    }
    for (var j = 0; j < keys.length; j++) { if (keys[j] !== curName) return keys[j]; }
    return curName;
  }

  function initCreativeTools() {
    if (document.getElementById('hmlPromoTag')) return;
    var pt = document.createElement('div');
    pt.id = 'hmlPromoTag';
    document.body.appendChild(pt);

    var faqs = [
      'Daya Motor Cibiru · Free ongkir BDG',
      'Bantu proses ACC · Info lengkap di WA',
      'Tukar tambah? WA foto & tahun motor',
      'Rincian DP & promo dijelaskan di WA'
    ];
    var faqIdx = 0;
    var ft = document.createElement('div');
    ft.id = 'hmlFaqTicker';
    ft.textContent = faqs[0];
    ft.addEventListener('click', function () {
      faqIdx = (faqIdx + 1) % faqs.length;
      ft.textContent = faqs[faqIdx];
    });
    document.body.appendChild(ft);
    var liveNmUntil = 0;
    window.addEventListener('honda:nm-comment', function (ev) {
      var d = ev && ev.detail;
      if (!d || !d.text) return;
      ft.textContent = '@' + (d.user || 'penonton') + ': ' + d.text;
      liveNmUntil = Date.now() + 9500;
    });
    setInterval(function () {
      if (!document.body.classList.contains('has-ps-deck') || document.body.classList.contains('has-live-cam') || document.body.classList.contains('has-compact-mode')) return;
      if (Date.now() < liveNmUntil) return;
      faqIdx = (faqIdx + 1) % faqs.length;
      ft.textContent = faqs[faqIdx];
    }, 6500);

    var pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'hmlShowDeckPill';
    pill.textContent = '‹ Tampilkan Kontrol';
    pill.addEventListener('click', function () { document.body.classList.remove('is-showcase-mode'); });
    document.body.appendChild(pill);

    var box = document.getElementById('hmlCalcSummary');
    var cmpBtn = document.getElementById('hmlCmpBtn');

    function minEntry15(u, tenorKey) {
      var otr = u.harga || 0;
      var min15 = Math.ceil(otr * 0.15);
      var dps = Object.keys(u.tabel || {}).map(Number).sort(function (x, y) { return x - y; });
      var chosen = dps.find(function (d) { return d >= min15; });
      if (chosen === undefined) chosen = dps[dps.length - 1] || 0;
      var row = (u.tabel || {})[String(chosen)] || {};
      var cic = row[tenorKey] || row[Object.keys(row)[0]] || 0;
      return { dp: chosen, cic: cic, otr: otr };
    }

    function renderCompare(targetName) {
      var db = window.DATA_MOTOR || {};
      var curName = ((document.getElementById('motorName') || {}).textContent || '').trim();
      var tenorRaw = ((document.getElementById('resultTenor') || {}).textContent || '35').replace(/[^\d]/g, '') || '35';
      var a = db[curName];
      var b = db[targetName];
      var grid = document.getElementById('hcmGrid');
      var diff = document.getElementById('hcmDiff');
      if (!a || !b || !grid || !diff) return;
      var ma = minEntry15(a, tenorRaw), mb = minEntry15(b, tenorRaw);
      var imgA = getMotorHeroImg(curName);
      var imgB = getMotorHeroImg(targetName);
      var dailyA = Math.round((ma.cic || 0) / 30);
      var dailyB = Math.round((mb.cic || 0) / 30);
      function makeCol(nm, m, dly) {
        return '<div class="hcm-col">' +
          '<div class="hcm-rtop"><div class="hcm-name" style="margin:0;flex:1;min-width:0;">' + nm.replace(/</g, '&lt;') + '</div><span class="hcm-rpill">' + tenorRaw + ' bln</span></div>' +
          '<div class="hcm-price" style="font-size:16px;line-height:1.15;margin:1px 0;">' + formatRp(m.cic) + '<span style="font-size:9px;font-weight:600;color:rgba(255,255,255,0.62);"> /bln</span></div>' +
          '<div class="hcm-rdaily">Setara ' + formatRp(dly) + ' / hari</div>' +
          '<div class="hcm-rgrid">' +
          '  <div><div class="hcm-rlbl">Cash OTR</div><div class="hcm-rval">' + formatRp(m.otr) + '</div></div>' +
          '  <div><div class="hcm-rlbl">DP Bayar (≥15%)</div><div class="hcm-rval">' + formatRp(m.dp) + '</div></div>' +
          '</div></div>';
      }
      grid.innerHTML = makeCol(curName, ma, dailyA) + makeCol(targetName, mb, dailyB);
      var stage = document.querySelector('.hs-bike-stage');
      if (stage) {
        var cs = document.getElementById('hmlCompareStage');
        if (!cs) {
          cs = document.createElement('div');
          cs.id = 'hmlCompareStage';
          stage.appendChild(cs);
        }
        cs.innerHTML =
          '<div class="hcs2-slot"><img class="hcs2-img" src="' + imgA + '" alt="" onerror="this.src=\'logo-honda-wing.png?v=535\'"><div class="hcs2-lbl">' + curName.replace(/</g, '&lt;') + '</div></div>' +
          '<div class="hcs2-slot"><img class="hcs2-img" src="' + imgB + '" alt="" onerror="this.src=\'logo-honda-wing.png?v=535\'"><div class="hcs2-lbl">' + targetName.replace(/</g, '&lt;') + '</div></div>';
      }
      var dOtr = mb.otr - ma.otr;
      var dCic = mb.cic - ma.cic;
      diff.textContent = 'Selisih: OTR ' + (dOtr >= 0 ? '+' : '-') + formatRp(Math.abs(dOtr)) + ' · Cicilan ' + (dCic >= 0 ? '+' : '-') + formatRp(Math.abs(dCic)) + '/bln';
    }

    function openCompare() {
      var db = window.DATA_MOTOR || {};
      var keys = Object.keys(db);
      var curName = ((document.getElementById('motorName') || {}).textContent || '').trim();
      var sib = findSiblingUnit(curName);
      var sel = document.getElementById('hcmSelect');
      var chosen = (sel && sel.value && sel.value !== curName && db[sel.value]) ? sel.value : sib;
      if (sel) {
        sel.innerHTML = keys.filter(function (k) { return k !== curName; }).map(function (k) {
          return '<option value="' + k.replace(/"/g, '&quot;') + '"' + (k === chosen ? ' selected' : '') + '>' + k.replace(/</g, '&lt;') + '</option>';
        }).join('');
      }
      var pThumb = document.getElementById('hcmPickThumb');
      var pName = document.getElementById('hcmPickName');
      var pGrid = document.getElementById('hcmPickerGrid');
      function syncPickBtn(nm) {
        if (pThumb) pThumb.src = getMotorHeroImg(nm);
        if (pName) pName.textContent = nm;
      }
      syncPickBtn(chosen);
      if (pGrid) {
        pGrid.classList.remove('is-open');
        pGrid.innerHTML = keys.filter(function (k) { return k !== curName; }).map(function (k) {
          var u = db[k] || {};
          return '<button type="button" class="hcm-pcard' + (k === chosen ? ' is-sel' : '') + '" data-unit="' + k.replace(/"/g, '&quot;') + '">' +
            '<img src="' + getMotorHeroImg(k) + '" alt="" onerror="this.src=\'logo-honda-wing.png?v=535\'">' +
            '<div class="hcm-pcard-n">' + k.replace(/</g, '&lt;') + '</div>' +
            '<div class="hcm-pcard-p">' + formatRp(u.harga || 0) + '</div>' +
            '</button>';
        }).join('');
        pGrid.onclick = function (ev) {
          var card = ev.target && ev.target.closest && ev.target.closest('.hcm-pcard');
          if (!card) return;
          var uName = card.getAttribute('data-unit');
          if (sel) sel.value = uName;
          pGrid.querySelectorAll('.hcm-pcard').forEach(function (c) { c.classList.toggle('is-sel', c === card); });
          syncPickBtn(uName);
          pGrid.classList.remove('is-open');
          renderCompare(uName);
        };
      }
      renderCompare(chosen);
      if (box) box.classList.add('is-compare');
      if (cmpBtn) cmpBtn.classList.add('is-on');
      document.body.classList.add('is-compare-mode');
      if (typeof window.setHondaDeckCollapsed === 'function') window.setHondaDeckCollapsed(true);
      var bRow = document.getElementById('hmlBudgetRow');
      var bMsg = document.getElementById('hmlBudgetMsg');
      var bBtn = document.getElementById('hmlBdgBtn');
      if (bRow) bRow.classList.remove('is-open');
      if (bMsg) bMsg.classList.remove('is-on');
      if (bBtn) bBtn.classList.remove('is-on');
    }

    function closeCompare() {
      if (box) box.classList.remove('is-compare');
      if (cmpBtn) cmpBtn.classList.remove('is-on');
      document.body.classList.remove('is-compare-mode');
      if (typeof window.setHondaDeckCollapsed === 'function') window.setHondaDeckCollapsed(false);
    }

    var hClose = document.getElementById('hcmClose');
    if (hClose) hClose.addEventListener('click', closeCompare);
    var hPickBtn = document.getElementById('hcmPickBtn');
    if (hPickBtn) hPickBtn.addEventListener('click', function () {
      var pg = document.getElementById('hcmPickerGrid');
      if (pg) pg.classList.toggle('is-open');
    });
    var hSel = document.getElementById('hcmSelect');
    if (hSel) hSel.addEventListener('change', function (e) { renderCompare(e.target.value); });
    if (cmpBtn) cmpBtn.addEventListener('click', function () {
      if (box && box.classList.contains('is-compare')) closeCompare(); else openCompare();
    });

    var pamerBtn = document.getElementById('hmlPamerBtn');
    if (pamerBtn) pamerBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var wantCollapse = !document.body.classList.contains('is-deck-collapsed');
      if (typeof window.setHondaDeckCollapsed === 'function') window.setHondaDeckCollapsed(wantCollapse);
      else document.body.classList.toggle('is-deck-collapsed', wantCollapse);
    });

    var bdgBtn = document.getElementById('hmlBdgBtn');
    var bdgRow = document.getElementById('hmlBudgetRow');
    var bdgMsg = document.getElementById('hmlBudgetMsg');
    if (bdgBtn && bdgRow) {
      bdgBtn.addEventListener('click', function () {
        closeCompare();
        var open = bdgRow.classList.toggle('is-open');
        bdgBtn.classList.toggle('is-on', open);
        if (!open && bdgMsg) bdgMsg.classList.remove('is-on');
      });
    }
    function applyTargetBudget() {
      var inp = document.getElementById('hmlBudgetInput');
      if (!inp) return;
      var target = parseUserDpInput(inp.value);
      if (!target) return;
      var slider = document.getElementById('dpSlider');
      var resLbl = document.getElementById('resultValue');
      var dpLbl = document.getElementById('dpValue');
      var curName = ((document.getElementById('motorName') || {}).textContent || '').trim();
      var uObj = (window.DATA_MOTOR || {})[curName];
      var min15 = uObj && uObj.harga ? Math.ceil(uObj.harga * 0.15) : 0;
      if (!slider || !resLbl || !dpLbl) return;
      var min = parseInt(slider.min, 10) || 0;
      var max = parseInt(slider.max, 10) || 0;
      var bestIdx = -1, bestDiff = Infinity, bestCic = 0, bestDp = 0;
      for (var i = min; i <= max; i++) {
        slider.value = String(i);
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        var dpCur = parseRupiahDigits(dpLbl.textContent);
        if (min15 && dpCur < min15) continue; // enforce DP >= 15%!
        var cic = parseRupiahDigits(resLbl.textContent);
        var diff = Math.abs(cic - target);
        if (diff < bestDiff) { bestDiff = diff; bestIdx = i; bestCic = cic; bestDp = dpCur; }
      }
      if (bestIdx < 0) bestIdx = max;
      slider.value = String(bestIdx);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
      inp.blur();
      if (bdgMsg) {
        var msg = 'Rekomendasi unit ini (DP ≥15%): cicilan ' + formatRp(bestCic) + '/bln · DP ' + formatRp(bestDp) + '.';
        if (bestCic > target * 1.12) {
          var dbAll = window.DATA_MOTOR || {};
          var tenorKey = ((document.getElementById('resultTenor') || {}).textContent || '35').replace(/[^\d]/g, '') || '35';
          var alts = [];
          Object.keys(dbAll).forEach(function (k) {
            if (k === curName) return;
            var m = minEntry15(dbAll[k], tenorKey);
            if (m.cic > 0 && m.cic <= target * 1.05) alts.push({ name: k, cic: m.cic });
          });
          alts.sort(function (a, b) { return b.cic - a.cic; });
          if (alts.length) {
            msg += ' Alternatif masuk budget: ' + alts.slice(0, 2).map(function (x) { return x.name + ' (' + formatRp(x.cic) + ')'; }).join(', ') + '.';
          }
        }
        bdgMsg.textContent = msg;
        bdgMsg.classList.add('is-on');
      }
      syncCalcSummary();
    }
    var bdgApply = document.getElementById('hmlBudgetApply');
    if (bdgApply) bdgApply.addEventListener('click', applyTargetBudget);
    var bdgInp = document.getElementById('hmlBudgetInput');
    if (bdgInp) bdgInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyTargetBudget(); } });
    document.querySelectorAll('.hbdg-chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        document.querySelectorAll('.hbdg-chip').forEach(function (x) { x.classList.toggle('is-on', x === ch); });
        if (bdgInp) bdgInp.value = ch.getAttribute('data-val') || '';
        applyTargetBudget();
      });
    });
    syncCalcSummary();
  }

  function buildCalcSummary() {
    if (document.getElementById('hmlCalcSummary')) return;
    var stack = document.querySelector('.main .stack');
    if (!stack) return;
    var box = document.createElement('div');
    box.id = 'hmlCalcSummary';
    box.innerHTML = [
      '<div class="hml-stage-left-badges" id="hmlStageLeftBadges"><span id="hmlUnitYearBadge">UNIT 2026</span></div><button type="button" class="hml-stage-cta" id="hmlStageCta">Komen Tipe & Tenor ›</button><div class="hcs-main-view">',
      '  <div class="hcs-top"><div class="hcs-motor-wrap"><span class="hcs-motor" id="hcsMotor">—</span></div><span id="hcsStatusInline">Ready Stok</span></div>',
      '  <div class="hcs-mid-row"><div class="hcs-mid-left"><div class="hcs-hero"><span class="hcs-cicil" id="hcsCicil">—</span><span class="hcs-per">/ bulan</span><span class="hcs-tenor-pill" id="hcsTenor">—</span></div><div class="hcs-daily" id="hcsDaily">—</div></div><div class="hcs-specs-right"><span class="hcs-specs" id="hcsSpecs"></span></div></div>',
      '  <div class="hcs-grid">',
      '    <div><div class="hcs-dp-lbl-row"><span class="hcs-cell-lbl" id="hcsDpLbl">DP Bayar</span><span id="hmlPromoAnimPill"><span class="hpa-dot"></span><span id="hpaText">PROMO</span></span></div><div class="hcs-cell-val" id="hcsDp">—</div><div class="hcs-cell-sub" id="hcsDpPct"></div></div>',
      '    <div><div class="hcs-cell-lbl" id="hcsOtrLbl">Cash OTR</div><div class="hcs-cell-val" id="hcsOtr">—</div></div>',
      '    <div class="hcs-total-cell"><div class="hcs-cell-lbl">Total Bayar</div><div class="hcs-cell-val" id="hcsTotal">—</div><div class="hcs-cell-sub">DP + angsuran</div></div>',
      '  </div>',
      '  <div id="hmlPromoInline"></div>',
      '  <div class="hcs-dp-row">',
      '    <input type="text" inputmode="numeric" class="hcs-dp-input" id="hcsDpInput" placeholder="Ketik DP min 15% (mis. 3jt)">',
      '    <button type="button" class="hcs-dp-apply" id="hcsDpApply">Set DP</button>',
      '  </div>',
      '</div>',
      '<div id="hmlCompareView">',
      '  <div class="hcm-head" style="margin-bottom:6px;"><span class="hcm-title">Bandingkan 2 Varian (DP ≥ 15%)</span><button type="button" class="hcm-close" id="hcmClose">×</button></div>',
      '  <select class="hcm-sel" id="hcmSelect" style="display:none;"></select>',
      '  <button type="button" id="hcmPickBtn"><img id="hcmPickThumb" src="logo-honda-wing.png?v=535" alt=""><span id="hcmPickName">Pilih pembanding</span><span id="hcmPickTag">Ganti ▾</span></button>',
      '  <div id="hcmPickerGrid"></div>',
      '  <div class="hcm-grid" id="hcmGrid"></div>',
      '  <div class="hcm-diff" id="hcmDiff" style="margin-top:6px;padding-top:5px;font-size:10px;"></div>',
      '</div>',
      '<div class="hcs-tools">',
      '  <button type="button" class="hcs-tbtn" id="hmlCmpBtn">Bandingkan</button>',
      '  <button type="button" class="hcs-tbtn" id="hmlBdgBtn">Budget</button>',
      '  <button type="button" class="hcs-tbtn" id="hmlPamerBtn">Pamer</button>',
      '</div>',
      '<div id="hmlBudgetRow">',
      '  <div class="hbdg-lbl">Cari DP otomatis (≥15%) sesuai cicilan/bulan:</div>',
      '  <div class="hbdg-chips">' +
           '<button type="button" class="hbdg-chip" data-val="800000">≤800rb</button>' +
           '<button type="button" class="hbdg-chip" data-val="1000000">1jt</button>' +
           '<button type="button" class="hbdg-chip" data-val="1200000">1,2jt</button>' +
           '<button type="button" class="hbdg-chip" data-val="1500000">1,5jt</button>' +
           '<button type="button" class="hbdg-chip" data-val="2000000">2jt</button>' +
         '</div>',
      '  <div class="hbdg-inprow">' +
           '<input type="text" inputmode="numeric" class="hcs-dp-input" id="hmlBudgetInput" placeholder="Ketik cicilan (mis. 950rb / 1.2jt)" style="height:30px;font-size:11px;">' +
           '<button type="button" class="hcs-dp-apply" id="hmlBudgetApply" style="height:30px;font-size:10.5px;padding:0 11px;">Cari</button>' +
         '</div>',
      '</div>',
      '<div id="hmlBudgetMsg"></div>'
    ].join('');
    var rc = document.getElementById('resultCard');
    if (rc && rc.parentNode === stack) stack.insertBefore(box, rc.nextSibling);
    else stack.appendChild(box);
    try {
      var op = document.getElementById('openPicker');
      if (op && !document.getElementById('hmlStageStatusPill')) {
        var stTopEl = document.createElement('span');
        stTopEl.id = 'hmlStageStatusPill';
        stTopEl.textContent = 'Ready Stok';
        op.appendChild(stTopEl);
      } else if (op) {
        var existingSt = document.getElementById('hmlStageStatusPill');
        if (existingSt && existingSt.parentNode !== op) op.appendChild(existingSt);
      }
      var uBadges = document.getElementById('hmlStageLeftBadges');
      if (op && uBadges && uBadges.parentNode !== op) {
        op.appendChild(uBadges);
      }
      var bLogo = document.querySelector('.header .brand-logo');
      if (op && bLogo && bLogo.parentNode !== op) {
        op.appendChild(bLogo);
      }
    } catch (eV500) {}
    document.getElementById('hcsDpApply').addEventListener('click', applyTypedDp);
    document.getElementById('hcsDpInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyTypedDp(); }
    });
    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(syncCalcSummary);
      if (rc) obs.observe(rc, { childList: true, subtree: true, characterData: true });
      var mn = document.getElementById('motorName');
      if (mn) obs.observe(mn, { childList: true, subtree: true, characterData: true });
      var sr = document.querySelector('.hs-specs-row');
      if (sr) obs.observe(sr, { childList: true, subtree: true, characterData: true });
    }
    syncCalcSummary();
    initCreativeTools();
  }

  function autoDetectBestCamera(manual) {
    var vid = document.getElementById('hondaLiveCamVideo');
    var msg = document.getElementById('hlcPresetMsg');
    if (!vid || !camEnabled || !camStream || vid.readyState < 2 || !vid.videoWidth) {
      if (manual && msg) msg.textContent = 'Nyalakan kamera dulu untuk auto-deteksi cahaya.';
      return;
    }
    try {
      var cw = 64, ch = 36;
      var cvs = document.createElement('canvas');
      cvs.width = cw; cvs.height = ch;
      var ctx = cvs.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(vid, 0, 0, cw, ch);
      var data = ctx.getImageData(0, 0, cw, ch).data;
      var sumC = 0, cntC = 0, sumO = 0, cntO = 0, sumR = 0, sumB = 0, sumSat = 0, clipHi = 0, total = cw * ch;
      for (var y = 0; y < ch; y++) {
        for (var x = 0; x < cw; x++) {
          var i = (y * cw + x) * 4;
          var r = data[i], g = data[i + 1], b = data[i + 2];
          var luma = 0.299 * r + 0.587 * g + 0.114 * b;
          if (luma > 235) clipHi++;
          var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          sumSat += mx > 0 ? (mx - mn) / mx : 0;
          if (x >= 18 && x <= 46 && y >= 8 && y <= 28) {
            sumC += luma; sumR += r; sumB += b; cntC++;
          } else {
            sumO += luma; cntO++;
          }
        }
      }
      var lC = cntC ? sumC / cntC : 128;
      var lO = cntO ? sumO / cntO : 128;
      var rb = cntC ? (sumR - sumB) / cntC : 0;
      var avgSat = sumSat / total;
      var hiPct = clipHi / total;
      var label = 'Normal';
      var br = 105, ct = 103, sa = 108, wb = 0, bl = 12, fl = 20;

      if (lC < 96) {
        label = 'Ruang redup';
        br = Math.min(120, Math.round(112 + (96 - lC) * 0.16));
        ct = 101; sa = 107; bl = 30; fl = 36;
      } else if ((lO - lC > 22) || (hiPct > 0.18 && lC < 165)) {
        label = 'Backlight / dinding terang';
        br = Math.max(96, Math.min(102, Math.round(104 - (lO - lC) * 0.10)));
        ct = 104; sa = 109; bl = 24; fl = 28;
      } else if (lC > 170) {
        label = 'Sangat terang';
        br = 97; ct = 104; sa = 108; bl = 6; fl = 12;
      }
      if (avgSat < 0.16) sa = Math.min(116, sa + 5);
      else if (avgSat > 0.42) sa = Math.max(100, sa - 5);
      if (rb > 18) wb = -Math.min(7, Math.round((rb - 14) / 4));
      else if (rb < -10) wb = Math.min(6, Math.round((-rb - 6) / 4));
      else wb = 2;

      camCfg.brightness = br;
      camCfg.contrast = ct;
      camCfg.saturation = sa;
      camCfg.whiteBalance = wb;
      var hdrVal = 45;
      if (hiPct > 0.14 || (lO - lC > 18)) {
        hdrVal = Math.min(90, Math.round(60 + hiPct * 60));
        try {
          var trk = camStream.getVideoTracks && camStream.getVideoTracks()[0];
          if (trk && typeof trk.getCapabilities === 'function' && typeof trk.applyConstraints === 'function') {
            var ec = (trk.getCapabilities() || {}).exposureCompensation;
            if (ec && typeof ec.min === 'number' && typeof ec.max === 'number') {
              var targetEv = Math.max(ec.min, Math.min(ec.max, -0.5));
              trk.applyConstraints({ advanced: [{ exposureCompensation: targetEv }] }).catch(function () {});
            }
          }
        } catch (eEv) {}
      } else if (lC < 96) {
        hdrVal = 35;
      }
      camCfg.backlight = bl;
      camCfg.hdr = hdrVal;
      camCfg.faceLift = fl;
      camCfg.smooth = 0;
      camCfg.hue = -1;
      saveCamCfg();
      applyCamVisualVars();
      if (msg) msg.textContent = 'Auto: ' + label + ' · HDR ' + hdrVal + '%, Bright ' + br + '%, Lift ' + fl + '%';
    } catch (e) {
      if (manual && msg) msg.textContent = 'Auto-deteksi gagal membaca frame kamera.';
    }
  }

  function stopCamera() {
    if (camStream) {
      try { camStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
      camStream = null;
    }
    var vid = document.getElementById('hondaLiveCamVideo');
    if (vid) { try { vid.srcObject = null; } catch (e) {} }
    var pVid = document.getElementById('hlcPreviewVideo');
    if (pVid) { try { pVid.srcObject = null; } catch (e) {} }
    camEnabled = false;
    applyCamVisualVars();
  }

  function populateMediaDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then(function (list) {
      camDevices = (list || []).filter(function (d) { return d.kind === 'videoinput'; });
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
    }).catch(function () {});
  }

  function getQualityConstraint() {
    if (camCfg.quality === '480p') return { width: { ideal: 854 }, height: { ideal: 480 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } };
    if (camCfg.quality === '720p') return { width: { ideal: 1280 }, height: { ideal: 720 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } };
    if (camCfg.quality === '1080p') return { width: { ideal: 1920 }, height: { ideal: 1080 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 30 } };
    if (camCfg.quality === '1080p60') return { width: { ideal: 1920 }, height: { ideal: 1080 }, aspectRatio: { ideal: 16 / 9 }, frameRate: { ideal: 60, min: 30 } };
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
    var vc = camCfg.deviceId ? Object.assign({ deviceId: { exact: camCfg.deviceId } }, q) : Object.assign({ facingMode: { ideal: camCfg.facingMode } }, q);
    navigator.mediaDevices.getUserMedia({ video: vc, audio: false }).then(function (stream) {
      if (currentMode !== 'live_cam' || !camEnabled) { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); return; }
      camStream = stream;
      vid.srcObject = stream;
      var p = vid.play(); if (p && typeof p.catch === 'function') p.catch(function () {});
      detectSensorCaps(stream);
      applyCamVisualVars();
      populateMediaDevices();
      setTimeout(function () { autoDetectBestCamera(false); }, 750);
    }).catch(function () {
      if (camCfg.deviceId) {
        camCfg.deviceId = ''; saveCamCfg();
        navigator.mediaDevices.getUserMedia({ video: Object.assign({ facingMode: { ideal: camCfg.facingMode } }, q), audio: false }).then(function (stream) {
          if (currentMode !== 'live_cam' || !camEnabled) { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); return; }
          camStream = stream; vid.srcObject = stream;
          var p = vid.play(); if (p && typeof p.catch === 'function') p.catch(function () {});
          detectSensorCaps(stream); applyCamVisualVars(); populateMediaDevices(); setTimeout(function () { autoDetectBestCamera(false); }, 750);
        }).catch(function () {
          camEnabled = false; if (sub) sub.textContent = 'Izin kamera belum aktif. Cek izin browser lalu coba lagi.'; applyCamVisualVars();
        });
        return;
      }
      camEnabled = false; if (sub) sub.textContent = 'Izin kamera belum aktif. Cek izin browser lalu coba lagi.'; applyCamVisualVars();
    });
  }

  function openCamSheet() { populateMediaDevices(); applyCamVisualVars(); var sh = document.getElementById('hlcSheet'); if (sh) sh.classList.add('is-open'); }
  function closeCamSheet() { var sh = document.getElementById('hlcSheet'); if (sh) sh.classList.remove('is-open'); }
  function switchSheetTab(tab) {
    activeSheetTab = tab;
    document.querySelectorAll('#hlcSheet .hlc-tab').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-tab') === tab); });
    document.getElementById('hlcPaneCam').classList.toggle('is-on', tab === 'cam');
    document.getElementById('hlcPaneProc').classList.toggle('is-on', tab === 'proc');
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
    if (typeof pushModeHistoryGuard === 'function') pushModeHistoryGuard(mode);
    if (mode === 'game') {
      currentMode = 'game';
      document.body.classList.add('has-game-mode');
      document.body.classList.remove('has-live-cam', 'has-compact-mode');
      if (!window.__kangGasTts) {
        window.__kangGasTts = (function () {
          var TTS_URL = 'http://127.0.0.1:8081/tts';
          var savedAfkWasOn = null;
          var SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
          var token = 0;
          var audioEl = null;
          var audioCtx = null;
          var activeBufSrc = null;
          var activeBlobUrl = null;
          var unlocked = false;

          function logDiag(evName, detail) {
            try {
              if (window.HondaDebugLog && typeof window.HondaDebugLog.record === 'function') {
                window.HondaDebugLog.record('kang_gas_tts', Object.assign({ event: evName }, detail || {}));
              }
            } catch (e) {}
          }

          function postStatus(ok, engine, via, err) {
            try {
              var fr = document.getElementById('hmlGameFrame');
              if (fr && fr.contentWindow) {
                fr.contentWindow.postMessage({
                  type: 'honda-game-kanggas-status',
                  ok: !!ok,
                  engine: String(engine || ''),
                  via: String(via || ''),
                  err: err ? String(err) : ''
                }, '*');
              }
            } catch (e) {}
          }

          function revokeBlob() {
            if (activeBlobUrl) {
              try { URL.revokeObjectURL(activeBlobUrl); } catch (e) {}
              activeBlobUrl = null;
            }
          }

          function stopAll() {
            token++;
            isPlayingNow = false;
            try {
              if (audioEl) { audioEl.pause(); audioEl.currentTime = 0; }
            } catch (e) {}
            try {
              if (activeBufSrc) { activeBufSrc.stop(0); activeBufSrc = null; }
            } catch (e) {}
            try {
              if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
            } catch (e) {}
            revokeBlob();
          }

          function ensureAudioEl() {
            if (!audioEl && typeof Audio === 'function') {
              audioEl = new Audio();
              audioEl.preload = 'auto';
              audioEl.volume = 0.98;
            }
            return audioEl;
          }

          function ensureCtx() {
            if (!audioCtx) {
              var AC = window.AudioContext || window.webkitAudioContext;
              if (AC) { try { audioCtx = new AC(); } catch (e) {} }
            }
            return audioCtx;
          }

          function unlock() {
            if (unlocked) {
              var ctx0 = ensureCtx();
              if (ctx0 && ctx0.state === 'suspended' && ctx0.resume) {
                try { ctx0.resume().catch(function () {}); } catch (e) {}
              }
              return;
            }
            unlocked = true;
            try {
              if (typeof Audio === 'function') {
                var uel = new Audio(SILENT_WAV);
                uel.volume = 0.01;
                var pr = uel.play();
                if (pr && pr.catch) pr.catch(function () {});
              }
            } catch (e) {}
            try {
              var ctx = ensureCtx();
              if (ctx && ctx.state === 'suspended' && ctx.resume) {
                ctx.resume().catch(function () {});
              }
            } catch (e) {}
            try {
              if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.getVoices();
            } catch (e) {}
          }

          function cleanText(raw) {
            var s = String(raw || '');
            var out = '';
            for (var i = 0; i < s.length; i++) {
              var c = s.charCodeAt(i);
              if (c >= 0xD800 && c <= 0xDBFF) {
                if (i + 1 < s.length) {
                  var n = s.charCodeAt(i + 1);
                  if (n >= 0xDC00 && n <= 0xDFFF) { out += s.charAt(i) + s.charAt(i + 1); i++; }
                }
              } else if (c >= 0xDC00 && c <= 0xDFFF) {
                // drop lone low surrogate
              } else {
                out += s.charAt(i);
              }
            }
            return out.trim();
          }

          function speakBrowserFallback(text, myToken, reason) {
            if (myToken !== token) return;
            try {
              var syn = window.speechSynthesis;
              if (typeof syn !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined') {
                var started = false;
                syn.cancel();
                var u = new SpeechSynthesisUtterance(text);
                u.lang = 'id-ID';
                u.rate = 1.12;
                u.pitch = 0.84;
                u.volume = 1.0;
                var voices = (syn.getVoices && syn.getVoices()) || [];
                var idV = null;
                for (var vi = 0; vi < voices.length; vi++) {
                  var _sig = (voices[vi].lang || '') + ' ' + (voices[vi].name || '');
                  if (/id|indones/i.test(_sig)) {
                    if (!idV) idV = voices[vi];
                    if (/ardi|male|laki|pria|andika|budi|dimas|raka/i.test(_sig)) { idV = voices[vi]; break; }
                  }
                }
                if (idV) u.voice = idV;
                u.onstart = function () {
                  started = true;
                  postStatus(true, 'browser-tts', 'speech', reason || '');
                };
                u.onend = function () {
                  if (myToken === token) postStatus(true, 'browser-tts', 'done', '');
                };
                u.onerror = function (ev) {
                  if (!started && myToken === token) {
                    postStatus(false, 'offline', 'speech_err', (ev && ev.error) || reason || 'speech_fail');
                  }
                };
                syn.speak(u);
                setTimeout(function () {
                  if (!started && myToken === token) {
                    try { syn.cancel(); } catch (e) {}
                    postStatus(false, 'offline', 'speech_timeout', reason || 'blocked');
                  }
                }, 1600);
                return;
              }
            } catch (e) {}
            postStatus(false, 'offline', 'none', reason || 'unavailable');
          }

          function playViaWebAudio(bufCopy, cleanEng, myToken, text) {
            var ctx = ensureCtx();
            if (!ctx || typeof ctx.decodeAudioData !== 'function') {
              logDiag('webaudio_unavailable', { engine: cleanEng });
              speakBrowserFallback(text, myToken, 'webaudio_unavailable');
              return;
            }
            var startDecode = function () {
              if (myToken !== token) return;
              ctx.decodeAudioData(bufCopy, function (decoded) {
                if (myToken !== token) return;
                try {
                  var src = ctx.createBufferSource();
                  src.buffer = decoded;
                  var isGidWa = /google/i.test(cleanEng);
                  if (isGidWa) src.playbackRate.value = 0.98; // v542: calmer tempo matching Zephyr
                  var gain = ctx.createGain();
                  gain.gain.value = isGidWa ? 0.88 : 0.96; // v542: matched perceived loudness
                  if (isGidWa && typeof ctx.createBiquadFilter === 'function') {
                    var lp = ctx.createBiquadFilter();
                    lp.type = 'lowpass';
                    lp.frequency.value = 5200; // gentle warmth softening metallic edge
                    src.connect(lp);
                    lp.connect(gain);
                  } else {
                    src.connect(gain);
                  }
                  gain.connect(ctx.destination);
                  activeBufSrc = src;
                  src.onended = function () {
                    if (activeBufSrc === src) activeBufSrc = null;
                    if (myToken === token) { isPlayingNow = false; postStatus(true, cleanEng, 'done', ''); }
                  };
                  src.start(0);
                  logDiag('play_ok', { via: 'webaudio', engine: cleanEng });
                  postStatus(true, cleanEng, 'webaudio', '');
                } catch (e) {
                  logDiag('webaudio_start_err', { err: String((e && e.message) || e) });
                  speakBrowserFallback(text, myToken, 'webaudio_start_err');
                }
              }, function (err) {
                logDiag('webaudio_decode_err', { err: String((err && err.message) || err || 'decode_fail') });
                speakBrowserFallback(text, myToken, 'decode_fail');
              });
            };
            if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
              ctx.resume().then(startDecode, startDecode);
            } else {
              startDecode();
            }
          }

          var isPlayingNow = false;
          function speak(rawText, force) {
            var text = cleanText(rawText);
            if (!text) return;
            if (!force && isPlayingNow) return;
            stopAll();
            isPlayingNow = true;
            var myToken = token;
            setTimeout(function () { if (myToken === token) isPlayingNow = false; }, 9000);
            if (typeof fetch !== 'function') {
              speakBrowserFallback(text, myToken, 'no_fetch');
              return;
            }
            var encoded = '';
            try { encoded = encodeURIComponent(text); } catch (e) { encoded = encodeURIComponent(text.replace(/[^\x20-\x7E]/g, ' ')); }
            var directTtsUrl = TTS_URL + '?text=' + encoded + '&src=kanggas&engine=gemini&voice=male&gender=male&style=caster';
            if (window.__hmlDirectTtsOnly) {
              try {
                var daFast = new Audio(directTtsUrl);
                audioEl = daFast; daFast.preload = 'auto'; daFast.volume = 0.98; daFast.playbackRate = 1.0;
                daFast.onended = function () { if (myToken === token) { isPlayingNow = false; postStatus(true, 'google-id', 'done', ''); } };
                daFast.onerror = function () { speakBrowserFallback(text, myToken, 'direct_err'); };
                var dpf = daFast.play();
                if (dpf && typeof dpf.then === 'function') {
                  dpf.then(function () { logDiag('play_ok', { via: 'html_audio_direct_fast', engine: 'google-id' }); postStatus(true, 'google-id', 'html_audio', ''); })
                     .catch(function () { speakBrowserFallback(text, myToken, 'direct_play_err'); });
                } else { postStatus(true, 'google-id', 'html_audio', ''); }
                return;
              } catch (eFast) {}
            }
            var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
            var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort('tts_timeout'); } catch (e) { try { ctrl.abort(); } catch (e2) {} } } }, 7500); // v538: fast 7.5s cutoff -> Google ID backup
            fetch(directTtsUrl, ctrl ? { signal: ctrl.signal } : undefined)
              .then(function (resp) {
                clearTimeout(timer);
                if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : 0));
                var engHdr = '';
                var ctype = 'audio/mpeg';
                try { engHdr = (resp.headers && resp.headers.get && resp.headers.get('X-TTS-Engine')) || ''; } catch (e) {}
                try { ctype = (resp.headers && resp.headers.get && resp.headers.get('Content-Type')) || 'audio/mpeg'; } catch (e) {}
                var cleanEng = String(engHdr).replace(/^cache:/i, '') || 'google-id';
                return resp.arrayBuffer().then(function (arrBuf) {
                  return { arrBuf: arrBuf, eng: cleanEng, ctype: ctype };
                });
              })
              .then(function (res) {
                if (myToken !== token) return;
                logDiag('fetched', { engine: res.eng, bytes: res.arrBuf ? res.arrBuf.byteLength : 0, ctype: res.ctype });
                if (!res.arrBuf || res.arrBuf.byteLength < 64) {
                  speakBrowserFallback(text, myToken, 'empty_audio');
                  return;
                }
                var copyForWa = res.arrBuf.slice(0);
                try {
                  if (typeof Blob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof Audio === 'function') {
                    revokeBlob();
                    var blob = new Blob([res.arrBuf], { type: (res.ctype || 'audio/mpeg').split(';')[0] });
                    var blobUrl = URL.createObjectURL(blob);
                    activeBlobUrl = blobUrl;
                    var el = new Audio(blobUrl);
                    audioEl = el;
                    el.preload = 'auto';
                    var isGidEl = /google/i.test(res.eng);
                    el.volume = isGidEl ? 0.90 : 0.98;
                    el.playbackRate = isGidEl ? 0.98 : 1.0;
                    var cleaned = false;
                    var cleanup = function () {
                      if (cleaned) return;
                      cleaned = true;
                      try { URL.revokeObjectURL(blobUrl); } catch (e) {}
                      if (activeBlobUrl === blobUrl) activeBlobUrl = null;
                    };
                    el.onended = function () {
                      cleanup();
                      if (myToken === token) { isPlayingNow = false; postStatus(true, res.eng, 'done', ''); }
                    };
                    el.onerror = function () {
                      cleanup();
                      logDiag('html_audio_err', { engine: res.eng });
                      playViaWebAudio(copyForWa, res.eng, myToken, text);
                    };
                    var pr = el.play();
                    if (pr && typeof pr.then === 'function') {
                      pr.then(function () {
                        logDiag('play_ok', { via: 'html_audio', engine: res.eng });
                        postStatus(true, res.eng, 'html_audio', '');
                      }).catch(function (err) {
                        cleanup();
                        logDiag('html_audio_play_err', { err: String((err && err.message) || err) });
                        playViaWebAudio(copyForWa, res.eng, myToken, text);
                      });
                    } else {
                      postStatus(true, res.eng, 'html_audio', '');
                    }
                    return;
                  }
                } catch (e) {
                  logDiag('html_audio_init_err', { err: String((e && e.message) || e) });
                }
                playViaWebAudio(copyForWa, res.eng, myToken, text);
              })
              .catch(function (err) {
                clearTimeout(timer);
                var msg = String((err && err.message) || err || 'fetch_err');
                logDiag('fetch_err', { err: msg });
                /* v484: do not permanently latch direct-only mode; retry fetch on next turn */
                try {
                  var directUrl = TTS_URL + '?text=' + encoded + '&src=kanggas&engine=google&voice=male&gender=male';
                  var da = new Audio(directUrl);
                  audioEl = da;
                  da.preload = 'auto';
                  da.volume = 0.90;
                  da.playbackRate = 0.98;
                  da.onended = function () {
                    if (myToken === token) { isPlayingNow = false; postStatus(true, 'google-id', 'done', ''); }
                  };
                  da.onerror = function () {
                    speakBrowserFallback(text, myToken, msg);
                  };
                  var dpr = da.play();
                  if (dpr && typeof dpr.then === 'function') {
                    dpr.then(function () {
                      logDiag('play_ok', { via: 'html_audio_direct', engine: 'google-id' });
                      postStatus(true, 'google-id', 'html_audio', '');
                    }).catch(function () {
                      speakBrowserFallback(text, myToken, msg);
                    });
                  } else {
                    postStatus(true, 'google-id', 'html_audio', '');
                  }
                  return;
                } catch (eDirect) {}
                speakBrowserFallback(text, myToken, msg);
              });
          }

          return { unlock: unlock, speak: speak, stop: stopAll };
        })();
      }
      // Pause main app AFK Zephyr so Kang Gas in Game Santai never collides
      try {
        if (window.HondaAfkMode && typeof window.HondaAfkMode.isEnabled === 'function') {
          var _wasOn = !!window.HondaAfkMode.isEnabled();
          if (_wasOn) {
            window.__kangGasRestoreAfk = true;
            if (typeof window.HondaAfkMode.setEnabled === 'function') window.HondaAfkMode.setEnabled(false);
          }
        }
      } catch (e) {}
      // Unlock audio inside user gesture when tapping Game Santai card
      try { window.__kangGasTts.unlock(); } catch (e) {}

      var _gw = document.getElementById('hmlGameOverlay');
      if (!_gw) {
        _gw = document.createElement('div');
        _gw.id = 'hmlGameOverlay';
        _gw.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0E0F12;display:flex;flex-direction:column;';
        _gw.innerHTML = '<iframe id="hmlGameFrame" src="honda-game-hub.html?embedded=1&v=466" style="width:100%;height:100%;border:0;background:#0E0F12;" allow="autoplay"></iframe>';
        document.body.appendChild(_gw);
        window.addEventListener('message', function (ev) {
          if (!ev || !ev.data) return;
          if (ev.data.type === 'honda-game-kanggas-unlock') {
            try { window.__kangGasTts.unlock(); } catch (e) {}
            return;
          }
          if (ev.data.type === 'honda-game-kanggas-stop') {
            try { window.__kangGasTts.stop(); } catch (e) {}
            return;
          }
                    if (ev.data.type === 'honda-game-speak-native' && ev.data.text) {
            try {
              if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                setTimeout(function () {
                  try {
                    var u = new SpeechSynthesisUtterance(String(ev.data.text || ''));
                    u.lang = 'id-ID'; u.rate = 1.04; u.pitch = 1.02; u.volume = 0.96;
                    var vs = window.speechSynthesis.getVoices() || [];
                    for (var i = 0; i < vs.length; i++) {
                      if (/id[-_]?ID|indones/i.test((vs[i].lang || '') + ' ' + (vs[i].name || ''))) { u.voice = vs[i]; break; }
                    }
                    window.speechSynthesis.speak(u);
                  } catch (_se) {}
                }, 70);
              }
            } catch (_e) {}
            return;
          }
          if (ev.data.type === 'honda-game-kanggas-tts' && ev.data.text) {
            try { window.__kangGasTts.speak(ev.data.text, !!ev.data.force, ev.data); } catch (e) {}
            return;
          }
          if (ev.data.type === 'honda-game-exit') {
            try { window.__kangGasTts.stop(); } catch (e) {}
            try {
              if (window.__kangGasRestoreAfk && window.HondaAfkMode && typeof window.HondaAfkMode.setEnabled === 'function') {
                window.HondaAfkMode.setEnabled(true);
              }
              window.__kangGasRestoreAfk = false;
            } catch (e) {}
            var ov = document.getElementById('hmlGameOverlay');
            if (ov) ov.style.display = 'none';
            if (typeof openLauncher === 'function') openLauncher();
          }
        });
      }
      _gw.style.display = 'flex';
      var _lnch = document.getElementById('hondaModeLauncher');
      if (_lnch) _lnch.classList.remove('is-open');
      return;
    }
    var _existingGw = document.getElementById('hmlGameOverlay');
    if (_existingGw) _existingGw.style.display = 'none';
    if (mode !== 'live' && mode !== 'live_cam' && mode !== 'compact') mode = 'live';
    var prev = currentMode;
    currentMode = mode;
    try { localStorage.setItem(STORAGE_MODE, mode); } catch (e) {}
    document.body.classList.remove('has-game-mode');
    document.body.classList.toggle('has-live-cam', mode === 'live_cam');
    if (mode === 'live_cam') { var _wb = document.getElementById('hlcWaUnderCalc'); var _cs = document.getElementById('hmlCalcSummary'); if (_wb && _cs && _cs.parentNode && _wb.parentNode !== _cs.parentNode) { _cs.parentNode.insertBefore(_wb, _cs.nextSibling); } }
    document.body.classList.toggle('has-compact-mode', mode === 'compact');
    stopCamera();
    closeCamSheet();

    function muteAfkIfNeeded() {
      if (currentMode !== 'compact') return;
      try {
        if (window.HondaAfkMode && typeof window.HondaAfkMode.isEnabled === 'function') {
          var isOn = !!window.HondaAfkMode.isEnabled();
          if (savedAfkEnabled === null && isOn) savedAfkEnabled = true;
          if (isOn && typeof window.HondaAfkMode.setEnabled === 'function') window.HondaAfkMode.setEnabled(false);
        }
      } catch (e) {}
    }
    if (mode === 'compact') { muteAfkIfNeeded(); setTimeout(muteAfkIfNeeded, 650); forceControlSlide(); setTimeout(syncCalcSummary, 120); }
    else if (prev === 'compact' && mode !== 'compact' && savedAfkEnabled !== null) {
      try { if (window.HondaAfkMode && typeof window.HondaAfkMode.setEnabled === 'function') window.HondaAfkMode.setEnabled(savedAfkEnabled); } catch (e) {}
      savedAfkEnabled = null;
    }

    document.querySelectorAll('#hondaModeLauncher .hml-card').forEach(function (c) { c.classList.toggle('is-selected', c.getAttribute('data-mode') === mode); });
    var mirRow = document.getElementById('hmlMirrorRow'); if (mirRow) mirRow.style.display = (mode === 'live_cam') ? 'flex' : 'none';
    var modeLabel = document.getElementById('hmlCurModeLbl'); if (modeLabel) modeLabel.textContent = mode === 'live_cam' ? 'Aktif: Live + Kamera' : (mode === 'compact' ? 'Aktif: Kalkulator Ringkas' : 'Aktif: Mode Live');
    applyCamVisualVars();
    if (opts && opts.keepLauncherOpen) openLauncher(); else closeLauncher();
  }

  
  /* __HML_GAME_BRIDGE_V363__ */
  var _hmlLastFwdSig = '', _hmlLastFwdAt = 0;
  window.__hmlForwardToGame = function (payload) {
    try {
      var ov = document.getElementById('hmlGameOverlay');
      if (!ov || ov.style.display === 'none') return;
      var fr = ov.querySelector('iframe');
      if (fr && fr.contentWindow) {
        var _ev = (payload && typeof payload === 'object' && payload.event) ? payload.event : payload;
        if (!_ev) return;
        var _sig = '';
        try { _sig = JSON.stringify(_ev).slice(0, 140); } catch (_se) {}
        var _now = Date.now();
        if (_sig && _sig === _hmlLastFwdSig && (_now - _hmlLastFwdAt) < 120) return;
        _hmlLastFwdSig = _sig; _hmlLastFwdAt = _now;
        fr.contentWindow.postMessage({ type: 'honda-game-live', event: _ev }, '*');
      }
    } catch (e) {}
  };
  if (!window.__hmlLiveRelayBound) {
    window.__hmlLiveRelayBound = true;
    ['honda:game-event', 'honda:live-event'].forEach(function (evName) {
      window.addEventListener(evName, function (ce) {
        if (ce && ce.detail && typeof window.__hmlForwardToGame === 'function') {
          window.__hmlForwardToGame({ event: ce.detail });
        }
      });
    });
  }

  function openLauncher() { closeCamSheet(); stopCamera(); var el = document.getElementById('hondaModeLauncher'); if (el) el.classList.add('is-open'); document.body.classList.add('hml-is-open'); }
  function closeLauncher() { var el = document.getElementById('hondaModeLauncher'); if (el) el.classList.remove('is-open'); document.body.classList.remove('hml-is-open'); }
  function updateStatusPill() {
    var dot = document.getElementById('hmlStatusDot'); var txt = document.getElementById('hmlStatusTxt');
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
      document.getElementById('hlcToggleCamBtn').addEventListener('click', function () { if (camEnabled) stopCamera(); else startCamera(); });
      document.getElementById('hlcOpenSetBtn').addEventListener('click', function () {
        var sh = document.getElementById('hlcSheet');
        if (sh && sh.classList.contains('is-open')) closeCamSheet(); else openCamSheet();
      });
    }

    if (!document.getElementById('hondaLiveCamBand')) {
      var band = document.createElement('div');
      band.id = 'hondaLiveCamBand';
      band.className = 'is-cam-off';
      band.innerHTML = [
        '<svg width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;">' +
        '<defs><filter id="hlcHdrFilter" color-interpolation-filters="sRGB"><feComponentTransfer>' +
        '<feFuncR id="hlcHdrR" type="table" tableValues="0 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9 1"/>' +
        '<feFuncG id="hlcHdrG" type="table" tableValues="0 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9 1"/>' +
        '<feFuncB id="hlcHdrB" type="table" tableValues="0 0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9 1"/>' +
        '</feComponentTransfer></filter></defs></svg>',
        '<video id="hondaLiveCamVideo" autoplay playsinline muted></video>',
        '<div id="hlcBeautyMask"></div>',
        '<div class="hlc-fade"></div>',
        '<div class="hlc-badge"><span class="hlc-dot"></span><span>LIVE · CIBIRU</span></div>',
        '<div class="hlc-off-panel">',
        '  <div class="hlc-off-title">Kamera Mati</div>',
        '  <div class="hlc-off-sub" id="hlcOffSub">Atur Camera Control &amp; Video Proc Amp lewat tombol ⚙ di kanan atas.</div>',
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
      sh.setAttribute('aria-label', 'Pengaturan Kamera Studio');
      sh.innerHTML = [
        '<div class="hlc-sh-head">',
        '  <div class="hlc-sh-title">Pengaturan Kamera Studio</div>',
        '  <button type="button" class="hlc-sh-close" id="hlcSheetClose" aria-label="Tutup">×</button>',
        '</div>',
        '<div id="hlcPreviewBox">',
        '  <video id="hlcPreviewVideo" autoplay playsinline muted></video>',
        '  <div id="hlcPreviewGlow"></div>',
        '  <div class="hlc-pv-pill"><span class="hlc-pv-dot"></span><span>Preview Langsung</span></div>',
        '  <div class="hlc-pv-off"><span>Kamera belum aktif</span><button type="button" class="hlc-pv-btn" id="hlcPreviewStartBtn">Nyalakan Kamera</button></div>',
        '</div>',
        '<div class="hlc-preset-bar" id="hlcPresetBar">',
        '  <button type="button" class="hlc-preset-btn is-on" data-p="0">P1 · Bright</button>',
        '  <button type="button" class="hlc-preset-btn" data-p="1">P2 · Malam</button>',
        '  <button type="button" class="hlc-preset-btn" data-p="2">P3 · Studio</button>',
        '  <button type="button" class="hlc-preset-btn" data-p="3">P4 · Asli</button>',
        '</div>',
        '<div class="hlc-sh-row" style="margin-bottom:10px;justify-content:space-between;">',
        '  <span id="hlcPresetMsg" style="font-size:10px;font-weight:600;color:#545B66;flex:1 1 auto;min-width:0;">Auto-deteksi aktif saat kamera dinyalakan.</span>',
        '  <button type="button" class="hlc-sh-btn" id="hlcAutoTuneBtn" style="height:34px;font-size:11px;padding:0 12px;">✨ Auto</button>',
        '  <button type="button" class="hlc-sh-btn is-on" id="hlcSavePresetBtn" style="height:34px;font-size:11px;padding:0 14px;">Simpan</button>',
        '</div>',
        '<div class="hlc-tabs">',
        '  <button type="button" class="hlc-tab is-on" data-tab="cam">Camera Control</button>',
        '  <button type="button" class="hlc-tab" data-tab="proc">Video Proc Amp</button>',
        '</div>',
        '<div class="hlc-pane is-on" id="hlcPaneCam">',
        '  <div class="hlc-sh-group">',
        '    <div class="hlc-sh-lbl"><span>Sumber Kamera</span><span>HP / Webcam USB / Virtual</span></div>',
        '    <div class="hlc-sh-row">',
        '      <select id="hlcDeviceSelect" class="hlc-sh-select"><option value="">Otomatis (Depan)</option></select>',
        '      <button type="button" class="hlc-sh-btn" id="hlcRefreshDevBtn">Scan</button>',
        '    </div>',
        '    <div class="hlc-sh-row" style="margin-top:6px;">',
        '      <button type="button" class="hlc-sh-btn" id="hlcFaceFront" style="flex:1;">Depan</button>',
        '      <button type="button" class="hlc-sh-btn" id="hlcFaceBack" style="flex:1;">Belakang</button>',
        '    </div>',
        '  </div>',
        '  <div class="hlc-sh-group">',
        '    <div class="hlc-sh-lbl"><span>Kualitas Video</span><span>16:9 Wide</span></div>',
        '    <select id="hlcQualitySelect" class="hlc-sh-select" style="width:100%;">',
        '      <option value="auto">Otomatis (Sesuai Sensor)</option>',
        '      <option value="480p">480p · Hemat Daya</option>',
        '      <option value="720p">720p HD · Seimbang</option>',
        '      <option value="1080p">1080p Full HD · 30fps (Tajam)</option>',
        '      <option value="1080p60">1080p Full HD · 60fps (Smooth iP)</option>',
        '    </select>',
        '  </div>',
        '  <div class="hlc-sh-group">',
        '    <div class="hlc-sh-lbl"><span>Zoom / Lensa</span><span id="hlcZoomVal">100%</span></div>',
        '    <div class="hlc-sh-row" style="margin-bottom:6px;">',
        '      <button type="button" class="hlc-sh-btn hlc-lens-btn" data-z="0.6" style="flex:1;">0.6× Ultra</button>',
        '      <button type="button" class="hlc-sh-btn hlc-lens-btn" data-z="1.0" style="flex:1;">1× Normal</button>',
        '      <button type="button" class="hlc-sh-btn hlc-lens-btn" data-z="1.5" style="flex:1;">1.5×</button>',
        '    </div>',
        '    <input type="range" class="hlc-sh-range" id="hlcZoomRange" min="100" max="220" step="5" value="100">',
        '    <div class="hlc-sh-hint" id="hlcSensorInfo" style="margin-top:4px;">Nyalakan kamera untuk cek sensor hardware HP/webcam.</div>',
        '  </div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Pan (Kiri ↔ Kanan)</span><span id="hlcPanXVal">50%</span></div><input type="range" class="hlc-sh-range" id="hlcPanXRange" min="0" max="100" step="1" value="50"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Tilt (Atas ↕ Bawah)</span><span id="hlcPosYVal">42%</span></div><input type="range" class="hlc-sh-range" id="hlcPosYRange" min="0" max="100" step="1" value="42"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Roll (Putar)</span><span id="hlcRollVal">0°</span></div><input type="range" class="hlc-sh-range" id="hlcRollRange" min="-15" max="15" step="1" value="0"></div>',
        '  <div id="hlcHwControls"></div>',
        '  <div class="hlc-sh-row" style="justify-content:space-between;margin-top:8px;">',
        '    <button type="button" class="hlc-sh-btn" id="hlcStabSw" style="flex:1;">Stabilisasi</button>',
        '    <button type="button" class="hlc-sh-btn" id="hlcMirrorSw" style="flex:1;">Mirror</button>',
        '    <button type="button" class="hlc-sh-btn" id="hlcResetCamBtn" style="flex:1;">Default</button>',
        '  </div>',
        '</div>',
        '<div class="hlc-pane" id="hlcPaneProc">',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Brightness</span><span id="hlcBrightVal">100%</span></div><input type="range" class="hlc-sh-range" id="hlcBrightRange" min="50" max="150" step="2" value="100"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Contrast</span><span id="hlcContrastVal">100%</span></div><input type="range" class="hlc-sh-range" id="hlcContrastRange" min="50" max="150" step="2" value="100"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Saturation</span><span id="hlcSatVal">100%</span></div><input type="range" class="hlc-sh-range" id="hlcSatRange" min="0" max="200" step="5" value="100"></div>',

        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>White Balance (Dingin ↔ Hangat)</span><span id="hlcWbVal">Netral</span></div><input type="range" class="hlc-sh-range" id="hlcWbRange" min="-20" max="20" step="1" value="0"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Beauty / Haluskan Pori (Wajah)</span><span id="hlcSmoothVal">35%</span></div><input type="range" class="hlc-sh-range" id="hlcSmoothRange" min="0" max="100" step="5" value="35"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Cerah / Putih Wajah</span><span id="hlcFaceLiftVal">20%</span></div><input type="range" class="hlc-sh-range" id="hlcFaceLiftRange" min="0" max="100" step="5" value="20"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>HDR / Redam Cahaya (Dynamic Range)</span><span id="hlcHdrVal">50%</span></div><input type="range" class="hlc-sh-range" id="hlcHdrRange" min="0" max="100" step="5" value="50"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Backlight / Low Light Boost</span><span id="hlcBacklightVal">0%</span></div><input type="range" class="hlc-sh-range" id="hlcBacklightRange" min="0" max="100" step="5" value="0"></div>',
        '  <details class="hlc-adv"><summary>Pengaturan Lanjutan (Hue &amp; Anti-Flicker)</summary>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Hue / Tint</span><span id="hlcHueVal">0°</span></div><input type="range" class="hlc-sh-range" id="hlcHueRange" min="-30" max="30" step="1" value="0"></div>',
        '  <div class="hlc-sh-group"><div class="hlc-sh-lbl"><span>Anti-Flicker Lampu</span><span>Hz</span></div><select id="hlcFlickerSelect" class="hlc-sh-select" style="width:100%;"><option value="50">50 Hz · Indonesia (Disarankan)</option><option value="60">60 Hz</option><option value="auto">Auto</option></select></div>',
        '  </details>',
        '  <div class="hlc-sh-row" style="margin-top:8px;">',
        '    <button type="button" class="hlc-sh-btn" id="hlcResetProcBtn" style="flex:1;">Default Warna</button>',
        '  </div>',
        '  <div class="hlc-sh-hint">Tip: semua kontrol berjalan 120fps langsung di GPU (cocok untuk webcam USB maupun kamera HP).</div>',
        '</div>'
      ].join('');
      document.body.appendChild(sh);

      document.getElementById('hlcSheetClose').addEventListener('click', closeCamSheet);
      document.querySelectorAll('#hlcSheet .hlc-tab').forEach(function (b) {
        b.addEventListener('click', function () { switchSheetTab(b.getAttribute('data-tab')); });
      });
      document.getElementById('hlcRefreshDevBtn').addEventListener('click', populateMediaDevices);
      document.getElementById('hlcDeviceSelect').addEventListener('change', function (e) { camCfg.deviceId = e.target.value || ''; saveCamCfg(); applyCamVisualVars(); if (camEnabled) startCamera(); });
      document.getElementById('hlcQualitySelect').addEventListener('change', function (e) { camCfg.quality = e.target.value || '720p'; saveCamCfg(); if (camEnabled) startCamera(); });
      document.getElementById('hlcFaceFront').addEventListener('click', function () { camCfg.deviceId = ''; camCfg.facingMode = 'user'; camCfg.mirror = true; saveCamCfg(); applyCamVisualVars(); if (camEnabled) startCamera(); });
      document.getElementById('hlcFaceBack').addEventListener('click', function () { camCfg.deviceId = ''; camCfg.facingMode = 'environment'; camCfg.mirror = false; saveCamCfg(); applyCamVisualVars(); if (camEnabled) startCamera(); });

      function bindRange(id, key, scale) {
        var el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', function (e) {
          camCfg[key] = Number(e.target.value) / (scale || 1);
          saveCamCfg();
          applyCamVisualVars();
        });
      }
      bindRange('hlcPanXRange', 'panX');
      bindRange('hlcPosYRange', 'posY');
      bindRange('hlcRollRange', 'roll');
      bindRange('hlcZoomRange', 'zoom', 100);
      bindRange('hlcBrightRange', 'brightness');
      bindRange('hlcContrastRange', 'contrast');
      bindRange('hlcSatRange', 'saturation');
      bindRange('hlcHueRange', 'hue');
      bindRange('hlcWbRange', 'whiteBalance');
      bindRange('hlcHdrRange', 'hdr');
      bindRange('hlcBacklightRange', 'backlight');
      bindRange('hlcSmoothRange', 'smooth');
      bindRange('hlcFaceLiftRange', 'faceLift');
      document.getElementById('hlcFlickerSelect').addEventListener('change', function (e) { camCfg.flicker = e.target.value || '50'; saveCamCfg(); });
      document.querySelectorAll('#hlcSheet .hlc-preset-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = parseInt(btn.getAttribute('data-p'), 10) || 0;
          activePreset = idx;
          var p = camPresets[idx];
          if (p && p.cfg) {
            Object.keys(p.cfg).forEach(function (k) {
              if (k !== 'deviceId' && k !== 'facingMode' && k !== 'quality') camCfg[k] = p.cfg[k];
            });
          }
          saveCamCfg();
          applyCamVisualVars();
          var pm = document.getElementById('hlcPresetMsg');
          if (pm) pm.textContent = 'Preset aktif: ' + (p ? p.name : ('P' + (idx + 1)));
        });
      });
      document.getElementById('hlcPreviewStartBtn').addEventListener('click', startCamera);
      document.getElementById('hlcAutoTuneBtn').addEventListener('click', function () { autoDetectBestCamera(true); });
      document.getElementById('hlcSavePresetBtn').addEventListener('click', function () {
        if (!camPresets[activePreset]) return;
        camPresets[activePreset].cfg = Object.assign({}, camCfg);
        savePresets();
        var pm = document.getElementById('hlcPresetMsg');
        if (pm) pm.textContent = 'Tersimpan ke ' + camPresets[activePreset].name + '!';
      });

      document.querySelectorAll('.hlc-lens-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var z = parseFloat(btn.getAttribute('data-z')) || 1.0;
          camCfg.zoom = 1.0;
          applyHardwareZoom(z < 1.0 && hwZoomCaps ? hwZoomCaps.min : z);
          saveCamCfg(); applyCamVisualVars();
        });
      });
      document.getElementById('hlcStabSw').addEventListener('click', function () { camCfg.stabilize = !camCfg.stabilize; saveCamCfg(); applyCamVisualVars(); });
      document.getElementById('hlcMirrorSw').addEventListener('click', function () { camCfg.mirror = !camCfg.mirror; saveCamCfg(); applyCamVisualVars(); });
      document.getElementById('hlcResetCamBtn').addEventListener('click', function () {
        camCfg.panX = 50; camCfg.posY = 42; camCfg.roll = 0; camCfg.zoom = 1.0; camCfg.stabilize = false;
        applyHardwareZoom(1.0); saveCamCfg(); applyCamVisualVars();
      });
      document.getElementById('hlcResetProcBtn').addEventListener('click', function () {
        camCfg.brightness = 100; camCfg.contrast = 100; camCfg.saturation = 100;
        camCfg.hue = 0; camCfg.whiteBalance = 0; camCfg.backlight = 0; camCfg.smooth = 0; camCfg.faceLift = 0;
        saveCamCfg(); applyCamVisualVars();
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
      '  <img class="hml-wing" src="logo-honda-wing.png?v=279" alt="Honda">',
      '  <div class="hml-brand">Daya Motor Cibiru · Bandung</div>',
      '  <h1 class="hml-title">Pilih Mode Aplikasi</h1>',
      '  <div class="hml-status-pill" style="display:none;"><span class="hml-status-dot" id="hmlStatusDot"></span><span id="hmlStatusTxt">TikTok WS · TTS</span></div>',
      '</div>',
      '<div class="hml-body">',
      '  <div class="hml-cards">',
      '    <button type="button" class="hml-card" id="hmlLiveGroupBtn" data-mode="live_group">',
      '      <span class="hml-ico is-live"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/></svg></span>',
      '      <span class="hml-meta"><span class="hml-name-row"><span class="hml-name">Live</span><span class="hml-badge">LIVE</span></span><span class="hml-desc">Pilih: Live Biasa atau Live Kamera</span></span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '    <div id="hmlLiveSubOpts" style="display:none;grid-template-columns:1fr 1fr;gap:10px;margin:-4px 0 2px;">',
      '      <button type="button" class="hml-card" data-mode="live" style="padding:12px 12px;border-radius:16px;gap:8px;justify-content:center;text-align:center;flex-direction:column;">',
      '        <span class="hml-name" style="font-size:13.5px;font-weight:800;">Live Biasa</span>',
      '        <span class="hml-desc" style="font-size:10.5px;">2 HP / Mic Aktif</span>',
      '      </button>',
      '      <button type="button" class="hml-card" data-mode="live_cam" style="padding:12px 12px;border-radius:16px;gap:8px;justify-content:center;text-align:center;flex-direction:column;">',
      '        <span class="hml-name" style="font-size:13.5px;font-weight:800;">Live Kamera</span>',
      '        <span class="hml-desc" style="font-size:10.5px;">1 HP · Camera Control</span>',
      '      </button>',
      '    </div>',
      '    <button type="button" class="hml-card" data-mode="compact">',
      '      <span class="hml-ico is-cmp"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="10" y2="10"/><line x1="12" x2="12" y1="10" y2="10"/><line x1="16" x2="16" y1="10" y2="10"/><line x1="8" x2="8" y1="14" y2="14"/><line x1="12" x2="12" y1="14" y2="14"/><line x1="16" x2="16" y1="14" y2="14"/><line x1="8" x2="16" y1="18" y2="18"/></svg></span>',
      '      <span class="hml-meta"><span class="hml-name-row"><span class="hml-name">Kalkulator</span></span><span class="hml-desc">Rincian OTR, DP, Total &amp; Input Ketik DP</span></span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '    <button type="button" class="hml-card" data-mode="game">',
      '      <span class="hml-ico is-game" style="background:linear-gradient(135deg,#007AFF,#128C4A);color:#fff;"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg></span>',
      '      <span class="hml-meta"><span class="hml-name-row"><span class="hml-name">Game</span><span class="hml-badge" style="background:#128C4A;color:#fff;">3 GAME</span></span><span class="hml-desc">Kuis 4-in-1 · Bengkel Custom · Balap GP</span></span>',
      '      <svg class="hml-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
      '    </button>',
      '  </div>',
      '  <div class="hml-footer">',
      '    <div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;">',
      '      <button type="button" class="hml-rem-pill' + (rememberLast ? ' is-on' : '') + '" id="hmlRememberBtn"><span>Ingat pilihan terakhir</span><span class="hml-sw" aria-hidden="true"></span></button>',
      '      <button type="button" class="hml-rem-pill" id="hmlFullscreenBtn" style="height:36px;padding:0 13px;"><span>Layar Penuh</span></button>',
      '    </div>',
      '    <div class="hml-credit">Dion Prayoga · 0851-5507-0692 · v466</div>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);
    wrap.querySelectorAll('.hml-card').forEach(function (btn) { btn.addEventListener('click', function () { var dm = btn.getAttribute('data-mode'); if (dm === 'live_group') { var sub = document.getElementById('hmlLiveSubOpts'); if (sub) sub.style.display = (sub.style.display === 'grid') ? 'none' : 'grid'; return; } applyMode(dm || 'live'); }); });
    var remBtn = document.getElementById('hmlRememberBtn');
    if (remBtn) remBtn.addEventListener('click', function () { rememberLast = !rememberLast; remBtn.classList.toggle('is-on', rememberLast); try { localStorage.setItem(STORAGE_REMEMBER, rememberLast ? '1' : '0'); } catch (e) {} });
    var fsBtn = document.getElementById('hmlFullscreenBtn');
    function syncFsBtn() {
      if (!fsBtn) return;
      var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fsBtn.classList.toggle('is-on', isFs);
      var sp = fsBtn.querySelector('span');
      if (sp) sp.textContent = isFs ? 'Keluar Full' : 'Layar Penuh';
    }
    if (fsBtn) {
      var el = document.documentElement;
      var canFs = !!(el.requestFullscreen || el.webkitRequestFullscreen);
      if (!canFs) { fsBtn.style.display = 'none'; }
      else {
        fsBtn.addEventListener('click', function () {
          try {
            var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
            if (isFs) {
              var ex = document.exitFullscreen || document.webkitExitFullscreen;
              if (ex) ex.call(document);
            } else {
              if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
              else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
            }
          } catch (e) {}
        });
        document.addEventListener('fullscreenchange', syncFsBtn);
        document.addEventListener('webkitfullscreenchange', syncFsBtn);
        syncFsBtn();
      }
    }
    if (!document.getElementById('hmlQuickHomeBtn')) {
      var qh = document.createElement('button'); qh.type = 'button'; qh.id = 'hmlQuickHomeBtn';
      qh.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg><span>Mode</span>';
      qh.addEventListener('click', openLauncher); document.body.appendChild(qh);
    }
    if (!document.getElementById('hmlCompactTitle')) {
      var ct = document.createElement('div'); ct.id = 'hmlCompactTitle'; ct.textContent = 'Kalkulator Cicilan'; document.body.appendChild(ct);
    if (!document.getElementById('hlcWaUnderCalc')) {
      var wb = document.createElement('div'); wb.id = 'hlcWaUnderCalc';
      wb.innerHTML = '<div class="hwc-l"><span class="hwc-t">Dion Prayoga · Daya Motor Cibiru</span><span class="hwc-s">Gratis Ongkir Bandung Raya · 0851-5507-0692</span></div><span class="hwc-b">Tanya Santai</span>';
      var cs = document.getElementById('hmlCalcSummary');
      if (cs && cs.parentNode) cs.parentNode.insertBefore(wb, cs.nextSibling);
      else document.body.appendChild(wb);
    }
    }
  }


  // v481: Native Android Back gesture / Back button -> closes open sheets OR returns to Mode Launcher (never exits app abruptly!)
  var __hmlNavStateActive = false;
  function pushModeHistoryGuard(mode) {
    try {
      if (!window.history || !window.history.pushState) return;
      if (!__hmlNavStateActive) {
        window.history.pushState({ hondaApp: true, screen: 'mode', mode: mode || '' }, '');
        __hmlNavStateActive = true;
      } else {
        window.history.replaceState({ hondaApp: true, screen: 'mode', mode: mode || '' }, '');
      }
    } catch (eH) {}
  }
  window.addEventListener('popstate', function () {
    try {
      var psSheet = document.getElementById('psSettingsSheet');
      if (psSheet && (psSheet.classList.contains('is-open') || psSheet.classList.contains('open'))) {
        var cBtn = document.getElementById('pssCloseBtn');
        if (cBtn) cBtn.click(); else psSheet.classList.remove('is-open', 'open');
        pushModeHistoryGuard(currentMode);
        return;
      }
      var anyModal = document.querySelector('#pickerSheet.is-open, .modal.open, #sheet.open, #hlcCamSheet.is-open');
      if (anyModal) {
        anyModal.classList.remove('is-open', 'open');
        pushModeHistoryGuard(currentMode);
        return;
      }
      var launcher = document.getElementById('hondaModeLauncher');
      if (launcher && !launcher.classList.contains('is-open')) {
        __hmlNavStateActive = false;
        openLauncher();
        return;
      }
    } catch (eP) {}
  });
  function toggleAppFullscreen() {
    var el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) ex.call(document);
    } else {
      if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }
  }
  function isAppFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function syncAllFsButtons() {
    var on = isAppFullscreen();
    var hBtn = document.getElementById('hmlHeaderFsBtn');
    if (hBtn) {
      hBtn.textContent = on ? 'Keluar Full' : 'Full Screen';
      hBtn.classList.toggle('is-fs-active', on);
    }
    var sBtn = document.getElementById('hmlSettingsFsBtn');
    if (sBtn) sBtn.textContent = on ? 'Keluar Full' : 'Full Screen';
  }
  document.addEventListener('fullscreenchange', syncAllFsButtons);
  document.addEventListener('webkitfullscreenchange', syncAllFsButtons);

  function injectSettingsHeaderFs() {
    var closeBtn = document.getElementById('pssCloseBtn');
    if (!closeBtn || !closeBtn.parentNode) return;
    if (document.getElementById('hmlHeaderFsBtn')) { syncAllFsButtons(); return; }
    var hdr = closeBtn.parentNode;
    var wrap = document.createElement('div');
    wrap.id = 'hmlHeaderActions';
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-left:auto;flex-shrink:0;';
    var fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.id = 'hmlHeaderFsBtn';
    fsBtn.className = 'pss-action-btn hml-hdr-fs-btn';
    fsBtn.setAttribute('aria-label', 'Toggle Layar Penuh');
    fsBtn.textContent = isAppFullscreen() ? 'Keluar Full' : 'Full Screen';
    var cs = window.getComputedStyle ? window.getComputedStyle(closeBtn) : null;
    var cr = closeBtn.getBoundingClientRect ? closeBtn.getBoundingClientRect() : null;
    var hPx = (cr && cr.height >= 22 && cr.height <= 40) ? Math.round(cr.height) + 'px' : '28px';
    var fSz = (cs && cs.fontSize) ? cs.fontSize : '12px';
    var fWt = (cs && cs.fontWeight) ? cs.fontWeight : '600';
    var pLr = (cs && cs.paddingLeft) ? cs.paddingLeft : '12px';
    var bRd = (cs && cs.borderRadius) ? cs.borderRadius : '999px';
    var bgC = (cs && cs.backgroundColor) ? cs.backgroundColor : '#FFFFFF';
    var fgC = (cs && cs.color) ? cs.color : '#1D1D1F';
    var bdr = (cs && cs.border) ? cs.border : '1px solid rgba(29,29,31,0.10)';
    var shd = (cs && cs.boxShadow) ? cs.boxShadow : '0 1px 2px rgba(0,0,0,0.06)';
    fsBtn.style.cssText = 'height:' + hPx + ';padding:0 ' + pLr + ';border-radius:' + bRd + ';font-size:' + fSz + ';font-weight:' + fWt + ';border:' + bdr + ';background:' + bgC + ';color:' + fgC + ';box-shadow:' + shd + ';white-space:nowrap;cursor:pointer;line-height:1;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;';
    fsBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleAppFullscreen();
      setTimeout(syncAllFsButtons, 180);
    });
    hdr.insertBefore(wrap, closeBtn);
    wrap.appendChild(fsBtn);
    wrap.appendChild(closeBtn);
    syncAllFsButtons();
  }

  // Ensure settings header button + rows are ALWAYS injected whenever user taps Atur/Settings or sheet mounts
  document.addEventListener('click', function () {
    setTimeout(function () { injectSettingsHeaderFs(); if (typeof injectSettingsRows === 'function') injectSettingsRows(); }, 60);
    setTimeout(function () { injectSettingsHeaderFs(); if (typeof injectSettingsRows === 'function') injectSettingsRows(); }, 260);
  }, true);
  try {
    var __hmlFsObs = new MutationObserver(function () {
      if (document.getElementById('pssCloseBtn') && !document.getElementById('hmlHeaderFsBtn')) {
        injectSettingsHeaderFs();
      }
      if (findSettingsListEl() && !document.getElementById('hmlSettingsRow')) {
        injectSettingsRows();
      }
    });
    if (document.body) __hmlFsObs.observe(document.body, { childList: true, subtree: true });
    else document.addEventListener('DOMContentLoaded', function () {
      __hmlFsObs.observe(document.body, { childList: true, subtree: true });
    });
  } catch (eObs) {}

  function findSettingsListEl() {
    var sheet = document.getElementById('psSettingsSheet');
    if (!sheet) return null;
    var el = sheet.querySelector('.pss-list, .pss-body, .pss-content, .pss-scroll');
    if (el) return el;
    var stats = sheet.querySelector('.pss-stats');
    if (stats && stats.parentNode) return stats.parentNode;
    var anyRow = sheet.querySelector('.pss-row');
    if (anyRow && anyRow.parentNode) return anyRow.parentNode;
    return null;
  }

  function injectSettingsRows() {
    injectSettingsHeaderFs();
    var list = findSettingsListEl();
    if (!list || document.getElementById('hmlSettingsRow')) return;
    var modeRow = document.createElement('div'); modeRow.className = 'pss-row'; modeRow.id = 'hmlSettingsRow';
    modeRow.innerHTML = '<div class="pss-info"><div class="pss-name">Mode Aplikasi</div><div class="pss-desc" id="hmlCurModeLbl">Aktif: Mode Live</div></div><button type="button" class="pss-action-btn" id="hmlOpenLauncherBtn">Ganti Mode</button>';
    var mirRow = document.createElement('div'); mirRow.className = 'pss-row'; mirRow.id = 'hmlMirrorRow'; mirRow.style.display = (currentMode === 'live_cam') ? 'flex' : 'none';
    mirRow.innerHTML = '<div class="pss-info"><div class="pss-name">Mirror Kamera</div><div class="pss-desc">Balik horizontal feed kamera depan</div></div><button type="button" class="ios-sw' + (camCfg.mirror ? ' is-on' : '') + '" id="swHmlMirror" aria-label="Toggle Mirror Kamera"></button>';
    var stats = list.querySelector('.pss-stats');
    var fsRow = document.createElement('div'); fsRow.className = 'pss-row'; fsRow.id = 'hmlSettingsFsRow';
    var _isFsInit = !!(document.fullscreenElement || document.webkitFullscreenElement);
    fsRow.innerHTML = '<div class="pss-info"><div class="pss-name">Layar Penuh</div><div class="pss-desc">Sembunyikan bar browser saat live</div></div><button type="button" class="pss-action-btn" id="hmlSettingsFsBtn">' + (_isFsInit ? 'Keluar Full' : 'Full Screen') + '</button>';
    var zephyrRow = document.createElement('div'); zephyrRow.className = 'pss-row'; zephyrRow.id = 'hmlZephyrStatusRow';
    zephyrRow.innerHTML = '<div class="pss-info"><div class="pss-name">Status Suara Zephyr &amp; Kuota</div><div class="pss-desc" id="hmlZephyrStatusDesc">Ketuk Cek untuk lihat sisa cooldown / status token</div></div><button type="button" class="pss-action-btn" id="hmlZephyrCheckBtn">Cek</button>';
    var demoRow = document.createElement('div'); demoRow.className = 'pss-row'; demoRow.id = 'hmlSettingsDemoRow';
    demoRow.innerHTML = '<div class="pss-info"><div class="pss-name">Mode Demo &amp; Tes Notif</div><div class="pss-desc">Tes notif gabung &amp; simulasi komentar untuk cek posisi</div></div><button type="button" class="pss-action-btn" id="hmlDemoNotifBtn">Tes Demo</button>';
    list.insertBefore(mirRow, list.firstChild); list.insertBefore(demoRow, mirRow); list.insertBefore(zephyrRow, demoRow); list.insertBefore(fsRow, zephyrRow); list.insertBefore(modeRow, fsRow);
    var _zCheckBtn = document.getElementById('hmlZephyrCheckBtn');
    var _zDesc = document.getElementById('hmlZephyrStatusDesc');
    var _refreshZephyrStatus = function () {
      if (!_zDesc) return;
      _zDesc.textContent = 'Mengecek server Termux...';
      _zDesc.style.color = '';
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 2500);
      fetch('http://127.0.0.1:8081/health', ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) { clearTimeout(tm); if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0)); return r.json(); })
        .then(function (j) {
          var cdSec = Math.ceil(Number(j && j.cooldownMsLeft || 0) / 1000);
          var st = (j && j.stats) || {};
          var keys = Number(j && j.keysConfigured || 0);
          var cFiles = Number(j && j.cacheFiles || 0);
          if (cdSec > 0) {
            _zDesc.textContent = 'LIMIT/JEDA ' + cdSec + ' dtk · OK ' + (st.zephyrOk || 0) + ' · Cache ' + cFiles + ' · Key ' + keys;
            _zDesc.style.color = '#D97706';
          } else if (keys === 0) {
            _zDesc.textContent = 'API Key belum di-set di Termux';
            _zDesc.style.color = '#DC2626';
          } else {
            var extraInfo = (j && j.totalSlots ? ' · Slot ' + (j.availableSlots || 0) + '/' + j.totalSlots : '') + (j && typeof j.askCacheCount === 'number' ? ' · Ask ' + j.askCacheCount : '') + (j && typeof j.classifyCacheCount === 'number' ? ' · Cls ' + j.classifyCacheCount : '');
            _zDesc.textContent = 'Aktif (' + (j.voice || 'Zephyr') + ') · WAV ' + cFiles + ' · Key ' + keys + extraInfo;
            _zDesc.style.color = '#16A34A';
          }
        })
        .catch(function (err1) {
          clearTimeout(tm);
          fetch('http://localhost:8081/health', { cache: 'no-store' })
            .then(function (r) { if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0)); return r.json(); })
            .then(function (j) {
              var cdSec = Math.ceil(Number(j && j.cooldownMsLeft || 0) / 1000);
              var st = (j && j.stats) || {};
              var keys = Number(j && j.keysConfigured || 0);
              var cFiles = Number(j && j.cacheFiles || 0);
              if (cdSec > 0) {
                _zDesc.textContent = 'LIMIT/JEDA ' + cdSec + ' dtk · OK ' + (st.zephyrOk || 0) + ' · Cache ' + cFiles + ' · Key ' + keys;
                _zDesc.style.color = '#D97706';
              } else {
                var extraInfoL = (j && j.totalSlots ? ' · Slot ' + (j.availableSlots || 0) + '/' + j.totalSlots : '') + (j && typeof j.askCacheCount === 'number' ? ' · Ask ' + j.askCacheCount : '') + (j && typeof j.classifyCacheCount === 'number' ? ' · Cls ' + j.classifyCacheCount : '');
                _zDesc.textContent = 'Aktif (' + (j.voice || 'Zephyr') + ') · WAV ' + cFiles + ' · Key ' + keys + extraInfoL;
                _zDesc.style.color = '#16A34A';
              }
            })
            .catch(function (err2) {
              var msg = (err1 && err1.message) || (err2 && err2.message) || 'network blocked';
              _zDesc.textContent = 'Gagal konek: ' + msg;
              _zDesc.style.color = '#DC2626';
            });
        });
    };
    if (_zCheckBtn) _zCheckBtn.addEventListener('click', _refreshZephyrStatus);
    var _psBtn = document.querySelector('[aria-controls="psSettingsSheet"], #psSettingsBtn, .ps-gear-btn');
    if (_psBtn) _psBtn.addEventListener('click', function () { setTimeout(_refreshZephyrStatus, 220); });
    setTimeout(_refreshZephyrStatus, 600);
    document.getElementById('hmlOpenLauncherBtn').addEventListener('click', function () { var c = document.getElementById('pssCloseBtn'); if (c) c.click(); openLauncher(); });
    var _sFsBtn = document.getElementById('hmlSettingsFsBtn');
    if (_sFsBtn) {
      var _syncSetFs = function () { _sFsBtn.textContent = (document.fullscreenElement || document.webkitFullscreenElement) ? 'Keluar Full' : 'Full Screen'; };
      _sFsBtn.addEventListener('click', function () {
        var el = document.documentElement;
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          var ex = document.exitFullscreen || document.webkitExitFullscreen;
          if (ex) ex.call(document);
        } else {
          if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
          else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        }
        setTimeout(_syncSetFs, 180);
      });
      document.addEventListener('fullscreenchange', _syncSetFs);
      document.addEventListener('webkitfullscreenchange', _syncSetFs);
    }
    var _demoBtn = document.getElementById('hmlDemoNotifBtn');
    if (_demoBtn) {
      _demoBtn.addEventListener('click', function () {
        var c = document.getElementById('pssCloseBtn'); if (c) c.click();
        var bdg = document.getElementById('hqaBadge');
        var qEl = document.getElementById('hqaQuestion');
        var aEl = document.getElementById('hqaAnswer');
        var strip = document.getElementById('honda-qa-strip');
        if (bdg) { bdg.textContent = 'GABUNG'; bdg.className = 'hqa-badge'; }
        if (qEl) qEl.textContent = 'Kak @rina_bandung baru bergabung';
        if (aEl) aEl.textContent = 'Halo Kak Rina! Komen tipe motor & DP ya, langsung aku hitungin santai';
        if (strip) { strip.classList.remove('is-flash'); void strip.offsetWidth; strip.classList.add('is-flash'); }
        clearTimeout(window.__hmlDemoTimer);
        window.__hmlDemoTimer = setTimeout(function () {
          if (bdg) bdg.textContent = 'KOMEN';
          if (qEl) qEl.textContent = 'Kak @budi_cibiru: PCX 160 ABS DP 5jt tenor 35 berapa?';
          if (aEl) aEl.textContent = 'Udah tampil di layar ya Kak! Promo aktif langsung potong DP & cicilan.';
          if (strip) { strip.classList.remove('is-flash'); void strip.offsetWidth; strip.classList.add('is-flash'); }
        }, 4200);
      });
    }
    document.getElementById('swHmlMirror').addEventListener('click', function () { camCfg.mirror = !camCfg.mirror; saveCamCfg(); applyCamVisualVars(); });
  }

  function buildQaStrip() {
    // Badges now live cleanly inside #hmlCalcSummary (#hmlStageLeftBadges)
    if (document.getElementById('honda-qa-strip')) return;
    var el = document.createElement('div');
    el.id = 'honda-qa-strip';
    el.innerHTML = '<div class="hqa-top"><span class="hqa-badge" id="hqaBadge">LIVE</span><span class="hqa-q" id="hqaQuestion">Tulis tipe motor &amp; tenor di komentar ya</span></div><div class="hqa-a"><span class="hqa-a-txt" id="hqaAnswer">Halo Kak! Komen aja tipenya, langsung aku hitungin santai</span><span class="hqa-ticks" aria-hidden="true">✓✓</span></div>';

    function mountIntoDeck() {
      var dealerBar = document.getElementById('iosDealerBar');
      if (dealerBar && dealerBar.parentNode) {
        if (el.previousSibling !== dealerBar) {
          if (dealerBar.nextSibling) dealerBar.parentNode.insertBefore(el, dealerBar.nextSibling);
          else dealerBar.parentNode.appendChild(el);
        }
        return true;
      }
      var stack = document.querySelector('.main .stack');
      if (stack) {
        if (el.parentNode !== stack) stack.appendChild(el);
        return false;
      }
      return false;
    }
    if (!mountIntoDeck()) {
      var stack = document.querySelector('.main .stack');
      if (stack) stack.appendChild(el);
      var mTries = 0;
      var mIv = setInterval(function () {
        mTries++;
        if (mountIntoDeck() || mTries > 30) clearInterval(mIv);
      }, 200);
    }

    var flashTimer = null;
    function setQa(tag, user, question, answer, isNonHonda) {
      var bEl = document.getElementById('hqaBadge');
      var qEl = document.getElementById('hqaQuestion');
      var aEl = document.getElementById('hqaAnswer');
      if (!bEl || !qEl || !aEl || !answer) return;
      bEl.textContent = String(tag || 'JAWAB').slice(0, 12);
      bEl.className = 'hqa-badge' + (isNonHonda ? ' is-non-honda' : '');
      var u = String(user || '').replace(/^@/, '').trim();
      var q = String(question || '').trim();
      if (u && !/^(penonton|suara|_anon|anon)$/i.test(u)) {
        qEl.textContent = '@' + u.slice(0, 14) + (q ? ' · "' + q + '"' : '');
      } else {
        qEl.textContent = q ? '"' + q + '"' : 'Pertanyaan penonton';
      }
      aEl.textContent = String(answer).replace(/\s+/g, ' ').trim();
      el.classList.remove('is-flash');
      void el.offsetWidth;
      el.classList.add('is-flash');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(function () { el.classList.remove('is-flash'); }, 900);
    }

    function instantInfoReply(detail) {
      var c = String((detail && detail.comment) || '').toLowerCase();
      var t = String((detail && detail.topic) || '').toLowerCase();
      var m = String((detail && detail.motorName) || '').trim();
      var uRaw = String((detail && detail.user) || '').replace(/^@/, '').replace(/[^a-zA-Z0-9\s._-]/g, '').replace(/\s+/g, ' ').trim();
      var who = (uRaw && uRaw.length >= 2 && !/^(penonton|suara|_anon|anon)$/i.test(uRaw)) ? ('Kak ' + uRaw.slice(0, 12)) : 'Kak';
      if (/\b(gelo|modern\s*pisan|mantap\s*pisan|keren\s*pisan|alus\s*pisan|hade\s*pisan|edun)\b/.test(c)) {
        return { tag: 'SANTUY', ans: 'Atuh muhun ' + who + '! Cibiru mah ayeuna makin keren 😎 Hatur nuhun udah mampir!' };
      }
      if (/\b(udah\s*inden|sudah\s*inden|dah\s*inden|blm\s*datang|belum\s*datang|nunggu\s*inden|kapan\s*datang|antrean\s*inden)\b/.test(c)) {
        return { tag: 'INDEN', ans: '⏳ Sudah PO/inden, tinggal tunggu unit datang ya ' + who + ' · Info WA di bio' };
      }
      if (/\b(pengajuan\s*(ke\s*mana|kemana|lewat\s*mana|gimana)|ajukan\s*(ke\s*mana|kemana)|cara\s*(pengajuan|ajukan|daftar)|izin\s*wa)\b/.test(c)) {
        return { tag: 'WA / BIO', ans: '📲 WA / klik link di bio · Dion 0851-5507-0692' };
      }
      if (/\b(makassar|palembang|malang|jogja|yogyakarta|jakarta|tangerang|surabaya|semarang|medan|bali|lampung|sulawesi|sumatra|sumatera|kalimantan|papua|ntt|ntb|aceh|riau|batam|luar\s*jabar|luar\s*pulau)\b/.test(c)) {
        return { tag: 'AREA BDG', ans: '📍 Area Bandung saja · KTP luar BDG bisa asal Jabar + kerja di BDG (biaya pelwil)' };
      }
      if (/\b(ktp\s*luar|luar\s*(bandung|bdg|kota|daerah)|beda\s*ktp|jabar|jawa\s*barat|garut|sumedang|tasik|cianjur|subang|karawang|bekasi|bogor|depok|sukabumi|cirebon|majalengka|kuningan|indramayu|purwakarta|banjar|pangandaran|gunung\s*sindur)\b/.test(c)) {
        return { tag: 'KTP JABAR', ans: '✅ KTP Jabar + kerja di BDG: BISA (ada biaya pelwil) · Detail WA di bio' };
      }
      if (/\b(supra\s*fit|tiger\s*revo|cs\s*one|kharisma|vario\s*150|vario\s*110|vario\s*techno|beat\s*esp|beat\s*karbu|delux\w*\s*gen\s*2|led\s*old|scoopy\s*karbu)\b/.test(c)) {
        return { tag: 'UNIT BARU / TT', ans: '🔄 Udah stop produksi · Unit baru / tukar tambah via WA di bio' };
      }
      if (/\b(bonus|hadiah|helm|jaket|jas\s*hujan|toolkit|dudukan\s*plat|kelengkapan)\b/.test(c)) {
        return { tag: 'KELENGKAPAN', ans: '🎁 Bonus kelengkapan: helm, jaket, dudukan plat, toolkit' };
      }
      var isPromoArmedNow = !!window.__isPromoArmed;
      var isBeatCtx = /\bbeat\b/.test(c) || /\bbeat\b/i.test(m);
      if (/\b(potongan\s*(tenor|1x|sekali)|maksud(nya)?\s*potongan|29\s*(jadi|ke)\s*28|23\s*(jadi|ke)\s*22)\b/.test(c)) {
        return { tag: 'POT. TENOR', ans: 'Maksudnya bebas 1 kali angsuran terakhir ya ' + who + '! Contoh di promo BeAT, tenor 29 jadi 28 bln dan 23 jadi 22 bln.' };
      }
      if (/\b(masih\s*(ada|punya)\s*cicilan|double|dobel|cicilan\s*(berjalan|lain)|belum\s*lunas|take\s*over|ambil\s*lagi)\b/.test(c)) {
        return { tag: 'KREDIT', ans: 'Masih ada cicilan berjalan tetap bisa kita cek dulu peluangnya ya ' + who + ' (biasanya lihat riwayat lancar & masa angsuran). Konsul privat via WA!' };
      }
      if (/\b(nego|kurang(in)?|cashback|casback|uang\s*kembali|masuk\s*dp|potong\s*langsung)\b/.test(c)) {
        return { tag: 'NEGO/PROMO', ans: 'Di sistem kita potongan langsung mengurangi DP bayar/cicilan biar transparan ya ' + who + '. Mau atur sesuai budget? Langsung WA aja santai!' };
      }
      if (/\b(be\s*ceking|bi\s*ceking|bi\s*check|slik|macet|galbay|telat\s*bayar|blacklist)\b/.test(c)) {
        return { tag: 'CEK SLIK', ans: 'Soal riwayat kredit / SLIK paling aman kita bantu cek privat dulu lewat WA di atas ya ' + who + ', biar nggak malu & langsung dikasih solusi!' };
      }
      if (/\b(24\s*(bln|bulan)|2\s*(thn|tahun|taun)|telur|1\s*bulan)\b/.test(c)) {
        return { tag: 'TENOR', ans: 'Pilihan tenor resmi kita 11, 17, 23, 29, & 35 bulan ya ' + who + '. Kalau mau 2 tahun, paling dekat di 23 bln (promo BeAT jadi 22 bln)!' };
      }
      if (/\b(abi\s*polow|polow\s*heula|follow\s*dulu|ngumpulin\s*dp|nabung|lebaran|nuhun|hatur\s*nuhun|haturnuhun)\b/.test(c)) {
        return { tag: 'NUHUN', ans: 'Hatur nuhun pisan ' + who + '! Santai aja, doanya semoga lancar rezekinya—kapan pun siap gaskeun kita tunggu ya!' };
      }
      if (/\b(cbr\s*1000|cbr\s*600|cbr\s*250|forza|transalp|nx\s*500|shadow\s*ace|x[\s-]*adv|adv\s*350|adv\s*750|crf\s*450|dio|monkey|dax|em1|cuv|icon|big\s*bike)\b/.test(c)) {
        return { tag: 'TIDAK READY', ans: '🙏 Unit lagi nggak ready · Fokus unit reguler di layar ya' };
      }
      if (/\b(brio|mobilio|civic|hrv|crv|jazz|supra\s*mk4|iphone|i[\s-]*phone)\b/.test(c)) {
        return { tag: 'SANTUY', ans: '😅 Di sini khusus motor Honda ya ' + who + ', bukan mobil/HP!' };
      }
      if (/\b(dp\s*(apaan|kok)\s*(gede|mahal|tinggi))\b/.test(c)) {
        return { tag: 'DP MIN 15%', ans: '📌 DP sistem 15% OTR · Promo New BeAT DP bayar mulai Rp 500rb' };
      }
      if (/\b(hino|truk|truck|bus|mobil|angkot|fuso)\b/.test(c)) {
        return { tag: 'SANTUY', ans: 'Waduh gede banget itu mah ' + who + ' haha! Di sini khusus motor Honda biar enak nyelip di Bandung. Mau cek PCX atau Vario?' };
      }
      if (/\b(0\s*dp|dp\s*0|tanpa\s*dp|dp\s*nol|nol\s*dp|gratis\s*dp)\b/.test(c)) {
        if (isBeatCtx && isPromoArmedNow) {
          return { tag: 'DP MIN 15%', ans: 'Belum bisa DP 0% nih ' + who + ', aturan leasing mulai 15%. Tapi khusus New BeAT promo lagi jalan, DP bayar bisa mulai 500rb!' };
        }
        return { tag: 'DP MIN 15%', ans: 'Belum bisa DP 0% nih ' + who + ', sesuai ketentuan leasing resmi minimal DP 15% dari OTR ya!' };
      }
      if (t === 'stok' || /\b(stok|stock|ready|redi|redy|inden|indent|ada\s*(ga+|gak|nggak|engga|unit))\b/.test(c)) {
        if (/stylo/i.test(m) || /stylo/i.test(c)) return { tag: 'STOK', ans: 'Stylo 160 lagi laris manis nih ' + who + ', jadi inden 3–7 minggu. Mau amanin antrean? Colek WA di atas ya!' };
        return { tag: 'STOK', ans: 'Aman ' + who + ', ' + (m || 'unit Honda') + ' rata-rata ready stok! Cek warna yang siap kirim lewat WA di atas ya.' };
      }
      if (/\b(warna|burgundy|bergundy|merah|hitam|putih|biru|matte|doff|hijau|silver)\b/.test(c)) {
        return { tag: 'WARNA', ans: 'Warna ' + (m || 'unit Honda') + ' lumayan lengkap nih ' + who + '. Biar pas, nanti difotoin stok asli yang ready via WA ya!' };
      }
      if (/\b(fitur|spek|smartkey|keyless|abs|cbs|roadsync|cc|irit|bagasi)\b/.test(c)) {
        return { tag: 'FITUR', ans: 'Fitur unggulan ' + (m || 'unit ini') + ' udah tampil di badge atas ya ' + who + '. Mau brosur lengkapnya? WA aja santai!' };
      }
      if (t === 'leasing' || /\b(leasing|lising|lizing|finance|financing|pembiayaan|multifinance|fif|fifgroup|oto|adira|bca|bcamf|mega|mcf|maf)\b/.test(c) || /\b(bank|leasing|lising|finance)\s*(apa|naon|mana|saja|aja)\b/.test(c)) {
        try { if (window.hondaShowInfoCard) window.hondaShowInfoCard('leasing'); } catch (e) {}
        return { tag: 'LEASING', ans: '🏦 Leasing resmi: FIF, OTO, Adira, BCA & Mega · Dibantu pilihin yang paling cocok via WA' };
      }
      if (t === 'syarat' || /\b(ktp|kk|syarat|persyaratan|berkas|proses|acc|slik|survei|survey)\b/.test(c)) {
        try { if (window.hondaShowInfoCard) window.hondaShowInfoCard('syarat'); } catch (e) {}
        return { tag: 'SYARAT', ans: '📄 KTP + KK aja ' + who + ' · Proses 1–2 hari kerja, dibantu sampai ACC' };
      }
      if (t === 'tukar_tambah' || /\b(tukar\s*tambah|tt\b|trade\s*in|bekas)\b/.test(c)) {
        return { tag: 'TUKAR TAMBAH', ans: '🔄 Bisa tukar tambah ' + who + '! Cukup kirim foto & tahun motor ke WA dulu ya' };
      }
      if (t === 'ongkir' || t === 'area' || /\b(ongkir|kirim|antar|bandung|kbb|cimahi)\b/.test(c)) {
        return { tag: 'ONGKIR', ans: '🚚 Bandung Kota, Kab. Bandung & KBB free ongkir ya ' + who + '!' };
      }
      if (t === 'wa' || t === 'alamat' || /\b(wa\b|nomor|lokasi|dealer|alamat|cibiru|cinunuk|maps)\b/.test(c)) {
        try { if (window.hondaShowInfoCard) window.hondaShowInfoCard('lokasi'); } catch (e) {}
        return { tag: 'LOKASI', ans: '📍 Daya Motor Cibiru · Shareloc / tanya santai klik WA hijau di atas' };
      }
      if (t === 'promo' || /\b(promo|diskon|bonus|potongan|subsidi)\b/.test(c)) {
        if (isBeatCtx && isPromoArmedNow) {
          return { tag: 'PROMO', ans: 'Promo resmi New BeAT lagi aktif nih ' + who + '! Kredit dapet subsidi DP, potongan 75rb (35 bln) & tenor 29→28 / 23→22. Cash hemat 900rb!' };
        }
        if (/vario|scoopy|genio|stylo|pcx|adv|cbr|crf|revo|supra|sonic/.test(c)) {
          return { tag: 'PROMO', ans: 'Untuk tipe itu belum ada promo yang masuk sistem ya ' + who + '. Promo resmi di layar baru semua varian New BeAT—cek program dealer via WA di atas!' };
        }
        return { tag: 'PROMO', ans: 'Saat ini promo resmi yang udah masuk sistem itu 4 varian New BeAT ya ' + who + ' (kredit subsidi DP + cash hemat 900rb). Tipe lain tanya WA di atas aja!' };
      }
      if (/\b(halo+|hai+|hi+|assalam|sampurasun|punten|wilujeng|pagi|siang|sore|malem|malam)\b/.test(c)) {
        return { tag: 'HALO', ans: '👋 Halo ' + who + '! Komen tipe motor buat cek estimasi, atau WA Dion buat rincian santai ya' };
      }
      return null;
    }

    window.addEventListener('honda:promo-changed', function () { try { syncCalcSummary(); } catch (e) {} });
    window.addEventListener('honda:qa-answer', function (ev) {
      var d = (ev && ev.detail) || {};
      if (!d.answer) return;
      setQa(d.tag || 'JAWAB', d.user, d.question, d.answer, !!d.isNonHonda);
    });
    window.addEventListener('honda:live-info', function (ev) {
      var d = (ev && ev.detail) || {};
      var r = instantInfoReply(d);
      if (r) setQa(r.tag, d.user, d.comment, r.ans, false);
    });
    window.addEventListener('honda:non-honda', function (ev) {
      var d = (ev && ev.detail) || {};
      setQa('NON-HONDA', d.user, d.comment, 'Beda kamar nih Kak 😅 Di sini khusus Honda ya!', true);
    });

    // Wire stage CTA button above cicilan card -> triggers existing #ctaBtn
    var stCta = document.getElementById('hmlStageCta');
    if (stCta) {
      stCta.addEventListener('click', function () {
        var orig = document.getElementById('ctaBtn');
        if (orig) orig.click();
      });
    }

    // Inline AFK badge right beside "Dion · Daya Motor Cibiru"
    function syncAfkInline() {
      var titleEl = document.querySelector('.live-ios-dealer-strip .ios-dealer-title, #iosDealerBar .ios-dealer-title');
      if (titleEl) {
        var badge = document.getElementById('hmlAfkInline');
        if (!badge) {
          badge = document.createElement('span');
          badge.id = 'hmlAfkInline';
          badge.className = 'hml-afk-inline';
          badge.innerHTML = '<span class="hml-afk-inline-dot"></span>AFK';
          titleEl.appendChild(badge);
        }
        var ban = document.getElementById('honda-afk-banner');
        var isOn = !!(ban && ban.classList.contains('is-on'));
        badge.classList.toggle('is-on', isOn);
      }

      // v481: Self-contained Apple iOS HIG Sales Card (real portrait + clean single Chat WA pill)
      var dCard = document.getElementById('dionSalesCard');
      if (!dCard && document.body.classList.contains('has-ps-deck') && !document.body.classList.contains('has-live-cam') && !document.body.classList.contains('has-compact-mode')) {
        var qaStrip = document.getElementById('honda-qa-strip');
        var calcCard = document.getElementById('hmlCalcSummary');
        var targetParent = (qaStrip && qaStrip.parentNode) || (calcCard && calcCard.parentNode);
        if (targetParent) {
          dCard = document.createElement('div');
          dCard.id = 'dionSalesCard';
          dCard.innerHTML =
            '<div class="dsc-av" id="dionCardAv"><img src="dion-profil.jpg?v=484" alt="Dion Prayoga" /></div>' +
            '<div class="dsc-info">' +
              '<span class="dsc-name">Dion Prayoga<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="flex-shrink:0;display:block;"><circle cx="12" cy="12" r="11" fill="#007AFF"/><path d="M7.5 12.4l3 3 6-6.4" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
              '<span class="dsc-sub">Daya Motor · 0851-5507-0692</span>' +
            '</div>' +
            '<button type="button" class="dsc-wa" id="dionCardWa" aria-label="Chat WhatsApp Dion Prayoga">' +
              '<svg viewBox="0 0 24 24" fill="#25D366" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.79 14.08c-.24.68-1.4 1.3-1.93 1.38-.5.07-1.12.1-1.8-.12-.41-.13-.95-.31-1.64-.61-2.88-1.24-4.76-4.14-4.9-4.33-.14-.19-1.17-1.56-1.17-2.97s.74-2.11 1-2.4c.26-.29.57-.36.76-.36h.55c.18 0 .41-.07.64.49.24.57.81 1.97.88 2.12.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.45.12.62-.07.17-.19.71-.83.9-1.12.19-.29.38-.24.64-.14.26.1 1.67.79 1.95.93.29.14.48.21.55.33.07.12.07.69-.17 1.37z"/></svg>' +
              '<span>Chat WA</span>' +
            '</button>';
          if (qaStrip && qaStrip.parentNode === targetParent) targetParent.insertBefore(dCard, qaStrip); else if (calcCard && calcCard.parentNode === targetParent) targetParent.insertBefore(dCard, calcCard.nextSibling);
          var cWa = document.getElementById('dionCardWa');
          if (cWa) cWa.addEventListener('click', function () {
            var orig = document.getElementById('waBtn') || document.getElementById('ctaBtn');
            if (orig) orig.click();
            else window.open('https://wa.me/6285155070692?text=' + encodeURIComponent('Halo Dion, saya mau tanya santai simulasi kredit Honda ya'), '_blank');
          });
        }
      }
      var dAv = document.getElementById('dionCardAv');
      if (dAv) {
        var _di = document.getElementById('honda-dynamic-island-host');
        var _spk = document.body.classList.contains('afk-is-speaking') || !!(_di && _di.classList.contains('afk-di-speaking')) || !!(typeof window.__hondaIsTtsBusy === 'function' ? window.__hondaIsTtsBusy() : window.__hondaIsTtsBusy);
        var _lst = !_spk && !!(_di && _di.classList.contains('is-listening'));
        dAv.classList.toggle('is-speaking', _spk);
        dAv.classList.toggle('is-listening', _lst);
      }
      // v342: Mirror Host Live equalizer into Dion avatar (.ios-dealer-badge-icon)
      var di = document.getElementById('honda-dynamic-island-host');
      var av = document.querySelector('.live-ios-dealer-strip .ios-dealer-badge-icon, #iosDealerBar .ios-dealer-badge-icon');
      if (av) {
        if (!document.getElementById('hmlAvatarWave')) {
          var wv = document.createElement('span');
          wv.id = 'hmlAvatarWave';
          wv.className = 'hml-avatar-wave';
          wv.setAttribute('aria-hidden', 'true');
          wv.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
          av.appendChild(wv);
        }

        var speaking = document.body.classList.contains('afk-is-speaking')
          || !!(di && di.classList.contains('afk-di-speaking'))
          || !!(typeof window.__hondaIsTtsBusy === 'function' ? window.__hondaIsTtsBusy() : window.__hondaIsTtsBusy);
        var listening = !speaking && !!(di && di.classList.contains('is-listening'));
        av.classList.toggle('is-host-speaking', speaking);
        av.classList.toggle('is-host-listening', listening);
        window.__hmlWaveSpeaking = speaking;
      }
    }
    // v348: Smooth speech-cadence rhythm envelope (syllable bursts + natural breath pauses)
    var __hmlWaveT = 0;
    function __hmlTickWave() {
      var wv = document.getElementById('hmlAvatarWave');
      if (wv && window.__hmlWaveSpeaking) {
        __hmlWaveT += 0.11;
        var bars = wv.querySelectorAll('i');
        // Natural phrase envelope: swells on syllables, dips briefly on breath pauses
        var breath = 0.5 + 0.5 * Math.sin(__hmlWaveT * 0.55);
        var pauseGate = breath < 0.16 ? 0.24 : 1.0;
        var syl = 0.42 + 0.58 * Math.abs(Math.sin(__hmlWaveT * 2.15) * Math.cos(__hmlWaveT * 0.87));
        var weights = [0.58, 0.86, 1.00, 0.84, 0.54];
        for (var k = 0; k < bars.length; k++) {
          var ripple = 0.78 + 0.22 * Math.sin(__hmlWaveT * 2.8 - k * 0.9);
          var v = Math.max(0.24, Math.min(1.0, syl * weights[k] * ripple * pauseGate));
          bars[k].style.setProperty('--hw', v.toFixed(2));
        }
      }
    }
    syncAfkInline();
    setInterval(syncAfkInline, 240);
    setInterval(__hmlTickWave, 90);
    window.addEventListener('resize', syncAfkInline);
  }


  // v487: Indikator ringkas 2 titik di pojok kanan atas (LIVE & ZEP) + override warna .pss-stats (hapus sisa burgundy)
  (function initMiniLiveZepBadge() {
    var styleId = 'hmlMiniBadgeStyleV487';
    if (!document.getElementById(styleId)) {
      var st = document.createElement('style');
      st.id = styleId;
      st.textContent = [
        '#psSettingsSheet .pss-stats { color: #F5F5F7 !important; }',
        '#honda-ws-dots-pill { display: none !important; visibility: hidden !important; pointer-events: none !important; }',
        '#hmlLiveMiniBadge {',
        '  position: static; display: inline-flex; align-items: center; gap: 8px;',
        '  height: 28px; padding: 0 10px; margin-left: 0; border-radius: 999px; flex-shrink: 0;',
        '  background: rgba(29,29,31,0.045); border: 1px solid rgba(29,29,31,0.07);',
        '  box-shadow: none;',
        '  color: rgba(29,29,31,0.78); font: 600 10px/1 -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;',
        '  letter-spacing: 0.03em; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent;',
        '  white-space: nowrap; box-sizing: border-box;',
        '}',
        '#hmlLiveMiniBadge.is-fallback-dock {',
        '  position: fixed; z-index: 9990; margin-left: 0;',
        '  background: rgba(245,245,247,0.96); border: 1px solid rgba(29,29,31,0.10);',
        '  box-shadow: 0 1px 4px rgba(0,0,0,0.06);',
        '}',
        '#hmlLiveMiniBadge .hmb-item { display: inline-flex; align-items: center; gap: 4px; }',
        '#hmlLiveMiniBadge .hmb-dot { width: 7px; height: 7px; border-radius: 50%; background: #8E8E93; box-shadow: 0 0 0 1px rgba(255,255,255,0.18); transition: background .2s; }',
        '#hmlLiveMiniBadge .hmb-dot.is-ok { background: #34C759; box-shadow: 0 0 6px rgba(52,199,89,0.75); }',
        '#hmlLiveMiniBadge .hmb-dot.is-warn { background: #FF9F0A; box-shadow: 0 0 6px rgba(255,159,10,0.75); }',
        '#hmlLiveMiniBadge .hmb-dot.is-err { background: #FF3B30; box-shadow: 0 0 6px rgba(255,59,48,0.65); }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(st);
    }

    function findKomenTabAnchor() {
      var els = document.querySelectorAll('button, [role="tab"], div, span, a');
      var best = null;
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (t === 'komen' || (t.indexOf('komen') === 0 && t.length <= 10)) {
          var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (r && r.width >= 36 && r.width <= 130 && r.height >= 20 && r.height <= 48 && r.top > window.innerHeight * 0.45) {
            var outer = el.closest ? (el.closest('button, [role="tab"]') || el) : el;
            best = outer;
            if (outer.tagName === 'BUTTON' || outer.getAttribute('role') === 'tab') return outer;
          }
        }
      }
      return best;
    }

    function hideDuplicateCornerDots(refRect) {
      if (!refRect) return;
      var midY = refRect.top + refRect.height / 2;
      var els = document.querySelectorAll('div, span, button, a');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.id === 'hmlLiveMiniBadge' || el.closest('#hmlLiveMiniBadge')) continue;
        if ((el.textContent || '').trim() !== '') continue;
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!r || r.left < window.innerWidth * 0.86) continue;
        if (Math.abs((r.top + r.height / 2) - midY) > 22) continue;
        // Sembunyikan wadah 2 titik atau titik tunggal kecil tanpa ikon di pojok kanan baris header
        if (r.width <= 46 && r.height <= 26 && !el.querySelector('svg, img')) {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    }

    function renameAfkButtonToAuto() {
      var btns = document.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null, false);
        var tn;
        while ((tn = walker.nextNode())) {
          if (tn.nodeValue && tn.nodeValue.trim() === 'AFK') {
            tn.nodeValue = tn.nodeValue.replace('AFK', 'Auto');
          }
        }
      }
      var sheet = document.getElementById('psSettingsSheet');
      if (sheet) {
        var names = sheet.querySelectorAll('.pss-name');
        for (var j = 0; j < names.length; j++) {
          if (names[j].textContent && /Suara AFK/i.test(names[j].textContent)) {
            names[j].textContent = names[j].textContent.replace(/Suara AFK/gi, 'Suara Auto');
          }
        }
      }
    }

    function unifyMicButtonWithAtur() {
      var btns = document.querySelectorAll('button');
      var micBtn = null, aturBtn = null;
      for (var i = 0; i < btns.length; i++) {
        var t = (btns[i].textContent || '').replace(/\s+/g, ' ').trim();
        var aria = (btns[i].getAttribute('aria-label') || '').toLowerCase();
        if (!micBtn && (/^mic$/i.test(t) || (aria.indexOf('mic') !== -1 && t.length <= 12))) micBtn = btns[i];
        else if (!aturBtn && /^atur$/i.test(t)) aturBtn = btns[i];
      }
      if (micBtn && aturBtn && window.getComputedStyle) {
        var isListening = !!(window.__hondaVoiceListening ||
          micBtn.classList.contains('is-listening') ||
          micBtn.classList.contains('listening') ||
          micBtn.classList.contains('is-active') ||
          micBtn.getAttribute('aria-pressed') === 'true');
        if (!isListening) {
          var cs = window.getComputedStyle(aturBtn);
          var bg = (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent')
            ? cs.backgroundColor : 'rgba(29, 29, 31, 0.06)';
          micBtn.style.setProperty('background-color', bg, 'important');
          micBtn.style.setProperty('background-image', cs.backgroundImage || 'none', 'important');
          micBtn.style.setProperty('border', cs.border, 'important');
          micBtn.style.setProperty('border-color', cs.borderColor, 'important');
          micBtn.style.setProperty('box-shadow', cs.boxShadow, 'important');
          micBtn.style.setProperty('color', cs.color, 'important');
          if (cs.backdropFilter) micBtn.style.setProperty('backdrop-filter', cs.backdropFilter, 'important');
          if (cs.webkitBackdropFilter) micBtn.style.setProperty('-webkit-backdrop-filter', cs.webkitBackdropFilter, 'important');
          var svgs = micBtn.querySelectorAll('svg');
          for (var s = 0; s < svgs.length; s++) {
            svgs[s].style.setProperty('color', cs.color, 'important');
          }
        }
      }
    }

    function findPromoBtnOnRow(refRect) {
      if (!refRect) return null;
      var midY = refRect.top + refRect.height / 2;
      var els = document.querySelectorAll('button, [role="button"]');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.id === 'hmlLiveMiniBadge') continue;
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!r || r.left < window.innerWidth * 0.65 || r.width < 22 || r.width > 64) continue;
        if (Math.abs((r.top + r.height / 2) - midY) < 22) {
          return el;
        }
      }
      return null;
    }

    function positionBadgeOnTabRow(el) {
      unifyMicButtonWithAtur();
      var komenBtn = findKomenTabAnchor();
      if (komenBtn && komenBtn.getBoundingClientRect) {
        var kr = komenBtn.getBoundingClientRect();
        if (kr.width > 0 && kr.height > 0) {
          el.classList.add('is-fallback-dock');
          if (el.parentNode !== document.body) document.body.appendChild(el);
          hideDuplicateCornerDots(kr);
          // Rapikan tombol Promo tepat ke kanan baris header (margin-left: auto, tanpa celah bekas 2 titik)
          var promoBtn = findPromoBtnOnRow(kr);
          var pr = promoBtn ? promoBtn.getBoundingClientRect() : null;
          if (promoBtn && promoBtn.style) {
            promoBtn.style.setProperty('margin-left', 'auto', 'important');
            promoBtn.style.setProperty('margin-right', '0', 'important');
          }
          var hPill = Math.round(kr.height) || 28;
          el.style.height = hPill + 'px';
          el.style.top = Math.round((pr && pr.height > 0 ? pr.top : kr.top)) + 'px';
          var edgeRight = Math.max(18, Math.round(window.innerWidth - (pr ? pr.left : window.innerWidth - 18) + 8));
          if (pr && pr.width > 0) {
            el.style.right = Math.round(window.innerWidth - pr.left + 8) + 'px';
            el.style.left = 'auto';
          } else {
            el.style.right = '18px';
            el.style.left = 'auto';
          }
          el.style.bottom = 'auto';
          el.style.transform = 'none';
          return true;
        }
      }
      return false;
    }

    function ensureBadge() {
      if (!document.body) return;
      renameAfkButtonToAuto();
      var el = document.getElementById('hmlLiveMiniBadge');
      if (!el) {
        el = document.createElement('button');
        el.type = 'button';
        el.id = 'hmlLiveMiniBadge';
        el.setAttribute('aria-label', 'Status Live dan Suara Zephyr');
        el.innerHTML = '<span class="hmb-item"><span class="hmb-dot" id="hmbLiveDot"></span><span>LIVE</span></span>' +
                       '<span class="hmb-item"><span class="hmb-dot" id="hmbZepDot"></span><span>ZEP</span></span>';
        el.addEventListener('click', function () {
          pollZephyrBadge();
          var btn = document.querySelector('[aria-controls="psSettingsSheet"], #psSettingsBtn, .ps-gear-btn, #afkGearBtn');
          if (btn) btn.click();
        });
      }
      if (!positionBadgeOnTabRow(el) && !el.parentNode) {
        el.classList.add('is-fallback-dock');
        el.style.top = 'auto';
        el.style.bottom = '310px';
        el.style.left = '146px';
        el.style.right = 'auto';
        document.body.appendChild(el);
      }
    }
    window.addEventListener('resize', function () {
      var el = document.getElementById('hmlLiveMiniBadge');
      if (el) positionBadgeOnTabRow(el);
    });

    function setDot(id, state) {
      var d = document.getElementById(id);
      if (!d) return;
      d.classList.remove('is-ok', 'is-warn', 'is-err');
      if (state) d.classList.add(state);
    }

    var lastWsConnected = false;
    var lastTiktokConnected = false;
    function applyLiveDot() {
      if (lastWsConnected && lastTiktokConnected) setDot('hmbLiveDot', 'is-ok');
      else if (lastWsConnected) setDot('hmbLiveDot', 'is-warn');
      else setDot('hmbLiveDot', 'is-err');
    }
    window.addEventListener('honda:ws-sfx', function (ev) {
      var s = ev && ev.detail && ev.detail.state;
      if (s === 'connected') lastWsConnected = true;
      else if (s === 'closed') { lastWsConnected = false; lastTiktokConnected = false; }
      applyLiveDot();
    });
    window.addEventListener('honda:ws-state', function (ev) {
      var d = (ev && ev.detail) || {};
      lastWsConnected = !!d.connected;
      lastTiktokConnected = !!d.tiktokConnected;
      applyLiveDot();
    });

    var _zepFailStreak = 0;
    function applyZepHealthPayload(j) {
      _zepFailStreak = 0;
      var cd = Number((j && (j.cooldownMsLeft || j.cooldown || 0)) || 0);
      var rawKeys = j && (j.keysConfigured != null ? j.keysConfigured : (j.keys != null ? j.keys : (j.keyCount != null ? j.keyCount : (j.apiKeys != null ? j.apiKeys : null))));
      var keys = rawKeys != null ? (Array.isArray(rawKeys) ? rawKeys.length : Number(rawKeys || 0)) : ((j && (j.ok === true || j.status === 'ok' || j.ready === true)) ? 1 : 0);
      if (keys === 0) {
        var recentlyOk = (Date.now() - (window.__lastZepPlayOkAt || 0)) < 45000;
        setDot('hmbZepDot', recentlyOk ? 'is-warn' : 'is-err');
      } else if (cd > 0) {
        setDot('hmbZepDot', 'is-warn');
      } else {
        setDot('hmbZepDot', 'is-ok');
      }
    }
    function applyZepHealthFailure() {
      _zepFailStreak++;
      var recentlyOk = (Date.now() - (window.__lastZepPlayOkAt || 0)) < 45000;
      if (recentlyOk || _zepFailStreak < 2) setDot('hmbZepDot', 'is-warn');
      else setDot('hmbZepDot', 'is-err');
    }
    function pollZephyrBadge() {
      ensureBadge();
      if (window.__hondaWsWasOpen && !lastWsConnected) lastWsConnected = true;
      applyLiveDot();
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 4500);
      fetch('http://127.0.0.1:8081/health', ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) { clearTimeout(tm); if (!r || !r.ok) throw new Error('bad'); return r.json(); })
        .then(applyZepHealthPayload)
        .catch(function () {
          clearTimeout(tm);
          fetch('http://localhost:8081/health', { cache: 'no-store' })
            .then(function (r) { if (!r || !r.ok) throw new Error('bad'); return r.json(); })
            .then(applyZepHealthPayload)
            .catch(applyZepHealthFailure);
        });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { ensureBadge(); setTimeout(pollZephyrBadge, 700); });
    } else {
      ensureBadge();
      setTimeout(pollZephyrBadge, 700);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) setTimeout(pollZephyrBadge, 250);
    });
    setInterval(pollZephyrBadge, 8000);
  })();

  function boot() {
    var ua = String(navigator.userAgent || '');
    var isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIos) document.documentElement.classList.add('is-ios');
    injectStyles(); buildCameraUI(); buildCalcSummary(); buildQaStrip(); buildLauncher();
    applyMode(currentMode, { keepLauncherOpen: !rememberLast });
    updateStatusPill();
    injectSettingsRows();
    var tries = 0;
    var iv = setInterval(function () { tries++; injectSettingsRows(); syncCalcSummary(); if ((document.getElementById('hmlSettingsRow') && tries > 4) || tries > 20) clearInterval(iv); }, 300);
    window.addEventListener('honda:ws-state', function (e) { var d = (e && e.detail) || {}; wsLiveOk = !!(d.connected && d.tiktokConnected); updateStatusPill(); });
    window.addEventListener('honda:tts-state', function (e) {
      var d = (e && e.detail) || {}; var eng = String(d.engine || '').toLowerCase();
      if (eng.indexOf('gemini') >= 0) ttsEngineTxt = 'Gemini Zephyr';
      else if (eng.indexOf('google') >= 0) ttsEngineTxt = 'Suara';
      else if (eng.indexOf('clip') >= 0) ttsEngineTxt = 'Klip Lokal';
      else ttsEngineTxt = d.online ? 'Server TTS' : 'TTS Lokal';
      updateStatusPill();
    });
  }

  window.HondaModeLauncher = {
    open: openLauncher, close: closeLauncher,
    setMode: function (m) { applyMode(m); }, getMode: function () { return currentMode; },
    startCamera: startCamera, stopCamera: stopCamera, openCameraSettings: openCamSheet
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  // v481: Android-style left/right edge swipe gesture to return to Mode Launcher
  (function initEdgeSwipeBack() {
    if (window.__hmlEdgeSwipeInit) return;
    window.__hmlEdgeSwipeInit = true;
    var sx = 0, sy = 0, tracking = false, edge = '';
    document.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      if (document.body.classList.contains('hml-is-open')) return;
      if (document.body.classList.contains('has-live-cam')) return;
      var shOpen = document.querySelector('#psSettingsSheet.is-open, .modal.open, #sheet.open, #pickerSheet.is-open');
      if (shOpen) return;
      var tg = e.target;
      if (tg && tg.closest && tg.closest('input, textarea, select, [role="slider"], .psd-range, .hlc-sh-range')) return;
      var t = e.touches[0];
      var w = window.innerWidth || document.documentElement.clientWidth || 390;
      if (t.clientX <= 26) { edge = 'left'; tracking = true; sx = t.clientX; sy = t.clientY; }
      else if (t.clientX >= w - 26) { edge = 'right'; tracking = true; sx = t.clientX; sy = t.clientY; }
      else { tracking = false; edge = ''; }
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - sx;
      var dy = Math.abs(t.clientY - sy);
      tracking = false;
      if (dy > 52) return;
      if ((edge === 'left' && dx > 68) || (edge === 'right' && dx < -68)) {
        openLauncher();
      }
    }, { passive: true });
  })();


  // v481: Ultra-refined Apple iOS Modern (Graphite #1D1D1F sliders/tabs/tenors, sleek crimson promo pill, #007AFF strictly on verified check & ticks)
  (function injectAppleModernLock() {
    function applyLock() {
      var id = 'hmlAppleModernLock';
      var st = document.getElementById(id);
      if (!st) {
        st = document.createElement('style');
        st.id = id;
        st.textContent = [
          '/* === APPLE MODERN REFINED (#F5F5F7 / #1D1D1F / #86868B / subtle #007AFF) === */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, sans-serif !important; -webkit-font-smoothing: antialiased !important; }',
          '/* Kill ALL residual blue-red gradient on #hmlPromoAnimPill -> clean Apple tinted pill matching Ready Stok */',
          'html body.has-ps-deck #hmlCalcSummary #hmlPromoAnimPill {',
          '  background: rgba(255,59,48,0.16) !important; border: 0.5px solid rgba(255,69,58,0.44) !important;',
          '  color: #FF6961 !important; animation: none !important; box-shadow: none !important;',
          '}',
          'html body.has-ps-deck #hmlCalcSummary #hmlPromoAnimPill .hpa-dot { background: #FF453A !important; box-shadow: none !important; }',
          '/* Clean graphite active states (calm, cohesive with #1D1D1F price card & Chat WA pill) */',
          'html body.has-ps-deck #honda-ps-deck .psd-ptab.is-on,',
          'html body.has-ps-deck #honda-ps-deck .psd-itab.is-on,',
          'html body.has-ps-deck #honda-ps-deck .psd-qmode-btn.is-on,',
          'html body.has-ps-deck #honda-ps-deck .psd-qmode-btn.is-queue,',
          'html body.has-ps-deck #honda-ps-deck .psd-tenor.is-on,',
          'html body.has-ps-deck #honda-ps-deck .psd-tenor.is-active,',
          'html body.has-ps-deck #honda-ps-deck #psdFlamePromoBtn.is-active,',
          'html body.has-ps-deck #honda-ps-deck .psd-actions-3 > button.is-mic-active,',
          'html body.has-ps-deck #honda-ps-deck .psd-actions-3 > button.is-promo-active,',
          'html body.has-ps-deck .pss-seg-btn.is-on,',
          'html body.has-ps-deck #psdRestorePill {',
          '  background: #1D1D1F !important; border: 0 !important; outline: none !important; color: #FFFFFF !important;',
          '  box-shadow: 0 2px 6px rgba(0,0,0,0.14) !important; font-weight: 600 !important; letter-spacing: -0.01em !important;',
          '}',
          '/* Tenor pill inside black price card -> crisp frosted graphite-blue subtle badge */',
          'html body.has-ps-deck #hmlCalcSummary .hcs-tenor-pill {',
          '  background: rgba(255,255,255,0.14) !important; border: 0.5px solid rgba(255,255,255,0.18) !important;',
          '  color: #FFFFFF !important; font-weight: 600 !important;',
          '}',
          '/* Promo flame dot -> clean subtle amber/red dot */',
          'html body.has-ps-deck #psdFlamePromoBtn.is-ready .psd-fp-dot { background: #FF453A !important; box-shadow: none !important; }',
          'html body.has-ps-deck #psdFlamePromoBtn.is-active .psd-fp-dot { background: #FFD60A !important; box-shadow: none !important; }',
          '/* True slim iOS sliders: 4px #1D1D1F track + pure white 20px thumb (NO loud blue bar, NO thick ring!) */',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-range,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-range,',
          'html body.has-ps-deck .psd-range,',
          'html body.has-ps-landscape .psd-range {',
          '  -webkit-appearance: none !important; appearance: none !important;',
          '  height: 4px !important; min-height: 4px !important; max-height: 4px !important;',
          '  border-radius: 999px !important; border: 0 !important; outline: none !important; padding: 0 !important;',
          '  background: linear-gradient(90deg, #1D1D1F 0%, #1D1D1F var(--pct, 0%), #E5E5EA var(--pct, 0%), #E5E5EA 100%) !important;',
          '  box-shadow: none !important; accent-color: #1D1D1F !important;',
          '}',
          'html body.has-ps-deck .psd-range::-webkit-slider-thumb,',
          'html body.has-ps-landscape .psd-range::-webkit-slider-thumb {',
          '  -webkit-appearance: none !important; appearance: none !important;',
          '  width: 20px !important; height: 20px !important; border-radius: 50% !important;',
          '  background: #FFFFFF !important; border: 0.5px solid rgba(0,0,0,0.10) !important;',
          '  box-shadow: 0 2px 6px rgba(0,0,0,0.18), 0 0.5px 1px rgba(0,0,0,0.12) !important;',
          '}',
          'html body.has-ps-deck .psd-range::-moz-range-thumb,',
          'html body.has-ps-landscape .psd-range::-moz-range-thumb {',
          '  width: 20px !important; height: 20px !important; border-radius: 50% !important;',
          '  background: #FFFFFF !important; border: 0.5px solid rgba(0,0,0,0.10) !important;',
          '  box-shadow: 0 2px 6px rgba(0,0,0,0.18), 0 0.5px 1px rgba(0,0,0,0.12) !important;',
          '}',
          '/* Remove double nested gray shadow boxes around sliders & tighten control deck spacing */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck {',
          '  background: #F5F5F7 !important; border-radius: 26px 26px 0 0 !important;',
          '  box-shadow: 0 -4px 18px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.95) !important;',
          '}',
          'html body.has-ps-deck #honda-ps-deck .psd-slider-row,',
          'html body.has-ps-deck #honda-ps-deck .psd-picker-row {',
          '  background: transparent !important; box-shadow: none !important; border: 0 !important;',
          '}',
          'html body.has-ps-deck #honda-ps-deck .psd-motor-mid,',
          'html body.has-ps-deck #honda-ps-deck .psd-motor-nav,',
          'html body.has-ps-deck #honda-ps-deck .psd-act,',
          'html body.has-ps-deck #honda-ps-deck .psd-step,',
          'html body.has-ps-deck #honda-ps-deck .psd-tenor:not(.is-on):not(.is-active),',
          'html body.has-ps-deck #honda-ps-deck .psd-ptab:not(.is-on),',
          'html body.has-ps-deck #honda-ps-deck #psdFlamePromoBtn:not(.is-active) {',
          '  background: #FFFFFF !important; border: 0.5px solid rgba(0,0,0,0.06) !important;',
          '  box-shadow: 0 1px 2px rgba(0,0,0,0.04) !important; color: #1D1D1F !important;',
          '}',
          '/* Neutral #1D1D1F slider readouts & labels (keep #007AFF strictly on verified check & chat accents!) */',
          'html body.has-ps-deck .pss-lg-val { color: #1D1D1F !important; font-weight: 600 !important; font-variant-numeric: tabular-nums !important; }',
          'html body.has-ps-deck .pss-lg-range { accent-color: #1D1D1F !important; }',
          'html body.has-ps-deck .pss-lg-range::-webkit-slider-thumb { background: #1D1D1F !important; border: 2px solid #FFFFFF !important; box-shadow: 0 2px 6px rgba(0,0,0,0.22) !important; }',
          'html body.has-ps-deck .pss-lg-range::-moz-range-thumb { background: #1D1D1F !important; border: 2px solid #FFFFFF !important; box-shadow: 0 2px 6px rgba(0,0,0,0.22) !important; }',
          'html body.has-ps-deck .pss-action-btn { background: #F2F2F7 !important; color: #1D1D1F !important; border: 0.5px solid rgba(0,0,0,0.08) !important; font-weight: 600 !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-sval { color: #1D1D1F !important; font-weight: 600 !important; font-variant-numeric: tabular-nums !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-lbl { color: #86868B !important; font-weight: 500 !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-val { color: #1D1D1F !important; font-weight: 600 !important; font-variant-numeric: tabular-nums !important; }',
          '/* Refined Apple typography weights */',
          'html body.has-ps-deck #hmlCalcSummary .hcs-motor { font-weight: 600 !important; letter-spacing: -0.015em !important; }',
          'html body.has-ps-deck #hmlCalcSummary .hcs-cicil { font-weight: 700 !important; font-variant-numeric: tabular-nums !important; letter-spacing: -0.03em !important; }',
          'html body.has-ps-deck.has-live-cam #hmlCalcSummary .hcs-daily { color: #AAAAAA !important; font-weight: 500 !important; font-variant-numeric: tabular-nums !important; }',
          'html body.has-ps-deck.has-live-cam #hmlCalcSummary .hcs-cell-lbl { color: #AAAAAA !important; font-weight: 600 !important; letter-spacing: 0.03em !important; }',
          'html body.has-ps-deck #hmlCalcSummary .hcs-cell-val { font-weight: 600 !important; font-variant-numeric: tabular-nums !important; }',
          'html body.has-ps-deck #dionSalesCard .dsc-name { color: #1D1D1F !important; font-weight: 600 !important; }',
          'html body.has-ps-deck #dionSalesCard .dsc-sub { color: #86868B !important; font-weight: 400 !important; }',
          /* ==== v502: Editorial @appbrainy After x iOS 27 — Kontrol & Komen Unified Theme (Live Biasa) ==== */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck {',
          '  background: #FFFFFF !important; border-top: 1px solid #ECECEE !important;',
          '  border-radius: 20px 20px 0 0 !important; box-shadow: 0 -4px 18px rgba(15,23,42,0.04) !important;',
          '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif !important;',
          '  color: #1D1D1F !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-grab { background: #D1D1D6 !important; }',
          /* Tabs: Kontrol / Komen */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tabs { background: #F5F5F7 !important; border: 0 !important; box-shadow: none !important; padding: 2px !important; border-radius: 999px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tab { background: transparent !important; color: #6E6E73 !important; font-size: 11.5px !important; font-weight: 600 !important; letter-spacing: -0.01em !important; box-shadow: none !important; border: 0 !important; border-radius: 999px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tab.is-active { background: #1D1D1F !important; color: #FFFFFF !important; font-weight: 600 !important; box-shadow: 0 1px 3px rgba(0,0,0,0.14) !important; }',
          /* Controls: Motor nav, steppers, action buttons, flame promo */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-motor-mid,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-motor-nav,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-step,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-act,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck #psdFlamePromoBtn:not(.is-promo-armed) {',
          '  background: #FFFFFF !important; border: 1px solid #E5E5EA !important;',
          '  box-shadow: none !important; color: #1D1D1F !important;',
          '  font-weight: 600 !important; letter-spacing: -0.01em !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-motor-mid { font-size: 12.5px !important; border-radius: 10px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-act { font-size: 11.5px !important; border-radius: 10px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-act.is-on { background: #1D1D1F !important; color: #FFFFFF !important; border-color: #1D1D1F !important; }',
          /* Clean flame promo armed state — crisp subtle crimson dot on charcoal */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck #psdFlamePromoBtn.is-promo-armed { background: #1D1D1F !important; color: #FFFFFF !important; border-color: #1D1D1F !important; box-shadow: none !important; }',
          /* Tenor Chips: @appbrainy After size-picker style (1.5px #1D1D1F active border!) */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor { background: #FFFFFF !important; border: 1px solid #E5E5EA !important; box-shadow: none !important; color: #3A3A3C !important; font-size: 11px !important; font-weight: 600 !important; border-radius: 9px !important; font-variant-numeric: tabular-nums !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor small { color: #8E8E93 !important; font-weight: 500 !important; font-size: 9px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor.is-active,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor.is-on { background: #F5F5F7 !important; border: 1.5px solid #1D1D1F !important; color: #1D1D1F !important; font-weight: 700 !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor.is-active small,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor.is-on small { color: #1D1D1F !important; font-weight: 600 !important; }',
          /* Sliders: clean flat rows, hairline divider, 3px #1D1D1F track, white bordered thumb */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slider-row { background: transparent !important; border: 0 !important; box-shadow: none !important; padding: 3px 2px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-lbl { font-size: 10.5px !important; font-weight: 500 !important; color: #8E8E93 !important; letter-spacing: 0.01em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-val,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-sval { font-size: 12px !important; font-weight: 700 !important; color: #1D1D1F !important; font-variant-numeric: tabular-nums !important; letter-spacing: -0.01em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-range { height: 3px !important; min-height: 3px !important; max-height: 3px !important; background: linear-gradient(90deg, #1D1D1F 0%, #1D1D1F var(--pct, 0%), #E5E5EA var(--pct, 0%), #E5E5EA 100%) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-range-fill { background: #1D1D1F !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-range::-webkit-slider-thumb { width: 18px !important; height: 18px !important; background: #FFFFFF !important; border: 1.5px solid #1D1D1F !important; box-shadow: 0 1px 4px rgba(0,0,0,0.14) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-range::-moz-range-thumb { width: 18px !important; height: 18px !important; background: #FFFFFF !important; border: 1.5px solid #1D1D1F !important; box-shadow: 0 1px 4px rgba(0,0,0,0.14) !important; }',
          /* Komen / Inbox Tab: pure white borderless, hairline dividers, #1D1D1F active pills */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox-inner,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-drawer,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-list { background: #FFFFFF !important; border: 0 !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-head { border-bottom: 1px solid #ECECEE !important; padding-bottom: 6px !important; margin-bottom: 4px !important; background: transparent !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-tab,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-btn,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-ptab { background: #FFFFFF !important; border: 1px solid #E5E5EA !important; color: #3A3A3C !important; font-size: 10.5px !important; font-weight: 600 !important; box-shadow: none !important; border-radius: 999px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-tab.is-active,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-tab.is-on,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-ptab.is-on { background: #1D1D1F !important; border-color: #1D1D1F !important; color: #FFFFFF !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-empty { color: #8E8E93 !important; font-size: 11.5px !important; font-weight: 500 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-item { background: transparent !important; border: 0 !important; border-bottom: 1px solid #ECECEE !important; border-radius: 0 !important; box-shadow: none !important; color: #1D1D1F !important; }',
          /* Status pills (LIVE / ZEP) quiet light hairline */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-status-pill,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck #psdLivePillWrap { background: #F5F5F7 !important; border: 1px solid #ECECEE !important; color: #1D1D1F !important; box-shadow: none !important; font-size: 10px !important; font-weight: 600 !important; }',
          /* ==== v503: Seamless Top Studio + Flat iOS 27 Pengaturan Fitur + 6-Point Polish ==== */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header::after { display: none !important; content: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker { margin-top: 0 !important; margin-bottom: 0 !important; border-radius: 0 !important; background: #F4F5F7 !important; border: 0 !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slider-row,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-sbox,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-range-wrap,',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-ctrl-card { background: transparent !important; border: 0 !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slider-row + .psd-slider-row { border-top: 1px solid #F2F2F7 !important; padding-top: 6px !important; }',
          /* Micro-interaction: crisp pure-GPU press feedback */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck button:active, #psSettingsSheet button:active { transform: scale(0.96) !important; transition: transform 0.1s ease !important; }',
          /* Pengaturan Fitur (#psSettingsSheet) — Flat Apple iOS 27 / @appbrainy After */
          '#psSettingsSheet { background: #1C1C1E !important; border-radius: 22px 22px 0 0 !important; border-top: 1px solid rgba(255,255,255,0.10) !important; box-shadow: 0 -10px 32px rgba(0,0,0,0.52) !important; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", sans-serif !important; color: #1D1D1F !important; }',
          '#psSettingsSheet .pss-head { background: #1C1C1E !important; border-bottom: 1px solid rgba(255,255,255,0.09) !important; padding: 14px 16px 12px !important; box-shadow: none !important; }',
          '#psSettingsSheet .pss-title { font-size: 15.5px !important; font-weight: 700 !important; letter-spacing: -0.02em !important; color: #F5F5F7 !important; }',
          '#psSettingsSheet .pss-list { background: #1C1C1E !important; padding: 4px 16px max(18px, env(safe-area-inset-bottom, 16px)) !important; gap: 0 !important; }',
          '#psSettingsSheet .pss-stats { background: #252528 !important; border: 1px solid rgba(255,255,255,0.08) !important; box-shadow: none !important; border-radius: 10px !important; padding: 8px 12px !important; margin: 8px 0 4px !important; font-size: 11.5px !important; font-weight: 600 !important; color: #3A3A3C !important; }',
          '#psSettingsSheet .pss-row { background: #252528 !important; border: 0 !important; border-bottom: 1px solid rgba(255,255,255,0.08) !important; border-radius: 0 !important; box-shadow: none !important; padding: 12px 2px !important; margin: 0 !important; }',
          '#psSettingsSheet .pss-row:last-child { border-bottom: 0 !important; }',
          '#psSettingsSheet .pss-row strong, #psSettingsSheet .pss-name, #psSettingsSheet .pss-label { font-size: 13px !important; font-weight: 600 !important; letter-spacing: -0.01em !important; color: #1D1D1F !important; }',
          '#psSettingsSheet .pss-row small, #psSettingsSheet .pss-sub, #psSettingsSheet .pss-desc { font-size: 11px !important; font-weight: 400 !important; color: #8E8E93 !important; line-height: 1.35 !important; }',
          '#psSettingsSheet .pss-action-btn, #psSettingsSheet .pss-head button, #psSettingsSheet .pss-row button:not(.pss-toggle):not([role="switch"]) { background: #2C2C2E !important; border: 1px solid rgba(255,255,255,0.10) !important; color: #F5F5F7 !important; box-shadow: none !important; }',
          '#psSettingsSheet .pss-done, #psSettingsSheet .pss-close, #psSettingsSheet #pssDoneBtn, #psSettingsSheet #psSettingsClose { background: #1D1D1F !important; border-color: #1D1D1F !important; color: #FFFFFF !important; }',
          '#psSettingsSheet .pss-lg-range, #psSettingsSheet input[type="range"] { height: 3px !important; border-radius: 999px !important; accent-color: #1D1D1F !important; box-shadow: none !important; }',
          '#psSettingsSheet input[type="range"]::-webkit-slider-thumb { width: 18px !important; height: 18px !important; background: #FFFFFF !important; border: 1.5px solid #1D1D1F !important; box-shadow: 0 1px 4px rgba(0,0,0,0.14) !important; }',
          /* ==== v504: TikTok Live Safe Zone + Apple iOS 27 Typography Hierarchy + Pilih Motor Flat Monochrome ==== */
          /* Clear top TikTok chrome: move Ready Stok pill to bottom-left of photo stage (mirroring UNIT 2026 bottom-right) */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill { position: absolute !important; left: 14px !important; right: auto !important; bottom: 10px !important; top: auto !important; margin: 0 !important; z-index: 20 !important; height: 22px !important; padding: 0 9px !important; font-size: 9.5px !important; font-weight: 600 !important; letter-spacing: 0 !important; background: rgba(255,255,255,0.90) !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 1px 4px rgba(15,23,42,0.06) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlUnitYearBadge { height: 22px !important; padding: 0 9px !important; font-size: 9px !important; font-weight: 600 !important; letter-spacing: 0.05em !important; color: #3A3A3C !important; background: rgba(255,255,255,0.90) !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 1px 4px rgba(15,23,42,0.06) !important; }',
          /* Tuck HONDA wing cleanly in top-left with extra TikTok clearance & move robot buddy safely below Peringkat bar */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { padding: max(50px, calc(env(safe-area-inset-top, 42px) + 8px)) 16px 2px !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { padding-top: max(58px, calc(env(safe-area-inset-top, 48px) + 10px)) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { height: 24px !important; padding: 3px 9px !important; opacity: 0.92 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo img { height: 15px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: calc(max(50px, calc(env(safe-area-inset-top, 42px) + 8px)) + 84px) !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: calc(max(58px, calc(env(safe-area-inset-top, 48px) + 10px)) + 84px) !important; }',
          /* Disciplined Apple iOS 27 Typography Hierarchy (clear contrast between Bold Focal, Semibold, Regular, & Quiet Caption) */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsMotor { font-size: 16px !important; font-weight: 600 !important; letter-spacing: -0.02em !important; color: #1D1D1F !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil { font-size: 20px !important; font-weight: 700 !important; letter-spacing: -0.03em !important; color: #1D1D1F !important; font-variant-numeric: tabular-nums !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDaily { font-size: 11.5px !important; font-weight: 400 !important; color: #6E6E73 !important; letter-spacing: -0.005em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsTenor { font-size: 11.5px !important; font-weight: 500 !important; color: #6E6E73 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs .hcs-spec-pill { font-size: 11px !important; font-weight: 400 !important; color: #8E8E93 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-lbl { font-size: 9.5px !important; font-weight: 500 !important; letter-spacing: 0.05em !important; color: #8E8E93 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-cell-val { font-size: 14.5px !important; font-weight: 600 !important; letter-spacing: -0.02em !important; color: #1D1D1F !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard .dsc-name { font-size: 13.5px !important; font-weight: 600 !important; color: #1D1D1F !important; letter-spacing: -0.015em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard .dsc-sub { font-size: 11px !important; font-weight: 400 !important; color: #8E8E93 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-q { font-size: 10.5px !important; font-weight: 400 !important; color: #6E6E73 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a-txt { font-size: 11.5px !important; font-weight: 500 !important; color: #1D1D1F !important; line-height: 1.38 !important; }',
          /* Pilih Motor (#sheet) — Flat Apple iOS 27 Monochrome (ZERO burgundy/emboss!) */
          '#sheet { background: #FFFFFF !important; border-radius: 22px 22px 0 0 !important; border-top: 1px solid #ECECEE !important; box-shadow: 0 -8px 28px rgba(15,23,42,0.10) !important; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", sans-serif !important; }',
          '#sheet .sheet-handle { background: #D1D1D6 !important; }',
          '#sheet .sheet-title { font-size: 17px !important; font-weight: 700 !important; letter-spacing: -0.025em !important; color: #1D1D1F !important; }',
          '#sheet .sheet-close { background: #F2F2F7 !important; border: 0 !important; box-shadow: none !important; color: #1D1D1F !important; }',
          '#sheet .sheet-search { background: #F2F2F7 !important; border: 0 !important; box-shadow: none !important; border-radius: 11px !important; font-size: 13.5px !important; font-weight: 400 !important; color: #1D1D1F !important; }',
          '#sheet .sheet-search::placeholder { color: #8E8E93 !important; }',
          '#sheet [class*="cat"], #sheet [class*="chip"], #sheet [class*="filter"] button { background: #FFFFFF !important; border: 1px solid #E5E5EA !important; box-shadow: none !important; color: #3A3A3C !important; font-weight: 500 !important; }',
          '#sheet [class*="cat"].is-active, #sheet [class*="cat"].active, #sheet [class*="chip"].is-active, #sheet [class*="chip"].active, #sheet button.is-active, #sheet button.active { background: #1D1D1F !important; border-color: #1D1D1F !important; color: #FFFFFF !important; font-weight: 600 !important; box-shadow: none !important; }',
          '#sheet .sheet-list [class*="group"], #sheet .sheet-list [class*="series"], #sheet .sheet-list h3, #sheet .sheet-list h4, #sheet [class*="group-title"], #sheet [class*="cat-title"] { color: #8E8E93 !important; font-size: 10.5px !important; font-weight: 600 !important; letter-spacing: 0.06em !important; text-transform: uppercase !important; background: transparent !important; border: 0 !important; }',
          '#sheet .sheet-list button, #sheet .sheet-list [class*="card"], #sheet .sheet-list [class*="item"] { background: #FFFFFF !important; border: 1px solid #ECECEE !important; box-shadow: none !important; border-radius: 14px !important; color: #1D1D1F !important; }',
          '#sheet .sheet-list button strong, #sheet .sheet-list [class*="name"] { color: #1D1D1F !important; font-weight: 600 !important; font-size: 12px !important; }',
          '#sheet .sheet-list [class*="price"], #sheet .sheet-list [class*="otr"], #sheet .sheet-list span:last-child { color: #1D1D1F !important; font-weight: 600 !important; font-variant-numeric: tabular-nums !important; }',
          '#sheet .sheet-list .is-selected, #sheet .sheet-list .selected, #sheet .sheet-list .active { border: 1.5px solid #1D1D1F !important; background: #F5F5F7 !important; }',
          /* ==== v505: 3D Studio Cyclorama + Dual Ground Contact Shadow + 3-Tier iOS Elevation + Remaining Modals ==== */
          /* Tier 1: Subtle architectural studio cyclorama (wall #ECEEF2 -> floor #E3E7EE) so white/silver bikes POP with real depth */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { background: #ECEEF2 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main { background: #ECEEF2 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack { background: #ECEEF2 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker { background: linear-gradient(180deg, #ECEEF2 0%, #F1F3F6 66%, #E2E6ED 67%, #EAEDF3 100%) !important; border-bottom: 1px solid rgba(15,23,42,0.07) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage { position: relative !important; isolation: isolate !important; overflow: visible !important; }',
          /* Dual layered floor contact shadow under tires (eliminates 2D floating look!) */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage::before { display: none !important; content: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage::after { display: none !important; content: none !important; }',
          /* Natural subtle rim contrast on bike PNG (no heavy uniform halo drop-shadow!) */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-img { position: relative !important; z-index: 2 !important; transform: scale(1.06) translateY(0) !important; filter: contrast(1.03) saturate(1.03) !important; }',
          /* Tier 3: Control Deck uses true iOS systemGroupedBackground (#F2F2F7) for crisp separation from #FFFFFF content canvas! */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck { background: #F2F2F7 !important; border-top: 1px solid rgba(15,23,42,0.09) !important; box-shadow: 0 -4px 18px rgba(15,23,42,0.06) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tabs { background: rgba(118,118,128,0.12) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-motor-mid, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-motor-nav, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-step, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-act, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck #psdFlamePromoBtn:not(.is-promo-armed), html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor:not(.is-active):not(.is-on) { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 1px 2px rgba(15,23,42,0.04) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor.is-active, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tenor.is-on { background: #FFFFFF !important; border: 1.5px solid #1D1D1F !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slider-row + .psd-slider-row { border-top: 1px solid rgba(15,23,42,0.06) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-range { background: linear-gradient(90deg, #1D1D1F 0%, #1D1D1F var(--pct, 0%), rgba(120,120,128,0.22) var(--pct, 0%), rgba(120,120,128,0.22) 100%) !important; }',
          /* Komen tab grouped inner card on #F2F2F7 deck */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox-inner { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.08) !important; border-radius: 14px !important; padding: 8px 10px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-drawer { background: transparent !important; }',
          /* Remaining unthemed modals/launcher: Compare Modal & Mode Launcher cards -> Flat iOS 27 */
          '#hmlCompareModal { background: #FFFFFF !important; color: #1D1D1F !important; border: 1px solid #ECECEE !important; box-shadow: 0 -8px 28px rgba(15,23,42,0.12) !important; }',
          '#hmlCompareModal .hcm-col { background: #F5F5F7 !important; border: 0.5px solid #ECECEE !important; color: #1D1D1F !important; }',
          '#hmlCompareModal .hcm-name, #hmlCompareModal .hcm-price, #hmlCompareModal .hcm-rval, #hmlCompareModal .hcm-title, #hmlCompareModal .hcm-diff { color: #1D1D1F !important; }',
          '#hmlCompareModal .hcm-sub, #hmlCompareModal .hcm-rdaily, #hmlCompareModal .hcm-rlbl { color: #6E6E73 !important; }',
          '#hmlCompareModal .hcm-close { background: #F2F2F7 !important; color: #1D1D1F !important; }',
          '.hml-body { background: #F2F2F7 !important; }',
          '.hml-card { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.07) !important; box-shadow: 0 2px 8px rgba(15,23,42,0.04) !important; }',
          '.hml-card.is-selected { box-shadow: none !important; border: 1.5px solid #1D1D1F !important; }',
          '.hml-rem-pill { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: 0 1px 4px rgba(15,23,42,0.04) !important; }',
          /* Crisp hairline on Settings Sheet groups */
          '#psSettingsSheet { background: #1C1C1E !important; }',
          '#psSettingsSheet .pss-head { background: #1C1C1E !important; border-bottom: 1px solid rgba(255,255,255,0.09) !important; }',
          '#psSettingsSheet .pss-list { background: #1C1C1E !important; }',
          '#psSettingsSheet .pss-row { background: #252528 !important; border-bottom: 1px solid rgba(255,255,255,0.08) !important; padding: 12px 14px !important; }',
          /* ==== v521: Seamless Studio Stage + Soft Balanced Shadow + Zero Notch Deck + Smart Wordmark ==== */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { display: none !important; height: 0 !important; padding: 0 !important; margin: 0 !important; }',
          /* Pure #FFFFFF lower canvas behind rounded deck corners -> ZERO gray triangles/notches! */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode), html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack { background: #FFFFFF !important; }',
          /* Fallback 328px clearance; JS ResizeObserver locks exact deck height + 6px breathing room */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main { padding: 0 0 328px 0 !important; min-height: 100dvh !important; height: 100dvh !important; box-sizing: border-box !important; display: flex !important; flex-direction: column !important; justify-content: flex-end !important; overflow: hidden !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-bottom: 68px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack { flex: 1 1 auto !important; display: flex !important; flex-direction: column !important; justify-content: flex-end !important; min-height: 0 !important; width: 100% !important; gap: 0 !important; }',
          /* Seamless soft studio cyclorama fading smoothly to pure #FFFFFF (NO hard gray divider seam!) */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker { position: relative !important; flex: 1 1 auto !important; width: 100% !important; min-height: 204px !important; height: auto !important; padding: 106px 12px 28px !important; margin: 0 !important; border: 0 !important; border-bottom: 0 !important; border-radius: 0 !important; box-shadow: none !important; background: linear-gradient(180deg, #FFFFFF 0%, #F4F5F7 30%, #F6F7F9 72%, #FFFFFF 100%) !important; display: flex !important; flex-direction: column !important; justify-content: flex-end !important; align-items: center !important; overflow: hidden !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker { padding-top: 116px !important; }',
          /* Hide awkward floating HONDA wing logo completely */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .brand-logo, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo { display: none !important; visibility: hidden !important; pointer-events: none !important; }',
          /* Elegant editorial giant backdrop wordmark lifted cleanly so sub-label clears seat/handlebars */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark { position: absolute !important; left: 0 !important; right: 0 !important; bottom: clamp(82px, 11.5dvh, 112px) !important; z-index: 1 !important; pointer-events: none !important; user-select: none !important; text-align: center !important; font-family: "SF Pro Display", -apple-system, BlinkMacSystemFont, "Inter", "Helvetica Neue", sans-serif !important; font-weight: 800 !important; font-size: clamp(56px, 18vw, 92px) !important; line-height: 0.88 !important; letter-spacing: -0.045em !important; background: linear-gradient(180deg, rgba(29,29,31,0.12) 0%, rgba(29,29,31,0.03) 100%) !important; -webkit-background-clip: text !important; background-clip: text !important; color: transparent !important; -webkit-text-fill-color: transparent !important; white-space: nowrap !important; overflow: hidden !important; transition: opacity 260ms ease !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark[data-len="long"] { font-size: clamp(48px, 15.5vw, 76px) !important; letter-spacing: -0.035em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark[data-len="med"] { font-size: clamp(56px, 18.5vw, 94px) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark::before { content: attr(data-sub) !important; display: block !important; margin-bottom: 4px !important; font-size: 9px !important; font-weight: 600 !important; letter-spacing: 0.36em !important; text-transform: uppercase !important; color: rgba(29,29,31,0.26) !important; -webkit-text-fill-color: rgba(29,29,31,0.26) !important; }',
          /* Proportional bike framing: blend white PNG seamlessly & soften harsh dark baked floor shadows */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage { position: relative !important; z-index: 2 !important; flex: 0 0 auto !important; width: 100% !important; height: clamp(146px, 20.5dvh, 184px) !important; display: flex !important; align-items: flex-end !important; justify-content: center !important; overflow: hidden !important; padding: 0 8px 4px !important; background: transparent !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-img { position: relative !important; z-index: 3 !important; transform: none !important; max-width: 80% !important; max-height: 94% !important; width: auto !important; height: auto !important; object-fit: contain !important; margin: 0 auto !important; display: block !important; mix-blend-mode: multiply !important; filter: brightness(1.03) contrast(0.98) saturate(1.04) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage::before, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker::before, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker::after { display: none !important; content: none !important; opacity: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hs-bike-stage::after { content: "" !important; display: block !important; position: absolute !important; left: 50% !important; bottom: 2px !important; transform: translateX(-50%) !important; width: 56% !important; height: 11px !important; border-radius: 50% !important; background: radial-gradient(ellipse at center, rgba(15,23,42,0.13) 0%, rgba(15,23,42,0.05) 52%, rgba(15,23,42,0) 78%) !important; filter: blur(2.5px) !important; z-index: 1 !important; pointer-events: none !important; }',
          /* Bottom-left Ready Stok & bottom-right UNIT 2026 cleanly aligned at bottom corners */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill { position: absolute !important; left: 14px !important; bottom: 8px !important; top: auto !important; right: auto !important; z-index: 20 !important; height: 22px !important; padding: 0 9px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .hml-stage-left-badges { position: absolute !important; right: 14px !important; bottom: 8px !important; left: auto !important; top: auto !important; z-index: 20 !important; }',
          /* Robot buddy safely on upper edge right below TikTok Peringkat bar */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: 138px !important; bottom: auto !important; z-index: 24 !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { top: 148px !important; }',
          /* Title / Price horizontal breathing room so long names never crowd Rp */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary { flex: 0 0 auto !important; background: #FFFFFF !important; padding: 10px 16px 9px !important; border-top: 0 !important; border-bottom: 1px solid #ECECEE !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-top { gap: 12px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-motor-wrap { min-width: 0 !important; overflow: hidden !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-motor { display: block !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }',
          /* Dion row & QA strip on pure #FFFFFF with generous bottom breathing room above deck */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard { flex: 0 0 auto !important; background: #FFFFFF !important; padding: 9px 16px 6px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { flex: 0 0 auto !important; min-height: 0 !important; background: #FFFFFF !important; padding: 5px 16px 12px !important; gap: 5px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a { background: #F2F2F7 !important; padding: 6px 11px !important; }',
          /* ==== v516: FULLSCREEN Pilih Motor + FULLSCREEN Pengaturan + Zero Emboss + Zero Burgundy + Flat iOS 27 Deck ==== */
          /* 1. Floating Info Card (#hmlInfoCard: LOKASI / PERSYARATAN / LEASING) */
          '#hmlInfoCard { position: fixed; left: 16px; right: 16px; top: 126px; z-index: 95; background: rgba(28,28,30,0.98); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); border: 0.75px solid rgba(15,23,42,0.09); border-radius: 18px; padding: 14px 15px 13px; box-shadow: 0 12px 32px rgba(15,23,42,0.12), 0 1px 3px rgba(15,23,42,0.06); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", sans-serif; color: #1D1D1F; opacity: 0; transform: translateY(-10px) scale(0.98); pointer-events: none; transition: opacity 220ms ease, transform 240ms cubic-bezier(0.22,1,0.36,1); }',
          '#hmlInfoCard.is-open { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }',
          '#hmlInfoCard .hic-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px; }',
          '#hmlInfoCard .hic-kicker { display: inline-flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #6E6E73; }',
          '#hmlInfoCard .hic-close { width: 24px; height: 24px; border-radius: 50%; border: 0; background: #2C2C2E; color: #F5F5F7; font-size: 15px; font-weight: 600; line-height: 1; display: grid; place-items: center; cursor: pointer; }',
          '#hmlInfoCard .hic-title { font-size: 15.5px; font-weight: 700; letter-spacing: -0.025em; color: #F5F5F7; margin-bottom: 4px; }',
          '#hmlInfoCard .hic-desc { font-size: 12px; font-weight: 400; color: #D1D1D6; line-height: 1.42; }',
          '#hmlInfoCard .hic-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }',
          '#hmlInfoCard .hic-chip { padding: 5px 11px; border-radius: 999px; background: #2C2C2E; border: 1px solid rgba(255,255,255,0.09); font-size: 11.5px; font-weight: 600; color: #F5F5F7; letter-spacing: -0.01em; }',
          '#hmlInfoCard .hic-foot { margin-top: 10px; padding-top: 8px; border-top: 1px solid #ECECEE; display: flex; align-items: center; justify-content: space-between; gap: 8px; }',
          '#hmlInfoCard .hic-note { font-size: 10.5px; font-weight: 400; color: #8E8E93; }',
          '#hmlInfoCard .hic-cta { border: 0; border-radius: 999px; background: #F5F5F7; color: #121214; font-size: 11px; font-weight: 700; padding: 6px 12px; cursor: pointer; white-space: nowrap; }',
          '#honda-afk-banner, #honda-ios-chat-toast, #honda-ios-reply-toast, .live-toast, #liveInfoCard, .info-card, .dealer-card, .syarat-card { background: rgba(255,255,255,0.97) !important; color: #1D1D1F !important; border: 0.75px solid rgba(15,23,42,0.09) !important; box-shadow: 0 8px 24px rgba(15,23,42,0.10) !important; border-radius: 16px !important; }',
          '#honda-afk-banner *, #honda-ios-chat-toast *, #honda-ios-reply-toast * { color: #1D1D1F !important; }',
          'html body.has-picker-open #backdrop { background: rgba(15,23,42,0.12) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }',
          /* 2. HIDE floating LIVE·ZEP / robot / info card whenever Pilih Motor (#sheet) or Pengaturan (#psSettingsSheet) is open! */
          'html body.has-picker-open #honda-live-dots, html body.has-picker-open .psd-status-pill, html body.has-picker-open #hsEdgePeek, html body.has-picker-open #hmlInfoCard, html body.has-picker-open #honda-ps-deck { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
          /* 3. FULLSCREEN Pilih Motor (#sheet) — beats html[data-ui-style="emboss"] specificity! */
          'html[data-ui-style="emboss"] body #sheet, html body #sheet { position: fixed !important; inset: auto 0 0 0 !important; top: auto !important; left: 0 !important; right: 0 !important; bottom: 0 !important; width: 100vw !important; max-width: 100vw !important; height: clamp(420px, 50dvh, 520px) !important; max-height: 54dvh !important; display: flex !important; flex-direction: column !important; overflow: hidden !important; border-radius: 22px 22px 0 0 !important; border: 0 !important; box-shadow: none !important; background: #F2F2F7 !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; color: #1D1D1F !important; padding-top: 8px !important; border-top: 1px solid rgba(15,23,42,0.09) !important; box-shadow: 0 -6px 24px rgba(15,23,42,0.08) !important; z-index: 2147483646 !important; }',
          'html body #sheet .sheet-handle { display: none !important; }',
          'html[data-ui-style="emboss"] body #sheet .sheet-head, html body #sheet .sheet-head { background: #F2F2F7 !important; padding: 8px 16px 10px !important; border-bottom: 0 !important; box-shadow: none !important; }',
          'html body #sheet .sheet-title { color: #1D1D1F !important; font-size: 20px !important; font-weight: 700 !important; letter-spacing: -0.025em !important; }',
          'html[data-ui-style="emboss"] body #sheet .sheet-close, html body #sheet .sheet-close { background: #FFFFFF !important; color: #1D1D1F !important; border: 0.5px solid rgba(15,23,42,0.10) !important; box-shadow: none !important; width: 32px !important; height: 32px !important; border-radius: 50% !important; }',
          'html[data-ui-style="emboss"] body #sheet .sheet-search, html body #sheet .sheet-search { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: none !important; border-radius: 12px !important; color: #1D1D1F !important; margin: 0 16px 10px !important; padding: 10px 14px !important; }',
          'html[data-ui-style="emboss"] body #sheet .sheet-list, html body #sheet .motor-list, html body #sheet .sheet-list, html body #sheet #motorList { flex: 1 1 auto !important; min-height: 0 !important; overflow-y: auto !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch !important; touch-action: pan-y !important; background: #F2F2F7 !important; padding: 4px 16px max(28px, env(safe-area-inset-bottom, 24px)) !important; box-shadow: none !important; }',
          'html[data-ui-style="emboss"] body #sheet .series-header, html body #sheet .series-header, html body #sheet .series-title, html body #sheet [class*="series-head"], html body #sheet [class*="group-title"], html body #sheet h3, html body #sheet h4 { color: #6E6E73 !important; font-size: 11px !important; font-weight: 700 !important; letter-spacing: 0.06em !important; text-transform: uppercase !important; background: transparent !important; border: 0 !important; box-shadow: none !important; }',
          'html[data-ui-style="emboss"] body #sheet .motor-item, html[data-ui-style="emboss"] body #sheet .series-row .motor-item, html body #sheet .motor-item, html body #sheet .series-row .motor-item { background: #FFFFFF !important; background-color: #FFFFFF !important; opacity: 1 !important; border: 0.5px solid rgba(15,23,42,0.08) !important; box-shadow: none !important; border-radius: 16px !important; color: #1D1D1F !important; }',
          'html[data-ui-style="emboss"] body #sheet .motor-item.is-selected, html[data-ui-style="emboss"] body #sheet .series-row .motor-item.is-selected, html body #sheet .motor-item.is-selected, html body #sheet .series-row .motor-item.is-selected { background: #FFFFFF !important; border: 1.5px solid #1D1D1F !important; box-shadow: none !important; }',
          'html[data-ui-style="emboss"] body #sheet .motor-item-emoji, html body #sheet .motor-item-emoji, html body #sheet .series-row .motor-item-emoji { background: transparent !important; border: 0 !important; box-shadow: none !important; }',
          'html body #sheet .motor-item-emoji img, html body #sheet .series-row .motor-item-emoji img { mix-blend-mode: multiply !important; filter: brightness(1.03) contrast(0.98) !important; }',
          'html body #sheet .motor-item-name, html body #sheet .series-row .motor-item-name, html body #sheet .motor-item.is-selected .motor-item-name { color: #1D1D1F !important; font-weight: 600 !important; display: -webkit-box !important; -webkit-line-clamp: 2 !important; -webkit-box-orient: vertical !important; overflow: hidden !important; white-space: normal !important; line-height: 1.25 !important; }',
          'html body #sheet .motor-item-price, html body #sheet .series-row .motor-item-price { color: #1D1D1F !important; font-weight: 700 !important; font-variant-numeric: tabular-nums !important; }',
          'html body #sheet .motor-item-check, html body #sheet .series-row .motor-item-check { color: #1D1D1F !important; }',
          'html[data-ui-style="emboss"] body #sheet [class*="cat"], html[data-ui-style="emboss"] body #sheet [class*="chip"], html[data-ui-style="emboss"] body #sheet [class*="filter"] button, html body #sheet [class*="cat"], html body #sheet [class*="chip"], html body #sheet [class*="filter"] button { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.10) !important; box-shadow: none !important; color: #3A3A3C !important; }',
          'html[data-ui-style="emboss"] body #sheet [class*="cat"].is-active, html[data-ui-style="emboss"] body #sheet [class*="chip"].is-active, html[data-ui-style="emboss"] body #sheet button.is-active, html body #sheet [class*="cat"].is-active, html body #sheet [class*="cat"].active, html body #sheet [class*="chip"].is-active, html body #sheet [class*="chip"].active, html body #sheet button.is-active, html body #sheet button.active { background: #1D1D1F !important; border-color: #1D1D1F !important; color: #FFFFFF !important; box-shadow: none !important; }',
          /* 4. FULLSCREEN Pengaturan Fitur (#psSettingsSheet) — beats html[data-ui-style="emboss"] & removes ALL gray emboss! */
          'html[data-ui-style="emboss"] body #psSettingsSheet, html[data-ui-style="emboss"] body #psSettingsSheet.is-open, html body #psSettingsSheet, html body #psSettingsSheet.is-open, html body #psSettingsSheet.open { position: fixed !important; inset: auto 0 0 0 !important; top: auto !important; left: 0 !important; right: 0 !important; bottom: 0 !important; width: 100vw !important; max-width: 100vw !important; height: clamp(420px, 50dvh, 520px) !important; max-height: 54dvh !important; display: flex !important; flex-direction: column !important; overflow: hidden !important; transform: none !important; border-radius: 22px 22px 0 0 !important; border: 0 !important; box-shadow: none !important; background: #1C1C1E !important; backdrop-filter: none !important; color: #F5F5F7 !important; padding-top: 8px !important; border-top: 1px solid rgba(255,255,255,0.10) !important; box-shadow: 0 -6px 24px rgba(255,255,255,0.09) !important; z-index: 2147483647 !important; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", sans-serif !important; }',
          'html[data-ui-style="emboss"] body #psSettingsSheet .pss-scroll, html[data-ui-style="emboss"] body #psSettingsSheet .pss-body, html[data-ui-style="emboss"] body #psSettingsSheet .pss-list, html body #psSettingsSheet .pss-scroll, html body #psSettingsSheet .pss-body, html body #psSettingsSheet .pss-list { flex: 1 1 auto !important; min-height: 0 !important; overflow-y: auto !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch !important; touch-action: pan-y !important; background: #1C1C1E !important; color: #F5F5F7 !important; box-shadow: none !important; border: 0 !important; }',
          'html[data-ui-style="emboss"] body #psSettingsSheet .pss-head, html body #psSettingsSheet .pss-head, html body #psSettingsSheet .pss-header { background: #1C1C1E !important; border-bottom: 0.5px solid rgba(255,255,255,0.09) !important; color: #F5F5F7 !important; box-shadow: none !important; }',
          'html body #psSettingsSheet .pss-title { color: #F5F5F7 !important; font-size: 20px !important; font-weight: 700 !important; letter-spacing: -0.025em !important; }',
          'html[data-ui-style="emboss"] body #psSettingsSheet .pss-close, html[data-ui-style="emboss"] body #psSettingsSheet button:not(.pss-seg-btn):not(.pss-toggle):not(.is-on), html body #psSettingsSheet .pss-close, html body #psSettingsSheet button:not(.pss-seg-btn):not(.pss-toggle):not(.is-on) { background: #252528 !important; border: 0.5px solid rgba(255,255,255,0.10) !important; color: #F5F5F7 !important; box-shadow: none !important; border-radius: 999px !important; }',
          'html[data-ui-style="emboss"] body #psSettingsSheet .pss-stats, html[data-ui-style="emboss"] body #psSettingsSheet .pss-stat, html[data-ui-style="emboss"] body #psSettingsSheet .pss-card, html body #psSettingsSheet .pss-stats, html body #psSettingsSheet .pss-stat, html body #psSettingsSheet .pss-card { background: #252528 !important; border: 0.5px solid rgba(255,255,255,0.08) !important; box-shadow: none !important; color: #F5F5F7 !important; border-radius: 14px !important; }',
          'html body #psSettingsSheet .pss-stats *, html body #psSettingsSheet .pss-stat * { color: #F5F5F7 !important; }',
          'html[data-ui-style="emboss"] body #psSettingsSheet .pss-row, html body #psSettingsSheet .pss-row { background: #252528 !important; border: 0.5px solid rgba(255,255,255,0.07) !important; border-radius: 14px !important; box-shadow: none !important; }',
          'html body #psSettingsSheet .pss-name, html body #psSettingsSheet .pss-row strong { color: #F5F5F7 !important; font-weight: 600 !important; font-size: 13.5px !important; }',
          'html body #psSettingsSheet .pss-desc, html body #psSettingsSheet .pss-sub, html body #psSettingsSheet .pss-meta, html body #psSettingsSheet .pss-hint { color: #8E8E93 !important; font-weight: 400 !important; font-size: 11.5px !important; }',
          'html[data-ui-style="emboss"] body #psSettingsSheet .pss-seg, html body #psSettingsSheet .pss-seg { background: rgba(118,118,128,0.12) !important; border: 0 !important; box-shadow: none !important; border-radius: 10px !important; padding: 2px !important; }',
          'html body #psSettingsSheet .pss-seg-btn { background: transparent !important; color: #D1D1D6 !important; border: 0 !important; box-shadow: none !important; font-weight: 500 !important; }',
          'html body #psSettingsSheet .pss-seg-btn.is-on { background: #F5F5F7 !important; color: #121214 !important; font-weight: 600 !important; box-shadow: none !important; border-radius: 8px !important; }',
          'html body #psSettingsSheet .pss-toggle.is-on, html body #psSettingsSheet .pss-switch.is-on, html body #psSettingsSheet input[type="checkbox"]:checked { background: #34C759 !important; accent-color: #34C759 !important; box-shadow: none !important; }',
          'html body #psSettingsSheet input[type="range"] { accent-color: #F5F5F7 !important; box-shadow: none !important; }',
          /* 5. Main Deck (#honda-ps-deck) — ULTRA-SPECIFIC flat iOS 27 on ALL buttons, LIVE·ZEP pill, Flame, Chat WA! */
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-ptab:not(.is-on), html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-itab:not(.is-on), html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-status-pill, html[data-ui-style="emboss"] body.has-ps-deck #honda-live-dots, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck #psdFlamePromoBtn:not(.is-active):not(.is-promo-armed), html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-motor-nav, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-motor-mid, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-step, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-tenor:not(.is-on):not(.is-active), html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active), html body.has-ps-deck #honda-live-dots { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.09) !important; box-shadow: none !important; color: #1D1D1F !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-ptab.is-on, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-itab.is-on { background: #1D1D1F !important; border: 0 !important; color: #FFFFFF !important; box-shadow: none !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-tenor.is-on, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-tenor.is-active { background: #FFFFFF !important; border: 1.5px solid #1D1D1F !important; color: #1D1D1F !important; box-shadow: none !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #dionSalesCard .dsc-wa, html body.has-ps-deck #dionSalesCard .dsc-wa, html body.has-ps-deck #dionWaBtn { background: #1D1D1F !important; border: 0 !important; box-shadow: none !important; }',
          /* 6. Komentar Tab di Panel Kontrol — Flat iOS 27 Monochrome */
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-inbox-head, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-inbox-bar, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-inbox-top, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-inbox-toolbar, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-qbar, html body.has-ps-deck #honda-ps-deck .psd-inbox-head, html body.has-ps-deck #honda-ps-deck .psd-inbox-bar, html body.has-ps-deck #honda-ps-deck .psd-inbox-top, html body.has-ps-deck #honda-ps-deck .psd-inbox-toolbar, html body.has-ps-deck #honda-ps-deck .psd-qhead, html body.has-ps-deck #honda-ps-deck .psd-qbar, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-head, html body.has-ps-deck #honda-ps-deck .psd-inbox-header, html body.has-ps-deck #honda-ps-deck .psd-inbox-controls, html body.has-ps-deck #honda-ps-deck .psd-filter-bar, html body.has-ps-deck #honda-ps-deck .psd-comm-head, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner > :first-child, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner > :first-child > * { background: #FFFFFF !important; background-image: none !important; border: 0 !important; border-bottom: 1px solid #ECECEE !important; box-shadow: none !important; border-radius: 13px 13px 0 0 !important; padding: 7px 8px !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner > :first-child > div, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner > :first-child > span { border-bottom: 0 !important; background: transparent !important; padding: 0 !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button:not(.is-on):not(.is-queue):not(.is-active), html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button:not(.is-on):not(.is-queue):not(.is-active) { background: #F2F2F7 !important; border: 0.5px solid rgba(15,23,42,0.08) !important; color: #1D1D1F !important; box-shadow: none !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button.is-on, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button.is-active, html[data-ui-style="emboss"] body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button.is-queue, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button.is-on, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button.is-active, html body.has-ps-deck #honda-ps-deck .psd-slide-inbox-inner button.is-queue { background: #1D1D1F !important; border: 0 !important; color: #FFFFFF !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qmode-btn { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.10) !important; color: #3A3A3C !important; box-shadow: none !important; font-weight: 500 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qmode-btn.is-on, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qmode-btn.is-queue { background: #1D1D1F !important; border-color: #1D1D1F !important; color: #FFFFFF !important; font-weight: 600 !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-list, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox-inner { background: #FFFFFF !important; border: 0.5px solid rgba(15,23,42,0.08) !important; border-radius: 14px !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-item, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qitem { background: #FFFFFF !important; border-bottom: 1px solid #ECECEE !important; box-shadow: none !important; color: #1D1D1F !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-user, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-quser { color: #1D1D1F !important; font-weight: 600 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-text, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qtext { color: #3A3A3C !important; font-weight: 400 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-empty, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qempty { color: #8E8E93 !important; font-weight: 400 !important; }',
          /* Host Control Deck: seamless rounded iOS 27 surface resting cleanly on pure #FFFFFF */
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck { background: #F2F2F7 !important; border-radius: 20px 20px 0 0 !important; border-top: 0.75px solid rgba(15,23,42,0.08) !important; box-shadow: none !important; }'
        ].join('\n');
        (document.body || document.documentElement).appendChild(st);
      } else if (st.parentNode && st !== document.body.lastElementChild && document.body) {
        document.body.appendChild(st);
      }
      sanitizeBikeStageShadows();
      ensureStageWordmark();
      syncDeckClearance();
      syncSheetHeightToDeck();
      cleanKomenToolbar();
    }

    function sanitizeBikeStageShadows() {
      var stage = document.querySelector('.hs-bike-stage');
      if (!stage) return;
      var kids = stage.querySelectorAll('div, span');
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (el.querySelector('img')) continue;
        var cls = (el.className || '').toString().toLowerCase();
        var txt = (el.textContent || '').trim();
        var isShadowClass = /shadow|floor|ground|oval|glow|halo|reflect|pedestal/.test(cls);
        if (isShadowClass || (!txt && cls.indexOf('badge') === -1)) {
          try {
            var bg = (window.getComputedStyle(el).backgroundImage || '').toLowerCase();
            if (isShadowClass || bg.indexOf('gradient') !== -1) {
              el.style.setProperty('display', 'none', 'important');
              el.style.setProperty('opacity', '0', 'important');
            }
          } catch (e) {}
        }
      }
    }

    function getBackdropInfo(raw) {
      var s = String(raw || '').trim();
      if (!s || s === '—') return { word: 'BeAT', sub: 'HONDA SERIES' };
      var upper = s.toUpperCase();
      if (upper.indexOf('BEAT') !== -1) return { word: 'BeAT', sub: upper.indexOf('STREET') !== -1 ? 'STREET SERIES' : 'COMPACT SERIES' };
      if (upper.indexOf('VARIO') !== -1) return { word: 'VARIO', sub: upper.indexOf('160') !== -1 ? '160 SERIES' : '125 SERIES' };
      if (upper.indexOf('PCX') !== -1) return { word: 'PCX', sub: '160 FLAGSHIP' };
      if (upper.indexOf('STYLO') !== -1) return { word: 'STYLO', sub: '160 RETRO' };
      if (upper.indexOf('SCOOPY') !== -1) return { word: 'SCOOPY', sub: 'FASHION MATIC' };
      if (upper.indexOf('GENIO') !== -1) return { word: 'GENIO', sub: 'STYLISH 110' };
      if (upper.indexOf('ADV') !== -1) return { word: 'ADV', sub: '160 ADVENTURE' };
      if (upper.indexOf('CBR') !== -1 && upper.indexOf('250') !== -1) return { word: 'CBR250RR', sub: 'SUPERSPORT' };
      if (upper.indexOf('CBR') !== -1 && upper.indexOf('150') !== -1) return { word: 'CBR150R', sub: 'SUPERSPORT' };
      if (upper.indexOf('CBR') !== -1) return { word: 'CBR', sub: 'SPORT SERIES' };
      if (upper.indexOf('CB') !== -1 && upper.indexOf('150') !== -1) return { word: 'CB150R', sub: 'STREETFIRE' };
      if (upper.indexOf('CB') !== -1) return { word: 'CB', sub: 'STREET SERIES' };
      if (upper.indexOf('SUPRA') !== -1 && upper.indexOf('GTR') !== -1) return { word: 'GTR 150', sub: 'SUPRA SERIES' };
      if (upper.indexOf('SUPRA') !== -1) return { word: 'SUPRA X', sub: 'CUB SERIES' };
      if (upper.indexOf('REVO') !== -1) return { word: 'REVO', sub: 'CUB SERIES' };
      if (upper.indexOf('SONIC') !== -1) return { word: 'SONIC', sub: '150R SERIES' };
      if (upper.indexOf('CRF') !== -1) return { word: 'CRF', sub: 'DUAL SPORT' };
      if (upper.indexOf('EM1') !== -1) return { word: 'EM1 e:', sub: 'ELECTRIC' };
      if (upper.indexOf('ICON') !== -1) return { word: 'ICON e:', sub: 'ELECTRIC' };
      if (upper.indexOf('CUV') !== -1) return { word: 'CUV e:', sub: 'ELECTRIC' };
      var cleaned = s.replace(/\b(all[\s-]?new|new|honda|cbs|abs|iss|deluxe|prestige|stylish|street|sporty|fashion|fit|smart\s*key|se|special\s*edition|roadsync|std|type|e:hev|\d{3})\b/gi, '').replace(/\s+/g, ' ').trim();
      var first = (cleaned || s).split(' ')[0] || 'HONDA';
      return { word: first.toUpperCase(), sub: 'HONDA SERIES' };
    }

    var _wmObs = null;
    function ensureStageWordmark() {
      var stage = document.getElementById('openPicker');
      if (!stage) return;
      var wm = document.getElementById('hmlStageWordmark');
      if (!wm) {
        wm = document.createElement('div');
        wm.id = 'hmlStageWordmark';
        wm.setAttribute('aria-hidden', 'true');
        stage.insertBefore(wm, stage.firstChild);
      }
      var motorEl = document.getElementById('hcsMotor');
      var info = getBackdropInfo(motorEl ? motorEl.textContent : '');
      if (wm.textContent !== info.word || wm.getAttribute('data-sub') !== info.sub) {
        wm.textContent = info.word;
        wm.setAttribute('data-sub', info.sub);
        var wl = info.word.length;
        wm.setAttribute('data-len', wl >= 7 ? 'long' : (wl >= 6 ? 'med' : 'short'));
      }
      if (motorEl && !_wmObs && typeof MutationObserver !== 'undefined') {
        _wmObs = new MutationObserver(function () { sanitizeBikeStageShadows(); ensureStageWordmark(); });
        _wmObs.observe(motorEl, { childList: true, characterData: true, subtree: true });
      }
    }

    function syncSheetHeightToDeck() {
      var deck = document.getElementById('honda-ps-deck');
      var deckH = deck ? Math.ceil(deck.getBoundingClientRect().height || 0) : 0;
      var target = Math.max(deckH + 146, Math.round(window.innerHeight * 0.50));
      var maxH = Math.floor(window.innerHeight * 0.54);
      var h = Math.min(Math.max(target, 420), maxH);
      ['sheet', 'psSettingsSheet'].forEach(function (sid) {
        var el = document.getElementById(sid);
        if (!el) return;
        el.style.setProperty('top', 'auto', 'important');
        el.style.setProperty('bottom', '0', 'important');
        el.style.setProperty('height', h + 'px', 'important');
        el.style.setProperty('max-height', h + 'px', 'important');
        el.style.setProperty('border-radius', '22px 22px 0 0', 'important');
      });
    }

    function cleanKomenToolbar() {
      var deck = document.getElementById('honda-ps-deck');
      if (!deck) return;
      var targets = ['simulasi', 'hitungan', 'chat wa', 'semua', 'auto', 'bersihkan'];
      var btns = deck.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var txt = (btns[i].textContent || '').trim().toLowerCase();
        if (targets.indexOf(txt) === -1) continue;
        var p = btns[i].parentElement;
        var depth = 0;
        while (p && p !== deck && depth < 3) {
          var cls = (p.className || '').toString().toLowerCase();
          if (p.querySelectorAll('button').length >= 2) {
            p.style.setProperty('background', '#1C1C1E', 'important');
            p.style.setProperty('background-image', 'none', 'important');
            p.style.setProperty('box-shadow', 'none', 'important');
            if (depth === 1 || /head|bar|top|tool|filter|ctrl/.test(cls)) {
              p.style.setProperty('border-bottom', '1px solid rgba(255,255,255,0.08)', 'important');
              p.style.setProperty('border-top', '0', 'important');
            }
          }
          p = p.parentElement;
          depth++;
        }
        var isOn = btns[i].classList.contains('is-on') || btns[i].classList.contains('is-active') || btns[i].classList.contains('is-queue');
        if (!isOn) {
          btns[i].style.setProperty('background', '#2C2C2E', 'important');
          btns[i].style.setProperty('color', '#E5E5EA', 'important');
          btns[i].style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
          btns[i].style.setProperty('box-shadow', 'none', 'important');
        } else {
          btns[i].style.setProperty('background', '#F5F5F7', 'important');
          btns[i].style.setProperty('color', '#121214', 'important');
          btns[i].style.setProperty('border', '0', 'important');
          btns[i].style.setProperty('box-shadow', 'none', 'important');
        }
      }
    }

    var _deckRO = null;
    function syncDeckClearance() {
      var body = document.body;
      if (!body || !body.classList.contains('has-ps-deck') || body.classList.contains('has-live-cam') || body.classList.contains('has-compact-mode')) return;
      var main = document.querySelector('.main');
      var deck = document.getElementById('honda-ps-deck');
      if (!main || !deck) return;
      if (body.classList.contains('is-deck-collapsed')) {
        main.style.setProperty('padding-bottom', '68px', 'important');
        return;
      }
      var h = Math.ceil(deck.getBoundingClientRect().height || 0);
      if (h > 120) {
        main.style.setProperty('padding-bottom', (h + 6) + 'px', 'important');
      }
      if (!_deckRO && typeof ResizeObserver !== 'undefined') {
        _deckRO = new ResizeObserver(function () { syncDeckClearance(); });
        _deckRO.observe(deck);
      }
    }

    if (document.body) applyLock();
    document.addEventListener('DOMContentLoaded', applyLock);
    window.addEventListener('load', applyLock);
    window.addEventListener('resize', function () { syncDeckClearance(); syncSheetHeightToDeck(); });
    document.addEventListener('click', function () { setTimeout(function () { cleanKomenToolbar(); syncSheetHeightToDeck(); }, 60); setTimeout(cleanKomenToolbar, 240); }, true);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncDeckClearance);
    }
    setTimeout(applyLock, 450);
    setTimeout(applyLock, 1200);

    var _hicTimer = null;
    window.hondaShowInfoCard = function (kind) {
      var k = String(kind || '').toLowerCase();
      var MAP = {
        leasing: {
          kicker: 'PEMBIAYAAN RESMI',
          title: 'Mitra Leasing Daya Motor',
          desc: 'Pilihan rekanan resmi lengkap. Tim bantu pilihin jalur yang paling cocok dan gampang ACC.',
          chips: ['FIF', 'OTO', 'Adira', 'BCA', 'Mega'],
          note: 'Resmi & aman · Dibantu sampai ACC',
          cta: 'Chat WA'
        },
        syarat: {
          kicker: 'PERSYARATAN KREDIT',
          title: 'Cukup KTP & Kartu Keluarga',
          desc: 'Pengajuan simpel tanpa ribet. Estimasi proses 1–2 hari kerja, survei dibantu santai.',
          chips: ['KTP', 'KK', 'Proses 1–2 Hari'],
          note: 'Tanya berkas tambahan via WA',
          cta: 'Chat WA'
        },
        lokasi: {
          kicker: 'LOKASI DEALER',
          title: 'Daya Motor Cibiru',
          desc: 'Melayani Bandung Kota, Kabupaten Bandung & Bandung Barat (KBB). Free ongkir Bandung Raya.',
          chips: ['Bandung Kota', 'Kab. Bandung', 'KBB', 'Free Ongkir'],
          note: 'Kode lokasi: 3P8C+5J',
          cta: 'Chat WA'
        }
      };
      var data = MAP[k];
      if (!data) return;
      var el = document.getElementById('hmlInfoCard');
      if (!el) {
        el = document.createElement('div');
        el.id = 'hmlInfoCard';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
      }
      var chipsHtml = data.chips.map(function (c) { return '<span class="hic-chip">' + c + '</span>'; }).join('');
      el.innerHTML =
        '<div class="hic-head"><span class="hic-kicker">' + data.kicker + '</span><button type="button" class="hic-close" aria-label="Tutup">×</button></div>' +
        '<div class="hic-title">' + data.title + '</div>' +
        '<div class="hic-desc">' + data.desc + '</div>' +
        '<div class="hic-chips">' + chipsHtml + '</div>' +
        '<div class="hic-foot"><span class="hic-note">' + data.note + '</span><button type="button" class="hic-cta">' + data.cta + '</button></div>';
      var clsBtn = el.querySelector('.hic-close');
      if (clsBtn) clsBtn.onclick = function () { el.classList.remove('is-open'); };
      var ctaBtn = el.querySelector('.hic-cta');
      if (ctaBtn) ctaBtn.onclick = function () {
        el.classList.remove('is-open');
        var wa = document.getElementById('dionWaBtn') || document.querySelector('#dionSalesCard button, #dionSalesCard a');
        if (wa) wa.click();
      };
      requestAnimationFrame(function () { el.classList.add('is-open'); });
      if (_hicTimer) clearTimeout(_hicTimer);
      _hicTimer = setTimeout(function () { el.classList.remove('is-open'); }, 6500); // v537: snappier 6.5s auto-dismiss
    };
    window.hondaHideInfoCard = function () {
      if (_hicTimer) { clearTimeout(_hicTimer); _hicTimer = null; }
      var el = document.getElementById('hmlInfoCard');
      if (el) el.classList.remove('is-open');
    };
    window.addEventListener('honda:live-sim', function () {
      if (typeof window.hondaHideInfoCard === 'function') window.hondaHideInfoCard();
    });

    setTimeout(applyLock, 2500);
  })();


  // === v525: APPLE MATTE CHARCOAL (#121214 / #1C1C1E — Quiet, Humanist, Daya Motor Business UI) ===
  (function initV525AppleMatte() {
    var V525_STYLE_ID = 'hmlAppleMatteV530';
    var dismissedKeys = new Set();

    function applyInlineMatte() {
      var body = document.body;
      if (!body) return;
      var active = body.classList.contains('has-ps-deck') && !body.classList.contains('has-live-cam') && !body.classList.contains('has-compact-mode');
      if (!active) return;

      var html = document.documentElement;
      if (html) {
        html.style.setProperty('background', '#121214', 'important');
        html.style.setProperty('background-color', '#121214', 'important');
      }
      body.style.setProperty('background', '#121214', 'important');
      body.style.setProperty('background-color', '#121214', 'important');
      body.style.setProperty('background-image', 'none', 'important');
      body.style.setProperty('color', '#F5F5F7', 'important');

      ['.header', '.main', '.main .stack', '#hmlCalcSummary', '#dionSalesCard', '#honda-qa-strip'].forEach(function (sel) {
        var el = document.querySelector(sel);
        if (!el) return;
        el.style.setProperty('background', 'transparent', 'important');
        el.style.setProperty('background-color', 'transparent', 'important');
        el.style.setProperty('background-image', 'none', 'important');
      });

      // Force Dion name & text crisp white (fixes dark-on-dark bug)
      var dsc = document.getElementById('dionSalesCard');
      if (dsc) {
        dsc.querySelectorAll('strong, b, div, span, p, a').forEach(function (el) {
          if (el.closest('.dsc-wa, #dionWaBtn, .dsc-wa-btn')) return;
          var isMuted = /sub|meta|dealer|phone|tel|addr|desc/i.test((el.className || '').toString());
          el.style.setProperty('color', isMuted ? '#8E8E93' : '#F5F5F7', 'important');
        });
      }

      // Deck matte graphite #1C1C1E + monochrome crisp controls
      var deck = document.getElementById('honda-ps-deck');
      if (deck) {
        deck.style.setProperty('background', '#1C1C1E', 'important');
        deck.style.setProperty('background-color', '#1C1C1E', 'important');
        deck.style.setProperty('background-image', 'none', 'important');
        deck.style.setProperty('border-top', '1px solid rgba(255,255,255,0.09)', 'important');
        deck.style.setProperty('padding-bottom', 'max(14px, env(safe-area-inset-bottom, 12px))', 'important');
        deck.querySelectorAll('.psd-top, .psd-head, .psd-tabs-row, .psd-bar, .psd-ptabs, .psd-slide-ctrl, .psd-sliders').forEach(function (el) {
          el.style.setProperty('background', 'transparent', 'important');
          el.style.setProperty('background-color', 'transparent', 'important');
          el.style.setProperty('background-image', 'none', 'important');
        });
        deck.querySelectorAll('.psd-ptab, .psd-itab').forEach(function (b) {
          var on = b.classList.contains('is-on') || b.classList.contains('is-active');
          b.style.setProperty('background', on ? '#F5F5F7' : '#2C2C2E', 'important');
          b.style.setProperty('background-color', on ? '#F5F5F7' : '#2C2C2E', 'important');
          b.style.setProperty('color', on ? '#121214' : '#D1D1D6', 'important');
          b.style.setProperty('border', on ? '0' : '1px solid rgba(255,255,255,0.08)', 'important');
          b.style.setProperty('box-shadow', 'none', 'important');
        });
        deck.querySelectorAll('.psd-motor-nav, .psd-motor-mid, .psd-step, .psd-actions-3 > button').forEach(function (b) {
          b.style.setProperty('background', '#2C2C2E', 'important');
          b.style.setProperty('background-color', '#2C2C2E', 'important');
          b.style.setProperty('color', '#F5F5F7', 'important');
          b.style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
          b.style.setProperty('box-shadow', 'none', 'important');
        });
        deck.querySelectorAll('.psd-tenor').forEach(function (b) {
          var on = b.classList.contains('is-on') || b.classList.contains('is-active');
          b.style.setProperty('background', on ? '#3A3A3C' : 'transparent', 'important');
          b.style.setProperty('background-color', on ? '#3A3A3C' : 'transparent', 'important');
          b.style.setProperty('color', on ? '#FFFFFF' : '#AEAEB2', 'important');
          b.style.setProperty('border', on ? '1px solid rgba(255,255,255,0.22)' : '1px solid rgba(255,255,255,0.09)', 'important');
          b.style.setProperty('box-shadow', 'none', 'important');
        });
        deck.querySelectorAll('.psd-slabel, .psd-sval, .psd-slbl, .psd-sbox span, .psd-sbox strong, .psd-sbox label').forEach(function (el) {
          if (el.closest('button')) return;
          var isLbl = /lbl|label/i.test((el.className || '').toString());
          el.style.setProperty('color', isLbl ? '#8E8E93' : '#F5F5F7', 'important');
        });
      }

      var badge = document.getElementById('hmlLiveMiniBadge');
      if (badge) {
        badge.style.setProperty('background', '#2C2C2E', 'important');
        badge.style.setProperty('color', '#F5F5F7', 'important');
        badge.style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
        badge.querySelectorAll('span:not(.hmb-dot)').forEach(function (s) {
          s.style.setProperty('color', '#F5F5F7', 'important');
        });
      }


      // v526: Force inline matte on #psdFlamePromoBtn, .psd-step, tenor row, inner deck containers
      var flameBtn = document.getElementById('psdFlamePromoBtn');
      if (flameBtn) {
        var fOn = flameBtn.classList.contains('is-active') || flameBtn.classList.contains('is-promo-armed');
        flameBtn.style.setProperty('background', fOn ? '#3A3A3C' : '#2C2C2E', 'important');
        flameBtn.style.setProperty('background-color', fOn ? '#3A3A3C' : '#2C2C2E', 'important');
        flameBtn.style.setProperty('color', fOn ? '#FF453A' : '#F5F5F7', 'important');
        flameBtn.style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
        flameBtn.style.setProperty('box-shadow', 'none', 'important');
      }
      if (deck) {
        deck.querySelectorAll('.psd-step, .psd-sbtn, .psd-pm, [class*="step"], .psd-sbox button').forEach(function (b) {
          b.style.setProperty('background', '#2C2C2E', 'important');
          b.style.setProperty('background-color', '#2C2C2E', 'important');
          b.style.setProperty('color', '#F5F5F7', 'important');
          b.style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
          b.style.setProperty('box-shadow', 'none', 'important');
        });
        deck.querySelectorAll('.psd-tenors, .psd-tenor-row, .psd-tenor-bar, .psd-tenor-wrap, .psd-slides-vp, .psd-slide-inbox, .psd-slide-inbox-inner, .psd-sbox, .psd-slide').forEach(function (el) {
          el.style.setProperty('background', 'transparent', 'important');
          el.style.setProperty('background-color', 'transparent', 'important');
          el.style.setProperty('background-image', 'none', 'important');
          el.style.setProperty('box-shadow', 'none', 'important');
        });
        // Komen toolbar container dark matte
        var kInner = deck.querySelector('.psd-slide-inbox-inner');
        if (kInner) {
          kInner.style.setProperty('background', '#1C1C1E', 'important');
          kInner.style.setProperty('border', '1px solid rgba(255,255,255,0.08)', 'important');
          var kHead = kInner.firstElementChild;
          if (kHead) {
            kHead.style.setProperty('background', 'transparent', 'important');
            kHead.style.setProperty('border-bottom', '1px solid rgba(255,255,255,0.08)', 'important');
          }
          kInner.querySelectorAll('button').forEach(function (b) {
            var isOn = b.classList.contains('is-on') || b.classList.contains('is-active') || b.classList.contains('is-queue');
            b.style.setProperty('background', isOn ? '#F5F5F7' : '#2C2C2E', 'important');
            b.style.setProperty('color', isOn ? '#121214' : '#D1D1D6', 'important');
            b.style.setProperty('border', isOn ? '0' : '1px solid rgba(255,255,255,0.08)', 'important');
            b.style.setProperty('box-shadow', 'none', 'important');
          });
        }
      }

      // v526: Force inline matte on #dionSalesCard WA icon
      if (dsc) {
        dsc.querySelectorAll('.dsc-wa svg, #dionWaBtn svg, .dsc-wa path, #dionWaBtn path').forEach(function (el) {
          el.style.setProperty('fill', '#FFFFFF', 'important');
          el.style.setProperty('stroke', '#FFFFFF', 'important');
          el.style.setProperty('color', '#FFFFFF', 'important');
        });
      }

      // v532: Align #honda-ps-deck top header row (Kontrol/Komen left & LIVE·ZEP + Flame right) symmetrically
      if (deck) {
        var deckTabs = deck.querySelector('.psd-tabs, .psd-ptabs');
        var flameTop = document.getElementById('psdFlamePromoBtn');
        var kCard = deck.querySelector('.psd-slide-inbox-inner');
        if (deckTabs) {
          deckTabs.style.setProperty('margin-left', '0', 'important');
          var hdr = deckTabs.parentElement;
          if (hdr && hdr !== deck) {
            hdr.style.setProperty('padding-left', '12px', 'important');
            hdr.style.setProperty('padding-right', '12px', 'important');
            hdr.style.setProperty('margin-left', '0', 'important');
            hdr.style.setProperty('margin-right', '0', 'important');
            hdr.style.setProperty('width', '100%', 'important');
            hdr.style.setProperty('box-sizing', 'border-box', 'important');
          }
        }
        if (flameTop) {
          flameTop.style.setProperty('margin-right', '0', 'important');
        }
        if (kCard) {
          kCard.style.setProperty('margin-left', '0', 'important');
          kCard.style.setProperty('margin-right', '0', 'important');
          kCard.style.setProperty('width', '100%', 'important');
          kCard.style.setProperty('box-sizing', 'border-box', 'important');
        }
      }

      // v533: Hide stuck floating slider pill ("BLN Rp ... · DP ...") when Komen tab is active
      try {
        var komenActive = false;
        if (deck) {
          deck.querySelectorAll('.psd-ptab, .psd-itab, button').forEach(function (b) {
            var bt = (b.textContent || '').trim().toLowerCase();
            if (bt === 'komen' && (b.classList.contains('is-on') || b.classList.contains('is-active'))) {
              komenActive = true;
            }
          });
          if (komenActive) {
            var cands = document.querySelectorAll('#honda-ps-deck div, #honda-ps-deck span, body > div');
            for (var ci = 0; ci < cands.length; ci++) {
              var cel = cands[ci];
              if (cel.children.length > 4) continue;
              var ct = (cel.textContent || '').replace(/\s+/g, ' ').trim();
              if (/^BLN\s+Rp/i.test(ct) || (/^Rp\s*[\d.]+\s*·\s*DP/i.test(ct))) {
                cel.style.setProperty('opacity', '0', 'important');
                cel.style.setProperty('visibility', 'hidden', 'important');
                cel.style.setProperty('pointer-events', 'none', 'important');
              }
            }
          }
        }
      } catch (e) {}

      // v534: Replace visible "SIMULASI" / "Simulasi" labels in deck & Komen cards
      if (deck) {
        try {
          deck.querySelectorAll('button, span, div').forEach(function (el) {
            if (el.children.length > 0) return;
            var t = (el.textContent || '').trim();
            if (t === 'Simulasi') el.textContent = 'Hitungan';
            else if (t === 'SIMULASI') el.textContent = 'RESPON';
          });
          // v534: Fix unreadable white-outer + dark-inner + burgundy-text Komen cards
          var inboxBox = deck.querySelector('.psd-inbox-list, .psd-slide-inbox-inner');
          if (inboxBox) {
            inboxBox.querySelectorAll('div, article, li').forEach(function (el) {
              if (el.closest('button')) return;
              var txt = (el.textContent || '').trim();
              if (!txt || txt.length < 4) return;
              var cs = window.getComputedStyle(el);
              var bg = cs.backgroundColor || '';
              var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
              var hasAlpha = m && (m[4] === undefined || parseFloat(m[4]) > 0.25);
              var lum = m ? (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) : -1;
              if (el.querySelector('button') && /Rincian/i.test(txt) && txt.length < 220) {
                el.style.setProperty('background', '#252528', 'important');
                el.style.setProperty('background-color', '#252528', 'important');
                el.style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
                el.style.setProperty('border-radius', '12px', 'important');
                el.style.setProperty('box-shadow', 'none', 'important');
              } else if (hasAlpha && lum > 150 && txt.length < 180 && el.offsetHeight >= 28 && el.offsetHeight <= 130) {
                el.style.setProperty('background', '#252528', 'important');
                el.style.setProperty('background-color', '#252528', 'important');
                el.style.setProperty('border', '1px solid rgba(255,255,255,0.08)', 'important');
                el.style.setProperty('border-radius', '12px', 'important');
                el.style.setProperty('box-shadow', 'none', 'important');
              } else if (hasAlpha && lum < 75 && txt.length < 160 && el.parentElement && el.parentElement.querySelector && el.parentElement.querySelector('button') && !/^(RESPON|SIMULASI)$/i.test(txt)) {
                el.style.setProperty('background', 'transparent', 'important');
                el.style.setProperty('background-color', 'transparent', 'important');
                el.style.setProperty('border', '0', 'important');
              }
              if (el.children.length === 0) {
                if (/^(RESPON|SIMULASI)$/i.test(txt)) {
                  el.style.setProperty('background', 'rgba(34,197,94,0.18)', 'important');
                  el.style.setProperty('color', '#4ADE80', 'important');
                  el.style.setProperty('border', '0', 'important');
                  el.style.setProperty('border-radius', '999px', 'important');
                } else {
                  var fc = cs.color || '';
                  var fm = fc.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
                  if (fm && +fm[1] > +fm[2] + 25 && +fm[1] > +fm[3] + 25 && +fm[1] < 190) {
                    el.style.setProperty('color', '#F5F5F7', 'important');
                  } else if (fm && ((0.299 * +fm[1] + 0.587 * +fm[2] + 0.114 * +fm[3]) < 125)) {
                    el.style.setProperty('color', '#E5E5EA', 'important');
                  }
                }
              }
            });
            inboxBox.querySelectorAll('button').forEach(function (b) {
              if (/Rincian/i.test((b.textContent || '').trim())) {
                b.style.setProperty('background', '#3A3A3C', 'important');
                b.style.setProperty('color', '#F5F5F7', 'important');
                b.style.setProperty('border', '1px solid rgba(255,255,255,0.10)', 'important');
                b.style.setProperty('border-radius', '10px', 'important');
              }
            });
          }
        } catch (e) {}
      }

      // v534: Prevent duplicate info cards behind #hmlInfoCard
      try {
        var hic = document.getElementById('hmlInfoCard');
        var hicOpen = hic && hic.classList.contains('is-open');
        if (hicOpen) {
          document.querySelectorAll('div, section, article').forEach(function (el) {
            if (el === hic || hic.contains(el) || el.contains(hic)) return;
            if (el.id === 'honda-qa-strip' || (el.closest && el.closest('#honda-qa-strip, #honda-ps-deck, #psSettingsSheet, #sheet, #honda-debug-modal'))) return;
            var txt = (el.textContent || '').trim();
            if (/^(SYARAT\s*&\s*PROSES KREDIT|PERSYARATAN KREDIT|LOKASI DEALER|ALAMAT DEALER|LEASING)/i.test(txt) && txt.length < 320 && el.offsetHeight > 40 && el.offsetHeight < 300) {
              el.style.setProperty('display', 'none', 'important');
              el.style.setProperty('opacity', '0', 'important');
            }
          });
        }
      } catch (e) {}

      // v534: Locate Pengaturan Fitur sheet by ID OR heading text fallback
      var pss = document.getElementById('psSettingsSheet');
      if (!pss) {
        var hs = document.querySelectorAll('div, section, aside');
        for (var hi = 0; hi < hs.length; hi++) {
          var hel = hs[hi];
          if (hel.offsetHeight > 220 && hel.offsetWidth > 260 && /Pengaturan Fitur/i.test((hel.textContent || '').slice(0, 60)) && /Selesai/i.test((hel.textContent || '').slice(0, 120))) {
            pss = hel;
            break;
          }
        }
      }
      if (pss && (pss.classList.contains('is-open') || window.getComputedStyle(pss).display !== 'none')) {
        try {
          pss.style.setProperty('background', '#1C1C1E', 'important');
          pss.style.setProperty('background-color', '#1C1C1E', 'important');
          pss.style.setProperty('background-image', 'none', 'important');
          pss.querySelectorAll('*').forEach(function (el) {
            var tag = el.tagName;
            if (tag === 'INPUT' || tag === 'SVG' || tag === 'PATH' || tag === 'CIRCLE') return;
            var cls = (el.className || '').toString();
            var isSwitch = tag === 'LABEL' || /toggle|switch/i.test(cls) || el.getAttribute('role') === 'switch';
            if (isSwitch) return;
            var cs = window.getComputedStyle(el);
            var bg = cs.backgroundColor || '';
            var bgi = cs.backgroundImage || '';
            var hasGrad = bgi && bgi !== 'none' && /gradient/i.test(bgi);
            var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
            var isLightBg = m && (m[4] === undefined || parseFloat(m[4]) > 0.15) && ((0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) > 125);
            if (isLightBg || hasGrad) {
              var isBtn = tag === 'BUTTON';
              var isRow = /row|card|stat|box|item|sec|group/i.test(cls);
              var target = isBtn ? '#2C2C2E' : (isRow ? '#252528' : '#1C1C1E');
              el.style.setProperty('background', target, 'important');
              el.style.setProperty('background-color', target, 'important');
              el.style.setProperty('background-image', 'none', 'important');
              el.style.setProperty('box-shadow', 'none', 'important');
              if (isBtn || isRow) {
                el.style.setProperty('border', '1px solid rgba(255,255,255,0.08)', 'important');
              }
            }
            var fg = cs.color || '';
            var fm = fg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
            if (fm && ((0.299 * +fm[1] + 0.587 * +fm[2] + 0.114 * +fm[3]) < 120)) {
              el.style.setProperty('color', /desc|sub|meta|hint|small/i.test(cls) ? '#8E8E93' : '#F5F5F7', 'important');
            }
          });
        } catch (e) {}
        pss.style.setProperty('background', '#1C1C1E', 'important');
        pss.style.setProperty('background-color', '#1C1C1E', 'important');
        pss.style.setProperty('color', '#F5F5F7', 'important');
        pss.style.setProperty('border-top', '1px solid rgba(255,255,255,0.10)', 'important');
        pss.querySelectorAll('.pss-head, .pss-header, .pss-list, .pss-scroll, .pss-body').forEach(function (el) {
          el.style.setProperty('background', '#1C1C1E', 'important');
          el.style.setProperty('background-color', '#1C1C1E', 'important');
          el.style.setProperty('color', '#F5F5F7', 'important');
          el.style.setProperty('box-shadow', 'none', 'important');
        });
        pss.querySelectorAll('.pss-row, .pss-stats, .pss-stat, .pss-card').forEach(function (el) {
          el.style.setProperty('background', '#252528', 'important');
          el.style.setProperty('background-color', '#252528', 'important');
          el.style.setProperty('border', '1px solid rgba(255,255,255,0.08)', 'important');
          el.style.setProperty('box-shadow', 'none', 'important');
        });
        pss.querySelectorAll('.pss-title, .pss-name, .pss-row strong, .pss-stats *, .pss-stat *').forEach(function (el) {
          el.style.setProperty('color', '#F5F5F7', 'important');
        });
        pss.querySelectorAll('.pss-desc, .pss-sub, .pss-meta, .pss-hint, .pss-row small').forEach(function (el) {
          el.style.setProperty('color', '#8E8E93', 'important');
        });
        pss.querySelectorAll('button:not(.pss-toggle):not(.pss-switch):not(.is-on)').forEach(function (b) {
          b.style.setProperty('background', '#2C2C2E', 'important');
          b.style.setProperty('background-color', '#2C2C2E', 'important');
          b.style.setProperty('color', '#F5F5F7', 'important');
          b.style.setProperty('border', '1px solid rgba(255,255,255,0.10)', 'important');
          b.style.setProperty('box-shadow', 'none', 'important');
        });
      }

      // v526: Force inline matte on #sheet (Pilih Motor)
      var sh = document.getElementById('sheet');
      if (sh) {
        sh.style.setProperty('background', '#1C1C1E', 'important');
        sh.style.setProperty('background-color', '#1C1C1E', 'important');
        sh.querySelectorAll('.sheet-head, .motor-list, .sheet-list, #motorList').forEach(function (el) {
          el.style.setProperty('background', '#1C1C1E', 'important');
          el.style.setProperty('background-color', '#1C1C1E', 'important');
          el.style.setProperty('box-shadow', 'none', 'important');
        });
        sh.querySelectorAll('.sheet-search, input[type="search"], input[type="text"]').forEach(function (el) {
          el.style.setProperty('background', '#2C2C2E', 'important');
          el.style.setProperty('background-color', '#2C2C2E', 'important');
          el.style.setProperty('color', '#F5F5F7', 'important');
          el.style.setProperty('border', '1px solid rgba(255,255,255,0.10)', 'important');
          el.style.setProperty('box-shadow', 'none', 'important');
        });
        sh.querySelectorAll('.motor-item').forEach(function (el) {
          var sel = el.classList.contains('is-selected');
          el.style.setProperty('background', '#252528', 'important');
          el.style.setProperty('background-color', '#252528', 'important');
          el.style.setProperty('border', sel ? '1.5px solid #F5F5F7' : '1px solid rgba(255,255,255,0.08)', 'important');
          el.style.setProperty('box-shadow', 'none', 'important');
        });
        sh.querySelectorAll('.motor-item-name, .motor-item-price, .motor-item-check, .sheet-title').forEach(function (el) {
          el.style.setProperty('color', '#F5F5F7', 'important');
        });
        sh.querySelectorAll('.motor-item-emoji').forEach(function (el) {
          el.style.setProperty('background', '#F5F5F7', 'important');
          el.style.setProperty('border-radius', '12px', 'important');
        });
      }

      // v526: Force inline matte on #hmlInfoCard (Persyaratan, Lokasi, Leasing)
      var ic = document.getElementById('hmlInfoCard');
      if (ic) {
        ic.style.setProperty('background', '#1C1C1E', 'important');
        ic.style.setProperty('background-color', '#1C1C1E', 'important');
        ic.style.setProperty('border', '1px solid rgba(255,255,255,0.12)', 'important');
        ic.style.setProperty('box-shadow', '0 12px 32px rgba(0,0,0,0.48)', 'important');
        ic.style.setProperty('color', '#F5F5F7', 'important');
        ic.querySelectorAll('.hic-title, .hic-main, h3, h4, strong').forEach(function (el) {
          el.style.setProperty('color', '#F5F5F7', 'important');
        });
        ic.querySelectorAll('.hic-kicker, .hic-body, .hic-note, p, small').forEach(function (el) {
          el.style.setProperty('color', '#AEAEB2', 'important');
        });
        ic.querySelectorAll('.hic-chip, .hic-chips span').forEach(function (el) {
          el.style.setProperty('background', '#2C2C2E', 'important');
          el.style.setProperty('color', '#F5F5F7', 'important');
          el.style.setProperty('border', '1px solid rgba(255,255,255,0.09)', 'important');
        });
        ic.querySelectorAll('.hic-close, button.hic-x').forEach(function (el) {
          el.style.setProperty('background', '#2C2C2E', 'important');
          el.style.setProperty('color', '#F5F5F7', 'important');
          el.style.setProperty('border', '0', 'important');
        });
        ic.querySelectorAll('.hic-cta').forEach(function (el) {
          el.style.setProperty('background', '#F5F5F7', 'important');
          el.style.setProperty('color', '#121214', 'important');
          el.style.setProperty('border', '0', 'important');
        });
        var icFoot = ic.querySelector('.hic-foot');
        if (icFoot) icFoot.style.setProperty('border-top', '1px solid rgba(255,255,255,0.09)', 'important');
      }

      // v529: Anchor LIVE · ZEP pill STRICTLY to #psdFlamePromoBtn (header row — NEVER jumps to slide track!)
      var _fb = document.getElementById('psdFlamePromoBtn');
      if (badge && _fb && _fb.getBoundingClientRect) {
        var _fr = _fb.getBoundingClientRect();
        if (_fr.height > 0 && _fr.top > 0 && _fr.width > 0) {
          var _bh = Math.min(30, Math.round(_fr.height));
          var _top = Math.round(_fr.top + (_fr.height - _bh) / 2);
          badge.style.setProperty('height', _bh + 'px', 'important');
          badge.style.setProperty('top', _top + 'px', 'important');
          badge.style.setProperty('right', Math.round(window.innerWidth - _fr.left + 8) + 'px', 'important');
          badge.style.setProperty('left', 'auto', 'important');
          badge.style.setProperty('bottom', 'auto', 'important');
          badge.style.setProperty('transform', 'none', 'important');
          badge.style.setProperty('z-index', '999', 'important');
        }
      }
      // v529: Strip ANY leftover navy/blue wrapper background inside #honda-ps-deck
      if (deck) {
        deck.querySelectorAll('div, section, ul').forEach(function (el) {
          if (el.closest('button') || el.classList.contains('psd-qitem') || el.classList.contains('psd-inbox-item')) return;
          try {
            var bg = (window.getComputedStyle(el).backgroundColor || '').toLowerCase();
            if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
              var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
              if (m) {
                var r = +m[1], g = +m[2], b = +m[3];
                // If dark blue/navy tint (b significantly > r), neutralize to pure matte charcoal #1C1C1E
                if (b > r + 8 && b < 110) {
                  el.style.setProperty('background', '#1C1C1E', 'important');
                  el.style.setProperty('background-color', '#1C1C1E', 'important');
                  el.style.setProperty('background-image', 'none', 'important');
                }
              }
            }
          } catch (e) {}
        });
      }

      // Remove any leftover duplicate floating nav
      var oldNav = document.getElementById('hmlBottomNav');
      if (oldNav && oldNav.parentNode) oldNav.parentNode.removeChild(oldNav);
    }

    function ensureV525Style() {
      ['hmlDarkLiveV522', 'hmlDarkLiveV523', 'hmlDarkLiveV524', 'hmlAppleMatteV525', 'hmlAppleMatteV526', 'hmlAppleMatteV527', 'hmlAppleMatteV528', 'hmlAppleMatteV529'].forEach(function (oid) {
        var o = document.getElementById(oid);
        if (o && o.parentNode) o.parentNode.removeChild(o);
      });
      var st = document.getElementById(V525_STYLE_ID);
      if (!st) {
        st = document.createElement('style');
        st.id = V525_STYLE_ID;
        st.textContent = [
          '/* === v525 APPLE MATTE CHARCOAL (#121214 / #1C1C1E) === */',
          'html[data-ui-style] body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode), html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) {',
          '  background: #121214 !important; background-color: #121214 !important; background-image: none !important;',
          '  color: #F5F5F7 !important;',
          '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, "Segoe UI", sans-serif !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header .brand-logo img { filter: brightness(0) invert(1) opacity(0.92) !important; }',
          '/* Studio hero card — calm off-white, zero neon glow */',
          'html[data-ui-style] body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker {',
          '  width: calc(100% - 32px) !important; margin: 8px 16px 4px !important; border-radius: 18px !important;',
          '  background: #F5F5F7 !important; border: 0 !important; box-shadow: 0 6px 22px rgba(0,0,0,0.32) !important; overflow: hidden !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark { color: rgba(0,0,0,0.055) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill {',
          '  background: rgba(255,255,255,0.92) !important; color: #1D1D1F !important; border: 0.5px solid rgba(0,0,0,0.08) !important; box-shadow: none !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill::before { background: #30D158 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill.is-inden { color: #92400E !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageStatusPill.is-inden::before { background: #FF9F0A !important; }',
          '/* Borderless hairline pricing: Cash OTR TOP-RIGHT; DP & Cicilan SIDE-BY-SIDE separated by 1 quiet hairline */',
          'html[data-ui-style] body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary {',
          '  background: transparent !important; border: 0 !important; padding: 14px 16px 10px !important; color: #F5F5F7 !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-main-view {',
          '  display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; column-gap: 16px !important; row-gap: 0 !important; align-items: start !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsMotor {',
          '  grid-column: 1 !important; grid-row: 1 !important; font-size: 17px !important; font-weight: 600 !important; letter-spacing: -0.024em !important; color: #FFFFFF !important; line-height: 1.24 !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs {',
          '  grid-column: 1 !important; grid-row: 2 !important; padding: 2px 0 12px !important; color: #8E8E93 !important; font-size: 12px !important; font-weight: 400 !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs .hcs-spec-pill { color: #8E8E93 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid { display: contents !important; border: 0 !important; padding: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(2) {',
          '  grid-column: 2 !important; grid-row: 1 / 3 !important; justify-self: end !important; align-items: flex-end !important; text-align: right !important; background: transparent !important; border: 0 !important; padding: 0 0 12px !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsOtrLbl { color: #8E8E93 !important; font-size: 11px !important; font-weight: 500 !important; letter-spacing: 0.04em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsOtr { color: #E5E5EA !important; font-size: 15px !important; font-weight: 600 !important; font-variant-numeric: tabular-nums !important; justify-content: flex-end !important; flex-wrap: wrap !important; gap: 4px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-otr-strike { color: #636366 !important; font-size: 11px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-otr-save { color: #30D158 !important; background: rgba(48,209,88,0.14) !important; border: 0 !important; }',
          '/* Left: DP Bayar (borderless, hairline top) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(1) {',
          '  grid-column: 1 !important; grid-row: 3 / 6 !important; display: flex !important; flex-direction: column !important; background: transparent !important; border: 0 !important; border-top: 1px solid rgba(255,255,255,0.09) !important; border-right: 1px solid rgba(255,255,255,0.09) !important; border-radius: 0 !important; padding: 12px 14px 6px 0 !important; justify-content: flex-start !important; gap: 0 !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpLbl { color: #8E8E93 !important; font-size: 11px !important; font-weight: 500 !important; letter-spacing: 0.04em !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDp { color: #FFFFFF !important; font-size: 21px !important; font-weight: 700 !important; letter-spacing: -0.024em !important; font-variant-numeric: tabular-nums !important; line-height: 1.2 !important; margin: 0 !important; padding: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(3) { display: none !important; }',
          '/* Right: Cicilan (borderless, hairline top, seamless with tenor) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil {',
          '  grid-column: 2 !important; grid-row: 3 !important; justify-self: stretch !important; text-align: left !important; background: transparent !important; border: 0 !important; border-top: 1px solid rgba(255,255,255,0.10) !important; border-radius: 0 !important; padding: 12px 0 0 0 !important; margin: 0 !important; font-size: 21px !important; font-weight: 700 !important; color: #FFFFFF !important; letter-spacing: -0.024em !important; font-variant-numeric: tabular-nums !important; line-height: 1.2 !important; display: flex !important; flex-direction: column !important; gap: 0 !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsTenor {',
          '  grid-column: 2 !important; grid-row: 4 !important; justify-self: stretch !important; text-align: left !important; background: transparent !important; border: 0 !important; padding: 2px 0 1px 0 !important; margin: 0 !important; font-size: 12px !important; font-weight: 400 !important; color: #8E8E93 !important; line-height: 1.3 !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsTenor::before { content: "Cicilan / bln · " !important; color: #8E8E93 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDaily { grid-column: 2 !important; grid-row: 5 !important; justify-self: start !important; text-align: left !important; font-size: 11.5px !important; font-weight: 400 !important; color: #8E8E93 !important; padding: 0 0 6px 0 !important; margin: 0 !important; line-height: 1.3 !important; }',
          '/* Dion bar — quiet humanist, muted green WhatsApp button */',
          'html[data-ui-style] body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard {',
          '  background: transparent !important; border-top: 1px solid rgba(255,255,255,0.08) !important; padding: 10px 16px 8px !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard .dsc-wa, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionWaBtn {',
          '  background: #16A34A !important; color: #FFFFFF !important; border: 0 !important; font-weight: 700 !important; border-radius: 999px !important; box-shadow: none !important;',
          '}',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard .dsc-wa *, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionWaBtn * { color: #FFFFFF !important; }',
          'html[data-ui-style] body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { background: transparent !important; padding: 4px 16px 18px !important; min-height: 76px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-top, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-q { color: #D1D1D6 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-badge { background: #2C2C2E !important; color: #F5F5F7 !important; border: 0 !important; font-weight: 600 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a { background: #1C1C1E !important; color: #F5F5F7 !important; border: 1px solid rgba(255,255,255,0.08) !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a * { color: #F5F5F7 !important; }',
          '/* Control Deck (#honda-ps-deck) — calm matte graphite #1C1C1E, zero duplicate nav */',
          'html[data-ui-style] body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck {',
          '  background: #1C1C1E !important; border-top: 1px solid rgba(255,255,255,0.09) !important; border-radius: 22px 22px 0 0 !important; box-shadow: none !important; padding-bottom: max(14px, env(safe-area-inset-bottom, 12px)) !important; color: #F5F5F7 !important;',
          '}',
          'html body.has-ps-deck #honda-ps-deck .psd-handle { background: rgba(255,255,255,0.22) !important; }',
          'html body.has-ps-deck #honda-ps-deck input[type="range"] { accent-color: #F5F5F7 !important; }',
          '/* Modern calm Komen tab & Rincian cards */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox-inner, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-list { background: transparent !important; border: 1px solid rgba(255,255,255,0.08) !important; border-radius: 14px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-item, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qitem { background: #252528 !important; border: 1px solid rgba(255,255,255,0.07) !important; border-radius: 12px !important; margin: 6px !important; padding: 9px 11px !important; color: #F5F5F7 !important; transition: transform 0.2s ease, opacity 0.2s ease !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-user, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-quser { color: #FFFFFF !important; font-weight: 600 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-text, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qtext { color: #D1D1D6 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-inbox-item button, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qitem button { background: #3A3A3C !important; color: #F5F5F7 !important; border: 0 !important; border-radius: 999px !important; font-weight: 600 !important; font-size: 10.5px !important; padding: 5px 12px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-qtag, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-badge { background: rgba(48,209,88,0.16) !important; color: #30D158 !important; border: 0 !important; border-radius: 999px !important; font-weight: 600 !important; }',
          '/* Bottom Sheets (#sheet & #psSettingsSheet) — Apple Matte Charcoal */',
          'html[data-ui-style="emboss"] body #sheet, html body #sheet, html[data-ui-style="emboss"] body #psSettingsSheet, html body #psSettingsSheet, html body #psSettingsSheet.is-open { background: #1C1C1E !important; color: #F5F5F7 !important; border-top: 1px solid rgba(255,255,255,0.10) !important; box-shadow: 0 -10px 30px rgba(0,0,0,0.46) !important; }',
          'html body #sheet::before, html body #psSettingsSheet::before { content: ""; display: block; width: 36px; height: 4px; border-radius: 999px; background: rgba(255,255,255,0.24); margin: 0 auto 6px; flex: 0 0 auto; }',
          'html[data-ui-style="emboss"] body #sheet .sheet-head, html body #sheet .sheet-head, html[data-ui-style="emboss"] body #sheet .motor-list, html body #sheet .motor-list, html[data-ui-style="emboss"] body #psSettingsSheet .pss-head, html body #psSettingsSheet .pss-head, html[data-ui-style="emboss"] body #psSettingsSheet .pss-list, html body #psSettingsSheet .pss-list { background: #1C1C1E !important; color: #F5F5F7 !important; }',
          'html body #sheet .sheet-title, html body #psSettingsSheet .pss-title, html body #psSettingsSheet .pss-name, html body #psSettingsSheet .pss-row strong { color: #F5F5F7 !important; }',
          'html body #sheet .sheet-search { background: #2C2C2E !important; color: #F5F5F7 !important; border: 0 !important; }',
          'html[data-ui-style="emboss"] body #sheet .sheet-close, html body #sheet .sheet-close, html body #psSettingsSheet .pss-close { background: #2C2C2E !important; color: #F5F5F7 !important; border: 0 !important; }',
          'html[data-ui-style="emboss"] body #sheet .motor-item, html body #sheet .motor-item, html[data-ui-style="emboss"] body #psSettingsSheet .pss-row, html body #psSettingsSheet .pss-row, html body #psSettingsSheet .pss-stats, html body #psSettingsSheet .pss-card { background: #252528 !important; border: 1px solid rgba(255,255,255,0.07) !important; color: #F5F5F7 !important; }',
          'html body #sheet .motor-item.is-selected { border: 1.5px solid #F5F5F7 !important; }',
          'html body #sheet .motor-item-emoji { background: #F5F5F7 !important; border-radius: 12px !important; }',
          'html body #sheet .motor-item-name, html body #sheet .motor-item-price, html body #sheet .motor-item-check, html body #psSettingsSheet .pss-stats * { color: #F5F5F7 !important; }',
          'html body #sheet .series-header, html body #sheet .series-title, html body #psSettingsSheet .pss-desc, html body #psSettingsSheet .pss-sub { color: #8E8E93 !important; }',
          'html[data-ui-style="emboss"] body #sheet [class*="cat"], html[data-ui-style="emboss"] body #sheet [class*="chip"], html body #sheet [class*="cat"], html body #sheet [class*="chip"] { background: #2C2C2E !important; color: #D1D1D6 !important; border: 0 !important; }',
          'html[data-ui-style="emboss"] body #sheet [class*="cat"].is-active, html[data-ui-style="emboss"] body #sheet [class*="chip"].is-active, html body #sheet [class*="cat"].active, html body #sheet [class*="chip"].active { background: #F5F5F7 !important; color: #121214 !important; }',
          '/* Pull-to-refresh pill & subtle shimmer */',
          '#hmlPullPill { position: fixed !important; top: max(12px, env(safe-area-inset-top, 12px)) !important; left: 50% !important; transform: translate(-50%, -80px) !important; z-index: 2147483645 !important; padding: 7px 14px !important; border-radius: 999px !important; background: #2C2C2E !important; color: #F5F5F7 !important; border: 1px solid rgba(255,255,255,0.12) !important; font-size: 11.5px !important; font-weight: 600 !important; transition: transform 0.2s ease, opacity 0.2s ease !important; pointer-events: none !important; opacity: 0 !important; }',
          '#hmlPullPill.is-show { opacity: 1 !important; }',
          '/* v534: TikTok Live Safe Zone (top bar clearance + compact balanced hero stage) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { padding-top: max(122px, calc(env(safe-area-inset-top, 42px) + 82px)) !important; padding-bottom: 4px !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { padding-top: max(128px, calc(env(safe-area-inset-top, 48px) + 86px)) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker { height: clamp(162px, 21dvh, 198px) !important; min-height: 158px !important; max-height: 202px !important; margin-top: 2px !important; }',
          '/* v534: Prominent Live WA Response Card so viewers immediately know their comment is answered */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-badge { background: rgba(34,197,94,0.18) !important; color: #4ADE80 !important; border: 1px solid rgba(34,197,94,0.32) !important; font-weight: 700 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a { background: #212623 !important; border: 1px solid rgba(34,197,94,0.30) !important; border-left: 3.5px solid #22C55E !important; box-shadow: 0 4px 14px rgba(0,0,0,0.28) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-ticks { color: #4ADE80 !important; }',
          '@keyframes hmlWaPulse { 0% { transform: scale3d(0.985,0.985,1); opacity: 0.72; } 55% { transform: scale3d(1.01,1.01,1); opacity: 1; } 100% { transform: scale3d(1,1,1); opacity: 1; } }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip.is-flash .hqa-a { animation: hmlWaPulse 0.75s ease !important; }',
          '/* v534: Staggered Attention Sequence — 1. Motor -> 2. DP -> 3. Cicilan */',
          '@keyframes hmlBikeCue { 0% { transform: translate3d(0,8px,0) scale3d(1.045,1.045,1); opacity: 0.78; } 100% { transform: translate3d(0,0,0) scale3d(1,1,1); opacity: 1; } }',
          '@keyframes hmlDpCue { 0% { transform: translate3d(0,6px,0); opacity: 0.55; color: #FFFFFF; } 60% { transform: translate3d(0,0,0); opacity: 1; color: #FFFFFF; } 100% { transform: translate3d(0,0,0); opacity: 1; color: #F5F5F7; } }',
          '@keyframes hmlCicilCue { 0% { transform: translate3d(0,7px,0); opacity: 0.50; color: #4ADE80; } 60% { transform: translate3d(0,0,0); opacity: 1; color: #4ADE80; } 100% { transform: translate3d(0,0,0); opacity: 1; color: #F5F5F7; } }',
          '/* v536: 120fps GPU Compositor + Layout Containment (zero reflow across sections) */',
          '#openPicker, #hmlCalcSummary, #dionSalesCard, #honda-qa-strip, #honda-ps-deck { contain: layout style !important; }',
          '#openPicker .hs-bike-img, #hcsDp, #hcsCicil, #honda-qa-strip .hqa-a, #honda-ps-deck .psd-slides-track, #hmlInfoCard, #sheet, #psSettingsSheet { will-change: transform, opacity; backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: translateZ(0); }',
          'html body.has-ps-deck #honda-ps-deck .psd-slides-track { transition: transform 0.24s cubic-bezier(0.22,1,0.36,1) !important; }',
          'html body.has-ps-deck #hmlInfoCard { transition: transform 0.24s cubic-bezier(0.22,1,0.36,1), opacity 0.20s ease !important; }',
          'html body.has-ps-deck button:active { transform: scale3d(0.97,0.97,1) !important; transition: transform 0.08s ease-out !important; }',
          '#openPicker.is-hml-skel .hs-bike-img { animation: hmlBikeCue 0.30s cubic-bezier(0.22,1,0.36,1) both !important; }',
          '#hmlCalcSummary.is-hml-skel #hcsDp { animation: hmlDpCue 0.44s 0.09s cubic-bezier(0.22,1,0.36,1) both !important; }',
          '#hmlCalcSummary.is-hml-skel #hcsCicil { animation: hmlCicilCue 0.56s 0.18s cubic-bezier(0.22,1,0.36,1) both !important; }',
          '@media (prefers-reduced-motion: reduce) { #openPicker .hs-bike-img, #hcsDp, #hcsCicil, #honda-qa-strip .hqa-a, #honda-ps-deck .psd-slides-track { animation: none !important; transition: none !important; } }',
          '/* v530: 0px DP/Cicilan baseline lock + ZERO blue flash on tab switch + clearer WA preview */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-lbl-row { height: 15px !important; min-height: 15px !important; max-height: 15px !important; margin: 0 0 4px 0 !important; padding: 0 !important; display: flex !important; align-items: center !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpLbl { height: 15px !important; line-height: 15px !important; margin: 0 !important; padding: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slides-vp, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slides-track, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-ctrl, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox-inner, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-sbox { background: #1C1C1E !important; background-color: #1C1C1E !important; background-image: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { margin-top: 2px !important; padding: 6px 16px 12px !important; gap: 6px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a { align-self: stretch !important; display: flex !important; align-items: flex-end !important; justify-content: space-between !important; gap: 10px !important; min-height: 0 !important; border-radius: 12px !important; background: #1C1C1E !important; border: 1px solid rgba(255,255,255,0.09) !important; padding: 9px 12px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a-txt { flex: 1 1 auto !important; min-height: 0 !important; font-size: 12px !important; font-weight: 500 !important; line-height: 1.38 !important; color: #F5F5F7 !important; display: -webkit-box !important; -webkit-line-clamp: 2 !important; -webkit-box-orient: vertical !important; overflow: hidden !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-ticks { flex: 0 0 auto !important; align-self: flex-end !important; font-size: 10px !important; line-height: 1 !important; margin: 0 0 1px 0 !important; color: #8E8E93 !important; letter-spacing: -1.5px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { min-height: 0 !important; padding: 4px 16px 10px !important; }',
          'html body #psSettingsSheet, html body #psSettingsSheet > *, html body #psSettingsSheet .pss-head, html body #psSettingsSheet .pss-list, html body #psSettingsSheet .pss-scroll, html body #psSettingsSheet .pss-body { background-image: none !important; }',
          '/* v528: Exact DP & Cicilan baseline alignment + CICILAN label + clean Komen border */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil::before { content: "CICILAN"; display: block; font-size: 11px; font-weight: 500; letter-spacing: 0.04em; color: #8E8E93; height: 15px; line-height: 15px; margin: 0 0 4px 0; padding: 0; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpLbl { margin-bottom: 0 !important; line-height: 1 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slides-vp, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-slide-inbox { border: 0 !important; border-color: transparent !important; background: transparent !important; box-shadow: none !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlLiveMiniBadge { display: inline-flex !important; align-items: center !important; justify-content: center !important; flex-wrap: nowrap !important; white-space: nowrap !important; }',
          '/* v526: Complete Matte Charcoal overrides for Info Card, Pengaturan, Pilih Motor, Deck Controls */',
          'html body.has-ps-deck #honda-ps-deck #psdFlamePromoBtn, html body.has-ps-deck #honda-ps-deck .psd-step, html body.has-ps-deck #honda-ps-deck .psd-sbox button { background: #2C2C2E !important; color: #F5F5F7 !important; border: 1px solid rgba(255,255,255,0.09) !important; box-shadow: none !important; }',
          'html body.has-ps-deck #honda-ps-deck #psdFlamePromoBtn svg, html body.has-ps-deck #honda-ps-deck .psd-step svg { color: #F5F5F7 !important; fill: #F5F5F7 !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-tenors, html body.has-ps-deck #honda-ps-deck .psd-tenor-row, html body.has-ps-deck #honda-ps-deck .psd-tenor-bar, html body.has-ps-deck #honda-ps-deck .psd-tenor-wrap { background: #252528 !important; border-color: rgba(255,255,255,0.08) !important; box-shadow: none !important; }',
          'html body #sheet .sheet-search::placeholder { color: #8E8E93 !important; }',
          'html body #hmlInfoCard { top: 126px !important; background: #1C1C1E !important; border: 1px solid rgba(255,255,255,0.12) !important; color: #F5F5F7 !important; }',
          'html body #hmlInfoCard .hic-desc { color: #D1D1D6 !important; }',
          'html body #hmlInfoCard .hic-note { color: #AEAEB2 !important; }',
          'html body #hmlInfoCard .hic-title { color: #F5F5F7 !important; }',
          'html body #hmlInfoCard .hic-kicker { color: #AEAEB2 !important; }',
          'html body #hmlInfoCard .hic-chip, html body #hmlInfoCard .hic-close { background: #2C2C2E !important; color: #F5F5F7 !important; border-color: rgba(255,255,255,0.09) !important; }',
          'html body #hmlInfoCard .hic-cta { background: #F5F5F7 !important; color: #121214 !important; }',
          'html body #hmlInfoCard .hic-foot { border-top-color: rgba(255,255,255,0.09) !important; }',
          'html body #dionSalesCard .dsc-wa svg, html body #dionWaBtn svg, html body #dionSalesCard .dsc-wa path, html body #dionWaBtn path { fill: #FFFFFF !important; stroke: #FFFFFF !important; color: #FFFFFF !important; }',
          '/* v532: Symmetric #honda-ps-deck top header + matte #psSettingsSheet scrubber backup */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-head, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-top, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tabs-row { padding-left: 12px !important; padding-right: 12px !important; margin-left: 0 !important; margin-right: 0 !important; width: 100% !important; box-sizing: border-box !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck .psd-tabs { margin-left: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-ps-deck #psdFlamePromoBtn { margin-right: 0 !important; }',
          '/* v539: TRUE TikTok 2-row Safe Zone on .main (NOT hidden .header) + TOP-LOCKED Layout (zero pull when panel collapses) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { display: flex !important; flex-direction: column !important; justify-content: flex-start !important; align-items: stretch !important; padding-top: max(130px, calc(env(safe-area-inset-top, 42px) + 88px)) !important; padding-bottom: 76px !important; min-height: 100dvh !important; height: 100dvh !important; box-sizing: border-box !important; overflow: hidden !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-top: max(136px, calc(env(safe-area-inset-top, 48px) + 92px)) !important; padding-bottom: 76px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main .stack { flex: 0 0 auto !important; display: flex !important; flex-direction: column !important; justify-content: flex-start !important; align-items: stretch !important; margin-top: 0 !important; margin-bottom: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; gap: 4px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #openPicker { flex: 0 0 auto !important; height: clamp(180px, 22.5dvh, 212px) !important; min-height: 176px !important; max-height: 214px !important; margin-top: 0 !important; margin-bottom: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #honda-qa-strip { flex: 0 0 auto !important; margin-top: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-lbl-row { display: flex !important; align-items: center !important; gap: 6px !important; height: 18px !important; min-height: 18px !important; max-height: 18px !important; margin: 0 0 6px 0 !important; padding: 0 !important; overflow: visible !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpLbl { display: inline-flex !important; align-items: center !important; height: 18px !important; line-height: 18px !important; margin: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil::before { height: 18px !important; line-height: 18px !important; margin: 0 0 6px 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-promo, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpBadge { position: static !important; display: inline-flex !important; align-items: center !important; height: 16px !important; line-height: 16px !important; padding: 0 6px !important; margin: 0 !important; vertical-align: middle !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlInfoCard { top: 132px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #honda-ps-deck { background: transparent !important; border-top: 0 !important; box-shadow: none !important; pointer-events: auto !important; }',
          '/* v540: DP Promo strikethrough (original system DP crossed out below promo DP, preserving 0px DP/Cicilan baseline) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-strike-row { display: flex !important; align-items: center !important; gap: 6px !important; margin-top: 3px !important; font-size: 11px !important; font-weight: 500 !important; line-height: 1.2 !important; letter-spacing: 0 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-strike { color: #8E8E93 !important; text-decoration: line-through !important; text-decoration-color: rgba(255,255,255,0.45) !important; font-weight: 500 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-dp-save { color: #4ADE80 !important; font-size: 10px !important; font-weight: 700 !important; background: rgba(34,197,94,0.14) !important; padding: 1px 5px !important; border-radius: 999px !important; }',
          '/* v541: Show 100% of WA chat bubble above open panel while staying top-locked when collapsed */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-top: max(116px, calc(env(safe-area-inset-top, 42px) + 74px)) !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-top: max(122px, calc(env(safe-area-inset-top, 48px) + 78px)) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #openPicker { height: clamp(154px, 19.5dvh, 182px) !important; min-height: 150px !important; max-height: 186px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary { padding-top: 8px !important; padding-bottom: 6px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard { padding-top: 6px !important; padding-bottom: 6px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { padding-top: 2px !important; padding-bottom: 4px !important; }',
          '/* v543: Tighten vertical stack so WA chat bubble sits cleanly ABOVE TikTok bottom comment feed (1000048877.jpg) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-top: max(120px, calc(env(safe-area-inset-top, 42px) + 78px)) !important; }',
          'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { padding-top: max(126px, calc(env(safe-area-inset-top, 48px) + 82px)) !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #openPicker { height: clamp(142px, 17.5dvh, 168px) !important; min-height: 138px !important; max-height: 172px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary { padding: 6px 16px 4px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs { padding: 1px 0 8px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(2) { padding-bottom: 8px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(1), html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(3) { padding-top: 8px !important; padding-bottom: 4px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard { padding: 4px 16px 4px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip { padding: 2px 16px 2px !important; gap: 3px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hcsDpPromoRow { display: flex !important; align-items: center !important; gap: 6px !important; margin-top: 3px !important; font-size: 11px !important; line-height: 1.2 !important; }',
          '/* v544: Stack #hcsDp and #hcsDpPromoRow VERTICALLY on crisp single lines (fixes 1000048902.jpg wrap) + reveal 100% WA bubble */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(1) { display: flex !important; flex-direction: column !important; align-items: flex-start !important; justify-content: flex-start !important; flex-wrap: nowrap !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDp { display: block !important; white-space: nowrap !important; word-break: keep-all !important; flex: 0 0 auto !important; width: auto !important; font-size: 21px !important; line-height: 1.15 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpPromoRow { display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center !important; gap: 6px !important; margin-top: 4px !important; width: auto !important; white-space: nowrap !important; flex: 0 0 auto !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpPromoRow .hcs-dp-strike { white-space: nowrap !important; display: inline-block !important; font-size: 11px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDpPromoRow .hcs-dp-save { white-space: nowrap !important; display: inline-flex !important; align-items: center !important; flex-shrink: 0 !important; font-size: 10px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil { white-space: nowrap !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #openPicker { height: clamp(138px, 16.8dvh, 164px) !important; min-height: 134px !important; max-height: 168px !important; }',
          '/* v545: Trim internal padding inside open #honda-ps-deck (~38px shorter) so 100% of WA chat bubble sits cleanly above the panel */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slides-vp, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-inbox { min-height: 196px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-ctrl { gap: 3px !important; padding: 2px 10px 2px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-range { height: 15px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-act { height: 30px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-head, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-top { padding-top: 2px !important; padding-bottom: 2px !important; }',
          '/* v546: Apple HIG Hero Card Grid Alignment (16px side inset, 22px squircle, balanced internal spacing & matching bottom pills) */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main .stack > #openPicker { width: calc(100% - 32px) !important; margin: 0 16px 4px 16px !important; padding: 10px 14px 10px !important; border-radius: 22px !important; background: #F5F5F7 !important; border: 1px solid rgba(255,255,255,0.14) !important; box-shadow: none !important; box-sizing: border-box !important; overflow: hidden !important; display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-bike-stage { width: 100% !important; height: 100% !important; flex: 1 1 auto !important; display: flex !important; align-items: center !important; justify-content: center !important; padding: 4px 8px 14px !important; box-sizing: border-box !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-bike-img { max-height: 100% !important; max-width: 92% !important; width: auto !important; height: auto !important; object-fit: contain !important; object-position: center center !important; margin: 0 auto !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark { letter-spacing: 0.10em !important; opacity: 0.14 !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-kicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hml-kicker { font-size: 9.5px !important; font-weight: 600 !important; letter-spacing: 0.12em !important; color: #8E8E93 !important; top: 10px !important; }',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-stock-pill, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-year-pill, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hml-stock-pill, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hml-year-pill { height: 22px !important; line-height: 22px !important; padding: 0 9px !important; border-radius: 999px !important; font-size: 10px !important; font-weight: 600 !important; bottom: 10px !important; }',
          'html body.has-ps-deck #psSettingsSheet .pss-panel, html body.has-ps-deck #psSettingsSheet .pss-sheet, html body.has-ps-deck #psSettingsSheet .pss-dialog, html body.has-ps-deck #psSettingsSheet .pss-box, html body.has-ps-deck #psSettingsSheet .pss-wrap, html body #psSettingsSheet .pss-panel, html body #psSettingsSheet .pss-sheet, html body #psSettingsSheet .pss-dialog, html body #psSettingsSheet .pss-box, html body #psSettingsSheet .pss-wrap { background: #1C1C1E !important; background-image: none !important; color: #F5F5F7 !important; box-shadow: none !important; }',
          'html body #psSettingsSheet .pss-action-btn, html body #psSettingsSheet .pss-head button, html body #psSettingsSheet .pss-row button:not(.pss-toggle):not(.pss-switch):not([role="switch"]) { background: #2C2C2E !important; color: #F5F5F7 !important; border: 1px solid rgba(255,255,255,0.10) !important; box-shadow: none !important; }',
          'html body #psSettingsSheet input[type="range"] { accent-color: #F5F5F7 !important; }',
          '/* Hide cartoon robot mascot for clean executive dealer look */',
          'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hsEdgePeek { opacity: 0 !important; pointer-events: none !important; }'
        ].join('\n');
        (document.body || document.documentElement).appendChild(st);
      } else if (st !== document.body.lastElementChild && document.body) {
        document.body.appendChild(st);
      }
      applyInlineMatte();
    }

    function applyDismissedComments() {
      if (!dismissedKeys.size) return;
      var items = document.querySelectorAll('#honda-ps-deck .psd-inbox-item, #honda-ps-deck .psd-qitem');
      for (var i = 0; i < items.length; i++) {
        var key = (items[i].textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (key && dismissedKeys.has(key)) items[i].style.display = 'none';
      }
    }

    function initSwipeToDismiss() {
      var startX = 0, startY = 0, activeEl = null, dx = 0;
      document.addEventListener('touchstart', function (e) {
        var card = e.target && e.target.closest ? e.target.closest('#honda-ps-deck .psd-inbox-item, #honda-ps-deck .psd-qitem') : null;
        if (!card || !e.touches || !e.touches[0]) return;
        activeEl = card; startX = e.touches[0].clientX; startY = e.touches[0].clientY; dx = 0;
      }, { passive: true });
      document.addEventListener('touchmove', function (e) {
        if (!activeEl || !e.touches || !e.touches[0]) return;
        dx = e.touches[0].clientX - startX;
        var dy = e.touches[0].clientY - startY;
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          activeEl.style.transform = 'translateX(' + dx + 'px)';
          activeEl.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 180));
        }
      }, { passive: true });
      document.addEventListener('touchend', function () {
        if (!activeEl) return;
        var el = activeEl; activeEl = null;
        if (Math.abs(dx) > 72) {
          var key = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
          if (key) dismissedKeys.add(key);
          el.style.transform = 'translateX(' + (dx > 0 ? 320 : -320) + 'px)';
          el.style.opacity = '0';
          setTimeout(function () { el.style.display = 'none'; }, 180);
        } else { el.style.transform = ''; el.style.opacity = ''; }
      }, { passive: true });
    }

    function initPullToRefresh() {
      var pill = document.getElementById('hmlPullPill');
      if (!pill) {
        pill = document.createElement('div');
        pill.id = 'hmlPullPill';
        pill.textContent = 'Tarik untuk perbarui…';
        document.body.appendChild(pill);
      }
      var pStartY = 0, pulling = false, pDy = 0;
      document.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches[0]) return;
        if (e.target && e.target.closest && e.target.closest('#sheet, #psSettingsSheet, #honda-ps-deck')) return;
        if ((window.scrollY || 0) <= 2 && e.touches[0].clientY < 260) { pStartY = e.touches[0].clientY; pulling = true; pDy = 0; }
      }, { passive: true });
      document.addEventListener('touchmove', function (e) {
        if (!pulling || !e.touches || !e.touches[0]) return;
        pDy = e.touches[0].clientY - pStartY;
        if (pDy > 24) {
          pill.classList.add('is-show');
          pill.style.transform = 'translate(-50%, ' + Math.min(28, pDy - 56) + 'px)';
          pill.textContent = pDy > 82 ? 'Lepas untuk muat ulang' : 'Tarik untuk perbarui…';
        }
      }, { passive: true });
      document.addEventListener('touchend', function () {
        if (!pulling) return;
        pulling = false;
        if (pDy > 82) { pill.textContent = 'Memuat ulang…'; setTimeout(function () { location.reload(); }, 180); }
        else { pill.classList.remove('is-show'); pill.style.transform = 'translate(-50%, -80px)'; }
      }, { passive: true });
    }

    function initSkeletonObserver() {
      var motorEl = document.getElementById('hcsMotor');
      if (!motorEl || typeof MutationObserver === 'undefined') return;
      var lastTxt = motorEl.textContent || '';
      var obs = new MutationObserver(function () {
        var cur = motorEl.textContent || '';
        if (cur === lastTxt) return;
        lastTxt = cur;
        var op = document.getElementById('openPicker');
        var cs = document.getElementById('hmlCalcSummary');
        if (op) { op.classList.remove('is-hml-skel'); void op.offsetWidth; op.classList.add('is-hml-skel'); }
        if (cs) { cs.classList.remove('is-hml-skel'); void cs.offsetWidth; cs.classList.add('is-hml-skel'); }
      });
      obs.observe(motorEl, { childList: true, characterData: true, subtree: true });
    }

    function bootV525() {
      ensureV525Style();
      initSwipeToDismiss();
      initPullToRefresh();
      initSkeletonObserver();
      setInterval(function () { ensureV525Style(); applyDismissedComments(); }, 350);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootV525);
    else bootV525();
    window.addEventListener('load', function () { setTimeout(ensureV525Style, 250); setTimeout(ensureV525Style, 1100); });
    var _hmlMatteRaf = 0; function scheduleMatte() { if (_hmlMatteRaf) return; _hmlMatteRaf = requestAnimationFrame(function () { _hmlMatteRaf = 0; applyInlineMatte(); }); } document.addEventListener('click', function () { scheduleMatte(); setTimeout(scheduleMatte, 180); }, true);
    setInterval(function () { var p = document.getElementById('psSettingsSheet'); if (p && (p.classList.contains('is-open') || window.getComputedStyle(p).display !== 'none')) scheduleMatte(); }, 900);
  })();

})();


/* === v547: SINGLE AUTHORITATIVE APPLE HIG + TIKTOK SAFE ZONE LAYOUT (451x980 exact budget) === */
(function applyV547MasterLayout() {
  function inject() {
    if (document.getElementById('hmlMasterLayoutV547')) return;
    var st = document.createElement('style');
    st.id = 'hmlMasterLayoutV547';
    st.textContent = [
      '/* Hide legacy header so .main controls exact TikTok 2-row top safe zone (116px Android / 122px iOS) */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .header { display: none !important; height: 0 !important; padding: 0 !important; margin: 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode), html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main { background: #121214 !important; color: #F5F5F7 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main {',
      '  position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100dvh !important; min-height: 100dvh !important;',
      '  display: flex !important; flex-direction: column !important; justify-content: flex-start !important; align-items: stretch !important;',
      '  padding: max(116px, calc(env(safe-area-inset-top, 42px) + 74px)) 0 0 0 !important; margin: 0 !important; box-sizing: border-box !important; overflow: hidden !important;',
      '}',
      'html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main, html.is-ios body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main {',
      '  padding-top: max(122px, calc(env(safe-area-inset-top, 48px) + 78px)) !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main .stack {',
      '  flex: 0 0 auto !important; width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important;',
      '  display: flex !important; flex-direction: column !important; justify-content: flex-start !important; align-items: stretch !important; gap: 0 !important;',
      '}',
      '/* 1. Hero Card (#openPicker) — 208px exact, 16px inset, 22px squircle, bike NEVER collides with kicker */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) .main .stack > #openPicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed .main .stack > #openPicker {',
      '  position: relative !important; flex: 0 0 auto !important; width: calc(100% - 32px) !important; height: 194px !important; min-height: 186px !important; max-height: 204px !important;',
      '  margin: 0 16px 0 16px !important; padding: 0 !important; border-radius: 22px !important;',
      '  background: #F5F5F7 !important; border: 1px solid rgba(255,255,255,0.12) !important; box-shadow: none !important;',
      '  overflow: hidden !important; box-sizing: border-box !important;',
      '  display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: flex-end !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-kicker, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hml-kicker {',
      '  position: absolute !important; top: 10px !important; left: 0 !important; right: 0 !important; text-align: center !important;',
      '  font-size: 9.5px !important; font-weight: 600 !important; letter-spacing: 0.14em !important; color: #8E8E93 !important; z-index: 3 !important; margin: 0 !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlStageWordmark {',
      '  position: absolute !important; top: 20px !important; bottom: auto !important; left: 0 !important; right: 0 !important; text-align: center !important;',
      '  opacity: 0.10 !important; letter-spacing: 0.08em !important; z-index: 1 !important; pointer-events: none !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-bike-stage {',
      '  position: relative !important; z-index: 2 !important; width: 100% !important; height: 100% !important;',
      '  display: flex !important; align-items: flex-end !important; justify-content: center !important;',
      '  padding: 26px 18px 24px !important; box-sizing: border-box !important; margin: 0 !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-bike-img {',
      '  max-height: 100% !important; max-width: 90% !important; width: auto !important; height: auto !important;',
      '  object-fit: contain !important; object-position: center bottom !important; margin: 0 auto !important; display: block !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-stock-pill, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hs-year-pill, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hml-stock-pill, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #openPicker .hml-year-pill {',
      '  position: absolute !important; bottom: 9px !important; height: 22px !important; line-height: 22px !important; padding: 0 9px !important;',
      '  border-radius: 999px !important; font-size: 10px !important; font-weight: 600 !important; z-index: 4 !important; margin: 0 !important;',
      '}',
      '/* 2. Pricing (#hmlCalcSummary) — tight, balanced hairline grid (zero dead gap) */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary {',
      '  flex: 0 0 auto !important; margin: 0 !important; padding: 10px 16px 8px 16px !important; background: transparent !important; border: 0 !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsSpecs { padding: 1px 0 8px 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(2) { padding: 0 0 8px 0 !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(1) {',
      '  padding: 9px 12px 4px 0 !important; display: flex !important; flex-direction: column !important; align-items: flex-start !important; justify-content: flex-start !important;',
      '  border-top: 1px solid rgba(255,255,255,0.09) !important; border-right: 1px solid rgba(255,255,255,0.09) !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary .hcs-grid > div:nth-child(3) {',
      '  padding: 9px 0 4px 12px !important; display: flex !important; flex-direction: column !important; align-items: flex-start !important; justify-content: flex-start !important;',
      '  border-top: 1px solid rgba(255,255,255,0.09) !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsDp, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #hmlCalcSummary #hcsCicil {',
      '  white-space: nowrap !important; font-size: 21px !important; font-weight: 700 !important; line-height: 1.15 !important; letter-spacing: -0.025em !important;',
      '}',
      '/* 3. Host Card (#dionSalesCard) — snug 16px inset */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #dionSalesCard {',
      '  flex: 0 0 auto !important; margin: 0 !important; padding: 6px 16px 4px 16px !important; background: transparent !important; border: 0 !important;',
      '}',
      '/* 4. Live Status + WA Chat Bubble (#honda-qa-strip) — 100% VISIBLE above open #honda-ps-deck */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode).is-deck-collapsed #honda-qa-strip {',
      '  flex: 0 0 auto !important; margin: 0 !important; padding: 2px 16px 6px 16px !important; gap: 4px !important; background: transparent !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode) #honda-qa-strip .hqa-a {',
      '  padding: 8px 12px !important; border-radius: 12px !important; min-height: 0 !important; margin: 0 !important;',
      '}',
      '/* 5. Control Deck (#honda-ps-deck) — clean compact height (never overlaps WA chat bubble) */',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck {',
      '  max-height: 368px !important; padding-bottom: max(12px, env(safe-area-inset-bottom, 10px)) !important;',
      '  border-radius: 22px 22px 0 0 !important; background: #1C1C1E !important; border-top: 1px solid rgba(255,255,255,0.10) !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slides-vp {',
      '  min-height: 236px !important; max-height: 286px !important; overflow-y: visible !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-inbox {',
      '  min-height: 210px !important; max-height: 262px !important; overflow-y: auto !important;',
      '}',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-grab-row { padding: 4px 0 2px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-slide-ctrl { gap: 3px !important; padding: 2px 12px 6px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-range { height: 14px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-act { height: 32px !important; font-size: 12px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-tenor { padding: 4px 2px !important; }',
      'html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-actions, html body.has-ps-deck:not(.has-live-cam):not(.has-compact-mode):not(.is-deck-collapsed) #honda-ps-deck .psd-act-row { margin-top: 2px !important; margin-bottom: 0 !important; padding-bottom: 2px !important; }'
    ].join('\n');
    document.head.appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
  setTimeout(inject, 400);
  setTimeout(inject, 1400);
})();
