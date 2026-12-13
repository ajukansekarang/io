/* =========================================================
   tiktok-listener.js — RINGAN & AMAN UNTUK TOMBOL (1/2)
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
  var fixTimer = null;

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
      '  body { padding-bottom: 60px; }',
      '  #tiktok-live-toggle { right: 18px; bottom: 14px; padding: 8px 13px; font-size: 11px; }',
      '  #tiktok-asker-badge { top: 10px; max-width: 62vw; font-size: 11px; padding: 6px 13px; }',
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
  function fixDuplicateOtrText() {
    var nodes = document.querySelectorAll('div, p, span, td, th, li, strong');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.children.length > 2) continue;

      var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/harga\s*otr/i.test(txt)) continue;

      var rpMatches = txt.match(/Rp\s*[\d.,]+/gi);
      if (!rpMatches || rpMatches.length < 2) continue;

      var latestPrice = rpMatches[rpMatches.length - 1].trim();

      if (el.children.length === 0) {
        el.textContent = txt.replace(/(?:Rp\s*[\d.,]+\s*){2,}/i, latestPrice);
      } else {
        for (var j = 0; j < el.children.length; j++) {
          var child = el.children[j];
          var cTxt = (child.textContent || '').replace(/\s+/g, ' ').trim();
          var cRp = cTxt.match(/Rp\s*[\d.,]+/gi);
          if (cRp && cRp.length >= 2) {
            child.textContent = latestPrice;
          } else if (j < el.children.length - 1 && /Rp\s*[\d.,]+/i.test(cTxt)) {
            child.style.display = 'none';
          }
        }
      }
    }
  }

  function scheduleOtrFix() {
    clearTimeout(fixTimer);
    fixTimer = setTimeout(function () {
      try {
        fixDuplicateOtrText();
      } catch (e) {}
    }, 120);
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
          scheduleOtrFix();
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

  document.addEventListener('click', scheduleOtrFix, true);

  renderButton();
  connectWS();
})();
