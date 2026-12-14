# KARİYER 27 — Gerçek Veritabanlı Futbolcu & Teknik Direktör Simülasyonu

Sıfır backend ve sıfır build adımıyla doğrudan **GitHub Pages** veya `index.html` üzerinden çalışan, **hafta hafta ilerleyen** metin & karar tabanlı futbol kariyer oyunu.

## Öne Çıkan Özellikler (V3 — Football Manager Profil Kartı & 5. Lige Kadar Dünya)

- **Gerçek Kulüp Veritabanı & 5. Lige Kadar Alt Ligler:** Transfermarkt 2025/26 verileri ve açık kaynaklı logo kataloglarıyla derlenmiş **23 ülke · 80 gerçek lig (5. lige kadar — ör. Türkiye Bölgesel Amatör Lig, İngiltere National League, Almanya Oberliga) · 1.180 gerçek kulüp**, **gerçek kulüp logoları** (otomatik SVG yedekli) ve **5.381 gerçek futbolcu**.
- **Football Manager Tarzı 1–20 Oyuncu Kartı & İnteraktif Rol Sistemi:** Kendinin, takım arkadaşlarının ve scout listesindeki gerçek oyuncuların **36 parametrelik (14 Teknik/Kalecilik · 14 Zihinsel · 8 Fiziksel) 1–20 FM kartını** incele; etkileşimli SVG saha mevki haritası ve tıklanabilir **Rol & Görev** yıldız puanlamasıyla kritik (yeşil) ve tercih edilen (mavi) özellikleri anında vurgula.
- **16–19 Yaş Altyapı Başlangıcı & U21 Milli Takım:** İster 16 yaşında altyapı harikası olarak başla, U21 ve A Milli takım maçlarına çık, ister 6 kıtadan **73 farklı doğum ülkesinde** doğ.
- **Gelişmiş Haftalık Parametreler & İdman Yoğunluğu:** Maç Ritmi (Sharpness), Taktik Uyumu, Disiplin, Medya İtibarı, Haftalık İdman Yoğunluğu (`Hafif / Normal / Çift İdman`), Hafta Hafta Maç Günü, **4 Hafta Hızlı Geç** ve **Transfer Dönemine Atla**.
- **Kupa, Avrupa & Kıta/Dünya Turnuvaları:** Ulusal Kupalar, UEFA Şampiyonlar Ligi / Avrupa Ligi / Konferans Ligi ve 2 yılda bir kıtana özel EURO / Copa América / Afrika Kupası / Asya Kupası / FIFA Dünya Kupası.
- **Gerçekçi Pazarlık, Hayat & Teknik Direktörlük:** Gerçek mevki rakipleriyle transfer pazarlığı, 10 dil (A1 → C1), gayrimenkuller, özel performans ekibi, UEFA B/A/Pro lisansları, 26+ yaşta kulübeye geçiş, fiyat yoklaması (soyunma odası moral krizi dahil), gerçek scout listesi ve Almanya **50+1 kuralı** uyumlu kulüp ortaklığı.
- **Kayıt Sistemi:** 3 otomatik `localStorage` kariyer slotu + JSON Dışa Aktar / İçe Aktar.

## Dosya Yapısı

- `index.html` — Ana uygulama iskeleti
- `styles.css` — Karanlık modlu spor yayıncılığı & FM Oyuncu Kartı arayüzü
- `world_db.js` — 23 ülke, 80 lig (5. lige kadar), 1.180 gerçek kulüp, logo eşlemeleri ve 5.381 gerçek futbolcu
- `data.js` — 73 doğum ülkesi, 36 FM özelliği (1–20), rol/görev şablonları, 10 dil, taktikler, finans kalemleri ve 69 bağlamsal olay
- `engine.js` — Hafta hafta fikstür/maç simülasyonu, terfi/düşme, 1–20 FM özellik gelişimi, pazarlık ve TD motoru
- `ui.js` — Gerçek logo yükleyici, FM 1–20 Oyuncu Kartı & SVG saha haritası, Maç Günü Hero kartı, canlı skorboard, turnuva ağaçları ve kayıt yöneticisi
