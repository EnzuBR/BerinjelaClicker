"""A Beri em camadas: corpo original da v1 + rosto + fantasia.

Todos os quadros tem 47x47, com o sprite de 35x35 da v1 encaixado em (6, 10).
"""
from pathlib import Path

import numpy as np

from pixelkit import CONTORNO, PRETO, RAMPAS, ROSTO, Tela, cor, de_png, menos, uniao

AQUI = Path(__file__).parent
W, H, OX, OY = 47, 47, 6, 10


def corpo_v1(nome):
    """Sprite da v1 sem o rosto, pra poder trocar a expressao."""
    s = de_png(AQUI / "v1" / f"{nome}.png")
    # apaga olhos e boca copiando a cor do vizinho mais proximo na mesma linha
    for y in range(13, 18):
        for x in range(16, 23):
            c = tuple(int(v) for v in s.rgb[y, x])
            escuro = sum(c) < 40 or min(c) > 240 or (c[0] > 220 and c[1] < 40)
            if escuro:
                for d in (1, -1, 2, -2, 3, -3, 4, -4, 5, 6):
                    v = tuple(int(k) for k in s.rgb[y, x + d])
                    if not (sum(v) < 40 or min(v) > 240 or (v[0] > 220 and v[1] < 40)) and sum(v) > 160:
                        s.rgb[y, x] = v
                        break
    t = Tela(W, H)
    t.colar(s, OX, OY)
    return t


# coordenadas do rosto dentro do sprite de 35x35: olhos em (17,13) e (20,13), boca em y 15..17
ROSTOS = {
    "neutra": (17, 13, ["K..K", "K..K", "....", "....", "KKKK"]),
    "feliz": (17, 13, ["K..K.", "K..K.", "WWWWK", "KKKKK", ".KRR."]),
    "pisca": (17, 13, ["....", "K..K", "....", "....", "KKKK"]),
    "brava": (16, 12, ["K....K", ".K..K.", ".K..K.", "......", ".WWWW.", ".KKKK."]),
    "assustada": (17, 12, ["K..K", "K..K", "K..K", "....", ".KK.", ".RR.", ".KK."]),
    "dormindo": (16, 14, ["KK.KK.", "......", "......", "..KK.."]),
    "malvada": (16, 12, ["K....K", "KK..KK", ".V..V.", "KKKKKK", "KWKWKW", ".KKKK."]),
    "ferida": (16, 12, ["K....K", ".K..K.", "K....K", "......", ".K.K..", "..K.K."]),
    "contente": (16, 13, [".K..K.", "K.KK.K", ".WWWWK", ".KKKKK", "..KRR."]),
    "vazia": (17, 13, ["V..V", "V..V", "....", "....", "...."]),
}


def rosto(nome):
    t = Tela(W, H)
    x, y, linhas = ROSTOS[nome]
    t.carimbo(OX + x, OY + y, linhas, ROSTO)
    return t


# ---------------------------------------------------------------- fantasias
# cada uma desenha em ate duas camadas: tras (capa, mochila) e frente (chapeu, roupa)

def _mascara_corpo():
    """Onde existe corpo (sem contorno), pra roupa nao vazar pra fora."""
    s = corpo_v1("beri_parada")
    escuro = (np.abs(s.rgb.astype(int) - np.array(cor(CONTORNO))).sum(-1) < 12)
    return s.a & ~escuro


CORPO = _mascara_corpo()


def vestir(t, y0, y1, rampa, xs=(0, W), padrao=None):
    """Pinta uma faixa do corpo como roupa, reaproveitando a luz do sprite original."""
    base = corpo_v1("beri_parada")
    rampa = RAMPAS[rampa] if isinstance(rampa, str) else rampa
    lum = base.rgb.astype(float) @ np.array([0.3, 0.55, 0.15])
    for y in range(y0, y1):
        for x in range(max(0, xs[0]), min(W, xs[1])):
            if CORPO[y, x]:
                k = int(np.clip(np.digitize(lum[y, x], np.linspace(74, 118, len(rampa) - 1)), 0, len(rampa) - 1))
                c = rampa[k]
                if padrao:
                    c = padrao(x, y, k, c) or c
                t.px(x, y, c)


