/* =========================================================
   live-events.js — Tampilan Notif Cicilan & Event Live (1/2)
   ========================================================= */
(function () {
  'use strict';

  var eventTimer = null;
  var simTimer = null;
  var lastEventShownAt = 0;
  var EVENT_GAP_MS = 1500;
  var EVENT_DURATION_MS = 2500;
  var SIM_DURATION_MS = 4200;

  function injectStyle() {
    if (document.getElementById('honda-live-notif-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-live-notif-style';
    style.textContent = [
      '@keyframes hondaGlassSlideDown {',
      '  0% { opacity: 0; transform: translate(-50%, -18px) scale(0.92); filter: blur(6px); }',
      '  65% { opacity: 1; transform: translate(-50%, 3px) scale(1.02); filter: blur(0); }',
      '  100% { opacity: 1; transform: translate(-50%, 0) scale(1); filter: blur(0); }',
      '}',
      '@keyframes hondaSimCardIn {',
      '  0% { opacity: 0; transform: translateY(-14px) scale(0.95); filter: blur(6px); }',
      '  70% { opacity: 1; transform: translateY(2px) scale(1.01); filter: blur(0); }',
      '  100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }',
      '}',
      '@keyframes hondaIconBounce {',
      '  0%, 100% { transform: scale(1); }',
      '  50% { transform: scale(1.18); }',
      '}',
      '#honda-live-event-toast {',
      '  position: fixed;',
      '  top: 14px;',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  z-index: 9998;',
      '  pointer-events: none;',
      '  display: none;',
      '  padding: 7px 15px;',
      '  border-radius: 999px;',
      '  background: rgba(18, 18, 22, 0.52);',
      '  backdrop-filter: blur(14px) saturate(165%);',
      '  -webkit-backdrop-filter: blur(14px) saturate(165%);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.22);',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  letter-spacing: 0.2px;',
      '  white-space: nowrap;',
      '  max-width: 88vw;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  animation: hondaGlassSlideDown 0.32s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#honda-live-event-toast.is-join {',
      '  background: rgba(28, 32, 44, 0.54);',
      '  border-color: rgba(255, 255, 255, 0.26);',
      '}',
      '#honda-live-event-toast.is-like {',
      '  background: rgba(155, 14, 30, 0.44);',
      '  border-color: rgba(255, 130, 145, 0.42);',
      '}',
      '#honda-live-event-toast.is-share {',
      '  background: rgba(16, 95, 66, 0.46);',
      '  border-color: rgba(115, 245, 190, 0.42);',
      '}',
      '#honda-live-event-toast .ev-icon {',
      '  display: inline-block;',
      '  margin-right: 6px;',
      '  animation: hondaIconBounce 1s ease-in-out infinite;',
      '}',
      '#honda-sim-chat-banner {',
      '  position: fixed;',
      '  top: 52px;',
      '  left: 14px;',
      '  z-index: 9999;',
      '  pointer-events: none;',
      '  display: none;',
      '  max-width: min(340px, 86vw);',
      '  padding: 10px 14px;',
      '  border-radius: 16px;',
      '  background: rgba(22, 22, 26, 0.62);',
      '  backdrop-filter: blur(16px) saturate(170%);',
      '  -webkit-backdrop-filter: blur(16px) saturate(170%);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  border-left: 4px solid #FF1F32;',
      '  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.22);',
      '  animation: hondaSimCardIn 0.3s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#honda-sim-chat-banner .sim-tag {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  font-size: 10px;',
      '  font-weight: 900;',
      '  text-transform: uppercase;',
      '  letter-spacing: 0.6px;',
      '  color: #FF6B78;',
      '  margin-bottom: 3px;',
      '}',
      '#honda-sim-chat-banner .sim-user {',
      '  color: #FFFFFF;',
      '}',
      '#honda-sim-chat-banner .sim-text {',
      '  font-size: 13px;',
      '  font-weight: 700;',
      '  line-height: 1.35;',
      '  color: #FFFFFF;',
      '  word-break: break-word;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-live-event-toast { top: 10px; padding: 6px 13px; font-size: 11px; }',
      '  #honda-sim-chat-banner { top: 42px; left: 16px; max-width: 310px; padding: 8px 12px; border-radius: 14px; }',
      '  #honda-sim-chat-banner .sim-text { font-size: 12px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function ensureEventBox() {
    injectStyle();
    var el = document.getElementById('honda-live-event-toast');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'honda-live-event-toast';
    document.body.appendChild(el);
    return el;
  }

  function ensureSimBox() {
    injectStyle();
    var el = document.getElementById('honda-sim-chat-banner');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'honda-sim-chat-banner';
    document.body.appendChild(el);
    return el;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.showHondaLiveEvent = function (payload) {
    if (!payload || !payload.label) return;
    var now = Date.now();
    if (now - lastEventShownAt < EVENT_GAP_MS && payload.event === 'like') return;

    var evType = payload.event === 'share' ? 'share' : (payload.event === 'like' ? 'like' : 'join');
    var icon = evType === 'share' ? '🚀' : (evType === 'like' ? '❤️' : '✨');

    var box = ensureEventBox();
    box.className = 'is-' + evType;
    box.style.display = 'none';
    box.innerHTML = '<span class="ev-icon">' + icon + '</span><span>' + escapeHtml(payload.label) + '</span>';
    void box.offsetWidth;
    box.style.display = 'block';
    lastEventShownAt = now;

    clearTimeout(eventTimer);
    eventTimer = setTimeout(function () {
      box.style.display = 'none';
    }, EVENT_DURATION_MS);
  };

  window.showHondaSimChat = function (user, comment) {
    if (!comment) return;
    var safeUser = escapeHtml(user || 'penonton');
    var safeComment = escapeHtml(comment);

    var box = ensureSimBox();
    box.style.display = 'none';
    box.innerHTML =
      '<div class="sim-tag"><span>💬 TANYA SIMULASI</span><span class="sim-user">· @' + safeUser + '</span></div>' +
      '<div class="sim-text">' + safeComment + '</div>';
    void box.offsetWidth;
    box.style.display = 'block';

    clearTimeout(simTimer);
    simTimer = setTimeout(function () {
      box.style.display = 'none';
    }, SIM_DURATION_MS);
  };

  window.addEventListener('message', function (e) {
    var data = e && e.data;
    if (!data) return;
    if (data.type === 'live_event') {
      window.showHondaLiveEvent(data);
    } else if (data.type === 'chat' && data.comment) {
      window.showHondaSimChat(data.user, data.comment);
    }
  });
})();
