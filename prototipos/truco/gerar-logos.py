"""Gera as 3 propostas de logo do Truco (identidade "Boteco") em SVG puro.

Uso:  python prototipos/truco/gerar-logos.py
Saída: docs/jogos/truco-logos/logo-N-<nome>-{simbolo,completo}.svg

Sem fontes nem imagens: as letras são polígonos desenhados à mão numa caixa de 100 de altura
(estilo "tipo de madeira" com serifas retas, parente da Alfa Slab One sem copiá-la).
"""
import math
import os
import random

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.normpath(os.path.join(AQUI, "..", "..", "docs", "jogos", "truco-logos"))

# ---- paleta (mesma do identidade-tokens.css) ----
MOSTARDA = "#F2BF2E"
TINTA = "#1B1B1B"
CREME = "#FFF8EC"
BORDA_CARTA = "#D8CBB5"
MADEIRA = "#4E321D"
VEIO = "#5E3E25"
MOLDURA = "#6B4428"
AZULEJO = "#0F3B33"
LOUSA = "#22302B"
GIZ = "#F2F0E6"
AZUL = "#7DB8FF"
LARANJA = "#FFA552"

# ---- letras (altura 100), (largura, d) ----
LETRAS = {
    "T": (84, "M0 0 H84 V34 H72 V24 H55 V88 H64 V100 H20 V88 H29 V24 H12 V34 H0 Z"),
    "R": (84, "M0 0 H52 C72 0 82 13 82 31 C82 46 74 55 61 59 L84 88 V100 H58 L36 62 H28 V88 H36 V100 H0 V88 H6 V12 H0 Z "
              "M28 22 V42 H50 C56 42 59 38 59 32 C59 26 56 22 50 22 Z"),
    "U": (84, "M0 0 H34 V12 H28 V62 C28 73 33 78 42 78 C51 78 56 73 56 62 V12 H50 V0 H84 V12 H78 V64 "
              "C78 88 64 100 42 100 C20 100 6 88 6 64 V12 H0 Z"),
    "C": (80, "M80 34 H56 C54 25 49 21 42 21 C32 21 27 31 27 50 C27 69 32 79 42 79 C49 79 54 75 56 66 H80 "
              "C77 88 63 100 42 100 C16 100 2 82 2 50 C2 18 16 0 42 0 C63 0 77 12 80 34 Z"),
    "O": (84, "M42 0 C68 0 82 18 82 50 C82 82 68 100 42 100 C16 100 2 82 2 50 C2 18 16 0 42 0 Z "
              "M42 21 C32 21 27 31 27 50 C27 69 32 79 42 79 C52 79 57 69 57 50 C57 31 52 21 42 21 Z"),
    "!": (28, "M2 0 H26 L22 68 H6 Z M3 78 H25 V100 H3 Z"),
}
ESPACO = 12


def largura(palavra):
    return sum(LETRAS[c][0] for c in palavra) + ESPACO * (len(palavra) - 1)


def palavra(texto, x, y, escala, cor, sombra=None, desloc=(6, 8), giro=None, extra=""):
    """Palavra com canto superior esquerdo em (x, y). sombra: cor única ou lista (uma por letra)."""
    partes = []
    cx = 0
    for i, c in enumerate(texto):
        w, d = LETRAS[c]
        g = ""
        if giro:
            g = f' rotate({giro[i % len(giro)]} {w / 2} 50)'
        if sombra:
            s = sombra[i % len(sombra)] if isinstance(sombra, list) else sombra
            partes.append(f'<path transform="translate({cx + desloc[0]} {desloc[1]}){g}" d="{d}" fill="{s}" fill-rule="evenodd"/>')
        partes.append(f'<path transform="translate({cx} 0){g}" d="{d}" fill="{cor}" fill-rule="evenodd"{extra}/>')
        cx += w + ESPACO
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({escala})">' + "".join(partes) + "</g>"


def paus(cx, cy, s, cor, extra=""):
    """Naipe de paus centrado em (cx, cy); s=1 mede ~200 de altura."""
    return (f'<g transform="translate({cx} {cy}) scale({s})" fill="{cor}"{extra}>'
            '<circle cx="0" cy="-52" r="46"/><circle cx="-50" cy="10" r="46"/><circle cx="50" cy="10" r="46"/>'
            '<circle cx="0" cy="0" r="30"/>'
            '<path d="M-12 10 C-10 55 -26 80 -48 98 H48 C26 80 10 55 12 10 Z"/></g>')


