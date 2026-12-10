"""SubTrack - Dijital Abonelik ve Bulut Gider Rehberi Web Uygulamasi."""

from contextlib import closing
import json
import os
from pathlib import Path
import re
import sqlite3
from typing import Any
from urllib import error as url_error
from urllib import request as url_request

from flask import Flask, g, jsonify, render_template, request

from seed import BASLANGIC_ICERIKLERI

VARSAYILAN_API_SERVISI = "http://127.0.0.1:5001/api/abonelikler"
MAKSIMUM_BASLIK_UZUNLUGU = 200
FIYAT_DESENI = re.compile(r"(\d+)\s*(?:₺|TL|tl)")


def baglanti_ac(veritabani_yolu: str) -> sqlite3.Connection:
    """Yerel SQLite veritabanina baglanti acar."""
    yol = Path(veritabani_yolu)
    yol.parent.mkdir(parents=True, exist_ok=True)
    baglanti = sqlite3.connect(str(yol))
    baglanti.row_factory = sqlite3.Row
    return baglanti


def get_db(app: Flask) -> sqlite3.Connection:
    """Aktif istek suresince SQLite baglantisini dondurur."""
    if "db" not in g:
        g.db = baglanti_ac(app.config["DATABASE"])
    return g.db


def close_db(hata: BaseException | None = None) -> None:  # noqa: ARG001
    """Istek sonunda acik SQLite baglantisini kapatir."""
    veritabani = g.pop("db", None)
    if veritabani is not None:
        veritabani.close()


def yerel_sema_hazirla(app: Flask) -> None:
    """schema.sql dosyasini calistirir; tablo bossa baslangic kayitlarini yukler."""
    sema_yolu = Path(app.root_path) / "schema.sql"
    sema_sql = sema_yolu.read_text(encoding="utf-8")
    with closing(baglanti_ac(app.config["DATABASE"])) as baglanti:
        baglanti.executescript(sema_sql)
        adet = baglanti.execute("SELECT COUNT(*) FROM icerik").fetchone()[0]
        if adet == 0 and not app.config.get("TESTING", False):
            baglanti.executemany(
                "INSERT INTO icerik (baslik, aciklama, bilgi) VALUES (?, ?, ?)",
                BASLANGIC_ICERIKLERI,
            )
        baglanti.commit()


