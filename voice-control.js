/* =========================================================
   voice-control.js — Perintah Suara (Gaya Tombol iOS & Reaksi Asisten)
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
  var MIC_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';

  function normalizePhonetic(text) {
    var clean = (' ' + String(text || '').toLowerCase() + ' ').replace(/[.,?!]/g, ' ').replace(/\s+/g, ' ');
    if (window.VOICE_DICTIONARY && typeof window.VOICE_DICTIONARY === 'object') {
      var dictKeys = Object.keys(window.VOICE_DICTIONARY).sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < dictKeys.length; i++) {
        var wrongWord = dictKeys[i].toLowerCase().trim();
        var rightWord = window.VOICE_DICTIONARY[dictKeys[i]].toLowerCase().trim();
        var escaped = wrongWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        clean = clean.replace(new RegExp('\\b' + escaped + '\\b', 'g'), ' ' + rightWord + ' ');
      }
    }
    return clean.replace(/\s+/g, ' ').trim();
  }

  function notify(msg) {
    if (typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent({ eventType: 'voice', text: msg });
    }
  }

  function processCommand(text) {
    var norm = normalizePhonetic(text);
    var motorName = (window.VOICE_RULES && window.VOICE_RULES.detectMotor) ? window.VOICE_RULES.detectMotor(norm) : null;
    if (!motorName && window.DATA_MOTOR) {
      var keys = Object.keys(window.DATA_MOTOR);
      var low = norm.toLowerCase();
      for (var i = 0; i < keys.length; i++) {
        var firstTok = keys[i].toLowerCase().split(/\s+/)[0];
        if (firstTok && firstTok.length > 2 && low.indexOf(firstTok) !== -1) {
          motorName = keys[i];
          break;
        }
      }
    }
    if (!motorName) {
      notify('Suara: "' + text + '" (motor belum dikenali)');
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'surprised', duration: 1500 } })); } catch (e) {}
      return;
    }
    var tenor = (window.VOICE_RULES && window.VOICE_RULES.parseTenor) ? window.VOICE_RULES.parseTenor(norm) : 35;
    var dp = (window.VOICE_RULES && window.VOICE_RULES.parseNominal) ? window.VOICE_RULES.parseNominal(norm, 'dp') : null;
    var cicilan = (window.VOICE_RULES && window.VOICE_RULES.parseNominal) ? window.VOICE_RULES.parseNominal(norm, 'cicilan') : null;
    var isCash = /\b(cash|tunai|kontan|otr)\b/i.test(norm);

    if (typeof window.setLiveSimulation === 'function') {
      window.setLiveSimulation(motorName, tenor || 35, dp, cicilan, isCash);
      notify('Suara → ' + motorName);
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'simulating', duration: 1800 } })); } catch (e) {}
    }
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
        micBtn.style.background = '#E60012';
        micBtn.style.color = '#FFF';
        notify('🎤 Mendengarkan...');
        try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'listening' } })); } catch (e) {}
      };
      recognition.onend = function () {
        isListening = false;
        micBtn.style.background = '';
        micBtn.style.color = '';
        try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'idle' } })); } catch (e) {}
      };
      recognition.onresult = function (event) {
        var spoken = event.results[0][0].transcript;
        if (typeof window.showHondaSimChat === 'function') {
          window.showHondaSimChat('suara', spoken);
        }
        processCommand(spoken);
      };
      recognition.onerror = function (event) {
        isListening = false;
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
