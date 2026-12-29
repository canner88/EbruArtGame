# Ebru Atlası — Unreal öncesi teslim

Bu dizin, çalışan Web prototipini Unreal PC sürümüne aktarılabilir bir başlangıç sözleşmesine dönüştürür. Unreal editör kaynakları ayrı `Unreal/` dizinindedir; bu bir paketlenmiş Windows oyunu değildir.

## Çalıştırma
- Taşınabilir Web: `EbruAtlas-Web-Portable.zip` dosyasını çıkarın. Node.js 22+ ile `Baslat-Web.cmd` veya `node server.mjs`; tarayıcıda http://127.0.0.1:4274/. Sunucu yalnızca yerel bilgisayara bağlıdır.
- Geliştirme: `cd web`, `npm ci`, `npm test`, `npm run build`, `npm run dev`.
- Unreal 5.9: C++ araç zinciri ile `Unreal/EbruAtlas.uproject` derleyin. `Open-EbruLab.cmd` ve `Open-EbruWorkshop.cmd` editörün oyun modunu açar; gerekirse UE_EDITOR ortam değişkenini belirtin.
- `node PreUnreal/tools/build-contract.mjs --check` ve `node PreUnreal/tools/verify-contract.mjs` veri tutarlılığını denetler.

## Ortak veriler
- `ebru-contract.json`: Osmanlı çalışma alanı; 33 sanal mağaza ürünü, 6 tekne biçimi, 5 taban, 6 otomatik desen, pigment/akış ayarları, kağıt aktarımı ve gerçek GPU replay geometrisi.
- `inventory-reference.json`: 44 sadeleştirilmiş gerçek ürün ailesi; çalışma zamanı karşılıkları ve eksik/benzer/tam işlev ayrımı. Gerçek malzemelerin SI ölçümü veya ürün kalite testi değildir.
- `handcraft-poses.json`: 35 kemikli kaynak rig, iki el için 32 örnek hareket, 416 örnek kare. MIT kaynakları ve üretme betiği dahildir. Referans FBX robotik yüzeylidir; gerçek insan derisi, el retarget ve temas doğrulaması sonraki Unreal adımına aittir.
- Pigment film adveksiyonu, renkli su ve optik dalgadan ayrı tutulur. Boş tekne kenarlarında simetrik coverage, mevcut pigment üzerinde daha koruyucu coverage. Katsayılar normalize oyun parametreleridir.
- `P0-20261229.md`: önceki karşılaştırma; güncel sonuçlar aşağıda.

## Aktarım sınırı
Web ve Unreal iki ayrı render/solver uygulaması; sözleşme otomatik Unreal entegrasyonu anlamına gelmez. İlk Unreal adımı ortak malzeme ve replay verisini okuyup aynı fizik kapılarını GPU üzerinde çalıştırmak; sonra insan elinin gerçek rig ve temasını, araç animasyonunu, ışık/şeffaflığı ve kullanıcı testini tamamlamak. Tarihsel olarak doğrulanmamış oyun öğeleri yalnızca esinlenmiş tasarım olarak etiketlenmelidir. Ülke/dönem genişletmesi bu teslimin kapsamında değil.

Önceden hazırlanan görsel/etkileşim başlangıç paketleri ayrı kaynak paketleridir; kütüphane aktarımı kullanılamadığı için bu depoda mevcut oldukları iddia edilmemektedir. MIT Handcraft ve CC0 Poly Haven kaynakları proje içindeki lisans/bildirim dosyalarıyla beraber korunur.

## 29 Aralık 2026 doğrulama
- Web 262/262 otomatik test; üretim derlemesi başarılı.
- RTX 4060 Electron HD ve Ultra fizik smoke başarılı. Sabit 512×384 replay: merkez sapması %0,00795, kenar %0,3355, köşe %0,6058. Tekrarlı kırmızı film sapması %0,8658; ideal daireye göre %0,7956. Uzak bölgede değişen piksel: 0. Bu RGB görünür alan ölçüsüdür, doğrudan fiziksel kütle değildir.
- A4 Osmanlı atölyesi ve tam etkileşim smoke başarılı. Taşınabilir ZIP temiz dizinde açıldı: index ve JS/CSS HTTP 200, dizin dışına erişim HTTP 403.
- Önceki aynı Unreal kaynak derlemesi: UE 5.9 Editor Win64 Development, 8 GPU fizik + 4 Foundation otomasyon testi başarılı. Bu teslimde yeni Unreal derlemesi veya paketlenmiş oyun doğrulaması yapılmadı.
- Sonraki açık kabul: gerçek insan eli retarget ve temas; ortak sözleşmenin Unreal çalışma zamanında tüketilmesi; 3D atölyenin görsel kullanıcı kabulü ve Windows oyun paketleme.
