/* =========================================================
   live-events.js — Popup Komentar, Event Live & Animasi Tada
   ========================================================= */
(function () {
  'use strict';

  var CHAT_DURATION_MS = 3400;
  var EVENT_DURATION_MS = 2200;

  var chatHideTimer = null;
  var eventHideTimer = null;
  var settleTimer = null;
  var tadaDebounceTimer = null;
  var lastCelebratedPrice = '';
  var currentEventPriority = 0;

  function ensureMotionAndPopupStyles() {
    if (document.getElementById('honda-ios-popup-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-ios-popup-styles';
    style.textContent = [
      '#honda-assistant-speech, .live-event-toast, .vh-event-toast, #honda-tada-pill { display: none !important; }',

      '@keyframes hondaStaggerShift {',
      '  0% { transform: translate3d(0, 6px, 0) scale(0.985); }',
      '  55% { transform: translate3d(0, -2px, 0) scale(1.008); }',
      '  100% { transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '.h-motion-stagger { animation: hondaStaggerShift 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }',

      '@keyframes hondaIdleFloat {',
      '  0%, 100% { transform: translate3d(0, 0px, 0); }',
      '  50% { transform: translate3d(0, -3.5px, 0); }',
      '}',
      '@keyframes hondaResultTadaPop {',
      '  0% { transform: translate3d(0, 4px, 0) scale(0.92); filter: brightness(1); }',
      '  38% { transform: translate3d(0, -6px, 0) scale(1.08); filter: brightness(1.28); }',
      '  70% { transform: translate3d(0, 1px, 0) scale(0.98); }',
      '  100% { transform: translate3d(0, 0, 0) scale(1); filter: brightness(1); }',
      '}',
      '@keyframes hondaCardShimmer {',
      '  0% { transform: translateX(-140%) skewX(-22deg); opacity: 0; }',
      '  30% { opacity: 0.78; }',
      '  100% { transform: translateX(240%) skewX(-22deg); opacity: 0; }',
      '}',
      '@keyframes hondaSparkleBurst {',
      '  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(0.35) rotate(0deg); }',
      '  100% { opacity: 0; transform: translate3d(var(--sx, 0px), var(--sy, -30px), 0) scale(1.15) rotate(150deg); }',
      '}',
      '.h-result-float-target { position: relative; display: inline-block; }',
      '.h-result-float-target.is-floating { animation: hondaIdleFloat 3.4s ease-in-out infinite; }',
      '.h-result-float-target.is-reacting { animation: hondaResultTadaPop 0.58s cubic-bezier(0.22, 1, 0.36, 1) both !important; }',
      '#honda-card-shimmer-beam {',
      '  position: absolute; top: 0; left: 0; width: 48%; height: 100%;',
      '  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,248,196,0.45) 50%, rgba(255,255,255,0) 100%);',
      '  pointer-events: none; opacity: 0; z-index: 2;',
      '}',
      '#honda-card-shimmer-beam.is-shimmering { animation: hondaCardShimmer 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards; }',
      '.h-sparkle-particle {',
      '  position: fixed; z-index: 2147483644; font-size: 13px; line-height: 1; color: #FFE066;',
      '  text-shadow: 0 2px 6px rgba(0,0,0,0.25); pointer-events: none; user-select: none;',
      '  animation: hondaSparkleBurst 0.68s cubic-bezier(0.16, 1, 0.3, 1) forwards;',
      '}',

      /* iOS Floating Notification Card untuk Komentar Penonton */
      '@keyframes hondaSpringIn {',
      '  0% { opacity: 0; transform: translate3d(0, 12px, 0) scale(0.94); }',
      '  60% { opacity: 1; transform: translate3d(0, -2px, 0) scale(1.015); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '@keyframes hondaSpringOut {',
      '  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  100% { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.95); }',
      '}',
      '#honda-ios-chat-toast {',
      '  position: fixed; z-index: 2147483645;',
      '  display: flex; align-items: center; gap: 10px;',
      '  padding: 8px 12px; border-radius: 16px;',
      '  background: rgba(255, 255, 255, 0.96);',
      '  backdrop-filter: blur(22px) saturate(180%); -webkit-backdrop-filter: blur(22px) saturate(180%);',
      '  border: 1px solid rgba(230, 0, 18, 0.22);',
      '  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(0,0,0,0.06);',
      '  color: #18181B; pointer-events: none; box-sizing: border-box;',
      '  opacity: 0; transform: translate3d(0, 12px, 0) scale(0.94);',
      '}',
      ':root[data-theme="dark"] #honda-ios-chat-toast {',
      '  background: rgba(28, 28, 30, 0.96); border-color: rgba(255, 69, 58, 0.32); color: #F4F4F5;',
      '}',
      '#honda-ios-chat-toast.is-visible { animation: hondaSpringIn 0.42s cubic-bezier(0.34, 1.4, 0.64, 1) forwards; }',
      '#honda-ios-chat-toast.is-hiding { animation: hondaSpringOut 0.22s ease forwards; }',
      '.h-chat-avatar {',
      '  width: 30px; height: 30px; border-radius: 10px; flex-shrink: 0;',
      '  display: grid; place-items: center; font-size: 12.5px; font-weight: 900; color: #FFF;',
      '  background: linear-gradient(135deg, #E60012 0%, #FF3B4E 100%);',
      '  box-shadow: 0 2px 8px rgba(230, 0, 18, 0.28);',
      '}',
      '.h-chat-body { flex: 1; min-width: 0; }',
      '.h-chat-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 1.5px; }',
      '.h-chat-user { font-size: 10.5px; font-weight: 800; color: #E60012; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      ':root[data-theme="dark"] .h-chat-user { color: #FF6961; }',
      '.h-chat-badge { font-size: 8.5px; font-weight: 700; padding: 1.5px 7px; border-radius: 999px; background: rgba(230, 0, 18, 0.10); color: #E60012; }',
      '.h-chat-msg { font-size: 12px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',

      /* Top Dynamic Pill untuk Join / Like / Share / Follow / Info */
      '@keyframes hondaSquashStretchIn {',
      '  0% { opacity: 0; transform: translate3d(-50%, -12px, 0) scale(1.08, 0.82); }',
      '  100% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1, 1); }',
      '}',
      '@keyframes hondaSquashStretchOut {',
      '  0% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1, 1); }',
      '  100% { opacity: 0; transform: translate3d(-50%, -8px, 0) scale(0.92, 0.84); }',
      '}',
      '#honda-ios-event-pill {',
      '  position: fixed; top: calc(10px + env(safe-area-inset-top)); margin: 0;',
      '  max-width: min(82vw, 310px); z-index: 2147483647;',
      '  display: inline-flex; align-items: center; gap: 7px; padding: 5px 12px 5px 7px;',
      '  border-radius: 999px; background: rgba(255, 255, 255, 0.96);',
      '  backdrop-filter: blur(18px) saturate(180%); -webkit-backdrop-filter: blur(18px) saturate(180%);',
      '  border: 1px solid rgba(15, 23, 42, 0.10); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14);',
      '  color: #111827; pointer-events: none; box-sizing: border-box;',
      '  opacity: 0; transform: translate3d(-50%, -12px, 0) scale(1.08, 0.82);',
      '}',
      ':root[data-theme="dark"] #honda-ios-event-pill { background: rgba(28, 28, 30, 0.96); border-color: rgba(255, 255, 255, 0.16); color: #F9FAFB; }',
      '#honda-ios-event-pill.is-visible { animation: hondaSquashStretchIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards; }',
      '#honda-ios-event-pill.is-hiding { animation: hondaSquashStretchOut 0.2s ease forwards; }',
      '.h-ev-icon { width: 19px; height: 19px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-size: 9.5px; font-weight: 800; color: #FFF; }',
      '.h-ev-text { font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }'
    ].join('
');
    document.head.appendChild(style);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getRootMount() {
    return document.body || document.documentElement;
  }

  /* Penempatan popup komentar yang presisi di Portrait & Landscape */
  function syncChatCardPosition(card) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw && vw <= 768;

    if (isPortrait) {
      var anchor = document.querySelector('.live-ios-dealer-strip') ||
        document.querySelector('.live-bottom-actions') ||
        document.getElementById('resultCard');
      if (anchor) {
        var rect = anchor.getBoundingClientRect();
        if (rect.width > 60) {
          var leftPx = Math.max(12, Math.round(rect.left));
          var widthPx = Math.min(vw - 24, Math.round(rect.width));
          var desiredTop = Math.round(rect.bottom + 8);
          if (desiredTop + 54 <= vh - 8) {
            card.style.left = leftPx + 'px';
            card.style.width = widthPx + 'px';
            card.style.top = desiredTop + 'px';
            card.style.bottom = 'auto';
          } else {
            card.style.left = leftPx + 'px';
            card.style.width = widthPx + 'px';
            card.style.top = 'auto';
            card.style.bottom = '12px';
          }
          return;
        }
      }
    } else {
      /* Di mode Landscape, tampilkan melayang rapi di bagian bawah kolom kiri agar tidak menutup angka cicilan */
      var cicilanSlider = document.getElementById('cicilanSlider');
      var leftBottomCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
      if (leftBottomCard) {
        var lRect = leftBottomCard.getBoundingClientRect();
        if (lRect.width > 80) {
          card.style.left = Math.round(lRect.left) + 'px';
          card.style.width = Math.round(lRect.width) + 'px';
          card.style.top = 'auto';
          card.style.bottom = Math.max(12, Math.round(vh - lRect.bottom + 4)) + 'px';
          return;
        }
      }
    }

    card.style.left = '12px';
    card.style.right = '12px';
    card.style.top = 'auto';
    card.style.bottom = '12px';
    card.style.width = 'auto';
  }

  function positionEventPillTopEdge(pill) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isLandscape = vw > vh && vh <= 600;
    var resCard = document.getElementById('resultCard');

    if (isLandscape && resCard) {
      var rRect = resCard.getBoundingClientRect();
      pill.style.top = '12px';
      pill.style.left = Math.round(rRect.left + rRect.width / 2) + 'px';
      return;
    }

    if (resCard) {
      var resRect = resCard.getBoundingClientRect();
      if (resRect.top > 24 && resRect.top < vh - 80) {
        pill.style.top = Math.max(10, Math.round(resRect.top - 13)) + 'px';
        pill.style.left = Math.round(resRect.left + resRect.width / 2) + 'px';
        return;
      }
    }
    pill.style.top = '12px';
    pill.style.left = Math.round(vw / 2) + 'px';
  }

  function getResultFloatingNode() {
    return document.getElementById('resultValue');
  }

  function ensureIdleFloatingStarted() {
    ensureMotionAndPopupStyles();
    var resNode = getResultFloatingNode();
    if (resNode) {
      resNode.classList.add('h-result-float-target');
      if (!resNode.classList.contains('is-reacting')) resNode.classList.add('is-floating');
    }
  }

  function spawnPriceSparkles(resNode) {
    if (!resNode) return;
    var rect = resNode.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 10) return;
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var symbols = ['✦', '✨', '★'];
    var offsets = [
      { x: -68, y: -24 }, { x: -34, y: -34 }, { x: 0, y: -38 },
      { x: 34, y: -34 }, { x: 68, y: -24 }
    ];
    for (var i = 0; i < offsets.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'h-sparkle-particle';
      sp.textContent = symbols[i % symbols.length];
      sp.style.left = Math.round(cx + offsets[i].x * 0.3) + 'px';
      sp.style.top = Math.round(cy + offsets[i].y * 0.25) + 'px';
      sp.style.setProperty('--sx', offsets[i].x + 'px');
      sp.style.setProperty('--sy', offsets[i].y + 'px');
      getRootMount().appendChild(sp);
      (function (node) {
        setTimeout(function () { if (node && node.parentNode) node.parentNode.removeChild(node); }, 690);
      })(sp);
    }
  }

  function triggerCardShimmer() {
    var resCard = document.getElementById('resultCard');
    if (!resCard) return;
    var beam = document.getElementById('honda-card-shimmer-beam');
    if (!beam) {
      beam = document.createElement('div');
      beam.id = 'honda-card-shimmer-beam';
      resCard.appendChild(beam);
    }
    beam.classList.remove('is-shimmering');
    void beam.offsetWidth;
    beam.classList.add('is-shimmering');
  }

  function triggerPriceTadaSurprise() {
    ensureMotionAndPopupStyles();
    var resNode = getResultFloatingNode();
    if (!resNode) return;
    resNode.classList.add('h-result-float-target');
    resNode.classList.remove('is-floating', 'is-reacting');
    void resNode.offsetWidth;
    resNode.classList.add('is-reacting');
    triggerCardShimmer();
    spawnPriceSparkles(resNode);
    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'tada', duration: 1700 } })); } catch (e) {}
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      resNode.classList.remove('is-reacting');
      resNode.classList.add('is-floating');
    }, 600);
  }

  function watchPriceChangesForTada() {
    var resNode = getResultFloatingNode();
    if (!resNode || typeof MutationObserver !== 'function') return;
    lastCelebratedPrice = (resNode.textContent || '').trim();
    var obs = new MutationObserver(function () {
      var currentTxt = (resNode.textContent || '').trim();
      if (!currentTxt || currentTxt === '—/bln' || currentTxt === lastCelebratedPrice) return;
      clearTimeout(tadaDebounceTimer);
      tadaDebounceTimer = setTimeout(function () {
        var settledTxt = (resNode.textContent || '').trim();
        if (settledTxt && settledTxt !== lastCelebratedPrice) {
          lastCelebratedPrice = settledTxt;
          triggerPriceTadaSurprise();
        }
      }, 140);
    });
    obs.observe(resNode, { childList: true, subtree: true, characterData: true });
  }

  function triggerSimulationMotion() {
    ensureMotionAndPopupStyles();
    var dpSlider = document.getElementById('dpSlider');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var dpCard = dpSlider ? dpSlider.closest('.card') : null;
    var cicilanCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
    [dpCard, cicilanCard].filter(Boolean).forEach(function (el, idx) {
      el.classList.remove('h-motion-stagger');
      el.style.animationDelay = (idx * 65) + 'ms';
      void el.offsetWidth;
      el.classList.add('h-motion-stagger');
    });
    triggerPriceTadaSurprise();
  }

  function getOrCreateChatToast() {
    ensureMotionAndPopupStyles();
    var el = document.getElementById('honda-ios-chat-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-chat-toast';
      el.innerHTML = [
        '<div class="h-chat-avatar" id="hChatAvatar">P</div>',
        '<div class="h-chat-body">',
        '  <div class="h-chat-top">',
        '    <span class="h-chat-user" id="hChatUser">@penonton</span>',
        '    <span class="h-chat-badge">Komentar</span>',
        '  </div>',
        '  <div class="h-chat-msg" id="hChatMsg"></div>',
        '</div>'
      ].join('');
    }
    if (el.parentNode !== getRootMount()) getRootMount().appendChild(el);
    return el;
  }

  function getOrCreateEventPill() {
    ensureMotionAndPopupStyles();
    var el = document.getElementById('honda-ios-event-pill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-event-pill';
      el.innerHTML = [
        '<span class="h-ev-icon" id="hEvIcon">👋</span>',
        '<span class="h-ev-text" id="hEvText"></span>'
      ].join('');
    }
    if (el.parentNode !== getRootMount()) getRootMount().appendChild(el);
    return el;
  }

  function showIosSimChat(user, comment) {
    if (!comment) return;
    var card = getOrCreateChatToast();
    var cleanUser = String(user || 'penonton').trim().replace(/^@+/, '') || 'penonton';
    document.getElementById('hChatAvatar').textContent = cleanUser.charAt(0).toUpperCase() || 'P';
    document.getElementById('hChatUser').textContent = '@' + cleanUser;
    document.getElementById('hChatMsg').textContent = String(comment).trim();
    syncChatCardPosition(card);

    clearTimeout(chatHideTimer);
    card.classList.remove('is-visible', 'is-hiding');
    void card.offsetWidth;
    card.classList.add('is-visible');

    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'reading', duration: 2200 } })); } catch (e) {}

    chatHideTimer = setTimeout(function () {
      card.classList.remove('is-visible');
      card.classList.add('is-hiding');
      setTimeout(function () { if (!card.classList.contains('is-visible')) card.classList.remove('is-hiding'); }, 230);
    }, CHAT_DURATION_MS);
  }

  function parseEventMeta(msg) {
    var rawType = String((msg && (msg.eventType || msg.event || msg.action || msg.kind)) || 'join').toLowerCase();
    var user = escapeHtml((msg && (msg.user || msg.nickname || msg.uniqueId)) || 'Penonton');
    if (msg && msg.text) {
      return { priority: 2, icon: '★', bg: 'linear-gradient(135deg, #E60012, #FF3B4E)', html: escapeHtml(msg.text) };
    }
    if (rawType.indexOf('follow') !== -1) {
      return { priority: 4, icon: '＋', bg: 'linear-gradient(135deg, #FF2D55, #FF375F)', html: '<strong>' + user + '</strong> mengikuti' };
    }
    if (rawType.indexOf('share') !== -1) {
      return { priority: 3, icon: '↗', bg: 'linear-gradient(135deg, #28CD41, #34C759)', html: '<strong>' + user + '</strong> membagikan live' };
    }
    if (rawType.indexOf('like') !== -1) {
      return { priority: 2, icon: '♥', bg: 'linear-gradient(135deg, #FF3B30, #FF6961)', html: '<strong>' + user + '</strong> tap-tap layar' };
    }
    return { priority: 1, icon: '👋', bg: 'linear-gradient(135deg, #007AFF, #32ADE6)', html: '<strong>' + user + '</strong> bergabung' };
  }

  function showIosLiveEvent(msg) {
    if (!msg || typeof msg !== 'object') return;
    var meta = parseEventMeta(msg);
    var pill = getOrCreateEventPill();
    var isCurrentlyShown = pill.classList.contains('is-visible') && !pill.classList.contains('is-hiding');
    if (isCurrentlyShown && meta.priority < currentEventPriority) return;

    currentEventPriority = meta.priority;
    document.getElementById('hEvIcon').textContent = meta.icon;
    document.getElementById('hEvIcon').style.background = meta.bg;
    document.getElementById('hEvText').innerHTML = meta.html;
    positionEventPillTopEdge(pill);

    clearTimeout(eventHideTimer);
    pill.classList.remove('is-visible', 'is-hiding');
    void pill.offsetWidth;
    pill.classList.add('is-visible');

    eventHideTimer = setTimeout(function () {
      pill.classList.remove('is-visible');
      pill.classList.add('is-hiding');
      currentEventPriority = 0;
      setTimeout(function () { if (!pill.classList.contains('is-visible')) pill.classList.remove('is-hiding'); }, 220);
    }, EVENT_DURATION_MS);
  }

  function syncActivePopups() {
    ensureIdleFloatingStarted();
    var card = document.getElementById('honda-ios-chat-toast');
    if (card && card.classList.contains('is-visible')) syncChatCardPosition(card);
    var pill = document.getElementById('honda-ios-event-pill');
    if (pill && pill.classList.contains('is-visible')) positionEventPillTopEdge(pill);
  }

  window.addEventListener('honda:live-chat', function () { triggerSimulationMotion(); });
  window.addEventListener('resize', syncActivePopups);

  function bindGlobal() {
    ensureMotionAndPopupStyles();
    ensureIdleFloatingStarted();
    watchPriceChangesForTada();
    window.showHondaSimChat = showIosSimChat;
    window.showHondaLiveEvent = showIosLiveEvent;
    window.triggerHondaSimMotion = triggerSimulationMotion;
    window.triggerHondaPriceTada = triggerPriceTadaSurprise;
  }

  bindGlobal();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindGlobal);
  window.addEventListener('load', function () { bindGlobal(); setTimeout(watchPriceChangesForTada, 250); });
})();
