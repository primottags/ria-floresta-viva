"""
Texturas do chute para cada bioma: um recorte Landsat de paisagem nativa e um de paisagem
convertida (pasto, lavoura). Não representam nenhum município, só dão "cara" de satélite ao terreno.

Grava <bioma>-nativa.jpg e <bioma>-convertida.jpg (os ESCOLHIDOS) e, para conferência, cand-*.jpg.
Para cada candidato, imprime a fração nativa do recorte pelo MapBiomas (Coleção 11, 2025),
para conferir que o nativo é quase todo nativo e o convertido quase todo convertido.

    python gerar_texturas.py --projeto SEU-PROJETO --saida ../../public/texturas
"""
import argparse, io, pathlib

import ee
import requests
from PIL import Image

ASSET = "projects/mapbiomas-public/assets/brazil/lulc/collection11/mapbiomas_brazil_collection11_coverage_v3"
NATIVA = [3, 4, 5, 6, 7, 49, 10, 11, 12, 29, 32, 50, 77, 84]
LADO = 440          # pixels do recorte
METROS = 6600       # meio lado do recorte (13,2 km, perto de 30 m por pixel)
VIS = {"min": 0, "max": 0.13, "gamma": 1.3}
# bioma: (meses secos, [(nome, lon, lat, tipo)]). tipo: nativa ou convertida.
CANDIDATOS = {
    "mata-atlantica": ((6, 9), [("serra-do-mar", -45.15, -23.33, "nativa"), ("intervales", -48.35, -24.28, "nativa"),
                                ("ribeirao-preto", -47.95, -21.28, "convertida"), ("vale-paraiba", -45.55, -22.98, "convertida")]),
    "cerrado": ((6, 9), [("veadeiros", -47.70, -14.10, "nativa"), ("jalapao", -46.90, -10.40, "nativa"),
                         ("luis-eduardo", -45.85, -12.00, "convertida"), ("rio-verde", -50.95, -17.80, "convertida")]),
    "caatinga": ((8, 11), [("capivara", -42.55, -8.75, "nativa"), ("raso-catarina", -38.60, -9.70, "nativa"),
                           ("feira-santana", -39.30, -12.30, "convertida"), ("agreste-pe", -36.60, -8.90, "convertida")]),
    "pampa": ((12, 3), [("ibirapuita", -55.70, -30.40, "nativa"), ("quarai", -56.20, -30.20, "nativa"),
                        ("camaqua", -51.90, -30.90, "convertida"), ("sao-gabriel", -54.30, -30.40, "convertida")]),
    "pantanal": ((7, 10), [("pocone", -56.65, -17.20, "nativa"), ("nhecolandia", -56.30, -19.00, "nativa"),
                           ("miranda", -56.20, -20.10, "convertida"), ("sao-gabriel-oeste", -54.55, -19.35, "convertida")]),
}

# Recortes escolhidos depois de ver os candidatos (fração nativa pelo MapBiomas 2025 entre parênteses).
ESCOLHIDOS = {
    "mata-atlantica": ("intervales", "ribeirao-preto"),   # 97% / 9%
    "cerrado": ("jalapao", "rio-verde"),                  # 99% / 13%
    "caatinga": ("capivara", "feira-santana"),            # 100% / 15%
    "pampa": ("ibirapuita", "camaqua"),                   # 99% / 32%
    "pantanal": ("nhecolandia", "sao-gabriel-oeste"),     # 94% / 7%
}


# Texturas por tipo de vegetação ou de uso (o chute usa a do tipo mais comum no município).
# tipo: (meses secos, classes que o recorte deve ter, [(nome, lon, lat)]). O primeiro de cada lista é o
# escolhido até a conferência; ESCOLHIDOS_TIPOS troca quando outro candidato ficar melhor.
TIPOS = {
    "campo": ((6, 9), [12, 29, 50], [("canastra", -46.60, -20.20), ("veadeiros", -47.75, -14.05), ("cima-da-serra", -50.15, -29.05)]),
    "mangue": ((6, 9), [5, 32], [("braganca", -46.65, -0.92), ("raposa", -44.10, -2.42), ("caravelas", -39.22, -17.72)]),
    "alagado": ((7, 10), [11], [("pocone", -56.65, -17.20), ("marajo", -49.30, -0.95), ("taim", -52.55, -32.60)]),
    "silvicultura": ((6, 9), [9], [("tres-lagoas", -52.30, -20.90), ("telemaco", -50.55, -24.25), ("aracruz", -40.25, -19.75)]),
    "urbano": ((6, 9), [24], [("sao-paulo", -46.52, -23.56), ("belo-horizonte", -43.95, -19.92), ("fortaleza", -38.54, -3.77)]),
    "pasto": ((6, 9), [15], [("paranaiba", -51.20, -19.70), ("sao-miguel-araguaia", -50.20, -13.30), ("itapetinga", -40.25, -15.25)]),
    "mosaico": ((6, 9), [21], [("sul-de-minas", -45.90, -21.60), ("agreste-pe", -36.60, -8.90), ("serrana-es", -40.90, -20.10)]),
}
ESCOLHIDOS_TIPOS = {  # fração da classe no recorte (MapBiomas 2025) entre parênteses
    "campo": "canastra",            # 47%, o resto é campo rupestre e afloramento
    "mangue": "braganca",           # 64%
    "alagado": "marajo",            # 76%
    "silvicultura": "tres-lagoas",  # 62%, talhões de eucalipto bem visíveis
    "urbano": "sao-paulo",          # 96%
    "pasto": "sao-miguel-araguaia", # 76% (na Mata Atlântica e no Pampa a página usa itapetinga, 83%, copiado como tipo-pasto-verde.jpg)
    "mosaico": "sul-de-minas",      # 11% pelo MapBiomas, mas é o que mais parece roça e sítio
}


