# Yapay Zekâ Kullanım Kaydı (SubTrack – Dijital Abonelik ve Bulut Gider Rehberi)

Bu belgede SubTrack kişisel web sitesinin geliştirme sürecinde kullanılan yapay zekâ istemleri (tam metin olarak), alınan yanıtların özeti, kabul/değişiklik kararları ve kendi sözlerimle yazılmış iki kod açıklaması bulunmaktadır.

---

## 1. Yapay Zekâ Prompt Kayıtları

### Prompt 1 – Proje Planı, Sayfa Yapısı ve Kabul Ölçütleri
- **Tarih:** 06.12.2026
- **Kullanılan Araç:** Gemini / GitHub Copilot Sohbet Asistanı
- **Amaç:** Tek sayfalık statik yapıdan dört sayfalı, SQLite ve Flask destekli dinamik dijital abonelik rehberi sitesine geçiş için dosya yapısını ve kabul ölçütlerini planlamak.
- **Promptun Tam Metni:**
  > Üniversite öğrencileri ve genç geliştiriciler için "SubTrack" adında dijital abonelikleri ve bulut servis paketlerini tanıtan kişisel bir web sitesi geliştireceğim. Ön yüzde HTML, ortak style.css ve saf JavaScript; arka yüzde Python + Flask ve SQLite kullanılacak. Her sayfada birebir aynı ortak menü (Ana Sayfa · İçerikler · Ekle · Hakkında) bulunmalı. İçerikler HTML'e gömülmeyip API üzerinden yüklenmeli, İçerikler sayfasında yalnızca başlığa göre yazdıkça çalışan arama filtresi olmalı ve Ekle sayfasından yeni abonelik kaydı veritabanına kalıcı olarak yazılmalı. Bana önerilen klasör yapısını, her sayfanın sorumluluğunu ve kabul ölçütlerini planlar mısın?
- **Alınan Yanıtın Özeti:**
  Asistan; `app.py`, `schema.sql`, `seed.py`, `data/site.db`, `templates/` (`base.html`, `index.html`, `icerikler.html`, `ekle.html`, `hakkinda.html`) ve `static/` (`style.css`, `script.js`) dosyalarından oluşan bir mimari sundu. Ortak menünün kod tekrarını önlemek için Jinja2 `base.html` şablon kalıtımıyla kurulmasını önerdi.
- **Karar ve Gerekçesi:** **Kabul Edildi.**
  `base.html` kalıtımı tüm sayfalarda menü sırasının ve bağlantıların %100 aynı kalmasını garanti ettiği için aynen uygulandı; başlangıç içerik sayısı en az 5 koşulunu güvenli biçimde aşmak üzere 6 özgün dijital abonelik paketi (Spotify Öğrenci, GitHub Copilot Pro, iCloud+, YouTube Premium, Vercel Pro, Notion Eğitim) olarak belirlendi.

---

### Prompt 2 – SQLite Veritabanı Şeması ve Flask API Uçları (`app.py`, `seed.py`)
- **Tarih:** 07.12.2026
- **Kullanılan Araç:** Gemini / GitHub Copilot Sohbet Asistanı
- **Amaç:** `GET /api/icerikler` ve `POST /api/icerikler` uç noktalarını SQLite kalıcılığı ve boş başlık doğrulamasıyla birlikte oluşturmak.
- **Promptun Tam Metni:**
  > SubTrack Flask uygulamam için schema.sql, seed.py ve app.py dosyalarını hazırlamak istiyorum. icerik tablosunda id, baslik, aciklama, bilgi ve olusturma alanları bulunsun. GET /api/icerikler tüm abonelik kayıtlarını JSON dizisi olarak döndürsün; POST /api/icerikler yeni kaydı veritabanına kalıcı olarak yazsın, ancak baslik alanı eksikse veya yalnızca boşluklardan oluşuyorsa kayıt eklemeden 400 durum kodu ve JSON hata mesajı döndürsün. Ayrıca Ana Sayfa rotasında veritabanındaki güncel kayıt sayısı şablona aktarılsın.
- **Alınan Yanıtın Özeti:**
  `sqlite3.Row` sözlük dönüşümü kullanan, her istek sonunda `teardown_appcontext` ile veritabanı bağlantısını kapatan, `seed.py` ile başlangıç abonelik verilerini sıfırdan kurabilen ve boş başlıkları `400` ile reddeden bir Flask arka uç yapısı önerildi.
- **Karar ve Gerekçesi:** **Değiştirerek Kabul Edildi.**
  Temel SQLite CRUD ve `400` doğrulama akışı kabul edildi. Buna ek olarak uygulama harici bir abonelik REST API servisi aktif olduğunda HTTP üzerinden senkronize çalışabilecek, kapalı olduğunda ise doğrudan yerel `data/site.db` üzerinden kesintisiz hizmet verecek esnek bir veri erişim katmanıyla zenginleştirildi.

---

