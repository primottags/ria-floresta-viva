"""Índice município -> biomas, para quem não sabe em que bioma mora ("Não sabe? Digite seu município").

Usa a mesma planilha e a mesma regra de montar_tabela_brasil.py: o município entra nos biomas onde está
pelo menos 10% da área dele em 2025, do maior para o menor. Grava public/dados/municipios-biomas.json:

    {"m": [["Corumbá", 5003207, ["pantanal"]], ["Cáceres", 5102504, ["pantanal", "amazonia", "cerrado"]], ...]}

    python gerar_indice_biomas.py <arquivo .zip ou .pkl> <arquivo de saída>
"""
import json, sys
from montar_tabela_brasil import BIOMAS, MIN_PCT, ler
import re

def main(entrada, saida):
    df = ler(entrada)
    ano = sorted(c for c in df.columns if re.fullmatch(r"y?\d{4}", str(c)))[-1]
    df[ano] = df[ano].fillna(0); df["geocode"] = df["geocode"].astype(int)
    chaves = ["geocode", "municipality"]
    por_bioma = df.groupby(chaves + ["biome"])[ano].sum().unstack(fill_value=0)
    total = por_bioma.sum(axis=1); por_bioma = por_bioma[total > 0]; total = total[total > 0]
    slug = {nome: s for s, (nome, _) in BIOMAS.items()}
    m = []
    for (cod, nome), linha in por_bioma.iterrows():
        pct = (100 * linha / total[(cod, nome)]).sort_values(ascending=False)
        bs = [slug[b] for b, v in pct.items() if v >= MIN_PCT and b in slug]
        if bs and cod not in (4300001, 4300002):  # Lagoa dos Patos e Lagoa Mirim não são municípios
            m.append([nome, int(cod), bs])
    m.sort(key=lambda r: r[0].lower())
    open(saida, "w", encoding="utf-8").write(json.dumps({"m": m}, ensure_ascii=False, separators=(",", ":")))
    print(len(m), "municípios")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
