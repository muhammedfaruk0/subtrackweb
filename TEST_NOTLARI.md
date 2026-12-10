# Test Sonuçları (SubTrack – Dijital Abonelik ve Bulut Gider Rehberi)

Aşağıdaki T1–T9 test senaryoları çalışan Flask sunucusu (`http://127.0.0.1:5000`) ve SQLite veritabanı (`data/site.db`) üzerinde Google Chrome tarayıcısında doğrulanmıştır.

---

## Test Tablosu (T1 – T9)

| No | Test Girdisi | Beklenen Sonuç | Gerçekleşen Sonuç | Karar | Ekran Görüntüsü |
| :-: | :--- | :--- | :--- | :-: | :--- |
| **T1** | İçerikler sayfasında bir başlığın ayırt edici bölümünü yazın (`Spotify`) | Yalnızca eşleşen kartlar görünür; sayaç bu sayıya eşittir | Yalnızca **Spotify Premium Öğrenci** kartı görüntülendi; sonuç sayacı `Eşleşen içerik sayısı: 1` olarak güncellendi | **GEÇTİ** | `02_icerikler_normal_arama.png` |
| **T2** | Harf büyüklüğünü değiştirip kenarlara boşluk ekleyin (`   iClOuD   `) | Aynı başlıklar eşleşir | Kenar boşlukları ve büyük/küçük harf farkı yok sayılarak **iCloud+ 200 GB** kartı eşleşti; sayaç `1` gösterdi | **GEÇTİ** | — |
| **T3** | Hiçbir başlıkta olmayan bir ifade yazın (`KuantumBulut99`) | Sayaç `0` olur ve boş sonuç mesajı görünür | Kart listesi boşaldı, sayaç `Eşleşen içerik sayısı: 0` oldu ve *"Eşleşen Abonelik Bulunamadı"* kutusu görünür hale geldi | **GEÇTİ** | `03_bos_sonuc_mesaji.png` |
| **T4** | **Temizle** düğmesine basın; sonra kutuya yalnızca boşluk (`     `) yazın | Her iki durumda da tüm kartlar görünür | Temizle'ye basıldığında kutu sıfırlandı ve tüm kartlar listelendi; yalnızca boşluk yazıldığında da tüm kartlar görünmeye devam etti | **GEÇTİ** | — |
| **T5** | Her sayfadaki ortak menü bağlantılarını (`Ana Sayfa · İçerikler · Ekle · Hakkında`) açın | Bağlantılar doğru sayfalara gider | Dört sayfanın tamamında ortak menü aynı sırada göründü ve tüm bağlantılar ilgili sayfalara hatasız yönlendirdi | **GEÇTİ** | `01_ana_sayfa.png` |
| **T6** | Ekranı `390 px` genişliğe getirin; `Tab` tuşu ile gezinin | Yatay taşma olmaz; input ve düğmeye klavyeyle ulaşılır | `390 px` genişlikte `scrollWidth = 390` (`clientWidth = 390`, yatay taşma `0 px`) ölçüldü; `Tab` tuşu ile menü, arama kutusu ve Temizle düğmesine görünür mavi odak çerçevesiyle ulaşıldı | **GEÇTİ** | `05_mobil_gorunum_390px.png` |
| **T7** | Ekle formundan yeni kart kaydedin (`Figma Professional`), ardından sayfayı yenileyin | Kart listede kalıcı olarak görünür | Form `201 Created` ile kaydedildi, başarı mesajı ve yeni kart listede göründü; sayfa yenilendikten sonra da kart hem Ekle hem İçerikler sayfasında kalıcı olarak yüklendi | **GEÇTİ** | `04_ekle_formu_yeni_kart.png` |
| **T8** | Sunucuyu durdurup yeniden başlatın ve sayfayı açın | Önceki tüm kayıtlar SQLite'tan yeniden gelir | Sunucu yeniden başlatıldıktan sonra hem başlangıçtaki 6 kayıt hem de yeni eklenen `Figma Professional` kaydı SQLite veritabanından eksiksiz yüklendi | **GEÇTİ** | — |
| **T9** | Ekle formunda Başlık alanını boş bırakıp gönderin | Kayıt oluşmaz; hata mesajı görünür | API `400 Bad Request` döndürdü, veritabanına kayıt eklenmedi ve ekranda kırmızı uyarı kutusunda `"Başlık alanı boş bırakılamaz."` hata mesajı görüntülendi | **GEÇTİ** | — |
