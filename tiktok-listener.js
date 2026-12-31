/* =========================================================
   tiktok-listener.js — Parser Chat, WebSocket & Layout Responsif
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var CONTEXT_TTL_MS = 180000;
  var EXEC_COOLDOWN_MS = 4500;
  var SPLIT_CHAT_PARTIAL_MS = 750;
  var SPLIT_CHAT_COMPLETE_MS = 450;
  var USER_DUP_COOLDOWN_MS = 22000;
  var USER_RATE_WINDOW_MS = 12000;
  var USER_RATE_MAX_MSGS = 2;
  var MAX_QUEUE_SIZE = 12;

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var autoSimEnabled = true;
  var lastExecAt = 0;
  var queueTimer = null;
  var simQueue = [];
  var appliedPortraitState = null;

  var userContextMap = {};
  var userPendingMap = {};
  var userSpamMap = {};
  var globalContext = { motorName: null, tenor: null, dp: null, cicilan: null, isCash: false, updatedAt: 0 };

  function dbgLog(type, data) {
    if (window.HondaDebugLog && typeof window.HondaDebugLog.record === 'function') {
      try { window.HondaDebugLog.record(type, data); } catch (e) {}
    }
  }
  function dbgSnapState() {
    if (typeof window.getLiveSimulationState !== 'function') return null;
    try {
      var st = window.getLiveSimulationState();
      return (window.HondaDebugLog && window.HondaDebugLog.trimState) ? window.HondaDebugLog.trimState(st) : st;
    } catch (e) { return null; }
  }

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
      '  .main { max-width: 100% !important; height: 100dvh !important; padding: calc(clamp(52px, 7.6dvh, 74px) + env(safe-area-inset-top)) 12px 10px !important; display: flex !important; flex-direction: column !important; justify-content: flex-start !important; gap: 5px !important; }',
      '  .header { width: 100% !important; padding: 5px 9px 5px 10px !important; min-height: 40px !important; border-radius: 14px !important; display: flex !important; align-items: center !important; justify-content: space-between !important; position: relative !important; background: rgba(255,255,255,0.86) !important; backdrop-filter: blur(22px) saturate(180%) !important; -webkit-backdrop-filter: blur(22px) saturate(180%) !important; border: 0.5px solid rgba(0,0,0,0.08) !important; box-shadow: 0 2px 10px rgba(0,0,0,0.04) !important; }',
      '  [data-theme="dark"] .header { background: rgba(28,28,30,0.86) !important; border-color: rgba(255,255,255,0.12) !important; }',
      '  .brand { gap: 8px !important; }',
      '  .brand-logo { width: 27px !important; height: 27px !important; border-radius: 8px !important; font-size: 13px !important; box-shadow: 0 3px 10px rgba(230,0,18,0.28) !important; }',
      '  .brand-text strong { font-size: 12.5px !important; font-weight: 800 !important; letter-spacing: -0.02em !important; line-height: 1.12 !important; }',
      '  .brand-text span { font-size: 9.5px !important; font-weight: 600 !important; opacity: 0.8 !important; }',
      '  #honda-header-right-slot { display: inline-flex !important; align-items: center !important; justify-content: flex-end !important; gap: 6px !important; margin-right: 0 !important; flex-shrink: 0 !important; }',
      '  .theme-toggle { position: relative !important; width: 27px !important; height: 27px !important; border-radius: 999px !important; background: rgba(120,120,128,0.14) !important; border: 0.5px solid rgba(120,120,128,0.18) !important; }',
      '  .theme-toggle svg { width: 14px !important; height: 14px !important; }',
      '  .stack { width: 100% !important; display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 5px !important; }',
      '  #openPicker { grid-column: 1 / -1 !important; grid-row: 1 !important; position: relative !important; padding: 6px 10px 21px !important; border-radius: 13px !important; gap: 8px !important; }',
      '  .picker-emoji { width: 29px !important; height: 29px !important; border-radius: 8px !important; font-size: 15px !important; }',
      '  .picker-label { font-size: 7.5px !important; }',
      '  .picker-name { font-size: 12.5px !important; }',
      '  .picker-price { font-size: 9.5px !important; }',
      '  #resultCard { grid-column: 1 / -1 !important; grid-row: 2 !important; padding: 9px 12px 8px !important; border-radius: 16px !important; display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important; text-align: center !important; }',
      '  .result-label { font-size: 8.5px !important; letter-spacing: 0.8px !important; margin-bottom: 1px !important; width: 100% !important; text-align: center !important; }',
      '  .result-value { font-size: 29px !important; font-weight: 900 !important; line-height: 1.03 !important; width: 100% !important; text-align: center !important; }',
      '  .result-value small { font-size: 12px !important; }',
      '  .result-meta { width: 100% !important; margin-top: 5px !important; padding-top: 4px !important; display: flex !important; justify-content: space-around !important; }',
      '  .result-meta strong { font-size: 12px !important; }',
      '  .result-meta span { font-size: 8px !important; }',
      '  .h-dp-card, .h-cicilan-card { padding: 6px 8px !important; border-radius: 12px !important; }',
      '  .h-dp-card { grid-column: 1 !important; grid-row: 3 !important; }',
      '  .h-cicilan-card { grid-column: 2 !important; grid-row: 3 !important; }',
      '  .h-dp-card .card-head, .h-cicilan-card .card-head { flex-direction: column !important; align-items: flex-start !important; gap: 0 !important; margin-bottom: 2px !important; }',
      '  .h-dp-card .card-label, .h-cicilan-card .card-label { font-size: 7.5px !important; }',
      '  .h-dp-card .card-sub, .h-cicilan-card .card-sub { display: none !important; }',
      '  .h-dp-card .card-value, .h-cicilan-card .card-value { font-size: 12px !important; text-align: left !important; }',
      '  .h-dp-card .slider, .h-cicilan-card .slider { margin: 1px 0 !important; height: 4px !important; }',
      '  .h-dp-card .range-labels, .h-cicilan-card .range-labels { font-size: 7.5px !important; }',
      '  .h-tenor-card { grid-column: 1 / -1 !important; grid-row: 4 !important; padding: 5px 7px !important; border-radius: 12px !important; }',
      '  .h-tenor-card .tenor-title { display: none !important; }',
      '  .h-tenor-card .tenor-chips { display: flex !important; gap: 4px !important; }',
      '  .h-tenor-card .tenor-chip { flex: 1 !important; padding: 4px 2px !important; border-radius: 8px !important; font-size: 10.5px !important; }',
      '  .disclaimer, #ctaBar { display: none !important; }',
      '}',
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  html, body { width: 100% !important; height: 100dvh !important; overflow: hidden !important; margin: 0 !important; padding: 0 !important; }',
      '  body { display: flex !important; align-items: center !important; justify-content: center !important; }',
      '  .main { height: 100dvh !important; width: 100% !important; max-width: min(94vw, 980px) !important; margin: 0 auto !important; padding: 14px max(18px, env(safe-area-inset-right)) 18px max(18px, env(safe-area-inset-left)) !important; display: flex !important; align-items: center !important; justify-content: center !important; }',
      '  .stack { width: 100% !important; max-height: calc(100dvh - 32px) !important; margin: 0 auto !important; align-content: center !important; }',
      '  #resultCard { max-height: calc(100dvh - 36px) !important; }',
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
          dotsPill.style.bottom = Math.max(4, Math.round(window.innerHeight - lRect.bottom - 18)) + 'px';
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
        dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:' + parts[1] + ';transition: transform 0.2s ease, opacity 0.2s ease, background-color 0.2s ease;';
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
    try { window.dispatchEvent(new CustomEvent('honda:ws-state', { detail: { connected: !!wsReady, tiktokConnected: !!(wsReady && isLiveConnected) } })); } catch (e) {}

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

  function isSpamOrDuplicate(uKey, text, now) {
    var norm = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!norm) return true;
    var rec = userSpamMap[uKey];
    if (!rec) {
      rec = { lastNorm: '', lastAt: 0, timestamps: [] };
      userSpamMap[uKey] = rec;
    }
    var dynDupMs = (window.__hondaIsLiveBusy && window.__hondaIsLiveBusy()) ? USER_DUP_COOLDOWN_MS : Math.min(USER_DUP_COOLDOWN_MS, 8000);
    if (rec.lastNorm === norm && (now - rec.lastAt) < dynDupMs) {
      dbgLog('dropped', { user: uKey, comment: String(text || '').trim(), reason: dynDupMs <= 8000 ? 'duplikat_8s' : 'duplikat_15s' });
      return true;
    }
    rec.timestamps = rec.timestamps.filter(function (ts) { return (now - ts) <= USER_RATE_WINDOW_MS; });
    if (rec.timestamps.length >= USER_RATE_MAX_MSGS) {
      dbgLog('dropped', { user: uKey, comment: String(text || '').trim(), reason: 'rate_limit' });
      return true;
    }
    rec.lastNorm = norm;
    rec.lastAt = now;
    rec.timestamps.push(now);
    return false;
  }

  function isSameSimPayload(a, b) {
    if (!a || !b) return false;
    return a.motorName === b.motorName &&
      a.tenor === b.tenor &&
      a.dp === b.dp &&
      a.cicilan === b.cicilan &&
      !!a.isCash === !!b.isCash;
  }

  var lastSpokenSimByUser = {};
  var SAME_USER_RESULT_SUPPRESS_MS = 90000;

  function processSimQueue() {
    clearTimeout(queueTimer);
    queueTimer = null;
    if (!autoSimEnabled) {
      simQueue.length = 0;
      return;
    }
    if (!simQueue.length) return;

    if (typeof window.__hondaIsTtsBusy === 'function' && window.__hondaIsTtsBusy()) {
      if (simQueue.length > 1) simQueue = [simQueue[simQueue.length - 1]];
      queueTimer = setTimeout(processSimQueue, 500);
      return;
    }
    var now = Date.now();
    var elapsed = now - lastExecAt;
    if (elapsed < EXEC_COOLDOWN_MS) {
      queueTimer = setTimeout(processSimQueue, EXEC_COOLDOWN_MS - elapsed);
      return;
    }

    var item = simQueue.shift();
    try { window.dispatchEvent(new CustomEvent('honda:queue-update', { detail: { servingUser: item.user || '', servingMotor: item.motorName || '', queueLength: simQueue.length } })); } catch (e) {}
    lastExecAt = Date.now();
    var beforeSim = dbgSnapState();
    if (typeof window.setLiveSimulation === 'function') {
      window.setLiveSimulation(item.motorName, item.tenor, item.dp, item.cicilan, item.isCash);
    }
    (function (snapItem, snapBefore) {
      setTimeout(function () {
        var afterSim = dbgSnapState();
        var changed = null;
        if (snapBefore && afterSim && window.HondaDebugLog && window.HondaDebugLog.sameState) {
          changed = !window.HondaDebugLog.sameState(snapBefore, afterSim);
        }
        dbgLog('sim', {
          user: snapItem.user,
          comment: snapItem.comment,
          merged: !!snapItem.merged,
          fragmentsCount: snapItem.fragmentsCount || 1,
          contextCarryover: !!snapItem.contextCarryover,
          requested: {
            motorName: snapItem.motorName,
            tenor: snapItem.tenor,
            dp: snapItem.dp,
            cicilan: snapItem.cicilan,
            isCash: !!snapItem.isCash
          },
          before: snapBefore,
          after: afterSim,
          changed: changed
        });
      }, 550);
    })(item, beforeSim);
    var uSpeakKey = String(item.user || '').toLowerCase().trim();
    var simResultKey = [item.motorName || '', item.tenor || '', item.dp || '', item.cicilan || '', item.isCash ? 1 : 0].join('|');
    var prevSpeakRec = uSpeakKey ? lastSpokenSimByUser[uSpeakKey] : null;
    var suppressRepeatSpeak = !!(prevSpeakRec && prevSpeakRec.key === simResultKey && (Date.now() - prevSpeakRec.at) < SAME_USER_RESULT_SUPPRESS_MS);
    if (suppressRepeatSpeak) {
      dbgLog('dropped', { user: item.user, comment: item.comment, reason: 'same_user_same_result_90s' });
    } else if (uSpeakKey) {
      lastSpokenSimByUser[uSpeakKey] = { key: simResultKey, at: Date.now() };
    }
    try {
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: {
          user: item.user,
          comment: item.comment,
          motorName: item.motorName,
          intent: { dp: item.dp, cicilan: item.cicilan, tenor: item.tenor, isCash: item.isCash, contextCarryover: !!item.contextCarryover, keepReplyToast: !!item.keepReplyToast, skipAutoSpeak: !!(item.skipAutoSpeak || suppressRepeatSpeak) }
        }
      }));
    } catch (e) {}

    if (simQueue.length) {
      queueTimer = setTimeout(processSimQueue, EXEC_COOLDOWN_MS);
    }
  }

  function enqueueSimItem(item) {
    if (!autoSimEnabled || !item || !item.motorName) return;
    if (simQueue.length && isSameSimPayload(simQueue[simQueue.length - 1], item)) {
      return;
    }
    if (simQueue.length >= MAX_QUEUE_SIZE) {
      simQueue.shift();
    }
    simQueue.push(item);
    try { window.dispatchEvent(new CustomEvent('honda:queue-update', { detail: { queueLength: simQueue.length } })); } catch (e) {}
    processSimQueue();
  }

  function getMotorFamily(name) {
    var s = String(name || '').toLowerCase();
    if (!s) return '';
    if (s.indexOf('scoopy') !== -1 || s.indexOf('scoppy') !== -1 || s.indexOf('scopi') !== -1) return 'scoopy';
    if (s.indexOf('beat') !== -1 || s.indexOf('biet') !== -1) return 'beat';
    if (/vario\s*125/.test(s)) return 'vario125';
    if (s.indexOf('vario') !== -1) return 'vario160';
    if (s.indexOf('stylo') !== -1) return 'stylo';
    if (s.indexOf('pcx') !== -1) return 'pcx';
    if (s.indexOf('adv') !== -1) return 'adv';
    if (s.indexOf('genio') !== -1) return 'genio';
    if (s.indexOf('cbr') !== -1) return 'cbr';
    if (s.indexOf('supra') !== -1) return 'supra';
    if (s.indexOf('revo') !== -1) return 'revo';
    if (s.indexOf('sonic') !== -1) return 'sonic';
    if (s.indexOf('verza') !== -1) return 'verza';
    return s.split(' ')[0];
  }

  function getContextMotorForUser(uKey, now) {
    var u = userContextMap[uKey];
    if (u && (now - u.updatedAt) <= CONTEXT_TTL_MS && u.motorName) return u.motorName;
    if ((now - globalContext.updatedAt) <= CONTEXT_TTL_MS && globalContext.motorName) return globalContext.motorName;
    return getActiveMotorFallback();
  }

  function dedupeAndCapComment(rawText) {
    var s = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    // Tolak angka acak/kode pesanan murni >= 7 digit
    if (/^\d{7,}$/.test(s.replace(/\s+/g, ''))) return '';
    // Lipat pengulangan frasa 2–6 kata dalam satu komentar (mis. spam copy-paste "vario gen 2 2022 vario gen 2 2022 ...")
    var words = s.split(' ');
    for (var n = 6; n >= 2; n--) {
      if (words.length >= n * 2) {
        var out = [];
        var i = 0;
        while (i < words.length) {
          var chunk = words.slice(i, i + n).join(' ').toLowerCase();
          out.push(words.slice(i, i + n).join(' '));
          var nextIdx = i + n;
          while (nextIdx + n <= words.length && words.slice(nextIdx, nextIdx + n).join(' ').toLowerCase() === chunk) {
            nextIdx += n;
          }
          i = nextIdx;
        }
        words = out.join(' ').split(' ');
      }
    }
    // Lipat pengulangan kata berurutan >= 2x (mis. "vario vario vario")
    var dedupWords = [];
    for (var wi = 0; wi < words.length; wi++) {
      var wl = words[wi].toLowerCase();
      if (dedupWords.length && dedupWords[dedupWords.length - 1].toLowerCase() === wl && wl.length > 1) {
        continue;
      }
      dedupWords.push(words[wi]);
    }
    s = dedupWords.join(' ').replace(/\s+/g, ' ').trim();
    // Batasi maksimal 120 karakter agar komentar panjang tidak mengacaukan parser & tampilan
    if (s.length > 120) {
      s = s.slice(0, 120);
      var lastSp = s.lastIndexOf(' ');
      if (lastSp > 60) s = s.slice(0, lastSp);
      s = s.trim();
    }
    return s;
  }
  window.__hondaCleanComment = dedupeAndCapComment;

  function sanitizeNegations(rawText) {
    var s = String(rawText || '');
    // Hapus klausa negatif ("bukan crf", "gak mau beat", "jangan vario", "tidak crf") sebelum pencocokan motor
    s = s.replace(/\b(bukan|gak\s*mau|ga\s*mau|nggak\s*mau|engga\s*mau|tidak\s*mau|jangan|slain|selain)\s+(?:motor\s+)?(?:honda\s+)?(?:all\s+new\s+|new\s+)?(beat|biet|beet|scoopy|scopi|skupi|vario|genio|stylo|stilo|pcx|pck|adv|forza|revo|supra|sonic|gtr|cbr|cb\s*150|cb150|crf|verza|em1|cuv|icon|monkey|dax)(?:\s*(?:110|125|150|160|250|cbs|abs|iss|evo|street|deluxe|roadsync))?\b/gi, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function detectNonCatalogBike(rawText) {
    var low = String(rawText || '').toLowerCase();
    var m = low.match(/\b(crf\s*450\s*[rlx]?|crf\s*1100\s*[a-z]?|africa\s*twin|cb\s*1000\s*r?|cb\s*650\s*r?|cb\s*500\s*[xf]?|cbr\s*600\s*r+|cbr\s*1000\s*r+|gold\s*wing|rebel\s*500|rebel\s*1100|kaisar|rubby?\s*250)\b/);
    if (!m) return null;
    return m[0].replace(/\s+/g, ' ').toUpperCase();
  }

  function detectNonMotorcycle(rawText) {
    var low = String(rawText || '').toLowerCase();
    var m = low.match(/\b(brio|mobilio|civic|hr[\s-]*v|cr[\s-]*v|br[\s-]*v|wr[\s-]*v|jazz|city\s*hatchback|accord|odyssey|freed|avanza|xenia|innova|pajero|fortuner|agya|ayla|calya|sigra|raize|rocky|xpander|ertiga|mobil)\b/);
    if (!m) return null;
    return m[0].replace(/\s+/g, ' ').toUpperCase();
  }

  function parseIdAmountToken(numStr, unitStr) {
    var n = parseFloat(String(numStr || '').replace(',', '.'));
    if (isNaN(n) || n <= 0) return null;
    var u = String(unitStr || '').toLowerCase();
    if (/^(jt|jta|juta|ht)$/.test(u)) return Math.round(n * 1000000);
    if (/^(rb|ribu|k)$/.test(u)) return Math.round(n * 1000);
    // Tanpa satuan: angka 0.5–15 pada konteks cicilan diasumsikan juta (mis. "cicilan 1.5")
    if (n < 20) return Math.round(n * 1000000);
    if (n >= 100 && n < 10000) return Math.round(n * 1000);
    return Math.round(n);
  }

  function fixLiveParsedIntent(rawText, parsed) {
    if (!parsed || typeof parsed !== 'object') return parsed;
    var s = String(rawText || '').toLowerCase();
    var out = Object.assign({}, parsed);

    // Fix 1a: "cicilan 2 tahun" / "angsuran 3 thn" / "cicilan 23 bulan" -> durasi TENOR, BUKAN nominal cicilan!
    var mCicDur = s.match(/\b(cicilan|angsuran|angs)\s*(?:nya|na|yg|yang|untuk|selama)?\s*(\d+)\s*(th|thn|tahun|bln|bulan|x|kali)\b/);
    if (mCicDur) {
      var durNum = Number(mCicDur[2]);
      var durUnit = mCicDur[3];
      var durNoMoney = !/\b(cicilan|angsuran|angs)\s*(?:nya|na|di|sekitar|max|maks)?\s*\d+(?:[.,]\d+)?\s*(jt|juta|rb|ribu|k)\b/.test(s);
      if (durNoMoney && out.cicilan && out.cicilan === durNum * 1000000) {
        out.cicilan = null;
      }
      if (/^(th|thn|tahun)$/.test(durUnit)) {
        var mappedT = durNum === 1 ? 11 : (durNum === 2 ? 23 : (durNum === 3 ? 35 : null));
        if (mappedT && (out.tenor === null || out.tenor === undefined || out.tenor === 35)) {
          out.tenor = mappedT;
          out.hasIntent = true;
        }
      } else if ([11, 12, 17, 18, 23, 24, 29, 30, 35, 36].indexOf(durNum) !== -1) {
        out.tenor = durNum;
        out.hasIntent = true;
      }
    }

    // Fix 1b: "cicilan 1.5 DP berapa ya" -> 1.5 adalah target cicilan, BUKAN DP!
    var mCic = s.match(/\b(cicilan|angsuran|angs)\s*(?:nya|na|di|sekitar|kurang\s*lebih|max|maks)?\s*(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)?\s*(?!th\b|thn\b|tahun\b|bln\b|bulan\b|x\b|kali\b)\b/);
    if (mCic && !/\b(cicilan|angsuran|angs)\s*(?:nya|na|di|sekitar|kurang\s*lebih|max|maks)?\s*\d+(?:[.,]\d+)?\s*(th|thn|tahun|bln|bulan|x|kali)\b/.test(s)) {
      var cicAmt = parseIdAmountToken(mCic[2], mCic[3]);
      var asksDp = /\bdp\s*(nya|na)?\s*(berapa|brp|sabaraha|sbrh|piro|\?)/.test(s) || /\b(berapa|brp|sabaraha)\s+dp\b/.test(s);
      if (cicAmt && cicAmt >= 300000 && cicAmt <= 15000000) {
        if (asksDp || out.dp === cicAmt || (out.cicilan === null && out.dp !== null)) {
          out.cicilan = cicAmt;
          if (asksDp || out.dp === cicAmt) out.dp = null;
          out.hasIntent = true;
        }
      }
    }

    // Fix 1b-typo (v537): Tangkap typo DP seperti "dp 5jta" atau "dp 10ht"
    if (out.dp === null || out.dp === undefined) {
      var mDpTypo = s.match(/\bdp\s*(?:nya|na|di|sekitar|min|minimal)?\s*(\d+(?:[.,]\d+)?)\s*(jta|jt|juta|ht|rb|ribu|k)\b/);
      if (mDpTypo) {
        var dpVal = parseIdAmountToken(mDpTypo[1], mDpTypo[2]);
        if (dpVal && dpVal >= 100000 && dpVal <= 50000000) {
          out.dp = dpVal;
          out.hasIntent = true;
        }
      }
    }

    // Fix 1b-cash (v537): Tangkap typo cash seperti "cesh", "cas", "kes", "chash"
    if (!out.isCash && /\b(cesh|chash|kash|cas|kes)\b/.test(s) && !/\b(ga|gak|nggak|engga|bukan|jangan|tanpa)\s*(cash|cesh|chash|kash|cas|kes|tunai)\b/.test(s)) {
      out.isCash = true;
      out.hasIntent = true;
    }

    // Fix 1c: Abaikan DP candaan / terlalu kecil (< Rp 100.000, mis. "dp 500 perak", "dp goceng")
    if (/\bdp\s*(?:se)?(?:goceng|ceban|gopek|seribu|500\s*perak|1000|1k|2k|5k|10k|500)\b/.test(s)) {
      out.dp = null;
    } else if (out.dp !== null && out.dp !== undefined && out.dp > 0 && out.dp < 100000) {
      out.dp = null;
    }

    // Fix 2: "ada yg 7 bulan lunas ga" -> jangan dianggap cash!
    if (/\b\d+\s*(bln|bulan)\s*lunas\b/.test(s) && !/\b(cash|tunai|kontan)\b/.test(s)) {
      out.isCash = false;
    }

    // Fix 3: "tenor 11th", "angs 17 ka", "23x", "29 kali", "35thn" -> baca sebagai tenor bulan
    if (!out.isCash && (out.tenor === null || out.tenor === undefined || out.tenor === 35)) {
      var mTenorCtx = s.match(/\b(?:tenor|angs(?:uran)?|cicil(?:an)?|kredit)\s*(?:yg|yang)?\s*(11|12|17|18|23|24|29|30|35|36)\s*(?:th|thn|tahun|bln|bulan|x|kali|ka)?\b/);
      var mTenorSuf = s.match(/\b(11|12|17|18|23|24|29|30|35|36)\s*(?:th|thn|bln|bulan|x|kali)\b/);
      var hitTenor = mTenorCtx ? Number(mTenorCtx[1]) : (mTenorSuf ? Number(mTenorSuf[1]) : null);
      if (hitTenor !== null && isFinite(hitTenor)) {
        out.tenor = hitTenor;
        out.hasIntent = true;
      }
    }

    // v548: HondaFastEngine (Rust-parity Levenshtein fuzzy + typo fallback)
    if (window.HondaFastEngine) {
      if (!out.motorName && window.HondaFastEngine.fuzzyMatchMotor) {
        var fm = window.HondaFastEngine.fuzzyMatchMotor(s);
        if (fm && fm.motor) { out.motorName = fm.motor; out.hasIntent = true; }
      }
      if ((out.dp === null || out.dp === undefined) && window.HondaFastEngine.parseDpTypo) {
        var dpt = window.HondaFastEngine.parseDpTypo(s);
        if (dpt && dpt >= 100000 && dpt <= 50000000) { out.dp = dpt; out.hasIntent = true; }
      }
      if (!out.isCash && window.HondaFastEngine.isCashTypo && window.HondaFastEngine.isCashTypo(s)) {
        out.isCash = true; out.hasIntent = true;
      }
    }
    return out;
  }

  function detectInfoTopic(text) {
    var low = String(text || '').toLowerCase()
      .replace(/[.,?!:;()\[\]"'\/\\-]+/g, ' ')
      .replace(/(.)\1{2,}/g, '$1$1')
      .replace(/\s+/g, ' ')
      .trim();
    if (!low) return null;

    var hasStylo = /\b(stylo|stilo|styllo|styloo)\b/.test(low);
    var hasMotorMention = /\b(beat|scoopy|vario|genio|stylo|pcx|adv|forza|revo|supra|sonic|gtr|cbr|cb\s*150|cb150|crf|verza|em1|cuv|icon|monkey|dax)\b/.test(low);
    var hasPriceQ = /\b(sabaraha|sbrh|berapa|brp|harganya|harga|cicilan|cicilannya|angsuran|dp\s*na|dpnya|minimal\s*dp|dp\s*min|dp\s*paling|paling\s*murah|dibawah\s*1\s*jt|dibawah\s*1\s*juta|di\s*bawah\s*1\s*juta|di\s*bawah\s*1\s*jt|kurang\s*dari\s*1\s*jt|murah)\b/.test(low);

    var hasStnk = /\b(stnk|bpkb|plat|nopol|samsat|surat\s*surat|faktur)(?:nya|na)?\b/.test(low) || /\b(plat\s*sementara|plat\s*putih)\b/.test(low);
    var hasGaransi = /\b(garansi|warranty|kpb|servis|service)(?:nya|na)?\b/.test(low) || /\b(servis\s*gratis|gratis\s*servis|service\s*gratis|gratis\s*service|oli\s*gratis|gratis\s*oli)(?:nya|na)?\b/.test(low);
    var hasVarianBeda = /\b(bedanya|beda\s*apa|perbedaan|vs|lebih\s*bagus|bagusan|mending\s*mana)\b/.test(low);
    var hasKreditDetail = /\b(asuransi|pelunasan|dipercepat|denda|telat|booking\s*fee|tanda\s*jadi|dp\s*0|tanpa\s*dp|nol\s*dp|nego\s*dp|bisa\s*nego|cod|bayar\s*di\s*rumah|bayar\s*dirumah|bca|mandiri|bri|bni|transfer|tahun\s*berapa|unit\s*tahun|rakitan|umur\s*minimal|usia\s*minimal|atas\s*nama|orang\s*tua|ortu|ngontrak|kontrakan|kos|ngekos|kost)\b/.test(low);
    var hasTukarTambah = /\b(tukar tambah|tukertambah|tuker tambah|tukertmbh|tkr tmbh|tkr tambah|trade\s*in|tradein|tt|over kredit|oper kredit|motor lama)\b/.test(low);
    var hasBandungRaya = /\b(cileunyi|cibiru|soreang|banjaran|rancaekek|majalaya|dayeuhkolot|bojongsoang|margahayu|katapang|baleendah|cicalengka|lembang|padalarang|ngamprah|batujajar|cimahi|ujungberung|ujung\s*berung|arcamanik|antapani|buahbatu|buah\s*batu|kopo|cicaheum|dago|pasteur|kbb|bandung\s*barat|kab\s*bandung|kabupaten\s*bandung)\b/.test(low);
    var hasOuterJabar = /\b(garut|sumedang|smd|subang|tasik|tasikmalaya|cianjur|majalengka|cirebon|indramayu|kuningan|purwakarta|karawang|bogor|bekasi|depok|sukabumi|banjar|pangandaran)\b/.test(low);
    var hasOngkir = /\b(ongkir|ongkr|gratis ongkir|grts ongkir|free ongkir|biaya kirim|pengiriman|kirim|ongkos kirim)(?:nya|na)?\b/.test(low) || /\b(kirim ke|kirim ka|tiasa kirim|bisa kirim|dianter|diantar)\b/.test(low);
    var hasBareArea = /\b(area|cakupan|jangkauan|area\s*cover|cover\s*area)\b/.test(low);
    var hasAreaKtp = /\b(ktp luar|luar kota|luar bandung|luar bdg|luar jabar|luar provinsi|luar pulau|luar daerah|jateng|jawa\s*tengah|jatim|jawa\s*timur|beda alamat|beda domisili|cover area|area cover|jabar|jawa barat)\b/.test(low);
    var hasProses = /\b(proses|prss|pross|slik|slk|survei|survey|srvy|surve|surpey|acc|approve|aproval|pengajuan|cair|kirim|pengiriman)(?:nya|na)?\b/.test(low) || /\b(berapa lama|sabaraha poe|sabaraha lami|kapan dianter|kapan dikirim|bi checking|bichecking|bi cek|kol\s*[1-5]?|lolos|ditolak|reject)\b/.test(low);
    var hasLeasing = /\b(leasing|lising|lizing|leas|finance|financing|pembiayaan|multifinance|multi\s*finance|lembaga\s*pembiayaan|fif|fifgroup|oto|oto\s*multiartha|adira|adira\s*finance|bca|bca\s*multifinance|bcamf|mega|mega\s*central|mcf|maf)(?:nya|na)?\b/.test(low) || /\b(pakai|pake|lewat|via|rekanan|mitra|kerja\s*sama|kerjasama|cicil\s*lewat|kredit\s*lewat|ngajuin\s*lewat|ajukan\s*lewat)\s*(leasing|lising|lizing|bank|finance|pembiayaan|fif|oto|adira|bca|mega)\b/.test(low) || /\b(bank|leasing|lising|lizing|finance)\s*(apa|naon|mana|saja|aja)\b/.test(low);
    var hasStrongSyarat = /\b(syarat|syarat2|syarat-syarat|syrt|syart|sarat|sarat2|persyaratan|persyaratana|persaratan|berkas|dokumen|prosedur|ktp|kartu keluarga|slip gaji|perlu apa|butuh apa|bawa apa|apa aja syarat|apa saja syarat|syarat kredit|syarat pengajuan|cara kredit|cara pengajuan|cara ngajuin|cara ajukan)\b/.test(low);
    var hasSyarat = hasStrongSyarat || /\b(ngajuin|ajukan|pengajuan)(?:nya|na)?\b/.test(low) || (/\bkk\b/.test(low) && !/\b(lokasi|loksai|lok|alamat|almt|showroom|dealer|deler|dimana|di mana|dimna|dmna|dmn|mna|mana|halo|hai|pagi|siang|sore|malam|berapa|brp|cicilan|dp|ready|stok|inden|indent|harga)\b/.test(low));
    var hasStokWarna = /\b(ready|redi|redy|rdy|stok|stock|unit|kosong|indent|inden|indn|indenan|warna|wrn|wrna|kelir|doff|dop|matte|glossy|glosy)(?:nya|na)?\b/.test(low) || /\b(ada\s*(unit|ga+|gak|nggak|engga|kah|teu)|aya\s*(teu|warna)|warna\s+naon)\b/.test(low) || (hasStylo && /\baya\b/.test(low));
    var hasAlamat = /\b(alamat|almt|lokasi|loksai|lok|loc|location|tempat|tempatt|posisi|domisili|daerah|wilayah|showroom|shoroom|showrom|sorum|sorom|dealer|deler|diler|deeler|delear|dialer|toko|kantor|cabang|patokan|titik|cibiru|cinunuk|jam operasional)(?:nya|na)?\b/.test(low) || /\b(dimana|di mana|dimna|dmna|dmana|dmn|palih mana|beulah mana|belah mana|ti mana|buka jam|maps|map|gmaps|google maps|shareloc|sharelock|share loc|serlok|bisa mampir|datang langsung|mampir langsung|bandung mana|bdg mana|cimahi mana|daerah mana|sebelah mana|deket mana|dekat mana)\b/.test(low) ||
      /\b(deler|dealer|diler|deeler|lokasi|loksai|alamat|almt|showroom|sorum|daerah|wilayah|kota|bandung|bdg|cabang|toko|kantor|posisi|posisinya|eta)\s+(?:mna|mana|dimna|dmna|dmn)\b/.test(low) ||
      /\bmana\s+(deler|dealer|diler|lokasi|alamat|showroom|tokonya|kantornya|cabangnya|lokasinya|alamatnya|a|aa|kang|teh|min|kak|bang|bro|bos)\b/.test(low);
    var hasWa = /\b(wa|w a|wea|we a|wasap|wesap|watsap|watsapp|whatsap|whatsapp|whatspp|watshap|whatapp|nowa|nomer|nomor|kontak|contact|cp|sales|marketing|admin|cs|pesan|pesen|order)(?:nya|na)?\b/.test(low) || /\b(no wa|nomer wa|nomor wa|no hp|nohp|hape|hp|telp|tlp|telepon|hubungi|japri|dm|pm|inbox|chat kemana|cara pesan|cara pesen|cara order|link bio|minta no|minta nomor|minta nomer|minta wa|aya wa|aya no wa|ada wa|ada no wa|kasih wa|kirim wa|bagi wa|spil wa|spill wa)\b/.test(low);
    var hasPromo = /\b(promo|diskon|discount|potongan|cashback|bonus|hadiah|kelengkapan|helm|jas hujan|toolkit|cairan ban|cover plat|dapet\s*apa|dapat\s*apa|dapetnya|dapatnya)(?:nya|na)?\b/.test(low);
    var hasGreeting = /\b(halo|hallo|hello|hai|hei|assalamualaikum|asalamualaikum|salam|punten|permisi|selamat pagi|selamat siang|selamat sore|selamat malam|pagi|siang|sore|malam|hadir|nyimak|absen|keren|mantap|bagus|cakep|gacor|rame|semangat|sukses|izin)\b/.test(low);

    if (hasWa && hasAlamat) {
      return { topic: 'alamat', icon: '📍', text: 'Daya Motor Cibiru · 3P8C+5J · WA: 0851-5507-0692' };
    }
    if (hasTukarTambah) {
      return { topic: 'tukar_tambah', icon: '🔄', text: 'Terima tukar tambah · Kirim STNK, BPKB, unit & KM (link di bio)' };
    }
    if (hasStnk) {
      return { topic: 'stnk', icon: '📄', text: 'Info estimasi STNK, BPKB & plat bisa cek langsung via WA di link bio ya' };
    }
    if (hasGaransi) {
      return { topic: 'garansi', icon: '🛡️', text: 'Garansi & jadwal servis gratis lengkap dikonfirmasi via WA di link bio' };
    }
    if (hasVarianBeda) {
      return { topic: 'varian', icon: '⚖️', text: 'Mau bandingin fitur & selisih cicilan varian? Cek di WA link bio ya' };
    }
    if (hasStokWarna) {
      return hasStylo
        ? { topic: 'stok', icon: '⏳', text: 'Stylo inden 3–7 minggu · Cek estimasi, klik link di bio (WA)' }
        : { topic: 'stok', icon: '✅', text: 'Stok & warna rata-rata ready (Stylo inden 3–7 minggu) · Cek di bio' };
    }
    if (hasOuterJabar) {
      return { topic: 'area', icon: '🗺️', text: 'Area Jabar bisa dibantu (ada ketentuan luar Bandung Raya) · Cek link bio' };
    }
    if (hasBandungRaya && !/\b(mampir|datang\s*langsung|showroom|dealer|deler|alamat|lokasi|maps|gmaps|shareloc|sharelock|patokan)\b/.test(low)) {
      return { topic: 'ongkir', icon: '🚚', text: 'Masuk Bandung Raya Kak, free ongkir! Cek stok & DP di link bio' };
    }
    if (hasOngkir) {
      return { topic: 'ongkir', icon: '🚚', text: 'Free ongkir Bandung Raya · Info luar area, klik link di bio' };
    }
    if (hasAreaKtp || (hasBareArea && !hasProses && !hasAlamat)) {
      return { topic: 'area', icon: '🗺️', text: 'Area Jabar: Bdg Kota, Kab. Bdg & KBB · Cek di link bio (WA)' };
    }
    if (hasKreditDetail) {
      return { topic: 'kredit_detail', icon: '💬', text: 'Detail DP, booking, pembayaran & domisili dicek lewat WA di link bio ya' };
    }
    if (hasProses) {
      return { topic: 'proses', icon: '⚡', text: 'Proses 1–2 hari · Cek SLIK & survei · Ajukan lewat link di bio' };
    }
    if (hasLeasing) {
      return { topic: 'leasing', icon: '🏦', text: 'Leasing resmi: FIF, OTO, Adira, BCA & Mega · Cek via WA link bio' };
    }
    if (hasAlamat && !hasStrongSyarat) {
      return { topic: 'alamat', icon: '📍', text: 'Daya Motor Cibiru · Bandung Kota, Kab. Bdg & KBB · Free ongkir' };
    }
    if (hasSyarat) {
      return { topic: 'syarat', icon: '📋', text: 'Syarat: KTP & KK · Kirim berkas via WA di link bio' };
    }
    if (hasAlamat) {
      return { topic: 'alamat', icon: '📍', text: 'Bandung Kota, Kab. Bandung & KBB · Free ongkir Bandung Raya' };
    }
    if (hasWa) {
      return { topic: 'wa', icon: '💬', text: 'WA Dion: 0851-5507-0692 · Klik link di bio untuk chat langsung' };
    }
    if (/\bnik\s*(tahun\s*kemaren|tahun\s*kemarin|lama|2023|2024|2025)\b/.test(low)) {
      return { topic: 'nik_lama', icon: '📅', text: 'Di dealer kami unit baru NIK 2026 · Untuk cek ketersediaan unit lain silakan WA di bio' };
    }
    if (hasPromo) {
      return { topic: 'promo', icon: '🎁', text: 'Bonus: helm, jas hujan, toolkit, cairan ban & cover plat' };
    }
    // Jika menyebut motor atau tanya harga ("punten aa, beat sabaraha?" / "dp na sabaraha?"), arahkan ke info harga/simulasi
    if (hasMotorMention || hasPriceQ) {
      return { topic: 'harga', icon: '🧮', text: 'Cek angka DP & cicilan terbaru di simulasi layar · WA di link bio ya' };
    }
    if (hasGreeting) {
      return { topic: 'greet', icon: '👋', text: 'Halo! Mau cek cicilan motor apa?' };
    }
    if (/\b(led\s*old|old\s*20\d{2}|vario\s*old|beat\s*old|scoopy\s*old|motor\s*bekas|unit\s*bekas|seken|second)\b/.test(low)) {
      return { topic: 'used_unit', icon: 'ℹ️', text: 'Di sini fokus unit baru Honda ya kak. Untuk tukar tambah atau cek unit baru sejenis, silakan langsung Chat WA.' };
    }
    return null;
  }
  window.hondaAiClassify = function (commentText) {
    var q = String(commentText || '').trim();
    if (!q || typeof fetch !== 'function') return Promise.resolve(null);
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctrl) try { ctrl.abort(); } catch (e) {} }, 2500);
    return fetch('http://127.0.0.1:8081/classify?q=' + encodeURIComponent(q), ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(function (r) { clearTimeout(tm); return r.ok ? r.json() : null; })
      .then(function (j) { return (j && j.ok) ? j : null; })
      .catch(function () { clearTimeout(tm); return null; });
  };
  window.hondaAiAsk = function (question, motorHint) {
    var q = String(question || '').trim();
    if (!q || typeof fetch !== 'function') return Promise.resolve(null);
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctrl) try { ctrl.abort(); } catch (e) {} }, 5000);
    var url = 'http://127.0.0.1:8081/ask?q=' + encodeURIComponent(q) + (motorHint ? '&motor=' + encodeURIComponent(String(motorHint)) : '');
    return fetch(url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(function (r) { clearTimeout(tm); return r.ok ? r.json() : null; })
      .then(function (j) { return (j && j.ok && j.answer) ? j : null; })
      .catch(function () { clearTimeout(tm); return null; });
  };
  window.detectHondaInfoTopic = detectInfoTopic;

  function flushUserPending(uKey) {
    var pending = userPendingMap[uKey];
    if (!pending) return;
    clearTimeout(pending.timer);
    var fragmentsCount = pending.fragments.length;
    var combinedText = dedupeAndCapComment(pending.fragments.join(' '));
    var displayUser = pending.user;
    delete userPendingMap[uKey];

    if (!autoSimEnabled || !combinedText) return;
    var nonMoto = detectNonMotorcycle(combinedText);
    if (nonMoto) {
      dbgLog('info', { user: displayUser, comment: combinedText, topic: 'non_motorcycle', item: nonMoto });
      try {
        window.dispatchEvent(new CustomEvent('honda:live-info', {
          detail: { topic: 'non_motorcycle', icon: 'ℹ️', text: 'Di sini khusus sepeda motor Honda ya kak, belum melayani ' + nonMoto, user: displayUser, comment: combinedText, motorName: getActiveMotorFallback() || '' }
        }));
      } catch (eNm) {}
      return;
    }
    var nonCat = detectNonCatalogBike(combinedText);
    if (nonCat) {
      dbgLog('info', { user: displayUser, comment: combinedText, topic: 'non_catalog', bike: nonCat });
      try {
        window.dispatchEvent(new CustomEvent('honda:live-info', {
          detail: { topic: 'non_catalog', icon: 'ℹ️', text: nonCat + ' belum tersedia di dealer reguler kami (fokus unit matic & CRF150L/CBR250RR)', user: displayUser, comment: combinedText, motorName: getActiveMotorFallback() || '' }
        }));
      } catch (eNc) {}
      return;
    }
    var now = Date.now();
    var fallbackMotor = getContextMotorForUser(uKey, now);
    var parseText = sanitizeNegations(combinedText);
    var parsed = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
      ? fixLiveParsedIntent(parseText, window.VOICE_RULES.parseCommand(parseText, fallbackMotor))
      : null;

    var infoTopic = detectInfoTopic(combinedText);
    var hasSimIntent = !!(parsed && parsed.hasIntent);
    var hasNumericOrCash = !!(parsed && (parsed.dp !== null || parsed.cicilan !== null || parsed.tenor !== null || parsed.isCash));
    var isInfoWithoutNumbers = !!(infoTopic && infoTopic.topic !== 'greet' && infoTopic.topic !== 'harga' && !hasNumericOrCash);
    var infoMotorName = (parsed && (parsed.motorName || parsed.resolvedMotorName)) || fallbackMotor || '';
    if (infoTopic && (!hasSimIntent || infoTopic.topic === 'wa' || infoTopic.topic === 'alamat' || infoTopic.topic === 'syarat' || infoTopic.topic === 'stok' || infoTopic.topic === 'tukar_tambah' || infoTopic.topic === 'ongkir' || infoTopic.topic === 'area' || infoTopic.topic === 'proses' || infoTopic.topic === 'promo' || infoTopic.topic === 'stnk' || infoTopic.topic === 'garansi' || infoTopic.topic === 'varian' || infoTopic.topic === 'kredit_detail' || infoTopic.topic === 'harga')) {
      if (!hasSimIntent) {
        dbgLog('info', {
          user: displayUser,
          comment: combinedText,
          topic: infoTopic.topic,
          merged: fragmentsCount > 1,
          fragmentsCount: fragmentsCount
        });
      }
      // Selalu kirim ke Q&A strip di layar; tandai displayOnly jika sudah ada simulasi angka agar tidak dobel suara
      var qaDisplayOnly = !!(hasNumericOrCash || (infoTopic.topic === 'harga' && hasSimIntent));
      try {
        window.dispatchEvent(new CustomEvent('honda:live-info', { detail: Object.assign({}, infoTopic, { user: displayUser, comment: combinedText, motorName: infoMotorName, displayOnly: qaDisplayOnly }) }));
      } catch (e) {}

    }

    // v537: Pertanyaan inden/stok/alamat/syarat murni tanpa angka kredit -> cukup tampilkan Info Card, jangan lempar ke simulasi kredit
    if (infoTopic && !hasNumericOrCash && (infoTopic.topic === 'stok' || infoTopic.topic === 'alamat' || infoTopic.topic === 'syarat' || infoTopic.topic === 'wa')) {
      return;
    }

    if (!parsed || !parsed.hasIntent) {
      if (!infoTopic) {
        dbgLog('unrecognized', {
          user: displayUser,
          comment: combinedText,
          merged: fragmentsCount > 1,
          fragmentsCount: fragmentsCount,
          fallbackMotor: fallbackMotor,
          currentState: dbgSnapState()
        });
        // Pastikan pertanyaan/komentar biasa tetap direspon di mode Normal (visual) maupun AFK (suara + visual)
        try {
          window.dispatchEvent(new CustomEvent('honda:live-info', {
            detail: {
              topic: 'general',
              icon: '💬',
              text: 'Makasih komennya Kak! Mau cek cicilan? Tulis tipe motor & DP ya',
              user: displayUser,
              comment: combinedText,
              motorName: fallbackMotor || ''
            }
          }));
        } catch (e) {}
      }
      return;
    }

    var prevUserCtx = (userContextMap[uKey] && (now - userContextMap[uKey].updatedAt) <= CONTEXT_TTL_MS)
      ? userContextMap[uKey]
      : null;
    var prevGlobalCtx = (now - globalContext.updatedAt <= CONTEXT_TTL_MS) ? globalContext : null;

    var motorName = fixLiveMotorMatch(parseText, parsed.motorName);
    var tenor = parsed.tenor;
    var dp = parsed.dp;
    var cicilan = parsed.cicilan;
    var isCash = !!parsed.isCash;

    if (motorName) {
      var refCtx = null;
      if (prevUserCtx && (!prevUserCtx.motorName || getMotorFamily(prevUserCtx.motorName) === getMotorFamily(motorName))) {
        refCtx = prevUserCtx;
      }
      if (refCtx) {
        if (tenor === null && refCtx.tenor !== null) tenor = refCtx.tenor;
        if (dp === null && cicilan === null && !isCash) {
          dp = refCtx.dp;
          cicilan = refCtx.cicilan;
        }
      }
    } else {
      var ctx = prevUserCtx || prevGlobalCtx;
      motorName = (ctx && ctx.motorName) ? ctx.motorName : fallbackMotor;
      if (ctx) {
        if (tenor === null) tenor = ctx.tenor;
        if (dp === null && cicilan === null && !isCash) {
          dp = ctx.dp;
          cicilan = ctx.cicilan;
        }
      }
    }

    var resolvedMotor = motorName || fallbackMotor;
    if (!resolvedMotor) return;

    if (parsed.wantsCredit && isCash === false && dp === null && cicilan === null && prevUserCtx) {
      if (tenor === null) tenor = prevUserCtx.lastTenor || prevUserCtx.tenor || null;
      dp = prevUserCtx.lastDp || prevUserCtx.dp || null;
    }
    if (!isCash && (tenor === null || tenor === undefined)) {
      tenor = 35; // v182: selalu reset ke default 35 bln jika penonton tidak menyebut tenor
    }
    var savedCreditDp = !isCash ? dp : (prevUserCtx ? prevUserCtx.lastDp : null);
    var savedCreditTenor = !isCash ? tenor : (prevUserCtx ? prevUserCtx.lastTenor : null);

    var nextCtx = {
      motorName: resolvedMotor,
      tenor: tenor,
      dp: isCash ? null : (dp !== null ? dp : null),
      cicilan: isCash ? null : (cicilan !== null ? cicilan : null),
      lastDp: savedCreditDp,
      lastTenor: savedCreditTenor,
      isCash: isCash,
      updatedAt: now
    };
    userContextMap[uKey] = nextCtx;
    globalContext = Object.assign({}, nextCtx);

    var isVariantCarryover = !!(prevUserCtx && prevUserCtx.motorName && prevUserCtx.motorName !== resolvedMotor && getMotorFamily(prevUserCtx.motorName) === getMotorFamily(resolvedMotor) && (dp !== null || tenor !== null || cicilan !== null));

    enqueueSimItem({
      user: displayUser,
      comment: combinedText,
      motorName: resolvedMotor,
      tenor: tenor,
      dp: nextCtx.dp,
      cicilan: nextCtx.cicilan,
      isCash: isCash,
      contextCarryover: isVariantCarryover,
      merged: fragmentsCount > 1,
      fragmentsCount: fragmentsCount,
      keepReplyToast: !!(infoTopic && infoTopic.topic !== 'greet'),
      skipAutoSpeak: isInfoWithoutNumbers
    });
  }

  function calcLiveInboxSummary(text) {
    text = String(text || '').replace(/(\d)'(\d)/g, '$1.$2').replace(/\bnetro\b/gi, 'nitro').replace(/\bbiet\b/gi, 'beat');
    var fallbackMotor = getActiveMotorFallback();
    var parsed = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
      ? fixLiveParsedIntent(String(text || ''), window.VOICE_RULES.parseCommand(String(text || ''), fallbackMotor))
      : { motorName: fallbackMotor, tenor: null, dp: null, cicilan: null, isCash: false };
    var mName = fixLiveMotorMatch(text, parsed && parsed.motorName ? parsed.motorName : null);
    if (!mName || !window.DATA_MOTOR || !window.DATA_MOTOR[mName]) {
      return { motorName: '', dp: null, tenor: null, cicilan: null, otr: 0, isCash: !!(parsed && parsed.isCash) };
    }
    var m = window.DATA_MOTOR[mName];
    var otr = Number(m.harga || m.otr || 0) || 0;
    var tbl = m.tabel || m.dp || {};
    var dps = Object.keys(tbl).map(Number).filter(isFinite).sort(function (a, b) { return a - b; });
    if (parsed && parsed.isCash) {
      return { motorName: mName, dp: null, requestedDp: null, isDpClamped: false, tenor: null, cicilan: null, otr: otr, isCash: true };
    }
    var tenor = (parsed && parsed.tenor !== null && parsed.tenor !== undefined) ? Number(parsed.tenor) : 35;
    if (!dps.length) {
      return { motorName: mName, dp: parsed.dp || null, requestedDp: parsed.dp || null, isDpClamped: false, tenor: tenor, cicilan: null, otr: otr, isCash: false };
    }
    // Sync persis dengan aturan sistem simulasi (index.html: minDp15 = Math.ceil(otr * 0.15))
    var minDp15 = otr > 0 ? Math.ceil(otr * 0.15) : 0;
    var allowedDps = dps.filter(function (v) { return v >= minDp15; });
    if (!allowedDps.length) allowedDps = dps;
    // Snap tenor to nearest valid key in first allowed DP row
    var availT = Object.keys(tbl[String(allowedDps[0])] || {}).map(Number).filter(isFinite).sort(function (a, b) { return a - b; });
    if (availT.length && availT.indexOf(tenor) === -1) {
      tenor = availT.reduce(function (best, cur) {
        return Math.abs(cur - tenor) < Math.abs(best - tenor) ? cur : best;
      }, availT[0]);
    }
    var reqDp = (parsed && parsed.dp !== null && parsed.dp !== undefined) ? Number(parsed.dp) : null;
    var isDpClamped = false;
    var chosenDp = allowedDps[0];
    if (reqDp !== null && isFinite(reqDp)) {
      if (reqDp < minDp15) isDpClamped = true;
      var effDp = Math.max(reqDp, minDp15);
      chosenDp = allowedDps.reduce(function (best, cur) {
        return Math.abs(cur - effDp) < Math.abs(best - effDp) ? cur : best;
      }, allowedDps[0]);
    } else if (parsed && parsed.cicilan !== null && parsed.cicilan !== undefined) {
      chosenDp = allowedDps.reduce(function (best, cur) {
        var cCur = Number((tbl[String(cur)] || {})[String(tenor)] || 0);
        var cBest = Number((tbl[String(best)] || {})[String(tenor)] || 0);
        return Math.abs(cCur - parsed.cicilan) < Math.abs(cBest - parsed.cicilan) ? cur : best;
      }, allowedDps[0]);
    }
    var cicilan = Number((tbl[String(chosenDp)] || {})[String(tenor)] || 0) || 0;
    return { motorName: mName, dp: chosenDp, requestedDp: reqDp, isDpClamped: isDpClamped, tenor: tenor, cicilan: cicilan, otr: otr, isCash: false };
  }

  function emitInboxComment(user, text, status) {
    try {
      var summary = calcLiveInboxSummary(text);
      window.dispatchEvent(new CustomEvent('honda:inbox-comment', {
        detail: {
          user: String(user || 'penonton'),
          comment: String(text || '').trim(),
          status: status || 'masuk',
          ts: Date.now(),
          motorName: summary.motorName,
          dp: summary.dp,
          requestedDp: summary.requestedDp,
          isDpClamped: !!summary.isDpClamped,
          tenor: summary.tenor,
          cicilan: summary.cicilan,
          otr: summary.otr,
          isCash: !!summary.isCash
        }
      }));
    } catch (e) {}
  }

  function fixLiveMotorMatch(rawText, matchedName) {
    var s = String(rawText || '').toLowerCase();
    if (!window.DATA_MOTOR) return matchedName;
    if (/\bcbr\b/.test(s)) {
      if (/(25[05]\s*r{1,3}|250)/.test(s)) {
        if (/\b(sp\s*qs|spqs|qs)\b/.test(s) && window.DATA_MOTOR['NEW CBR 250 RR QS RACING RED & TRI-COLOR']) return 'NEW CBR 250 RR QS RACING RED & TRI-COLOR';
        if (/\babs\b/.test(s) && window.DATA_MOTOR['NEW CBR 250 RR ABS MYSTIQUE BLUE']) return 'NEW CBR 250 RR ABS MYSTIQUE BLUE';
        if (window.DATA_MOTOR['NEW CBR 250 RR STANDAR BLACK FREEDOM']) return 'NEW CBR 250 RR STANDAR BLACK FREEDOM';
      }
      if (/black\s*freedom/.test(s) && window.DATA_MOTOR['NEW CBR 250 RR STANDAR BLACK FREEDOM']) {
        return 'NEW CBR 250 RR STANDAR BLACK FREEDOM';
      }
    }
    if (/\bcrf\b/.test(s) && !/\bcrf\s*(450|1100)/.test(s)) {
      if (/rally/.test(s) && window.DATA_MOTOR['CRF 250 RALLY']) return 'CRF 250 RALLY';
      if (/\b250\b/.test(s) && window.DATA_MOTOR['CRF 250 L']) return 'CRF 250 L';
      if (window.DATA_MOTOR['CRF150L']) return 'CRF150L';
    }
    if (/\b(scoppy|scopi|skupi|skopy|scoopy)\b/.test(s)) {
      if (/(prestige|stylish|\bstyl\b)/.test(s) && window.DATA_MOTOR['SCOOPY Prestige & Stylish']) return 'SCOOPY Prestige & Stylish';
      if (window.DATA_MOTOR['SCOOPY Energetic & Fashion']) return 'SCOOPY Energetic & Fashion';
    }
    if (/\b(stlyo|staylo|sylo|stylio|stilo|styloo|stylo)\b/.test(s)) {
      if (/(burgundy|burgundi|burgendy|bergundy|\bse\b)/.test(s) && window.DATA_MOTOR['New Stylo 160 ABS SE']) return 'New Stylo 160 ABS SE';
      if (/\babs\b/.test(s) && window.DATA_MOTOR['New Stylo 160 ABS']) return 'New Stylo 160 ABS';
      if (/\bcbs\b/.test(s) && window.DATA_MOTOR['New Stylo 160 CBS']) return 'New Stylo 160 CBS';
      if (!matchedName && window.DATA_MOTOR['New Stylo 160 CBS']) return 'New Stylo 160 CBS';
    }
    var isTopTrim = /(type|tipe|varian)\s*tertinggi|\btertinggi\b|\btermahal\b|\bpaling\s*(tinggi|lengkap|mahal)\b/.test(s);
    if (/\b(pcx|pck)\b/.test(s) && (isTopTrim || /(burgundy|burgundi|burgendy|bergundy|burgu|roaad|road\s*sync|road\s*sycn|road\s*syc|roadsi+nc|roadsyinc|roadsingc|roadsyng|rod\s*sync|sycn|syicyng|rodsing|roadsing|roatsing|roatsinc|roatsyng|rodsinc|roasinc|\brs\b)/.test(s)) && window.DATA_MOTOR['PCX 160 ABS ROADSYNC']) {
      return 'PCX 160 ABS ROADSYNC';
    }
    if (/\badv\b/.test(s) && (isTopTrim || /(road\s*sync|road\s*sycn|road\s*syc|roadsi+nc|roadsyinc|roadsingc|roadsyng|rod\s*sync|sycn|\broads\b|rodsing|roadsing|roatsing|roatsinc|roatsyng|rodsinc|roasinc)/.test(s)) && window.DATA_MOTOR['ADV 160 ABS ROADSYNC']) {
      return 'ADV 160 ABS ROADSYNC';
    }
    if (/\b(stlyo|staylo|sylo|stylio|stilo|styloo|stylo)\b/.test(s) && isTopTrim && window.DATA_MOTOR['New Stylo 160 ABS SE']) {
      return 'New Stylo 160 ABS SE';
    }
    if (/\b(beat|biet|beet)\b/.test(s)) {
      if (/\bstr[eai]+t\b/.test(s) && window.DATA_MOTOR['New BeAT Street']) {
        return 'New BeAT Street';
      }
      if ((isTopTrim || /(keyl?e?ss?|smart\s*key|remot[e]?)/.test(s)) && window.DATA_MOTOR['New BeAT CBS ISS DELUXE SMARTKEY']) {
        return 'New BeAT CBS ISS DELUXE SMARTKEY';
      }
      if (/(de?u?l[aeu]x[e]?|dlx)/.test(s) && window.DATA_MOTOR['New BeAT CBS ISS DELUXE']) {
        return 'New BeAT CBS ISS DELUXE';
      }
      if (!matchedName && window.DATA_MOTOR['New BeAT CBS']) {
        return 'New BeAT CBS';
      }
    }
    if (/\bvario\b/.test(s) && /(nitro|netro)/.test(s) && window.DATA_MOTOR['VARIO EVO 160 CBS NITRO']) {
      return 'VARIO EVO 160 CBS NITRO';
    }
    if (/\bvario\b/.test(s) && /\b(abs|abz)\b/.test(s)) {
      if (/\bevo\b/.test(s) && window.DATA_MOTOR['VARIO EVO 160 ABS']) return 'VARIO EVO 160 ABS';
      if (/\b160\b/.test(s) && window.DATA_MOTOR['VARIO EVO 160 ABS']) return 'VARIO EVO 160 ABS';
      if (/\b160\b/.test(s) && window.DATA_MOTOR['All New Vario 160 ABS']) return 'All New Vario 160 ABS';
    }
    if (/\bvario\b/.test(s) && /\bevo\b/.test(s) && /\b(abs|abz)\b/.test(s) && window.DATA_MOTOR['VARIO EVO 160 ABS']) {
      return 'VARIO EVO 160 ABS';
    }
    if (/\bvario\s*125\b/.test(s) && !/\b160\b|\bevo\b/.test(s)) {
      if (/\biss\b/.test(s) && window.DATA_MOTOR['All New Vario 125 CBS ISS']) return 'All New Vario 125 CBS ISS';
      if (/\bstr[eai]+t\b/.test(s) && window.DATA_MOTOR['All New Vario 125 Street']) return 'All New Vario 125 Street';
      if (window.DATA_MOTOR['All New Vario 125 CBS']) return 'All New Vario 125 CBS';
    }
    if (/\bvario\b/.test(s) && /\biss\b/.test(s) && !/160|evo|street/.test(s) && window.DATA_MOTOR['All New Vario 125 CBS ISS']) {
      return 'All New Vario 125 CBS ISS';
    }
    return matchedName;
  }

  function isCompetitorBrandOnly(rawText) {
    var low = String(rawText || '').toLowerCase();
    var hasCompetitor = /\b(nmax|xsr\s*\d*|yz\s*125|benelli|patagonian|zx\s*25|r\s*15\s*v\s*4|r15|gsx|n\s*max|aerox|filano|fazzio|fino|lexi|xmax|r15|r25|mt\s*15|mt15|wr\s*155|wr\s*150|wr155|yamaha|klx|ninja|kawasaki|vespa|piaggio|suzuki|nex|burgman|satria|gsx|hino|mx\s*king|mio|freego|gear\s*125)\b/.test(low);
    if (!hasCompetitor) return false;
    var hasHonda = /\b(honda|beat|biet|beet|scoopy|scopi|skupi|vario|genio|stylo|stilo|pcx|pck|adv|forza|revo|supra|sonic|gtr|cbr|cb\s*150|cb150|crf|verza|em1|cuv|icon|monkey|dax)\b/.test(low);
    return !hasHonda;
  }

  function dispatchCommentToSim(text, user) {
    var now = Date.now();
    var displayUser = String(user || 'penonton').trim() || 'penonton';
    var uKey = displayUser.toLowerCase();
    if (isCompetitorBrandOnly(text)) {
      emitInboxComment(displayUser, text, 'non_honda');
      dbgLog('info', { user: displayUser, comment: String(text || '').trim(), reason: 'competitor_brand_ignored' });
      try {
        window.dispatchEvent(new CustomEvent('honda:non-honda', {
          detail: { user: displayUser, comment: String(text || '').trim() }
        }));
      } catch (eNh) {}
      if (typeof window.pushHondaNonMotorComment === 'function') window.pushHondaNonMotorComment(displayUser, text);
      return;
    }
    var isDup = isSpamOrDuplicate(uKey, text, now);
    emitInboxComment(displayUser, text, isDup ? 'duplikat' : (autoSimEnabled ? 'antri' : 'manual'));
    if (!autoSimEnabled) {
      if (!isDup) dbgLog('info', { user: displayUser, comment: String(text || '').trim(), reason: 'mode_antri' });
      return;
    }
    if (isDup) return;

    var pending = userPendingMap[uKey];
    if (!pending) {
      pending = { user: displayUser, fragments: [], timer: null, updatedAt: now };
      userPendingMap[uKey] = pending;
    }
    clearTimeout(pending.timer);
    pending.user = displayUser;
    pending.updatedAt = now;
    var cleanFrag = dedupeAndCapComment(text);
    if (!cleanFrag) return;
    if (!pending.fragments.length || pending.fragments[pending.fragments.length - 1].toLowerCase() !== cleanFrag.toLowerCase()) {
      pending.fragments.push(cleanFrag);
    }
    if (pending.fragments.length > 3) {
      pending.fragments = pending.fragments.slice(-3);
    }

    var combinedPreview = pending.fragments.join(' ');
    var previewParsed = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
      ? window.VOICE_RULES.parseCommand(combinedPreview, getContextMotorForUser(uKey, now))
      : null;

    // Jika perintah sudah lengkap (motor + nominal/tenor/cash), tunggu sebentar; jika baru sepotong, beri jeda lebih lama untuk chat lanjutannya
    var ctxNow = getContextMotorForUser(uKey, now);
    var sameFamilySwitch = !!(previewParsed && previewParsed.motorName && ctxNow && getMotorFamily(previewParsed.motorName) === getMotorFamily(ctxNow) && previewParsed.motorName !== ctxNow);
    var hasCompleteIntent = !!(previewParsed && (
      previewParsed.tenor !== null ||
      previewParsed.dp !== null ||
      previewParsed.cicilan !== null ||
      previewParsed.isCash ||
      (previewParsed.motorName && sameFamilySwitch) ||
      (ctxNow && previewParsed.wantsCredit)
    ));
    var hasInfoOnly = !!detectInfoTopic(combinedPreview);
    var waitMs = (hasCompleteIntent || hasInfoOnly) ? SPLIT_CHAT_COMPLETE_MS : SPLIT_CHAT_PARTIAL_MS;

    pending.timer = setTimeout(function () {
      flushUserPending(uKey);
    }, waitMs);
  }

  function handleServerMessage(raw) {
    var msg = null;
    try { msg = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    try {
      window.dispatchEvent(new CustomEvent('honda:game-event', { detail: msg }));
      var _gf = document.getElementById('hmlGameFrame');
      if (_gf && _gf.contentWindow) {
        _gf.contentWindow.postMessage({ type: 'honda-tiktok-msg', payload: msg }, '*');
      }
    } catch (e) {}
    if (msg.type === 'live_event' && typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent(msg);
      return;
    }
    if (msg.account || msg.host) {
      window.__activeTikTokAccount = String(msg.account || msg.host).replace(/^@/, '').trim();
    }
    if (msg.type === 'status') {
      isLiveConnected = !!msg.tiktokConnected;
      renderStatusBar();
      return;
    }
    if (msg.type === 'chat_umum' && msg.comment) {
      var cu = String(msg.comment).trim();
      if (!cu) return;
      var cuUser = String(msg.user || 'penonton').trim() || 'penonton';
      var cuIsHostReply = cu.charAt(0) === '@' && /^(oeniqlo|bandung_honda|bintang_honda)$/i.test(cuUser.replace(/^@/, ''));
      var cuInfo = cuIsHostReply ? null : detectInfoTopic(cu);
      if (cuInfo && cuInfo.topic && cuInfo.topic !== 'greet') {
        var cuKey = cuUser.toLowerCase();
        var cuDup = isSpamOrDuplicate(cuKey, cu, Date.now());
        emitInboxComment(cuUser, cu, cuDup ? 'duplikat' : 'info');
        if (!cuDup) {
          dbgLog('info', {
            user: cuUser,
            comment: cu,
            topic: cuInfo.topic,
            account: window.__activeTikTokAccount || '',
            source: 'chat_umum'
          });
          if (window.HondaLeadsHub && window.HondaLeadsHub.ingest) { window.HondaLeadsHub.ingest({ account: window.__activeTikTokAccount || '', user: cuUser, comment: cu, rustFuzzy: msg.rustFuzzy || null }); }
          if (typeof window.showHondaSimChat === 'function') window.showHondaSimChat(cuUser, cu);
          try {
            window.dispatchEvent(new CustomEvent('honda:live-info', {
              detail: Object.assign({}, cuInfo, {
                user: cuUser,
                comment: cu,
                motorName: getActiveMotorFallback() || ''
              })
            }));
          } catch (e) {}
        }
        return;
      }
      if (typeof window.pushHondaNonMotorComment === 'function') window.pushHondaNonMotorComment(cuUser, cu);
      return;
    }
    if (msg.type === 'chat' && msg.comment) {
      var c = dedupeAndCapComment(msg.comment);
      if (!c) {
        dbgLog('dropped', { user: String(msg.user || 'penonton'), comment: String(msg.comment).slice(0, 60), reason: 'spam_or_numeric' });
        return;
      }
      var uRaw = msg.user || 'penonton';
      var uKeyQuick = String(uRaw).toLowerCase().trim() || 'penonton';
      var nonMotoQ = detectNonMotorcycle(c);
      if (nonMotoQ) {
        dbgLog('info', { user: uRaw, comment: c, topic: 'non_motorcycle', item: nonMotoQ });
        try {
          window.dispatchEvent(new CustomEvent('honda:live-info', {
            detail: { topic: 'non_motorcycle', icon: 'ℹ️', text: 'Di sini khusus sepeda motor Honda ya kak, belum melayani ' + nonMotoQ, user: uRaw, comment: c, motorName: getActiveMotorFallback() || '' }
          }));
        } catch (eNmQ) {}
        return;
      }
      var nonCatQ = detectNonCatalogBike(c);
      if (nonCatQ) {
        dbgLog('info', { user: uRaw, comment: c, topic: 'non_catalog', bike: nonCatQ });
        try {
          window.dispatchEvent(new CustomEvent('honda:live-info', {
            detail: { topic: 'non_catalog', icon: 'ℹ️', text: nonCatQ + ' belum tersedia di dealer reguler kami (fokus unit matic & CRF150L/CBR250RR)', user: uRaw, comment: c, motorName: getActiveMotorFallback() || '' }
          }));
        } catch (eNcQ) {}
        return;
      }
      var hasCtxQuick = !!getContextMotorForUser(uKeyQuick, Date.now());
      var cParse = sanitizeNegations(c);
      var parsedQuick = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
        ? fixLiveParsedIntent(cParse, window.VOICE_RULES.parseCommand(cParse, hasCtxQuick ? getContextMotorForUser(uKeyQuick, Date.now()) : ''))
        : null;
      var isSimCandidate = !!(
        (parsedQuick && (parsedQuick.motorName || parsedQuick.dp !== null || parsedQuick.tenor !== null || parsedQuick.cicilan !== null || parsedQuick.isCash || parsedQuick.wantsCredit)) ||
        hasCtxQuick ||
        detectInfoTopic(c)
      );
      if (!isSimCandidate && typeof window.pushHondaNonMotorComment === 'function') {
        window.pushHondaNonMotorComment(uRaw, c);
        return;
      }
      if (window.HondaLeadsHub && window.HondaLeadsHub.ingest) { window.HondaLeadsHub.ingest({ account: window.__activeTikTokAccount || '', user: uRaw, comment: c, motor: parsedQuick && parsedQuick.motorName || '', dp: parsedQuick && parsedQuick.dp || null, isCash: !!(parsedQuick && parsedQuick.isCash), rustFuzzy: msg.rustFuzzy || null }); }
      if (typeof window.showHondaSimChat === 'function') window.showHondaSimChat(uRaw, c);
      if (typeof window.__hondaIsTtsBusy === 'function' && window.__hondaIsTtsBusy()) {
        // Anti-spam: jangan tumpuk nama user yang sedang dibacakan
        var actU = String(window.__hondaActiveReplyUser || '').toLowerCase().trim();
        if (actU && uKeyQuick === actU) {
          dbgLog('dropped', { user: uKeyQuick, comment: c, reason: 'sedang_dibacakan' });
          return;
        }
        // Simpan HANYA 1 komentar simulasi paling baru (LIFO) agar layar tidak lompat saat bicara
        window.__hondaLatestPendingSim = { comment: c, user: uRaw, userKey: uKeyQuick, at: Date.now() };
        dbgLog('info', { user: uRaw, comment: c, topic: 'queued_latest_sim', account: window.__activeTikTokAccount || '' });
        return;
      }
      dispatchCommentToSim(c, uRaw);
    }
  }

  function connectWS() {
    clearTimeout(reconnectTimer);
    renderStatusBar();
    try { ws = new WebSocket(WS_URL); } catch (e) { reconnectTimer = setTimeout(connectWS, RECONNECT_MS); return; }
    ws.onopen = function () { window.__hondaWsWasOpen = true; dbgLog('ws', { event: 'connected' }); try { window.dispatchEvent(new CustomEvent('honda:ws-sfx', { detail: { state: 'connected' } })); } catch (e) {} renderStatusBar(); };
    ws.onmessage = function (ev) { handleServerMessage(ev.data); };
    ws.onerror = function () { if (window.__hondaWsWasOpen) { dbgLog('ws', { event: 'error' }); } renderStatusBar(); };
    ws.onclose = function () { if (window.__hondaWsWasOpen) { dbgLog('ws', { event: 'disconnected' }); window.__hondaWsWasOpen = false; try { window.dispatchEvent(new CustomEvent('honda:ws-sfx', { detail: { state: 'closed' } })); } catch (e) {} } isLiveConnected = false; renderStatusBar(); reconnectTimer = setTimeout(connectWS, RECONNECT_MS); };
  }


  window.__hondaFlushPendingSim = function () {
    var pending = window.__hondaLatestPendingSim;
    if (!pending) return false;
    window.__hondaLatestPendingSim = null;
    if (Date.now() - (pending.at || 0) > 18000) return false; // v537: drop stale comments >18s
    dispatchCommentToSim(pending.comment, pending.user);
    return true;
  };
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
  window.HondaLiveSimulateManual = function (text, user) {
    var fallbackMotor = getActiveMotorFallback();
    var cleanManual = sanitizeNegations(dedupeAndCapComment(text || ''));
    var parsed = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
      ? fixLiveParsedIntent(cleanManual, window.VOICE_RULES.parseCommand(cleanManual, fallbackMotor))
      : { motorName: fallbackMotor, tenor: null, dp: null, cicilan: null, isCash: false };
    var mName = fixLiveMotorMatch(cleanManual, parsed.motorName || fallbackMotor);
    if (!mName) return;
    var t = (!parsed.isCash && (parsed.tenor === null || parsed.tenor === undefined)) ? 35 : parsed.tenor;
    if (typeof window.setLiveSimulation === 'function') {
      window.setLiveSimulation(mName, t, parsed.dp, parsed.cicilan, !!parsed.isCash);
    }
    try {
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: { user: String(user || 'host'), comment: String(text || ''), motorName: mName, intent: { dp: parsed.dp, cicilan: parsed.cicilan, tenor: t, isCash: !!parsed.isCash, contextCarryover: false, keepReplyToast: false, skipAutoSpeak: true } }
      }));
    } catch (e) {}
  };
})();