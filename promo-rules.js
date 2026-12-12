/* =========================================================
   promo-rules.js — Otak Data Promo Global
   ========================================================= */
window.PROMO_RULES = {
  // === BEAT CBS ===
  "New BeAT CBS": {
    triggerDp: 3000000, // Syarat: Slider DP harus tepat di 3 Juta
    promos: {
      // Format: "tenor": { promoDp: ..., promoCicilan: ... }
      // Jika promoCicilan diisi null, sistem akan hitung otomatis dari tabel.
      "35": { promoDp: 700000, promoCicilan: 823000 }, 
      "29": { promoDp: 1000000, promoCicilan: null }, 
      "23": { promoDp: 1000000, promoCicilan: null }, 
      "17": { promoDp: 2500000, promoCicilan: null },
      "11": { promoDp: 2500000, promoCicilan: null }
    }
  },
  
  // === CONTOH UNTUK MODEL LAIN (Tinggal buka komentar & isi) ===
  /*
  "PCX 160 CBS": {
    triggerDp: 5000000,
    promos: {
      "35": { promoDp: 1500000, promoCicilan: 1200000 },
      "23": { promoDp: 2000000, promoCicilan: 1800000 }
    }
  }
  */
};
