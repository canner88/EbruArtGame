# Ebru Atlası Blood R8 — Erlik bağımsız kabul raporu

31 Aralık 2026, 19:49 TSİ. R7 6,9/10 → **R8 7,7/10**. Geliştirme adayı GO, nihai fotogerçekçilik/fizik/Windows RTX/Unreal NO-GO.

İncelenen tek HTML SHA-256 `b78a25da72e3f0ec1c886fd0ebd993007e3072c9321c5c60795f236316e69fcd`; 1.024.830 bayt. R6/R7 ile birebir aynı Blood WASM `066ddda960ae858ec2f74dcdbaddc61ee393bde00cf641509dc0d00766a128cc`. Eski R7 3883ad9 korunur.

## Altı bulgunun kapanış kanıtı
1. **P1 kariyer:** gerçek 70 işlem, 110→220 XP; yerel kayıt yazma hatası, kapat/aç, tekrarlanan hata ve yedek sonrası 220 XP korunuyor. Tek ödül, açık başarılı yeniden deneme ve sayfa yenilemesi 220 XP.
2. **P1 koleksiyon:** kayıt tercihi ve verisi tek atomik kayıt. Eski tercih anahtarının hatası yeni kaydı bozmaz; kayıt kapatma ve açma hatalarında önceki kayıt byte-exact, eski uyumlu R7 okuma ve çakışma koruması geçer. Altı yeni senaryo.
3. **P1 modal:** 20 hızlı geçiş + bir native close zinciri, ayrıca 3 ekran boyutunda 5 modülün erişilebilir isim/odak testi; toplam 36/36. Boş modal yok; tek Kapat ve yapışkan başlık.
4. **P2 eğitim:** 70 gerçek manuel işlem 3/4. Güvenli yarıçap değişikliği 3/4 korur, undo/redo tam piksel. Baskı doğrulaması 4/4'ten yalnız onayla 3/4; renk/sıra/silme yalnız açık onayla sıfırlar; içe aktarılan esere manuel kanıt uydurulmaz. 11 kural testi.
5. **P2 malzeme:** ortak native planlama 990 plan, 99 varsayılan eski reçete byte-exact, 990 esinti eşleşmesi, 18 gerçek render. Gerçek hazırlık (80 g/8 L kitre→62, öd66, pigment72) 275 işlem, gözlem+esinti 375 işlem; ana otomatik çizim ve mentor reçete/ayar/PNG birebir.
6. **P2 arayüz:** modal erişilebilir adı ve Escape odağı 5×3 çözünürlük doğrulandı; 320/390/1366 genişlikte taşma yok.

## Çekirdek regresyon ve görsel değişiklik
R5'in hatalı kanonik reçete sorunu testte yeniden üretildi; R8 dört gerçek native fault enjeksiyonunda geri yükleme, PNG byte-exact, undo/redo ve ayar/ratio koruması başarılı; 1440/1024/390/320 test edildi. 10 yeni kariyer, 11 timeline kuralı, 32 hazırlık ve eski kariyer model testleri geçti. Native çekirdek yeniden derlenmedi, teslim edilmiş R7'den byte-exact çıkarıldı. Vite gerçek üretim derlemesi başarılı.

3B görselde farklı özgün İznik-inspired karo motifleri, daha sakin ahşap, farklı renk kapları ve ölçülü su/pigment yansıması. Gerçek WebGL 5/5 renk-alpha, beş farklı taban, 8 oranda 16 yüzey tıklaması ve 14/14 alet seçimi geçti; 197 çağrı/108022 üçgen (önceki 195/108022). Bilinen renk/alpha ve şeffaf su korunur; görünüm katmanı reçete veya kâğıt PNG'sini değiştirmez. El/kol yok.

## Erlik'in bağımsız son turu
Aynı SHA'lı gerçek Chromium: 73 manuel işlem, eğitim 3/4, 110 XP. Radius değişimi ayrı piksel ama 3/4 korunur; ikinci ödül ve zorlanan depolama hatası sonrası 220 XP kapanış/açılışta korunur, retry kaydeder. Kariyer→Hazırlık anlık geçiş, beş gerçek aktarım aşaması 4/4. Koleksiyon tek atomik zarf, eski tercih anahtarı yok, gerçek eser saklı; kapanış sonrası piksel aynen. Lale 275 gerçek işlem ve 3B gerçek görüntü, sıfır JS hatası.
Puanlar: motor 8,2; fizik 6,5; sanat 7,2; grafik 6,9; UI 8,0; bütünleşik işlevler 8,6; kayıt 8,4. Genel 7,7. **Yeni P1 gözlenmedi.**
Kalanlar: gerçek fizik kalibrasyonu için ölçek/dose/viskozite bilinen bağımsız video, pigment kenarlarının ve desenin daha doğal hale gelmesi, tarihsel prop ayrıntıları, kariyer küçük düzenleme ödüllerinin dengelemesi, gerçek Windows RTX/Unreal kabulü. Yeni malzeme ortaklığı fizik tutarlılığı sağlar; gerçek kimyasal doğruluk iddiası değildir.

Bu testler yalıtılmış bulut Chromium ve yazılımsal GPU üzerinde yapıldı, kullanıcı kayıtları ve geçmiş dallar değişmedi.
