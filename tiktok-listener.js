(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var DISPLAY_DURATION_MS = 6000;   // Tahan layar 6 detik per pertanyaan
  var DUPLICATE_COOLDOWN_MS = 20000; // Tolak komen kembar dalam 20 detik
  var MAX_QUEUE = 4;

  var isEnabled = false;
  var ws = null;
  var reconnectTimer = null;
  var chatQueue = [];
  var isProcessing = false;
  var recentHistory = {};

  var MOTOR_REGEX = /\b(beat|bit|stylo|staylo|stilo|pcx|vario|varyo|scoopy|skupi|adv|genio|supra|revo|cbr|cb|forza|sonic|burgundy|evo|roadsync|roadsing|smartkey)\b/i;
  var KREDIT_REGEX = /\b(dp|cicilan|angsuran|juta|jt|ribu|rb|tahun|thn|bulan|bln|setahun|sejuta|\d+)\b/i;

  function isValidCreditQuestion(text) {
    return MOTOR_REGEX.test(text) && KREDIT_REGEX.test(text);
  }

  function isDuplicateOrSpam(user, comment) {
    var now = Date.now();
    var sig = comment.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 25);
    var userKey = 'u_' + user;

    for (var k in recentHistory) {
      if (now - recentHistory[k] > DUPLICATE_COOLDOWN_MS) delete recentHistory[k];
    }
    if (recentHistory[sig]) return true;
    if (recentHistory[userKey] && (now - recentHistory[userKey] < 10000)) return true;

    recentHistory[sig] = now;
    recentHistory[userKey] = now;
    return false;
  }

  function injectCustomStyle() {
    if (document.getElementById('honda-autochat-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-autochat-style';
    style.textContent = [
      '#tiktok-toggle-btn {',
      '  position: fixed;',
      '  bottom: 16px;',
      '  right: 16px;',
      '  z-index: 9998;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding: 9px 13px;',
      '  border-radius: 14px;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  letter-spacing: 0.2px;',
      '  cursor: pointer;',
      '  transition: all 0.22s ease;',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);',
      '  background: #FFFFFF;',
      '  color: #E60012;',
      '  border: 1.5px solid rgba(230, 0, 18, 0.25);',
      '}',
      '#tiktok-toggle-btn:active { transform: scale(0.96); }',
      /* Mode Landscape: geser tepat di atas tombol Suara pojok kanan bawah agar tidak menumpuk */
      '@media (orientation: landscape) {',
      '  #tiktok-toggle-btn {',
      '    bottom: 66px;',
      '    right: 22px;',
      '    padding: 7px 12px;',
      '    border-radius: 12px;',
      '  }',
      '}',
      '#tiktok-toggle-btn.state-connecting {',
      '  background: #FFFBEB;',
      '  color: #B45309;',
      '  border-color: #F59E0B;',
      '}',
      '#tiktok-toggle-btn.state-on {',
      '  background: #E60012;',
      '  color: #FFFFFF;',
      '  border-color: #FFFFFF;',
      '  box-shadow: 0 4px 16px rgba(230, 0, 18, 0.4);',
      '}',
      '#tiktok-toggle-btn .status-led {',
      '  width: 7px;',
      '  height: 7px;',
      '  border-radius: 50%;',
      '  background: #D1D5DB;',
      '  display: inline-block;',
      '}',
      '#tiktok-toggle-btn.state-connecting .status-led { background: #F59E0B; }',
      '#tiktok-toggle-btn.state-on .status-led {',
      '  background: #31D977;',
      '  box-shadow: 0 0 6px #31D977;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function updateButtonUI(state) {
    var btn = document.getElementById('tiktok-toggle-btn');
    if (!btn) return;

    btn.classList.remove('state-connecting', 'state-on');
    if (state === 'OFF') {
      btn.innerHTML = '<span class="status-led"></span><span>Live Chat</span>';
    } else if (state === 'CONNECTING') {
      btn.classList.add('state-connecting');
      btn.innerHTML = '<span class="status-led"></span><span>Menghubungkan</span>';
    } else if (state === 'ON') {
      btn.classList.add('state-on');
      btn.innerHTML = '<span class="status-led"></span><span>Live Chat ON</span>';
    }
  }

  function processNextInQueue() {
    if (!isEnabled || isProcessing || chatQueue.length === 0) return;

    var micBtn = document.getElementById('voice-btn-float');
    if (micBtn && micBtn.classList.contains('listening')) {
      setTimeout(processNextInQueue, 3000);
      return;
    }

    isProcessing = true;
    var item = chatQueue.shift();

    var badge = document.getElementById('tiktok-asker-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'tiktok-asker-badge';
      badge.style.cssText = 'position:fixed; top:14px; left:50%; transform:translateX(-50%); background:#FFFFFF; color:#111827; padding:8px 16px; border-radius:14px; font-size:12px; font-weight:700; z-index:9999; border:1.5px solid #E60012; box-shadow:0 6px 20px rgba(0,0,0,0.16); max-width:85%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;';
      document.body.appendChild(badge);
    }
    badge.innerHTML = '💬 <span style="color:#E60012;">@' + item.user + '</span>: ' + item.comment;
    badge.style.display = 'block';

    if (typeof window.runHondaVoiceCommand === 'function') {
      window.runHondaVoiceCommand(item.comment);
    }

    setTimeout(function () {
      isProcessing = false;
      if (chatQueue.length === 0 && badge) badge.style.display = 'none';
      processNextInQueue();
    }, DISPLAY_DURATION_MS);
  }

  function connectWS() {
    if (!isEnabled) return;
    updateButtonUI('CONNECTING');

    ws = new WebSocket(WS_URL);

    ws.onopen = function () {
      updateButtonUI('ON');
    };

    ws.onmessage = function (event) {
      if (!isEnabled) return;
      try {
        var data = JSON.parse(event.data);
        if (!data.comment) return;
        if (!isValidCreditQuestion(data.comment)) return;
        if (isDuplicateOrSpam(data.user, data.comment)) return;

        if (chatQueue.length >= MAX_QUEUE) chatQueue.shift();
        chatQueue.push(data);
        processNextInQueue();
      } catch (e) {}
    };

    ws.onclose = function () {
      if (isEnabled) {
        updateButtonUI('CONNECTING');
        reconnectTimer = setTimeout(connectWS, 3000);
      } else {
        updateButtonUI('OFF');
      }
    };
  }

  function disconnectWS() {
    isEnabled = false;
    clearTimeout(reconnectTimer);
    chatQueue = [];
    if (ws) {
      ws.close();
      ws = null;
    }
    var badge = document.getElementById('tiktok-asker-badge');
    if (badge) badge.style.display = 'none';
    updateButtonUI('OFF');
  }

  function createToggleButton() {
    injectCustomStyle();
    if (document.getElementById('tiktok-toggle-btn')) return;

    var btn = document.createElement('button');
    btn.id = 'tiktok-toggle-btn';
    btn.type = 'button';
    btn.innerHTML = '<span class="status-led"></span><span>Live Chat</span>';

    btn.addEventListener('click', function () {
      if (!isEnabled) {
        isEnabled = true;
        connectWS();
      } else {
        disconnectWS();
      }
    });

    document.body.appendChild(btn);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', createToggleButton);
  else createToggleButton();
})();
