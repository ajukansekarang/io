/* =========================================================
   tiktok-listener.js — WebSocket TikTok Live, Indikator & Layout
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var SIM_POPUP_DEDUP_MS = 2000;
  var CONTEXT_TTL_MS = 45000;
  var EXEC_COOLDOWN_MS = 700;
  var GUARD_TTL_MS = 950;

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var autoSimEnabled = true;
  var lastSimPopupKey = '';
  var lastSimPopupAt = 0;
  var lastExecAt = 0;
  var queuedDispatchTimer = null;

  var activeSimGuard = null;
  var guardInstalled = false;
  var appliedPortraitState = null;

  var userContextMap = {};
  var globalContext = {
    motorName: null,
    tenor: null,
    dp: null,
    cicilan: null,
    updatedAt: 0
  };

  function isPortraitMobile() {
    return window.innerHeight > window.innerWidth && window.innerWidth <= 768;
  }

  function isLandscapeMode() {
    return window.innerWidth > window.innerHeight;
  }

  function ensureLiveSafeBlurZones() {
    if (!document.getElementById('honda-live-safe-top')) {
      var topBlur = document.createElement('div');
      topBlur.id = 'honda-live-safe-top';
      document.body.appendChild(topBlur);
    }
    if (!document.getElementById('honda-live-safe-bottom')) {
      var botBlur = document.createElement('div');
      botBlur.id = 'honda-live-safe-bottom';
      document.body.appendChild(botBlur);
    }
  }

  function ensureHeaderRightSlot(headerEl) {
    if (!headerEl) return null;
    var rightSlot = document.getElementById('honda-header-right-slot');
    if (!rightSlot) {
      rightSlot = document.createElement('div');
      rightSlot.id = 'honda-header-right-slot';
      headerEl.appendChild(rightSlot);
    }
    var themeBtn = headerEl.querySelector('.theme-toggle');
    if (themeBtn && themeBtn.parentNode !== rightSlot) {
      rightSlot.appendChild(themeBtn);
    }
    return rightSlot;
  }

  function applyLayoutOnce(force) {
    var portrait = isPortraitMobile();
    if (!force && appliedPortraitState === portrait) return;

    var mainEl = document.querySelector('.main');
    var headerEl = document.querySelector('.header');
    var stack = document.querySelector('.main .stack');
    var picker = document.getElementById('openPicker');
    var resultCard = document.getElementById('resultCard');
    var dpSlider = document.getElementById('dpSlider');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var tenorChips = document.getElementById('tenorChips');

    if (!stack || !picker || !resultCard) return;
    appliedPortraitState = portrait;

    ensureLiveSafeBlurZones();
    ensureHeaderRightSlot(headerEl);

    var dpCard = dpSlider ? dpSlider.closest('.card') : null;
    var cicilanCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
    var tenorCard = tenorChips ? tenorChips.closest('.card') : null;

    if (dpCard) dpCard.classList.add('h-dp-card');
    if (cicilanCard) cicilanCard.classList.add('h-cicilan-card');
    if (tenorCard) tenorCard.classList.add('h-tenor-card');

    if (portrait) {
      if (headerEl && mainEl && headerEl.parentNode !== mainEl) {
        mainEl.insertBefore(headerEl, stack);
      }
      stack.appendChild(picker);
      stack.appendChild(resultCard);
      if (dpCard) stack.appendChild(dpCard);
      if (cicilanCard) stack.appendChild(cicilanCard);
      if (tenorCard) stack.appendChild(tenorCard);
    } else {
      // Mode landscape: header disembunyikan agar start langsung dari Tipe Motor (#openPicker)
      if (headerEl && mainEl && headerEl.parentNode === mainEl) {
        document.body.insertBefore(headerEl, mainEl);
      }
      stack.appendChild(picker);
      if (dpCard) stack.appendChild(dpCard);
      if (cicilanCard) stack.appendChild(cicilanCard);
      if (tenorCard) stack.appendChild(tenorCard);
      stack.appendChild(resultCard);
    }

    try {
      window.dispatchEvent(new CustomEvent('honda:layout-updated', { detail: { portrait: portrait } }));
    } catch (e) {}
  }

  function injectPortraitSafeLayoutStyles() {
    if (document.getElementById('honda-portrait-safe-layout')) return;
    var style = document.createElement('style');
    style.id = 'honda-portrait-safe-layout';
    style.textContent = [
      '#honda-live-safe-top, #honda-live-safe-bottom { display: none; }',

      /* Mode Landscape: mulai langsung dari Tipe Motor tanpa header judul */
      '@media (orientation: landscape) {',
      '  body > .header, .main > .header { display: none !important; }',
      '  html, body { padding-top: 8px !important; padding-bottom: 12px !important; }',
      '  .main { padding-top: 0 !important; }',
      '}',

      /* Mode Portrait HP */
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  html, body {',
      '    min-height: 100vh !important; height: 100dvh !important;',
      '    overflow: hidden !important; padding: 0 !important;',
      '  }',
      '  #honda-live-safe-top {',
      '    display: block !important; position: fixed !important;',
      '    top: 0 !important; left: 0 !important; right: 0 !important; height: 54px !important;',
      '    background: linear-gradient(180deg, rgba(15, 23, 42, 0.14) 0%, rgba(15, 23, 42, 0.02) 100%) !important;',
      '    backdrop-filter: blur(16px) saturate(140%) !important; -webkit-backdrop-filter: blur(16px) saturate(140%) !important;',
      '    border-bottom: 1px solid rgba(255, 255, 255, 0.22) !important;',
      '    pointer-events: none !important; z-index: 90 !important;',
      '  }',
      '  #honda-live-safe-bottom {',
      '    display: block !important; position: fixed !important;',
      '    bottom: 0 !important; left: 0 !important; right: 0 !important; height: 66px !important;',
      '    background: linear-gradient(0deg, rgba(15, 23, 42, 0.16) 0%, rgba(15, 23, 42, 0.02) 100%) !important;',
      '    backdrop-filter: blur(16px) saturate(140%) !important; -webkit-backdrop-filter: blur(16px) saturate(140%) !important;',
      '    border-top: 1px solid rgba(255, 255, 255, 0.22) !important;',
      '    pointer-events: none !important; z-index: 90 !important;',
      '  }',
      '  .main {',
      '    max-width: 100% !important; height: 100dvh !important;',
      '    padding: 58px 12px 70px !important;',
      '    display: flex !important; flex-direction: column !important; justify-content: center !important;',
      '    gap: 6px !important; position: relative !important; z-index: 100 !important;',
      '  }',
      '  .header {',
      '    width: 100% !important; padding: 4px 10px !important; min-height: 40px !important;',
      '    border-radius: 14px !important; display: flex !important; align-items: center !important;',
      '    justify-content: space-between !important; background: var(--surface) !important;',
      '    border: 1px solid var(--border-strong) !important;',
      '    box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08) !important; position: relative !important;',
      '  }',
      '  .brand { gap: 8px !important; }',
      '  .brand-logo { width: 28px !important; height: 28px !important; border-radius: 8px !important; font-size: 13px !important; }',
      '  .brand-text strong { font-size: 13px !important; line-height: 1.1 !important; }',
      '  .brand-text span { font-size: 9.5px !important; margin-top: 1px !important; display: block !important; }',
      '  #honda-header-right-slot { display: inline-flex !important; align-items: center !important; gap: 6px !important; flex-shrink: 0 !important; }',
      '  .theme-toggle {',
      '    position: relative !important; top: auto !important; right: auto !important;',
      '    width: 28px !important; height: 28px !important; border-radius: 999px !important;',
      '    background: rgba(120, 120, 128, 0.14) !important; border: 1px solid rgba(120, 120, 128, 0.22) !important;',
      '  }',
      '  .theme-toggle svg { width: 14px !important; height: 14px !important; }',
      '  .stack {',
      '    flex: 0 0 auto !important; width: 100% !important; display: grid !important;',
      '    grid-template-columns: 1fr 1fr !important; gap: 6px !important; align-content: center !important;',
      '  }',
      '  #openPicker {',
      '    grid-column: 1 / -1 !important; grid-row: 1 !important; position: relative !important;',
      '    padding: 8px 11px 26px !important; border-radius: 14px !important; gap: 9px !important;',
      '    box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08) !important;',
      '  }',
      '  .picker-emoji { width: 32px !important; height: 32px !important; border-radius: 9px !important; font-size: 16px !important; }',
      '  .picker-label { font-size: 8px !important; margin-bottom: 0 !important; }',
      '  .picker-name { font-size: 13px !important; }',
      '  .picker-price { font-size: 10px !important; margin-top: 1px !important; }',
      '  .picker-arrow { width: 20px !important; height: 20px !important; }',
      '  #resultCard {',
      '    grid-column: 1 / -1 !important; grid-row: 2 !important;',
      '    padding: 12px 14px 10px !important; border-radius: 18px !important;',
      '    display: flex !important; flex-direction: column !important; align-items: center !important;',
      '    justify-content: center !important; text-align: center !important;',
      '    box-shadow: 0 12px 28px rgba(220, 38, 38, 0.24) !important;',
      '  }',
      '  .result-label { font-size: 9.5px !important; letter-spacing: 0.9px !important; margin-bottom: 2px !important; text-align: center !important; width: 100% !important; }',
      '  .result-value { font-size: 32px !important; font-weight: 900 !important; line-height: 1.05 !important; text-align: center !important; width: 100% !important; }',
      '  .result-value small { font-size: 13px !important; }',
      '  .result-meta {',
      '    width: 100% !important; margin-top: 7px !important; padding-top: 6px !important;',
      '    display: flex !important; justify-content: space-around !important; text-align: center !important;',
      '  }',
      '  .result-meta strong { font-size: 12.5px !important; }',
      '  .result-meta span { font-size: 9px !important; }',
      '  .h-dp-card, .h-cicilan-card { padding: 7px 9px !important; border-radius: 13px !important; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06) !important; }',
      '  .h-dp-card { grid-column: 1 !important; grid-row: 3 !important; }',
      '  .h-cicilan-card { grid-column: 2 !important; grid-row: 3 !important; }',
      '  .h-dp-card .card-head, .h-cicilan-card .card-head { flex-direction: column !important; align-items: flex-start !important; gap: 1px !important; margin-bottom: 2px !important; }',
      '  .h-dp-card .card-label, .h-cicilan-card .card-label { font-size: 8px !important; }',
      '  .h-dp-card .card-sub, .h-cicilan-card .card-sub { display: none !important; }',
      '  .h-dp-card .card-value, .h-cicilan-card .card-value { font-size: 12.5px !important; text-align: left !important; }',
      '  .h-dp-card .slider, .h-cicilan-card .slider { margin: 2px 0 !important; height: 5px !important; }',
      '  .h-dp-card .slider::-webkit-slider-runnable-track, .h-cicilan-card .slider::-webkit-slider-runnable-track { height: 5px !important; }',
      '  .h-dp-card .slider::-webkit-slider-thumb, .h-cicilan-card .slider::-webkit-slider-thumb { width: 16px !important; height: 16px !important; margin-top: -5.5px !important; }',
      '  .h-dp-card .range-labels, .h-cicilan-card .range-labels { font-size: 8px !important; margin-top: 1px !important; }',
      '  .h-tenor-card { grid-column: 1 / -1 !important; grid-row: 4 !important; padding: 6px 8px !important; border-radius: 13px !important; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06) !important; }',
      '  .h-tenor-card .tenor-title { display: none !important; }',
      '  .h-tenor-card .tenor-chips { display: flex !important; gap: 5px !important; }',
      '  .h-tenor-card .tenor-chip { flex: 1 !important; padding: 5px 2px !important; border-radius: 9px !important; font-size: 11px !important; }',
      '  .h-tenor-card .tenor-chip span { font-size: 7.5px !important; }',
      '  .disclaimer, #ctaBar { display: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function clearSimGuard() { activeSimGuard = null; }

  function installSetLiveSimulationGuard() {
    if (guardInstalled || typeof window.setLiveSimulation !== 'function') return;
    var origSetLiveSim = window.setLiveSimulation;
    window.setLiveSimulation = function (motorName, tenorBulan, dpTarget, cicilanTarget, isCashRequest) {
      var now = Date.now();
      if (activeSimGuard && now <= activeSimGuard.expiresAt) {
        if (dpTarget == null && cicilanTarget == null && !isCashRequest && (!motorName || motorName === activeSimGuard.motorName)) {
          motorName = activeSimGuard.motorName;
          tenorBulan = activeSimGuard.tenorBulan;
          dpTarget = activeSimGuard.dpTarget;
          cicilanTarget = activeSimGuard.cicilanTarget;
          isCashRequest = activeSimGuard.isCashRequest;
        }
      }
      return origSetLiveSim.call(this, motorName, tenorBulan, dpTarget, cicilanTarget, isCashRequest);
    };
    guardInstalled = true;
  }

  function bindManualInteractionRelease() {
    ['pointerdown', 'touchstart'].forEach(function (evName) {
      document.addEventListener(evName, function (e) {
        if (e.target && e.target.closest('#dpSlider, #cicilanSlider, #tenorChips, #motorList, #openPicker')) {
          clearSimGuard();
        }
      }, { passive: true });
    });
  }

  function setAutoSimEnabled(val) {
    autoSimEnabled = !!val;
    if (!autoSimEnabled) {
      clearTimeout(queuedDispatchTimer);
      clearSimGuard();
    }
    renderStatusBar();
    try {
      window.dispatchEvent(new CustomEvent('honda:auto-sim-toggle', { detail: { enabled: autoSimEnabled } }));
    } catch (e) {}
  }

  function positionFloatingControls() {
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    var simBtn = document.getElementById('honda-auto-sim-btn');
    var pickerCard = document.getElementById('openPicker');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var leftCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
    var rightPanel = document.getElementById('resultCard');

    // 1. Mode Portrait HP: lampu & ON/OFF menempel di bagian bawah kartu Unit Pilihan (#openPicker)
    if (isPortraitMobile() && pickerCard) {
      if (dotsPill) {
        if (dotsPill.parentNode !== pickerCard) pickerCard.appendChild(dotsPill);
        dotsPill.style.position = 'absolute';
        dotsPill.style.top = 'auto';
        dotsPill.style.bottom = '5px';
        dotsPill.style.left = '11px';
        dotsPill.style.right = 'auto';
      }
      if (simBtn) {
        if (simBtn.parentNode !== pickerCard) pickerCard.appendChild(simBtn);
        simBtn.style.position = 'absolute';
        simBtn.style.top = 'auto';
        simBtn.style.bottom = '4px';
        simBtn.style.right = '11px';
        simBtn.style.left = 'auto';
      }
      return;
    }

    // 2. Mode Landscape: lampu indikator di pojok kiri bawah kartu Target Cicilan, tombol ON/OFF di pojok kanan bawah kartu Merah (#resultCard)
    if (dotsPill) {
      if (dotsPill.parentNode !== document.body) document.body.appendChild(dotsPill);
      dotsPill.style.position = 'fixed';
      dotsPill.style.top = 'auto';
      dotsPill.style.right = 'auto';
      if (leftCard) {
        var lRect = leftCard.getBoundingClientRect();
        if (lRect.width > 40 && lRect.height > 20) {
          dotsPill.style.left = Math.round(lRect.left + 12) + 'px';
          dotsPill.style.bottom = Math.round(window.innerHeight - lRect.bottom + 8) + 'px';
        }
      } else {
        dotsPill.style.left = '28px';
        dotsPill.style.bottom = '16px';
      }
    }

    if (simBtn) {
      if (simBtn.parentNode !== document.body) document.body.appendChild(simBtn);
      simBtn.style.position = 'fixed';
      simBtn.style.top = 'auto';
      simBtn.style.left = 'auto';
      if (rightPanel) {
        var rRect = rightPanel.getBoundingClientRect();
        if (rRect.width > 60 && rRect.height > 60) {
          simBtn.style.right = Math.round(window.innerWidth - rRect.right + 14) + 'px';
          simBtn.style.bottom = Math.round(window.innerHeight - rRect.bottom + 10) + 'px';
        }
      } else {
        simBtn.style.right = '32px';
        simBtn.style.bottom = '18px';
      }
    }
  }

  function ensureStatusBar() {
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    if (!dotsPill) {
      dotsPill = document.createElement('div');
      dotsPill.id = 'honda-ws-dots-pill';
      dotsPill.style.cssText = 'position:fixed;bottom:16px;left:28px;z-index:9997;display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border-radius:999px;background:rgba(241,245,249,0.96);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid #CBD5E1;box-shadow:0 2px 6px rgba(15,23,42,0.08);pointer-events:auto;';
      ['red:#FF3B30', 'yellow:#FFCC00', 'green:#34C759'].forEach(function (item) {
        var parts = item.split(':');
        var dot = document.createElement('span');
        dot.id = 'honda-dot-' + parts[0];
        dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:' + parts[1] + ';transition:all 0.22s ease;';
        dotsPill.appendChild(dot);
      });
      document.body.appendChild(dotsPill);
    }

    var toggleBtn = document.getElementById('honda-auto-sim-btn');
    if (!toggleBtn) {
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'honda-auto-sim-btn';
      toggleBtn.style.cssText = 'position:fixed;bottom:18px;right:32px;z-index:9997;min-width:40px;padding:2px 9px;border-radius:999px;font-size:9.5px;font-weight:800;letter-spacing:0.4px;cursor:pointer;border:1px solid rgba(255,255,255,0.45);box-shadow:0 2px 6px rgba(15,23,42,0.14);transition:transform 0.15s ease,background 0.2s ease,color 0.2s ease;';
      toggleBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setAutoSimEnabled(!autoSimEnabled);
      });
      document.body.appendChild(toggleBtn);
    }
    positionFloatingControls();
  }

  function renderStatusBar() {
    ensureStatusBar();
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    var dRed = document.getElementById('honda-dot-red');
    var dYellow = document.getElementById('honda-dot-yellow');
    var dGreen = document.getElementById('honda-dot-green');
    var btn = document.getElementById('honda-auto-sim-btn');
    var wsReady = ws && ws.readyState === 1;

    [dRed, dYellow, dGreen].forEach(function (d) {
      if (!d) return;
      d.style.opacity = '0.32';
      d.style.transform = 'scale(0.92)';
      d.style.boxShadow = 'none';
    });

    if (!wsReady && dRed) {
      dRed.style.opacity = '1'; dRed.style.transform = 'scale(1.16)'; dRed.style.boxShadow = '0 0 7px rgba(255,59,48,0.75)';
      if (dotsPill) dotsPill.title = 'WS Off';
    } else if (isLiveConnected && dGreen) {
      dGreen.style.opacity = '1'; dGreen.style.transform = 'scale(1.16)'; dGreen.style.boxShadow = '0 0 7px rgba(52,199,89,0.75)';
      if (dotsPill) dotsPill.title = 'Live Aktif';
    } else if (dYellow) {
      dYellow.style.opacity = '1'; dYellow.style.transform = 'scale(1.16)'; dYellow.style.boxShadow = '0 0 7px rgba(255,204,0,0.85)';
      if (dotsPill) dotsPill.title = 'Menunggu Live...';
    }

    if (btn) {
      btn.textContent = autoSimEnabled ? 'ON' : 'OFF';
      btn.style.background = autoSimEnabled ? '#34C759' : '#CBD5E1';
      btn.style.color = autoSimEnabled ? '#FFFFFF' : '#334155';
    }
    positionFloatingControls();
  }

  function triggerSimPopupOnce(user, comment) {
    if (typeof window.showHondaSimChat !== 'function' || !comment) return;
    var key = String(user || 'penonton').trim().toLowerCase() + '::' + String(comment).trim().toLowerCase();
    var now = Date.now();
    if (key === lastSimPopupKey && now - lastSimPopupAt < SIM_POPUP_DEDUP_MS) return;
    lastSimPopupKey = key;
    lastSimPopupAt = now;
    window.showHondaSimChat(user, comment);
  }

  function hasFreshContext(user) {
    var now = Date.now();
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var uCtx = userContextMap[uKey];
    if (uCtx && (now - uCtx.updatedAt) <= CONTEXT_TTL_MS && uCtx.motorName) return true;
    if ((now - globalContext.updatedAt) <= CONTEXT_TTL_MS && globalContext.motorName) return true;
    return false;
  }

  function mergeWithChatContext(parsed, user) {
    var now = Date.now();
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var uCtx = userContextMap[uKey];
    var freshUser = uCtx && (now - uCtx.updatedAt) <= CONTEXT_TTL_MS ? uCtx : null;
    var freshGlobal = (now - globalContext.updatedAt) <= CONTEXT_TTL_MS ? globalContext : null;

    if (parsed.motorName) {
      var snap = {
        motorName: parsed.motorName,
        tenor: parsed.tenor,
        dp: parsed.dp,
        cicilan: parsed.cicilan,
        updatedAt: now
      };
      userContextMap[uKey] = snap;
      globalContext = Object.assign({}, snap);
      return parsed;
    }

    if (parsed.hasSimIntent) {
      var source = (freshUser && freshUser.motorName) ? freshUser : ((freshGlobal && freshGlobal.motorName) ? freshGlobal : null);
      if (source) {
        parsed.motorName = source.motorName;
        if (parsed.tenor === null && source.tenor !== null) parsed.tenor = source.tenor;
        if (parsed.dp === null && parsed.cicilan === null && !parsed.dpMin && !parsed.askDp) {
          if (source.dp !== null) parsed.dp = source.dp;
          else if (source.cicilan !== null) parsed.cicilan = source.cicilan;
        }
        var updated = {
          motorName: parsed.motorName,
          tenor: parsed.tenor,
          dp: parsed.dpMin ? null : parsed.dp,
          cicilan: parsed.dpMin ? null : parsed.cicilan,
          updatedAt: now
        };
        userContextMap[uKey] = updated;
        globalContext = Object.assign({}, updated);
      } else {
        var activeEl = document.getElementById('motorName');
        if (activeEl) parsed.motorName = activeEl.textContent.trim();
      }
    }

    return parsed;
  }

  function getActiveTenorFromDom() {
    var activeChip = document.querySelector('#tenorChips .tenor-chip.is-active');
    if (activeChip && activeChip.dataset.tenor) {
      var t = parseInt(activeChip.dataset.tenor, 10);
      if (!isNaN(t) && t > 0) return t;
    }
    return 35;
  }

  function executeSimPipeline(text, user, intent) {
    if (!autoSimEnabled || !intent.motorName) return;
    installSetLiveSimulationGuard();
    lastExecAt = Date.now();

    var resolvedMotor = intent.motorName;
    var targetTenor = intent.tenor !== null ? intent.tenor : getActiveTenorFromDom();
    var dpTarget = intent.dp !== null ? intent.dp : null;
    var cicilanTarget = (intent.cicilan !== null && dpTarget === null) ? intent.cicilan : null;
    var isCashRequest = !!intent.isCash;

    activeSimGuard = {
      motorName: resolvedMotor,
      tenorBulan: targetTenor,
      dpTarget: dpTarget,
      cicilanTarget: cicilanTarget,
      isCashRequest: isCashRequest,
      expiresAt: Date.now() + GUARD_TTL_MS
    };

    var applied = false;
    if (typeof window.setLiveSimulation === 'function') {
      try {
        applied = !!window.setLiveSimulation(resolvedMotor, targetTenor, dpTarget, cicilanTarget, isCashRequest);
      } catch (err) {}
    }

    try {
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: {
          user: user || 'penonton',
          comment: text,
          motorName: resolvedMotor,
          intent: intent,
          autoApplied: applied
        }
      }));
    } catch (eEv) {}
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled || !window.VOICE_RULES) return;
    var hasCtx = hasFreshContext(user);
    var parsed = window.VOICE_RULES.parseQuery(text, hasCtx);
    var intent = mergeWithChatContext(parsed, user);
    if (!intent.hasSimIntent || !intent.motorName) return;

    var now = Date.now();
    var elapsed = now - lastExecAt;
    if (elapsed >= EXEC_COOLDOWN_MS) {
      clearTimeout(queuedDispatchTimer);
      executeSimPipeline(text, user, intent);
    } else {
      clearTimeout(queuedDispatchTimer);
      queuedDispatchTimer = setTimeout(function () {
        executeSimPipeline(text, user, intent);
      }, EXEC_COOLDOWN_MS - elapsed);
    }
  }

  function handleServerMessage(raw) {
    var msg = null;
    try { msg = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'live_event' && typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent(msg);
      try { window.dispatchEvent(new CustomEvent('honda:live-event', { detail: msg })); } catch (e) {}
      return;
    }
    if (msg.type === 'status') {
      isLiveConnected = !!msg.tiktokConnected;
      renderStatusBar();
      return;
    }
    if (msg.type === 'chat' && msg.comment) {
      var cleanComment = String(msg.comment).trim();
      if (!cleanComment) return;
      triggerSimPopupOnce(msg.user, cleanComment);
      dispatchCommentToSim(cleanComment, msg.user || 'penonton');
    }
  }

  function scheduleReconnect() {
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connectWS, RECONNECT_MS);
  }

  function connectWS() {
    clearTimeout(reconnectTimer);
    renderStatusBar();
    try { ws = new WebSocket(WS_URL); } catch (e) { scheduleReconnect(); return; }
    ws.onopen = function () { renderStatusBar(); };
    ws.onmessage = function (event) { handleServerMessage(event.data); };
    ws.onerror = function () { renderStatusBar(); };
    ws.onclose = function () { isLiveConnected = false; renderStatusBar(); scheduleReconnect(); };
  }

  window.setHondaAutoSim = setAutoSimEnabled;
  window.testHondaSimChat = function (sampleText, sampleUser) {
    var txt = sampleText || 'pcx cbs dp 10jt cicilan 3tahun';
    var usr = sampleUser || 'tester';
    triggerSimPopupOnce(usr, txt);
    dispatchCommentToSim(txt, usr);
  };
  window.testHondaLiveEvent = function (eventType, userName, count) {
    if (typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent({
        type: 'live_event',
        eventType: eventType || 'join',
        user: userName || 'kang_bandung',
        likeCount: count || 15
      });
    }
  };

  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      applyLayoutOnce(true);
      positionFloatingControls();
    }, 220);
  });

  window.addEventListener('resize', function () {
    var portrait = isPortraitMobile();
    if (portrait !== appliedPortraitState) {
      applyLayoutOnce(true);
    }
    positionFloatingControls();
  });

  function boot() {
    injectPortraitSafeLayoutStyles();
    applyLayoutOnce(true);
    installSetLiveSimulationGuard();
    bindManualInteractionRelease();
    renderStatusBar();
    connectWS();
  }

  injectPortraitSafeLayoutStyles();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.addEventListener('load', function () {
    applyLayoutOnce(true);
    positionFloatingControls();
  });
})();
