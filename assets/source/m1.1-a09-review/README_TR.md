# Uluğ Bey VR · M1.1 / A09 usturlap görsel revizyon adayı

Bu paket, 925cf14 M1 inceleme sürümündeki A09 için bağımsız, yeniden üretilebilir görsel revizyon adayını içerir. Orijinal proje ve GitHub yayını değiştirilmedi. Bu bir ölçüm doğruluk sertifikası veya tarihsel eserin birebir kopyası değildir.

## İçerik
- a09.glb: self-contained glTF 2.0, tüm PBR dokuları gömülü; yalnızca enstrüman.
- A09_astrolabe.blend: Blender 4.3.2 kaynak dosyası, gömülü dokular, render stüdyosu (stüdyo GLB'de yok).
- A09_studio.png / A09_face.png: gerçek Blender Cycles renderları, WebXR ekran görüntüsü değildir.
- textures/: özgün programatik albedo ve normal haritaları.
- generate_maps.py / generate_astrolabe.py: yeniden üretim betikleri.
- verify_import.py / VALIDATION.json: GLB yapısı, içe aktarma ve merkez pivot denetimi.

## Model
- Ana gövde 292 mm çap, dış askı halkası dahil 349 mm yükseklik, 44,5 mm azami kalınlık.
- Ön ve arka yüzlerde özgün sayısal ölçekler ve geometrik gravürler; plaka Semerkant enlemi için kavramsal stereografik ızgara içerir.
- Rete, Plate, Alidade düğümleri birbirinden bağımsız mesh ve pivotları merkezde. Mevcut M1'in ön yüzde hareketli cetvel konvansiyonu korunmuştur; gerçek alidadenin arka yüz kullanımı ve kalibrasyonu ayrı tarihsel/bilimsel çalışma gerektirir.
- Rete'nin işaretleri tasarım amaçlı açık iş geometrisidir, 1437 yıldız konumlarına göre kalibre edilmemiştir.
- 41.184 üçgen, 9 mesh, 5 materyal, 21 primitive, 5 gömülü doku, 4.672.812 bayt. Bu bir yakın plan varlığıdır. Quest performansı ölçülmedi; gerekirse KTX2 ve geometri sıkıştırması uygulanabilir.
- GLB yükleme, görüntüleme ve gerçek VR etkileşimi hedef uygulamada henüz test edilmedi.

## Tarihsel kaynaklar
Model özgün bir eğitim rekonstrüksiyonudur. Geleneksel planisferik usturlap bileşenleri ve açık iş pirinç rete için aşağıdaki müze kaynaklarının genel biçim dilinden yararlanılmıştır; hiçbir müze dokusu/modeli kopyalanmamıştır.
- Science Museum Group, European astrolabe 1425–1435: https://collection.sciencemuseumgroup.org.uk/objects/co56292/european-astrolabe-1425-1435
- Metropolitan Museum of Art, Planispheric astrolabe, eğitim kaynağı: https://www.metmuseum.org/-/media/files/learn/for%20educators/publications%20for%20educators/islamic%20teacher%20resource/unit4.pdf#page=7
- Hedef projenin M1_ASTROLABE_SPECIFICATION.md dosyası.
Dönem yazısı veya sahte imza eklenmemiştir. Modern rakamların kullanılması bilinçli eğitim tasarımıdır, tarihsel doğruluk iddiası değildir.

## Cursor entegrasyon kontrolü (yalnızca inceleme aşaması)
1. M1 mevcut dosyası public/models/m1/a09.glb için yedek/commit oluştur. Kaynak kodu, astronomi ve M0 sahnesini koru.
2. Bu paketteki a09.glb ile yalnızca hedef dosyayı değiştir. Düğüm adlarını, root ve metre ölçeğini koru. Sahne pozisyonu ve review kamera 5'te askı halkası ve masa çakışması kontrol edilmeli.
3. Yeni glTF root A09_Astrolabe içerdiği için mevcut astrolabe bulma ve grab/reset sistemlerini doğrula. Rete, Alidade, Plate merkezli ayrı mesh olarak kaldı. Hareket ekseni (yerel glTF Y) ve reset kontrolü yapılmalı; gerekirse sadece bilimsel olmayan interaction düzeltmeleri ayrı kaydedilmeli.
4. Masa üstünde ve karanlık VR ışığında materyal görünümünü gerçek runtime ekran görüntüsü ile test et. Metaliklik ve ışık tepkisi mevcut sahnede koyu kalabilir; render ışıklarına dayanarak kabul verme.
5. Typecheck, lint, tüm mevcut testler, build ve M0 gerileme testlerini çalıştır. Görsel inceleme ve fiziksel Quest kabulü NOT TESTED olarak kalmalı.
6. Varlık envanterini ve orijinal üretim kaynağını güncelle. Üretim hazır onayı vermeden önce kullanıcıya runtime yakın çekim görüntüsü, gerçek FPS/draw call (desktop ve Quest ayrı), aktarım boyutu, ve etkileşim testi sun.
7. Bu aşamada başka varlıkları değiştirme; M2 başlatma. Onaydan önce ana canlı sürümü değiştirme.

## Yeniden üretim
Python 3 + Pillow + NumPy + DejaVu Serif (sistem fontu) ve Blender 4.3.2 gereklidir.
python generate_maps.py
blender -b -t 8 --factory-startup -P generate_astrolabe.py
blender -b -t 2 --factory-startup -P verify_import.py

Tüm geometriler ve gömülü haritalar bu çalışma için özgün olarak oluşturuldu. Font dosyası pakete eklenmedi. Harici ücretli veya lisanslı model kullanılmadı.
