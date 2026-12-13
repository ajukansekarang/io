/* =========================================================
   live-events.js — Notif Bergabung, Like & Share Beranimasi
   ========================================================= */
(function () {
  'use strict';

  var hideTimer = null;
  var lastShownAt = 0;
  var MIN_GAP_MS = 1800;
  var SHOW_DURATION_MS = 2300;

  function injectAnimStyle() {
    if (document.getElementById('honda-live-event-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-live-event-style';
    style.textContent = [
      '@keyframes hondaPopIn {',
      '  0% { opacity: 0; transform: translate(-50%, -14px) scale(0.92); }',
      '  70% { opacity: 1; transform: translate(-50%, 2px) scale(1.03); }',
      '  100% { opacity: 1; transform: translate(-50%, 0) scale(1); }',
      '}',
      '@keyframes hondaPulseIcon {',
      '  0%, 100% { transform: scale(1); }',
      '  50% { transform: scale(1.22); }',
      '}',
      '#honda-live-event-toast {',
      '  position: fixed; top: 14px; left: 50%; transform: translateX(-50%);',
      '  z-index: 9998; pointer-events: none; display: none;',
      '  padding: 8px 15px; border-radius: 999px;',
      '  background: rgba(24, 24, 27, 0.92); color: #FFFFFF;',
      '  border: 1.5px solid #E60012;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);',
      '  font-size: 12px; font-weight: 800; letter-spacing: 0.2px;',
      '  white-space: nowrap; max-width: 90vw; overflow: hidden; text-overflow: ellipsis;',
      '  animation: hondaPopIn 0.28s ease-out;',
      '}',
      '#honda-live-event-toast .ev-icon {',
      '  display: inline-block; margin-right: 6px;',
      '  animation: hondaPulseIcon 0.9s ease-in-out infinite;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function ensureBox() {
    injectAnimStyle();
    var el = document.getElementById('honda-live-event-toast');
    if (el) return el;

    el = document.createElement('div');
    el.id = 'honda-live-event-toast';
    document.body.appendChild(el);
    return el;
  }

  window.showHondaLiveEvent = function (payload) {
    if (!payload || !payload.label) return;
    var now = Date.now();
    if (now - lastShownAt < MIN_GAP_MS && payload.event === 'like') return;

    var icon = payload.event === 'share' ? '🚀' : (payload.event === 'like' ? '❤️' : '👋');
    var box = ensureBox();
    box.style.display = 'none';
    box.innerHTML = '<span class="ev-icon">' + icon + '</span><span>' + payload.label + '</span>';
    void box.offsetWidth;
    box.style.display = 'block';
    lastShownAt = now;

    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      box.style.display = 'none';
    }, SHOW_DURATION_MS);
  };

  window.addEventListener('message', function (e) {
    var data = e && e.data;
    if (data && data.type === 'live_event') {
      window.showHondaLiveEvent(data);
    }
  });
})();
