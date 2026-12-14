/* =========================================================
   live-events.js — Water-Drop Top Event Pill & Picker Chat Card
   ========================================================= */
(function () {
  'use strict';

  var CHAT_DURATION_MS = 2600;  // Durasi kartu komentar di area Tipe Motor (2.6 detik)
  var EVENT_DURATION_MS = 1900; // Durasi water-drop notif event di atas (1.9 detik)

  var chatHideTimer = null;
  var eventHideTimer = null;
  var currentEventPriority = 0;

  function injectIosOverlayStyles() {
    if (document.getElementById('honda-ios-popup-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-ios-popup-styles';
    style.textContent = [
      '#honda-assistant-speech, .live-event-toast, .vh-event-toast { display: none !important; }',

      /* --- 1. KARTU KOMENTAR iOS (MENIMPA PAS UKURAN KARTU TIPE MOTOR) --- */
      '#honda-ios-chat-toast {',
      '  position: fixed;',
      '  z-index: 2147483645;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 12px;',
      '  padding: 12px 16px;',
      '  border-radius: 18px;',
      '  background: rgba(255, 255, 255, 0.95);',
      '  backdrop-filter: blur(22px) saturate(185%);',
      '  -webkit-backdrop-filter: blur(22px) saturate(185%);',
      '  border: 1px solid rgba(230, 0, 18, 0.22);',
      '  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(230, 0, 18, 0.08);',
      '  color: #1A1A1A;',
      '  pointer-events: none;',
      '  box-sizing: border-box;',
      '  opacity: 0;',
      '  transform: scale(0.95);',
      '  transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      ':root[data-theme="dark"] #honda-ios-chat-toast {',
      '  background: rgba(28, 28, 30, 0.95);',
      '  border: 1px solid rgba(255, 69, 58, 0.32);',
      '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);',
      '  color: #FFFFFF;',
      '}',
      '#honda-ios-chat-toast.is-visible {',
      '  opacity: 1;',
      '  transform: scale(1);',
      '}',
      '.h-chat-avatar {',
      '  width: 42px;',
      '  height: 42px;',
      '  border-radius: 13px;',
      '  flex-shrink: 0;',
      '  display: grid;',
      '  place-items: center;',
      '  font-size: 16px;',
      '  font-weight: 900;',
      '  color: #FFFFFF;',
      '  background: linear-gradient(135deg, #E60012 0%, #FF3B4E 100%);',
      '  box-shadow: 0 4px 12px rgba(230, 0, 18, 0.28);',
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
      '  margin-bottom: 2px;',
      '}',
      '.h-chat-user {',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  letter-spacing: 0.02em;',
      '  color: #E60012;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      ':root[data-theme="dark"] .h-chat-user {',
      '  color: #FF6961;',
      '}',
      '.h-chat-badge {',
      '  font-size: 9.5px;',
      '  font-weight: 700;',
      '  padding: 1.5px 7px;',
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
      '  font-size: 14px;',
      '  font-weight: 700;',
      '  line-height: 1.28;',
      '  letter-spacing: -0.015em;',
      '  display: -webkit-box;',
      '  -webkit-line-clamp: 2;',
      '  -webkit-box-orient: vertical;',
      '  overflow: hidden;',
      '}',

      /* --- 2. DYNAMIC WATER DROP EVENT PILL (MUNCUR DARI ATAS) --- */
      '@keyframes hondaWaterDropIn {',
      '  0% {',
      '    opacity: 0;',
      '    transform: translate3d(-50%, -18px, 0) scale(0.45, 0.72);',
      '  }',
      '  45% {',
      '    opacity: 1;',
      '    transform: translate3d(-50%, 3px, 0) scale(1.06, 0.94);',
      '  }',
      '  72% {',
      '    transform: translate3d(-50%, -1px, 0) scale(0.98, 1.03);',
      '  }',
      '  100% {',
      '    opacity: 1;',
      '    transform: translate3d(-50%, 0, 0) scale(1, 1);',
      '  }',
      '}',
      '@keyframes hondaWaterDropOut {',
      '  0% {',
      '    opacity: 1;',
      '    transform: translate3d(-50%, 0, 0) scale(1, 1);',
      '  }',
      '  100% {',
      '    opacity: 0;',
      '    transform: translate3d(-50%, -12px, 0) scale(0.65, 0.8);',
      '  }',
      '}',
      '#honda-ios-event-pill {',
      '  position: fixed;',
      '  top: calc(4px + env(safe-area-inset-top));',
      '  margin: 0;',
      '  max-width: min(76vw, 290px);',
      '  z-index: 2147483647;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 6px 14px 6px 8px;',
      '  border-radius: 999px;',
      '  background: rgba(255, 255, 255, 0.92);',
      '  backdrop-filter: blur(22px) saturate(185%);',
      '  -webkit-backdrop-filter: blur(22px) saturate(185%);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.75);',
      '  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.16), inset 0 1px 1px rgba(255, 255, 255, 0.9);',
      '  color: #111827;',
      '  pointer-events: none;',
      '  box-sizing: border-box;',
      '  opacity: 0;',
      '  transform: translate3d(-50%, -18px, 0) scale(0.45, 0.72);',
      '}',
      ':root[data-theme="dark"] #honda-ios-event-pill {',
      '  background: rgba(28, 28, 30, 0.92);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.18);',
      '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.14);',
      '  color: #F9FAFB;',
      '}',
      '#honda-ios-event-pill.is-visible {',
      '  animation: hondaWaterDropIn 0.46s cubic-bezier(0.22, 1.28, 0.36, 1) forwards;',
      '}',
      '#honda-ios-event-pill.is-hiding {',
      '  animation: hondaWaterDropOut 0.22s ease-in forwards;',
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
      '  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);',
      '}',
      '.h-ev-text {',
      '  font-size: 12px;',
      '  font-weight: 600;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  letter-spacing: -0.01em;',
      '}',
      '.h-ev-text strong {',
      '  font-weight: 800;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getRootMount() {
    return document.documentElement || document.body;
  }

  function syncChatCardToPickerBounds(card) {
    var picker = document.getElementById('openPicker');
    if (picker) {
      var rect = picker.getBoundingClientRect();
      if (rect.width > 60 && rect.height > 30) {
        var cs = window.getComputedStyle(picker);
        card.style.left = Math.round(rect.left) + 'px';
        card.style.top = Math.round(rect.top) + 'px';
        card.style.width = Math.round(rect.width) + 'px';
        card.style.height = Math.round(rect.height) + 'px';
        card.style.borderRadius = cs.borderRadius || '18px';
        return;
      }
    }
    card.style.left = '12px';
    card.style.top = '12px';
    card.style.width = 'min(440px, calc(100vw - 24px))';
    card.style.height = '72px';
  }

  function positionEventPillTopEdge(pill) {
    var picker = document.getElementById('openPicker');
    var resCard = document.getElementById('resultCard');
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isLandscape = vw > vh && vh <= 600;

    pill.style.top = 'calc(4px + env(safe-area-inset-top))';

    if (isLandscape && picker && resCard) {
      var pRect = picker.getBoundingClientRect();
      var rRect = resCard.getBoundingClientRect();
      if (pRect.width > 60 && rRect.width > 60) {
        var junctionX = Math.round(((pRect.right + rRect.left) / 2) - 18);
        pill.style.left = junctionX + 'px';
        return;
      }
    }

    pill.style.left = Math.round(vw / 2) + 'px';
  }
  function getOrCreateChatToast() {
    injectIosOverlayStyles();
    var el = document.getElementById('honda-ios-chat-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-chat-toast';
      el.innerHTML = [
        '<div class="h-chat-avatar" id="hChatAvatar">P</div>',
        '<div class="h-chat-body">',
        '  <div class="h-chat-top">',
        '    <span class="h-chat-user" id="hChatUser">@penonton</span>',
        '    <span class="h-chat-badge">Live Chat</span>',
        '  </div>',
        '  <div class="h-chat-msg" id="hChatMsg"></div>',
        '</div>'
      ].join('');
    }
    if (el.parentNode !== getRootMount()) {
      getRootMount().appendChild(el);
    }
    return el;
  }

  function getOrCreateEventPill() {
    injectIosOverlayStyles();
    var el = document.getElementById('honda-ios-event-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-event-pill';
      el.innerHTML = [
        '<span class="h-ev-icon" id="hEvIcon">👋</span>',
        '<span class="h-ev-text" id="hEvText"></span>'
      ].join('');
    }
    if (el.parentNode !== getRootMount()) {
      getRootMount().appendChild(el);
    }
    return el;
  }

  function showIosSimChat(user, comment) {
    if (!comment) return;
    var card = getOrCreateChatToast();
    var cleanUser = String(user || 'penonton').trim().replace(/^@+/, '') || 'penonton';
    var initial = cleanUser.charAt(0).toUpperCase() || 'P';

    document.getElementById('hChatAvatar').textContent = initial;
    document.getElementById('hChatUser').textContent = '@' + cleanUser;
    document.getElementById('hChatMsg').textContent = String(comment).trim();

    syncChatCardToPickerBounds(card);

    clearTimeout(chatHideTimer);
    card.classList.remove('is-visible');
    void card.offsetWidth;
    card.classList.add('is-visible');

    chatHideTimer = setTimeout(function () {
      card.classList.remove('is-visible');
    }, CHAT_DURATION_MS);
  }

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
    var isCurrentlyShown = pill.classList.contains('is-visible') && !pill.classList.contains('is-hiding');

    if (isCurrentlyShown && meta.priority < currentEventPriority) {
      return;
    }

    currentEventPriority = meta.priority;
    var iconEl = document.getElementById('hEvIcon');
    var textEl = document.getElementById('hEvText');

    iconEl.textContent = meta.icon;
    iconEl.style.background = meta.bg;
    textEl.innerHTML = meta.html;

    positionEventPillTopEdge(pill);

    clearTimeout(eventHideTimer);
    pill.classList.remove('is-visible', 'is-hiding');
    void pill.offsetWidth;
    pill.classList.add('is-visible');

    eventHideTimer = setTimeout(function () {
      pill.classList.remove('is-visible');
      pill.classList.add('is-hiding');
      currentEventPriority = 0;
      setTimeout(function () {
        if (!pill.classList.contains('is-visible')) {
          pill.classList.remove('is-hiding');
        }
      }, 240);
    }, EVENT_DURATION_MS);
  }

  function bindGlobalPopupHandlers() {
    window.showHondaSimChat = showIosSimChat;
    window.showHondaLiveEvent = showIosLiveEvent;
  }

  window.addEventListener('resize', function () {
    var card = document.getElementById('honda-ios-chat-toast');
    if (card && card.classList.contains('is-visible')) {
      syncChatCardToPickerBounds(card);
    }
    var pill = document.getElementById('honda-ios-event-pill');
    if (pill && pill.classList.contains('is-visible')) {
      positionEventPillTopEdge(pill);
    }
  });

  bindGlobalPopupHandlers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalPopupHandlers);
  }
  window.addEventListener('load', bindGlobalPopupHandlers);

  window.testHondaPopup = function () {
    showIosSimChat('kang_asep_bdg', 'PCX 160 CBS DP 10jt cicilan 3 tahun sabaraha?');
    setTimeout(function () {
      showIosLiveEvent({ eventType: 'follow', user: 'teh_rina' });
    }, 300);
  };
})();
