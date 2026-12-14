# KARİYER 27 — Futbolcu & Teknik Direktör Kariyer Simülasyonu

Sıfır backend, sıfır build adımı ve harici CDN bağımlılığı olmadan doğrudan tarayıcıda veya **GitHub Pages** üzerinde çalışan, derinlikli ve gerçekçi metin/karar tabanlı futbol kariyer oyunu.

## Öne Çıkan Özellikler

- **Çift Mod (Futbolcu & Teknik Direktör):** 17–19 yaşında alt ligden futbolcu olarak başlayabilir, 26+ yaşta UEFA lisanslarını alıp kulübeye geçebilir ya da doğrudan Teknik Direktör olarak başlayabilirsin.
- **6 Ülke · 18 Lig Hiyerarşisi (216 Kulüp):** Türkiye, İngiltere, Almanya, İtalya, İspanya ve Fransa'nın 3'er kademeli ligleri, terfi/play-out/küme düşme sistemi, Ulusal Kupalar, UEFA Avrupa Kupaları (ŞL, AL, KL) ve 2 yılda bir EURO / FIFA Dünya Kupası.
- **Gerçekçi Sürpriz Motoru:** Gizli dinamik potansiyel tavanı, Euro (€) bazlı gerçekçi ekonomi, sakatlık riski, hoca değişiklikleri, üst lig şoku, maaş gecikmeleri, 55+ bağlamsal saha içi/dışı karar ve ikilem.
- **Detaylı Transfer & Pazarlık Masası:** Yeni hocanın bakışı, diziliş/rol, mevki rakipleri, ilk 11 şansı (%) ve etkileşimli maaş/imza parası/bonservis pazarlığı (çok uçuk istersen kulüp masadan kalkar).
- **Saha Dışı Hayat & Teknik Direktörlük:** A1 → C1 dil kursları, gayrimenkul & pasif kira gelirleri, özel fizyoterapist/kondisyoner, menajer ajansları, UEFA B/A/Pro lisansları, taktik felsefesi, fiyat yoklaması (soyunma odası moral etkisi dahil), scout transferi ve Almanya **50+1 Kuralı** uyumlu stratejik kulüp ortaklığı.
- **Kayıt Sistemi:** `localStorage` üzerinden otomatik kayıtlı 3 ayrı kariyer slotu ve JSON Dışa Aktar / İçe Aktar.

## Dosya Yapısı

- `index.html` — Ana uygulama iskeleti ve ekranlar
- `styles.css` — Karanlık modlu spor yayıncılığı arayüz teması (mobil ve masaüstü uyumlu)
- `data.js` — 6 ülke, 18 lig, 216 kulüp, milli takımlar, taktikler, finans kalemleri ve olay havuzu
- `engine.js` — Lig/kupa/turnuva simülasyonu, transfer pazarlığı, potansiyel/sakatlık motoru, TD mekanikleri ve kayıt sistemi
- `ui.js` — Dinamik SVG kulüp rozeti üretici, puan tabloları, turnuva ağaçları ve tüm arayüz kontrolleri

## GitHub Pages ile Yayınlama (1 Dakikada)

1. Bu dosyaları (`index.html`, `styles.css`, `data.js`, `engine.js`, `ui.js`) GitHub deponuzun `main` dalına gönderin (`git push`).
2. GitHub deponuzda **Settings → Pages** menüsüne girin.
3. **Build and deployment → Source** kısmında **Deploy from a branch** seçin.
4. **Branch** olarak `main` ve klasör olarak `/ (root)` seçip **Save** butonuna tıklayın.
5. 1–2 dakika içinde oyununuz `https://<kullanici-adin>.github.io/<repo-adin>/` adresinde canlı olarak yayına alınacaktır.

> Yerel olarak denemek için `index.html` dosyasına çift tıklamanız yeterlidir; hiçbir kurulum veya sunucu gerekmez.
