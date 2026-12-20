/* =========================================================
   consumer-insights.js — Analisis Bahasa, Niat & Korelasi Konsumen
   Berjalan pasif (read-only) dari data HondaDebugLog tanpa
   mengganggu simulasi, voice, stickman, atau tampilan utama live.
   ========================================================= */
(function () {
  'use strict';

  var MOTOR_PATTERNS = [
    { key: 'beat', label: 'BeAT', re: /\b(beat|bit|bt|beatt|street|deluxe)\b/ },
    { key: 'genio', label: 'Genio', re: /\b(genio|genyo|jenio)\b/ },
    { key: 'scoopy', label: 'Scoopy', re: /\b(scoopy|scopi|skopi|scupy|skupi|scpy)\b/ },
    { key: 'vario125', label: 'Vario 125', re: /\b(vario\s*125|v125|var125|vario125)\b/ },
    { key: 'vario160', label: 'Vario 160', re: /\b(vario\s*160|vario\s*evo|v160|var160|vario160|vario)\b/ },
    { key: 'stylo', label: 'Stylo 160', re: /\b(stylo|stilo|styllo|styloo)\b/ },
    { key: 'pcx', label: 'PCX 160', re: /\b(pcx|pcx\s*160|p\s*c\s*x|roadsync)\b/ },
    { key: 'adv', label: 'ADV 160', re: /\b(adv|adv\s*160|a\s*d\s*v)\b/ },
    { key: 'cbr', label: 'CBR', re: /\b(cbr|cb\s*r|cbr150|cbr250)\b/ },
    { key: 'supra', label: 'Supra', re: /\b(supra|suprax)\b/ },
    { key: 'revo', label: 'Revo', re: /\b(revo)\b/ },
    { key: 'sonic', label: 'Sonic', re: /\b(sonic)\b/ },
    { key: 'verza', label: 'Verza', re: /\b(verza|cb150\s*verza)\b/ }
  ];

  var INTENT_PATTERNS = [
    { key: 'stok_ready', label: 'Stok / Ready / Indent', temp: 'hot', re: /\b(ready|redi|redy|rdy|stok|stock|kosong|ada unit|indent|inden|indn|indenan|nunggu|antri|berapa lama|estimasi unit)\b/ },
    { key: 'warna', label: 'Tanya Warna', temp: 'warm', re: /\b(warna|warnanya|warnana|wrn|wrna|kelir|doff|dop|matte|glossy|glosy|hitam|item|putih|merah|beureum|krem|cream|coklat|cokelat|biru|hijau|hejo|silver|abu|pink|kuning|beige)\b/ },
    { key: 'dp_cicilan', label: 'DP / Cicilan / Tenor', temp: 'hot', re: /\b(dp|depe|uang muka|angsuran|cicilan|cicil|bulan|bln|tahun|thn|tenor|ringan|murah|paling murah|termurah|minimal|min dp|jt|juta|rb|ribu)\b/ },
    { key: 'harga_otr', label: 'Harga / Cash / OTR', temp: 'warm', re: /\b(harga|harganya|hargana|otr|cash|cas|kesh|tunai|berapaan|brp|sabaraha|piro)\b/ },
    { key: 'perbandingan', label: 'Bandingkan Tipe', temp: 'warm', re: /\b(beda|bedanya|bedana|perbedaan|bagusan|mending|rekomendasi|rekomen|pilih mana|lebih enak|lebih bagus|vs|dibanding|compare)\b/ },
    { key: 'spesifikasi', label: 'Fitur / Spesifikasi', temp: 'warm', re: /\b(cc|irit|bensin|bagasi|jok|tinggi|pendek|kunci|keyless|smartkey|remote|rem|abs|cbs|iss|idling|bobot|berat|lampu|charger|usb|speedometer|helm in)\b/ },
    { key: 'tukar_tambah', label: 'Tukar Tambah / Trade-in', temp: 'hot', re: /\b(tukar tambah|tukertambah|tuker tambah|tukertmbh|tkr tmbh|tkr tambah|tt\b|trade\s*in|tradein|over kredit|oper kredit|motor lama|jual dulu)\b/ },
    { key: 'area_ktp', label: 'KTP / Domisili / Luar Kota', temp: 'hot', re: /\b(ktp luar|luar kota|luar bandung|luar bdg|luar jabar|domisili|ngontrak|kontrakan|kos|ngekos|kost|beda alamat|beda domisili|pindahan|stnk|bpkb|plat)\b/ },
    { key: 'proses_acc', label: 'Proses / ACC / BI Checking', temp: 'hot', re: /\b(acc|approve|aproval|lolos|ditolak|reject|bi checking|bichecking|bi cek|slik|slk|kol|galbay|telat bayar|survey|survei|srvy|surve|surpey|berkas|syarat|syaratna|syrt|saratna|ktp|kk|slip gaji|proses|prss|cair)\b/ },
    { key: 'pengiriman', label: 'Pengiriman / Ongkir', temp: 'hot', re: /\b(kirim|pengiriman|ongkir|ongkr|ongkirna|gratis ongkir|grts ongkir|free ongkir|dianter|diantar|cover area|bisa kirim|ambil sendiri|jemput)\b/ },
    { key: 'promo_bonus', label: 'Promo / Diskon / Bonus', temp: 'warm', re: /\b(promo|promonya|diskon|discount|potongan|cashback|bonus|hadiah|gratis|free|helm|jaket|oli|servis|service|garansi)\b/ },
    { key: 'kontak_lokasi', label: 'Kontak / WA / Lokasi', temp: 'hot', re: /\b(wa|whatsapp|wasap|no wa|nowa|nomer|nomor|kontak|sales|admin|dm|japri|lokasi|alamat|dealer|deler|showroom|sorum|dimana|di mana|dmna|maps|shareloc)\b/ }
  ];

  var STOPWORDS = {
    'yg': 1, 'yang': 1, 'dan': 1, 'di': 1, 'ke': 1, 'dari': 1, 'ini': 1, 'itu': 1,
    'ada': 1, 'ga': 1, 'gak': 1, 'nggak': 1, 'gk': 1, 'tdk': 1, 'tidak': 1, 'ya': 1,
    'yah': 1, 'kah': 1, 'dong': 1, 'sih': 1, 'kan': 1, 'nya': 1, 'aku': 1, 'saya': 1,
    'gue': 1, 'gw': 1, 'kamu': 1, 'lu': 1, 'kak': 1, 'min': 1, 'bang': 1, 'bg': 1,
    'mas': 1, 'mba': 1, 'mbak': 1, 'kang': 1, 'teh': 1, 'bro': 1, 'bos': 1, 'om': 1,
    'a': 1, 'aa': 1, 'atuh': 1, 'mah': 1, 'teh': 1, 'teh': 1, 'eta': 1, 'aya': 1,
    'teu': 1, 'na': 1, 'bisa': 1, 'mau': 1, 'pengen': 1, 'pingin': 1, 'moal': 1,
    'kalo': 1, 'kalau': 1, 'kl': 1, 'klu': 1, 'untuk': 1, 'buat': 1, 'aja': 1,
    'saja': 1, 'lah': 1, 'deh': 1, 'kok': 1, 'juga': 1, 'jg': 1, 'dgn': 1, 'dengan': 1,
    'sama': 1, 'sm': 1, 'tapi': 1, 'tp': 1, 'udah': 1, 'udh': 1, 'sudah': 1, 'belum': 1,
    'blm': 1, 'gimana': 1, 'gmn': 1, 'berapa': 1, 'brp': 1, 'apa': 1, 'mana': 1,
    'nya': 1, 'pun': 1, 'nih': 1, 'tuh': 1, 'tanya': 1, 'nanya': 1, 'dong': 1,
    'tolong': 1, 'info': 1, 'cekin': 1, 'cek': 1, 'coba': 1, 'tes': 1, 'test': 1
  };

  function normalizeText(raw) {
    return String(raw || '').toLowerCase()
      .replace(/[.,?!:;()\[\]"'\/\\\-]+/g, ' ')
      .replace(/(.)\1{2,}/g, '$1$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function detectMotors(low) {
    var found = [];
    for (var i = 0; i < MOTOR_PATTERNS.length; i++) {
      var p = MOTOR_PATTERNS[i];
      if (p.re.test(low)) {
        // Hindari double count vario125 + vario160 saat user spesifik bilang vario 125
        if (p.key === 'vario160' && found.indexOf('vario125') !== -1 && !/\b(160|evo)\b/.test(low)) {
          continue;
        }
        found.push(p.key);
      }
    }
    return found;
  }

  function detectIntents(low) {
    var found = [];
    var hasHot = false;
    var hasWarm = false;
    for (var i = 0; i < INTENT_PATTERNS.length; i++) {
      var p = INTENT_PATTERNS[i];
      if (p.re.test(low)) {
        found.push(p.key);
        if (p.temp === 'hot') hasHot = true;
        else if (p.temp === 'warm') hasWarm = true;
      }
    }
    var leadTemp = hasHot ? 'hot' : (hasWarm ? 'warm' : 'cold');
    return { intents: found, leadTemp: leadTemp };
  }

  function labelForMotor(key) {
    for (var i = 0; i < MOTOR_PATTERNS.length; i++) {
      if (MOTOR_PATTERNS[i].key === key) return MOTOR_PATTERNS[i].label;
    }
    return key;
  }

  function labelForIntent(key) {
    for (var i = 0; i < INTENT_PATTERNS.length; i++) {
      if (INTENT_PATTERNS[i].key === key) return INTENT_PATTERNS[i].label;
    }
    return key;
  }

  function inc(map, key) {
    map[key] = (map[key] || 0) + 1;
  }

  function topEntries(map, limit, labelFn) {
    return Object.keys(map)
      .map(function (k) { return { key: k, label: labelFn ? labelFn(k) : k, count: map[k] }; })
      .sort(function (a, b) { return b.count - a.count; })
      .slice(0, limit || 10);
  }

  function analyzeEntries(rawEntries) {
    var list = Array.isArray(rawEntries) ? rawEntries : (
      (window.HondaDebugLog && typeof window.HondaDebugLog.getEntries === 'function')
        ? window.HondaDebugLog.getEntries()
        : []
    );

    var motorCounts = {};
    var intentCounts = {};
    var corrCounts = {};
    var unrecWords = {};
    var leadCounts = { hot: 0, warm: 0, cold: 0 };
    var unrecSamples = [];
    var basicGaps = [];
    var analyzedCount = 0;

    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || !e.comment) continue;
      if (e.type !== 'sim' && e.type !== 'info' && e.type !== 'unrecognized' && e.type !== 'dropped') continue;

      var low = normalizeText(e.comment);
      if (!low) continue;
      analyzedCount++;

      var motors = detectMotors(low);
      // Jika tidak menyebut motor di teks tapi simulasi punya motor aktif, jangan paksa korelasi untuk info/unrecognized
      var intRes = detectIntents(low);
      var intents = intRes.intents;
      leadCounts[intRes.leadTemp]++;

      for (var m = 0; m < motors.length; m++) inc(motorCounts, motors[m]);
      for (var it = 0; it < intents.length; it++) inc(intentCounts, intents[it]);

      if (motors.length && intents.length) {
        for (var m2 = 0; m2 < motors.length; m2++) {
          for (var it2 = 0; it2 < intents.length; it2++) {
            inc(corrCounts, motors[m2] + '::' + intents[it2]);
          }
        }
      }

      // Tangkap pertanyaan basic/penting yang saat ini masih masuk "info" umum atau "unrecognized"
      if (e.type === 'unrecognized' || (e.type === 'info' && e.topic === 'promo' && motors.length)) {
        basicGaps.push({
          t: e.t || '',
          user: e.user || '',
          comment: e.comment,
          logType: e.type,
          motors: motors.map(labelForMotor),
          intents: intents.map(labelForIntent),
          leadTemp: intRes.leadTemp
        });
      }

      if (e.type === 'unrecognized') {
        if (unrecSamples.length < 30) {
          unrecSamples.push({ t: e.t || '', comment: e.comment, motors: motors, intents: intents });
        }
        var tokens = low.split(' ');
        for (var tk = 0; tk < tokens.length; tk++) {
          var w = tokens[tk];
          if (w.length >= 2 && !STOPWORDS[w] && !/^\d+$/.test(w)) {
            inc(unrecWords, w);
          }
        }
      }
    }

    var topCorrelations = Object.keys(corrCounts)
      .map(function (k) {
        var parts = k.split('::');
        return {
          motor: labelForMotor(parts[0]),
          intent: labelForIntent(parts[1]),
          count: corrCounts[k]
        };
      })
      .sort(function (a, b) { return b.count - a.count; })
      .slice(0, 15);

    return {
      generatedAt: new Date().toISOString(),
      analyzedComments: analyzedCount,
      leadTemperature: leadCounts,
      topMotors: topEntries(motorCounts, 12, labelForMotor),
      topIntents: topEntries(intentCounts, 12, labelForIntent),
      topCorrelations: topCorrelations,
      topUnrecognizedWords: topEntries(unrecWords, 20, null),
      basicQuestionGaps: basicGaps.slice(-40).reverse(),
      unrecognizedSamples: unrecSamples.slice(-30).reverse()
    };
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function exportReport() {
    var d = new Date();
    var report = analyzeEntries();
    var blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'honda-consumer-insight-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
    return report;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('honda-insight-style')) return;
    var st = document.createElement('style');
    st.id = 'honda-insight-style';
    st.textContent = [
      '#honda-insight-modal{position:fixed;inset:0;z-index:2147483646;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.52);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:12px;}',
      '#honda-insight-modal.is-open{display:flex;}',
      '.hins-card{width:100%;max-width:560px;max-height:84vh;background:var(--surface,#fff);color:var(--text,#111);border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,0.32);display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(128,128,128,0.2);font-family:inherit;}',
      '.hins-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid rgba(128,128,128,0.16);}',
      '.hins-title{font-size:14px;font-weight:800;}',
      '.hins-sub{font-size:10.5px;opacity:0.68;font-weight:600;}',
      '.hins-close{border:none;background:rgba(128,128,128,0.16);color:inherit;width:28px;height:28px;border-radius:999px;font-size:16px;font-weight:700;cursor:pointer;display:grid;place-items:center;}',
      '.hins-body{flex:1;overflow-y:auto;padding:10px 14px;display:flex;flex-direction:column;gap:10px;font-size:11.5px;}',
      '.hins-leads{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}',
      '.hins-lead{background:rgba(128,128,128,0.09);border-radius:10px;padding:7px 6px;text-align:center;}',
      '.hins-lead strong{display:block;font-size:16px;font-weight:800;line-height:1.1;}',
      '.hins-lead span{font-size:9.5px;opacity:0.74;font-weight:700;}',
      '.hins-sec-title{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.4px;opacity:0.7;margin-bottom:4px;}',
      '.hins-chips{display:flex;flex-wrap:wrap;gap:5px;}',
      '.hins-chip{background:rgba(128,128,128,0.11);border-radius:999px;padding:3px 8px;font-size:10.5px;font-weight:700;}',
      '.hins-row{background:rgba(128,128,128,0.07);border-radius:9px;padding:6px 8px;margin-bottom:4px;line-height:1.35;}',
      '.hins-foot{display:flex;gap:8px;padding:10px 14px 14px;border-top:1px solid rgba(128,128,128,0.16);}',
      '.hins-btn{flex:1;border:none;border-radius:11px;padding:9px 10px;font-size:12px;font-weight:800;cursor:pointer;background:#4A1120;color:#fff;border:0.5px solid #631B2E;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function renderChips(items, emptyText) {
    if (!items || !items.length) return '<span style="opacity:0.55;font-size:11px">' + emptyText + '</span>';
    return items.map(function (it) {
      return '<span class="hins-chip">' + escHtml(it.label) + ' <b>(' + it.count + ')</b></span>';
    }).join('');
  }

  function openPanel() {
    injectStyles();
    var modal = document.getElementById('honda-insight-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'honda-insight-modal';
      modal.innerHTML = [
        '<div class="hins-card" role="dialog" aria-label="Insight Konsumen">',
        '  <div class="hins-head">',
        '    <div><div class="hins-title">Insight Bahasa &amp; Niat Konsumen</div><div class="hins-sub">Analisis pasif dari log live (tidak mengganggu fitur lain)</div></div>',
        '    <button type="button" class="hins-close" id="hinsClose" aria-label="Tutup">×</button>',
        '  </div>',
        '  <div class="hins-body" id="hinsBody"></div>',
        '  <div class="hins-foot">',
        '    <button type="button" class="hins-btn" id="hinsDownload">Download Insight JSON</button>',
        '  </div>',
        '</div>'
      ].join('');
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closePanel(); });
      modal.querySelector('#hinsClose').addEventListener('click', closePanel);
      modal.querySelector('#hinsDownload').addEventListener('click', exportReport);
    }

    var r = analyzeEntries();
    var corrHtml = r.topCorrelations.length
      ? r.topCorrelations.slice(0, 8).map(function (c) {
          return '<div class="hins-row"><b>' + escHtml(c.motor) + '</b> × ' + escHtml(c.intent) + ' <span style="float:right;opacity:0.7"><b>' + c.count + 'x</b></span></div>';
        }).join('')
      : '<div style="opacity:0.55">Belum ada korelasi motor × topik.</div>';

    var gapHtml = r.basicQuestionGaps.length
      ? r.basicQuestionGaps.slice(0, 8).map(function (g) {
          return '<div class="hins-row"><b>"' + escHtml(g.comment) + '"</b><div style="font-size:10px;opacity:0.72">' +
            escHtml((g.motors.join(', ') || 'motor ?') + ' · ' + (g.intents.join(', ') || 'perlu kamus baru')) + '</div></div>';
        }).join('')
      : '<div style="opacity:0.55">Belum ada celah pertanyaan basic terdeteksi.</div>';

    modal.querySelector('#hinsBody').innerHTML = [
      '<div class="hins-leads">',
      '  <div class="hins-lead"><strong style="color:#FF3B30">' + r.leadTemperature.hot + '</strong><span>HOT Lead</span></div>',
      '  <div class="hins-lead"><strong style="color:#FF9500">' + r.leadTemperature.warm + '</strong><span>WARM</span></div>',
      '  <div class="hins-lead"><strong style="color:#8E8E93">' + r.leadTemperature.cold + '</strong><span>COLD</span></div>',
      '</div>',
      '<div><div class="hins-sec-title">Motor Paling Dicari</div><div class="hins-chips">' + renderChips(r.topMotors, 'Belum ada data') + '</div></div>',
      '<div><div class="hins-sec-title">Topik Pertanyaan Konsumen</div><div class="hins-chips">' + renderChips(r.topIntents, 'Belum ada data') + '</div></div>',
      '<div><div class="hins-sec-title">Korelasi Motor × Pertanyaan</div>' + corrHtml + '</div>',
      '<div><div class="hins-sec-title">Kata Baru (Tak Dipahami)</div><div class="hins-chips">' + renderChips(r.topUnrecognizedWords, 'Belum ada kata baru') + '</div></div>',
      '<div><div class="hins-sec-title">Peluang Fitur / Jawaban Basic</div>' + gapHtml + '</div>'
    ].join('');

    modal.classList.add('is-open');
  }

  function closePanel() {
    var modal = document.getElementById('honda-insight-modal');
    if (modal) modal.classList.remove('is-open');
  }

  window.HondaConsumerInsights = {
    analyze: analyzeEntries,
    exportReport: exportReport,
    openPanel: openPanel,
    closePanel: closePanel
  };
})();
