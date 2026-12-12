/* =========================================================
   promo-control.js — Mesin Eksekusi Promo Global
   ========================================================= */
(function () {
  'use strict';

  var isPromoActive = false;
  var currentPromoData = null;

  function formatRp(n) { return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = `
      #promo-btn-float { display: none; }
      #promo-btn-float.active { background: #E60012 !important; color: #FFF !important; }
      [data-theme="dark"] #promo-btn-float.active { background: #FF1F32 !important; }
    `;
    document.head.appendChild(style);
  }

  // Fungsi untuk mengecek apakah tombol promo harus muncul
  function checkPromoEligibility() {
    var motorName = document.getElementById('motorName').textContent;
    var dpValueEl = document.getElementById('dpValue');
    var btn = document.getElementById('promo-btn-float');
    
    if (!btn || !window.PROMO_RULES) return;

    // Ambil DP saat ini (bersihkan dari titik/koma)
    var currentDp = parseInt(dpValueEl.textContent.replace(/[^0-9]/g, ''), 10);
    var rule = window.PROMO_RULES[motorName];

    // Jika motor ini punya aturan promo, DAN DP-nya cocok dengan trigger
    if (rule && currentDp === rule.triggerDp && !isPromoActive) {
      btn.style.display = 'flex';
      btn.innerHTML = '🔥 Cek Promo';
    } else {
      // Jika tidak cocok, sembunyikan tombol
      if (!isPromoActive) btn.style.display = 'none';
    }
  }

  // Fungsi saat tombol promo diklik
  function togglePromo() {
    var motorName = document.getElementById('motorName').textContent;
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var btn = document.getElementById('promo-btn-float');
    
    if (!tenorEl || !window.PROMO_RULES[motorName]) return;

    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    var rule = window.PROMO_RULES[motorName];

    if (!isPromoActive) {
      // === AKTIFKAN PROMO ===
      var promo = rule.promos[tenor];
      if (!promo) {
        alert('Tidak ada promo untuk tenor ' + tenor + ' bulan pada motor ini.');
        return;
      }

      isPromoActive = true;
      currentPromoData = promo;
      btn.classList.add('active');
      btn.innerHTML = '🔥 Promo Aktif';

      var dpValueEl = document.getElementById('dpValue');
      var dpResultEl = document.getElementById('resultDp');
      
      // 1. Simpan DP normal untuk reset nanti
      var originalDpText = dpValueEl.textContent;
      
      // 2. Ubah tampilan DP di slider (Coret)
      dpValueEl.innerHTML = `<span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">${originalDpText}</span><br><span style="color:#E60012;font-size:24px;font-weight:900;">${formatRp(promo.promoDp)}</span>`;
      
      // 3. Ubah tampilan DP di kotak hasil
      dpResultEl.innerHTML = `<span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">${originalDpText}</span>${formatRp(promo.promoDp)}`;

      // 4. Override Cicilan (Jika diatur di rules)
      if (promo.promoCicilan) {
        var resultValue = document.getElementById('resultValue');
        var cicilanSmall = document.getElementById('cicilanValueSmall');
        // Simpan nilai asli cicilan
        window.__originalCicilan = resultValue.innerHTML;
        
        resultValue.innerHTML = formatRp(promo.promoCicilan) + '<small>/bln</small>';
        if (cicilanSmall) cicilanSmall.textContent = formatRp(promo.promoCicilan);
      }

      // 5. Tambah Badge Promo
      var resultCard = document.querySelector('.result');
      if (!document.getElementById('promo-badge')) {
        var badge = document.createElement('div');
        badge.id = 'promo-badge';
        badge.style = 'display:inline-block; background:#E60012; color:#fff; font-size:10px; font-weight:800; padding:4px 8px; border-radius:6px; margin-bottom:8px; text-transform:uppercase; letter-spacing:1px; animation:fadeUp .3s ease; box-shadow:0 2px 8px rgba(230,0,18,0.3);';
        badge.innerHTML = `🔥 Promo Spesial`;
        var label = resultCard.querySelector('.result-label');
        if (label) resultCard.insertBefore(badge, label);
      }

    } else {
      // === MATIKAN PROMO ===
      isPromoActive = false;
      currentPromoData = null;
      btn.classList.remove('active');
      btn.innerHTML = '🔥 Cek Promo';
      
      var badge = document.getElementById('promo-badge');
      if (badge) badge.remove();

      // Paksa UI kalkulator untuk reset (refresh) dengan memicu event input pada slider
      var slider = document.getElementById('dpSlider');
      slider.dispatchEvent(new Event('input'));
      
      // Cek ulang apakah tombol harus muncul lagi (karena DP kembali ke 3jt)
      setTimeout(checkPromoEligibility, 100);
    }
  }

  function init() {
    injectStyles();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) { setTimeout(init, 500); return; }
    if (document.getElementById('promo-btn-float')) return;

    var btn = document.createElement('div');
    btn.id = 'promo-btn-float';
    btn.className = 'live-btn';
    btn.onclick = togglePromo;
    
    // Masukkan tombol ke layout bawah
    actionsRow.insertBefore(btn, actionsRow.firstChild);

    // Pantau setiap perubahan (geser slider, ganti tenor, ganti motor)
    document.addEventListener('input', function(e) {
      if (e.target.id === 'dpSlider') {
        if (isPromoActive) {
          // Jika promo sedang aktif, dan user geser slider, matikan promo otomatis
          var btnEl = document.getElementById('promo-btn-float');
          btnEl.click(); 
        } else {
          setTimeout(checkPromoEligibility, 100);
        }
      }
    });

    document.addEventListener('click', function(e) {
      if (e.target.closest('.tenor-chip') || e.target.closest('.motor-item')) {
        if (isPromoActive) {
          // Matikan promo jika tenor diganti
          var btnEl = document.getElementById('promo-btn-float');
          btnEl.click();
        } else {
          setTimeout(checkPromoEligibility, 300);
        }
      }
    });

    // Cek pertama kali saat load
    setTimeout(checkPromoEligibility, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
