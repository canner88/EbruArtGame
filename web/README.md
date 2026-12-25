# Ebru Atlası — Three.js v0.20

Özgün ebru ve su üstü desen eğitim simülasyonu / atölye oyunu. Bu bağımsız web sürümü, depodaki tarihî Unity kaynaklarını değiştirmez. On kültürel esinli atölye, ortak GPU pigment motoru ve ayrı kariyer, usta dersi ve serbest çizim deneyimleri vardır.

## Başlat

```powershell
cd web
npm ci
npm run dev
```

Tarayıcı: http://127.0.0.1:4174. Windows masaüstü: `npm run build` ve `npm run desktop` (veya `EbruDesktop.bat`). İnternet hesabı, kamera, mikrofon ve gerçek para gerekmez. Windows Electron yüksek performanslı GPU ister; gerçek adaptör çalışma zamanı tarafından seçilir.

Ekran yalnız tezgâh ve Ayarlar düğmesidir. Boya kabına tıklayıp aleti doldur, tezgâhtaki aleti seç. Sol fare temas/çizim, Shift+sol boya harcamayan su hareketi; sağ sürükle/tekerlek yön, Shift+tekerlek eğim, T 90° üstten, Shift+T geniş üstten, F tam ekran, Ctrl+Z/Y geri/yinele. Kuru alet pigmenti hareket ettirebilir. Kâğıt, pazar, öğrenme, renk ve fizik denetimleri Ayarlar içindedir.

## v0.20 — On atölye ve beş yaratıcı araç

On bölgenin ayrı renkleri, banyo katsayıları, eğitim hedefleri, özgün 3B dekorları ve gerçek pigment hareketleri vardır: Osmanlı hatip, İran albüm/kenar şeridi, Çin mürekkep yıkama, Japon sumi/dispersan, Hindistan maskeleme, Arap simetrisi, İtalya cam spiralleri, Meksika renk yelpazesi, Afrika dokuma ritmi ve Amerika jest/akış. Son dört atölye özgün **kurgusal** sanat esinleridir; Afrika profili özellikle Batı Afrika dokuma esinlidir, kıtanın tamamını temsil etmez. Tarihî uygulamalar ve kurgular atlas içinde ayrılır.

| Yeni araç | Kullanım |
|---|---|
| Taşınabilir .ebru | Gerçek RGBA eseri kayıpsız dışa aktar, başka cihazda açık onayla içe aktar; biçim/sınır/CRC denetimli, şifreli değildir. |
| Hassas görünüm | Alt+teker ile 1–2,5× yakınlaştır; Alt+sol sürükleme veya Alt+oklarla kaydır. Yakın ve tam üstten görünüm. |
| Pigment damlalığı | Gerçek pigment yüzeyinden renk al; sekiz yerel favoriye kadar sakla. |
| Fizik profilleri | Her atölyede isimli yedi ayar profili oluştur, karşılaştır ve açık seçimle yükle. |
| Fotoğraf | Dört kamera, üç oran ve yerel çözünürlük, doğrulanmış PNG önizleme/dışa aktarma; çizimi değiştirmez. |

10 × 3 atölye/mod oturumu (30 yerel taslak), 20 motif rehberi, 51 terim kartı ve 30 kaynak bağlantısı. Bölge görevi ile ücretsiz deneme ayrıdır; gerçek pigment eylemleri sayılır, yalnız görev ve geçerli baskı ödül üretir. İçe aktarma stok, puan, kişisel kayıt veya ayar profili taşımaz.

## v0.19 — 20 geliştirilen özellik

