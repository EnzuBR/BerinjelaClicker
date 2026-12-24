"""Construcoes da fazenda, itens de luta e icones da interface."""
import numpy as np

from beri import LA, franja, listrar
from pixelkit import CONTORNO, PRETO, RAMPAS, ROSTO, Tela, cor, menos, misturar, uniao

PALHA = ["#a06a24", "#d9a23c", "#f4cd68", "#ffeaa0"]
VIDRO = ["#6fa9c9", "#9fd0e6", "#cdeefa", "#f1fcff"]


def berinjelinha(t, cx, cy, k=1.0, ang=18):
    t.peca(t.elipse(cx, cy, 2.6 * k, 4.2 * k, ang), "roxo")
    t.ret(int(cx + 0.4 * k), int(cy - 5 * k), max(1, int(2 * k)), max(1, int(1.4 * k)), "#4aa75f")


# ------------------------------------------------------------------ construcoes
def mudinha():
    t = Tela(18, 24)
    t.peca(t.poligono([(4, 14), (14, 14), (13, 23), (5, 23)]), VIDRO, volume=0.6)
    t.ret(5, 17, 8, 5, "#6b3d2e"), t.ret(5, 17, 8, 1, "#8f5a42")
    t.px(5, 15, "#ffffff"), t.px(5, 16, "#ffffff")
    t.ret(9, 8, 1, 9, "#2f7a5c")
    t.peca(t.elipse(5.2, 8.6, 3.8, 2.4, 28), "verde")
    t.peca(t.elipse(13, 7, 3.8, 2.4, -28), "verde")
    t.peca(t.elipse(9.3, 4, 2.2, 3.2), "verde")
    return t


def fazendeiro(quem=None):
    t = Tela(24, 32)
    cx = 11
    for x in (cx - 3, cx + 2):
        t.ret(x - 1, 24, 4, 6, CONTORNO), t.ret(x, 24, 2, 5, "#2c4a8c"), t.ret(x - 1, 29, 4, 2, "#5f3a3a")
    t.peca(t.caixa(cx - 5, 16, cx + 6, 26, 3), "vermelho")
    t.ret(cx - 3, 19, 7, 7, "#3f78c8"), t.ret(cx - 3, 17, 1, 3, "#3f78c8"), t.ret(cx + 3, 17, 1, 3, "#3f78c8")
    t.ret(cx - 3, 19, 7, 1, "#6fb0ee"), t.px(cx - 2, 20, "#ffe36b"), t.px(cx + 2, 20, "#ffe36b")
    t.peca(t.elipse(cx - 6, 21, 2, 2.2), "pele", pele=True)
    pele = "pele" if quem != "sid" else "pele_media"
    t.peca(t.elipse(cx + 0.5, 11, 5.4, 5), pele, pele=True)
    t.ret(cx - 2, 10, 1, 2, PRETO), t.ret(cx + 2, 10, 1, 2, PRETO)
    t.ret(cx - 1, 13, 3, 1, PRETO)
    if quem == "kike":  # capacete de futebol americano
        t.peca(np.maximum(menos(t.elipse(cx + 0.5, 8.6, 7.4, 7.4), t.caixa(cx - 4, 9, cx + 5, 15, 1)), t.Y - 13), "roxo", brilho="#ffffff")
        t.ret(cx - 4, 12, 9, 1, "#dfe5ee"), t.ret(cx - 3, 14, 7, 1, "#dfe5ee"), t.px(cx, 13, "#dfe5ee")
        t.ret(cx, 1, 1, 6, "#ffe36b")
        t.peca(t.elipse(cx + 8.5, 18, 3.8, 2.6, -30), ["#5a2a1c", "#96482a", "#c06a3c"])
        t.lin(cx + 7, 19, cx + 10, 17, "#ffffff")
    else:
        t.peca(t.elipse(cx + 0.5, 7, 9.4, 1.9), PALHA, volume=0.6)
        t.peca(np.maximum(t.elipse(cx + 0.5, 6, 5, 4.6), t.Y - 7), PALHA)
        t.ret(cx - 4, 5, 10, 1, "#d8394a")
        if quem == "zeba":  # coqueteleira
            t.peca(t.caixa(cx + 6, 13, cx + 11, 21, 1.4), "metal", brilho="#ffffff")
            t.peca(t.caixa(cx + 7, 10, cx + 10, 13, 0.8), "metal")
        elif quem == "sid":  # tablet velho de tela trincada
            t.ret(cx + 5, 14, 8, 10, CONTORNO), t.ret(cx + 6, 15, 6, 8, "#b8e0ff"), t.ret(cx + 6, 15, 6, 1, "#ffffff")
            t.lin(cx + 6, 22, cx + 11, 16, "#2c4a8c"), t.lin(cx + 8, 19, cx + 11, 21, "#2c4a8c")
        else:  # forcado
            t.ret(cx + 9, 8, 1, 22, "#8a5742"), t.ret(cx + 7, 4, 1, 5, "#a9b0c2"), t.ret(cx + 9, 3, 1, 5, "#dfe5ee"), t.ret(cx + 11, 4, 1, 5, "#a9b0c2"), t.ret(cx + 7, 8, 5, 1, "#a9b0c2")
    t.peca(t.elipse(cx + 7, 21, 2, 2.2), pele, pele=True)
    return t


def barraca():
    t = Tela(36, 32)
    for x in (3, 31):
        t.ret(x - 1, 11, 4, 20, CONTORNO), t.ret(x, 11, 2, 19, "#b57a52")
    t.ret(2, 20, 32, 11, CONTORNO), t.ret(3, 21, 30, 9, "#b57a52"), t.ret(3, 21, 30, 1, "#dca772"), t.ret(3, 25, 30, 1, "#8a5742")
    for i, x in enumerate((7, 12, 17, 22, 27)):
        berinjelinha(t, x, 17, 0.85, 14 if i % 2 else -14)
    t.ret(3, 20, 30, 1, "#dca772")
    t.peca(t.poligono([(4, 2), (32, 2), (35.5, 11), (0.5, 11)]), "vermelho", volume=0.4)
    for i in range(6):  # toldo listrado
        if i % 2:
            t.pol([(4 + i * 5, 2), (8 + i * 5, 2), (5 + i * 6, 12), (i * 6, 12)], "#fff6ea")
    for i in range(6):
        t.peca(t.elipse(3.2 + i * 5.9, 12, 2.9, 2.6), "vermelho" if i % 2 == 0 else "branco", volume=0.5)
    t.ret(12, 23, 12, 6, "#ffe36b"), t.ret(13, 24, 3, 1, "#d8394a"), t.ret(17, 24, 6, 1, "#231c35"), t.ret(14, 26, 8, 2, "#d8394a")
    return t


def kombi():
    t = Tela(40, 28)
    t.peca(t.caixa(1, 4, 39, 23, 5), "branco", volume=0.8)
    corpo = np.maximum(t.caixa(1, 4, 39, 23, 5), 12 - t.Y)
    t.peca(corpo, "roxo", linha=False, volume=0.8)
    for x0, x1 in ((4, 11), (13, 20), (22, 29), (31, 36)):
        t.ret(x0 - 1, 6, x1 - x0 + 2, 7, CONTORNO), t.ret(x0, 7, x1 - x0, 5, "#9fd0e6"), t.ret(x0, 7, x1 - x0, 1, "#f1fcff")
    t.ret(1, 13, 38, 1, "#ffffff")
    for x in (10, 30):
        t.peca(t.elipse(x, 23, 4.4), "preto"), t.peca(t.elipse(x, 23, 1.9), "metal")
    t.ret(35, 15, 3, 3, "#ffe36b"), t.ret(2, 15, 2, 3, "#ff2f57")
    for i, x in enumerate((8, 14, 20, 26, 32)):
        t.peca(t.elipse(x, 2.4, 2.8, 2), "roxo", volume=0.8), t.px(x + 2, 1, "#4aa75f")
    t.ret(5, 4, 30, 1, "#8a5742"), t.ret(20, 15, 1, 6, "#4b4796")
    return t


def boteco():
    t = Tela(40, 36)
    t.ret(2, 8, 36, 27, CONTORNO), t.ret(3, 9, 34, 25, "#f2bd36"), t.ret(3, 9, 34, 1, "#ffe36b")
    for j in range(4):  # azulejo
        for i in range(17):
            t.ret(3 + i * 2, 26 + j * 2, 1, 1, "#3f78c8" if (i + j) % 2 else "#b8e0ff"), t.ret(4 + i * 2, 26 + j * 2, 1, 2, "#e9eef5")
    t.ret(6, 14, 16, 20, CONTORNO), t.ret(7, 15, 14, 19, "#3a2230")
    t.ret(7, 25, 14, 2, "#b57a52"), t.ret(7, 25, 14, 1, "#dca772")
    for i, c in enumerate(("#4aa75f", "#ea8a2c", "#d8394a", "#6fb0ee", "#ffe36b")):
        t.ret(8 + i * 3, 19, 1, 1, c), t.ret(8 + i * 3, 20, 2, 3, c)
    t.ret(7, 23, 14, 1, "#8a5742")
    t.ret(25, 15, 9, 9, CONTORNO), t.ret(26, 16, 7, 7, "#9fd0e6"), t.ret(26, 16, 7, 2, "#f1fcff"), t.ret(29, 16, 1, 7, CONTORNO)
    t.peca(t.caixa(4, 0.5, 36, 9, 1.5), "roxo", volume=0.6)
    t.carimbo(9, 2, ["###..##..###.", "#.#.#..#.#..#", "###.####.###.", "#.#.#..#.#.#.", "###.#..#.#..#"], {"#": "#ffe36b"})
    t.carimbo(26, 3, [".#.", "###", ".#."], {"#": "#ff9cc4"})
    t.ret(26, 28, 9, 1, "#ffd84a"), t.ret(27, 29, 1, 5, "#ffd84a"), t.ret(33, 29, 1, 5, "#ffd84a"), t.ret(29, 26, 2, 2, "#7a3418")
    return t