def satir_sozluge_cevir(satir: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    """SQLite satirini veya API yanitini ortak icerik sozlugune donusturur."""
    return {
        "id": satir["id"],
        "baslik": satir["baslik"],
        "aciklama": satir["aciklama"],
        "bilgi": satir["bilgi"] or "",
        "olusturma": satir["olusturma"],
    }


def katalog_ozeti_hesapla(kayitlar: list[dict[str, Any]]) -> dict[str, int]:
    """Ana sayfa gostergeleri icin toplam aylik tutar ve ogrenci avantaji sayisini hesaplar."""
    toplam_aylik = 0
    avantajli_sayisi = 0

    for kayit in kayitlar:
        bilgi = str(kayit.get("bilgi") or "")
        aciklama = str(kayit.get("aciklama") or "")
        baslik = str(kayit.get("baslik") or "")
        birlesik = f"{baslik} {bilgi} {aciklama}".lower()

        eslesme = FIYAT_DESENI.search(bilgi)
        if eslesme:
            toplam_aylik += int(eslesme.group(1))

        if any(kelime in birlesik for kelime in ("öğrenci", "ogrenci", "ücretsiz", "ucretsiz", "eğitim", "akademik")):
            avantajli_sayisi += 1

    return {
        "toplam_aylik": toplam_aylik,
        "avantajli_sayisi": avantajli_sayisi,
    }


def yerel_icerikleri_oku(app: Flask) -> list[dict[str, Any]]:
    """Yerel SQLite (data/site.db) uzerindeki tum icerikleri dondurur."""
    veritabani = get_db(app)
    satirlar = veritabani.execute(
        "SELECT id, baslik, aciklama, bilgi, olusturma FROM icerik ORDER BY id ASC"
    ).fetchall()
    return [satir_sozluge_cevir(satir) for satir in satirlar]


def yerel_veritabanini_senkronla(app: Flask, kayitlar: list[dict[str, Any]]) -> None:
    """Harici API servisinden gelen guncel listeyi yerel SQLite ile esitler."""
    veritabani = get_db(app)
    veritabani.execute("DELETE FROM icerik")
    for kayit in kayitlar:
        veritabani.execute(
            """
            INSERT INTO icerik (id, baslik, aciklama, bilgi, olusturma)
            VALUES (?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))
            """,
            (
                kayit.get("id"),
                kayit.get("baslik", ""),
                kayit.get("aciklama", ""),
                kayit.get("bilgi", ""),
                kayit.get("olusturma"),
            ),
        )
    veritabani.commit()


def servis_istegi_gonder(
    api_url: str,
    yontem: str = "GET",
    veri: dict[str, Any] | None = None,
    zaman_asimi: float = 0.8,
) -> tuple[int, Any]:
    """Arka uc REST API servisine HTTP JSON istegi gonderir."""
    govde = None
    basliklar = {"Accept": "application/json"}
    if veri is not None:
        govde = json.dumps(veri, ensure_ascii=False).encode("utf-8")
        basliklar["Content-Type"] = "application/json; charset=utf-8"

    istek = url_request.Request(api_url, data=govde, headers=basliklar, method=yontem)
    try:
        with url_request.urlopen(istek, timeout=zaman_asimi) as yanit:
            metin = yanit.read().decode("utf-8")
            return yanit.status, json.loads(metin) if metin else None
    except url_error.HTTPError as http_hata:
        metin = http_hata.read().decode("utf-8")
        icerik = json.loads(metin) if metin else {"hata": "API isteği reddedildi."}
        return http_hata.code, icerik


def tum_icerikleri_getir(app: Flask) -> list[dict[str, Any]]:
    """Arka uc API servisi aktifse oradan okur ve yerel SQLite ile esitler; kapaliysa SQLite kullanir."""
    api_url = app.config.get("API_SERVIS_URL", "")
    if api_url:
        try:
            durum, yanit = servis_istegi_gonder(api_url, yontem="GET")
            if durum == 200 and isinstance(yanit, list):
                if len(yanit) == 0:
                    yerel_mevcut = yerel_icerikleri_oku(app)
                    for yerel in yerel_mevcut:
                        servis_istegi_gonder(
                            api_url,
                            yontem="POST",
                            veri={
                                "baslik": yerel["baslik"],
                                "aciklama": yerel["aciklama"],
                                "bilgi": yerel["bilgi"] or "Dijital Abonelik · Standart Plan",
                            },
                        )
                    if yerel_mevcut:
                        _, yanit = servis_istegi_gonder(api_url, yontem="GET")
                temiz_liste = [satir_sozluge_cevir(oge) for oge in yanit]
                yerel_veritabanini_senkronla(app, temiz_liste)
                return temiz_liste
        except (url_error.URLError, TimeoutError, OSError, ValueError):
            pass

    return yerel_icerikleri_oku(app)


def yeni_icerik_kaydet(
    app: Flask,
    baslik: str,
    aciklama: str,
    bilgi: str,
) -> dict[str, Any]:
    """Yeni abonelik kaydini API servisi ve yerel SQLite veritabanina kaydeder."""
    api_url = app.config.get("API_SERVIS_URL", "")
    api_bilgi = bilgi if bilgi else "Dijital Abonelik · Standart Plan"

    if api_url:
        try:
            durum, yanit = servis_istegi_gonder(
                api_url,
                yontem="POST",
                veri={
                    "baslik": baslik,
                    "aciklama": aciklama,
                    "bilgi": api_bilgi,
                },
            )
            if durum == 201 and isinstance(yanit, dict):
                kayit = satir_sozluge_cevir(yanit)
                veritabani = get_db(app)
                veritabani.execute(
                    """
                    INSERT OR REPLACE INTO icerik (id, baslik, aciklama, bilgi, olusturma)
                    VALUES (?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))
                    """,
                    (
                        kayit["id"],
                        kayit["baslik"],
                        kayit["aciklama"],
                        bilgi or api_bilgi,
                        kayit["olusturma"],
                    ),
                )
                veritabani.commit()
                kayit["bilgi"] = bilgi or api_bilgi
                return kayit
        except (url_error.URLError, TimeoutError, OSError, ValueError):
            pass

    veritabani = get_db(app)
    imlec = veritabani.execute(
        "INSERT INTO icerik (baslik, aciklama, bilgi) VALUES (?, ?, ?)",
        (baslik, aciklama, bilgi),
    )
    veritabani.commit()
    satir = veritabani.execute(
        "SELECT id, baslik, aciklama, bilgi, olusturma FROM icerik WHERE id = ?",
        (imlec.lastrowid,),
    ).fetchone()
    return satir_sozluge_cevir(satir)


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    """SubTrack Flask uygulamasini yapilandirir ve rotalari tanimlar."""
    app = Flask(__name__)
    app.json.ensure_ascii = False

    varsayilan_db = str(Path(app.root_path) / "data" / "site.db")
    app.config.from_mapping(
        DATABASE=os.environ.get("SUBTRACK_SITE_DB", varsayilan_db),
        API_SERVIS_URL=os.environ.get("SUBTRACK_API_URL", VARSAYILAN_API_SERVISI),
        TESTING=False,
    )

    if test_config is not None:
        app.config.update(test_config)

    app.teardown_appcontext(close_db)
    yerel_sema_hazirla(app)

    @app.get("/")
    def ana_sayfa():
        kayitlar = tum_icerikleri_getir(app)
        ozet = katalog_ozeti_hesapla(kayitlar)
        return render_template(
            "index.html",
            aktif_sayfa="ana_sayfa",
            icerik_sayisi=len(kayitlar),
            toplam_aylik=ozet["toplam_aylik"],
            avantajli_sayisi=ozet["avantajli_sayisi"],
            one_cikanlar=kayitlar[:3],
        )

    @app.get("/icerikler")
    def icerikler_sayfasi():
        return render_template("icerikler.html", aktif_sayfa="icerikler")

    @app.get("/ekle")
    def ekle_sayfasi():
        return render_template("ekle.html", aktif_sayfa="ekle")

    @app.get("/hakkinda")
    def hakkinda_sayfasi():
        return render_template("hakkinda.html", aktif_sayfa="hakkinda")

    @app.get("/api/icerikler")
    def api_icerikleri_getir():
        kayitlar = tum_icerikleri_getir(app)
        return jsonify(kayitlar), 200

    @app.post("/api/icerikler")
    def api_icerik_ekle():
        veri = request.get_json(silent=True)
        if not isinstance(veri, dict):
            return jsonify({"hata": "Geçerli bir JSON nesnesi gönderilmelidir."}), 400

        baslik = str(veri.get("baslik", "") if veri.get("baslik") is not None else "").strip()
        aciklama = str(
            veri.get("aciklama", "") if veri.get("aciklama") is not None else ""
        ).strip()
        bilgi = str(veri.get("bilgi", "") if veri.get("bilgi") is not None else "").strip()

        if not baslik:
            return jsonify({"hata": "Başlık alanı boş bırakılamaz."}), 400
        if len(baslik) > MAKSIMUM_BASLIK_UZUNLUGU:
            return (
                jsonify(
                    {
                        "hata": f"Başlık alanı en fazla {MAKSIMUM_BASLIK_UZUNLUGU} karakter olabilir."
                    }
                ),
                400,
            )
        if not aciklama:
            return jsonify({"hata": "Açıklama alanı boş bırakılamaz."}), 400

        yeni_kayit = yeni_icerik_kaydet(
            app,
            baslik=baslik,
            aciklama=aciklama,
            bilgi=bilgi or "Dijital Abonelik · Standart Plan",
        )
        return jsonify(yeni_kayit), 201

    return app


if __name__ == "__main__":
    uygulama = create_app()
    port = int(os.environ.get("PORT", 5000))
    uygulama.run(host="127.0.0.1", port=port, debug=False)
