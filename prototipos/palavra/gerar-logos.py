"""Gera as 3 propostas de capa do Letras em SVG puro.

Uso:   python prototipos/palavra/gerar-logos.py
Saída: docs/jogos/palavra-logos/logo-N-<nome>-{simbolo,completo}.svg

Só entram as peças do próprio jogo: peça cheia, anel e a barra que nasce quando elas se juntam.
Nada depende de fonte instalada: as letras são contornos da Nunito 900 (OFL), a mesma do jogo.
"""
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.normpath(os.path.join(AQUI, "..", "..", "docs", "jogos", "palavra-logos"))

AZUL = "#2237FF"
BRANCO = "#FFFFFF"

# Malha comum: peças de 108 a cada 122, começando em 134. Três delas ocupam o ícone de 512, centradas.
PECA, PASSO, INICIO, RAIO = 108, 122, 134, 114

# Nunito 900, caixa alta de 705 unidades: (esquerda, direita, contorno)
LETRAS = {
    "L": (64.2, 570.8,
          "M157.3 0Q112.9 0 88.6 -24.5Q64.2 -49 64.2 -93.5V-613Q64.2 -658.4 88.1 -682.2Q111.9 -706.1 156.3 "
          "-706.1Q200.7 -706.1 224.3 -682.2Q247.8 -658.4 247.8 -613V-153.1H492.4Q530.3 -153.1 550.5 -133.3"
          "Q570.8 -113.6 570.8 -76.7Q570.8 -39.9 550.5 -19.9Q530.3 0 492.4 0Z"),
    "E": (64.2, 571.2,
          "M159.7 0Q113.3 0 88.8 -24.5Q64.2 -49 64.2 -95.5V-609.5Q64.2 -656 88.8 -680.5Q113.3 -705 159.7 "
          "-705H499.4Q534.7 -705 553 -686.9Q571.2 -668.8 571.2 -634.6Q571.2 -600 553 -581.7Q534.7 -563.4"
          " 499.4 -563.4H239.6V-428.8H476.8Q512.4 -428.8 530.5 -410.7Q548.6 -392.6 548.6 -358Q548.6 -323.4"
          " 530.5 -305.3Q512.4 -287.2 476.8 -287.2H239.6V-141.6H499.4Q534.7 -141.6 553 -123.5Q571.2 -105.4"
          " 571.2 -70.8Q571.2 -36.2 553 -18.1Q534.7 0 499.4 0Z"),
    "T": (-3.0, 647.3,
          "M322.5 9.3Q278.1 9.3 254.2 -15.2Q230.4 -39.8 230.4 -84.2V-555.2H73.1Q36.2 -555.2 16.6 -574.8Q-3 "
          "-594.4 -3 -630.3Q-3 -666.5 16.6 -685.8Q36.2 -705 73.1 -705H571.3Q608.1 -705 627.7 -685.8Q647.3 "
          "-666.5 647.3 -630.3Q647.3 -594.4 627.7 -574.8Q608.1 -555.2 571.3 -555.2H414V-84.2Q414 -39.8"
          " 390.9 -15.2Q367.9 9.3 322.5 9.3Z"),
    "R": (64.2, 654.9,
          "M156.3 9.3Q111.9 9.3 88.1 -15.2Q64.2 -39.8 64.2 -84.2V-611.9Q64.2 -657.3 88.6 -681.2Q112.9 -705"
          " 157.3 -705H403.4Q523.3 -705 588.5 -646.3Q653.7 -587.6 653.7 -484.4Q653.7 -416.9 624.3 -367.6"
          "Q594.8 -318.4 539.2 -291.8Q483.6 -265.2 403.4 -265.2L411.2 -282.8H459.5Q502.4 -282.8 535.1 "
          "-262.4Q567.9 -242.1 590.2 -200.4L639.7 -109.9Q656.2 -80.6 654.8 -53.3Q653.5 -25.9 633.5 -8.3"
          "Q613.4 9.3 573.6 9.3Q535.1 9.3 510.5 -6.7Q485.8 -22.7 467 -56.9L375.6 -224.4Q364 -246.2 345.6 "
          "-254.5Q327.1 -262.8 303.2 -262.8H247.8V-84.2Q247.8 -39.8 224.8 -15.2Q201.7 9.3 156.3 9.3ZM247.8 "
          "-393H369.9Q423 -393 450.8 -414.1Q478.7 -435.3 478.7 -478.9Q478.7 -521.5 450.8 -542.6Q423 -563.8"
          " 369.9 -563.8H247.8Z"),
    "A": (17.4, 747.2,
          "M97.4 9.3Q65.7 9.3 44.9 -5.6Q24 -20.4 18.7 -45.9Q13.5 -71.4 28 -103.4L277.3 -639.2Q295.4 -678.4"
          " 321.6 -696.3Q347.7 -714.3 381.9 -714.3Q415.8 -714.3 441.6 -696.3Q467.5 -678.4 485.6 -639.2"
          "L735.3 -103.4Q750.7 -70.8 746.1 -45.1Q741.5 -19.4 721.5 -5.1Q701.4 9.3 670.7 9.3Q631.3 9.3 609.7"
          " -9Q588.1 -27.3 571 -67.4L516.9 -193.5L587.5 -142.6H175L245.7 -193.5L191.9 -67.4Q174.4 -26.9"
          " 155.3 -8.8Q136.2 9.3 97.4 9.3ZM379.9 -513 264.2 -236.2 235.7 -284.2H526.9L498.7 -236.2L381.9 "
          "-513Z"),
    "S": (43.5, 624.8,
          "M326.4 11.3Q286.2 11.3 242.9 5.4Q199.5 -0.4 160.2 -11.4Q120.9 -22.3 89.9 -37.2Q62.9 -49.9 52.1 "
          "-71.7Q41.3 -93.4 44.1 -117.3Q46.9 -141.1 60.9 -159.7Q74.9 -178.3 97.9 -184.8Q121 -191.3 149.5 "
          "-178Q187.8 -159.7 235.8 -149.6Q283.9 -139.5 326.4 -139.5Q392 -139.5 418.4 -157.4Q444.8 -175.3"
          " 444.8 -201.3Q444.8 -224.2 426.3 -238.1Q407.9 -252 360.6 -261.8L244.2 -286.8Q147.9 -307.4 101.1 "
          "-357.1Q54.3 -406.9 54.3 -486.1Q54.3 -538.3 75.8 -580.6Q97.4 -622.8 136.8 -653.1Q176.2 -683.4"
          " 230.8 -699.8Q285.5 -716.3 352.2 -716.3Q403.9 -716.3 457.3 -704.5Q510.7 -692.7 550.5 -670Q573.5 "
          "-657.8 583.5 -636.7Q593.4 -615.6 591.1 -593.3Q588.7 -571.1 575.5 -554.1Q562.2 -537 539.7 -531.5"
          "Q517.1 -526 485.9 -538.6Q456.6 -552 420.5 -558.7Q384.4 -565.5 350 -565.5Q312.9 -565.5 286.9 "
          "-556.6Q261 -547.8 247.6 -532Q234.3 -516.1 234.3 -495Q234.3 -473.7 251.9 -459.2Q269.5 -444.7 316 "
          "-435.3L432 -410.3Q529.1 -389.3 577 -341.2Q624.8 -293 624.8 -216Q624.8 -164.2 603.7 -122.3Q582.6 "
          "-80.5 543.6 -50.6Q504.5 -20.6 449.7 -4.7Q394.9 11.3 326.4 11.3Z"),
}


