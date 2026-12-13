/* =========================================================
   tiktok-listener.js — Listener WS + Pemicu Simulasi (1/2)
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var SIM_POPUP_DEDUP_MS = 2000;

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var lastSimPopupKey = '';
  var lastSimPopupAt = 0;

  function ensureStatusChip() {
    var chip = document.getElementById('honda-ws-status-chip');
    if (chip) return chip;

    chip = document.createElement('div');
    chip.id = 'honda-ws-status-chip';
    chip.style.cssText = [
      'position:fixed;',
      'bottom:14px;',
      'left:14px;',
      'z-index:9997;',
      'padding:6px 11px;',
      'border-radius:999px;',
      'font-size:11px;',
      'font-weight:800;',
      'letter-spacing:0.2px;',
      'background:rgba(24,24,27,0.82);',
      'backdrop-filter:blur(10px);',
      '-webkit-backdrop-filter:blur(10px);',
      'color:#FFFFFF;',
      'border:1px solid rgba(255,255,255,0.2);',
      'box-shadow:0 4px 14px rgba(0,0,0,0.25);',
      'pointer-events:none;'
    ].join('');
    document.body.appendChild(chip);
    return chip;
  }

  function renderStatusChip() {
    var chip = ensureStatusChip();
    if (!ws || ws.readyState !== 1) {
      chip.textContent = 'WS Off';
      chip.style.borderColor = 'rgba(230,0,18,0.65)';
      return;
    }
    if (isLiveConnected) {
      chip.textContent = 'Live Aktif';
      chip.style.borderColor = '#1DA851';
    } else {
      chip.textContent = 'Menunggu Live...';
      chip.style.borderColor = '#E60012';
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
  function dispatchCommentToSim(text, user) {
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
        try {
          fn(text, user);
        } catch (e1) {
          try { fn(user, text); } catch (e2) {}
        }
      }
    }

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

      var form = input.closest('form');
      if (form && typeof form.requestSubmit === 'function') {
        try { form.requestSubmit(); } catch (eForm) {}
      }
    }

    var submitBtn =
      document.getElementById('simSubmitBtn') ||
      document.getElementById('liveChatSubmit') ||
      document.querySelector('[data-sim-submit], .sim-submit-btn');

    if (submitBtn && typeof submitBtn.click === 'function') {
      try { submitBtn.click(); } catch (eBtn) {}
    }

    try {
      document.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: { user: user || 'penonton', comment: text }
      }));
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: { user: user || 'penonton', comment: text }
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
      return;
    }

    if (msg.type === 'status') {
      isLiveConnected = !!msg.tiktokConnected;
      renderStatusChip();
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
    renderStatusChip();

    try {
      ws = new WebSocket(WS_URL);
    } catch (e) {
      scheduleReconnect();
      return;
    }

    ws.onopen = function () {
      renderStatusChip();
    };

    ws.onmessage = function (event) {
      handleServerMessage(event.data);
    };

    ws.onerror = function () {
      renderStatusChip();
    };

    ws.onclose = function () {
      isLiveConnected = false;
      renderStatusChip();
      scheduleReconnect();
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', connectWS);
  } else {
    connectWS();
  }
})();
