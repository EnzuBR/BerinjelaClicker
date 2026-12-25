"""Resistencia menor: tres por regiao, quase tudo objeto de cozinha com cara de poucos amigos."""
import numpy as np

from gente import braco, cabeca, FOLGA, olhos, pernas, suave
from pixelkit import CONTORNO, PRETO, RAMPAS, ROSTO, Tela, menos, uniao

W, H = 38, 42  # base em y = 39


def tela():
    return Tela(W, H, FOLGA)


def cara(t, x, y, bravo=True, boca="dentes"):
    """Rosto padrao: olhos em x e x+5."""
    olhos(t, x, x + 5, y)
    if bravo:
        t.px(x - 1, y - 2, PRETO), t.px(x, y - 1, PRETO), t.px(x + 6, y - 2, PRETO), t.px(x + 5, y - 1, PRETO)
    if boca == "dentes":
        t.carimbo(x, y + 4, ["KKKKKK", "KWKWKK"], ROSTO)
    elif boca == "grito":
        t.carimbo(x + 1, y + 3, [".KK.", "KRRK", ".KK."], ROSTO)
    elif boca == "reta":
        t.ret(x + 1, y + 4, 4, 1, PRETO)
    elif boca == "sorriso":
        t.carimbo(x, y + 3, ["K....K", ".KKKK."], ROSTO)
    elif boca == "triste":
        t.carimbo(x, y + 4, [".KKKK.", "K....K"], ROSTO)


def perninhas(t, xs, y0, y1=39, c=CONTORNO):
    for x in xs:
        t.ret(x, y0, 1, y1 - y0, c), t.ret(x - 1, y1, 3, 1, c)


def garfo():
    t = tela()
    d = uniao(t.caixa(16.5, 19, 21.5, 38, 2), t.elipse(19, 17, 6.4, 5.5), *[t.caixa(x, 2, x + 2.2, 16, 1) for x in (12.6, 17.9, 23.2)])
    t.peca(d, "metal", brilho="#ffffff")
    for x, y in ((17, 30), (20, 33), (18, 36), (24, 6)):
        t.px(x, y, "#b9581f")
    cara(t, 16, 15, boca="reta")
    return t


def ralador():
    t = tela()
    perninhas(t, (14, 23), 34)
    t.peca(t.poligono([(12, 9), (26, 9), (30, 35), (8, 35)]), "metal")
    t.peca(menos(t.elipse(19, 8, 6, 5), t.elipse(19, 9, 3.6, 3)), "metal", volume=0.6)
    for j in range(5):
        for i in range(5):
            x, y = 12 + i * 3 + (j % 2), 22 + j * 3
            if 10 < x < 28:
                t.px(x, y, "#2f3a52"), t.px(x, y - 1, "#f4fbff")
    cara(t, 16, 13)
    return t


def panela():
    t = tela()
    perninhas(t, (13, 25), 36)
    t.peca(t.caixa(5, 18, 33, 37, 5), "vermelho", brilho="#ffd4e6")
    t.peca(uniao(t.caixa(1, 22, 6, 26, 1.5), t.caixa(32, 22, 37, 26, 1.5)), "preto")
    t.peca(np.maximum(t.elipse(19, 18, 15, 7), t.Y - 18), "metal")
    t.peca(t.caixa(16.5, 6, 21.5, 12, 1.5), "preto")
    for x, y in ((14, 6), (13, 4), (15, 2), (24, 6), (25, 4), (23, 2)):
        t.px(x, y, "#ffffff"), t.px(x, y - 1, "#dfe5ee")
    cara(t, 16, 24, boca="grito")
    return t


def pombo():
    t = tela()
    perninhas(t, (17, 22), 33, c="#df66a0")
    t.peca(t.poligono([(24, 26), (36, 22), (35, 31), (26, 33)]), "cinza")
    t.peca(t.elipse(20, 26, 10.5, 8.5, 12), "cinza")
    t.peca(t.elipse(23, 26, 7, 5, 18), ["#4c4d66", "#787c94", "#a9b0c2"], volume=0.7)
    t.peca(uniao(t.capsula(14, 22, 12, 13, 4.2, 3.6), t.elipse(12, 12, 5, 4.8)), "cinza")
    for x, y, c in ((12, 18, "#7cc25a"), (14, 19, "#df66a0"), (11, 19, "#4aa75f"), (15, 21, "#8a6bdb"), (13, 21, "#7cc25a")):
        t.ret(x, y, 2, 1, c)
    t.peca(t.poligono([(8, 11), (8, 15), (2, 14)]), "laranja", volume=0.5)
    t.ret(10, 10, 2, 2, "#ff2f57"), t.px(10, 10, PRETO), t.px(9, 8, PRETO), t.px(10, 9, PRETO)
    return t