def n(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def letra(c, cx, cy, altura, cor):
    """Letra centrada em (cx, cy)."""
    x0, x1, d = LETRAS[c]
    s = altura / 705
    return f'<path transform="translate({n(cx - (x0 + x1) / 2 * s)} {n(cy + altura / 2)}) scale({s:.4f})" fill="{cor}" d="{d}"/>'


def anel(cx, cy, traco=21, cor=BRANCO, peca=PECA):
    return f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n((peca - traco) / 2)}" fill="none" stroke="{cor}" stroke-width="{traco}"/>'


def barra(d, cor=BRANCO, peca=PECA):
    """Peças fundidas: um traço grosso de pontas redondas."""
    return f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="{peca}" stroke-linecap="round" stroke-linejoin="round"/>'


def fundo(w, h, rx=RAIO):
    return f'<rect width="{n(w)}" height="{n(h)}" rx="{n(rx)}" fill="{AZUL}"/>'


def gravar(nome, w, h, *partes):
    corpo = "\n  ".join(partes)
    with open(os.path.join(SAIDA, nome + ".svg"), "w", encoding="utf-8", newline="\n") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}" width="{n(w)}" height="{n(h)}" role="img">\n'
                f"  <title>Letras</title>\n  {corpo}\n</svg>\n")


