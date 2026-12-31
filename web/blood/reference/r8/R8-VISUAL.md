# R8 görsel iyileştirme ve gerçek tarayıcı denetimi

Bu tur yalnız görüntüleme optiği, malzeme ve atölye sunumuna dokunur: Blood fizik motoru, örnek RGBA ve gerçek çizim/PNG değiştirilmez. Berraklık/yüzey dokusu sunum kontrolüdür, fiziksel doğrulama değildir. El ve kol yok.

- Daha sakin ceviz renk/derinlik/roughness, daha az belirgin ahşap damarları. Aynı kamera ve iki önceden belirlenen çıplak ahşap piksel bölgelerinde luminans standart sapması 11.996 → 7.172 ve 7.523 → 5.436; yerel görsel ölçümdür.
- 3 farklı özgün ve ölçülü, Osmanlı esintili sıraltı karo; 54 instanced geometrisi korunur. 4 özgün kap deseni, saucer/cup/flare biçiminde 3 profil ve gerçek iç yüzeye uyan dolum seviyesi.
- Pigment katmanında ince, çok ölçekli mikro doku ve Fresnel ağırlıklı, üstten bakışta azaltılan sınırlı yansıma. Sıfır yüzey dokusunda aynı renk/alpha sözleşmesi devam eder; renksiz alpha pikseli komşu pigmenti kirletmez. Gerçek su, kitre veya pigmentin henüz tam nicel kalibrasyonu değil.
- Aynı R7 HTML üzerinde yalnız görsel bundle değiştirilerek doğrudan A/B: 275 işlemli Lale iki sürümde aynı raw SHA256 023c8a52beb722e80f47c71751d4ef61b4ca3f63016cf7fa21343753a176c9b4, ham görüntü değişmedi. Aday 3B açılış yazılımsal GPU/ortak CPU yükü altında boş 9.93→8.41s, boyalı 11.80→7.59s; donanım/genel FPS iddiası değil.
- Tam entegre R8 HTML b78a25da72e3f0ec1c886fd0ebd993007e3072c9321c5c60795f236316e69fcd gerçek 275 işlemli Lale, 3B ve üst görünüm açıldı, ham SHA yine birebir, sıfır JS/yerel web konsol hatası.
- Gerçek WebGL: beş bilinen sRGB/alpha örneği birebir, beş tekne tabanının rengi ayrı, 8 en-boy oranında 16 gerçek pointer olayı, boyut değişimi, kaynak RGBA immutable ve dispose geçti. 197 draw call/108022 üçgen (R6 195/108022; +2 draw call, üçgen sayısı aynı), 338 tel, 19 tarak dişi, 0 el.
- Her iki görünüm için 14/14 alet seçimi boş raf kenarından başarılı; çizim kenarı engellenmiyor.

Yukarıdaki testler bulut Chromium + SwiftShader'da, gerçek web giriş noktası ve yalıtılmış fixture üzerinden yapıldı. Görsel iyileştirme gerçek ancak hâlâ stilize ebru; gerçek zamanlı fizik videosu kalibrasyonu, premium fotogerçekçilik ve Windows/RTX koşulları açık.
