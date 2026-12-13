/* =========================================================
   live-events.js — Notif Live Kaca Buram Transparan & Animatif
   ========================================================= */
(function () {
  'use strict';

  var hideTimer = null;
  var lastShownAt = 0;
  var MIN_GAP_MS = 1500;
  var SHOW_DURATION_MS = 2600;

  function injectStyle() {
    if (document.getElementById('honda-live-event-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-live-event-style';
    style.textContent = [
      '@keyframes hondaGlassIn {',
      '  0% { opacity: 0; transform: translate(-50%, -18px) scale(0.9); filter: blur(4px); }',
      '  65% { opacity: 1; transform: translate(-50%, 3px) scale(1.03); filter: blur(0); }',
      '  100% { opacity: 1; transform: translate(-50%, 0) scale(1); filter: blur(0); }',
      '}',
      '@keyframes hondaFloatBadge {',
      '  0%, 100% { transform: translateY(0) scale(1); }',
      '  50% { transform: translateY(-2px) scale(1.18); }',
      '}',
      '@keyframes hondaShimmer {',
      '  0% { left: -75%; }',
      '  100% { left: 135%; }',
      '}',
      '#honda-live-event-toast {',
      '  position: fixed;',
      '  top: 16px;',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  z-index: 9998;',
      '  pointer-events: none;',
      '  display: none;',
      '  overflow: hidden;',
      '  padding: 9px 18px;',
      '  border-radius: 999px;',
      '  background: rgba(20, 20, 24, 0.52);',
      '  backdrop-filter: blur(14px) saturate(160%);',
      '  -webkit-backdrop-filter: blur(14px) saturate(160%);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.24);',
      '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.25);',
      '  font-size: 12.5px;',
      '  font-weight: 800;',
      '  letter-spacing: 0.25px;',
      '  white-space: nowrap;',
      '  max-width: 92vw;',
      '  text-overflow: ellipsis;',
      '  animation: hondaGlassIn 0.34s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#honda-live-event-toast::after {',
      '  content: "";',
      '  position: absolute;',
      '  top: 0;',
      '  left: -75%;',
      '  width: 55%;',
      '  height: 100%;',
      '  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent);',
      '  transform: skewX(-20deg);',
      '  animation: hondaShimmer 1.6s ease-in-out infinite;',
      '}',
      '#honda-live-event-toast.is-join {',
      '  background: rgba(30, 34, 45, 0.55);',
      '  border-color: rgba(255, 255, 255, 0.28);',
      '}',
      '#honda-live-event-toast.is-like {',
      '  background: rgba(140, 12, 28, 0.45);',
      '  border-color: rgba(255, 120, 135, 0.42);',
      '}',
      '#honda-live-event-toast.is-share {',
      '  background: rgba(18, 88, 62, 0.48);',
      '  border-color: rgba(110, 240, 185, 0.42);',
      '}',
      '#honda-live-event-toast .ev-icon {',
      '  display: inline-block;',
      '  margin-right: 7px;',
      '  font-size: 14px;',
      '  animation: hondaFloatBadge 1.1s ease-in-out infinite;',
      '}',
      '#honda-live-event-toast .ev-text {',
      '  position: relative;',
      '  z-index: 1;',
      '  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.35);',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function ensureBox() {
    injectStyle();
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

    var evType = payload.event === 'share' ? 'share' : (payload.event === 'like' ? 'like' : 'join');
    var icon = evType === 'share' ? '🚀' : (evType === 'like' ? '❤️' : '✨');

    var box = ensureBox();
    box.className = 'is-' + evType;
    box.style.display = 'none';
    box.innerHTML = '<span class="ev-icon">' + icon + '</span><span class="ev-text">' + payload.label + '</span>';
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