### Prompt 3 – Tarayıcı Tarafı Anlık Başlık Arama Filtresi (`static/script.js`)
- **Tarih:** 07.12.2026
- **Kullanılan Araç:** Gemini / GitHub Copilot Sohbet Asistanı
- **Amaç:** Verileri sayfa açılışında API'den tek seferde çekip tarayıcı belleğinde yalnızca kart başlıklarına göre filtreleyen JavaScript kodunu yazmak.
- **Promptun Tam Metni:**
  > static/script.js dosyasında İçerikler sayfası açıldığında /api/icerikler uç noktasından kayıtları yalnızca bir kez fetch ile çekip bir dizide tutmak istiyorum. Kullanıcı arama kutusuna yazdıkça API'ye tekrar istek atmadan tarayıcıda filtreleme yapılsın. Kurallar: (1) yalnızca kart başlıkları filtrelensin, açıklama veya kategori aranmasın; (2) büyük/küçük harf duyarsız olsun ve kenar boşlukları yok sayılsın; (3) sonuç sayacı eşleşen kart sayısını göstersin; (4) eşleşme yoksa boş sonuç mesajı görünsün; (5) Temizle düğmesi kutuyu boşaltıp tüm kartları geri getirsin ve yalnızca boşluk yazıldığında da tüm kartlar görünsün. XSS riskine karşı innerHTML şablonu yerine createElement kullan.
- **Alınan Yanıtın Özeti:**
  `tumIcerikler` dizisini `DOMContentLoaded` sırasında tek bir `fetch('/api/icerikler')` çağrısıyla dolduran, `input` olayında `.trim()` ve küçük harf dönüşümüyle yalnızca `kayit.baslik` üzerinde `.filter()` çalıştıran ve `document.createElement` + `textContent` ile kartları çizen bir betik üretildi.
- **Karar ve Gerekçesi:** **Değiştirerek Kabul Edildi.**
  Tek seferlik API çağrısı ve `textContent` kullanımı kabul edildi. Ancak Türkçe tarayıcı dil ayarında `"SPOTIFY".toLocaleLowerCase("tr-TR")` ifadesi `"spotıfy"` üretip `"Spotify Premium Öğrenci"` başlığıyla eşleşmediği için `aramaMetniNormalizeEt()` fonksiyonuna `İ`, `I` ve `ı` harflerini ortak `"i"` karakterine dönüştüren ek normalizasyon adımı ve abonelik kategorisine göre dinamik SVG ikon rozeti üretimi eklendi.

---

### Prompt 4 – Ortak `style.css`, Mavi-Beyaz Tasarım, 390 px Mobil Düzen ve Erişilebilirlik
- **Tarih:** 08.12.2026
- **Kullanılan Araç:** Gemini / GitHub Copilot Sohbet Asistanı
- **Amaç:** Tüm sayfalarda kullanılan ortak `style.css` dosyasını mavi-beyaz kurumsal görünümde, 390 px mobil genişlikte yatay taşma yapmayacak ve `Tab` tuşuyla net odak gösterecek biçimde hazırlamak.
- **Promptun Tam Metni:**
  > Dört sayfanın tamamında kullanılacak mavi-beyaz renk paletli, yuvarlatılmış butonlu ve altı çizili başlık vurgularına sahip temiz bir static/style.css dosyası oluşturur musun? Ekran genişliği 390 px'e düşürüldüğünde üst menüde, arama çubuğunda, görsellerde, kart ızgarasında veya formda kesinlikle yatay taşma (horizontal scroll) olmamalı. Ayrıca tüm form ve arama alanlarının görünür label etiketleri olmalı ve klavyeden Tab tuşuyla gezinirken link, input, textarea ve düğmeler üzerinde yüksek kontrastlı görünür bir odak çerçevesi (:focus-visible) çıkmalı.
- **Alınan Yanıtın Özeti:**
  CSS değişkenleri, `box-sizing: border-box`, kartlar için `repeat(auto-fill, minmax(min(100%, 320px), 1fr))` ızgara tanımı, `@media (max-width: 640px)` altında esnek yığınlanan menü/düğme kuralları ve `:focus-visible` için `3px solid` dış çerçeve içeren bir stil dosyası sunuldu.
- **Karar ve Gerekçesi:** **Değiştirerek Kabul Edildi.**
  `min(100%, 320px)` ızgara yapısı 390 px genişlikte taşmayı tamamen önlediği için kabul edildi. Ek olarak klavye kullanıcılarının üst menüyü hızlıca geçebilmesi için odaklanıldığında görünür hale gelen `"Ana içeriğe atla"` (`.icerige-atla`) erişilebilirlik bağlantısı ve sayfa içi yerel SVG illüstrasyonları (`static/img/`) eklendi.

---

