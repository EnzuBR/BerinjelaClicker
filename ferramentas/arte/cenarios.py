"""Cenarios de 320x180: as fases da fazenda, doze campos de batalha e a mesa do jantar.

O jogo ancora a imagem embaixo e no meio. No celular so aparece a faixa central
(x 95..225, y 57..180), entao o que importa em cada cenario mora ali.
Os personagens pisam em y = 156. Nada aqui tem contorno escuro: contorno e coisa de personagem.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from pixelkit import RAMPAS, Tela, cor, menos, misturar, uniao

L, A, M = 320, 180, 160
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
FONTE = ImageFont.truetype(str(Path(__file__).parents[2] / "node_modules/@fontsource/tiny5/files/tiny5-latin-400-normal.woff"), 8)


# ------------------------------------------------------------------ ferramentas
def trama(w, h, x0=0, y0=0):
    ys, xs = np.mgrid[y0:y0 + h, x0:x0 + w]
    return BAYER[ys % 4, xs % 4]


def ceu(t, cores, y0, y1, dureza=0.3):
    """Faixas de cor com transicao pontilhada, como o ceu da v1."""
    cs = np.array([cor(c) for c in cores], float)
    ys = np.arange(y0, y1)
    v = (ys - y0 + 0.5) / (y1 - y0) * (len(cores) - 1)
    i = np.clip(v.astype(int), 0, len(cores) - 2)
    f = np.clip((v - i - (0.5 - dureza / 2)) / dureza, 0, 1)
    m = f[:, None] > trama(L, y1 - y0, 0, y0)
    t.rgb[y0:y1] = np.where(m[..., None], cs[i + 1][:, None], cs[i][:, None]).astype(np.uint8)
    t.a[y0:y1] = True


def pintar(t, mascara, c, dens=1.0):
    """Pinta onde a mascara (180x320 bool) manda; dens < 1 vira pontilhado."""
    m = mascara & (trama(L, A) < dens) if dens < 1 else mascara
    t.rgb[m] = cor(c)
    t.a |= m


def grade():
    ys, xs = np.mgrid[0:A, 0:L]
    return xs, ys


def morro(t, base, ondas, c, topo=None, ate=A, grosso=2):
    """Silhueta de morro: base - soma de senos. ondas = [(amplitude, periodo, fase)]."""
    xs, ys = grade()
    alt = sum(a * np.sin((xs[0] / p + f) * 2 * np.pi) for a, p, f in ondas)
    y = np.round((base - alt) / 1.0)
    pintar(t, (ys >= y) & (ys < ate), c)
    if topo:
        pintar(t, (ys >= y) & (ys < y + grosso) & (ys < ate), topo)
    return y


def escrever(t, x, y, txt, c, sombra=None, esc=1, meio=False):
    w = int(FONTE.getlength(txt)) + 2
    # o til da maiuscula passa do topo da letra: sem as duas linhas de folga ele vira trema
    im = Image.new("1", (w, 14), 0)
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    d.text((0, 2), txt, font=FONTE, fill=1)
    m = np.array(im)
    if esc > 1:
        m = np.repeat(np.repeat(m, esc, 0), esc, 1)
    if meio:
        cols = np.where(m.any(0))[0]
        x = x - (cols.max() + 1 + cols.min()) // 2
    for dx, dy, cc in ([(esc, esc, sombra)] if sombra else []) + [(0, 0, c)]:
        for j, i in zip(*np.where(m)):
            t.px(int(x + i + dx), int(y + j + dy - 2 * esc), cc)


def caixote(t, x, y, w, h, c, claro=0.22, escuro=0.25):
    """Retangulo com luz em cima e na esquerda, sombra embaixo e na direita."""
    t.ret(x, y, w, h, c)
    t.ret(x, y, w, 1, misturar(c, "#ffffff", claro)), t.ret(x, y, 1, h, misturar(c, "#ffffff", claro))
    t.ret(x, y + h - 1, w, 1, misturar(c, "#000000", escuro)), t.ret(x + w - 1, y, 1, h, misturar(c, "#000000", escuro))


def azulejos(t, x, y, w, h, tam, a, b, rejunte, enfeite=None):
    for j in range(y, y + h):
        for i in range(x, x + w):
            u, v = (i - x) % tam, (j - y) % tam
            c = rejunte if u == 0 or v == 0 else (a if ((i - x) // tam + (j - y) // tam) % 2 == 0 else b)
            if enfeite and u and v and abs(u - tam / 2) + abs(v - tam / 2) < 1.6 and c == b:
                c = enfeite
            t.px(i, j, c)


def piso_xadrez(t, y0, a, b, passo=20, k=26, fuga=None):
    """Piso quadriculado em perspectiva, ponto de fuga no meio da tela."""
    xs, ys = grade()
    d = (ys - y0 + 7).clip(1)
    u, v = (xs - (fuga or M)) * k / d, 900.0 / d
    m = (np.floor(u / passo * 1.0) + np.floor(v / passo * 1.6)) % 2 == 0
    pintar(t, (ys >= y0) & m, a), pintar(t, (ys >= y0) & ~m, b)


def tabuas(t, y0, cores, k=30, passo=11):
    xs, ys = grade()
    d = (ys - y0 + 9).clip(1)
    u = np.floor((xs - M) * k / d / passo)
    junta = np.abs(((xs - M) * k / d / passo) % 1.0) < 0.07
    r = (np.abs(np.sin(u * 12.9898)) * 43758.5453) % 1.0
    for i, c in enumerate(cores[:-1]):
        n = len(cores) - 1
        pintar(t, (ys >= y0) & (r >= i / n) & (r < (i + 1) / n), c)
    pintar(t, (ys >= y0) & junta, cores[-1])


def chao(t, y0, cores, sorteio=3, pedras=60, c_pedra=None):
    """Chao liso com faixas pontilhadas e pedrinhas."""
    ceu(t, cores, y0, A, 0.5)
    rng = np.random.default_rng(sorteio)
    for _ in range(pedras):
        x, y = int(rng.integers(0, L)), int(rng.integers(y0 + 2, A))
        t.ret(x, y, int(rng.integers(1, 4)), 1, c_pedra or cores[-1])


def nuvem(t, x, y, k=1.0, cs=("#ffffff", "#e6f1fb", "#bcd6ee")):
    d = np.maximum(uniao(t.elipse(x, y, 13 * k, 7 * k), t.elipse(x + 14 * k, y - 4 * k, 12 * k, 9 * k), t.elipse(x + 28 * k, y + 1, 12 * k, 6 * k), t.elipse(x - 11 * k, y + 2, 9 * k, 4.6 * k)), t.Y - (y + 5 * k))
    t.peca(d, [cs[2], cs[1], cs[0]], linha=False, volume=0.9, cortes=[-0.05, 0.3], giros=90)


def nuvem_v1(t, x, y, k, cs=("#f4fbff", "#dfe2f6", "#c4c9ec")):
    """As nuvens gordinhas e lilases da tela da v1."""
    d = np.maximum(uniao(t.elipse(x, y, 8 * k, 6 * k), t.elipse(x + 9 * k, y - 4 * k, 8 * k, 7 * k), t.elipse(x + 17 * k, y + 1, 9 * k, 5 * k)), t.Y - (y + 4.5 * k))
    t.peca(d, [cs[2], cs[1], cs[0]], linha=False, volume=1.0, cortes=[0.25, 0.72], giros=90)


def facho(t, x0, y0, x1, w1, y1, c, dens=0.4, w0=2, liso=False):
    """Luz de holofote: pontilhada, ou lisa (mistura a cor com o que ja esta la)."""
    xs, ys = grade()
    v = np.clip((ys - y0) / ((y1 - y0) or 1), 0, 1)
    cx, w = x0 + (x1 - x0) * v, w0 + (w1 - w0) * v
    m = (ys >= min(y0, y1)) & (ys <= max(y0, y1)) & (np.abs(xs - cx) < w)
    if liso:
        t.rgb[m] = (t.rgb[m] * (1 - dens) + np.array(cor(c)) * dens).astype(np.uint8)
    else:
        pintar(t, m, c, dens)


def janelas(t, x, y, nx, ny, dx, dy, w, h, c, apagadas=None, sorteio=1, chance=0.6):
    rng = np.random.default_rng(sorteio)
    for j in range(ny):
        for i in range(nx):
            t.ret(x + i * dx, y + j * dy, w, h, c if apagadas is None or rng.random() < chance else apagadas)


def cipreste(t, x, y, h, r=("#1f3d3a", "#2c5a4c", "#3f7a5c")):
    t.peca(t.elipse(x, y - h / 2, h * 0.15 + 1, h / 2), list(r), linha=False, volume=0.8, giros=60)


def bandeirola(t, x, y, c, h=30, cara=None):
    t.ret(x, y - h, 1, h, "#3a2a4a")
    t.ret(x + 1, y - h, 9, 13, c), t.pol([(x + 1, y - h + 13), (x + 9, y - h + 13), (x + 5, y - h + 16)], c)
    if cara:
        carinha(t, x + 3, y - h + 4, cara)
    else:
        t.ret(x + 4, y - h + 4, 3, 5, "#fff1c4"), t.ret(x + 5, y - h + 2, 1, 2, "#fff1c4")


def carinha(t, x, y, c, k=1):
    """=) O simbolo da segunda revolucao, no lugar da berinjela da bandeira."""
    for j, linha in enumerate(("K...K", "K...K", ".....", "K...K", ".KKK.")):
        for i, p in enumerate(linha):
            if p == "K":
                t.ret(x + i * k, y + j * k, k, k, c)


# ------------------------------------------------------------------ fazenda
def terra(t, y0, cores, topo):
    """Canteiros na horizontal, mais grossos perto de quem olha."""
    y, i = y0, 0
    while y < A:
        h = 4 + i * 2
        t.ret(0, y, L, h, cores[0]), t.ret(0, y, L, max(1, h // 3), cores[1]), t.ret(0, y + h - 1, L, 1, cores[2])
        y += h
        i += 1
    rng = np.random.default_rng(5)
    for _ in range(110):
        x, y = int(rng.integers(0, L)), int(rng.integers(y0 + 2, A))
        t.ret(x, y, int(rng.integers(1, 4)), 1, cores[int(rng.integers(1, 3))])
    # borda de grama, dentada como na v1
    for x in range(L):
        h = 4 + int(1.6 * np.sin(x / 9.0) + 1.2 * np.sin(x / 3.1 + 1) + (x * 7 % 3) * 0.6)
        t.ret(x, y0 - 4, 1, 4 + h // 2, topo[0]), t.ret(x, y0 - 4, 1, 2, topo[1])
        if x % 5 == 0:
            t.px(x, y0 - 5, topo[1])
        t.px(x, y0 + h // 2, topo[2])


def cerca(t, y, c, claro, x0=0, x1=L):
    for x in range(x0, x1, 14):
        t.ret(x, y - 12, 3, 13, c), t.ret(x, y - 12, 1, 13, claro), t.ret(x, y - 13, 2, 1, claro)
    for yy in (y - 9, y - 4):
        t.ret(x0, yy, x1 - x0, 2, c), t.ret(x0, yy, x1 - x0, 1, claro)


def fazenda_1():
    t = Tela(L, A)
    ceu(t, ["#5fb0ee", "#78c8f8", "#9adafc", "#c6ecfd", "#eefaff"], 0, 92)
    for x, y, k in ((28, 62, 0.9), (62, 50, 1.2), (118, 70, 0.8), (214, 56, 1.1), (262, 72, 0.9), (300, 44, 1.0)):
        nuvem_v1(t, x, y, k)
    t.ret(0, 88, L, 2, "#ffffff"), t.ret(0, 90, L, 20, "#6a94f0"), t.ret(0, 90, L, 1, "#a9c8fa")  # o mar da v1
    for x, y, w in ((70, 92, 34), (76, 94, 22), (82, 96, 12), (96, 93, 10), (20, 95, 9), (140, 93, 12)):
        t.ret(x, y, w, 1, "#c6e0f6")
    morro(t, 98, [(9, 210, 0.42), (4, 90, 0.1)], "#6fb58a", "#8fd09a", 106)
    morro(t, 103, [(6, 150, 0.0), (2, 60, 0.4)], "#57a05a", "#7cc25a", 112)
    cerca(t, 111, "#b57a52", "#dca772")
    terra(t, 112, ["#7a4b3a", "#9a6548", "#5f3a30"], ["#6cb04a", "#b0e868", "#4a7f3c"])
    return t


def fazenda_2():
    """Hora dourada, bandeira nova. Ainda parece uma festa."""
    t = Tela(L, A)
    ceu(t, ["#5a6fc0", "#a884c4", "#f0a08c", "#ffc27a", "#ffe6a8"], 0, 92)
    t.peca(t.elipse(92, 84, 17), ["#ffd27a", "#ffeab0", "#fffbe0"], linha=False, volume=0.4)
    for x, y, k in ((40, 52, 1.0), (196, 44, 1.2), (270, 62, 0.9)):
        nuvem_v1(t, x, y, k, ("#fff0d8", "#f8c8b0", "#d89ab0"))
    t.ret(0, 88, L, 22, "#8a7fd0"), t.ret(0, 88, L, 1, "#ffe6a8")
    for x, y, w in ((74, 90, 38), (80, 92, 26), (86, 94, 14)):
        t.ret(x, y, w, 1, "#ffd890")
    morro(t, 97, [(9, 210, 0.42), (4, 90, 0.1)], "#5f8f7a", "#8fb880", 106)
    for x, h in ((232, 30), (244, 38), (256, 26)):  # primeiras chamines
        t.ret(x, 98 - h, 6, h, "#5a4a78"), t.ret(x, 98 - h, 6, 3, "#8a5aa8"), t.ret(x, 98 - h, 1, h, "#7a68a0")
        pintar(t, t._baixar((t.elipse(x + 6 + h * 0.2, 92 - h, 9, 4) < 0).astype(float)) > 0.5, "#c8a8d8", 0.6)
    t.ret(224, 92, 46, 10, "#5a4a78"), janelas(t, 228, 95, 7, 1, 6, 1, 3, 3, "#ffe08a")
    morro(t, 103, [(6, 150, 0.0), (2, 60, 0.4)], "#4a8a52", "#74b058", 112)
    cerca(t, 111, "#9a6a58", "#d09a78")
    for x in (36, 100, 220, 284):
        bandeirola(t, x, 112, "#8a3aa8", 34)
    terra(t, 112, ["#74443c", "#945c48", "#583030"], ["#5f9a48", "#a4d060", "#3f6f3c"])
    return t


def fazenda_3():
    """A mesma fazenda. O roxo venceu ate o ceu."""
    t = Tela(L, A)
    ceu(t, ["#150b2a", "#241244", "#3a1a62", "#5f2886", "#93409c"], 0, 112)
    rng = np.random.default_rng(3)
    for _ in range(70):
        x, y = int(rng.integers(0, L)), int(rng.integers(0, 60))
        t.px(x, y, "#e8d4ff" if rng.random() < 0.4 else "#7a5aa8")
    t.peca(t.elipse(104, 44, 21), ["#a860d8", "#c98af0", "#ecc8ff"], linha=False, volume=0.5)  # lua com a cara dela
    t.ret(99, 38, 2, 5, "#5f2886"), t.ret(108, 38, 2, 5, "#5f2886")
    t.ret(98, 48, 14, 2, "#5f2886"), t.ret(100, 50, 10, 2, "#5f2886"), t.ret(97, 47, 1, 1, "#5f2886"), t.ret(112, 47, 1, 1, "#5f2886")
    for x0, x1 in ((40, 6), (210, 250), (290, 262)):
        facho(t, x0, 100, x1, 16, 0, "#c080f0", 0.2, 2, True)
    # fabricas no lugar dos morros
    for x, w, h in ((0, 40, 26), (44, 30, 38), (76, 22, 20), (196, 26, 30), (224, 40, 44), (268, 24, 24), (294, 26, 36)):
        t.ret(x, 104 - h, w, h, "#241244"), t.ret(x, 104 - h, w, 1, "#5a2f86")
        janelas(t, x + 3, 108 - h, w // 6, h // 7, 6, 7, 2, 3, "#d878ff", "#3a1a62", x, 0.45)
    for x, h in ((52, 58), (62, 50), (236, 66), (248, 58)):
        t.ret(x, 104 - h, 5, h, "#2e1656"), t.ret(x, 104 - h, 5, 2, "#ff5ac8")
        pintar(t, t._baixar((uniao(t.elipse(x + 8, 98 - h, 10, 5), t.elipse(x + 18, 93 - h, 12, 5)) < 0).astype(float)) > 0.5, "#6a3a94", 0.5)
    # estatua dela
    t.ret(154, 88, 22, 16, "#3a1a62"), t.ret(154, 88, 22, 1, "#7a48a8")
    t.peca(uniao(t.elipse(164, 78, 7, 10, 14), t.elipse(168, 66, 6, 3), t.capsula(158, 74, 153, 64, 1.6)), ["#4a2478", "#6a3a9c", "#8a55c0"], linha=False)
    morro(t, 104, [(3, 170, 0.0)], "#2e1656", "#5a2f86", 112)
    cerca(t, 111, "#3f2a5c", "#6a4a90")
    for x in (24, 78, 242, 296):
        bandeirola(t, x, 112, "#a03ac0", 40)
    terra(t, 112, ["#523672", "#6a4a90", "#3c2558"], ["#5a3a8a", "#9a5ad0", "#3a2460"])
    return t


def fazenda_2b():
    """A segunda revolucao no Brasil: manha de palestra, sede de vidro com escorregador e balao que sorri pra todo mundo."""
    t = Tela(L, A)
    ceu(t, ["#3f9fd2", "#6fc4de", "#aee2e0", "#f8ecd0", "#ffd2a8"], 0, 92)
    # sol de cartaz motivacional. O raio some antes do topo, porque em tela alta a primeira linha continua ceu acima
    for i in range(-6, 7):
        for y0, y1, forca in ((92, 56, 0.24), (56, 32, 0.15), (32, 14, 0.07)):
            facho(t, 160 + i * 40 * (92 - y0) / 92, y0, 160 + i * 40 * (92 - y1) / 92, 10 - y1 / 10, y1, "#fff8dc", forca, 10 - y0 / 10, True)
    t.peca(t.elipse(160, 92, 15), ["#ffdf86", "#fff0b4", "#fffbe0"], linha=False, volume=0.4)
    for x, y, k in ((30, 58, 1.0), (206, 40, 1.1), (268, 66, 0.9)):
        nuvem_v1(t, x, y, k, ("#ffffff", "#e8f6f8", "#bfe0ea"))
    t.ret(0, 88, L, 22, "#5fa8dc"), t.ret(0, 88, L, 1, "#d8f2f8")
    morro(t, 97, [(9, 210, 0.42), (4, 90, 0.1)], "#6fb98c", "#a8dc98", 106)
    # a sede: vidro, grama no teto e escorregador, porque escada e hierarquia
    for x, y, w, h, vidro, teto in ((196, 78, 30, 24, "#a9dcea", "#7cc25a"), (222, 70, 26, 32, "#8fcbe2", "#ffc94a"), (118, 80, 26, 22, "#a9dcea", "#ff8a6a")):
        t.ret(x, y, w, h, vidro), t.ret(x, y - 2, w, 2, teto), t.ret(x, y, 1, h, "#ffffff")
        for yy in range(y + 6, y + h, 7):
            t.ret(x, yy, w, 1, "#ffffff")
        for xx in range(x + 6, x + w, 7):
            t.ret(xx, y, 1, h, "#d3eef4")
        t.lin(x + 3, y + 8, x + 10, y + 1, "#e4f7fa")
    carinha(t, 128, 82, "#8a3aa8")
    t.peca(t.curva((143, 82), (150, 101), (166, 101), 2.6), ["#d8493a", "#ff6f55", "#ffa58a"], linha=False, volume=0.6)
    # balao
    t.peca(uniao(t.elipse(126, 48, 12, 12), t.capsula(126, 54, 126, 61, 7, 3)), ["#6a3a9c", "#8a4ab8", "#a45ad0", "#c48af0"], linha=False, volume=0.8)
    carinha(t, 121, 43, "#fff6ea", 2)
    t.lin(123, 63, 124, 67, "#7a5a4a"), t.lin(129, 63, 128, 67, "#7a5a4a"), t.ret(123, 67, 7, 5, "#a86a3a"), t.ret(123, 67, 7, 1, "#dca772")
    morro(t, 103, [(6, 150, 0.0), (2, 60, 0.4)], "#52a45e", "#86d070", 112)
    cerca(t, 111, "#e4e8ec", "#ffffff")
    for x in (36, 100, 220, 284):
        bandeirola(t, x, 112, "#ffffff", 34, "#8a3aa8")
    terra(t, 112, ["#7d4b3c", "#a06a4c", "#603a30"], ["#6cb850", "#b8ec70", "#4a8a40"])
    return t


def fazenda_3b():
    """Modo escuro. A lua cheia entrou no plano Premium, a minguante continua de graca."""
    t = Tela(L, A)
    ceu(t, ["#0b0a1c", "#14122c", "#211a48", "#3a2878", "#5c3ea6"], 0, 112)
    for y in range(4, 90, 10):  # ate as estrelas estao alinhadas
        for x in range(4, L, 12):
            t.px(x, y, "#cbb8ff" if (x * 7 + y * 3) % 11 == 0 else "#453a80")
    # no vao entre o placar e a missao, que e o unico pedaco de ceu que sobra no celular
    t.peca(t.elipse(151, 43, 15), ["#1f1a40", "#2a2254", "#342a66"], linha=False, volume=0.4)
    t.peca(menos(t.elipse(151, 43, 15), t.elipse(158, 41, 14.5)), ["#a88ae8", "#cbb4f8", "#f0e6ff"], linha=False, volume=0.5)
    t.ret(151, 37, 1, 5, "#ffe066"), t.ret(157, 37, 1, 5, "#ffe066"), t.ret(152, 36, 5, 1, "#ffe066")  # cadeado
    t.ret(149, 42, 11, 9, "#f0b429"), t.ret(149, 42, 11, 1, "#ffe066"), t.ret(153, 45, 3, 3, "#6a3a10")
    # onde a memoria do mundo fica guardada
    for x, w, h in ((0, 40, 30), (44, 26, 40), (74, 20, 26), (188, 22, 30), (214, 34, 42), (252, 28, 28), (284, 36, 38)):
        t.ret(x, 104 - h, w, h, "#17132e"), t.ret(x, 104 - h, w, 1, "#4a3a8c")
        for j, y in enumerate(range(108 - h, 100, 5)):
            t.ret(x + 3, y, w - 6, 3, "#241d48")
            for i in range(3):
                t.px(x + 5 + i * 3, y + 1, ("#6ff0d0", "#6ff0d0", "#ff4f6a", "#8a6bdb")[(x + i * 5 + j * 3) % 4])
    # o painel de 12 metros. Estatua continua proibida
    for x in (126, 150):
        t.ret(x, 90, 3, 16, "#2c2358"), t.ret(x, 90, 1, 16, "#5a48a0")
    t.ret(116, 58, 48, 34, "#17132e"), t.ret(117, 59, 46, 32, "#f0e8ff"), t.ret(119, 61, 42, 28, "#8a4ab8"), t.ret(119, 61, 42, 9, "#a45ad0")
    carinha(t, 132, 64, "#ffffff", 3)
    t.ret(126, 82, 28, 5, "#ffffff"), t.ret(138, 84, 4, 1, "#8a4ab8")
    t.eli(158, 53, 168, 63, "#ff2f4f"), t.ret(163, 55, 1, 6, "#ffffff"), t.px(162, 56, "#ffffff")
    for x, y in ((184, 60), (88, 68), (206, 46), (104, 40)):  # entrega gratis
        t.ret(x, y, 9, 1, "#d8ccff"), t.ret(x + 3, y + 1, 3, 2, "#7a68c0"), t.ret(x + 3, y + 4, 3, 3, "#c08a5a"), t.px(x + 4, y + 2, "#ff4f6a")
    morro(t, 104, [(3, 170, 0.0)], "#241a4c", "#5a42a0", 112)
    cerca(t, 111, "#4a3c80", "#8a78c8")
    for x in (24, 78, 242, 296):
        bandeirola(t, x, 112, "#a45ad0", 40, "#ffffff")
    terra(t, 112, ["#43347a", "#5a4898", "#30245c"], ["#5240a0", "#8a6ae0", "#352868"])
    return t


# ------------------------------------------------------------------ ato 1
def cozinha(velha=False):
    t = Tela(L, A)
    t.ret(0, 0, L, 58, "#f3dca4"), t.ret(0, 8, L, 1, "#e6c888")
    azulejos(t, 0, 58, L, 66, 11, "#f2f6f6", "#e4eff2", "#c4d8de", "#7fb0cc")
    t.ret(0, 56, L, 3, "#5fa8a4")
    # janela com cortina
    t.ret(56, 14, 48, 46, "#fff8ec"), t.ret(59, 17, 42, 40, "#8fd0f4"), t.ret(59, 44, 42, 13, "#8fcf8a")
    if not velha:
        nuvem_v1(t, 72, 30, 0.6)
    t.ret(79, 17, 2, 40, "#fff8ec"), t.ret(59, 36, 42, 2, "#fff8ec")
    for x0, d in ((57, 1), (103, -1)):
        for i in range(12):
            w = i * d
            t.ret(x0 + w, 14, 1, 34 - i * 2, "#e8605a" if (i // 2) % 2 else "#fff1e6")
    t.ret(53, 12, 54, 3, "#b57a52")
    # armarios de cima
    for i, x in enumerate((116, 144, 172)):
        caixote(t, x, 10, 27, 34, "#6fc0b4"), t.ret(x + 3, 13, 21, 27, "#8ad4c8"), t.ret(x + (22 if i % 2 == 0 else 4), 26, 2, 4, "#fff1c4")
    # folhinha
    t.ret(207, 20, 16, 22, "#ffffff"), t.ret(207, 20, 16, 7, "#d8394a"), escrever(t, 215, 20, "24", "#ffffff", meio=True)
    for j in range(3):
        for i in range(4):
            t.ret(209 + i * 3, 30 + j * 4, 2, 2, "#c4c9dc")
    # geladeira com pinguim
    caixote(t, 232, 40, 42, 84, "#f2b8a8"), t.ret(232, 66, 42, 2, "#c98a7a"), t.ret(236, 50, 2, 10, "#ffffff"), t.ret(236, 72, 2, 18, "#ffffff")
    for x, y, c in ((248, 48, "#ffe36b"), (256, 52, "#6fb0ee"), (262, 46, "#7cc25a"), (250, 76, "#d8394a"), (260, 80, "#8a6bdb")):
        t.ret(x, y, 3, 3, c)
    t.ret(252, 84, 10, 12, "#fffdf2"), t.ret(254, 87, 6, 1, "#a9b0c2"), t.ret(254, 90, 6, 1, "#a9b0c2")
    if not velha:
        t.eli(247, 27, 257, 40, "#2b2a3d"), t.eli(249, 30, 255, 40, "#ffffff"), t.ret(250, 30, 1, 1, "#ffffff"), t.ret(251, 31, 2, 2, "#f2bd36")
    # bancada
    t.ret(84, 88, 92, 4, "#fff6ea"), t.ret(84, 92, 92, 1, "#c4b8a4")
    for i in range(3):
        caixote(t, 84 + i * 31, 93, 30, 31, "#6fc0b4"), t.ret(88 + i * 31, 97, 22, 23, "#8ad4c8"), t.ret(97 + i * 31, 99, 5, 2, "#fff1c4")
    # filtro de barro
    caixote(t, 88, 70, 14, 18, "#c06a4a"), t.ret(87, 77, 16, 2, "#8f4a34"), t.ret(90, 67, 10, 3, "#8f4a34"), t.ret(94, 84, 3, 2, "#dfe5ee")
    # torneira e escorredor
    t.ret(130, 78, 2, 10, "#a9b0c2"), t.ret(130, 77, 8, 2, "#dfe5ee"), t.ret(137, 79, 2, 3, "#a9b0c2")
    for i in range(4):
        t.eli(150 + i * 5, 77, 156 + i * 5, 88, "#ffffff"), t.eli(152 + i * 5, 79, 155 + i * 5, 86, "#dcecf4")
    # fogao
    caixote(t, 180, 88, 44, 36, "#f4f6fa"), t.ret(184, 98, 36, 20, "#4c4d66"), t.ret(186, 100, 32, 12, "#2b2a3d")
    for i in range(5):
        t.ret(185 + i * 7, 92, 4, 3, "#4c4d66"), t.px(186 + i * 7, 92, "#ff5a5a")
    t.ret(182, 86, 40, 2, "#4c4d66")
    if not velha:
        for x in (190, 194, 198):
            t.ret(x, 83, 2, 3, "#6fb0ee")
        t.ret(184, 72, 20, 11, "#d8394a"), t.ret(184, 72, 20, 2, "#f46a5c"), t.ret(180, 75, 4, 2, "#4c4d66"), t.ret(204, 75, 4, 2, "#4c4d66"), t.ret(183, 70, 22, 2, "#dfe5ee"), t.ret(192, 67, 4, 3, "#4c4d66")
    piso_xadrez(t, 124, "#d0665a", "#f4e2c0")
    t.ret(0, 122, L, 3, "#c98a62")
    if velha:
        envelhecer(t)
    return t


def envelhecer(t):
    """A mesma cozinha, quarenta anos e uma revolucao depois."""
    xs, ys = grade()
    rgb = t.rgb.astype(float)
    cinza = (rgb @ np.array([0.3, 0.55, 0.15]))[..., None]
    lava = cinza * 0.62 + rgb * 0.38
    luz = np.clip(1.15 - np.hypot((xs - 160) / 105.0, (ys - 118) / 74.0), 0, 1)  # abajur
    luz = np.round(luz * 6 + (trama(L, A) - 0.5) * 0.9) / 6
    frio, quente = lava * np.array([0.30, 0.24, 0.46]) + np.array([12, 6, 26]), lava * np.array([1.0, 0.82, 0.62]) + np.array([12, 4, 6])
    t.rgb = np.clip(frio * (1 - luz[..., None]) + quente * luz[..., None], 0, 255).astype(np.uint8)
    # janela mostra o que sobrou do mundo
    t.ret(59, 17, 42, 40, "#2a1650"), t.ret(59, 40, 42, 17, "#4a2370")
    for x, h in ((61, 12), (68, 20), (75, 9), (84, 16), (91, 24), (97, 11)):
        t.ret(x, 57 - h, 6, h, "#160a2c"), t.px(x + 2, 60 - h, "#d878ff"), t.px(x + 4, 64 - h, "#d878ff")
    facho(t, 78, 57, 94, 6, 17, "#a060d0", 0.35, 2, True)
    t.ret(79, 17, 2, 40, "#6a5a78"), t.ret(59, 36, 42, 2, "#6a5a78")
    for x, y in ((214, 34), (150, 62), (151, 63), (151, 64), (152, 65), (120, 100), (121, 101), (40, 70), (41, 71), (41, 72)):
        t.px(x, y, "#2a1a3a")


def predios(t, y, cores, sorteio, alturas=(18, 44), larg=(14, 28), jan="#fff1c4"):
    rng = np.random.default_rng(sorteio)
    x = -6
    while x < L:
        w, h = int(rng.integers(*larg)), int(rng.integers(*alturas))
        c = cores[int(rng.integers(0, len(cores)))]
        t.ret(x, y - h, w, h, c), t.ret(x, y - h, w, 2, misturar(c, "#ffffff", 0.25))
        janelas(t, x + 3, y - h + 5, max(1, (w - 4) // 5), max(1, (h - 4) // 7), 5, 7, 2, 3, jan, misturar(c, "#2a2040", 0.25), sorteio + x, 0.5)
        x += w + int(rng.integers(0, 3))


def toldo(t, x, y, w, a, b, h=14):
    n = w // 9
    for i in range(n):
        c = a if i % 2 == 0 else b
        x0 = x + i * 9
        t.ret(x0, y, 9, h, c), t.ret(x0, y, 9, 2, misturar(c, "#ffffff", 0.35)), t.ret(x0, y + h - 3, 9, 3, misturar(c, "#40204a", 0.18))
        t.eli(x0, y + h - 4, x0 + 8, y + h + 3, misturar(c, "#40204a", 0.10))


def feira():
    t = Tela(L, A)
    ceu(t, ["#7cc4f0", "#a8def8", "#d8f0fa", "#fff2dc"], 0, 80), t.ret(0, 80, L, 46, "#b8a8b8")
    nuvem_v1(t, 40, 34, 1.0), nuvem_v1(t, 250, 26, 1.1), nuvem_v1(t, 150, 20, 0.7)
    predios(t, 96, ["#e8b8a0", "#f0d0a0", "#b8d0c8", "#d8b8d0", "#c8c0e0"], 12, (34, 66), (22, 38), "#ffffff")
    # fio com pombo
    for x in range(L):
        y = 40 + int(9 * ((x - 160) / 160) ** 2)
        t.px(x, y, "#5f5a78"), t.px(x, y + 5, "#7a7490")
    for x in (70, 76, 128, 206, 212, 219):
        y = 40 + int(9 * ((x - 160) / 160) ** 2)
        t.ret(x, y - 4, 4, 3, "#6a6a84"), t.ret(x + 3, y - 6, 2, 3, "#6a6a84"), t.px(x + 5, y - 5, "#ea8a2c")
    frutas = [("#d8394a", "#f46a5c"), ("#f2bd36", "#ffe36b"), ("#7cc25a", "#b9e06b"), ("#ea8a2c", "#ffb84a"), ("#8a6bdb", "#a689f2")]
    for k, (x, a, b) in enumerate(((8, "#d8394a", "#fff6ea"), (113, "#3f78c8", "#fff6ea"), (218, "#2f8a5c", "#ffe36b"))):
        t.ret(x + 2, 74, 90, 50, "#5a4660")
        for xx in (x + 2, x + 90):
            t.ret(xx, 70, 2, 54, "#8a7a90")
        t.ret(x, 76, 95, 14, misturar(a, "#ffffff", 0.35)), t.ret(x, 89, 95, 1, misturar(a, "#40204a", 0.25))  # a saia, onde vai o pregao
        toldo(t, x - 2, 62, 99, a, b)
        for i in range(4):  # caixotes de fruta
            c, cl = frutas[(i + k * 2) % 5]
            for j in range(5):
                t.eli(x + 5 + i * 22 + j * 4, 94 - (j % 2) * 2, x + 9 + i * 22 + j * 4, 100, c), t.px(x + 6 + i * 22 + j * 4, 95 - (j % 2) * 2, cl)
            caixote(t, x + 4 + i * 22, 98, 21, 9, "#c08a5a")
            t.ret(x + 9 + i * 22, 99, 11, 7, "#ffe36b"), t.ret(x + 11 + i * 22, 101, 7, 1, "#d8394a"), t.ret(x + 11 + i * 22, 103, 4, 2, "#231c35")
        t.ret(x, 107, 95, 17, misturar(a, "#ffffff", 0.35))
        for i in range(0, 95, 6):
            t.ret(x + i, 107, 1, 17, misturar(a, "#ffffff", 0.15))
        t.ret(x, 107, 95, 1, "#ffffff")
    chao(t, 124, ["#8f8a9c", "#a09bad", "#aea9ba"], 9, 90, "#87829a")
    rng = np.random.default_rng(4)
    for _ in range(26):  # folha de alface no chao
        x, y = int(rng.integers(0, L)), int(rng.integers(128, 178))
        t.ret(x, y, 3, 1, "#7cc25a"), t.px(x + 1, y - 1, "#b9e06b")
    t.ret(0, 124, L, 2, "#c4c0d0"), t.ret(0, 126, L, 1, "#716c84")
    return t


def caquinho(t, y0):
    """Piso de caquinho vermelho, patrimonio dos quintais do Brasil."""
    rng = np.random.default_rng(8)
    xs, ys = grade()
    n = 620
    px, py = rng.uniform(-6, L + 6, n), y0 + rng.uniform(0, 1, n) ** 1.0 * (A - y0 + 8)
    pc = rng.random(n)
    cores = np.array([cor(c) for c in ("#c4574a", "#b84c44", "#cf6a56", "#e8b84a", "#3f3446")])
    qual = np.where(pc < 0.36, 0, np.where(pc < 0.62, 1, np.where(pc < 0.84, 2, np.where(pc < 0.93, 3, 4))))
    sub = (slice(y0, A), slice(None))
    X, Y = xs[sub][..., None], ys[sub][..., None]
    d = np.hypot((X - px), (Y - py) * 1.7)
    o = np.sort(d, -1)[..., :2]
    borda = (o[..., 1] - o[..., 0]) < 1.1
    c = cores[qual[np.argmin(d, -1)]]
    c[borda] = cor("#8f6a66")
    t.rgb[sub] = c
    t.a[sub] = True


def boteco():
    t = Tela(L, A)
    t.ret(0, 0, L, 74, "#e8d49a"), t.ret(0, 0, L, 10, "#c8a868")
    azulejos(t, 0, 74, L, 48, 8, "#f4f8fa", "#dcebf2", "#a8c4d4")
    t.ret(0, 72, L, 3, "#3f78a8"), t.ret(0, 80, L, 1, "#7fb0cc")
    # prateleira de garrafas
    for y in (30, 48):
        for i in range(22):
            c = ["#4a8a58", "#a85a28", "#8a2f44", "#d8a03a", "#5a8ab8", "#e8e0c8"][(i * 7 + y) % 6]
            h = 9 + (i * 5 + y) % 4
            x = 98 + i * 6
            t.ret(x, y + 12 - h, 4, h, c), t.ret(x + 1, y + 9 - h, 2, 3, c), t.ret(x, y + 15 - h, 1, h - 4, misturar(c, "#ffffff", 0.45)), t.ret(x, y + 7, 4, 3, "#fff6e0")
        t.ret(94, y + 12, 136, 3, "#8a5742"), t.ret(94, y + 12, 136, 1, "#b57a52")
    # relogio parado na hora de abrir e flamula do time do bairro
    t.eli(243, 36, 261, 54, "#7a4a48"), t.eli(245, 38, 259, 52, "#fff6e0"), t.lin(252, 45, 252, 40, "#231c35"), t.lin(252, 45, 256, 45, "#231c35")
    t.ret(277, 30, 27, 2, "#8a5742"), t.pol([(279, 32), (301, 32), (290, 60)], "#2f7a5c"), t.pol([(284, 32), (296, 32), (290, 48)], "#fff6e0"), t.ret(289, 36, 3, 4, "#d8394a")
    # balcao com estufa de salgado
    t.ret(80, 92, 166, 4, "#c8ccd8"), t.ret(80, 92, 166, 1, "#ffffff"), t.ret(82, 96, 162, 28, "#8a5742")
    for x in range(82, 244, 18):
        caixote(t, x, 98, 17, 24, "#a06a4e")
    t.ret(98, 74, 52, 18, "#dff0f4"), t.ret(98, 74, 52, 2, "#a9b0c2"), t.ret(98, 83, 52, 1, "#a9b0c2")
    for i in range(6):
        t.pol([(101 + i * 8, 82), (104 + i * 8, 76), (107 + i * 8, 82)], "#d8923a"), t.ret(101 + i * 8, 87, 6, 4, "#c07830")
    t.ret(176, 78, 12, 14, "#d8394a"), t.ret(178, 74, 8, 4, "#a9b0c2"), t.ret(196, 82, 7, 10, "#f2bd36"), t.ret(196, 80, 7, 3, "#ffffff"), t.ret(212, 82, 7, 10, "#f2bd36"), t.ret(212, 80, 7, 3, "#ffffff")
    # cadeiras de plastico
    for x, e in ((18, 1), (282, -1)):
        t.ret(x, 96, 20, 3, "#f2bd36"), t.ret(x, 84, 3 if e > 0 else 20, 14, "#f2bd36") if e > 0 else t.ret(x + 17, 84, 3, 14, "#f2bd36")
        t.ret(x + 1, 99, 2, 24, "#d8a03a"), t.ret(x + 17, 99, 2, 24, "#d8a03a")
    caquinho(t, 122)
    t.ret(0, 121, L, 2, "#7a4a48")
    return t


def restaurante():
    t = Tela(L, A)
    t.ret(0, 0, L, 124, "#5c2440")
    for j in range(0, 84, 12):  # papel de parede
        for i in range(0, L, 12):
            x, y = i + (6 if (j // 12) % 2 else 0), j + 4
            t.carimbo(x, y, ["..#..", ".###.", "#.#.#", ".###.", "..#.."], {"#": "#6e3050"})
    t.ret(0, 84, L, 40, "#4a2a30"), t.ret(0, 84, L, 2, "#c89a4a"), t.ret(0, 120, L, 4, "#38202a")
    for x in range(6, L, 34):
        caixote(t, x, 90, 28, 28, "#5a343a"), t.ret(x + 3, 93, 22, 22, "#52303a")
    # janelas em arco, com a torre que e so um poster
    for x in (58, 232):
        t.eli(x - 2, 12, x + 34, 48, "#c89a4a"), t.ret(x - 2, 30, 37, 50, "#c89a4a")
        t.eli(x, 14, x + 32, 46, "#24305c"), t.ret(x, 30, 33, 48, "#24305c")
        for i in range(9):
            t.px(x + 4 + (i * 11) % 26, 20 + (i * 7) % 26, "#fff1c4")
        t.pol([(x + 16, 30), (x + 8, 77), (x + 25, 77)], "#4a5a94"), t.pol([(x + 16, 56), (x + 13, 77), (x + 20, 77)], "#24305c"), t.ret(x + 10, 58, 13, 2, "#4a5a94")
        t.ret(x + 16, 14, 1, 64, "#c89a4a")
    # natureza morta
    t.ret(126, 22, 68, 46, "#c89a4a"), t.ret(126, 22, 68, 2, "#f0d080"), t.ret(130, 26, 60, 38, "#3a4a3c"), t.ret(130, 54, 60, 10, "#8a5742")
    t.peca(t.elipse(156, 47, 13, 7, -16), ["#4b4796", "#6352ad", "#8a6bdb", "#a689f2"], linha=False), t.ret(166, 40, 5, 4, "#4aa75f"), t.ret(170, 38, 3, 2, "#74753c")
    t.peca(t.elipse(176, 52, 5), "vermelho", linha=False), t.ret(140, 48, 4, 8, "#e8d8a8")
    # lustre
    t.ret(160, 0, 1, 8, "#c89a4a"), t.ret(142, 9, 37, 2, "#f0d080")
    for x in range(142, 180, 6):
        t.ret(x, 5, 2, 4, "#fff6d8"), t.px(x, 4, "#ffd27a"), t.px(x, 12, "#dff4ff"), t.px(x + 1, 13, "#dff4ff")
    # mesas
    for x in (28, 292):
        t.peca(np.maximum(t.elipse(x, 104, 30, 7), t.Y - 108), ["#d8d0e0", "#f4f0f8", "#ffffff"], linha=False, volume=0.4)
        t.pol([(x - 29, 106), (x + 29, 106), (x + 23, 128), (x - 23, 128)], "#e8e2ee")
        for i in range(-20, 24, 8):
            t.ret(x + i, 108, 2, 19, "#d0c8dc")
        t.ret(x - 1, 90, 3, 12, "#fffbe8"), t.ret(x, 87, 1, 3, "#ffd27a"), t.eli(x + 8, 92, x + 16, 101, "#c8dcf0")
    tabuas(t, 124, ["#8a5a48", "#7e503f", "#946450", "#6a4034"])
    xs, ys = grade()  # tapete
    d = ys - 124
    pintar(t, (ys >= 126) & (np.abs(xs - M) < 58 + d * 0.9), "#a03048"), pintar(t, (ys >= 126) & (np.abs(np.abs(xs - M) - (54 + d * 0.86)) < 1.6), "#f0c060")
    pintar(t, (ys >= 126) & (np.abs(xs - M) < 50 + d * 0.8) & ((xs // 6 + ys // 4) % 5 == 0), "#b03c52")
    return t


# ------------------------------------------------------------------ ato 2
def academia():
    t = Tela(L, A)
    t.ret(0, 0, L, 124, "#454a60"), t.ret(0, 0, L, 12, "#343848")
    for x in range(8, L, 44):  # luminarias
        t.ret(x, 8, 30, 4, "#fffbe0"), facho(t, x + 15, 12, x + 15, 26, 60, "#6a7088", 0.25, 14)
    t.ret(0, 52, L, 8, "#f2bd36"), t.ret(0, 52, L, 1, "#ffe36b"), t.ret(0, 59, L, 1, "#c98a22")
    # espelhos
    for x in (6, 84, 162, 240):
        t.ret(x, 64, 74, 46, "#8fa4bc"), t.ret(x + 1, 65, 72, 44, "#a9c0d4")
        t.pol([(x + 14, 65), (x + 30, 65), (x + 6, 108), (x + 1, 108), (x + 1, 88)], "#c4d8e6"), t.pol([(x + 36, 65), (x + 41, 65), (x + 17, 108), (x + 12, 108)], "#c4d8e6")
    # cavalete de halteres
    for y in (92, 104):
        t.ret(14, y + 7, 88, 3, "#2b2a3d")
        for i in range(8):
            x = 17 + i * 10
            t.ret(x, y, 3, 7, "#343848"), t.ret(x + 5, y, 3, 7, "#343848"), t.ret(x + 3, y + 3, 2, 1, "#c4d3e2"), t.ret(x, y, 3, 1, ["#d8394a", "#3f78c8", "#4aa75f"][i % 3]), t.ret(x + 5, y, 3, 1, ["#d8394a", "#3f78c8", "#4aa75f"][i % 3])
    t.ret(14, 92, 2, 32, "#2b2a3d"), t.ret(100, 92, 2, 32, "#2b2a3d")
    # esteira
    t.ret(222, 116, 58, 7, "#2b2a3d"), t.ret(222, 116, 58, 2, "#5a5f78"), t.lin(272, 116, 282, 84, "#2b2a3d", 3), t.ret(268, 80, 22, 8, "#2b2a3d"), t.ret(271, 82, 12, 4, "#7dff8a")
    # potes empilhados
    for i, (x, y) in enumerate(((190, 112), (202, 112), (196, 100))):
        caixote(t, x, y, 11, 12, "#d8394a" if i < 2 else "#2b2a3d"), t.ret(x + 2, y - 2, 7, 2, "#231c35"), t.ret(x + 2, y + 4, 7, 4, "#ffffff")
    chao(t, 124, ["#3a3d50", "#454a60", "#4e536c"], 11, 220, "#5f6682")
    t.ret(0, 124, L, 2, "#f2bd36")
    xs, ys = grade()
    d = ys - 124
    pintar(t, (ys >= 134) & (ys < 168) & (np.abs(xs - M) < 72 + d * 0.7), "#6a3a8a")
    pintar(t, (ys >= 134) & (ys < 168) & (np.abs(np.abs(xs - M) - (69 + d * 0.68)) < 1.2), "#a877c8")
    return t


def estudio():
    t = Tela(L, A)
    ceu(t, ["#1c1440", "#2a1c5c", "#3f2678", "#5a3490"], 0, 124)
    for x in range(0, L, 20):
        t.ret(x, 0, 1, 124, "#241a50")
    t.ret(0, 6, L, 5, "#14102c"), t.ret(0, 7, L, 1, "#4a4478")
    for i, (x, x1, c) in enumerate(((40, 96, "#ff7ac0"), (100, 130, "#6fd0ff"), (160, 160, "#fff1a0"), (220, 190, "#6fd0ff"), (280, 224, "#ff7ac0"))):
        t.ret(x - 5, 10, 11, 8, "#14102c"), t.ret(x - 3, 17, 7, 2, c), facho(t, x, 18, x1, 26, 126, c, 0.16, 4)
    # painel de led com a panela
    t.eli(100, 18, 220, 116, "#ff5a3c"), t.eli(104, 22, 216, 112, "#2a1048"), t.eli(108, 26, 212, 108, "#4a1a6a")
    fogo = uniao(*[t.curva((x, 74), (x + v, 74 - h * 0.5), (x - v * 0.4, 74 - h), 5.6, 0.7) for x, h, v in ((134, 22, -4), (146, 34, 4), (160, 42, -4), (174, 33, 4), (186, 21, -3))])
    t.peca(fogo, ["#d8394a", "#ea6a2c", "#ffb84a"], linha=False, volume=0.7, giros=90)
    t.peca(t.caixa(134, 66, 186, 92, 6), ["#8a2f44", "#d8394a", "#f46a5c"], linha=False, giros=90), t.ret(130, 64, 60, 4, "#ffd4c0"), t.ret(124, 70, 10, 4, "#2b2a3d"), t.ret(186, 70, 10, 4, "#2b2a3d")
    # plateia
    rng = np.random.default_rng(6)
    for j, y in enumerate((96, 105, 114)):
        for i in range(-1, 15):
            for lado in (0, 1):
                x = i * 8 + (j % 2) * 4 if lado == 0 else L - (i * 8 + (j % 2) * 4) - 8
                if (lado == 0 and x > 96 - j * 4) or (lado == 1 and x < 216 + j * 4):
                    continue
                c = ["#1a1238", "#221746", "#2c1e56"][j]
                t.eli(x, y, x + 7, y + 8, c), t.ret(x - 1, y + 7, 10, 8, c)
                if rng.random() < 0.22:
                    t.ret(x + 8, y - 4, 2, 9, c), t.ret(x + 8, y - 6, 2, 3, "#b8e0ff")
    ceu(t, ["#3a2470", "#5a3490", "#7a48a8"], 124, A)
    xs, ys = grade()
    r = np.hypot((xs - M) / 120.0, (ys - 156) / 26.0)
    pintar(t, (ys >= 126) & (r < 1.0), "#8a5ab8"), pintar(t, (ys >= 126) & (np.abs(r - 0.97) < 0.035), "#ff9cd8"), pintar(t, (ys >= 126) & (r < 0.72), "#9a6ac8"), pintar(t, (ys >= 126) & (np.abs(r - 0.70) < 0.03), "#6fd0ff")
    t.ret(0, 124, L, 2, "#ff7ac0")
    return t


def agro():
    t = Tela(L, A)
    ceu(t, ["#3f5aa8", "#a86aa8", "#f08a6a", "#ffb45a", "#ffe08a"], 0, 100)
    t.peca(t.elipse(160, 92, 27), ["#ffc85a", "#ffe08a", "#fffbd8"], linha=False, volume=0.4)
    for x, y, k in ((60, 40, 1.1), (232, 32, 1.3), (292, 62, 0.8)):
        nuvem_v1(t, x, y, k, ("#ffe8d0", "#f8b8a0", "#c888a8"))
    morro(t, 99, [(3, 190, 0.2)], "#5a7a4a", "#8aa858", 104)
    # silos e pivo
    for x, h in ((30, 46), (52, 54), (74, 40)):
        t.ret(x, 102 - h, 19, h, "#a8a8c0"), t.ret(x, 102 - h, 5, h, "#d8d8e8"), t.ret(x + 15, 102 - h, 4, h, "#80809c"), t.pol([(x - 1, 102 - h), (x + 19, 102 - h), (x + 9, 94 - h)], "#8a8aa4")
        for y in range(108 - h, 102, 7):
            t.ret(x, y, 19, 1, "#9090ac")
    for i in range(6):
        x = 222 + i * 17
        t.lin(x, 90, x + 8, 84, "#d8d8e8"), t.lin(x + 8, 84, x + 17, 90, "#d8d8e8"), t.ret(x, 90, 1, 12, "#a8a8c0")
        pintar(t, t._baixar((t.poligono([(x + 8, 86), (x + 2, 102), (x + 14, 102)]) < 0).astype(float)) > 0.5, "#cfe8ff", 0.25)
    t.ret(222, 90, 100, 1, "#d8d8e8")
    # soja ate onde a vista alcanca
    xs, ys = grade()
    d = (ys - 100).clip(1)
    u = (xs - M) / d
    faixa = np.floor(u * 1.55)
    pintar(t, ys >= 100, "#4f8a3f")
    pintar(t, (ys >= 102) & (faixa % 2 == 0), "#6aa84a"), pintar(t, (ys >= 102) & (np.abs((u * 1.55) % 1.0) < 0.16), "#8a5a3a")
    pintar(t, (ys >= 106) & (faixa % 2 == 0) & ((xs * 3 + ys * 5) % 11 == 0), "#a4d060")
    pintar(t, (ys >= 126) & (np.abs(xs - M) < 88 + (ys - 126) * 1.4), "#b0683f"), pintar(t, (ys >= 126) & (np.abs(xs - M) < 88 + (ys - 126) * 1.4) & ((xs // 3 + ys * 3) % 17 == 0), "#c98058")
    pintar(t, (ys >= 126) & (np.abs(np.abs(xs - M) - (88 + (ys - 126) * 1.4)) < 2), "#8a4a30")
    t.ret(120, 100, 80, 3, "#6a4030"), t.ret(122, 84, 4, 42, "#6a4030"), t.ret(194, 84, 4, 42, "#6a4030"), t.ret(118, 80, 84, 15, "#8a5742"), t.ret(118, 80, 84, 2, "#b57a52")
    return t


def brasilia():
    t = Tela(L, A)
    ceu(t, ["#3f8fe0", "#62b0f0", "#92d0fa", "#c8eafc", "#fff4dc"], 0, 104)
    for x, y, k in ((22, 44, 1.5), (96, 26, 1.1), (222, 36, 1.4), (284, 66, 1.0), (60, 72, 0.8)):
        nuvem_v1(t, x, y, k)
    morro(t, 101, [(2, 230, 0.1)], "#6a9a58", "#8ab868", 108)
    # ministerios em fila
    for i in range(4):
        w, h = 26 - i * 5, 22 - i * 4
        for x in (4 + i * 24, L - 4 - i * 24 - w):
            if 88 < x < 210:
                continue
            t.ret(x, 104 - h, w, h, "#d8dce4"), t.ret(x, 104 - h, w, 2, "#ffffff"), janelas(t, x + 2, 107 - h, max(1, (w - 3) // 3), max(1, h // 5), 3, 5, 2, 3, "#5a8a8a")
    # congresso
    t.ret(98, 92, 124, 12, "#f4f6fa"), t.ret(98, 92, 124, 2, "#ffffff"), t.ret(98, 101, 124, 3, "#b8c0d0")
    for x in range(102, 220, 5):
        t.ret(x, 95, 3, 6, "#5a7a94")
    for x in (152, 162):
        t.ret(x, 40, 8, 52, "#f8fafc"), t.ret(x + 6, 40, 2, 52, "#c4ccdc"), janelas(t, x + 1, 43, 2, 12, 3, 4, 2, 2, "#8fa4bc")
    t.ret(160, 62, 2, 5, "#c4ccdc")
    t.peca(np.maximum(t.elipse(124, 93, 18, 10), t.Y - 92), ["#c4ccdc", "#eef2f8", "#ffffff"], linha=False, volume=0.7)
    t.peca(np.maximum(t.elipse(198, 80, 17, 12), 81 - t.Y), ["#c4ccdc", "#eef2f8", "#ffffff"], linha=False, volume=0.7), t.ret(181, 80, 35, 2, "#ffffff")
    t.pol([(146, 104), (174, 104), (190, 118), (130, 118)], "#dfe4ec"), t.pol([(152, 104), (168, 104), (174, 118), (146, 118)], "#c8d0dc")
    t.ret(0, 104, L, 14, "#7cc05a"), t.pol([(146, 104), (174, 104), (190, 118), (130, 118)], "#e8ecf2")
    for x in range(0, L, 7):
        t.px(x, 107 + (x * 5) % 9, "#a4dc78")
    t.ret(0, 116, L, 8, "#8fc8ea"), t.ret(0, 116, L, 1, "#dff4ff")
    for x in range(4, L, 23):
        t.ret(x, 119 + (x % 3), 9, 1, "#c8eafc")
    for x in (72, 246):
        t.ret(x, 66, 1, 52, "#8f94ad"), t.ret(x + 1, 66, 18, 12, "#4aa75f"), t.pol([(x + 3, 72), (x + 10, 68), (x + 17, 72), (x + 10, 76)], "#ffe36b"), t.eli(x + 8, 70, x + 12, 74, "#3f78c8")
    chao(t, 124, ["#d8d4cc", "#e4e0d8", "#eeeae2"], 2, 40, "#ccc6bc")
    xs, ys = grade()
    d = (ys - 116).clip(1)
    pintar(t, (ys >= 124) & (np.abs(((xs - M) / d * 1.2) % 1.0) < 0.05), "#bcb6ac")
    for y in (124, 130, 139, 152, 170):
        t.ret(0, y, L, 1, "#bcb6ac")
    return t


# ------------------------------------------------------------------ ato 3
def estrelas(t, ate, sorteio, n=70, cs=("#fff1ff", "#8a6ab8")):
    rng = np.random.default_rng(sorteio)
    for _ in range(n):
        t.px(int(rng.integers(0, L)), int(rng.integers(0, ate)), cs[0] if rng.random() < 0.4 else cs[1])


def fritopolis():
    t = Tela(L, A)
    ceu(t, ["#161238", "#2a1c5c", "#5a2c7c", "#a8447c", "#f0745c"], 0, 104), t.ret(0, 104, L, 18, "#251c46")
    estrelas(t, 60, 14)
    predios(t, 106, ["#2a2050", "#34285e", "#40306c"], 21, (24, 58), (14, 26), "#ffd27a")
    # estatua da liberdade de fritar
    t.ret(46, 84, 26, 22, "#4a7a74"), t.ret(46, 84, 26, 2, "#7ab4a4"), t.pol([(50, 84), (68, 84), (64, 46), (54, 46)], "#5f9a8c"), t.ret(54, 50, 2, 34, "#8ac8b4")
    t.eli(54, 34, 65, 47, "#5f9a8c"), t.lin(65, 50, 74, 30, "#5f9a8c", 4)
    for i in range(5):
        t.lin(59, 38, 50 + i * 4, 28 + abs(i - 2) * 2, "#5f9a8c")
    t.pol([(69, 30), (80, 30), (78, 20), (71, 20)], "#d8394a")
    for i in range(4):
        t.ret(71 + i * 2, 13 + (i % 2) * 2, 1, 8, "#ffe36b")
    t.ret(252, 48, 3, 60, "#4a3a68"), t.eli(236, 24, 272, 50, "#ea8a2c"), t.ret(236, 37, 37, 4, "#7cc25a"), t.ret(236, 41, 37, 5, "#7a3418"), t.ret(238, 34, 33, 3, "#ffb84a"), t.ret(246, 28, 2, 1, "#fff6d8"), t.ret(256, 27, 2, 1, "#fff6d8")
    # lanchonete
    t.ret(92, 86, 136, 36, "#e8ddd0"), t.ret(88, 78, 144, 10, "#d8394a"), t.ret(88, 78, 144, 2, "#ff7a6a"), t.ret(92, 88, 136, 2, "#b8a8a8")
    for x in (98, 124, 172, 198):
        t.ret(x, 93, 23, 20, "#ffd890"), t.ret(x, 93, 23, 2, "#fff4c8"), t.ret(x + 11, 93, 1, 20, "#b08a68")
    t.ret(150, 93, 19, 29, "#7a5a68"), t.ret(152, 95, 15, 27, "#ffe8b0"), t.ret(159, 95, 1, 27, "#7a5a68")
    chao(t, 120, ["#2e2848", "#3a3258", "#463c66"], 12, 90, "#4e4470")
    xs, ys = grade()
    d = ys - 120
    for k in (-3, -2, -1, 0, 1, 2, 3):
        pintar(t, (ys >= 124) & (np.abs(xs - (M + k * (34 + d * 1.0) + 17)) < 1.2 + d * 0.02), "#f2bd36")
    t.ret(0, 120, L, 2, "#6a5a8a")
    return t


def vilarejo():
    t = Tela(L, A)
    ceu(t, ["#181434", "#2c2058", "#4c3480", "#8a4a90", "#e07a7a"], 0, 100), t.ret(0, 100, L, 22, "#2a3048")
    estrelas(t, 56, 31, 60)
    t.peca(t.elipse(208, 30, 11), ["#e8d0a8", "#fff1d0", "#fffbec"], linha=False, volume=0.4)
    morro(t, 86, [(10, 260, 0.3), (4, 90, 0.2)], "#3a3064", "#54448a", 104)
    morro(t, 95, [(6, 180, 0.8), (3, 70, 0.4)], "#2f3a54", "#48587a", 122)
    for x, h in ((112, 24), (122, 30), (132, 22), (196, 28), (206, 22), (28, 26)):
        cipreste(t, x, 104, h)
    casas = [(0, 44, 58, "#b8705a"), (40, 34, 46, "#c89a68"), (236, 36, 50, "#c07a5a"), (268, 52, 62, "#b0684f")]
    for i, (x, w, h, c) in enumerate(casas):
        c = misturar(c, "#4a2a6a", 0.34)
        t.ret(x, 122 - h, w, h, c), t.ret(x, 122 - h, 2, h, misturar(c, "#ffffff", 0.2))
        for k in range(0, w + 4, 4):  # telhado
            t.eli(x - 2 + k, 116 - h, x + 3 + k, 123 - h, "#8a3f4a" if (k // 4) % 2 else "#a04e54")
        for jx in range(x + 6, x + w - 8, 13):
            for jy in range(128 - h, 108, 18):
                t.ret(jx, jy, 8, 10, "#ffd890" if (jx * 3 + jy) % 4 else "#3a2a54"), t.ret(jx - 3, jy, 3, 10, "#3f6a5c"), t.ret(jx + 8, jy, 3, 10, "#3f6a5c"), t.ret(jx - 2, jy + 10, 12, 2, "#e0b090")
    # campanario
    t.ret(148, 44, 22, 78, misturar("#d0a878", "#4a2a6a", 0.34)), t.ret(148, 44, 3, 78, "#c8a08a"), t.pol([(145, 44), (173, 44), (159, 28)], "#8a3f4a"), t.ret(154, 50, 10, 14, "#2a1c44"), t.eli(155, 54, 163, 62, "#f0b429")
    t.eli(152, 72, 166, 86, "#fff1d0"), t.lin(159, 79, 159, 74, "#3a2a54"), t.lin(159, 79, 163, 80, "#3a2a54")
    # varal
    for x in range(74, 149):
        t.px(x, 68 + int(7 * (1 - ((x - 111) / 37) ** 2)), "#d8c8e8")
    for i, (x, c, w, h) in enumerate(((80, "#f4f0f8", 9, 12), (92, "#d8394a", 7, 10), (102, "#f4f0f8", 12, 9), (118, "#6fb0ee", 8, 12), (130, "#ffe36b", 7, 8))):
        y = 69 + int(7 * (1 - ((x + w / 2 - 111) / 37) ** 2))
        t.ret(x, y, w, h, misturar(c, "#4a2a6a", 0.2)), t.ret(x, y, w, 1, "#ffffff")
    # praca de pedra
    t.ret(0, 120, L, 60, "#6a5a7c")
    for j, y in enumerate(range(121, A, 5)):
        for i in range(-1, 40):
            x = i * 9 + (j % 2) * 4 + (j * 3) % 3
            c = ["#7a688c", "#84729a", "#72608a", "#8e7ca4"][(i * 7 + j * 5) % 4]
            t.ret(x, y, 8, 4, c), t.ret(x + 1, y, 6, 1, misturar(c, "#ffffff", 0.16))
    t.ret(0, 119, L, 2, "#4a3a5c")
    return t


def cupula():
    t = Tela(L, A)
    ceu(t, ["#0e2a34", "#14404a", "#1a5058"], 0, 124, 0.9)
    for x in range(0, L, 26):
        t.ret(x, 0, 2, 124, "#0c2430"), t.ret(x + 2, 0, 1, 124, "#246870")
    # painel de marmore com o emblema
    t.ret(98, 0, 124, 108, "#2f7a6c"), t.ret(98, 0, 4, 108, "#c89a4a"), t.ret(218, 0, 4, 108, "#c89a4a")
    rng = np.random.default_rng(2)
    for _ in range(26):  # veios
        x, y = int(rng.integers(104, 210)), int(rng.integers(0, 100))
        t.lin(x, y, x + int(rng.integers(4, 14)), y + int(rng.integers(3, 12)), "#3f8f7c")
    t.eli(126, 14, 194, 82, "#f0c060"), t.eli(129, 17, 191, 79, "#1f5a54"), t.eli(134, 22, 186, 74, "#f0c060"), t.eli(136, 24, 184, 72, "#2a6a62")
    for k in (-14, 0, 14):
        t.ret(160 + k if k else 160, 24, 1, 49, "#f0c060") if k == 0 else t.lin(160 + k, 28, 160 + k, 68, "#8aa86a")
    t.ret(136, 48, 48, 1, "#f0c060")
    t.ret(150, 34, 2, 30, "#ffe8a8"), t.ret(147, 30, 1, 10, "#ffe8a8"), t.ret(150, 30, 2, 10, "#ffe8a8"), t.ret(154, 30, 1, 10, "#ffe8a8"), t.ret(147, 40, 8, 2, "#ffe8a8")
    t.ret(168, 30, 4, 18, "#ffe8a8"), t.ret(169, 48, 2, 16, "#ffe8a8")
    for s in (-1, 1):  # louros
        for i in range(9):
            a = np.deg2rad(35 + i * 14)
            x, y = 160 + s * np.sin(a) * 39, 48 + np.cos(a) * 39
            t.eli(int(x) - 2, int(y) - 1, int(x) + 2, int(y) + 1, "#f0c060")
    # bandeiras de cada lado
    pares = [("#d8394a", "#ffffff"), ("#3f78c8", "#ffe36b"), ("#4aa75f", "#ffffff"), ("#ea8a2c", "#2b2a3d"), ("#8a6bdb", "#ffe36b"), ("#ffffff", "#d8394a")]
    for i in range(6):
        for x in (6 + i * 15, L - 16 - i * 15):
            a, b = pares[(i + (x > M)) % 6]
            t.ret(x, 44, 1, 66, "#8aa0a8"), t.ret(x + 1, 46, 10, 24, a), t.ret(x + 1, 54, 10, 8, b), t.px(x, 43, "#f0c060")
    # bancada dos delegados
    for j, (y, c) in enumerate(((98, "#4a3040"), (108, "#5a3a48"))):
        for lado in (0, 1):
            for i in range(6):
                x = i * 17 - 4 + j * 5 if lado == 0 else L - (i * 17 - 4 + j * 5) - 15
                t.eli(x + 4, y - 8, x + 10, y - 1, "#1a1530"), t.ret(x + 5, y - 13, 5, 6, "#d8dce8")  # chapeu de chef
                t.ret(x, y, 16, 10, c), t.ret(x, y, 16, 1, "#8a5a60"), t.ret(x + 4, y + 3, 8, 3, "#f0e8d8")
    t.ret(98, 108, 124, 14, "#3a2434"), t.ret(98, 108, 124, 2, "#c89a4a")
    ceu(t, ["#24406a", "#2f5284", "#3a629a"], 122, A, 0.8)
    xs, ys = grade()
    r = np.hypot((xs - M) / 104.0, (ys - 154) / 23.0)
    pintar(t, (ys >= 124) & (np.abs(r - 0.95) < 0.04), "#f0c060"), pintar(t, (ys >= 124) & (r < 0.88) & ((xs + ys * 2) % 9 == 0), "#4a78b0")
    facho(t, 60, 0, 140, 34, 170, "#fff1c4", 0.12, 6, True), facho(t, 260, 0, 180, 34, 170, "#fff1c4", 0.12, 6, True)
    return t


def jantar():
    """A mesa do fim: comprida, posta, e com um retrato conhecido na parede."""
    t = Tela(L, A)
    t.ret(0, 0, L, 120, "#3a1a58"), t.ret(0, 120, L, 60, "#1c0c30")
    for x in range(-40, L, 26):  # tacos do piso
        t.lin(x, 178, x + 60, 120, "#2a1444")
    for j in range(0, 90, 14):
        for i in range(0, L, 14):
            t.carimbo(i + (7 if (j // 14) % 2 else 0), j + 3, [".#.", "###", "###", ".#."], {"#": "#46226a"})
    t.ret(0, 88, L, 32, "#2a1240"), t.ret(0, 88, L, 2, "#c89a4a")
    # janelao com o mundo la fora
    for x in (52, 228):
        t.ret(x - 3, 12, 46, 72, "#c89a4a"), t.ret(x, 15, 40, 66, "#120a28")
        for i in range(12):
            t.px(x + 3 + (i * 13) % 35, 18 + (i * 17) % 60, "#ffffff" if i % 3 else "#a878e0")
        t.ret(x + 19, 15, 2, 66, "#c89a4a")
    t.peca(t.elipse(250, 46, 13), ["#5f2f6a", "#8a4a94", "#b070b8"], linha=False, volume=0.6), t.ret(243, 40, 6, 3, "#2bb8e8"), t.ret(250, 48, 7, 3, "#2bb8e8"), t.ret(246, 53, 4, 2, "#2bb8e8"), t.ret(247, 15, 2, 66, "#c89a4a")
    # retrato oficial
    t.ret(134, 10, 52, 58, "#c89a4a"), t.ret(134, 10, 52, 2, "#ffe8a8"), t.ret(138, 14, 44, 50, "#6a2a50")
    t.peca(t.elipse(158, 47, 12, 15, 12), ["#3a3372", "#4b4796", "#6352ad", "#8a6bdb"], linha=False), t.peca(t.elipse(163, 28, 10, 4, 8), "verde", linha=False), t.ret(164, 20, 2, 6, "#74753c")
    t.ret(156, 36, 1, 3, "#0a0712"), t.ret(161, 36, 1, 3, "#0a0712"), t.ret(155, 42, 8, 1, "#0a0712")
    # velas e mesa: ela vai de fora a fora, porque em tela larga o cenario continua em espelho
    for x in range(16, L, 48):
        t.ret(x - 1, 96, 3, 14, "#fffbe8"), t.ret(x, 91, 1, 5, "#ffd27a"), t.px(x, 90, "#ffffff"), t.ret(x - 4, 109, 9, 2, "#f0c060")
    t.ret(0, 112, L, 34, "#f4eefa"), t.ret(0, 112, L, 1, "#ffffff")
    # lugar posto pra quem nao veio
    for x in (40, 88, 232, 280):
        t.eli(x - 11, 124, x + 11, 132, "#c8b8dc"), t.eli(x - 11, 123, x + 11, 131, "#ffffff"), t.eli(x - 7, 125, x + 7, 129, "#e6dcf2")
        t.ret(x - 15, 123, 1, 8, "#a9a0c4"), t.ret(x + 15, 123, 1, 8, "#a9a0c4"), t.ret(x - 16, 123, 3, 2, "#a9a0c4")
    t.ret(0, 146, L, 26, "#dcd0ea")
    for x in range(3, L, 12):
        t.ret(x, 146, 3, 25, "#c8b8dc")
    for x in range(0, L, 8):
        t.eli(x, 168, x + 7, 175, "#dcd0ea")
    t.ret(0, 172, L, 8, "#1c0c30")
    for x in range(0, L, 8):
        t.eli(x, 167, x + 7, 174, "#dcd0ea")
    return t


# ------------------------------------------------------------------ placas
# Cada tela mostra um pedaco diferente do cenario, e letra pela metade chama mais atencao que o chefe. Entao nada que tem coisa escrita
# e pintado nele: o palco (cena/placas.ts) poe cada uma onde ela cabe inteira.
def letras(txt, c, sombra=None, esc=1):
    """So a letra, sem fundo, no menor quadro em que ela cabe."""
    t = Tela(int(FONTE.getlength(txt) + 4) * esc, 16 * esc)
    escrever(t, esc, 2 * esc, txt, c, sombra, esc)
    ys, xs = np.where(t.a)
    y0, x0 = ys.min(), xs.min()
    s = Tela(int(xs.max() - x0) + 1, int(ys.max() - y0) + 1, 1)
    s.rgb[1:-1, 1:-1], s.a[1:-1, 1:-1] = t.rgb[y0:y0 + s.h, x0:x0 + s.w], t.a[y0:y0 + s.h, x0:x0 + s.w]
    return s


def painel(w, h, linhas, fundo):
    """Uma tabua de w x h com as linhas no meio. linhas = [(letra, y)]."""
    t = Tela(w, h, 1)
    fundo(t)
    for l, y in linhas:
        t.colar(l, (w - l.w) // 2, y)
    return t


def placa_fiado():
    return painel(64, 25, [(letras("FIADO", "#ffffff"), 4), (letras("SÓ AMANHÃ", "#ffe36b"), 12)], lambda t: caixote(t, 0, 0, 64, 25, "#d8394a"))


def placa_bar():
    return painel(56, 17, [(letras("BAR", "#ff7ac0", "#a83a78", 2), 3)], lambda t: t.ret(0, 0, 56, 17, "#4a3050"))


def placa_tv():
    def fundo(t):
        t.ret(0, 0, 40, 28, "#2b2a3d"), t.ret(3, 3, 34, 20, "#57a85a"), t.ret(20, 3, 1, 20, "#dff4d8")
        t.ret(9, 6, 2, 3, "#ffe36b"), t.ret(15, 10, 2, 3, "#ffe36b"), t.ret(26, 5, 2, 3, "#ffffff"), t.ret(31, 9, 2, 3, "#ffffff"), t.px(23, 10, "#ffffff")
        t.ret(3, 15, 34, 8, "#1f3d6a"), t.ret(17, 25, 6, 1, "#5a5f78"), t.ret(35, 25, 2, 1, "#ff5a5a")
    return painel(40, 28, [(letras("7 A 1", "#ffffff"), 16)], fundo)


def pano(t, w, h):
    t.ret(0, 0, w, h, "#f2bd36"), t.ret(0, 0, w, 1, "#ffe36b"), t.ret(0, h - 2, w, 2, "#c98a22")
    for x in (3, w - 5):
        t.ret(x, 2, 2, 2, "#7a4a14")


def faixa_grande():
    return painel(110, 40, [(letras("SEM DOR,", "#2b2a3d", esc=2), 5), (letras("SEM GRÃO", "#2b2a3d", esc=2), 19)], lambda t: pano(t, 110, 40))


def faixa_pequena():
    return painel(100, 16, [(letras("SEM DOR, SEM GRÃO", "#2b2a3d"), 3)], lambda t: pano(t, 100, 16))


def placa_ao_vivo():
    return painel(42, 12, [], lambda t: (t.ret(0, 0, 42, 12, "#d8394a"), t.ret(0, 0, 42, 1, "#ff7a6a"), t.ret(4, 5, 3, 3, "#ffffff"), t.colar(letras("AO VIVO", "#ffffff"), 10, 4)))


def lampadas(t, w, h):
    t.ret(0, 0, w, h, "#ffe36b"), t.ret(2, 2, w - 4, h - 4, "#d8394a")
    for x in range(0, w, 5):
        t.px(x, 0, "#ffffff"), t.px(min(x + 2, w - 1), h - 1, "#ffffff")


def letreiro_grande():
    return painel(78, 38, [(letras("FRITO", "#ffe36b", "#8a1f34", 2), 4), (letras("24H FRITANDO", "#ffffff"), 18), (letras("ATÉ SALADA", "#ffd4c0"), 25)], lambda t: lampadas(t, 78, 38))


def letreiro_pequeno():
    return painel(64, 19, [(letras("FRITO", "#ffe36b", "#8a1f34", 2), 4)], lambda t: lampadas(t, 64, 19))


def panela_quente():
    t = Tela(40, 19, 1)
    for l, y in ((letras("PANELA", "#ffffff", "#5a1530"), 0), (letras("QUENTE", "#ffe36b", "#5a1530"), 9)):
        t.colar(l, (40 - l.w) // 2, y)
    return t


DESENHOS = {
    "placa_moca": lambda: letras("MOÇA BONITA NÃO PAGA", "#ffffff"), "placa_3por5": lambda: letras("3 POR 5", "#ffffff"), "placa_prova": lambda: letras("PROVA AÍ", "#ffffff"),
    "placa_bar": placa_bar, "placa_fiado": placa_fiado, "placa_tv": placa_tv, "placa_dor": faixa_grande, "placa_dor_p": faixa_pequena, "placa_ao_vivo": placa_ao_vivo, "placa_panela": panela_quente,
    "placa_infinita": lambda: letras("FAZENDA INFINITA", "#ffe8c0"), "placa_frito": letreiro_grande, "placa_frito_p": letreiro_pequeno, "placa_combo": lambda: letras("COMBO NÚMERO 1", "#ffffff"),
    "placa_nacoes": lambda: letras("NAÇÕES FAMINTAS", "#ffe8a8", "#1f5a54"),
}


def meio(x):
    """Pra placa que so fica centrada em x."""
    return lambda t: x - t.w // 2


CORDA, POSTE = "#7a6a5a", "#3c3a48"
#: Por cenario, uma lista de placas, e de cada uma as versoes da maior pra menor: nome, x e y do canto de cima (onde ela gosta de ficar, e de onde
#: ate onde pode ir) e os fios (a que distancia do canto, a cor e ate que altura vao: acima dela e corda, abaixo e poste).
PLACAS = {
    "feira": [[("placa_moca", meio(160), 80)], [("placa_3por5", (43, 11, 74), 114)], [("placa_prova", (248, 221, 275), 111)]],
    "boteco": [[("placa_bar", meio(160), (8, 8, 12))], [("placa_tv", (42, 4, 62), (20, 12, 68))], [("placa_fiado", (128, 114, 142), (36, 30, 68), (1, 62), CORDA, 10)]],
    "academia": [[("placa_dor", meio(160), (24, 16, 50), (4, 105), CORDA, 12), ("placa_dor_p", (110, 98, 122), (62, 30, 84), (4, 95), CORDA, 12)]],
    "estudio": [[("placa_panela", meio(160), 72)], [("placa_ao_vivo", (42, 4, 104), (28, 24, 70), (5, 36), "#14102c", 11)]],
    "agro": [[("placa_infinita", meio(160), 85)]],
    "fritopolis": [[("placa_frito", (124, 118, 130), (22, 14, 39), (28, 29, 30, 46, 47, 48), POSTE, 78), ("placa_frito_p", (131, 120, 142), (40, 14, 57), (21, 22, 23, 39, 40, 41), POSTE, 78)], [("placa_combo", meio(160), 79)]],
    "cupula": [[("placa_nacoes", meio(160), 88)]],
}


def placas():
    return {n: f() for n, f in DESENHOS.items()}


def onde_ficam(desenhos):
    """A tabela que o palco le: tudo em numero, com o x de quem fica no meio ja calculado."""
    tres = lambda v: list(v) if isinstance(v, tuple) else [v, v, v]
    saida = {}
    for cen, todas in PLACAS.items():
        saida[cen] = []
        for versoes in todas:
            saida[cen].append([])
            for nome, x, y, *fios in versoes:
                v = {"desenho": nome, "x": tres(x(desenhos[nome]) if callable(x) else x), "y": tres(y)}
                if fios:
                    v["fios"] = [list(fios[0]), fios[1], fios[2]]
                saida[cen][-1].append(v)
    return saida


CENARIOS = {
    "fazenda_1": fazenda_1, "fazenda_2": fazenda_2, "fazenda_3": fazenda_3, "fazenda_2b": fazenda_2b, "fazenda_3b": fazenda_3b,
    "cozinha": cozinha, "feira": feira, "boteco": boteco, "restaurante": restaurante,
    "academia": academia, "estudio": estudio, "agro": agro, "brasilia": brasilia,
    "fritopolis": fritopolis, "vilarejo": vilarejo, "cupula": cupula, "ultima_cozinha": lambda: cozinha(True),
    "jantar": jantar,
}


def cenarios():
    return {n: f() for n, f in CENARIOS.items()}


CELULAR = False


def no_celular():
    global CELULAR
    CELULAR = True
    return com_gente()


def com_gente():
    """Previa: cada cenario com a Beri e um chefe no lugar, e o recorte do celular."""
    import beri
    import coisas
    import gente
    q, ch = beri.quadros(), gente.chefoes()
    quem = {"cozinha": "neide_normal", "feira": "osvaldo_normal", "boteco": "jair_normal", "restaurante": "gaston_normal", "academia": "kleber_alto", "estudio": "jurado_berro",
            "agro": "agro_normal", "brasilia": "deputado_normal", "fritopolis": "combo_0", "vilarejo": "nonna_normal", "cupula": "fouet_normal", "ultima_cozinha": "neide_velha"}
    saida = {}
    for n, f in CENARIOS.items():
        t = f()
        if n.startswith("fazenda"):
            t.colar(coisas.celeiro(int(n[8])), 186, 70)
            for x, y in ((104, 118), (128, 118), (186, 118), (210, 118), (88, 148), (216, 148)):
                t.colar(coisas.pe_berinjela((x // 8) % 3), x, y)
            t.colar(beri.montar(q), 138, 111)
        elif n in quem:
            c = ch[quem[n]]
            t.colar(c, 184 - c.w // 2, 156 - c.h + 3)
            t.colar(beri.montar(q), 100, 111)
        saida[n] = t.imagem().crop((95, 57, 225, 180)) if CELULAR else t
    return saida
