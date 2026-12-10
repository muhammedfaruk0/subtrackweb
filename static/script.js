/* SubTrack - On Yuz Dinamik Veri, Gorsel Abonelik Karti ve Arama Betigi (script.js) */

"use strict";

let tumIcerikler = [];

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
 * Abonelik kategorisine gore kart ust bandi icin uygun vektorel SVG ikonu uretir.
 */
function kategoriIkonuOlustur(bilgiMetni) {
    const norm = aramaMetniNormalizeEt(bilgiMetni);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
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
 * Kart ust gorsel bandindaki dekoratif geometrik deseni uretir.
 */
function dekoratifDesenOlustur() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "kart-gorsel-desen");
    svg.setAttribute("viewBox", "0 0 130 110");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");

    const c1 = document.createElementNS(SVG_NS, "circle");
    c1.setAttribute("cx", "95");
    c1.setAttribute("cy", "25");
    c1.setAttribute("r", "42");
    c1.setAttribute("stroke", "#FFFFFF");
    c1.setAttribute("stroke-width", "1.5");

    const c2 = document.createElementNS(SVG_NS, "circle");
    c2.setAttribute("cx", "95");
    c2.setAttribute("cy", "25");
    c2.setAttribute("r", "22");
    c2.setAttribute("stroke", "#38BDF8");
    c2.setAttribute("stroke-width", "1.5");

    svg.appendChild(c1);
    svg.appendChild(c2);
    return svg;
}

/**
 * Tek bir abonelik kaydindan gorsel baslikli, alti cizili tipografili kart dugumu uretir.
 */
function kartElemaniOlustur(kayit) {
    const kart = document.createElement("article");
    kart.className = "icerik-karti";

    // Ust Gorsel Bant
    const gorselBant = document.createElement("div");
    gorselBant.className = "kart-gorsel-bant";

    const ikonRozet = document.createElement("span");
    ikonRozet.className = "kart-ikon-rozet";
    ikonRozet.appendChild(kategoriIkonuOlustur(kayit.bilgi));

    const etiket = document.createElement("span");
    etiket.className = "kart-etiket";
    etiket.textContent = kayit.bilgi || "Dijital Abonelik · Standart Plan";

    gorselBant.appendChild(ikonRozet);
    gorselBant.appendChild(etiket);
    gorselBant.appendChild(dekoratifDesenOlustur());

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

    // Alt Bilgi Seridi
    const altSerit = document.createElement("div");
    altSerit.className = "kart-alt-serit";

    const dogrulama = document.createElement("span");
    dogrulama.className = "kart-dogrulama";
    dogrulama.textContent = "Doğrulanmış Abonelik Planı";

    const kayitNo = document.createElement("span");
    kayitNo.textContent = kayit.id ? `Kayıt #${kayit.id}` : "SQLite Kaydı";

    altSerit.appendChild(dogrulama);
    altSerit.appendChild(kayitNo);

    kart.appendChild(gorselBant);
    kart.appendChild(govde);
    kart.appendChild(altSerit);

    return kart;
}

/**
 * Verilen kayit dizisini hedef kapsayiciya kartlar halinde cizer.
 */
function kartlariCiz(kapsayici, kayitlar) {
    kapsayici.innerHTML = "";
    const parca = document.createDocumentFragment();
    kayitlar.forEach((kayit) => {
        parca.appendChild(kartElemaniOlustur(kayit));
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

    kartlariCiz(kartListesi, eslesenKayitlar);
    sonucSayaci.textContent = `Eşleşen içerik sayısı: ${eslesenKayitlar.length}`;
    bosSonucMesaji.hidden = eslesenKayitlar.length > 0;
}

/**
 * Icerikler sayfasi acildiginda API'den verileri bir kez ceker ve olay dinleyicilerini kurar.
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
        kartlariCiz(listeKapsayici, [...kayitlar].reverse());
    } catch (hata) {
        console.error(hata);
    }
}

/**
 * Ekle sayfasindaki form gonderimini yonetir ve yeni kaydi API uzerinden veritabanina yazar.
 */
function ekleSayfasiniBaslat() {
    const form = document.getElementById("icerik-ekle-formu");
    const mesajKutusu = document.getElementById("form-mesaji");
    const baslikInput = document.getElementById("baslik-input");
    const bilgiInput = document.getElementById("bilgi-input");
    const aciklamaInput = document.getElementById("aciklama-input");

    if (!form || !mesajKutusu || !baslikInput || !bilgiInput || !aciklamaInput) {
        return;
    }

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
