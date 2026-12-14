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

  function updateVoiceButtonState(active) {
    if (!voiceBtn) return;
    voiceBtn.style.background = active ? "rgba(228, 5, 33, 0.55)" : "rgba(255, 255, 255, 0.09)";
    voiceBtn.style.borderColor = active ? "#ff5c72" : "rgba(255, 255, 255, 0.18)";
    voiceBtn.textContent = active ? "🛑 Mendengar..." : "🎤 Suara";
  }

  function handleTranscript(transcript) {
    if (!transcript) return;
    var rules = window.VOICE_RULES;
    if (!rules || typeof rules.parseInquiry !== "function") return;

    var parsed = rules.parseInquiry(transcript);
    if (parsed.motor || parsed.dp || parsed.tenor) {
      if (typeof window.setLiveSimulation === "function") {
        window.setLiveSimulation(parsed);
      }
      window.dispatchEvent(new CustomEvent("honda:voice-command", {
        detail: { transcript: transcript, parsed: parsed }
      }));
    }
  }

  function toggleVoice() {
    if (!SpeechRecognition) {
      alert("Browser/WebView ini belum mendukung SpeechRecognition.");
      return;
    }

    if (!recognition) {
      recognition = new SpeechRecognition();
      recognition.lang = "id-ID";
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onstart = function () {
        isListening = true;
        updateVoiceButtonState(true);
      };

      recognition.onend = function () {
        isListening = false;
        updateVoiceButtonState(false);
      };

      recognition.onerror = function () {
        isListening = false;
        updateVoiceButtonState(false);
      };

      recognition.onresult = function (event) {
        var idx = event.resultIndex;
        if (event.results && event.results[idx] && event.results[idx][0]) {
          handleTranscript(event.results[idx][0].transcript);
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
