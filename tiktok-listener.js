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

  function updateButtonUI(state) {
    var btn = document.getElementById('tiktok-toggle-btn');
    if (!btn) return;

    if (state === 'OFF') {
      btn.style.background = '#222';
      btn.style.borderColor = '#555';
      btn.innerHTML = '💬 Auto Chat: OFF';
    } else if (state === 'CONNECTING') {
      btn.style.background = '#B87A00';
      btn.style.borderColor = '#FFC107';
      btn.innerHTML = '⏳ Menghubungkan...';
    } else if (state === 'ON') {
      btn.style.background = '#0E6B38';
      btn.style.borderColor = '#31D977';
      btn.innerHTML = '🟢 Auto Chat: ON';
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
      badge.style.cssText = 'position:fixed; top:14px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.88); color:#fff; padding:8px 16px; border-radius:20px; font-size:12px; font-weight:700; z-index:9999; border:1px solid #E60012; max-width:85%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;';
      document.body.appendChild(badge);
    }
    badge.innerHTML = '💬 <span style="color:#31D977;">@' + item.user + '</span>: ' + item.comment;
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
    if (document.getElementById('tiktok-toggle-btn')) return;

    var btn = document.createElement('button');
    btn.id = 'tiktok-toggle-btn';
    btn.type = 'button';
    btn.style.cssText = 'position:fixed; bottom:76px; right:16px; padding:10px 14px; border-radius:24px; border:1.5px solid #555; background:#222; color:#fff; font-size:12px; font-weight:700; z-index:9998; box-shadow:0 4px 12px rgba(0,0,0,0.4); cursor:pointer;';
    btn.innerHTML = '💬 Auto Chat: OFF';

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