def estufa():
    t = Tela(40, 30)
    d = np.maximum(t.elipse(20, 28, 19, 25), t.Y - 28.5)
    t.peca(d, ["#7fb8a8", "#a8dcc8", "#d2f4e4", "#f4fffa"], volume=0.6)
    for x, h, k in ((8, 21, 0.8), (14, 19, 0.9), (20, 18, 1.0), (26, 19, 0.9), (32, 21, 0.8)):
        t.peca(t.elipse(x, h - 1, 3.2, 3.4), "verde", linha=False)
        berinjelinha(t, x, h + 4, k * 0.7, 0)
    for x in (8, 14, 20, 26, 32):  # armacao
        y0 = int(28 - 25 * np.sqrt(max(0, 1 - ((x - 20) / 19) ** 2)))
        t.ret(x + 3 if x < 20 else x - 3, y0 + 2, 1, 27 - y0, "#5f9a8a") if x != 20 else None
    t.ret(3, 17, 34, 1, "#5f9a8a"), t.ret(1, 28, 38, 2, CONTORNO), t.ret(2, 28, 36, 1, "#8a5742")
    for x, y in ((10, 9), (11, 8), (12, 7), (9, 11), (13, 7)):
        t.px(x, y, "#ffffff")
    return t


def robo():
    t = Tela(32, 36)
    t.peca(uniao(t.curva((16, 20), (12, 28), (17, 34), 1.6), t.curva((15, 27), (22, 25), (27, 19), 1.4)), "verde")
    t.peca(t.poligono([(7, 33), (25, 33), (23, 36), (9, 36)]), "metal")
    for cx, cy, ang in ((7, 13, -50), (25, 13, 50), (10, 6, -24), (22, 6, 24), (16, 4, 0)):
        t.peca(t.elipse(cx, cy, 3.6, 6.4, ang), "azul", brilho="#ffffff", corte_brilho=0.9)
    t.peca(t.elipse(16, 13, 7.6, 7), "metal", brilho="#ffffff")
    t.ret(11, 11, 11, 4, CONTORNO), t.ret(12, 12, 9, 2, "#ff2f57"), t.px(13, 12, "#ffd4e6"), t.px(18, 12, "#ffd4e6")
    t.carimbo(13, 16, ["K.K.K.K", "KKKKKKK"], ROSTO)
    t.peca(uniao(t.capsula(27, 19, 30, 16, 1), t.capsula(27, 19, 30, 21, 1)), "metal", volume=0.6)
    t.px(16, 0, "#ffe36b"), t.px(3, 8, "#7dff8a"), t.px(29, 8, "#7dff8a")
    return t


def tv():
    t = Tela(36, 42)
    t.lin(18, 2, 9, 24, CONTORNO, 3), t.lin(18, 2, 27, 24, CONTORNO, 3)
    t.lin(18, 2, 9, 24, "#d8394a"), t.lin(18, 2, 27, 24, "#d8394a")
    for y, a in ((9, 3), (15, 5), (21, 7)):
        t.ret(18 - a, y, a * 2 + 1, 1, "#ffffff")
    t.ret(17, 0, 3, 3, "#ff2f57")
    for r, y in ((6, 5), (10, 4)):
        for s in (-1, 1):
            t.px(18 + s * r, y, "#ffe36b"), t.px(18 + s * (r + 1), y - 1, "#ffe36b"), t.px(18 + s * (r + 1), y + 1, "#ffe36b"), t.px(18 + s * (r + 1), y, "#ffe36b")
    t.peca(t.caixa(2, 23, 34, 41, 2.5), "madeira")
    t.ret(5, 25, 20, 14, CONTORNO), t.ret(6, 26, 18, 12, "#8a6bdb"), t.ret(6, 26, 18, 2, "#a689f2")
    berinjelinha(t, 15, 33, 0.95, 18)
    t.px(14, 32, PRETO), t.px(16, 32, PRETO)
    for y in (27, 31):
        t.peca(t.elipse(29.5, y, 1.8), "metal")
    for y in (35, 37):
        t.ret(27, y, 5, 1, "#3a2230")
    return t


def predio():
    t = Tela(26, 52)
    t.ret(3, 5, 20, 47, CONTORNO), t.ret(4, 6, 18, 46, "#a9bdd6"), t.ret(4, 6, 5, 46, "#dff0fb"), t.ret(18, 6, 4, 46, "#7a90b0")
    for j in range(8):
        y = 9 + j * 5
        t.ret(5, y, 16, 3, "#2c4a5c")
        for i in range(4):
            x = 6 + i * 4
            t.ret(x, y, 2, 1, "#7cc25a"), t.ret(x, y + 1, 1, 2, "#8a6bdb"), t.px(x + 1, y + 1, "#6352ad")
        t.ret(5, y + 3, 16, 1, "#f1fcff")
    t.ret(10, 47, 6, 5, CONTORNO), t.ret(11, 48, 4, 4, "#ffe36b")
    t.ret(6, 2, 14, 3, CONTORNO), t.ret(7, 3, 12, 2, "#785cc3")
    t.ret(12, 0, 2, 3, "#d8394a")
    return t


def ministerio():
    t = Tela(44, 36)
    t.peca(np.maximum(t.elipse(22, 13, 9, 9), t.Y - 13), "roxo", brilho="#ffffff")
    t.ret(22, 0, 1, 5, CONTORNO), t.ret(23, 0, 6, 3, "#a65bff"), t.px(25, 1, "#ffe36b")
    t.pol([(2, 18), (22, 10), (42, 18)], CONTORNO), t.pol([(5, 17), (22, 11), (39, 17)], "#f1f4f9")
    t.carimbo(20, 13, [".#.", "###", ".#."], {"#": "#785cc3"})
    t.ret(3, 18, 38, 3, CONTORNO), t.ret(4, 18, 36, 2, "#dfe5ee")
    t.ret(4, 21, 36, 11, "#4b4796")
    for x in range(5, 40, 6):
        t.ret(x - 1, 20, 5, 12, CONTORNO), t.ret(x, 21, 3, 11, "#ffffff"), t.ret(x + 2, 21, 1, 11, "#c3cadb")
    t.ret(19, 24, 6, 8, CONTORNO), t.ret(20, 25, 4, 7, "#8a5742")
    t.ret(2, 32, 40, 1, CONTORNO), t.ret(2, 33, 40, 1, "#ffffff"), t.ret(0, 34, 44, 1, "#dfe5ee"), t.ret(0, 35, 44, 1, "#8f94ad")
    return t


def satelite():
    t = Tela(40, 26)
    for x in (0, 26):
        t.ret(x, 7, 14, 10, CONTORNO), t.ret(x + 1, 8, 12, 8, "#6352ad")
        for i in range(3):
            t.ret(x + 1 + i * 4, 8, 1, 8, "#a689f2")
        t.ret(x + 1, 11, 12, 1, "#a689f2")
    t.peca(t.caixa(13.5, 4, 26.5, 19, 3), "metal", brilho="#ffffff")
    t.ret(16, 9, 8, 4, CONTORNO), t.ret(17, 10, 6, 2, "#ff2f57"), t.px(18, 10, "#ffffff")
    t.peca(np.maximum(t.elipse(20, 19, 5, 5), 19 - t.Y), "roxo")
    t.ret(20, 24, 1, 2, "#ffe36b"), t.ret(19, 0, 2, 4, "#a9b0c2"), t.px(19, 0, "#ff2f57"), t.px(20, 0, "#ff2f57")
    return t


def planeta():
    t = Tela(44, 34)
    anel = menos(t.elipse(22, 17, 21, 6, -14), t.elipse(22, 17, 16.5, 3.4, -14))
    t.peca(np.maximum(anel, t.Y - 17 + (t.X - 22) * 0.25), "ouro", volume=0.4)
    t.peca(t.elipse(22, 17, 12.5), "roxo", brilho="#ffffff", corte_brilho=0.9)
    for x, y, w in ((15, 12, 5), (21, 9, 4), (25, 18, 6), (17, 22, 5), (13, 17, 3), (24, 25, 3)):
        t.ret(x, y, w, 2, "#4b4796"), t.ret(x + 1, y + 2, max(1, w - 2), 1, "#4b4796")
    t.peca(np.maximum(anel, 17 - t.Y - (t.X - 22) * 0.25), "ouro", volume=0.4)
    t.ret(20, 1, 4, 3, "#4aa75f"), t.ret(21, 0, 1, 2, "#74753c")
    return t


# ------------------------------------------------------------------ as que so a segunda horta tem. O roxo da composteira e do espantalho e o de quem caiu (atlas.ts)
SACO = ["#7a5a30", "#b08a4c", "#d8b878", "#f0dca8"]
TERRA = ["#3a2230", "#5a3a38", "#7a5242", "#966a50"]


