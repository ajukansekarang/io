/* =========================================================
   virtual-host.js — Asisten Sales Banyak Tingkah (1/2)
   ========================================================= */
(function () {
  'use strict';

  var SALES_IMG_URL = 'https://ai.studio/assets/watermarked_img_8090547668369801510.png';

  var IDLE_MOODS = [
    { mood: 'groove', text: 'Ketik tipe motor & DP di komentar ya!' },
    { mood: 'peek', text: 'Lagi nunggu nih... mau cek BeAT, Scoopy, atau PCX?' },
    { mood: 'cheer', text: 'Area Bandung Raya siap bantu simulasi cepat!' },
    { mood: 'think', text: 'Coba geser DP atau tenor, liat bedanya!' }
  ];

  var idleIndex = 0;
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
      '  25% { transform: translateY(-5px) rotate(2.5deg) scale(1.02); }',
      '  50% { transform: translateY(-1px) rotate(-1.5deg) scale(0.99); }',
      '  75% { transform: translateY(-6px) rotate(3deg) scale(1.03); }',
      '}',
      '@keyframes vhPeek {',
      '  0%, 100% { transform: translateX(0px) rotate(0deg); }',
      '  35% { transform: translateX(-4px) rotate(-5deg); }',
      '  70% { transform: translateX(3px) rotate(4deg); }',
      '}',
      '@keyframes vhCheer {',
      '  0% { transform: translateY(0) scale(1) rotate(0deg); }',
      '  20% { transform: translateY(-14px) scale(1.08) rotate(-5deg); }',
      '  45% { transform: translateY(-3px) scale(0.96) rotate(5deg); }',
      '  70% { transform: translateY(-10px) scale(1.05) rotate(-3deg); }',
      '  100% { transform: translateY(0) scale(1) rotate(0deg); }',
      '}',
      '@keyframes vhSparkleFloat {',
      '  0% { transform: translateY(4px) scale(0.5) rotate(0deg); opacity: 0; }',
      '  40% { opacity: 1; }',
      '  100% { transform: translateY(-18px) scale(1.15) rotate(45deg); opacity: 0; }',
      '}',
      '@keyframes vhAuraPulse {',
      '  0%, 100% { transform: scale(0.94); opacity: 0.45; }',
      '  50% { transform: scale(1.08); opacity: 0.85; }',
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
      '  width: 88px;',
      '  height: 88px;',
      '  flex-shrink: 0;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '}',
      '#honda-virtual-host .vh-aura {',
      '  position: absolute;',
      '  inset: 6px;',
      '  border-radius: 26px;',
      '  background: radial-gradient(circle, rgba(255,255,255,0.35) 0%, rgba(255,60,80,0.08) 70%, transparent 100%);',
      '  animation: vhAuraPulse 2.4s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-aura {',
      '  background: radial-gradient(circle, rgba(124,242,176,0.5) 0%, rgba(255,215,64,0.16) 65%, transparent 100%);',
      '}',
      '#honda-virtual-host .vh-card-frame {',
      '  position: relative;',
      '  width: 78px;',
      '  height: 78px;',
      '  border-radius: 22px;',
      '  padding: 3px;',
      '  background: linear-gradient(145deg, rgba(255,255,255,0.88), rgba(255,220,224,0.55));',
      '  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.34), 0 0 0 1px rgba(255,255,255,0.25);',
      '  animation: vhGroove 3.2s ease-in-out infinite;',
      '  overflow: visible;',
      '}',
      '#honda-virtual-host.mood-peek .vh-card-frame {',
      '  animation: vhPeek 2.4s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-card-frame {',
      '  animation: vhCheer 0.85s cubic-bezier(0.22, 1, 0.36, 1) infinite;',
      '  background: linear-gradient(145deg, #7CF2B0, #FFFFFF 55%, #FFE066);',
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
      '#honda-virtual-host .vh-spark {',
      '  position: absolute;',
      '  font-size: 12px;',
      '  line-height: 1;',
      '  opacity: 0;',
      '}',
      '#honda-virtual-host .vh-spark.s1 { top: -4px; left: 2px; }',
      '#honda-virtual-host .vh-spark.s2 { top: 8px; right: -4px; }',
      '#honda-virtual-host .vh-spark.s3 { bottom: 2px; left: -4px; }',
      '#honda-virtual-host.is-reacting .vh-spark {',
      '  animation: vhSparkleFloat 1s ease-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-spark.s2 { animation-delay: 0.25s; }',
      '#honda-virtual-host.is-reacting .vh-spark.s3 { animation-delay: 0.5s; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(215px, 34vw);',
      '  padding: 8px 12px;',
      '  border-radius: 14px;',
      '  border-top-right-radius: 4px;',
      '  background: rgba(18, 18, 22, 0.9);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.24);',
      '  border-right: 3.5px solid #FF2A3B;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  line-height: 1.32;',
      '  animation: vhBubblePop 0.25s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble {',
      '  background: rgba(125, 8, 18, 0.94);',
      '  border-right-color: #7CF2B0;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { top: 10px; right: 34px; gap: 7px; }',
      '  #honda-virtual-host .vh-stage { width: 76px; height: 76px; }',
      '  #honda-virtual-host .vh-card-frame { width: 68px; height: 68px; border-radius: 19px; }',
      '  #honda-virtual-host .vh-img { border-radius: 16px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 190px; padding: 6px 10px; font-size: 10.5px; }',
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
    host.className = 'mood-' + IDLE_MOODS[0].mood;
    host.innerHTML =
      '<div class="vh-stage">' +
        '<div class="vh-aura"></div>' +
        '<div class="vh-card-frame">' +
          '<img class="vh-img" src="' + SALES_IMG_URL + '" alt="Asisten Sales Honda">' +
        '</div>' +
        '<span class="vh-spark s1">✨</span>' +
        '<span class="vh-spark s2">🔥</span>' +
        '<span class="vh-spark s3">💬</span>' +
      '</div>' +
      '<div class="vh-bubble" id="vhBubbleText">' + IDLE_MOODS[0].text + '</div>';

    document.body.appendChild(host);
    return host;
  }

  function applyMoodClass(mood) {
    var host = ensureHostEl();
    host.classList.remove('mood-groove', 'mood-peek', 'mood-cheer', 'mood-think');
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

  function reactVirtualHost(message) {
    var host = ensureHostEl();
    if (message) {
      setBubbleText(message);
    }
    host.classList.remove('is-reacting');
    void host.offsetWidth;
    host.classList.add('is-reacting');

    clearTimeout(reactTimer);
    reactTimer = setTimeout(function () {
      host.classList.remove('is-reacting');
      startIdleCycle();
    }, 3600);
  }

  function startIdleCycle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (host && host.classList.contains('is-reacting')) return;
      idleIndex = (idleIndex + 1) % IDLE_MOODS.length;
      var item = IDLE_MOODS[idleIndex];
      applyMoodClass(item.mood);
      setBubbleText(item.text);
    }, 5500);
  }

  function startExtraTricks() {
    clearInterval(trickTimer);
    trickTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (!host || host.classList.contains('is-reacting')) return;
      var frame = host.querySelector('.vh-card-frame');
      if (!frame) return;
      frame.style.transform = 'translateY(-7px) rotate(-4deg) scale(1.04)';
      setTimeout(function () {
        if (frame) frame.style.transform = '';
      }, 420);
    }, 3200);
  }

  function readSimSnapshot() {
    var motor = (document.getElementById('motorName') && document.getElementById('motorName').textContent) || '';
    var val = (document.getElementById('resultValue') && document.getElementById('resultValue').textContent) || '';
    var dp = (document.getElementById('resultDp') && document.getElementById('resultDp').textContent) || '';
    var tenor = (document.getElementById('resultTenor') && document.getElementById('resultTenor').textContent) || '';
    return {
      key: [motor.trim(), val.trim(), dp.trim(), tenor.trim()].join('|'),
      motor: motor.trim(),
      val: val.trim()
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
        var label = next.motor ? (next.motor + ' · ' + next.val) : ('Update: ' + next.val);
        reactVirtualHost('Mantap! Hitungan baru: ' + label);
      } else if (!lastSimSnapshot) {
        lastSimSnapshot = next.key;
      }
    }, 350);
  }

  function hookExternalSignals() {
    window.addEventListener('honda:live-chat', function (e) {
      var d = e && e.detail;
      if (d && d.comment) {
        reactVirtualHost('Ada yg nanya: "' + String(d.comment).slice(0, 34) + '"');
      }
    });

    window.addEventListener('message', function (e) {
      var data = e && e.data;
      if (!data) return;
      if (data.type === 'chat' && data.comment) {
        reactVirtualHost('Ada yg nanya: "' + String(data.comment).slice(0, 34) + '"');
      } else if (data.type === 'live_event' && data.label) {
        reactVirtualHost('🔥 ' + String(data.label).slice(0, 38));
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
