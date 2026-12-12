/* =========================================================
   promo-rules.js — Otak Data Promo Global (Dinamis)
   ========================================================= */
window.PROMO_RULES = {
  // === BEAT CBS ===
  "New BeAT CBS": {
    triggerDpMin: 3000000, // Promo aktif jika DP minimal 3 Juta
    cashDiscount: 500000,  // Diskon Cash OTR (19.675.000 - 500.000 = 19.175.000)
    promos: {
      // Format: "tenor": { subsidiDp: potongan harga, diskonCicilan: potongan per bulan }
      "35": { subsidiDp: 2300000, diskonCicilan: 75000 }, // 3jt -> 700rb, cicilan 893rb -> 818rb
      "29": { subsidiDp: 2000000, diskonCicilan: 0 },     // 3jt -> 1jt
      "23": { subsidiDp: 2000000, diskonCicilan: 0 },     // 3jt -> 1jt
      "17": { subsidiDp: 500000, diskonCicilan: 0 },      // 3jt -> 2,5jt
      "11": { subsidiDp: 500000, diskonCicilan: 0 }       // 3jt -> 2,5jt
    }
  }
  
  // (Nanti kamu bisa tambahkan tipe lain di sini dengan format yang sama)
};
