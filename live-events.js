/* =========================================================
   live-events.js — Center iOS Event Pill & Assistant Speech Interpreter
   ========================================================= */
(function () {
  'use strict';

  var ASSIST_SPEECH_MS = 3400; // Durasi asisten menyatakan komentar (3.4 detik)
  var EVENT_DURATION_MS = 1850; // Durasi notif join/follow/like/share di tengah (1.85 detik)

  var speechHideTimer = null;
  var pendingRawChatTimer = null;
  var eventHideTimer = null;
  var currentEventPriority = 0;
  var lastHandledSig = '';
  var lastHandledAt = 0;

  function injectAssistantAndEventStyles() {
    if (document.getElementById('honda-ios-popup-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-ios-popup-styles';
    style.textContent = [
      '#honda-ios-chat-toast { display: none !important; }',

      /* --- 1. NOTIF JOIN / FOLLOW / LIKE / SHARE (TENGAH LAYAR) --- */
      '#honda-ios-event-pill {',
      '  position: fixed;',
      '  top: 50%;',
      '  left: 50%;',
      '  max-width: min(84vw, 310px);',
      '  z-index: 9998;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 9px;',
      '  padding: 8px 15px 8px 9px;',
      '  border-radius: 999px;',
      '  background: rgba(255, 255, 255, 0.82);',
      '  backdrop-filter: blur(22px) saturate(180%);',
      '  -webkit-backdrop-filter: blur(22px) saturate(180%);',
      '  border: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.06);',
      '  color: #111827;',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  transform: translate3d(-50%, -44%, 0) scale(0.90);',
      '  transition: opacity 0.22s ease, transform 0.30s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      ':root[data-theme="dark"] #honda-ios-event-pill {',
      '  background: rgba(28, 28, 30, 0.84);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.14);',
      '  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.48);',
      '  color: #F9FAFB;',
      '}',
      '#honda-ios-event-pill.is-visible {',
      '  opacity: 1;',
      '  transform: translate3d(-50%, -50%, 0) scale(1);',
      '}',
      '.h-ev-icon {',
      '  width: 24px;',
      '  height: 24px;',
      '  border-radius: 50%;',
      '  flex-shrink: 0;',
      '  display: grid;',
      '  place-items: center;',
      '  font-size: 11.5px;',
      '  font-weight: 800;',
      '  color: #FFFFFF;',
      '  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);',
      '}',
      '.h-ev-text {',
      '  font-size: 12.5px;',
      '  font-weight: 600;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  letter-spacing: -0.01em;',
      '}',
      '.h-ev-text strong {',
      '  font-weight: 800;',
      '}',

      /* --- 2. GELEMBUNG UCAPAN LIVE ASISTEN (iOS FROSTED SPEECH) --- */
      '#honda-assistant-speech {',
      '  position: fixed;',
      '  top: 72px;',
      '  right: 16px;',
      '  width: min(272px, calc(100vw - 32px));',
      '  z-index: 9999;',
      '  padding: 10px 13px;',
      '  border-radius: 18px;',
      '  background: rgba(255, 255, 255, 0.90);',
      '  backdrop-filter: blur(24px) saturate(185%);',
      '  -webkit-backdrop-filter: blur(24px) saturate(185%);',
      '  border: 0.5px solid rgba(0, 0, 0, 0.09);',
      '  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.05);',
      '  color: #111827;',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  transform-origin: top right;',
      '  transform: translate3d(0, -6px, 0) scale(0.92);',
      '  transition: opacity 0.22s ease, transform 0.30s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      ':root[data-theme="dark"] #honda-assistant-speech {',
      '  background: rgba(30, 30, 33, 0.92);',
      '  border: 0.5px solid rgba(255, 255, 255, 0.15);',
      '  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.52);',
      '  color: #F9FAFB;',
      '}',
      '#honda-assistant-speech.is-visible {',
      '  opacity: 1;',
      '  transform: translate3d(0, 0, 0) scale(1);',
      '}',
      '#honda-assistant-speech::before {',
      '  content: "";',
      '  position: absolute;',
      '  top: -5px;',
      '  right: var(--tail-right, 26px);',
      '  width: 10px;',
      '  height: 10px;',
      '  background: inherit;',
      '  border-top: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  border-left: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  transform: rotate(45deg);',
      '  border-top-left-radius: 2px;',
      '}',
      ':root[data-theme="dark"] #honda-assistant-speech::before {',
      '  border-top-color: rgba(255, 255, 255, 0.14);',
      '  border-left-color: rgba(255, 255, 255, 0.14);',
      '}',
      '#honda-assistant-speech.tail-side-right::before {',
      '  top: 15px;',
      '  bottom: auto;',
      '  right: -5px;',
      '  border-top: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  border-right: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  border-bottom: none;',
      '  border-left: none;',
      '  border-top-left-radius: 0;',
      '  border-top-right-radius: 2px;',
      '}',
      ':root[data-theme="dark"] #honda-assistant-speech.tail-side-right::before {',
      '  border-top-color: rgba(255, 255, 255, 0.14);',
      '  border-right-color: rgba(255, 255, 255, 0.14);',
      '}',
      '#honda-assistant-speech.tail-bottom::before {',
      '  top: auto;',
      '  bottom: -5px;',
      '  right: var(--tail-right, 26px);',
      '  border-top: none;',
      '  border-left: none;',
      '  border-right: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  border-bottom: 0.5px solid rgba(0, 0, 0, 0.08);',
      '  border-top-left-radius: 0;',
      '  border-bottom-right-radius: 2px;',
      '}',
      ':root[data-theme="dark"] #honda-assistant-speech.tail-bottom::before {',
      '  border-right-color: rgba(255, 255, 255, 0.14);',
      '  border-bottom-color: rgba(255, 255, 255, 0.14);',
      '}',
      '.h-asst-head {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  margin-bottom: 3px;',
      '}',
      '.h-asst-dot {',
      '  width: 6.5px;',
      '  height: 6.5px;',
      '  border-radius: 50%;',
      '  background: #E60012;',
      '  box-shadow: 0 0 0 3px rgba(230, 0, 18, 0.16);',
      '  flex-shrink: 0;',
      '}',
      '.h-asst-label {',
      '  font-size: 10px;',
      '  font-weight: 800;',
      '  letter-spacing: 0.03em;',
      '  text-transform: uppercase;',
      '  color: #E60012;',
      '}',
      ':root[data-theme="dark"] .h-asst-label {',
      '  color: #FF6961;',
      '}',
      '.h-asst-text {',
      '  font-size: 12.5px;',
      '  font-weight: 600;',
      '  line-height: 1.35;',
      '  letter-spacing: -0.01em;',
      '}',
      '.h-asst-text strong {',
      '  font-weight: 800;',
      '  color: #E60012;',
      '}',
      ':root[data-theme="dark"] .h-asst-text strong {',
      '  color: #FF6961;',
      '}',
      '@keyframes vhAbsorbPulse {',
      '  0% { transform: scale(1); }',
      '  40% { transform: scale(1.06); }',
      '  100% { transform: scale(1); }',
      '}',
      '.vh-absorbing {',
      '  animation: vhAbsorbPulse 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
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

  function formatRpShort(n) {
    var val = Number(n) || 0;
    if (val >= 1000000) {
      var jt = val / 1000000;
      return 'Rp ' + (val % 1000000 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace('.', ',')) + ' jt';
    }
    if (val >= 1000) return 'Rp ' + Math.round(val / 1000) + ' rb';
    return 'Rp ' + val;
  }

  function formatViewerHandle(user) {
    var raw = String(user || 'Penonton').trim().replace(/^@+/, '');
    if (!raw) raw = 'Penonton';
    return '@' + raw;
  }

  function buildAssistantStatement(payload) {
    var userTag = escapeHtml(formatViewerHandle(payload.user));
    var rawComment = String(payload.comment || '').trim();
    var motorName = payload.motorName ? escapeHtml(payload.motorName) : '';
    var intent = payload.intent || null;

    if (intent && intent.hasSimIntent) {
      var unitLabel = motorName || escapeHtml((document.getElementById('motorName') && document.getElementById('motorName').textContent.trim()) || 'unit Honda');

      if (intent.isCash) {
        return 'Kak <strong>' + userTag + '</strong> nanyain harga cash <strong>' + unitLabel + '</strong>, ini OTR Bandung-nya ya!';
      }

      var parts = [];
      if (intent.dp !== null) {
        var otr = 0;
        try {
          if (window.DATA_MOTOR && payload.motorName && window.DATA_MOTOR[payload.motorName]) {
            otr = window.DATA_MOTOR[payload.motorName].harga || 0;
          }
        } catch (e) {}
        var min15 = Math.ceil(otr * 0.15);

        if (otr > 0 && intent.dp < min15) {
          parts.push('DP ' + formatRpShort(intent.dp) + ' (disesuaikan ke minimal 15% di luar promo)');
        } else {
          parts.push('DP ' + formatRpShort(intent.dp));
        }
      } else if (intent.dpMin || intent.askDp) {
        parts.push('DP minimal 15%');
      }

      if (intent.cicilan !== null && intent.dp === null) {
        parts.push('cicilan sekitar ' + formatRpShort(intent.cicilan) + '/bln');
      }

      if (intent.tenor !== null) {
        parts.push('tenor ' + intent.tenor + ' bln');
      }

      var detailStr = parts.length ? ' (' + parts.join(', ') + ')' : '';
      return 'Dari Kak <strong>' + userTag + '</strong> nih, minta cek <strong>' + unitLabel + '</strong>' + detailStr + '—langsung kita hitungin!';
    }

    var low = rawComment.toLowerCase();
    if (/\b(syarat|persyaratan|berkas|ktp|kk|bi\s*checking|slik)\b/.test(low)) {
      return 'Kak <strong>' + userTag + '</strong> nanyain syarat kredit—cukup KTP & KK aja, proses dibantu sampai ACC!';
    }
    if (/\b(lokasi|alamat|dealer|showroom|bandung|dimana|di\s*mana)\b/.test(low)) {
      return 'Ada pertanyaan lokasi dari Kak <strong>' + userTag + '</strong>—unit bisa dikirim se-Bandung Raya ya!';
    }
    if (/\b(ready|stok|stock|warna|indent|inden)\b/.test(low)) {
      return 'Kak <strong>' + userTag + '</strong> nanyain ketersediaan unit & warna nih, langsung dibantu cek!';
    }
    if (/\b(promo|diskon|potongan|gratis|bonus|jaket|helm)\b/.test(low)) {
      return 'Kak <strong>' + userTag + '</strong> nanyain info promo & bonus unit nih!';
    }
    if (/^(halo|hallo|hai|hi|assalamualaikum|punten|permisi|tes|test|cek)\b/.test(low)) {
      return 'Halo Kak <strong>' + userTag + '</strong>, mangga ketik tipe motor sama DP atau cicilan yang dicari ya!';
    }

    var clipped = rawComment.length > 68 ? rawComment.slice(0, 65) + '...' : rawComment;
    return 'Kak <strong>' + userTag + '</strong> nyampein: “' + escapeHtml(clipped) + '”';
  }
  function findAssistantElement() {
    var selectors = [
      '#honda-virtual-host',
      '[id*="virtual-host"]',
      '[class*="virtual-host"]',
      '#honda-live-assist',
      '[id*="live-assist"]',
      '[class*="live-assist"]'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var nodes = document.querySelectorAll(selectors[i]);
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j];
        if (el.id === 'honda-assistant-speech' || el.id === 'honda-ios-event-pill') continue;
        var rect = el.getBoundingClientRect();
        if (rect.width >= 28 && rect.height >= 28 && rect.bottom > 0 && rect.right > 0) {
          return el;
        }
      }
    }
    return null;
  }

  function anchorSpeechToAssistant(box) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isLandscape = vw > vh && vh <= 600;
    var asstEl = findAssistantElement();
    var aRect = asstEl ? asstEl.getBoundingClientRect() : null;
    var resCard = document.getElementById('resultCard');
    var resVal = document.getElementById('resultValue');
    var resCardRect = resCard ? resCard.getBoundingClientRect() : null;
    var resValRect = resVal ? resVal.getBoundingClientRect() : null;
    var boxH = box.offsetHeight || 64;

    box.classList.remove('tail-side-right', 'tail-bottom');

    if (isLandscape) {
      var safeBottomLimit = resValRect ? Math.max(68, resValRect.top - 8) : Math.round(vh * 0.36);
      if (aRect && (aRect.left - 16) >= 200) {
        var sideW = Math.min(260, aRect.left - 22);
        var topAligned = Math.max(10, Math.min(safeBottomLimit - boxH, Math.round(aRect.top)));
        var rightAligned = Math.max(12, Math.round(vw - aRect.left + 10));
        if (topAligned >= 8 && (topAligned + boxH) <= safeBottomLimit) {
          box.classList.add('tail-side-right');
          box.style.width = sideW + 'px';
          box.style.top = topAligned + 'px';
          box.style.right = rightAligned + 'px';
          box.style.left = 'auto';
          box.style.transformOrigin = 'right top';
          return;
        }
      }
      box.style.width = Math.min(272, Math.round(vw * 0.5) - 20) + 'px';
      box.style.top = '10px';
      box.style.left = '12px';
      box.style.right = 'auto';
      box.style.setProperty('--tail-right', '22px');
      box.style.transformOrigin = 'top left';
      return;
    }

    var boxW = Math.min(272, vw - 32);
    box.style.width = boxW + 'px';

    if (!aRect) {
      box.style.top = '72px';
      box.style.right = '16px';
      box.style.left = 'auto';
      box.style.setProperty('--tail-right', '28px');
      box.style.transformOrigin = 'top right';
      return;
    }

    var rightEdge = Math.max(14, Math.round(vw - aRect.right));
    var tailOffset = Math.max(18, Math.min(boxW - 24, Math.round((vw - (aRect.left + aRect.width / 2)) - rightEdge - 5)));
    var belowTop = Math.round(aRect.bottom + 9);

    if (resCardRect && (belowTop + boxH) > (resCardRect.top - 10) && aRect.top > (boxH + 24)) {
      box.classList.add('tail-bottom');
      box.style.top = Math.max(12, Math.round(aRect.top - boxH - 9)) + 'px';
      box.style.right = rightEdge + 'px';
      box.style.left = 'auto';
      box.style.setProperty('--tail-right', tailOffset + 'px');
      box.style.transformOrigin = 'bottom right';
      return;
    }

    box.style.top = Math.min(vh - boxH - 16, belowTop) + 'px';
    box.style.right = rightEdge + 'px';
    box.style.left = 'auto';
    box.style.setProperty('--tail-right', tailOffset + 'px');
    box.style.transformOrigin = 'top right';
  }

  function getOrCreateAssistantSpeechBox() {
    injectAssistantAndEventStyles();
    var el = document.getElementById('honda-assistant-speech');
    if (!el) {
      el = document.createElement('div');
      el.id = 'honda-assistant-speech';
      el.innerHTML = [
        '<div class="h-asst-head">',
        '  <span class="h-asst-dot"></span>',
        '  <span class="h-asst-label">Live Asisten</span>',
        '</div>',
        '<div class="h-asst-text" id="hAsstText"></div>'
      ].join('');
      document.body.appendChild(el);
    }
    return el;
  }

  function triggerAssistantSpeak(payload) {
    var sig = String(payload.user || '').toLowerCase() + '::' + String(payload.comment || '').toLowerCase();
    var now = Date.now();
    if (sig === lastHandledSig && (now - lastHandledAt) < 1500 && !payload.intent) {
      return;
    }
    lastHandledSig = sig;
    lastHandledAt = now;

    var statementHtml = buildAssistantStatement(payload);
    var plainStatement = statementHtml.replace(/<[^>]+>/g, '');

    var nativeHooks = ['virtualHostSpeak', 'vhSpeak', 'setVirtualHostMessage', 'showVirtualHostBubble'];
    for (var i = 0; i < nativeHooks.length; i++) {
      if (typeof window[nativeHooks[i]] === 'function') {
        try { window[nativeHooks[i]](plainStatement, payload); } catch (e) {}
      }
    }

    var asstEl = findAssistantElement();
    if (asstEl) {
      asstEl.classList.remove('vh-absorbing');
      void asstEl.offsetWidth;
      asstEl.classList.add('vh-absorbing');
    }

    var box = getOrCreateAssistantSpeechBox();
    document.getElementById('hAsstText').innerHTML = statementHtml;
    anchorSpeechToAssistant(box);

    clearTimeout(speechHideTimer);
    box.classList.remove('is-visible');
    void box.offsetWidth;
    box.classList.add('is-visible');

    speechHideTimer = setTimeout(function () {
      box.classList.remove('is-visible');
    }, ASSIST_SPEECH_MS);
  }

  function getOrCreateEventPill() {
    injectAssistantAndEventStyles();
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

  function onIncomingRawChat(user, comment) {
    if (!comment) return;
    clearTimeout(pendingRawChatTimer);
    pendingRawChatTimer = setTimeout(function () {
      triggerAssistantSpeak({ user: user, comment: comment, intent: null });
    }, 120);
  }

  window.addEventListener('honda:live-chat', function (ev) {
    if (!ev || !ev.detail) return;
    clearTimeout(pendingRawChatTimer);
    triggerAssistantSpeak(ev.detail);
  });

  function bindGlobalPopupHandlers() {
    window.showHondaSimChat = onIncomingRawChat;
    window.showHondaLiveEvent = showIosLiveEvent;
  }

  bindGlobalPopupHandlers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalPopupHandlers);
  }
  window.addEventListener('load', bindGlobalPopupHandlers);

  window.testHondaPopup = function () {
    triggerAssistantSpeak({
      user: 'kang_asep_bdg',
      comment: 'PCX 160 CBS DP 10jt cicilan 3 tahun',
      motorName: 'New PCX 160 - CBS',
      intent: { hasSimIntent: true, dp: 10000000, cicilan: null, tenor: 35, isCash: false }
    });
    setTimeout(function () {
      showIosLiveEvent({ eventType: 'follow', user: 'teh_rina' });
    }, 400);
  };
})();
