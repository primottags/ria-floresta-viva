"""
Gera, de uma vez, as imagens dos outros biomas: texturas do chute, mapas por ano e fotos Landsat.
Feito para rodar no GitHub Actions (.github/workflows/imagens-biomas.yml) com uma conta de serviço
do Earth Engine, mas também roda em qualquer computador:

    python pesquisa/gerar_imagens_brasil.py --chave chave.json   # ou --projeto, com login pessoal

Pula o que já existe em public/, então pode rodar de novo para completar falhas.
"""
import argparse, json, pathlib, sys

import ee

RAIZ = pathlib.Path(__file__).resolve().parents[1]
sys.path[:0] = [str(RAIZ / "pesquisa" / "mapas"), str(RAIZ / "pesquisa" / "fotos"), str(RAIZ / "pesquisa" / "dados")]
import gerar_fotos, gerar_mapas_brasil, gerar_texturas, gerar_tipologias  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("--chave", help="arquivo JSON da conta de serviço, ou adc para usar as credenciais do ambiente")
p.add_argument("--projeto", default="prisma-dados-495316")
p.add_argument("--so", choices=["texturas", "tipos", "tipologias", "mapas", "fotos"], nargs="*")
a = p.parse_args()

if a.chave == "adc":
    # Credenciais do ambiente (no GitHub Actions, vêm da federação de identidade, sem chave guardada).
    import google.auth
    cred, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/earthengine", "https://www.googleapis.com/auth/cloud-platform"])
    ee.Initialize(cred, project=a.projeto)
elif a.chave:
    info = json.loads(pathlib.Path(a.chave).read_text())
    ee.Initialize(ee.ServiceAccountCredentials(info["client_email"], a.chave), project=info.get("project_id", a.projeto))
else:
    ee.Initialize(project=a.projeto)

pub = RAIZ / "public"
etapas = a.so or ["texturas", "tipos", "tipologias", "mapas", "fotos"]
if "tipos" in etapas:
    # Texturas por tipo de vegetação/uso; os candidatos ficam em pesquisa/fotos/candidatos para conferência.
    gerar_texturas.rodar_tipos(pub / "texturas", RAIZ / "pesquisa" / "fotos" / "candidatos")
if "tipologias" in etapas and not (pub / "dados" / "tipologias.json").exists():
    gerar_tipologias.rodar(pub / "dados" / "tipologias.json")
if "texturas" in etapas:
    gerar_texturas.rodar(pub / "texturas")
    for f in (pub / "texturas").glob("cand-*.jpg"):
        f.unlink()  # candidatos só servem para conferir
if "mapas" in etapas:
    falhas = gerar_mapas_brasil.rodar(pub / "dados", pub, dimensao=200, paralelo=4)
    if falhas:
        gerar_mapas_brasil.rodar(pub / "dados", pub, dimensao=200, paralelo=3)
if "fotos" in etapas:
    dados = {b: json.loads((pub / "dados" / f"{b}.json").read_text(encoding="utf-8")) for b in gerar_mapas_brasil.BIOMAS}
    amaz = {m[1] for m in dados["amazonia"]["m"]}
    cods = sorted({m[1] for b, d in dados.items() if b != "amazonia" for m in d["m"]} - amaz)
    if gerar_fotos.rodar(cods, pub / "fotos", 160, 4):
        gerar_fotos.rodar(cods, pub / "fotos", 160, 3)
