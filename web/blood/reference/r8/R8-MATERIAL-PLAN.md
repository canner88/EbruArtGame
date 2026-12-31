# R8 — Akıllı Usta / otomatik desen malzeme tutarlılığı

R7'nin akıllı usta planı malzeme ayarlarını kullanmadan doğrudan Blood
planlayıcı çağırıyordu; ana otomatik desen ise kitre/öd/pigment ayarları ile
damla yarıçapını dönüştürüyordu. Bu nedenle aynı tohum ve ayarları taşıyan
iki reçete farklıydı. R8'de her iki yol aynı `materialR8Plan` fonksiyonunu
kullanır. Fonksiyon Blood'ın gerçek Float32 işlemlerini üretir; yalnız damla
yarıçaplarını mevcut Blood materialRadius veya observedMaterialRadius
fonksiyonlarıyla dönüştürür. Renkler, konumlar ve diğer işlemler olduğu gibi
kalır. Ders hedefi aynı ayar anlık görüntüsünü ve aynı plan seçimini saklar.

Doğal esinti açıksa ve iki yeni işlem için kapasite varsa eski
1,5 saniyelik eşzamanlı zayıf hava hareketlerinin aynısı son hedefe eklenir.
Ana otomatik gösterimde aradaki kareler aynı fonksiyondan daha küçük elapsed
değeriyle oluşturulur, bitişte ders ile aynı hedef işlemler kaydedilir.
Doğrusal dekoratif esinti, manuel deneysel çözücülü üfleme seçeneğinden
bağımsızdır. Hazırlık modu R8'de otomatik planların gözlenen yaklaşık öd
etkisini kullanabilir, ancak hızlandırılmış desen gösterimi her damlayı
32 saniye bekletmez; bu açıkça etiketlenir. Bu fiziksel deney sonucu değildir.
Mevcut kaydedilmiş reçeteler yeniden ölçeklenmez; yalnız yeni planlar etkilenir.

Testler:
- `EBRU_WASM=/path/ebru-core.wasm node qa-material-r8.mjs`: 990 gerçek Blood
  planı (3 mod × 11 stil × 3 oran × 5 malzeme × 2 gözlem modu), 99 varsayılan
  R7 ile birebir, 990 son esinti kaydı eski algoritmayla birebir, 396 gözlem
  modeli farkı, 990 geçerli kesintisiz ders grubu, 18 gerçek raster
  karşılaştırması. R6 WASM SHA256
  066ddda960ae858ec2f74dcdbaddc61ee393bde00cf641509dc0d00766a128cc korunur.
- `EBRU_HTML=/path/Ebru-Blood-R8.html CHROMIUM_PATH=/path/chromium python qa-material-r8-browser.py`:
  gerçek uygulamada ilk olarak malzeme hazırlığı veya fizik ayarları,
  otomatik desen, gerçek mentorun son adımı, açıkça onaylanan aktarım;
  aynı tam reçete ve aynı ana tuval pikselleri. Ayrı test profili.
