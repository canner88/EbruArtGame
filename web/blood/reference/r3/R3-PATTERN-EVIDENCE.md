# Blood R3 — özgün otomatik ebru desenleri / kaynak adayı

## Gerçek çalışma ve görsel değişiklikler
- Blood core WASM, mevcut gerçek 0..4 desenlerinin daha yoğun katmanlı sürümleri ve üç yeni esinlenilmiş varyasyon (5 Kabuk, 6 Karşılıklı buket, 7 Kuş kanadı).
- R2'nin büyük, geniş düz renk alanlarından daha küçük ve yoğun, dağılmış temel damlalar; ikinci katman ve gerçek küçük iç içe halkalar; sınır pass'leri ve ince serpme. Palet temaları değiştirilmedi; altı pigmentten daha dengeli kontrast. Hatip'te 5 pigment halkası ve gerçek lokal biz hareketleriyle rozet.
- Yeni işlem kind7/8: eşit aralıklı biz/tarakların geometrik seriyle hesaplanan üstel uzaklık etkisi; aynı yönde veya ters yönlü komşu taraklar. Kind9/10: sınırlı sinüs hareketi ile dalgalı/kabuklu esin. Kind6 ayrı canlı yüzey geliştiricisine bırakılmıştır.
- Son görsel iyileştirme: aynı yönlü tarak kuvvetinin periyot ortalamasını çıkarıp hareketi merkezlemek, tüm pigmentleri bir tek duvara sıkıştırma görüntüsünü azaltır. Sonsuz düzlemdeki tam alan korunumu bu sonlu kenar dönüşümüne genellenemez.

## Birincil kavramsal kaynaklar
- [Amanda Ghassaei, Digital Marbling (2022)](https://blog.amandaghassaei.com/2022/10/25/digital-marbling/) — karşılıklı taraklarla çiçeksi desen aileleri ve kıvrımlı sınırlar.
- [Aubrey Jaffer, Mathematics of Marbling](https://people.csail.mit.edu/jaffer/Marbling/Mathematics) — biz hareketinin dik uzaklığa bağlı üstel azalışı ve bileşik dönüşüm.
- [Aubrey Jaffer, Scallop and Clam Shells](https://people.csail.mit.edu/jaffer/Marbling/Scallops) — kaydırılmış tarak grupları ile sinusoidal yol fikirleri.

Bu tasarım matematiksel yöntemlerden esinlenilen özgün uygulamadır. Başka sanatçının görselleri, PostScript kodu veya korunmuş örnek eseri kopyalanmadı; yeni desen adları tarihsel birebir özgünlük iddiası değildir.

## Çalıştırma
Blood 0.0.28 ve Clang19 ortamında, ilgili yerel kurulumdan sonra:

    source env.sh
    cd core
    blood check
    blood test
    blood build --release --emit cdylib --target wasm32 -o ../ebru-core.wasm
    cd ..
    node qa-pattern-r3.mjs evidence-final

Karşılaştırma scripti R2 komşu klasöründeki mevcut WASM ve R3 gerçek WASM girişini aynı 480×320 çözünürlükte çağırır. Testler 1428 ve 8031 tohumlarının gerçek Blood piksel çıkışını, palet doğruluğunu, boş zemin oranını ve yalnız sınır antialias değişimini denetler. CPU/GPU mock değildir. R2 beta gerçek çıktı korundu; bu R3 desen çekirdeği adaydır. Native paket, 3B kitre/malzeme optiği, el/araç görüntüsü, canlı akışkanlık ve kullanıcı görsel onayı bu kapsamda değildir.
