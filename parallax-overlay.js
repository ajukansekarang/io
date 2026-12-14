/* ==========================================================================
   parallax-overlay.js — Honda Bandung Live Parallax Frosted Glass UI (1/8)
   ========================================================================== */
(function () {
  'use strict';

  var MOTOR_CATALOG = [
    { id: 'beat-cbs', keywords: ['beat cbs', 'beat'], title: 'New BeAT CBS', shortName: 'BeAT CBS', bgWord: 'BeAT CBS', imgFile: 'assets/beat-cbs.png', defaultOtr: 19675000, primaryColor: '#E60012', accentColor: '#1E293B' },
    { id: 'beat-deluxe', keywords: ['beat deluxe', 'deluxe', 'street'], title: 'New BeAT Deluxe', shortName: 'BeAT Deluxe', bgWord: 'DELUXE', imgFile: 'assets/beat-deluxe.png', defaultOtr: 20550000, primaryColor: '#1F2937', accentColor: '#E60012' },
    { id: 'scoopy', keywords: ['scoopy', 'prestige', 'stylish', 'fashion', 'energetic'], title: 'New Scoopy Prestige', shortName: 'Scoopy', bgWord: 'SCOOPY', imgFile: 'assets/scoopy.png', defaultOtr: 23450000, primaryColor: '#F5EFE6', accentColor: '#8B5E3C' },
    { id: 'vario-125', keywords: ['vario 125'], title: 'New Vario 125 CBS-ISS', shortName: 'Vario 125', bgWord: 'VARIO 125', imgFile: 'assets/vario-125.png', defaultOtr: 24650000, primaryColor: '#1E293B', accentColor: '#E60012' },
    { id: 'vario-160', keywords: ['vario 160', 'vario'], title: 'New Vario 160 ABS', shortName: 'Vario 160', bgWord: 'VARIO 160', imgFile: 'assets/vario-160.png', defaultOtr: 28500000, primaryColor: '#18181B', accentColor: '#DC2626' },
    { id: 'stylo-160', keywords: ['stylo 160', 'stylo'], title: 'New Stylo 160 ABS', shortName: 'Stylo 160', bgWord: 'STYLO 160', imgFile: 'assets/stylo-160.png', defaultOtr: 29250000, primaryColor: '#991B1B', accentColor: '#D4AF37' },
    { id: 'pcx-160', keywords: ['pcx 160', 'pcx', 'roadsync'], title: 'New PCX 160 ABS', shortName: 'PCX 160', bgWord: 'PCX 160', imgFile: 'assets/pcx-160.png', defaultOtr: 34200000, primaryColor: '#0F172A', accentColor: '#38BDF8' },
    { id: 'adv-160', keywords: ['adv 160', 'adv'], title: 'New ADV 160 ABS', shortName: 'ADV 160', bgWord: 'ADV 160', imgFile: 'assets/adv-160.png', defaultOtr: 37400000, primaryColor: '#7C2D12', accentColor: '#EA580C' },
    { id: 'genio', keywords: ['genio'], title: 'New Genio CBS-ISS', shortName: 'Genio', bgWord: 'GENIO', imgFile: 'assets/genio.png', defaultOtr: 20250000, primaryColor: '#0284C7', accentColor: '#0F172A' }
  ];

  var TENOR_LIST = [11, 17, 23, 29, 35];
  var TENOR_FACTORS = { 11: 0.1082, 17: 0.0756, 23: 0.0598, 29: 0.0512, 35: 0.0487 };

  var state = {
    motorIndex: 0,
    otr: 19675000,
    dp: 3000000,
    tenor: 35,
    cicilan: 812000,
    autoSim: true,
    wsStatus: 'yellow',
    chatUser: '@andi_bdg',
    chatText: 'beat cbs dp 3jt tenor 35',
    hostText: 'BeAT CBS mah aman pisan, enteng & irit! DP tos 3jt!',
    hostMood: 'idle',
    activePopover: null,
    isHolding: false,
    manualLockUntil: 0,
    lastMotorId: 'beat-cbs'
  };

  function normStr(s) {
    return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function formatRp(num) {
    var n = Math.max(0, Math.round(Number(num) || 0));
    return 'Rp ' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatShortJt(num) {
    var n = Math.max(0, Math.round(Number(num) || 0));
    if (n >= 1000000) {
      var jt = (n / 1000000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return 'Rp ' + jt + 'jt';
    }
    return 'Rp ' + Math.round(n / 1000) + 'rb';
  }

  function calcMinDp15(otrVal) {
    var otr = Number(otrVal) || 19675000;
    return Math.ceil((otr * 0.15) / 100000) * 100000;
  }

  function calcMaxDp(otrVal) {
    var otr = Number(otrVal) || 19675000;
    return Math.floor((otr * 0.75) / 100000) * 100000;
  }

  function estimateInstallment(otrVal, dpVal, tenorVal) {
    var minDp = calcMinDp15(otrVal);
    var safeDp = Math.max(minDp, Number(dpVal) || minDp);
    var principal = Math.max(1000000, (Number(otrVal) || 19675000) - safeDp);
    var factor = TENOR_FACTORS[tenorVal] || (1 / tenorVal) * 1.48;
    return Math.round((principal * factor) / 1000) * 1000;
  }

  function estimateDpFromInstallment(otrVal, targetCicilan, tenorVal) {
    var minDp = calcMinDp15(otrVal);
    var maxDp = calcMaxDp(otrVal);
    var factor = TENOR_FACTORS[tenorVal] || (1 / tenorVal) * 1.48;
    var principal = (Number(targetCicilan) || 812000) / factor;
    var rawDp = (Number(otrVal) || 19675000) - principal;
    var rounded = Math.round(rawDp / 100000) * 100000;
    return Math.min(Math.max(rounded, minDp), maxDp);
  }

  function findCatalogIndexByText(rawText) {
    var low = normStr(rawText);
    if (!low) return -1;
    var bestIdx = -1;
    var bestLen = 0;
    for (var i = 0; i < MOTOR_CATALOG.length; i++) {
      var item = MOTOR_CATALOG[i];
      for (var k = 0; k < item.keywords.length; k++) {
        var kw = item.keywords[k];
        if (low.indexOf(kw) !== -1 && kw.length > bestLen) {
          bestLen = kw.length;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }
  function injectStyles() {
    if (document.getElementById('hpo-master-style')) return;
    var css = [
      '#honda-virtual-host, #honda-ws-dots-pill, #honda-auto-sim-btn { opacity: 0 !important; pointer-events: none !important; }',
      '#hpo-root {',
      '  position: fixed; inset: 0; z-index: 9990; width: 100vw; height: 100dvh; max-height: 100vh; overflow: hidden;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;',
      '  background: radial-gradient(circle at 28% 46%, #FFFFFF 0%, #F1F5F9 56%, #E2E8F0 100%);',
      '  color: #0F172A; user-select: none; -webkit-user-select: none; touch-action: manipulation;',
      '}',
      '#hpo-safe-frame {',
      '  position: relative; width: 100%; height: 100%; box-sizing: border-box;',
      '  padding: max(10px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));',
      '  display: grid; grid-template-columns: 1fr; grid-template-rows: 1fr auto; gap: 8px;',
      '}',
      '#hpo-stage { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 24px; }',
      '#hpo-layer-rings {',
      '  position: absolute; left: 25%; top: 48%; width: min(52vw, 440px); height: min(52vw, 440px);',
      '  transform: translate(-50%, -50%); border-radius: 50%; border: 1.5px solid rgba(148, 163, 184, 0.22);',
      '  box-shadow: inset 0 0 0 42px rgba(255, 255, 255, 0.35), 0 0 0 44px rgba(148, 163, 184, 0.10);',
      '  pointer-events: none; transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#hpo-layer-bgword {',
      '  position: absolute; left: 4%; top: 17%; font-size: clamp(50px, 8.8vw, 108px); font-weight: 900;',
      '  letter-spacing: -2px; line-height: 0.95; color: rgba(100, 116, 139, 0.24); white-space: nowrap;',
      '  pointer-events: none; will-change: transform, opacity;',
      '  transition: transform 0.58s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;',
      '}',
      '#hpo-bike-viewport {',
      '  position: absolute; left: 1.5%; top: 13%; width: 53%; height: 82%;',
      '  display: flex; align-items: center; justify-content: center; pointer-events: none;',
      '}',
      '.hpo-bike-slot { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; will-change: transform, opacity; }',
      '.hpo-bike-media { width: 92%; max-width: 380px; max-height: 82%; object-fit: contain; filter: drop-shadow(0 18px 20px rgba(15, 23, 42, 0.22)); animation: hpoBikeFloat 3.4s ease-in-out infinite; }',
      '.hpo-bike-shadow { width: 64%; height: 14px; margin-top: -8px; border-radius: 50%; background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.26) 0%, rgba(15, 23, 42, 0) 72%); }',
      '@keyframes hpoBikeFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }',
      '@keyframes hpoSlideInNext { 0% { opacity: 0; transform: translate3d(90px, 0, 0) scale(0.92); } 100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } }',
      '@keyframes hpoSlideOutNext { 0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } 100% { opacity: 0; transform: translate3d(-110px, 0, 0) scale(0.92); } }',
      '@keyframes hpoSlideInPrev { 0% { opacity: 0; transform: translate3d(-90px, 0, 0) scale(0.92); } 100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } }',
      '@keyframes hpoSlideOutPrev { 0% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } 100% { opacity: 0; transform: translate3d(110px, 0, 0) scale(0.92); } }',
      '#hpo-top-hud { position: absolute; top: 4px; left: 4px; z-index: 6; display: flex; align-items: center; gap: 8px; max-width: 47%; }',
      '.hpo-glass-pill { background: rgba(255, 255, 255, 0.78); backdrop-filter: blur(18px) saturate(160%); -webkit-backdrop-filter: blur(18px) saturate(160%); border: 1px solid rgba(255, 255, 255, 0.92); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.07); border-radius: 999px; }',
      '#hpo-unit-badge { display: inline-flex; align-items: center; gap: 7px; padding: 6px 13px; font-size: clamp(10.5px, 1.45vw, 12.5px); font-weight: 800; color: #0F172A; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: transform 0.15s ease; }',
      '#hpo-unit-badge:active { transform: scale(0.97); }',
      '.hpo-wing-mark { width: 18px; height: 18px; border-radius: 6px; background: #E60012; color: #FFFFFF; font-size: 10px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '#hpo-live-pill { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; font-size: 11px; font-weight: 800; color: #334155; cursor: pointer; flex-shrink: 0; }',
      '#hpo-live-pill:active { transform: scale(0.96); }',
      '.hpo-dot { width: 8px; height: 8px; border-radius: 50%; opacity: 0.28; transition: all 0.22s ease; }',
      '.hpo-dot.red { background: #FF3B30; }',
      '.hpo-dot.yellow { background: #FFCC00; }',
      '.hpo-dot.green { background: #34C759; }',
      '.hpo-dot.active { opacity: 1; transform: scale(1.18); box-shadow: 0 0 7px currentColor; }',
      '#hpo-right-column { position: absolute; top: 2px; right: 2px; bottom: 2px; width: min(51%, 520px); z-index: 8; display: flex; flex-direction: column; justify-content: space-between; gap: 7px; }',
      '#hpo-result-card {',
      '  position: relative; flex: 1; min-height: 0; border-radius: 26px;',
      '  background: linear-gradient(145deg, rgba(255, 255, 255, 0.80) 0%, rgba(248, 250, 252, 0.72) 100%);',
      '  backdrop-filter: blur(24px) saturate(180%); -webkit-backdrop-filter: blur(24px) saturate(180%);',
      '  border: 1.2px solid rgba(255, 255, 255, 0.95);',
      '  box-shadow: 0 14px 36px rgba(15, 23, 42, 0.11), inset 0 1px 0 rgba(255, 255, 255, 0.9);',
      '  padding: 11px 14px; display: flex; flex-direction: column; justify-content: space-between;',
      '  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#hpo-result-card.is-bumping { transform: translateX(-4px) scale(1.008); }',
      '.hpo-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; min-height: 46px; }',
      '#hpo-chat-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 54%; padding: 5px 10px; border-radius: 13px; background: rgba(30, 41, 59, 0.82); backdrop-filter: blur(10px); color: #F8FAFC; font-size: clamp(9.5px, 1.25vw, 11px); font-weight: 600; line-height: 1.25; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12); }',
      '#hpo-chat-user { color: #93C5FD; font-weight: 800; flex-shrink: 0; }',
      '#hpo-chat-msg { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '#hpo-vhost-wrap { display: flex; flex-direction: row-reverse; align-items: center; gap: 6px; max-width: 56%; margin-top: -2px; }',
      '#hpo-vhost-avatar { width: 46px; height: 48px; flex-shrink: 0; filter: drop-shadow(0 4px 8px rgba(15, 23, 42, 0.18)); animation: hpoHostIdle 2.6s ease-in-out infinite; }',
      '@keyframes hpoHostIdle { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2.5px); } }',
      '#hpo-vhost-bubble { padding: 5px 9px; border-radius: 12px; border-top-right-radius: 4px; background: rgba(30, 41, 59, 0.86); color: #FFFFFF; font-size: clamp(9px, 1.18vw, 10.2px); font-weight: 700; line-height: 1.24; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12); }',
      '#hpo-vhost-wrap.is-mad #hpo-vhost-bubble { background: rgba(153, 27, 27, 0.92); color: #FEF2F2; }',
      '.hpo-hero-price { margin: 1px 0; }',
      '.hpo-hero-label { font-size: 9.5px; font-weight: 800; letter-spacing: 0.8px; color: #64748B; text-transform: uppercase; }',
      '.hpo-hero-row { display: flex; align-items: baseline; gap: 4px; }',
      '#hpo-cicilan-big { font-size: clamp(28px, 4.5vw, 42px); font-weight: 900; letter-spacing: -1px; line-height: 1.02; color: #0F172A; }',
      '.hpo-per-bln { font-size: clamp(13px, 1.8vw, 17px); font-weight: 800; color: #E60012; }',
      '#hpo-daily-sub { font-size: clamp(10.5px, 1.35vw, 12px); font-weight: 600; color: #475569; margin-top: 1px; }',
      '.hpo-dealer-strip { background: rgba(255, 255, 255, 0.86); border: 1px solid rgba(226, 232, 240, 0.9); border-radius: 16px; padding: 7px 10px; display: flex; flex-direction: column; gap: 3px; }',
      '.hpo-dealer-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }',
      '.hpo-dealer-left { display: flex; flex-direction: column; gap: 2px; }',
      '.hpo-dealer-badge { display: inline-block; width: fit-content; padding: 2px 7px; border-radius: 6px; background: #E60012; color: #FFFFFF; font-size: 8px; font-weight: 800; letter-spacing: 0.4px; }',
      '.hpo-sales-line { font-size: clamp(11px, 1.45vw, 13px); font-weight: 800; color: #0F172A; }',
      '.hpo-sales-line span { font-weight: 600; color: #64748B; font-size: 10.5px; }',
      '#hpo-wa-pill { display: inline-flex; align-items: center; gap: 4px; padding: 4px 9px; border-radius: 999px; background: #22C55E; color: #FFFFFF; font-size: clamp(9.5px, 1.25vw, 11px); font-weight: 800; cursor: pointer; border: none; box-shadow: 0 3px 10px rgba(34, 197, 94, 0.28); }',
      '#hpo-wa-pill:active { transform: scale(0.96); }',
      '.hpo-syarat-line { font-size: clamp(9px, 1.15vw, 10.2px); font-weight: 600; color: #475569; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hpo-mid-actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }',
      '.hpo-mid-btn { height: 34px; border-radius: 999px; background: rgba(255, 255, 255, 0.84); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.96); box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06); font-size: clamp(9.8px, 1.25vw, 11.2px); font-weight: 800; color: #1E293B; display: inline-flex; align-items: center; justify-content: center; gap: 4px; cursor: pointer; padding: 0 6px; white-space: nowrap; transition: transform 0.14s ease, background 0.2s ease; }',
      '.hpo-mid-btn:active { transform: scale(0.95); }',
      '.hpo-mid-btn.is-speaking { background: #EFF6FF; border-color: #93C5FD; color: #1D4ED8; }',
      '.hpo-auto-dot { width: 8px; height: 8px; border-radius: 50%; background: #34C759; box-shadow: 0 0 6px rgba(52, 199, 89, 0.75); flex-shrink: 0; }',
      '#hpo-btn-auto.is-off .hpo-auto-dot { background: #94A3B8; box-shadow: none; }',
      '#hpo-bottom-dock { position: relative; z-index: 12; display: grid; grid-template-columns: 1.05fr 1.05fr 1.05fr 0.85fr; gap: 8px; padding: 4px 2px 0 2px; }',
      '.hpo-dock-pill { position: relative; height: 40px; border-radius: 999px; background: rgba(255, 255, 255, 0.88); backdrop-filter: blur(20px) saturate(170%); -webkit-backdrop-filter: blur(20px) saturate(170%); border: 1.2px solid rgba(255, 255, 255, 0.98); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); display: flex; align-items: center; justify-content: center; font-size: clamp(11px, 1.42vw, 13px); font-weight: 800; color: #0F172A; cursor: pointer; overflow: hidden; transition: transform 0.15s ease, box-shadow 0.2s ease, border-color 0.2s ease; }',
      '.hpo-dock-pill:active, .hpo-dock-pill.is-active { transform: scale(0.97); border-color: #E60012; box-shadow: 0 8px 22px rgba(230, 0, 18, 0.16); }',
      '.hpo-motor-dock { justify-content: space-between; padding: 0 4px; }',
      '.hpo-arrow-zone { width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 900; color: #475569; background: rgba(241, 245, 249, 0.8); flex-shrink: 0; }',
      '.hpo-arrow-zone:active { background: #E2E8F0; color: #0F172A; }',
      '.hpo-motor-center-label { flex: 1; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 4px; }'
    ].join('\n');

    var styleEl = document.createElement('style');
    styleEl.id = 'hpo-master-style';
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
  }
  function injectModalAndPopoverStyles() {
    if (document.getElementById('hpo-popup-style')) return;
    var css = [
      '#hpo-blur-backdrop { position: fixed; inset: 0; z-index: 9998; background: rgba(15, 23, 42, 0.24); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); opacity: 0; pointer-events: none; transition: opacity 0.2s ease; }',
      '#hpo-blur-backdrop.is-open { opacity: 1; pointer-events: auto; }',
      '#hpo-popover { position: fixed; bottom: 62px; left: 50%; transform: translateX(-50%) scale(0.88) translateY(14px); transform-origin: bottom center; z-index: 9999; width: min(92vw, 560px); border-radius: 24px; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(26px) saturate(180%); -webkit-backdrop-filter: blur(26px) saturate(180%); border: 1.5px solid #FFFFFF; box-shadow: 0 20px 48px rgba(15, 23, 42, 0.22); padding: 14px 16px; opacity: 0; pointer-events: none; transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease; }',
      '#hpo-popover.is-open { opacity: 1; pointer-events: auto; transform: translateX(-50%) scale(1) translateY(0); }',
      '.hpo-pop-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }',
      '.hpo-pop-title { font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; }',
      '.hpo-pop-done { padding: 5px 13px; border-radius: 999px; background: #E60012; color: #FFFFFF; font-size: 11px; font-weight: 800; border: none; cursor: pointer; }',
      '.hpo-pop-bigval { font-size: 24px; font-weight: 900; color: #0F172A; margin-bottom: 2px; }',
      '.hpo-pop-subinfo { font-size: 11.5px; font-weight: 700; color: #E60012; margin-bottom: 10px; }',
      '.hpo-ios-slider { width: 100%; height: 8px; border-radius: 999px; accent-color: #E60012; cursor: pointer; margin: 6px 0; }',
      '.hpo-slider-bounds { display: flex; justify-content: space-between; font-size: 10.5px; font-weight: 700; color: #64748B; }',
      '.hpo-chip-row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }',
      '.hpo-preset-chip { padding: 6px 11px; border-radius: 999px; background: #F1F5F9; border: 1px solid #CBD5E1; font-size: 11px; font-weight: 800; color: #1E293B; cursor: pointer; }',
      '.hpo-preset-chip.active { background: #E60012; border-color: #E60012; color: #FFFFFF; }',
      '.hpo-motor-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; max-height: 44dvh; overflow-y: auto; }',
      '.hpo-motor-option { padding: 8px 9px; border-radius: 14px; background: #F8FAFC; border: 1.5px solid #E2E8F0; text-align: left; cursor: pointer; transition: all 0.14s ease; }',
      '.hpo-motor-option.active { background: #FEF2F2; border-color: #E60012; box-shadow: 0 4px 12px rgba(230, 0, 18, 0.14); }',
      '.hpo-motor-option-name { font-size: 11.5px; font-weight: 800; color: #0F172A; }',
      '.hpo-motor-option-otr { font-size: 10px; font-weight: 600; color: #64748B; }',
      '.hpo-tenor-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; }',
      '.hpo-tenor-cell { padding: 10px 4px; border-radius: 14px; background: #F1F5F9; border: 1.5px solid #E2E8F0; text-align: center; font-size: 13px; font-weight: 900; color: #0F172A; cursor: pointer; }',
      '.hpo-tenor-cell.active { background: #E60012; border-color: #E60012; color: #FFFFFF; }',
      '.hpo-full-modal { position: fixed; inset: 0; z-index: 10030; background: rgba(241, 245, 249, 0.78); backdrop-filter: blur(26px) saturate(180%); -webkit-backdrop-filter: blur(26px) saturate(180%); padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); box-sizing: border-box; display: none; flex-direction: column; gap: 10px; overflow-y: auto; }',
      '.hpo-full-modal.is-open { display: flex; }',
      '.hpo-fm-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }',
      '.hpo-fm-title { font-size: clamp(16px, 2.2vw, 20px); font-weight: 900; color: #0F172A; }',
      '.hpo-fm-close { padding: 7px 15px; border-radius: 999px; background: #0F172A; color: #FFFFFF; font-size: 12px; font-weight: 800; border: none; cursor: pointer; }',
      '.hpo-fm-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 12px; flex: 1; min-height: 0; }',
      '.hpo-fm-card { background: rgba(255, 255, 255, 0.88); border: 1px solid #FFFFFF; border-radius: 22px; padding: 13px 15px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06); display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }',
      '.hpo-kv-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px dashed #E2E8F0; font-size: 12px; }',
      '.hpo-kv-row span { color: #64748B; font-weight: 600; }',
      '.hpo-kv-row strong { color: #0F172A; font-weight: 800; }',
      '.hpo-tenor-table-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 11px; border-radius: 13px; background: #F8FAFC; border: 1.5px solid #E2E8F0; margin-bottom: 5px; cursor: pointer; font-size: 12px; font-weight: 800; }',
      '.hpo-tenor-table-row.active { background: #FEF2F2; border-color: #E60012; color: #E60012; }',
      '#hpo-toast { position: fixed; top: 14px; left: 50%; transform: translateX(-50%) translateY(-20px); z-index: 10050; padding: 7px 15px; border-radius: 999px; background: rgba(15, 23, 42, 0.90); color: #FFFFFF; font-size: 11.5px; font-weight: 700; opacity: 0; pointer-events: none; transition: all 0.22s ease; }',
      '#hpo-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }'
    ].join('\n');

    var styleEl = document.createElement('style');
    styleEl.id = 'hpo-popup-style';
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
  }
  function buildFallbackBikeSvg(spec) {
    var body = spec.primaryColor || '#E60012';
    var acc = spec.accentColor || '#1E293B';
    var svg = [
      '<svg viewBox="0 0 420 270" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">',
      '  <defs><linearGradient id="gBody_' + spec.id + '" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="' + body + '"/><stop offset="100%" stop-color="' + acc + '"/></linearGradient></defs>',
      '  <circle cx="105" cy="204" r="44" fill="#1E293B" stroke="#0F172A" stroke-width="6"/><circle cx="105" cy="204" r="24" fill="#CBD5E1"/><circle cx="105" cy="204" r="10" fill="#475569"/>',
      '  <circle cx="315" cy="204" r="44" fill="#1E293B" stroke="#0F172A" stroke-width="6"/><circle cx="315" cy="204" r="24" fill="#CBD5E1"/><circle cx="315" cy="204" r="10" fill="#475569"/>',
      '  <rect x="92" y="188" width="95" height="16" rx="8" fill="#334155"/>',
      '  <path d="M84 146 Q140 124 212 162 L268 160 L282 108 L244 92 L228 152 L176 150 L152 114 L78 126 Z" fill="url(#gBody_' + spec.id + ')" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>',
      '  <path d="M88 122 Q132 104 184 124 L172 135 Q128 124 84 132 Z" fill="#1E293B"/>',
      '  <path d="M258 94 L298 118 L314 166 L266 164 Z" fill="' + body + '" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>',
      '  <polygon points="295,122 311,134 296,144" fill="#38BDF8"/>',
      '  <rect x="242" y="76" width="38" height="14" rx="7" fill="' + body + '" stroke="#0F172A" stroke-width="2"/>',
      '  <line x1="252" y1="76" x2="236" y2="54" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="232" cy="52" rx="11" ry="6" fill="#0F172A"/>',
      '  <line x1="268" y1="76" x2="284" y2="54" stroke="#334155" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="288" cy="52" rx="11" ry="6" fill="#0F172A"/>',
      '  <line x1="286" y1="154" x2="315" y2="204" stroke="#64748B" stroke-width="7" stroke-linecap="round"/>',
      '</svg>'
    ].join('');
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function buildVirtualHostMiniSvg() {
    return [
      '<svg viewBox="0 0 120 124" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">',
      '  <rect x="47" y="89" width="9" height="16" rx="4.5" fill="#1E293B"/><rect x="64" y="89" width="9" height="16" rx="4.5" fill="#1E293B"/>',
      '  <path d="M36 65 Q60 61 84 65 L86 92 Q60 94 34 92 Z" fill="#E60012" stroke="#1E293B" stroke-width="2"/>',
      '  <path d="M36 68 L44 68 L44 87 L35 86 Z" fill="#FFFFFF"/><path d="M84 68 L76 68 L76 87 L85 86 Z" fill="#FFFFFF"/>',
      '  <ellipse cx="60" cy="40" rx="25" ry="23" fill="#FAD2B8" stroke="#1E293B" stroke-width="2"/>',
      '  <path d="M35 35 Q37.5 13 61 12 Q84 13 85 35 Q78 24 68.5 22 Q62 27.5 54 21 Q44.5 26.5 35 35 Z" fill="#1E293B"/>',
      '  <circle cx="48.5" cy="41.5" r="4.5" fill="#0F172A"/><circle cx="71.5" cy="41.5" r="4.5" fill="#0F172A"/>',
      '  <circle cx="47" cy="40" r="1.6" fill="#FFFFFF"/><circle cx="70" cy="40" r="1.6" fill="#FFFFFF"/>',
      '  <path d="M54 51 Q60 57 66 51 Z" fill="#E11D48"/><circle cx="85" cy="42" r="4.8" fill="#334155"/>',
      '  <path d="M83 46 L70 53.5" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>',
      '</svg>'
    ].join('');
  }

  function showToast(msg) {
    var t = document.getElementById('hpo-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function loadBikeImageWithFallback(imgEl, spec) {
    if (!imgEl || !spec) return;
    imgEl.onerror = function () {
      imgEl.onerror = null;
      imgEl.src = buildFallbackBikeSvg(spec);
    };
    imgEl.src = spec.imgFile;
  }

  function buildOverlayDom() {
    if (document.getElementById('hpo-root')) return;
    injectStyles();
    injectModalAndPopoverStyles();

    var initSpec = MOTOR_CATALOG[state.motorIndex];
    var root = document.createElement('div');
    root.id = 'hpo-root';
    root.innerHTML = [
      '<div id="hpo-safe-frame">',
      '  <div id="hpo-stage">',
      '    <div id="hpo-layer-rings"></div>',
      '    <div id="hpo-layer-bgword">' + initSpec.bgWord + '</div>',
      '    <div id="hpo-bike-viewport">',
      '      <div class="hpo-bike-slot" id="hpo-active-bike-slot">',
      '        <img class="hpo-bike-media" id="hpo-bike-img" alt="' + initSpec.title + '" />',
      '        <div class="hpo-bike-shadow"></div>',
      '      </div>',
      '    </div>',
      '    <div id="hpo-top-hud">',
      '      <div class="hpo-glass-pill" id="hpo-unit-badge"><span class="hpo-wing-mark">H</span><span id="hpo-unit-badge-text">' + initSpec.title + ' · OTR ' + formatRp(state.otr) + '</span></div>',
      '      <div class="hpo-glass-pill" id="hpo-live-pill"><span class="hpo-dot red" id="hpo-dot-r"></span><span class="hpo-dot yellow active" id="hpo-dot-y"></span><span class="hpo-dot green" id="hpo-dot-g"></span><span id="hpo-live-label">Live</span></div>',
      '    </div>',
      '    <div id="hpo-right-column">',
      '      <div id="hpo-result-card">',
      '        <div class="hpo-card-top">',
      '          <div id="hpo-chat-chip"><span id="hpo-chat-user">@andi_bdg:</span><span id="hpo-chat-msg">beat cbs dp 3jt tenor 35</span></div>',
      '          <div id="hpo-vhost-wrap"><div id="hpo-vhost-avatar">' + buildVirtualHostMiniSvg() + '</div><div id="hpo-vhost-bubble">BeAT CBS mah aman pisan, enteng &amp; irit! DP tos 3jt!</div></div>',
      '        </div>',
      '        <div class="hpo-hero-price">',
      '          <div class="hpo-hero-label">CICILAN PER BULAN</div>',
      '          <div class="hpo-hero-row"><span id="hpo-cicilan-big">' + formatRp(state.cicilan) + '</span><span class="hpo-per-bln">/bln</span></div>',
      '          <div id="hpo-daily-sub">Setara Rp 27.067 / hari</div>',
      '        </div>',
      '        <div class="hpo-dealer-strip">',
      '          <div class="hpo-dealer-top">',
      '            <div class="hpo-dealer-left"><span class="hpo-dealer-badge">DEALER HONDA BANDUNG</span><div class="hpo-sales-line">Dion <span>· Sales Consultant</span></div></div>',
      '            <button type="button" id="hpo-wa-pill">WA 0851-5507-0692</button>',
      '          </div>',
      '          <div class="hpo-syarat-line">Syarat: Foto KTP &amp; KK · Unit · Helm · Jas Hujan · Toolkit</div>',
      '        </div>',
      '      </div>',
      '      <div id="hpo-mid-actions">',
      '        <button type="button" class="hpo-mid-btn" id="hpo-btn-promo">🔥 Cek Promo</button>',
      '        <button type="button" class="hpo-mid-btn" id="hpo-btn-rincian">📄 Rincian</button>',
      '        <button type="button" class="hpo-mid-btn" id="hpo-btn-suara">🎙️ Suara</button>',
      '        <button type="button" class="hpo-mid-btn" id="hpo-btn-auto"><span class="hpo-auto-dot"></span><span id="hpo-auto-text">Auto: ON</span></button>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <div id="hpo-bottom-dock">',
      '    <div class="hpo-dock-pill hpo-motor-dock" id="hpo-dock-motor" role="button" tabindex="0"><span class="hpo-arrow-zone" id="hpo-motor-prev">‹</span><span class="hpo-motor-center-label" id="hpo-dock-motor-label">BeAT CBS</span><span class="hpo-arrow-zone" id="hpo-motor-next">›</span></div>',
      '    <div class="hpo-dock-pill" id="hpo-dock-dp" role="button" tabindex="0">DP: Rp 3.000.000</div>',
      '    <div class="hpo-dock-pill" id="hpo-dock-cicilan" role="button" tabindex="0">Cicilan: Rp 812.000</div>',
      '    <div class="hpo-dock-pill" id="hpo-dock-tenor" role="button" tabindex="0">Tenor: 35 bln</div>',
      '  </div>',
      '</div>',
      '<div id="hpo-blur-backdrop"></div>',
      '<div id="hpo-popover"></div>',
      '<div class="hpo-full-modal" id="hpo-rincian-modal"></div>',
      '<div class="hpo-full-modal" id="hpo-promo-modal"></div>',
      '<div class="hpo-full-modal" id="hpo-livetest-modal"></div>',
      '<div id="hpo-toast"></div>'
    ].join('\n');

    document.body.appendChild(root);
    loadBikeImageWithFallback(document.getElementById('hpo-bike-img'), initSpec);
  }
  function animateStageTransition(spec, direction) {
    var viewport = document.getElementById('hpo-bike-viewport');
    var oldSlot = document.getElementById('hpo-active-bike-slot');
    var bgWord = document.getElementById('hpo-layer-bgword');
    var rings = document.getElementById('hpo-layer-rings');
    var card = document.getElementById('hpo-result-card');

    if (card) {
      card.classList.add('is-bumping');
      setTimeout(function () { card.classList.remove('is-bumping'); }, 260);
    }
    if (bgWord) {
      var shift = direction === 'prev' ? 24 : -24;
      bgWord.style.opacity = '0.25';
      bgWord.style.transform = 'translate3d(' + shift + 'px, 0, 0)';
      setTimeout(function () {
        bgWord.textContent = spec.bgWord;
        bgWord.style.transform = 'translate3d(0, 0, 0)';
        bgWord.style.opacity = '1';
      }, 140);
    }
    if (rings) {
      rings.style.transform = direction === 'prev' ? 'translate(-48%, -50%) scale(1.03)' : 'translate(-52%, -50%) scale(1.03)';
      setTimeout(function () { rings.style.transform = 'translate(-50%, -50%) scale(1)'; }, 360);
    }
    if (!viewport || !oldSlot) return;

    var outAnim = direction === 'prev' ? 'hpoSlideOutPrev' : 'hpoSlideOutNext';
    var inAnim = direction === 'prev' ? 'hpoSlideInPrev' : 'hpoSlideInNext';

    oldSlot.id = '';
    oldSlot.style.animation = outAnim + ' 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards';
    setTimeout(function () { if (oldSlot && oldSlot.parentNode) oldSlot.parentNode.removeChild(oldSlot); }, 350);

    var newSlot = document.createElement('div');
    newSlot.className = 'hpo-bike-slot';
    newSlot.id = 'hpo-active-bike-slot';
    newSlot.style.animation = inAnim + ' 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards';

    var img = document.createElement('img');
    img.className = 'hpo-bike-media';
    img.id = 'hpo-bike-img';
    img.alt = spec.title;
    loadBikeImageWithFallback(img, spec);

    var sh = document.createElement('div');
    sh.className = 'hpo-bike-shadow';
    newSlot.appendChild(img);
    newSlot.appendChild(sh);
    viewport.appendChild(newSlot);
  }

  function getEngineSliders() {
    var ranges = document.querySelectorAll('input[type="range"]');
    var dpSlider = null;
    var cicilSlider = null;
    for (var i = 0; i < ranges.length; i++) {
      var r = ranges[i];
      if (r.closest('#hpo-root, #hpo-popover, #hpo-rincian-modal, #hpo-promo-modal, #hpo-livetest-modal')) continue;
      if (!dpSlider) dpSlider = r;
      else if (!cicilSlider) cicilSlider = r;
    }
    return { dpSlider: dpSlider, cicilSlider: cicilSlider };
  }

  function writeNativeSlider(slider, rupiahVal) {
    if (!slider) return;
    var min = parseFloat(slider.min) || 0;
    var max = parseFloat(slider.max) || rupiahVal;
    var step = parseFloat(slider.step) || 1;
    var target = rupiahVal;
    if (max > 0 && max < 1000 && rupiahVal >= 100000) target = rupiahVal / 1000000;
    else if (max >= 1000 && max < 100000 && rupiahVal >= 100000) target = rupiahVal / 1000;

    var clamped = Math.min(Math.max(target, min), max);
    if (step > 0) clamped = Math.round((clamped - min) / step) * step + min;

    var desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
    if (desc && desc.set) desc.set.call(slider, String(clamped));
    else slider.value = String(clamped);

    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function pushMotorToEngine(spec) {
    var motorNameEl = document.getElementById('motorName');
    var triggerCard = motorNameEl ? motorNameEl.closest('button, [role="button"], .vh-ios-card, .card, div') : null;
    var candidates = document.querySelectorAll('button, [role="option"], [data-motor], [data-model], .motor-item, .unit-item, li, div');
    var kw = spec.keywords[0];

    function tryClickMatch() {
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        if (el === motorNameEl || el === triggerCard) continue;
        if (el.closest('#hpo-root, #hpo-popover, #hpo-rincian-modal, #hpo-promo-modal, #hpo-livetest-modal, #honda-virtual-host')) continue;
        var t = normStr(el.textContent);
        if (t && t.length < 90 && t.indexOf(kw) !== -1 && el.children.length <= 4) {
          el.click();
          return true;
        }
      }
      return false;
    }

    if (!tryClickMatch() && triggerCard && typeof triggerCard.click === 'function') {
      triggerCard.click();
      setTimeout(tryClickMatch, 90);
    }
  }

  function pushTenorToEngine(tenorVal) {
    var btns = document.querySelectorAll('[data-tenor], .tenor-btn, .tenor-chip, button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest('#hpo-root, #hpo-popover, #hpo-rincian-modal, #hpo-promo-modal, #hpo-livetest-modal, #honda-virtual-host')) continue;
      var dt = b.getAttribute('data-tenor');
      var tx = (b.textContent || '').trim();
      if ((dt && parseInt(dt, 10) === tenorVal) || tx === String(tenorVal) || tx === tenorVal + ' bln') {
        b.click();
        return;
      }
    }
  }

  function applyMotorChoice(idx, direction) {
    var safeIdx = ((idx % MOTOR_CATALOG.length) + MOTOR_CATALOG.length) % MOTOR_CATALOG.length;
    var spec = MOTOR_CATALOG[safeIdx];
    var changedUnit = spec.id !== state.lastMotorId;

    state.motorIndex = safeIdx;
    state.lastMotorId = spec.id;
    state.otr = spec.defaultOtr;
    state.dp = calcMinDp15(state.otr);
    state.cicilan = estimateInstallment(state.otr, state.dp, state.tenor);
    state.manualLockUntil = Date.now() + 1400;

    if (changedUnit) animateStageTransition(spec, direction || 'next');
    pushMotorToEngine(spec);
    setTimeout(function () {
      var sl = getEngineSliders();
      writeNativeSlider(sl.dpSlider, state.dp);
    }, 120);
    refreshOverlayView();
  }

  function applyDpChoice(newDpRp) {
    var minDp = calcMinDp15(state.otr);
    var maxDp = calcMaxDp(state.otr);
    state.dp = Math.min(Math.max(Math.round(newDpRp / 100000) * 100000, minDp), maxDp);
    state.cicilan = estimateInstallment(state.otr, state.dp, state.tenor);
    state.manualLockUntil = Date.now() + 900;

    var sl = getEngineSliders();
    writeNativeSlider(sl.dpSlider, state.dp);
    refreshOverlayView();
  }

  function applyCicilanReverseChoice(targetCicilanRp) {
    var derivedDp = estimateDpFromInstallment(state.otr, targetCicilanRp, state.tenor);
    state.dp = derivedDp;
    state.cicilan = estimateInstallment(state.otr, derivedDp, state.tenor);
    state.manualLockUntil = Date.now() + 900;

    var sl = getEngineSliders();
    if (sl.cicilSlider) writeNativeSlider(sl.cicilSlider, state.cicilan);
    if (sl.dpSlider) writeNativeSlider(sl.dpSlider, state.dp);
    refreshOverlayView();
  }

  function applyTenorChoice(newTenor) {
    state.tenor = Number(newTenor) || 35;
    state.cicilan = estimateInstallment(state.otr, state.dp, state.tenor);
    state.manualLockUntil = Date.now() + 900;
    pushTenorToEngine(state.tenor);
    refreshOverlayView();
  }

  function refreshOverlayView() {
    var spec = MOTOR_CATALOG[state.motorIndex] || MOTOR_CATALOG[0];
    var badgeTxt = document.getElementById('hpo-unit-badge-text');
    if (badgeTxt) badgeTxt.textContent = spec.title + ' · OTR ' + formatRp(state.otr);

    var cicilanBig = document.getElementById('hpo-cicilan-big');
    if (cicilanBig) cicilanBig.textContent = formatRp(state.cicilan);

    var dailySub = document.getElementById('hpo-daily-sub');
    if (dailySub) dailySub.textContent = 'Setara ' + formatRp(Math.round(state.cicilan / 30)) + ' / hari';

    var dockMotor = document.getElementById('hpo-dock-motor-label');
    if (dockMotor) dockMotor.textContent = spec.shortName;

    var dockDp = document.getElementById('hpo-dock-dp');
    if (dockDp) dockDp.textContent = 'DP: ' + formatRp(state.dp);

    var dockCicil = document.getElementById('hpo-dock-cicilan');
    if (dockCicil) dockCicil.textContent = 'Cicilan: ' + formatRp(state.cicilan);

    var dockTenor = document.getElementById('hpo-dock-tenor');
    if (dockTenor) dockTenor.textContent = 'Tenor: ' + state.tenor + ' bln';

    var autoBtn = document.getElementById('hpo-btn-auto');
    var autoTxt = document.getElementById('hpo-auto-text');
    if (autoBtn && autoTxt) {
      autoBtn.classList.toggle('is-off', !state.autoSim);
      autoTxt.textContent = state.autoSim ? 'Auto: ON' : 'Auto: OFF';
    }

    var chatUserEl = document.getElementById('hpo-chat-user');
    var chatMsgEl = document.getElementById('hpo-chat-msg');
    if (chatUserEl) chatUserEl.textContent = state.chatUser + ':';
    if (chatMsgEl) chatMsgEl.textContent = state.chatText;

    var hostBubble = document.getElementById('hpo-vhost-bubble');
    var hostWrap = document.getElementById('hpo-vhost-wrap');
    if (hostBubble) hostBubble.textContent = state.hostText;
    if (hostWrap) hostWrap.classList.toggle('is-mad', state.hostMood === 'mad');

    var dR = document.getElementById('hpo-dot-r');
    var dY = document.getElementById('hpo-dot-y');
    var dG = document.getElementById('hpo-dot-g');
    if (dR && dY && dG) {
      dR.classList.toggle('active', state.wsStatus === 'red');
      dY.classList.toggle('active', state.wsStatus === 'yellow');
      dG.classList.toggle('active', state.wsStatus === 'green');
    }
  }
  function closePopover() {
    var pop = document.getElementById('hpo-popover');
    var bd = document.getElementById('hpo-blur-backdrop');
    if (pop) pop.classList.remove('is-open');
    if (bd) bd.classList.remove('is-open');
    state.activePopover = null;
    state.isHolding = false;
    var pills = document.querySelectorAll('.hpo-dock-pill');
    for (var i = 0; i < pills.length; i++) pills[i].classList.remove('is-active');
  }

  function openPopover(mode, anchorEl) {
    var pop = document.getElementById('hpo-popover');
    var bd = document.getElementById('hpo-blur-backdrop');
    if (!pop || !bd) return;

    state.activePopover = mode;
    var pills = document.querySelectorAll('.hpo-dock-pill');
    for (var i = 0; i < pills.length; i++) pills[i].classList.remove('is-active');
    if (anchorEl) anchorEl.classList.add('is-active');

    var spec = MOTOR_CATALOG[state.motorIndex] || MOTOR_CATALOG[0];
    var minDp = calcMinDp15(state.otr);
    var maxDp = calcMaxDp(state.otr);

    if (mode === 'motor') {
      var cardsHtml = MOTOR_CATALOG.map(function (m, idx) {
        var act = idx === state.motorIndex ? ' active' : '';
        return '<button type="button" class="hpo-motor-option' + act + '" data-midx="' + idx + '"><div class="hpo-motor-option-name">' + m.shortName + '</div><div class="hpo-motor-option-otr">OTR ' + formatRp(m.defaultOtr) + '</div></button>';
      }).join('');
      pop.innerHTML = '<div class="hpo-pop-header"><span class="hpo-pop-title">Pilih Unit Honda (Tahan &amp; Geser / Ketuk)</span><button type="button" class="hpo-pop-done" id="hpo-pop-close-btn">Selesai</button></div><div class="hpo-motor-strip" id="hpo-pop-motor-list">' + cardsHtml + '</div>';
      var optBtns = pop.querySelectorAll('.hpo-motor-option');
      for (var o = 0; o < optBtns.length; o++) {
        optBtns[o].addEventListener('click', function () {
          var chosen = parseInt(this.getAttribute('data-midx'), 10);
          applyMotorChoice(chosen, chosen < state.motorIndex ? 'prev' : 'next');
          closePopover();
        });
      }
    } else if (mode === 'dp') {
      pop.innerHTML = '<div class="hpo-pop-header"><span class="hpo-pop-title">Atur Uang Muka (DP) · Min 15% OTR</span><button type="button" class="hpo-pop-done" id="hpo-pop-close-btn">Selesai</button></div><div class="hpo-pop-bigval" id="hpo-pop-dp-val">' + formatRp(state.dp) + '</div><div class="hpo-pop-subinfo" id="hpo-pop-dp-cicil">Estimasi Cicilan: ' + formatRp(state.cicilan) + ' /bln (' + state.tenor + ' bln)</div><input type="range" class="hpo-ios-slider" id="hpo-pop-dp-range" min="' + minDp + '" max="' + maxDp + '" step="100000" value="' + state.dp + '" /><div class="hpo-slider-bounds"><span>Min 15%: ' + formatShortJt(minDp) + '</span><span>Max: ' + formatShortJt(maxDp) + '</span></div><div class="hpo-chip-row"><button type="button" class="hpo-preset-chip" data-dp-set="' + minDp + '">Min 15% (' + formatShortJt(minDp) + ')</button><button type="button" class="hpo-preset-chip" data-dp-add="500000">+500rb</button><button type="button" class="hpo-preset-chip" data-dp-add="1000000">+1jt</button><button type="button" class="hpo-preset-chip" data-dp-set="5000000">DP 5jt</button><button type="button" class="hpo-preset-chip" data-dp-set="10000000">DP 10jt</button></div>';
      var dpRange = document.getElementById('hpo-pop-dp-range');
      if (dpRange) {
        dpRange.addEventListener('input', function () {
          applyDpChoice(parseInt(this.value, 10));
          var vEl = document.getElementById('hpo-pop-dp-val');
          var cEl = document.getElementById('hpo-pop-dp-cicil');
          if (vEl) vEl.textContent = formatRp(state.dp);
          if (cEl) cEl.textContent = 'Estimasi Cicilan: ' + formatRp(state.cicilan) + ' /bln (' + state.tenor + ' bln)';
        });
      }
      var presetBtns = pop.querySelectorAll('.hpo-preset-chip');
      for (var p = 0; p < presetBtns.length; p++) {
        presetBtns[p].addEventListener('click', function () {
          var setVal = this.getAttribute('data-dp-set');
          var addVal = this.getAttribute('data-dp-add');
          applyDpChoice(setVal ? parseInt(setVal, 10) : (state.dp + parseInt(addVal, 10)));
          if (dpRange) dpRange.value = String(state.dp);
          var vEl = document.getElementById('hpo-pop-dp-val');
          var cEl = document.getElementById('hpo-pop-dp-cicil');
          if (vEl) vEl.textContent = formatRp(state.dp);
          if (cEl) cEl.textContent = 'Estimasi Cicilan: ' + formatRp(state.cicilan) + ' /bln (' + state.tenor + ' bln)';
        });
      }
    } else if (mode === 'cicilan') {
      var minCicil = estimateInstallment(state.otr, maxDp, state.tenor);
      var maxCicil = estimateInstallment(state.otr, minDp, state.tenor);
      pop.innerHTML = '<div class="hpo-pop-header"><span class="hpo-pop-title">Cari DP dari Target Cicilan / Bulan</span><button type="button" class="hpo-pop-done" id="hpo-pop-close-btn">Selesai</button></div><div class="hpo-pop-bigval" id="hpo-pop-cicil-val">' + formatRp(state.cicilan) + ' /bln</div><div class="hpo-pop-subinfo" id="hpo-pop-cicil-dp">DP Dibutuhkan: ' + formatRp(state.dp) + ' (Min 15%: ' + formatRp(minDp) + ')</div><input type="range" class="hpo-ios-slider" id="hpo-pop-cicil-range" min="' + minCicil + '" max="' + maxCicil + '" step="10000" value="' + state.cicilan + '" /><div class="hpo-slider-bounds"><span>Ringan: ' + formatShortJt(minCicil) + '</span><span>DP Min 15%: ' + formatShortJt(maxCicil) + '</span></div>';
      var cRange = document.getElementById('hpo-pop-cicil-range');
      if (cRange) {
        cRange.addEventListener('input', function () {
          applyCicilanReverseChoice(parseInt(this.value, 10));
          var vEl = document.getElementById('hpo-pop-cicil-val');
          var dEl = document.getElementById('hpo-pop-cicil-dp');
          if (vEl) vEl.textContent = formatRp(state.cicilan) + ' /bln';
          if (dEl) dEl.textContent = 'DP Dibutuhkan: ' + formatRp(state.dp) + ' (Min 15%: ' + formatRp(minDp) + ')';
        });
      }
    } else if (mode === 'tenor') {
      var tHtml = TENOR_LIST.map(function (tVal) {
        var act = tVal === state.tenor ? ' active' : '';
        return '<button type="button" class="hpo-tenor-cell' + act + '" data-tval="' + tVal + '">' + tVal + ' bln</button>';
      }).join('');
      pop.innerHTML = '<div class="hpo-pop-header"><span class="hpo-pop-title">Pilih Tenor Angsuran (' + spec.shortName + ')</span><button type="button" class="hpo-pop-done" id="hpo-pop-close-btn">Selesai</button></div><div class="hpo-tenor-grid" id="hpo-pop-tenor-grid">' + tHtml + '</div>';
      var tCells = pop.querySelectorAll('.hpo-tenor-cell');
      for (var tc = 0; tc < tCells.length; tc++) {
        tCells[tc].addEventListener('click', function () {
          applyTenorChoice(parseInt(this.getAttribute('data-tval'), 10));
          closePopover();
        });
      }
    }

    var doneBtn = document.getElementById('hpo-pop-close-btn');
    if (doneBtn) doneBtn.addEventListener('click', closePopover);
    bd.classList.add('is-open');
    pop.classList.add('is-open');
  }

  function attachHoldAndSlideGesture(btnEl, mode) {
    if (!btnEl) return;
    var holdTimer = null;
    var startX = 0;
    var startDp = 0;
    var startCicil = 0;
    var didHoldSlide = false;

    btnEl.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest('.hpo-arrow-zone')) return;
      startX = e.clientX;
      startDp = state.dp;
      startCicil = state.cicilan;
      didHoldSlide = false;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () {
        state.isHolding = true;
        didHoldSlide = true;
        openPopover(mode, btnEl);
      }, 170);
    });

    window.addEventListener('pointermove', function (e) {
      if (!state.isHolding || state.activePopover !== mode) return;
      var dx = e.clientX - startX;

      if (mode === 'motor') {
        var stepIdx = Math.round(dx / 42);
        var targetIdx = ((state.motorIndex + stepIdx) % MOTOR_CATALOG.length + MOTOR_CATALOG.length) % MOTOR_CATALOG.length;
        var opts = document.querySelectorAll('#hpo-pop-motor-list .hpo-motor-option');
        for (var i = 0; i < opts.length; i++) opts[i].classList.toggle('active', i === targetIdx);
        btnEl._pendingMotorIdx = targetIdx;
      } else if (mode === 'dp') {
        applyDpChoice(startDp + Math.round(dx / 12) * 100000);
        var rDp = document.getElementById('hpo-pop-dp-range');
        var vDp = document.getElementById('hpo-pop-dp-val');
        var cDp = document.getElementById('hpo-pop-dp-cicil');
        if (rDp) rDp.value = String(state.dp);
        if (vDp) vDp.textContent = formatRp(state.dp);
        if (cDp) cDp.textContent = 'Estimasi Cicilan: ' + formatRp(state.cicilan) + ' /bln (' + state.tenor + ' bln)';
      } else if (mode === 'cicilan') {
        applyCicilanReverseChoice(startCicil + Math.round(dx / 10) * 15000);
        var rC = document.getElementById('hpo-pop-cicil-range');
        var vC = document.getElementById('hpo-pop-cicil-val');
        var dC = document.getElementById('hpo-pop-cicil-dp');
        if (rC) rC.value = String(state.cicilan);
        if (vC) vC.textContent = formatRp(state.cicilan) + ' /bln';
        if (dC) dC.textContent = 'DP Dibutuhkan: ' + formatRp(state.dp);
      } else if (mode === 'tenor') {
        var curPos = TENOR_LIST.indexOf(state.tenor);
        if (curPos < 0) curPos = 4;
        var nextPos = Math.min(Math.max(curPos + Math.round(dx / 44), 0), TENOR_LIST.length - 1);
        var chosenT = TENOR_LIST[nextPos];
        if (chosenT !== state.tenor) applyTenorChoice(chosenT);
        var cells = document.querySelectorAll('#hpo-pop-tenor-grid .hpo-tenor-cell');
        for (var j = 0; j < cells.length; j++) cells[j].classList.toggle('active', parseInt(cells[j].getAttribute('data-tval'), 10) === state.tenor);
      }
    });

    window.addEventListener('pointerup', function () {
      clearTimeout(holdTimer);
      if (state.isHolding && state.activePopover === mode) {
        if (mode === 'motor' && typeof btnEl._pendingMotorIdx === 'number') {
          applyMotorChoice(btnEl._pendingMotorIdx, btnEl._pendingMotorIdx < state.motorIndex ? 'prev' : 'next');
          btnEl._pendingMotorIdx = undefined;
        }
        closePopover();
      }
    });

    btnEl.addEventListener('click', function (e) {
      if (e.target && e.target.closest('.hpo-arrow-zone')) return;
      if (didHoldSlide) { didHoldSlide = false; return; }
      if (state.activePopover === mode) closePopover();
      else openPopover(mode, btnEl);
    });
  }
  function openRincianModal() {
    closePopover();
    var modal = document.getElementById('hpo-rincian-modal');
    if (!modal) return;
    var spec = MOTOR_CATALOG[state.motorIndex] || MOTOR_CATALOG[0];
    var minDp = calcMinDp15(state.otr);
    var dpPct = ((state.dp / state.otr) * 100).toFixed(1).replace('.0', '');
    var pokok = Math.max(0, state.otr - state.dp);

    var tenorRows = TENOR_LIST.map(function (tVal) {
      var est = estimateInstallment(state.otr, state.dp, tVal);
      var act = tVal === state.tenor ? ' active' : '';
      return '<div class="hpo-tenor-table-row' + act + '" data-pick-tenor="' + tVal + '"><span>Tenor ' + tVal + ' Bulan</span><strong>' + formatRp(est) + ' /bln</strong></div>';
    }).join('');

    modal.innerHTML = '<div class="hpo-fm-head"><div class="hpo-fm-title">📄 Rincian Simulasi Kredit · ' + spec.title + '</div><button type="button" class="hpo-fm-close" id="hpo-rincian-close">✕ Tutup</button></div><div class="hpo-fm-grid"><div class="hpo-fm-card"><div><div class="hpo-kv-row"><span>Unit Motor</span><strong>' + spec.title + '</strong></div><div class="hpo-kv-row"><span>Harga OTR Bandung</span><strong>' + formatRp(state.otr) + '</strong></div><div class="hpo-kv-row"><span>Uang Muka (DP · ' + dpPct + '%)</span><strong>' + formatRp(state.dp) + '</strong></div><div class="hpo-kv-row"><span>Minimal DP Sistem (15%)</span><strong>' + formatRp(minDp) + '</strong></div><div class="hpo-kv-row"><span>Pokok Pembiayaan</span><strong>' + formatRp(pokok) + '</strong></div><div class="hpo-kv-row"><span>Angsuran Terpilih (' + state.tenor + ' bln)</span><strong style="color:#E60012;font-size:15px;">' + formatRp(state.cicilan) + ' /bln</strong></div></div><div style="font-size:11px;color:#475569;font-weight:700;">Bonus: ✓ Unit · ✓ Helm · ✓ Jas Hujan · ✓ Toolkit · ✓ Cairan Ban · ✓ Cover Plat<br/>Syarat: Foto KTP &amp; KK · Dealer Honda Bandung (Dion · WA 0851-5507-0692)</div></div><div class="hpo-fm-card"><div style="font-size:12px;font-weight:800;color:#0F172A;margin-bottom:4px;">Perbandingan Semua Tenor (Ketuk untuk Ganti)</div><div>' + tenorRows + '</div></div></div>';
    modal.classList.add('is-open');
    document.getElementById('hpo-rincian-close').addEventListener('click', function () { modal.classList.remove('is-open'); });

    var rows = modal.querySelectorAll('.hpo-tenor-table-row');
    for (var i = 0; i < rows.length; i++) {
      rows[i].addEventListener('click', function () {
        var tChosen = parseInt(this.getAttribute('data-pick-tenor'), 10);
        applyTenorChoice(tChosen);
        modal.classList.remove('is-open');
        showToast('Tenor diubah ke ' + tChosen + ' bln');
      });
    }
  }

  function openPromoModal() {
    closePopover();
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest('#hpo-root, #hpo-rincian-modal, #hpo-promo-modal, #hpo-livetest-modal')) continue;
      if (normStr(b.textContent).indexOf('cek promo') !== -1) { try { b.click(); } catch (e) {} break; }
    }
    var modal = document.getElementById('hpo-promo-modal');
    if (!modal) return;
    var spec = MOTOR_CATALOG[state.motorIndex] || MOTOR_CATALOG[0];
    modal.innerHTML = '<div class="hpo-fm-head"><div class="hpo-fm-title">🔥 Info Promo &amp; Subsidi Bandung Raya · ' + spec.title + '</div><button type="button" class="hpo-fm-close" id="hpo-promo-close">✕ Tutup</button></div><div class="hpo-fm-card"><div class="hpo-kv-row"><span>Hitungan Simulasi Standar (DP Min 15%)</span><strong>' + formatRp(calcMinDp15(state.otr)) + '</strong></div><div class="hpo-kv-row"><span>Program Potongan Tenor / Subsidi DP</span><strong>Tersedia (S&amp;K Berlaku)</strong></div><div class="hpo-kv-row"><span>Free Kelengkapan Pengiriman</span><strong>Helm, Jaket/Jas Hujan, Toolkit, Cairan Ban, Cover Plat</strong></div><div class="hpo-kv-row"><span>Konsultasi Hitungan Nett</span><strong>WA 0851-5507-0692 (Dion · Honda Bandung)</strong></div><p style="font-size:11.5px;color:#475569;margin:4px 0 0 0;font-weight:600;">Catatan: Layar simulasi utama menampilkan DP murni sistem minimal 15% OTR. Potongan subsidi langsung dihitung saat pengajuan berkas KTP &amp; KK.</p></div>';
    modal.classList.add('is-open');
    document.getElementById('hpo-promo-close').addEventListener('click', function () { modal.classList.remove('is-open'); });
  }

  function triggerVoiceAnnouncement() {
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest('#hpo-root, #hpo-rincian-modal, #hpo-promo-modal, #hpo-livetest-modal')) continue;
      if (normStr(b.textContent).indexOf('suara') !== -1) { try { b.click(); } catch (e) {} break; }
    }
    var suaraBtn = document.getElementById('hpo-btn-suara');
    if (suaraBtn) {
      suaraBtn.classList.add('is-speaking');
      setTimeout(function () { suaraBtn.classList.remove('is-speaking'); }, 2400);
    }
    var spec = MOTOR_CATALOG[state.motorIndex] || MOTOR_CATALOG[0];
    var speechText = 'Simulasi ' + spec.title + ', uang muka ' + formatRp(state.dp) + ', tenor ' + state.tenor + ' bulan, cicilan ' + formatRp(state.cicilan) + ' per bulan.';
    showToast('🎙️ ' + speechText);
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(speechText);
        utter.lang = 'id-ID';
        utter.rate = 1.04;
        window.speechSynthesis.speak(utter);
      } catch (eSpeech) {}
    }
  }

  function openLiveTestModal() {
    var modal = document.getElementById('hpo-livetest-modal');
    if (!modal) return;
    var samples = ['beat cbs dp 3jt tenor 35', 'beat cbs dp 1jt', 'vario 160 dp 4jt tenor 29', 'stylo dp berapa', 'cicilan 900rb tenor 35'];
    var sampleHtml = samples.map(function (s) { return '<button type="button" class="hpo-preset-chip" data-sim-sample="' + s + '">💬 "' + s + '"</button>'; }).join('');
    var fileListHtml = MOTOR_CATALOG.map(function (m) { return '<span style="padding:3px 8px;border-radius:8px;background:#F1F5F9;font-size:10.5px;font-weight:700;">' + m.imgFile + '</span>'; }).join(' ');

    modal.innerHTML = '<div class="hpo-fm-head"><div class="hpo-fm-title">🟢 Simulasi Chat Live &amp; Daftar File PNG Motor</div><button type="button" class="hpo-fm-close" id="hpo-livetest-close">✕ Tutup</button></div><div class="hpo-fm-card"><div style="font-size:12px;font-weight:800;color:#0F172A;">Ketuk Contoh Komentar untuk Uji Mesin:</div><div class="hpo-chip-row">' + sampleHtml + '</div><div style="font-size:12px;font-weight:800;color:#0F172A;margin-top:8px;">Daftar Nama File PNG Transparan (Folder assets/):</div><div style="display:flex;flex-wrap:wrap;gap:5px;">' + fileListHtml + '</div></div>';
    modal.classList.add('is-open');
    document.getElementById('hpo-livetest-close').addEventListener('click', function () { modal.classList.remove('is-open'); });

    var sBtns = modal.querySelectorAll('[data-sim-sample]');
    for (var i = 0; i < sBtns.length; i++) {
      sBtns[i].addEventListener('click', function () {
        var q = this.getAttribute('data-sim-sample');
        modal.classList.remove('is-open');
        state.chatUser = '@tester_bdg';
        state.chatText = q;
        refreshOverlayView();
        if (typeof window.testHondaSimChat === 'function') window.testHondaSimChat(q, 'tester_bdg');
      });
    }
  }

  function syncFromUnderlyingEngine() {
    var redDot = document.getElementById('honda-dot-red');
    var greenDot = document.getElementById('honda-dot-green');
    if (redDot && parseFloat(redDot.style.opacity || '0') > 0.7) state.wsStatus = 'red';
    else if (greenDot && parseFloat(greenDot.style.opacity || '0') > 0.7) state.wsStatus = 'green';
    else state.wsStatus = 'yellow';

    var autoBtn = document.getElementById('honda-auto-sim-btn');
    if (autoBtn) state.autoSim = (autoBtn.textContent || '').trim().toUpperCase() === 'ON';

    var vhBubble = document.getElementById('vhBubbleText');
    var vhWrap = document.getElementById('honda-virtual-host');
    if (vhBubble && vhBubble.textContent) state.hostText = vhBubble.textContent.trim();
    if (vhWrap) state.hostMood = vhWrap.classList.contains('is-mad') ? 'mad' : 'idle';

    if (Date.now() < state.manualLockUntil || state.isHolding) { refreshOverlayView(); return; }

    var motorEl = document.getElementById('motorName');
    if (motorEl && motorEl.textContent) {
      var foundIdx = findCatalogIndexByText(motorEl.textContent);
      if (foundIdx !== -1 && foundIdx !== state.motorIndex) {
        var dir = foundIdx < state.motorIndex ? 'prev' : 'next';
        state.motorIndex = foundIdx;
        state.lastMotorId = MOTOR_CATALOG[foundIdx].id;
        state.otr = MOTOR_CATALOG[foundIdx].defaultOtr;
        animateStageTransition(MOTOR_CATALOG[foundIdx], dir);
      }
    }

    var resDpEl = document.getElementById('resultDp');
    if (resDpEl && resDpEl.textContent) {
      var rawDp = parseInt(resDpEl.textContent.replace(/[^0-9]/g, ''), 10);
      if (rawDp >= 500000) state.dp = Math.max(calcMinDp15(state.otr), rawDp);
    }

    var resTenorEl = document.getElementById('resultTenor');
    if (resTenorEl && resTenorEl.textContent) {
      var rawT = parseInt(resTenorEl.textContent.replace(/[^0-9]/g, ''), 10);
      if (rawT >= 6 && rawT <= 60) state.tenor = rawT;
    }

    var resValEl = document.getElementById('resultValue');
    if (resValEl && resValEl.textContent) {
      var rawC = parseInt(resValEl.textContent.replace(/[^0-9]/g, ''), 10);
      if (rawC >= 200000) state.cicilan = rawC;
    }
    refreshOverlayView();
  }

  function bindAllControls() {
    var bd = document.getElementById('hpo-blur-backdrop');
    if (bd) bd.addEventListener('click', closePopover);

    var unitBadge = document.getElementById('hpo-unit-badge');
    if (unitBadge) unitBadge.addEventListener('click', function () { openPopover('motor', document.getElementById('hpo-dock-motor')); });

    var livePill = document.getElementById('hpo-live-pill');
    if (livePill) livePill.addEventListener('click', openLiveTestModal);

    var prevArrow = document.getElementById('hpo-motor-prev');
    var nextArrow = document.getElementById('hpo-motor-next');
    if (prevArrow) prevArrow.addEventListener('click', function (e) { e.stopPropagation(); applyMotorChoice(state.motorIndex - 1, 'prev'); });
    if (nextArrow) nextArrow.addEventListener('click', function (e) { e.stopPropagation(); applyMotorChoice(state.motorIndex + 1, 'next'); });

    attachHoldAndSlideGesture(document.getElementById('hpo-dock-motor'), 'motor');
    attachHoldAndSlideGesture(document.getElementById('hpo-dock-dp'), 'dp');
    attachHoldAndSlideGesture(document.getElementById('hpo-dock-cicilan'), 'cicilan');
    attachHoldAndSlideGesture(document.getElementById('hpo-dock-tenor'), 'tenor');

    var btnPromo = document.getElementById('hpo-btn-promo');
    if (btnPromo) btnPromo.addEventListener('click', openPromoModal);

    var btnRincian = document.getElementById('hpo-btn-rincian');
    if (btnRincian) btnRincian.addEventListener('click', openRincianModal);

    var btnSuara = document.getElementById('hpo-btn-suara');
    if (btnSuara) btnSuara.addEventListener('click', triggerVoiceAnnouncement);

    var btnAuto = document.getElementById('hpo-btn-auto');
    if (btnAuto) {
      btnAuto.addEventListener('click', function () {
        state.autoSim = !state.autoSim;
        if (typeof window.setHondaAutoSim === 'function') window.setHondaAutoSim(state.autoSim);
        refreshOverlayView();
        showToast(state.autoSim ? 'Auto Hitung: ON' : 'Auto Hitung: OFF');
      });
    }

    var waPill = document.getElementById('hpo-wa-pill');
    if (waPill) {
      waPill.addEventListener('click', function () {
        var waNum = '0851-5507-0692';
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(waNum).catch(function () {});
        showToast('Nomor WA disalin: ' + waNum);
      });
    }

    window.addEventListener('honda:live-chat', function (e) {
      var d = e && e.detail;
      if (!d) return;
      if (d.user) state.chatUser = '@' + String(d.user).replace(/^@/, '');
      if (d.comment) state.chatText = String(d.comment);
      refreshOverlayView();
    });

    setInterval(syncFromUnderlyingEngine, 300);
  }

  function bootParallaxOverlay() {
    buildOverlayDom();
    bindAllControls();
    syncFromUnderlyingEngine();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootParallaxOverlay);
  } else {
    bootParallaxOverlay();
  }
})();