def composteira():
    t = Tela(36, 34)
    t.peca(np.maximum(t.elipse(18, 17, 14, 9.6), t.Y - 20), TERRA)
    # o que sobrou da horta velha: casca, ovo e banana. E a minhoca, que ja se sente em casa
    t.peca(t.curva((6.5, 15.5), (8, 10), (14, 11), 1.6), "roxo", volume=0.7)
    t.peca(t.curva((25, 16), (24.5, 7), (30, 9.6), 1.5), "rosa", volume=0.7)
    t.px(29, 8, PRETO), t.px(31, 8, PRETO), t.px(30, 10, "#6b2450")
    t.carimbo(16, 14, [".WWW.", "WWWWW", "WKWKW"], {"W": "#ffffff", "K": "#c3cadb"})
    t.carimbo(9, 14, ["..Y.", "YYYY", "Y..Y"], {"Y": "#ffe36b"})
    # a muda nova, que ja nasce por cima
    t.ret(18, 5, 1, 6, "#2f7a5c"), t.peca(t.elipse(14.6, 5, 3.4, 2.1, 26), "verde"), t.peca(t.elipse(22, 3.6, 3.4, 2.1, -26), "verde")
    # as ripas, com o escuro entre uma e outra
    t.ret(2, 18, 32, 15, CONTORNO)
    for y in (19, 24, 29):
        t.ret(3, y, 30, 3, "#b57a52"), t.ret(3, y, 30, 1, "#dca772"), t.ret(3, y + 2, 30, 1, "#8a5742")
    for x in (3, 29):
        t.ret(x - 1, 17, 6, 17, CONTORNO), t.ret(x, 18, 4, 15, "#8a5742"), t.ret(x, 18, 1, 15, "#b57a52")
        for y in (20, 25, 30):
            t.px(x + 2, y, "#c4d3e2")
    return t


def espantalho():
    t = Tela(40, 46)
    t.ret(18, 30, 4, 16, CONTORNO), t.ret(19, 30, 2, 15, "#8a5742"), t.ret(19, 30, 1, 15, "#b57a52")
    # palha escapando das mangas e da barra
    for x, y, dx, dy in ((4, 21, -4, -2), (4, 23, -4, 1), (5, 24, -3, 4), (35, 21, 4, -2), (35, 23, 4, 1), (34, 24, 3, 4)):
        t.lin(x, y, x + dx, y + dy, "#8a5a1e", 3)
    for x, y, dx, dy in ((4, 21, -4, -2), (4, 23, -4, 1), (5, 24, -3, 4), (35, 21, 4, -2), (35, 23, 4, 1), (34, 24, 3, 4)):
        t.lin(x, y, x + dx, y + dy, "#f4cd68")
    for x, dx in ((14, -1), (17, 0), (20, 0), (23, 0), (26, 1)):
        t.lin(x, 35, x + dx, 39, "#8a5a1e", 3)
    for x, dx in ((14, -1), (17, 0), (20, 0), (23, 0), (26, 1)):
        t.lin(x, 35, x + dx, 39, "#f4cd68")
    # a farda do governo passado, com ombreira e tudo
    t.peca(uniao(t.capsula(6, 22.5, 34, 22.5, 3), t.poligono([(13, 20), (27, 20), (29, 36), (11, 36)])), "roxo", volume=0.8)
    t.ret(5, 20, 1, 5, "#ffe066"), t.ret(34, 20, 1, 5, "#ffe066")
    for x in (10, 26):
        t.ret(x, 18, 5, 3, CONTORNO), t.ret(x + 1, 19, 3, 1, "#ffe066"), t.ret(x + 1, 20, 3, 1, "#c07f1e")
    t.pol([(17, 19), (23, 19), (20, 26)], "#ffffff"), t.ret(19, 20, 2, 5, "#d8394a"), t.px(20, 25, "#d8394a")
    for y in (28, 32):
        t.px(18, y, "#ffe066"), t.px(22, y, "#ffe066")
    # medalhas: tres tampinhas
    for x, y, c in ((12, 26, "#d8394a"), (15, 29, "#ffe36b"), (12, 31, "#6fb0ee")):
        t.carimbo(x, y, [".C.", "CMC", ".C."], {"C": "#f4fbff", "M": c})
    # a cabeca e um saco amarrado
    t.peca(t.elipse(20, 12, 7, 6.4), SACO)
    t.ret(17, 18, 7, 2, "#8a5742"), t.ret(17, 18, 7, 1, "#b57a52")
    t.carimbo(15, 10, ["K.K....KK", ".K.....KK", "K.K......"], {"K": PRETO})
    t.ret(16, 15, 9, 1, PRETO)
    for x in (17, 19, 21, 23):
        t.px(x, 14, PRETO), t.px(x, 16, PRETO)
    # e a coroa, torta
    t.peca(t.poligono([(12.4, 6.4), (10.8, 0.6), (15, 3.4), (17.4, -0.4), (20.4, 2.4), (24.6, -1.6), (25.2, 4.2)]), "ouro", volume=0.6)
    t.px(16, 4, "#ff2f57"), t.px(21, 3, "#6fd0ff")
    # o corvo ja se acostumou
    t.carimbo(28, 13, ["..KKK..", ".KKWKYY", "KKKKK..", "KKKKK..", ".KKK...", "..O.O.."], {"K": "#1a1526", "W": "#ffffff", "Y": "#f0b429", "O": "#f0b429"})
    return t


def colmeia():
    t = Tela(30, 36)
    # o banquinho
    for x in (5, 22):
        t.ret(x - 1, 28, 5, 8, CONTORNO), t.ret(x, 28, 3, 7, "#8a5742")
    t.ret(1, 26, 28, 4, CONTORNO), t.ret(2, 27, 26, 2, "#b57a52"), t.ret(2, 27, 26, 1, "#dca772")
    # palha enrolada, um anel em cima do outro
    for y, r in ((23.4, 12.4), (18.6, 11.6), (13.8, 9.8), (9, 7), (5, 3.8)):
        t.peca(t.capsula(15 - r + 2.6, y, 15 + r - 2.6, y, 2.6), "ouro", volume=0.8)
    # a porta, e o mel que ninguem limpou
    t.ret(12, 18, 6, 6, CONTORNO), t.ret(13, 17, 4, 8, CONTORNO), t.ret(13, 19, 4, 4, "#3a2230")
    t.ret(18, 21, 2, 5, "#ea8a2c"), t.ret(18, 21, 1, 4, "#ffb84a"), t.ret(20, 23, 1, 5, "#ea8a2c"), t.px(20, 28, "#ffb84a")
    return t


def abelha(asa):
    t = Tela(9, 8)
    t.carimbo(0, 0, [["..WW.WW..", "..WWWWW..", "...WWW...", ".KKKKKKK.", "KYYKYKYKK", "KYYKYKYYK", ".KKKKKKK."],
                     [".........", ".WWW.....", "WWWWW....", ".KKKKKKK.", "KYYKYKYKK", "KYYKYKYYK", ".KKKKKKK."]][asa], {"W": "#f4fbff", "Y": "#ffe36b", "K": CONTORNO})
    return t


DEDO = [".......KKKK.....", "......KWWWWKK...", ".KKKKKKWWWWWWKK.", "KWWWWWWWWWWWWWWK", "KWWWWWWWWWWWWWWK", ".KKKKKKwWWWWWWWK", ".....KWWwWWWWWWK", ".....KKKKwWWWWWK",
        ".....KWWWwWWWWK.", "......KKKKwWWWK.", ".....KWWWwWWWK..", "......KKKKKKK..."]


def mao(luva=False):
    """A mao da Maozinha, apontando pra esquerda. Com a Luva de Boxe ela para de apontar."""
    t = Tela(20, 16)
    if luva:
        t.peca(t.caixa(13, 4, 19, 12, 1.4), "branco")
        t.peca(uniao(t.elipse(7.6, 7.4, 6.8, 6), t.capsula(8, 11, 12, 10, 3)), "vermelho", brilho="#ffffff", corte_brilho=0.88)
        t.lin(4, 11, 10, 11, "#9c2340"), t.ret(15, 5, 1, 7, "#d8394a")
    else:
        t.carimbo(0, 2, DEDO, {"K": CONTORNO, "W": "#ffffff", "w": "#c3cadb"})
        t.ret(15, 5, 4, 7, CONTORNO), t.ret(16, 6, 2, 5, "#d8394a"), t.ret(16, 6, 2, 1, "#f46a5c")
    return t


def maozinha_pe():
    """O motor e o poste de onde sai o braco."""
    t = Tela(20, 30)
    t.ret(8, 6, 5, 18, CONTORNO), t.ret(9, 6, 3, 18, "#8ba0bd"), t.ret(9, 6, 1, 18, "#f4fbff")
    t.peca(t.elipse(10.5, 5, 3.6), "metal", brilho="#ffffff")
    t.peca(t.caixa(2, 17, 18, 29, 1.6), "vermelho", volume=0.7)
    t.ret(5, 20, 6, 5, CONTORNO), t.ret(6, 21, 4, 3, "#fff6ea"), t.px(8, 21, "#d8394a"), t.px(8, 22, "#d8394a")
    t.ret(13, 20, 2, 2, "#ffe36b"), t.ret(13, 24, 2, 2, "#7dff8a")
    return t


