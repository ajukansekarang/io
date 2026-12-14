/* =========================================================
   voice-control.js — Kontrol Suara (Memakai VOICE_RULES)
   ========================================================= */
(function () {
  "use strict";

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  var isListening = false;
  var voiceBtn = null;

  function ensureVoiceButton() {
    var dock = document.getElementById("liveBottomActions");
    if (!dock || document.getElementById("voice-control-btn")) return;

    voiceBtn = document.createElement("button");
    voiceBtn.type = "button";
    voiceBtn.id = "voice-control-btn";
    voiceBtn.className = "pill-btn";
    voiceBtn.textContent = SpeechRecognition ? "🎤 Suara" : "🎤 Suara (N/A)";
    voiceBtn.addEventListener("click", toggleVoice);
    dock.insertBefore(voiceBtn, dock.firstChild);
  }

  function setButtonActive(active) {
    if (!voiceBtn) return;
    voiceBtn.style.background = active ? "rgba(230, 0, 18, 0.55)" : "rgba(255, 255, 255, 0.09)";
    voiceBtn.style.borderColor = active ? "#ff5c72" : "rgba(255, 255, 255, 0.18)";
    voiceBtn.textContent = active ? "🛑 Mendengar..." : "🎤 Suara";
  }

  function processTranscript(transcript) {
    if (!transcript || !window.VOICE_RULES) return;
    var parsed = window.VOICE_RULES.parseInquiry(transcript);
    if (parsed.motor || parsed.dp || parsed.tenor) {
      if (typeof window.holdTikTokListener === "function") {
        window.holdTikTokListener(3500);
      }
      if (typeof window.setLiveSimulation === "function") {
        window.setLiveSimulation(parsed);
      }
      window.dispatchEvent(new CustomEvent("honda:voice-command", {
        detail: { transcript: transcript, parsed: parsed }
      }));
    }
  }

  function toggleVoice() {
    if (!SpeechRecognition) return;
    if (!recognition) {
      recognition = new SpeechRecognition();
      recognition.lang = "id-ID";
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onstart = function () {
        isListening = true;
        setButtonActive(true);
      };
      recognition.onend = function () {
        isListening = false;
        setButtonActive(false);
      };
      recognition.onerror = function () {
        isListening = false;
        setButtonActive(false);
      };
      recognition.onresult = function (event) {
        var idx = event.resultIndex;
        if (event.results && event.results[idx] && event.results[idx][0]) {
          processTranscript(event.results[idx][0].transcript);
        }
      };
    }

    if (isListening) {
      try { recognition.stop(); } catch (e) {}
    } else {
      try { recognition.start(); } catch (e) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureVoiceButton);
  } else {
    ensureVoiceButton();
  }
})();
