/* SubTrack - On Yuz Dinamik Veri, 3D Abonelik Kartlari, Butce Hesaplayici ve Arama Betigi (script.js) */

"use strict";

let tumIcerikler = [];
const seciliButceIdleri = new Set();
const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Turkce ve Ingilizce karakterlerde (I/i/İ/ı dahil) buyuk/kucuk harf duyarsiz
 * ve kenar bosluklarini yok sayan arama normalizasyonu uygular.
 */
function aramaMetniNormalizeEt(metin) {
    return String(metin || "")
        .trim()
        .replace(/İ/g, "i")
        .replace(/I/g, "i")
        .replace(/ı/g, "i")
        .toLocaleLowerCase("tr-TR");
}

/**
 * Bilgi alanindan kategori adini, aylik sayisal tutari ve yillik maliyeti ayristirir.
 */
function abonelikBilgisiAyristir(bilgiMetni) {
    const ham = String(bilgiMetni || "").trim() || "Dijital Abonelik";
    const parcalar = ham.split("·").map((p) => p.trim()).filter(Boolean);
    const kategori = parcalar[0] || "Dijital Abonelik";

    const fiyatEslesme = ham.match(/(\d+)\s*(?:₺|TL|tl)/);
    const norm = aramaMetniNormalizeEt(ham);
    const ucretsizMi =
        norm.includes("ücretsiz") ||
        norm.includes("ucretsiz") ||
        (fiyatEslesme && Number(fiyatEslesme[1]) === 0);

    if (ucretsizMi) {
        return {
            kategori,
            aylikTutar: 0,
            fiyatRozeti: "ÜCRETSİZ",
            yillikMetin: "Yıllık: 0 ₺ (Öğrenci Avantajı)",
            ucretsizMi: true,
        };
    }

    if (fiyatEslesme) {
        const aylik = Number(fiyatEslesme[1]);
        const yillik = (aylik * 12).toLocaleString("tr-TR");
        return {
            kategori,
            aylikTutar: aylik,
            fiyatRozeti: `${aylik} ₺ / ay`,
            yillikMetin: `Yıllık Maliyet: ${yillik} ₺`,
            ucretsizMi: false,
        };
    }

    return {
        kategori,
        aylikTutar: 0,
        fiyatRozeti: parcalar[1] || "Standart Plan",
        yillikMetin: "Esnek Abonelik Planı",
        ucretsizMi: false,
    };
}

/**
 * Abonelik kategorisine gore 3D kup icine uygun vektorel SVG ikonu uretir.
 */
function kategoriIkonuOlustur(bilgiMetni) {
    const norm = aramaMetniNormalizeEt(bilgiMetni);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "21");
    svg.setAttribute("height", "21");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2.1");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");

    if (norm.includes("yazilim") || norm.includes("kod") || norm.includes("gelistir")) {
        path.setAttribute("d", "M8 9L4 12L8 15M16 9L20 12L16 15M13.5 6L10.5 18");
    } else if (norm.includes("bulut") || norm.includes("depolama") || norm.includes("barindirma")) {
        path.setAttribute("d", "M6.5 18H18A4 4 0 0 0 18.6 10.1A5.5 5.5 0 0 0 7.7 8.6A4.5 4.5 0 0 0 6.5 18Z");
    } else if (norm.includes("muzik") || norm.includes("video") || norm.includes("medya")) {
        path.setAttribute("d", "M8 6.5V17.5L17.5 12L8 6.5Z");
    } else if (norm.includes("tasarim") || norm.includes("arayuz")) {
        path.setAttribute("d", "M12 3L21 8L12 13L3 8L12 3ZM3 14L12 19L21 14");
    } else {
        path.setAttribute("d", "M3 7A2 2 0 0 1 5 5H19A2 2 0 0 1 21 7V17A2 2 0 0 1 19 19H5A2 2 0 0 1 3 17V7ZM3 10H21M7 15H11");
    }

    svg.appendChild(path);
    return svg;
}

/**
 * Butce hesaplayici panelindeki secili servis, aylik ve yillik toplam degerlerini gunceller.
 */