def maozinha():
    t = Tela(38, 34)
    t.colar(maozinha_pe(), 18, 4)
    t.lin(29, 9, 23, 4, CONTORNO, 4), t.lin(23, 4, 17, 9, CONTORNO, 4), t.lin(29, 9, 23, 4, "#8ba0bd", 2), t.lin(23, 4, 17, 9, "#c4d3e2", 2)
    t.colar(mao(), 0, 2)
    t.peca(t.elipse(28.5, 9, 3.2), "metal", brilho="#ffffff")
    return t


# ------------------------------------------------------------------ cenario solto
def celeiro(ato=1):
    t = Tela(46, 46)
    par, tel = ("#b5394a", "#5b3a63") if ato < 3 else ("#6a2a7a", "#2a1a4a")
    claro, escuro = misturar(par, "#ffffff", 0.18), misturar(par, "#000000", 0.25)
    t.pol([(4, 20), (10, 9), (23, 2), (36, 9), (42, 20), (42, 45), (4, 45)], CONTORNO)
    t.pol([(5, 20), (11, 10), (23, 4), (35, 10), (41, 20), (41, 44), (5, 44)], par)
    for x in range(8, 41, 4):
        t.ret(x, 20, 1, 24, escuro)
    t.ret(5, 20, 2, 24, claro)
    for a, b in (((2, 21), (9, 9)), ((9, 9), (23, 1)), ((23, 1), (37, 9)), ((37, 9), (44, 21))):
        t.lin(*a, *b, CONTORNO, 4), t.lin(*a, *b, tel, 2)
    t.ret(19, 9, 9, 8, CONTORNO), t.ret(20, 10, 7, 6, "#3a2230"), t.lin(20, 10, 26, 15, "#fff6ea"), t.lin(26, 10, 20, 15, "#fff6ea")
    # porta
    t.ret(6, 27, 15, 18, CONTORNO), t.ret(7, 28, 13, 17, "#8a5742" if ato < 3 else "#3d1f55")
    t.lin(7, 28, 19, 44, "#fff6ea"), t.lin(19, 28, 7, 44, "#fff6ea"), t.ret(7, 28, 13, 1, "#fff6ea"), t.ret(7, 28, 1, 17, "#fff6ea"), t.ret(19, 28, 1, 17, "#fff6ea")
    # placa dos mandamentos
    t.ret(24, 24, 16, 17, CONTORNO), t.ret(25, 25, 14, 15, "#f4e2b8" if ato < 3 else "#cbb4e8")
    for i, w in enumerate((10, 11, 9, 11, 8)):
        t.ret(26, 27 + i * 3 - (1 if i else 0), w, 1, "#4a2618" if ato < 3 else "#2a1040")
    if ato == 2:
        t.ret(12, 21, 22, 3, "#d8394a"), t.ret(12, 21, 22, 1, "#f46a5c")
    return t


def raposa(acordada=False):
    t = Tela(30, 22)
    lar = ["#a84a12", "#d96a18", "#fb8b1e", "#ffb04a"]
    t.peca(t.elipse(17, 14, 11, 6.6), lar)
    if acordada:
        t.peca(uniao(t.poligono([(2, 8), (3, 0.5), (8, 4)]), t.poligono([(14, 8), (13, 0.5), (8, 4)])), lar, volume=0.5)
        t.peca(t.elipse(8, 9, 6.8, 5.6), lar)
        t.peca(np.maximum(t.elipse(8, 11.4, 5.4, 3), 10 - t.Y), "branco", linha=False, volume=0.5)
        t.ret(5, 8, 1, 2, PRETO), t.ret(10, 8, 1, 2, PRETO), t.ret(7, 11, 2, 1, PRETO)
    else:
        t.peca(uniao(t.poligono([(2, 12), (3, 5), (8, 8)]), t.poligono([(14, 12), (13, 5), (8, 8)])), lar, volume=0.5)
        t.peca(t.elipse(8, 13.4, 6.8, 5.4), lar)
        t.peca(np.maximum(t.elipse(8, 16, 5.4, 2.8), 14.6 - t.Y), "branco", linha=False, volume=0.5)
        t.ret(4, 13, 3, 1, PRETO), t.ret(10, 13, 3, 1, PRETO), t.ret(7, 15, 2, 1, PRETO)
    t.peca(t.curva((26, 13), (28, 21), (13, 19), 3.0, 2.6), lar)
    t.peca(t.elipse(13.5, 19, 3.2, 2.4), "branco")
    return t


def panetone(comidas=0):
    """Panetone de berinjela. Cada fatia que sai mostra mais do miolo; na ultima sobra o papel."""
    t = Tela(24, 22)
    papel = ["#5f3020", "#8a4a2a", "#b87038", "#dc9c58"]
    corte = [22, 17, 12, 7, 0][comidas]
    if corte:
        t.peca(np.maximum(t.elipse(12, 8.6, 9.8, 6.6), t.Y - 11), ["#7a3a18", "#a85a22", "#cf8a3a", "#eab865"], brilho="#ffe6a8", corte_brilho=0.9)
        for x, y, c in ((6, 6, "#6352ad"), (9, 4, "#a689f2"), (14, 5, "#6352ad"), (17, 7, "#8a6bdb"), (11, 7, "#4aa75f"), (15, 8, "#d8394a"), (5, 8, "#d8394a"), (12, 3, "#d8394a"), (18, 5, "#4aa75f")):
            t.ret(x, y, 2 if c != "#4aa75f" else 1, 1, c)
        t.peca(t.poligono([(2.5, 10), (21.5, 10), (19.5, 20), (4.5, 20)]), papel, volume=0.5)
        for x in range(5, 20, 3):  # pregas da forma
            t.ret(x, 11, 1, 8, "#8a4a2a")
        t.ret(3, 14, 18, 2, "#d8394a"), t.ret(3, 14, 18, 1, "#f46a5c")
        if not comidas:  # o laco vai embora com a primeira fatia
            t.carimbo(8, 12, ["RR...RR", "RrRRRrR", ".RR.RR.", ".R...R."], {"R": "#ffe36b", "r": "#c07f1e"})
    if 0 < comidas < 4:
        t.apagar(corte, 0, t.w, t.h)
        # a faca passou: o miolo aparece de lado, com o mesmo perfil do pao
        topo = 8.6 - 6.6 * np.sqrt(max(0, 1 - ((corte - 12) / 9.8) ** 2))
        perfil = uniao(t.elipse(corte, topo + 7, 3.4, 7), t.caixa(corte - 3.4, topo + 6, corte + 3.4, 24, 0.5))
        t.peca(np.maximum(perfil, t.Y - 19), ["#dca04c", "#f7d58a", "#ffe9b0", "#fff6d8"], volume=0.5)
        for x, y, c in ((-1, 5, "#6352ad"), (1, 8, "#d8394a"), (-2, 11, "#8a6bdb"), (1, 14, "#6352ad")):
            if topo + y < 18:
                t.px(corte + x, int(topo + y), c)
    # o pratinho de papel fica ate o fim, com as migalhas de quem ja comeu
    t.ret(0, 19, 24, 3, CONTORNO), t.ret(1, 20, 22, 1, "#fff6ea"), t.ret(3, 21, 18, 1, "#c3a98c")
    for x, y, c in ((22, 18, "#eab865"), (19, 18, "#ffe9b0"), (15, 18, "#eab865"), (11, 18, "#8a6bdb"), (8, 18, "#ffe9b0"), (4, 18, "#eab865")):
        if comidas and x > corte + (3 if corte else 0):
            t.px(x, y, c)
    return t


def nuvem(n):
    t = Tela(40, 18)
    bolas = [((9, 12, 7, 5), (18, 8, 9, 7), (28, 11, 9, 6)), ((8, 12, 6, 4), (17, 10, 8, 6), (25, 12, 6, 4)), ((12, 11, 10, 6), (24, 9, 9, 7), (32, 12, 6, 4))][n]
    d = np.maximum(uniao(*[t.elipse(*b) for b in bolas]), t.Y - 15)
    t.peca(d, ["#bcd6ee", "#e6f1fb", "#ffffff"], linha=False, volume=0.9, cortes=[-0.05, 0.35])
    return t


def pe_berinjela(n=0):
    t = Tela(20, 22)
    g1, g2 = ["#1d4f44", "#2f7a5c", "#4aa75f"], ["#2f7a5c", "#4aa75f", "#7cc25a"]
    t.peca(t.elipse(5.5, 7, 4.8, 3.3, 45), g1), t.peca(t.elipse(14.5, 7, 4.8, 3.3, -45), g1), t.peca(t.elipse(10, 5, 3.4, 4.4), g1)
    if n != 1:
        berinjelinha(t, 5, 16, 0.75, 10), berinjelinha(t, 15, 16.5, 0.75, -10)
    t.peca(t.elipse(5, 11, 4.4, 3.2, 14), g2), t.peca(t.elipse(15, 11, 4.4, 3.2, -14), g2)
    if n != 2:
        berinjelinha(t, 10, 17, 0.85, 0)
    t.peca(t.elipse(10, 10.6, 3.8, 3.4), g2)
    return t


