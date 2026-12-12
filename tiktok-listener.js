(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var DISPLAY_DURATION_MS = 6000;
  var DUPLICATE_COOLDOWN_MS = 20000;
  var MAX_QUEUE = 4;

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

  function setStatusDot(connected) {
    var dot = document.getElementById('termux-status-dot');
    if (!dot) {
      dot = document.createElement('div');
      dot.id = 'termux-status-dot';
      dot.style.cssText = 'position:fixed; top:14px; right:14px; width:10px; height:10px; border-radius:50%; z-index:9999; transition:background 0.3s;';
      document.body.appendChild(dot);
    }
    dot.style.background = connected ? '#31D977' : '#E60012';
  }

  function processNextInQueue() {
    if (isProcessing || chatQueue.length === 0) return;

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
    var ws = new WebSocket(WS_URL);
    ws.onopen = function () { setStatusDot(true); };
    ws.onmessage = function (event) {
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
      setStatusDot(false);
      setTimeout(connectWS, 3000);
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', connectWS);
  else connectWS();
})();