def preparar(img, bandas):
    qa = img.select("QA_PIXEL")
    limpo = qa.bitwiseAnd(0b11010).eq(0)
    return img.select(bandas, ["r", "g", "b"]).multiply(0.0000275).add(-0.2).updateMask(limpo)


def foto(regiao, meses):
    m0, m1 = meses
    filtro = ee.Filter.calendarRange(m0, m1, "month") if m0 <= m1 else ee.Filter.Or(
        ee.Filter.calendarRange(m0, 12, "month"), ee.Filter.calendarRange(1, m1, "month"))
    novas = ["SR_B4", "SR_B3", "SR_B2"]
    c = (ee.ImageCollection("LANDSAT/LC08/C02/T1_L2").merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
         .filterBounds(regiao).filterDate("2023-01-01", "2025-12-31").filter(filtro)
         .map(lambda i: preparar(i, novas)))
    return c.median().visualize(bands=["r", "g", "b"], **VIS)


def recorte(regiao, meses):
    url = foto(regiao, meses).getThumbURL({"dimensions": LADO, "region": regiao, "format": "png"})
    return Image.open(io.BytesIO(requests.get(url, timeout=300).content)).convert("RGB").resize((LADO, LADO))


def rodar_tipos(saida, candidatos=None):
    """Grava tipo-<tipo>.jpg e, se candidatos for uma pasta, os candidatos com a fração da classe no nome."""
    saida = pathlib.Path(saida); saida.mkdir(parents=True, exist_ok=True)
    mapa = ee.Image(ASSET).select("classification_2025")
    for tipo, (meses, classes, lista) in TIPOS.items():
        alvo = mapa.remap(classes, [1] * len(classes), 0)
        escolhido = ESCOLHIDOS_TIPOS.get(tipo, lista[0][0])
        for nome, lon, lat in lista:
            if nome != escolhido and not candidatos:
                continue
            regiao = ee.Geometry.Point([lon, lat]).buffer(METROS).bounds()
            frac = round(100 * list(alvo.reduceRegion(ee.Reducer.mean(), regiao, 30, maxPixels=1e9).getInfo().values())[0])
            img = recorte(regiao, meses)
            print(f"tipo {tipo} {nome}: {frac}% da classe", flush=True)
            if candidatos:
                pasta = pathlib.Path(candidatos); pasta.mkdir(parents=True, exist_ok=True)
                img.save(pasta / f"{tipo}-{nome}-{frac}.jpg", "JPEG", quality=82, optimize=True)
            if nome == escolhido:
                img.save(saida / f"tipo-{tipo}.jpg", "JPEG", quality=82, optimize=True)


def rodar(saida, projeto=None):
    if projeto:
        ee.Initialize(project=projeto)
    saida = pathlib.Path(saida); saida.mkdir(parents=True, exist_ok=True)
    mapa = ee.Image(ASSET).select("classification_2025")
    nativo = mapa.remap(NATIVA, [1] * len(NATIVA), 0)
    for bioma, (meses, lista) in CANDIDATOS.items():
        for nome, lon, lat, tipo in lista:
            regiao = ee.Geometry.Point([lon, lat]).buffer(METROS).bounds()
            frac = nativo.reduceRegion(ee.Reducer.mean(), regiao, 30, maxPixels=1e9).getInfo()
            url = foto(regiao, meses).getThumbURL({"dimensions": LADO, "region": regiao, "format": "png"})
            img = Image.open(io.BytesIO(requests.get(url, timeout=300).content)).convert("RGB")
            arq = saida / f"cand-{bioma}-{tipo}-{nome}.jpg"
            img.resize((LADO, LADO)).save(arq, "JPEG", quality=82, optimize=True)
            print(f"{arq.name}: {round(100 * list(frac.values())[0])}% nativo", flush=True)
            if nome in ESCOLHIDOS[bioma]:
                img.resize((LADO, LADO)).save(saida / f"{bioma}-{tipo}.jpg", "JPEG", quality=82, optimize=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--projeto", required=True)
    p.add_argument("--saida", default="../../public/texturas")
    a = p.parse_args()
    rodar(a.saida, a.projeto)
