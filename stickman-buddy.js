/* =========================================================
   stickman-buddy.js v4 — Pendamping Virtual Host (Terbang, Sembunyi & Banyak Aksi)
   Aksi: terbang jetpack/balon, sembunyi & cilukba, payung melayang,
   kungfu, main gitar, jumping-jack, hormat, tepuk tangan, patroli, ngepel,
   juggling, angkat barbel, push-up, handstand, megafon, kamera, mancing,
   moonwalk, joget, manjat, dorong slider, tidur & sinkron Virtual Host!
   ========================================================= */
(function () {
  'use strict';

  var enabled = false;
  var actorEl = null;
  var svgEl = null;
  var bubbleEl = null;
  var confettiWrapEl = null;
  var bubbleTimer = null;

  var pos = { x: 120, y: 120 };
  var target = { x: 120, y: 120 };
  var jumpArc = { active: false, startX: 0, startY: 0, endX: 0, endY: 0, startTime: 0, duration: 480, afterPose: 'idle', isFly: false, flyStyle: 'fly-jet' };

  var currentAnchorKey = 'result';
  var currentAnchorSide = 'top';
  var currentPose = 'idle';
  var facing = 1;
  var poseUntil = 0;
  var nextAutoActionAt = 0;
  var lastInteractionAt = 0;
  var walkPhase = 0;
  var lastFrameTime = 0;
  var isBlinking = false;
  var nextBlinkAt = 0;
  var patrolQueue = [];
  var recentActions = [];

  var isDragging = false;
  var dragOffset = { x: 0, y: 0 };
  var dragMoved = false;
  var dragStartPos = { x: 0, y: 0 };
  var lastTapAt = 0;

  var ACTOR_W = 24;
  var ACTOR_H = 30;
  var isBehindLayout = false;
  var isPhasing = false;
  var dogEl = null;
  var dogChase = { active: false, until: 0 };

  function injectStyles() {
    if (document.getElementById('honda-stickman-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-stickman-styles';
    style.textContent = [
      ':root {',
      '  --sm-ink: #111111;',
      '  --sm-fill: #FFFFFF;',
      '  --sm-accent: #222224;',
      '  --sm-gold: #FFCC00;',
      '  --sm-green: #34C759;',
      '  --sm-blue: #4A1120;',
      '  --sm-bubble-bg: rgba(24, 24, 27, 0.92);',
      '  --sm-bubble-fg: #FFFFFF;',
      '}',
      ':root[data-theme="dark"] {',
      '  --sm-ink: #C8C8CE;',
      '  --sm-fill: #1E1E20;',
      '  --sm-accent: #3A3A3E;',
      '  --sm-gold: #FFD60A;',
      '  --sm-green: #30D158;',
      '  --sm-blue: #6E1F34;',
      '  --sm-bubble-bg: rgba(255, 255, 255, 0.94);',
      '  --sm-bubble-fg: #111113;',
      '}',
      '.header, .picker, .card, .result { position: relative; z-index: 5; }',
      '#honda-stickman-layer {',
      '  position: fixed; inset: 0; z-index: 2147483641;',
      '  pointer-events: none; overflow: hidden;',
      '  transition: z-index 0s;',
      '}',
      '#honda-stickman-layer.is-behind-layout { z-index: 2 !important; }',
      '#honda-stickman-actor {',
      '  position: fixed; left: 0; top: 0;',
      '  width: 24px; height: 30px;',
      '  pointer-events: auto; cursor: grab;',
      '  touch-action: none; user-select: none; -webkit-user-select: none;',
      '  will-change: transform, opacity;',
      '  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.18));',
      '  transition: opacity 0.26s ease, filter 0.26s ease;',
      '}',
      '#honda-stickman-actor.is-hiding { opacity: 0.38; }',
      '#honda-stickman-actor.is-phasing { opacity: 0 !important; filter: blur(3px); pointer-events: none !important; }',
      '#honda-stickman-layer.is-behind-layout #honda-stickman-actor { opacity: 0.88; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.12)); }',
      '.sm-portal-ring {',
      '  position: fixed; width: 42px; height: 42px; margin-left: -21px; margin-top: -21px;',
      '  border-radius: 50%; pointer-events: none; z-index: 2147483640;',
      '  background: radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(56,189,248,0.65) 55%, rgba(255,255,255,0) 75%);',
      '  border: 2px solid rgba(56,189,248,0.85);',
      '  box-shadow: 0 0 14px rgba(168,85,247,0.65), inset 0 0 10px rgba(255,255,255,0.7);',
      '  animation: smPortalPop 0.75s cubic-bezier(.22,1,.36,1) forwards;',
      '}',
      '@keyframes smPortalPop {',
      '  0% { opacity: 0; transform: scale(0.2) rotate(0deg); }',
      '  40% { opacity: 1; transform: scale(1.15) rotate(140deg); }',
      '  100% { opacity: 0; transform: scale(0.3) rotate(280deg); }',
      '}',
      '.sm-shot-bolt {',
      '  position: fixed; pointer-events: none; z-index: 2147483640;',
      '  font-size: 11px; line-height: 1; user-select: none;',
      '  text-shadow: 0 0 8px rgba(255,204,0,0.85);',
      '  animation: smShotFly 0.68s cubic-bezier(.16,1,.3,1) forwards;',
      '}',
      '@keyframes smShotFly {',
      '  0% { opacity: 1; transform: translate3d(0,0,0) scale(0.7) rotate(0deg); }',
      '  75% { opacity: 0.95; transform: translate3d(var(--sx), var(--sy), 0) scale(1.15) rotate(180deg); }',
      '  100% { opacity: 0; transform: translate3d(calc(var(--sx) * 1.12), calc(var(--sy) * 1.12), 0) scale(0.2) rotate(260deg); }',
      '}',
      '#honda-stickman-actor.is-dragging { cursor: grabbing; opacity: 1; filter: drop-shadow(0 9px 16px rgba(0, 0, 0, 0.3)); }',
      '#honda-stickman-svg { width: 100%; height: 100%; overflow: visible; display: block; transition: transform 0.24s cubic-bezier(.34,1.56,.64,1); }',
      '.sm-limb { stroke: var(--sm-ink); stroke-width: 5.4; stroke-linecap: round; stroke-linejoin: round; fill: none; }',
      '.sm-head { fill: var(--sm-fill); stroke: var(--sm-ink); stroke-width: 2.7; }',
      '.sm-eye { fill: var(--sm-ink); stroke: none; }',
      '.sm-eye-arc { fill: none; stroke: var(--sm-ink); stroke-width: 1.8; stroke-linecap: round; }',
      '.sm-mouth { fill: none; stroke: var(--sm-ink); stroke-width: 1.6; stroke-linecap: round; }',
      '.sm-scarf { stroke: var(--sm-accent); stroke-width: 3.5; stroke-linecap: round; fill: none; }',
      '.sm-cap { fill: var(--sm-accent); stroke: var(--sm-ink); stroke-width: 2.1; stroke-linejoin: round; }',
      '.sm-jacket { fill: var(--sm-accent); stroke: var(--sm-ink); stroke-width: 2.1; stroke-linejoin: round; }',
      '.sm-jacket-stripe { stroke: #FFFFFF; stroke-width: 2.2; stroke-linecap: round; opacity: 0.94; }',
      '.sm-shorts { fill: var(--sm-ink); stroke: var(--sm-ink); stroke-width: 1.8; stroke-linejoin: round; }',
      '#honda-stickman-dog {',
      '  position: fixed; left: 0; top: 0; width: 32px; height: 24px;',
      '  pointer-events: none; z-index: 2147483641; opacity: 0;',
      '  transition: opacity 0.18s ease; will-change: transform, opacity;',
      '}',
      '#honda-stickman-dog.is-chasing { opacity: 1; }',
      '.sm-dog-bark {',
      '  position: absolute; bottom: calc(100% + 1px); left: 50%; transform: translateX(-50%);',
      '  background: #FFCC00; color: #18181B; font-size: 8.5px; font-weight: 900;',
      '  padding: 1px 5px; border-radius: 999px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.18);',
      '}',
      '.sm-shadow { fill: rgba(0, 0, 0, 0.16); transition: opacity 0.2s ease; }',
      '#honda-stickman-bubble {',
      '  position: absolute; bottom: calc(100% + 4px); left: 50%;',
      '  transform: translateX(-50%) translateY(4px) scale(0.85);',
      '  background: var(--sm-bubble-bg); color: var(--sm-bubble-fg);',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-size: 8.5px; font-weight: 700; line-height: 1.15;',
      '  padding: 2.5px 7px; border-radius: 999px; white-space: nowrap;',
      '  box-shadow: 0 4px 12px rgba(0,0,0,0.2);',
      '  opacity: 0; pointer-events: none;',
      '  transition: opacity 0.16s ease, transform 0.22s cubic-bezier(.34,1.56,.64,1);',
      '}',
      '#honda-stickman-bubble.is-below { bottom: auto; top: calc(100% + 5px); }',
      'body.has-ps-deck #honda-stickman-bubble { bottom: auto !important; top: calc(100% + 4px) !important; }',
      '#honda-stickman-bubble.is-visible {',
      '  opacity: 1; transform: translateX(-50%) translateY(0) scale(1);',
      '}',
      '#honda-stickman-confetti { position: absolute; inset: 0; pointer-events: none; overflow: visible; }',
      '.sm-confetti-dot {',
      '  position: absolute; left: 50%; top: 38%; width: 6px; height: 6px; border-radius: 2px;',
      '  animation: smConfettiBurst 0.72s cubic-bezier(.16,1,.3,1) forwards;',
      '}',
      '@keyframes smConfettiBurst {',
      '  0% { opacity: 1; transform: translate(-50%, -50%) scale(0.4) rotate(0deg); }',
      '  100% { opacity: 0; transform: translate(calc(-50% + var(--cx)), calc(-50% + var(--cy))) scale(1.1) rotate(var(--cr)); }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createDOM() {
    if (document.getElementById('honda-stickman-layer')) return;
    var layer = document.createElement('div');
    layer.id = 'honda-stickman-layer';

    var actor = document.createElement('div');
    actor.id = 'honda-stickman-actor';
    actor.title = 'Teman Virtual Host (Ketuk, ketuk 2x untuk pesta, atau geser!)';

    var bubble = document.createElement('div');
    bubble.id = 'honda-stickman-bubble';
    actor.appendChild(bubble);

    var confettiWrap = document.createElement('div');
    confettiWrap.id = 'honda-stickman-confetti';
    actor.appendChild(confettiWrap);

    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('id', 'honda-stickman-svg');
    svg.setAttribute('viewBox', '0 0 60 76');
    svg.innerHTML = [
      '<ellipse id="smShadow" class="sm-shadow" cx="30" cy="72" rx="11" ry="3"/>',
      '<g id="smBodyGroup">',
      '  <path id="smLegL" class="sm-limb" d="M30,49 L25,60 L22,70"/>',
      '  <path id="smLegR" class="sm-limb" d="M30,49 L35,60 L38,70"/>',
      '  <path id="smTorso" class="sm-limb" d="M30,27 L30,49"/>',
      '  <g id="smOutfit">',
      '    <path class="sm-shorts" d="M22,45.5 L38,45.5 L37.2,53.5 Q30,55.2 22.8,53.5 Z"/>',
      '    <path class="sm-jacket" d="M21.2,28.5 Q30,25.5 38.8,28.5 L38,47.5 Q30,49.5 22,47.5 Z"/>',
      '    <line class="sm-jacket-stripe" x1="30" y1="29.5" x2="30" y2="46"/>',
      '  </g>',
      '  <path id="smScarf" class="sm-scarf" d="M25,29 Q30,32 35,29 M32,30 L37,37"/>',
      '  <path id="smArmL" class="sm-limb" d="M30,31 L20,39 L17,47"/>',
      '  <path id="smArmR" class="sm-limb" d="M30,31 L40,39 L43,47"/>',
      '  <g id="smPropsExtra"></g>',
      '  <g id="smHeadGroup">',
      '    <circle id="smHead" class="sm-head" cx="30" cy="17" r="11.4"/>',
      '    <circle cx="23.4" cy="20.2" r="2.1" fill="#FF8FA3" opacity="0.58"/>',
      '    <circle cx="36.6" cy="20.2" r="2.1" fill="#FF8FA3" opacity="0.58"/>',
      '    <path id="smCap" class="sm-cap" d="M19,13.5 Q30,1.5 41,13.5 L45,14.8 Q30,13 17.5,14.8 Z"/>',
      '    <g id="smFace"></g>',
      '  </g>',
      '</g>'
    ].join('');
    actor.appendChild(svg);
    layer.appendChild(actor);

    var dog = document.createElement('div');
    dog.id = 'honda-stickman-dog';
    dog.innerHTML = [
      '<span class="sm-dog-bark">Guk!</span>',
      '<svg viewBox="0 0 40 30" style="width:100%;height:100%;overflow:visible;">',
      '  <path d="M8,16 L3,11" stroke="#92400E" stroke-width="2.6" stroke-linecap="round"/>',
      '  <ellipse cx="18" cy="18" rx="9.5" ry="5.5" fill="#D97706" stroke="#18181B" stroke-width="1.6"/>',
      '  <circle cx="28" cy="12" r="5.2" fill="#D97706" stroke="#18181B" stroke-width="1.6"/>',
      '  <path d="M25,9 Q22,14 25,16" fill="#92400E" stroke="#18181B" stroke-width="1.2"/>',
      '  <circle cx="30" cy="11" r="1.1" fill="#18181B"/>',
      '  <circle cx="33.2" cy="12.5" r="1.3" fill="#18181B"/>',
      '  <path id="smDogLegL" d="M12,22 L9,28" stroke="#18181B" stroke-width="2.4" stroke-linecap="round"/>',
      '  <path id="smDogLegR" d="M23,22 L27,28" stroke="#18181B" stroke-width="2.4" stroke-linecap="round"/>',
      '</svg>'
    ].join('');
    layer.appendChild(dog);
    dogEl = dog;
    (document.body || document.documentElement).appendChild(layer);

    actorEl = actor;
    svgEl = svg;
    bubbleEl = bubble;
    confettiWrapEl = confettiWrap;

    bindPointerEvents();
  }

  function spawnConfetti(count) {
    if (!confettiWrapEl) return;
    var colors = ['#FFFFFF', '#A1A1AA', '#4A1120', '#6E1F34', '#E60012'];
    var total = count || 10;
    for (var i = 0; i < total; i++) {
      var dot = document.createElement('span');
      dot.className = 'sm-confetti-dot';
      var angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
      var dist = 22 + Math.random() * 24;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--cx', Math.round(Math.cos(angle) * dist) + 'px');
      dot.style.setProperty('--cy', Math.round(Math.sin(angle) * dist - 10) + 'px');
      dot.style.setProperty('--cr', Math.round((Math.random() - 0.5) * 320) + 'deg');
      confettiWrapEl.appendChild(dot);
      setTimeout((function (el) {
        return function () { if (el && el.parentNode) el.parentNode.removeChild(el); };
      })(dot), 750);
    }
  }


  function setDimensionBehind(behind) {
    isBehindLayout = !!behind;
    var layer = document.getElementById('honda-stickman-layer');
    if (layer) layer.classList.toggle('is-behind-layout', isBehindLayout);
  }

  function spawnPortalAt(cx, cy) {
    var layer = document.getElementById('honda-stickman-layer') || document.body;
    if (!layer) return;
    var ring = document.createElement('div');
    ring.className = 'sm-portal-ring';
    ring.style.left = Math.round(cx) + 'px';
    ring.style.top = Math.round(cy) + 'px';
    layer.appendChild(ring);
    setTimeout(function () { if (ring && ring.parentNode) ring.parentNode.removeChild(ring); }, 760);
  }

  function fireScreenShots() {
    var layer = document.getElementById('honda-stickman-layer') || document.body;
    if (!layer) return;
    var symbols = ['✦', '★', '⚡'];
    var sxBase = facing >= 0 ? 1 : -1;
    var startX = pos.x + (facing >= 0 ? ACTOR_W - 2 : 2);
    var startY = pos.y + ACTOR_H * 0.45;
    for (var i = 0; i < 3; i++) {
      (function (idx) {
        setTimeout(function () {
          var bolt = document.createElement('span');
          bolt.className = 'sm-shot-bolt';
          bolt.textContent = symbols[idx % symbols.length];
          bolt.style.color = idx === 0 ? '#FFCC00' : (idx === 1 ? '#6E1F34' : '#FF3B30');
          bolt.style.left = Math.round(startX) + 'px';
          bolt.style.top = Math.round(startY + (idx - 1) * 4) + 'px';
          var dist = 90 + Math.random() * 110;
          bolt.style.setProperty('--sx', Math.round(sxBase * dist) + 'px');
          bolt.style.setProperty('--sy', Math.round((Math.random() - 0.5) * 48) + 'px');
          layer.appendChild(bolt);
          setTimeout(function () { if (bolt && bolt.parentNode) bolt.parentNode.removeChild(bolt); }, 700);
        }, idx * 140);
      })(i);
    }
  }

  function triggerDimensionWarp(destSpot, msgText) {
    if (isPhasing || !actorEl) return;
    isPhasing = true;
    spawnPortalAt(pos.x + ACTOR_W / 2, pos.y + ACTOR_H / 2);
    actorEl.classList.add('is-phasing');
    showBubble('Pindah dimensi~', 900);
    setTimeout(function () {
      var nextBehind = destSpot && destSpot.behind !== undefined ? destSpot.behind : !isBehindLayout;
      setDimensionBehind(nextBehind);
      if (destSpot) {
        pos.x = destSpot.x;
        pos.y = destSpot.y;
        target.x = destSpot.x;
        target.y = destSpot.y;
      }
      spawnPortalAt(pos.x + ACTOR_W / 2, pos.y + ACTOR_H / 2);
      actorEl.classList.remove('is-phasing');
      isPhasing = false;
      setPose(nextBehind ? 'hide' : 'cheer', 1900);
      showBubble(msgText || (nextBehind ? 'Tembus layar!' : 'Muncul lagi!'), 1500);
      try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: 'portal' } })); } catch (e) {}
      notifyHost('portal');
      if (nextBehind) {
        setTimeout(function () {
          if (isBehindLayout && !isDragging) {
            var frontSpot = getSpotOnAnchor(currentAnchorKey || 'result', 0.25 + Math.random() * 0.5, 'top');
            frontSpot.behind = false;
            triggerDimensionWarp(frontSpot, 'Muncul lagi!');
          }
        }, 2100);
      }
    }, 780);
  }

  function showBubble(text, ms) {
    if (!bubbleEl || !text) return;
    bubbleEl.textContent = text;
    if (currentAnchorKey === 'footer') bubbleEl.classList.add('is-below');
    else bubbleEl.classList.remove('is-below');
    bubbleEl.classList.add('is-visible');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      if (bubbleEl) bubbleEl.classList.remove('is-visible');
    }, ms || 1900);
  }

  function notifyHost(action) {
    try {
      window.dispatchEvent(new CustomEvent('honda:stickman-event', {
        detail: { action: action, pose: currentPose, anchorKey: currentAnchorKey }
      }));
    } catch (e) {}
  }

  function getLayoutAnchors() {
    var anchors = {};
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    function addRect(key, el) {
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.width > 30 && r.height > 20 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) {
        anchors[key] = r;
      }
    }

    addRect('header', document.querySelector('.header'));
    addRect('stack', document.querySelector('.main .stack'));
    addRect('footer', document.querySelector('.live-ios-dealer-strip, .ios-dealer-strip'));
    addRect('picker', document.getElementById('openPicker'));
    addRect('result', document.getElementById('resultCard'));
    var dpSlider = document.getElementById('dpSlider');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var tenorChips = document.getElementById('tenorChips');
    if (dpSlider) addRect('dp', dpSlider.closest('.card'));
    if (cicilanSlider) addRect('cicilan', cicilanSlider.closest('.card'));
    if (tenorChips) addRect('tenor', tenorChips.closest('.card'));
    addRect('island', document.getElementById('honda-dynamic-island-host'));

    return anchors;
  }

  function clampPointToViewport(x, y) {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var minY = 24;
    var maxY = vh - ACTOR_H - 4;
    if (document.body && document.body.classList.contains('has-ps-deck')) {
      var strip = document.querySelector('.live-ios-dealer-strip, .ios-dealer-strip');
      var deck = document.getElementById('honda-ps-deck');
      // v297: TikTok Live Safe Zone top floor (below header + #hmlFaqTicker)
      minY = Math.max(minY, 158);
      var faqEl = document.getElementById('hmlFaqTicker');
      if (faqEl) {
        var fr = faqEl.getBoundingClientRect();
        if (fr.bottom > 0) minY = Math.max(minY, Math.round(fr.bottom + 12));
      }
      if (strip && strip.getBoundingClientRect().top < vh * 0.45) {
        var sr = strip.getBoundingClientRect();
        if (sr.bottom > 0) minY = Math.max(minY, Math.round(sr.bottom + 4));
      }
      ['honda-ios-chat-toast', 'honda-ios-reply-toast'].forEach(function (tid) {
        var te = document.getElementById(tid);
        if (te && te.classList.contains('is-visible')) {
          var tr = te.getBoundingClientRect();
          if (tr.height > 10 && tr.bottom > 0) {
            minY = Math.max(minY, Math.round(tr.bottom + 28));
          }
        }
      });
      if (deck) {
        var dr = deck.getBoundingClientRect();
        if (dr.top > 0) maxY = Math.round(dr.top - ACTOR_H - 2);
      }
      if (maxY < minY) { minY = Math.max(24, maxY - 2); }
    }
    return {
      x: Math.max(12, Math.min(vw - ACTOR_W - 22, x)),
      y: Math.max(minY, Math.min(maxY, y))
    };
  }

  function getSpotOnAnchor(key, ratioX, side) {
    var anchors = getLayoutAnchors();
    var r = anchors[key] || anchors.result || anchors.picker;
    if (!r) {
      return { x: Math.round(window.innerWidth * 0.5), y: Math.round(window.innerHeight * 0.4), key: 'fallback', side: 'top' };
    }
    var s = side || 'top';
    var px, py;
    if (s === 'peek-left') {
      px = r.left - ACTOR_W * 0.52;
      py = r.top + Math.min(34, r.height * 0.35);
    } else if (s === 'peek-right') {
      px = r.right - ACTOR_W * 0.48;
      py = r.top + Math.min(34, r.height * 0.35);
    } else if (s === 'hide-left') {
      px = r.left - ACTOR_W * 0.72;
      py = r.top + Math.min(44, r.height * 0.45);
    } else if (s === 'hide-right') {
      px = r.right - ACTOR_W * 0.28;
      py = r.top + Math.min(44, r.height * 0.45);
    } else if (s === 'below') {
      var rxB = typeof ratioX === 'number' ? ratioX : 0.5;
      px = r.left + 12 + Math.max(0, r.width - ACTOR_W - 24) * rxB;
      py = r.bottom + 12;
    } else if (s === 'sky') {
      var rxS = typeof ratioX === 'number' ? ratioX : 0.5;
      px = r.left + 12 + Math.max(0, r.width - ACTOR_W - 24) * rxS;
      py = Math.max(6, r.top - ACTOR_H - 2);
    } else {
      var rx = typeof ratioX === 'number' ? ratioX : 0.25;
      px = r.left + 12 + Math.max(0, r.width - ACTOR_W - 24) * rx;
      py = r.top - ACTOR_H + 5;
    }
    var clamped = clampPointToViewport(px, py);
    return { x: clamped.x, y: clamped.y, key: key, side: s };
  }

  // Pilih titik di area layout yang benar-benar kosong (tanpa menutupi teks)
  function getEmptySpaceSpot(ratioX) {
    var anchors = getLayoutAnchors();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw;
    var rx = typeof ratioX === 'number' ? ratioX : (0.14 + Math.random() * 0.72);

    if (isPortrait) {
      // Prioritas 1: ruang terbuka tepat di bawah footer dealer strip (aman dari teks & di atas komentar Live)
      if (anchors.footer && (vh - anchors.footer.bottom) > (ACTOR_H + 34)) {
        return getSpotOnAnchor('footer', rx, 'below');
      }
      // Prioritas 2: ruang kosong di atas header
      if (anchors.header && anchors.header.top > ACTOR_H + 8) {
        return getSpotOnAnchor('header', rx, 'sky');
      }
      return getSpotOnAnchor('result', rx, 'sky');
    } else {
      // Landscape: langit kosong di atas kartu utama
      if (anchors.stack && anchors.stack.top > ACTOR_H + 4) {
        return getSpotOnAnchor('stack', rx, 'sky');
      }
      // Alternatif: tepi atas kartu merah (ruang terbuka di kanan atas)
      return getSpotOnAnchor('result', 0.2 + Math.random() * 0.55, 'sky');
    }
  }

  function getSliderThumbSpot(sliderId, anchorKey) {
    var slider = document.getElementById(sliderId);
    var anchors = getLayoutAnchors();
    var cardRect = anchors[anchorKey];
    if (!slider || !cardRect) return getSpotOnAnchor(anchorKey, 0.5, 'top');
    var sr = slider.getBoundingClientRect();
    var min = parseFloat(slider.min || '0');
    var max = parseFloat(slider.max || '100');
    var val = parseFloat(slider.value || '0');
    var pct = (max > min) ? (val - min) / (max - min) : 0.5;
    var thumbX = sr.left + sr.width * pct - ACTOR_W / 2;
    var topY = cardRect.top - ACTOR_H + 5;
    var clamped = clampPointToViewport(thumbX, topY);
    return { x: clamped.x, y: clamped.y, key: anchorKey, side: 'top' };
  }

  function getActiveTenorSpot() {
    var activeChip = document.querySelector('.tenor-chip.is-active');
    var anchors = getLayoutAnchors();
    var cardRect = anchors.tenor;
    if (!activeChip || !cardRect) return getSpotOnAnchor('tenor', 0.5, 'top');
    var cr = activeChip.getBoundingClientRect();
    var clamped = clampPointToViewport(cr.left + cr.width / 2 - ACTOR_W / 2, cardRect.top - ACTOR_H + 5);
    return { x: clamped.x, y: clamped.y, key: 'tenor', side: 'top' };
  }

  function moveToSpot(spot, mode, durationMs, walkStyle) {
    if (!spot) return;
    var dx = spot.x - pos.x;
    var dy = spot.y - pos.y;
    var dist = Math.hypot(dx, dy);

    if (Math.abs(dx) > 4) {
      facing = walkStyle === 'moonwalk' ? (dx > 0 ? -1 : 1) : (dx > 0 ? 1 : -1);
    }
    currentAnchorKey = spot.key || currentAnchorKey;
    currentAnchorSide = spot.side || 'top';

    if (dist < 4) {
      target.x = spot.x;
      target.y = spot.y;
      if (mode) setPose(mode, durationMs);
      return;
    }

    var isFlight = walkStyle === 'fly-jet' || walkStyle === 'fly-balloon' || walkStyle === 'umbrella';
    if (walkStyle !== 'scooter' && walkStyle !== 'skate' && (isFlight || Math.abs(dy) > 22 || dist > 145)) {
      jumpArc.active = true;
      jumpArc.isFly = isFlight;
      jumpArc.flyStyle = isFlight ? walkStyle : 'jump';
      jumpArc.startX = pos.x;
      jumpArc.startY = pos.y;
      jumpArc.endX = spot.x;
      jumpArc.endY = spot.y;
      jumpArc.startTime = performance.now();
      jumpArc.duration = isFlight ? Math.min(1350, Math.max(780, dist * 2.1)) : Math.min(620, Math.max(320, dist * 1.05));
      currentPose = isFlight ? walkStyle : 'jump';
      poseUntil = jumpArc.startTime + jumpArc.duration + (durationMs || 1500);
      jumpArc.afterPose = mode || 'idle';
      notifyHost(currentPose);
    } else {
      jumpArc.active = false;
      jumpArc.isFly = false;
      target.x = spot.x;
      target.y = spot.y;
      currentPose = walkStyle || 'walk';
      poseUntil = performance.now() + (durationMs || 1500);
      jumpArc.afterPose = mode || 'idle';
    }
  }

  function setPose(pose, durationMs) {
    currentPose = pose || 'idle';
    poseUntil = durationMs ? (performance.now() + durationMs) : 0;
    notifyHost(currentPose);
  }

  function triggerReaction(pose, bubbleText, anchorKey, durationMs, withConfetti, moveStyle) {
    if (!enabled) return;
    setDimensionBehind(false);
    lastInteractionAt = performance.now();
    patrolQueue = [];
    var spot = null;
    if (anchorKey === 'tenor-chip') spot = getActiveTenorSpot();
    else if (anchorKey === 'dp-thumb') spot = getSliderThumbSpot('dpSlider', 'dp');
    else if (anchorKey === 'cicilan-thumb') spot = getSliderThumbSpot('cicilanSlider', 'cicilan');
    else if (anchorKey) spot = getSpotOnAnchor(anchorKey, 0.2 + Math.random() * 0.6, 'top');

    if (spot) moveToSpot(spot, pose, durationMs || 2000, moveStyle);
    else setPose(pose, durationMs || 2000);

    if (bubbleText) showBubble(bubbleText, durationMs || 2000);
    if (withConfetti) spawnConfetti(10);
  }

  function startDogChase(durationMs) {
    dogChase.active = true;
    dogChase.until = performance.now() + (durationMs || 2400);
    if (dogEl) dogEl.classList.add('is-chasing');
    try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: 'dog' } })); } catch (e) {}
  }

  function pickFarScooterSpot(keys) {
    var anchors = getLayoutAnchors();
    var bestSpot = null;
    var bestDist = -1;
    for (var i = 0; i < 6; i++) {
      var rx = pos.x < window.innerWidth * 0.5 ? (0.70 + Math.random() * 0.22) : (0.08 + Math.random() * 0.22);
      var sp = getEmptySpaceSpot(rx);
      var d = Math.hypot(sp.x - pos.x, sp.y - pos.y);
      if (d > bestDist) {
        bestDist = d;
        bestSpot = sp;
      }
    }
    return bestSpot;
  }

  function pickNextAutoAction() {
    var now = performance.now();
    // Mode tenang saat mic Suara aktif: diam rapi menyimak
    if (window.__hondaVoiceListening) {
      if (currentPose !== 'listen') setPose('listen', 1400);
      return;
    }
    var anchors = getLayoutAnchors();
    var keys = anchors['result'] ? ['result'] : Object.keys(anchors).filter(function (k) { return k !== 'island'; });
    if (!keys.length) return;

    if (patrolQueue.length) {
      var step = patrolQueue.shift();
      if (step.type === 'spot' && anchors[step.key]) {
        moveToSpot(getSpotOnAnchor(step.key, step.rx, step.side || 'top'), step.pose, step.dur || 1400, step.walk || 'sprint');
        if (step.msg) showBubble(step.msg, 1200);
        return;
      } else if (step.type === 'pose') {
        setPose(step.pose, step.dur || 1500);
        if (step.msg) showBubble(step.msg, 1300);
        return;
      } else if (step.type === 'dog-chase') {
        var runSpot = pickFarScooterSpot(keys);
        startDogChase(2300);
        moveToSpot(runSpot, 'cheer', 1000, 'sprint');
        showBubble(step.msg || 'Kabuuur!!', 1800);
        return;
      }
    }

    if (now - lastInteractionAt > 26000 && currentPose !== 'sleep' && Math.random() < 0.35) {
      setPose('sleep', 4200);
      showBubble('Zzz...', 2000);
      return;
    }

    var deck = [
      'scooter', 'megaphone', 'selfie', 'coffee', 'laptop', 'sweep'
    ];
    var available = deck.filter(function (id) { return recentActions.indexOf(id) === -1; });
    if (!available.length) available = deck;
    var actId = available[Math.floor(Math.random() * available.length)];
    (function (id) {
      var sfxMap = {
        scooter: 'scooter',
        skate: 'scooter',
        shoot: 'shoot',
        portal: 'portal',
        fly: 'whoosh',
        selfie: 'selfie',
        basketball: 'bounce',
        soccer: 'bounce',
        boxer: 'bounce',
        kungfu: 'bounce',
        magic: 'magic',
        guitar: 'magic',
        juggle: 'pop',
        yoyo: 'pop',
        moonwalk: 'pop',
        'jumping-jack': 'whoosh',
        'hide-peek': 'pop',
        coffee: 'pop',
        laptop: 'pop',
        rain: 'magic',
        fishing: 'pop',
        sweep: 'pop',
        megaphone: 'whoosh'
      };
      var kind = sfxMap[id] || 'pop';
      try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: kind, actId: id } })); } catch (e) {}
    })(actId);
    recentActions.push(actId);
    if (recentActions.length > 4) recentActions.shift();

    if (actId !== 'portal') setDimensionBehind(false);

    if (actId === 'scooter') {
      if (Math.random() < 0.45) {
        try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: 'scooter' } })); } catch (e) {}
        moveToSpot(pickFarScooterSpot(keys), 'crash', 1150, 'scooter');
        showBubble('Gas Honda~!', 1200);
        patrolQueue.push({ type: 'pose', pose: 'crash', dur: 1100, msg: 'Aduh! Gubrak!' });
        patrolQueue.push({ type: 'dog-chase', msg: 'Kabuuur!! Ada anjing!' });
      } else {
        moveToSpot(pickFarScooterSpot(keys), 'cheer', 1200, 'scooter');
        showBubble(Math.random() < 0.5 ? 'Ngeng~!' : 'Gas Honda!', 1600);
      }
    } else if (actId === 'skate') {
      moveToSpot(pickFarScooterSpot(keys), 'cheer', 1100, 'skate');
      showBubble('Nge-skate~!', 1500);
    } else if (actId === 'shoot') {
      try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: 'shoot' } })); } catch (e) {}
      setPose('shoot', 1600);
      fireScreenShots();
      showBubble(Math.random() < 0.5 ? 'Dor! ✨' : 'Pew pew!', 1300);
    } else if (actId === 'portal') {
      var pKey = keys[Math.floor(Math.random() * keys.length)];
      var goBehind = !isBehindLayout;
      var side = goBehind ? (Math.random() < 0.5 ? 'peek-left' : 'peek-right') : 'top';
      var pSpot = getSpotOnAnchor(pKey, 0.2 + Math.random() * 0.6, side);
      pSpot.behind = goBehind;
      triggerDimensionWarp(pSpot, goBehind ? 'Tembus layout!' : 'Balik dimensi!');
    } else if (actId === 'fly') {
      var destKey = keys[Math.floor(Math.random() * keys.length)];
      var flyPick = Math.random();
      var flyMode = flyPick < 0.45 ? 'fly-jet' : (flyPick < 0.78 ? 'fly-balloon' : 'umbrella');
      var flyMsg = flyMode === 'fly-jet' ? 'Wuuush! Terbang!' : (flyMode === 'fly-balloon' ? 'Naik balon~' : 'Melayang~');
      moveToSpot(getSpotOnAnchor(destKey, 0.2 + Math.random() * 0.6, 'top'), 'cheer', 1400, flyMode);
      showBubble(flyMsg, 1600);
    } else if (actId === 'hide-peek' && (anchors.result || anchors.picker)) {
      var hKey = anchors.result ? 'result' : 'picker';
      var hSide = Math.random() < 0.5 ? 'hide-left' : 'hide-right';
      facing = hSide === 'hide-left' ? 1 : -1;
      moveToSpot(getSpotOnAnchor(hKey, 0, hSide), 'hide', 1800, 'sprint');
      showBubble('Ngumpet ah~', 1200);
      patrolQueue.push({ type: 'spot', key: hKey, rx: hSide === 'hide-left' ? 0.15 : 0.85, side: 'top', pose: 'cheer', dur: 1500, walk: 'sprint', msg: 'Cilukba!' });
    } else if (actId === 'coffee') {
      setPose('coffee', 2600);
      showBubble('Ngopi dulu~', 1700);
    } else if (actId === 'basketball') {
      setPose('basketball', 2400);
      showBubble('Dribble dulu!', 1500);
    } else if (actId === 'laptop') {
      setPose('laptop', 2600);
      showBubble('Cek cicilan~', 1600);
    } else if (actId === 'soccer') {
      setPose('soccer', 2300);
      showBubble('Juggling bola!', 1500);
    } else if (actId === 'yoyo') {
      setPose('yoyo', 2400);
      showBubble('Main yoyo~', 1500);
    } else if (actId === 'magic') {
      setPose('magic', 2200);
      spawnConfetti(8);
      showBubble('Simsalabim! ✨', 1600);
    } else if (actId === 'boxer') {
      setPose('boxer', 2200);
      showBubble('Jab! Hook!', 1400);
    } else if (actId === 'selfie') {
      try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: 'selfie' } })); } catch (e) {}
      setPose('selfie', 2200);
      showBubble('Selfie dulu~', 1500);
    } else if (actId === 'rain') {
      setPose('rain', 2500);
      showBubble('Gerimis nih~', 1600);
    } else if (actId === 'moonwalk') {
      moveToSpot(pickFarScooterSpot(keys), 'dance', 1300, 'moonwalk');
      showBubble('Moonwalk~!', 1600);
    } else if (actId === 'kungfu') {
      setPose('kungfu', 2200);
      showBubble('Hiyaaa!', 1300);
    } else if (actId === 'guitar') {
      setPose('guitar', 2400);
      showBubble('Nge-rock!', 1500);
    } else if (actId === 'jumping-jack') {
      setPose('jumping-jack', 2200);
      showBubble('Semangat!', 1400);
    } else if (actId === 'juggle') {
      setPose('juggle', 2500);
      showBubble('Atraksi dulu!', 1500);
    } else if (actId === 'fishing') {
      setPose('fishing', 2600);
      showBubble('Mancing cuan~', 1600);
    } else if (actId === 'sweep' && anchors.result) {
      moveToSpot(getSpotOnAnchor('result', 0.2 + Math.random() * 0.6, 'top'), 'sweep', 2400);
      showBubble('Lap-lap dulu!', 1500);
    } else if (actId === 'megaphone' && anchors.result) {
      var promos = ['Tanya di komen!', 'DP ringan nih!', 'Cek unit yuk!', 'Merapat guys!'];
      moveToSpot(getSpotOnAnchor('result', 0.72, 'top'), 'megaphone', 2300);
      showBubble(promos[Math.floor(Math.random() * promos.length)], 1700);
    } else {
      setPose(Math.random() < 0.5 ? 'pushup' : 'handstand', 2300);
      showBubble('Olahraga!', 1400);
    }
  }

  function updateFace(faceGroup, mode) {
    if (!faceGroup) return;
    var html = '';
    if (mode === 'sleep' || mode === 'hide-crouch') {
      html = '<path class="sm-eye-arc" d="M25.5,17.5 Q27.5,19 29.5,17.5"/><path class="sm-eye-arc" d="M31.5,17.5 Q33.5,19 35.5,17.5"/><circle class="sm-mouth" cx="30.5" cy="21.5" r="1.2"/>';
    } else if (mode === 'cheer' || mode === 'dance' || mode === 'juggle' || mode === 'handstand' || mode === 'guitar' || mode === 'clap' || mode === 'fly-balloon') {
      html = '<path class="sm-eye-arc" d="M25.5,17.5 Q27.5,15.5 29.5,17.5"/><path class="sm-eye-arc" d="M31.5,17.5 Q33.5,15.5 35.5,17.5"/><path class="sm-mouth" d="M27.5,20.5 Q30.5,23.5 33.5,20.5"/>';
    } else if (mode === 'surprised' || mode === 'flip' || mode === 'fly-jet' || mode === 'kungfu' || isDragging) {
      html = '<circle class="sm-eye" cx="27.5" cy="17" r="1.9"/><circle class="sm-eye" cx="33" cy="17" r="1.9"/><circle class="sm-mouth" cx="30.2" cy="21.5" r="1.6"/>';
    } else if (isBlinking) {
      html = '<path class="sm-eye-arc" d="M26,17.5 L29,17.5"/><path class="sm-eye-arc" d="M31.5,17.5 L34.5,17.5"/>';
    } else {
      html = '<circle class="sm-eye" cx="27.5" cy="17.5" r="1.4"/><circle class="sm-eye" cx="33" cy="17.5" r="1.4"/>';
      if (mode === 'sit' || mode === 'inspect' || mode === 'fishing' || mode === 'sweep' || mode === 'hide') {
        html += '<path class="sm-mouth" d="M28.5,21 Q30.5,22.2 32.5,21"/>';
      }
    }
    if (faceGroup._lastHtml !== html) {
      faceGroup.innerHTML = html;
      faceGroup._lastHtml = html;
    }
  }

  function renderPose(now, dt) {
    if (!svgEl || !actorEl) return;

    if (currentPose === 'hide' || currentPose === 'hide-crouch') actorEl.classList.add('is-hiding');
    else actorEl.classList.remove('is-hiding');

    var legL = svgEl.getElementById('smLegL');
    var legR = svgEl.getElementById('smLegR');
    var armL = svgEl.getElementById('smArmL');
    var armR = svgEl.getElementById('smArmR');
    var torso = svgEl.getElementById('smTorso');
    var scarf = svgEl.getElementById('smScarf');
    var propsExtra = svgEl.getElementById('smPropsExtra');
    var headGrp = svgEl.getElementById('smHeadGroup');
    var bodyGrp = svgEl.getElementById('smBodyGroup');
    var faceGrp = svgEl.getElementById('smFace');
    var shadow = svgEl.getElementById('smShadow');

    var t = now / 1000;
    var bodyY = 0;
    var tiltDeg = 0;
    var scaleAll = 1;
    var shadowOpacity = 1;
    var extraSvg = '';

    var lLeg = 'M30,49 L25,60 L22,70';
    var rLeg = 'M30,49 L35,60 L38,70';
    var lArm = 'M30,31 L20,39 L17,47';
    var rArm = 'M30,31 L40,39 L43,47';
    var torsoPath = 'M30,27 L30,49';
    var scarfPath = 'M25,29 Q30,32 35,29 M32,30 L37,37';
    var headTx = 0, headTy = 0;

    if (!isDragging && currentPose === 'idle') {
      bodyY = Math.sin(t * 2.7) * 1.15;
      tiltDeg = Math.sin(t * 1.35) * 1.8;
      var sway = Math.sin(t * 2.1) * 1.6;
      lArm = 'M30,31 L20,39 L' + (17 + sway * 0.5).toFixed(1) + ',47';
      rArm = 'M30,31 L40,39 L' + (43 - sway * 0.5).toFixed(1) + ',47';
      scarfPath = 'M25,29 Q30,32 35,29 M32,30 L' + (37 + Math.sin(t * 4.2) * 1.8).toFixed(1) + ',37';
      headTy = Math.sin(t * 2.7 - 0.6) * 0.7;
    } else if (isDragging) {
      var swing = Math.sin(t * 16) * 5.5;
      lLeg = 'M30,49 L' + (25 + swing) + ',60 L' + (23 + swing * 1.4) + ',71';
      rLeg = 'M30,49 L' + (35 - swing) + ',60 L' + (37 - swing * 1.4) + ',71';
      lArm = 'M30,31 L18,24 L14,17';
      rArm = 'M30,31 L42,24 L46,17';
      shadowOpacity = 0;
    } else if (currentPose === 'crash') {
      if (!window.__lastCrashSfxAt || Date.now() - window.__lastCrashSfxAt > 2500) { window.__lastCrashSfxAt = Date.now(); try { window.dispatchEvent(new CustomEvent('honda:stickman-sfx', { detail: { action: 'crash' } })); } catch (e) {} }
      bodyY = 16;
      tiltDeg = -58;
      lLeg = 'M30,49 L22,55 L17,62';
      rLeg = 'M30,49 L38,54 L44,58';
      lArm = 'M30,31 L20,25 L16,19';
      rArm = 'M30,31 L40,26 L44,21';
      var starSpin = Math.sin(t * 14) * 5;
      extraSvg =
        '<g transform="translate(-14, 14) rotate(-28 30 58)">' +
        '  <circle cx="19" cy="64" r="5.5" fill="#18181B" stroke="var(--sm-ink)" stroke-width="1.4"/>' +
        '  <circle cx="42" cy="64" r="5.5" fill="#18181B" stroke="var(--sm-ink)" stroke-width="1.4"/>' +
        '  <path d="M17,60 L25,58 L36,58 L43,46 L46,46 L43,60 L19,61 Z" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
        '</g>' +
        '<text x="' + (24 + starSpin).toFixed(1) + '" y="4" font-size="8" fill="#FFCC00">★</text>' +
        '<text x="' + (34 - starSpin).toFixed(1) + '" y="6" font-size="7" fill="#FF3B30">✦</text>';
    } else if (currentPose === 'scooter') {
      var vib = Math.sin(t * 28) * 1.1;
      bodyY = -4 + vib;
      tiltDeg = 6;
      lLeg = 'M30,49 L35,55 L34,62';
      rLeg = 'M30,49 L38,54 L37,62';
      lArm = 'M30,31 L39,34 L43,39';
      rArm = 'M30,31 L40,35 L44,40';
      scarfPath = 'M25,29 Q18,26 11,30 M27,31 L10,36';
      var wheelSpin = ((t * 360) % 360).toFixed(0);
      extraSvg =
        '<g>' +
        '  <circle cx="19" cy="64" r="6" fill="#18181B" stroke="var(--sm-ink)" stroke-width="1.6"/>' +
        '  <circle cx="19" cy="64" r="2.2" fill="#E4E4E7"/>' +
        '  <circle cx="44" cy="64" r="6" fill="#18181B" stroke="var(--sm-ink)" stroke-width="1.6"/>' +
        '  <circle cx="44" cy="64" r="2.2" fill="#E4E4E7"/>' +
        '  <path d="M16,60 L25,58 L37,58 L45,44 L48,44 L45,60 L19,61 Z" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.5" stroke-linejoin="round"/>' +
        '  <path d="M22,55 L33,55 L30,58 L20,58 Z" fill="#18181B"/>' +
        '  <line x1="45" y1="44" x2="42" y2="39" stroke="var(--sm-ink)" stroke-width="2" stroke-linecap="round"/>' +
        '  <circle cx="48" cy="46" r="2" fill="var(--sm-gold)"/>' +
        '  <circle cx="' + (9 - Math.abs(Math.sin(t * 14)) * 4).toFixed(1) + '" cy="60" r="2" fill="rgba(161,161,170,0.6)"/>' +
        '</g>';
    } else if (currentPose === 'skate') {
      var skBob = Math.sin(t * 14) * 1.3;
      bodyY = -3 + skBob;
      tiltDeg = -7;
      lLeg = 'M30,49 L24,57 L22,63';
      rLeg = 'M30,49 L36,57 L38,63';
      lArm = 'M30,31 L20,28 L14,24';
      rArm = 'M30,31 L40,28 L46,24';
      scarfPath = 'M25,29 Q18,27 12,31 M27,31 L11,35';
      extraSvg =
        '<rect x="15" y="63" width="30" height="3.2" rx="1.6" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
        '<circle cx="21" cy="68" r="2.6" fill="#18181B" stroke="var(--sm-gold)" stroke-width="1"/>' +
        '<circle cx="39" cy="68" r="2.6" fill="#18181B" stroke="var(--sm-gold)" stroke-width="1"/>';
    } else if (currentPose === 'coffee') {
      var sip = Math.sin(t * 3.2) * 0.5 + 0.5;
      lArm = 'M30,31 L22,40 L20,47';
      rArm = 'M30,31 L39,' + (34 - sip * 8).toFixed(1) + ' L37,' + (27 - sip * 6).toFixed(1);
      var stY = (t * 14) % 8;
      extraSvg =
        '<rect x="34" y="' + (23 - sip * 6).toFixed(1) + '" width="6" height="6.5" rx="1.2" fill="#FFFFFF" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
        '<path d="M36,' + (21 - sip * 6 - stY * 0.5).toFixed(1) + ' Q37,' + (17 - sip * 6 - stY).toFixed(1) + ' 38,' + (14 - sip * 6 - stY).toFixed(1) + '" stroke="rgba(161,161,170,0.7)" stroke-width="1.3" fill="none"/>';
    } else if (currentPose === 'basketball') {
      var drib = Math.abs(Math.sin(t * 9));
      bodyY = -drib * 2;
      lArm = 'M30,31 L22,38 L19,45';
      rArm = 'M30,31 L39,' + (36 + drib * 5).toFixed(1) + ' L43,' + (41 + drib * 6).toFixed(1);
      extraSvg =
        '<circle cx="44" cy="' + (65 - drib * 19).toFixed(1) + '" r="5" fill="#F97316" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
        '<path d="M40,' + (65 - drib * 19).toFixed(1) + ' L48,' + (65 - drib * 19).toFixed(1) + '" stroke="var(--sm-ink)" stroke-width="0.9"/>';
    } else if (currentPose === 'laptop') {
      bodyY = 12;
      var typ = Math.sin(t * 22) * 1.5;
      lLeg = 'M30,49 L22,55 L27,60';
      rLeg = 'M30,49 L38,55 L33,60';
      lArm = 'M30,31 L24,38 L27,' + (42 + typ).toFixed(1);
      rArm = 'M30,31 L36,38 L33,' + (42 - typ).toFixed(1);
      extraSvg =
        '<polygon points="24,45 36,45 39,37 27,37" fill="#94A3B8" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
        '<rect x="23" y="45" width="14" height="2.4" rx="1" fill="var(--sm-ink)"/>';
    } else if (currentPose === 'soccer') {
      var kck = Math.abs(Math.sin(t * 8));
      bodyY = -kck * 2.5;
      lLeg = 'M30,49 L26,60 L24,70';
      rLeg = 'M30,49 L37,' + (55 - kck * 9).toFixed(1) + ' L41,' + (61 - kck * 14).toFixed(1);
      lArm = 'M30,31 L20,35 L16,32';
      rArm = 'M30,31 L40,35 L44,32';
      extraSvg = '<circle cx="42" cy="' + (64 - kck * 22).toFixed(1) + '" r="4.6" fill="#FFFFFF" stroke="var(--sm-ink)" stroke-width="1.4"/>';
    } else if (currentPose === 'yoyo') {
      var yo = (Math.sin(t * 7.5) + 1) * 0.5;
      lArm = 'M30,31 L22,40 L20,47';
      rArm = 'M30,31 L40,34 L45,35';
      extraSvg =
        '<line x1="45" y1="35" x2="45" y2="' + (41 + yo * 22).toFixed(1) + '" stroke="var(--sm-ink)" stroke-width="1.2"/>' +
        '<circle cx="45" cy="' + (43 + yo * 22).toFixed(1) + '" r="3.6" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.2"/>';
    } else if (currentPose === 'magic') {
      var wv = Math.sin(t * 9) * 5;
      lArm = 'M30,31 L22,38 L19,45';
      rArm = 'M30,31 L39,26 L44,' + (21 + wv * 0.5).toFixed(1);
      extraSvg =
        '<line x1="44" y1="' + (21 + wv * 0.5).toFixed(1) + '" x2="53" y2="' + (12 + wv).toFixed(1) + '" stroke="var(--sm-ink)" stroke-width="2" stroke-linecap="round"/>' +
        '<text x="51" y="' + (11 + wv).toFixed(1) + '" font-size="9" fill="var(--sm-gold)">✦</text>';
    } else if (currentPose === 'boxer') {
      var jab = Math.sin(t * 16);
      bodyY = -Math.abs(Math.cos(t * 8)) * 2;
      lArm = 'M30,31 L' + (36 + jab * 5).toFixed(1) + ',32 L' + (43 + jab * 8).toFixed(1) + ',30';
      rArm = 'M30,31 L' + (34 - jab * 5).toFixed(1) + ',35 L' + (41 - jab * 8).toFixed(1) + ',34';
      extraSvg =
        '<circle cx="' + (44 + jab * 8).toFixed(1) + '" cy="30" r="3.8" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
        '<circle cx="' + (42 - jab * 8).toFixed(1) + '" cy="34" r="3.8" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.3"/>';
    } else if (currentPose === 'selfie') {
      lArm = 'M30,31 L23,36 L26,28';
      rArm = 'M30,31 L40,24 L46,16';
      extraSvg =
        '<line x1="46" y1="16" x2="51" y2="9" stroke="var(--sm-ink)" stroke-width="1.8"/>' +
        '<rect x="49" y="4" width="6" height="8" rx="1.2" fill="#18181B" stroke="var(--sm-blue)" stroke-width="1.2"/>' +
        (Math.sin(t * 5) > 0.85 ? '<circle cx="52" cy="7" r="4" fill="#FFFFFF" opacity="0.8"/>' : '');
    } else if (currentPose === 'rain') {
      tiltDeg = Math.sin(t * 3) * 3;
      lArm = 'M30,31 L22,40 L19,47';
      rArm = 'M30,31 L37,22 L38,14';
      var drop = (t * 28) % 18;
      extraSvg =
        '<line x1="38" y1="14" x2="38" y2="-8" stroke="var(--sm-ink)" stroke-width="1.8"/>' +
        '<path d="M22,-6 Q38,-22 54,-6 Q46,-9 38,-6 Q30,-9 22,-6 Z" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.6"/>' +
        '<line x1="16" y1="' + (drop).toFixed(1) + '" x2="15" y2="' + (drop + 5).toFixed(1) + '" stroke="#94A3B8" stroke-width="1.4" stroke-linecap="round"/>' +
        '<line x1="52" y1="' + ((drop + 9) % 18).toFixed(1) + '" x2="51" y2="' + (((drop + 9) % 18) + 5).toFixed(1) + '" stroke="#94A3B8" stroke-width="1.4" stroke-linecap="round"/>';
    } else if (currentPose === 'shoot') {
      tiltDeg = -5;
      lArm = 'M30,31 L22,40 L19,47';
      rArm = 'M30,31 L41,31 L48,30';
      lLeg = 'M30,49 L24,60 L21,70';
      rLeg = 'M30,49 L36,60 L39,70';
      extraSvg =
        '<rect x="46" y="27" width="8" height="4" rx="1.2" fill="var(--sm-blue)" stroke="var(--sm-ink)" stroke-width="1.2"/>' +
        '<rect x="46" y="30" width="3" height="4" rx="1" fill="var(--sm-ink)"/>' +
        '<circle cx="56" cy="29" r="2.2" fill="var(--sm-gold)"/>';
    } else if (currentPose === 'fly-jet') {
      tiltDeg = 62;
      bodyY = Math.sin(t * 10) * 2;
      lArm = 'M30,31 L36,20 L40,10';
      rArm = 'M30,31 L24,38 L20,45';
      lLeg = 'M30,49 L26,59 L24,69';
      rLeg = 'M30,49 L33,59 L31,69';
      scarfPath = 'M25,29 Q20,25 14,29 M27,31 L12,35';
      var flame = 4 + Math.abs(Math.sin(t * 28)) * 5;
      extraSvg = '<rect x="21" y="33" width="5" height="11" rx="2" fill="var(--sm-ink)"/>' +
                 '<polygon points="21,44 26,44 23.5,' + (44 + flame).toFixed(1) + '" fill="var(--sm-gold)"/>' +
                 '<polygon points="22,44 25,44 23.5,' + (44 + flame * 0.6).toFixed(1) + '" fill="var(--sm-accent)"/>';
      shadowOpacity = 0;
    } else if (currentPose === 'fly-balloon') {
      tiltDeg = Math.sin(t * 3.5) * 6;
      bodyY = Math.sin(t * 4) * 3;
      lArm = 'M30,31 L21,39 L18,46';
      rArm = 'M30,31 L36,21 L39,12';
      lLeg = 'M30,49 L26,60 L24,68';
      rLeg = 'M30,49 L34,59 L36,67';
      extraSvg = '<line x1="39" y1="12" x2="43" y2="-6" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
                 '<ellipse cx="44" cy="-14" rx="7.5" ry="9.5" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.6"/>' +
                 '<ellipse cx="41.5" cy="-17" rx="2" ry="3" fill="#FFFFFF" opacity="0.45"/>';
      shadowOpacity = 0;
    } else if (currentPose === 'umbrella') {
      tiltDeg = Math.sin(t * 3) * 5;
      lArm = 'M30,31 L22,40 L19,47';
      rArm = 'M30,31 L37,22 L38,14';
      lLeg = 'M30,49 L27,60 L25,69';
      rLeg = 'M30,49 L33,60 L35,69';
      extraSvg = '<line x1="38" y1="14" x2="38" y2="-8" stroke="var(--sm-ink)" stroke-width="1.8"/>' +
                 '<path d="M22,-6 Q38,-22 54,-6 Q46,-9 38,-6 Q30,-9 22,-6 Z" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.6" stroke-linejoin="round"/>';
      shadowOpacity = 0.2;
    } else if (currentPose === 'hide') {
      scaleAll = 0.86;
      bodyY = 8;
      tiltDeg = 10;
      lArm = 'M30,31 L24,38 L22,44';
      rArm = 'M30,31 L37,28 L40,22';
      shadowOpacity = 0.15;
    } else if (currentPose === 'hide-crouch') {
      scaleAll = 0.82;
      bodyY = 18;
      lLeg = 'M30,49 L22,53 L24,62';
      rLeg = 'M30,49 L38,53 L36,62';
      lArm = 'M30,31 L24,23 L26,17';
      rArm = 'M30,31 L36,23 L34,17';
      shadowOpacity = 0.6;
    } else if (currentPose === 'kungfu') {
      var k = Math.abs(Math.sin(t * 7));
      tiltDeg = -14;
      bodyY = -k * 5;
      lLeg = 'M30,49 L25,60 L23,70';
      rLeg = 'M30,49 L41,' + (47 - k * 10).toFixed(1) + ' L51,' + (44 - k * 15).toFixed(1);
      lArm = 'M30,31 L20,25 L16,19';
      rArm = 'M30,31 L41,28 L49,25';
    } else if (currentPose === 'guitar') {
      var strum = Math.sin(t * 16) * 3;
      tiltDeg = Math.sin(t * 5) * 6;
      bodyY = -Math.abs(Math.cos(t * 5)) * 2;
      lArm = 'M30,31 L22,36 L16,35';
      rArm = 'M30,31 L37,37 L' + (34 + strum).toFixed(1) + ',41';
      extraSvg = '<ellipse cx="32" cy="40" rx="6" ry="4.5" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.5"/>' +
                 '<line x1="27" y1="39" x2="14" y2="34" stroke="var(--sm-ink)" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (currentPose === 'jumping-jack') {
      var jj = (Math.sin(t * 10) + 1) * 0.5;
      bodyY = -jj * 6;
      lArm = 'M30,31 L' + (20 - jj * 4).toFixed(1) + ',' + (38 - jj * 18).toFixed(1) + ' L' + (16 - jj * 2).toFixed(1) + ',' + (45 - jj * 30).toFixed(1);
      rArm = 'M30,31 L' + (40 + jj * 4).toFixed(1) + ',' + (38 - jj * 18).toFixed(1) + ' L' + (44 + jj * 2).toFixed(1) + ',' + (45 - jj * 30).toFixed(1);
      lLeg = 'M30,49 L' + (26 - jj * 5).toFixed(1) + ',60 L' + (24 - jj * 8).toFixed(1) + ',70';
      rLeg = 'M30,49 L' + (34 + jj * 5).toFixed(1) + ',60 L' + (36 + jj * 8).toFixed(1) + ',70';
    } else if (currentPose === 'salute') {
      lArm = 'M30,31 L24,41 L24,49';
      rArm = 'M30,31 L41,25 L37,15';
      lLeg = 'M30,49 L27,60 L26,70';
      rLeg = 'M30,49 L33,60 L34,70';
    } else if (currentPose === 'clap') {
      var clp = Math.abs(Math.sin(t * 14)) * 5;
      bodyY = -Math.abs(Math.sin(t * 7)) * 2;
      lArm = 'M30,31 L' + (23 + clp * 0.4).toFixed(1) + ',35 L' + (28 - clp).toFixed(1) + ',31';
      rArm = 'M30,31 L' + (37 - clp * 0.4).toFixed(1) + ',35 L' + (32 + clp).toFixed(1) + ',31';
    } else if (currentPose === 'walk' || currentPose === 'sprint' || currentPose === 'moonwalk' || currentPose === 'scooter' || currentPose === 'skate') {
      var spdMul = currentPose === 'sprint' ? 19 : (currentPose === 'moonwalk' ? 10 : 13.5);
      walkPhase += dt * spdMul;
      var s = Math.sin(walkPhase);
      var c = Math.cos(walkPhase);
      bodyY = -Math.abs(c) * (currentPose === 'sprint' ? 4 : 2.5);
      tiltDeg = currentPose === 'sprint' ? 14 : (currentPose === 'moonwalk' ? -8 : 0);
      lLeg = 'M30,49 L' + (30 + s * 8) + ',60 L' + (30 + s * 11 - Math.max(0, -c) * 3) + ',70';
      rLeg = 'M30,49 L' + (30 - s * 8) + ',60 L' + (30 - s * 11 - Math.max(0, c) * 3) + ',70';
      lArm = 'M30,31 L' + (30 - s * 9) + ',39 L' + (30 - s * 12) + ',46';
      rArm = 'M30,31 L' + (30 + s * 9) + ',39 L' + (30 + s * 12) + ',46';
    } else if (currentPose === 'jump') {
      lLeg = 'M30,49 L23,57 L20,66';
      rLeg = 'M30,49 L37,57 L40,65';
      lArm = 'M30,31 L19,24 L15,18';
      rArm = 'M30,31 L41,24 L45,18';
      shadowOpacity = 0.35;
    } else if (currentPose === 'sit') {
      bodyY = 12;
      var dangle = Math.sin(t * 3.4) * 3;
      lLeg = 'M30,49 L37,53 L' + (37 + dangle) + ',65';
      rLeg = 'M30,49 L34,54 L' + (34 - dangle) + ',66';
      lArm = 'M30,31 L22,40 L25,48';
      rArm = 'M30,31 L39,40 L37,48';
      headTy = Math.sin(t * 1.8) * 1.2;
    } else if (currentPose === 'fishing') {
      bodyY = 12;
      lLeg = 'M30,49 L37,53 L39,65';
      rLeg = 'M30,49 L34,54 L35,66';
      lArm = 'M30,31 L23,39 L26,46';
      rArm = 'M30,31 L40,35 L46,32';
      var bob = Math.sin(t * 3) * 2;
      extraSvg = '<path d="M46,32 L58,20" stroke="var(--sm-ink)" stroke-width="2" stroke-linecap="round"/>' +
                 '<path d="M58,20 L58,' + (48 + bob).toFixed(1) + '" stroke="var(--sm-ink)" stroke-width="1" stroke-dasharray="2,2"/>' +
                 '<circle cx="58" cy="' + (50 + bob).toFixed(1) + '" r="2.2" fill="var(--sm-accent)"/>';
    } else if (currentPose === 'sleep') {
      bodyY = 13;
      lLeg = 'M30,49 L37,54 L36,65';
      rLeg = 'M30,49 L34,55 L33,66';
      lArm = 'M30,31 L24,41 L27,47';
      rArm = 'M30,31 L37,41 L34,47';
      headTy = 2.5 + Math.sin(t * 1.4) * 1.3;
      tiltDeg = 8;
    } else if (currentPose === 'sweep') {
      var sw = Math.sin(t * 10) * 6;
      tiltDeg = 10;
      lArm = 'M30,31 L35,38 L' + (39 + sw * 0.6) + ',44';
      rArm = 'M30,31 L39,41 L' + (42 + sw) + ',48';
      extraSvg = '<line x1="' + (38 + sw * 0.5).toFixed(1) + '" y1="36" x2="' + (45 + sw * 1.3).toFixed(1) + '" y2="69" stroke="var(--sm-ink)" stroke-width="2.2" stroke-linecap="round"/>' +
                 '<path d="M' + (41 + sw * 1.3).toFixed(1) + ',69 L' + (50 + sw * 1.3).toFixed(1) + ',69 L' + (48 + sw * 1.3).toFixed(1) + ',64 L' + (43 + sw * 1.3).toFixed(1) + ',64 Z" fill="var(--sm-gold)" stroke="var(--sm-ink)" stroke-width="1.4"/>';
    } else if (currentPose === 'juggle') {
      var j = t * 6.5;
      lArm = 'M30,31 L19,35 L15,' + (30 + Math.sin(j) * 4).toFixed(1);
      rArm = 'M30,31 L41,35 L45,' + (30 - Math.sin(j) * 4).toFixed(1);
      var b1x = 30 + Math.cos(j) * 14, b1y = 14 + Math.sin(j) * 10;
      var b2x = 30 + Math.cos(j + 2.1) * 14, b2y = 14 + Math.sin(j + 2.1) * 10;
      var b3x = 30 + Math.cos(j + 4.2) * 14, b3y = 14 + Math.sin(j + 4.2) * 10;
      extraSvg = '<circle cx="' + b1x.toFixed(1) + '" cy="' + b1y.toFixed(1) + '" r="2.7" fill="var(--sm-accent)"/>' +
                 '<circle cx="' + b2x.toFixed(1) + '" cy="' + b2y.toFixed(1) + '" r="2.7" fill="var(--sm-gold)"/>' +
                 '<circle cx="' + b3x.toFixed(1) + '" cy="' + b3y.toFixed(1) + '" r="2.7" fill="var(--sm-green)"/>';
    } else if (currentPose === 'weightlift') {
      var lift = (Math.sin(t * 4.5) + 1) * 0.5;
      var wy = 19 - lift * 12;
      var shake = lift > 0.7 ? Math.sin(t * 32) * 1.2 : 0;
      bodyY = 2 - lift * 2;
      headTx = shake;
      lArm = 'M30,31 L20,' + (wy + 8).toFixed(1) + ' L17,' + wy.toFixed(1);
      rArm = 'M30,31 L40,' + (wy + 8).toFixed(1) + ' L43,' + wy.toFixed(1);
      lLeg = 'M30,49 L23,59 L20,70';
      rLeg = 'M30,49 L37,59 L40,70';
      extraSvg = '<line x1="11" y1="' + wy.toFixed(1) + '" x2="49" y2="' + wy.toFixed(1) + '" stroke="var(--sm-ink)" stroke-width="2.4"/>' +
                 '<rect x="9" y="' + (wy - 4).toFixed(1) + '" width="5" height="8" rx="1.5" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.3"/>' +
                 '<rect x="46" y="' + (wy - 4).toFixed(1) + '" width="5" height="8" rx="1.5" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.3"/>';
    } else if (currentPose === 'megaphone') {
      var shout = Math.abs(Math.sin(t * 8)) * 2;
      bodyY = -shout;
      lArm = 'M30,31 L21,39 L19,47';
      rArm = 'M30,31 L39,28 L42,22';
      extraSvg = '<polygon points="41,21 53,15 53,27" fill="var(--sm-accent)" stroke="var(--sm-ink)" stroke-width="1.6" stroke-linejoin="round"/>' +
                 '<path d="M55,18 Q58,21 55,24" stroke="var(--sm-gold)" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    } else if (currentPose === 'camera') {
      tiltDeg = 4;
      lArm = 'M30,31 L36,30 L41,25';
      rArm = 'M30,31 L38,34 L42,27';
      var flashOn = Math.sin(t * 7) > 0.82;
      extraSvg = '<rect x="39" y="20" width="9" height="7" rx="1.5" fill="var(--sm-ink)"/>' +
                 '<circle cx="43.5" cy="23.5" r="1.8" fill="var(--sm-blue)"/>' +
                 (flashOn ? '<circle cx="48" cy="20" r="4.5" fill="var(--sm-gold)" opacity="0.85"/>' : '');
    } else if (currentPose === 'pushup') {
      var pu = (Math.sin(t * 5.5) + 1) * 0.5;
      var py = 60 - pu * 7;
      torsoPath = 'M18,' + (py + 2).toFixed(1) + ' L40,' + py.toFixed(1);
      scarfPath = 'M36,' + py.toFixed(1) + ' L40,' + (py + 5).toFixed(1);
      headTx = 14;
      headTy = py - 24;
      lArm = 'M38,' + py.toFixed(1) + ' L41,65 L42,70';
      rArm = 'M35,' + (py + 1).toFixed(1) + ' L37,65 L38,70';
      lLeg = 'M18,' + (py + 2).toFixed(1) + ' L12,67 L10,70';
      rLeg = 'M18,' + (py + 2).toFixed(1) + ' L14,67 L12,70';
    } else if (currentPose === 'handstand') {
      tiltDeg = 180;
      bodyY = -4 + Math.sin(t * 4) * 2;
      lArm = 'M30,31 L25,20 L23,12';
      rArm = 'M30,31 L35,20 L37,12';
      lLeg = 'M30,49 L25,60 L21,70';
      rLeg = 'M30,49 L35,60 L39,70';
    } else if (currentPose === 'dance') {
      var beat = Math.sin(t * 11.5);
      var bounce = Math.abs(Math.cos(t * 11.5)) * 4.5;
      bodyY = -bounce;
      tiltDeg = beat * 10;
      lArm = 'M30,31 L' + (20 + beat * 4) + ',26 L' + (15 + beat * 6) + ',18';
      rArm = 'M30,31 L' + (40 + beat * 4) + ',36 L' + (45 + beat * 6) + ',28';
      lLeg = 'M30,49 L' + (24 + beat * 3) + ',59 L' + (20 + beat * 4) + ',70';
      rLeg = 'M30,49 L' + (36 + beat * 3) + ',59 L' + (40 + beat * 4) + ',70';
    } else if (currentPose === 'cheer') {
      var hop = Math.abs(Math.sin(t * 9.5)) * 7;
      bodyY = -hop;
      var wave = Math.sin(t * 14) * 4;
      lArm = 'M30,31 L19,23 L' + (15 + wave) + ',14';
      rArm = 'M30,31 L41,23 L' + (45 - wave) + ',14';
      lLeg = 'M30,49 L24,59 L21,70';
      rLeg = 'M30,49 L36,59 L39,70';
      extraSvg = '<path d="M46,11 L48,14 L51,14 L49,16 L50,19 L46,17 L43,19 L44,16 L41,14 L45,14 Z" fill="var(--sm-gold)" stroke="var(--sm-ink)" stroke-width="1.4"/>';
    } else if (currentPose === 'point') {
      bodyY = Math.sin(t * 5) * 1.5;
      rArm = 'M30,31 L42,41 L47,53';
      lArm = 'M30,31 L20,38 L18,46';
      tiltDeg = 6;
    } else if (currentPose === 'inspect') {
      tiltDeg = 12;
      headTx = 2;
      rArm = 'M30,31 L39,24 L37,14';
      lArm = 'M30,31 L22,40 L20,48';
    } else if (currentPose === 'push') {
      var pushS = Math.sin(t * 8) * 2.5;
      tiltDeg = 20;
      bodyY = 2;
      lArm = 'M30,31 L40,34 L' + (47 + pushS) + ',35';
      rArm = 'M30,31 L41,38 L' + (48 + pushS) + ',39';
      lLeg = 'M30,49 L23,59 L18,70';
      rLeg = 'M30,49 L35,59 L38,70';
    } else if (currentPose === 'climb') {
      var cl = Math.sin(t * 9.5);
      bodyY = cl * 3;
      lArm = 'M30,31 L22,' + (26 + cl * 5) + ' L20,' + (18 + cl * 6);
      rArm = 'M30,31 L38,' + (26 - cl * 5) + ' L40,' + (18 - cl * 6);
      lLeg = 'M30,49 L25,' + (58 - cl * 4) + ' L23,' + (67 - cl * 5);
      rLeg = 'M30,49 L35,' + (58 + cl * 4) + ' L37,' + (67 + cl * 5);
      shadowOpacity = 0.2;
    } else if (currentPose === 'listen') {
      rArm = 'M30,31 L40,24 L37,16';
      lArm = 'M30,31 L21,39 L19,47';
      tiltDeg = -7;
    } else if (currentPose === 'peek') {
      tiltDeg = 18;
      bodyY = 4 + Math.sin(t * 2.5) * 1.5;
      rArm = 'M30,31 L39,27 L42,20';
      shadowOpacity = 0.25;
    } else if (currentPose === 'surprised') {
      bodyY = -Math.abs(Math.sin(t * 10)) * 4;
      lArm = 'M30,31 L19,25 L16,19';
      rArm = 'M30,31 L41,25 L44,19';
    } else if (currentPose === 'flip') {
      var p = Math.min(1, Math.max(0, 1 - (poseUntil - now) / 650));
      tiltDeg = p * 360;
      bodyY = -Math.sin(p * Math.PI) * 26;
      lLeg = 'M30,49 L24,56 L22,63';
      rLeg = 'M30,49 L36,56 L38,63';
      lArm = 'M30,31 L18,24 L14,18';
      rArm = 'M30,31 L42,24 L46,18';
      shadowOpacity = 0.2;
    } else {
      bodyY = Math.sin(t * 2.8) * 1.3;
      headTy = Math.sin(t * 2.8 - 0.5) * 0.9;
      var wv = Math.sin(t * 4.2) * 3;
      rArm = 'M30,31 L40,37 L' + (43 + wv) + ',44';
    }

    legL.setAttribute('d', lLeg);
    legR.setAttribute('d', rLeg);
    armL.setAttribute('d', lArm);
    armR.setAttribute('d', rArm);
    torso.setAttribute('d', torsoPath);
    scarf.setAttribute('d', scarfPath);

    if (propsExtra._lastSvg !== extraSvg) {
      propsExtra.innerHTML = extraSvg;
      propsExtra._lastSvg = extraSvg;
    }

    updateFace(faceGrp, currentPose);
    headGrp.setAttribute('transform', 'translate(' + headTx.toFixed(1) + ',' + headTy.toFixed(1) + ')');
    bodyGrp.setAttribute('transform',
      'translate(30,42) scale(' + (facing * scaleAll).toFixed(2) + ',' + scaleAll.toFixed(2) + ') rotate(' + tiltDeg.toFixed(1) + ') translate(-30,' + (-42 + bodyY).toFixed(1) + ')'
    );
    shadow.style.opacity = String(shadowOpacity);
  }

  function tick(now) {
    if (!enabled) return;
    if (!lastFrameTime) lastFrameTime = now;
    var dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (!nextBlinkAt) nextBlinkAt = now + 2400;
    if (now >= nextBlinkAt) {
      isBlinking = true;
      nextBlinkAt = now + 2200 + Math.random() * 2200;
      setTimeout(function () { isBlinking = false; }, 130);
    }

    if (!isDragging) {
      if (jumpArc.active) {
        var p = Math.min(1, (now - jumpArc.startTime) / jumpArc.duration);
        var ease = jumpArc.isFly ? (0.5 - 0.5 * Math.cos(p * Math.PI)) : (1 - Math.pow(1 - p, 2));
        pos.x = jumpArc.startX + (jumpArc.endX - jumpArc.startX) * ease;
        var baseY = jumpArc.startY + (jumpArc.endY - jumpArc.startY) * ease;
        var arcHeight = jumpArc.isFly
          ? (jumpArc.flyStyle === 'fly-balloon' ? 110 : 88)
          : Math.max(26, Math.min(68, Math.abs(jumpArc.endX - jumpArc.startX) * 0.22 + 24));
        var waveY = jumpArc.flyStyle === 'fly-jet' ? Math.sin(p * Math.PI * 3) * 10 : 0;
        pos.y = Math.max(20, baseY - Math.sin(p * Math.PI) * arcHeight + waveY);
        if (p >= 1) {
          jumpArc.active = false;
          jumpArc.isFly = false;
          pos.x = jumpArc.endX;
          pos.y = jumpArc.endY;
          target.x = pos.x;
          target.y = pos.y;
          currentPose = jumpArc.afterPose || 'idle';
          notifyHost(currentPose);
        }
      } else {
        var dx = target.x - pos.x;
        var dy = target.y - pos.y;
        var dist = Math.hypot(dx, dy);
        if (dist > 1.5) {
          var speed = (currentPose === 'scooter' ? 240 : (currentPose === 'skate' ? 210 : (currentPose === 'sprint' ? 210 : (currentPose === 'moonwalk' ? 105 : 145)))) * dt;
          if (speed >= dist) {
            pos.x = target.x;
            pos.y = target.y;
            currentPose = jumpArc.afterPose || 'idle';
          } else {
            pos.x += (dx / dist) * speed;
            pos.y += (dy / dist) * speed;
          }
        } else if (currentPose === 'walk' || currentPose === 'sprint' || currentPose === 'moonwalk' || currentPose === 'scooter' || currentPose === 'skate') {
          currentPose = jumpArc.afterPose || 'idle';
        }
      }

      if (poseUntil && now >= poseUntil && currentPose !== 'walk' && currentPose !== 'sprint' && currentPose !== 'moonwalk' && currentPose !== 'scooter' && currentPose !== 'skate' && currentPose !== 'jump' && !jumpArc.isFly) {
        currentPose = 'idle';
        poseUntil = 0;
      }

      if (now >= nextAutoActionAt && currentPose === 'idle' && !jumpArc.active) {
        pickNextAutoAction();
        nextAutoActionAt = now + (patrolQueue.length ? 2000 : (4500 + Math.random() * 4000));
      }
    }

    if (actorEl) {
      if (document.body && document.body.classList.contains('has-ps-deck') && !isDragging) {
        var liveMinY = 24;
        var liveMaxY = window.innerHeight - ACTOR_H - 12;
        var stripEl = document.querySelector('.live-ios-dealer-strip, .ios-dealer-strip');
        if (stripEl) {
          var sRect = stripEl.getBoundingClientRect();
          if (sRect.bottom > 0) liveMinY = Math.round(sRect.bottom + 14);
        }
        ['honda-ios-chat-toast', 'honda-ios-reply-toast'].forEach(function (tid) {
          var te = document.getElementById(tid);
          if (te && te.classList.contains('is-visible')) {
            var tr = te.getBoundingClientRect();
            if (tr.height > 10 && tr.bottom > 0) liveMinY = Math.max(liveMinY, Math.round(tr.bottom + 10));
          }
        });
        var deckElLive = document.getElementById('honda-ps-deck');
        if (deckElLive) {
          var dRect = deckElLive.getBoundingClientRect();
          if (dRect.top > 0) liveMaxY = Math.round(dRect.top - ACTOR_H - 36);
        }
        var afkElLive = document.getElementById('honda-afk-banner');
        if (afkElLive && afkElLive.classList.contains('is-on')) {
          var aRect = afkElLive.getBoundingClientRect();
          if (aRect.top > 0) liveMaxY = Math.min(liveMaxY, Math.round(aRect.top - ACTOR_H - 14));
        }
        if (liveMaxY < liveMinY) liveMaxY = liveMinY;
        if (pos.y < liveMinY) pos.y = liveMinY;
        if (pos.y > liveMaxY) pos.y = liveMaxY;
        var bEl = document.getElementById('honda-stickman-bubble');
        if (bEl) {
          var stackElLive = document.querySelector('.main .stack');
          var topLimitLive = stackElLive ? stackElLive.getBoundingClientRect().bottom : 0;
          var botLimitLive = afkElLive && afkElLive.classList.contains('is-on') ? afkElLive.getBoundingClientRect().top : (deckElLive ? deckElLive.getBoundingClientRect().top : window.innerHeight);
          if (pos.y - 38 < topLimitLive && pos.y + ACTOR_H + 34 <= botLimitLive) {
            bEl.classList.add('is-below');
          } else if (pos.y + ACTOR_H + 30 > botLimitLive) {
            bEl.classList.remove('is-below');
          }
        }
      }
      actorEl.style.transform = 'translate3d(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px,0)';
    }
    if (dogEl && dogChase.active) {
      if (now >= dogChase.until) {
        dogChase.active = false;
        dogEl.classList.remove('is-chasing');
      } else {
        var dFacing = facing >= 0 ? 1 : -1;
        var dogX = pos.x - dFacing * 36;
        var dogY = pos.y + (ACTOR_H - 24) + Math.sin(now * 0.025) * 2.5;
        dogEl.style.transform = 'translate3d(' + dogX.toFixed(1) + 'px,' + dogY.toFixed(1) + 'px,0) scaleX(' + dFacing + ')';
        var dl = dogEl.querySelector('#smDogLegL');
        var dr = dogEl.querySelector('#smDogLegR');
        var paw = Math.sin(now * 0.03) * 4;
        if (dl) dl.setAttribute('d', 'M12,22 L' + (9 + paw).toFixed(1) + ',28');
        if (dr) dr.setAttribute('d', 'M23,22 L' + (27 - paw).toFixed(1) + ',28');
      }
    }
    renderPose(now, dt);
    requestAnimationFrame(tick);
  }

  function bindPointerEvents() {
    if (!actorEl) return;

    actorEl.addEventListener('pointerdown', function (e) {
      if (!enabled) return;
      e.stopPropagation();
      lastInteractionAt = performance.now();
      setDimensionBehind(false);
      isDragging = true;
      dragMoved = false;
      jumpArc.active = false;
      jumpArc.isFly = false;
      patrolQueue = [];
      dragStartPos.x = e.clientX;
      dragStartPos.y = e.clientY;
      dragOffset.x = e.clientX - pos.x;
      dragOffset.y = e.clientY - pos.y;
      actorEl.classList.add('is-dragging');
      if (actorEl.setPointerCapture) actorEl.setPointerCapture(e.pointerId);
    });

    actorEl.addEventListener('pointermove', function (e) {
      if (!isDragging) return;
      if (Math.hypot(e.clientX - dragStartPos.x, e.clientY - dragStartPos.y) > 6) {
        if (!dragMoved) { showBubble('Weee!', 1100); notifyHost('drag-start'); }
        dragMoved = true;
      }
      var clamped = clampPointToViewport(e.clientX - dragOffset.x, e.clientY - dragOffset.y);
      pos.x = clamped.x;
      pos.y = clamped.y;
      target.x = pos.x;
      target.y = pos.y;
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      actorEl.classList.remove('is-dragging');
      if (actorEl.releasePointerCapture && e && e.pointerId != null) {
        try { actorEl.releasePointerCapture(e.pointerId); } catch (err) {}
      }

      if (!dragMoved) {
        var now = performance.now();
        var isDoubleTap = (now - lastTapAt) < 380;
        lastTapAt = now;

        if (isDoubleTap) {
          setPose('dance', 2600);
          spawnConfetti(14);
          showBubble('Party time!', 1900);
          if (typeof window.triggerHondaAssistant === 'function') {
            window.triggerHondaAssistant('tada', 1800);
          }
        } else {
          var actions = [
            { pose: 'salute', msg: 'Siap bantu!', host: 'happy', confetti: false },
            { pose: 'cheer', msg: 'Cek promo yuk!', host: 'tada', confetti: false },
            { pose: 'clap', msg: 'Mantap Kak!', host: 'happy', confetti: false },
            { pose: 'megaphone', msg: 'Tanya DP aja!', host: 'promo', confetti: false },
            { pose: 'scooter', msg: 'Gas Honda!', host: 'happy', confetti: false, scooter: true }
          ];
          var act = actions[Math.floor(Math.random() * actions.length)];
          if (act.fly) {
            setDimensionBehind(false);
            var anchors = getLayoutAnchors();
            var ks = Object.keys(anchors).filter(function (k) { return k !== 'island'; });
            var dest = ks.length ? ks[Math.floor(Math.random() * ks.length)] : 'result';
            moveToSpot(getSpotOnAnchor(dest, 0.3 + Math.random() * 0.4, 'top'), 'cheer', 1400, 'fly-jet');
          } else if (act.scooter) {
            setDimensionBehind(false);
            moveToSpot(pickFarScooterSpot(), 'cheer', 1200, 'scooter');
          } else if (act.portal) {
            var anchorsP = getLayoutAnchors();
            var ksP = Object.keys(anchorsP).filter(function (k) { return k !== 'island'; });
            var destP = ksP.length ? ksP[Math.floor(Math.random() * ksP.length)] : 'result';
            var goB = !isBehindLayout;
            var spP = getSpotOnAnchor(destP, 0.25 + Math.random() * 0.5, goB ? 'peek-left' : 'top');
            spP.behind = goB;
            triggerDimensionWarp(spP, goB ? 'Tembus layout!' : 'Muncul lagi!');
          } else {
            setDimensionBehind(false);
            setPose(act.pose, act.pose === 'flip' ? 650 : 2100);
            if (act.shoot) fireScreenShots();
          }
          showBubble(act.msg, 1800);
          if (act.confetti) spawnConfetti(9);
          if (typeof window.triggerHondaAssistant === 'function') {
            window.triggerHondaAssistant(act.host, 1500);
          }
        }
        nextAutoActionAt = now + 2200;
        return;
      }

      var anchors = getLayoutAnchors();
      var bestKey = currentAnchorKey;
      var bestDist = Infinity;
      var cx = pos.x + ACTOR_W / 2;
      var cy = pos.y + ACTOR_H;
      Object.keys(anchors).forEach(function (k) {
        var r = anchors[k];
        var d = Math.hypot(cx - (r.left + r.width / 2), cy - r.top);
        if (d < bestDist) { bestDist = d; bestKey = k; }
      });
      var rBest = anchors[bestKey];
      var ratio = rBest && rBest.width > ACTOR_W ? Math.max(0.05, Math.min(0.95, (pos.x - rBest.left) / (rBest.width - ACTOR_W))) : 0.5;
      moveToSpot(getSpotOnAnchor(bestKey, ratio, 'top'), 'cheer', 1600);
      showBubble('Hup!', 1000);
    }

    actorEl.addEventListener('pointerup', endDrag);
    actorEl.addEventListener('pointercancel', endDrag);
  }

  function bindSimulatorHooks() {
    window.addEventListener('honda:live-chat', function (ev) {
      var detail = (ev && ev.detail) || {};
      var shortMotor = String(detail.motorName || '').replace(/^New |^All New /i, '').split(' ').slice(0, 2).join(' ');
      var text = shortMotor ? ('Cek ' + shortMotor + '!') : 'Simulasi baru!';
      var useFly = Math.random() < 0.35;
      triggerReaction(Math.random() < 0.5 ? 'cheer' : 'megaphone', text, (window.innerHeight > window.innerWidth && getLayoutAnchors().footer) ? 'footer' : 'result', 2100, false, useFly ? 'fly-jet' : null);
    });

    var lastGreetReactAt = 0;
    window.addEventListener('honda:live-info', function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.topic === 'wa' || d.topic === 'alamat') {
        triggerReaction('point', 'Cek strip bawah!', 'result', 2600, false);
      } else if (d.topic === 'syarat') {
        triggerReaction('salute', 'KTP & KK aja!', 'result', 2600, false);
      } else if (d.topic === 'promo') {
        triggerReaction('megaphone', 'Cek Promo!', 'result', 2500, true);
      } else if (d.topic === 'greet') {
        var now = Date.now();
        if (now - lastGreetReactAt >= 5000) {
          lastGreetReactAt = now;
          triggerReaction('clap', 'Halo Kak!', null, 2000, false);
        }
      }
    });

    window.addEventListener('honda:host-poke', function () {
      var replies = ['Iya Bos!', 'Siap komandan!', 'Hadir!', 'Ada apa Bos?'];
      var txt = replies[Math.floor(Math.random() * replies.length)];
      triggerReaction('salute', txt, 'island', 1800, true, 'fly-jet');
    });

    window.addEventListener('honda:assistant-reaction', function (ev) {
      var detail = (ev && ev.detail) || {};
      var mode = detail.mode;
      if (mode === 'promo') {
        triggerReaction('megaphone', 'Promo aktif!', 'result', 2500, true);
      } else if (mode === 'listening') {
        triggerReaction('listen', 'Dengerin...', 'result', 2400, false);
      } else if (mode === 'tada' || mode === 'happy') {
        triggerReaction('dance', 'Mantap!', null, 1900, true);
      } else if (mode === 'surprised') {
        triggerReaction('surprised', 'Wah!', null, 1600, false);
      }
    });

    var dpSlider = document.getElementById('dpSlider');
    if (dpSlider) {
      dpSlider.addEventListener('input', function () {
        lastInteractionAt = performance.now();
        moveToSpot(getSliderThumbSpot('dpSlider', 'dp'), 'push', 1300);
      });
    }

    var cicilanSlider = document.getElementById('cicilanSlider');
    if (cicilanSlider) {
      cicilanSlider.addEventListener('input', function () {
        lastInteractionAt = performance.now();
        moveToSpot(getSliderThumbSpot('cicilanSlider', 'cicilan'), 'push', 1300);
      });
    }

    var tenorChips = document.getElementById('tenorChips');
    if (tenorChips) {
      tenorChips.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.tenor-chip')) {
          setTimeout(function () {
            triggerReaction('cheer', 'Tenor pas!', 'tenor-chip', 1600, true);
          }, 40);
        }
      });
    }

    var pickerBtn = document.getElementById('openPicker');
    if (pickerBtn) {
      pickerBtn.addEventListener('click', function () {
        triggerReaction('camera', 'Cekrek!', 'picker', 1600, false);
      });
    }

    function realignToCurrentAnchor() {
      if (isDragging || jumpArc.active) return;
      var spot = getSpotOnAnchor(currentAnchorKey, 0.25, currentAnchorSide);
      pos.x = spot.x;
      pos.y = spot.y;
      target.x = spot.x;
      target.y = spot.y;
    }

    window.addEventListener('resize', function () { setTimeout(realignToCurrentAnchor, 120); });
    window.addEventListener('orientationchange', function () { setTimeout(realignToCurrentAnchor, 260); });
    window.addEventListener('honda:live-chat', function () { setTimeout(realignToCurrentAnchor, 180); });
  }

  function boot() {
    injectStyles();
    createDOM();
    bindSimulatorHooks();

    setTimeout(function () {
      var initialSpot = getEmptySpaceSpot(0.18);
      pos.x = initialSpot.x;
      pos.y = initialSpot.y;
      target.x = initialSpot.x;
      target.y = initialSpot.y;
      currentAnchorKey = initialSpot.key;
      lastInteractionAt = performance.now();
      nextAutoActionAt = lastInteractionAt + 3200;
      showBubble('Siap nemenin live!', 2200);
      requestAnimationFrame(tick);
    }, 350);
  }

  window.StickmanBuddy = {
    setEnabled: function (v) {
      enabled = !!v;
      var layer = document.getElementById('honda-stickman-layer');
      if (layer) layer.style.display = enabled ? 'block' : 'none';
      if (enabled) {
        lastFrameTime = 0;
        requestAnimationFrame(tick);
      }
    },
    react: function (pose, text, anchorKey, confetti) {
      triggerReaction(pose || 'cheer', text || '', anchorKey || null, 2000, !!confetti);
    },
    goTo: function (anchorKey, fly) {
      moveToSpot(getSpotOnAnchor(anchorKey || 'result', 0.3, 'top'), 'idle', 2000, fly ? 'fly-jet' : null);
    },
    getState: function () {
      return {
        enabled: enabled,
        x: pos.x,
        y: pos.y,
        centerX: pos.x + ACTOR_W / 2,
        centerY: pos.y + ACTOR_H / 2,
        pose: currentPose,
        anchorKey: currentAnchorKey,
        isDragging: isDragging
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // v149: Host stickman ekspresif & variatif mengikuti gaya ngomong asisten AFK
  var afkActs = ['wave', 'cheer', 'nod', 'dance', 'think', 'jump'];
  var afkIdx = 0;
  var afkLines = ['Cek ini kak!', 'Siap bantu!', 'Gas Honda!', 'Mantap nih!', 'Tanya aja ya!'];
  window.addEventListener('honda:afk-speak', function (ev) {
    try {
      var txt = String((ev && ev.detail && ev.detail.text) || '').toLowerCase();
      var act = afkActs[afkIdx % afkActs.length];
      var say = afkLines[afkIdx % afkLines.length];
      afkIdx++;
      if (/bio|wa|chat|pesan|hubungi/.test(txt)) { act = 'point'; say = 'Link di bio!'; }
      else if (/promo|diskon|hemat|subsidi/.test(txt)) { act = 'cheer'; say = 'Ada promo!'; }
      else if (/cicil|dp|tenor|angsur/.test(txt)) { act = 'nod'; say = 'Cek cicilan!'; }
      else if (/inden|ready|stok/.test(txt)) { act = 'think'; say = 'Cek stok!'; }
      if (typeof triggerAction === 'function') triggerAction(act);
      if (typeof showBubble === 'function') showBubble(say, 2100);
    } catch (e) {}
  });
  window.addEventListener('honda:virtual-host', function (ev) {
    try {
      var st = ev && ev.detail && ev.detail.state;
      if (st === 'reading') { if (typeof triggerAction === 'function') triggerAction('think'); }
      else if (st === 'promo') { if (typeof triggerAction === 'function') triggerAction('cheer'); }
      else if (st === 'simulating') { if (typeof triggerAction === 'function') triggerAction('nod'); }
      else if (st === 'happy' || st === 'tada') { if (typeof triggerAction === 'function') triggerAction('dance'); }
    } catch (e) {}
  });
})();
