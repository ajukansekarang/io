/* =========================================================
   tiktok-listener.js — Auto Hitung Komentar Lebih Kuat (1/2)
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var SIM_POPUP_DEDUP_MS = 2000;
  var AUTO_SIM_KEY = 'honda_live_auto_sim_enabled';

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var autoSimEnabled = true;
  var lastSimPopupKey = '';
  var lastSimPopupAt = 0;

  try {
    var saved = localStorage.getItem(AUTO_SIM_KEY);
    if (saved !== null) autoSimEnabled = saved === '1';
  } catch (e) {}

  function emitAutoSimState() {
    try {
      window.dispatchEvent(new CustomEvent('honda:auto-sim-toggle', {
        detail: { enabled: autoSimEnabled }
      }));
    } catch (e) {}
  }

  function setAutoSimEnabled(val) {
    autoSimEnabled = !!val;
    try { localStorage.setItem(AUTO_SIM_KEY, autoSimEnabled ? '1' : '0'); } catch (e) {}
    renderStatusBar();
    emitAutoSimState();
  }

  function ensureStatusBar() {
    var bar = document.getElementById('honda-ws-control-bar');
    if (bar) return bar;

    bar = document.createElement('div');
    bar.id = 'honda-ws-control-bar';
    bar.style.cssText = [
      'position:fixed;',
      'bottom:12px;',
      'left:48px;',
      'z-index:9997;',
      'display:inline-flex;',
      'align-items:center;',
      'gap:6px;',
      'padding:4px;',
      'border-radius:999px;',
      'background:rgba(15,23,42,0.84);',
      'backdrop-filter:blur(16px);',
      '-webkit-backdrop-filter:blur(16px);',
      'border:1px solid rgba(255,255,255,0.18);',
      'box-shadow:0 8px 22px rgba(15,23,42,0.22);'
    ].join('');

    var chip = document.createElement('div');
    chip.id = 'honda-ws-status-chip';
    chip.style.cssText = [
      'padding:5px 11px;',
      'border-radius:999px;',
      'font-size:11px;',
      'font-weight:700;',
      'letter-spacing:0.2px;',
      'background:rgba(255,255,255,0.09);',
      'color:#F8FAFC;',
      'border:1px solid rgba(255,255,255,0.14);',
      'pointer-events:none;'
    ].join('');

    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'honda-auto-sim-btn';
    toggleBtn.style.cssText = [
      'padding:5px 12px;',
      'border-radius:999px;',
      'font-size:11px;',
      'font-weight:800;',
      'cursor:pointer;',
      'border:none;',
      'transition:transform 0.15s ease, background 0.2s ease;'
    ].join('');
    toggleBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setAutoSimEnabled(!autoSimEnabled);
    });

    bar.appendChild(chip);
    bar.appendChild(toggleBtn);
    document.body.appendChild(bar);
    return bar;
  }

  function renderStatusBar() {
    ensureStatusBar();
    var chip = document.getElementById('honda-ws-status-chip');
    var btn = document.getElementById('honda-auto-sim-btn');

    if (chip) {
      if (!ws || ws.readyState !== 1) {
        chip.textContent = 'WS Off';
        chip.style.borderColor = 'rgba(248,113,113,0.5)';
      } else if (isLiveConnected) {
        chip.textContent = 'Live Aktif';
        chip.style.borderColor = 'rgba(52,211,153,0.6)';
      } else {
        chip.textContent = 'Menunggu Live...';
        chip.style.borderColor = 'rgba(255,255,255,0.2)';
      }
    }

    if (btn) {
      if (autoSimEnabled) {
        btn.textContent = 'Auto Hitung: ON';
        btn.style.background = '#16A34A';
        btn.style.color = '#FFFFFF';
      } else {
        btn.textContent = 'Auto Hitung: OFF';
        btn.style.background = 'rgba(255,255,255,0.12)';
        btn.style.color = '#FDA4AF';
      }
    }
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
  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/,/g, '.')
      .replace(/(\d)(jt|juta|rb|ribu|k)\b/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseMoneyAmount(segment) {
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
      if (n !== 11 && n !== 17 && n !== 23 && n !== 29 && n !== 35 && n !== 47 && n !== 125 && n !== 160) {
        if (n >= 300 && n <= 3500) return n * 1000;
      }
    }
    return null;
  }

  function parseQueryIntent(norm) {
    var intent = {
      motorTokens: [],
      variantTokens: [],
      dp: null,
      dpMin: false,
      cicilan: null,
      tenor: null,
      hasSimIntent: false
    };

    var motorMap = [
      { re: /\badv\b|\badeve\b|\badp\b/, key: 'adv' },
      { re: /\bstylo\b|\bstaylo\b|\bstilo\b/, key: 'stylo' },
      { re: /\bpcx\b|\bpisex\b/, key: 'pcx' },
      { re: /\bvario\b/, key: 'vario' },
      { re: /\bscoopy\b|\bskupi\b|\bskopi\b/, key: 'scoopy' },
      { re: /\bgenio\b|\bjenio\b/, key: 'genio' },
      { re: /\bbeat\b|\bbit\b|\bbet\b/, key: 'beat' }
    ];

    for (var i = 0; i < motorMap.length; i++) {
      if (motorMap[i].re.test(norm)) {
        intent.motorTokens.push(motorMap[i].key);
        intent.hasSimIntent = true;
      }
    }

    if (/\b160\b/.test(norm)) intent.variantTokens.push('160');
    if (/\b125\b/.test(norm)) intent.variantTokens.push('125');
    if (/\ba\s*b\s*e\s*s\b|\babs\b/.test(norm)) intent.variantTokens.push('abs');
    if (/\bc\s*e\s*b\s*e\s*s\b|\bcbs\b/.test(norm)) intent.variantTokens.push('cbs');
    if (/\broadsync\b|\broadsing\b/.test(norm)) intent.variantTokens.push('roadsync');
    if (/\bdeluxe\b|\bdelux\b/.test(norm)) intent.variantTokens.push('deluxe');
    if (/\bprestige\b|\bprestis\b/.test(norm)) intent.variantTokens.push('prestige');
    if (/\bstylish\b|\bstailis\b/.test(norm)) intent.variantTokens.push('stylish');
    if (/\bstreet\b/.test(norm)) intent.variantTokens.push('street');

    if (/\bdp\s*(minim|minimal|terendah|paling kecil|kecil)\b/.test(norm)) {
      intent.dpMin = true;
      intent.hasSimIntent = true;
    }

    var mCicil = norm.match(/\b(?:cicilan|angsuran|perbulan|per bulan|sebulan)\b[^\d]{0,8}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mCicil) {
      var cVal = parseMoneyAmount(mCicil[1]);
      if (cVal) {
        intent.cicilan = cVal;
        intent.hasSimIntent = true;
      }
    }

    var mDp = norm.match(/\b(?:dp|uang muka)\b[^\d]{0,8}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mDp) {
      var dVal = parseMoneyAmount(mDp[1]);
      if (dVal) {
        intent.dp = dVal;
        intent.hasSimIntent = true;
      }
    } else if (!intent.cicilan) {
      var anyMoney = parseMoneyAmount(norm);
      if (anyMoney && anyMoney >= 300000) {
        if (anyMoney < 1400000 && /\bcicil|\bangsur/.test(norm)) {
          intent.cicilan = anyMoney;
        } else {
          intent.dp = anyMoney;
        }
        intent.hasSimIntent = true;
      }
    }

    var validTenors = [11, 17, 23, 29, 35, 47];
    var mTenor = norm.match(/\b(?:tenor|thn|tahun|bln|bulan)\b[^\d]{0,6}(\d{1,2})\b/) ||
                   norm.match(/\b(11|17|23|29|35|47)\s*(?:bln|bulan|x|kali)?\b/);
    if (mTenor) {
      var rawT = parseInt(mTenor[1], 10);
      if (/\b(thn|tahun)\b/.test(mTenor[0])) rawT = rawT * 12;
      if (rawT > 0) {
        var bestT = validTenors[0];
        var minD = Math.abs(rawT - bestT);
        for (var t = 1; t < validTenors.length; t++) {
          var d = Math.abs(rawT - validTenors[t]);
          if (d < minD) {
            minD = d;
            bestT = validTenors[t];
          }
        }
        intent.tenor = bestT;
        intent.hasSimIntent = true;
      }
    }

    return intent;
  }

  function setNativeRangeValue(slider, targetVal, useMin) {
    if (!slider) return false;
    var min = parseFloat(slider.min);
    var max = parseFloat(slider.max);
    var step = parseFloat(slider.step) || 1;
    if (isNaN(min)) min = 0;
    if (isNaN(max)) max = targetVal || 0;

    var scaled = useMin ? min : targetVal;
    if (!useMin) {
      if (max > 0 && max < 1000 && targetVal >= 100000) {
        scaled = targetVal / 1000000;
      } else if (max >= 1000 && max < 100000 && targetVal >= 100000) {
        scaled = targetVal / 1000;
      }
    }

    var clamped = Math.min(Math.max(scaled, min), max);
    if (step > 0 && !useMin) {
      clamped = Math.round((clamped - min) / step) * step + min;
      clamped = Math.min(Math.max(clamped, min), max);
    }

    var desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
    if (desc && desc.set) {
      desc.set.call(slider, String(clamped));
    } else {
      slider.value = String(clamped);
    }
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function findBestMotorOptionElement(motorTokens, variantTokens) {
    var motorNameEl = document.getElementById('motorName');
    var triggerCard = motorNameEl ? motorNameEl.closest('button, [role="button"], .card, .motor-card, div') : null;
    var candidates = document.querySelectorAll('button, [role="option"], [data-motor], [data-model], .motor-item, .unit-item, .model-item, li, div');
    var bestEl = null;
    var bestScore = 0;

    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el === motorNameEl || el === triggerCard) continue;
      if (motorNameEl && el.contains(motorNameEl)) continue;
      if (el.closest('#honda-virtual-host, #honda-ws-control-bar, #liveModal, .result')) continue;

      var txt = normalizeText(el.textContent);
      if (!txt || txt.length > 95) continue;
      if (txt.indexOf(motorTokens[0]) === -1) continue;

      var score = 10;
      for (var v = 0; v < variantTokens.length; v++) {
        if (txt.indexOf(variantTokens[v]) !== -1) score += 5;
      }
      if (el.children.length <= 4) score += 2;

      if (score > bestScore) {
        bestScore = score;
        bestEl = el;
      }
    }
    return bestEl;
  }

  function applyMotorSelection(intent, onDone) {
    if (!intent.motorTokens.length) {
      onDone(false);
      return;
    }

    var selects = document.querySelectorAll('select');
    for (var s = 0; s < selects.length; s++) {
      var sel = selects[s];
      for (var o = 0; o < sel.options.length; o++) {
        var optTxt = normalizeText(sel.options[o].textContent || sel.options[o].value);
        if (optTxt.indexOf(intent.motorTokens[0]) !== -1) {
          var vOk = true;
          for (var vt = 0; vt < intent.variantTokens.length; vt++) {
            if (optTxt.indexOf(intent.variantTokens[vt]) === -1) vOk = false;
          }
          if (vOk || intent.variantTokens.length === 0) {
            sel.selectedIndex = o;
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            setTimeout(function () { onDone(true); }, 100);
            return;
          }
        }
      }
    }

    var currentMotor = normalizeText((document.getElementById('motorName') && document.getElementById('motorName').textContent) || '');
    var alreadySame = currentMotor.indexOf(intent.motorTokens[0]) !== -1;
    if (alreadySame && intent.variantTokens.length > 0) {
      for (var v = 0; v < intent.variantTokens.length; v++) {
        if (currentMotor.indexOf(intent.variantTokens[v]) === -1) {
          alreadySame = false;
          break;
        }
      }
    }
    if (alreadySame) {
      onDone(false);
      return;
    }

    var directOption = findBestMotorOptionElement(intent.motorTokens, intent.variantTokens);
    if (directOption) {
      directOption.click();
      setTimeout(function () { onDone(true); }, 100);
      return;
    }

    var motorNameEl = document.getElementById('motorName');
    var trigger = motorNameEl ? (motorNameEl.closest('button, [role="button"], .card, .motor-selector') || motorNameEl.parentElement) : null;
    if (trigger && typeof trigger.click === 'function') {
      trigger.click();
      setTimeout(function () {
        var modalOption = findBestMotorOptionElement(intent.motorTokens, intent.variantTokens);
        if (modalOption) {
          modalOption.click();
          setTimeout(function () { onDone(true); }, 100);
        } else {
          onDone(false);
        }
      }, 100);
      return;
    }

    onDone(false);
  }

  function applySlidersAndTenor(intent) {
    var changed = false;

    if (intent.tenor !== null) {
      var btns = document.querySelectorAll('[data-tenor], .tenor-btn, .tenor-chip, button');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (b.closest('#honda-virtual-host, #honda-ws-control-bar, #liveModal, .result')) continue;
        var dt = b.getAttribute('data-tenor');
        var t = (b.textContent || '').trim();
        if ((dt && parseInt(dt, 10) === intent.tenor) || t === String(intent.tenor) || t === intent.tenor + ' bln') {
          b.click();
          changed = true;
          break;
        }
      }
    }

    var ranges = document.querySelectorAll('input[type="range"]');
    if (ranges.length > 0 && (intent.dp !== null || intent.dpMin)) {
      if (setNativeRangeValue(ranges[0], intent.dp, intent.dpMin)) {
        changed = true;
      }
    }
    if (ranges.length > 1 && intent.cicilan !== null) {
      if (setNativeRangeValue(ranges[1], intent.cicilan, false)) {
        changed = true;
      }
    }

    return changed;
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled) return;

    var norm = normalizeText(text);
    var intent = parseQueryIntent(norm);
    if (!intent.hasSimIntent) return;

    applyMotorSelection(intent, function (motorChanged) {
      var paramChanged = applySlidersAndTenor(intent);

      var fnNames = [
        'handleIncomingSimChat', 'processSimulationQuery', 'parseLiveComment', 'applyLiveComment',
        'updateSimulation', 'hitungSimulasi', 'calculateInstallment', 'recalculate'
      ];
      for (var i = 0; i < fnNames.length; i++) {
        var fn = window[fnNames[i]];
        if (typeof fn === 'function') {
          try { fn(text, user); } catch (e) {}
        }
      }

      try {
        window.dispatchEvent(new CustomEvent('honda:live-chat', {
          detail: { user: user || 'penonton', comment: text, intent: intent, autoApplied: motorChanged || paramChanged }
        }));
      } catch (eEv) {}
    });
  }

  function handleServerMessage(raw) {
    var msg = null;
    try {
      msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (e) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'live_event' && typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent(msg);
      try {
        window.dispatchEvent(new CustomEvent('honda:live-event', { detail: msg }));
      } catch (e) {}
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

    try {
      ws = new WebSocket(WS_URL);
    } catch (e) {
      scheduleReconnect();
      return;
    }

    ws.onopen = function () { renderStatusBar(); };
    ws.onmessage = function (event) { handleServerMessage(event.data); };
    ws.onerror = function () { renderStatusBar(); };
    ws.onclose = function () {
      isLiveConnected = false;
      renderStatusBar();
      scheduleReconnect();
    };
  }

  window.setHondaAutoSim = setAutoSimEnabled;
  window.testHondaSimChat = function (sampleText) {
    dispatchCommentToSim(sampleText || 'beat cbs dp 2jt tenor 35', 'tester');
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      renderStatusBar();
      connectWS();
    });
  } else {
    renderStatusBar();
    connectWS();
  }
})();
