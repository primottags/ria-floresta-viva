"""
Tipo de vegetação nativa e tipo de uso que mais aparecem em cada município, para o terreno do chute
ficar parecido com o lugar (campo no Pampa, mangue no litoral, eucalipto, lavoura, cidade...).

Lê o MapBiomas Coleção 11 e a malha municipal do IBGE (por estado) e grava public/dados/tipologias.json:

    {"ANOS": [1985, 2000, 2015, 2025], "<cod>": ["campo", ["pasto", "pasto", "lavoura", "lavoura"]], ...}

O primeiro item é a vegetação nativa mais comum (somando os quatro anos); a lista é o uso mais comum
em cada ano (nulo se quase não houver uso). A página escolhe o ano mais perto do ano da lembrança.

    python gerar_tipologias.py --projeto SEU-PROJETO --saida ../../public/dados/tipologias.json
"""
import argparse, json, pathlib, time

import ee
import requests

ASSET = "projects/mapbiomas-public/assets/brazil/lulc/collection11/mapbiomas_brazil_collection11_coverage_v3"
ANOS = [1985, 2000, 2015, 2025]
# Grupos de classes da legenda da Coleção 11.
NATIVOS = {
    "floresta": [3, 6, 49],
    "savana": [4],
    "mangue": [5, 32],
    "alagado": [11],
    "campo": [12, 29, 50],
}
USOS = {
    "pasto": [15],
    "lavoura": [18, 19, 20, 35, 36, 39, 40, 41, 46, 47, 48, 62],
    "silvicultura": [9],
    "mosaico": [21],
    "urbano": [24],
}
UFS = [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 41, 42, 43, 50, 51, 52, 53]
MALHA = "https://servicodados.ibge.gov.br/api/v3/malhas/estados/{uf}?intrarregiao=municipio&formato=application/vnd.geo%2Bjson&qualidade=minima"


def malha(uf):
    for t in range(4):
        try:
            r = requests.get(MALHA.format(uf=uf), timeout=120); r.raise_for_status()
            return r.json()["features"]
        except Exception:
            if t == 3:
                raise
            time.sleep(5 * (t + 1))


def imagem():
    """Uma banda por ano com o código do grupo: 1..5 nativos, 11..15 usos, 0 o resto."""
    mapa = ee.Image(ASSET)
    de, para = [], []
    for i, cls in enumerate(NATIVOS.values(), start=1):
        de += cls; para += [i] * len(cls)
    for i, cls in enumerate(USOS.values(), start=11):
        de += cls; para += [i] * len(cls)
    return ee.Image.cat([mapa.select(f"classification_{a}").remap(de, para, 0).rename(f"a{a}") for a in ANOS])


def rodar(saida, projeto=None, escala=150):
    if projeto:
        ee.Initialize(project=projeto)
    saida = pathlib.Path(saida)
    nomes_nat = list(NATIVOS); nomes_uso = list(USOS)
    img = imagem()
    out = {"ANOS": ANOS}
    for uf in UFS:
        feats = malha(uf)
        fc = ee.FeatureCollection([ee.Feature(ee.Geometry(f["geometry"]), {"cod": int(f["properties"]["codarea"])}) for f in feats])
        for t in range(4):
            try:
                res = img.reduceRegions(fc, ee.Reducer.frequencyHistogram(), escala, tileScale=4).getInfo()["features"]
                break
            except Exception as e:
                print(f"UF {uf}: tentativa {t + 1} falhou ({e})", flush=True)
                if t == 3:
                    raise
                time.sleep(20 * (t + 1))
        for f in res:
            p = f["properties"]; hist = {a: {int(float(k)): v for k, v in (p.get(f"a{a}") or {}).items()} for a in ANOS}
            nat = [sum(hist[a].get(i, 0) for a in ANOS) for i in range(1, 6)]
            tipo_nat = nomes_nat[nat.index(max(nat))] if max(nat) > 0 else None
            usos = []
            for a in ANOS:
                u = [hist[a].get(i, 0) for i in range(11, 16)]; tot = sum(hist[a].values()) or 1
                usos.append(nomes_uso[u.index(max(u))] if max(u) / tot >= 0.02 else None)
            out[str(p["cod"])] = [tipo_nat, usos]
        print(f"UF {uf}: {len(res)} municípios", flush=True)
    saida.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Pronto: {len(out) - 1} municípios em {saida}", flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--projeto", required=True)
    p.add_argument("--saida", default="../../public/dados/tipologias.json")
    a = p.parse_args()
    rodar(a.saida, a.projeto)
