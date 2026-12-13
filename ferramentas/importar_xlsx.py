#!/usr/bin/env python3
"""
Converte uma planilha no formato "Ficha Aug" (.xlsx) em um JSON de Ator do Foundry
(sistema lotm), pronto para ser criado com Actor.create().

Uso:
    python3 importar_xlsx.py Ficha.xlsx > personagem.json

Requer: pip install openpyxl
"""
import html
import json
import re
import sys
from openpyxl import load_workbook

ATRIBUTOS = {"FOR": "for", "DES": "des", "CON": "con", "INT": "int", "SAB": "sab", "CAR": "car"}
LINHA_PRIMEIRA_PERICIA, LINHA_ULTIMA_PERICIA = 10, 49
ACENTOS = {"C (Mistico)": "C (Místico)", "C (Politico)": "C (Político)"}


def mod_atributo(valor):
    return int((valor - 10) / 2)  # trunca em direção a zero, como o QUOTIENT do Excel


def para_html(texto):
    """Texto simples (com quebras de linha) -> HTML com parágrafos."""
    if texto is None or str(texto).strip() == "":
        return ""
    paragrafos = re.split(r"\n\s*\n", str(texto).strip())
    return "".join("<p>" + html.escape(p).replace("\n", "<br>") + "</p>" for p in paragrafos)


def inteiro(valor, padrao=0):
    try:
        return int(round(float(valor)))
    except (TypeError, ValueError):
        return padrao


def converter(caminho):
    wb_valores = load_workbook(caminho, data_only=True)
    wb_formulas = load_workbook(caminho)
    v = wb_valores.worksheets[0]
    f = wb_formulas.worksheets[0]

    atributos = {}
    for linha, sigla in [(7, "FOR"), (9, "DES"), (11, "CON"), (13, "INT"), (15, "SAB"), (17, "CAR")]:
        atributos[ATRIBUTOS[sigla]] = {"value": inteiro(v.cell(linha, 2).value, 10)}
    mods = {k: mod_atributo(a["value"]) for k, a in atributos.items()}

    pericias = []
    for linha in range(LINHA_PRIMEIRA_PERICIA, LINHA_ULTIMA_PERICIA + 1):
        nome = v.cell(linha, 5).value
        if not nome or not str(nome).strip():
            continue
        nome = re.sub(r"\s+", " ", str(nome).strip())
        nome = ACENTOS.get(nome, nome)
        chave = ATRIBUTOS.get(str(v.cell(linha, 8).value).strip().upper(), "nenhum")
        mod_atr = mods.get(chave, 0)

        # KS Value: fórmula = só o atributo; número digitado = atributo + bônus manual
        ks_formula = f.cell(linha, 9).value
        if isinstance(ks_formula, str) and ks_formula.startswith("="):
            bonus = 0
        else:
            bonus = inteiro(v.cell(linha, 9).value) - mod_atr

        tipo = "core" if str(v.cell(linha, 11).value).strip().upper() == "CORE" else "secundaria"
        formula_mod = f.cell(linha, 15).value
        # Esquiva: a fórmula soma um 10 literal ("...,10+I32+M32"); "I10+M10" não conta
        base = 10 if isinstance(formula_mod, str) and re.search(r"(?<![A-Za-z0-9])10\+", formula_mod.replace(" ", "")) else 0

        pericias.append({
            "name": nome,
            "type": "pericia",
            "sort": len(pericias) * 100 + 100,
            "system": {
                "atributo": chave,
                "tipo": tipo,
                "pontos": inteiro(v.cell(linha, 12).value),
                "bonus": bonus,
                "base": base,
                "descricao": "",
            },
        })

    return {
        "name": str(v["B3"].value or "Personagem").strip(),
        "type": "personagem",
        "system": {
            "profissao": str(v["F3"].value or "").strip(),
            "idade": inteiro(v["B5"].value),
            "nivel": max(1, inteiro(v["S4"].value, 1)),
            "inspiracao": inteiro(v["F5"].value),
            "vida": {"value": inteiro(v["K4"].value), "max": inteiro(v["L4"].value)},
            "espiritualidade": {"value": inteiro(v["O4"].value), "max": inteiro(v["P4"].value)},
            "sanidade": inteiro(v["Q8"].value),
            "atributos": atributos,
            "status": str(v["Q12"].value or "").strip(),
            "idiomas": str(v["Q17"].value or "").strip(),
            "carteira": {
                "libras": inteiro(v["B23"].value),
                "xelins": inteiro(v["B25"].value),
                "cents": inteiro(v["B27"].value),
            },
            "propriedades": para_html(v["A31"].value),
            "inventario": para_html(v["Q22"].value),
            "background": para_html(v["A54"].value),
            "poderes": para_html(v["E54"].value),
            "anotacoes": para_html(v["E83"].value),
            "lixeira": para_html(v["R83"].value),
            "receitas": para_html(v["E110"].value),
        },
        "items": pericias,
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    json.dump(converter(sys.argv[1]), sys.stdout, ensure_ascii=False, indent=2)
