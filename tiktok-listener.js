(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var DISPLAY_DURATION_MS = 7000;    // Durasi ideal tampil 7 detik per pertanyaan penonton
  var VOICE_OVERRIDE_HOLD_MS = 10000; // Kunci layar 10 detik setelah sales selesai pakai Voice Control
  var MANUAL_TOUCH_HOLD_MS = 8000;   // Kunci layar 8 detik jika sales geser slider/tenor manual
  var DUPLICATE_COOLDOWN_MS = 25000; // Tolak pertanyaan kembar selama 25 detik
  var USER_COOLDOWN_MS = 10000;      // Jeda minimal antar komentar dari user yang sama
  var MAX_QUEUE = 4;                 // Maksimal 4 antrean pertanyaan terbaru

  var isEnabled = false;
  var ws = null;
  var reconnectTimer = null;
  var queueTimer = null;
  var chatQueue = [];
  var isProcessing = false;
  var holdUntil = 0;
  var recentHistory = {};
  var lastActiveMotor = 'beat cbs';

  var MOTOR_REGEX = /\b(beat|bit|deluxe|deluk|street|stylo|staylo|stilo|pcx|vario|varyo|scoopy|skupi|scopi|prestige|prestis|stylish|adv|genio|supra|revo|cbr|cb|forza|sonic|burgundy|burgundi|evo|roadsync|roadsing|rodsig|smartkey)\b/i;
  var INTENT_REGEX = /\b(dp|uang muka|cicilan|angsuran|kredit|tenor|spill|spil|itung|hitung|simulasi|berapa|brp|piro|info|juta|jt|ribu|rb|tahun|thn|bulan|bln|setahun|sejuta|satengah|setengah|tilu|dua|opat|lima|kalau|klo|klw|\d+)\b/i;
  var IGNORE_REGEX = /\b(alamat|dimana|di mana|lokasi|showroom|dealer|tukar tambah|tt\b|nmax|aerox|lexi|fazzio|filano|gear|ready|indent|inden|ktp luar|bi checking|slik|galbay|cod|ongkir|bunga|oli|servis|service|sparepart)\b/i;

  function cleanAndNormalizeText(raw) {
    var t = ' ' + raw.toLowerCase().replace(/[^\w\s.,/-]/g, ' ') + ' ';

    t = t
      .replace(/\b(bit)\b/g, 'beat')
      .replace(/\b(deluk|dlx)\b/g, 'deluxe')
      .replace(/\b(staylo|stilo)\b/g, 'stylo')
      .replace(/\b(burgundi)\b/g, 'burgundy')
      .replace(/\b(varyo)\b/g, 'vario')
      .replace(/\b(skupi|scopi)\b/g, 'scoopy')
      .replace(/\b(prestis)\b/g, 'prestige')
      .replace(/\b(roadsing|rodsig|road sink)\b/g, 'roadsync')
      .replace(/\b(pcx160)\b/g, 'pcx 160')
      .replace(/\b(adv160)\b/g, 'adv 160')
      .replace(/\b(vario160)\b/g, 'vario 160')
      .replace(/\b(vario125)\b/g, 'vario 125')
      .replace(/\b(stylo160)\b/g, 'stylo 160');

    t = t
      .replace(/\b(sejuta)\b/g, '1jt')
      .replace(/\b(satengah|setengah)\b/g, 'setengah')
      .replace(/\b(tilu)\b/g, '3')
      .replace(/\b(opat)\b/g, '4')
      .replace(/\b(genep)\b/g, '6')
      .replace(/\b(dalapan)\b/g, '8')
      .replace(/\b(salapan)\b/g, '9')
      .replace(/\b(sapuluh)\b/g, '10');

    t = t
      .replace(/(\d+)[.,](\d+)\s*(jt|juta)/g, '$1.$2jt')
      .replace(/(\d+)\s*(jt|juta)\s*(\d{1,3})\b/g, function (_, j, __, r) {
        return j + '.' + r.charAt(0) + 'jt';
      })
      .replace(/(\d+)\s*(jt|juta)\s*setengah\b/g, '$1.5jt')
      .replace(/\bsetengah\s*(jt|juta)\b/g, '500rb')
      .replace(/\b(dp|cicilan|angsuran)\s*(\d+)[.,](\d+)\b/g, '$1 $2.$3jt')
      .replace(/\b(dp|cicilan|angsuran)\s*(\d{4})\b/g, function (_, label, num) {
        return label + ' ' + (parseInt(num, 10) / 1000) + 'jt';
      })
      .replace(/\b(dp)\s*(\d{1,2})\b(?!\s*(jt|juta|rb|ribu|thn|tahun|bln|bulan|%))/g, '$1 $2jt');

    t = t
      .replace(/\b(setahun|1\s*thn|1\s*tahun)\b/g, '11 bulan')
      .replace(/\b(1[.,]5\s*thn|1[.,]5\s*tahun|setahun\s*setengah)\b/g, '17 bulan')
      .replace(/\b(2\s*thn|2\s*tahun)\b/g, '23 bulan')
      .replace(/\b(2[.,]5\s*thn|2[.,]5\s*tahun)\b/g, '29 bulan')
      .replace(/\b(3\s*thn|3\s*tahun)\b/g, '35 bulan')
      .replace(/\b(11|12|17|18|23|24|29|30|35|36)\s*(bln|bulan)\b/g, '$1 bulan');

    return t.replace(/\s+/g, ' ').trim();
  }

  function extractMotorContext(text) {
    var motorMatch = text.match(/\b((?:new\s+)?(?:beat|stylo|pcx|vario|scoopy|adv|genio|supra|revo|cbr|cb|forza|sonic)(?:\s+(?:125|150|160|250|cbs|iss|abs|deluxe|street|prestige|stylish|burgundy|evo|roadsync|smartkey))*)\b/i);
    if (motorMatch && motorMatch[1]) {
      lastActiveMotor = motorMatch[1].trim();
    }
  }

  function buildSmartCommand(rawComment) {
    if (IGNORE_REGEX.test(rawComment)) return null;

    var text = cleanAndNormalizeText(rawComment);
    var hasMotor = MOTOR_REGEX.test(text);
    var isFollowUp = /\b(kalau|klo|klw|gimana|gmn|coba|ganti|ubah)\b/i.test(text) && /\b(dp|cicilan|angsuran|bulan|jt|rb)\b/i.test(text);

    if (!hasMotor && !isFollowUp) return null;
    if (!INTENT_REGEX.test(text)) return null;

    if (!hasMotor && isFollowUp) {
      text = lastActiveMotor + ' ' + text;
    } else if (hasMotor) {
      extractMotorContext(text);
    }

    var hasMoney = /\b(\d+(?:\.\d+)?)\s*(jt|juta|rb|ribu)\b/i.test(text);
    var isAskingInstallmentTarget = /\b(cicilan|angsuran)\s*(\d+(?:\.\d+)?)\s*(jt|juta|rb|ribu)\b/i.test(text);

    if (!hasMoney) {
      text = text + ' dp 3jt';
    } else if (!isAskingInstallmentTarget && !/\bdp\b/i.test(text)) {
      text = text.replace(/\b(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu))\b/i, 'dp $1');
    }

    if (!/\b\d+\s*bulan\b/i.test(text)) {
      text = text + ' 35 bulan';
    }

    return text;
  }

  function isDuplicateOrSpam(user, normalizedCommand) {
    var now = Date.now();
    var sig = normalizedCommand.replace(/[^a-z0-9]/g, '').substring(0, 32);
    var userKey = 'u_' + user;

    for (var k in recentHistory) {
      if (now - recentHistory[k] > DUPLICATE_COOLDOWN_MS) delete recentHistory[k];
    }
    if (recentHistory[sig]) return true;
    if (recentHistory[userKey] && (now - recentHistory[userKey] < USER_COOLDOWN_MS)) return true;

    recentHistory[sig] = now;
    recentHistory[userKey] = now;
    return false;
  }

  function hideAskerBadge() {
    var badge = document.getElementById('tiktok-asker-badge');
    if (badge) badge.style.display = 'none';
  }

  // Kendali Penuh Host: jeda antrean chat saat sales pakai Voice Control atau geser manual
  function setupHostOverrideListeners() {
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#voice-btn-float')) {
        clearTimeout(queueTimer);
        isProcessing = false;
        hideAskerBadge();
        holdUntil = Date.now() + VOICE_OVERRIDE_HOLD_MS;
      }
    }, true);

    document.addEventListener('input', function (e) {
      if (e.target && e.target.type === 'range') {
        clearTimeout(queueTimer);
        isProcessing = false;
        hideAskerBadge();
        holdUntil = Date.now() + MANUAL_TOUCH_HOLD_MS;
      }
    }, true);
  }

  function injectCustomStyle() {
    if (document.getElementById('honda-autochat-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-autochat-style';
    style.textContent = [
      '#tiktok-toggle-btn {',
      '  position: fixed;',
      '  bottom: 72px;',
      '  right: 16px;',
      '  z-index: 9998;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding: 8px 13px;',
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
      '@media (orientation: landscape) {',
      '  #tiktok-toggle-btn {',
      '    bottom: 68px;',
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

    // Cek apakah host sedang aktif berbicara lewat mic atau masih dalam masa jeda kendali manual
    var micBtn = document.getElementById('voice-btn-float');
    var now = Date.now();
    if ((micBtn && micBtn.classList.contains('listening')) || now < holdUntil) {
      clearTimeout(queueTimer);
      queueTimer = setTimeout(processNextInQueue, 1500);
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
    badge.innerHTML = '💬 <span style="color:#E60012;">@' + item.user + '</span>: ' + item.rawComment;
    badge.style.display = 'block';

    if (typeof window.runHondaVoiceCommand === 'function') {
      window.runHondaVoiceCommand(item.command);
    }

    clearTimeout(queueTimer);
    queueTimer = setTimeout(function () {
      isProcessing = false;
      if (chatQueue.length === 0) hideAskerBadge();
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

        var smartCommand = buildSmartCommand(data.comment);
        if (!smartCommand) return;
        if (isDuplicateOrSpam(data.user, smartCommand)) return;

        if (chatQueue.length >= MAX_QUEUE) chatQueue.shift();
        chatQueue.push({
          user: data.user,
          rawComment: data.comment,
          command: smartCommand
        });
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
    clearTimeout(queueTimer);
    isProcessing = false;
    chatQueue = [];
    if (ws) {
      ws.close();
      ws = null;
    }
    hideAskerBadge();
    updateButtonUI('OFF');
  }

  function init() {
    injectCustomStyle();
    setupHostOverrideListeners();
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