# ------------------------------------------------------------------ itens de luta
def projetil(ang, cor="roxo"):
    t = Tela(11, 11)
    t.peca(t.elipse(5.5, 5.8, 2.7, 4.1, ang), cor)
    a = np.deg2rad(ang)
    x, y = 5.5 + np.sin(a) * 4, 5.8 - np.cos(a) * 4
    t.ret(int(round(x)) - 1, int(round(y)) - 1, 2, 2, "#4aa75f")
    return t


def dourada():
    t = Tela(24, 28)
    t.peca(t.elipse(11, 17.5, 7, 9, 16), "ouro", brilho="#ffffff", corte_brilho=0.72)
    t.peca(uniao(t.elipse(14.5, 7.4, 6, 2.6, 16), t.capsula(10, 8, 8.6, 12, 1.4, 0.6), t.capsula(15, 9, 15, 13, 1.4, 0.6), t.capsula(19, 9, 20.6, 12, 1.4, 0.6)), "verde")
    t.peca(t.curva((15, 6), (15, 2), (18, 1.6), 1.2), "caule")
    t.ret(8, 16, 1, 2, "#7a4a14"), t.ret(12, 17, 1, 2, "#7a4a14"), t.carimbo(8, 20, ["K..K", ".KK."], {"K": "#7a4a14"})
    return t


def tomate():
    t = Tela(16, 16)
    t.peca(t.elipse(8, 9, 6.4, 6), "vermelho", brilho="#ffffff", corte_brilho=0.85)
    t.carimbo(5, 1, ["..G...", "G.GG.G", ".GGGG."], {"G": "#4aa75f"})
    return t


def mamao():
    t = Tela(16, 18)
    t.peca(t.elipse(8, 9.5, 5.6, 7.4, 20), "laranja", brilho="#ffffff", corte_brilho=0.86)
    t.ret(9, 1, 2, 2, "#4d3f22")
    return t


def banana():
    t = Tela(18, 16)
    t.peca(menos(t.elipse(9, 5, 8, 9), t.elipse(9, 1.6, 7.6, 7.4)), "amarelo")
    t.ret(1, 4, 2, 2, "#4d3f22"), t.ret(15, 4, 2, 2, "#4d3f22")
    return t


def conta():
    t = Tela(24, 32)
    t.ret(1, 1, 22, 28, CONTORNO), t.ret(2, 2, 20, 26, "#fffdf2")
    for i in range(10):
        t.ret(2 + i * 2, 28 + (i % 2), 2, 1, "#fffdf2" if i % 2 else CONTORNO)
    for y, w in ((5, 12), (8, 9), (11, 13), (14, 8)):
        t.ret(4, y, w, 1, "#8f94ad"), t.ret(19 - 2, y, 3, 1, "#4c4d66")
    t.ret(4, 17, 16, 1, "#231c35")
    t.carimbo(5, 20, ["#..##..#..#", "#.#..#...#.", "#.#..#..#..", "#..##..#..#"], {"#": "#d8394a"})
    return t


def dez_por_cento():
    """O segundo papel do Jair: opcional, diz ali embaixo."""
    t = Tela(24, 22)
    t.ret(1, 1, 22, 18, CONTORNO), t.ret(2, 2, 20, 16, "#fffdf2")
    for i in range(10):
        t.ret(2 + i * 2, 18 + (i % 2), 2, 1, "#fffdf2" if i % 2 else CONTORNO)
    t.carimbo(4, 5, [".#..##..#..#", "##.#..#...#.", ".#.#..#..#..", ".#.#..#.#...", "###.##.#...#"], {"#": "#d8394a"})
    t.ret(4, 13, 16, 1, "#8f94ad"), t.ret(4, 15, 10, 1, "#8f94ad")
    return t


def couvert():
    """O terceiro: pao, manteiga e ninguem pediu."""
    t = Tela(32, 24)
    for x, y, a in ((9, 9, -24), (22, 8, 20), (15.5, 6.5, 0)):
        t.peca(t.elipse(x, y, 6.6, 4.2, a), ["#8a5742", "#c98a4a", "#eab865", "#ffe0a0"])
        t.lin(int(x) - 2, int(y) - 2, int(x) + 1, int(y) + 1, "#8a5742")
    t.peca(t.poligono([(2, 11), (30, 11), (26, 22), (6, 22)]), "madeira")
    for x in range(5, 28, 4):
        t.ret(x, 13, 2, 2, "#5f3a3a"), t.ret(x + 2, 16, 2, 2, "#5f3a3a"), t.ret(x, 19, 2, 2, "#5f3a3a")
    t.ret(1, 10, 30, 1, CONTORNO), t.ret(2, 11, 28, 2, "#dca772")
    return t


def espuminha():
    t = Tela(22, 20)
    t.peca(uniao(t.elipse(8, 11, 6, 6), t.elipse(14, 9, 6, 6), t.elipse(12, 13, 7, 5)), ["#c9b8e8", "#e6daf7", "#f8f2ff", "#ffffff"], volume=0.9)
    for x, y in ((6, 9), (14, 6)):
        t.ret(x, y, 2, 1, "#ffffff"), t.ret(x, y + 2, 2, 1, "#bfa8e2")
    return t


def espuma(n):
    t = Tela(30, 26)
    bolas = [((9, 14, 8, 7), (18, 11, 9, 8), (22, 17, 7, 6), (13, 19, 8, 5)), ((8, 15, 7, 7), (16, 9, 8, 7), (23, 14, 6, 7), (15, 19, 9, 5))][n]
    t.peca(uniao(*[t.elipse(*b) for b in bolas]), ["#c9b8e8", "#e6daf7", "#f8f2ff", "#ffffff"], volume=0.9)
    for x, y, r in ((8, 12, 1.6), (18, 8, 2), (22, 16, 1.4), (13, 18, 1.8)):
        t.ret(int(x), int(y), 2, 1, "#ffffff"), t.ret(int(x), int(y) + 2, 2, 1, "#bfa8e2")
    return t


def aviao():
    t = Tela(46, 24)
    t.peca(t.poligono([(38, 3), (45, 3), (43, 14), (34, 13)]), "vermelho")
    t.peca(uniao(t.capsula(9, 14, 40, 12, 5, 2.6)), "amarelo", brilho="#ffffff")
    t.ret(14, 3, 18, 3, CONTORNO), t.ret(15, 4, 16, 1, "#f46a5c"), t.ret(12, 17, 22, 3, CONTORNO), t.ret(13, 18, 20, 1, "#f46a5c")
    for x in (17, 28):
        t.ret(x, 6, 1, 12, CONTORNO)
    t.peca(np.maximum(t.elipse(21, 10, 4, 4), t.Y - 11), VIDRO)
    t.ret(3, 6, 1, 16, "#dfe5ee"), t.ret(4, 13, 2, 2, CONTORNO), t.peca(t.elipse(17, 22, 1.8), "preto")
    t.ret(10, 12, 1, 2, PRETO), t.ret(14, 12, 1, 2, PRETO), t.carimbo(10, 16, ["KKKKK"], ROSTO)
    return t


def formulario():
    t = Tela(26, 30)
    t.ret(1, 1, 24, 28, CONTORNO), t.ret(2, 2, 22, 26, "#ffffff"), t.pol([(19, 2), (24, 2), (24, 7)], "#c3cadb")
    t.ret(4, 4, 8, 2, "#2f7a5c"), t.ret(4, 7, 13, 1, "#a9b0c2")
    for y in (20, 22, 24):
        t.ret(4, y, 18 - (y % 5), 1, "#a9b0c2")
    return t


def carimbado():
    t = formulario()
    t.ret(5, 10, 16, 9, "#d8394a"), t.ret(6, 11, 14, 7, "#ffffff")
    t.carimbo(8, 12, ["##..#.#", "#.#.##.", "#.#.##.", "##..#.#", "......."], {"#": "#d8394a"})
    return t


def veto():
    t = Tela(38, 22)
    t.peca(t.caixa(1, 1, 37, 21, 4), "vermelho")
    t.carimbo(6, 7, ["#...#.####.####.####", "#...#.#.....#...#..#", "#...#.###...#...#..#", ".#.#..#.....#...#..#", "..#...####..#...####"], {"#": "#ffffff"})
    return t


def bola():
    t = Tela(20, 14)
    t.peca(t.elipse(10, 7, 8.6, 5), "roxo", brilho="#ffffff", corte_brilho=0.9)
    t.ret(6, 6, 8, 1, "#ffffff")
    for x in (7, 9, 11, 13):
        t.ret(x, 5, 1, 3, "#ffffff")
    t.ret(17, 5, 3, 2, "#4aa75f")
    return t


def drink():
    t = Tela(18, 24)
    t.pol([(1, 4), (16, 4), (9, 13), (8, 13)], CONTORNO), t.pol([(3, 5), (14, 5), (9, 12), (8, 12)], "#8a6bdb")
    t.ret(3, 5, 12, 1, "#d8c8ff"), t.ret(8, 13, 2, 7, "#dff4ff"), t.ret(7, 13, 1, 7, CONTORNO), t.ret(10, 13, 1, 7, CONTORNO)
    t.ret(4, 20, 10, 2, "#dff4ff"), t.ret(3, 19, 4, 1, CONTORNO), t.ret(11, 19, 4, 1, CONTORNO), t.ret(3, 22, 12, 1, CONTORNO), t.ret(3, 20, 1, 2, CONTORNO), t.ret(14, 20, 1, 2, CONTORNO)
    t.lin(11, 6, 15, 0, "#dca772"), t.peca(t.elipse(15, 2, 1.8), "roxo")
    return t