function butcePanosunuGuncelle() {
    const adetEl = document.getElementById("butce-secili-adet");
    const aylikEl = document.getElementById("butce-aylik-tutar");
    const yillikEl = document.getElementById("butce-yillik-tutar");

    if (!adetEl || !aylikEl || !yillikEl) {
        return;
    }

    let seciliAdet = 0;
    let toplamAylik = 0;

    tumIcerikler.forEach((kayit) => {
        if (seciliButceIdleri.has(kayit.id)) {
            seciliAdet += 1;
            const analiz = abonelikBilgisiAyristir(kayit.bilgi);
            toplamAylik += analiz.aylikTutar;
        }
    });

    adetEl.textContent = String(seciliAdet);
    aylikEl.textContent = `${toplamAylik.toLocaleString("tr-TR")} ₺`;
    yillikEl.textContent = `${(toplamAylik * 12).toLocaleString("tr-TR")} ₺`;
}

/**
 * Tek bir abonelik kaydindan 3D derinlikli, fiyat ve butce etkilesimli kart uretir.
 */
function kartElemaniOlustur(kayit, secenekler = { butceDugmesiGoster: true }) {
    const analiz = abonelikBilgisiAyristir(kayit.bilgi);
    const seciliMi = kayit.id && seciliButceIdleri.has(kayit.id);

    const kart = document.createElement("article");
    kart.className = seciliMi ? "icerik-karti butcede-secili" : "icerik-karti";

    // Ust 3DBaslik Alani
    const ustAlan = document.createElement("div");
    ustAlan.className = "kart-ust-3d";

    const solGrup = document.createElement("div");
    solGrup.className = "kart-kategori-sol";

    const kupIkon = document.createElement("span");
    kupIkon.className = "kart-3d-kup";
    kupIkon.appendChild(kategoriIkonuOlustur(kayit.bilgi));

    const kategoriYazi = document.createElement("span");
    kategoriYazi.className = "kart-kategori-metin";
    kategoriYazi.textContent = analiz.kategori;

    solGrup.appendChild(kupIkon);
    solGrup.appendChild(kategoriYazi);

    const fiyatRozeti = document.createElement("span");
    fiyatRozeti.className = analiz.ucretsizMi ? "fiyat-rozeti ucretsiz" : "fiyat-rozeti";
    fiyatRozeti.textContent = analiz.fiyatRozeti;

    ustAlan.appendChild(solGrup);
    ustAlan.appendChild(fiyatRozeti);

    // Kart Govdesi
    const govde = document.createElement("div");
    govde.className = "kart-govde";

    const baslik = document.createElement("h3");
    baslik.className = "kart-baslik";
    baslik.textContent = kayit.baslik;

    const aciklama = document.createElement("p");
    aciklama.className = "kart-aciklama";
    aciklama.textContent = kayit.aciklama;

    govde.appendChild(baslik);
    govde.appendChild(aciklama);

    // Alt Bilgi ve Butce Etkilesim Seridi
    const altSerit = document.createElement("div");
    altSerit.className = "kart-alt-serit";

    const yillikBilgi = document.createElement("span");
    yillikBilgi.className = "yillik-bilgi";
    yillikBilgi.textContent = analiz.yillikMetin;
    altSerit.appendChild(yillikBilgi);

    if (secenekler.butceDugmesiGoster && kayit.id) {
        const butceDugme = document.createElement("button");
        butceDugme.type = "button";
        butceDugme.className = seciliMi ? "butce-sec-dugme aktif" : "butce-sec-dugme";
        butceDugme.textContent = seciliMi ? "✓ Bütçede" : "+ Bütçeme Ekle";
        butceDugme.addEventListener("click", () => {
            if (seciliButceIdleri.has(kayit.id)) {
                seciliButceIdleri.delete(kayit.id);
            } else {
                seciliButceIdleri.add(kayit.id);
            }
            butcePanosunuGuncelle();
            basligaGoreFiltrele();
        });
        altSerit.appendChild(butceDugme);
    } else {
        const kayitEtiketi = document.createElement("span");
        kayitEtiketi.textContent = kayit.id ? `Kayıt #${kayit.id}` : "Canlı Önizleme";
        altSerit.appendChild(kayitEtiketi);
    }

    kart.appendChild(ustAlan);
    kart.appendChild(govde);
    kart.appendChild(altSerit);

    return kart;
}

