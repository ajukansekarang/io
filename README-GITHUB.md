# Honda Live Simulasi — Paket JS Terpadu (Clean Architecture)

## Daftar File JS di Dalam ZIP
1. `voice-dictionary.js` — Kamus typo & fonetik terpusat.
2. `voice-rules.js` — Otak parser motor, tenor, DP, dan cicilan (dipakai suara & chat).
3. `voice-control.js` — Tombol mic, SpeechRecognition, dan toast hasil suara.
4. `tiktok-listener.js` — Koneksi WebSocket `ws://127.0.0.1:8080`, lampu indikator, tombol ON/OFF, konteks chat, dan tata letak portrait.
5. `virtual-host.js` — Kapsul mata Dynamic Island anti-flicker.
6. `live-assist.js` — Kartu kelengkapan, strip WA dealer, dan modal rincian.
7. `live-events.js` — Pop-up komentar chat, pil event live, dan animasi tada/sparkle harga.
8. `promo-control.js` — Kontrol promo & reset UI yang bersih.

## Urutan Load `<script>` di `index.html`
```html
<script src="voice-dictionary.js"></script>
<script src="voice-rules.js"></script>
<script src="live-assist.js"></script>
<script src="live-events.js"></script>
<script src="promo-rules.js"></script>
<script src="promo-control.js"></script>
<script src="voice-control.js"></script>
<script src="tiktok-listener.js"></script>
<script src="virtual-host.js"></script>
```