def cafe():
    t = Tela(22, 20)
    t.peca(menos(t.elipse(17.5, 12, 3.4, 3.4), t.elipse(17.5, 12, 1.6, 1.6)), "branco")
    t.peca(t.poligono([(3, 8), (17, 8), (15, 18), (5, 18)]), "branco")
    t.peca(t.elipse(10, 8, 7, 1.9), ["#231410", "#3a2018", "#5a3424"], volume=0.4)
    for x, y in ((7, 4), (8, 2), (12, 4), (11, 2), (12, 0)):
        t.px(x, y, "#ffffff")
    return t


# ------------------------------------------------------------------ pratos da introducao
def prato(tipo, rampa="roxo", polpa="#f4ecc8"):
    t = Tela(44, 30)
    r = RAMPAS[rampa] if isinstance(rampa, str) else rampa
    if tipo == "lasanha":
        t.peca(t.caixa(2, 10, 42, 28, 3), "vermelho")
        t.peca(t.caixa(5, 8, 39, 22, 2), "amarelo", volume=0.6)
        for x, y in ((8, 11), (17, 13), (26, 11), (33, 14), (12, 17), (22, 18), (30, 18)):
            t.ret(x, y, 4, 2, "#d8394a"), t.px(x + 1, y, "#f46a5c")
        for x in (10, 20, 30):
            t.ret(x, 9, 5, 1, r[2]), t.ret(x, 10, 5, 1, polpa)
        t.ret(5, 22, 34, 1, r[1])
    elif tipo == "recheada":
        t.peca(t.elipse(22, 24, 21, 5), "branco", volume=0.6)
        for cx in (13, 31):
            t.peca(t.elipse(cx, 18, 8.6, 6.4), r)
            t.peca(np.maximum(t.elipse(cx, 15, 7, 3.6), t.Y - 17), "vermelho", volume=0.6)
            t.ret(cx - 4, 13, 8, 1, "#ffe36b"), t.px(cx - 2, 12, "#4aa75f"), t.px(cx + 2, 14, "#4aa75f")
    elif tipo == "grelhada":
        t.peca(t.elipse(22, 23, 21, 6), "cinza", volume=0.6)
        for i, x in enumerate((9, 17, 25, 33)):
            t.peca(t.elipse(x + 1, 19 - i % 2, 5.4, 4.6), r)
            t.peca(t.elipse(x + 1, 18 - i % 2, 4, 3.3), [misturar(polpa, "#8a5742", 0.35), polpa, misturar(polpa, "#ffffff", 0.4)], linha=False, volume=0.5)
            t.lin(x - 1, 17 - i % 2, x + 3, 16 - i % 2, "#8a5742"), t.lin(x - 1, 20 - i % 2, x + 3, 19 - i % 2, "#8a5742")
    elif tipo == "pasta":
        t.peca(t.poligono([(5, 14), (39, 14), (32, 28), (12, 28)]), "azul")
        t.peca(t.elipse(22, 14, 17, 4.4), [misturar(polpa, r[2], 0.45), misturar(polpa, r[2], 0.25), polpa], volume=0.6)
        t.ret(18, 12, 7, 1, "#c98a22"), t.ret(20, 15, 8, 1, "#c98a22"), t.ret(14, 13, 2, 2, "#4aa75f"), t.px(29, 13, "#4aa75f")
        t.peca(t.elipse(37, 7, 6, 4, -24), PALHA)
    return t


# ------------------------------------------------------------------ icones (16x16 salvo aviso)
def ic(linhas, pal, contorno=True):
    h, w = len(linhas), max(len(l) for l in linhas)
    t = Tela(w + 2, h + 2)
    t.carimbo(1, 1, linhas, pal)
    if contorno:
        t.contornar()
    return t


def icone_berinjela():
    t = Tela(16, 16)
    t.peca(t.elipse(6.6, 9.6, 4.2, 5.4, 32), "roxo", brilho="#d8c8ff", corte_brilho=0.75)
    t.peca(uniao(t.elipse(10.6, 4.6, 3.4, 2, 32), t.capsula(8, 4, 6.6, 6, 0.9, 0.5), t.capsula(11, 6, 11.4, 8.4, 0.9, 0.5)), "verde")
    t.ret(12, 1, 2, 2, "#74753c")
    return t


def icone_gema():
    t = Tela(13, 15)
    t.carimbo(1, 1, ["...KKKKK...", ".KKPPPMMKK.", ".KPPMMMMMK.", "KPPMMMMMVVK", "KPMPMMMMVVK", "KPMPMMMMVVK", "KPMPMMMMVVK",
                     "KMMPMMMMVVK", "KMMPMMMVVVK", "KMMMMMMVVVK", ".KMMMVVVVK.", ".KKMVVVVKK.", "...KKKKK..."],
              {"K": CONTORNO, "P": "#ffd4f4", "M": "#e03cf0", "V": "#8a2bff"})
    return t


def icone_semente():
    t = Tela(12, 14)
    t.peca(t.elipse(6, 7.6, 3.8, 5.2, 14), ["#8a6a3a", "#c9a35c", "#f0d898", "#fff6d8"], brilho="#ffffff")
    t.lin(6, 5, 5, 10, "#8a6a3a")
    return t


CURSOR = ["K..........", "KK.........", "KWK........", "KWWK.......", "KWWWK......", "KWWWWK.....", "KWWWWWK....", "KWWWWWWK...",
          "KWWWWWWWK..", "KWWWWWKKKK.", "KWWKWWK....", "KWK.KWWK...", "KK..KWWK...", ".....KWWK..", ".....KKKK.."]


def icone_clique():
    t = Tela(16, 18)
    t.carimbo(2, 1, CURSOR, {"K": CONTORNO, "W": "#ffffff"})
    return t


def icone_superclique():
    t = Tela(18, 18)
    t.carimbo(4, 2, CURSOR, {"K": CONTORNO, "W": "#fff6b8"})
    for x, y in ((2, 4), (14, 3), (15, 11), (2, 13)):
        t.carimbo(x - 1, y - 1, [".Y.", "YYY", ".Y."], {"Y": "#f0b429"})
    return t


def icone_pesticida():
    t = Tela(14, 20)
    t.peca(t.caixa(2, 6, 12, 19, 2), "verde", brilho="#ffffff")
    t.peca(t.caixa(4, 2.4, 10, 6, 1), "metal"), t.ret(6, 0, 3, 2, "#ffffff"), t.ret(5, 0, 1, 2, CONTORNO), t.ret(9, 0, 1, 2, CONTORNO)
    t.ret(3, 9, 8, 3, "#ff2f57"), t.px(4, 14, PRETO), t.px(9, 14, PRETO), t.carimbo(4, 15, ["K....K", ".KKKK."], ROSTO)
    return t