def borda_aspera(x, y, w, h, passo=16, amp=4.5, semente=7):
    """Retângulo com borda de carimbo (irregular, sempre igual pela semente)."""
    rnd = random.Random(semente)
    pts = []
    def j():
        return rnd.uniform(-amp, amp)
    n = int(w // passo)
    for i in range(n + 1):
        pts.append((x + w * i / n, y + j()))
    m = int(h // passo)
    for i in range(1, m + 1):
        pts.append((x + w + j(), y + h * i / m))
    for i in range(n - 1, -1, -1):
        pts.append((x + w * i / n, y + h + j()))
    for i in range(m - 1, 0, -1):
        pts.append((x + j(), y + h * i / m))
    return "M" + " L".join(f"{a:.1f} {b:.1f}" for a, b in pts) + " Z"


def cabecalho(w, h, pid, titulo):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'role="img" aria-labelledby="{pid}-titulo">\n  <title id="{pid}-titulo">{titulo}</title>\n')


# ===================== 1. CARIMBO =====================
def simbolo_carimbo(p):
    largura_txt = largura("TRUCO")
    esc = 0.9
    tw, th = largura_txt * esc, 100 * esc
    sx, sy, sw, sh = 34, 184, 444, 150
    tx = sx + (sw - tw) / 2
    ty = sy + (sh - th) / 2
    respingos = "".join(f'<circle cx="{a}" cy="{b}" r="{r}" fill="{TINTA}"/>' for a, b, r in
                        [(96, 120, 7), (120, 96, 4), (412, 392, 8), (440, 414, 4), (386, 420, 3)])
    gritos = (f'<path d="M352 150 L392 96 M392 168 L446 136 M318 140 L330 84" stroke="{TINTA}" '
              'stroke-width="16" stroke-linecap="round" fill="none"/>')
    return f"""  <defs><clipPath id="{p}-recorte"><rect width="512" height="512" rx="114"/></clipPath></defs>
  <!-- fundo: amarelo-mostarda do letreiro de boteco -->
  <rect width="512" height="512" rx="114" fill="{MOSTARDA}"/>
  <g clip-path="url(#{p}-recorte)">
    <!-- respingos de tinta e tracos de grito -->
    {respingos}
    {gritos}
    <!-- o carimbo: bloco de tinta com borda aspera, levemente torto -->
    <g transform="rotate(-9 256 259)">
      <path d="{borda_aspera(sx + 6, sy + 10, sw, sh, semente=3)}" fill="#000000" opacity="0.18"/>
      <path d="{borda_aspera(sx, sy, sw, sh, semente=11)}" fill="{TINTA}"/>
      <path d="{borda_aspera(sx + 14, sy + 14, sw - 28, sh - 28, passo=18, amp=2.5, semente=5)}" fill="none" stroke="{CREME}" stroke-width="5"/>
      {palavra("TRUCO", tx, ty, esc, CREME)}
    </g>
  </g>
"""


def logo_carimbo():
    p = "t1"
    svg = cabecalho(512, 512, p, "Truco") + simbolo_carimbo(p) + "</svg>\n"
    salvar("logo-1-carimbo-simbolo.svg", svg)
    esc = 1.7
    larg = largura("TRUCO!") * esc
    W = int(400 + larg + 60)
    pc = "c1"
    corpo = simbolo_carimbo(pc).replace("\n", "\n  ")
    svg = (cabecalho(W, 400, pc, "Truco")
           + '  <!-- fundo de visualizacao: remover quando a tela ja tiver o fundo do tema -->\n'
           + f'  <rect id="fundo" width="{W}" height="400" rx="40" fill="{CREME}"/>\n'
           + '  <!-- ===== SIMBOLO (512 -> 320) ===== -->\n'
           + f'  <g transform="translate(40 40) scale(0.625)">\n  {corpo}</g>\n'
           + '  <!-- ===== NOME: TRUCO! batido como carimbo, tinta sobre o creme ===== -->\n'
           + f'  <g transform="rotate(-3 {400 + larg / 2} 200)">\n'
           + f'    {palavra("TRUCO!", 400, 200 - 50 * esc, esc, TINTA, sombra=MOSTARDA, desloc=(7, 9))}\n'
           + '  </g>\n</svg>\n')
    salvar("logo-1-carimbo-completo.svg", svg)


# ===================== 2. ZAP =====================
def verso(p, i):
    linhas = "".join(f'<path d="M{-60 + k * 36} 20 L{100 + k * 36} 280 M{270 - k * 36} 20 L{110 - k * 36} 280"/>' for k in range(-4, 6))
    return (f'<rect width="210" height="300" rx="22" fill="{AZULEJO}" stroke="{CREME}" stroke-width="4"/>'
            f'<clipPath id="{p}-v{i}"><rect x="18" y="18" width="174" height="264" rx="12"/></clipPath>'
            f'<g clip-path="url(#{p}-v{i})" stroke="{CREME}" stroke-opacity="0.35" stroke-width="5">{linhas}</g>'
            f'<rect x="18" y="18" width="174" height="264" rx="12" fill="none" stroke="{CREME}" stroke-width="5"/>'
            f'<path d="M105 112 L143 150 L105 188 L67 150 Z" fill="{MOSTARDA}" stroke="{CREME}" stroke-width="5"/>')


def frente_zap():
    quatro = (f'<path d="M48 26 L18 76 H66 M52 50 V104" fill="none" stroke="{TINTA}" stroke-width="14" '
              'stroke-linecap="round" stroke-linejoin="round"/>')
    selo = (f'<g transform="translate(166 46)"><path d="' +
            " ".join(f"{'M' if k == 0 else 'L'}{(30 if k % 2 == 0 else 24) * math.cos(k * 3.14159 / 9):.1f} "
                     f"{(30 if k % 2 == 0 else 24) * math.sin(k * 3.14159 / 9):.1f}" for k in range(18))
            + f' Z" fill="{MOSTARDA}" stroke="{TINTA}" stroke-width="4" stroke-linejoin="round"/>'
            f'<circle r="11" fill="{TINTA}"/></g>')
    return (f'<rect width="210" height="300" rx="22" fill="{CREME}" stroke="{BORDA_CARTA}" stroke-width="4"/>'
            + quatro + paus(42, 132, 0.17, TINTA) + paus(105, 196, 0.5, TINTA) + selo)


def simbolo_zap(p):
    veios = "".join(f'<path d="M-20 {y} C120 {y - 18} 260 {y + 22} 540 {y - 6}" />' for y in (70, 150, 236, 330, 420, 490))
    return f"""  <defs><clipPath id="{p}-recorte"><rect width="512" height="512" rx="114"/></clipPath></defs>
  <!-- fundo: mesa de madeira com veios -->
  <rect width="512" height="512" rx="114" fill="{MADEIRA}"/>
  <g clip-path="url(#{p}-recorte)" fill="none" stroke="{VEIO}" stroke-width="7">{veios}</g>
  <!-- sombra das cartas -->
  <ellipse cx="256" cy="450" rx="190" ry="22" fill="#000000" opacity="0.28"/>
  <!-- leque: dois versos (azulejo) e o zap na frente -->
  <g transform="translate(256 292) scale(1.16) translate(-256 -292)">
  <g transform="translate(151 118) rotate(-22 105 330)">{verso(p, 1)}</g>
  <g transform="translate(151 118) rotate(22 105 330)">{verso(p, 2)}</g>
  <g transform="translate(151 112) rotate(-3 105 330)">{frente_zap()}</g>
  </g>
"""


def logo_zap():
    p = "t2"
    salvar("logo-2-zap-simbolo.svg", cabecalho(512, 512, p, "Truco") + simbolo_zap(p) + "</svg>\n")
    esc = 1.7
    larg = largura("TRUCO") * esc
    W = int(400 + larg + 60)
    pc = "c2"
    corpo = simbolo_zap(pc).replace("\n", "\n  ")
    svg = (cabecalho(W, 400, pc, "Truco")
           + '  <!-- fundo de visualizacao: remover quando a tela ja tiver o fundo do tema -->\n'
           + f'  <rect id="fundo" width="{W}" height="400" rx="40" fill="{MADEIRA}"/>\n'
           + '  <!-- ===== SIMBOLO (512 -> 320) ===== -->\n'
           + f'  <g transform="translate(40 40) scale(0.625)">\n  {corpo}</g>\n'
           + '  <!-- ===== NOME: letra de letreiro em creme, sombra mostarda ===== -->\n'
           + f'  {palavra("TRUCO", 410, 200 - 50 * esc, esc, CREME, sombra=MOSTARDA, desloc=(7, 9))}\n'
           + '</svg>\n')
    salvar("logo-2-zap-completo.svg", svg)


# ===================== 3. LOUSA =====================
def risco(x1, y1, x2, y2, curva=5):
    mx, my = (x1 + x2) / 2 + curva, (y1 + y2) / 2
    return f"M{x1} {y1} Q{mx} {my} {x2} {y2}"


def simbolo_lousa(p):
    azuis = " ".join(risco(x, 302, x + 2, 424, 6 if i % 2 else -5) for i, x in enumerate((84, 116, 148, 180)))
    azuis += " " + risco(64, 404, 204, 322, 4)
    laranjas = " ".join(risco(x, 302, x - 2, 424, -6 if i % 2 else 5) for i, x in enumerate((318, 350, 382)))
    poeira = "".join(f'<ellipse cx="{a}" cy="{b}" rx="{rx}" ry="{ry}" fill="{GIZ}" opacity="0.04"/>' for a, b, rx, ry in
                     [(170, 110, 100, 22), (360, 250, 80, 14)])
    return f"""  <!-- moldura de madeira e lousa -->
  <rect width="512" height="512" rx="114" fill="{MOLDURA}"/>
  <rect x="34" y="34" width="444" height="444" rx="84" fill="{LOUSA}"/>
  {poeira}
  <!-- paus desenhado a giz -->
  {paus(256, 168, 0.78, GIZ, ' opacity="0.95"')}
  <!-- linha do placar e os riscos de cada dupla, na cor da dupla -->
  <path d="{risco(256, 290, 256, 436, 3)}" stroke="{GIZ}" stroke-opacity="0.55" stroke-width="8" stroke-linecap="round" fill="none"/>
  <path d="{azuis}" stroke="{AZUL}" stroke-width="20" stroke-linecap="round" fill="none"/>
  <path d="{laranjas}" stroke="{LARANJA}" stroke-width="20" stroke-linecap="round" fill="none"/>
"""


def logo_lousa():
    p = "t3"
    salvar("logo-3-lousa-simbolo.svg", cabecalho(512, 512, p, "Truco") + simbolo_lousa(p) + "</svg>\n")
    esc = 1.7
    larg = largura("TRUCO") * esc
    W = int(400 + larg + 60)
    pc = "c3"
    corpo = simbolo_lousa(pc).replace("\n", "\n  ")
    svg = (cabecalho(W, 400, pc, "Truco")
           + '  <!-- fundo de visualizacao: remover quando a tela ja tiver o fundo do tema -->\n'
           + f'  <rect id="fundo" width="{W}" height="400" rx="40" fill="{LOUSA}"/>\n'
           + '  <!-- ===== SIMBOLO (512 -> 320) ===== -->\n'
           + f'  <g transform="translate(40 40) scale(0.625)">\n  {corpo}</g>\n'
           + '  <!-- ===== NOME: giz, sombra de cada letra alternando as cores das duplas ===== -->\n'
           + f'  {palavra("TRUCO", 410, 200 - 50 * esc, esc, GIZ, sombra=[AZUL, LARANJA], desloc=(6, 8), giro=[-3, 2, -2, 3, -1])}\n'
           + '</svg>\n')
    salvar("logo-3-lousa-completo.svg", svg)


def salvar(nome, svg):
    os.makedirs(SAIDA, exist_ok=True)
    with open(os.path.join(SAIDA, nome), "w", encoding="utf-8", newline="\n") as f:
        f.write(svg)
    print("ok", nome)


if __name__ == "__main__":
    logo_carimbo()
    logo_zap()
    logo_lousa()
