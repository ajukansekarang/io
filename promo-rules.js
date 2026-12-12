/* =========================================================
   promo-rules.js — Otak Data Promo (Khusus Beat CBS)
   ========================================================= */
window.PROMO_RULES = {
  "New BeAT CBS": {
    triggerDpMin: 3000000, // Promo MULAI aktif dari DP 3 Juta ke atas
    cashDiscount: 500000,  // Diskon Cash OTR
    promos: {
      "35": { subsidiDp: 2300000, diskonCicilan: 75000 },
      "29": { subsidiDp: 2000000, diskonCicilan: 0 },
      "23": { subsidiDp: 2000000, diskonCicilan: 0 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  }
};
