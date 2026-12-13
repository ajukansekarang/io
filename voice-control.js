/* =========================================================
   voice-control.js — VERSI FINAL (BAGIAN 1 OF 2)
   (Sinkronisasi Penuh Tipe Motor + OTR + Slider + Min DP 15% OTR)
   ========================================================= */
(function () {
  'use strict';

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
  }

  var isListening = false;
  var micBtn;
  var toastTimer = null;
  var sliderAnimFrame = null;
  var AVAILABLE_TENORS = [11, 17, 23, 27, 29, 33, 35];

  var FALLBACK_OTR = {
    'New BeAT CBS': 19675000,
    'New BeAT Street': 20850000,
    'New BeAT CBS ISS DELUXE': 20725000,
    'New BeAT CBS ISS DELUXE SMARTKEY': 21300000,
    'GENIO CBS': 20750000,
    'GENIO CBS White & White Red Blue': 20950000,
    'GENIO CBS ISS': 21375000,
    'SCOOPY Energetic & Fashion': 23625000,
    'SCOOPY Prestige & Stylish': 24500000,
    'All New Vario 125 CBS': 24550000,
    'All New Vario 125 CBS ISS': 26350000,
    'VARIO EVO 160 CBS': 28500000,
    'VARIO EVO 160 ABS': 31450000,
    'New Stylo 160 CBS': 29175000,
    'New Stylo 160 ABS': 32225000,
    'New Stylo 160 ABS SE': 32525000,
    'PCX 160 CBS': 34350000,
    'PCX 160 ABS': 37850000,
    'PCX 160 RoadSync': 40850000,
    'ADV 160 CBS': 37250000,
    'ADV 160 ABS': 40450000,
    'ADV 160 RoadSync': 42450000
  };

  function normalizePhonetic(text) {
    var clean = (' ' + text.toLowerCase() + ' ')
      .replace(/\b(ce\s*be\s*es|cebes|cebs|sebes)\b/g, ' cbs ')
      .replace(/\b(a\s*be\s*es|abes|a\s*bs)\b/g, ' abs ')
      .replace(/\b(es\s*e|ese|spesial\s*edition|special\s*edition|spesial\s*edisi)\b/g, ' se ')
      .replace(/\b(i\s*es\s*es|ies|i\s*es)\b/g, ' iss ')
      .replace(/\b(road\s*sync|roadsing|road\s*sing|rotsing|rot\s*sing|rodsing|rod\s*sing|roatsing)\b/g, ' roadsync ')
      .replace(/\b(smart\s*key|smardkey|smartki|smart\s*ki)\b/g, ' smartkey ')
      .replace(/\b(deluks|delux|deluk)\b/g, ' deluxe ')
      .replace(/\b(setrit|strit|striet)\b/g, ' street ')
      .replace(/\b(prestise|prestij|prestis)\b/g, ' prestige ')
      .replace(/\b(stailis|stylis)\b/g, ' stylish ')
      .replace(/\b(staylo|stailo|stilo|stailow|tailo)\b/g, ' stylo ')
      .replace(/\b(bit|biit|bat|bead)\b/g, ' beat ')
      .replace(/\b(skupi|skopy|scopy|skupy)\b/g, ' scoopy ')
      .replace(/\b(geniyo|geniow)\b/g, ' genio ')
      .replace(/\b(varyo|bario|baryo)\b/g, ' vario ')
      .replace(/\b(pecs|pece|p\s*c\s*x|pesi\s*x)\b/g, ' pcx ')
      .replace(/\b(adf|ad\s*ef|a\s*d\s*v|ade\s*v|adve|adi\s*v|a\s*de\s*ve)\b/g, ' adv ')
      .replace(/\b(rebo)\b/g, ' revo ')
      .replace(/\b(suprax)\b/g, ' supra x ')
      .replace(/\b(sonik)\b/g, ' sonic ')
      .replace(/\b(ciber|c\s*b\s*r)\b/g, ' cbr ')
      .replace(/\b(forsa)\b/g, ' forza ');
    return clean.replace(/\s+/g, ' ').trim();
  }

  var MOTOR_MAP = [
    { keys: ['smartkey'], name: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['street'], name: 'New BeAT Street' },
    { keys: ['deluxe', 'beat iss'], name: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat'], name: 'New BeAT CBS' },

    { keys: ['stylo abs se', 'stylo se', 'stylo burgundy', 'burgundy'], name: 'New Stylo 160 ABS SE' },
    { keys: ['stylo abs'], name: 'New Stylo 160 ABS' },
    { keys: ['stylo'], name: 'New Stylo 160 CBS' },

    { keys: ['pcx roadsync', 'roadsync'], name: 'PCX 160 RoadSync' },
    { keys: ['pcx abs'], name: 'PCX 160 ABS' },
    { keys: ['pcx'], name: 'PCX 160 CBS' },

    { keys: ['adv roadsync'], name: 'ADV 160 RoadSync' },
    { keys: ['adv abs'], name: 'ADV 160 ABS' },
    { keys: ['adv'], name: 'ADV 160 CBS' },

    { keys: ['vario evo abs', 'vario 160 abs', 'evo abs'], name: 'VARIO EVO 160 ABS' },
    { keys: ['vario evo', 'vario 160', 'evo', 'vario nitro'], name: 'VARIO EVO 160 CBS' },
    { keys: ['vario 125 iss', 'vario iss'], name: 'All New Vario 125 CBS ISS' },
    { keys: ['vario 125', 'vario'], name: 'All New Vario 125 CBS' },

    { keys: ['prestige', 'stylish'], name: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy', 'fashion', 'energetic'], name: 'SCOOPY Energetic & Fashion' },

    { keys: ['genio white', 'genio putih', 'genio red blue'], name: 'GENIO CBS White & White Red Blue' },
    { keys: ['genio iss'], name: 'GENIO CBS ISS' },
    { keys: ['genio'], name: 'GENIO CBS' },

    { keys: ['revo x', 'revo eks'], name: 'NEW REVO X' },
    { keys: ['revo'], name: 'NEW REVO FIT FI MMC' },
    { keys: ['gtr', 'supra gtr', 'supra 150'], name: 'New Supra GTR 150 Sporty' },
    { keys: ['supra sw', 'supra jari', 'supra standar'], name: 'New Supra X 125 FI SW' },
    { keys: ['supra'], name: 'New Supra X 125 FI CW' },
    { keys: ['sonic'], name: 'NEW SONIC 150 Standar MMC' },
    { keys: ['cbr'], name: 'CBR 150 R STD - BK' },
    { keys: ['cb 150', 'cb150', 'cb'], name: 'CB 150 X SE' },
    { keys: ['forza'], name: 'FORZA' }
  ];

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = [
      '#voice-btn-float { display: flex; align-items: center; justify-content: center; gap: 6px; }',
      '#voice-btn-float svg { width: 16px; height: 16px; fill: currentColor; }',
      '#voice-btn-float.listening { animation: pulseMic 1s infinite; background: #E60012 !important; color: #FFF !important; border-color: #E60012 !important; }',
      '@keyframes pulseMic { 0% { box-shadow: 0 0 0 0 rgba(29,168,81,0.7); } 70% { box-shadow: 0 0 0 15px rgba(29,168,81,0); } 100% { box-shadow: 0 0 0 0 rgba(29,168,81,0); } }',

      /* Sembunyikan visual modal sheet hanya selama pemilihan otomatis berjalan */
      'body.silent-motor-pick #motorSheet,',
      'body.silent-motor-pick #sheetBackdrop,',
      'body.silent-motor-pick .motor-sheet,',
      'body.silent-motor-pick .sheet-backdrop,',
      'body.silent-motor-pick .modal-backdrop,',
      'body.silent-motor-pick .bottom-sheet,',
      'body.silent-motor-pick .overlay { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; transition: none !important; }',

      '#dpSlider, #cicilanSlider { transition: all 0.15s ease-out; }',
      '#voice-toast {',
      '  position: fixed;',
      '  top: 12px;',
      '  left: 50%;',
      '  transform-origin: 50% 0%;',
      '  transform: translate(-50%, -18px) scale(0.18, 0.32);',
      '  background: rgba(255, 255, 255, 0.84);',
      '  color: #111827;',
      '  padding: 10px 20px;',
      '  border-radius: 50px;',
      '  font-size: 12px;',
      '  font-weight: 600;',
      '  text-align: center;',
      '  z-index: 9999;',
      '  opacity: 0;',
      '  overflow: hidden;',
      '  pointer-events: none;',
      '  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.95);',
      '  line-height: 1.4;',
      '  min-width: 240px;',
      '  max-width: 90vw;',
      '  border: 1px solid rgba(255, 255, 255, 0.9);',
      '  backdrop-filter: blur(20px) saturate(180%);',
      '  -webkit-backdrop-filter: blur(20px) saturate(180%);',
      '  transition: transform 0.42s cubic-bezier(0.32, 0.72, 0, 1), border-radius 0.38s cubic-bezier(0.32, 0.72, 0, 1), top 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease 0.14s;',
      '}',
      '#voice-toast .toast-inner { opacity: 0; transform: scale(0.92); transition: opacity 0.14s ease, transform 0.22s ease; }',
      '#voice-toast.has-chat-notif { top: 76px; }',
      '#voice-toast.show { opacity: 1; border-radius: 22px; transform: translate(-50%, 0) scale(1, 1); transition: transform 0.46s cubic-bezier(0.34, 1.38, 0.64, 1), border-radius 0.42s cubic-bezier(0.34, 1.38, 0.64, 1), top 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease; }',
      '#voice-toast.show .toast-inner { opacity: 1; transform: scale(1); transition: opacity 0.24s ease 0.14s, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1) 0.1s; }',
      '#voice-toast h4 { font-size: 12px; color: #E60012; margin: 0 0 5px 0; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; }',
      '#voice-toast .island-grid { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; }',
      '#voice-toast .row { display: flex; flex-direction: column; align-items: center; margin: 0; }',
      '#voice-toast .row span { color: #6B7280; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; }',
      '#voice-toast .row strong { font-size: 12.5px; font-weight: 800; color: #111827; }',
      '#voice-toast .divider-v { width: 1px; height: 22px; background: rgba(17, 24, 39, 0.12); }',
      '#voice-toast .calc-pulse { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; color: #111827; font-size: 12px; }',
      '#voice-toast .calc-dot { width: 8px; height: 8px; border-radius: 50%; background: #E60012; animation: pulseDot 0.7s infinite alternate; }',
      '@keyframes pulseDot { from { transform: scale(0.75); opacity: 0.5; } to { transform: scale(1.2); opacity: 1; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function showToast(msg) {
    var toast = document.getElementById('voice-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'voice-toast';
      document.body.appendChild(toast);
    }
    var chatNotif = document.getElementById('tiktok-asker-badge');
    if (chatNotif && chatNotif.classList.contains('ios-notif-show')) {
      toast.classList.add('has-chat-notif');
    } else {
      toast.classList.remove('has-chat-notif');
    }

    toast.innerHTML = '<div class="toast-inner">' + msg + '</div>';
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 5200);
  }
  /* === SAMBUNGAN BAGIAN 2 OF 2 === */
  function getMotorOTR(motorName, motorObj) {
    if (motorObj) {
      var candidateKeys = ['otr', 'OTR', 'harga', 'hargaOtr', 'harga_otr', 'price'];
      for (var i = 0; i < candidateKeys.length; i++) {
        var val = motorObj[candidateKeys[i]];
        if (typeof val === 'number' && val > 10000000) return val;
        if (typeof val === 'string') {
          var parsed = parseInt(val.replace(/[^\d]/g, ''), 10);
          if (parsed > 10000000) return parsed;
        }
      }
    }

    var otrEls = document.querySelectorAll('#motorOtr, .motor-otr, [id*="otr" i], [class*="otr" i]');
    for (var j = 0; j < otrEls.length; j++) {
      var txt = (otrEls[j].textContent || '').replace(/[^\d]/g, '');
      var domVal = parseInt(txt, 10);
      if (domVal > 10000000 && domVal < 200000000) return domVal;
    }

    if (FALLBACK_OTR[motorName]) return FALLBACK_OTR[motorName];

    if (motorObj && motorObj.tabel) {
      var dps = Object.keys(motorObj.tabel).map(Number).sort(function (a, b) { return a - b; });
      if (dps.length > 0) return Math.round(dps[dps.length - 1] * 2.1);
    }
    return 0;
  }

  function normalizeAngka(text) {
    var res = text
      .replace(/\bsetahun\b/g, '1 tahun')
      .replace(/\bsebulan\b/g, '1 bulan')
      .replace(/\bsetengah tahun\b/g, '6 bulan')
      .replace(/\bsetengah\b/g, '0.5');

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

    res = res.replace(/(\d+)\s*ratus/g, function (_, p1) { return (parseInt(p1, 10) * 100).toString(); });
    res = res.replace(/(\d+)\s*ribu/g, function (_, p1) { return (parseInt(p1, 10) * 1000).toString(); });
    res = res.replace(/(\d+)\s*juta/g, function (_, p1) { return (parseInt(p1, 10) * 1000000).toString(); });
    return res;
  }

  function resolveDataKey(mappedName, cleanSpeech) {
    if (!window.DATA_MOTOR || window.DATA_MOTOR[mappedName]) return mappedName;

    var keys = Object.keys(window.DATA_MOTOR);
    var targetLower = mappedName.toLowerCase();

    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === targetLower) return keys[i];
    }

    var wantABS = /\babs\b/.test(cleanSpeech);
    var wantCBS = /\bcbs\b/.test(cleanSpeech);
    var wantSE = /\b(se|burgundy)\b/.test(cleanSpeech);
    var wantRoadSync = /\broadsync\b/.test(cleanSpeech);
    var parts = targetLower.split(' ');
    var baseWord = (parts[0] === 'new' || parts[0] === 'all') ? (parts[1] || parts[0]) : parts[0];

    for (var j = 0; j < keys.length; j++) {
      var kLow = keys[j].toLowerCase();
      if (kLow.indexOf(baseWord) === -1) continue;
      if (wantSE && kLow.indexOf('se') === -1 && kLow.indexOf('burgundy') === -1) continue;
      if (wantRoadSync && kLow.indexOf('roadsync') === -1) continue;
      if (wantABS && kLow.indexOf('abs') === -1) continue;
      if (wantCBS && !wantABS && kLow.indexOf('cbs') === -1) continue;
      return keys[j];
    }
    return mappedName;
  }

  function detectMotor(text) {
    var clean = normalizePhonetic(text);
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      var item = MOTOR_MAP[i];
      for (var j = 0; j < item.keys.length; j++) {
        var tokens = item.keys[j].split(/\s+/);
        var allMatch = tokens.every(function (tok) {
          return new RegExp('\\b' + tok + '\\b', 'i').test(clean);
        });
        if (allMatch) return resolveDataKey(item.name, clean);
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
      if (mTS) t = (parseFloat(mTS[1].replace(',', '.')) * 12) + 6;
      else {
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

  function parseNominal(text, keywords) {
    var cleanText = normalizeAngka(text);
    var list = Array.isArray(keywords) ? keywords : [keywords];

    for (var i = 0; i < list.length; i++) {
      var idx = cleanText.indexOf(list[i]);
      if (idx === -1) continue;

      var sub = cleanText.substring(idx + list[i].length);
      var m = sub.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)?/);
      if (m) {
        var num = parseFloat(m[1].replace(',', '.'));
        var unit = (m[2] || '').toLowerCase();
        if (unit.indexOf('juta') !== -1 || unit.indexOf('jt') !== -1) return Math.round(num * 1000000);
        if (unit.indexOf('rb') !== -1 || unit.indexOf('ribu') !== -1) return Math.round(num * 1000);
        if (num < 10) return Math.round(num * 1000000);
        if (num < 1000) return Math.round(num * 1000);
        return num;
      }
    }
    return null;
  }

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function animateSliderTo(slider, targetIdx, onFinish) {
    if (!slider) {
      if (onFinish) onFinish();
      return;
    }
    if (sliderAnimFrame) cancelAnimationFrame(sliderAnimFrame);

    var startIdx = parseInt(slider.value, 10);
    if (isNaN(startIdx)) startIdx = 0;

    if (startIdx === targetIdx) {
      slider.value = targetIdx;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      if (onFinish) onFinish();
      return;
    }

    var duration = 700;
    var startTime = performance.now();
    var lastSentIdx = startIdx;

    function step(now) {
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var currentIdx = Math.round(startIdx + (targetIdx - startIdx) * eased);

      if (currentIdx !== lastSentIdx) {
        slider.value = currentIdx;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        lastSentIdx = currentIdx;
      }

      if (progress < 1) {
        sliderAnimFrame = requestAnimationFrame(step);
      } else {
        slider.value = targetIdx;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        sliderAnimFrame = null;
        if (onFinish) onFinish();
      }
    }

    sliderAnimFrame = requestAnimationFrame(step);
  }

  function findMotorElement(targetMotor) {
    // 1. Cari langsung berdasarkan atribut data-name atau data-motor
    var exact = document.querySelector('.motor-item[data-name="' + targetMotor + '"]') ||
                document.querySelector('[data-motor="' + targetMotor + '"]');
    if (exact) return exact;

    // 2. Cari di semua elemen .motor-item berdasarkan kecocokan teks nama motor
    var targetLow = targetMotor.toLowerCase().trim();
    var items = document.querySelectorAll('.motor-item');
    for (var i = 0; i < items.length; i++) {
      var dName = (items[i].getAttribute('data-name') || '').toLowerCase().trim();
      if (dName === targetLow) return items[i];
      var txt = (items[i].textContent || '').toLowerCase();
      if (txt.indexOf(targetLow) !== -1) return items[i];
    }
    return null;
  }

  function selectMotorWithHiddenSheet(targetMotor, callback) {
    document.body.classList.add('silent-motor-pick');

    // Reset kotak pencarian di dalam modal jika ada filter tersisa dari klik manual
    var searchInput = document.querySelector('#motorSearch, #searchMotor, input[placeholder*="Cari motor" i]');
    if (searchInput && searchInput.value) {
      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    var picker = document.getElementById('openPicker');
    if (picker) picker.click();

    setTimeout(function () {
      var item = findMotorElement(targetMotor);
      if (item) {
        item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }

      setTimeout(function () {
        // Pastikan modal tertutup bersih jika masih terbuka
        var closeBtn = document.querySelector('#closePicker, .close-sheet, .modal-close');
        var sheet = document.getElementById('motorSheet') || document.querySelector('.motor-sheet');
        if (sheet && (sheet.classList.contains('open') || sheet.classList.contains('show'))) {
          if (closeBtn) closeBtn.click();
          sheet.classList.remove('open', 'show', 'active');
        }
        document.body.classList.remove('silent-motor-pick');
        if (callback) callback();
      }, 150);
    }, 180);
  }

  function processCommand(text) {
    var targetMotor = detectMotor(text);
    var tenor = parseTenor(text);
    var cicilanTarget = parseNominal(text, ['cicilan', 'angsuran', 'per bulan', 'sebulan', 'maksimal', 'budget']);
    var dpTarget = parseNominal(text, ['dp', 'uang muka']);

    if (!cicilanTarget && !dpTarget) {
      var bare = text.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)/);
      if (bare) {
        var num = parseFloat(bare[1].replace(',', '.'));
        var unit = bare[2].toLowerCase();
        dpTarget = (unit.indexOf('juta') !== -1 || unit.indexOf('jt') !== -1)
          ? Math.round(num * 1000000)
          : Math.round(num * 1000);
      }
    }

    if (!targetMotor) {
      showToast('❌ Motor tidak dikenali. Coba sebut (Beat, Vario Evo, Stylo, PCX, ADV)');
      return;
    }

    if (!window.DATA_MOTOR || !window.DATA_MOTOR[targetMotor]) {
      showToast('❌ Motor ' + targetMotor + ' belum ada di data.js');
      return;
    }

    showToast('<div class="calc-pulse"><span class="calc-dot"></span><span>Menghitung ' + targetMotor + '...</span></div>');

    selectMotorWithHiddenSheet(targetMotor, function () {
      var actualTenor = tenor || 35;
      if (tenor) {
        var chip = document.querySelector('.tenor-chip[data-tenor="' + tenor + '"]');
        if (chip) chip.click();
      }

      var motorObj = window.DATA_MOTOR[targetMotor];
      var data = motorObj.tabel;
      var otr = getMotorOTR(targetMotor, motorObj);
      var minDp15 = Math.ceil(otr * 0.15);

      var opts = Object.keys(data).map(Number).sort(function (a, b) { return a - b; });

      var minAllowedIdx = 0;
      for (var m = 0; m < opts.length; m++) {
        if (opts[m] >= minDp15) {
          minAllowedIdx = m;
          break;
        }
      }

      var bestIdx = minAllowedIdx;
      var isReverse = cicilanTarget !== null && !dpTarget;

      if (isReverse) {
        var bestDiff = Infinity;
        for (var i = minAllowedIdx; i < opts.length; i++) {
          var row = data[String(opts[i])];
          var c = row ? (row[String(actualTenor)] || 0) : 0;
          var diff = Math.abs(c - cicilanTarget);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = i;
          }
        }
      } else if (dpTarget) {
        var effectiveDp = Math.max(dpTarget, minDp15);
        var bestDiff2 = Infinity;
        for (var j = minAllowedIdx; j < opts.length; j++) {
          var diff2 = Math.abs(opts[j] - effectiveDp);
          if (diff2 < bestDiff2) {
            bestDiff2 = diff2;
            bestIdx = j;
          }
        }
      }

      var finalDp = opts[bestIdx];
      var rowFinal = data[String(finalDp)];
      var finalCicilan = rowFinal ? (rowFinal[String(actualTenor)] || 0) : 0;
      var dpPercent = otr > 0 ? Math.round((finalDp / otr) * 100) : 15;

      var slider = document.getElementById('dpSlider');
      animateSliderTo(slider, bestIdx, function () {
        var html = '<h4>' + targetMotor + '</h4><div class="island-grid">';
        if (isReverse) {
          html += '<div class="row"><span>Target Cicilan</span><strong>' + formatRp(cicilanTarget) + '</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>DP Naik (' + dpPercent + '%)</span><strong style="color:#059669;">' + formatRp(finalDp) + '</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>Cicilan (' + actualTenor + ' bln)</span><strong>' + formatRp(finalCicilan) + '</strong></div>';
        } else {
          html += '<div class="row"><span>DP (' + dpPercent + '% • Min 15%)</span><strong>' + formatRp(finalDp) + '</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>Tenor</span><strong>' + actualTenor + ' bln</strong></div><div class="divider-v"></div>';
          html += '<div class="row"><span>Cicilan</span><strong style="color:#E60012;">' + formatRp(finalCicilan) + '</strong></div>';
        }
        html += '</div>';

        showToast(html);
      });
    });
  }

  window.runHondaVoiceCommand = processCommand;

  function init() {
    injectStyles();

    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) { setTimeout(init, 500); return; }
    if (document.getElementById('voice-btn-float')) return;

    micBtn = document.createElement('div');
    micBtn.id = 'voice-btn-float';
    micBtn.className = 'live-btn';
    micBtn.title = 'Perintah Suara';
    micBtn.innerHTML =
      '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>' +
      '</svg><span>Suara</span>';

    actionsRow.appendChild(micBtn);

    micBtn.addEventListener('click', function () {
      if (!recognition) {
        showToast('❌ Fitur suara tidak didukung di browser ini');
        return;
      }
      if (isListening) { recognition.stop(); return; }
      try { recognition.start(); } catch (e) { showToast('❌ Error: ' + e.message); }
    });

    if (recognition) {
      recognition.onstart = function () {
        isListening = true;
        micBtn.classList.add('listening');
        showToast('🎤 Silakan bicara... (Misal: "PCX ABS cicilan 1,5 juta 2 tahun")');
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
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
