(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var COMMAND_DELAY_MS = 2800;        // Jeda 2.8 detik: waktu natural host membaca chat sebelum layar berubah
  var NOTIF_DURATION_MS = 4500;       // Notif chat iOS bertahan 4.5 detik
  var DISPLAY_DURATION_MS = 10000;    // Total siklus 10 detik per pertanyaan agar angka cicilan terbaca santai
  var VOICE_OVERRIDE_HOLD_MS = 10000; // Kunci layar 10 detik setelah sales pakai Voice Control
  var MANUAL_TOUCH_HOLD_MS = 8000;    // Kunci layar 8 detik jika sales geser slider/tenor manual
  var DUPLICATE_COOLDOWN_MS = 35000;  // Tolak pertanyaan kembar selama 35 detik
  var USER_COOLDOWN_MS = 15000;       // Jeda 15 detik antar komentar dari user yang sama
  var MAX_QUEUE = 3;                  // Maksimal 3 antrean pertanyaan terbaru agar selalu real-time

  var isEnabled = false;
  var ws = null;
  var reconnectTimer = null;
  var queueTimer = null;
  var commandDelayTimer = null;
  var notifHideTimer = null;
  var chatQueue = [];
  var isProcessing = false;
  var holdUntil = 0;
  var recentHistory = {};
  var lastActiveMotor = 'beat cbs';

  var MOTOR_REGEX = /\b(beat|bit|deluxe|deluk|dlx|street|stylo|staylo|stilo|pcx|vario|varyo|scoopy|skupi|scopi|prestige|prestis|stylish|fashion|energetic|adv|genio|supra|revo|cbr|cb|forza|sonic|burgundy|burgundi|evo|roadsync|roadsing|rodsig|smartkey|iss)\b/i;
  var INTENT_REGEX = /\b(dp|uang muka|cicilan|angsuran|kredit|tenor|spill|spil|itung|hitung|simulasi|berapa|brp|piro|sabaraha|sabraha|info|minim|minimal|terkecil|pengen|ingin|mau|cari|budget|juta|jt|ribu|rb|k|tahun|thn|th|bulan|bln|setahun|sejuta|satengah|setengah|tilu|dua|opat|lima|kalau|klo|klw|\d+)\b/i;
  var IGNORE_REGEX = /\b(alamat|dimana|di mana|lokasi|showroom|dealer|tukar tambah|tt\b|nmax|aerox|lexi|fazzio|filano|gear|ready|indent|inden|ktp luar|bi checking|slik|galbay|cod|ongkir|bunga|oli|servis|service|sparepart)\b/i;

  function cleanAndNormalizeText(raw) {
    var t = ' ' + raw.toLowerCase().replace(/[^\w\s.,/-]/g, ' ') + ' ';

    // 1. Rapikan typo & varian motor
    t = t
      .replace(/\b(bit)\b/g, 'beat')
      .replace(/\b(deluk|dlx)\b/g, 'deluxe')
      .replace(/\b(beat\s+iss)\b/g, 'beat deluxe')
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

    // 2. Bahasa Sunda & gaul
    t = t
      .replace(/\b(sabaraha|sabraha|piro|brp)\b/g, 'berapa')
      .replace(/\b(nu)\b/g, 'yang')
      .replace(/\b(sejuta)\b/g, '1jt')
      .replace(/\b(satengah|setengah)\b/g, 'setengah')
      .replace(/\b(tilu)\b/g, '3')
      .replace(/\b(opat)\b/g, '4')
      .replace(/\b(genep)\b/g, '6')
      .replace(/\b(dalapan)\b/g, '8')
      .replace(/\b(salapan)\b/g, '9')
      .replace(/\b(sapuluh)\b/g, '10');

    // 3. DP Minimal / Terkecil -> diarahkan ke 500rb (voice-control.js akan mengunci di batas minimum 15% OTR)
    t = t.replace(/\b(dp\s*(?:minim|minimal|paling\s*kecil|terkecil|rendah)|minim\s*dp|minimal\s*dp)\b/g, 'dp 500rb');

    // 4. Normalisasi pecahan uang & satuan "k"
    t = t
      .replace(/(\d+)\s*k\b/g, '$1rb')
      .replace(/(\d+)[.,](\d+)\s*(jt|juta)/g, '$1.$2jt')
      .replace(/(\d+)\s*(jt|juta)\s*(\d{1,3})\b/g, function (_, j, __, r) {
        return j + '.' + r.charAt(0) + 'jt';
      })
      .replace(/(\d+)\s*(jt|juta)\s*setengah\b/g, '$1.5jt')
      .replace(/\bsetengah\s*(jt|juta)\b/g, '500rb')
      .replace(/\b(dp|cicilan|angsuran)\s*(\d+)[.,](\d+)\b/g, '$1 $2.$3jt')
      .replace(/\b(\d+)[.,](\d+)\b(?!\s*(jt|juta|rb|ribu|thn|th|tahun|bln|bulan))/g, '$1.$2jt')
      .replace(/\b(dp|cicilan|angsuran)\s*(\d{4})\b/g, function (_, label, num) {
        return label + ' ' + (parseInt(num, 10) / 1000) + 'jt';
      })
      .replace(/\b(dp)\s*(\d{1,2})\b(?!\s*(jt|juta|rb|ribu|thn|th|tahun|bln|bulan|x|%))/g, '$1 $2jt');

    // 5. Normalisasi Tenor
    t = t
      .replace(/\b(setahun|1\s*thn|1\s*th|1\s*tahun)\b/g, '11 bulan')
      .replace(/\b(1[.,]5\s*thn|1[.,]5\s*th|1[.,]5\s*tahun|setahun\s*setengah)\b/g, '17 bulan')
      .replace(/\b(2\s*thn|2\s*th|2\s*tahun)\b/g, '23 bulan')
      .replace(/\b(2[.,]5\s*thn|2[.,]5\s*th|2[.,]5\s*tahun)\b/g, '29 bulan')
      .replace(/\b(3\s*thn|3\s*th|3\s*tahun)\b/g, '35 bulan')
      .replace(/\b(11|12|17|18|23|24|29|30|35|36)\s*(bln|bulan|x|kali)\b/g, '$1 bulan');

    return t.replace(/\s+/g, ' ').trim();
  }

  function extractMotorContext(text) {
    var motorMatch = text.match(/\b((?:new\s+)?(?:beat|stylo|pcx|vario|scoopy|adv|genio|supra|revo|cbr|cb|forza|sonic)(?:\s+(?:125|150|160|250|cbs|iss|abs|deluxe|street|prestige|stylish|fashion|energetic|burgundy|evo|roadsync|smartkey))*)\b/i);
    if (motorMatch && motorMatch[1]) {
      lastActiveMotor = motorMatch[1].trim();
    }
  }

  function buildSmartCommand(rawComment) {
    if (IGNORE_REGEX.test(rawComment)) return null;

    var text = cleanAndNormalizeText(rawComment);
    var hasMotor = MOTOR_REGEX.test(text);
    var isFollowUp = /\b(kalau|klo|klw|gimana|gmn|coba|ganti|ubah|pengen|ingin|mau)\b/i.test(text) && /\b(dp|cicilan|angsuran|bulan|jt|rb)\b/i.test(text);

    if (!hasMotor && !isFollowUp) return null;
    if (!INTENT_REGEX.test(text)) return null;

    if (!hasMotor && isFollowUp) {
      text = lastActiveMotor + ' ' + text;
    } else if (hasMotor) {
      extractMotorContext(text);
    }

    // Deteksi khusus: Penonton minta target cicilan (contoh: "pengen cicilan 1jt", "cicilan 900rb dp berapa", "angsuran 1.2jt")
    var isAskingInstallmentTarget = /\b(cicilan|angsuran|per\s*bulan|sebulan|budget)\s*(?:maksimal|max|sekitar|di|angka)?\s*(\d+(?:\.\d+)?)\s*(jt|juta|rb|ribu)\b/i.test(text);
    var hasMoney = /\b(\d+(?:\.\d+)?)\s*(jt|juta|rb|ribu)\b/i.test(text);

    if (isAskingInstallmentTarget) {
      // Hapus kata "dp berapa" agar tidak dianggap target DP, biarkan voice-control.js menaikkan DP secara otomatis
      text = text.replace(/\bdp\s*(berapa|piro|kecil|minim|minimal)?\b/gi, '').replace(/\s+/g, ' ').trim();
    } else if (!hasMoney) {
      // Jika tidak sebut nominal sama sekali -> default DP 15% (dikunci oleh voice-control.js)
      text = text + ' dp 500rb';
    } else if (!/\bdp\b/i.test(text)) {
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
    clearTimeout(notifHideTimer);
    clearTimeout(commandDelayTimer);
    var badge = document.getElementById('tiktok-asker-badge');
    if (badge) {
      badge.classList.remove('ios-notif-show');
    }
    var toast = document.getElementById('voice-toast');
    if (toast) toast.classList.remove('has-chat-notif');
  }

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
      if (e.isTrusted && e.target && e.target.type === 'range') {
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
      '  bottom: 10px;',
      '  right: 10px;',
      '  z-index: 9998;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 6px 10px;',
      '  border-radius: 10px;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-size: 10.5px;',
      '  font-weight: 700;',
      '  letter-spacing: 0.2px;',
      '  cursor: pointer;',
      '  transition: all 0.22s ease;',
      '  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.16);',
      '  background: #FFFFFF;',
      '  color: #E60012;',
      '  border: 1.5px solid rgba(230, 0, 18, 0.28);',
      '}',
      '#tiktok-toggle-btn:active { transform: scale(0.95); }',
      '@media (orientation: landscape) {',
      '  #tiktok-toggle-btn {',
      '    bottom: 6px;',
      '    right: 6px;',
      '    padding: 5px 9px;',
      '    font-size: 10px;',
      '    border-radius: 9px;',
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
      '  box-shadow: 0 3px 12px rgba(230, 0, 18, 0.45);',
      '}',
      '#tiktok-toggle-btn .status-led {',
      '  width: 6px;',
      '  height: 6px;',
      '  border-radius: 50%;',
      '  background: #D1D5DB;',
      '  display: inline-block;',
      '}',
      '#tiktok-toggle-btn.state-connecting .status-led { background: #F59E0B; }',
      '#tiktok-toggle-btn.state-on .status-led {',
      '  background: #31D977;',
      '  box-shadow: 0 0 6px #31D977;',
      '}',

      '#tiktok-asker-badge {',
      '  position: fixed;',
      '  top: 12px;',
      '  left: 50%;',
      '  z-index: 10001;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '  background: rgba(255, 255, 255, 0.86);',
      '  color: #111827;',
      '  padding: 8px 14px 8px 10px;',
      '  border-radius: 20px;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;',
      '  border: 1px solid rgba(255, 255, 255, 0.95);',
      '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.06);',
      '  backdrop-filter: blur(20px) saturate(180%);',
      '  -webkit-backdrop-filter: blur(20px) saturate(180%);',
      '  width: max-content;',
      '  min-width: 240px;',
      '  max-width: 340px;',
      '  opacity: 0;',
      '  transform: translate(-50%, -140%) scale(0.88);',
      '  pointer-events: none;',
      '  transition: opacity 0.25s ease, transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);',
      '}',
      '#tiktok-asker-badge.ios-notif-show {',
      '  opacity: 1;',
      '  transform: translate(-50%, 0) scale(1);',
      '}',
      '#tiktok-asker-badge .ios-app-icon {',
      '  width: 32px;',
      '  height: 32px;',
      '  border-radius: 9px;',
      '  background: linear-gradient(135deg, #FF2A54, #E60012);',
      '  color: #FFFFFF;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  flex-shrink: 0;',
      '  box-shadow: 0 2px 8px rgba(230, 0, 18, 0.3);',
      '}',
      '#tiktok-asker-badge .ios-content {',
      '  display: flex;',
      '  flex-direction: column;',
      '  min-width: 0;',
      '  flex: 1;',
      '  text-align: left;',
      '}',
      '#tiktok-asker-badge .ios-header {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 1px;',
      '}',
      '#tiktok-asker-badge .ios-user {',
      '  font-size: 11px;',
      '  font-weight: 700;',
      '  color: #111827;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '#tiktok-asker-badge .ios-time {',
      '  font-size: 9.5px;',
      '  font-weight: 600;',
      '  color: #6B7280;',
      '  flex-shrink: 0;',
      '}',
      '#tiktok-asker-badge .ios-msg {',
      '  font-size: 11.5px;',
      '  font-weight: 500;',
      '  color: #374151;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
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

  function showIOSChatNotif(user, comment) {
    var badge = document.getElementById('tiktok-asker-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'tiktok-asker-badge';
      document.body.appendChild(badge);
    }

    badge.innerHTML =
      '<div class="ios-app-icon">' +
      '  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>' +
      '</div>' +
      '<div class="ios-content">' +
      '  <div class="ios-header">' +
      '    <span class="ios-user">@' + user + '</span>' +
      '    <span class="ios-time">Live</span>' +
      '  </div>' +
      '  <div class="ios-msg">' + comment + '</div>' +
      '</div>';

    badge.classList.remove('ios-notif-show');
    void badge.offsetWidth;
    badge.classList.add('ios-notif-show');

    var toast = document.getElementById('voice-toast');
    if (toast && toast.classList.contains('show')) {
      toast.classList.add('has-chat-notif');
    }

    clearTimeout(notifHideTimer);
    notifHideTimer = setTimeout(function () {
      badge.classList.remove('ios-notif-show');
      if (toast) toast.classList.remove('has-chat-notif');
    }, NOTIF_DURATION_MS);
  }

  function processNextInQueue() {
    if (!isEnabled || isProcessing || chatQueue.length === 0) return;

    var micBtn = document.getElementById('voice-btn-float');
    var now = Date.now();
    if ((micBtn && micBtn.classList.contains('listening')) || now < holdUntil) {
      clearTimeout(queueTimer);
      queueTimer = setTimeout(processNextInQueue, 1500);
      return;
    }

    isProcessing = true;
    var item = chatQueue.shift();

    showIOSChatNotif(item.user, item.rawComment);

    clearTimeout(commandDelayTimer);
    commandDelayTimer = setTimeout(function () {
      if (!isEnabled || Date.now() < holdUntil) return;
      if (typeof window.runHondaVoiceCommand === 'function') {
        window.runHondaVoiceCommand(item.command);
      }
    }, COMMAND_DELAY_MS);

    clearTimeout(queueTimer);
    queueTimer = setTimeout(function () {
      isProcessing = false;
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
    clearTimeout(commandDelayTimer);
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
