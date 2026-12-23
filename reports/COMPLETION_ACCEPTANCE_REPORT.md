# Tamamlama kabul raporu

Tarih: 2026-12-23  
Taban: kullanıcı tarafından onaylanan M1.2 rasathane (`m1.2-accepted` → `32cd003`)  
Yeni ara kilometre taşı açılmadı.  
Engineering PASS ve Visual PASS ayrı raporlanır. Visual PASS verilmedi.  
Fiziksel Quest: **NOT TESTED**.

Durumlar yalnızca PASS, FAIL, BLOCKED veya NOT TESTED.

## Canlı adres

Yayın hedefi: `https://kemaltumen.github.io/ulugbey-vr/`  
Orijinal depo `https://github.com/sevinctumen-wq/ulugbey_gokyuzu` değiştirilmedi.

## Otomatik kontroller

| Kontrol | Durum | Kanıt |
| --- | --- | --- |
| `npm run typecheck` | PASS | `tsc --noEmit` |
| `npm run lint` | PASS | ESLint |
| `npm run test` | PASS | 11 dosya, 27 test |
| `npm run build` | PASS | `dist/sw.js` release `1028647d3bb27c31`, 130 dosya |
| Stellarium 26.3 yedi yıldız az/alt | PASS | `tests/completion.test.ts`; geometrik fark az < 0.08°, alt < 0.05° |
| Hareket/güvenlik birim testleri | PASS | düşüşte son güvenli konum; silindir dışına kayma |

## Tamamlanan özellikler

| Madde | Durum | Kanıt / sınır |
| --- | --- | --- |
| M1.2 mimari, şehir, arazi, A09 korunması | PASS | Yeni Blender üretimi yok. Kamera 1/3/5 |
| Üç gökyüzü katmanı ve karşılaştırma kipleri | PASS | 1437 hesap, bugün hesap, Zîc katmanı; aynı mevsim / aynı yıldız zamanı |
| Zîc içe aktarımı | PASS | VizieR `J/A+A/544/A31/ulughbeg`, 1018 satır |
| 1437 takvim/saat | PASS | 5 Temmuz 1437 Jülyen, 22:00 LMT, JD 2246108.230625 |
| Açısal fark derece ve yay dakikası | PASS | Panel ve CSV `errorArcmin` |
| Ölçüm artığı ile dönem farkının ayrılması | PASS | Zîc satırı dönem farkından ayrı yazılır |
| HYG parlaklık ve B-V rengi | PASS | GPU toplu yıldız çizimi |
| NASA Samanyolu | PASS | SVS 4851, SHA-256 `6eb620ff…`; runtime kameralarında bant görünür |
| Ay/gezegen yönleri | PASS | Meeus kesik terimleri; almanak değildir |
| Takımyıldız, ekvator, ekliptik, meridyen, ufuk, yönler, kutuplar | PASS | Izgara açıkken çizilir |
| Saf gökyüzü | PASS | Mevcut M1.2 davranışı korundu |
| Yedi yıldız paneli, önceki/sonraki, arama, ad aç/kapa | PASS | Vega…Polaris |
| Zaman oynat/durdur/hız/geri, presesyon adımı, 5x halka | PASS | Gerçek koordinat değişmez; ölçek 5x yazılır |
| Usturlap ve meridyen arabası | PASS | A09 döndürme; araba 1° adım |
| Yükseklik ve iki bakış ayrımı, CSV | PASS | Bakış yönünden ölçüm |
| Üç deneyim modu | PASS | XR kontrolcü `Btn_ModeResearch` → `experienceMode=research` |
| Türkçe mekânsal panel ve menü gizleme | PASS | UIKit yazı tipi Türkçe diakritik taşımadığı için uzamsal metin ASCII |
| Kat güvenliği, kaydırma, son güvenli konum | PASS | Kinematik kapsül; merdiven ağı çarpışması yok |
| Snap turn | PASS | `iwsdk.config.json` locomotion snap |
| Masaüstü inceleme yürüyüşü | PASS | `?review=1`, V + WASD, güvenlik sistemi açık |
| Ortam rüzgârı, sessiz/durdur/seviye | PASS | WebAudio gürültü; kayıtlı ses yok |
| Rehberli tur metinleri | PASS | `docs/narration/GUIDED_TOUR_TR.md` |
| Kalite profili ve yükleme satırı | PASS | `quest2` kent siluetini gizler |
| GPU yıldızları, aşamalı yükleme metni | PASS | |
| WebXR emülasyonu | PASS | IWER Quest 3, `immersive-vr` açıldı |
| M0 izolasyonu | PASS | `?m0=1` yolu duruyor |

## Kalan veya doğrulanamayan özellikler

| Madde | Durum | Neden |
| --- | --- | --- |
| Mesh-doğru duvar, sütun, merdiven çarpışması | FAIL | Güvenlik silindir/kat hacimleridir; merdiven ağı yoktur |
| Halkalı küre ve kadranın bağımsız hareketi | BLOCKED | `roof_instruments.glb` malzemeye göre birleşik 8 düğümdür; model yeniden üretilmedi |
| Kayıtlı Türkçe seslendirme | FAIL | Ses dosyası yok; tamamlanmış sayılmaz |
| Küçük ve uzaktan okunaklı tek panel | FAIL | Panel işlevsel, 800 px incelemede yazı okunaksız |
| Gerçekçi atmosfer saçılması | FAIL | Arka plan rengi ve ışık kirliliği katmanı vardır; fiziksel atmosfer yoktur |
| Çevrimdışı çalışma garantisi | NOT TESTED | SW üretim derlemesine yazıldı; altı çevrimdışı kontrol çalıştırılmadı |
| Quest FPS / ısıl kararlılık | NOT TESTED | Başsız kare hızı cihaz ölçümü değildir |
| Fiziksel Quest açılış, stereo, izleme, yeniden giriş | NOT TESTED | Başlık oturumu gözlenmedi |
| Visual PASS | NOT TESTED | Kullanıcı görsel kabulü bu teslim için istenmedi / verilmedi |

İnceleme tanılama satırı: `cizim 105 ucgen 217624`. Bu, yerel inceleme çizim sayısıdır; Quest FPS değildir.

## Bilimsel kaynaklar

- HYG Database 4.4, J2000, CC BY-SA 4.0
- Verbunt ve van Gent 2012, A&A 544, A31; VizieR `J/A+A/544/A31/ulughbeg`
- Stellarium 26.3, `reports/completion/stellarium_1437.txt`
- NASA/GSFC SVS 4851 Deep Star Maps 2020; Gaia DR2 ESA/Gaia/DPAC
- Gözlem: 39.654° N, 66.975° E, 705 m; kırılma yok, geometrik konum
- UNESCO koordinatı kullanıcı referansından yaklaşık 2–3 km farklıdır; gök motoru kullanıcı referansını kullanır

Tarihî katalog değerleri uydurulmadı. 1437 hesabı Zîc ölçümü değildir.

## Runtime görüntüleri

- `reports/completion/00-launch.png`
- `reports/completion/01-observatory.png`
- `reports/completion/02-meridian.png`
- `reports/completion/03-astrolabe.png`
- `reports/completion/04-sky.png`
- `reports/completion/05-panel.png`
- `reports/completion/09-milky-way.png`
- `reports/completion/11-xr-emulated.png`

## Rollback

`git checkout m1.2-accepted`
