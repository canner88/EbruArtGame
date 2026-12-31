# Ebru Atlası / Blood — bağımsız yeniden yazım R2

Deney dalı `experiment/blood-rewrite`. R1 sabit commit `8c17d25e479f00a4955c235068d6349e1bc82209` ve bağımsız HTML'de korunur. Eski WebGL, Unity ve Unreal kodları değiştirilmez. Bu henüz 2B araştırma atölyesidir, tam oyun değil.

## Kullanım

Blood **0.0.28** ([resmî sürüm](https://github.com/anomalyco/blood/releases/tag/v0.0.28)), Clang 16+, wasm-ld, Python 3, Node 22+. Linux x64 ve Clang 19 doğrulandı. HTML'yi Edge/Chrome'da açmak için derleyici veya internet gerekmez.

```sh
cd core
blood --version
blood check
blood test
blood lint
blood build --release --emit cdylib --target wasm32 -o ../ebru-core.wasm
cd ..
python3 pack.py
node qa.mjs
# İsteğe bağlı gerçek Chromium testi: Python playwright, Pillow.
CHROMIUM_PATH=/path/to/chromium python3 qa-browser.py
# Video karşılaştırma numerikleri için NumPy.
python3 reference/drop-timing-r2.py
```

`Ebru-Blood-R2.html` çevrimdışı tek dosya olarak oluşur. 5 desen, 3 renk ailesi, seed, 4 alet, 3 göreli malzeme ayarı, 320 işlem sınırı, geri al/temizle ve 1500×1000 PNG. Damla/serpme tıkla; biz/tarak sürükle. Worker ile ana arayüz yüksek çözünürlüklü piksel hesabını beklerken kilitlenmez; gerçek zamanlı FPS iddiası yoktur.

## R2 fizik

- `core/main.blood` — her damla, tarak, biz/drag, serpme ve renk pikseli gerçek Blood WASM. JS yalnız dosya arayüzü, zamanlama, işaretçi, WASM taşıma ve Canvas.
- Sonlu tepsi: merkezden duvar boyunca uzaklığı L olan ışında R yarıçaplı yeni damla için r_old² = L²(r_new² − R²)/(L² − R²). Damlaya denk gelmeyen duvar noktası yerinde kalır; eski film sıkıştırılmış alanı doldurur. Bu, fiziksel film kütlesi korunuyor demek değildir. Duvarla kesişen yeni pigment duvara temas edebilir.
- Tarak: otomatik desen için sınırlanmış Möbius ters kayma; manuel sürükleme için yedi diş bandı çevresinde yerel iz. Sınır dışına kaçış yok ancak sıkıştırma yaklaşık; katı diş/pigment çarpışması değil. Biz: kompakt, iç bölgede diverjanssız hız alanı, 3 RK2 geri adım ve güvenli duvar yarıçapı. Sonlu adım alan hatası ve gerçek diş fiziği ayrıca test gerektirir.
- Yayılma: önceki görsel ölçülerin video perspektifi, kimyası ve gerçek denge yarıçapı bilinmiyor. 3.1 sn olağan damla ve .58 sn serpme oyun zamanlaması; malzemeye bağlı göreli yarıçap/süre. [Ayrıntılı karşılaştırma](reference/R2-DROP-TIMING-EVIDENCE.md). Gerçek laboratuvar damlasının 30+ sn yayıldığı [birincil tez grafiğinden](https://sun-yue.com/assets/pdf/thesis/sun_phd_ch4.pdf) görüldü; bu bir oyun kolaylığıdır, fiziksel sabit değil.
- Aynı kısmi gözlenen son genişliğe normalizasyonda Garip Ay iç örnek hatası %18.52→%6.24; Great Big Story %28.59→%1.72; serpme %25.97→%3.17. Kimya/ölçek/son denge kontrollü bağımsız video olmadığı için tam kalibrasyon değil. Ters klipler arası tutma deneyinde R2 her zaman üstün çıkmadı, ayrıntılar referans dosyasında.
- Kitre, öd, pigment yoğunluğu ayrı ayarlar ve formüller; gerçek birim veya kimyasal deney doğrulaması yok.
- Desen: daha küçük temeller, 64 ince serpme, yeni Şal esintisi ve Hatip esintisine dört yönlü yerel çekiş. Bunlar tarihsel desenlerin nihai rekonstrüksiyonu değildir.

## Doğrulama

Gerçek 12 Blood testi, check, lint ve wasm32 build; aynı seed 1428, beş desen, 184/186/187/188/197 işlem. 720×480 renk kapsaması %97.58–98.39, sadece palet+zemin renkleri, 100% opak piksel. R1'deki %99.9 kapsama burada bilinçli olarak duvar alanı korumasından ödün vermiyor; daha düşük kapsama estetik kayıp veya kazanç tek başına değildir. 720×480 hesapları bulut CPU/WASM'da yaklaşık 0.6–1.94 sn (ham piksel, farklı koşu ölçüleri); R1'den yavaş. Worker ana iş parçacığını ayırır, algoritmayı hızlandırmış sayılmaz.

Ayrı optik geçiş, yalnız kategorik piksel kenarlarında dört alt örnek alır; ham pigment alanı değişmez. WASM 240×160 kontrolünde iç bölge değişimi sıfır.

Gerçek file:// Chromium: otomatik 187 hareket tamamlandı; durdur/temizle; manuel damla; biz 15 ve tarak 10 yerel örnekli sürükleme; 103 örnekli hızlı tek olayda yol; 10 gerçek serpme; tek seferde tüm çizgiyi geri alma; 1500×1000 PNG; animasyonda ihracat kilidi; sağ tık yok; mobil taşma yok; JS hata yok. R1 ve R2'yi farklı cihaz/çözünürlükte ölçmeden üretim kabulü yok.

## Kalan aşamalar

1. R3: fizik testleri ve bağımsız, sabit kamera/ölçekli, son yarıçapı görülen video ölçümleri; kontrollü denge, daha iyi desen kompozisyonu (çiçek ve Hatip), gerçek tarak dişlerinin geometrik ve fiziksel temas doğrulaması.
2. R4: Blood için yüksek çözünürlüklü kenar örnekleme optimizasyonu ve performans (WASM SIMD / tile / önbellek). Şeffaf su, pigment optiği ve 3B aletler (el/kol yok). Beş tekne oranı, 90° üst kamera, gerçek materyal referansları.
3. R5: Modern minimal Three.js web stüdyo; kaliteli Osmanlı atölyesi, kağıda aktarım, kayıt, atölye/öğretim ve kariyer. Hat, tezhip, cilt ayrı.
4. Unreal PC: ortak işlemler ve seed sözleşmesi, native Blood veya uygun FFI; RTX 4060 testleri; Bloodshot referans render ayrı değerlendirilir.

Her aşama Erlik bağımsız kalite kontrolü, gerekli düzeltmeler ve tekrar testten sonra devam eder. Eski R9 ve R1 geri dönüş noktalarıdır.
