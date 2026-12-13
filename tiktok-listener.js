/* =========================================================
   tiktok-listener.js — Auto Sim Parser + Tombol ON/OFF (1/2)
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
      'bottom:14px;',
      'left:14px;',
      'z-index:9997;',
      'display:flex;',
      'align-items:center;',
      'gap:6px;'
    ].join('');

    var chip = document.createElement('div');
    chip.id = 'honda-ws-status-chip';
    chip.style.cssText = [
      'padding:6px 11px;',
      'border-radius:999px;',
      'font-size:11px;',
      'font-weight:800;',
      'letter-spacing:0.2px;',
      'background:rgba(24,24,27,0.84);',
      'backdrop-filter:blur(10px);',
      '-webkit-backdrop-filter:blur(10px);',
      'color:#FFFFFF;',
      'border:1px solid rgba(255,255,255,0.2);',
      'box-shadow:0 4px 14px rgba(0,0,0,0.25);',
      'pointer-events:none;'
    ].join('');

    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'honda-auto-sim-btn';
    toggleBtn.style.cssText = [
      'padding:6px 11px;',
      'border-radius:999px;',
      'font-size:11px;',
      'font-weight:900;',
      'cursor:pointer;',
      'border:1px solid rgba(255,255,255,0.25);',
      'box-shadow:0 4px 14px rgba(0,0,0,0.25);',
      'transition:transform 0.15s ease, background 0.2s ease;'
    ].join('');
    toggleBtn.addEventListener('click', function () {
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
        chip.style.borderColor = 'rgba(230,0,18,0.65)';
      } else if (isLiveConnected) {
        chip.textContent = 'Live Aktif';
        chip.style.borderColor = '#1DA851';
      } else {
        chip.textContent = 'Menunggu Live...';
        chip.style.borderColor = '#E60012';
      }
    }

    if (btn) {
      if (autoSimEnabled) {
        btn.textContent = 'Auto Hitung: ON';
        btn.style.background = '#1DA851';
        btn.style.color = '#FFFFFF';
      } else {
        btn.textContent = 'Auto Hitung: OFF';
        btn.style.background = 'rgba(24,24,27,0.88)';
        btn.style.color = '#FFB4BC';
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
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseDpRupiah(norm) {
    var mJt = norm.match(/\bdp\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(jt|juta)?\b/) ||
                norm.match(/\b(\d+(?:\.\d+)?)\s*(jt|juta)\b/);
    if (mJt) {
      var valJt = parseFloat(mJt[1]);
      if (!isNaN(valJt) && valJt > 0) {
        return Math.round(valJt >= 1000 ? valJt : valJt * 1000000);
      }
    }

    var mRb = norm.match(/\bdp\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(rb|ribu|k)\b/) ||
                norm.match(/\b(\d{2,4})\s*(rb|ribu|k)\b/);
    if (mRb) {
      var valRb = parseFloat(mRb[1]);
      if (!isNaN(valRb) && valRb > 0) {
        return Math.round(valRb * 1000);
      }
    }

    var mRaw = norm.match(/\bdp\s*[:=]?\s*rp?\s*(\d[\d.]{4,})\b/);
    if (mRaw) {
      var rawNum = parseInt(mRaw[1].replace(/\./g, ''), 10);
      if (!isNaN(rawNum) && rawNum > 0) return rawNum;
    }

    return null;
  }

  function parseTenorBulan(norm) {
    var validTenors = [11, 17, 23, 29, 35, 47];
    var mTenor = norm.match(/\b(tenor|thn|tahun|bln|bulan)\s*[:=]?\s*(\d{1,2})\b/) ||
                   norm.match(/\b(11|17|23|29|35|47)\s*(bln|bulan|x|kali)?\b/);
    if (!mTenor) return null;

    var raw = parseInt(mTenor[2] || mTenor[1], 10);
    if (mTenor[1] === 'thn' || mTenor[1] === 'tahun') {
      raw = raw * 12;
    }
    if (validTenors.indexOf(raw) !== -1) return raw;

    var closest = validTenors[0];
    var minDiff = Math.abs(raw - closest);
    for (var i = 1; i < validTenors.length; i++) {
      var diff = Math.abs(raw - validTenors[i]);
      if (diff < minDiff) {
        minDiff = diff;
        closest = validTenors[i];
      }
    }
    return closest;
  }

  function matchMotorOption(norm) {
    var select =
      document.getElementById('motorSelect') ||
      document.getElementById('motorType') ||
      document.getElementById('unitSelect') ||
      document.querySelector('select[name*="motor"], select[id*="motor"]');

    var keywords = [];
    if (/\badv\b|\badeve\b/.test(norm)) keywords.push('adv');
    if (/\bstylo\b|\bstaylo\b|\bstilo\b/.test(norm)) keywords.push('stylo');
    if (/\bpcx\b/.test(norm)) keywords.push('pcx');
    if (/\bvario\b/.test(norm)) keywords.push('vario');
    if (/\bscoopy\b|\bskupi\b/.test(norm)) keywords.push('scoopy');
    if (/\bgenio\b/.test(norm)) keywords.push('genio');
    if (/\bbeat\b|\bbit\b/.test(norm)) keywords.push('beat');

    var wantAbs = /\ba\s*b\s*e\s*s\b|\babs\b/.test(norm);
    var wantCbs = /\bc\s*e\s*b\s*e\s*s\b|\bcbs\b/.test(norm);
    var wantDeluxe = /\bdeluxe\b|\bplus\b|\bpro\b|\bprestige\b|\bstylish\b/.test(norm);

    if (select && select.options && select.options.length > 0) {
      var bestIdx = -1;
      var bestScore = -1;

      for (var i = 0; i < select.options.length; i++) {
        var optText = normalizeText(select.options[i].textContent || select.options[i].value);
        var score = 0;
        for (var k = 0; k < keywords.length; k++) {
          if (optText.indexOf(keywords[k]) !== -1) score += 10;
        }
        if (wantAbs && optText.indexOf('abs') !== -1) score += 4;
        if (wantCbs && optText.indexOf('cbs') !== -1) score += 4;
        if (wantDeluxe && (optText.indexOf('deluxe') !== -1 || optText.indexOf('plus') !== -1 || optText.indexOf('prestige') !== -1 || optText.indexOf('stylish') !== -1)) {
          score += 3;
        }
        if (score > bestScore && score > 0) {
          bestScore = score;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1 && select.selectedIndex !== bestIdx) {
        select.selectedIndex = bestIdx;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        select.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }
    }

    if (keywords.length > 0) {
      var clickables = document.querySelectorAll('button, [role="option"], .motor-item, .unit-item, .model-card, li');
      for (var j = 0; j < clickables.length; j++) {
        var el = clickables[j];
        if (el.closest('#honda-virtual-host, #honda-ws-control-bar, #liveModal')) continue;
        var txt = normalizeText(el.textContent);
        if (txt.length > 0 && txt.length < 90 && txt.indexOf(keywords[0]) !== -1) {
          if (!wantAbs || txt.indexOf('abs') !== -1) {
            el.click();
            return true;
          }
        }
      }
    }
    return false;
  }

  function applyDpAndTenor(dpVal, tenorVal) {
    var changed = false;

    if (dpVal !== null) {
      var dpInput =
        document.getElementById('dpInput') ||
        document.getElementById('dpSlider') ||
        document.getElementById('uangMuka') ||
        document.querySelector('input[id*="dp"], input[name*="dp"]');

      if (dpInput) {
        var minVal = parseFloat(dpInput.min || '0');
        var maxVal = parseFloat(dpInput.max || '999999999');
        var clamped = Math.min(Math.max(dpVal, minVal), maxVal);
        if (String(dpInput.value) !== String(clamped)) {
          dpInput.value = clamped;
          dpInput.dispatchEvent(new Event('input', { bubbles: true }));
          dpInput.dispatchEvent(new Event('change', { bubbles: true }));
          changed = true;
        }
      }
    }

    if (tenorVal !== null) {
      var tenorSelect =
        document.getElementById('tenorSelect') ||
        document.querySelector('select[id*="tenor"], select[name*="tenor"]');

      if (tenorSelect) {
        for (var i = 0; i < tenorSelect.options.length; i++) {
          if (parseInt(tenorSelect.options[i].value, 10) === tenorVal) {
            if (tenorSelect.selectedIndex !== i) {
              tenorSelect.selectedIndex = i;
              tenorSelect.dispatchEvent(new Event('change', { bubbles: true }));
              changed = true;
            }
            break;
          }
        }
      }

      var tenorBtns = document.querySelectorAll('[data-tenor], .tenor-btn, .tenor-chip, button');
      for (var b = 0; b < tenorBtns.length; b++) {
        var btn = tenorBtns[b];
        if (btn.closest('#honda-virtual-host, #honda-ws-control-bar, #liveModal')) continue;
        var dt = btn.getAttribute('data-tenor');
        var bTxt = (btn.textContent || '').trim();
        if ((dt && parseInt(dt, 10) === tenorVal) || bTxt === String(tenorVal) || bTxt === tenorVal + ' bln') {
          btn.click();
          changed = true;
          break;
        }
      }
    }

    return changed;
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled) return;

    var norm = normalizeText(text);
    var dpVal = parseDpRupiah(norm);
    var tenorVal = parseTenorBulan(norm);
    var motorChanged = matchMotorOption(norm);
    var paramChanged = applyDpAndTenor(dpVal, tenorVal);

    var fnNames = [
      'handleIncomingSimChat',
      'processSimulationQuery',
      'parseLiveComment',
      'applyLiveComment',
      'handleLiveChat',
      'runChatSimulation',
      'applyVoiceOrChatText'
    ];

    for (var i = 0; i < fnNames.length; i++) {
      var fn = window[fnNames[i]];
      if (typeof fn === 'function') {
        try { fn(text, user); } catch (e1) {
          try { fn(user, text); } catch (e2) {}
        }
      }
    }

    if (!motorChanged && !paramChanged) {
      var input =
        document.getElementById('liveChatInput') ||
        document.getElementById('simQueryInput') ||
        document.getElementById('chatInput') ||
        document.getElementById('voiceInput') ||
        document.querySelector('input[data-sim-input], input[type="search"], input[type="text"]');

      if (input) {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
      }
    }

    if (typeof window.recalculate === 'function') {
      try { window.recalculate(); } catch (eR) {}
    }

    try {
      document.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: { user: user || 'penonton', comment: text, autoApplied: motorChanged || paramChanged }
      }));
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: { user: user || 'penonton', comment: text, autoApplied: motorChanged || paramChanged }
      }));
    } catch (eEv) {}
  }

  function applySimulationChat(payload) {
    if (!payload || !payload.comment) return;
    var text = String(payload.comment).trim();
    if (!text) return;
    dispatchCommentToSim(text, payload.user || 'penonton');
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

    if (msg.type === 'chat') {
      triggerSimPopupOnce(msg.user, msg.comment);
      applySimulationChat(msg);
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

    ws.onopen = function () {
      renderStatusBar();
    };

    ws.onmessage = function (event) {
      handleServerMessage(event.data);
    };

    ws.onerror = function () {
      renderStatusBar();
    };

    ws.onclose = function () {
      isLiveConnected = false;
      renderStatusBar();
      scheduleReconnect();
    };
  }

  window.setHondaAutoSim = setAutoSimEnabled;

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
