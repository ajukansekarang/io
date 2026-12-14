/* =========================================================
   voice-control.js — Kontrol Mikrofon & Feedback Suara
   ========================================================= */
(function () {
  'use strict';

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
  }

  var isListening = false;
  var micBtn = null;
  var toastTimer = null;

  function formatRp(n) {
    return 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
  }

  function injectStyles() {
    if (document.getElementById('voice-control-style')) return;
    var style = document.createElement('style');
    style.id = 'voice-control-style';
    style.textContent = [
      '#voice-btn-float svg { width: 14px; height: 14px; fill: currentColor; flex-shrink: 0; }',
      '#voice-btn-float.listening { animation: pulseMic 1s infinite; background: #DC2626 !important; color: #FFF !important; border-color: #DC2626 !important; }',
      '@keyframes pulseMic { 0% { box-shadow: 0 0 0 0 rgba(220,38,38,0.65); } 70% { box-shadow: 0 0 0 12px rgba(220,38,38,0); } 100% { box-shadow: 0 0 0 0 rgba(220,38,38,0); } }',
      '#voice-toast {',
      '  position: fixed; top: 14px; left: 50%; transform-origin: 50% 0%;',
      '  transform: translate(-50%, -18px) scale(0.9);',
      '  background: rgba(255, 255, 255, 0.96); color: #111827;',
      '  padding: 10px 18px; border-radius: 20px; font-size: 12px; font-weight: 600;',
      '  text-align: center; z-index: 2147483646; opacity: 0; pointer-events: none;',
      '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);',
      '  line-height: 1.4; min-width: 240px; max-width: 90vw;',
      '  border: 1px solid rgba(15, 23, 42, 0.14);',
      '  backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);',
      '  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;',
      '}',
      ':root[data-theme="dark"] #voice-toast { background: rgba(28, 28, 30, 0.96); color: #F9FAFB; border-color: rgba(255,255,255,0.16); }',
      '#voice-toast.show { opacity: 1; transform: translate(-50%, 0) scale(1); }',
      '#voice-toast h4 { font-size: 12px; color: #E60012; margin: 0 0 5px 0; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; }',
      '#voice-toast .island-grid { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; }',
      '#voice-toast .row { display: flex; flex-direction: column; align-items: center; }',
      '#voice-toast .row span { color: #6B7280; font-size: 9.5px; font-weight: 700; text-transform: uppercase; }',
      '#voice-toast .row strong { font-size: 12.5px; font-weight: 800; }',
      '#voice-toast .divider-v { width: 1px; height: 22px; background: rgba(120, 120, 128, 0.22); }',
      '#voice-toast .calc-pulse { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 12px; }',
      '#voice-toast .calc-dot { width: 8px; height: 8px; border-radius: 50%; background: #E60012; animation: pulseDot 0.7s infinite alternate; }',
      '@keyframes pulseDot { from { transform: scale(0.75); opacity: 0.5; } to { transform: scale(1.2); opacity: 1; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function showToast(msg) {
    var toast = document.getElementById('voice-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'voice-toast';
      document.body.appendChild(toast);
    }
    toast.innerHTML = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('show');
    }, 4800);
  }

  function processCommand(text) {
    if (!window.VOICE_RULES) {
      showToast('❌ Modul voice-rules.js belum dimuat');
      return;
    }

    var parsed = window.VOICE_RULES.parseQuery(text, true);
    var activeMotorEl = document.getElementById('motorName');
    var targetMotor = parsed.motorName || (activeMotorEl ? activeMotorEl.textContent.trim() : null);

    if (!targetMotor || !window.DATA_MOTOR || !window.DATA_MOTOR[targetMotor]) {
      showToast('❌ Motor tidak dikenali. Sebut tipe motor (misal: Beat, Vario, PCX, Stylo, ADV)');
      return;
    }

    showToast('<div class="calc-pulse"><span class="calc-dot"></span><span>Menghitung ' + targetMotor + '...</span></div>');

    if (parsed.isCash) {
      if (typeof window.setLiveSimulation === 'function') {
        window.setLiveSimulation(targetMotor, null, null, null, true);
      }
      var otr = window.DATA_MOTOR[targetMotor].harga || 0;
      showToast('<h4>' + targetMotor + '</h4><div class="island-grid"><div class="row"><span>Pembelian</span><strong>CASH / TUNAI</strong></div><div class="divider-v"></div><div class="row"><span>Harga OTR</span><strong style="color:#E60012;">' + formatRp(otr) + '</strong></div></div>');
      return;
    }

    var tenors = window.VOICE_RULES.getTenorsForMotor(targetMotor);
    var actualTenor = parsed.tenor || tenors[tenors.length - 1] || 35;
    var dpTarget = parsed.dp;
    var cicilanTarget = parsed.cicilan;

    if (typeof window.setLiveSimulation === 'function') {
      window.setLiveSimulation(targetMotor, actualTenor, dpTarget, cicilanTarget, false);

      setTimeout(function () {
        var motorObj = window.DATA_MOTOR[targetMotor];
        var data = motorObj.tabel;
        var otr = Number(motorObj.harga) || 0;
        var minDp15 = Math.ceil(otr * 0.15);
        var opts = Object.keys(data).map(Number).sort(function (a, b) { return a - b; });

        var minAllowedIdx = 0;
        for (var m = 0; m < opts.length; m++) {
          if (opts[m] >= minDp15) { minAllowedIdx = m; break; }
        }

        var bestIdx = minAllowedIdx;
        var isReverse = cicilanTarget !== null && !dpTarget;

        if (isReverse) {
          var bestDiff = Infinity;
          for (var i = minAllowedIdx; i < opts.length; i++) {
            var c = (data[String(opts[i])] && data[String(opts[i])][String(actualTenor)]) || 0;
            var diff = Math.abs(c - cicilanTarget);
            if (diff < bestDiff) { bestDiff = diff; bestIdx = i; }
          }
        } else if (dpTarget) {
          var effectiveDp = Math.max(dpTarget, minDp15);
          var bestDiff2 = Infinity;
          for (var j = minAllowedIdx; j < opts.length; j++) {
            var diff2 = Math.abs(opts[j] - effectiveDp);
            if (diff2 < bestDiff2) { bestDiff2 = diff2; bestIdx = j; }
          }
        }

        var finalDp = opts[bestIdx];
        var finalCicilan = (data[String(finalDp)] && data[String(finalDp)][String(actualTenor)]) || 0;
        var dpPercent = otr > 0 ? Math.round((finalDp / otr) * 100) : 15;

        var html = '<h4>' + targetMotor + '</h4><div class="island-grid">';
        if (isReverse) {
          html += '<div class="row"><span>Target Cicilan</span><strong>' + formatRp(cicilanTarget) + '</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>DP (' + dpPercent + '%)</span><strong style="color:#059669;">' + formatRp(finalDp) + '</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>Cicilan (' + actualTenor + ' bln)</span><strong>' + formatRp(finalCicilan) + '</strong></div>';
        } else {
          html += '<div class="row"><span>DP (' + dpPercent + '%)</span><strong>' + formatRp(finalDp) + '</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>Tenor</span><strong>' + actualTenor + ' bln</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>Cicilan</span><strong style="color:#E60012;">' + formatRp(finalCicilan) + '</strong></div>';
        }
        html += '</div>';
        showToast(html);
      }, 450);
    }
  }

  window.runHondaVoiceCommand = processCommand;

  function init() {
    injectStyles();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) {
      setTimeout(init, 200);
      return;
    }

    micBtn = document.getElementById('voice-btn-float');
    if (!micBtn) {
      micBtn = document.createElement('button');
      micBtn.type = 'button';
      micBtn.id = 'voice-btn-float';
      micBtn.className = 'live-btn';
      micBtn.title = 'Perintah Suara';
      micBtn.innerHTML =
        '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>' +
        '</svg><span>Suara</span>';
      actionsRow.appendChild(micBtn);
    }

    micBtn.onclick = function () {
      if (!recognition) {
        showToast('❌ Fitur suara tidak didukung di browser ini');
        return;
      }
      if (isListening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
      } catch (e) {
        showToast('❌ Error mikrofon: ' + e.message);
      }
    };

    if (recognition) {
      recognition.onstart = function () {
        isListening = true;
        micBtn.classList.add('listening');
        showToast('🎤 Silakan bicara... (Contoh: "PCX ABS cicilan 1,5 juta 2 tahun")');
      };
      recognition.onend = function () {
        isListening = false;
        micBtn.classList.remove('listening');
      };
      recognition.onresult = function (event) {
        var text = event.results[0][0].transcript;
        processCommand(text);
      };
      recognition.onerror = function (event) {
        showToast('❌ Gagal dengar: ' + event.error);
      };
    }
  }

  window.addEventListener('honda:actions-ready', init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
