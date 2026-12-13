/* =========================================================
   FIX HARGA OTR MENUMPUK DI MODAL RINCIAN (BAGIAN 1/2)
   ========================================================= */
(function () {
  'use strict';

  function parseRupiahNumber(str) {
    var digits = String(str || '').replace(/[^\d]/g, '');
    return digits ? Number(digits) : 0;
  }

  function cleanDuplicateOtrInModal() {
    var allEls = document.querySelectorAll('div, p, span, td, th, li, strong');
    for (var i = 0; i < allEls.length; i++) {
      var el = allEls[i];
      if (!el || el.children.length > 3) continue;

      var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      var matches = txt.match(/Rp\s*[\d.,]+/gi);

      // Deteksi baris/elemen yang memuat "Harga OTR" dan lebih dari 1 nominal "Rp ..."
      if (matches && matches.length >= 2 && /harga\s*otr/i.test(txt)) {
        var vals = matches.map(function (m) {
          return { raw: m.trim(), num: parseRupiahNumber(m) };
        });

        // Pilih harga promo (umumnya nominal aktif/terbaru atau yang lebih rendah bila sedang diskon)
        var chosen = vals[vals.length - 1];
        if (vals[0].num > 0 && vals[vals.length - 1].num > 0) {
          chosen = vals[vals.length - 1].num <= vals[0].num ? vals[vals.length - 1] : vals[vals.length - 1];
        }

        // Jika ada child element yang masing-masing memegang satu "Rp ...", sembunyikan yang lama
        var childWithRp = [];
        for (var c = 0; c < el.children.length; c++) {
          var ch = el.children[c];
          if (/Rp\s*[\d.,]+/i.test(ch.textContent || '')) {
            childWithRp.push(ch);
          }
        }

        if (childWithRp.length >= 2) {
          for (var k = 0; k < childWithRp.length; k++) {
            var cNum = parseRupiahNumber(childWithRp[k].textContent);
            if (k < childWithRp.length - 1 && cNum !== chosen.num) {
              childWithRp[k].style.display = 'none';
            } else {
              childWithRp[k].style.display = '';
              childWithRp[k].textContent = chosen.raw;
            }
          }
        }
      }
    }
  }
  function cleanAdjacentOtrValue() {
    var labels = document.querySelectorAll('div, span, p, td, th, label');
    for (var i = 0; i < labels.length; i++) {
      var lbl = labels[i];
      if (!lbl || lbl.children.length > 0) continue;
      var t = (lbl.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^harga\s*otr$/i.test(t)) continue;

      var parent = lbl.parentElement;
      if (!parent) continue;

      for (var j = 0; j < parent.children.length; j++) {
        var sib = parent.children[j];
        if (sib === lbl) continue;
        var sibText = (sib.textContent || '').replace(/\s+/g, ' ').trim();
        var rpList = sibText.match(/Rp\s*[\d.,]+/gi);
        if (rpList && rpList.length >= 2) {
          var latestRp = rpList[rpList.length - 1].trim();
          sib.textContent = latestRp;
        }
      }
    }
  }

  function runOtrFix() {
    try {
      cleanAdjacentOtrValue();
      cleanDuplicateOtrInModal();
    } catch (e) {}
  }

  window.addEventListener('click', function () {
    setTimeout(runOtrFix, 60);
    setTimeout(runOtrFix, 250);
  });

  if (document.body && typeof MutationObserver !== 'undefined') {
    var mo = new MutationObserver(function () {
      runOtrFix();
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  runOtrFix();
})();
