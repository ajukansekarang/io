/* =========================================================
   tiktok-listener.js — Antrean Chat & Event TikTok Live
   ========================================================= */
(function () {
  "use strict";

  var chatQueue = [];
  var isProcessing = false;
  var holdUntil = 0;
  var manualHold = false;

  function isHoldActive() {
    return manualHold || Date.now() < holdUntil;
  }

  function parseChat(text) {
    if (!window.VOICE_RULES || typeof window.VOICE_RULES.parseInquiry !== "function") return null;
    var intent = window.VOICE_RULES.parseInquiry(text);
    if (intent.motor || intent.dp || intent.tenor) return intent;
    return null;
  }

  function drainQueue() {
    if (isProcessing || !chatQueue.length) return;
    if (isHoldActive()) {
      setTimeout(drainQueue, 500);
      return;
    }

    var item = chatQueue.shift();
    isProcessing = true;

    if (typeof window.setLiveSimulation === "function") {
      window.setLiveSimulation(item.intent);
    }

    if (typeof window.showHondaSimChat === "function") {
      window.showHondaSimChat(item.user, item.comment);
    }

    window.dispatchEvent(new CustomEvent("honda:live-chat", {
      detail: {
        user: item.user,
        comment: item.comment,
        motorName: item.intent.motor,
        intent: item.intent
      }
    }));

    setTimeout(function () {
      isProcessing = false;
      drainQueue();
    }, 2200);
  }

  function handleIncomingChat(user, comment) {
    var intent = parseChat(comment);
    if (!intent) return;
    chatQueue.push({
      user: user || "penonton",
      comment: String(comment || "").trim(),
      intent: intent
    });
    drainQueue();
  }

  function handleIncomingEvent(msg) {
    if (!msg || typeof msg !== "object") return;
    if (typeof window.showHondaLiveEvent === "function") {
      window.showHondaLiveEvent(msg);
    }
  }

  // Dipanggil oleh voice-control.js saat host sedang berbicara agar tidak bertabrakan
  window.holdTikTokListener = function (ms) {
    if (typeof ms === "boolean") {
      manualHold = ms;
      if (!manualHold) drainQueue();
      return;
    }
    var dur = Number(ms) || 3000;
    holdUntil = Math.max(holdUntil, Date.now() + dur);
  };

  window.pushTikTokChat = handleIncomingChat;
  window.pushTikTokEvent = handleIncomingEvent;

  window.addEventListener("tiktok:chat", function (e) {
    var d = e.detail || {};
    handleIncomingChat(d.user || d.nickname || d.uniqueId, d.comment || d.message || "");
  });

  window.addEventListener("tiktok:event", function (e) {
    handleIncomingEvent(e.detail || {});
  });
})();
