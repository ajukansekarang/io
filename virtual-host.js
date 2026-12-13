/* =========================================================
   virtual-host.js — Asisten Sales Sunda, Pitching & Kesal (1/2)
   ========================================================= */
(function () {
  'use strict';

  var SALES_IMG_URL = 'https://ai.studio/assets/watermarked_img_8090547668369801510.png';

  var IDLE_SCRIPTS = [
    { mood: 'pitch', text: 'BeAT CBS mah aman, enteng & gampil! Mau cek DP berapa?' },
    { mood: 'sunda', text: 'Mangga di-cek heula kang/teh, gampil pisan prosessna di Bandung!' },
    { mood: 'pitch', text: 'Inget ya, Stylo mah sok inden rada lami. Nu ready ge aya!' },
    { mood: 'sunda', text: 'Ulah isin naroskeun cicilan, sok ketik motor & DP di komen!' },
    { mood: 'groove', text: 'Area Bandung Raya proses dibantu sampai beres, santuy!' },
    { mood: 'sunda', text: 'Hayu digeser DP atawa tenorna, milari nu pas sareng dompet!' }
  ];

  var MAD_LINES = [
    'Ehh kumaha sih?! DP sakitu mah hese asup atuh mang 😅',
    'Aduh ampun, ulah ngaco kitu atuh! Cek DP realistis heula yeuh!',
    'Cik atuh kang/teh, mun kieu carana mah salesna ge mumet 😤',
    'Waduh... ulah menta aneh-aneh, nu pasti-pasti wae di Bandung!'
  ];

  var MAD_KEYWORDS = [
    'dp 0', 'dp0', 'nol rupiah', 'gratis', 'murah pisan', 'bohong', 'tipu',
    'php', 'ngaco', 'canda', 'mahal pisan', 'gak masuk', 'ga masuk', '100rb', '200rb'
  ];

  var idleIndex = 0;
  var madIndex = 0;
  var idleTimer = null;
  var reactTimer = null;
  var trickTimer = null;
  var lastSimSnapshot = '';
  var isBooted = false;

  function injectHostStyle() {
    if (document.getElementById('honda-virtual-host-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-virtual-host-style';
    style.textContent = [
      '.live-result-badges, .live-badge { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
      '@keyframes vhGroove {',
      '  0%, 100% { transform: translateY(0px) rotate(-2deg) scale(1); }',
      '  25% { transform: translateY(-6px) rotate(3deg) scale(1.03); }',
      '  50% { transform: translateY(-1px) rotate(-2deg) scale(0.99); }',
      '  75% { transform: translateY(-7px) rotate(3.5deg) scale(1.04); }',
      '}',
      '@keyframes vhPitchTalk {',
      '  0%, 100% { transform: translateY(0px) rotate(0deg) scale(1); }',
      '  20% { transform: translateY(-5px) rotate(-4deg) scale(1.03); }',
      '  40% { transform: translateY(0px) rotate(3deg) scale(0.99); }',
      '  60% { transform: translateY(-6px) rotate(-3deg) scale(1.04); }',
      '  80% { transform: translateY(-1px) rotate(2deg) scale(1); }',
      '}',
      '@keyframes vhSundaSwing {',
      '  0%, 100% { transform: translateX(0px) rotate(0deg); }',
      '  25% { transform: translateX(-5px) rotate(-6deg) scale(1.03); }',
      '  75% { transform: translateX(5px) rotate(6deg) scale(1.03); }',
      '}',
      '@keyframes vhMadShake {',
      '  0%, 100% { transform: translateX(0px) rotate(0deg) scale(1.04); }',
      '  15% { transform: translateX(-6px) rotate(-7deg) scale(1.06); }',
      '  30% { transform: translateX(6px) rotate(7deg) scale(1.06); }',
      '  45% { transform: translateX(-5px) rotate(-5deg) scale(1.05); }',
      '  60% { transform: translateX(5px) rotate(5deg) scale(1.05); }',
      '  75% { transform: translateX(-3px) rotate(-3deg) scale(1.03); }',
      '}',
      '@keyframes vhCheerJump {',
      '  0% { transform: translateY(0) scale(1) rotate(0deg); }',
      '  20% { transform: translateY(-15px) scale(1.1, 0.94) rotate(-5deg); }',
      '  45% { transform: translateY(-3px) scale(0.96, 1.06) rotate(5deg); }',
      '  70% { transform: translateY(-11px) scale(1.06) rotate(-3deg); }',
      '  100% { transform: translateY(0) scale(1) rotate(0deg); }',
      '}',
      '@keyframes vhSparkleFloat {',
      '  0% { transform: translateY(4px) scale(0.5) rotate(0deg); opacity: 0; }',
      '  35% { opacity: 1; }',
      '  100% { transform: translateY(-20px) scale(1.2) rotate(55deg); opacity: 0; }',
      '}',
      '@keyframes vhAuraPulse {',
      '  0%, 100% { transform: scale(0.94); opacity: 0.45; }',
      '  50% { transform: scale(1.1); opacity: 0.88; }',
      '}',
      '@keyframes vhBubblePop {',
      '  0% { opacity: 0; transform: translateX(10px) scale(0.9); }',
      '  100% { opacity: 1; transform: translateX(0) scale(1); }',
      '}',
      '#honda-virtual-host {',
      '  position: fixed;',
      '  top: 10px;',
      '  right: 28px;',
      '  z-index: 9995;',
      '  display: flex;',
      '  flex-direction: row-reverse;',
      '  align-items: center;',
      '  gap: 8px;',
      '  pointer-events: none;',
      '  user-select: none;',
      '}',
      '#honda-virtual-host .vh-stage {',
      '  position: relative;',
      '  width: 90px;',
      '  height: 90px;',
      '  flex-shrink: 0;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '}',
      '#honda-virtual-host .vh-aura {',
      '  position: absolute;',
      '  inset: 5px;',
      '  border-radius: 28px;',
      '  background: radial-gradient(circle, rgba(255,255,255,0.38) 0%, rgba(255,60,80,0.1) 70%, transparent 100%);',
      '  animation: vhAuraPulse 2.3s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-aura {',
      '  background: radial-gradient(circle, rgba(124,242,176,0.55) 0%, rgba(255,215,64,0.18) 65%, transparent 100%);',
      '}',
      '#honda-virtual-host.is-mad .vh-aura {',
      '  background: radial-gradient(circle, rgba(255,42,59,0.65) 0%, rgba(255,120,0,0.22) 65%, transparent 100%);',
      '}',
      '#honda-virtual-host .vh-card-frame {',
      '  position: relative;',
      '  width: 80px;',
      '  height: 80px;',
      '  border-radius: 22px;',
      '  padding: 3px;',
      '  background: linear-gradient(145deg, rgba(255,255,255,0.92), rgba(255,220,224,0.58));',
      '  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.36), 0 0 0 1px rgba(255,255,255,0.28);',
      '  animation: vhGroove 3.1s ease-in-out infinite;',
      '  overflow: visible;',
      '}',
      '#honda-virtual-host.mood-pitch .vh-card-frame {',
      '  animation: vhPitchTalk 2.2s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.mood-sunda .vh-card-frame {',
      '  animation: vhSundaSwing 2.4s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-card-frame {',
      '  animation: vhCheerJump 0.85s cubic-bezier(0.22, 1, 0.36, 1) infinite;',
      '  background: linear-gradient(145deg, #7CF2B0, #FFFFFF 55%, #FFE066);',
      '}',
      '#honda-virtual-host.is-mad .vh-card-frame {',
      '  animation: vhMadShake 0.48s ease-in-out infinite !important;',
      '  background: linear-gradient(145deg, #FF1F32, #FF9E00 60%, #FF1F32);',
      '  box-shadow: 0 10px 26px rgba(255, 25, 45, 0.52);',
      '}',
      '#honda-virtual-host .vh-img {',
      '  width: 100%;',
      '  height: 100%;',
      '  object-fit: cover;',
      '  object-position: top center;',
      '  border-radius: 19px;',
      '  display: block;',
      '  background: #FFFFFF;',
      '}',
      '#honda-virtual-host.is-mad .vh-img {',
      '  filter: saturate(1.25) contrast(1.08);',
      '}',
      '#honda-virtual-host .vh-spark {',
      '  position: absolute;',
      '  font-size: 12px;',
      '  line-height: 1;',
      '  opacity: 0;',
      '}',
      '#honda-virtual-host .vh-spark.s1 { top: -4px; left: 2px; }',
      '#honda-virtual-host .vh-spark.s2 { top: 8px; right: -4px; }',
      '#honda-virtual-host .vh-spark.s3 { bottom: 2px; left: -4px; }',
      '#honda-virtual-host.is-reacting .vh-spark,',
      '#honda-virtual-host.is-mad .vh-spark {',
      '  animation: vhSparkleFloat 0.95s ease-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-spark.s2,',
      '#honda-virtual-host.is-mad .vh-spark.s2 { animation-delay: 0.22s; }',
      '#honda-virtual-host.is-reacting .vh-spark.s3,',
      '#honda-virtual-host.is-mad .vh-spark.s3 { animation-delay: 0.45s; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(225px, 36vw);',
      '  padding: 8px 12px;',
      '  border-radius: 14px;',
      '  border-top-right-radius: 4px;',
      '  background: rgba(18, 18, 22, 0.92);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.24);',
      '  border-right: 3.5px solid #FF2A3B;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32);',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  line-height: 1.34;',
      '  animation: vhBubblePop 0.25s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble {',
      '  background: rgba(125, 8, 18, 0.95);',
      '  border-right-color: #7CF2B0;',
      '}',
      '#honda-virtual-host.is-mad .vh-bubble {',
      '  background: rgba(70, 6, 12, 0.96);',
      '  border-color: rgba(255, 130, 80, 0.55);',
      '  border-right-color: #FFAE00;',
      '  color: #FFE7D6;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { top: 10px; right: 34px; gap: 7px; }',
      '  #honda-virtual-host .vh-stage { width: 78px; height: 78px; }',
      '  #honda-virtual-host .vh-card-frame { width: 70px; height: 70px; border-radius: 19px; }',
      '  #honda-virtual-host .vh-img { border-radius: 16px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 198px; padding: 6px 10px; font-size: 10.5px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function ensureHostEl() {
    injectHostStyle();
    var host = document.getElementById('honda-virtual-host');
    if (host) return host;

    host = document.createElement('div');
    host.id = 'honda-virtual-host';
    host.className = 'mood-' + IDLE_SCRIPTS[0].mood;
    host.innerHTML =
      '<div class="vh-stage">' +
        '<div class="vh-aura"></div>' +
        '<div class="vh-card-frame">' +
          '<img class="vh-img" src="' + SALES_IMG_URL + '" alt="Asisten Sales Honda">' +
        '</div>' +
        '<span class="vh-spark s1" id="vhSpark1">✨</span>' +
        '<span class="vh-spark s2" id="vhSpark2">🔥</span>' +
        '<span class="vh-spark s3" id="vhSpark3">💬</span>' +
      '</div>' +
      '<div class="vh-bubble" id="vhBubbleText">' + IDLE_SCRIPTS[0].text + '</div>';

    document.body.appendChild(host);
    return host;
  }

  function setSparkIcons(isMad) {
    var s1 = document.getElementById('vhSpark1');
    var s2 = document.getElementById('vhSpark2');
    var s3 = document.getElementById('vhSpark3');
    if (!s1 || !s2 || !s3) return;
    if (isMad) {
      s1.textContent = '💢';
      s2.textContent = '😤';
      s3.textContent = '⚡';
    } else {
      s1.textContent = '✨';
      s2.textContent = '🔥';
      s3.textContent = '💬';
    }
  }

  function applyMoodClass(mood) {
    var host = ensureHostEl();
    host.classList.remove('mood-groove', 'mood-pitch', 'mood-sunda');
    if (mood) {
      host.classList.add('mood-' + mood);
    }
  }

  function setBubbleText(text) {
    var host = ensureHostEl();
    var bubble = document.getElementById('vhBubbleText');
    if (!bubble || !text) return;
    bubble.style.animation = 'none';
    void bubble.offsetWidth;
    bubble.textContent = text;
    bubble.style.animation = 'vhBubblePop 0.25s ease-out';
    host.style.display = 'flex';
  }

  function triggerMadReaction(customText) {
    var host = ensureHostEl();
    var line = customText || MAD_LINES[madIndex % MAD_LINES.length];
    madIndex += 1;

    setSparkIcons(true);
    setBubbleText(line);
    host.classList.remove('is-reacting');
    host.classList.remove('is-mad');
    void host.offsetWidth;
    host.classList.add('is-mad');

    clearTimeout(reactTimer);
    reactTimer = setTimeout(function () {
      host.classList.remove('is-mad');
      setSparkIcons(false);
      startIdleCycle();
    }, 4200);
  }

  function reactVirtualHost(message, moodHint) {
    var host = ensureHostEl();
    setSparkIcons(false);
    if (moodHint) applyMoodClass(moodHint);
    if (message) setBubbleText(message);

    host.classList.remove('is-mad');
    host.classList.remove('is-reacting');
    void host.offsetWidth;
    host.classList.add('is-reacting');

    clearTimeout(reactTimer);
    reactTimer = setTimeout(function () {
      host.classList.remove('is-reacting');
      startIdleCycle();
    }, 3600);
  }

  function detectMadText(rawText) {
    var low = String(rawText || '').toLowerCase();
    for (var i = 0; i < MAD_KEYWORDS.length; i++) {
      if (low.indexOf(MAD_KEYWORDS[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  function craftSmartSimMessage(motor, val, dp) {
    var mLow = String(motor || '').toLowerCase();
    var dpNum = parseInt(String(dp || '').replace(/[^0-9]/g, ''), 10);

    if (dpNum && dpNum < 700000) {
      return { mad: true, text: 'Aduh ' + dp + ' mah sakedik teuing mang! Sok naikkeun deui 😅' };
    }
    if (mLow.indexOf('stylo') !== -1) {
      return { mad: false, text: 'Stylo mah sok inden rada lami, ' + val + '! Minat nu mana?' };
    }
    if (mLow.indexOf('beat') !== -1) {
      return { mad: false, text: 'BeAT mah gampil pisan! ' + val + ' · Proses Bandung aman!' };
    }
    return { mad: false, text: 'Sip! ' + (motor ? motor + ' · ' : '') + val };
  }

  function startIdleCycle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (host && (host.classList.contains('is-reacting') || host.classList.contains('is-mad'))) return;
      idleIndex = (idleIndex + 1) % IDLE_SCRIPTS.length;
      var item = IDLE_SCRIPTS[idleIndex];
      applyMoodClass(item.mood);
      setBubbleText(item.text);
    }, 5200);
  }

  function startExtraTricks() {
    clearInterval(trickTimer);
    trickTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (!host || host.classList.contains('is-reacting') || host.classList.contains('is-mad')) return;
      var frame = host.querySelector('.vh-card-frame');
      if (!frame) return;
      frame.style.transform = 'translateY(-7px) rotate(-4deg) scale(1.04)';
      setTimeout(function () {
        if (frame) frame.style.transform = '';
      }, 420);
    }, 3000);
  }

  function readSimSnapshot() {
    var motor = (document.getElementById('motorName') && document.getElementById('motorName').textContent) || '';
    var val = (document.getElementById('resultValue') && document.getElementById('resultValue').textContent) || '';
    var dp = (document.getElementById('resultDp') && document.getElementById('resultDp').textContent) || '';
    var tenor = (document.getElementById('resultTenor') && document.getElementById('resultTenor').textContent) || '';
    return {
      key: [motor.trim(), val.trim(), dp.trim(), tenor.trim()].join('|'),
      motor: motor.trim(),
      val: val.trim(),
      dp: dp.trim()
    };
  }

  function watchSimulationChanges() {
    var snap = readSimSnapshot();
    if (snap.key && snap.key !== '|||') {
      lastSimSnapshot = snap.key;
    }

    setInterval(function () {
      var next = readSimSnapshot();
      if (!next.key || next.key === '|||') return;
      if (lastSimSnapshot && next.key !== lastSimSnapshot) {
        lastSimSnapshot = next.key;
        var smart = craftSmartSimMessage(next.motor, next.val, next.dp);
        if (smart.mad) {
          triggerMadReaction(smart.text);
        } else {
          reactVirtualHost(smart.text, 'pitch');
        }
      } else if (!lastSimSnapshot) {
        lastSimSnapshot = next.key;
      }
    }, 350);
  }

  function hookExternalSignals() {
    window.addEventListener('honda:host-mad', function (e) {
      var msg = e && e.detail && e.detail.text;
      triggerMadReaction(msg);
    });

    window.addEventListener('honda:live-chat', function (e) {
      var d = e && e.detail;
      if (!d || !d.comment) return;
      var c = String(d.comment).trim();
      if (detectMadText(c)) {
        triggerMadReaction('Ehh "' + c.slice(0, 26) + '" mah ulah ngaco atuh kang 😤');
      } else if (c.toLowerCase().indexOf('stylo') !== -1) {
        reactVirtualHost('Stylo sok inden rada lami, cek heula: "' + c.slice(0, 24) + '"', 'pitch');
      } else {
        reactVirtualHost('Mangga, cek simulasi: "' + c.slice(0, 28) + '"', 'sunda');
      }
    });

    window.addEventListener('message', function (e) {
      var data = e && e.data;
      if (!data) return;
      if (data.type === 'chat' && data.comment) {
        var c = String(data.comment).trim();
        if (detectMadText(c)) {
          triggerMadReaction('Aduh "' + c.slice(0, 26) + '" mah hese mang 😤');
        } else {
          reactVirtualHost('Siap! "' + c.slice(0, 30) + '"', 'pitch');
        }
      } else if (data.type === 'live_event' && data.label) {
        reactVirtualHost('Hatur nuhun! ' + String(data.label).slice(0, 34), 'sunda');
      }
    });
  }

  function bootVirtualHost() {
    if (isBooted) return;
    isBooted = true;
    ensureHostEl();
    startIdleCycle();
    startExtraTricks();
    watchSimulationChanges();
    hookExternalSignals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootVirtualHost);
  } else {
    bootVirtualHost();
  }
})();
