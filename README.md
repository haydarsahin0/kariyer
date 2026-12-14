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

## V5.1 — Mantık Düzeltmeleri, Gerçekçi Teklifler & Form Sistemi

- **Mantıklı transfer teklifleri:** Kulüpler artık rastgele değil. Kimin teklif yapacağına senin seviyen, ligin seviyesi, performansın (ortalama puan, gol/asist), medya ünün, milli takım geçmişin ve menajerinin erişimi karar veriyor. Alt ligdeyken yurt içinden 1–2 üst ligden teklif gelir, yabancı amatör kulüpler seni bulamaz. Yurt dışı teklifleri ancak görünür olduğunda gelir. Zayıf kulüpler sadece süre almıyorsan gelir. Suudi/MLS teklifleri tecrübeli oyunculara gelir. Doğduğun ülkenin kulüpleri "memlekete dönüş" teklifi yapabilir. Her teklifte **"Neden sen?"** notu var.
- **Form = forma:** İlk 11 kararı artık takımdaki **mevki rakibine** (seninle aynı mevkideki oyuncular) göre verilir. Bunun yanında formun, son 3 maç puanın, hoca güveni, taktik uyumu, dil, yorgunluk ve maç ritmi de hesaba katılır. Üst üste iki kötü maçta hoca seni **yedeğe çeker**. Üst üste üç iyi maçta **hocanın gözdesi** olursun. Maç öncesi ekranda rakibin ve artı/eksi nedenler görünür.
- **Takımın gücüne katkın sadece oynarsan sayılır:** Önceden yedekteyken bile takıma senin bonusun ekleniyordu.
- **Daha mantıklı maç motoru:** iç saha avantajı, son 5 maçın form momentumu, güç farkına göre üstel gol beklentisi. Kupa maçları da aynı modelle oynanır. Alt liglerdeki birebir aynı güçteki takımlara gerçek farklar verildi. Sezonlar arasında zengin ve başarılı kulüpler gelişir, toplam lig seviyesi sabit kalır.
- **Fikstür bütün sezona yayıldı:** Küçük ligler (12–16 takım) artık Şubat'ta bitip 4 ay boş beklemiyor. Her lig çift devreli fikstürünü Ağustos–Mayıs arasında tamamlıyor.
- **Avrupa kupaları geçen sezonun sıralamasına göre** (ve kupa şampiyonu Avrupa Ligi'ne) belirleniyor, kadro gücüne göre değil. Küme düşme/çıkma sayıları lig kurallarıyla birebir uyumlu (ör. Brezilya'da 4 takım).
- **Kiralık sistemi:** Kiralık gittiğinde sezon sonunda kulübüne dönersin ya da satın alma opsiyonu kullanılır. Önceden kiralık transfer kalıcı oluyordu.
- **Sözleşmeler:** Haziran'da imzalanan sözleşme yeni sezona girerken 1 yıl kaybetmiyor. Biten sözleşme artık sessizce uzamıyor: masada teklif varsa serbest transfer olursun, hoca güveniyorsa 1 yıllık kısa uzatma alırsın, güvenmiyorsa serbest kalıp yurt içinde başka kulübe gidersin. Yaz teklifleri 4. haftaya kadar masada kalır.
- **Diğer:** Maç puanı enflasyonu giderildi (alt ligde her sezon "Yılın Oyuncusu" olunmuyor). 31 yaş üstü düşüş her yaz uygulanıyor ve piyasa değerin yaşa göre güncelleniyor. Kovulan teknik direktör kendi ülkesinin alt liginden iş bulur. TD teklifleri de ülke/itibar/dil mantığıyla geliyor.

## Dosya Yapısı

- `index.html` — Ana uygulama iskeleti
- `styles.css` — Karanlık modlu spor yayıncılığı & FM Oyuncu Kartı arayüzü
- `world_db.js` — 23 ülke, 80 lig (5. lige kadar), 1.180 gerçek kulüp, logo eşlemeleri ve 5.381 gerçek futbolcu
- `data.js` — 73 doğum ülkesi, 36 FM özelliği (1–20), rol/görev şablonları, 10 dil, taktikler, finans kalemleri ve 69 bağlamsal olay
- `engine.js` — Hafta hafta fikstür/maç simülasyonu, terfi/düşme, 1–20 FM özellik gelişimi, pazarlık ve TD motoru
- `ui.js` — Gerçek logo yükleyici, FM 1–20 Oyuncu Kartı & SVG saha haritası, Maç Günü Hero kartı, canlı skorboard, turnuva ağaçları ve kayıt yöneticisi
