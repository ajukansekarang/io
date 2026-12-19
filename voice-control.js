/* =========================================================
   voice-control.js — Perintah Suara (Konteks Cerdas + Multi-Bahasa)
   ========================================================= */
(function () {
  'use strict';

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
  }

  var isListening = false;
  var micBtn = null;
  var MIC_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';

  function notify(msg) {
    if (typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent({ eventType: 'voice', text: msg });
    }
  }

  function getActiveMotorFallback() {
    if (typeof window.getLiveSimulationState === 'function') {
      var st = window.getLiveSimulationState();
      if (st && st.motorName) return st.motorName;
    }
    var el = document.getElementById('motorName');
    if (el && el.textContent && window.DATA_MOTOR && window.DATA_MOTOR[el.textContent.trim()]) {
      return el.textContent.trim();
    }
    if (window.DATA_MOTOR) {
      var keys = Object.keys(window.DATA_MOTOR);
      if (keys.length) return keys[0];
    }
    return null;
  }

  function fmtCompactRp(n) {
    n = Number(n) || 0;
    if (n >= 1000000) {
      var jt = (n / 1000000);
      var s = (Math.abs(jt - Math.round(jt)) < 0.05) ? String(Math.round(jt)) : jt.toFixed(1).replace('.', ',');
      return s + 'jt';
    }
    return Math.round(n / 1000) + 'rb';
  }
  function formatSummaryLabel(motorName, parsed) {
    var parts = [motorName];
    if (parsed.isCash) {
      parts.push('CASH');
      return parts.join(' · ');
    }
    if (parsed.dp) parts.push('DP ' + fmtCompactRp(parsed.dp));
    if (parsed.cicilan) parts.push(fmtCompactRp(parsed.cicilan) + '/bln');
    if (parsed.tenor) parts.push(parsed.tenor + ' bln');
    return parts.join(' · ');
  }

  function processCommand(text, alternatives) {
    var fallbackMotor = getActiveMotorFallback();
    var candidates = [text];
    if (Array.isArray(alternatives)) {
      for (var i = 0; i < alternatives.length; i++) {
        if (alternatives[i] && candidates.indexOf(alternatives[i]) === -1) {
          candidates.push(alternatives[i]);
        }
      }
    }

    var bestParsed = null;
    var bestScore = -1;

    for (var c = 0; c < candidates.length; c++) {
      var parsed = (window.VOICE_RULES && window.VOICE_RULES.parseCommand)
        ? window.VOICE_RULES.parseCommand(candidates[c], fallbackMotor)
        : null;
      if (!parsed || !parsed.hasIntent) continue;
      var score = (parsed.motorName ? 4 : 0) + (parsed.dp ? 2 : 0) + (parsed.cicilan ? 2 : 0) + (parsed.tenor ? 2 : 0) + (parsed.isCash ? 2 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestParsed = parsed;
      }
    }

    var infoMatch = (typeof window.detectHondaInfoTopic === 'function') ? window.detectHondaInfoTopic(text) : null;
    if (!bestParsed || !bestParsed.resolvedMotorName) {
      if (infoMatch) {
        try { window.dispatchEvent(new CustomEvent('honda:live-info', { detail: Object.assign({}, infoMatch, { user: 'suara', comment: text }) })); } catch (e) {}
        return true;
      }
      notify('Suara: "' + text + '" (belum dipahami)');
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'surprised', duration: 1500 } })); } catch (e) {}
      return false;
    }
    if (infoMatch) {
      try { window.dispatchEvent(new CustomEvent('honda:live-info', { detail: Object.assign({}, infoMatch, { user: 'suara', comment: text }) })); } catch (e) {}
    }

    var targetMotor = bestParsed.resolvedMotorName;
    if (typeof window.setLiveSimulation === 'function') {
      var ok = window.setLiveSimulation(
        targetMotor,
        bestParsed.tenor,
        bestParsed.dp,
        bestParsed.cicilan,
        bestParsed.isCash
      );
      if (ok) {
        var finalSt = (typeof window.getLiveSimulationState === 'function') ? window.getLiveSimulationState() : null;
        var summaryTxt = formatSummaryLabel(targetMotor, bestParsed);
        if (finalSt && !finalSt.isCash) {
          summaryTxt = targetMotor + ' · DP ' + fmtCompactRp(finalSt.dp) + ' · ' + fmtCompactRp(finalSt.cicilan) + '/bln';
        }
        notify('Suara → ' + summaryTxt);
        try {
          window.dispatchEvent(new CustomEvent('honda:live-chat', {
            detail: { user: 'suara', comment: text, motorName: targetMotor, intent: bestParsed }
          }));
        } catch (e) {}
        return true;
      }
    }
    notify('Unit "' + targetMotor + '" tidak ada di data.js');
    return false;
  }

  window.runHondaVoiceCommand = processCommand;

  function init() {
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) {
      setTimeout(init, 300);
      return;
    }
    if (document.getElementById('voice-btn-float')) return;

    micBtn = document.createElement('button');
    micBtn.type = 'button';
    micBtn.id = 'voice-btn-float';
    micBtn.className = 'live-btn';
    micBtn.innerHTML = MIC_ICON_SVG + '<span>Suara</span>';

    micBtn.addEventListener('click', function () {
      if (!recognition) {
        notify('Fitur suara tidak didukung di browser ini');
        return;
      }
      if (isListening) {
        try { recognition.stop(); } catch (e) {}
        return;
      }
      try { recognition.start(); } catch (e) { notify('Mikrofon gagal aktif'); }
    });

    actionsRow.appendChild(micBtn);

    if (recognition) {
      recognition.onstart = function () {
        isListening = true;
        window.__hondaVoiceListening = true;
        if (window.HondaSoundFX && window.HondaSoundFX.onVoiceStateChange) window.HondaSoundFX.onVoiceStateChange(true);
        micBtn.style.background = '#702B40';
        micBtn.style.color = '#FFF';
        try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'listening' } })); } catch (e) {}
      };
      recognition.onend = function () {
        isListening = false;
        window.__hondaVoiceListening = false;
        if (window.HondaSoundFX && window.HondaSoundFX.onVoiceStateChange) window.HondaSoundFX.onVoiceStateChange(false);
        micBtn.style.background = '';
        micBtn.style.color = '';
        try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'idle' } })); } catch (e) {}
      };
      recognition.onresult = function (event) {
        var resList = event.results && event.results[0];
        var alts = [];
        if (resList) {
          for (var i = 0; i < resList.length; i++) {
            if (resList[i] && resList[i].transcript) alts.push(resList[i].transcript);
          }
        }
        var spoken = alts[0] || '';
        if (typeof window.showHondaSimChat === 'function') {
          window.showHondaSimChat('suara', spoken);
        }
        processCommand(spoken, alts);
      };
      recognition.onerror = function (event) {
        isListening = false;
        window.__hondaVoiceListening = false;
        if (window.HondaSoundFX && window.HondaSoundFX.onVoiceStateChange) window.HondaSoundFX.onVoiceStateChange(false);
        micBtn.style.background = '';
        micBtn.style.color = '';
        notify('Suara: ' + event.error);
        try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'idle' } })); } catch (e) {}
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', init);
})();
