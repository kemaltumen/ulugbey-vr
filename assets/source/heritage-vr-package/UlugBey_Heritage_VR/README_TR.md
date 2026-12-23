# Uluğ Bey Heritage VR — Tek seferde M1.2 üretim paketi

Önceki temsili teras yerine BU paket. Onaylı M1.1 usturlabı korunur. Orijinal ulugbey_gokyuzu deposuna dokunma; kemaltumen/ulugbey-vr bağımsız repo.

## İçerik
- assets: dokuz görsel GLB (üç katlı rasathane, döşeme, iç galeri, meridyen yayı, hareketli araba, çalışma odası, çatı aletleri, tepe ve şehir) + 2 şeffaf navigasyon yüzeyi. Metre ölçeği, gömülü PBR.
- source: master .blend, üretim kodu, PBR dokular, geometri doğrulama araçları. Runtime'a kaynak ve preview KOPYALANMAZ. Blender çalıştırmaya gerek yok.
- integration: hazır sahne JSON, registry eşlemesi, dört sistem, kamera/UI, bilim modülleri, testler, tek kurulum betiği, Zîc veri içe aktarma aracı.
- docs/HISTORICAL_EVIDENCE.md: doğrulanmış özellik ve açık yorum ayrımı.
- validation: GLB envanteri, geometrik ray testleri, 6318 kayıt matematik regresyonu, TS sözdizimi, installer dry-run.
- preview: gerçek Blender stüdyo renderları. Runtime, fiziksel Quest kanıtı değil; yıldız dekoru yok, mevcut hesaplanan gök runtime'dan gelir. A09 önizlemede yok; repodaki onaylı model entegre edilir.

## Cursor tek görev
1. M1.1 kontrol noktası oluştur. Onaylı A09 hash'i 60464548decdef6c475de23528ef6a4becb6c9d0025b03d1f82b9a94a383aba4. Repo kökünde python "PAKET_YOLU/integration/install.py" --repo . --dry-run, hash eşleşince python "PAKET_YOLU/integration/install.py" --repo . çalıştır. M1 arşivi eski A09 içeriyor, hash kontrolü atlanmamalı.
2. Installer GLB, registry, sahne, UI, bilim, review ve dört runtime sistemini yazar. M1.1 A09 bind/reset, binary ve M0'ı korur; eski AO ve eski tek seferlik star-picks çağrılarını temizler. Eski model dosyalarını rollback için bırak, aktif yükleme yapma. M1.1 API farkı varsa yalnız uyumluluk düzelt; yeniden model üretme. Bağımlılık yükseltmesi gerekmez.
3. X doğu, Y yukarı, Z güney, kuzey -Z. Çatı Y=0, katlar -10/-20/-30, şehir zemini -55. Kamera far=2500. A09 [12,-9.18,5] rotation 0, masa üstü yerel .82. Ekstra rotation/scale/offset YOK. Meridyen arabası gerçek daire üzerindeki açı/tanjantına göre güncellenir.
4. Nav_roof/nav_galleries şeffaf yürünebilir yüzey; taş döşeme görsel. SDK alfa=0 material raycast/teleport kabulünü kısa test et; gerekirse SDK görünmez navmesh yöntemine uyumla. Sakın tüm mimariyi LocomotionEnvironment yapma. Çatı/galeri/masa sabit noktaları ve güvenli iç kısım; şaft/ailet/masa/yüksek kenar/şehir/terrain teleport yok. Saf gökyüzü açıkken alttaki galeri nav hedefleri ve görünmez yapı etkileşimleri devre dışı olsun; erişilebilir geri dönüş düğmesi şart.
5. UI paneli sabit gözlem noktalarına taşınır. 1437, bugün, karşılaştırma, aynı mevsim, aynı yıldız zamanı, ızgara, seçilmiş takımyıldız çizgileri, saf gökyüzü, gerçek meridyen geçişi. Altın/mavi işaretleri ve seçili yıldızın küresel farkını koru. Yıldız alanı gözlemci ile ötelensin, baş dönüşü ile dönmesin. Gök konumu geometrik; Sol placeholder yok. Gerçek efemeris olmadan yapay Güneş/Ay/gezegen ekleme.
6. VizieR kaynak tablosu erişilebilir ve kullanım şartları doğrulanırsa python "PAKET_YOLU/integration/import_zij.py" --repo . --license-confirmed (veya --input ulughbeg.dat) çalıştır. Veri başarısızsa hayalî katalog yok; UI bunu bildirir. Yayımlanmış 1018 satır, HIP eşleşmesi, güven bayrağı, Ptolemaios aktarımı ve kaynak SHA.
7. 49.7 MB yeni GLB + 4.67 MB A09; 306.6k ham model üçgeni (nav dahil) ve 82 primitive grup. Bu gerçek frame ölçümü değil. Registry lazy; IWSDK scene loader gerçekten bütün GLB'leri yüklüyor mu kontrol et. KTX2/Draco optimizasyonunu ancak kaliteyi bozmayacak ve mevcut araçlar uygunsa yap; A09 SHA değişmez. Optional heritage-asset-cache.js yalnız cihaz davranışı kontrol edildikten sonra register edilebilir; çevrimdışı garanti yok.
8. Tek npm run check, varsa hataları düzelt. Kısa smoke: ?review=1 kamera 1/2/3/5, 1437/bugün/karşılaştırma/saf gökyüzü, seçme, aynı yıldız zamanı, A09 grab/reset, meridyen arabası ve kaynak paneli, M0. IWER varsa kısa etkileşim testi. Uzun capture döngüleri, yeni model üretimi, yeni milestone/ara onay yok.
9. Başarılı check sonrası main Pages deploy; URL/commit, 3 gerçek runtime kare, gerçek test statüleri. Fiziksel Quest ve modern Stellarium kontrolü yapılmadıysa NOT TESTED. Kullanıcının hızı için ayrı kapsam oluşturma.

