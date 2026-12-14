/* =========================================================
   live-events.js (1/2) — Portrait & Landscape Synced Popups + Visual Tada
   ========================================================= */
(function () {
  'use strict';

  var CHAT_DURATION_MS = 2700;
  var EVENT_DURATION_MS = 1900;

  var chatHideTimer = null;
  var eventHideTimer = null;
  var settleTimer = null;
  var tadaDebounceTimer = null;
  var lastCelebratedPrice = '';
  var currentEventPriority = 0;
  var motionStylesInjected = false;

  function ensureMotionAndPopupStyles() {
    if (motionStylesInjected && document.getElementById('honda-ios-popup-styles')) return;
    motionStylesInjected = true;

    var style = document.createElement('style');
    style.id = 'honda-ios-popup-styles';
    style.textContent = [
      '#honda-assistant-speech, .live-event-toast, .vh-event-toast, #honda-tada-pill { display: none !important; }',

      /* --- 1. EASE + STAGGER UNTUK DP & CICILAN --- */
      '@keyframes hondaStaggerShift {',
      '  0% { transform: translate3d(0, 6px, 0) scale(0.985); }',
      '  55% { transform: translate3d(0, -2px, 0) scale(1.008); }',
      '  100% { transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '.h-motion-stagger {',
      '  animation: hondaStaggerShift 0.44s cubic-bezier(0.22, 1, 0.36, 1) both;',
      '  will-change: transform;',
      '}',

      /* --- 2. FLOATING SAAT DIAM + EFEK VISUAL TARAAA SAAT HARGA BERUBAH --- */
      '@keyframes hondaIdleFloat {',
      '  0%, 100% { transform: translate3d(0, 0px, 0); }',
      '  50% { transform: translate3d(0, -4.5px, 0); }',
      '}',
      '@keyframes hondaResultTadaPop {',
      '  0% { transform: translate3d(0, 4px, 0) scale(0.92); filter: brightness(1); }',
      '  34% { transform: translate3d(0, -8px, 0) scale(1.09); filter: brightness(1.38) drop-shadow(0 0 20px rgba(255, 232, 117, 0.9)); }',
      '  62% { transform: translate3d(0, 2px, 0) scale(0.98); filter: brightness(1.14); }',
      '  82% { transform: translate3d(0, -2px, 0) scale(1.02); }',
      '  100% { transform: translate3d(0, 0, 0) scale(1); filter: brightness(1); }',
      '}',
      '@keyframes hondaCardShimmer {',
      '  0% { transform: translateX(-130%) skewX(-22deg); opacity: 0; }',
      '  30% { opacity: 0.78; }',
      '  100% { transform: translateX(230%) skewX(-22deg); opacity: 0; }',
      '}',
      '@keyframes hondaSparkleBurst {',
      '  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(0.35) rotate(0deg); }',
      '  65% { opacity: 1; }',
      '  100% { opacity: 0; transform: translate3d(var(--sx, 0px), var(--sy, -36px), 0) scale(1.18) rotate(160deg); }',
      '}',
      '.h-result-float-target {',
      '  position: relative;',
      '  will-change: transform, filter;',
      '}',
      '.h-result-float-target.is-floating {',
      '  animation: hondaIdleFloat 3.6s ease-in-out infinite;',
      '}',
      '.h-result-float-target.is-reacting {',
      '  animation: hondaResultTadaPop 0.64s cubic-bezier(0.22, 1, 0.36, 1) both !important;',
      '}',
      '#honda-card-shimmer-beam {',
      '  position: absolute;',
      '  top: 0;',
      '  left: 0;',
      '  width: 48%;',
      '  height: 100%;',
      '  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,248,196,0.45) 50%, rgba(255,255,255,0) 100%);',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  z-index: 2;',
      '}',
      '#honda-card-shimmer-beam.is-shimmering {',
      '  animation: hondaCardShimmer 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;',
      '}',
      '.h-sparkle-particle {',
      '  position: fixed;',
      '  z-index: 2147483644;',
      '  font-size: 13px;',
      '  line-height: 1;',
      '  color: #FFE066;',
      '  text-shadow: 0 0 8px rgba(255, 255, 255, 0.9);',
      '  pointer-events: none;',
      '  user-select: none;',
      '  animation: hondaSparkleBurst 0.68s cubic-bezier(0.16, 1, 0.3, 1) forwards;',
      '}',

      /* --- 3. KARTU KOMENTAR SPRING --- */
      '@keyframes hondaSpringIn {',
      '  0% { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.88); }',
      '  55% { opacity: 1; transform: translate3d(0, -4px, 0) scale(1.025); }',
      '  78% { transform: translate3d(0, 1.5px, 0) scale(0.992); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '@keyframes hondaSpringOut {',
      '  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  100% { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.93); }',
      '}',
      '#honda-ios-chat-toast {',
      '  position: fixed;',
      '  z-index: 2147483645;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 11px;',
      '  padding: 10px 14px;',
      '  border-radius: 16px;',
      '  background: rgba(255, 255, 255, 0.96);',
      '  backdrop-filter: blur(22px) saturate(185%);',
      '  -webkit-backdrop-filter: blur(22px) saturate(185%);',
      '  border: 1px solid rgba(230, 0, 18, 0.24);',
      '  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.20), 0 2px 8px rgba(230, 0, 18, 0.12);',
      '  color: #18181B;',
      '  pointer-events: none;',
      '  box-sizing: border-box;',
      '  opacity: 0;',
      '  transform: translate3d(0, 14px, 0) scale(0.88);',
      '  will-change: transform, opacity;',
      '}',
      ':root[data-theme="dark"] #honda-ios-chat-toast {',
      '  background: rgba(28, 28, 30, 0.96);',
      '  border: 1px solid rgba(255, 69, 58, 0.34);',
      '  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.58);',
      '  color: #F4F4F5;',
      '}',
      '#honda-ios-chat-toast.is-visible {',
      '  animation: hondaSpringIn 0.54s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;',
      '}',
      '#honda-ios-chat-toast.is-hiding {',
      '  animation: hondaSpringOut 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;',
      '}',
      '.h-chat-avatar {',
      '  width: 36px; height: 36px; border-radius: 12px; flex-shrink: 0;',
      '  display: grid; place-items: center; font-size: 14px; font-weight: 900; color: #FFFFFF;',
      '  background: linear-gradient(135deg, #E60012 0%, #FF3B4E 100%);',
      '  box-shadow: 0 4px 10px rgba(230, 0, 18, 0.28);',
      '}',
      '.h-chat-body { flex: 1; min-width: 0; }',
      '.h-chat-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 2px; }',
      '.h-chat-user { font-size: 11px; font-weight: 800; color: #E60012; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      ':root[data-theme="dark"] .h-chat-user { color: #FF6961; }',
      '.h-chat-badge { font-size: 9px; font-weight: 700; padding: 1.5px 7px; border-radius: 999px; background: rgba(230, 0, 18, 0.11); color: #E60012; flex-shrink: 0; }',
      ':root[data-theme="dark"] .h-chat-badge { background: rgba(255, 69, 58, 0.22); color: #FF6961; }',
      '.h-chat-msg { font-size: 13px; font-weight: 700; line-height: 1.3; letter-spacing: -0.01em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }',

      /* --- 4. POPUP JOIN / FOLLOW / LIKE / SHARE (SQUASH & STRETCH) --- */
      '@keyframes hondaSquashStretchIn {',
      '  0% { opacity: 0; transform: translate3d(-50%, -14px, 0) scale(1.26, 0.62); }',
      '  38% { opacity: 1; transform: translate3d(-50%, 3px, 0) scale(0.88, 1.18); }',
      '  68% { transform: translate3d(-50%, -1px, 0) scale(1.06, 0.94); }',
      '  100% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1, 1); }',
      '}',
      '@keyframes hondaSquashStretchOut {',
      '  0% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1, 1); }',
      '  45% { transform: translate3d(-50%, -3px, 0) scale(1.14, 0.78); }',
      '  100% { opacity: 0; transform: translate3d(-50%, -14px, 0) scale(0.75, 0.5); }',
      '}',
      '#honda-ios-event-pill {',
      '  position: fixed; top: calc(10px + env(safe-area-inset-top)); margin: 0;',
      '  max-width: min(74vw, 280px); z-index: 2147483647;',
      '  display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px 6px 8px;',
      '  border-radius: 999px; background: rgba(255, 255, 255, 0.94);',
      '  backdrop-filter: blur(22px) saturate(185%); -webkit-backdrop-filter: blur(22px) saturate(185%);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.8);',
      '  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.9);',
      '  color: #111827; pointer-events: none; box-sizing: border-box;',
      '  opacity: 0; transform: translate3d(-50%, -14px, 0) scale(1.26, 0.62); will-change: transform, opacity;',
      '}',
      ':root[data-theme="dark"] #honda-ios-event-pill {',
      '  background: rgba(28, 28, 30, 0.94); border: 0.5px solid rgba(255, 255, 255, 0.18);',
      '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.14); color: #F9FAFB;',
      '}',
      '#honda-ios-event-pill.is-visible { animation: hondaSquashStretchIn 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards; }',
      '#honda-ios-event-pill.is-hiding { animation: hondaSquashStretchOut 0.24s cubic-bezier(0.22, 1, 0.36, 1) forwards; }',
      '.h-ev-icon { width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-size: 11px; font-weight: 800; color: #FFFFFF; }',
      '.h-ev-text { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.h-ev-text strong { font-weight: 800; }'
    ].join('\n');
    document.head.appendChild(style);
  }
  /* =========================================================
     live-events.js (2/2) — Sparkle Reveal, Chat Toast & Live Event Pill
     ========================================================= */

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

  function findBonusDealerBlock() {
    var resCard = document.getElementById('resultCard');
    if (!resCard) return null;

    var candidates = resCard.querySelectorAll('div, section');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el === resCard) continue;
      var txt = (el.textContent || '').toUpperCase();
      if (txt.indexOf('WA ') !== -1 && (txt.indexOf('UNIT') !== -1 || txt.indexOf('HELM') !== -1 || txt.indexOf('DEALER') !== -1)) {
        var r = el.getBoundingClientRect();
        if (r.width >= 120 && r.height >= 45) return el;
      }
    }

    for (var j = 0; j < candidates.length; j++) {
      var el2 = candidates[j];
      if (el2 === resCard) continue;
      var txt2 = (el2.textContent || '').toUpperCase();
      if (txt2.indexOf('0851') !== -1 || txt2.indexOf('SALES') !== -1) {
        var r2 = el2.getBoundingClientRect();
        if (r2.width >= 120 && r2.height >= 40) return el2;
      }
    }
    return null;
  }

  function syncChatCardToDealerBlock(card) {
    var block = findBonusDealerBlock();
    var resCard = document.getElementById('resultCard');

    if (block) {
      var r = block.getBoundingClientRect();
      var cs = window.getComputedStyle(block);
      card.style.left = Math.round(r.left) + 'px';
      card.style.top = Math.round(r.top) + 'px';
      card.style.width = Math.round(r.width) + 'px';
      card.style.height = Math.round(r.height) + 'px';
      card.style.borderRadius = cs.borderRadius || '16px';
      return;
    }

    if (resCard) {
      var rr = resCard.getBoundingClientRect();
      var h = Math.max(72, Math.min(118, Math.round(rr.height * 0.28)));
      card.style.left = Math.round(rr.left + 16) + 'px';
      card.style.top = Math.round(rr.bottom - h - 54) + 'px';
      card.style.width = Math.round(rr.width - 32) + 'px';
      card.style.height = h + 'px';
      card.style.borderRadius = '16px';
      return;
    }

    card.style.left = '16px';
    card.style.top = '180px';
    card.style.width = 'calc(100vw - 32px)';
    card.style.height = '82px';
  }

  function positionEventPillTopEdge(pill) {
    var picker = document.getElementById('openPicker');
    var resCard = document.getElementById('resultCard');
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isLandscape = vw > vh && vh <= 600;

    if (isLandscape && picker && resCard) {
      pill.style.top = 'calc(5px + env(safe-area-inset-top))';
      var pRect = picker.getBoundingClientRect();
      var rRect = resCard.getBoundingClientRect();
      if (pRect.width > 60 && rRect.width > 60) {
        var junctionX = Math.round(((pRect.right + rRect.left) / 2) - 18);
        pill.style.left = junctionX + 'px';
        return;
      }
      pill.style.left = Math.round(vw / 2) + 'px';
      return;
    }

    /* Mode Portrait: Melayang rapi di garis batas antara Tipe Motor & Hasil Cicilan */
    if (resCard) {
      var resRect = resCard.getBoundingClientRect();
      if (resRect.top > 12 && resRect.top < vh - 80) {
        pill.style.top = Math.max(10, Math.round(resRect.top - 16)) + 'px';
        pill.style.left = Math.round(resRect.left + resRect.width / 2) + 'px';
        return;
      }
    }

    pill.style.top = 'calc(10px + env(safe-area-inset-top))';
    pill.style.left = Math.round(vw / 2) + 'px';
  }

  function getResultFloatingNode() {
    return document.getElementById('resultValue') ||
      document.querySelector('#resultCard .cicilan-main, #resultCard [class*="cicilan-utama"], #resultCard h1, #resultCard .amount');
  }

  function ensureIdleFloatingStarted() {
    ensureMotionAndPopupStyles();
    var resNode = getResultFloatingNode();
    if (resNode) {
      resNode.classList.add('h-result-float-target');
      if (!resNode.classList.contains('is-reacting')) {
        resNode.classList.add('is-floating');
      }
    }
  }

  function spawnPriceSparkles(resNode) {
    if (!resNode) return;
    var rect = resNode.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 10) return;

    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var symbols = ['✦', '✨', '★', '✦', '✨', '★'];
    var offsets = [
      { x: -84, y: -26 },
      { x: -46, y: -38 },
      { x: 0, y: -42 },
      { x: 46, y: -36 },
      { x: 84, y: -24 },
      { x: 64, y: 24 },
      { x: -64, y: 24 }
    ];

    for (var i = 0; i < offsets.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'h-sparkle-particle';
      sp.textContent = symbols[i % symbols.length];
      sp.style.left = Math.round(cx + (offsets[i].x * 0.35)) + 'px';
      sp.style.top = Math.round(cy + (offsets[i].y * 0.25)) + 'px';
      sp.style.setProperty('--sx', offsets[i].x + 'px');
      sp.style.setProperty('--sy', offsets[i].y + 'px');
      getRootMount().appendChild(sp);

      (function (node) {
        setTimeout(function () {
          if (node && node.parentNode) node.parentNode.removeChild(node);
        }, 720);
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

    try {
      window.dispatchEvent(new CustomEvent('honda:assistant-reaction', {
        detail: { mode: 'tada' }
      }));
    } catch (e) {}

    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      resNode.classList.remove('is-reacting');
      resNode.classList.add('is-floating');
    }, 660);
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
      }, 160);
    });

    obs.observe(resNode, { childList: true, subtree: true, characterData: true });
  }

  function triggerSimulationMotion(detail) {
    ensureMotionAndPopupStyles();

    var dpSlider = document.getElementById('dpSlider');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var dpCard = dpSlider ? (dpSlider.closest('.card') || dpSlider.parentElement) : null;
    var cicilanCard = cicilanSlider ? (cicilanSlider.closest('.card') || cicilanSlider.parentElement) : null;

    var staggerTargets = [dpCard, cicilanCard].filter(Boolean);
    staggerTargets.forEach(function (el, idx) {
      el.classList.remove('h-motion-stagger');
      el.style.animationDelay = (idx * 75) + 'ms';
      void el.offsetWidth;
      el.classList.add('h-motion-stagger');
    });

    triggerPriceTadaSurprise();

    try {
      var hasMinFloor = false;
      if (detail && detail.intent && detail.intent.dp && detail.motorName && window.DATA_MOTOR && window.DATA_MOTOR[detail.motorName]) {
        var otr = window.DATA_MOTOR[detail.motorName].harga || 0;
        if (otr > 0 && detail.intent.dp < Math.ceil(otr * 0.15)) {
          hasMinFloor = true;
        }
      }
      if (hasMinFloor) {
        window.dispatchEvent(new CustomEvent('honda:assistant-reaction', {
          detail: { mode: 'floor15', detail: detail || null }
        }));
      }
    } catch (e) {}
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
        '    <span class="h-chat-badge">Simulasi Chat</span>',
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

    syncChatCardToDealerBlock(card);

    clearTimeout(chatHideTimer);
    card.classList.remove('is-visible', 'is-hiding');
    void card.offsetWidth;
    card.classList.add('is-visible');

    try {
      window.dispatchEvent(new CustomEvent('honda:assistant-reaction', {
        detail: { mode: 'reading', user: cleanUser, comment: String(comment).trim() }
      }));
    } catch (e) {}

    chatHideTimer = setTimeout(function () {
      card.classList.remove('is-visible');
      card.classList.add('is-hiding');
      setTimeout(function () {
        if (!card.classList.contains('is-visible')) {
          card.classList.remove('is-hiding');
        }
      }, 240);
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

    try {
      window.dispatchEvent(new CustomEvent('honda:assistant-reaction', {
        detail: { mode: 'event', eventMeta: meta, raw: msg }
      }));
    } catch (e) {}

    eventHideTimer = setTimeout(function () {
      pill.classList.remove('is-visible');
      pill.classList.add('is-hiding');
      currentEventPriority = 0;
      setTimeout(function () {
        if (!pill.classList.contains('is-visible')) {
          pill.classList.remove('is-hiding');
        }
      }, 260);
    }, EVENT_DURATION_MS);
  }

  function syncActivePopupsOnScrollOrResize() {
    ensureIdleFloatingStarted();
    var card = document.getElementById('honda-ios-chat-toast');
    if (card && card.classList.contains('is-visible')) {
      syncChatCardToDealerBlock(card);
    }
    var pill = document.getElementById('honda-ios-event-pill');
    if (pill && pill.classList.contains('is-visible')) {
      positionEventPillTopEdge(pill);
    }
  }

  window.addEventListener('honda:live-chat', function (ev) {
    triggerSimulationMotion(ev ? ev.detail : null);
  });

  window.addEventListener('resize', syncActivePopupsOnScrollOrResize);
  window.addEventListener('scroll', syncActivePopupsOnScrollOrResize, { passive: true });

  function bindGlobalPopupHandlers() {
    ensureMotionAndPopupStyles();
    ensureIdleFloatingStarted();
    watchPriceChangesForTada();
    window.showHondaSimChat = showIosSimChat;
    window.showHondaLiveEvent = showIosLiveEvent;
    window.triggerHondaSimMotion = triggerSimulationMotion;
    window.triggerHondaPriceTada = triggerPriceTadaSurprise;
  }

  bindGlobalPopupHandlers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalPopupHandlers);
  }
  window.addEventListener('load', function () {
    bindGlobalPopupHandlers();
    setTimeout(ensureIdleFloatingStarted, 250);
    setTimeout(watchPriceChangesForTada, 300);
  });

  window.testHondaPopup = function () {
    showIosSimChat('kang_asep_bdg', 'PCX 160 CBS DP 10jt cicilan 3 tahun sabaraha?');
    triggerSimulationMotion({ motorName: 'New PCX 160 - CBS', intent: { dp: 10000000, tenor: 35 } });
    setTimeout(function () {
      showIosLiveEvent({ eventType: 'follow', user: 'teh_rina' });
    }, 350);
  };
})();