/**
 * Verilen kayit dizisini hedef kapsayiciya kartlar halinde cizer.
 */
function kartlariCiz(kapsayici, kayitlar, butceDugmesiGoster = true) {
    kapsayici.innerHTML = "";
    const parca = document.createDocumentFragment();
    kayitlar.forEach((kayit) => {
        parca.appendChild(kartElemaniOlustur(kayit, { butceDugmesiGoster }));
    });
    kapsayici.appendChild(parca);
}

/**
 * Icerikler sayfasinda yalnizca kart basliklarina gore anlik filtreleme yapar.
 */
function basligaGoreFiltrele() {
    const aramaKutusu = document.getElementById("arama-kutusu");
    const kartListesi = document.getElementById("kart-listesi");
    const sonucSayaci = document.getElementById("sonuc-sayaci");
    const bosSonucMesaji = document.getElementById("bos-sonuc-mesaji");

    if (!aramaKutusu || !kartListesi || !sonucSayaci || !bosSonucMesaji) {
        return;
    }

    const arananIfade = aramaMetniNormalizeEt(aramaKutusu.value);

    const eslesenKayitlar =
        arananIfade === ""
            ? tumIcerikler
            : tumIcerikler.filter((kayit) =>
                  aramaMetniNormalizeEt(kayit.baslik).includes(arananIfade)
              );

    kartlariCiz(kartListesi, eslesenKayitlar, true);
    sonucSayaci.textContent = `Eşleşen içerik sayısı: ${eslesenKayitlar.length}`;
    bosSonucMesaji.hidden = eslesenKayitlar.length > 0;
}

/**
 * Icerikler sayfasi acildiginda API'den verileri bir kez ceker, arama ve butce dinleyicilerini kurar.
 */
async function iceriklerSayfasiniBaslat() {
    const kartListesi = document.getElementById("kart-listesi");
    const aramaKutusu = document.getElementById("arama-kutusu");
    const temizleBtn = document.getElementById("temizle-btn");
    const sonucSayaci = document.getElementById("sonuc-sayaci");

    if (!kartListesi || !aramaKutusu || !temizleBtn || !sonucSayaci) {
        return;
    }

    try {
        const baslangicSorgu = new URLSearchParams(window.location.search).get("q");
        if (baslangicSorgu !== null) {
            aramaKutusu.value = baslangicSorgu;
        }
        const yanit = await fetch("/api/icerikler");
        if (!yanit.ok) {
            throw new Error("İçerikler sunucudan alınamadı.");
        }
        tumIcerikler = await yanit.json();

        // Baslangicta ornek olarak ilk iki ogrenci planini butce simulatorunde secili goster
        if (seciliButceIdleri.size === 0 && tumIcerikler.length >= 2) {
            seciliButceIdleri.add(tumIcerikler[0].id);
            seciliButceIdleri.add(tumIcerikler[2] ? tumIcerikler[2].id : tumIcerikler[1].id);
        }

        butcePanosunuGuncelle();
        basligaGoreFiltrele();
    } catch (hata) {
        sonucSayaci.textContent = "İçerikler yüklenirken bir hata oluştu.";
        console.error(hata);
    }

    aramaKutusu.addEventListener("input", () => {
        basligaGoreFiltrele();
    });

    temizleBtn.addEventListener("click", () => {
        aramaKutusu.value = "";
        basligaGoreFiltrele();
        aramaKutusu.focus();
    });

    document.querySelectorAll(".hizli-arama-cips").forEach((cips) => {
        cips.addEventListener("click", () => {
            aramaKutusu.value = cips.dataset.sorgu || "";
            basligaGoreFiltrele();
            aramaKutusu.focus();
        });
    });

    const tumunuSecBtn = document.getElementById("butce-tumunu-sec");
    const sifirlaBtn = document.getElementById("butce-sifirla");

    if (tumunuSecBtn) {
        tumunuSecBtn.addEventListener("click", () => {
            tumIcerikler.forEach((k) => seciliButceIdleri.add(k.id));
            butcePanosunuGuncelle();
            basligaGoreFiltrele();
        });
    }

    if (sifirlaBtn) {
        sifirlaBtn.addEventListener("click", () => {
            seciliButceIdleri.clear();
            butcePanosunuGuncelle();
            basligaGoreFiltrele();
        });
    }
}

