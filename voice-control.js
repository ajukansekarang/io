/* =========================================================
   voice-control.js — VERSI FINAL (Kalkulasi Mundur & Tampil di Layar)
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

  var AVAILABLE_TENORS = [11, 17, 23, 29, 35];

  var MOTOR_MAP = [
    { keys: ['smartkey', 'smart key', 'smardkey'], name: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['street', 'setrit', 'strit'], name: 'New BeAT Street' },
    { keys: ['deluxe', 'deluks', 'deluks'], name: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat', 'bit', 'biit'], name: 'New BeAT CBS' },
    { keys: ['prestige', 'prestise', 'stylish'], name: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy', 'skupi', 'skopy'], name: 'SCOOPY Energetic & Fashion' },
    { keys: ['genio iss', 'geniyo iss'], name: 'GENIO CBS ISS' },
    { keys: ['genio', 'geniyo'], name: 'GENIO CBS' },
    { keys: ['vario evo', 'vario 160', 'varyo 160', 'evo'], name: 'VARIO EVO 160 CBS' },
    { keys: ['vario 125', 'varyo 125'], name: 'All New Vario 125 CBS' },
    { keys: ['vario', 'varyo'], name: 'All New Vario 125 CBS' }, 
    { keys: ['pcx', 'pecs', 'pece'], name: 'PCX 160 CBS' },
    { keys: ['adv', 'adf', 'ad ef'], name: 'ADV 160 CBS' },
    { keys: ['stylo', 'stilo'], name: 'New Stylo 160 CBS' },
    { keys: ['revo'], name: 'NEW REVO FIT FI MMC' },
    { keys: ['supra', 'supra x'], name: 'New Supra X 125 FI CW' },
    { keys: ['sonic'], name: 'NEW SONIC 150 Standar MMC' },
    { keys: ['cbr'], name: 'CBR 150 R STD - BK' },
    { keys: ['cb 150', 'cb150'], name: 'CB 150 X SE' }
  ];

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = `
      #voice-btn-float { display: flex; align-items: center; justify-content: center; gap: 6px; }
      #voice-btn-float svg { width: 16px; height: 16px; fill: currentColor; }
      #voice-btn-float.listening { animation: pulseMic 1s infinite; background: #E60012 !important; color: #FFF !important; border-color: #E60012 !important; }
      @keyframes pulseMic { 0% { box-shadow: 0 0 0 0 rgba(29,168,81,0.7); } 70% { box-shadow: 0 0 0 15px rgba(29,168,81,0); } 100% { box-shadow: 0 0 0 0 rgba(29,168,81,0); } }
      
      /* Toast yang lebih besar untuk nampilin rincian */
      #voice-toast { position: fixed; bottom: 150px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.9); color: #FFF; padding: 16px 24px; border-radius: 16px; font-size: 14px; font-weight: 600; text-align: center; z-index: 9999; opacity: 0; pointer-events: none; transition: opacity 0.3s; box-shadow: 0 4px 12px rgba(0,0,0,0.3); line-height: 1.5; min-width: 280px; border: 1px solid rgba(255,255,255,0.2); }
      #voice-toast.show { opacity: 1; }
      #voice-toast h4 { font-size: 16px; color: #E60012; margin-bottom: 6px; font-weight: 800; text-transform: uppercase;}
      #voice-toast .row { display: flex; justify-content: space-between; margin-bottom: 4px; }
      #voice-toast .row span { color: #AAA; font-size: 12px; }
      #voice-toast .row strong { font-size: 14px; font-weight: 800; }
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

  function detectMotor(text) {
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      var item = MOTOR_MAP[i];
      for (var j = 0; j < item.keys.length; j++) {
        if (text.includes(item.keys[j])) return item.name;
      }
    }
    return null;
  }

  function parseTenor(text) {
    var t = null;
    var matchTahun = text.match(/(\d+)\s*(tahun|thn)/);
    if (matchTahun) t = parseInt(matchTahun[1], 10) * 12;
    
    if (!t) {
      var matchBulan = text.match(/(\d+)\s*(bulan|bln)/);
      if (matchBulan) t = parseInt(matchBulan[1], 10);
    }
    
    if (!t) {
      var textNoDp = text.replace(/\d+\s*(juta|jt|rb|ribu)/g, '');
      var matchAngka = textNoDp.match(/\b(\d+)\b/);
      if (matchAngka) {
        var val = parseInt(matchAngka[1], 10);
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
    var regex = new RegExp('\\b' + keyword + '\\s+(\\d+(?:[.,]\\d+)?)\\s*(juta|jt|rb|ribu)?', 'i');
    var m = text.match(regex);
    if (!m) return null;
    
    var num = parseFloat(m[1].replace(',', '.'));
    var unit = (m[2] || '').toLowerCase();
    
    if (unit.indexOf('juta') !== -1 || unit.indexOf('jt') !== -1) return Math.round(num * 1000000);
    if (unit.indexOf('rb') !== -1 || unit.indexOf('ribu') !== -1) return Math.round(num * 1000);
    
    if (num < 10) return Math.round(num * 1000000);
    return Math.round(num * 1000);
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
      showToast('❌ Motor tidak dikenali. Coba sebut (Beat, Vario, Pcx)');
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

        // LOGIKA HITUNG
        if (isReverse) {
          // Cari DP yang menghasilkan cicilan paling dekat dengan target
          var bestDiff = Infinity;
          for (var i = 0; i < opts.length; i++) {
            var row = data[String(opts[i])];
            var c = row ? (row[String(actualTenor)] || 0) : 0;
            var diff = Math.abs(c - cicilanTarget);
            if (diff < bestDiff) { bestDiff = diff; bestIdx = i; }
          }
        } else if (dpTarget) {
          // Cari DP paling dekat dengan target
          var bestDiff2 = Infinity;
          for (var j = 0; j < opts.length; j++) {
            var diff2 = Math.abs(opts[j] - dpTarget);
            if (diff2 < bestDiff2) { bestDiff2 = diff2; bestIdx = j; }
          }
        }

        // Geser Slider secara otomatis
        var slider = document.getElementById('dpSlider');
        if (slider) {
          slider.value = bestIdx;
          slider.dispatchEvent(new Event('input'));
        }

        // Tampilkan Rincian di Layar (Toast)
        var finalDp = opts[bestIdx];
        var row = data[String(finalDp)];
        var finalCicilan = row ? (row[String(actualTenor)] || 0) : 0;
        
        var html = `<h4>${targetMotor}</h4>`;
        
        if (isReverse) {
          html += `<div class="row"><span>Target Cicilan</span><strong>${formatRp(cicilanTarget)}</strong></div>`;
          html += `<div class="row"><span>Tenor</span><strong>${actualTenor} bln</strong></div>`;
          html += `<hr style="border-color:rgba(255,255,255,0.1); margin:8px 0;">`;
          html += `<div class="row"><span>DP Terdekat</span><strong style="color:#31D977; font-size:16px;">${formatRp(finalDp)}</strong></div>`;
        } else if (dpTarget) {
          html += `<div class="row"><span>DP Terdekat</span><strong>${formatRp(finalDp)}</strong></div>`;
          html += `<div class="row"><span>Tenor</span><strong>${actualTenor} bln</strong></div>`;
          html += `<hr style="border-color:rgba(255,255,255,0.1); margin:8px 0;">`;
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
      showToast('🎤 Silakan bicara...<br>(Misal: "Beat cicilan 700rb 3 tahun")');
    };
    recognition.onend = function () {
      isListening = false;
      micBtn.classList.remove('listening');
    };
    recognition.onresult = function (event) {
      var text = event.results[0][0].transcript.toLowerCase();
      processCommand(text);
    };
    recognition.onerror = function (event) { showToast('❌ Gagal: ' + event.error); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
