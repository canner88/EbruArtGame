# R8 zaman çizelgesi ve eğitim kökeni

Kural: eğitim kanıtı yalnız bu oturumda gerçekten çizilmiş damla, tarak ve biz hareketlerinden gelir. Reçete veya koleksiyondan içe aktarma, otomatik desen ve akıllı ustanın planı bu kanıtı üretmez veya içeri aktaramaz. Değer düzenleme sırasında işlem sırası/sayısı, konumlar, türler ve pigmentler korunmuşsa pozitif yarıçap ayarı gerçek manuel kanıtı korur. Elle çizilmiş çekişte aynı yönde sıfır olmayan X kuvveti düzenlemesi de mevcut hareketin kökenini korur. Yeni manuel hareket sayılmaz.

Renk, yön, sıra, tür veya işlem sayısı değişikliği güvenli sayılmaz: yeni esere eski eğitim/kariyer kanıtı aktarılmaz; kullanıcı uygulamadan önce sonuçları görüp açıkça onaylamalıdır. Tamamlanmış baskı yalnız eski esere aittir: geometrik düzenlemede diğer gerçek hareketler korunur, baskıyı yeniden yapmak gerekir. Geri al önceki reçete, görünüm ve eğitim olaylarını beraber geri yükler; iptal hiçbir değişiklik yapmaz. Doğrulama yalnızca gözlenen canlı olaylardan yapılır, dışa aktarılan JSON'a olay listesi eklenmez.

## Test

- `node qa-timeline-r8.mjs`: 11 kural testi.
- `EBRU_R8_HTML=Ebru-Blood-R8.html python qa-timeline-r8-browser.py`: gerçek Chromium ve Blood WASM, 70 gerçek manuel işlem. 3/4 ilerleme yarıçap değişikliğinde korunuyor; geri al ve yinele pikselleri birebir. 4/4 baskı kanıtı açık onayla 3/4 oluyor, geri al 4/4. Yapısal ve renk değişiklikleri açık onay gerektiriyor. İptal/geri al gerçek eseri ve ders durumunu koruyor. Reçeteyi içe aktarınca aynı pikseller geliyor fakat manuel kanıt sıfır; zaman çizelgesindeki sayısal düzenleme kanıt üretmiyor. JavaScript hata sayısı sıfır.
- Entegre aday SHA-256: `b78a25da72e3f0ec1c886fd0ebd993007e3072c9321c5c60795f236316e69fcd`. Nihai paket yeniden oluşturulursa bu test tekrarlanmalıdır.

Sınır: bu yaklaşım güvenilir yerel eğitim ilerlemesidir, kriptografik kullanıcı kimliği ya da uzmanlık sertifikası değildir.
