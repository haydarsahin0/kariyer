# KARİYER 27 — Gerçek Veritabanlı Futbolcu & Teknik Direktör Simülasyonu

Sıfır backend ve sıfır build adımıyla doğrudan **GitHub Pages** veya `index.html` üzerinden çalışan, **hafta hafta ilerleyen** metin & karar tabanlı futbol kariyer oyunu.

## Öne Çıkan Özellikler (V2 — Gerçek Dünya Veritabanı)

- **Gerçek Kulüp Veritabanı & Gerçek Armalar:** Transfermarkt 2025/26 verileri ve açık kaynaklı logo kataloglarıyla derlenmiş **23 ülke · 56 lig (4. lige kadar) · 876 gerçek kulüp**, **gerçek kulüp logoları** (otomatik SVG yedekli) ve **6.700+ gerçek futbolcu**.
- **Tüm Dünyada Doğabilirsin:** 6 kıtadan **73 farklı doğum ülkesi / milli takım** seçeneği (Avrupa, Güney Amerika, Kuzey Amerika, Afrika, Asya, Okyanusya) ve bölgesel isim havuzları.
- **Hafta Hafta Maç Günü & Hızlı Simülasyon:** Her hafta kendi fikstürünle maça çık, gerçek takım arkadaşlarının ve rakiplerinin dakika dakika gollerini ve maç puanını gör; dilersen **4 Hafta Hızlı Geç** veya **Transfer Dönemine Atla** ile hızlan (önemli olaylarda, sakatlıklarda ve transfer dönemlerinde otomatik durur).
- **Kupa, Avrupa & Kıta/Dünya Turnuvaları:** Ulusal Kupalar, UEFA Şampiyonlar Ligi / Avrupa Ligi / Konferans Ligi ve 2 yılda bir kıtana özel EURO / Copa América / Afrika Kupası / Asya Kupası / FIFA Dünya Kupası.
- **Gerçekçi Pazarlık, Hayat & Teknik Direktörlük:** Gerçek mevki rakipleriyle transfer pazarlığı, 10 dil (A1 → C1), gayrimenkuller, özel performans ekibi, UEFA B/A/Pro lisansları, 26+ yaşta kulübeye geçiş, fiyat yoklaması (soyunma odası moral krizi dahil), gerçek scout listesi ve Almanya **50+1 kuralı** uyumlu kulüp ortaklığı.
- **Kayıt Sistemi:** 3 otomatik `localStorage` kariyer slotu + JSON Dışa Aktar / İçe Aktar.

## Dosya Yapısı

- `index.html` — Ana uygulama iskeleti
- `styles.css` — Karanlık modlu spor yayıncılığı arayüzü
- `world_db.js` — 23 ülke, 56 lig, 876 gerçek kulüp, logo eşlemeleri ve 6.700+ gerçek futbolcu
- `data.js` — 73 doğum ülkesi, 10 dil, taktikler, finans kalemleri ve 69 bağlamsal olay
- `engine.js` — Hafta hafta fikstür/maç simülasyonu, terfi/düşme, pazarlık ve TD motoru
- `ui.js` — Gerçek logo yükleyici, Maç Günü Hero kartı, canlı skorboard, turnuva ağaçları ve kayıt yöneticisi
