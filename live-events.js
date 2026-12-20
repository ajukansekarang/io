/* =========================================================
   live-events.js — Popup Komentar, Event Live, Animasi & Reaksi Asisten
   ========================================================= */
(function () {
  'use strict';

  var CHAT_DURATION_MS = 4200;
  var REPLY_DURATION_MS = 4400;
  var EVENT_DURATION_MS = 2200;

  var chatHideTimer = null;
  var replyHideTimer = null;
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
      '  0% { transform: translate3d(0, 5px, 0) scale(0.99); }',
      '  55% { transform: translate3d(0, -2px, 0) scale(1.006); }',
      '  100% { transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '.h-motion-stagger { animation: hondaStaggerShift 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      '@keyframes hSliderGlow { 0% { transform: scale(1); } 45% { transform: scale(1.014); } 100% { transform: scale(1); } }',
      '.h-slider-glow { animation: hSliderGlow 0.65s ease-out; }',

      '@keyframes hondaIdleFloat {',
      '  0%, 100% { transform: translate3d(0, 0px, 0); }',
      '  50% { transform: translate3d(0, -3px, 0); }',
      '}',
      '@keyframes hondaResultTadaPop {',
      '  0% { transform: translate3d(0, 3px, 0) scale(0.95); opacity: 0.78; }',
      '  38% { transform: translate3d(0, -3px, 0) scale(1.04); opacity: 1; }',
      '  100% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }',
      '}',
      '@keyframes hondaCardShimmer {',
      '  0% { transform: translateX(-130%) skewX(-22deg); opacity: 0; }',
      '  30% { opacity: 0.75; }',
      '  100% { transform: translateX(230%) skewX(-22deg); opacity: 0; }',
      '}',
      '@keyframes hondaSparkleBurst {',
      '  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(0.4) rotate(0deg); }',
      '  100% { opacity: 0; transform: translate3d(var(--sx, 0px), var(--sy, -28px), 0) scale(1.1) rotate(140deg); }',
      '}',
      '.h-result-float-target { position: relative; }',
      '.h-result-float-target.is-floating { animation: hondaIdleFloat 3.6s ease-in-out infinite; }',
      '.h-result-float-target.is-reacting { animation: hondaResultTadaPop 0.56s cubic-bezier(0.22, 1, 0.36, 1) both !important; }',
      '#honda-card-shimmer-beam {',
      '  position: absolute !important; top: 0 !important; bottom: 0 !important; left: 0 !important; width: 46% !important; height: 100% !important;',
      '  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.20) 50%, rgba(255,255,255,0) 100%);',
      '  pointer-events: none; opacity: 0; z-index: 2;',
      '}',
      '#honda-card-shimmer-beam.is-shimmering { animation: hondaCardShimmer 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards; }',
      '.h-sparkle-particle {',
      '  position: fixed; z-index: 2147483644; font-size: 12px; line-height: 1; color: #FFE066;',
      '  pointer-events: none; user-select: none;',
      '  animation: hondaSparkleBurst 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;',
      '}',

      /* iOS Notification Banner untuk Komentar */
      '@keyframes hondaSpringIn {',
      '  0% { opacity: 0; transform: translate3d(0, 10px, 0) scale(0.95); }',
      '  60% { opacity: 1; transform: translate3d(0, -2px, 0) scale(1.01); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '@keyframes hondaSpringOut {',
      '  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  100% { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.96); }',
      '}',
      '#honda-ios-chat-toast {',
      '  position: fixed; z-index: 2147483645;',
      '  display: flex; align-items: center; gap: 8px;',
      '  padding: 5px 10px; border-radius: 12px;',
      '  background: rgba(255, 255, 255, 0.96);',
      '  backdrop-filter: blur(22px) saturate(180%); -webkit-backdrop-filter: blur(22px) saturate(180%);',
      '  border: 0.5px solid rgba(230, 0, 18, 0.25);',
      '  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.15);',
      '  color: #18181B; pointer-events: none; box-sizing: border-box;',
      '  opacity: 0; transform: translate3d(0, 10px, 0) scale(0.95);',
      '}',
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  #honda-ios-chat-toast { padding: 4px 8px; gap: 6px; border-radius: 10px; }',
      '  #honda-ios-chat-toast .h-chat-avatar { width: 22px; height: 22px; font-size: 10px; border-radius: 7px; }',
      '  #honda-ios-chat-toast .h-chat-user { font-size: 9.5px; }',
      '  #honda-ios-chat-toast .h-chat-badge { font-size: 7.5px; padding: 1px 5px; }',
      '  #honda-ios-chat-toast .h-chat-msg { font-size: 10.5px; }',
      '  #honda-ios-event-pill { padding: 2px 8px 2px 4px; }',
      '  #honda-ios-event-pill .h-ev-icon { width: 15px; height: 15px; font-size: 8.5px; }',
      '  #honda-ios-event-pill .h-ev-text { font-size: 10px; }',
      '}',
      ':root[data-theme="dark"] #honda-ios-chat-toast {',
      '  background: rgba(28, 28, 30, 0.96); border-color: rgba(255, 69, 58, 0.34); color: #F4F4F5;',
      '}',
      '#honda-ios-chat-toast.is-visible { animation: hondaSpringIn 0.4s cubic-bezier(0.34, 1.4, 0.64, 1) forwards; }',
      '#honda-ios-chat-toast.is-hiding { animation: hondaSpringOut 0.22s ease forwards; }',
      '.h-chat-avatar {',
      '  width: 28px; height: 28px; border-radius: 9px; flex-shrink: 0;',
      '  display: grid; place-items: center; font-size: 12px; font-weight: 900; color: #FFF;',
      '  background: linear-gradient(135deg, #4A1120 0%, #4A1120 100%);',
      '}',
      '.h-chat-body { flex: 1; min-width: 0; }',
      '.h-chat-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 1px; }',
      '.h-chat-user { font-size: 10.5px; font-weight: 800; color: #4A1120; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      ':root[data-theme="dark"] .h-chat-user { color: #FF6961; }',
      '.h-chat-badge { font-size: 8.5px; font-weight: 700; padding: 1px 6px; border-radius: 999px; background: rgba(74,17,32, 0.12); color: #4A1120; }',
      '.h-chat-msg { font-size: 11.5px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#honda-ios-reply-toast {',
      '  position: fixed; z-index: 2147483645;',
      '  display: flex; align-items: center; gap: 8px;',
      '  padding: 6px 10px; border-radius: 12px;',
      '  background: rgba(240, 253, 244, 0.97);',
      '  backdrop-filter: blur(22px) saturate(180%); -webkit-backdrop-filter: blur(22px) saturate(180%);',
      '  border: 0.5px solid rgba(52, 199, 89, 0.38);',
      '  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);',
      '  color: #14532D; pointer-events: none; box-sizing: border-box;',
      '  opacity: 0; transform: translate3d(0, 10px, 0) scale(0.95);',
      '}',
      ':root[data-theme="dark"] #honda-ios-reply-toast {',
      '  background: rgba(20, 40, 28, 0.96); border-color: rgba(48, 209, 88, 0.42); color: #DCFCE7;',
      '}',
      '#honda-ios-reply-toast.is-visible { animation: hondaSpringIn 0.4s cubic-bezier(0.34, 1.4, 0.64, 1) forwards; }',
      '#honda-ios-reply-toast.is-hiding { animation: hondaSpringOut 0.22s ease forwards; }',
      '.h-reply-avatar {',
      '  width: 28px; height: 28px; border-radius: 9px; flex-shrink: 0;',
      '  display: grid; place-items: center; font-size: 13px; color: #FFF;',
      '  background: linear-gradient(135deg, #16A34A 0%, #34C759 100%);',
      '}',
      '.h-reply-body { flex: 1; min-width: 0; }',
      '.h-reply-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 1px; }',
      '.h-reply-label { font-size: 10px; font-weight: 800; color: #15803D; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      ':root[data-theme="dark"] .h-reply-label { color: #4ADE80; }',
      '.h-reply-badge { font-size: 8.5px; font-weight: 700; padding: 1px 6px; border-radius: 999px; background: rgba(22, 163, 74, 0.14); color: #15803D; flex-shrink: 0; }',
      ':root[data-theme="dark"] .h-reply-badge { background: rgba(74, 222, 128, 0.18); color: #86EFAC; }',
      '.h-reply-msg { font-size: 11.5px; font-weight: 800; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  #honda-ios-reply-toast { padding: 4px 8px; gap: 6px; border-radius: 10px; }',
      '  #honda-ios-reply-toast .h-reply-avatar { width: 22px; height: 22px; font-size: 11px; border-radius: 7px; }',
      '  #honda-ios-reply-toast .h-reply-label { font-size: 9.5px; }',
      '  #honda-ios-reply-toast .h-reply-badge { font-size: 7.5px; padding: 1px 5px; }',
      '  #honda-ios-reply-toast .h-reply-msg { font-size: 10.5px; }',
      '}',

      /* iOS Dynamic Pill untuk Event Live */
      '@keyframes hondaSquashStretchIn {',
      '  0% { opacity: 0; transform: translate3d(-50%, -10px, 0) scale(1.08, 0.84); }',
      '  100% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1, 1); }',
      '}',
      '@keyframes hondaSquashStretchOut {',
      '  0% { opacity: 1; transform: translate3d(-50%, 0, 0) scale(1, 1); }',
      '  100% { opacity: 0; transform: translate3d(-50%, -8px, 0) scale(0.9, 0.84); }',
      '}',
      '#honda-ios-event-pill {',
      '  position: fixed; top: calc(8px + env(safe-area-inset-top)); margin: 0;',
      '  max-width: min(52vw, 210px); z-index: 2147483647;',
      '  display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px 3px 5px;',
      '  border-radius: 999px; background: rgba(255, 255, 255, 0.96);',
      '  backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);',
      '  border: 0.5px solid rgba(15, 23, 42, 0.12); box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14);',
      '  color: #111827; pointer-events: none; box-sizing: border-box;',
      '  opacity: 0; transform: translate3d(-50%, -10px, 0) scale(1.08, 0.84);',
      '}',
      ':root[data-theme="dark"] #honda-ios-event-pill { background: rgba(28, 28, 30, 0.96); border-color: rgba(255, 255, 255, 0.16); color: #F9FAFB; }',
      '#honda-ios-event-pill.is-visible { animation: hondaSquashStretchIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards; }',
      '#honda-ios-event-pill.is-hiding { animation: hondaSquashStretchOut 0.2s ease forwards; }',
      '.h-ev-icon { width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-size: 9.5px; font-weight: 800; color: #FFF; }',
      '.h-ev-text { font-size: 11px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.header .brand { min-width: 0; flex: 1; }',
      '.header .brand-text { min-width: 0; flex: 1; overflow: hidden; transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1); }',
      '.header .brand-text strong, .header .brand-text span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.header .brand-text.is-swapping { opacity: 0; transform: translateY(-3px); }',
      '.header .brand-text.is-live-info strong { color: #4A1120; }',
      ':root[data-theme="dark"] .header .brand-text.is-live-info strong { color: #F4F4F6; }',
      '@keyframes hondaInfoStripPulse {',
      '  0%, 100% { transform: scale(1); opacity: 1; }',
      '  35% { transform: scale(1.018); opacity: 0.94; }',
      '  70% { transform: scale(1.006); opacity: 1; }',
      '}',
      '@media (prefers-reduced-motion: reduce) { .h-result-float-target, .h-result-float-target.is-floating, .h-info-highlight { animation: none !important; } }',
      '.live-ios-dealer-strip.h-info-highlight, [data-live-rincian="1"].h-info-highlight { animation: hondaInfoStripPulse 1.15s ease 2 !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getRootMount() {
    return document.body || document.documentElement;
  }

  /* Penempatan Popup Komentar Presisi (Tidak menutupi asisten, tombol aksi, atau indikator) */
  function syncChatCardPosition(card) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw && vw <= 768;

    var dealerStrip = document.querySelector('.live-ios-dealer-strip');
    var actionsRow = document.querySelector('.live-bottom-actions');
    var resCard = document.getElementById('resultCard');

    if (isPortrait) {
      var deckEl = document.getElementById('honda-ps-deck');
      var anchor = dealerStrip || actionsRow || resCard;
      if (anchor) {
        var rect = anchor.getBoundingClientRect();
        var leftPx = Math.max(12, Math.round(rect.left));
        var widthPx = Math.min(vw - 24, Math.round(rect.width));
        card.style.left = leftPx + 'px';
        card.style.right = 'auto';
        card.style.width = widthPx + 'px';
        if (deckEl && document.body.classList.contains('has-ps-deck')) {
          card.style.left = '12px';
          card.style.right = 'auto';
          card.style.width = (vw - 24) + 'px';
          card.style.top = 'calc(env(safe-area-inset-top, 0px) + 6px)';
          card.style.bottom = 'auto';
          card.style.maxHeight = '48px';
        } else {
          card.style.top = Math.round(rect.bottom + 8) + 'px';
          card.style.bottom = 'auto';
          card.style.maxHeight = '64px';
        }
        return;
      }
    } else if (document.body.classList.contains('has-ps-landscape')) {
      /* Mode Landscape Dual-Zone: Dock komentar rapi di dasar panel kiri (di atas strip dealer / ticker), tidak menimpa bar DP/Cicilan atau #resultCard */
      var lsAnchor = document.querySelector('#psdStageMeta') || dealerStrip || document.querySelector('.main .stack');
      var lsStack = document.querySelector('.main .stack');
      if (lsStack) {
        var lsRect = lsStack.getBoundingClientRect();
        var aRect = lsAnchor ? lsAnchor.getBoundingClientRect() : null;
        card.style.left = Math.round(lsRect.left + 8) + 'px';
        card.style.right = 'auto';
        card.style.width = Math.round(lsRect.width - 16) + 'px';
        var dsR = dealerStrip ? dealerStrip.getBoundingClientRect() : null;
        card.style.top = 'auto';
        card.style.bottom = (dsR && dsR.top > 0) ? Math.max(12, Math.round(vh - dsR.top + 4)) + 'px' : (aRect ? Math.max(12, Math.round(vh - aRect.bottom + 2)) + 'px' : '14px');
        return;
      }
    } else if (resCard) {
      /* Mode Landscape: Tampilkan tepat di bawah kartu hasil (mengambang di tepi bawah/ruang kosong) agar bagian atas kartu hasil & asisten bebas */
      var rRect = resCard.getBoundingClientRect();
      if (rRect.width > 80) {
        var spaceBelowRes = vh - rRect.bottom;
        card.style.left = Math.round(rRect.left + 8) + 'px';
        card.style.right = 'auto';
        card.style.width = Math.round(rRect.width - 16) + 'px';
        if (spaceBelowRes >= 48) {
          card.style.top = Math.round(rRect.bottom + 6) + 'px';
          card.style.bottom = 'auto';
        } else {
          card.style.top = 'auto';
          card.style.bottom = '10px';
        }
        return;
      }
    }

    card.style.left = '12px';
    card.style.right = '12px';
    card.style.top = 'auto';
    card.style.bottom = '14px';
    card.style.width = 'auto';
  }

  function positionEventPillTopEdge(pill) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isLandscape = vw > vh && vh <= 600;
    var isPortrait = vh > vw && vw <= 768;
    var resCard = document.getElementById('resultCard');
    var headerEl = document.querySelector('.header');
    var hostEl = document.getElementById('honda-dynamic-island-host');

    if (isLandscape && document.body.classList.contains('has-ps-landscape')) {
      /* Mode Landscape Dual-Zone: Taruh pill event rapi di ruang kosong kanan dalam kartu motor (#openPicker) agar tidak menutupi teks apapun */
      var pickerEl = document.getElementById('openPicker');
      if (pickerEl) {
        var pkR = pickerEl.getBoundingClientRect();
        var maxEvW = Math.max(96, Math.min(186, Math.round(pkR.width * 0.43)));
        pill.style.maxWidth = maxEvW + 'px';
        pill.style.top = Math.round(pkR.top + (pkR.height / 2) - 11) + 'px';
        pill.style.left = Math.round(pkR.right - 10 - (maxEvW / 2)) + 'px';
        return;
      }
    }
    if (isLandscape && resCard) {
      /* Mode Landscape: Posisikan pill event di tepi atas-kiri kartu hasil, menjauhi asisten mata di kanan */
      var rRect = resCard.getBoundingClientRect();
      var hostW = hostEl ? (hostEl.getBoundingClientRect().width || 72) : 72;
      var safeAvailW = Math.max(120, Math.round(rRect.width - hostW - 34));
      pill.style.maxWidth = Math.min(safeAvailW, 240) + 'px';
      pill.style.top = Math.max(8, Math.round(rRect.top + 8)) + 'px';
      pill.style.left = Math.round(rRect.left + 12 + (Math.min(safeAvailW, 240) / 2)) + 'px';
      return;
    }

    if (isPortrait && headerEl) {
      /* Mode Portrait: Tampilkan pill compact tepat di bawah header, tidak menumpuk di atas judul maupun asisten mata */
      var hRect = headerEl.getBoundingClientRect();
      if (hRect.width > 80) {
        pill.style.maxWidth = Math.min(Math.round(hRect.width - 28), 320) + 'px';
        pill.style.top = Math.round(hRect.bottom + 8) + 'px'; pill.style.zIndex = '2147483645';
        pill.style.left = Math.round(hRect.left + hRect.width / 2) + 'px';
        return;
      }
    }

    pill.style.maxWidth = 'min(56vw, 220px)';
    pill.style.top = 'calc(10px + env(safe-area-inset-top))';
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
      { x: -64, y: -22 }, { x: -32, y: -32 }, { x: 0, y: -36 },
      { x: 32, y: -32 }, { x: 64, y: -22 }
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
        setTimeout(function () { if (node && node.parentNode) node.parentNode.removeChild(node); }, 660);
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
    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'tada', duration: 1800 } })); } catch (e) {}
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      resNode.classList.remove('is-reacting');
      resNode.classList.add('is-floating');
    }, 580);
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
      }, 150);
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
    [dpSlider, cicilanSlider].filter(Boolean).forEach(function (sl) {
      sl.classList.remove('h-slider-glow');
      void sl.offsetWidth;
      sl.classList.add('h-slider-glow');
    });
    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'simulating', duration: 1500 } })); } catch (e) {}
    triggerPriceTadaSurprise();
  }

  function syncReplyCardPosition(card) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw && vw <= 768;
    var chatCard = document.getElementById('honda-ios-chat-toast');
    var dealerStrip = document.querySelector('.live-ios-dealer-strip');
    var actionsRow = document.querySelector('.live-bottom-actions');
    var resCard = document.getElementById('resultCard');

    if (isPortrait) {
      if (document.body.classList.contains('has-ps-deck')) {
        var chatVisD = chatCard && chatCard.classList.contains('is-visible');
        var chatRectD = chatVisD ? chatCard.getBoundingClientRect() : null;
        var replyTop = (chatRectD && chatRectD.height > 10) ? Math.round(chatRectD.bottom + 6) : 58;
        card.style.left = '12px';
        card.style.right = 'auto';
        card.style.width = (vw - 24) + 'px';
        card.style.top = replyTop + 'px';
        card.style.bottom = 'auto';
        card.style.maxHeight = '48px';
        return;
      }
      var anchor = dealerStrip || actionsRow || resCard;
      if (anchor) {
        var rect = anchor.getBoundingClientRect();
        var leftPx = Math.max(12, Math.round(rect.left));
        var widthPx = Math.min(vw - 24, Math.round(rect.width));
        var chatVisible = chatCard && chatCard.classList.contains('is-visible');
        var chatRect = chatVisible ? chatCard.getBoundingClientRect() : null;
        var baseTop = (chatRect && chatRect.height > 10) ? Math.round(chatRect.bottom + 8) : Math.round(rect.bottom + 8);
        card.style.left = leftPx + 'px';
        card.style.right = 'auto';
        card.style.width = widthPx + 'px';
        if (vh - baseTop >= 46) {
          card.style.top = baseTop + 'px';
          card.style.bottom = 'auto';
        } else {
          card.style.top = 'auto';
          card.style.bottom = 'calc(8px + env(safe-area-inset-bottom))';
        }
        return;
      }
    }

    // Landscape Dual-Zone: tempatkan rapi di atas komentar masuk dalam panel kiri (ikut safe-margin 38px)
    if (document.body.classList.contains('has-ps-landscape')) {
      var lsStk = document.querySelector('.main .stack');
      if (lsStk) {
        var lsR = lsStk.getBoundingClientRect();
        var cVis = chatCard && chatCard.classList.contains('is-visible');
        var cR = cVis ? chatCard.getBoundingClientRect() : null;
        card.style.left = Math.round(lsR.left + 8) + 'px';
        card.style.right = 'auto';
        card.style.width = Math.round(lsR.width - 16) + 'px';
        card.style.top = 'auto';
        card.style.bottom = (cR && cR.height > 10) ? Math.round(vh - cR.top + 6) + 'px' : '48px';
        return;
      }
    }
    // Landscape / Desktop: tempatkan di sisi kiri bawah agar tidak menabrak #honda-ios-chat-toast di kanan
    var stackEl = document.querySelector('.main .stack');
    if (stackEl) {
      var sRect = stackEl.getBoundingClientRect();
      var dots = document.getElementById('honda-ws-dots-pill');
      var dRect = dots ? dots.getBoundingClientRect() : null;
      var safeLeft = Math.max(12, Math.round(sRect.left));
      if (dRect && dRect.width > 10 && dRect.top > vh - 58 && dRect.left < safeLeft + 80) {
        safeLeft = Math.round(dRect.right + 8);
      }
      var chatVisibleL = chatCard && chatCard.classList.contains('is-visible');
      var chatRectL = chatVisibleL ? chatCard.getBoundingClientRect() : null;
      var limitByChat = (chatRectL && chatRectL.left > safeLeft + 140) ? (Math.round(chatRectL.left - safeLeft - 10)) : 340;
      var maxW = Math.max(160, Math.min(limitByChat, Math.round(sRect.width * 0.48 - 10), Math.round(vw * 0.44), 340));
      card.style.left = safeLeft + 'px';
      card.style.right = 'auto';
      card.style.width = maxW + 'px';
      card.style.top = 'auto';
      card.style.bottom = '10px';
      return;
    }

    card.style.left = '12px';
    card.style.right = 'auto';
    card.style.width = 'min(46vw, 340px)';
    card.style.top = 'auto';
    card.style.bottom = '8px';
  }

  function getOrCreateReplyToast() {
    ensureMotionAndPopupStyles();
    var el = document.getElementById('honda-ios-reply-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-ios-reply-toast';
      el.innerHTML = [
        '<div class="h-reply-avatar" id="hReplyAvatar">💬</div>',
        '<div class="h-reply-body">',
        '  <div class="h-reply-top">',
        '    <span class="h-reply-label" id="hReplyLabel">Balasan Live</span>',
        '    <span class="h-reply-badge" id="hReplyBadge">Info</span>',
        '  </div>',
        '  <div class="h-reply-msg" id="hReplyMsg"></div>',
        '</div>'
      ].join('');
    }
    if (el.parentNode !== getRootMount()) getRootMount().appendChild(el);
    return el;
  }

  function showIosReplyToast(detail) {
    if (!detail || !detail.text) return;
    var card = getOrCreateReplyToast();
    var cleanUser = String(detail.user || '').trim().replace(/^@+/, '');
    var badgeMap = {
      wa: 'Info WA',
      alamat: 'Lokasi Dealer',
      syarat: 'Syarat Kredit',
      promo: 'Promo & Stok',
      greet: 'Sapaan Host'
    };
    var replyText = detail.text;
    if (detail.topic === 'greet' && cleanUser) {
      replyText = 'Halo @' + cleanUser + '! Mau cek cicilan motor apa?';
    }
    document.getElementById('hReplyAvatar').textContent = detail.icon || '💬';
    document.getElementById('hReplyLabel').textContent = cleanUser ? ('Menjawab @' + cleanUser) : 'Balasan Otomatis';
    document.getElementById('hReplyBadge').textContent = badgeMap[detail.topic] || 'Balasan';
    document.getElementById('hReplyMsg').textContent = replyText;
    var chatCard = document.getElementById('honda-ios-chat-toast');
    if (chatCard && chatCard.classList.contains('is-visible')) syncChatCardPosition(chatCard);
    syncReplyCardPosition(card);

    clearTimeout(replyHideTimer);
    card.classList.remove('is-visible', 'is-hiding');
    void card.offsetWidth;
    card.classList.add('is-visible');

    replyHideTimer = setTimeout(function () {
      card.classList.remove('is-visible');
      card.classList.add('is-hiding');
      setTimeout(function () { if (!card.classList.contains('is-visible')) card.classList.remove('is-hiding'); }, 220);
    }, detail.duration || REPLY_DURATION_MS);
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

    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'reading', duration: 1700 } })); } catch (e) {}

    chatHideTimer = setTimeout(function () {
      card.classList.remove('is-visible');
      card.classList.add('is-hiding');
      setTimeout(function () { if (!card.classList.contains('is-visible')) card.classList.remove('is-hiding'); }, 220);
    }, CHAT_DURATION_MS);
  }

  function parseEventMeta(msg) {
    var rawType = String((msg && (msg.eventType || msg.event || msg.action || msg.kind)) || 'join').toLowerCase();
    var user = escapeHtml((msg && (msg.user || msg.nickname || msg.uniqueId)) || 'Penonton');
    if (msg && msg.text) {
      return { priority: 2, mood: 'surprised', icon: '★', bg: 'linear-gradient(135deg, #4A1120, #4A1120)', html: escapeHtml(msg.text) };
    }
    if (rawType.indexOf('follow') !== -1) {
      return { priority: 4, mood: 'happy', icon: '＋', bg: 'linear-gradient(135deg, #4A1120, #2A2A2E)', html: '<strong>' + user + '</strong> mengikuti' };
    }
    if (rawType.indexOf('share') !== -1) {
      return { priority: 3, mood: 'tada', icon: '↗', bg: 'linear-gradient(135deg, #28CD41, #34C759)', html: '<strong>' + user + '</strong> membagikan live' };
    }
    if (rawType.indexOf('like') !== -1) {
      return { priority: 2, mood: 'happy', icon: '♥', bg: 'linear-gradient(135deg, #4A1120, #2A2A2E)', html: '<strong>' + user + '</strong> tap-tap layar' };
    }
    return { priority: 1, mood: 'surprised', icon: '👋', bg: 'linear-gradient(135deg, #4A1120, #2E0913)', html: '<strong>' + user + '</strong> bergabung' };
  }

  var headerTextTimer = null;
  var defaultHeaderTitle = null;
  var defaultHeaderSub = null;

  function showInHeaderBrand(titleHtml, subText, durationMs, isInfo) {
    var brandText = document.querySelector('.header .brand-text');
    if (!brandText) return false;
    var strongEl = brandText.querySelector('strong');
    var spanEl = brandText.querySelector('span');
    if (!strongEl || !spanEl) return false;

    if (defaultHeaderTitle === null) defaultHeaderTitle = strongEl.textContent;
    if (defaultHeaderSub === null) defaultHeaderSub = spanEl.textContent;

    clearTimeout(headerTextTimer);
    brandText.classList.add('is-swapping');
    setTimeout(function () {
      strongEl.innerHTML = titleHtml;
      spanEl.textContent = subText || defaultHeaderSub;
      brandText.classList.toggle('is-live-info', !!isInfo);
      brandText.classList.remove('is-swapping');
    }, 120);

    headerTextTimer = setTimeout(function () {
      brandText.classList.add('is-swapping');
      setTimeout(function () {
        strongEl.textContent = defaultHeaderTitle;
        spanEl.textContent = defaultHeaderSub;
        brandText.classList.remove('is-live-info', 'is-swapping');
        currentEventPriority = 0;
      }, 120);
    }, durationMs || 3200);
    return true;
  }

  function showIosLiveEvent(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.eventType !== 'voice') {
      try { window.dispatchEvent(new CustomEvent('honda:live-event', { detail: msg })); } catch (e) {}
    }
    var meta = parseEventMeta(msg);
    var isPortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 768;
    if (isPortrait) {
      var isCurrentlyHeaderBusy = false;
      if (meta.priority < currentEventPriority && headerTextTimer) return;
      currentEventPriority = meta.priority;
      if (showInHeaderBrand(meta.icon + ' ' + meta.html, defaultHeaderSub || 'Honda Motor · Bandung', EVENT_DURATION_MS, false)) {
        try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: meta.mood || 'happy', duration: 1400 } })); } catch (e) {}
        setTimeout(function () { currentEventPriority = 0; }, EVENT_DURATION_MS);
        return;
      }
    }
    var pill = getOrCreateEventPill();
    var isCurrentlyShown = pill.classList.contains('is-visible') && !pill.classList.contains('is-hiding');
    if (isCurrentlyShown && meta.priority < currentEventPriority) return;

    currentEventPriority = meta.priority;
    document.getElementById('hEvIcon').textContent = meta.icon;
    document.getElementById('hEvIcon').style.background = meta.bg;
    document.getElementById('hEvText').innerHTML = meta.html;
    positionEventPillTopEdge(pill);

    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: meta.mood || 'happy', duration: 1400 } })); } catch (e) {}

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
    var replyCard = document.getElementById('honda-ios-reply-toast');
    if (replyCard && replyCard.classList.contains('is-visible')) syncReplyCardPosition(replyCard);
    var pill = document.getElementById('honda-ios-event-pill');
    if (pill && pill.classList.contains('is-visible')) positionEventPillTopEdge(pill);
  }

  window.addEventListener('honda:live-chat', function (ev) {
    var d = (ev && ev.detail) || {};
    if (d.intent && d.intent.contextCarryover && d.motorName) {
      var parts = [];
      if (d.intent.dp) parts.push('DP ' + (Math.round(d.intent.dp / 100000) / 10) + 'jt');
      if (d.intent.tenor) parts.push(d.intent.tenor + ' bln');
      showInHeaderBrand('🔄 ' + escapeHtml(d.motorName), parts.length ? ('Melanjutkan ' + parts.join(' · ')) : 'Menyesuaikan tipe pilihan', 3200, true);
    }
    var replyCard = document.getElementById('honda-ios-reply-toast');
    if (!(d.intent && d.intent.keepReplyToast) && replyCard && replyCard.classList.contains('is-visible')) {
      clearTimeout(replyHideTimer);
      replyCard.classList.remove('is-visible');
      replyCard.classList.add('is-hiding');
    }
    triggerSimulationMotion();
  });
  function pulseInfoTarget(topic) {
    var target = null;
    if (topic === 'syarat' || topic === 'proses') target = document.querySelector('[data-live-rincian="1"]');
    else if (topic === 'promo' || topic === 'stok') target = document.querySelector('[data-promo-btn="1"]') || document.querySelector('.live-bottom-actions .live-btn');
    else if (topic === 'wa' || topic === 'alamat' || topic === 'tukar_tambah' || topic === 'ongkir' || topic === 'area') target = document.querySelector('.live-ios-dealer-strip');
    if (!target) return;
    target.classList.remove('h-info-highlight');
    void target.offsetWidth;
    target.classList.add('h-info-highlight');
    setTimeout(function () { target.classList.remove('h-info-highlight'); }, 2400);
  }

  window.addEventListener('honda:live-info', function (ev) {
    var d = (ev && ev.detail) || {};
    if (!d.text) return;
    var prio = (d.topic === 'greet' || d.topic === 'general') ? 3 : ((d.topic === 'promo' || d.topic === 'stok') ? 7 : ((d.topic === 'tukar_tambah' || d.topic === 'ongkir' || d.topic === 'area' || d.topic === 'proses') ? 8 : 10));
    if (prio < currentEventPriority && headerTextTimer) return;
    currentEventPriority = prio;

    var titleText = d.text;
    var sub = 'Chat WA langsung? Klik link di bio 👆';
    var reactionMode = 'happy';
    if (d.topic === 'syarat') {
      sub = 'Siap kirim KTP & KK? Klik link di bio (WA)';
    } else if (d.topic === 'proses') {
      sub = 'Mau dibantu proses? Klik link di bio (WA)';
    } else if (d.topic === 'stok') {
      sub = 'Cek stok & warna real-time · Klik link di bio';
      reactionMode = 'promo';
    } else if (d.topic === 'tukar_tambah') {
      sub = 'Kirim foto unit & KM · Klik link di bio (WA)';
    } else if (d.topic === 'ongkir') {
      sub = 'Tanya estimasi kirim · Klik link di bio (WA)';
    } else if (d.topic === 'area') {
      sub = 'Cek area kamu · Klik link di bio (WA)';
    } else if (d.topic === 'alamat') {
      sub = 'Langsung terhubung ke WA · Klik link di bio';
    } else if (d.topic === 'wa') {
      sub = 'Langsung WA Dion · Klik link di bio 👆';
    } else if (d.topic === 'promo') {
      sub = 'Klaim promo & kelengkapan · Klik link di bio';
      reactionMode = 'promo';
    } else if (d.topic === 'general') {
      var cleanGenU = String(d.user || '').trim().replace(/^@+/, '');
      titleText = cleanGenU ? ('@' + cleanGenU + ' · ' + d.text) : d.text;
      sub = 'Tanya tipe motor, DP, atau stok · Klik link di bio';
    } else if (d.topic === 'greet') {
      var cleanU = String(d.user || '').trim().replace(/^@+/, '');
      titleText = cleanU ? ('Halo @' + cleanU + '!') : d.text;
      sub = 'Tulis motor + DP/tenor di komentar';
    }

    showInHeaderBrand((d.icon ? d.icon + ' ' : '') + escapeHtml(titleText), sub, d.duration || (d.topic === 'greet' ? 2800 : 4400), d.topic !== 'greet');
    showIosReplyToast(d);
    pulseInfoTarget(d.topic);
    try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: reactionMode, duration: 1800 } })); } catch (e) {}
  });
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
