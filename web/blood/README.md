# Ebru Atlası / Blood — bağımsız yeniden yazım R1

Deney dalı: `experiment/blood-rewrite`. Eski `web/` WebGL, Unity ve Unreal kodları korunur. Yeni motor bağımsız `web/blood/` altında; önceki fizik kodu kullanılmaz. Bu **oyunun tam sürümü değildir**.

## Derleme ve çalıştırma

- Blood **0.0.28** (resmî [Blood](https://github.com/anomalyco/blood/releases/tag/v0.0.28) dağıtımı), Clang 16+, wasm-ld, Python 3, Node 22+. Linux x64 üzerinde Clang 19 doğrulandı. Windows Blood derleyicisi deneysel; HTML çalıştırmak için kurulum gerekmez.
- Bu klasörde aşağıdaki komutları çalıştırın:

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
# İsteğe bağlı gerçek tarayıcı testi: Python playwright, Chromium ve Pillow gerekir.
CHROMIUM_PATH=/path/to/chromium python3 qa-browser.py
```

`Ebru-Blood-R1.html` oluşur. Chrome/Edge'de dosyadan açın. Ağ bağlantısı, npm sunucusu, ücretli API veya kullanıcı verisi gerektirmez. 4 desen, 3 renk ailesi, seed, 3 araç, geri al / temizle ve 1500×1000 PNG. 192 işlem sınırı.

## Neden yeni yöntem?

R9'un gerçek GPU değerlendirmesinde pigment alanı görünür olsa da beyazımsı kenarlar ve seyrek lekeler kaldı. R1, renk yoğunluğunu sayısal ızgarada tekrar tekrar karıştırmak yerine **ters konum haritasını** hesaplar. Bir damla yarıçapı R yer açtığında dışarıdaki önceki nokta, merkezden uzaklığın r_old² = r_new² − R² olmasıyla bulunur. Sonsuz yüzey varsayımında çevresel halka alanı korunur; sonlu kabın duvar, kitre, yüzey gerilimi ve düşey su hareketi henüz modellenmez. Tarak için alan-koruyan periyodik shear, biz için yerel radyal dönme. Analitik yüzey yöntemi, tam Navier–Stokes çözümü değildir. Yalnız renk sınırlarını net tutmayı amaçlar.

### Gerçekleşen R1 kanıtları

- Blood 0.0.28: 5 test, check/lint ve wasm32 derlemesi. JavaScript yalnız ABI tamponları, UI ve canvas sunumu sağlar.
- 720×480 gerçek WASM piksel çıktısında sabit 1428 seed ile dört desen; 108–123 işlem, %99.96–99.99 pigment kapsama ve tam opak görüntü. Paletin dışına ara renk karışması yok (yedi kesin renk; zemin dahil). Bu, estetik puanı veya fiziksel doğruluk değildir.
- Aynı seed deterministik, farklı seed farklı; manuel damla, boş yüzey.
- Gerçek Chromium file:// tarayıcı testi: otomatik taraklı tamamlanma, damla ve tarak, geri al, temizle, 1500×1000 PNG, mobil taşma kontrolü. Erlik QA: animasyon sırasında dışa aktarım kapalı; yalnız birincil işaretçi çizim yapar.
- Ölçümler bulut CPU/WASM üstündedir. 720×480 çevrimler ~0.24–0.56 s; yüksek çözünürlük veya gerçek zamanlı GPU performansı henüz kabul edilmedi.

## Kalite kapılı uygulama planı

1. **R1 temel:** bağımsız Blood core, görünür desen, 3 araç, resim dışa aktarımı. Tamam.
2. **R2 fizik:** duvar yakınında konservatif sınır koşulu, ayrı kitre/öd/viskozite/yoğunluk değişkeni, damla yayılma eğrisini kare-kare gerçek videolardan ölç; zemin ve pigmenti ayrı katman yap. Kapsama, damla alanı ve temas eğrilerini R9 ile aynı seed ve aynı ölçüm yöntemiyle karşılaştır. Varyasyon başına en az 3 gerçek video örneği. Çizim kararlılığı ve kütle/görsel kalite testi.
3. **R3 kompozisyon:** Battal, Gelgit, Taraklı, Şal, Hatip ve çiçekli ebrular için gerçek alet hareketlerinden oluşturulmuş ayrı planlayıcı. Sınırlı tarihsel uyumlu palet, ölçülebilir boşluk dengesi, simetri yalnız gereken motiflerde. Hatip R1 yalnız esintidir; gerçek çiçek şekli henüz yok.
4. **R4 etkileşim:** çizgi boyunca biz sürükleme, gerçek tarak dişleri, at kılı püskürtme, pipet, boru, halka. El/kol yok. Tekne 3:2, A4, 16:9, 4:3, 1:1; ortografik 90° kamera. Her aletin tüm davranışı bağımsız test.
5. **R5 estetik ve hız:** Blood WASM worker/tile çözümü, adaptif kalite, GPU opsiyonu (kıyasla; gerekmedikçe kurma), 3B Three.js light atölye, derinlik/şeffaf kitre, gerçekçi ahşap/bakır, yedi alet estetiği. FPS ve p95 giriş gecikmesi, RTX 4060 ve iş bilgisayarı ayrı. Fotoğraf/video ile görsel kabul.
6. **R6 eğitim ve üretim:** Osmanlı oda, gerçek araç envanteri, kağıda aktarım, kayıt/import/export, eğitim rehberi ve kariyer. Hat, tezhip ve cilt ayrı. Kullanıcı kabulü + Erlik bağımsız raporundan önce mevcut R9'u değiştirme.
7. **Unreal PC:** aynı işlemler ve seed için sözleşme ve karşılaştırmalı piksel/fizik testleri, sonra native FFI seçeneğini araştır. Bloodshot ([MIT](https://github.com/anomalyco/bloodshot)) yalnız referans render/asset ve fizik deneyleri için bağımsız incelenebilir; 0.1.0 erken ve Blood 0.0.23 ile uyumlu, bu sürümde kurulmadı veya kullanılmadı. Web light / Unreal tam sürüm ayrımı korunur. 

Her aşama ayrı kabul kapısına sahiptir. Gerçek video ve RTX performansı ölçülmeden üretim onayı yoktur. Sonraki aşama, güzel görüntüyü yalnız sayısal skorla karıştırmadan değerlendirmeli. 