ICONES = {
    "trofeu": (["YYYYYYYYYY", "Y.YWYYYY.Y", "Y.YWYYYY.Y", ".YYWYYYYY.", "...YYYY...", "....YY....", "....YY....", "..OOOOOO..", "..OOOOOO.."], {"Y": "#f0b429", "W": "#fffbd0", "O": "#8a5742"}),
    "camiseta": ([".LR....RR.", "LRRRKKRRRR", "LRRRRRRRRD", ".RRRYRRRD.", "..RYYYRR..", "..RRYRRD..", "..RRRRRD..", "..RRRRRD..", "..RRRRDD.."], {"R": "#8a6bdb", "L": "#a689f2", "D": "#6352ad", "K": "#4b4796", "Y": "#ffe36b"}),
    "cesta": (["...B..B...", "..B....B..", ".B......B.", "BBBBBBBBBB", "BDBDBDBDBB", ".BDBDBDBB.", ".BBDBDBDB.", "..BBBBBB.."], {"B": "#dca772", "D": "#8a5742"}),
    "globo": (["...VVVV...", ".VVAAAVVV.", ".VAAAVVVA.", "VVVAAVVAAA", "AVVVAAAVVA", "AAVVAAAVVA", "AAAVAAAAVA", ".AAVVAAAA.", ".AAAVVAAA.", "...AAAA..."], {"V": "#7cc25a", "A": "#3f9fe0"}),
    "jornal": (["WWWWWWWWWW.", "WKKKKKKKKWG", "WWWWWWWWWWG", "WGGGWKKKKWG", "WGGGWWWWWWG", "WGGGWKKKKWG", "WWWWWWWWWWG", "WKKKKKKKKWG", "WWWWWWWWWWG"], {"W": "#ffffff", "K": "#4c4d66", "G": "#a9b0c2"}),
    "planilha": (["VVVVVVVVVVV", "VWVVVVVVVVV", "WWWWWWWWWWW", "WKKWGRRRRRG", "WWWWWWWWWWW", "WKKWGRRRWWG", "WWWWWWWWWWW", "WKKWGRWWWWG", "WWWWWWWWWWW"], {"V": "#8a6bdb", "W": "#ffffff", "K": "#4c4d66", "G": "#c4cad8", "R": "#8a6bdb"}),
    "foto": (["WWWWWWWWWW", "WAAAAAYYAW", "WAAAAAYYAW", "WAABBAAAAW", "WABBBBAAAW", "WABBBBGGGW", "WGGGGGGGGW", "WWWWWWWWWW", "WWWWWWWWWW"], {"W": "#ffffff", "A": "#6fb0ee", "Y": "#ffe36b", "B": "#8a6bdb", "G": "#7cc25a"}),
    "controles": ([".YY.......", "GYYGGGGGGG", ".YY.......", "......YY..", "GGGGGGYYGG", "......YY..", "...YY.....", "GGGYYGGGGG", "...YY....."], {"G": "#dfe5ee", "Y": "#f0b429"}),
    "lua": (["...WWYY...", "..WYYO....", ".WYYO.....", "WYYO...S..", "WYYO..SSS.", "WYYY...S..", "YYYYO.....", ".YYYYOO.YO", "..YYYYYYO.", "...OYYOO.."], {"Y": "#ffe36b", "W": "#fffbd0", "O": "#f0b429", "S": "#ffffff"}),
    "mais": (["...GG...", ".GGGGGG.", ".GG..GG.", "GG....GG", "GG....GG", ".GG..GG.", ".GGGGGG.", "...GG..."], {"G": "#dfe5ee"}),
    "cadeado": (["..GGGG..", ".GG..GG.", ".GG..GG.", "YYYYYYYY", "YYYKKYYY", "YYYKKYYY", "YYYYYYYY"], {"G": "#a9b0c2", "Y": "#f0b429", "K": "#3a2230"}),
    "certo": ([".......GG", "......GGG", "GG...GGG.", "GGG.GGG..", ".GGGGG...", "..GGG....", "...G....."], {"G": "#7cff6a"}),
    "alerta": (["RRR", "RRR", "RRR", ".R.", "...", "RRR", "RRR"], {"R": "#ff2f57"}),
    "som": (["...G.....", "..GG..W..", "GGGG.W.W.", "GGGG.W.W.", "GGGG.W.W.", "..GG..W..", "...G....."], {"G": "#ffffff", "W": "#b8e0ff"}),
    "som_mudo": (["...G.....", "..GG.R.R.", "GGGG.R.R.", "GGGG..R..", "GGGG.R.R.", "..GG.R.R.", "...G....."], {"G": "#ffffff", "R": "#ff2f57"}),
    "nota": (["..WWWWW", "..WWWWW", "..W...W", "..W...W", "..W...W", "WWW.WWW", "WWW.WWW"], {"W": "#ffffff"}),
    "nota_muda": (["..WWWWR", "..WWWRW", "..W.R.W", "..WR..W", "..R...W", "WRW.WWW", "RWW.WWW"], {"W": "#ffffff", "R": "#ff2f57"}),
    "ampulheta": (["GGGGGGG", ".WWWWW.", "..YYY..", "...Y...", "..W.W..", ".WYYYW.", "GGGGGGG"], {"G": "#8a5742", "W": "#dff4ff", "Y": "#f0b429"}),
    "espada": ([".......WW", "......WWG", ".....WWG.", "K...WWG..", ".K.WWG...", "..KKG....", "..BKK....", ".B...K...", "B........"], {"W": "#ffffff", "G": "#a9b0c2", "K": "#f0b429", "B": "#8a5742"}),
    "voltar": (["...G...", "..GG...", ".GGGGGG", "GGGGGGG", ".GGGGGG", "..GG...", "...G..."], {"G": "#ffffff"}),
    "xis": (["GG...GG", "GGG.GGG", ".GGGGG.", "..GGG..", ".GGGGG.", "GGG.GGG", "GG...GG"], {"G": "#ffffff"}),
    "estrela": (["....Y....", "....Y....", "...YYY...", "YYYYYYYYY", ".YYYYYYY.", "..YYYYY..", "..YY.YY..", ".YY...YY."], {"Y": "#ffe066"}),
    "coracao": ([".RR.RR.", "RWRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."], {"R": "#ff2f57", "W": "#ffd4e6"}),
    # o que a raposa leva pro turno
    "marmita": (["....WWWW.....", "..WWWYYWFFF..", ".WWWWYYWFFFF.", "CCCCCCCCCCCCC", ".LMMMMMMMMMD.", ".LMMMMMMMMMD.", ".LMMMMMMMMDD.", "..MMMMMMMDD.."],
                {"W": "#ffffff", "Y": "#ffb84a", "F": "#7a3418", "C": "#f4fbff", "L": "#dfe5ee", "M": "#a9b0c2", "D": "#787c94"}),
    "garrafa": (["..CCCC...", "..CCCC...", ".MMMMMM..", ".LRRRRDMM", ".LRRRRD.M", ".YYYYYY.M", ".YYYYYY.M", ".LRRRRD.M", ".LRRRRDMM", ".LRRRRD..", ".LRRRRD..", ".MMMMMM.."],
                {"C": "#dfe5ee", "M": "#787c94", "L": "#ffa58a", "R": "#d8394a", "D": "#9c2340", "Y": "#ffe36b"}),
    "lanterna": (["........BBB..", "BBBBBBBBBBBYY", "BLLLLLLBBBBYY", "BBBRRBBBBBBYY", "DDDDDDDDDDDYY", "........DDD.."],
                 {"B": "#3f78c8", "L": "#b8e0ff", "D": "#2c4a8c", "R": "#ff2f57", "Y": "#fff6b8"}),
    "radinho": (["...........G.", "..........G..", ".........G...", "MMMMMMMMMMMMM", "MWWWWWMYYYYYM", "MWKKKWMYYRYYM", "MWKKKWMMMMMMM", "MWKKKWMKMKMKM", "MWWWWWMMMMMMM", "DDDDDDDDDDDDD"],
                {"M": "#b57a52", "W": "#dca772", "K": "#3a2230", "Y": "#ffe36b", "R": "#ff2f57", "D": "#8a5742", "G": "#c4d3e2"}),
    "gorro": (["....RRRR....", "..RRRRRRRR..", ".RRRRRRDRRR.", ".RRRRRD..WWW", "WWWWWWWW.WWW", "WWWWWWWW.WWW", ".wwwwww....."], {"R": "#d8394a", "D": "#9c2340", "W": "#ffffff", "w": "#c3cadb"}),
    # a medalha de quem ganha a revanche
    "tampinha": (["..C.CCC.C..", ".CRRRRRRRC.", "CRRRRYRRRRC", ".RRRRYRRRR.", "CRRYYYYYRRC", "CRRRYYYRRDC", "CRRRYYYRRDC", ".RRYYRYYRD.", "CRRRRRRRDDC", ".CRRRRRDDC.", "..C.CCC.C.."], {"C": "#c4d3e2", "R": "#d8394a", "D": "#9c2340", "Y": "#ffe36b"}),
    "folha": (["....VVVV", "..VVVVVC", ".VVVVVCV", ".VVVVCVV", "VVVVCVV.", "VVVCVVV.", ".VCVVV..", ".C......", "C......."], {"V": "#7cc25a", "C": "#2f7a5c"}),
}


def cadeira(cachecol=False):
    """A cabeceira do jantar do fim. A mesa cobre do assento pra baixo."""
    t = Tela(40, 50)
    ouro = ["#7a5a2c", "#a67c3a", "#c89a4a", "#ffe8a8"]
    t.peca(t.caixa(5, 8, 35, 60, 6), ouro, volume=0.5, linha=False)
    for x in (6.5, 33.5):
        t.peca(t.elipse(x, 7, 3.4), ouro, linha=False)
    t.peca(t.poligono([(13, 9), (20, 1), (27, 9)]), ouro, volume=0.6, linha=False)
    t.peca(t.caixa(8.5, 12, 31.5, 60, 4), ["#4a1030", "#7a1f3c", "#a83048"], volume=0.5, linha=False)
    for y in range(18, 50, 8):
        for x in range(14 if y % 16 == 2 else 18, 30, 8):
            t.px(x, y, "#4a1030")
    if cachecol:
        # dobrado no encosto, com a ponta esquecida pra fora
        listrar(t, t.peca(t.curva((28, 11), (29.5, 20), (27.5, 30), 3.4, 4.0), LA, volume=0.7), lambda x, y: y % 5 < 2)
        franja(t, range(24, 32, 2), 34)
        listrar(t, t.peca(t.curva((25.5, 9), (28.5, 6.8), (31.5, 9), 2.4), LA, volume=0.7), lambda x, y: y % 5 < 2)
    return t


