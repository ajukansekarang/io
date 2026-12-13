/* =========================================================
   tiktok-listener.js — VERSI FINAL (BAGIAN 1 OF 2)
   ========================================================= */
(function () {
  'use strict';

  var ws = null;
  var isLiveChatEnabled = false;
  var toggleBtn = null;
  var reconnectTimer = null;
  var holdTimer = null;
  var isHold = false;

  var style = document.createElement('style');
  style.textContent = [
    '#live-chat-toggle-btn {',
    '  position: fixed; bottom: 20px; right: 20px; z-index: 1000;',
    '  display: flex; align-items: center; gap: 6px; padding: 10px 16px;',
    '  border-radius: 50px; font-size: 13px; font-weight: 800; border: none;',
    '  background: #FFFFFF; color: #111827; cursor: pointer;',
    '  box-shadow: 0 4px 16px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.8);',
    '  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);',
    '}',
    '#live-chat-toggle-btn.active {',
    '  background: #E60012; color: #FFFFFF; box-shadow: 0 4px 16px rgba(230,0,18,0.35);',
    '}',
    '#live-chat-toggle-btn .live-dot {',
    '  width: 8px; height: 8px; border-radius: 50%; background: #6B7280;',
    '}',
    '#live-chat-toggle-btn.active .live-dot {',
    '  background: #FFFFFF; animation: blinkDot 1s infinite alternate;',
    '}',
    '@keyframes blinkDot { from { opacity: 0.3; } to { opacity: 1; } }',
    '#tiktok-asker-badge {',
    '  position: fixed; top: 12px; left: 50%; transform: translate(-50%, -100%);',
    '  background: rgba(255, 255, 255, 0.94); color: #111827; border: 1px solid rgba(255,255,255,0.9);',
    '  backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);',
    '  padding: 8px 16px; border-radius: 40px; box-shadow: 0 10px 30px rgba(0,0,0,0.12);',
    '  display: flex; align-items: center; gap: 8px; z-index: 99999; pointer-events: none;',
    '  opacity: 0; transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease;',
    '  max-width: 90vw; min-width: 260px;',
    '}',
    '#tiktok-asker-badge.ios-notif-show {',
    '  transform: translate(-50%, 0); opacity: 1;',
    '}',
    '#tiktok-asker-badge .avatar {',
    '  width: 32px; height: 32px; border-radius: 50%; background: #E60012; color: #FFF;',
    '  display: grid; place-items: center; font-weight: 800; font-size: 14px; flex-shrink: 0;',
    '}',
    '#tiktok-asker-badge .body { flex: 1; min-width: 0; }',
    '#tiktok-asker-badge .user { font-size: 11px; font-weight: 800; color: #E60012; display: flex; align-items: center; justify-content: space-between; }',
    '#tiktok-asker-badge .user span { font-size: 9px; color: #9CA3AF; text-transform: uppercase; letter-spacing: 0.4px; }',
    '#tiktok-asker-badge .msg { font-size: 12px; font-weight: 600; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }'
  ].join('\n');
  document.head.appendChild(style);

  function createNotificationBadge() {
    var b = document.getElementById('tiktok-asker-badge');
    if (!b) {
      b = document.createElement('div');
      b.id = 'tiktok-asker-badge';
      b.innerHTML = [
        '<div class="avatar">💬</div>',
        '<div class="body">',
        '  <div class="user"><strong id="asker-name">@user</strong><span>LIVE CHAT</span></div>',
        '  <div class="msg" id="asker-msg">memuat komentar...</div>',
        '</div>'
      ].join('');
      document.body.appendChild(b);
    }
    return b;
  }

  function triggerHold() {
    isHold = true;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(function () { isHold = false; }, 8500);
  }

  window.holdTikTokListener = triggerHold;
  /* === SAMBUNGAN BAGIAN 2 OF 2 === */
  function showAskerNotif(user, comment) {
    var b = createNotificationBadge();
    document.getElementById('asker-name').textContent = '@' + user;
    document.getElementById('asker-msg').textContent = comment;

    b.classList.add('ios-notif-show');
    setTimeout(function () {
      b.classList.remove('ios-notif-show');
    }, 2800);
  }

  function handleIncomingChat(data) {
    if (isHold || !isLiveChatEnabled) return;

    var user = data.user || 'penonton';
    var comment = String(data.comment || '').trim();
    if (!comment) return;

    if (window.runHondaVoiceCommand) {
      // Panggil proses perintah
      window.runHondaVoiceCommand(comment);
      showAskerNotif(user, comment);
    }
  }

  function connectWS() {
    clearTimeout(reconnectTimer);
    ws = new WebSocket('ws://127.0.0.1:8080');

    ws.onopen = function () {
      console.log('[WS] Terhubung ke Termux server.js');
    };

    ws.onmessage = function (event) {
      try {
        var data = JSON.parse(event.data);
        handleIncomingChat(data);
      } catch (e) {
        console.error('[WS] Error parsing data:', e);
      }
    };

    ws.onclose = function () {
      console.log('[WS] Terputus. Mencoba terhubung ulang dalam 4 detik...');
      reconnectTimer = setTimeout(connectWS, 4000);
    };

    ws.onerror = function () {
      ws.close();
    };
  }

  function init() {
    if (document.getElementById('live-chat-toggle-btn')) return;

    toggleBtn = document.createElement('button');
    toggleBtn.id = 'live-chat-toggle-btn';
    toggleBtn.innerHTML = '<span class="live-dot"></span><span>Live Chat</span>';
    document.body.appendChild(toggleBtn);

    try {
      var saved = localStorage.getItem('tiktok-live-chat-enabled');
      if (saved === 'true') {
        isLiveChatEnabled = true;
        toggleBtn.classList.add('active');
        toggleBtn.innerHTML = '<span class="live-dot"></span><span>Live Chat ON</span>';
      }
    } catch (e) {}

    toggleBtn.addEventListener('click', function () {
      isLiveChatEnabled = !isLiveChatEnabled;
      if (isLiveChatEnabled) {
        toggleBtn.classList.add('active');
        toggleBtn.innerHTML = '<span class="live-dot"></span><span>Live Chat ON</span>';
      } else {
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = '<span class="live-dot"></span><span>Live Chat</span>';
      }
      try {
        localStorage.setItem('tiktok-live-chat-enabled', isLiveChatEnabled);
      } catch (e) {}
    });

    connectWS();

    // Tahan intervensi chat jika pengguna menyentuh slider secara manual
    var sliders = document.querySelectorAll('input[type="range"]');
    for (var i = 0; i < sliders.length; i++) {
      sliders[i].addEventListener('input', triggerHold);
      sliders[i].addEventListener('touchstart', triggerHold);
    }

    // Tahan intervensi chat jika pengguna memilih tenor manual
    var tChips = document.getElementById('tenorChips');
    if (tChips) {
      tChips.addEventListener('click', triggerHold);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