## Açık kısıtlar
- Kaynak temelli yaklaşık rekonstrüksiyon, tam arkeolojik rölöve veya fotogerçek müze replikası değildir. Şehir sıkıştırılmış yorum; ayrıntılar belgelerde.
- 1.65m göz seviyesinde iki çatı noktasında 5° ve üzeri tüm 72 örnek azimut açık. Tam ufukta doğu terası 71/72, batı 72/72. Saf gökyüzü modu mimariyi kaldırır; fiziksel konfor testi henüz yok.
- A09 gerçek live asset bu ortamda olmadığından yeniden paketlenmedi. Dry-run M1 arşivinde geçti; gerçek M1.1 kurulum, tam IWSDK build ve Quest performansı NOT TESTED. TS sözdizimi test edildi.
- 6318 tarihsel kayıt matematiksel regresyonu aynen korundu; üç yeni modern dönem ve metre yay hesabı test edildi. Yeni astronomik efemeris/Stellarium cross-check henüz yok. Zîc verisi indirilemedi; importer/karşılaştırma fonksiyonu hazır, gerçek tarihî katalog satırları dahil değil.
- Profesyonel Türkçe seslendirme, tam şehir içi gezinti, gerçek Ay/gezegen efemerisleri, tam çevrimdışı kabul henüz teslim edilmiş sayılmamalı.

07 önizlemesi istisna olarak HYG 4.4'ün mevcut proje yıldız verisinden hesaplanmış 1437 yönlerini Blender'da görselleştirir. VR ekran görüntüsü değil. HYG: David Nash / Astronomy Nexus; CC BY-SA 4.0, Hipparcos ile diğer temel kataloglar; yön dönüşümleri ve görsel eşleme eklenmiştir. Ayrıntılı orijinal atıf ve lisans için validation/HYG_4.4_provenance.json. Lisans: https://creativecommons.org/licenses/by-sa/4.0/