def cangaceira():
    f = Tela(W, H)
    couro = ["#4a2618", "#7a4424", "#a8683a", "#cf935a"]
    # chapeu meia-lua com a aba virada pra cima, encostado na testa
    aba = menos(f.elipse(25.5, 19, 15.5, 13), f.elipse(25.5, 27.5, 21, 10))
    f.peca(aba, couro)
    for x, y in ((25, 10), (17, 14), (34, 14)):
        f.carimbo(x - 1, y - 1, [".Y.", "YYY", ".Y."], {"Y": "#ffe36b"})
    for i in range(12, 40):  # costura da borda
        if i % 3 == 0:
            f.px(i, 17 + abs(i - 25) // 7, "#ffe36b")
    # cartucheira cruzada
    for i in range(15):
        x, y = 17 + i, 30 + i // 2
        if CORPO[y, x]:
            f.px(x, y, "#7a4424")
        if CORPO[y + 1, x]:
            f.px(x, y + 1, "#5a2f1a" if i % 3 else "#ffe36b")
    # lenco no pescoco
    f.ret(19, 29, 13, 1, "#d8394a"), f.px(25, 30, "#d8394a"), f.px(24, 30, "#9c2340"), f.px(26, 31, "#d8394a")
    return None, f


def junina():
    f = Tela(W, H)
    xadrez = lambda x, y, k, c: "#fff1d6" if (x % 4 == 0 or y % 4 == 0) and k > 1 else None
    vestir(f, 32, 41, "vermelho", padrao=xadrez)
    palha = ["#a06a24", "#d9a23c", "#f4cd68", "#ffeaa0"]
    f.peca(f.elipse(25, 17.5, 14.5, 3.6), palha, volume=0.6)
    f.peca(f.caixa(17.5, 8, 32.5, 17, 3), palha, volume=0.8)
    f.ret(18, 15, 14, 2, "#d8394a")
    for x in range(11, 40, 3):  # palha desfiada
        f.px(x, 21, "#d9a23c")
    # pintinhas e bigode de lapis
    for x, y in ((21, 27), (20, 28), (30, 27), (31, 28)):
        f.px(x, y, "#5a2f1a")
    return None, f


def carnaval():
    t, f = Tela(W, H), Tela(W, H)
    plumas = [("rosa", 9, 12, 34), ("amarelo", 14, 6, 20), ("azul", 41, 12, -34), ("verde", 36, 6, -20), ("laranja", 25, 3.5, 0)]
    for r, cx, cy, ang in plumas:
        t.peca(t.elipse(cx + (25 - cx) * 0.32, cy + 5.5, 3.6, 9.4, -ang), r, volume=0.7)
    f.peca(f.caixa(15, 17, 35, 20, 1.4), "ouro", volume=0.6)
    for i, c in enumerate(("#ff2f57", "#6fb0ee", "#7cc25a", "#ff2f57", "#6fb0ee")):
        f.px(17 + i * 4, 18, c)
    f.carimbo(24, 15, [".M.", "MMM", ".M."], {"M": "#ff9cc4"})
    for i in range(9):  # paetes
        x, y = 15 + (i * 7) % 18, 33 + (i * 5) % 7
        if CORPO[y, x]:
            f.px(x, y, ("#ffe36b", "#ff9cc4", "#b8e0ff")[i % 3])
    return t, f


def torcedora():
    f = Tela(W, H)
    vestir(f, 30, 41, ["#c98a22", "#f2bd36", "#ffe36b", "#fff6b8"])
    vestir(f, 30, 31, ["#1d4f44", "#2f7a5c", "#4aa75f"])
    f.carimbo(20, 33, ["#..###", "#..#.#", "#..#.#", "#..###"], {"#": "#2f7a5c"})
    # faixa na testa e tinta no rosto
    f.ret(20, 21, 13, 1, "#4aa75f")
    f.ret(20, 22, 13, 1, "#ffe36b")
    f.px(20, 26, "#4aa75f"), f.px(20, 27, "#ffe36b"), f.px(31, 26, "#4aa75f"), f.px(31, 27, "#ffe36b")
    # corneta
    f.peca(f.poligono([(37, 32), (45, 27), (46, 36)]), "vermelho", volume=0.7)
    f.ret(35, 32, 3, 2, "#dfe5ee")
    return None, f


def praia():
    f = Tela(W, H)
    palha = ["#a06a24", "#d9a23c", "#f4cd68", "#ffeaa0"]
    # chapeu de praia, oculos, camisa florida e galao de mate
    f.peca(f.elipse(25.5, 18.4, 13, 2.8), palha, volume=0.6)
    f.peca(np.maximum(f.elipse(25.5, 17, 7.4, 7), f.Y - 17), palha)
    f.ret(18, 15, 15, 2, "#3f9fe0"), f.ret(18, 15, 15, 1, "#6fb0ee")
    f.carimbo(20, 22, ["KKKKKKKKKKK", "KWKKK.KWKKK", ".KKK...KKK."], {"K": PRETO, "W": "#6fb0ee"})
    vestir(f, 31, 41, ["#2c4a8c", "#3f78c8", "#4f8fe0", "#6fb0ee"])
    for x, y in ((15, 34), (20, 37), (19, 32), (26, 35), (30, 33), (24, 39), (14, 38)):
        for dx, dy in ((0, 0), (1, 0), (0, 1), (-1, 0), (0, -1)):
            if CORPO[y + dy, x + dx]:
                f.px(x + dx, y + dy, "#ffe36b" if dx == dy == 0 else "#ff9cc4")
    f.peca(f.caixa(32, 34, 42, 45, 2), "laranja", volume=0.8)
    f.ret(34, 37, 6, 4, "#fff6b8"), f.carimbo(35, 38, ["#.#", "###"], {"#": "#b9581f"})
    f.lin(33, 33, 28, 28, "#fff6b8"), f.px(37, 46, "#dfe5ee")
    return None, f


def general():
    f = Tela(W, H)
    farda = ["#23402f", "#3a6243", "#57855a", "#7da874"]
    vestir(f, 30, 41, farda)
    f.peca(f.poligono([(13, 14), (18, 7), (33, 7), (38, 14), (35, 17), (16, 17)]), farda, volume=0.7)
    f.ret(16, 16, 19, 2, "#9c2340")
    f.peca(f.elipse(25.5, 19, 9, 1.9), "preto", volume=0.5)
    f.carimbo(24, 9, ["..Y..", ".YYY.", "YYYYY", ".Y.Y."], {"Y": "#ffe066"})
    for i, c in enumerate(("#ff2f57", "#ffe066", "#6fb0ee")):  # medalhas
        f.px(17 + i * 3, 34, c), f.px(17 + i * 3, 35, "#ffe066"), f.px(18 + i * 3, 35, "#c07f1e")
    f.ret(13, 30, 5, 1, "#ffe066"), f.ret(29, 29, 5, 1, "#ffe066")  # dragonas
    return None, f


def imperatriz():
    t, f = Tela(W, H), Tela(W, H)
    t.peca(t.poligono([(17, 24), (33, 24), (43, 44), (6, 44)]), "vermelho", volume=1.0)
    for x in range(7, 43, 4):
        t.ret(x, 42, 4, 2, "#ffffff")
        t.px(x + 1, 43, PRETO)
    f.peca(f.poligono([(15, 18), (13, 7), (19, 12), (25, 4), (31, 12), (37, 7), (35, 18)]), "ouro", volume=0.7)
    for x, y, c in ((25, 14, "#ff2f57"), (19, 15, "#6fb0ee"), (31, 15, "#6fb0ee")):
        f.ret(x, y, 1, 2, c)
    f.ret(14, 28, 6, 2, "#ffffff"), f.ret(28, 28, 6, 2, "#ffffff")
    f.px(16, 29, PRETO), f.px(31, 29, PRETO)
    return t, f


def astronauta():
    t, f = Tela(W, H), Tela(W, H)
    t.peca(t.caixa(7, 26, 14, 40, 2), "cinza")  # mochila de oxigenio
    vestir(f, 29, 42, ["#8f94ad", "#c3cadb", "#e9eef5", "#ffffff"])
    f.ret(18, 34, 9, 5, "#4c4d66")
    for i, c in enumerate(("#ff2f57", "#ffe36b", "#7cc25a", "#6fb0ee")):
        f.px(19 + i * 2, 35, c)
    f.ret(19, 37, 6, 1, "#6fb0ee")
    # bolha de vidro: so o aro e os reflexos, pra ver o rosto
    fora, dentro = f.elipse(25.5, 18, 16, 15), f.elipse(25.5, 18, 14.7, 13.7)
    aro = f._baixar((menos(fora, dentro) < 0).astype(float)) >= 0.45
    for y, x in zip(*np.where(aro)):
        if y < 31:
            f.px(x, y, "#dff4ff" if x < 26 else "#8fc4ea")
    for x, y in ((14, 12), (15, 10), (16, 9), (13, 14), (14, 11), (36, 22), (35, 24)):
        f.px(x, y, "#ffffff")
    f.ret(15, 30, 21, 2, "#ea8a2c")
    return t, f


def mecha():
    base = corpo_v1("beri_parada")
    f = Tela(W, H)
    ramp = RAMPAS["metal"]
    lum = base.rgb.astype(float) @ np.array([0.3, 0.55, 0.15])
    for y in range(20, H):
        for x in range(W):
            if CORPO[y, x]:
                f.px(x, y, ramp[int(np.clip((lum[y, x] - 40) / 22, 0, 4))])
    for x in range(12, 34):  # chapas
        if CORPO[31, x]:
            f.px(x, 31, "#2f3a52")
    for x, y in ((14, 34), (31, 34), (14, 39), (30, 39)):
        f.px(x, y, "#f4fbff"), f.px(x + 1, y, "#2f3a52")
    f.ret(19, 34, 7, 5, "#2f3a52")
    f.ret(20, 35, 5, 3, "#ff2f57"), f.ret(20, 35, 2, 1, "#ffa58a")
    # visor
    f.ret(20, 22, 11, 4, CONTORNO)
    f.ret(21, 23, 9, 2, "#ff2f57"), f.px(22, 23, "#ffd4e6"), f.px(27, 23, "#ffd4e6")
    # antena
    f.ret(25, 4, 1, 8, "#56688a"), f.ret(24, 2, 3, 3, "#ff2f57"), f.px(24, 2, "#ffa58a")
    return None, f


def sombria():
    t, f = Tela(W, H), Tela(W, H)
    # fogo roxo: tres camadas de linguas curvas atras do corpo
    linguas = [(8, 14, -5), (14, 24, 4), (21, 33, -4), (28, 36, 5), (35, 27, -4), (41, 15, 4)]
    for esc, r in ((1.0, ["#3b0a52", "#52117a"]), (0.74, ["#6d1a8f", "#8f27bf"]), (0.46, ["#b03ae0", "#e79bff"])):
        partes = [t.curva((x, 43), (x + v, 43 - a * esc * 0.55), (x - v * 0.5, 43 - a * esc), 4.6 * (0.55 + esc * 0.45), 0.5) for x, a, v in linguas]
        t.peca(uniao(*partes), r, volume=0.5, contorno="#1a0526", linha=esc == 1.0)
    base = corpo_v1("beri_parada")
    for y in range(H):
        for x in range(W):
            if CORPO[y, x]:
                r, g, b = (int(v) for v in base.rgb[y, x])
                verde = g > b
                k = 0.36 if not verde else 0.42
                f.px(x, y, (int(r * k + 8), int(g * k * (0.8 if not verde else 1)), int(b * k + 22)))
    return t, f


def ninja():
    f = Tela(W, H)
    preto = ["#15111f", "#231c35", "#37304d", "#4d4568"]
    vestir(f, 26, 42, preto)
    vestir(f, 18, 22, preto)
    f.ret(19, 20, 14, 2, "#d8394a")
    f.ret(24, 20, 4, 2, "#dfe5ee"), f.px(25, 20, "#787c94")
    f.peca(f.poligono([(33, 20), (43, 16), (41, 21)]), "vermelho", volume=0.5)
    f.peca(f.poligono([(33, 21), (42, 24), (38, 26)]), "vermelho", volume=0.5)
    vestir(f, 34, 36, "vermelho")
    return None, f


def maga():
    f = Tela(W, H)
    noite = ["#1d2a55", "#2c4a8c", "#3f78c8", "#6fb0ee"]
    f.peca(f.poligono([(15, 18), (24, 1), (31, 3), (28, 6), (36, 18)]), noite, volume=0.8)
    f.peca(f.elipse(25.5, 18.5, 14.5, 2.8), noite, volume=0.6)
    for x, y in ((22, 12), (28, 9), (30, 15), (19, 16)):
        f.carimbo(x - 1, y - 1, [".Y.", "YYY", ".Y."], {"Y": "#ffe36b"})
    # barba
    f.peca(f.poligono([(20, 29), (31, 29), (29, 36), (25, 41), (22, 36)]), "branco", volume=0.7)
    # cajado
    f.ret(42, 14, 2, 30, "#8a5742"), f.ret(41, 14, 1, 30, CONTORNO), f.ret(44, 14, 1, 30, CONTORNO)
    f.peca(f.elipse(43, 11.5, 3.6), ["#a83a78", "#ff9cc4", "#ffd4e6"], brilho="#ffffff")
    return None, f


def hacker():
    t, f = Tela(W, H), Tela(W, H)
    moletom = ["#12141f", "#1e2233", "#2e354d", "#444e6c"]
    # capuz pontudo e justo, com o rosto de fora
    fora = uniao(f.elipse(25.5, 21, 10.6, 10.4), f.poligono([(16, 17), (22, 6), (27, 5), (35, 17)]))
    capuz = np.maximum(menos(fora, f.elipse(26, 24, 6.6, 6.2)), f.Y - 30.5)
    f.peca(capuz, moletom, volume=0.8)
    vestir(f, 30, 42, moletom)
    f.ret(22, 30, 1, 6, "#c4d3e2"), f.ret(28, 30, 1, 5, "#c4d3e2"), f.px(22, 36, "#ffffff"), f.px(28, 35, "#ffffff")
    f.carimbo(20, 22, ["GGGGGGGGGGG", "GgGGG.GgGGG", ".GGG...GGG."], {"G": "#0f3d24", "g": "#7dff8a"})
    # notebook na mao, com o terminal aberto
    f.ret(31, 33, 14, 10, CONTORNO), f.ret(32, 34, 12, 8, "#07140c")
    for j, w in enumerate((7, 4, 9)):
        f.ret(33, 35 + j * 2, w, 1, "#7dff8a")
    f.px(34, 41, "#7dff8a"), f.px(33, 41, "#2f9a50")
    f.ret(29, 43, 17, 2, CONTORNO), f.ret(30, 43, 15, 1, "#787c94")
    return None, f


def raposa():
    t, f = Tela(W, H), Tela(W, H)
    lar = ["#a84a12", "#d96a18", "#fb8b1e", "#ffb04a"]
    t.peca(t.curva((33, 40), (47, 42), (42, 26), 4.5, 3.0), lar)
    t.peca(t.elipse(42, 25, 3.4, 4.2), "branco")
    capuz = np.maximum(menos(f.elipse(25, 21, 13.2, 13), f.elipse(26, 25, 7.6, 7.4)), f.Y - 31)
    f.peca(uniao(f.poligono([(12, 16), (13, 3), (22, 10)]), f.poligono([(38, 16), (37, 3), (28, 10)])), lar, volume=0.6)
    f.pol([(15, 12), (15, 7), (19, 10)], "#231c35"), f.pol([(35, 12), (35, 7), (31, 10)], "#231c35")
    f.peca(capuz, lar, volume=0.7)
    vestir(f, 31, 42, lar)
    vestir(f, 33, 42, "branco", xs=(18, 28))
    f.ret(24, 14, 3, 2, PRETO)
    return t, f


def noel():
    t, f = Tela(W, H), Tela(W, H)
    # saco de presente nas costas, com o caule de alguem saindo
    t.peca(t.capsula(9, 20, 8, 15, 1.5, 0.8), "verde")
    t.peca(t.elipse(9.5, 34, 8.2, 9), "madeira", volume=1.0)
    t.peca(t.elipse(10.5, 23.5, 4.4, 2.6), "madeira", volume=0.7)
    t.ret(7, 26, 8, 1, "#ffe36b"), t.ret(7, 27, 8, 1, "#c98a22")
    # casaco de la, cinto e barra
    vestir(f, 30, 41, "vermelho")
    vestir(f, 30, 32, "branco")
    vestir(f, 36, 38, "preto")
    f.ret(22, 36, 4, 2, "#ffe36b"), f.ret(23, 36, 2, 1, "#231c35")
    vestir(f, 40, 42, "branco")
    # gorro caido pro lado, com o pompom
    f.peca(f.poligono([(14, 18), (19, 7), (29, 3.5), (38, 8), (41, 14), (37, 15), (33, 11), (36, 18)]), "vermelho", volume=0.8)
    f.peca(f.elipse(39.5, 16, 3.2), "branco", volume=0.7)
    f.peca(f.caixa(12.5, 16.4, 37.5, 21, 2.2), "branco", volume=0.6)
    return t, f


def cinturao():
    f = Tela(W, H)
    pesto = ["#2c5c30", "#3f8c45", "#5aa84e", "#8ccf62"]
    # roupao de quem sobe no ringue, aberto no peito e com a gola dourada
    for y in range(29, 41):
        v = 7 - (y - 29)
        vestir(f, y, y + 1, pesto, xs=(0, 25 - v) if v > 0 else (0, W))
        if v > 0:
            vestir(f, y, y + 1, pesto, xs=(25 + v, W))
            f.px(24 - v, y, "#ffe36b"), f.px(25 + v, y, "#ffe36b")
    vestir(f, 40, 41, ["#c98a22", "#f2bd36", "#ffe36b", "#ffe36b"])
    # faixa na testa
    f.ret(20, 20, 13, 2, "#d8394a"), f.ret(20, 20, 13, 1, "#f46a5c")
    # o cinturao: a tampinha grande no meio, com o friso cinza, e uma de cada lado
    vestir(f, 34, 39, ["#1a1428", "#231c35", "#37304d", "#4d4568"])
    miuda = [".CCC.", "CRRRC", "CRYRC", "CRRRC", ".CCC."]
    cores = {"C": "#dfe5ee", "R": "#d8394a", "D": "#9c2340", "Y": "#ffe36b", "K": CONTORNO}
    f.carimbo(13, 34, miuda, cores), f.carimbo(30, 34, miuda, cores)
    f.carimbo(18, 30, ["....KKKKK....", "..KKCRCRCKK..", ".KCRRRRRRRCK.", ".KRRRRYRRRRK.", "KCRRRRYRRRRCK", "KRRRYYYYYRRRK", "KCRRRYYYRRRCK", "KRRRRYYYRRRDK", "KCRRYYRYYRDCK", ".KRRRRRRRDDK.", ".KCRRRRRDDCK.", "..KKCRCRCKK..", "....KKKKK...."], cores)
    return None, f


LA = ["#5a1f7a", "#8a3fb4", "#b06ad6", "#cf9bee"]
LA_CLARA = ["#b79bd6", "#dcc6f0", "#f3e6fc", "#ffffff"]


def listrar(t, mascara, faixa):
    """Listra sim, listra nao, na mesma luz da la de baixo."""
    troca = {cor(a): cor(b) for a, b in zip(LA, LA_CLARA)}
    for y, x in zip(*np.where(mascara)):
        if faixa(x, y):
            c = tuple(int(v) for v in t.rgb[y, x])
            t.px(x, y, troca.get(c, c))


def franja(t, xs, y):
    for i, x in enumerate(xs):
        t.px(x, y, LA_CLARA[1]), t.px(x, y + 1, LA[1] if i % 2 else LA_CLARA[1])


def cachecol():
    t, f = Tela(W, H), Tela(W, H)
    # uma ponta voa nas costas, a outra cai do lado
    listrar(t, t.peca(t.curva((17, 30), (10, 25), (5, 30), 1.7, 2.7), LA, volume=0.7), lambda x, y: x % 5 < 2)
    for y in range(28, 34, 2):
        t.px(1, y + 1, LA_CLARA[1]), t.px(2, y, LA_CLARA[1])
    listrar(f, f.peca(f.curva((29, 31), (32, 34), (30.5, 38), 2.0, 2.6), LA, volume=0.7), lambda x, y: y % 5 < 2)
    franja(f, range(28, 34, 2), 40)
    listrar(f, f.peca(f.curva((17.5, 28.6), (25, 33.4), (33, 28.6), 2.0), LA, volume=0.7), lambda x, y: x % 5 < 2)
    return t, f


FANTASIAS = {
    "cangaceira": cangaceira, "junina": junina, "carnaval": carnaval, "torcedora": torcedora, "praia": praia,
    "general": general, "imperatriz": imperatriz, "astronauta": astronauta, "mecha": mecha, "sombria": sombria,
    "ninja": ninja, "maga": maga, "hacker": hacker, "raposa": raposa, "noel": noel, "cinturao": cinturao,
    "cachecol": cachecol,
}


# ---------------------------------------------------------------- outros legumes (ciclos)
def recolorir(t, rampa_corpo, rampa_folha=None, rampa_membro=None):
    """Troca o roxo do sprite original por outra rampa, preservando a luz."""
    o = Tela(t.w, t.h)
    o.a, o.rgb = t.a.copy(), t.rgb.copy()
    rgb = t.rgb.astype(float)
    lum = rgb @ np.array([0.3, 0.55, 0.15])
    verde = rgb[..., 1] > rgb[..., 2]
    contorno = np.abs(rgb - np.array(cor(CONTORNO))).sum(-1) < 12
    for y in range(t.h):
        for x in range(t.w):
            if not t.a[y, x] or contorno[y, x]:
                continue
            if verde[y, x]:
                if rampa_folha:
                    r = rampa_folha
                    k = np.clip((lum[y, x] - 45) / 110, 0, 0.999)
                    o.rgb[y, x] = cor(r[int(k * len(r))])
            else:
                r = rampa_corpo
                k = np.clip((lum[y, x] - 38) / 98, 0, 0.999)
                o.rgb[y, x] = cor(r[int(k * len(r))])
    return o


LEGUMES = {
    "abobrinha": (["#1f4a2c", "#2c6b38", "#3f8c45", "#5aa84e", "#7cc25a", "#a9dc6e", "#d2f08e"],
                  ["#b9581f", "#ea8a2c", "#ffb84a", "#ffe06b", "#fff0a0"]),
    "beterraba": (["#4a0f2e", "#6e1540", "#941c50", "#b92a5e", "#d9466f", "#f0708a", "#ffa3b0"], None),
    "chuchu": (["#5c7a35", "#7a9a45", "#97b856", "#b3d06a", "#cde482", "#e2f2a0", "#f4fcc8"],
               ["#3f6b2c", "#5c8a38", "#7ca84a", "#9cc25e"]),
    "jilo": (["#7a2a14", "#a83e18", "#d0581c", "#ea7a26", "#f89a38", "#ffbc5a", "#ffdc8c"], None),
}


def quadros():
    """Todos os quadros da Beri, prontos pro atlas."""
    q = {}
    for braco, nome in (("alegre", "beri"), ("parado", "beri_parada")):
        base = corpo_v1(nome)
        q[f"corpo_berinjela_{braco}"] = base
        q[f"corpo_zedamanga_{braco}"] = corpo_v1("zedamanga" if braco == "alegre" else "zedamanga_parado")
        for leg, (rc, rf) in LEGUMES.items():
            o = recolorir(base, rc, rf)
            if leg == "abobrinha":  # pintinhas claras de abobrinha
                for i, (x, y) in enumerate(((14, 34), (18, 38), (22, 33), (27, 36), (16, 31), (25, 40), (30, 33), (20, 29))):
                    o.px(x, y, "#d2f08e")
            if leg == "chuchu":  # vincos do chuchu
                for x, y in ((18, 33), (18, 34), (18, 35), (24, 34), (24, 35), (24, 36), (24, 37), (29, 32), (29, 33)):
                    o.px(x, y, "#7a9a45")
            q[f"corpo_{leg}_{braco}"] = o
    for n in ROSTOS:
        q[f"rosto_{n}"] = rosto(n)
    for n, f in FANTASIAS.items():
        tras, frente = f()
        if tras is not None:
            q[f"skin_{n}_tras"] = tras
        q[f"skin_{n}_frente"] = frente
    return q


def montar(q, skin=None, corpo="berinjela", braco="alegre", expr="feliz", banguela=False):
    """Composicao igual a que o jogo faz, usada nas previas."""
    t = Tela(W, H)
    if skin and f"skin_{skin}_tras" in q:
        t.colar(q[f"skin_{skin}_tras"])
    t.colar(q[f"corpo_{corpo}_{braco}"])
    if skin in ("mecha", "sombria"):
        t.colar(q[f"skin_{skin}_frente"])
    if skin != "mecha":
        t.colar(q[f"rosto_{expr}"])
    if banguela:
        t.px(OX + 19, OY + 15, PRETO)
    if skin and skin not in ("mecha", "sombria"):
        t.colar(q[f"skin_{skin}_frente"])
    return t