def coluna(i):
    return INICIO + i * PASSO


def l_de_pecas():
    """1. O L de cinco peças: quatro já fundidas, a última ainda em anel. No completo, o pé do L é a palavra."""
    gravar("logo-1-l-de-pecas-simbolo", 512, 512, fundo(512, 512),
           barra(f"M{INICIO} {INICIO}V{coluna(2)}H{coluna(1)}"), anel(coluna(2), coluna(2)))
    topo, pe = INICIO, coluna(1)
    gravar("logo-1-l-de-pecas-completo", coluna(5) + INICIO, pe + INICIO, fundo(coluna(5) + INICIO, pe + INICIO),
           barra(f"M{INICIO} {topo}V{pe}H{coluna(4)}"), anel(coluna(5), pe, 15),
           *[letra(c, coluna(i + 1) - (4 if c == "A" else 0), pe, 64, AZUL) for i, c in enumerate("ETRA")],
           letra("S", coluna(5), pe, 54, BRANCO))


def barra_que_continua():
    """2. A primeira letra numa barra que segue para fora do ícone. No completo, a barra inteira, como na vitória."""
    gravar("logo-2-barra-simbolo", 512, 512,
           f'<clipPath id="i"><rect width="512" height="512" rx="{RAIO}"/></clipPath>', fundo(512, 512),
           f'<g clip-path="url(#i)">{barra("M226 256H700", peca=300)}</g>', letra("L", 244, 256, 192, AZUL))
    passo, alto = 190, 224
    gravar("logo-2-barra-completo", alto + 5 * passo + 40, alto, fundo(alto + 5 * passo + 40, alto, alto / 2),
           *[letra(c, alto / 2 + 20 + i * passo, alto / 2, 124, BRANCO) for i, c in enumerate("LETRAS")])


def tentativas():
    """3. Três tentativas: um anel, duas peças juntas, três. São 6 peças, e LETRAS tem 6 letras."""
    pecas = [anel(coluna(0), coluna(0)), barra(f"M{INICIO} {coluna(1)}H{coluna(1)}"), barra(f"M{INICIO} {coluna(2)}H{coluna(2)}")]
    gravar("logo-3-tentativas-simbolo", 512, 512, fundo(512, 512), *pecas)
    onde = [("L", 0, 0), ("E", 0, 1), ("T", 1, 1), ("R", 0, 2), ("A", 1, 2), ("S", 2, 2)]
    gravar("logo-3-tentativas-completo", 512, 512, fundo(512, 512), anel(coluna(0), coluna(0), 15), *pecas[1:],
           *[letra(c, coluna(x), coluna(y), 54 if c == "L" else 64, BRANCO if c == "L" else AZUL) for c, x, y in onde])


if __name__ == "__main__":
    os.makedirs(SAIDA, exist_ok=True)
    l_de_pecas()
    barra_que_continua()
    tentativas()
    print("6 arquivos em", SAIDA)