| # | İşlev |
|---:|---|
| 1 | Daha anatomik parmak, bilek ve temas gölgesi |
| 2 | Bağımsız esnek fırça kılı, boya ucu ve gerçek çizim hedefli damla uçuşu |
| 3 | GPU'da yayılan pigment yoğunluğu/yüzey etkinliği alanı; boya özelliklerine göre akış |
| 4 | Islak/kuru lifli kâğıt ve kontrollü kıvrım/iki-el aktarımı |
| 5 | Açılır/kapanır özgün su/fırça/tarak/kâğıt ASMR sesleri |
| 6 | Özgün usta desen örnekleri ve gerçek eylemle ilerleyen görevler |
| 7 | Eser videosu, 2×/4× tekrar izleme ve WebM hızlandırılmış dışa aktarma |
| 8 | Beş bileşene kadar pigment karışımı ve isimli yerel reçete defteri |
| 9 | El/alet yolu, eğim/basınç ve hareket antrenmanı |
| 10 | Galeri çerçeveleri, yerel sergi ve solo yarışma |
| 11 | Sol/sağ el seçimi |
| 12 | Fare/kalem hız-basınç-dönüş/eğim kalibrasyonu ve azaltılmış hareket |
| 13 | Gerçek baskı kusur haritası ve geri bildirim |
| 14 | Kaynak ile gerçek baskıyı sürgülü önce/sonra karşılaştırma |
| 15 | Aynı canlı formüllere dayalı malzeme prova kartı |
| 16 | Palet uyumu, Oklab renk farkı, kontrast ve renk görüşü danışmanı |
| 17 | On kültür için 12 özgün şeffaf motif rehberi |
| 18 | Çevrimdışı günlük/kişisel hedef ve en iyi skor |
| 19 | 35 kaynaklı terim kartı; arama, filtre ve karşılaştırma |
| 20 | 18 ayrı atölye/mod çiziminin IndexedDB yerel otomatik kaydı; son görünüm ve alet geri yüklemesi |

Mevcut 28 ürün, beş farklı tekne, fırça, pigment, tarak ve kâğıt karakteri, Japon dispersan aracı, altı bölgesel teknik, 6 rütbe/8 başarım ve kariyer stoku korunur. Oyun puanları kurgusaldır. Yerel yarışma internetten oyuncu/rakip uydurmaz.

## Grafik ve fizik

Yerel GPU'da çok seviyeli basınç projeksiyonu, MacCormack veya MIT WebGL taşıma yolu, bağımsız sönümlü sığ yüzey dalgası, pigment filmi ve düşük çözünürlüklü malzeme alanı çalışır. PBR malzemeler, ince kenarlı metal tekne, yüzey optiği, lif/ahşap/seramik detayları, boya lekesi ve temas gölgeleri özgün prosedürel varlıklardır. Çizim ve kâğıt çıktı çözünürlüğü görüntü kalitesi ayarından bağımsızdır (1440×960 / 1920×1280 / 2880×1920). Otomatik ekran çözünürlüğü yoğun çizimde performansı korumak için ayarlanabilir; pigment çözünürlüğü değişmez.

Doğal sanat referansları: [UNESCO Ebru tanıtımı](https://ich.unesco.org/en/RL/traditional-turkish-art-of-ebru-00644), [UNESCO gerçek uygulama fotoğrafları](https://ich.unesco.org/en/10-representative-list-00748?id=00644&include=slideshow_inc.php), [Budapeşte el sanatları festivali yakın planları](https://kultura.hu/torok-kezmuvesseg-mestersegek-unnepe/), [Les Arts Turcs ebru uygulaması](https://www.lesartsturcs.com/marbling-or-ebru-is-one-of-the-most-popular-forms-of-turkish-art/), [Three.js GPGPU water örneği](https://threejs.org/examples/webgl_gpgpu_water.html). Fotoğraflar kopyalanmadı, materyal ve şekil referansı olarak kullanıldı. Kültür kaynakları `culture-atlas.json` ve `culture-glossary.js` içindedir. MIT taşıma algoritması için `LICENSE-PAVEL.txt`.

## Doğrulama

```powershell
node verify.mjs
npm run desktop:qa -- --qa-detail --qa-ultra
npm run desktop:qa
npx electron studio-media-qa.cjs
```

Testler ayrı profilde çalışır. QA başarısızsa Electron sıfır olmayan çıkış kodu verir. `.quality/`, `dist/`, `node_modules/` ve kişisel kayıtlar depoya dahil edilmez. Yerel kayıt verisi tarayıcı/Electron profilinde kalır; yeniden kurulum veya cihaz değişikliğinde otomatik bulut senkronu değildir. Geri al geçmişi ve devam eden akış değil, son kaydedilmiş gerçek pigment görüntüsü geri yüklenir. Video yalnız açık kayıt başlatma ile 90 saniye/24 MB sınırında alınır; hızlandırılmış dosya için WebM desteği gereklidir.

## Sınırlar

Sanatsal bir GPU yüzey modeli, laboratuvarda kalibre edilmiş marbling kimyası veya tam üç boyutlu Navier–Stokes/CFD değildir. El ve kağıt hareketleri özgün prosedürel yaklaşımlardır, fotoğraf gerçekçiliği veya fiziksel kumaş/deri simülasyonu garantisi yoktur. Görsel kalite ve uzun oturum performansı farklı donanımlarda kullanıcı kabulü gerektirir. Reçete oranları gerçek kimyasal tarif değildir.