def caixote():
    t = tela()
    for x, y in ((10, 15), (18, 13), (27, 15), (14, 11), (23, 11)):
        t.peca(t.elipse(x, y, 4.6, 4.2), "vermelho", brilho="#ffffff", corte_brilho=0.88)
        t.ret(int(x) - 1, int(y) - 5, 3, 1, "#4aa75f"), t.px(int(x), int(y) - 6, "#2f7a5c")
    t.ret(3, 17, 32, 21, CONTORNO)
    for j in range(3):
        t.ret(4, 18 + j * 7, 30, 5, "#b57a52"), t.ret(4, 18 + j * 7, 30, 1, "#dca772"), t.ret(4, 22 + j * 7, 30, 1, "#8a5742")
    for x in (4, 31):
        t.ret(x, 18, 3, 19, "#8a5742"), t.ret(x, 18, 1, 19, "#b57a52")
    cara(t, 16, 24)
    return t


def carrinho():
    t = tela()
    t.ret(28, 4, 2, 22, "#787c94"), t.ret(27, 4, 1, 22, CONTORNO), t.ret(30, 4, 1, 22, CONTORNO), t.ret(28, 3, 7, 2, "#d8394a"), t.ret(27, 2, 9, 1, CONTORNO)
    t.peca(t.poligono([(6, 13), (28, 13), (26, 34), (9, 34)]), "verde")
    for x in range(8, 28, 4):
        t.ret(x, 14, 2, 19, "#ffffff") if (x // 4) % 2 == 0 else None
    t.ret(6, 13, 23, 2, "#1d4f44")
    t.peca(t.elipse(11, 11, 3, 5), "roxo"), t.peca(t.elipse(18, 10, 2, 6), "laranja"), t.peca(t.elipse(23, 11, 3.4, 4), "verde")
    t.ret(6, 13, 23, 2, "#1d4f44")
    for x in (11, 25):
        t.peca(t.elipse(x, 36.5, 3.4), "preto"), t.px(x, 36, "#a9b0c2")
    t.ret(12, 18, 10, 10, "#ffffff")
    cara(t, 14, 20, boca="reta")
    return t


def espetinho():
    t = tela()
    t.ret(18, 1, 2, 38, "#dca772"), t.ret(17, 1, 1, 38, CONTORNO), t.ret(20, 1, 1, 38, CONTORNO)
    carne = ["#3a1a14", "#6b2f1e", "#96482a", "#c06a3c"]
    for y, r in ((8, carne), (15, "vermelho"), (22, carne), (30, carne)):
        t.peca(t.caixa(9, y - 4, 29, y + 4, 3), r)
    t.peca(t.elipse(19, 15, 9, 2.8), "verde")
    for x, y in ((12, 6), (24, 9), (14, 31), (25, 28)):
        t.px(x, y, "#120d1c"), t.px(x + 1, y, "#120d1c")
    cara(t, 16, 20, boca="dentes")
    return t


def copo():
    t = tela()
    perninhas(t, (15, 23), 36)
    t.peca(t.poligono([(9, 8), (29, 8), (26, 37), (12, 37)]), ["#c98a22", "#f2bd36", "#ffe36b"], volume=0.6)
    for x in (12, 16, 20, 24):
        t.ret(x, 20, 1, 15, "#fff6b8")
    t.peca(uniao(t.elipse(13, 8, 5, 4), t.elipse(20, 6, 5.5, 4.6), t.elipse(26, 8, 4.4, 4)), "branco")
    cara(t, 16, 15, boca="sorriso")
    return t


def mesa():
    t = tela()
    for x in (7, 29):
        t.ret(x - 1, 20, 4, 19, CONTORNO), t.ret(x, 20, 2, 18, "#ffd84a")
    t.ret(12, 18, 2, 14, "#c98a22"), t.ret(25, 18, 2, 14, "#c98a22")
    t.peca(t.caixa(2, 12, 36, 20, 3), "amarelo", volume=0.7)
    t.ret(14, 3, 4, 9, "#7a3418"), t.ret(13, 3, 1, 9, CONTORNO), t.ret(18, 3, 1, 9, CONTORNO), t.ret(14, -1, 4, 4, CONTORNO), t.ret(15, 0, 2, 3, "#7a3418"), t.ret(14, 5, 4, 3, "#ffffff")
    t.peca(t.elipse(26, 10, 5, 1.8), "branco", volume=0.5), t.ret(24, 8, 4, 2, "#b9581f")
    cara(t, 16, 14, boca="reta")
    return t


def taca():
    t = tela()
    t.ret(17, 23, 4, 14, CONTORNO), t.ret(18, 23, 2, 14, "#dff4ff")
    t.peca(t.elipse(19, 37.5, 8, 1.8), ["#8fc4ea", "#dff4ff"], volume=0.5)
    copo_ = np.maximum(t.elipse(19, 12, 11, 13), 4 - t.Y)
    t.peca(copo_, ["#8fc4ea", "#bfe2f7", "#e9f7ff"], volume=0.7)
    t.peca(np.maximum(t.elipse(19, 13, 9.4, 10.6), 11 - t.Y), ["#b9581f", "#ea8a2c", "#ffb84a"], linha=False, volume=0.8)
    t.ret(11, 7, 1, 8, "#ffffff")
    cara(t, 16, 14, boca="triste")
    return t


def souschef():
    t = tela()
    cx = 19
    pernas(t, cx, 32, 3, "cinza", "preto", r=1.9, pe=40)
    t.peca(suave(t, [(cx, 27, 7, 7)]), "branco")
    braco(t, (cx - 6, 24), (cx - 11, 28), (cx - 9, 32), "branco", r=1.9, rm=2)
    braco(t, (cx + 6, 24), (cx + 12, 24), (cx + 12, 18), "branco", r=1.9, rm=2)
    t.ret(cx + 11, 7, 4, 9, "#c4d3e2"), t.ret(cx + 11, 7, 1, 9, "#ffffff"), t.ret(cx + 10, 6, 6, 1, CONTORNO), t.ret(cx + 10, 6, 1, 11, CONTORNO), t.ret(cx + 15, 6, 1, 11, CONTORNO)
    cabeca(t, cx, 15, 6.4, 6)
    t.peca(uniao(t.elipse(cx, 5, 7, 3.4), t.caixa(cx - 5, 5, cx + 5, 11, 1)), "branco")
    cara(t, cx - 3, 14, boca="grito")
    return t


def prato():
    t = tela()
    perninhas(t, (12, 26), 34)
    t.peca(t.caixa(3, 6, 35, 36, 2), "branco", volume=0.6)
    t.peca(t.caixa(7, 10, 31, 32, 1.5), ["#c3cadb", "#dfe5ee", "#f4f7fb"], volume=0.3)
    t.peca(t.elipse(28, 13, 2.2), "roxo")  # a porcao inteira
    for i in range(6):
        t.px(10 + i * 2, 28 - (i % 2), "#4aa75f")
    cara(t, 16, 18, boca="reta")
    return t


def whey():
    t = tela()
    t.peca(t.caixa(7, 12, 31, 39, 3), "preto", brilho="#a9b0c2")
    t.peca(t.caixa(8.5, 4, 29.5, 12, 2), "vermelho")
    t.ret(8, 17, 23, 15, "#ff2f57"), t.ret(8, 17, 23, 1, "#ffa58a")
    t.carimbo(9, 34, ["K.K.K.K.K.K.K.K.K.K.K"], {"K": "#f2bd36"})
    cara(t, 16, 21)
    for x in (4, 32):
        t.peca(t.elipse(x + 0.5, 20, 3, 4.6), "pele_media", pele=True)
    return t


def halter():
    t = tela()
    t.ret(8, 21, 22, 5, CONTORNO), t.ret(8, 22, 22, 3, "#c4d3e2"), t.ret(8, 22, 22, 1, "#ffffff")
    for x in (2, 27):
        t.peca(t.caixa(x, 11, x + 9, 37, 2.5), "cinza", brilho="#ffffff")
    t.carimbo(29, 14, ["#.###", "#.#.#", "#.###"], {"#": "#ffe36b"})
    olhos(t, 16, 21, 17)
    t.lin(14, 14, 16, 16, PRETO), t.lin(23, 14, 21, 16, PRETO)
    t.carimbo(16, 27, ["KKKKKK", "KWKWKK"], ROSTO)
    return t


def coach():
    t = tela()
    cx = 19
    pernas(t, cx, 32, 3, "azul", "branco", r=1.9, pe=40)
    t.peca(suave(t, [(cx, 27, 7, 7)]), "preto")
    braco(t, (cx - 6, 24), (cx - 12, 22), (cx - 12, 15), "preto", r=1.9, rm=2)
    braco(t, (cx + 6, 24), (cx + 12, 22), (cx + 12, 15), "preto", r=1.9, rm=2)
    cabeca(t, cx, 14, 6.4, 6.6)
    t.peca(np.maximum(t.elipse(cx, 9.5, 7, 5), t.Y - 9), "madeira")
    olhos(t, cx - 3, cx + 2, 13)
    t.carimbo(cx - 3, 16, ["KKKKKKK", "KWWWWWK", "KKKKKKK"], ROSTO)
    t.ret(cx + 6, 17, 4, 1, CONTORNO), t.ret(cx + 9, 17, 2, 2, "#ff2f57")  # microfone de palestra
    return t


def camera():
    t = tela()
    for x0, x1 in ((19, 9), (19, 19), (19, 29)):
        t.lin(x0, 26, x1, 39, CONTORNO, 2)
    t.peca(t.caixa(10, 10, 32, 26, 2), "cinza")
    t.peca(t.poligono([(11, 13), (2, 9), (2, 27), (11, 23)]), "preto")
    t.ret(3, 13, 1, 10, "#3f78c8"), t.ret(3, 14, 1, 3, "#b8e0ff")
    for x in (17, 28):
        t.peca(t.elipse(x, 6, 5, 4.6), "preto", brilho="#a9b0c2")
        t.px(x, 6, "#dfe5ee")
    t.ret(28, 12, 2, 2, "#ff2f57")
    cara(t, 16, 16, boca="reta")
    return t


def cronometro():
    t = tela()
    perninhas(t, (13, 25), 36)
    t.peca(t.caixa(16.5, 2, 21.5, 8, 1), "vermelho")
    t.peca(t.elipse(19, 22, 15, 15), "vermelho")
    t.peca(t.elipse(19, 22, 11.6, 11.6), "branco", volume=0.4)
    for x, y in ((19, 12), (28, 22), (10, 22), (19, 32)):
        t.px(x, y, "#231c35")
    t.lin(19, 22, 24, 15, "#d8394a")
    cara(t, 16, 20, boca="grito")
    return t


def eliminado():
    t = tela()
    cx = 19
    pernas(t, cx, 32, 3, "azul", "cinza", r=1.9, pe=40)
    t.peca(suave(t, [(cx, 27, 7, 7)]), "laranja")
    t.peca(t.poligono([(cx - 4, 24), (cx + 4, 24), (cx + 6, 35), (cx - 6, 35)]), "branco", volume=0.6)
    t.lin(cx - 3, 27, cx + 3, 32, "#d8394a", 2), t.lin(cx + 3, 27, cx - 3, 32, "#d8394a", 2)
    braco(t, (cx - 6, 24), (cx - 10, 29), (cx - 8, 34), "laranja", "pele_escura", r=1.9, rm=2)
    braco(t, (cx + 6, 24), (cx + 10, 29), (cx + 8, 34), "laranja", "pele_escura", r=1.9, rm=2)
    t.peca(uniao(t.elipse(cx, 8, 9, 6.6), t.elipse(cx - 6, 12, 4.4, 5), t.elipse(cx + 6, 12, 4.4, 5)), "preto")
    cabeca(t, cx, 15, 6.2, 6.4, "pele_escura", orelhas=False)
    cara(t, cx - 3, 14, bravo=False, boca="triste")
    t.ret(cx - 3, 16, 1, 3, "#6fb0ee"), t.ret(cx + 2, 16, 1, 3, "#6fb0ee")
    return t


def drone():
    t = tela()
    for x in (6, 32):
        t.ret(x - 6, 9, 13, 1, "#dfe5ee"), t.ret(x - 3, 9, 7, 1, "#a9b0c2"), t.ret(x, 10, 1, 5, CONTORNO)
    t.lin(6, 15, 32, 15, CONTORNO, 3), t.lin(6, 15, 32, 15, "#787c94")
    t.peca(t.caixa(10, 13, 28, 26, 4), "branco")
    t.peca(t.elipse(19, 27, 4, 3.4), "preto", brilho="#6fb0ee")
    for i, (x, y) in enumerate(((14, 31), (19, 33), (24, 31), (16, 36), (22, 37))):
        t.ret(x, y, 1, 2, "#7cc25a" if i % 2 else "#b9e06b")
    cara(t, 16, 18, boca="reta")
    t.px(12, 15, "#ff2f57")
    return t


def colheitadeira():
    t = tela()
    t.peca(t.caixa(11, 6, 24, 20, 2), "verde")
    t.ret(13, 9, 9, 7, "#b8e0ff"), t.ret(13, 9, 9, 2, "#ffffff")
    t.peca(t.caixa(9, 18, 36, 31, 2), "verde")
    t.ret(28, 8, 2, 10, "#4c4d66"), t.ret(27, 8, 1, 10, CONTORNO), t.ret(30, 8, 1, 10, CONTORNO)
    t.peca(t.elipse(28, 33, 6.5), "preto"), t.peca(t.elipse(28, 33, 3), "amarelo")
    t.peca(t.elipse(14, 35, 4.4), "preto"), t.peca(t.elipse(14, 35, 1.8), "amarelo")
    t.peca(t.caixa(0.5, 24, 9, 38, 1.5), "vermelho")
    for y in range(25, 38, 3):
        t.ret(1, y, 7, 1, "#ffd4e6")
    cara(t, 16, 22)
    return t


def dupla():
    t = tela()
    for cx, camisa, esp in ((11, "azul", 1), (27, "vermelho", -1)):
        pernas(t, cx, 32, 2, "azul", "madeira", r=1.6, pe=40)
        t.peca(suave(t, [(cx, 27, 5.4, 6.4)]), camisa)
        cabeca(t, cx, 15, 5.2, 5.4, orelhas=False)
        t.peca(t.elipse(cx, 10.5, 9, 1.9), "madeira", volume=0.6)
        t.peca(np.maximum(t.elipse(cx, 9.5, 5, 5), t.Y - 10), "madeira")
        olhos(t, cx - 2, cx + 2, 14)
        t.carimbo(cx - 1, 17, ["KKK", "KRK", "KKK"], ROSTO)
    # violao
    t.peca(uniao(t.elipse(15, 31, 4.6, 4), t.elipse(20, 28, 3.4, 3)), "laranja")
    t.lin(20, 27, 33, 20, CONTORNO, 3), t.lin(20, 27, 33, 20, "#8a5742"), t.ret(16, 29, 2, 2, PRETO)
    return t


def assessor():
    t = tela()
    cx = 19
    pernas(t, cx, 32, 3, "preto", "preto", r=1.9, pe=40)
    t.peca(suave(t, [(cx, 27, 7, 7)]), "preto")
    t.pol([(cx - 3, 21), (cx + 3, 21), (cx, 28)], "#ffffff"), t.ret(cx, 22, 1, 6, "#2f7a5c")
    braco(t, (cx - 6, 24), (cx - 11, 28), (cx - 7, 31), "preto", "pele_media", r=1.9, rm=2)
    braco(t, (cx + 6, 24), (cx + 12, 24), (cx + 9, 17), "preto", "pele_media", r=1.9, rm=2)
    t.peca(t.caixa(cx - 14, 28, cx - 5, 37, 1), "madeira")
    t.ret(cx - 13, 29, 7, 1, "#dca772")
    cabeca(t, cx, 14, 6.2, 6.4, "pele_media")
    t.peca(np.maximum(t.elipse(cx, 10, 6.8, 5.6), t.Y - 9), "preto")
    t.ret(cx + 7, 11, 2, 5, "#6fb0ee"), t.ret(cx + 6, 10, 4, 1, CONTORNO)
    cara(t, cx - 3, 13, bravo=False, boca="reta")
    return t


def carro_oficial():
    t = tela()
    t.peca(uniao(t.caixa(1, 22, 37, 34, 4), t.poligono([(7, 23), (12, 12), (27, 12), (32, 23)])), "preto", brilho="#dfe5ee")
    t.pol([(11, 21), (14, 14), (18, 14), (18, 21)], "#6fb0ee"), t.pol([(20, 21), (20, 14), (25, 14), (28, 21)], "#6fb0ee")
    for x in (9, 29):
        t.peca(t.elipse(x, 35, 4.4), "preto"), t.peca(t.elipse(x, 35, 1.8), "metal")
    t.ret(2, 25, 3, 3, "#ffe36b"), t.ret(34, 25, 3, 3, "#ff2f57")
    t.ret(32, 4, 7, 6, CONTORNO), t.ret(32, 10, 1, 3, CONTORNO), t.ret(33, 5, 5, 4, "#4aa75f"), t.px(35, 6, "#ffe36b"), t.px(34, 7, "#ffe36b")
    cara(t, 16, 25, boca="reta")
    return t


def cafezinho():
    t = tela()
    t.peca(menos(t.elipse(30, 24, 6, 6), t.elipse(30, 24, 3, 3)), "branco")
    t.peca(t.elipse(17, 36.5, 15, 2.4), "branco", volume=0.6)
    t.peca(t.poligono([(5, 16), (29, 16), (25, 36), (9, 36)]), "branco")
    t.peca(t.elipse(17, 16, 12, 3), ["#231410", "#3a2018", "#5a3424"], volume=0.4)
    for x, y in ((12, 8), (13, 6), (12, 4), (17, 9), (18, 7), (17, 5), (18, 3), (22, 8), (23, 6), (22, 4)):
        t.px(x, y, "#ffffff")
    cara(t, 14, 23, boca="sorriso")
    return t


def batata():
    t = tela()
    for i, (x, h) in enumerate(((8, 13), (12, 6), (16, 9), (20, 3), (24, 7), (28, 12))):
        t.peca(t.caixa(x, h, x + 4, 26, 0.6), "amarelo", volume=0.6)
    t.peca(t.poligono([(5, 18), (33, 18), (29, 39), (9, 39)]), "vermelho")
    t.peca(np.maximum(t.elipse(19, 18, 13, 4), 18 - t.Y), "branco", volume=0.3, linha=False)
    cara(t, 16, 26)
    return t


def refri():
    t = tela()
    t.ret(20, -1, 4, 10, CONTORNO), t.ret(21, 0, 2, 9, "#ffffff"), t.ret(21, 2, 2, 1, "#d8394a"), t.ret(21, 5, 2, 1, "#d8394a")
    t.peca(t.poligono([(5, 11), (33, 11), (28, 39), (10, 39)]), "azul", brilho="#ffffff")
    t.peca(t.caixa(4, 8, 34, 12, 1.4), "branco", volume=0.6)
    t.ret(8, 30, 21, 4, "#ffffff"), t.carimbo(10, 31, ["#.#.#.#.#.#.#.#.#"], {"#": "#d8394a"})
    cara(t, 16, 19, boca="dentes")
    return t


def torcedor():
    t = tela()
    cx = 19
    pernas(t, cx, 32, 3, "azul", "branco", r=1.9, pe=40)
    t.peca(suave(t, [(cx, 27, 8, 7)]), "verde")
    t.carimbo(cx - 3, 25, ["#.###", "#.#.#", "#.#.#", "#.###"], {"#": "#ffe36b"})
    braco(t, (cx - 7, 24), (cx - 13, 22), (cx - 13, 15), "verde", r=1.9, rm=2)
    braco(t, (cx + 7, 24), (cx + 13, 22), (cx + 13, 15), "verde", r=1.9, rm=2)
    t.peca(uniao(t.caixa(cx + 10.5, 6, cx + 16, 15, 1.6)), "laranja")  # dedo de espuma
    t.ret(cx + 12, 2, 2, 5, "#ffb84a"), t.ret(cx + 11, 2, 1, 5, CONTORNO), t.ret(cx + 14, 2, 1, 5, CONTORNO), t.ret(cx + 12, 1, 2, 1, CONTORNO)
    cabeca(t, cx, 16, 6.2, 6)
    t.peca(t.poligono([(cx - 11, 12), (cx + 9, 12), (cx + 9, 6), (cx - 2, 2)]), "amarelo")  # cunha de queijo
    for x, y in ((cx - 4, 9), (cx + 3, 7), (cx + 5, 10)):
        t.ret(x, y, 2, 2, "#c98a22")
    cara(t, cx - 3, 15, bravo=False, boca="grito")
    t.ret(cx - 5, 17, 2, 1, "#4aa75f"), t.ret(cx + 4, 17, 2, 1, "#ffe36b")
    return t


def rolo():
    t = tela()
    perninhas(t, (12, 26), 30)
    for x in (0.6, 31.4):  # pegadores
        t.peca(t.caixa(x, 19.4, x + 6, 24.6, 2.4), "vermelho", brilho="#ffd4e6")
    t.peca(t.caixa(5.6, 14, 32.4, 30, 2.2), ["#8a5742", "#b57a52", "#dca772", "#f0cda0"], volume=1.2, brilho="#fff6ea")
    for x, y, w in ((8, 17, 7), (20, 16, 9), (9, 27, 5), (18, 28, 10)):  # veio da madeira
        t.ret(x, y, w, 1, "#b57a52")
    for x, y in ((7, 25), (9, 23), (28, 24), (30, 26), (29, 20), (8, 20)):  # farinha
        t.ret(x, y, 2, 1, "#ffffff")
    cara(t, 16, 19)
    return t


def gesto():
    """Aquele gesto. Voce sabe qual."""
    t = tela()
    t.peca(t.poligono([(11, 28), (27, 28), (29, 41), (9, 41)]), "preto")
    t.ret(11, 26, 17, 2, "#ffffff"), t.ret(10, 26, 1, 2, CONTORNO), t.ret(28, 26, 1, 2, CONTORNO), t.ret(11, 25, 17, 1, CONTORNO)
    t.px(25, 29, "#f0b429")
    t.peca(t.poligono([(12, 25), (27, 25), (29, 17), (10, 17)]), "pele", pele=True)
    # os cinco dedos se encontram na ponta
    for a, m, b, r in (((12, 18), (11, 11), (17.4, 5), 2.5), ((27, 18), (28, 11), (21.6, 5), 2.5),
                       ((16.4, 17), (15.6, 10), (18.6, 4), 2.3), ((22.8, 17), (23.4, 10), (20.4, 4), 2.3)):
        t.peca(t.curva(a, m, b, r, 1.5), "pele", pele=True)
    t.peca(t.curva((14, 23), (18, 16), (19.5, 6), 2.7, 1.6), "pele", pele=True)
    t.carimbo(15, 32, ["W.....W", ".W...W.", ".W...W.", ".......", "..WWW.."], ROSTO)
    for x, y, w in ((3, 6, 4), (1, 11, 5), (32, 6, 4), (33, 11, 5)):  # vai e vem
        t.ret(x, y, w, 1, "#ffffff")
    return t


def vespa():
    t = tela()
    t.peca(t.caixa(21, 4, 36, 17, 1), "vermelho"), t.carimbo(24, 7, ["PIZZA"], {}), t.ret(24, 9, 9, 3, "#fff6b8")
    t.peca(uniao(t.elipse(26, 25, 10, 6.5), t.curva((18, 28), (12, 30), (9, 12), 2.6)), ["#2f7a6e", "#4ab0a0", "#7fd8c4", "#c0f4e4"], brilho="#ffffff")
    t.ret(20, 17, 13, 3, "#5f3a3a"), t.ret(20, 16, 13, 1, CONTORNO)
    t.lin(5, 11, 14, 9, CONTORNO, 2)
    t.peca(t.elipse(8, 15, 3), "amarelo", brilho="#ffffff")
    for x in (9, 29):
        t.peca(t.elipse(x, 35, 4.6), "preto"), t.peca(t.elipse(x, 35, 1.8), "metal")
    cara(t, 23, 23, boca="reta")
    return t


def tradutor():
    t = tela()
    cx = 19
    t.peca(t.caixa(4, 24, 34, 40, 1.5), ["#8ba0bd", "#c4d3e2", "#e9f4fb"], volume=0.3)  # cabine
    t.peca(suave(t, [(cx, 31, 8, 6)]), "cinza")
    cabeca(t, cx, 17, 7, 7, "pele_media", orelhas=False)
    t.peca(np.maximum(t.elipse(cx, 12, 7.8, 6), t.Y - 12), "madeira")
    t.peca(menos(t.elipse(cx, 16, 10, 11), t.elipse(cx, 17, 8, 9.4)) if False else t.elipse(cx - 8, 17, 2.6, 3.8), "preto")
    t.peca(t.elipse(cx + 8, 17, 2.6, 3.8), "preto")
    for x in range(-7, 8):
        t.px(cx + x, 6 + abs(x) // 4 + (1 if abs(x) > 5 else 0), PRETO)
    t.lin(cx - 8, 20, cx - 3, 23, PRETO), t.px(cx - 3, 22, "#ff2f57")
    cara(t, cx - 3, 16, bravo=False, boca="grito")
    t.ret(3, 33, 32, 7, "#b57a52"), t.ret(3, 33, 32, 1, "#dca772"), t.ret(2, 32, 34, 1, CONTORNO), t.ret(2, 33, 1, 7, CONTORNO), t.ret(35, 33, 1, 7, CONTORNO)
    return t


def capacete():
    t = tela()
    perninhas(t, (13, 25), 34)
    t.peca(suave(t, [(19, 30, 9, 6)]), "azul")
    t.peca(np.maximum(t.elipse(19, 22, 15, 15), t.Y - 23), "azul", brilho="#ffffff")
    t.ret(3, 22, 33, 2, "#2c4a8c")
    t.carimbo(16, 11, ["W.W.W", "W.W.W", "W.W.W", "WWWWW", "..W..", "..W..", "..W..", "..W.."], ROSTO)
    cara(t, 16, 26, boca="reta")
    return t


def critico():
    t = tela()
    cx = 19
    pernas(t, cx, 32, 2, "preto", "preto", r=1.7, pe=40)
    t.peca(suave(t, [(cx, 27, 6, 7.4)]), "roxo")
    t.peca(t.elipse(cx, 21.5, 6.5, 2.4), "vermelho", volume=0.6)
    braco(t, (cx - 5, 25), (cx - 10, 28), (cx - 6, 31), "roxo", r=1.7, rm=1.9)
    braco(t, (cx + 5, 25), (cx + 11, 25), (cx + 9, 19), "roxo", r=1.7, rm=1.9)
    t.ret(cx + 7, 9, 7, 8, "#ffffff"), t.ret(cx + 6, 8, 9, 1, CONTORNO), t.ret(cx + 6, 8, 1, 10, CONTORNO), t.ret(cx + 14, 8, 1, 10, CONTORNO), t.ret(cx + 6, 17, 9, 1, CONTORNO)
    for y in (11, 13, 15):
        t.ret(cx + 8, y, 5, 1, "#a9b0c2")
    cabeca(t, cx, 13, 5.8, 7.4)
    t.peca(np.maximum(t.elipse(cx, 7, 7.4, 3.4), t.Y - 8), "preto"), t.px(cx, 3, PRETO)
    t.carimbo(cx + 1, 11, ["YYYY", "Y..Y", "Y..Y", "YYYY"], {"Y": "#f0b429"})
    cara(t, cx - 3, 12, bravo=False, boca="triste")
    return t


def retrato():
    t = tela()
    t.peca(t.caixa(4, 4, 34, 39, 1.5), "ouro")
    dentro = Tela(22, 27)
    dentro.ret(0, 0, 22, 27, "#f1dcc0"), dentro.ret(0, 0, 22, 9, "#e0c49a")
    for cx, cy, r, c in ((6, 12, 3.6, "azul"), (16, 12, 3.6, "vermelho"), (11, 19, 2.8, "verde")):
        dentro.peca(dentro.elipse(cx, cy + 9, r + 1.4, 5.5), c)
        dentro.peca(dentro.elipse(cx, cy, r, r + 0.4), "pele", pele=True)
        dentro.px(int(cx) - 1, int(cy), PRETO), dentro.px(int(cx) + 1, int(cy), PRETO)
        dentro.px(int(cx) - 1, int(cy) + 2, PRETO), dentro.px(int(cx), int(cy) + 2, PRETO)
    t.colar(dentro, 8, 8)
    t.ret(8, 8, 22, 1, "#7a4a14"), t.ret(8, 8, 1, 27, "#7a4a14"), t.ret(29, 8, 1, 27, "#fffbd0"), t.ret(8, 34, 22, 1, "#fffbd0")
    return t


def relogio():
    t = tela()
    t.peca(uniao(t.caixa(9, 10, 29, 39, 2), t.poligono([(7, 11), (19, 1), (31, 11)])), "madeira")
    t.peca(t.elipse(19, 16, 7), "branco", volume=0.4)
    t.lin(19, 16, 19, 12, PRETO), t.lin(19, 16, 22, 17, PRETO)
    t.ret(13, 26, 13, 11, "#3a2230"), t.ret(19, 26, 1, 6, "#f0b429")
    t.peca(t.elipse(19.5, 33, 2.6), "ouro")
    t.px(16, 15, PRETO), t.px(22, 15, PRETO)
    return t


def croche():
    """Novelo com duas agulhas. O croche ela ja terminou faz tempo."""
    t = tela()
    perninhas(t, (14, 24), 34)
    for a, b in (((7, 3), (25, 27)), ((31, 3), (13, 27))):
        t.lin(*a, *b, CONTORNO, 3), t.lin(*a, *b, "#dca772")
    t.peca(t.elipse(7, 3.5, 2), "vermelho"), t.peca(t.elipse(31, 3.5, 2), "vermelho")
    t.peca(t.elipse(19, 23, 13, 12.4), "rosa", brilho="#ffffff", corte_brilho=0.92)
    fio, luz = "#a83a78", "#ffd4e6"
    for k in range(4):  # voltas da la
        t.lin(9 + k * 3, 15 + k, 7 + k * 2, 25 + k * 3, fio)
        t.lin(26 + k, 13 + k * 3, 30 - k, 18 + k * 4, fio)
    for k in range(3):
        t.lin(14 + k, 33 - k * 2, 26 + k, 32 - k * 2, fio)
    t.lin(12, 14, 9, 20, luz), t.lin(24, 12, 28, 16, luz)
    t.peca(t.curva((30, 33), (36, 38), (30, 40), 0.7), "rosa", volume=0.4)
    cara(t, 16, 21, boca="reta")
    return t


INIMIGOS = {
    "garfo": garfo, "ralador": ralador, "panela": panela,
    "pombo": pombo, "caixote": caixote, "carrinho": carrinho,
    "espetinho": espetinho, "copo": copo, "mesa": mesa,
    "taca": taca, "souschef": souschef, "prato": prato,
    "whey": whey, "halter": halter, "coach": coach,
    "camera": camera, "cronometro": cronometro, "eliminado": eliminado,
    "drone": drone, "colheitadeira": colheitadeira, "dupla": dupla,
    "assessor": assessor, "carro_oficial": carro_oficial, "cafezinho": cafezinho,
    "batata": batata, "refri": refri, "torcedor": torcedor,
    "rolo": rolo, "gesto": gesto, "vespa": vespa,
    "tradutor": tradutor, "capacete": capacete, "critico": critico,
    "retrato": retrato, "relogio": relogio, "croche": croche,
}


def inimigos():
    return {f"inimigo_{n}": f() for n, f in INIMIGOS.items()}
