/* Honda Leads Hub v549 — Real-time HOT LEAD alerts + 1-Tap Follow-up WA + Termux Rust Control */
(function () {
  'use strict';

  var STORAGE_KEY = 'honda_leads_hub_v1';
  var TTS_BASE = 'http://127.0.0.1:8081';
  var MAX_LEADS = 300;
  var WA_NUMBER = '6285155070692';
  var LEAD_RE = /\b(dp|cicil|angsur|kredit|tenor|cash|cesh|otr|harga|stok|ready|alamat|lokasi|syarat|wa|whatsapp|minat|ambil|pesan|unit|promo)\b/i;
  var HOT_RE = /\b(dp|cash|cesh|alamat|lokasi|wa|whatsapp|ambil|pesan|minat|booking|spK|syarat|ready|stok)\b/i;

  var leads = loadLeads();
  var activeFilter = 'all';
  var sheetOpen = false;
  var lastToastAt = 0;
  var lastRustInfo = null;
  var lastAuditText = '';

  function loadLeads() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.slice(0, MAX_LEADS) : [];
    } catch (e) {
      return [];
    }
  }

  function saveLeads() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(leads.slice(0, MAX_LEADS)));
    } catch (e) {}
  }

  function normAccount(a) {
    var s = String(a || window.__activeTikTokAccount || '').trim().replace(/^@/, '').toLowerCase();
    if (s.indexOf('bintang') !== -1) return 'bintang_honda';
    if (s.indexOf('bandung') !== -1) return 'bandung_honda';
    return s || 'bandung_honda';
  }

  function makeKey(item) {
    return (item.account || '') + '|' + String(item.user || '').toLowerCase() + '|' + String(item.comment || '').toLowerCase().slice(0, 80);
  }

  function scoreLead(text, motor, dp, isCash) {
    var t = String(text || '');
    var hasHotWord = HOT_RE.test(t);
    var hasLeadWord = LEAD_RE.test(t);
    var s = 0;
    if (motor) s += 1;
    if (dp) s += 1;
    if (isCash) s += 1;
    if (hasHotWord) s += 1;
    if (/\b(wa|whatsapp|ambil|pesan|booking|spk)\b/i.test(t)) s += 1;
    if (s >= 2) return 'PANAS';
    if (s >= 1 || hasLeadWord) return 'HANGAT';
    return null;
  }

  function formatDp(dp) {
    var n = Number(dp);
    if (!n || isNaN(n)) return '';
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function buildFollowUpText(item) {
    var parts = ['Halo kak ' + (item.user || '') + ', makasih sudah mampir di live Daya Motor Cibiru ya!'];
    if (item.motor) {
      parts.push('Terkait pertanyaan unit *' + item.motor + '*' + (item.dp ? ' (DP sekitar ' + formatDp(item.dp) + ')' : (item.isCash ? ' (cash)' : '')) + ', unit ready dan bisa bantu proses cepat.');
    } else if (item.comment) {
      parts.push('Terkait komentar "' + item.comment.slice(0, 80) + '", saya siap bantu hitungkan detail promonya.');
    }
    parts.push('Boleh info rencana domisili & pilihan tenornya kak? — Dion Prayoga');
    return parts.join(' ');
  }

  function copyText(txt, doneLabel) {
    var ok = function () { showMiniToast(doneLabel || 'Pesan disalin'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(ok).catch(function () { fallbackCopy(txt, ok); });
        return;
      }
    } catch (e) {}
    fallbackCopy(txt, ok);
  }

  function fallbackCopy(txt, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      if (cb) cb();
    } catch (e) {}
  }

  function playHotPing() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1174, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
      setTimeout(function () { try { ctx.close(); } catch (e) {} }, 350);
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('hondaLeadsHubCss')) return;
    var st = document.createElement('style');
    st.id = 'hondaLeadsHubCss';
    st.textContent = [
      '#hlhDeckBtn {',
      '  display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 9px;',
      '  border-radius: 999px; border: 1px solid rgba(255,255,255,0.12); background: #2C2C2E;',
      '  color: #F5F5F7; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap;',
      '  margin-left: 6px; flex: 0 0 auto;',
      '}',
      '#hlhDeckBtn.has-hot { border-color: rgba(255,159,10,0.55); color: #FFD699; }',
      '#hlhDeckBtn .hlh-cnt { display: inline-flex; align-items: center; justify-content: center; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px; background: #FF9F0A; color: #121214; font-size: 10px; font-weight: 700; }',
      '#hlhDeckBtn:not(.has-hot) .hlh-cnt { background: rgba(255,255,255,0.16); color: #F5F5F7; }',
      '#hlhToast {',
      '  position: fixed; left: 16px; right: 16px; bottom: 16px; z-index: 99998;',
      '  background: #1C1C1E; color: #F5F5F7; border: 1px solid rgba(255,255,255,0.14);',
      '  border-radius: 14px; padding: 10px 12px; display: flex; align-items: center; gap: 10px;',
      '  box-shadow: 0 12px 32px rgba(0,0,0,0.45); transform: translateY(130%); opacity: 0;',
      '  transition: transform 0.24s cubic-bezier(0.22,1,0.36,1), opacity 0.2s ease; pointer-events: none;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;',
      '}',
      '#hlhToast.is-show { transform: translateY(0); opacity: 1; pointer-events: auto; }',
      '#hlhToast .hlh-dot { width: 8px; height: 8px; border-radius: 50%; background: #FF9F0A; flex: 0 0 auto; }',
      '#hlhToast .hlh-t-body { flex: 1 1 auto; min-width: 0; font-size: 12px; line-height: 1.3; }',
      '#hlhToast .hlh-t-body strong { display: block; font-size: 12px; color: #FFFFFF; }',
      '#hlhToast .hlh-t-body span { display: block; color: #C7C7CC; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '#hlhBackdrop { position: fixed; inset: 0; z-index: 99990; background: rgba(0,0,0,0.58); display: none; }',
      '#hlhBackdrop.is-open { display: block; }',
      '#hondaLeadsSheet {',
      '  position: fixed; left: 0; right: 0; bottom: 0; z-index: 99991;',
      '  background: #1C1C1E; color: #F5F5F7; border-radius: 22px 22px 0 0;',
      '  border-top: 1px solid rgba(255,255,255,0.12); max-height: 82vh;',
      '  display: flex; flex-direction: column; transform: translateY(105%);',
      '  transition: transform 0.26s cubic-bezier(0.22,1,0.36,1);',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;',
      '  padding-bottom: max(14px, env(safe-area-inset-bottom, 12px));',
      '}',
      '#hondaLeadsSheet.is-open { transform: translateY(0); }',
      '.hlh-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px 8px; border-bottom: 1px solid rgba(255,255,255,0.08); }',
      '.hlh-title { font-size: 15px; font-weight: 700; letter-spacing: -0.01em; }',
      '.hlh-sub { font-size: 11px; color: #8E8E93; margin-top: 1px; }',
      '.hlh-close { width: 30px; height: 30px; border-radius: 50%; border: 0; background: #2C2C2E; color: #F5F5F7; font-size: 16px; cursor: pointer; }',
      '.hlh-rust-card { margin: 10px 16px 6px; padding: 10px 12px; border-radius: 14px; background: #252528; border: 1px solid rgba(255,255,255,0.08); }',
      '.hlh-rust-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11.5px; color: #E5E5EA; }',
      '.hlh-rust-meta { font-size: 11px; color: #8E8E93; margin-top: 3px; }',
      '.hlh-actions { display: flex; gap: 6px; margin-top: 8px; }',
      '.hlh-act { flex: 1; height: 32px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.09); background: #2C2C2E; color: #F5F5F7; font-size: 11.5px; font-weight: 600; cursor: pointer; }',
      '.hlh-act.primary { background: #F5F5F7; color: #121214; border-color: transparent; }',
      '.hlh-audit-box { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: #18181A; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 10.5px; color: #D1D1D6; white-space: pre-wrap; line-height: 1.35; }',
      '.hlh-filters { display: flex; gap: 6px; padding: 6px 16px 8px; overflow-x: auto; }',
      '.hlh-pill { flex: 0 0 auto; height: 28px; padding: 0 11px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.10); background: #252528; color: #C7C7CC; font-size: 11.5px; font-weight: 600; cursor: pointer; }',
      '.hlh-pill.is-active { background: #F5F5F7; color: #121214; border-color: transparent; }',
      '.hlh-list { flex: 1 1 auto; overflow-y: auto; padding: 2px 16px 10px; display: flex; flex-direction: column; gap: 8px; -webkit-overflow-scrolling: touch; }',
      '.hlh-empty { text-align: center; color: #8E8E93; font-size: 12.5px; padding: 28px 12px; }',
      '.hlh-card { background: #252528; border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 10px 12px; }',
      '.hlh-card.is-hot { border-color: rgba(255,159,10,0.42); }',
      '.hlh-c-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px; }',
      '.hlh-badges { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }',
      '.hlh-badge { font-size: 9.5px; font-weight: 700; padding: 2px 6px; border-radius: 6px; letter-spacing: 0.03em; }',
      '.hlh-badge.hot { background: rgba(255,159,10,0.2); color: #FFB340; }',
      '.hlh-badge.warm { background: rgba(255,255,255,0.10); color: #E5E5EA; }',
      '.hlh-badge.acct { background: #2C2C2E; color: #AEAEB2; }',
      '.hlh-user { font-size: 12.5px; font-weight: 700; color: #F5F5F7; }',
      '.hlh-time { font-size: 10px; color: #8E8E93; white-space: nowrap; }',
      '.hlh-comment { font-size: 12.5px; color: #E5E5EA; line-height: 1.35; margin: 3px 0 6px; }',
      '.hlh-meta { font-size: 11px; color: #AEAEB2; margin-bottom: 8px; }',
      '.hlh-c-btns { display: flex; gap: 6px; }',
      '.hlh-wa { flex: 1; height: 32px; border-radius: 10px; border: 0; background: #16A34A; color: #FFFFFF; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px; }',
      '.hlh-copy { height: 32px; padding: 0 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); background: #2C2C2E; color: #F5F5F7; font-size: 12px; font-weight: 600; cursor: pointer; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureToast() {
    var el = document.getElementById('hlhToast');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'hlhToast';
    el.innerHTML = '<div class="hlh-dot"></div><div class="hlh-t-body"><strong></strong><span></span></div>';
    el.addEventListener('click', function () {
      el.classList.remove('is-show');
      openSheet();
    });
    document.body.appendChild(el);
    return el;
  }

  var toastTimer = null;
  function showMiniToast(title, subtitle) {
    var el = ensureToast();
    el.querySelector('strong').textContent = title || 'Honda Leads';
    el.querySelector('span').textContent = subtitle || '';
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 3200);
  }

  function ensureDeckButton() {
    var deck = document.getElementById('honda-ps-deck');
    if (!deck) return;
    var existing = document.getElementById('hlhDeckBtn');
    if (!existing) {
      var btn = document.createElement('button');
      btn.id = 'hlhDeckBtn';
      btn.type = 'button';
      btn.innerHTML = 'Leads <span class="hlh-cnt">0</span>';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openSheet();
      });
      var flame = deck.querySelector('#psdFlamePromoBtn');
      if (flame && flame.parentNode) {
        flame.parentNode.insertBefore(btn, flame);
      } else {
        var top = deck.querySelector('.psd-tabs-row, .psd-top, .psd-head');
        if (top) top.appendChild(btn);
      }
      existing = btn;
    }
    var hotCount = leads.filter(function (x) { return x.score === 'PANAS'; }).length;
    var total = leads.length;
    var cnt = existing.querySelector('.hlh-cnt');
    if (cnt) cnt.textContent = hotCount > 0 ? hotCount : total;
    existing.classList.toggle('has-hot', hotCount > 0);
  }

  function ensureSheet() {
    if (document.getElementById('hondaLeadsSheet')) return;
    var bd = document.createElement('div');
    bd.id = 'hlhBackdrop';
    bd.addEventListener('click', closeSheet);
    document.body.appendChild(bd);

    var sh = document.createElement('div');
    sh.id = 'hondaLeadsSheet';
    sh.innerHTML = [
      '<div class="hlh-head">',
      '  <div><div class="hlh-title">Prospek Live & Rust Engine</div><div class="hlh-sub" id="hlhSubCount">0 prospek tersimpan</div></div>',
      '  <button class="hlh-close" type="button" aria-label="Tutup">×</button>',
      '</div>',
      '<div class="hlh-rust-card">',
      '  <div class="hlh-rust-row"><strong id="hlhRustTitle">Termux Rust (:8081)</strong><span id="hlhRustState">Mengecek...</span></div>',
      '  <div class="hlh-rust-meta" id="hlhRustMeta">Auto audio-trim WAV + auto fuzzy + auto log per akun</div>',
      '  <div class="hlh-actions">',
      '    <button class="hlh-act primary" type="button" id="hlhSyncBtn">Sync Leads</button>',
      '    <button class="hlh-act" type="button" id="hlhAuditBtn">Audit Cache</button>',
      '    <button class="hlh-act" type="button" id="hlhClearBtn">Bersihkan</button>',
      '  </div>',
      '  <div class="hlh-audit-box" id="hlhAuditBox" style="display:none;"></div>',
      '</div>',
      '<div class="hlh-filters">',
      '  <button class="hlh-pill is-active" data-f="all">Semua</button>',
      '  <button class="hlh-pill" data-f="PANAS">PANAS</button>',
      '  <button class="hlh-pill" data-f="bandung_honda">@bandung_honda</button>',
      '  <button class="hlh-pill" data-f="bintang_honda">@bintang_honda</button>',
      '</div>',
      '<div class="hlh-list" id="hlhList"></div>'
    ].join('\n');
    document.body.appendChild(sh);

    sh.querySelector('.hlh-close').addEventListener('click', closeSheet);
    sh.querySelector('#hlhSyncBtn').addEventListener('click', function () { syncFromServer(true); });
    sh.querySelector('#hlhAuditBtn').addEventListener('click', runAudit);
    sh.querySelector('#hlhClearBtn').addEventListener('click', function () {
      leads = [];
      saveLeads();
      ensureDeckButton();
      renderList();
      showMiniToast('Daftar prospek dibersihkan');
    });
    sh.querySelectorAll('.hlh-pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeFilter = pill.getAttribute('data-f') || 'all';
        sh.querySelectorAll('.hlh-pill').forEach(function (p) {
          p.classList.toggle('is-active', p === pill);
        });
        renderList();
      });
    });
  }

  function openSheet() {
    ensureSheet();
    sheetOpen = true;
    document.getElementById('hlhBackdrop').classList.add('is-open');
    document.getElementById('hondaLeadsSheet').classList.add('is-open');
    renderList();
    fetchHealth();
  }

  function closeSheet() {
    sheetOpen = false;
    var bd = document.getElementById('hlhBackdrop');
    var sh = document.getElementById('hondaLeadsSheet');
    if (bd) bd.classList.remove('is-open');
    if (sh) sh.classList.remove('is-open');
  }

  function fetchHealth() {
    var stEl = document.getElementById('hlhRustState');
    var metaEl = document.getElementById('hlhRustMeta');
    if (!stEl || !metaEl) return;
    fetch(TTS_BASE + '/health', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        lastRustInfo = d;
        var ok = !!(d && d.ok);
        var rust = !!(d && d.rustEngine);
        var trimOk = (d && d.stats && d.stats.rustTrimOk) ? d.stats.rustTrimOk : 0;
        stEl.textContent = ok ? (rust ? 'AKTIF • Rust ON' : 'AKTIF • Rust OFF') : 'Offline';
        stEl.style.color = ok && rust ? '#30D158' : '#FFB340';
        metaEl.textContent = (d.version || 'v6.3') + ' • WAV: ' + (d.cacheFiles || 0) + ' • Trim: ' + trimOk + ' • Slot: ' + (d.availableSlots || 0) + '/' + (d.totalSlots || 0);
      })
      .catch(function () {
        stEl.textContent = 'Offline (:8081)';
        stEl.style.color = '#8E8E93';
        metaEl.textContent = 'Menampilkan prospek lokal browser sesi ini.';
      });
  }

  function runAudit() {
    var box = document.getElementById('hlhAuditBox');
    if (!box) return;
    box.style.display = 'block';
    box.textContent = 'Menjalankan audit cache Rust...';
    fetch(TTS_BASE + '/audit', { cache: 'no-store' })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        lastAuditText = txt.trim();
        box.textContent = lastAuditText || 'Kosong';
      })
      .catch(function () {
        box.textContent = 'Tidak bisa terhubung ke http://127.0.0.1:8081/audit';
      });
  }

  function parseRustLeadsText(txt) {
    var added = 0;
    var lines = String(txt || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      var m = line.match(/\[(PANAS|HANGAT)\]\s*(?:@?([a-z0-9_.-]+)\s*[|•-])?\s*([^:]+):\s*(.+)$/i);
      if (m) {
        var addedOk = addLeadInternal({
          score: m[1].toUpperCase(),
          account: normAccount(m[2] || ''),
          user: m[3].trim(),
          comment: m[4].trim(),
          ts: Date.now()
        }, true);
        if (addedOk) added++;
      }
    }
    return added;
  }

  function syncFromServer(notify) {
    fetch(TTS_BASE + '/leads', { cache: 'no-store' })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        var added = 0;
        var trimmed = txt.trim();
        if (trimmed.charAt(0) === '[' || trimmed.charAt(0) === '{') {
          try {
            var data = JSON.parse(trimmed);
            var arr = Array.isArray(data) ? data : (data.leads || []);
            arr.forEach(function (item) {
              if (addLeadInternal(item, true)) added++;
            });
          } catch (e) {
            added = parseRustLeadsText(txt);
          }
        } else {
          added = parseRustLeadsText(txt);
        }
        saveLeads();
        ensureDeckButton();
        renderList();
        var box = document.getElementById('hlhAuditBox');
        if (box && added === 0 && trimmed) {
          box.style.display = 'block';
          box.textContent = trimmed.slice(0, 600);
        }
        if (notify) showMiniToast('Sync selesai', added > 0 ? ('+' + added + ' prospek baru dari Termux') : 'Tidak ada prospek baru');
      })
      .catch(function () {
        if (notify) showMiniToast('Sync gagal', 'Pastikan server :8081 aktif di Termux');
      });
  }

  function renderList() {
    var listEl = document.getElementById('hlhList');
    var subEl = document.getElementById('hlhSubCount');
    if (!listEl || !subEl) return;
    var hotCnt = leads.filter(function (x) { return x.score === 'PANAS'; }).length;
    subEl.textContent = leads.length + ' prospek (' + hotCnt + ' PANAS)';

    var filtered = leads.filter(function (item) {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'PANAS') return item.score === 'PANAS';
      return item.account === activeFilter;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div class="hlh-empty">Belum ada prospek di filter ini.<br>Komentar live yang tanya motor/DP/cash/WA akan muncul otomatis di sini.</div>';
      return;
    }

    listEl.innerHTML = '';
    filtered.slice(0, 80).forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'hlh-card' + (item.score === 'PANAS' ? ' is-hot' : '');
      var timeStr = '';
      try {
        var d = new Date(item.ts || Date.now());
        timeStr = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } catch (e) {}

      var metaParts = [];
      if (item.motor) metaParts.push('Unit: ' + item.motor);
      if (item.dp) metaParts.push('DP: ' + formatDp(item.dp));
      if (item.isCash) metaParts.push('Cash');

      card.innerHTML = [
        '<div class="hlh-c-top">',
        '  <div class="hlh-badges">',
        '    <span class="hlh-badge ' + (item.score === 'PANAS' ? 'hot' : 'warm') + '">' + (item.score || 'HANGAT') + '</span>',
        '    <span class="hlh-badge acct">@' + escapeHtml(item.account || 'bandung_honda') + '</span>',
        '    <span class="hlh-user">' + escapeHtml(item.user || 'penonton') + '</span>',
        '  </div>',
        '  <span class="hlh-time">' + escapeHtml(timeStr) + '</span>',
        '</div>',
        '<div class="hlh-comment">' + escapeHtml(item.comment || '') + '</div>',
        metaParts.length ? '<div class="hlh-meta">' + escapeHtml(metaParts.join(' • ')) + '</div>' : '',
        '<div class="hlh-c-btns">',
        '  <button class="hlh-wa" type="button">Follow-up WA</button>',
        '  <button class="hlh-copy" type="button">Salin</button>',
        '</div>'
      ].join('');

      var followTxt = buildFollowUpText(item);
      card.querySelector('.hlh-wa').addEventListener('click', function () {
        copyText(followTxt, 'Pesan follow-up disalin & membuka WA');
        try {
          window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(followTxt), '_blank');
        } catch (e) {}
      });
      card.querySelector('.hlh-copy').addEventListener('click', function () {
        copyText(followTxt, 'Teks follow-up disalin');
      });
      listEl.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function addLeadInternal(raw, silent) {
    if (!raw || !raw.comment) return false;
    var motor = raw.motor || (raw.rustFuzzy && raw.rustFuzzy.motor) || '';
    if (motor && /^Motor:/i.test(motor)) motor = motor.replace(/^Motor:\s*/i, '');
    if (motor && motor.charAt(0) === '-') motor = '';
    var dp = raw.dp || null;
    var isCash = Boolean(raw.isCash || raw.cash || (raw.rustFuzzy && raw.rustFuzzy.cash));

    if (!motor && window.HondaFastEngine && window.HondaFastEngine.fuzzyMatchMotor) {
      var fm = window.HondaFastEngine.fuzzyMatchMotor(raw.comment);
      if (fm && fm.motor) motor = fm.motor;
    }
    if (!dp && window.HondaFastEngine && window.HondaFastEngine.parseDpTypo) {
      var fd = window.HondaFastEngine.parseDpTypo(raw.comment);
      if (fd) dp = fd;
    }
    if (!isCash && window.HondaFastEngine && window.HondaFastEngine.isCashTypo) {
      isCash = window.HondaFastEngine.isCashTypo(raw.comment);
    }

    var score = raw.score || scoreLead(raw.comment, motor, dp, isCash);
    if (!score) return false;

    var item = {
      account: normAccount(raw.account),
      user: String(raw.user || 'penonton').trim() || 'penonton',
      comment: String(raw.comment || '').trim().slice(0, 180),
      motor: motor || '',
      dp: dp,
      isCash: isCash,
      score: score,
      ts: raw.ts || Date.now()
    };
    var key = makeKey(item);
    for (var i = 0; i < leads.length; i++) {
      if (makeKey(leads[i]) === key) return false;
    }
    leads.unshift(item);
    if (leads.length > MAX_LEADS) leads.length = MAX_LEADS;
    if (!silent) {
      saveLeads();
      ensureDeckButton();
      if (sheetOpen) renderList();
      if (score === 'PANAS' && Date.now() - lastToastAt > 4000) {
        lastToastAt = Date.now();
        playHotPing();
        try { if (navigator.vibrate) navigator.vibrate([40, 30, 40]); } catch (e) {}
        showMiniToast('HOT LEAD • @' + item.account, item.user + ': ' + item.comment);
      }
    }
    return true;
  }

  window.HondaLeadsHub = {
    ingest: function (ev) { return addLeadInternal(ev, false); },
    open: openSheet,
    close: closeSheet,
    sync: function () { syncFromServer(true); },
    list: function () { return leads.slice(); }
  };

  function boot() {
    injectStyles();
    ensureDeckButton();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 600);
  setTimeout(boot, 1600);
  setInterval(ensureDeckButton, 3000);
})();
