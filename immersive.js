/* =========================================================
   immersive.js — Mode Full Screen / Standalone
   Membaca manifest.json secara otomatis agar web bisa
   di-install ke Home Screen tanpa address bar.
   ========================================================= */
(function() {
  'use strict';
  
  // Cek apakah manifest sudah ada
  if (!document.querySelector('link[rel="manifest"]')) {
    var link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.json';
    document.head.appendChild(link);
    console.log('[immersive] ✓ Manifest PWA ditambahkan');
  }

  // Dukungan untuk iOS (Apple)
  var metaApple = document.createElement('meta');
  metaApple.name = 'apple-mobile-web-app-capable';
  metaApple.content = 'yes';
  document.head.appendChild(metaApple);

  var metaAppleStatus = document.createElement('meta');
  metaAppleStatus.name = 'apple-mobile-web-app-status-bar-style';
  metaAppleStatus.content = 'default';
  document.head.appendChild(metaAppleStatus);
})();