### Prompt 5 – Hata Ayıklama: Ekle Formunda Boş Başlık Doğrulaması ve Canlı Liste Güncellemesi
- **Tarih:** 09.12.2026
- **Kullanılan Araç:** Gemini / GitHub Copilot Sohbet Asistanı
- **Amaç:** Boş başlıkla form gönderildiğinde tarayıcı baloncuğu yerine sayfa içi net hata mesajının görünmesini ve eklenen kartın yenileme sonrasında da listede kalıcı doğrulanmasını sağlamak.
- **Promptun Tam Metni:**
  > Ekle sayfasındaki formda başlık inputuna HTML required niteliği koyduğumda tarayıcı kendi varsayılan uyarısını çıkarıyor ve JavaScript fetch ile POST /api/icerikler uç noktasından dönen 400 JSON hata mesajı kutum ekranda test edilemiyor. Ayrıca kullanıcı yeni bir abonelik kartı kaydettiğinde hem başarı mesajını hem de kaydedilen yeni kartı aynı sayfada hemen görebilsin, sayfayı yenilediğinde de SQLite'tan tekrar geldiğini doğrulayabilsin istiyorum. Bu akışı nasıl düzenlemeliyim?
- **Alınan Yanıtın Özeti:**
  Form etiketine `novalidate` eklenerek gönderimin `script.js` içindeki `submit` dinleyicisi tarafından ele alınması, API `400` döndürdüğünde `role="alert"` kutusunda sunucunun `{"hata": "Başlık alanı boş bırakılamaz."}` mesajının gösterilip odağın başlık alanına verilmesi ve formun altına `/api/icerikler` kaynağından beslenen bir kayıtlı abonelikler listesi eklenmesi önerildi.
- **Karar ve Gerekçesi:** **Kabul Edildi.**
  Bu düzenleme sayesinde boş başlık testinde (T9) hem arka uç `400` doğrulaması hem de kullanıcı arayüzü hata kutusu birlikte çalıştı; yeni kart eklendiğinde ise (T7) sayfa yenilense de sunucu yeniden başlatılsa da kaydın kalıcı olarak göründüğü doğrudan doğrulandı.

---

## 2. Kod Açıklamaları (Kendi Sözlerimle)

### Açıklama 1: Bir Event Listener'ın Ne Yaptığı (`static/script.js` – Arama ve Temizle Dinleyicileri)

**Dosya Adı:** `static/script.js`

```javascript
aramaKutusu.addEventListener("input", () => {
    basligaGoreFiltrele();
});

temizleBtn.addEventListener("click", () => {
    aramaKutusu.value = "";
    basligaGoreFiltrele();
    aramaKutusu.focus();
});
```

**Kendi Sözlerimle Açıklaması:**
Buradaki ilk `addEventListener("input", ...)` dinleyicisi, ziyaretçi `arama-kutusu` kimlikli metin alanına klavyeden her karakter yazdığında, karakter sildiğinde veya metin yapıştırdığında anında tetiklenir ve `basligaGoreFiltrele()` fonksiyonunu çalıştırır. Böylece kullanıcının "Ara" gibi ayrı bir düğmeye basmasına veya sayfanın yeniden yüklenmesine gerek kalmadan abonelik kartları ve sonuç sayacı yazdıkça canlı olarak güncellenir. İkinci dinleyici ise `temizle-btn` düğmesine tıklanma (`click`) olayını yakalar; önce arama kutusunun içindeki metni sıfırlar (`""`), ardından `basligaGoreFiltrele()` fonksiyonunu çağırarak bellekteki tüm kartların yeniden ekrana çizilmesini ve boş sonuç mesajının gizlenmesini sağlar, son olarak da `aramaKutusu.focus()` ile klavye odağını tekrar arama kutusuna taşıyarak erişilebilirliği korur.

---

### Açıklama 2: Arama Filtreleme Koşulunun Ne Yaptığı (`static/script.js` – `basligaGoreFiltrele`)

**Dosya Adı:** `static/script.js`

```javascript
const arananIfade = aramaMetniNormalizeEt(aramaKutusu.value);

const eslesenKayitlar =
    arananIfade === ""
        ? tumIcerikler
        : tumIcerikler.filter((kayit) =>
              aramaMetniNormalizeEt(kayit.baslik).includes(arananIfade)
          );
```

**Kendi Sözlerimle Açıklaması:**
Bu filtreleme koşulu önce kullanıcının arama kutusuna girdiği ham metni `aramaMetniNormalizeEt()` fonksiyonundan geçirerek başındaki ve sonundaki boşlukları siler (`.trim()`) ve Türkçe/İngilizce büyük harfleri küçük harfe dönüştürür. Ardından üçlü (ternary) koşul operatörü ile `arananIfade === ""` kontrolü yapılır: eğer kutu tamamen boşsa veya kullanıcı kutuya yalnızca boşluk karakterleri yazmışsa hiçbir filtreleme yapmadan sayfa açılışında API'den çekilen `tumIcerikler` dizisinin tamamı döndürülür. Eğer geçerli bir arama metni varsa `tumIcerikler.filter(...)` metodu dizideki her bir abonelik kaydını tek tek dolaşır; açıklama veya kategori alanlarına bakmaksızın **yalnızca** `kayit.baslik` alanını aynı şekilde normalize eder ve `.includes(arananIfade)` ile aranan kelimenin başlık içinde geçip geçmediğini kontrol eder. Koşulu `true` döndüren kartlar `eslesenKayitlar` dizisinde toplanarak ekrana çizilir ve sonuç sayacına bu dizinin uzunluğu (`eslesenKayitlar.length`) yazılır.
