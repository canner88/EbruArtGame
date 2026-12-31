# Ebru Atlası / Blood — R4 çiçek ve baskı atölyesi

Deney dalı `experiment/blood-rewrite`. R1 `8c17d25`, R2 `021ac2e`, eski R9 kaynakları ve ana dal korunur. R3 `631f0f5` korunur. R4, gerçek bağımsız Blood WASM ve Three.js Web Light atölyesini çiçekli kompozisyon, optik malzemeler, kâğıt baskısı ile genişletir. Henüz yüksek kalite nihai oyun/CFD/Unreal sürümü değildir.

## Derleme / kullanım

Blood **0.0.28** ([resmî sürüm](https://github.com/anomalyco/blood/releases/tag/v0.0.28)), Clang 16+, wasm-ld, Node.js 22.13+ veya 24, Python 3. Linux x64 Clang 19 ile doğrulandı. Three.js 0.188.0 ve Vite 8.4.6 kesin bağımlılıklar. Ücretsiz çevrimdışı tek HTML için:

```sh
cd core
blood --version
blood check
blood test
blood lint
blood build --release --emit cdylib --target wasm32 -o ../ebru-core.wasm
cd ..
npm ci --ignore-scripts --no-audit --no-fund
npm run build:visual
python3 pack.py
```

`Ebru-Blood-R4.html` Chrome/Edge'de dosyadan açılır; çalıştırmak için npm, sunucu, API veya internet gerekmez. WebGL2 uygun değilse 2B Blood atölyesi çalışır. 11 desen, 3 palet; 7 fiziksel alet modeli ve 8 işlem (biz damla/çekiş aynı model); 512 işlem, 48 canlı akış darbesi. Tüm yedi 3B model işlevsel seçim sunar. Pipet küçük kontrollü damla, yassı fırça geniş sürekli yerel çekiş, halka renksiz alan açma olarak yaklaşık analitik modellenir; bunlar gerçek kimya ve kılların/halka geometrisinin çarpışması değildir. El/kol yok.

## R4 yenilikleri

- **Çiçekli ebru:** Lale, karanfil ve sümbül esintileri; pastel ebrulu zemine yapılan gerçek Blood damla, biz çekişi ve tarak reçeteleri. Boyanmış şekil/sprite/maske yok, pigment renkleri ham çıktı içinde kesin kategorik. Geleneksel üsluptan esinlenen özgün yorumlardır; tarihsel ustalık veya botanik birebirlik iddiası yok.
- **Kâğıda aktarım:** Beş optik kâğıt tipi, aynalama, 1500×1000 baskı PNG. Blood `ebru_print_rows` çıktısı, renksiz yüzey ve gerçek pigmenti ayırır; kenarlarda pigment RGB yalnız örtülü alt örneklerden hesaplanır, alfa gerçek örtüm örneğidir. Böylece açık kitre rengi baskı kenarına karışmaz. Doku/seçim/aynala yalnız baskı üzerinde; tekne, ham PNG, reçete ve geri al/yinele korunur. Optik prova; fiziksel kağıt emilimi ve gerçek transfer mekanizması henüz modellenmez.
- **Su ve malzemeler:** 13.8 mm sığ tekne optiği, kırılma, Fresnel yansıması, menisküs, sade eskitme ve çok ölçekli dokular. Doku sıfırda gerçek pigment renkleri korunur; ham PNG değişmez. 3B atölye hâlâ stilize.
- **Bağımsız fizik laboratuvarı:** Arakawa Jacobian + SSP-RK3 + Poisson SOR ile nonlinear 2B girdap taşınımı; gerçek Blood WASM analitik yakınsama ve duvar testleri. Üretime bağlı değil; pigment taşınımı, gerçek sıvı ve video kalibrasyonu açık. Bakınız `reference/r4/R4-NONLINEAR-LAB.md`.

## R4 tekrar üretilebilir kalite kontrolleri

```sh
node qa-paper.mjs
# R3 WASM'ı aynı derleme araçlarıyla üretip girdi olarak verin
EBRU_R3_WASM=/path/to/R3/ebru-core.wasm node qa-floral-r4.mjs r4evidence/floral
CHROMIUM_PATH=/path/to/chromium python3 qa-paper-browser.py
CHROMIUM_PATH=/path/to/chromium python3 qa-floral-browser.py
CHROMIUM_PATH=/path/to/chromium python3 reference/r4/probe.py
# Eski tarayıcı regresyonları artık varsayılan R4 HTML'i açar:
CHROMIUM_PATH=/path/to/chromium python3 qa-browser-r3.py
CHROMIUM_PATH=/path/to/chromium python3 qa-atelier-r3.py
CHROMIUM_PATH=/path/to/chromium python3 qa-finish-r3.py
```

## R3 temeli (korundu)

- **Matematiksel marbling:** Jaffer'ın üstel diş etkisinden esinlenen özgün periyodik seri ve aynı/karşılıklı taraklar. Periyot ortalaması çıkarılarak yığılma azaltıldı. Kabuk, karşılıklı buket, kuş kanadı esintileri; yeni küçük katmanlar ve Hatip rozet varyasyonu. 2 seed × 8 desen gerçek WASM: 273–302 işlem; %93.98–96.42 pigment, ham pikselde palet dışı renk sıfır; optik AA değişimi yalnız kenar. Estetik/tarihsel birebir kabul ayrı.
- **Zamanla sönen canlı akış:** yerel kompakt streamfunction, analitik sönümlenen faz, geri izlenen implicit midpoint karakteristikleri. Aynı tag'e sahip en fazla dört darbe gerçekten toplam hız alanı olarak çalışır. Üfleme sürükle ve isteğe bağlı otomatik doğal esinti 1.5 sn. Raster RGB tekrar tekrar taşınmaz. Sayısal testte 4455 nokta, 0 taşma, ileri-geri hata en çok 1.76e-7 tekne yüksekliği, ayrık Jacobian p95 hatası 0.000138. 144×96 deneyinde 4 özgün renk, 0 palet dışı; aynı alanı 12 bilinear RGB adımında taşıyan kıyas 289 renk ve 796 palet dışı piksel. Bu tam BiMocq² veya Navier–Stokes değildir.
- **Performans:** paralel satır döşemeleri, AA için komşu satır halosu. 720×480 gerçek WASM, aynı pikselin byte-exact eşitliği; iki bulut CPU koşusunda ham 1.54–1.82 kat, AA 2.05–2.11 kat; son ham 1788→1162 ms, AA 4103→1948 ms. Daha karmaşık R3'ün mutlak hızı R2'den yüksek iddiası yok. İşçi iptalinde eski hesaplar kesilir, bekleme sınırı var. Gerçek RTX/FPS kabulü açık.
- **Reçete:** önceki işlemin yarıçapı/gücü/rengi, sıralama/silme; geri al/yinele; boyutu/kind/sonlu parametreleri kontrol edilen JSON içe/dışa aktarımı. Kayıtlar yalnız kullanıcı indirdiğinde dosya olur. Her işlemin tüm parametrelerini elle düzenleme henüz yok.
- **3B:** fiziksel ölçü hissi, ceviz masa, eskitilmiş metal tekne, özgün İznik-esintili çini, boya kapları, 200 fırça lifi, 19 tarak dişi. Üstten 90° ve perspektif; gerçek Blood pigment Canvas'ı su yüzeyi. Ayrı native kapsama maskesi sayesinde tabanla tam aynı RGB'de boya bile örtülü kalır; berraklık ve isteğe bağlı ince pigment yüzey dokusu yalnız 3B optiği etkiler, PNG kaydı değişmez. Doku kapalı olduğunda örtülü pigment RGB aynen korunur. Yüzey koordinatında gerçek çizim yapılır. Çizimin ortasında çıkmak/Escape durumunda aktif işlemin iptali/geri dönüş kapısı vardır.

## Tekrarlanabilir QA

```sh
node qa-flow.mjs
node qa-tiles.mjs
node qa-pattern-r3.mjs r3evidence/patterns
# Opsiyonel R2 karşılaştırması: EBRU_R2_WASM=/path/to/r2.wasm node qa-pattern-r3.mjs
CHROMIUM_PATH=/path/to/chromium python3 qa-browser-r3.py
CHROMIUM_PATH=/path/to/chromium python3 qa-atelier-r3.py
CHROMIUM_PATH=/path/to/chromium python3 qa-finish-r3.py
```

R3 döneminde Python Playwright ve Chromium ile 3B WebGL2 doğrulandı. 24 Blood testi, check/lint/build; 16 gerçek WASM desen; gerçek file:// Chromium 282 işlemli buket, üfleme/undo/redo, reçete JSON, geçersiz kayıt korunması, pipet/renksiz halka/yassı fırça, PNG, mobil ve WebGL 3B girişleri. Erlik kapanış hatasını saptadı; Escape sonrası 2B yeniden çizim regresyonu geçti. Yazılım WebGL (SwiftShader) ile doğrulandı, RTX 4060 ve iş PC'si performansı reddedilmiş değil ama doğrulanmadı. 3B görünüm stilize Web Light adayı, fotogerçek değil.

## Referanslar ve açık kalanlar

- [Amanda Ghassaei: Digital Marbling](https://blog.amandaghassaei.com/2022/10/25/digital-marbling/)
- [Aubrey Jaffer: Mathematical Marbling](https://people.csail.mit.edu/jaffer/Marbling/Mathematics)
- [Qu ve diğerleri: BiMocq²](https://doi.org/10.1145/3306346.3322945)

R3 kaynak çalışmaları `reference/r3/` altında. Ayrı sayısal viskozite laboratuvarı üretimde **kullanılmaz**. 49×33 gerçek WASM deneyinde 0.60 sn'de girdap L2 oranı 0.213; Poisson artık 5.4e-6 ve duvar normale sıfır (sentetik alan). Tam nonlinear vorticity taşınımı, basınç, uzun süreli iki seviyeli grid eşlemesi, yüzey gerilimi ve gerçek fizik/kimya kalibrasyonu yok. Deneme için core'un ayrı kopyasına `reference/r3/flow-grid-lab.blood` eklenir, FFI'ye `ebru_viscous_lab` eklenip `ebru-core-lab.wasm` olarak derlenir; `node qa-flow-lab.mjs` çalıştırılır. Üretim çekirdeğine eklenmez.

Sonraki kalite kapıları: gerçek overhead video kalibrasyonu ve üretime bağlı canlı grid fizik; görsel olarak daha doğal ve daha çeşitli geleneksel çiçekler, fiziksel pigment doku ve gerçekçi su; 7 aracın analitik davranışlarını gerçek temas/kimya ile doğrulama; tekne boyları ve gerçek fiziksel kâğıda transfer; oyun/kariyer ve ayrı hat, tezhip, cilt; gerçek RTX performansı; sonra Unreal PC tam sürümü. Her aşama bağımsız Erlik QA ve kullanıcı görsel onayı gerektirir. Bloodshot yalnız ileride referans render/asset adayı; bu çalışmada kullanılmadı.