/**
 * Ekle sayfasindaki mevcut kayit listesini gunceller.
 */
async function ekleSayfasiListesiniYukle() {
    const listeKapsayici = document.getElementById("ekle-kart-listesi");
    const sayacElemani = document.getElementById("ekle-sayac");
    if (!listeKapsayici || !sayacElemani) {
        return;
    }

    try {
        const yanit = await fetch("/api/icerikler");
        if (!yanit.ok) {
            return;
        }
        const kayitlar = await yanit.json();
        sayacElemani.textContent = String(kayitlar.length);
        kartlariCiz(listeKapsayici, [...kayitlar].reverse(), false);
    } catch (hata) {
        console.error(hata);
    }
}

/**
 * Ekle sayfasindaki form gonderimini, hazir sablon cipslerini ve canli 3D kart onizlemesini yonetir.
 */
function ekleSayfasiniBaslat() {
    const form = document.getElementById("icerik-ekle-formu");
    const mesajKutusu = document.getElementById("form-mesaji");
    const baslikInput = document.getElementById("baslik-input");
    const bilgiInput = document.getElementById("bilgi-input");
    const aciklamaInput = document.getElementById("aciklama-input");
    const onizlemeKapsayici = document.getElementById("canli-kart-onizleme");

    if (!form || !mesajKutusu || !baslikInput || !bilgiInput || !aciklamaInput) {
        return;
    }

    function canliOnizlemeyiGuncelle() {
        if (!onizlemeKapsayici) {
            return;
        }
        const ornekKayit = {
            id: null,
            baslik: baslikInput.value.trim() || "Örnek: Figma Professional",
            bilgi: bilgiInput.value.trim() || "Arayüz Tasarımı · 180 ₺ / Ay",
            aciklama:
                aciklamaInput.value.trim() ||
                "Sınırsız tasarım dosyası, ortak ekip kütüphaneleri ve etkileşimli prototipleme araçlarını içeren bulut aboneliği.",
        };
        onizlemeKapsayici.innerHTML = "";
        onizlemeKapsayici.appendChild(kartElemaniOlustur(ornekKayit, { butceDugmesiGoster: false }));
    }

    [baslikInput, bilgiInput, aciklamaInput].forEach((alan) => {
        alan.addEventListener("input", canliOnizlemeyiGuncelle);
    });

    document.querySelectorAll(".plan-sablon-cips").forEach((cips) => {
        cips.addEventListener("click", () => {
            bilgiInput.value = cips.dataset.deger || "";
            canliOnizlemeyiGuncelle();
            bilgiInput.focus();
        });
    });

    canliOnizlemeyiGuncelle();
    ekleSayfasiListesiniYukle();

    form.addEventListener("submit", async (olay) => {
        olay.preventDefault();
        mesajKutusu.hidden = true;
        mesajKutusu.className = "form-mesaji";

        const gonderilecekVeri = {
            baslik: baslikInput.value,
            bilgi: bilgiInput.value,
            aciklama: aciklamaInput.value,
        };

        try {
            const yanit = await fetch("/api/icerikler", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(gonderilecekVeri),
            });

            const sonuc = await yanit.json();

            if (!yanit.ok) {
                mesajKutusu.textContent = sonuc.hata || "Kayıt oluşturulamadı.";
                mesajKutusu.classList.add("hata");
                mesajKutusu.hidden = false;
                baslikInput.focus();
                return;
            }

            form.reset();
            canliOnizlemeyiGuncelle();
            await ekleSayfasiListesiniYukle();
            mesajKutusu.textContent = `"${sonuc.baslik}" abonelik planı başarıyla veritabanına kaydedildi.`;
            mesajKutusu.classList.add("basari");
            mesajKutusu.hidden = false;
        } catch (hata) {
            mesajKutusu.textContent = "Sunucu ile bağlantı kurulamadı.";
            mesajKutusu.classList.add("hata");
            mesajKutusu.hidden = false;
            console.error(hata);
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    iceriklerSayfasiniBaslat();
    ekleSayfasiniBaslat();
});
