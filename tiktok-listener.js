/* =========================================================
   tiktok-listener.js — Parser Chat, WebSocket & Layout Responsif
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var CONTEXT_TTL_MS = 45000;
  var EXEC_COOLDOWN_MS = 650;

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var autoSimEnabled = true;
  var lastExecAt = 0;
  var queuedDispatchTimer = null;
  var appliedPortraitState = null;

  var userContextMap = {};
  var globalContext = { motorTokens: [], variantTokens: [], tenor: null, dp: null, cicilan: null, updatedAt: 0 };

  function isPortraitMobile() {
    return window.innerHeight > window.innerWidth && window.innerWidth <= 768;
  }

  function injectPortraitSafeLayoutStyles() {
    if (document.getElementById('honda-portrait-safe-layout')) return;
    var style = document.createElement('style');
    style.id = 'honda-portrait-safe-layout';
    style.textContent = [
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  html, body { min-height: 100vh !important; height: 100dvh !important; overflow: hidden !important; padding: 0 !important; }',
      '  .main { max-width: 100% !important; height: 100dvh !important; padding: 10px 12px 14px !important; display: flex !important; flex-direction: column !important; justify-content: flex-start !important; gap: 6px !important; }',
      '  .header { width: 100% !important; padding: 6px 10px 6px 12px !important; min-height: 44px !important; border-radius: 16px !important; display: flex !important; align-items: center !important; justify-content: space-between !important; position: relative !important; background: rgba(255,255,255,0.82) !important; backdrop-filter: blur(22px) saturate(180%) !important; -webkit-backdrop-filter: blur(22px) saturate(180%) !important; border: 0.5px solid rgba(0,0,0,0.08) !important; box-shadow: 0 2px 10px rgba(0,0,0,0.04) !important; }',
      '  [data-theme="dark"] .header { background: rgba(28,28,30,0.82) !important; border-color: rgba(255,255,255,0.12) !important; }',
      '  .brand { gap: 9px !important; }',
      '  .brand-logo { width: 30px !important; height: 30px !important; border-radius: 9px !important; font-size: 14px !important; box-shadow: 0 3px 10px rgba(230,0,18,0.28) !important; }',
      '  .brand-text strong { font-size: 13.5px !important; font-weight: 800 !important; letter-spacing: -0.02em !important; line-height: 1.15 !important; }',
      '  .brand-text span { font-size: 10px !important; font-weight: 600 !important; opacity: 0.8 !important; }',
      '  #honda-header-right-slot { display: inline-flex !important; align-items: center !important; justify-content: flex-end !important; gap: 8px !important; margin-right: 0 !important; flex-shrink: 0 !important; }',
      '  .theme-toggle { position: relative !important; width: 30px !important; height: 30px !important; border-radius: 999px !important; background: rgba(120,120,128,0.14) !important; border: 0.5px solid rgba(120,120,128,0.18) !important; }',
      '  .theme-toggle svg { width: 15px !important; height: 15px !important; }',
      '  .stack { width: 100% !important; display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 6px !important; }',
      '  #openPicker { grid-column: 1 / -1 !important; grid-row: 1 !important; position: relative !important; padding: 8px 11px 24px !important; border-radius: 14px !important; gap: 9px !important; }',
      '  .picker-emoji { width: 32px !important; height: 32px !important; border-radius: 9px !important; font-size: 16px !important; }',
      '  .picker-label { font-size: 8px !important; }',
      '  .picker-name { font-size: 13px !important; }',
      '  .picker-price { font-size: 10px !important; }',
      '  #resultCard { grid-column: 1 / -1 !important; grid-row: 2 !important; padding: 12px 14px 10px !important; border-radius: 18px !important; display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important; text-align: center !important; }',
      '  .result-label { font-size: 9px !important; letter-spacing: 0.8px !important; margin-bottom: 2px !important; width: 100% !important; text-align: center !important; }',
      '  .result-value { font-size: 32px !important; font-weight: 900 !important; line-height: 1.05 !important; width: 100% !important; text-align: center !important; }',
      '  .result-value small { font-size: 13px !important; }',
      '  .result-meta { width: 100% !important; margin-top: 6px !important; padding-top: 6px !important; display: flex !important; justify-content: space-around !important; }',
      '  .result-meta strong { font-size: 12.5px !important; }',
      '  .result-meta span { font-size: 8.5px !important; }',
      '  .h-dp-card, .h-cicilan-card { padding: 7px 9px !important; border-radius: 13px !important; }',
      '  .h-dp-card { grid-column: 1 !important; grid-row: 3 !important; }',
      '  .h-cicilan-card { grid-column: 2 !important; grid-row: 3 !important; }',
      '  .h-dp-card .card-head, .h-cicilan-card .card-head { flex-direction: column !important; align-items: flex-start !important; gap: 1px !important; margin-bottom: 3px !important; }',
      '  .h-dp-card .card-label, .h-cicilan-card .card-label { font-size: 8px !important; }',
      '  .h-dp-card .card-sub, .h-cicilan-card .card-sub { display: none !important; }',
      '  .h-dp-card .card-value, .h-cicilan-card .card-value { font-size: 12.5px !important; text-align: left !important; }',
      '  .h-dp-card .slider, .h-cicilan-card .slider { margin: 2px 0 !important; height: 5px !important; }',
      '  .h-dp-card .range-labels, .h-cicilan-card .range-labels { font-size: 8px !important; }',
      '  .h-tenor-card { grid-column: 1 / -1 !important; grid-row: 4 !important; padding: 6px 8px !important; border-radius: 13px !important; }',
      '  .h-tenor-card .tenor-title { display: none !important; }',
      '  .h-tenor-card .tenor-chips { display: flex !important; gap: 5px !important; }',
      '  .h-tenor-card .tenor-chip { flex: 1 !important; padding: 5px 2px !important; border-radius: 9px !important; font-size: 11px !important; }',
      '  .disclaimer, #ctaBar { display: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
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
      if (headerEl && mainEl && headerEl.parentNode === mainEl) {
        document.body.insertBefore(headerEl, mainEl);
      }
      stack.appendChild(picker);
      if (dpCard) stack.appendChild(dpCard);
      if (cicilanCard) stack.appendChild(cicilanCard);
      if (tenorCard) stack.appendChild(tenorCard);
      stack.appendChild(resultCard);
    }
  }

  function positionFloatingControls() {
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
        dotsPill.style.bottom = '5px';
        dotsPill.style.left = '11px';
        dotsPill.style.right = 'auto';
        dotsPill.style.top = 'auto';
      }
      if (simBtn) {
        if (simBtn.parentNode !== pickerCard) pickerCard.appendChild(simBtn);
        simBtn.style.position = 'absolute';
        simBtn.style.bottom = '4px';
        simBtn.style.right = '11px';
        simBtn.style.left = 'auto';
        simBtn.style.top = 'auto';
      }
      return;
    }

    var bottomLeftCard = leftCard || (document.getElementById('tenorChips') ? document.getElementById('tenorChips').closest('.card') : null);

    if (dotsPill) {
      if (dotsPill.parentNode !== document.body) document.body.appendChild(dotsPill);
      dotsPill.style.position = 'fixed';
      dotsPill.style.top = 'auto';
      dotsPill.style.right = 'auto';
      if (bottomLeftCard) {
        var lRect = bottomLeftCard.getBoundingClientRect();
        if (lRect.width > 40) {
          dotsPill.style.left = Math.round(lRect.left + 10) + 'px';
          dotsPill.style.bottom = Math.max(6, Math.round(window.innerHeight - lRect.bottom + 6)) + 'px';
        }
      }
    }

    if (simBtn) {
      if (simBtn.parentNode !== document.body) document.body.appendChild(simBtn);
      simBtn.style.position = 'fixed';
      simBtn.style.top = 'auto';
      simBtn.style.left = 'auto';
      if (rightPanel) {
        var rRect = rightPanel.getBoundingClientRect();
        if (rRect.width > 60) {
          simBtn.style.bottom = Math.max(8, Math.round(window.innerHeight - rRect.bottom + 8)) + 'px';
          simBtn.style.right = Math.max(10, Math.round(window.innerWidth - rRect.right + 10)) + 'px';
        }
      }
    }
  }

  function ensureStatusBar() {
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    if (!dotsPill) {
      dotsPill = document.createElement('div');
      dotsPill.id = 'honda-ws-dots-pill';
      dotsPill.style.cssText = 'position:fixed;bottom:14px;left:24px;z-index:9997;display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border-radius:999px;background:rgba(241,245,249,0.96);border:1px solid #CBD5E1;box-shadow:0 2px 6px rgba(15,23,42,0.08);';
      ['red:#FF3B30', 'yellow:#FFCC00', 'green:#34C759'].forEach(function (item) {
        var parts = item.split(':');
        var dot = document.createElement('span');
        dot.id = 'honda-dot-' + parts[0];
        dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:' + parts[1] + ';transition:all 0.2s ease;';
        dotsPill.appendChild(dot);
      });
      document.body.appendChild(dotsPill);
    }

    var toggleBtn = document.getElementById('honda-auto-sim-btn');
    if (!toggleBtn) {
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'honda-auto-sim-btn';
      toggleBtn.style.cssText = 'position:fixed;bottom:14px;right:24px;z-index:9997;min-width:38px;padding:2px 8px;border-radius:999px;font-size:9.5px;font-weight:800;cursor:pointer;border:1px solid rgba(255,255,255,0.45);box-shadow:0 2px 6px rgba(15,23,42,0.14);';
      toggleBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        autoSimEnabled = !autoSimEnabled;
        renderStatusBar();
      });
      document.body.appendChild(toggleBtn);
    }
    positionFloatingControls();
  }

  function renderStatusBar() {
    ensureStatusBar();
    var dRed = document.getElementById('honda-dot-red');
    var dYellow = document.getElementById('honda-dot-yellow');
    var dGreen = document.getElementById('honda-dot-green');
    var btn = document.getElementById('honda-auto-sim-btn');
    var wsReady = ws && ws.readyState === 1;

    [dRed, dYellow, dGreen].forEach(function (d) {
      if (!d) return;
      d.style.opacity = '0.32';
      d.style.transform = 'scale(0.92)';
    });
    if (!wsReady && dRed) { dRed.style.opacity = '1'; dRed.style.transform = 'scale(1.15)'; }
    else if (isLiveConnected && dGreen) { dGreen.style.opacity = '1'; dGreen.style.transform = 'scale(1.15)'; }
    else if (dYellow) { dYellow.style.opacity = '1'; dYellow.style.transform = 'scale(1.15)'; }

    if (btn) {
      btn.textContent = autoSimEnabled ? 'ON' : 'OFF';
      btn.style.background = autoSimEnabled ? '#34C759' : '#CBD5E1';
      btn.style.color = autoSimEnabled ? '#FFFFFF' : '#334155';
    }
    positionFloatingControls();
  }

  function getActiveMotorFallback() {
    if (typeof window.getLiveSimulationState === 'function') {
      var st = window.getLiveSimulationState();
      if (st && st.motorName) return st.motorName;
    }
    var activeName = (document.getElementById('motorName') && document.getElementById('motorName').textContent.trim()) || '';
    if (activeName && window.DATA_MOTOR && window.DATA_MOTOR[activeName]) return activeName;
    if (window.DATA_MOTOR) {
      var keys = Object.keys(window.DATA_MOTOR);
      if (keys.length) return keys[0];
    }
    return null;
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled) return;
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var now = Date.now();
    var fallbackMotor = getActiveMotorFallback();

    // Gunakan mesin NLU terpadu (voice-rules.js + voice-dictionary.js) agar kamus Indo-Inggris-Sunda 100% seragam
    var parsed = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
      ? window.VOICE_RULES.parseCommand(text, fallbackMotor)
      : null;

    if (!parsed) return;

    var motorName = parsed.motorName;
    var tenor = parsed.tenor;
    var dp = parsed.dp;
    var cicilan = parsed.cicilan;
    var isCash = parsed.isCash;

    if (motorName) {
      userContextMap[uKey] = { motorName: motorName, tenor: tenor, dp: dp, cicilan: cicilan, updatedAt: now };
      globalContext = Object.assign({}, userContextMap[uKey]);
    } else if (tenor !== null || dp !== null || cicilan !== null || isCash) {
      var ctx = (userContextMap[uKey] && now - userContextMap[uKey].updatedAt <= CONTEXT_TTL_MS)
        ? userContextMap[uKey]
        : ((now - globalContext.updatedAt <= CONTEXT_TTL_MS) ? globalContext : null);
      if (ctx && ctx.motorName) {
        motorName = ctx.motorName;
      } else {
        motorName = fallbackMotor;
      }
      if (ctx) {
        if (tenor === null) tenor = ctx.tenor;
        if (dp === null && cicilan === null && !isCash) {
          dp = ctx.dp;
          cicilan = ctx.cicilan;
        }
      }
      // Perbarui konteks agar pertanyaan lanjutan (misal "kalau 23 bulan?") memakai DP/cicilan terakhir
      var mergedCtx = {
        motorName: motorName,
        tenor: tenor,
        dp: dp !== null ? dp : (cicilan !== null ? null : (ctx ? ctx.dp : null)),
        cicilan: cicilan !== null ? cicilan : (dp !== null ? null : (ctx ? ctx.cicilan : null)),
        updatedAt: now
      };
      userContextMap[uKey] = mergedCtx;
      globalContext = Object.assign({}, mergedCtx);
    }

    if (!motorName && tenor === null && dp === null && cicilan === null && !isCash) return;
    var resolvedMotor = motorName || fallbackMotor;
    if (!resolvedMotor) return;

    var elapsed = now - lastExecAt;
    var runExec = function () {
      lastExecAt = Date.now();
      if (typeof window.setLiveSimulation === 'function') {
        window.setLiveSimulation(resolvedMotor, tenor, dp, cicilan, isCash);
      }
      try {
        window.dispatchEvent(new CustomEvent('honda:live-chat', {
          detail: { user: user || 'penonton', comment: text, motorName: resolvedMotor, intent: { dp: dp, cicilan: cicilan, tenor: tenor, isCash: isCash } }
        }));
      } catch (e) {}
    };

    clearTimeout(queuedDispatchTimer);
    if (elapsed >= EXEC_COOLDOWN_MS) runExec();
    else queuedDispatchTimer = setTimeout(runExec, EXEC_COOLDOWN_MS - elapsed);
  }

  function handleServerMessage(raw) {
    var msg = null;
    try { msg = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'live_event' && typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent(msg);
      return;
    }
    if (msg.type === 'status') {
      isLiveConnected = !!msg.tiktokConnected;
      renderStatusBar();
      return;
    }
    if (msg.type === 'chat' && msg.comment) {
      var c = String(msg.comment).trim();
      if (!c) return;
      if (typeof window.showHondaSimChat === 'function') window.showHondaSimChat(msg.user, c);
      dispatchCommentToSim(c, msg.user || 'penonton');
    }
  }

  function connectWS() {
    clearTimeout(reconnectTimer);
    renderStatusBar();
    try { ws = new WebSocket(WS_URL); } catch (e) { reconnectTimer = setTimeout(connectWS, RECONNECT_MS); return; }
    ws.onopen = function () { renderStatusBar(); };
    ws.onmessage = function (ev) { handleServerMessage(ev.data); };
    ws.onerror = function () { renderStatusBar(); };
    ws.onclose = function () { isLiveConnected = false; renderStatusBar(); reconnectTimer = setTimeout(connectWS, RECONNECT_MS); };
  }

  window.setHondaAutoSim = function (v) { autoSimEnabled = !!v; renderStatusBar(); };
  window.testHondaSimChat = function (sampleText, sampleUser) {
    var txt = sampleText || 'beat cbs dp 3jt tenor 35';
    var usr = sampleUser || 'tester';
    if (typeof window.showHondaSimChat === 'function') window.showHondaSimChat(usr, txt);
    dispatchCommentToSim(txt, usr);
  };

  window.addEventListener('orientationchange', function () {
    setTimeout(function () { applyLayoutOnce(true); positionFloatingControls(); }, 180);
  });
  window.addEventListener('resize', function () {
    var p = isPortraitMobile();
    if (p !== appliedPortraitState) { applyLayoutOnce(true); positionFloatingControls(); }
  });

  function boot() {
    injectPortraitSafeLayoutStyles();
    applyLayoutOnce(true);
    renderStatusBar();
    connectWS();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () { applyLayoutOnce(true); positionFloatingControls(); });
})();
