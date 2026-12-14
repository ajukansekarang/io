/* =========================================================
   live-events.js — iOS Glass Chat Banner & Compact Event Pill
   ========================================================= */
(function () {
  'use strict';

  var CHAT_DURATION_MS = 2600;  // Durasi pop-up komentar (2.6 detik)
  var EVENT_DURATION_MS = 2000; // Durasi pop-up join/follow/like/share (2 detik)

  var chatHideTimer = null;
  var eventHideTimer = null;
  var currentEventPriority = 0;

  function injectIosPopupStyles() {
    if (document.getElementById('honda-ios-popup-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-ios-popup-styles';
    style.textContent = [
      /* --- 1. iOS NOTIFICATION BANNER (KOMENTAR SIMULASI) --- */
      '#honda-ios-chat-toast {',
      '  position: fixed;',
      '  top: calc(12px + env(safe-area-inset-top));',
      '  left: 16px;',
      '  right: 16px;',
      '  max-width: 448px;',
      '  margin: 0 auto;',
      '  z-index: 9999;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 11px;',
      '  padding: 10px 14px;',
      '  border-radius: 18px;',
      '  background: rgba(255, 255, 255, 0.86);',
      '  backdrop-filter: blur(22px) saturate(180%);',
      '  -webkit-backdrop-filter: blur(22px) saturate(180%);',
      '  border: 0.5px solid rgba(0, 0, 0, 0.09);',
      '  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06);',
      '  color: #111827;',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  transform: translate3d(0, -18px, 0) scale(0.96);',
      '  transition: opacity 0.24s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      ':root[data-theme="dark"] #honda-ios-chat-toast {',
      '  background: rgba(28, 28, 30, 0.88);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.14);',
      '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.48);',
      '  color: #F9FAFB;',
      '}',
      '#honda-ios-chat-toast.is-visible {',
      '  opacity: 1;',
      '  transform: translate3d(0, 0, 0) scale(1);',
      '}',
      '.h-chat-avatar {',
      '  width: 34px;',
      '  height: 34px;',
      '  border-radius: 50%;',
      '  flex-shrink: 0;',
      '  display: grid;',
      '  place-items: center;',
      '  font-size: 13px;',
      '  font-weight: 800;',
      '  color: #FFFFFF;',
      '  background: linear-gradient(135deg, #E60012 0%, #FF4D5A 100%);',
      '  box-shadow: 0 2px 6px rgba(230, 0, 18, 0.28);',
      '}',
      '.h-chat-body {',
      '  flex: 1;',
      '  min-width: 0;',
      '}',
      '.h-chat-top {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 1px;',
      '}',
      '.h-chat-user {',
      '  font-size: 12px;',
      '  font-weight: 700;',
      '  letter-spacing: -0.01em;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.h-chat-badge {',
      '  font-size: 9.5px;',
      '  font-weight: 700;',
      '  letter-spacing: 0.04em;',
      '  text-transform: uppercase;',
      '  padding: 1.5px 6px;',
      '  border-radius: 999px;',
      '  background: rgba(230, 0, 18, 0.10);',
      '  color: #E60012;',
      '  flex-shrink: 0;',
      '}',
      ':root[data-theme="dark"] .h-chat-badge {',
      '  background: rgba(255, 69, 58, 0.20);',
      '  color: #FF6961;',
      '}',
      '.h-chat-msg {',
      '  font-size: 13.5px;',
      '  font-weight: 600;',
      '  line-height: 1.3;',
      '  letter-spacing: -0.01em;',
      '  display: -webkit-box;',
      '  -webkit-line-clamp: 2;',
      '  -webkit-box-orient: vertical;',
      '  overflow: hidden;',
      '}',

      /* --- 2. iOS COMPACT EVENT PILL (JOIN / FOLLOW / LIKE / SHARE) --- */
      '#honda-ios-event-pill {',
      '  position: fixed;',
      '  top: calc(64px + env(safe-area-inset-top));',
      '  right: 16px;',
      '  max-width: 245px;',
      '  z-index: 9998;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 6px 12px 6px 7px;',
      '  border-radius: 999px;',
      '  background: rgba(255, 255, 255, 0.85);',
      '  backdrop-filter: blur(18px) saturate(180%);',
      '  -webkit-backdrop-filter: blur(18px) saturate(180%);',
      '  border: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.10);',
      '  color: #1F2937;',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  transform: translate3d(14px, 0, 0) scale(0.94);',
      '  transition: opacity 0.2s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      ':root[data-theme="dark"] #honda-ios-event-pill {',
      '  background: rgba(32, 32, 35, 0.86);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.13);',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42);',
      '  color: #F3F4F6;',
      '}',
      '#honda-ios-event-pill.is-visible {',
      '  opacity: 1;',
      '  transform: translate3d(0, 0, 0) scale(1);',
      '}',
      '.h-ev-icon {',
      '  width: 22px;',
      '  height: 22px;',
      '  border-radius: 50%;',
      '  flex-shrink: 0;',
      '  display: grid;',
      '  place-items: center;',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  color: #FFFFFF;',
      '}',
      '.h-ev-text {',
      '  font-size: 11.5px;',
      '  font-weight: 600;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  letter-spacing: -0.01em;',
      '}',
      '.h-ev-text strong {',
      '  font-weight: 800;',
      '}',

      /* --- PENYESUAIAN LAYAR LANDSCAPE HP --- */
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  #honda-ios-chat-toast {',
      '    top: 10px;',
      '    left: 12px;',
      '    right: auto;',
      '    margin: 0;',
      '    width: calc(50% - 18px);',
      '    max-width: none;',
      '    padding: 8px 12px;',
      '    border-radius: 15px;',
      '  }',
      '  #honda-ios-event-pill {',
      '    top: 12px;',
      '    right: 16px;',
      '    max-width: 230px;',
      '  }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function getOrCreateChatToast() {
    injectIosPopupStyles();
    var el = document.getElementById('honda-ios-chat-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-chat-toast';
      el.innerHTML = [
        '<div class="h-chat-avatar" id="hChatAvatar">P</div>',
        '<div class="h-chat-body">',
        '  <div class="h-chat-top">',
        '    <span class="h-chat-user" id="hChatUser">Penonton</span>',
        '    <span class="h-chat-badge">Live Chat</span>',
        '  </div>',
        '  <div class="h-chat-msg" id="hChatMsg"></div>',
        '</div>'
      ].join('');
      document.body.appendChild(el);
    }
    return el;
  }

  function getOrCreateEventPill() {
    injectIosPopupStyles();
    var el = document.getElementById('honda-ios-event-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-event-pill';
      el.innerHTML = [
        '<span class="h-ev-icon" id="hEvIcon">👋</span>',
        '<span class="h-ev-text" id="hEvText"></span>'
      ].join('');
      document.body.appendChild(el);
    }
    return el;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================
     1. FUNGSI POP-UP KOMENTAR SIMULASI (iOS BANNER)
     ========================================================= */
  function showIosSimChat(user, comment) {
    if (!comment) return;
    var toast = getOrCreateChatToast();
    var cleanUser = String(user || 'Penonton').trim();
    var initial = cleanUser.replace(/^@+/, '').charAt(0).toUpperCase() || 'P';

    document.getElementById('hChatAvatar').textContent = initial;
    document.getElementById('hChatUser').textContent = cleanUser;
    document.getElementById('hChatMsg').textContent = String(comment).trim();

    clearTimeout(chatHideTimer);
    toast.classList.remove('is-visible');
    void toast.offsetWidth; // Restart animasi halus saat chat baru masuk
    toast.classList.add('is-visible');

    chatHideTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, CHAT_DURATION_MS);
  }

  /* =========================================================
     2. FUNGSI POP-UP EVENT LIVE (JOIN / FOLLOW / LIKE / SHARE)
     ========================================================= */
  function parseEventMeta(msg) {
    var rawType = String(
      (msg && (msg.eventType || msg.event || msg.action || msg.kind || msg.subType)) || 'join'
    ).toLowerCase();
    var user = escapeHtml((msg && (msg.user || msg.nickname || msg.uniqueId || msg.username)) || 'Penonton');

    if (rawType.indexOf('follow') !== -1 || rawType.indexOf('ikut') !== -1) {
      return {
        priority: 4,
        icon: '＋',
        bg: 'linear-gradient(135deg, #FF2D55, #FF375F)',
        html: '<strong>' + user + '</strong> mulai mengikuti'
      };
    }
    if (rawType.indexOf('share') !== -1 || rawType.indexOf('bagi') !== -1) {
      return {
        priority: 3,
        icon: '↗',
        bg: 'linear-gradient(135deg, #28CD41, #34C759)',
        html: '<strong>' + user + '</strong> membagikan live'
      };
    }
    if (rawType.indexOf('like') !== -1 || rawType.indexOf('tap') !== -1) {
      var count = (msg && (msg.likeCount || msg.count)) ? Number(msg.likeCount || msg.count) : 0;
      var suffix = count > 1 ? ' (' + count + 'x)' : '';
      return {
        priority: 2,
        icon: '♥',
        bg: 'linear-gradient(135deg, #FF3B30, #FF6961)',
        html: '<strong>' + user + '</strong> tap-tap layar' + suffix
      };
    }
    return {
      priority: 1,
      icon: '👋',
      bg: 'linear-gradient(135deg, #007AFF, #32ADE6)',
      html: '<strong>' + user + '</strong> bergabung'
    };
  }

  function showIosLiveEvent(msg) {
    if (!msg || typeof msg !== 'object') return;
    var meta = parseEventMeta(msg);
    var pill = getOrCreateEventPill();
    var isCurrentlyShown = pill.classList.contains('is-visible');

    // Jangan timpa notifikasi Follow/Share yang masih tampil dengan notif Join biasa
    if (isCurrentlyShown && meta.priority < currentEventPriority) {
      return;
    }

    currentEventPriority = meta.priority;
    var iconEl = document.getElementById('hEvIcon');
    var textEl = document.getElementById('hEvText');

    iconEl.textContent = meta.icon;
    iconEl.style.background = meta.bg;
    textEl.innerHTML = meta.html;

    clearTimeout(eventHideTimer);
    pill.classList.remove('is-visible');
    void pill.offsetWidth;
    pill.classList.add('is-visible');

    eventHideTimer = setTimeout(function () {
      pill.classList.remove('is-visible');
      currentEventPriority = 0;
    }, EVENT_DURATION_MS);
  }

  function bindGlobalPopupHandlers() {
    window.showHondaSimChat = showIosSimChat;
    window.showHondaLiveEvent = showIosLiveEvent;
  }

  bindGlobalPopupHandlers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalPopupHandlers);
  }
  window.addEventListener('load', bindGlobalPopupHandlers);

  // Fungsi tes cepat dari console browser
  window.testHondaPopup = function () {
    showIosSimChat('kang_asep_bdg', 'Beat Deluxe DP 3jt tenor 35 sabaraha?');
    setTimeout(function () {
      showIosLiveEvent({ eventType: 'follow', user: 'teh_rina' });
    }, 400);
  };
})();
