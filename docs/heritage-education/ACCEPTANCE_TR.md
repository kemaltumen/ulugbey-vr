# Tek seferde nihai kabul tablosu
Sonuçları PASS / FAIL / NOT TESTED / BLOCKED olarak gerçek kanıtla raporla. Aşağıdaki adımlar yeni ara milestone değildir.

| ID | Doğrulama | Kabul ölçütü |
|---|---|---|
| A01 | Koruma | Başlangıç 32cd003/git checkpoint; A09 SHA birebir; M0 ve orijinal repo korunuyor |
| A02 | Asset/Pages | Yeni 16 MP3, content JSON ve kaynaklar 200, doğru base path; eski GLB ve kataloglar etkilenmemiş |
| N01 | Duvar | Her kat, dört yön, köşe, yüksek hız, tekrarlı temas; kapsül duvardan geçmez, kat değişmez |
| N02 | Zemin | Her katın orta ve kenar bölgeleri; uzun duvar itmesi ve şaft yönü; zemin altına inmez |
| N03 | Kat değişimi | Merdiven/güvenli teleport dışındaki geçişler reddedilir; hedef ayak yüksekliği doğru |
| N04 | Kurtarma | Şaft, negatif/infinite/NaN ve geçersiz floor ID; son sağlam ayak konumu; baş rotasyonu sabit |
| N05 | VR | Kontrolcü, snap turn, oturma/ayakta, grab/reset; gerçek baş takibi engellenmez |
| S01 | Kaynak | 1018 Zîc satırı, doğru HIP eşleşmesi, belirsiz/Ptolemaios bayrakları, kaynak hash |
| S02 | Dönem | 1437 Julian/LMT, günümüz Gregorian açık; aynı mevsim/LST; iki gözlem konumu ayrı |
| S03 | Bilim | Aynı çerçeve, küresel açısal fark; Vega/Deneb/Arcturus/Rasalhague/Antares/Spica/Polaris; modern ve tarihî veriler farklı |
| S04 | Stellarium | Aynı JD, geodetik konum, geometrik/refraction kapalı ve aynı coordinate convention; 7 örnek yıldızın az/alt ve kutup uzaklığı fark tablosu; farkın nedenleri raporlanır |
| S05 | Zaman ve gökyüzü | Zaman ileri/dur/geri; selected HIP yönü gerçek hesapla; ufuk altında sahte işaret yok; saf gök menü geri gelir |
| E01 | Kartlar | 7 referans kartında Türkçe açıklama, veriler dinamik, önceki/sonraki, kaynak, yıldız görünürlük durumu |
| E02 | Tur | 4 adım sıra/atla/geri/bitir, panel metinleri, hareket zorunlu değil; kamera dönmez |
| E03 | Deney | Bağımsız ölçüm, hesap, hata, birimler, epoch ve kaynak; tekrar istatistiği; 4 deneyde ölçüm kaydı |
| E04 | CSV | Boş/çok satır, UTF-8, Türkçe, nokta ondalık, kullanıcı verisi yerel, XSS/formül enjeksiyonu yok |
| E05 | Quiz | 8 soru, doğru geri bildirim, herhangi bir kişisel veri/hesap zorunluluğu yok |
| AU01 | Ses | 16 MP3 decode, 4 ana ses, her yıldız ve alet ayrı; kullanıcı tetiklemesi, pause/resume, tekrar, sessiz, ses seviyesi |
| AU02 | Ses niteliği | Türkçe kelime/telaffuz ve kesik sonlar kulakla kontrol; sahne sesinin anlatımı örtmediği doğrulanır |
| AU03 | Oturum | XR exit/reenter, tur değişimi, visibility hidden; eski ses kesilir, aynı anda iki anlatım yok |
| P01 | Performans | Masaüstü ve gerçek Quest verileri ayrı; ilk yükleme, frame time, FPS, p95, sıcaklık, bellek; gerçek cihaz yoksa NOT TESTED |
| P02 | Offline | Kullanıcı onaylı indirme, sürümlü içerik, ağ kesikken tam açılış ve tur; fiziksel Quest olmadan cihaz sonucu NOT TESTED |
| B01 | Engineering | npm run check, gerçek test sayısı, üretim build, main GitHub Actions |
| B02 | Görsel | Kameralar 1/3/5 ve saf gök; onaylanan mimari ile regresyon karşılaştırması |
| B03 | Physical Quest | Model, stereo, controller/head tracking, teleport, snap turn, grab, session exit/re-entry, gerçek ölçüm |

**Bilimsel çapraz kontrol ayrıntısı:** sabit tolerans uydurma. İlk önce aynı parametrelerle açısal ayrımı ve sayısal az/alt farkını raporla. Geometrik ufukta veya kutba/zenite çok yakında azimut tek başına kararsız olabilir; birim vektörlerin küresel ayrımı esas. Daha yüksek doğruluk için UT1/TT, nutasyon, aberasyon, proper motion ve model devri ile Stellarium ayar farklarını belgelerken önceki temel modeli sessizce değiştirme. Tarihî Zîc farkı ayrı bilimsel veri, Stellarium hesap farkı ayrı sayısal doğrulama.
