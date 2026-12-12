/* =========================================================
   voice-control.js — Perintah Suara (Tombol di dalam Card)
   ========================================================= */
(function () {
  'use strict';

  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    console.warn('[voice] Browser tidak mendukung Speech Recognition');
    return;
  }

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = new SpeechRecognition();
  recognition.lang = 'id-ID';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  var MOTOR_MAP = {
    'beat cbs': 'New BeAT CBS',
    'beat deluxe': 'New BeAT CBS ISS DELUXE',
    'beat smartkey': 'New BeAT CBS ISS DELUXE SMARTKEY',
    'beat street': 'New BeAT Street',
    'genio': 'GENIO CBS',
    'scoopy': 'SCOOPY Energetic & Fashion',
    'vario 125': 'All New Vario 125 CBS',
    'vario evo': 'VARIO EVO 160 CBS',
    'vario 160': 'All New Vario 160 CBS',
    'pcx': 'PCX 160 CBS',
    'adv': 'ADV 160 CBS',
    'stylo': 'New Stylo 160 CBS'
  };

  var isListening = false;
  var micBtn;

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = `
      /* Tombol Mic di Kanan Bawah (Sejajar dengan Tombol Rincian) */
      #voice-btn-float {
        position: absolute; bottom: 16px; right: 16px; width: 44px; height: 44px;
        border-radius: 50%; background: #FFF; color: #1DA851;
        display: flex; align-items: center; justify-content: center; font-size: 22px;
        cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.2); border: 2px solid #1DA851;
        transition: transform 0.2s; z-index: 20;
      }
      #voice-btn-float:active { transform: scale(0.9); }
      #voice-btn-float.listening { animation: pulseMic 1s infinite; }
      [data-theme="dark"] #voice-btn-float { background: #1C1C1E; color: #31D977; border-color: #31D977; }
      
      @keyframes pulseMic { 0% { box-shadow: 0 0 0 0 rgba(29,168,81,0.7); } 70% { box-shadow: 0 0 0 15px rgba(29,168,81,0); } 100% { box-shadow: 0 0 0 0 rgba(29,168,81,0); } }
      
      #voice-toast {
        position: fixed; bottom: 150px; left: 50%; transform: translateX(-50%);
        background: rgba(0,0,0,0.85); color: #FFF; padding: 10px 20px;
        border-radius: 20px; font-size: 13px; font-weight: 700; text-align: center;
        z-index: 9999; opacity: 0; pointer-events: none; transition: opacity 0.3s;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      }
      #voice-toast.show { opacity: 1; }
      
      @media (orientation: landscape) {
        #voice-btn-float { width: 36px; height: 36px; font-size: 16px; bottom: 12px; right: 12px; }
      }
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
    setTimeout(function () { toast.classList.remove('show'); }, 3500);
  }

  function processCommand(text) {
    console.log('[voice] Perintah:', text);
    showToast('🎤 Mendengar: "' + text + '"');

    var tenorMatch = text.match(/(\d+)\s*(bulan|bln)/);
    var tenor = tenorMatch ? parseInt(tenorMatch[1], 10) : null;

    var dpMatch = text.match(/(\d+)\s*(juta|jt|rb|ribu)/);
    var dpVal = 0;
    if (dpMatch) {
      var num = parseInt(dpMatch[1], 10);
      if (dpMatch[2].includes('juta') || dpMatch[2].includes('jt')) dpVal = num * 1000000;
      else dpVal = num * 1000;
    }

    var targetMotor = null;
    for (var key in MOTOR_MAP) {
      if (text.includes(key)) {
        targetMotor = MOTOR_MAP[key];
        break;
      }
    }

    if (!targetMotor) {
      showToast('❌ Motor tidak dikenali. Coba sebutkan (Beat, Vario, PCX, dll)');
      return;
    }

    document.getElementById('openPicker').click();
    
    setTimeout(function () {
      var item = document.querySelector('.motor-item[data-name="' + targetMotor + '"]');
      if (item) item.click();

      setTimeout(function () {
        if (tenor) {
          var chip = document.querySelector('.tenor-chip[data-tenor="' + tenor + '"]');
          if (chip) chip.click();
        }

        if (dpVal && window.DATA_MOTOR && window.DATA_MOTOR[targetMotor]) {
          var data = window.DATA_MOTOR[targetMotor].tabel;
          var opts = Object.keys(data).map(Number).sort(function(a,b){ return a-b; });
          
          var closestDp = opts.reduce(function (prev, curr) {
            return (Math.abs(curr - dpVal) < Math.abs(prev - dpVal) ? curr : prev);
          });
          
          var idx = opts.indexOf(closestDp);
          var slider = document.getElementById('dpSlider');
          if (slider) {
            slider.value = idx;
            slider.dispatchEvent(new Event('input'));
            showToast('✅ ' + targetMotor + '<br>DP: Rp ' + closestDp.toLocaleString('id-ID') + ' | Tenor: ' + (tenor || 'Default'));
          }
        } else {
          showToast('✅ ' + targetMotor + '<br>Tenor: ' + (tenor || 'Default'));
        }
      }, 500); 
    }, 500); 
  }

  function init() {
    injectStyles();

    var resultCard = document.querySelector('.result');
    if (!resultCard) {
      setTimeout(init, 500);
      return;
    }

    if (document.getElementById('voice-btn-float')) return;

    micBtn = document.createElement('div');
    micBtn.id = 'voice-btn-float';
    micBtn.innerHTML = '🎤';
    micBtn.title = 'Perintah Suara';
    
    resultCard.appendChild(micBtn);

    micBtn.addEventListener('click', function () {
      if (isListening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
      } catch (e) {
        showToast('❌ Error: ' + e.message);
      }
    });

    recognition.onstart = function () {
      isListening = true;
      micBtn.classList.add('listening');
      showToast('🎤 Silakan bicara... (Misal: Beat CBS DP 7 juta tenor 23 bulan)');
    };

    recognition.onend = function () {
      isListening = false;
      micBtn.classList.remove('listening');
    };

    recognition.onresult = function (event) {
      var text = event.results[0][0].transcript.toLowerCase();
      processCommand(text);
    };

    recognition.onerror = function (event) {
      showToast('❌ Gagal mendengar: ' + event.error);
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
