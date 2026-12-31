# Erlik — R6 bağımsız kalite denetimi
31 Aralık 2026. Nihai HTML SHA256 2e23802d99b596b157a04e0b526ef9028747c65a32872f976596a538d9f71a41; nihai WASM 066ddda960ae858ec2f74dcdbaddc61ee393bde00cf641509dc0d00766a128cc. Gerçek bulut Chromium / SwiftShader ve doğrudan WASM; Windows RTX veya Unreal değil. Önceki ikinci R5 puanı 6.2/10.

## Kapanan bulgular
- P1 canonic radius / transaction: ara mühür 07a574d, nihai aynı transaction/cache kodu. Gerçek Chromium 9:16'da .1199996, .5000005 yarıçap ve .5500003 hız reddedildi; önceki tam recipe JSON, canvas piksel hash, 675×1200 boyut, undo/redo saklandı. Tam f32 .12/.5 ve ±.55 kabul edildi, undo redo exact. 12 distinct flow 14 ops cold 2.65s, warm redo .313s, exact canvas. .1199996 eski R5 hatası artık yeniden üretilemiyor.
- Nihai WASM 18 R5 eski klasik/akıllı plan + AA ve material print byte-exact (3 oran×3 stil×2 mod); ara çekirdekte geniş 42 case geçti. Nihai 12 farklı olay 900×600 tek iş parçacığı ham R5 1344.6ms, R6 cold 1491.9ms, warm 203.4ms, 6.61x, exact raw. Cache 12 alan, 456720 B; geç gelen invalid event cache/counters değiştirmedi. Cold ~%11 daha yavaş, warm ~%85 daha hızlı. Real-time iddiası yok.
- Nihai gerçek WASM 9 art sample (Hatip/Şal/Lale; 1/1428/999999): Hatip motif yerleşimleri merkez, staggered ve çapraz; Şal üç belirgin ritim, Lale bir/iki/üç çiçek. R5'in yakın özdeş yerleşimine göre hissedilir ilerleme. Şal R6 küçük raw AA 154–183ms (R5 436–466ms). Görsel hâlâ stilize, pastel zemin çok yoğun, çiçek silueti vektör gibi.
- Nihai Chromium'da art mod Lale seed1428 gerçek 275 ops, actual 2D/3D üst/perspektif screenshots. Ara mühür 3D ve 1440/1024/390/320 responsive, ham değişmedi. Yeni optik malzeme görünümü, alet rafı, ahşap, pirinç, çini, pencere ışığı daha bütün; önceki flat workbench görünümüne kıyasla gelişmiş. Bazı liner boşlukları gri, gölge sert, araç tutuş/gerçek malzeme ve su mikrodavranışı hâlâ stilize. Gerçek Windows/RTX performansı ölçülmedi.
- Göreli malzeme kalibrasyonu ana ekibin yayımlanmış 18 still image deposit verisinden türetilmiş, held-out spatial row error 32.94→8.44%; bağımsız canlı testim bu ölçümü tekrar etmedi. Bu mutlak ebru kimyası/zaman kalibrasyonu değildir.

## Puan / karar
Motor/veri bütünlüğü 8/10; akış fizik 6.5/10; performans 6.8/10 (warm net iyileşme, cold maliyet); otomatik sanat 7.4/10; 3D/malzeme 6.4/10; arayüz/atölye 7.8/10 (ana araçlar görünür); kağıt 7/10. **Genel 7.1/10** (öznel kalite değerlendirmesi, 6.2 R5'ten gerçek ilerleme; nihai üretim/fotogerçekçilik NO-GO).
## Sıradaki kalanlar
1. P1 gerçek, tekrarlanabilir üstten ebru video kalibrasyonu ve fizik/ölçü kanıtı.
2. P1 soğuk ağır reçete/geçiş gecikmesi ve actual kullanıcı bilgisayarında p95 frame/time; cache'in bounded token davranışı korunmalı.
3. P2 estetik: pastel marbling gücü/boş alan, daha doğal organik çiçek siluetleri, gerçek malzeme dokusu ve su yansıması.
4. P2 Unreal gerçek zamanlı prototip ve PC/RTX kabulü.
Kaynak/push değiştirilmedi.
