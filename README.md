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

## V5 — Detaylı Maç Günü & Sezon İstatistikleri

- **Canlı Maç Ekranı:** "Maça Çık" dediğinde maç dakika dakika akar (×1 / ×2 / ×4 hız, duraklat, sonuca atla). Goller, asistler, kartlar, oyuncu değişiklikleri, sakatlıklar, direkten dönen toplar ve kaleci kurtarışları canlı düşer; **devre arasında** maç durur, ikinci yarıyı sen başlatırsın. Canlı istatistikler (topla oynama, xG, şut, pas…) dakikaya göre dolar. İstersen `📺 Canlı: Kapalı` ile kapatabilirsin.
- **İlk 11 / Yedek / Oyuna Sonradan Girme:** Artık sadece "oynadı / oynamadı" yok. İlk 11 başlayabilir, belli bir dakikada oyundan alınabilir, **yedek kulübesinden (çoğunlukla ikinci yarıda) oyuna girebilir**, sakatlanıp çıkabilir ya da kırmızı kartla atılabilirsin. Gol ve asist sadece sahada olduğun dakikalarda gelir. Yorgunluk yüksekse hoca rotasyon yapar. Maç öncesi **Beklenen Rol** (ilk 11 ihtimali) gösterilir.
- **Detaylı Maç Raporu:** ⏱ Maç Akışı (ev/deplasman ayrık zaman çizelgesi + devre arası), 📊 İstatistikler (14 takım istatistiği), ⭐ Performansım (puan, dakika şeridi, şut, xG, pas isabeti, kilit pas, çalım, top kapma, hava topu, koşu mesafesi; kaleciyse kurtarış), 👥 Kadrolar & Puanlar (iki takımın ilk 11'i, oyuna girenler, kullanılmayan yedekler ve herkesin maç puanı, maçın adamı).
- **Anlık Durum'da Sezon Kartı:** Bu sezon kaç maç (ilk 11 / yedekten), kaç dakika, gol, asist, ortalama puan, dk/gol, G+A/90, kartlar ve son 5 maç puanın.
- **Profil'de Sezon Detayı & Maç Kütüğü:** Tüm sezon istatistikleri ve hafta hafta maç listesi (rakip, skor, rol, dakika, gol, asist, puan). Kariyer kütüğüne dakika sütunu eklendi.
- Eski kayıtlar çalışmaya devam eder (önceki maçların dakikası maç başı ~82 dk olarak tahmin edilir).

## Dosya Yapısı

- `index.html` — Ana uygulama iskeleti
- `styles.css` — Karanlık modlu spor yayıncılığı & FM Oyuncu Kartı arayüzü
- `world_db.js` — 23 ülke, 80 lig (5. lige kadar), 1.180 gerçek kulüp, logo eşlemeleri ve 5.381 gerçek futbolcu
- `data.js` — 73 doğum ülkesi, 36 FM özelliği (1–20), rol/görev şablonları, 10 dil, taktikler, finans kalemleri ve 69 bağlamsal olay
- `engine.js` — Hafta hafta fikstür/maç simülasyonu, terfi/düşme, 1–20 FM özellik gelişimi, pazarlık ve TD motoru
- `ui.js` — Gerçek logo yükleyici, FM 1–20 Oyuncu Kartı & SVG saha haritası, Maç Günü Hero kartı, canlı skorboard, turnuva ağaçları ve kayıt yöneticisi
