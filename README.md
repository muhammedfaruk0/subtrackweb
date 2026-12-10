# SubTrack – Dijital Abonelik ve Bulut Gider Rehberi

## 1. Proje Amacı ve Hedef Kitle

**SubTrack**, yazılım geliştirme araçları, bulut depolama, medya ve üretkenlik alanlarında kullanılan dijital abonelik paketlerini aylık plan bilgileri ve öğrenci avantajlarıyla tanıtan dinamik, veritabanı destekli kişisel bir web sitesidir. İçerikler HTML sayfalarının içine sabit gömülmez; Flask sunucusu üzerindeki API uç noktaları ve SQLite veritabanı aracılığıyla okunur ve yazılır.

> **Hedef Kitle:** SubTrack, kullandıkları dijital abonelikleri, bulut servislerini ve öğrenci indirimli yazılım paketlerini tek bir merkezden karşılaştırıp takip etmek isteyen üniversite öğrencileri ve genç geliştiriciler için hazırlanmıştır.

- **GitHub Repository:** https://github.com/muhammedfaruk0/subtrackweb

---

## 2. Dosya Yapısı ve Veritabanı Politikası

```text
subtrack-web/
├── app.py                  # Flask sunucusu, sayfa rotaları ve /api/icerikler uç noktaları
├── schema.sql              # icerik tablosu SQLite veritabanı şeması
├── seed.py                 # Veritabanını sıfırdan üreten ve 6 özgün abonelik kartı yükleyen betik
├── requirements.txt        # Python bağımlılıkları (Flask)
├── data/
│   └── site.db             # SQLite veritabanı dosyası
├── templates/
│   ├── base.html           # Ortak üst menü (Ana Sayfa · İçerikler · Ekle · Hakkında) ve şablon iskeleti
│   ├── index.html          # Ana Sayfa (site adı, hedef kitle, tanıtım, dinamik içerik sayısı)
│   ├── icerikler.html      # Dinamik kart listesi, etiketli arama kutusu, sayaç, boş sonuç ve Temizle
│   ├── ekle.html           # Yeni abonelik ekleme formu ve canlı kayıtlı içerik listesi
│   └── hakkinda.html       # Konu seçme gerekçesi, ziyaretçiye katkı ve sistem mimarisi
├── static/
│   ├── style.css           # Ortak tasarım, 390 px taşmasız mobil düzen ve görünür klavye odağı
│   ├── script.js           # Fetch API ile veri çekme, anlık başlık filtreleme ve form gönderimi
│   └── img/                # Sayfa içi SVG illüstrasyonlar ve mimari şema
├── screenshots/            # Uygulamanın 5 zorunlu ekran görüntüsü
├── README.md               # Proje dokümantasyonu
├── AI_NOTLARI.md           # Yapay zekâ kullanım kaydı (5 tam prompt + 2 kod açıklaması)
└── TEST_NOTLARI.md         # T1–T9 test senaryoları ve sonuç tablosu
```

### Veritabanı Dosyası Politikası (`data/site.db` ve `seed.py`)
Veritabanı dosyası (`data/site.db`) repoda başlangıç verileri yüklenmiş olarak **hazır tutulmaktadır**; ayrıca istenildiğinde `python seed.py` komutu çalıştırılarak `schema.sql` üzerinden **sıfırdan yeniden üretilebilir**.

---

## 3. Veritabanı Şeması (`schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS icerik (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    baslik TEXT NOT NULL,
    aciklama TEXT NOT NULL,
    bilgi TEXT,
    olusturma TEXT DEFAULT CURRENT_TIMESTAMP
);
```

| Alan | Tür | Açıklama |
| :--- | :--- | :--- |
| `id` | `INTEGER` | Otomatik artan birincil anahtar |
| `baslik` | `TEXT` | Zorunlu kart başlığı (dijital abonelik servisinin adı, en fazla 200 karakter) |
| `aciklama` | `TEXT` | Zorunlu açıklama metni (paket kapsamı ve kullanım detayı) |
| `bilgi` | `TEXT` | Konuya özgü bilgi (kategori, plan türü ve aylık ücret etiketi) |
| `olusturma` | `TEXT` | Otomatik kayıt zaman damgası |

---

## 4. API Uç Noktaları

| Yöntem | Yol | Açıklama | Başarı Kodu | Hata Kodu |
| :--- | :--- | :--- | :---: | :---: |
| `GET` | `/api/icerikler` | Tüm abonelik kayıtlarını JSON dizisi (`[...]`) olarak döndürür | `200` | — |
| `POST` | `/api/icerikler` | Yeni abonelik kaydı oluşturur; başlık veya açıklama boşsa reddeder | `201` | `400` |

---

## 5. Kurulum ve Çalıştırma Adımları

### 5.1. Bağımlılıkların Kurulumu

```bash
pip install -r requirements.txt
```

### 5.2. Veritabanını Hazırlama ve Sunucuyu Başlatma

```bash
# (İsteğe bağlı) Veritabanını sıfırdan başlangıç kayıtlarıyla oluşturmak için:
python seed.py

# Web sunucusunu başlatmak için:
python app.py
```

Tarayıcınızdan `http://127.0.0.1:5000` adresini açarak siteyi görüntüleyebilirsiniz.
