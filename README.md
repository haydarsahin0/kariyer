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

- **Canlı Maç Ekranı:** "Maça Çık" dediğinde maç dakika dakika akar (×1 / ×2 / ×4 hız, duraklat, sonuca atla). Goller, asistler, kartlar, oyuncu değişiklikleri, sakatlıklar, direkten dönen toplar ve kaleci kurtarışları canlı düşer; **devre arasında** maç durur, ikinci yarıyı sen başlatırsın. Canlı istatistikler (topla oynama, xG, şut, pas…) dakikaya göre dolar. İstersen `Canlı: Kapalı` ile kapatabilirsin.
- **İlk 11 / Yedek / Oyuna Sonradan Girme:** Artık sadece "oynadı / oynamadı" yok. İlk 11 başlayabilir, belli bir dakikada oyundan alınabilir, **yedek kulübesinden (çoğunlukla ikinci yarıda) oyuna girebilir**, sakatlanıp çıkabilir ya da kırmızı kartla atılabilirsin. Gol ve asist sadece sahada olduğun dakikalarda gelir. Yorgunluk yüksekse hoca rotasyon yapar. Maç öncesi **Beklenen Rol** (ilk 11 ihtimali) gösterilir.
- **Detaylı Maç Raporu:** Maç Akışı (ev/deplasman ayrık zaman çizelgesi + devre arası), İstatistikler (14 takım istatistiği), Performansım (puan, dakika şeridi, şut, xG, pas isabeti, kilit pas, çalım, top kapma, hava topu, koşu mesafesi; kaleciyse kurtarış), Kadrolar & Puanlar (iki takımın ilk 11'i, oyuna girenler, kullanılmayan yedekler ve herkesin maç puanı, maçın adamı).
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

## V6 — Kulüp İçi, Gerçek 2026/27 Türkiye Ligleri & Yeni Arayüz

### Kulüp İçi (rastgele soru pencereleri kaldırıldı)
- Rastgele açılan olay soruları yerine **Kulüp İçi** sekmesi geldi. Futbolcuyken **Teknik Direktör, Başkan, Takım Kaptanı ve Menajer/Danışman**, teknik direktörken **Başkan, Takım Kaptanı ve Yardımcı Antrenör** seninle konuşur. Ne zaman ve ne konuştukları senin durumuna bağlı: yedeğe düşmek, form patlaması, kırmızı kart, sakatlık ve dönüş, yorgunluk, az süre almak, hoca değişikliği, sözleşmenin bitmesi, kaptanlık, dil uyumu, takımın kötü gidişi, transfer dönemi, sezon başı hedefi ve sezon sonu değerlendirmesi.
- Her mesajın 2–3 cevabı var ve her cevabın **gerçek bir etkisi** var: hoca güveni, yönetim ve soyunma odası ilişkisi, moral, form, yorgunluk, taraftar, medya, maaş, sözleşme yılı, kiralık isteği, bir sonraki maçta ilk 11 şansı, takım ruhu (takımın maç gücüne katkı) ve yönetimden bütçe. Cevaplanmayan konular birkaç hafta sonra kapanır. Bunun da sonucu olur.
- Sen de konu açabilirsin: hocaya rolünü, süre almayı, dinlenmeyi sor ya da ekstra idman iste; yönetimle sözleşme, kiralık veya transfer listesini konuş; kaptanla takım konuşması ya da takım yemeği yap; menajerine piyasayı sor. Her konunun bekleme süresi var.
- **Yönetim ve Soyunma Odası ilişkisi** ayrı ayrı tutulur ve zamanla ortalamaya döner. İlişki ilk 11 kararını ve teklifleri etkiler.
- **Sezon hedefleri:** sezon başında kişisel hedefin (ör. en az 13 maçta ilk 11) ve kulübün hedefi belirlenir. Sezon sonunda tutup tutmadığına göre ödül ya da ceza gelir. Yönetime verdiğin sözler de hesaba katılır.

### Gerçek 2026/27 Türkiye lig yapısı
- **Süper Lig (18):** Amedspor, Erzurumspor FK ve Çorum FK yükseldi. **TFF 1. Lig (20):** Bursaspor, Batman Petrolspor, Mardin 1969 Spor, Muğlaspor gibi yükselen takımlar ile. 2 direkt terfi, 3.–6. arası play-off (1 takım), 3 küme düşme.
- **TFF 2. Lig gruplu:** Beyaz Grup (18) ve Kırmızı Grup (17). Her grupta 1 direkt terfi, 2.–5. arası play-off ve 3 küme düşme.
- **TFF 3. Lig:** 3 grup × 18 takım. Grup lideri çıkar, play-off'larla 3 takım daha yükselir, her gruptan 2 takım düşer. **Bölgesel Amatör Lig:** 3 grup × 12 takım. BAL grup listeleri gerçek ligi temsil eden yaklaşık listelerdir.
- Gruplu ligler puan durumunda grup grup gösterilir (senin grubun en üstte), play-off ve düşme bölgeleri işaretlenir. Fikstür grup içinde oynanır. Terfi, play-off ve düşme sonrası gruplar yeniden dengelenir.
- Mevcut kayıtlar eski lig yapısıyla devam eder. Yeni lig yapısı **yeni kariyerlerde** geçerli.

### Oyun derinliği
- **Kupa maçları gerçek maç:** Ulusal kupa ve Avrupa eşleşmelerinde artık sen de sahaya çıkıyorsun. Canlı maç, rapor ve puanın oluşuyor. Önceden kupa maçları arka planda sonuçlanıyordu.
- İlk 11 kararına soyunma odası ilişkisi eklendi. Kulüp İçi kararları da bir sonraki maçtaki rolünü etkiler.
- Takım ruhu (takım konuşması/yemeği, iyi yönetilen krizler) birkaç hafta boyunca takımın maç gücünü artırır.

### Yeni arayüz
- Yuvarlak köşeli, gölgeli ve emojili kart görünümü kaldırıldı. Yerine maç programı/gazete spor sayfası tarzı bir tasarım geldi: Barlow Condensed başlıklar, koyu üst bant, sarı vurgu, düz çizgili paneller, ikon seti ve sıkı tablolar.
- **Gündüz** (kağıt) ve **Gece** temaları. Mobil uyumlu.

## V6.1 — Krallıklar, Sezon Ödülleri & Spoiler'sız Canlı Maç

- **Krallık Yarışı (Ligler & Kupalar → Krallıklar & Ödüller):** Ligindeki (gruplu ligde kendi grubundaki) bütün oyuncuların golleri, asistleri, maç puanları ve gol yemeden kapattıkları maçlar tutulur. Diğer maçlar da gerçek maç kâğıdıyla (kadro, gol atan, asist yapan, puan) oynanır. Sezon boyunca Gol Krallığı, Asist Krallığı, Ortalama Puan ve Kaleci (gol yemeden) sıralamaları ile **Sezonun 11'i'nin o anki hali** (4-3-3) görünür.
- **Sezon Ödülleri:** Her sezon sonunda **Gol Kralı, Asist Kralı, Sezonun Oyuncusu, Altın Eldiven ve Sezonun 11'i** seçilir. Sonuçlar haberlere düşer ve geçmiş sezonların ödülleri saklanır. Sen kazanırsan ödül kupa müzene girer ve itibarın artar. Eski "18 gol = gol kralı" eşiği kaldırıldı, artık gerçek bir yarış var.
- **Spoiler'sız canlı maç:** "Maça çık" dediğinde puan tablosu, haberler, üst bant ve bildirimler maç bitene kadar eski halinde kalır. Maç sonu düdüğünde (ya da canlı maç penceresini kapattığında) güncellenir.
- Eski kayıtlarda krallık yarışı güncellemeden sonraki ilk lig maçından itibaren tutulmaya başlar.

## V6.2 — Gerçekçi Milli Takım Turnuvaları

- **Eleme mantığı:** Turnuvaya katılan takımlar artık rastgele seçilmiyor. Güce göre ve biraz da şans payıyla (elemeler) belirleniyor. Fransa ya da İspanya'nın EURO'yu kaçırması nadir. Zayıf takımların (ör. Azerbaycan) katılması da öyle. Milli takımın elemelerde kalırsa bunu haberlerde görürsün.
- **Gerçek formatlar:** EURO 24 takım (6 grup, ilk 2 + en iyi 4 üçüncü Son 16'ya kalır). Dünya Kupası 32 takım (8 grup, A1–B2 çaprazlamalı Son 16; kıta kontenjanları UEFA 13, CONMEBOL 6, CAF 5, AFC 5, CONCACAF 3). Copa América, Gold Cup, Afrika ve Asya kupaları 16 takımlı, torbalı (seri başı) eleme usulüyle oynanır. Davetli takımlar komşu konfederasyonların orta seviye ekipleridir ve deplasmanda oynadıkları için biraz zayıflar.
- **Güç farkı gerçekten önemli:** Turnuva maçları tarafsız sahada oynanır. Takımlar arası kalite farkı daha belirleyici. Her ülkenin o yaz "iyi ya da kötü turnuva geçirme" formu var, bu yüzden sürprizler hâlâ olabilir. Binlerce simülasyonda EURO'yu büyük 6 takım (İspanya, Fransa, İngiltere, Almanya, Portekiz, Hollanda) yaklaşık %75 ihtimalle kazanıyor. Türkiye %2–3, Romanya ve Slovenya binde 1 civarında.
- Milli Takım sekmesinde turnuva özeti (şampiyon, finalist, senin ülkenin nerede elendiği), eleme ağacı ve grup tabloları görünür. Kadrodaysan caps sayın grup maçları dahil hesaplanır.

## V6.3 — Gerçekçi Lig Hiyerarşisi

- **2025/26 güç sıralaması:** Veritabanındaki kulüp güçleri kaba basamaklardaydı (ör. Premier Lig'de Arsenal, City, Liverpool, Chelsea ve Tottenham aynı güçteydi). 10 büyük Avrupa liginin (İngiltere, İspanya, Almanya, İtalya, Fransa, Türkiye, Portekiz, Hollanda, Belçika, İskoçya) üst sıraları kadro değeri ve son sezon performanslarına göre yeniden ayarlandı.
- **LaLiga düzeltmesi:** Atlético de Madrid veritabanında yoktu, yerinde AD Mérida vardı. Atlético kadrosuyla eklendi. Espanyol'un logosu Barcelona'nınkiyle karışmıştı, düzeltildi.
- **Sezonlar arası gelişim:** Önceden her kulüp her yaz lig ortalamasına doğru çekiliyordu. Bu yüzden büyük kulüpler zamanla sıradanlaşıyor, yeni çıkan takımlar şampiyon olabiliyordu. Artık her kulüp kendi tarihsel seviyesi etrafında dalgalanıyor. Sonuçlar, para ve şans sıralamayı yine oynatıyor ama ligin genel seviyesi şişmiyor. Kulübün tarihsel seviyesi de uzun süren başarı ya da düşüşle yavaşça değişiyor.
- **Sonuç (10 sezon × 3 kariyer simülasyonu):** Bundesliga'yı Bayern 30'da 28 kez, Ligue 1'i PSG 30'da 26 kez kazanıyor. LaLiga Real Madrid–Barcelona arasında, arada Atlético ve Athletic. Premier Lig büyük kulüpler arasında dağılıyor, Serie A'yı Inter, Napoli, Juventus ve Milan paylaşıyor. Süper Lig'i Galatasaray, Fenerbahçe, Beşiktaş ve Trabzonspor kazanıyor, nadiren de sürpriz bir takım.
- Eski kayıtlarda kulüpler yeni güç seviyelerine birkaç sezon içinde yaklaşır. Atlético'nun LaLiga'ya girmesi yeni kariyerlerde geçerli.

## V6.4 — Soru Yok, İhtiyaca Göre Transfer Teklifi

- **Sorular varsayılan olarak kapalı:** Hoca, başkan, kaptan ve menajer artık sana soru sormuyor. Konuşmalar Kulüp İçi sekmesine bilgi olarak düşer ve en makul cevap otomatik verilir ("(otomatik)" etiketiyle). Cevapsız bırakma cezası yok. Maç günü pop-up'ı, bildirim ve hızlı simülasyonda durma da yok.
- **İstersen aç:** Menü (☰) → "Kulüp içi sorular" düğmesiyle soruları tekrar açabilirsin.
- **İhtiyaca göre teklif:** Bir kulüp ancak senin mevkinde gerçekten ihtiyacı varsa teklif yapar. Bu ihtiyaç, mevkide oyuncusu eksik olması, oradaki en zayıf as oyuncusunun senden belirgin şekilde kötü olması, as oyuncusuyla rekabet edebilecek seviyede olman ya da genç yatırımı olarak değerlendirilmen olabilir. Teklif notunda kulübün seni neden istediği yazar.
- **Daha az teklif:** Teklif sayısı sezon performansına, forma, görünürlüğüne ve süre durumuna bağlı. Ortalama bir sezondan sonra yazın ~0.7 teklif gelir, iyi bir sezondan sonra ~1.4–1.8, çok iyi bir sezondan sonra ~2.2 (en fazla 3). Kış döneminde teklif nadir (ortalama 0.15, en fazla 1). 32 yaş üstü oyuncuya üst seviyeden teklif daha az gelir. Teknik direktörlük teklifleri de azaltıldı.
- Eski kayıtlarda bekleyen sorular otomatik olarak sonuçlanır.
- **V6.4.1:** Eski kayıtlarda kalmış "KARAR ANI" kartları da artık en güvenli seçenekle otomatik kapanıyor ve haftayı bloklamıyor. Dosyalar sürüm etiketiyle (`?v=6.4.1`) yükleniyor, böylece güncellemeden sonra tarayıcı eski dosyaları önbellekten getirmiyor.

## V6.5 — Gerçekçi İstatistikler, Kartından Antrenman & Gerçekçi Gelişim

- **Canlı maçta anlık puan:** Maçı izlerken skor tablosunun altında "Anlık Puan" kutusu var. Puan oyuna girdiğin dakikada 6.0'dan başlar; golün, asistin, şutların, kartların ve skor değişimiyle ▲/▼ oynar ve maç sonunda gerçek maç puanına oturur.
- **8 haftalık dil kursu:** Kursa başlayınca parayı peşin ödersin, seviye kurs bitince gelir. Finans & Hayat sekmesinde 8 parçalı ilerleme çubuğu var (ör. 3/8 hafta, %38). Kurs sürerken yeni kurs başlatılamaz.
- **Gerçek verilere yakın maç istatistikleri:**
  - Takım değerleri artık şu ortalamalarda: yaklaşık 12,5 şut, 4,5 isabetli şut, xG ≈ gol sayısı (~1,4), ~5 korner, ~11,5 faul.
  - Pas sayısı ve isabeti lig seviyesine göre değişir: üst lig ~470 pas / %82, orta seviye ~430 / %77, amatör ~370 / %72.
  - Oyuncu değerleri (topla buluşma, pas, isabet, şut, kilit pas, çalım, top kapma, kafa topu) büyük liglerin mevkiye göre 90 dakika ortalamalarına göre ayarlandı. Takımın topa sahip olma oranına ve pas sayısına göre ölçeklenir. Örnek: forvet ~34 topla buluşma, ~18 pas, ~2,6 şut; 6 numara ~72 topla buluşma ve %88 pas isabeti.
- **Antrenmanı oyuncu kartından seç:** Profil'deki FM kartında bir özelliğe tıklayarak en fazla 3 tanesini haftalık antrenman odağı yaparsın. Seçtiğin özellikler vurgulanır. Altındaki çubuk bir sonraki +1'e ne kadar kaldığını, yanındaki sayı bu sezonki değişimi gösterir. Antrenman yoğunluğu (Hafif / Normal / Çift) da karttan seçilir.
- **Gerçekçi gelişim:** Gelişim artık her hafta olur, eskisi gibi her 4 maçta bir değil.
  - **Yaş eğrisi:** 17–21 yaşta hızlı, 24–27'de yavaş, 28–29'da zirve. 30 yaşından sonra önce hız, hızlanma ve dayanıklılık düşer. Tecrübeyle karar alma, öngörü ve pozisyon alma gibi mental özellikler 33 yaşına kadar artabilir.
  - **Gelişimi etkileyenler:** potansiyele kalan mesafe, oynanan dakika ve maç puanı, kulübün antrenman seviyesi, Kararlılık özelliği, antrenman yoğunluğu ve kişisel personel. Sakatken gelişim olmaz, yedekte kalmak gelişimi yavaşlatır.
  - **Antrenman odağı:** Seçtiğin özelliklere daha çok puan gider. Mevkine önemli özellikleri çalışırsan OVR'ye etkisi de büyük olur. 30 yaşından sonra çalıştığın fiziksel özellikler daha yavaş düşer.
  - **Gelişim Geçmişi:** Profil'de her sezonun başındaki ve sonundaki OVR görünür.
  - **Örnek kariyer:** potansiyeli 86 olan bir forvet 17 yaşında ~59 ile başlar, 26 yaşında ~81'e çıkar, 31 yaşına kadar zirvede kalır ve 36 yaşında ~75'e iner.

## V6.6 — Gerçek Hayat Gibi Transfer Piyasası

- **Potansiyel görülür:** Scout'lar sadece bugünkü OVR'ne değil, potansiyeline de bakar. Ne kadar görünür olur ve iyi oynarsan, gerçek tavanını o kadar doğru görürler. 21 yaş altındaysan kulüpler seni olacağın oyuncu olarak değerlendirir. Ligin büyükleri ve Avrupa kulüpleri genç yeteneklere teklif yapar ("GENÇ YETENEK"). Bonservisin de potansiyeline göre artar; maaşın ise bugünkü seviyene göre belirlenir.
  - Örnek: Göztepe'de 19 yaşında, potansiyeli 85–89 olan bir kanada Galatasaray, Fenerbahçe, Juventus, Leipzig, Lazio, Roma ve Feyenoord gibi kulüpler 15–30 milyon € bonservis teklif ediyor.
- **Scout radarı:** İyi maçlar (gol, yüksek puan, Avrupa maçları) üst seviye kulüplerin scout'larını tribüne getirir. Her kulübün ilgisi zamanla artar, kötü maçlarda ve zamanla azalır.
  - Kulüp & Teklifler sekmesinde seni izleyen kulüpleri ilgi çubuğu ve aşamasıyla görürsün: Scout gönderdi → İzliyor → Yakından takipte → Teklif hazırlığında.
  - Haber akışına yalnızca bilgi olarak düşer ("Tribünde scout", "Seni yakından takip ediyor").
  - Teklif dönemi gelince seni izleyen kulüpler çok daha olası teklif yapar ("SCOUT RADARI").
- **Kulüp geçmişi ve eve dönüş:** Her kulüpteki maç, gol, asist sayın ve nasıl ayrıldığın kaydedilir (hoca güveni, taraftar, yönetim, transfer talebi). İyi ayrıldığın kulüp sonraki yıllarda seni geri isteyebilir ("EVE DÖNÜŞ"). Döndüğünde taraftar seni sevgiyle karşılar.
- **Ezeli rakibe transfer:** Galatasaray–Fenerbahçe, Real–Barça, Celtic–Rangers gibi derbi rakipleri arasında transfer olursan eski kulübünün kapısı kapanır ve yeni taraftar seni temkinli karşılar. Kulübün de ezeli rakibe satmakta çok zorlanır.
- **Suudi Arabistan ve MLS:**
  - Suudi Pro Lig kulüpleri 26 yaş üstü ve kendini kanıtlamış oyunculara (ya da 23 yaş üstü süper yıldızlara) maaşının 2,3–3,6 katı ve yüklü imza parası teklif eder ("PETRODOLAR"). Örnek: 29 yaşında, 81 OVR'lik bir forvet her yaz yaklaşık %40 ihtimalle teklif alıyor.
  - MLS kulüpleri 29 yaş üstü oyunculara "Designated Player" teklifi yapar.
  - Bu kulüpler normal scout sistemiyle değil, parayla gelir.
- **Piyasa kuralları:**
  - Bonservis kalan sözleşme süresine göre düşer (1 yıl kaldıysa ~%45 daha ucuz).
  - Kulüpler bütçelerinin yetmeyeceği bonservisi teklif etmez. Brezilya ve Japonya gibi Avrupa dışı ligler Avrupa'daki yabancıları scout'lamaz; sadece kendi vatandaşlarını geri çağırır.
  - Kilit oyuncuysan ve sözleşmen uzunsa kulübün aynı ligdeki rakibe seni satmak istemez. Teklifi reddeder (haber akışına düşer) ya da bonservisi 1,5–2,2 katına çıkarır.
  - İngiltere'de oynamak için çalışma izni (GBE) gerekir: milli maç, güçlü bir lig ya da yüksek seviye.
  - **Bosman:** Sözleşmenin son yılında ocak ayında yabancı kulüplerle bedelsiz ön sözleşme imzalayabilirsin. Sezon sonunda bedelsiz geçersin; bu süre içinde başka teklif gelmez.
- **Teklif sıklığı:** Yazın gelen ortalama teklif sezon ortalamasına göre artar: 6.9 altı ~0,9, 7.1–7.3 ~1,4, 7.5 üstü ~2,3.

## V6.7 — Gerçekçi Kadro Seçimi, Mevki & Rol Ataması, Emeklilik

- **Kadro seçiminde yapay alt sınır yok:** Eskiden ne kadar kötü olursan ol en az %5 ilk 11, %12 oyuna girme şansın vardı. Artık hoca seni mevkindeki diğer oyuncularla kıyaslar (form, güven ve son maç puanları dahil). Senden daha iyi isimler varsa ne ilk 11'e ne kulübeye alır.
  - Yeni durum **Kadro dışı**: maç kadrosunda yoksun, maçı tribünden izlersin. Maç ritmin daha hızlı düşer, moralin bozulur ve gelişimin yavaşlar.
  - Maç günü ekranında artık üç ihtimal görünür: **İlk 11 / Kulübe / Kadro dışı**. Mevkinde kaçıncı tercih olduğun da yazar.
  - Üst üste 4 maç kadro dışı kalırsan menajerin uyarır. Hoca güvenini tamamen kaybedersen basına "**planlarımda yok**" der. Kadroya girmek neredeyse imkânsızlaşır, kiralık veya transfer teklifleri artar. Güveni toplarsan ya da seviyeni yükseltirsen yeniden rotasyona girersin.
  - Örnek (bir sezon, 4 deneme): Kulüp seviyesinin 8 puan üstündeysen %95 ilk 11. Seviyesindeysen %25 ilk 11, %33 kadro dışı. 8 puan altındaysan %0 ilk 11, %54 kadro dışı.
- **Hoca mevkini ve rolünü seçer:** Her mevkide bir alışkanlık seviyen var: Yabancı → Zorlanır → Tecrübesiz → Yeterli → Usta → Doğal. Alışık olmadığın mevkide efektif reytingin düşer.
  - Hoca seni ana mevkinde önünde isim varsa ya da takımda eksik varsa başka bir mevkide oynatabilir. Bazen de sadece dener. İyi oynarsan orada yeniden şans verir.
  - Her hocanın her mevki için tercih ettiği bir rol vardır (ör. Mezzala yerine Derin Oyun Kurucu). Haftalık gelişimin bu rolün kilit özelliklerine de kayar.
  - Başka bir mevkide oynadıkça o mevki öğrenilir. "Yeterli" seviyeye gelince **yeni mevki açılır** (haber akışına düşer), ardından Usta ve Doğal gelir. Bir sezonun %60'ından fazlasını başka bir mevkide oynarsan sezon sonunda ana mevkin değişir.
  - Profil sekmesinde yeni **Mevkiler & Hocanın Rolü** paneli var: tüm mevkiler seviye çubuğu ve efektif OVR ile listelenir. Saha çiziminde açılan mevkiler renklenir. Maç günü ekranında "Hocanın Planı" satırı, sezon maç listesinde ise ana mevkin dışında oynadığın maçların etiketi görünür.
- **Emeklilik:** Finans & Hayat sekmesinde yeni Emeklilik bölümü var.
  - **Sezon Sonu Veda (30+ yaş):** Veda sezonu başlar, transfer teklifleri kesilir. Sezon bitmeden kararından dönebilirsin.
  - **Hemen Bırak:** Kariyerin her yaşta, onaydan sonra hemen biter.
  - **Zorunlu emeklilik:** 35 yaşından sonra sözleşmen bittiğinde kimse teklif etmez ve kulübün yenilemezse futbolu bırakırsın. 40 yaşında vücut artık izin vermez. 34 yaşından sonra kulüplerin ilgisi belirgin şekilde azalır, 33 yaşından sonra menajerin sezon sonunda emekliliği hatırlatır. Örnek: 33 yaşında 72 OVR bir orta saha çoğunlukla 36–37 yaşında bırakıyor.
  - **Kariyer özeti ekranı:** Sezon ve maç sayısı, gol, asist, ortalama puan, zirve OVR, milli maçlar, kulüpler, kupalar ve ödüller, en iyi sezonun gösterilir. Bir **Kariyer Unvanı** verilir (Mütevazı Kariyer → Emektar → Saygın Kariyer → Yıldız Futbolcu → Futbol Efsanesi). Uzun süre oynadığın kulüp seni kulüp efsanesi ilan eder.
  - Bu ekrandan teknik direktörlüğe geçebilir ya da ana menüye dönüp yeni kariyere başlayabilirsin. Slot listesinde emekli kariyerler "EMEKLİ" etiketiyle görünür.

## V6.8 — Yaşayan Kadro, Sözleşme Maddeleri, Milli Aralar, Gizli Özellikler, Rekorlar & Grafikler

- **Teklifler artık ekranın ortasına gelmiyor:** Sağ altta küçük bir **Teklifler** kutusu çıkar. Her kulüp ayrı bir kutucuktur, yeni teklifler turuncu noktayla işaretlenir. Kutucuğa tıklayınca detay penceresi açılır: maaş, bonservis, rol, sözleşme maddeleri, kabul et / pazarlık. Kutu başlığından küçültülüp açılabilir.
- **Takım arkadaşları yaşıyor:**
  - Her sezon yaşlanırlar, gelişirler, emekli olurlar, satılırlar ve sözleşmeleri biter.
  - Yerlerine altyapıdan gençler yükselir ya da transfer yapılır.
  - Kulüp bazen tam senin mevkine iddialı bir oyuncu alır (haber akışında "Mevkine Transfer").
  - Mevki rakiplerin sakatlanabilir; bu sana fırsat doğurur.
  - Hoca değişince gözdeler de değişir.
- **Sözleşme maddeleri:**
  - Serbest kalma bedeli (İspanya ve Portekiz'de zorunlu). Bedeli ödeyen kulübü senin kulübün engelleyemez.
  - Süre vaadi (ilk 11 ya da rotasyon). Vaat tutulmazsa sezon sonunda bedelsiz ya da indirimli ayrılma hakkın doğar.
  - Maç, gol/asist (kaleci için gol yemeden maç) ve şampiyonluk primleri.
  - Belirli maç sayısına ulaşınca otomatik uzama.
  - Küme düşme maddesi (serbest kalma ya da maaş indirimi).
  - Kulüp & Teklifler sekmesinde yeni **Sözleşmem** paneli var.
- **Milli aralar:**
  - Eylül, Ekim, Kasım ve Mart'ta eleme ya da hazırlık maçları oynanır.
  - Çağrı formuna, kulübündeki süreye, ligine ve OVR'ına göre gelir; kulübünde oynamıyorsan kadro dışı kalırsın.
  - Haber akışında ilk maç ve ilk gol çıkar. 30+ maçtan sonra kaptanlık gelebilir.
  - 28 yaşından sonra Finans & Hayat sekmesinden milli takımı bırakabilir, sonra kararından dönebilirsin.
  - Profilde yeni **Milli Takım** paneli var: maçlar, goller, son milli maç listesi.
- **Sakatlık gerçekçiliği:**
  - Her sakatlığın bölgesi kaydedilir. Aynı bölge tekrar sakatlanabilir; tekrarlayan sakatlık daha uzun sürer.
  - Son sakatlıklar ve yoğun fikstür riski artırır.
  - Ağır diz sakatlıkları hız, ivmelenme ve çevikliği kalıcı olarak düşürür.
  - Maç gününde **rehabilitasyon çubuğu** görünür: tedavi → rehabilitasyon → bireysel antrenman → takıma dönüş.
- **Gizli kişilik özellikleri:** Sakatlığa yatkınlık, büyük maç oyuncusu, istikrar, profesyonellik ve uyum yeteneği zamanla ortaya çıkar. Hepsi gerçekten etkilidir:
  - Büyük maçlarda puanın değişir.
  - İstikrar puan dalgalanmasını belirler.
  - Profesyonellik gelişim hızını etkiler.
  - Profilde yeni **Kişilik & Gizli Özellikler** paneli var.
- **Yurt dışına uyum:**
  - Başka ülkeye transfer olunca bir uyum süreci başlar. Dil, aile ve uyum yeteneği bu süreyi belirler.
  - Uyum düşükken performansın ve hocanın gözündeki yerin etkilenir.
  - 18 haftada alışamazsan **sıla hasreti** başlar ve ülkenden "dönüş" teklifi gelebilir.
- **Hoca değişimi önemli:** Yeni hoca ilk 6 hafta seni tanır. Bu sürede güven çok hızlı kazanılır ya da kaybedilir, ardından "Yeni Hocanın Gözünde" değerlendirmesi gelir. Hocanın karakteri seçimleri etkiler: gençlere güvenen, sonuç odaklı, disiplinli…
- **Kart cezaları & yoğun fikstür:**
  - Kırmızı kart 1–3 maç ceza getirir; her 5. sarı kart 1 maç.
  - Cezalıyken kadroda yoksun: maç ekranında ve sezon listesinde "Cezalı" yazar.
  - Avrupa'da oynayan takımlarda iki haftada bir yoğun fikstür olur. Rotasyon, yorgunluk ve sakatlık riski artar.
- **Rekorlar & kilometre taşları:**
  - İlk maç, ilk gol, 50/100/200… maç, 10/25/50/100… gol, milli maç ve gol eşikleri, kulüple 100. maç ve 50. gol.
  - Her kulübün **tüm zamanlar gol ve maç listesi** var. İlk 10'a girince ya da rekoru kırınca haber gelir.
  - Hepsi emeklilik özetinde de görünür.
- **Dünya futbolu:**
  - 30 dünya yıldızı her sezon gerçekten oynar, yaşlanır, transfer olur ve emekli olur.
  - Sezon sonunda **Altın Top** ve **Altın Ayakkabı** sahiplerini bulur; sen de bu yarıştasın. Üst ligde değilsen aday olamazsın.
  - Ligler & Kupalar → Ödüller'de ilk 10 listeleri ve geçmiş kazananlar görünür.
  - Sezon istatistiklerinde artık **lig oyuncuları arasındaki sıran** da yazar: gol, asist, skor katkısı, ortalama puan.
- **Kariyer grafikleri (Profil):** OVR ve piyasa değeri zaman içinde, sezon sezon gol + asist. Üzerine gelince detay görünür. Ayrıca bonservisleriyle **Transfer Geçmişi** tablosu eklendi.

## Dosya Yapısı

- `index.html` — Ana uygulama iskeleti
- `styles.css` — Gündüz/Gece temalı maç programı tarzı arayüz & FM Oyuncu Kartı
- `world_db.js` — 23 ülke, 80 lig (5. lige kadar), 1.180 gerçek kulüp, logo eşlemeleri ve 5.381 gerçek futbolcu
- `data.js` — 73 doğum ülkesi, 36 FM özelliği (1–20), rol/görev şablonları, 10 dil, taktikler, finans kalemleri ve 69 bağlamsal olay
- `engine.js` — Hafta hafta fikstür/maç simülasyonu, gruplu ligler, play-off, terfi/düşme, kupa maçları, 1–20 FM özellik gelişimi, pazarlık ve TD motoru
- `talks.js` — Kulüp İçi konuşma sistemi (hoca, başkan, kaptan, menajer; sezon hedefleri, ilişki ve takım ruhu)
- `ui.js` — Gerçek logo yükleyici, FM 1–20 Oyuncu Kartı & SVG saha haritası, Maç Günü Hero kartı, canlı skorboard, turnuva ağaçları ve kayıt yöneticisi
