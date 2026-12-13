/* =========================================================
   tiktok-listener.js — VERSI FINAL (Status Jelas + Notif Penanya)
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var socket = null;
  var enabled = true;
  var isLiveConnected = false;
  var reconnectTimer = null;
  var isPaused = false;
  var pauseTimer = null;
  var notifTimer = null;

  function injectStyles() {
    if (document.getElementById('tiktok-listener-style')) return;
    var style = document.createElement('style');
    style.id = 'tiktok-listener-style';
    style.textContent = [
      '#tiktok-live-toggle {',
      '  position: fixed; right: 14px; bottom: 14px; z-index: 9998;',
      '  padding: 10px 14px; border-radius: 999px; font-weight: 800; font-size: 12px;',
      '  border: none; color: #FFF; cursor: pointer;',
      '  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);',
      '  transition: transform 0.2s ease, background 0.25s ease;',
      '}',
      '#tiktok-live-toggle:active { transform: scale(0.95); }',
      '#tiktok-asker-badge {',
      '  position: fixed; top: 14px; left: 50%; z-index: 9997;',
      '  transform: translate(-50%, -140%);',
      '  background: rgba(17, 24, 39, 0.92); color: #FFF;',
      '  padding: 8px 16px; border-radius: 999px; font-size: 12px; font-weight: 700;',
      '  max-width: 90vw; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);',
      '  backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);',
      '  opacity: 0; pointer-events: none;',
      '  transition: transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.25s ease;',
      '}',
      '#tiktok-asker-badge.ios-notif-show {',
      '  opacity: 1; transform: translate(-50%, 0);',
      '}',
      '#tiktok-asker-badge strong { color: #FF1F32; font-weight: 800; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  injectStyles();

  var btn = document.createElement('button');
  btn.id = 'tiktok-live-toggle';
  btn.type = 'button';
  document.body.appendChild(btn);

  var badge = document.createElement('div');
  badge.id = 'tiktok-asker-badge';
  document.body.appendChild(badge);

  function showAskerNotif(user, comment) {
    badge.innerHTML = '💬 <strong>@' + (user || 'penonton') + '</strong>: ' + comment;
    badge.classList.add('ios-notif-show');
    clearTimeout(notifTimer);
    notifTimer = setTimeout(function () {
      badge.classList.remove('ios-notif-show');
    }, 4500);
  }

  function renderButton() {
    if (!enabled) {
      btn.textContent = 'Live Chat OFF';
      btn.style.background = '#555555';
      return;
    }
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      btn.textContent = 'Menghubungkan...';
      btn.style.background = '#B91C1C';
      return;
    }
    if (isLiveConnected) {
      btn.textContent = 'Live Terhubung';
      btn.style.background = '#16A34A';
    } else {
      btn.textContent = 'Menunggu Live...';
      btn.style.background = '#D97706';
    }
  }

  window.holdTikTokListener = function () {
    isPaused = true;
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(function () {
      isPaused = false;
    }, 5000);
  };

  function connectWS() {
    if (!enabled) return;
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    socket = new WebSocket(WS_URL);
    renderButton();

    socket.onopen = function () {
      renderButton();
    };

    socket.onmessage = function (ev) {
      try {
        var msg = JSON.parse(ev.data);
        if (msg.type === 'status') {
          isLiveConnected = !!msg.tiktokConnected;
          renderButton();
          return;
        }
        if (msg.type === 'chat' && !isPaused && typeof window.runHondaVoiceCommand === 'function') {
          isLiveConnected = true;
          renderButton();
          showAskerNotif(msg.user, msg.comment);
          window.runHondaVoiceCommand(msg.comment);
        }
      } catch (e) {}
    };

    socket.onclose = function () {
      isLiveConnected = false;
      renderButton();
      clearTimeout(reconnectTimer);
      if (enabled) reconnectTimer = setTimeout(connectWS, 3000);
    };

    socket.onerror = function () {
      isLiveConnected = false;
      renderButton();
    };
  }

  btn.addEventListener('click', function () {
    enabled = !enabled;
    if (enabled) {
      connectWS();
    } else {
      clearTimeout(reconnectTimer);
      isLiveConnected = false;
      if (socket) socket.close();
    }
    renderButton();
  });

  renderButton();
  connectWS();
})();
