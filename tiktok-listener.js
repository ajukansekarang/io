(function () {
  "use strict";

  var queue = [];
  var isBusy = false;
  var manualHold = false;

  function parseComment(commentText) {
    var rules = window.VOICE_RULES;
    if (!rules || typeof rules.parseInquiry !== "function") return null;
    var res = rules.parseInquiry(commentText);
    if (res.motor || res.dp || res.tenor) return res;
    return null;
  }

  function processNext() {
    if (isBusy || manualHold || !queue.length) return;
    var item = queue.shift();
    isBusy = true;

    if (typeof window.setLiveSimulation === "function") {
      window.setLiveSimulation(item.parsed);
    }

    window.dispatchEvent(new CustomEvent("honda:tiktok-sim-applied", {
      detail: item
    }));

    setTimeout(function () {
      isBusy = false;
      processNext();
    }, 1800);
  }

  function enqueueComment(user, text) {
    var parsed = parseComment(text);
    if (!parsed) return;
    queue.push({
      user: user || "Penonton",
      text: text,
      parsed: parsed
    });
    processNext();
  }

  window.pushTikTokChat = enqueueComment;
  window.setTikTokQueueHold = function (hold) {
    manualHold = Boolean(hold);
    if (!manualHold) processNext();
  };

  // Sinkronisasi event dari server/bridge TikTok Live jika tersedia
  window.addEventListener("tiktok:chat", function (e) {
    var d = e.detail || {};
    enqueueComment(d.user || d.nickname, d.comment || d.message || "");
  });
})();
