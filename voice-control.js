/* =========================================================
   voice-control.js — Perintah Suara Terhubung ke live-bottom-actions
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
  var AVAILABLE_TENORS = [11, 17, 23, 27, 29, 33, 35];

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
      return;
    }
    var tenor = (window.VOICE_RULES && window.VOICE_RULES.parseTenor) ? window.VOICE_RULES.parseTenor(norm) : 35;
    var dp = (window.VOICE_RULES && window.VOICE_RULES.parseNominal) ? window.VOICE_RULES.parseNominal(norm, 'dp') : null;
    var cicilan = (window.VOICE_RULES && window.VOICE_RULES.parseNominal) ? window.VOICE_RULES.parseNominal(norm, 'cicilan') : null;
    var isCash = /\b(cash|tunai|kontan|otr)\b/i.test(norm);

    if (typeof window.setLiveSimulation === 'function') {
      window.setLiveSimulation(motorName, tenor || 35, dp, cicilan, isCash);
      notify('Suara → ' + motorName);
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
    micBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg><span>Suara</span>';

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
      };
      recognition.onend = function () {
        isListening = false;
        micBtn.style.background = '';
        micBtn.style.color = '';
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
        notify('Suara: ' + event.error);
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
