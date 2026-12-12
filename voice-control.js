/* =========================================================
   voice-control.js — VERSI FINAL (Lengkap + Stylo SE & Vario Evo 160)
   ========================================================= */
(function () {
  'use strict';

  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) return;

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = new SpeechRecognition();
  recognition.lang = 'id-ID';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  var isListening = false;
  var micBtn;

  var AVAILABLE_TENORS = [11, 17, 23, 27, 29, 33, 35];

  // === KAMUS MOTOR (Urutan dari varian spesifik ke umum) ===
  var MOTOR_MAP = [
    // 1. Varian Spesifik Beat
    { keys: ['smartkey', 'smart key', 'smardkey', 'smartki'], name: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['street', 'setrit', 'strit', 'striet'], name: 'New BeAT Street' },
    { keys: ['deluxe', 'deluks', 'delux'], name: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat', 'bit', 'biit', 'bat', 'bead'], name: 'New BeAT CBS' },

    // 2. Varian Stylo (ABS SE / Burgundy, ABS, CBS)
    { keys: ['stylo abs se', 'stylo se', 'stylo special edition', 'stylo burgundy', 'stilo burgundy', 'burgundy', 'stailo se'], name: 'New Stylo 160 ABS SE' },
    { keys: ['stylo abs', 'stilo abs', 'stailo abs'], name: 'New Stylo 160 ABS' },
    { keys: ['stylo', 'stilo', 'stailo', 'stailow', 'stylo 160', 'stylo cbs'], name: 'New Stylo 160 CBS' },

    // 3. Varian Scoopy
    { keys: ['prestige', 'prestise', 'prestij', 'stylish'], name: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy', 'skupi', 'skopy', 'scopy', 'skupy'], name: 'SCOOPY Energetic & Fashion' },

    // 4. Varian Genio
    { keys: ['genio white', 'genio putih', 'genio red blue'], name: 'GENIO CBS White & White Red Blue' },
    { keys: ['genio iss', 'geniyo iss', 'genio is'], name: 'GENIO CBS ISS' },
    { keys: ['genio', 'geniyo', 'geniow'], name: 'GENIO CBS' },

    // 5. Varian Vario (Evo 160 & 125)
    { keys: ['vario evo abs', 'vario 160 abs', 'evo abs', 'varyo evo abs'], name: 'VARIO EVO 160 ABS' },
    { keys: ['vario evo', 'vario 160', 'varyo 160', 'evo', 'bario evo', 'vario nitro'], name: 'VARIO EVO 160 CBS' },
    { keys: ['vario 125 iss', 'varyo 125 iss', 'vario iss'], name: 'All New Vario 125 CBS ISS' },
    { keys: ['vario 125', 'varyo 125', 'bario 125', 'vario seratus', 'vario', 'varyo', 'bario'], name: 'All New Vario 125 CBS' },

    // 6. Cub / Bebek (Revo & Supra)
    { keys: ['revo x', 'rebo x', 'revo eks'], name: 'NEW REVO X' },
    { keys: ['revo', 'rebo', 'revo fit'], name: 'NEW REVO FIT FI MMC' },
    { keys: ['gtr', 'supra gtr', 'supra 150'], name: 'New Supra GTR 150 Sporty' },
    { keys: ['supra sw', 'supra jari', 'supra standar'], name: 'New Supra X 125 FI SW' },
    { keys: ['supra', 'supra x', 'suprax', 'supra cw'], name: 'New Supra X 125 FI CW' },

    // 7. Big Matic & Sport
    { keys: ['pcx abs', 'pecs abs'], name: 'PCX 160 ABS' },
    { keys: ['pcx', 'pecs', 'pece', 'p c x', 'pesi x', 'p c'], name: 'PCX 160 CBS' },
    { keys: ['adv abs', 'adf abs'], name: 'ADV 160 ABS' },
    { keys: ['adv', 'adf', 'ad ef', 'a d v', 'ade v', 'adve', 'adi v', 'a de ve'], name: 'ADV 160 CBS' },
    { keys: ['sonic', 'sonik'], name: 'NEW SONIC 150 Standar MMC' },
    { keys: ['cbr', 'ciber', 'c b r'], name: 'CBR 150 R STD - BK' },
    { keys: ['cb 150', 'cb150', 'cb'], name: 'CB 150 X SE' },
    { keys: ['forza', 'forsa'], name: 'FORZA' }
  ];

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = `
      #voice-btn-float { display: flex; align-items: center; justify-content: center; gap: 6px; }
      #voice-btn-float svg { width: 16px; height: 16px; fill: currentColor; }
      #voice-btn-float.listening { animation: pulseMic 1s infinite; background: #E60012 !important; color: #FFF !important; border-color: #E60012 !important; }
      @keyframes pulseMic { 0% { box-shadow: 0 0 0 0 rgba(29,168,81,0.7); } 70% { box-shadow: 0 0 0 15px rgba(29,168,81,0); } 100% { box-shadow: 0 0 0 0 rgba(29,168,81,0); } }
      
      #voice-toast { position: fixed; bottom: 150px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.92); color: #FFF; padding: 16px 24px; border-radius: 16px; font-size: 14px; font-weight: 600; text-align: center; z-index: 9999; opacity: 0; pointer-events: none; transition: opacity 0.3s; box-shadow: 0 4px 12px rgba(0,0,0,0.3); line-height: 1.5; min-width: 280px; border: 1px solid rgba(255,255,255,0.2); backdrop-filter: blur(10px); }
      #voice-toast.show { opacity: 1; }
      #voice-toast h4 { font-size: 16px; color: #E60012; margin-bottom: 6px; font-weight: 800; text-transform: uppercase;}
      #voice-toast .row { display: flex; justify-content: space-between; margin-bottom: 4px; }
      #voice-toast .row span { color: #AAA; font-size: 12px; }
      #voice-toast .row strong { font-size: 14px; font-weight: 800; }
      #voice-toast hr { border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 8px 0; }
    `;
    document.head.appendChild(style);
  }

  function showToast(msg) {
    var toast = document.getElementById('voice-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'voice-toast';
      document.body.appendChild(toast);
    }
    toast.innerHTML = msg;
    toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 5000);
  }

  // === 1. PENERJEMAH ANGKA (Teks ke Angka) ===
  function normalizeAngka(text) {
    var res = text;
    res = res.replace(/\bsetahun\b/g, '1 tahun');
    res = res.replace(/\bsebulan\b/g, '1 bulan');
    res = res.replace(/\bsetengah tahun\b/g, '6 bulan');
    res = res.replace(/\bsetengah\b/g, '0.5');

    var puluhan = { 'dua puluh': '20', 'tiga puluh': '30', 'empat puluh': '40' };
    var satuan = { 'satu': '1', 'dua': '2', 'tiga': '3', 'empat': '4', 'lima': '5', 'enam': '6', 'tujuh': '7', 'delapan': '8', 'sembilan': '9' };
    var belasan = { 'sepuluh': '10', 'sebelas': '11', 'dua belas': '12', 'tiga belas': '13', 'empat belas': '14', 'lima belas': '15', 'enam belas': '16', 'tujuh belas': '17', 'delapan belas': '18', 'sembilan belas': '19' };

    for (var p in puluhan) {
      for (var s in satuan) {
        res = res.replace(new RegExp('\\b' + p + '\\s+' + s + '\\b', 'g'), (parseInt(puluhan[p], 10) + parseInt(satuan[s], 10)).toString());
      }
    }
    for (var p2 in puluhan) res = res.replace(new RegExp('\\b' + p2 + '\\b', 'g'), puluhan[p2]);
    for (var b in belasan) res = res.replace(new RegExp('\\b' + b + '\\b', 'g'), belasan[b]);
    for (var s2 in satuan) res = res.replace(new RegExp('\\b' + s2 + '\\b', 'g'), satuan[s2]);

    res = res.replace(/(\d+)\s*ratus/g, function(match, p1) { return (parseInt(p1, 10) * 100).toString(); });
    res = res.replace(/(\d+)\s*ribu/g, function(match, p1) { return (parseInt(p1, 10) * 1000).toString(); });
    res = res.replace(/(\d+)\s*juta/g, function(match, p1) { return (parseInt(p1, 10) * 1000000).toString(); });
    
    return res;
  }
  // === 2. DETEKSI MOTOR (MENGGUNAKAN REGEX KETAT + AUTO-MATCH DATA_MOTOR) ===
  function detectMotor(text) {
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      var item = MOTOR_MAP[i];
      for (var j = 0; j < item.keys.length; j++) {
        var key = item.keys[j];
        var safeKey = key.replace(/\s+/g, '\\s+');
        var regex = new RegExp('\\b' + safeKey + '\\b', 'i');
        if (regex.test(text)) {
          if (window.DATA_MOTOR && !window.DATA_MOTOR[item.name]) {
            var keys = Object.keys(window.DATA_MOTOR);
            for (var k = 0; k < keys.length; k++) {
              if (keys[k].toLowerCase() === item.name.toLowerCase()) return keys[k];
            }
          }
          return item.name;
        }
      }
    }
    return null;
  }

  function parseTenor(text) {
    var cleanText = normalizeAngka(text);
    var t = null;

    var mTB = cleanText.match(/(\d+)\s*(?:tahun|thn)\s*(\d+)\s*(bulan|bln)/);
    if (mTB) t = (parseInt(mTB[1], 10) * 12) + parseInt(mTB[2], 10);

    if (!t) {
      var mTK = cleanText.match(/(\d+)\s*(?:tahun|thn)\s*kurang\s*(\d+)\s*(bulan|bln)/);
      if (mTK) t = (parseInt(mTK[1], 10) * 12) - parseInt(mTK[2], 10);
    }

    if (!t) {
      var mTL = cleanText.match(/(\d+)\s*(?:tahun|thn)\s*lebih\s*(\d+)\s*(bulan|bln)/);
      if (mTL) t = (parseInt(mTL[1], 10) * 12) + parseInt(mTL[2], 10);
    }

    if (!t) {
      var mTS = cleanText.match(/(\d+[.,]?\d*)\s*(?:tahun|thn)\s*setengah/);
      if (mTS) {
        var thn = parseFloat(mTS[1].replace(',', '.'));
        t = (thn * 12) + 6;
      } else {
        var mT = cleanText.match(/(\d+[.,]\d+)\s*(tahun|thn)/);
        if (mT) t = Math.round(parseFloat(mT[1].replace(',', '.')) * 12);
      }
    }

    if (!t) {
      var mTahun = cleanText.match(/(\d+)\s*(tahun|thn)/);
      if (mTahun) t = parseInt(mTahun[1], 10) * 12;
    }

    if (!t) {
      var mBulan = cleanText.match(/(\d+)\s*(bulan|bln)/);
      if (mBulan) t = parseInt(mBulan[1], 10);
    }

    if (!t) {
      var textNoDp = cleanText.replace(/\d+\s*(juta|jt|rb|ribu)/g, '');
      var mAngka = textNoDp.match(/\b(\d+)\b/);
      if (mAngka) {
        var val = parseInt(mAngka[1], 10);
        if (val >= 10 && val <= 40) t = val;
      }
    }

    if (t) {
      return AVAILABLE_TENORS.reduce(function (prev, curr) {
        return (Math.abs(curr - t) < Math.abs(prev - t) ? curr : prev);
      });
    }
    return null;
  }

  function parseNominal(text, keyword) {
    var cleanText = normalizeAngka(text);
    var idx = cleanText.indexOf(keyword);
    if (idx === -1) return null;
    
    var sub = cleanText.substring(idx + keyword.length);
    var m = sub.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)?/);
    
    if (m) {
      var num = parseFloat(m[1].replace(',', '.'));
      var unit = (m[2] || '').toLowerCase();
      if (unit.includes('juta') || unit.includes('jt')) return Math.round(num * 1000000);
      if (unit.includes('rb') || unit.includes('ribu')) return Math.round(num * 1000);
      
      if (num < 10) return Math.round(num * 1000000);
      if (num < 1000) return Math.round(num * 1000);
      return num;
    }
    return null;
  }

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function processCommand(text) {
    showToast('🎤 Mendengar: "' + text + '"');

    var targetMotor = detectMotor(text);
    var tenor = parseTenor(text);
    var cicilanTarget = parseNominal(text, 'cicilan');
    var dpTarget = parseNominal(text, 'dp');

    if (!cicilanTarget && !dpTarget) {
      var bare = text.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)/);
      if (bare) {
        var num = parseFloat(bare[1].replace(',', '.'));
        var unit = bare[2].toLowerCase();
        if (unit.indexOf('juta') !== -1 || unit.indexOf('jt') !== -1) dpTarget = Math.round(num * 1000000);
        else dpTarget = Math.round(num * 1000);
      }
    }

    if (!targetMotor) {
      showToast('❌ Motor tidak dikenali. Coba sebut (Beat, Vario Evo, Stylo Burgundy, PCX, ADV)');
      return;
    }
    
    if (!window.DATA_MOTOR || !window.DATA_MOTOR[targetMotor]) {
      showToast('❌ Motor ' + targetMotor + ' belum ada di data.js');
      return;
    }

    document.getElementById('openPicker').click();
    
    setTimeout(function () {
      var item = document.querySelector('.motor-item[data-name="' + targetMotor + '"]');
      if (item) item.click();

      setTimeout(function () {
        var actualTenor = tenor || 35;
        if (tenor) {
          var chip = document.querySelector('.tenor-chip[data-tenor="' + tenor + '"]');
          if (chip) chip.click();
        }

        var data = window.DATA_MOTOR[targetMotor].tabel;
        var opts = Object.keys(data).map(Number).sort(function(a,b){ return a-b; });
        var bestIdx = Math.floor(opts.length / 2);
        var isReverse = cicilanTarget !== null && !dpTarget;

        if (isReverse) {
          var bestDiff = Infinity;
          for (var i = 0; i < opts.length; i++) {
            var row = data[String(opts[i])];
            var c = row ? (row[String(actualTenor)] || 0) : 0;
            var diff = Math.abs(c - cicilanTarget);
            if (diff < bestDiff) { bestDiff = diff; bestIdx = i; }
          }
        } else if (dpTarget) {
          var bestDiff2 = Infinity;
          for (var j = 0; j < opts.length; j++) {
            var diff2 = Math.abs(opts[j] - dpTarget);
            if (diff2 < bestDiff2) { bestDiff2 = diff2; bestIdx = j; }
          }
        }

        var slider = document.getElementById('dpSlider');
        if (slider) {
          slider.value = bestIdx;
          slider.dispatchEvent(new Event('input'));
        }

        var finalDp = opts[bestIdx];
        var row = data[String(finalDp)];
        var finalCicilan = row ? (row[String(actualTenor)] || 0) : 0;
        
        var html = `<h4>${targetMotor}</h4>`;
        
        if (isReverse) {
          html += `<div class="row"><span>Target Cicilan</span><strong>${formatRp(cicilanTarget)}</strong></div>`;
          html += `<div class="row"><span>Tenor</span><strong>${actualTenor} bln</strong></div>`;
          html += `<hr>`;
          html += `<div class="row"><span>DP Terdekat</span><strong style="color:#31D977; font-size:16px;">${formatRp(finalDp)}</strong></div>`;
        } else if (dpTarget) {
          html += `<div class="row"><span>Target DP</span><strong>${formatRp(dpTarget)}</strong></div>`;
          html += `<div class="row"><span>Tenor</span><strong>${actualTenor} bln</strong></div>`;
          html += `<hr>`;
          html += `<div class="row"><span>Cicilan</span><strong style="color:#E60012; font-size:16px;">${formatRp(finalCicilan)}</strong></div>`;
        } else {
          html += `<div class="row"><span>Tenor</span><strong>${actualTenor} bln</strong></div>`;
          html += `<div class="row"><span>Status</span><strong>Siap diatur</strong></div>`;
        }

        showToast(html);
      }, 500); 
    }, 500); 
  }

  function init() {
    injectStyles();
    
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) { setTimeout(init, 500); return; }
    if (document.getElementById('voice-btn-float')) return;

    micBtn = document.createElement('div');
    micBtn.id = 'voice-btn-float';
    micBtn.className = 'live-btn';
    micBtn.title = 'Perintah Suara';
    micBtn.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
      </svg>
      <span>Suara</span>
    `;
    
    actionsRow.appendChild(micBtn);

    micBtn.addEventListener('click', function () {
      if (isListening) { recognition.stop(); return; }
      try { recognition.start(); } catch (e) { showToast('❌ Error: ' + e.message); }
    });

    recognition.onstart = function () {
      isListening = true;
      micBtn.classList.add('listening');
      showToast('🎤 Silakan bicara...<br>(Misal: "Stylo Burgundy DP 3 juta setahun")');
    };
    recognition.onend = function () {
      isListening = false;
      micBtn.classList.remove('listening');
    };
    recognition.onresult = function (event) {
      var text = event.results[0][0].transcript.toLowerCase();
      processCommand(text);
    };
    recognition.onerror = function (event) { showToast('❌ Gagal: ' + event.error); };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
