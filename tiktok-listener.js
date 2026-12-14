/* =========================================================
   tiktok-listener.js (1/6) — Setup & Zero-Flicker DOM Organizer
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
  var isOrganizing = false;

  var userContextMap = {};
  var globalContext = {
    motorTokens: [],
    variantTokens: [],
    tenor: null,
    dp: null,
    cicilan: null,
    updatedAt: 0
  };

  function isPortraitMobile() {
    return window.innerHeight > window.innerWidth && window.innerWidth <= 768;
  }

  function organizePortraitDOM() {
    if (isOrganizing) return;
    var mainEl = document.querySelector('.main');
    var headerEl = document.querySelector('.header');
    var stack = document.querySelector('.main .stack');
    var picker = document.getElementById('openPicker');
    var resultCard = document.getElementById('resultCard');
    var dpSlider = document.getElementById('dpSlider');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var tenorChips = document.getElementById('tenorChips');

    if (!stack || !picker || !resultCard) return;

    isOrganizing = true;
    try {
      /* Satukan header ke dalam .main saat portrait agar ikut merapat ke tengah */
      if (isPortraitMobile()) {
        if (headerEl && mainEl && headerEl.parentNode !== mainEl) {
          mainEl.insertBefore(headerEl, stack);
        }
      } else {
        if (headerEl && mainEl && headerEl.parentNode === mainEl) {
          document.body.insertBefore(headerEl, mainEl);
        }
      }

      var dpCard = dpSlider ? dpSlider.closest('.card') : null;
      var cicilanCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
      var tenorCard = tenorChips ? tenorChips.closest('.card') : null;

      if (dpCard && !dpCard.classList.contains('h-dp-card')) dpCard.classList.add('h-dp-card');
      if (cicilanCard && !cicilanCard.classList.contains('h-cicilan-card')) cicilanCard.classList.add('h-cicilan-card');
      if (tenorCard && !tenorCard.classList.contains('h-tenor-card')) tenorCard.classList.add('h-tenor-card');

      /* Tandai kotak putih kelengkapan & hapus tulisan gelap dealer bawah */
      var innerDivs = resultCard.querySelectorAll('div');
      for (var i = 0; i < innerDivs.length; i++) {
        var d = innerDivs[i];
        if (d.parentElement !== resultCard) continue;
        var txt = (d.textContent || '').toUpperCase();
        if (txt.indexOf('TERMASUK UNIT') !== -1 || txt.indexOf('WA 0851') !== -1) {
          d.classList.add('h-bonus-dealer-box');
        } else if (txt.trim() === 'DEALER HONDA BANDUNG') {
          d.classList.add('h-ghost-dealer-footer');
        }
      }

      /* Wadah bar tersendiri untuk Cek Promo, Rincian & Suara */
      var actionDock = document.getElementById('honda-portrait-action-dock');
      if (!actionDock) {
        actionDock = document.createElement('div');
        actionDock.id = 'honda-portrait-action-dock';
      }

      var allBtns = document.querySelectorAll('#resultCard button, #honda-portrait-action-dock button');
      var actionBtns = [];
      for (var b = 0; b < allBtns.length; b++) {
        var bt = (allBtns[b].textContent || '').toLowerCase();
        if (bt.indexOf('promo') !== -1 || bt.indexOf('rincian') !== -1 || bt.indexOf('suara') !== -1) {
          actionBtns.push(allBtns[b]);
        }
      }

      if (isPortraitMobile()) {
        for (var k = 0; k < actionBtns.length; k++) {
          var oldParent = actionBtns[k].parentElement;
          if (oldParent !== actionDock) {
            actionDock.appendChild(actionBtns[k]);
          }
          if (oldParent && oldParent !== resultCard && oldParent !== actionDock && oldParent.children.length === 0) {
            oldParent.style.display = 'none';
          }
        }

        var desiredOrder = [picker, resultCard, dpCard, cicilanCard, tenorCard];
        if (actionBtns.length > 0 || actionDock.children.length > 0) {
          desiredOrder.push(actionDock);
        }
        for (var idx = 0; idx < desiredOrder.length; idx++) {
          var el = desiredOrder[idx];
          if (el && stack.children[idx] !== el) {
            stack.appendChild(el);
          }
        }
      } else {
        if (actionDock.children.length > 0) {
          var origRow = resultCard.querySelector('.h-orig-action-row');
          if (!origRow) {
            origRow = document.createElement('div');
            origRow.className = 'h-orig-action-row';
            origRow.style.cssText = 'display:flex;gap:10px;width:100%;margin-top:8px;';
            resultCard.appendChild(origRow);
          }
          origRow.style.display = 'flex';
          while (actionDock.firstChild) {
            origRow.appendChild(actionDock.firstChild);
          }
        }
        if (actionDock.parentNode) actionDock.parentNode.removeChild(actionDock);

        var landOrder = [picker, dpCard, cicilanCard, tenorCard, resultCard];
        for (var lIdx = 0; lIdx < landOrder.length; lIdx++) {
          var lEl = landOrder[lIdx];
          if (lEl && stack.children[lIdx] !== lEl) {
            stack.appendChild(lEl);
          }
        }
      }
    } finally {
      isOrganizing = false;
    }
  }
  /* =========================================================
     tiktok-listener.js (2/6) — Center-Compact Portrait CSS
     ========================================================= */

  function injectPortraitSafeLayoutStyles() {
    if (document.getElementById('honda-portrait-safe-layout')) return;
    var style = document.createElement('style');
    style.id = 'honda-portrait-safe-layout';
    style.textContent = [
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  html, body {',
      '    min-height: 100vh !important;',
      '    height: 100dvh !important;',
      '    overflow: hidden !important;',
      '    padding: 0 !important;',
      '  }',
      '  /* Seluruh konten merapat di tengah layar; atas & bawah bebas untuk UI TikTok Live */',
      '  .main {',
      '    max-width: 100% !important;',
      '    height: 100dvh !important;',
      '    padding: 46px 12px 58px !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    justify-content: center !important;',
      '    gap: 6px !important;',
      '  }',
      '  /* Header ikut merapat tepat di atas kartu Tipe Motor */',
      '  .header {',
      '    width: 100% !important;',
      '    padding: 4px 4px 4px !important;',
      '    min-height: 40px !important;',
      '    display: flex !important;',
      '    align-items: center !important;',
      '    justify-content: space-between !important;',
      '    background: transparent !important;',
      '    border: none !important;',
      '    box-shadow: none !important;',
      '    position: relative !important;',
      '  }',
      '  .brand { gap: 8px !important; }',
      '  .brand-logo { width: 30px !important; height: 30px !important; border-radius: 9px !important; font-size: 13px !important; }',
      '  .brand-text strong { font-size: 13.5px !important; line-height: 1.15 !important; }',
      '  .brand-text span { font-size: 9.5px !important; margin-top: 1px !important; display: block !important; }',
      '  /* Tombol Terang/Gelap iOS sejajar dengan baris Simulasi Kredit */',
      '  .theme-toggle {',
      '    position: relative !important;',
      '    top: auto !important;',
      '    right: 84px !important;',
      '    width: 28px !important;',
      '    height: 28px !important;',
      '    border-radius: 999px !important;',
      '    background: rgba(120, 120, 128, 0.14) !important;',
      '    border: 1px solid rgba(120, 120, 128, 0.22) !important;',
      '    backdrop-filter: blur(14px) !important;',
      '    -webkit-backdrop-filter: blur(14px) !important;',
      '    z-index: 2147483639 !important;',
      '    flex-shrink: 0 !important;',
      '  }',
      '  .theme-toggle svg { width: 14px !important; height: 14px !important; }',
      '  /* Stack merapat kompak tanpa ruang kosong renggang */',
      '  .stack {',
      '    flex: 0 0 auto !important;',
      '    width: 100% !important;',
      '    display: grid !important;',
      '    grid-template-columns: 1fr 1fr !important;',
      '    gap: 6px !important;',
      '    align-content: center !important;',
      '  }',
      '  /* 1. Tipe Motor merapat tepat di atas Hasil Cicilan */',
      '  #openPicker {',
      '    grid-column: 1 / -1 !important;',
      '    grid-row: 1 !important;',
      '    position: relative !important;',
      '    padding: 8px 11px 26px !important;',
      '    border-radius: 14px !important;',
      '    gap: 9px !important;',
      '  }',
      '  .picker-emoji { width: 34px !important; height: 34px !important; border-radius: 9px !important; font-size: 17px !important; }',
      '  .picker-label { font-size: 8px !important; margin-bottom: 1px !important; }',
      '  .picker-name { font-size: 13px !important; }',
      '  .picker-price { font-size: 10px !important; margin-top: 1px !important; }',
      '  .picker-arrow { width: 20px !important; height: 20px !important; }',
      '  /* 2. Hasil Cicilan Compact */',
      '  #resultCard {',
      '    grid-column: 1 / -1 !important;',
      '    grid-row: 2 !important;',
      '    padding: 11px 13px !important;',
      '    border-radius: 17px !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    align-items: center !important;',
      '    justify-content: center !important;',
      '    text-align: center !important;',
      '  }',
      '  .result-label { font-size: 9px !important; letter-spacing: 0.8px !important; margin-bottom: 1px !important; text-align: center !important; width: 100% !important; }',
      '  .result-value { font-size: 30px !important; line-height: 1.05 !important; text-align: center !important; width: 100% !important; }',
      '  .result-value small { font-size: 13px !important; }',
      '  .result-sub, #resultSub { font-size: 11px !important; text-align: center !important; margin-top: 2px !important; }',
      '  .result-meta {',
      '    width: 100% !important;',
      '    margin-top: 6px !important;',
      '    padding-top: 5px !important;',
      '    display: flex !important;',
      '    justify-content: space-around !important;',
      '    text-align: center !important;',
      '  }',
      '  .result-meta strong { font-size: 11.5px !important; }',
      '  .result-meta span { font-size: 8.5px !important; }',
      '  #resultCard .h-bonus-dealer-box {',
      '    width: 100% !important;',
      '    margin-top: 6px !important;',
      '    padding: 5px 8px !important;',
      '    border-radius: 11px !important;',
      '  }',
      '  #resultCard .h-bonus-dealer-box * {',
      '    font-size: 8.5px !important;',
      '    line-height: 1.2 !important;',
      '  }',
      '  #resultCard .h-ghost-dealer-footer { display: none !important; }',
      '  /* 3. Slider DP & Cicilan merapat tepat di bawah Hasil Cicilan */',
      '  .h-dp-card { grid-column: 1 !important; grid-row: 3 !important; padding: 8px 9px !important; border-radius: 13px !important; }',
      '  .h-cicilan-card { grid-column: 2 !important; grid-row: 3 !important; padding: 8px 9px !important; border-radius: 13px !important; }',
      '  .h-dp-card .card-head, .h-cicilan-card .card-head { flex-direction: column !important; align-items: flex-start !important; gap: 1px !important; margin-bottom: 3px !important; }',
      '  .h-dp-card .card-label, .h-cicilan-card .card-label { font-size: 8px !important; }',
      '  .h-dp-card .card-sub, .h-cicilan-card .card-sub { display: none !important; }',
      '  .h-dp-card .card-value, .h-cicilan-card .card-value { font-size: 13px !important; text-align: left !important; }',
      '  .h-dp-card .slider, .h-cicilan-card .slider { margin: 3px 0 !important; height: 5px !important; }',
      '  .h-dp-card .slider::-webkit-slider-runnable-track, .h-cicilan-card .slider::-webkit-slider-runnable-track { height: 5px !important; }',
      '  .h-dp-card .slider::-webkit-slider-thumb, .h-cicilan-card .slider::-webkit-slider-thumb { width: 16px !important; height: 16px !important; margin-top: -5.5px !important; }',
      '  .h-dp-card .range-labels, .h-cicilan-card .range-labels { font-size: 8px !important; margin-top: 1px !important; }',
      '  /* 4. Tenor merapat tepat di bawah Slider */',
      '  .h-tenor-card { grid-column: 1 / -1 !important; grid-row: 4 !important; padding: 6px 8px !important; border-radius: 13px !important; }',
      '  .h-tenor-card .tenor-title { display: none !important; }',
      '  .h-tenor-card .tenor-chips { display: flex !important; gap: 5px !important; }',
      '  .h-tenor-card .tenor-chip { flex: 1 !important; padding: 5px 2px !important; border-radius: 9px !important; font-size: 11px !important; }',
      '  .h-tenor-card .tenor-chip span { font-size: 7.5px !important; }',
      '  /* 5. Bar Promo, Rincian & Suara kompak tepat di bawah Tenor */',
      '  #honda-portrait-action-dock {',
      '    grid-column: 1 / -1 !important;',
      '    grid-row: 5 !important;',
      '    display: flex !important;',
      '    align-items: center !important;',
      '    gap: 5px !important;',
      '    padding: 5px !important;',
      '    border-radius: 13px !important;',
      '    background: var(--surface) !important;',
      '    border: 1px solid var(--border-strong) !important;',
      '    box-shadow: var(--shadow-sm) !important;',
      '  }',
      '  #honda-portrait-action-dock button {',
      '    flex: 1 !important;',
      '    height: 30px !important;',
      '    padding: 0 6px !important;',
      '    border-radius: 9px !important;',
      '    background: rgba(120, 120, 128, 0.08) !important;',
      '    color: var(--text) !important;',
      '    border: 1px solid var(--border) !important;',
      '    font-size: 11px !important;',
      '    font-weight: 700 !important;',
      '    display: inline-flex !important;',
      '    align-items: center !important;',
      '    justify-content: center !important;',
      '    gap: 4px !important;',
      '  }',
      '  .disclaimer, #ctaBar { display: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  /* =========================================================
     tiktok-listener.js (3/6) — Status Bar & Header Pill Sync
     ========================================================= */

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

  function emitAutoSimState() {
    try {
      window.dispatchEvent(new CustomEvent('honda:auto-sim-toggle', { detail: { enabled: autoSimEnabled } }));
    } catch (e) {}
  }

  function setAutoSimEnabled(val) {
    autoSimEnabled = !!val;
    if (!autoSimEnabled) {
      clearTimeout(queuedDispatchTimer);
      clearSimGuard();
    }
    renderStatusBar();
    emitAutoSimState();
  }

  function syncAssistantPillWithHeader() {
    var headerEl = document.querySelector('.header');
    var allDivs = document.querySelectorAll('body > div');
    for (var i = 0; i < allDivs.length; i++) {
      var el = allDivs[i];
      if (!el.id && el.style && el.style.position === 'fixed' && el.offsetWidth >= 60 && el.offsetWidth <= 115 && el.offsetHeight >= 26 && el.offsetHeight <= 44) {
        if (isPortraitMobile() && headerEl) {
          var hRect = headerEl.getBoundingClientRect();
          if (hRect.height > 20) {
            el.style.top = Math.round(hRect.top + (hRect.height - el.offsetHeight) / 2) + 'px';
            el.style.right = '14px';
          }
        } else {
          el.style.top = '11px';
          el.style.right = '14px';
        }
        break;
      }
    }
  }

  function positionFloatingControls() {
    organizePortraitDOM();
    syncAssistantPillWithHeader();

    var dotsPill = document.getElementById('honda-ws-dots-pill');
    var simBtn = document.getElementById('honda-auto-sim-btn');
    var pickerCard = document.getElementById('openPicker');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var leftCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
    var rightPanel = document.getElementById('resultCard');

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
  /* =========================================================
     tiktok-listener.js (4/6) — Text Normalizer & Number Parser
     ========================================================= */

  function normalizeText(str) {
    var s = String(str || '').toLowerCase();
    s = s.replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9.\s%]/g, ' ');
    s = s
      .replace(/adeve|adp/g, 'adv')
      .replace(/staylo|stilo|stailo/g, 'stylo')
      .replace(/pisex|picek/g, 'pcx')
      .replace(/fario/g, 'vario')
      .replace(/skupi|skopi|scupi/g, 'scoopy')
      .replace(/jenio|geniyo/g, 'genio')
      .replace(/biat/g, 'beat')
      .replace(/delux\b|dlx/g, 'deluxe')
      .replace(/prestis/g, 'prestige')
      .replace(/stailis/g, 'stylish')
      .replace(/roadsing/g, 'roadsync')
      .replace(/angsrn|angs\b/g, 'angsuran')
      .replace(/ccl\b/g, 'cicil')
      .replace(/tnr\b/g, 'tenor')
      .replace(/sbrh|sabaraha/g, 'berapa')
      .replace(/stgh/g, 'setengah');

    s = s.replace(/(beat|vario|scoopy|genio|stylo|pcx|adv|cbr|crf|sonic|supra|revo|forza|verza|deluxe|street|prestige|stylish|fashion|energetic|roadsync|cbs|abs|iss|uangmuka|cicilan|cicil|nyicil|angsuran|perbulan|sebulan|budget|tenor|jangka|minimal|minim|terendah|berapa|cash|tunai|otr|juta|ribu|tahun|bulan|persen)/g, ' $1 ');
    s = s.replace(/(^|[^a-z])dp/g, '$1 dp ').replace(/dp(\d|min|brp|berapa|nya|awal|kecil|ringan|besar)/g, 'dp $1');
    s = s.replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2');
    s = s
      .replace(/(\d+)\s*(?:jt|juta)\s*(\d{3})\b/g, function (_, j, r) {
        return (parseInt(j, 10) + parseInt(r, 10) / 1000) + ' jt';
      })
      .replace(/(\d+)\s*(jt|juta)\s*setengah\b/g, '$1.5 $2')
      .replace(/(\d+)\s*(thn|tahun)\s*setengah\b/g, '$1.5 tahun')
      .replace(/\b(setahun|sataun)\s+setengah\b/g, '1.5 tahun')
      .replace(/\bsatu\s+setengah\s+(?:thn|tahun)\b/g, '1.5 tahun')
      .replace(/\bdua\s+setengah\s+(?:thn|tahun)\b/g, '2.5 tahun')
      .replace(/\btiga\s+setengah\s+(?:thn|tahun)\b/g, '3.5 tahun')
      .replace(/\bsetahun\b|\bsataun\b/g, '1 tahun')
      .replace(/\bsetengah\s+(?:thn|tahun)\b/g, '0.5 tahun')
      .replace(/\bsatu\b|\bsiji\b|\bhiji\b/g, '1')
      .replace(/\bdua\b/g, '2')
      .replace(/\btiga\b|\btilu\b/g, '3')
      .replace(/\bempat\b|\bopat\b/g, '4')
      .replace(/\blima\b/g, '5')
      .replace(/\benam\b|\bgenep\b/g, '6')
      .replace(/\s+/g, ' ').trim();
    return s;
  }

  function parseMoneyAmount(segment, allowBareDecimalDp) {
    if (!segment) return null;
    var mJt = segment.match(/(\d+(?:\.\d+)?)\s*(jt|juta)\b/);
    if (mJt) {
      var vJt = parseFloat(mJt[1]);
      if (!isNaN(vJt) && vJt > 0) return Math.round(vJt * 1000000);
    }
    var mRb = segment.match(/(\d+(?:\.\d+)?)\s*(rb|ribu|k)\b/);
    if (mRb) {
      var vRb = parseFloat(mRb[1]);
      if (!isNaN(vRb) && vRb > 0) return Math.round(vRb * 1000);
    }
    var mRaw = segment.match(/rp?\s*(\d[\d.]{4,})\b/);
    if (mRaw) {
      var vRaw = parseInt(mRaw[1].replace(/\./g, ''), 10);
      if (!isNaN(vRaw) && vRaw > 0) return vRaw;
    }
    var mPlain = segment.match(/\b(\d{3,4})\b/);
    if (mPlain) {
      var n = parseInt(mPlain[1], 10);
      var reserved = [11, 12, 17, 18, 23, 24, 29, 35, 36, 47, 48, 110, 125, 150, 160, 250];
      if (reserved.indexOf(n) === -1 && n >= 300 && n <= 4500) return n * 1000;
    }
    if (allowBareDecimalDp) {
      var mDec = segment.match(/\b(\d{1,2}\.\d)\b/);
      if (mDec) {
        var f = parseFloat(mDec[1]);
        if (!isNaN(f) && f >= 1.5 && f <= 25) return Math.round(f * 1000000);
      }
    }
    return null;
  }

  function parseTenorFromText(norm) {
    var mYear = norm.match(/\b(\d+(?:\.\d+)?)\s*(?:thn|tahun)\b/);
    if (mYear) {
      var yrs = parseFloat(mYear[1]);
      if (!isNaN(yrs) && yrs > 0 && yrs <= 6) return Math.round(yrs * 12);
    }
    var mExplicit = norm.match(/\b(?:tenor|jangka|lama)\b[^\d]{0,8}(\d{1,2})\b/);
    if (mExplicit) {
      var tExp = parseInt(mExplicit[1], 10);
      if (tExp > 0 && tExp <= 60) return tExp <= 5 ? tExp * 12 : tExp;
    }
    var mUnit = norm.match(/\b(\d{1,2})\s*(?:bln|bulan|x|kali)\b/);
    if (mUnit) {
      var tUnit = parseInt(mUnit[1], 10);
      if (tUnit >= 6 && tUnit <= 60) return tUnit;
    }
    var mBare = norm.match(/\b(11|17|23|29|35|47)\b/);
    if (mBare) return parseInt(mBare[1], 10);
    return null;
  }
  /* =========================================================
     tiktok-listener.js (5/6) — Intent Parser & Split Context
     ========================================================= */

  function parseQueryIntent(norm, hasActiveContext) {
    var intent = {
      motorTokens: [],
      variantTokens: [],
      dp: null,
      dpMin: false,
      askDp: false,
      cicilan: null,
      tenor: null,
      isCash: false,
      isFollowUpFragment: false,
      hasSimIntent: false
    };

    var motorMap = [
      { re: /\badv\b/, key: 'adv' },
      { re: /\bstylo\b/, key: 'stylo' },
      { re: /\bpcx\b/, key: 'pcx' },
      { re: /\bvario\b/, key: 'vario' },
      { re: /\bscoopy\b/, key: 'scoopy' },
      { re: /\bgenio\b/, key: 'genio' },
      { re: /\bbeat\b|\bbit\b|\bbet\b/, key: 'beat' },
      { re: /\bcbr\b/, key: 'cbr' },
      { re: /\bcrf\b/, key: 'crf' },
      { re: /\bcb\s*150\b|\bverza\b/, key: 'cb' },
      { re: /\bsonic\b/, key: 'sonic' },
      { re: /\bsupra\b|\bgtr\b/, key: 'supra' },
      { re: /\brevo\b/, key: 'revo' },
      { re: /\bforza\b/, key: 'forza' },
      { re: /\bem\s*1\b|\bicon\b|\bcuv\b/, key: 'em1' }
    ];

    for (var i = 0; i < motorMap.length; i++) {
      if (motorMap[i].re.test(norm)) {
        intent.motorTokens.push(motorMap[i].key);
        intent.hasSimIntent = true;
      }
    }

    ['160', '150', '125', '250', 'abs', 'cbs', 'roadsync', 'deluxe', 'prestige', 'stylish', 'fashion', 'energetic', 'street', 'iss'].forEach(function (vt) {
      if (new RegExp('\\b' + vt + '\\b').test(norm)) {
        intent.variantTokens.push(vt);
        intent.hasSimIntent = true;
      }
    });

    if (/\b(cash|tunai|otr)\b/.test(norm)) { intent.isCash = true; intent.hasSimIntent = true; }
    if (/\bdp\s*(minim|minimal|terendah|paling kecil|kecil|ringan|15\s*%|15\s*persen)\b/.test(norm)) { intent.dpMin = true; intent.hasSimIntent = true; }
    if (/\bdp\s*(berapa|brp|nya berapa)?\b/.test(norm) || /\b(berapa|brp)\s*dp\b/.test(norm) || /\buang muka\s*(berapa|brp)\b/.test(norm)) { intent.askDp = true; intent.hasSimIntent = true; }

    var mCicil = norm.match(/\b(?:cicilan|cicil|nyicil|angsuran|perbulan|per bulan|sebulan|budget)\b[^\d]{0,10}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mCicil) {
      var cVal = parseMoneyAmount(mCicil[1], false);
      if (cVal && cVal >= 250000) { intent.cicilan = cVal; intent.hasSimIntent = true; }
    } else if (/\b(?:cicilan|angsuran|perbulan|per bulan)\s*(?:berapa|brp)?\b/.test(norm)) {
      intent.hasSimIntent = true;
    }

    var mDp = norm.match(/\b(?:dp|uang muka)\b[^\d]{0,10}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mDp) {
      var dVal = parseMoneyAmount(mDp[1], true);
      if (dVal && dVal >= 100000) { intent.dp = dVal; intent.hasSimIntent = true; }
    } else if (!intent.cicilan) {
      var anyMoney = parseMoneyAmount(norm, hasActiveContext);
      if (anyMoney && anyMoney >= 300000) {
        if (anyMoney < 1450000 && !/\bdp\b/.test(norm)) intent.cicilan = anyMoney;
        else intent.dp = anyMoney;
        intent.hasSimIntent = true;
      }
    }

    var parsedTenor = parseTenorFromText(norm);
    if (parsedTenor !== null) { intent.tenor = parsedTenor; intent.hasSimIntent = true; }
    if (intent.hasSimIntent && intent.motorTokens.length === 0) intent.isFollowUpFragment = true;
    return intent;
  }

  function hasAnyFreshContext(user) {
    var now = Date.now();
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var uCtx = userContextMap[uKey];
    if (uCtx && (now - uCtx.updatedAt) <= CONTEXT_TTL_MS && uCtx.motorTokens.length > 0) return true;
    if ((now - globalContext.updatedAt) <= CONTEXT_TTL_MS && globalContext.motorTokens.length > 0) return true;
    return false;
  }

  function mergeWithSplitChatContext(intent, user) {
    var now = Date.now();
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var uCtx = userContextMap[uKey];
    var hasFreshUserCtx = uCtx && (now - uCtx.updatedAt) <= CONTEXT_TTL_MS;
    var hasFreshGlobalCtx = (now - globalContext.updatedAt) <= CONTEXT_TTL_MS;

    if (intent.motorTokens.length > 0) {
      var snapMotor = {
        motorTokens: intent.motorTokens.slice(),
        variantTokens: intent.variantTokens.slice(),
        tenor: intent.tenor,
        dp: intent.dp,
        cicilan: intent.cicilan,
        updatedAt: now
      };
      userContextMap[uKey] = snapMotor;
      globalContext = Object.assign({}, snapMotor);
      return intent;
    }

    if (intent.isFollowUpFragment) {
      var sourceCtx = (hasFreshUserCtx && uCtx.motorTokens.length > 0) ? uCtx : ((hasFreshGlobalCtx && globalContext.motorTokens.length > 0) ? globalContext : null);
      if (sourceCtx) {
        intent.motorTokens = sourceCtx.motorTokens.slice();
        if (intent.variantTokens.length === 0 && sourceCtx.variantTokens.length > 0) {
          intent.variantTokens = sourceCtx.variantTokens.slice();
        } else if (intent.variantTokens.length > 0 && sourceCtx.variantTokens.length > 0) {
          for (var i = 0; i < sourceCtx.variantTokens.length; i++) {
            if (intent.variantTokens.indexOf(sourceCtx.variantTokens[i]) === -1) {
              intent.variantTokens.push(sourceCtx.variantTokens[i]);
            }
          }
        }
        if (intent.tenor === null && sourceCtx.tenor !== null) intent.tenor = sourceCtx.tenor;
        if (intent.dp === null && intent.cicilan === null && !intent.dpMin && !intent.askDp) {
          if (sourceCtx.dp !== null) intent.dp = sourceCtx.dp;
          else if (sourceCtx.cicilan !== null) intent.cicilan = sourceCtx.cicilan;
        }
        var updatedSnap = {
          motorTokens: intent.motorTokens.slice(),
          variantTokens: intent.variantTokens.slice(),
          tenor: intent.tenor,
          dp: intent.dpMin ? null : intent.dp,
          cicilan: intent.dpMin ? null : intent.cicilan,
          updatedAt: now
        };
        userContextMap[uKey] = updatedSnap;
        globalContext = Object.assign({}, updatedSnap);
      }
    }

    if ((intent.askDp || intent.dpMin) && intent.dp === null && intent.cicilan === null) intent.dpMin = true;
    return intent;
  }
  /* =========================================================
     tiktok-listener.js (6/6) — Simulator Execution, WS & Boot
     ========================================================= */

  function getAllMotorKeys() {
    if (window.DATA_MOTOR && typeof window.DATA_MOTOR === 'object') return Object.keys(window.DATA_MOTOR);
    try { if (typeof DATA_MOTOR !== 'undefined' && DATA_MOTOR) return Object.keys(DATA_MOTOR); } catch (e) {}
    return [];
  }

  function resolveMotorKeyFromData(motorTokens, variantTokens) {
    var keys = getAllMotorKeys();
    var activeEl = document.getElementById('motorName');
    var activeName = activeEl ? activeEl.textContent.trim() : '';
    if (!motorTokens || !motorTokens.length) {
      return (activeName && keys.indexOf(activeName) !== -1) ? activeName : (keys[0] || activeName || null);
    }

    var baseToken = motorTokens[0];
    var bestKey = null;
    var bestScore = -999;

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var kNorm = normalizeText(k);
      if (kNorm.indexOf(baseToken) === -1) continue;
      var score = 20 - i * 0.01;
      for (var v = 0; v < variantTokens.length; v++) {
        score += (kNorm.indexOf(variantTokens[v]) !== -1) ? 14 : -5;
      }
      if (variantTokens.length === 0 && /\b(deluxe|street|abs|roadsync|prestige|stylish)\b/.test(kNorm)) score -= 3;
      if (score > bestScore) { bestScore = score; bestKey = k; }
    }
    return bestKey || activeName || keys[0] || null;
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
    if (!autoSimEnabled) return;
    installSetLiveSimulationGuard();
    lastExecAt = Date.now();

    var resolvedMotor = resolveMotorKeyFromData(intent.motorTokens, intent.variantTokens);
    var targetTenor = intent.tenor !== null ? intent.tenor : getActiveTenorFromDom();
    var dpTarget = intent.dp !== null ? intent.dp : null;
    var cicilanTarget = (intent.cicilan !== null && dpTarget === null) ? intent.cicilan : null;
    var isCashRequest = !!intent.isCash;

    if (resolvedMotor) {
      activeSimGuard = {
        motorName: resolvedMotor,
        tenorBulan: targetTenor,
        dpTarget: dpTarget,
        cicilanTarget: cicilanTarget,
        isCashRequest: isCashRequest,
        expiresAt: Date.now() + GUARD_TTL_MS
      };
    }

    var applied = false;
    if (resolvedMotor && typeof window.setLiveSimulation === 'function') {
      try {
        applied = !!window.setLiveSimulation(resolvedMotor, targetTenor, dpTarget, cicilanTarget, isCashRequest);
      } catch (err) {}
    }

    try {
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: { user: user || 'penonton', comment: text, motorName: resolvedMotor, intent: intent, autoApplied: applied }
      }));
    } catch (eEv) {}
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled) return;
    var hasCtx = hasAnyFreshContext(user);
    var norm = normalizeText(text);
    var parsed = parseQueryIntent(norm, hasCtx);
    var intent = mergeWithSplitChatContext(parsed, user);
    if (!intent.hasSimIntent) return;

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

  /* Pantau khusus sampai tombol Promo/Rincian/Suara terpasang di luar kartu merah, lalu berhenti (0% flicker) */
  function waitAndDockActionButtons() {
    var attempts = 0;
    var iv = setInterval(function () {
      attempts++;
      var dock = document.getElementById('honda-portrait-action-dock');
      var inResultBtns = document.querySelectorAll('#resultCard button');
      if (inResultBtns.length > 0) {
        organizePortraitDOM();
        positionFloatingControls();
      }
      if ((dock && dock.children.length >= 3) || attempts >= 25) {
        clearInterval(iv);
      }
    }, 200);
  }

  window.setHondaAutoSim = setAutoSimEnabled;
  window.testHondaSimChat = function (sampleText, sampleUser) {
    dispatchCommentToSim(sampleText || 'pcx cbs dp 10jt cicilan 3tahun', sampleUser || 'tester');
  };

  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      organizePortraitDOM();
      positionFloatingControls();
    }, 220);
  });

  window.addEventListener('resize', function () {
    if (lockRaf) cancelAnimationFrame(lockRaf);
    lockRaf = requestAnimationFrame(function () {
      organizePortraitDOM();
      positionFloatingControls();
    });
  });

  function boot() {
    injectPortraitSafeLayoutStyles();
    organizePortraitDOM();
    installSetLiveSimulationGuard();
    bindManualInteractionRelease();
    renderStatusBar();
    waitAndDockActionButtons();
    connectWS();
  }

  injectPortraitSafeLayoutStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.addEventListener('load', function () {
    organizePortraitDOM();
    positionFloatingControls();
    waitAndDockActionButtons();
  });
})();
