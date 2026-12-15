/* =========================================================
   stickman-buddy.js — Pendamping Virtual Host Interaktif
   Berjalan, duduk, melompat, dan bereaksi di atas layout simulasi
   ========================================================= */
(function () {
  'use strict';

  var enabled = true;
  var actorEl = null;
  var svgEl = null;
  var bubbleEl = null;
  var bubbleTimer = null;

  var pos = { x: 120, y: 120 };
  var target = { x: 120, y: 120 };
  var jumpArc = { active: false, startX: 0, startY: 0, endX: 0, endY: 0, startTime: 0, duration: 520 };

  var currentAnchorKey = 'result';
  var currentAnchorSide = 'top'; // 'top' | 'peek-left' | 'peek-right'
  var currentPose = 'idle';      // 'idle' | 'walk' | 'sit' | 'jump' | 'cheer' | 'point' | 'listen' | 'peek' | 'flip'
  var facing = 1;                // 1 = right, -1 = left
  var poseUntil = 0;
  var nextAutoActionAt = 0;
  var walkPhase = 0;
  var lastFrameTime = 0;
  var isDragging = false;
  var dragOffset = { x: 0, y: 0 };
  var dragMoved = false;
  var dragStartPos = { x: 0, y: 0 };

  var ACTOR_W = 46;
  var ACTOR_H = 58;

  function injectStyles() {
    if (document.getElementById('honda-stickman-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-stickman-styles';
    style.textContent = [
      ':root {',
      '  --sm-ink: #18181B;',
      '  --sm-fill: #FFFFFF;',
      '  --sm-accent: #E60012;',
      '  --sm-bubble-bg: rgba(24, 24, 27, 0.92);',
      '  --sm-bubble-fg: #FFFFFF;',
      '}',
      ':root[data-theme="dark"] {',
      '  --sm-ink: #F4F4F5;',
      '  --sm-fill: #18181B;',
      '  --sm-accent: #FF453A;',
      '  --sm-bubble-bg: rgba(255, 255, 255, 0.94);',
      '  --sm-bubble-fg: #111113;',
      '}',
      '#honda-stickman-layer {',
      '  position: fixed; inset: 0; z-index: 2147483641;',
      '  pointer-events: none; overflow: hidden;',
      '}',
      '#honda-stickman-actor {',
      '  position: fixed; left: 0; top: 0;',
      '  width: 46px; height: 58px;',
      '  pointer-events: auto; cursor: grab;',
      '  touch-action: none; user-select: none; -webkit-user-select: none;',
      '  will-change: transform;',
      '  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.18));',
      '}',
      '#honda-stickman-actor.is-dragging { cursor: grabbing; filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.28)); }',
      '#honda-stickman-svg { width: 100%; height: 100%; overflow: visible; display: block; }',
      '.sm-limb { stroke: var(--sm-ink); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; fill: none; }',
      '.sm-head { fill: var(--sm-fill); stroke: var(--sm-ink); stroke-width: 3.2; }',
      '.sm-eye { fill: var(--sm-ink); }',
      '.sm-scarf { stroke: var(--sm-accent); stroke-width: 3.6; stroke-linecap: round; fill: none; }',
      '.sm-cap { fill: var(--sm-accent); stroke: var(--sm-ink); stroke-width: 2.2; stroke-linejoin: round; }',
      '.sm-shadow { fill: rgba(0, 0, 0, 0.16); transition: opacity 0.2s ease; }',
      '#honda-stickman-bubble {',
      '  position: absolute; bottom: calc(100% + 4px); left: 50%;',
      '  transform: translateX(-50%) translateY(4px) scale(0.85);',
      '  background: var(--sm-bubble-bg); color: var(--sm-bubble-fg);',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-size: 10.5px; font-weight: 700; line-height: 1.2;',
      '  padding: 5px 9px; border-radius: 999px; white-space: nowrap;',
      '  box-shadow: 0 4px 12px rgba(0,0,0,0.2);',
      '  opacity: 0; pointer-events: none;',
      '  transition: opacity 0.2s ease, transform 0.24s cubic-bezier(.34,1.56,.64,1);',
      '}',
      '#honda-stickman-bubble.is-visible {',
      '  opacity: 1; transform: translateX(-50%) translateY(0) scale(1);',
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
    actor.title = 'Teman Virtual Host (Klik atau geser!)';

    var bubble = document.createElement('div');
    bubble.id = 'honda-stickman-bubble';
    actor.appendChild(bubble);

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
      '  <path id="smScarf" class="sm-scarf" d="M25,29 Q30,32 35,29 M32,30 L37,37"/>',
      '  <path id="smArmL" class="sm-limb" d="M30,31 L20,39 L17,47"/>',
      '  <path id="smArmR" class="sm-limb" d="M30,31 L40,39 L43,47"/>',
      '  <g id="smHeadGroup">',
      '    <circle id="smHead" class="sm-head" cx="30" cy="17" r="9.5"/>',
      '    <path id="smCap" class="sm-cap" d="M21,13 Q30,4 39,13 L43,14 L20,14 Z"/>',
      '    <circle id="smEyeL" class="sm-eye" cx="27.5" cy="17.5" r="1.4"/>',
      '    <circle id="smEyeR" class="sm-eye" cx="33" cy="17.5" r="1.4"/>',
      '  </g>',
      '</g>'
    ].join('');
    actor.appendChild(svg);
    layer.appendChild(actor);
    (document.body || document.documentElement).appendChild(layer);

    actorEl = actor;
    svgEl = svg;
    bubbleEl = bubble;

    bindPointerEvents();
  }

  function showBubble(text, ms) {
    if (!bubbleEl || !text) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add('is-visible');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      if (bubbleEl) bubbleEl.classList.remove('is-visible');
    }, ms || 2100);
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
    return {
      x: Math.max(6, Math.min(vw - ACTOR_W - 6, x)),
      y: Math.max(26, Math.min(vh - ACTOR_H - 4, y))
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
      px = r.left - ACTOR_W * 0.55;
      py = r.top + Math.min(28, r.height * 0.3);
    } else if (s === 'peek-right') {
      px = r.right - ACTOR_W * 0.45;
      py = r.top + Math.min(28, r.height * 0.3);
    } else {
      var rx = typeof ratioX === 'number' ? ratioX : 0.25;
      px = r.left + 12 + Math.max(0, r.width - ACTOR_W - 24) * rx;
      // Berdiri tepat di atas tepi atas kartu (kaki menyentuh border kartu)
      py = r.top - ACTOR_H + 5;
    }
    var clamped = clampPointToViewport(px, py);
    return { x: clamped.x, y: clamped.y, key: key, side: s };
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

  function moveToSpot(spot, mode, durationMs) {
    if (!spot) return;
    var dx = spot.x - pos.x;
    var dy = spot.y - pos.y;
    var dist = Math.hypot(dx, dy);

    if (Math.abs(dx) > 4) facing = dx > 0 ? 1 : -1;
    currentAnchorKey = spot.key || currentAnchorKey;
    currentAnchorSide = spot.side || 'top';

    if (dist < 4) {
      target.x = spot.x;
      target.y = spot.y;
      if (mode) setPose(mode, durationMs);
      return;
    }

    // Jika berbeda kartu atau jarak jauh -> melompat melengkung!
    if (Math.abs(dy) > 22 || dist > 140) {
      jumpArc.active = true;
      jumpArc.startX = pos.x;
      jumpArc.startY = pos.y;
      jumpArc.endX = spot.x;
      jumpArc.endY = spot.y;
      jumpArc.startTime = performance.now();
      jumpArc.duration = Math.min(680, Math.max(360, dist * 1.15));
      currentPose = 'jump';
      poseUntil = jumpArc.startTime + jumpArc.duration + (durationMs || 1400);
      jumpArc.afterPose = mode || 'idle';
    } else {
      jumpArc.active = false;
      target.x = spot.x;
      target.y = spot.y;
      currentPose = 'walk';
      poseUntil = performance.now() + (durationMs || 1500);
      jumpArc.afterPose = mode || 'idle';
    }
  }

  function setPose(pose, durationMs) {
    currentPose = pose || 'idle';
    poseUntil = durationMs ? (performance.now() + durationMs) : 0;
  }

  function triggerReaction(pose, bubbleText, anchorKey, durationMs) {
    if (!enabled) return;
    var spot = null;
    if (anchorKey === 'tenor-chip') spot = getActiveTenorSpot();
    else if (anchorKey === 'dp-thumb') spot = getSliderThumbSpot('dpSlider', 'dp');
    else if (anchorKey === 'cicilan-thumb') spot = getSliderThumbSpot('cicilanSlider', 'cicilan');
    else if (anchorKey) spot = getSpotOnAnchor(anchorKey, 0.25 + Math.random() * 0.5, 'top');

    if (spot) moveToSpot(spot, pose, durationMs || 1900);
    else setPose(pose, durationMs || 1900);

    if (bubbleText) showBubble(bubbleText, durationMs || 2100);
  }

  function pickNextAutoAction() {
    var anchors = getLayoutAnchors();
    var keys = Object.keys(anchors).filter(function (k) { return k !== 'island'; });
    if (!keys.length) return;

    var roll = Math.random();
    if (roll < 0.34 && anchors[currentAnchorKey]) {
      // Jalan santai di kartu saat ini
      var rx = 0.1 + Math.random() * 0.8;
      moveToSpot(getSpotOnAnchor(currentAnchorKey, rx, 'top'), Math.random() < 0.5 ? 'sit' : 'idle', 2400);
    } else if (roll < 0.58) {
      // Duduk santai menjuntai kaki
      setPose('sit', 3400);
    } else if (roll < 0.72 && (anchors.result || anchors.picker)) {
      // Ngintip dari pinggir kartu
      var peekKey = anchors.result ? 'result' : 'picker';
      var side = Math.random() < 0.5 ? 'peek-left' : 'peek-right';
      facing = side === 'peek-left' ? 1 : -1;
      moveToSpot(getSpotOnAnchor(peekKey, 0, side), 'peek', 2600);
    } else if (roll < 0.86 && anchors.island) {
      // Mampir menyapa Virtual Host (Dynamic Island)
      moveToSpot(getSpotOnAnchor('island', 0.1, 'top'), 'cheer', 2000);
      if (typeof window.triggerHondaAssistant === 'function') {
        window.triggerHondaAssistant('happy', 1500);
      }
    } else {
      // Melompat ke kartu acak lain
      var nextKey = keys[Math.floor(Math.random() * keys.length)];
      moveToSpot(getSpotOnAnchor(nextKey, 0.2 + Math.random() * 0.6, 'top'), Math.random() < 0.45 ? 'sit' : 'idle', 2500);
    }
  }

  function renderPose(now, dt) {
    if (!svgEl || !actorEl) return;

    var legL = svgEl.getElementById('smLegL');
    var legR = svgEl.getElementById('smLegR');
    var armL = svgEl.getElementById('smArmL');
    var armR = svgEl.getElementById('smArmR');
    var torso = svgEl.getElementById('smTorso');
    var scarf = svgEl.getElementById('smScarf');
    var headGrp = svgEl.getElementById('smHeadGroup');
    var bodyGrp = svgEl.getElementById('smBodyGroup');
    var shadow = svgEl.getElementById('smShadow');

    var t = now / 1000;
    var bodyY = 0;
    var tiltDeg = 0;
    var shadowOpacity = 1;

    // Default neutral coordinates
    var lLeg = 'M30,49 L25,60 L22,70';
    var rLeg = 'M30,49 L35,60 L38,70';
    var lArm = 'M30,31 L20,39 L17,47';
    var rArm = 'M30,31 L40,39 L43,47';
    var headTx = 0, headTy = 0;

    if (isDragging) {
      var swing = Math.sin(t * 14) * 5;
      lLeg = 'M30,49 L' + (25 + swing) + ',60 L' + (23 + swing * 1.4) + ',71';
      rLeg = 'M30,49 L' + (35 - swing) + ',60 L' + (37 - swing * 1.4) + ',71';
      lArm = 'M30,31 L18,24 L14,17';
      rArm = 'M30,31 L42,24 L46,17';
      shadowOpacity = 0;
    } else if (currentPose === 'walk') {
      walkPhase += dt * 13;
      var s = Math.sin(walkPhase);
      var c = Math.cos(walkPhase);
      bodyY = -Math.abs(c) * 2.5;
      lLeg = 'M30,49 L' + (30 + s * 7) + ',60 L' + (30 + s * 10 - Math.max(0, -c) * 3) + ',70';
      rLeg = 'M30,49 L' + (30 - s * 7) + ',60 L' + (30 - s * 10 - Math.max(0, c) * 3) + ',70';
      lArm = 'M30,31 L' + (30 - s * 8) + ',39 L' + (30 - s * 11) + ',46';
      rArm = 'M30,31 L' + (30 + s * 8) + ',39 L' + (30 + s * 11) + ',46';
    } else if (currentPose === 'jump') {
      lLeg = 'M30,49 L23,57 L20,66';
      rLeg = 'M30,49 L37,57 L40,65';
      lArm = 'M30,31 L19,24 L15,18';
      rArm = 'M30,31 L41,24 L45,18';
      shadowOpacity = 0.35;
    } else if (currentPose === 'sit') {
      bodyY = 12;
      var dangle = Math.sin(t * 3.2) * 3;
      lLeg = 'M30,49 L37,53 L' + (37 + dangle) + ',65';
      rLeg = 'M30,49 L34,54 L' + (34 - dangle) + ',66';
      lArm = 'M30,31 L22,40 L25,48';
      rArm = 'M30,31 L39,40 L37,48';
      headTy = Math.sin(t * 1.8) * 1.2;
    } else if (currentPose === 'cheer') {
      var hop = Math.abs(Math.sin(t * 9)) * 7;
      bodyY = -hop;
      var wave = Math.sin(t * 14) * 4;
      lArm = 'M30,31 L19,23 L' + (15 + wave) + ',14';
      rArm = 'M30,31 L41,23 L' + (45 - wave) + ',14';
      lLeg = 'M30,49 L24,59 L21,70';
      rLeg = 'M30,49 L36,59 L39,70';
    } else if (currentPose === 'point') {
      bodyY = Math.sin(t * 5) * 1.5;
      rArm = 'M30,31 L42,41 L47,53';
      lArm = 'M30,31 L20,38 L18,46';
      tiltDeg = 6;
    } else if (currentPose === 'listen') {
      rArm = 'M30,31 L40,24 L37,16';
      lArm = 'M30,31 L21,39 L19,47';
      tiltDeg = -7;
    } else if (currentPose === 'peek') {
      tiltDeg = 18;
      bodyY = 4 + Math.sin(t * 2.5) * 1.5;
      rArm = 'M30,31 L39,27 L42,20';
      shadowOpacity = 0.25;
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
      // Idle breathing & subtle wave
      bodyY = Math.sin(t * 2.4) * 1.2;
      headTy = Math.sin(t * 2.4 - 0.5) * 0.8;
      var wv = Math.sin(t * 3.5) * 2.5;
      rArm = 'M30,31 L40,37 L' + (43 + wv) + ',44';
    }

    legL.setAttribute('d', lLeg);
    legR.setAttribute('d', rLeg);
    armL.setAttribute('d', lArm);
    armR.setAttribute('d', rArm);
    torso.setAttribute('d', 'M30,27 L30,49');
    scarf.setAttribute('d', 'M25,29 Q30,32 35,29 M32,30 L37,37');
    headGrp.setAttribute('transform', 'translate(' + headTx.toFixed(1) + ',' + headTy.toFixed(1) + ')');
    bodyGrp.setAttribute('transform',
      'translate(30,42) scale(' + facing + ',1) rotate(' + tiltDeg.toFixed(1) + ') translate(-30,' + (-42 + bodyY).toFixed(1) + ')'
    );
    shadow.style.opacity = String(shadowOpacity);
  }

  function tick(now) {
    if (!enabled) return;
    if (!lastFrameTime) lastFrameTime = now;
    var dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (!isDragging) {
      if (jumpArc.active) {
        var p = Math.min(1, (now - jumpArc.startTime) / jumpArc.duration);
        var ease = 1 - Math.pow(1 - p, 2);
        pos.x = jumpArc.startX + (jumpArc.endX - jumpArc.startX) * ease;
        var baseY = jumpArc.startY + (jumpArc.endY - jumpArc.startY) * ease;
        var arcHeight = Math.max(26, Math.min(68, Math.abs(jumpArc.endX - jumpArc.startX) * 0.22 + 24));
        pos.y = baseY - Math.sin(p * Math.PI) * arcHeight;
        if (p >= 1) {
          jumpArc.active = false;
          pos.x = jumpArc.endX;
          pos.y = jumpArc.endY;
          target.x = pos.x;
          target.y = pos.y;
          currentPose = jumpArc.afterPose || 'idle';
        }
      } else {
        var dx = target.x - pos.x;
        var dy = target.y - pos.y;
        var dist = Math.hypot(dx, dy);
        if (dist > 1.5) {
          var speed = 135 * dt;
          if (speed >= dist) {
            pos.x = target.x;
            pos.y = target.y;
            currentPose = jumpArc.afterPose || 'idle';
          } else {
            pos.x += (dx / dist) * speed;
            pos.y += (dy / dist) * speed;
          }
        } else if (currentPose === 'walk') {
          currentPose = jumpArc.afterPose || 'idle';
        }
      }

      if (poseUntil && now >= poseUntil && currentPose !== 'walk' && currentPose !== 'jump') {
        currentPose = 'idle';
        poseUntil = 0;
      }

      if (now >= nextAutoActionAt && currentPose === 'idle' && !jumpArc.active) {
        pickNextAutoAction();
        nextAutoActionAt = now + 4200 + Math.random() * 3500;
      }
    }

    if (actorEl) {
      actorEl.style.transform = 'translate3d(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px,0)';
    }
    renderPose(now, dt);
    requestAnimationFrame(tick);
  }

  function bindPointerEvents() {
    if (!actorEl) return;

    actorEl.addEventListener('pointerdown', function (e) {
      if (!enabled) return;
      e.stopPropagation();
      isDragging = true;
      dragMoved = false;
      jumpArc.active = false;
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
        // Ketukan interaktif: salto + sapaan + respon dari Virtual Host
        var msgs = ['Halo Bos!', 'Siap bantu!', 'Cek DP yuk!', 'Mantap!', 'Gas pilih motor!'];
        var pick = msgs[Math.floor(Math.random() * msgs.length)];
        setPose('flip', 650);
        showBubble(pick, 1900);
        if (typeof window.triggerHondaAssistant === 'function') {
          window.triggerHondaAssistant('happy', 1500);
        }
        nextAutoActionAt = performance.now() + 3200;
        return;
      }

      // Snap ke kartu terdekat setelah dilepas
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
      moveToSpot(getSpotOnAnchor(bestKey, ratio, 'top'), 'sit', 2200);
      showBubble('Hup!', 1200);
    }

    actorEl.addEventListener('pointerup', endDrag);
    actorEl.addEventListener('pointercancel', endDrag);
  }

  function bindSimulatorHooks() {
    window.addEventListener('honda:live-chat', function (ev) {
      var detail = (ev && ev.detail) || {};
      var shortMotor = String(detail.motorName || '').replace(/^New |^All New /i, '').split(' ').slice(0, 2).join(' ');
      var text = shortMotor ? ('Cek ' + shortMotor + '!') : 'Simulasi baru!';
      triggerReaction('point', text, Math.random() < 0.55 ? 'picker' : 'result', 2100);
    });

    window.addEventListener('honda:assistant-reaction', function (ev) {
      var detail = (ev && ev.detail) || {};
      var mode = detail.mode;
      if (mode === 'promo') {
        triggerReaction('cheer', 'Promo aktif!', 'result', 2200);
      } else if (mode === 'listening') {
        triggerReaction('listen', 'Dengerin...', 'result', 2400);
      } else if (mode === 'tada' || mode === 'happy') {
        triggerReaction('cheer', 'Mantap!', null, 1800);
      } else if (mode === 'surprised') {
        triggerReaction('cheer', 'Wah!', null, 1600);
      }
    });

    var dpSlider = document.getElementById('dpSlider');
    if (dpSlider) {
      dpSlider.addEventListener('input', function () {
        moveToSpot(getSliderThumbSpot('dpSlider', 'dp'), 'point', 1200);
      });
    }

    var cicilanSlider = document.getElementById('cicilanSlider');
    if (cicilanSlider) {
      cicilanSlider.addEventListener('input', function () {
        moveToSpot(getSliderThumbSpot('cicilanSlider', 'cicilan'), 'point', 1200);
      });
    }

    var tenorChips = document.getElementById('tenorChips');
    if (tenorChips) {
      tenorChips.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.tenor-chip')) {
          setTimeout(function () {
            triggerReaction('cheer', 'Tenor pas!', 'tenor-chip', 1600);
          }, 40);
        }
      });
    }

    var pickerBtn = document.getElementById('openPicker');
    if (pickerBtn) {
      pickerBtn.addEventListener('click', function () {
        triggerReaction('cheer', 'Pilih motor!', 'picker', 1400);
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
  }

  function boot() {
    injectStyles();
    createDOM();
    bindSimulatorHooks();

    setTimeout(function () {
      var initialSpot = getSpotOnAnchor('result', 0.2, 'top');
      pos.x = initialSpot.x;
      pos.y = initialSpot.y;
      target.x = initialSpot.x;
      target.y = initialSpot.y;
      currentAnchorKey = initialSpot.key;
      nextAutoActionAt = performance.now() + 2600;
      showBubble('Halo! Siap nemenin live!', 2400);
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
    react: function (pose, text, anchorKey) {
      triggerReaction(pose || 'cheer', text || '', anchorKey || null, 2000);
    },
    goTo: function (anchorKey) {
      moveToSpot(getSpotOnAnchor(anchorKey || 'result', 0.3, 'top'), 'idle', 2000);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
