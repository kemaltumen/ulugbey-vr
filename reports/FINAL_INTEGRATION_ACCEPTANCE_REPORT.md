# Nihai entegrasyon kabul raporu

Tarih: 2026-12-23  
Görsel taban: kullanıcı onaylı `32cd003`  
Entegrasyon paketi: `UlugBeyVR_Final_Integration_Package.zip` / `README_TR.md`  
Rollback: `m1.2-final-pre-integration` (`94c2bbb`)  
Yeni ara kilometre taşı açılmadı.  
Durumlar yalnızca PASS, FAIL, BLOCKED veya NOT TESTED.

## Canlı adres

Yayın hedefi: `https://kemaltumen.github.io/ulugbey-vr/`  
Orijinal depo `https://github.com/sevinctumen-wq/ulugbey_gokyuzu` değiştirilmedi.

## Otomatik kontroller

| Kontrol | Durum | Kanıt |
| --- | --- | --- |
| `npm run typecheck` | PASS | `tsc --noEmit` |
| `npm run lint` | PASS | ESLint |
| `npm run test` | PASS | 12 dosya, 31 test |
| `npm run build` | PASS | `dist/sw.js` release `c0784d490c533010`, 147 dosya, 16 MP3 + content JSON |
| A09 SHA-256 | PASS | `60464548decdef6c475de23528ef6a4becb6c9d0025b03d1f82b9a94a383aba4` |
| Zîc 1018 satır | PASS | `public/data/ulughbeg-zij.json` HEAD ile aynı blob |
| Stellarium 26.3 yedi yıldız | PASS | `tests/completion.test.ts` |
| Paket ölçüm/CSV/guard testleri | PASS | `tests/heritage-education.test.ts` |

## Paket bağlantısı

Hazır içerik yeniden üretilmedi. 11 Heritage GLB ve A09 korunur.

| Madde | Durum | Kanıt / sınır |
| --- | --- | --- |
| 16 hazır MP3 ve `content.tr.json` | PASS | Kurulum add-only; hash'ler benzersiz |
| Tek `HeritageAudio` örneği, Pages base path, kullanıcı hareketi | PASS | `M1AudioSystem`; autoplay iddiası yok |
| 7 yıldız kartı, dinamik alanlar bilim motorundan | PASS | HIP kartları + `selectionInfo` |
| 4 bölümlü rehberli tur, metin her zaman, baş zorlanmaz | PASS | XR `Btn_ModeTour` → `experienceMode=tour`; `Btn_TourNext` → `tourStep=1` |
| 4 deney, bağımsız ölçüm sonra hesap | PASS | Ölçüm kaydı `measurementReady` sonrası `Btn_RevealCalc` |
| 8 soruluk quiz | PASS | XR `Btn_QuizB` → `Yanlis. Ayni cag...` |
| CSV UTF-8 / formül kaçışı | PASS | paket `measurementCsv` |
| Elmas / daire / çarpı katman işaretleri | PASS | Zîc elmas, 1437 daire, bugün çarpı |
| İki gözlem konumu provenance | PASS | Kaynak panelinde referans ve UNESCO ayrı; motor 39.654 / 66.975 kullanır |
| Gerçek PhysicsAdapter + NavigationGuard | PASS | Nav/yürünebilir zemin + düşey duvar üçgenleri; kapsül örnekleme ve sweep |
| Kat değişimi yalnız güvenli teleport | PASS | XR `Btn_Meridian` → ayak `5.35, -19.99, 3.30`; turda rig yaw korunur |
| Snap turn, otur/ayakta, menü gizleme | PASS | Mevcut locomotion snap; sit/stand ve hide korunur |
| M0 `?m0=1` | PASS | İzolasyon yolu duruyor |
| WebXR emülasyonu | PASS | IWER Quest 3 `immersive-vr` açıldı |

## Kalan veya doğrulanamayan maddeler

| Madde | Durum | Neden |
| --- | --- | --- |
| N01 dört yön / yüksek hız duvar taraması | NOT TESTED | Birim test duvar örtüşmesini reddeder; XR'de dört yönlü tekrarlı itme ölçülmedi |
| Halkalı küre ve kadranın bağımsız hareketi | BLOCKED | `roof_instruments.glb` malzemeye göre birleşik; model yeniden üretilmedi |
| AU02 Türkçe telaffuz / kulak kontrolü | NOT TESTED | MP3 decode/süre paket doğrulamasında ölçüldü; kulakla kabul edilmedi |
| Küçük ve uzaktan okunaklı tek panel | FAIL | Panel işlevsel; hesaplanan yükseklik ~190 cm, 800 px karede yazı küçük kalır |
| Gerçekçi atmosfer saçılması | FAIL | Arka plan ve ışık kirliliği katmanı vardır; fiziksel atmosfer yoktur |
| Çevrimdışı çalışma garantisi | NOT TESTED | SW üretim derlemesine 16 MP3/JSON yazıldı; ağ kesik tam açılış koşulmadı |
| Quest FPS / ısıl kararlılık | NOT TESTED | Başsız kare hızı cihaz ölçümü değildir |
| Fiziksel Quest açılış, stereo, izleme, yeniden giriş | NOT TESTED | Başlık oturumu gözlenmedi |
| Visual PASS | NOT TESTED | Bu teslim için yeni görsel kabul oturumu istenmedi; `32cd003` mimarisi korundu |

İnceleme görüntüsü: `reports/final/01-xr-tour-meridian.png` (emüle XR, meridyen katı). Bu Quest stereo kanıtı değildir.

## Bilimsel kaynaklar

- HYG Database 4.4, J2000
- Verbunt ve van Gent 2012, A&A 544, A31; VizieR `J/A+A/544/A31/ulughbeg`, 1018 satır
- Stellarium 26.3, önceki 1437 geometrik az/alt tablosu korundu
- NASA/GSFC SVS 4851 Samanyolu
- Referans gözlem: 39.654° N, 66.975° D, 705 m; kırılma yok
- UNESCO konumu 39.674722° N, 67.005556° D ayrı preset olarak gösterilir

Tarihî katalog değerleri uydurulmadı. Çağ farkı ölçüm hatası olarak yazılmaz.

## Rollback

`git checkout m1.2-final-pre-integration`
