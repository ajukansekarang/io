/* =========================================================
   portrait-deck.js — Dual-Zone Broadcast + Stik PS Controller (v79)
   Khusus PORTRAIT (@media orientation: portrait & max-width: 768px)
   • Zona Atas  : Tampilan visual bersih untuk penonton (read-only)
   • Zona Bawah : Area kontrol jempol host ("Stik PS") + tombol AFK/SFX/Auto/Log
   • Saat pilih motor: Zona Atas tetap tampil, sheet picker rapi di Zona Bawah
   • Mode Landscape & Desktop: 100% tidak disentuh
   ========================================================= */
(function () {
  'use strict';

  var DECK_ID = 'honda-ps-deck';
  var STYLE_ID = 'honda-ps-deck-style';
  var deckEl = null;
  var syncTimer = null;
  var dpSyncing = false;
  var motorObs = null;

  function isPortraitMobile() {
    return window.matchMedia && window.matchMedia('(orientation: portrait) and (max-width: 768px)').matches;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      /* Default hidden di landscape & desktop */
      '#' + DECK_ID + ' { display: none; }',

      '@media (orientation: portrait) and (max-width: 768px) {',
      '  /* ---- ZONA ATAS: Visual Penonton (Read-Only) ---- */',
      '  body.has-ps-deck .main {',
      '    padding-bottom: calc(44dvh + env(safe-area-inset-bottom) + 8px) !important;',
      '  }',
      '  body.has-ps-deck #openPicker {',
      '    pointer-events: none !important;',
      '    cursor: default !important;',
      '  }',
      '  body.has-ps-deck #openPicker .picker-arrow { display: none !important; }',
      '  body.has-ps-deck #dpSlider,',
      '  body.has-ps-deck #cicilanSlider {',
      '    pointer-events: none !important;',
      '    height: 6px !important;',
      '    border-radius: 999px !important;',
      '  }',
      '  body.has-ps-deck #dpSlider::-webkit-slider-thumb,',
      '  body.has-ps-deck #cicilanSlider::-webkit-slider-thumb {',
      '    width: 0 !important; height: 0 !important; opacity: 0 !important; box-shadow: none !important; border: none !important;',
      '  }',
      '  body.has-ps-deck #dpSlider::-moz-range-thumb,',
      '  body.has-ps-deck #cicilanSlider::-moz-range-thumb {',
      '    width: 0 !important; height: 0 !important; opacity: 0 !important; border: none !important;',
      '  }',
      '  /* Sembunyikan kontrol duplikat di zona atas (dipindah ke Stik PS bawah) */',
      '  body.has-ps-deck .stack > .card.d3 { display: none !important; }',
      '  body.has-ps-deck .live-bottom-actions,',
  '  body.has-ps-deck .live-actions-bar,',
      '  body.has-ps-deck .live-assist-bar,',
      '  body.has-ps-deck .la-actions,',
      '  body.has-ps-deck #liveAssistBar,',
      '  body.has-ps-deck .disclaimer { display: none !important; }',

      '  /* Sheet pilih motor dipindah rapi ke setengah bawah layar agar kartu atas tetap terlihat */',
      '  body.has-ps-deck .backdrop.is-open { background: rgba(0,0,0,0.08) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; pointer-events: none !important; }',
      '  body.has-ps-deck .sheet {',
      '    top: auto !important;',
      '    bottom: 0 !important;',
      '    max-height: 46dvh !important;',
      '    height: 46dvh !important;',
      '    border-radius: 22px 22px 0 0 !important;',
      '    box-shadow: 0 -10px 34px rgba(0,0,0,0.18) !important;',
      '    padding-bottom: calc(10px + env(safe-area-inset-bottom)) !important;',
      '  }',
      '  body.has-ps-deck.has-picker-open #' + DECK_ID + ' { opacity: 0; pointer-events: none; transform: translateY(16px); }',

      '  /* ---- ZONA BAWAH: Stik PS Area Kontrol Host ---- */',
      '  #' + DECK_ID + ' {',
      '    position: fixed; left: 0; right: 0; bottom: 0;',
      '    z-index: 900;',
      '    display: flex; flex-direction: column; gap: 7px;',
      '    padding: 8px 12px calc(10px + env(safe-area-inset-bottom));',
      '    background: rgba(242, 242, 247, 0.96);',
      '    backdrop-filter: blur(20px) saturate(160%); -webkit-backdrop-filter: blur(20px) saturate(160%);',
      '    border-top: 1px solid rgba(0,0,0,0.08);',
      '    box-shadow: 0 -8px 28px rgba(0,0,0,0.08);',
      '    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;',
      '    transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22,1,0.36,1);',
      '  }',
      '  [data-theme="dark"] #' + DECK_ID + ' {',
      '    background: rgba(14, 14, 16, 0.96);',
      '    border-top-color: rgba(255,255,255,0.10);',
      '    box-shadow: 0 -8px 28px rgba(0,0,0,0.45);',
      '  }',
      '  .psd-label {',
      '    display: flex; align-items: center; justify-content: center; gap: 8px;',
      '    font-size: 9px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;',
      '    color: #8E8E93;',
      '  }',
      '  .psd-label::before, .psd-label::after {',
      '    content: ""; flex: 1; height: 1px; background: rgba(142,142,147,0.28);',
      '  }',

      '  /* Baris 1: Motor Switcher (L1 / Picker / R1) */',
      '  .psd-motor-row { display: grid; grid-template-columns: 38px 1fr 38px; gap: 7px; }',
      '  .psd-btn {',
      '    border: 1px solid rgba(0,0,0,0.08);',
      '    background: #FFFFFF; color: #111113;',
      '    border-radius: 12px; font-weight: 800; font-size: 12px;',
      '    display: flex; align-items: center; justify-content: center; gap: 5px;',
      '    box-shadow: 0 2px 6px rgba(0,0,0,0.05);',
      '    cursor: pointer; -webkit-tap-highlight-color: transparent;',
      '    transition: transform 0.12s ease, background 0.15s ease;',
      '  }',
      '  [data-theme="dark"] .psd-btn {',
      '    background: #1C1C1E; color: #F5F5F7; border-color: rgba(255,255,255,0.10);',
      '  }',
      '  .psd-btn:active { transform: scale(0.95); }',
      '  .psd-motor-mid { height: 36px; padding: 0 10px; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '  .psd-motor-nav { height: 36px; font-size: 17px; padding: 0; }',

      '  /* Baris 2: Slider DP & Cicilan Kontrol */',
      '  .psd-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }',
      '  .psd-sbox {',
      '    background: #FFFFFF; border: 1px solid rgba(0,0,0,0.08); border-radius: 13px;',
      '    padding: 6px 8px 7px; box-shadow: 0 2px 6px rgba(0,0,0,0.04);',
      '  }',
      '  [data-theme="dark"] .psd-sbox { background: #1C1C1E; border-color: rgba(255,255,255,0.10); }',
      '  .psd-shead { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; margin-bottom: 5px; }',
      '  .psd-sname { font-size: 9.5px; font-weight: 700; color: #8E8E93; }',
      '  .psd-sval { font-size: 10.5px; font-weight: 800; color: #E60012; white-space: nowrap; }',
      '  .psd-srow { display: grid; grid-template-columns: 24px 1fr 24px; align-items: center; gap: 5px; }',
      '  .psd-nudge {',
      '    width: 24px; height: 24px; border-radius: 8px; border: 1px solid rgba(0,0,0,0.09);',
      '    background: rgba(142,142,147,0.12); color: inherit; font-size: 14px; font-weight: 800;',
      '    display: grid; place-items: center; padding: 0; cursor: pointer;',
      '  }',
      '  .psd-range { width: 100%; margin: 0; accent-color: #E60012; height: 22px; }',

      '  /* Baris 3: Pad Tenor */',
      '  .psd-tenors { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }',
      '  .psd-tenor {',
      '    height: 36px; border-radius: 10px; border: 1px solid rgba(0,0,0,0.08);',
      '    background: #FFFFFF; color: #111113; font-weight: 800; font-size: 12px; line-height: 1.05;',
      '    display: flex; flex-direction: column; align-items: center; justify-content: center;',
      '    cursor: pointer; padding: 0;',
      '  }',
      '  [data-theme="dark"] .psd-tenor { background: #1C1C1E; color: #F5F5F7; border-color: rgba(255,255,255,0.10); }',
      '  .psd-tenor span { font-size: 8.5px; font-weight: 600; opacity: 0.72; }',
      '  .psd-tenor.is-active { background: linear-gradient(180deg,#FF1A2B,#D40011); color: #fff; border-color: transparent; box-shadow: 0 4px 10px rgba(230,0,18,0.28); }',
      '  .psd-tenor.is-active span { opacity: 0.92; }',

      '  /* Baris 4: 3 Aksi Utama */',
      '  .psd-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }',
      '  .psd-act { height: 38px; font-size: 12px; }',

      '  /* Baris 5: Utilitas Host (AFK / Suara AFK / SFX / Auto / Log) */',
      '  .psd-utils { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; }',
      '  .psd-util {',
      '    height: 29px; border-radius: 9px; border: 1px solid rgba(0,0,0,0.08);',
      '    background: rgba(142,142,147,0.14); color: #3A3A3C; font-size: 9.5px; font-weight: 800;',
      '    cursor: pointer; white-space: nowrap; padding: 0 3px;',
      '  }',
      '  [data-theme="dark"] .psd-util { background: rgba(255,255,255,0.10); color: #E5E5EA; border-color: rgba(255,255,255,0.10); }',
      '  .psd-util.is-on { background: #34C759; color: #fff; border-color: transparent; }',
      '  .psd-util.is-afk { background: #FF9F0A; color: #fff; border-color: transparent; }',
      '  .psd-util.is-log { background: #007AFF; color: #fff; border-color: transparent; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function findActionBtn(keyword) {
    var re = new RegExp(keyword, 'i');
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (deckEl && deckEl.contains(b)) continue;
      var txt = (b.textContent || '').trim();
      var aria = (b.getAttribute('aria-label') || '').trim();
      if (re.test(txt) || re.test(aria)) return b;
    }
    return null;
  }

  function getMotorNames() {
    var d = window.DATA_MOTOR;
    if (!d) return [];
    if (Array.isArray(d)) return d.map(function (m) { return m.name || m.model || ''; }).filter(Boolean);
    return Object.keys(d);
  }

  function stepMotor(delta) {
    var names = getMotorNames();
    if (!names.length) return;
    var curEl = document.getElementById('motorName');
    var cur = curEl ? (curEl.textContent || '').trim() : '';
    var idx = names.indexOf(cur);
    if (idx === -1) idx = 0;
    var nextIdx = (idx + delta + names.length) % names.length;
    var target = names[nextIdx];

    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      try { window.HondaSoundFX.play('chip'); } catch (e) {}
    }

    // Pakai fungsi aplikasi asli lewat klik item picker agar semua harga/DP/foto ikut ter-update akurat
    var items = document.querySelectorAll('#motorList .motor-item');
    for (var i = 0; i < items.length; i++) {
      if ((items[i].textContent || '').indexOf(target) !== -1) {
        items[i].click();
        return;
      }
    }
    // Fallback: buka picker sejenak lalu pilih item pertama yang cocok
    var opener = document.getElementById('openPicker');
    if (opener) {
      opener.click();
      setTimeout(function () {
        var list = document.querySelectorAll('#motorList .motor-item');
        for (var j = 0; j < list.length; j++) {
          if ((list[j].textContent || '').indexOf(target) !== -1) {
            list[j].click();
            return;
          }
        }
        var cls = document.getElementById('closePicker');
        if (cls) cls.click();
      }, 60);
    }
  }

  function buildDeck() {
    if (deckEl) return deckEl;
    injectStyles();
    deckEl = document.createElement('div');
    deckEl.id = DECK_ID;
    deckEl.setAttribute('aria-label', 'Area Kontrol Host');
    deckEl.innerHTML = [
      '<div class="psd-label">Area Kontrol Host</div>',
      '<div class="psd-motor-row">',
      '  <button type="button" class="psd-btn psd-motor-nav" id="psdPrevMotor" aria-label="Motor sebelumnya">‹</button>',
      '  <button type="button" class="psd-btn psd-motor-mid" id="psdOpenPicker">🛵 Ganti Motor</button>',
      '  <button type="button" class="psd-btn psd-motor-nav" id="psdNextMotor" aria-label="Motor berikutnya">›</button>',
      '</div>',
      '<div class="psd-sliders">',
      '  <div class="psd-sbox">',
      '    <div class="psd-shead"><span class="psd-sname">Atur DP</span><span class="psd-sval" id="psdDpVal">—</span></div>',
      '    <div class="psd-srow">',
      '      <button type="button" class="psd-nudge" id="psdDpMinus" aria-label="Kurangi DP">−</button>',
      '      <input type="range" class="psd-range" id="psdDpRange" min="0" max="100" value="0" step="1">',
      '      <button type="button" class="psd-nudge" id="psdDpPlus" aria-label="Tambah DP">+</button>',
      '    </div>',
      '  </div>',
      '  <div class="psd-sbox">',
      '    <div class="psd-shead"><span class="psd-sname">Atur Cicilan</span><span class="psd-sval" id="psdCicilVal">—</span></div>',
      '    <div class="psd-srow">',
      '      <button type="button" class="psd-nudge" id="psdCicilMinus" aria-label="Kurangi cicilan">−</button>',
      '      <input type="range" class="psd-range" id="psdCicilRange" min="0" max="100" value="0" step="1">',
      '      <button type="button" class="psd-nudge" id="psdCicilPlus" aria-label="Tambah cicilan">+</button>',
      '    </div>',
      '  </div>',
      '</div>',
      '<div class="psd-tenors" id="psdTenors"></div>',
      '<div class="psd-actions">',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnPromo"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg><span>Promo</span></button>',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnRincian"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg><span>Rincian</span></button>',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnSuara"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg><span>Suara</span></button>',
      '</div>',
      '<div class="psd-utils">',
      '  <button type="button" class="psd-util" id="psdUtilAfk">AFK</button>',
      '  <button type="button" class="psd-util" id="psdUtilTts">Suara AFK</button>',
      '  <button type="button" class="psd-util" id="psdUtilSfx">SFX</button>',
      '  <button type="button" class="psd-util" id="psdUtilAuto">Auto</button>',
      '  <button type="button" class="psd-util is-log" id="psdUtilLog">⚙ Log</button>',
      '</div>'
    ].join('');
    document.body.appendChild(deckEl);
    bindDeckEvents();
    return deckEl;
  }

  function bindDeckEvents() {
    deckEl.querySelector('#psdOpenPicker').addEventListener('click', function () {
      var o = document.getElementById('openPicker');
      if (o) o.click();
    });
    deckEl.querySelector('#psdPrevMotor').addEventListener('click', function () { stepMotor(-1); });
    deckEl.querySelector('#psdNextMotor').addEventListener('click', function () { stepMotor(1); });

    function wireSlider(deckRangeId, realSliderId, minusId, plusId) {
      var dr = deckEl.querySelector('#' + deckRangeId);
      function pushVal(val) {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        dpSyncing = true;
        real.value = String(val);
        real.dispatchEvent(new Event('input', { bubbles: true }));
        real.dispatchEvent(new Event('change', { bubbles: true }));
        dpSyncing = false;
        syncFromReal();
      }
      dr.addEventListener('input', function () { pushVal(dr.value); });
      deckEl.querySelector('#' + minusId).addEventListener('click', function () {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        var st = Number(real.step) || 1;
        var mn = Number(real.min) || 0;
        var next = Math.max(mn, Number(real.value) - st);
        pushVal(next);
      });
      deckEl.querySelector('#' + plusId).addEventListener('click', function () {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        var st = Number(real.step) || 1;
        var mx = Number(real.max) || 100;
        var next = Math.min(mx, Number(real.value) + st);
        pushVal(next);
      });
    }
    wireSlider('psdDpRange', 'dpSlider', 'psdDpMinus', 'psdDpPlus');
    wireSlider('psdCicilRange', 'cicilanSlider', 'psdCicilMinus', 'psdCicilPlus');

    deckEl.querySelector('#psdBtnPromo').addEventListener('click', function () {
      var b = document.getElementById('promoBtn') || findActionBtn('^promo$');
      if (b) b.click();
    });
    deckEl.querySelector('#psdBtnRincian').addEventListener('click', function () {
      var b = document.getElementById('rincianBtn') || findActionBtn('^rincian$');
      if (b) b.click();
    });
    deckEl.querySelector('#psdBtnSuara').addEventListener('click', function () {
      var b = document.getElementById('voiceBtn') || document.getElementById('micBtn') || findActionBtn('^(suara|mic|bicara)');
      if (b) b.click();
    });

    deckEl.querySelector('#psdUtilAfk').addEventListener('click', function () {
      if (window.HondaAfkMode) {
        if (window.HondaAfkMode.unlockAudio) window.HondaAfkMode.unlockAudio();
        window.HondaAfkMode.toggle();
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilTts').addEventListener('click', function () {
      if (window.HondaAfkMode) {
        if (window.HondaAfkMode.unlockAudio) window.HondaAfkMode.unlockAudio();
        window.HondaAfkMode.setTtsEnabled(!window.HondaAfkMode.isTtsEnabled());
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilSfx').addEventListener('click', function () {
      if (window.HondaSoundFX) {
        window.HondaSoundFX.unlock();
        window.HondaSoundFX.setEnabled(!window.HondaSoundFX.isEnabled());
        if (window.HondaSoundFX.isEnabled()) window.HondaSoundFX.play('toggleOn');
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilAuto').addEventListener('click', function () {
      if (window.HondaLiveBoost) {
        window.HondaLiveBoost.setShowcaseEnabled(!window.HondaLiveBoost.isShowcaseEnabled());
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilLog').addEventListener('click', function () {
      if (window.HondaDebugLog) window.HondaDebugLog.openPanel();
    });
  }

  function syncTenors() {
    var srcWrap = document.getElementById('tenorChips');
    var dstWrap = deckEl ? deckEl.querySelector('#psdTenors') : null;
    if (!srcWrap || !dstWrap) return;
    var chips = srcWrap.querySelectorAll('.tenor-chip, button');
    var sig = Array.prototype.map.call(chips, function (c) {
      return (c.textContent || '').trim() + ':' + (c.classList.contains('is-active') ? '1' : '0');
    }).join('|');
    if (dstWrap.dataset.sig === sig) return;
    dstWrap.dataset.sig = sig;
    dstWrap.innerHTML = '';
    Array.prototype.forEach.call(chips, function (c) {
      var raw = (c.textContent || '').trim();
      var num = (raw.match(/\d+/) || [raw])[0];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'psd-tenor' + (c.classList.contains('is-active') ? ' is-active' : '');
      b.innerHTML = num + '<span>bln</span>';
      b.addEventListener('click', function () {
        c.click();
        setTimeout(syncFromReal, 30);
      });
      dstWrap.appendChild(b);
    });
  }

  function syncUtils() {
    if (!deckEl) return;
    var uAfk = deckEl.querySelector('#psdUtilAfk');
    var uTts = deckEl.querySelector('#psdUtilTts');
    var uSfx = deckEl.querySelector('#psdUtilSfx');
    var uAuto = deckEl.querySelector('#psdUtilAuto');
    if (window.HondaAfkMode) {
      var on = window.HondaAfkMode.isEnabled();
      var tts = window.HondaAfkMode.isTtsEnabled();
      uAfk.classList.toggle('is-afk', on);
      uAfk.textContent = on ? 'AFK ON' : 'AFK';
      uTts.classList.toggle('is-on', tts);
      uTts.textContent = tts ? 'Vokal ON' : 'Vokal OFF';
    }
    if (window.HondaSoundFX) {
      var sfx = window.HondaSoundFX.isEnabled();
      uSfx.classList.toggle('is-on', sfx);
      uSfx.textContent = sfx ? 'SFX ON' : 'SFX OFF';
    }
    if (window.HondaLiveBoost) {
      var sc = window.HondaLiveBoost.isShowcaseEnabled();
      uAuto.classList.toggle('is-on', sc);
      uAuto.textContent = sc ? 'Auto ON' : 'Auto OFF';
    }
  }

  function syncFromReal() {
    if (!deckEl || dpSyncing) return;
    var mName = (document.getElementById('motorName') || {}).textContent || 'Motor';
    var midBtn = deckEl.querySelector('#psdOpenPicker');
    if (midBtn) midBtn.textContent = '🛵 ' + mName.trim();

    var dpR = document.getElementById('dpSlider');
    var ciR = document.getElementById('cicilanSlider');
    var dpD = deckEl.querySelector('#psdDpRange');
    var ciD = deckEl.querySelector('#psdCicilRange');
    if (dpR && dpD) {
      dpD.min = dpR.min; dpD.max = dpR.max; dpD.step = dpR.step; dpD.value = dpR.value;
    }
    if (ciR && ciD) {
      ciD.min = ciR.min; ciD.max = ciR.max; ciD.step = ciR.step; ciD.value = ciR.value;
    }
    var dpVal = (document.getElementById('dpValue') || {}).textContent || '—';
    var ciVal = (document.getElementById('cicilanValueSmall') || {}).textContent || '—';
    deckEl.querySelector('#psdDpVal').textContent = dpVal.trim();
    deckEl.querySelector('#psdCicilVal').textContent = ciVal.trim();

    syncTenors();
    syncUtils();
  }

  function applyMode() {
    var active = isPortraitMobile();
    document.body.classList.toggle('has-ps-deck', active);
    if (active) {
      buildDeck();
      syncFromReal();
    }
  }

  function init() {
    buildDeck();
    applyMode();
    window.addEventListener('resize', applyMode);
    window.addEventListener('orientationchange', applyMode);
    window.addEventListener('honda:afk-change', syncUtils);
    syncTimer = setInterval(function () {
      if (isPortraitMobile()) syncFromReal();
    }, 350);

    var nameEl = document.getElementById('motorName');
    if (nameEl && typeof MutationObserver === 'function' && !motorObs) {
      motorObs = new MutationObserver(syncFromReal);
      motorObs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
  }

  window.HondaPortraitDeck = {
    sync: syncFromReal,
    isActive: isPortraitMobile,
    stepMotor: stepMotor
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