# ------------------------------------------------------------------ particulas (sem contorno, 3 a 7 pixels)
PARTICULAS = {
    "estrela": (["..Y..", ".YYY.", "YYWYY", ".YYY.", "..Y.."], {"Y": "#ffe36b", "W": "#ffffff"}),
    "brilho": ([".W.", "WWW", ".W."], {"W": "#ffffff"}),
    "sol": (["Y..Y..Y", "..YYY..", ".YOOOY.", "YYOOOYY", ".YOOOY.", "..YYY..", "Y..Y..Y"], {"Y": "#ffe36b", "O": "#ffb84a"}),
    "bandeirinha_0": (["RRRR", "RRRR", "RRRR", "R..R"], {"R": "#ff4a5a"}),
    "bandeirinha_1": (["RRRR", "RRRR", "RRRR", "R..R"], {"R": "#ffe36b"}),
    "bandeirinha_2": (["RRRR", "RRRR", "RRRR", "R..R"], {"R": "#6fb0ee"}),
    "bandeirinha_3": (["RRRR", "RRRR", "RRRR", "R..R"], {"R": "#7cc25a"}),
    "confete_0": (["RR", "RR"], {"R": "#ff5a8a"}), "confete_1": (["RR", "RR"], {"R": "#ffe36b"}),
    "confete_2": (["RR", "RR"], {"R": "#6fd0ff"}), "confete_3": (["RR", "RR"], {"R": "#7dff8a"}),
    "serpentina": (["RR...", "..R..", ".RR..", "R....", ".RR..", "...R."], {"R": "#ff9cd8"}),
    "bola": ([".WWW.", "WWKWW", "WKKKW", "WWKWW", ".WWW."], {"W": "#ffffff", "K": "#231c35"}),
    "gota": (["..A..", "..A..", ".AWA.", "AWAAA", ".AAA."], {"A": "#6fd0ff", "W": "#ffffff"}),
    "medalha": (["R.R", "RRR", ".Y.", "YYY", ".Y."], {"R": "#ff4a5a", "Y": "#ffe36b"}),
    "tampinha": ([".CCC.", "CRRRC", "CRYRC", "CRRRC", ".CCC."], {"C": "#dfe5ee", "R": "#d8394a", "Y": "#ffe36b"}),
    "novelo": ([".CCR..", "CRCCR.", "CCRCR.", "RCCRR.", ".RRR.C", "...C.C", "....C."], {"C": "#cf9bee", "R": "#8a3fb4"}),
    "petala": ([".RR", "RRR", "RR."], {"R": "#ff5a8a"}),
    "moeda": ([".YYY.", "YYWYY", "YWYYO", "YYYYO", ".YOO."], {"Y": "#ffe36b", "W": "#ffffff", "O": "#c07f1e"}),
    "parafuso": (["C.C.C", ".CCC.", "CC.CC", ".CCC.", "C.C.C"], {"C": "#c4d3e2"}),
    "chama": (["..P..", ".PP..", ".PLP.", "PLLP.", "PLWLP", ".PLP."], {"P": "#b03ae0", "L": "#e79bff", "W": "#ffffff"}),
    "shuriken": (["C...C", ".CWC.", ".W.W.", ".CWC.", "C...C"], {"C": "#a9b0c2", "W": "#ffffff"}),
    "fumaca": ([".GG.", "GGGG", "GGGG", ".GG."], {"G": "#d8d4e4"}),
    "runa_0": (["A.A", "AAA", ".A.", ".A."], {"A": "#8affea"}), "runa_1": (["AAA", "..A", ".A.", "AAA"], {"A": "#ff9cf0"}),
    "runa_2": ([".A.", "A.A", "AAA", "A.A"], {"A": "#ffe36b"}),
    "zero": (["GGG", "G.G", "G.G", "G.G", "GGG"], {"G": "#7dff8a"}), "um": ([".G.", "GG.", ".G.", ".G.", "GGG"], {"G": "#7dff8a"}),
    "mais": ([".V.", "VVV", ".V."], {"V": "#0f380f"}),
    "folha_0": (["..LL", ".LLL", "LLL.", "L..."], {"L": "#fb8b1e"}), "folha_1": (["..LL", ".LLL", "LLL.", "L..."], {"L": "#d8394a"}),
    "z": (["WWWW", "..W.", ".W..", "WWWW"], {"W": "#ffffff"}),
    "dente": (["WWW", "WWW", "W.W"], {"W": "#ffffff"}),
    "coracao": (["R.R", "RRR", "RRR", ".R."], {"R": "#ff5a8a"}),
    "nota": (["..WW", "..W.", "..W.", "WWW.", "WWW."], {"W": "#ffffff"}),
    "manga": ([".OO.", "OOOY", "OOYY", ".YY."], {"O": "#ffb84a", "Y": "#ffe36b"}),
    "rodela_0": ([".GGG.", "GYYYG", "GYYYG", "GYYYG", ".GGG."], {"G": "#3f8c45", "Y": "#eef4c0"}),
    "rodela_1": ([".GGG.", "GYPYG", "GPYPG", "GYPYG", ".GGG."], {"G": "#941c50", "Y": "#f0708a", "P": "#d9466f"}),
    "rodela_2": ([".GGG.", "GYYYG", "GYWYG", "GYYYG", ".GGG."], {"G": "#97b856", "Y": "#f4fcc8", "W": "#ffffff"}),
    "rodela_3": ([".GGG.", "GYYYG", "GYWYG", "GYYYG", ".GGG."], {"G": "#d0581c", "Y": "#ffdc8c", "W": "#fff4d0"}),
    "poeira": (["TT", "TT"], {"T": "#c9a07a"}),
    "presente_0": (["Y...Y", ".YYY.", "RRYRR", "YYYYY", "RRYRR"], {"R": "#d8394a", "Y": "#ffe36b"}),
    "presente_1": (["R...R", ".RRR.", "GGRGG", "RRRRR", "GGRGG"], {"R": "#ff5a6a", "G": "#4aa75f"}),
    "farelo": ([".A.", "AAA", ".A."], {"A": "#eab865"}),
    "faisca": (["Y.", ".Y", "Y."], {"Y": "#ffe36b"}),
}


def pino(tipo):
    """Marcadores do mapa."""
    t = Tela(15, 19)
    if tipo == "conquistada":
        t.ret(3, 2, 2, 15, CONTORNO), t.ret(3, 2, 1, 14, "#dfe5ee"), t.ret(1, 16, 6, 2, CONTORNO)
        t.ret(4, 1, 10, 9, CONTORNO), t.ret(5, 2, 8, 7, "#8a3aa8"), t.ret(5, 2, 8, 1, "#b85ad8"), t.ret(8, 4, 2, 3, "#ffe36b"), t.px(9, 3, "#7dff8a")
    else:
        c = {"alvo": ("#d8394a", "#f46a5c"), "trancada": ("#787c94", "#a9b0c2")}[tipo]
        t.peca(uniao(t.elipse(7.5, 7, 5.6), t.poligono([(3, 9.6), (12, 9.6), (7.5, 17)])), [misturar(c[0], "#000000", 0.25), c[0], c[1]], brilho="#ffffff", corte_brilho=0.9)
        if tipo == "alvo":
            t.carimbo(5, 4, ["W.W.W", "W.W.W", ".WWW.", "..W..", "..W.."], {"W": "#ffffff"})
        else:
            t.carimbo(5, 3, [".KKK.", ".K.K.", "KKKKK", "KKWKK", "KKKKK"], {"K": "#231c35", "W": "#ffffff"})
    return t


def coisas():
    q = {
        "c_mudinha": mudinha(), "c_fazendeiro": fazendeiro(), "c_barraca": barraca(), "c_kombi": kombi(), "c_boteco": boteco(),
        "c_estufa": estufa(), "c_robo": robo(), "c_tv": tv(), "c_predio": predio(), "c_ministerio": ministerio(),
        "c_satelite": satelite(), "c_planeta": planeta(),
        "c_composteira": composteira(), "c_espantalho": espantalho(), "c_colmeia": colmeia(), "c_maozinha": maozinha(),
        "abelha_0": abelha(0), "abelha_1": abelha(1), "mao_dedo": mao(), "mao_luva": mao(True), "mao_pe": maozinha_pe(),
        "fazendeiro_zeba": fazendeiro("zeba"), "fazendeiro_kike": fazendeiro("kike"), "fazendeiro_sid": fazendeiro("sid"),
        "celeiro_1": celeiro(1), "celeiro_2": celeiro(2), "celeiro_3": celeiro(3),
        "raposa_dorme": raposa(), "raposa_acorda": raposa(True),
        "cadeira": cadeira(), "cadeira_cachecol": cadeira(True),
        "nuvem_0": nuvem(0), "nuvem_1": nuvem(1), "nuvem_2": nuvem(2),
        "pe_0": pe_berinjela(0), "pe_1": pe_berinjela(1), "pe_2": pe_berinjela(2),
        "dourada": dourada(), "douradinha": projetil(14, "ouro"), "tomate": tomate(), "mamao": mamao(), "banana": banana(), "conta": conta(),
        "conta_1": dez_por_cento(), "conta_2": couvert(), "espuminha": espuminha(),
        "espuma_0": espuma(0), "espuma_1": espuma(1), "aviao": aviao(), "formulario": formulario(), "carimbado": carimbado(),
        "veto": veto(), "bola": bola(), "drink": drink(), "cafe": cafe(),
        "i_berinjela": icone_berinjela(), "i_gema": icone_gema(), "i_semente": icone_semente(),
        "i_clique": icone_clique(), "i_superclique": icone_superclique(), "i_pesticida": icone_pesticida(),
    }
    for n in range(5):
        q[f"panetone_{n}"] = panetone(n)
    for i, a in enumerate((0, 90, 180, 270)):
        q[f"projetil_{i}"] = projetil(a)
    abob = ["#1f4a2c", "#2c6b38", "#3f8c45", "#5aa84e", "#7cc25a", "#a9dc6e"]
    for p in ("lasanha", "recheada", "grelhada", "pasta"):
        q[f"prato_{p}"] = prato(p)
        q[f"prato_{p}_abobrinha"] = prato(p, abob, "#eef4c0")
    for n, (linhas, pal) in ICONES.items():
        q[f"i_{n}"] = ic(linhas, pal)
    for n, (linhas, pal) in PARTICULAS.items():
        q[f"p_{n}"] = ic(linhas, pal, contorno=False)
    for n in ("conquistada", "alvo", "trancada"):
        q[f"pino_{n}"] = pino(n)
    return q
