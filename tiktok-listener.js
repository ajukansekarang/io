/* =========================================================
   tiktok-listener.js — VERSI RAPI LANSKAP (BAGIAN 1/2)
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
  var layoutObserver = null;

  function injectStyles() {
    if (document.getElementById('tiktok-listener-style')) return;
    var style = document.createElement('style');
    style.id = 'tiktok-listener-style';
    style.textContent = [
      '#tiktok-live-toggle {',
      '  position: fixed; right: 16px; bottom: 16px; z-index: 9998;',
      '  padding: 9px 14px; border-radius: 999px; font-weight: 800; font-size: 12px;',
      '  line-height: 1.2; border: none; color: #FFF; cursor: pointer;',
      '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);',
      '  transition: transform 0.2s ease, background 0.25s ease;',
      '}',
      '#tiktok-live-toggle:active { transform: scale(0.95); }',
      '#tiktok-asker-badge {',
      '  position: fixed; top: 12px; left: 50%; z-index: 9997;',
      '  transform: translate(-50%, -150%);',
      '  background: rgba(17, 24, 39, 0.94); color: #FFF;',
      '  padding: 7px 14px; border-radius: 999px; font-size: 12px; font-weight: 700;',
      '  max-width: 78vw; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.24);',
      '  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);',
      '  opacity: 0; pointer-events: none;',
      '  transition: transform 0.3s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.22s ease;',
      '}',
      '#tiktok-asker-badge.ios-notif-show {',
      '  opacity: 1; transform: translate(-50%, 0);',
      '}',
      '#tiktok-asker-badge strong { color: #FF4D5A; font-weight: 800; }',
      '@media (orientation: landscape) {',
      '  body { padding-bottom: 64px; }',
      '  #tiktok-live-toggle { right: 18px; bottom: 14px; padding: 8px 13px; font-size: 11px; }',
      '  #tiktok-asker-badge { top: 10px; max-width: 62vw; font-size: 11px; padding: 6px 13px; }',
      '  .honda-landscape-pill-fix {',
      '    position: static !important; transform: none !important;',
      '    margin: 0 auto 10px auto !important; max-width: 100% !important;',
      '  }',
      '}'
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
    var safeUser = String(user || 'penonton').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var safeComment = String(comment || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    badge.innerHTML = '💬 <strong>@' + safeUser + '</strong>: ' + safeComment;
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
  function applyLandscapeCleanup() {
    var isLandscape = window.innerWidth > window.innerHeight;
    var candidates = document.querySelectorAll('div, span');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el || el.id === 'tiktok-live-toggle' || el.id === 'tiktok-asker-badge') continue;
      if (el.closest && (el.closest('button') || el.closest('input'))) continue;

      var cs = window.getComputedStyle(el);
      var rect = el.getBoundingClientRect();
      var looksLikeFloatingCenterPill =
        isLandscape &&
        (cs.position === 'fixed' || cs.position === 'absolute') &&
        rect.width > 120 &&
        rect.width < window.innerWidth * 0.65 &&
        rect.height > 36 &&
        rect.height < 130 &&
        rect.top > window.innerHeight * 0.12 &&
        rect.top < window.innerHeight * 0.65;

      if (looksLikeFloatingCenterPill) {
        el.classList.add('honda-landscape-pill-fix');
      } else if (!isLandscape && el.classList.contains('honda-landscape-pill-fix')) {
        el.classList.remove('honda-landscape-pill-fix');
      }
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
      applyLandscapeCleanup();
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
          setTimeout(applyLandscapeCleanup, 120);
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

  window.addEventListener('resize', applyLandscapeCleanup);

  if (document.body && typeof MutationObserver !== 'undefined') {
    layoutObserver = new MutationObserver(function () {
      applyLandscapeCleanup();
    });
    layoutObserver.observe(document.body, { childList: true, subtree: true });
  }

  renderButton();
  applyLandscapeCleanup();
  connectWS();
})();
