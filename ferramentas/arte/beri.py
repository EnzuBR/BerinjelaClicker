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
# Cada uma desenha em ate duas camadas: tras (capa, mochila) e frente (chapeu, roupa). O que segura o tamanho e a leitura:
#   - o chapeu nao passa muito da cabeca, e a figura inteira fica entre x = 8 e 40. Fantasia maior que a dona vira fantasia sem dona;
#   - ela olha pra esquerda. O que vai nas costas (capa, saco, katana) sai pela direita, e o que ela segura vai na mao erguida,
#     a da esquerda: na briga o desenho e espelhado, e a mao aponta pro inimigo;
#   - cabo de cetro, colher e corneta vai na camada de tras, que ai o punho que segura sai na cor do legume do ciclo;
#   - a roupa segue o braco da pose. `braco` diz qual e, e quadro que nao muda de uma pra outra nao vai repetido pro atlas.

LUZ = np.array([0.3, 0.55, 0.15])
BASE = {braco: corpo_v1(nome) for braco, nome in (("alegre", "beri"), ("parado", "beri_parada"))}
#: onde existe corpo (sem contorno), pra roupa nao vazar pra fora
CORPO = {b: s.a & ~(np.abs(s.rgb.astype(int) - np.array(cor(CONTORNO))).sum(-1) < 12) for b, s in BASE.items()}
PALHA = ["#a06a24", "#d9a23c", "#f4cd68", "#ffeaa0"]
OURO = ["#c07f1e", "#f0b429", "#ffe066", "#fffbd0"]


def vestir(t, braco, y0, y1, rampa, xs=(0, W), padrao=None, onde=None):
    """Pinta uma faixa do corpo como roupa, reaproveitando a luz do sprite original."""
    rampa = RAMPAS[rampa] if isinstance(rampa, str) else rampa
    lum = BASE[braco].rgb.astype(float) @ LUZ
    for y in range(y0, y1):
        for x in range(max(0, xs[0]), min(W, xs[1])):
            if CORPO[braco][y, x] and (onde is None or onde(x, y)):
                k = int(np.clip(np.digitize(lum[y, x], np.linspace(74, 118, len(rampa) - 1)), 0, len(rampa) - 1))
                t.px(x, y, padrao(x, y, k, rampa[k]) or rampa[k] if padrao else rampa[k])


def no_corpo(t, braco, pontos, c):
    """Pinta so os pontos que caem em cima dela."""
    for x, y in pontos:
        if CORPO[braco][y, x]:
            t.px(x, y, c)


def riscar(t, braco, x0, y0, x1, y1, c, alto=1):
    """Correia atravessada no corpo, com `alto` pixels de largura."""
    n = max(abs(x1 - x0), abs(y1 - y0))
    for i in range(n + 1):
        x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
        for k in range(alto):
            no_corpo(t, braco, [(x, y + k)], c(i, k) if callable(c) else c)


def cangaceira(braco, _):
    f = Tela(W, H)
    couro = ["#4a2618", "#7a4424", "#a8683a", "#cf935a"]
    # chapeu meia-lua, com a aba virada pra cima
    f.peca(menos(f.elipse(26.5, 20, 12.4, 12.2), f.elipse(26.5, 28.4, 15, 11.4)), couro)
    for x in range(17, 37, 2):  # testeira de tachinha
        f.px(x, round(28.4 - 11.4 * np.sqrt(1 - ((x - 26) / 15) ** 2)) - 2, "#ffe36b")
    f.carimbo(24, 9, ["..Y..", ".YYY.", "YYRYY", ".YYY.", "..Y.."], {"Y": "#ffe36b", "R": "#d8394a"})
    for x in (18, 32):
        f.carimbo(x, 12, [".Y.", "YYY", ".Y."], {"Y": "#ffe36b"})
    # cartucheiras cruzadas
    bala = lambda i, k: "#5a2f1a" if k else ("#ffe36b" if i % 3 == 1 else "#a8683a")
    riscar(f, braco, 31, 31, 16, 39, bala, 2), riscar(f, braco, 17, 31, 30, 39, bala, 2)
    # lenco no pescoco
    vestir(f, braco, 28, 30, ["#9c2340", "#d8394a", "#f46a5c"], xs=(18, 34))
    f.carimbo(22, 29, ["RRRR", ".RR.", "R..r"], {"R": "#d8394a", "r": "#9c2340"})
    return None, f


def junina(braco, _):
    f = Tela(W, H)

    def xadrez(x, y, k, c):
        fios = (x // 2 % 2) + (y // 2 % 2)
        return (("#fff1d6", "#f08a7a", "#d8394a"), ("#e0c8b0", "#c0505a", "#9c2340"))[k < 2][fios]
    vestir(f, braco, 29 if braco == "parado" else 30, 41, "vermelho", padrao=xadrez)
    f.ret(22, 36, 4, 4, "#3f78c8"), f.ret(22, 36, 4, 1, "#6fb0ee")  # remendo
    for x, y in ((21, 36), (26, 38), (23, 40), (24, 35)):
        no_corpo(f, braco, [(x, y)], "#fff6b8")
    # chapeu de palha, desfiado na aba
    pontas = [f.capsula(26 + lado * 8, 18.4, 26 + lado * x, y, 0.55) for lado in (-1, 1) for x, y in ((11.8, 17), (11, 20.4), (7.6, 21))]
    f.peca(uniao(f.elipse(26, 18, 10.6, 2.2), *pontas), PALHA, volume=0.6)
    for x in range(18, 35, 3):
        f.px(x, 19, "#d9a23c")
    f.peca(f.caixa(20.6, 9.4, 31.4, 17, 3), PALHA, volume=0.8)
    f.ret(21, 15, 11, 2, "#d8394a"), f.ret(21, 15, 11, 1, "#f46a5c")
    for x, y in ((23, 11), (27, 12), (29, 10), (25, 13)):
        f.px(x, y, "#d9a23c")
    # pintinhas
    for x, y in ((21, 25), (21, 27), (29, 25), (30, 27)):
        f.px(x, y, "#5a2f1a")
    if braco == "alegre":  # milho verde
        f.peca(f.caixa(9.4, 15, 13.6, 26, 2), ["#c98a22", "#f2bd36", "#ffe36b"], volume=0.8)
        for y in range(17, 23, 2):
            f.px(10, y, "#c98a22"), f.px(12, y, "#c98a22")
        f.peca(uniao(f.poligono([(8.6, 20.6), (11, 24), (11, 27), (9, 26)]), f.poligono([(14.4, 20.6), (12, 24), (12, 27), (14, 26)])), "verde", volume=0.6)
    return None, f


TURQUESA = ["#1c6470", "#26948f", "#3fd0c0", "#b8f4ea"]


def carnaval(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    # leque de cinco plumas compridas, uma de cada cor
    for i in (0, 4, 1, 3, 2):
        g = (i - 2) * 31
        a = np.deg2rad(g)
        r, comprida = ((10.6, 6.4), (10, 6.6), (9.6, 6.6))[min(i, 4 - i)]
        x, y = 26.5 + np.sin(a) * r, 20 - np.cos(a) * r
        t.peca(t.elipse(x, y, 2.8, comprida, g), ("rosa", "amarelo", "laranja", "verde", "azul")[i], volume=0.8)
    # tiara
    f.peca(uniao(f.caixa(18.6, 17.6, 34.4, 20.4, 1), f.poligono([(23, 18), (26.5, 14.4), (30, 18)])), OURO, volume=0.7)
    f.carimbo(25, 15, [".M.", "MWM", "MMM", ".M."], {"M": "#ff5a8a", "W": "#ffd4e6"})
    for x, c in ((20, "#6fd0ff"), (22, "#ff5a8a"), (30, "#ff5a8a"), (32, "#6fd0ff")):
        f.px(x, 18, c)
    # colar, e o cinto de franja
    f.peca(f.curva((18.6, 28.4), (25, 33.6), (32.6, 29), 1.1), OURO, volume=0.7)
    for x, y, c in ((20, 29, "#ff5a8a"), (23, 30, "#6fd0ff"), (26, 31, "#ff5a8a"), (29, 30, "#6fd0ff")):
        f.px(x, y, c)
    vestir(f, braco, 36, 38, OURO, xs=(12, 31))
    for x in range(13, 30):
        no_corpo(f, braco, [(x, 38), (x, 39)] if x % 2 else [(x, 38)], ("#ff5a8a", "#6fd0ff", "#ffe36b")[x % 3])
    no_corpo(f, braco, [(12, 28), (13, 28), (34, 35), (35, 35), (33, 36), (34, 36)], "#ffe066")  # pulseiras
    return t, f


def torcedora(braco, virado):
    t, f = Tela(W, H), Tela(W, H)
    vestir(f, braco, 30, 38, ["#c98a22", "#f2bd36", "#ffe36b", "#fff6b8"], xs=(0, 31))
    vestir(f, braco, 30, 34, ["#c98a22", "#f2bd36", "#ffe36b", "#fff6b8"], xs=(31, W))
    vestir(f, braco, 29, 30, ["#1d4f44", "#2f7a5c", "#4aa75f"], xs=(18, 34))
    vestir(f, braco, 34, 35, ["#2f7a5c", "#4aa75f"], xs=(32, W))
    vestir(f, braco, 38, 41, ["#1d2a55", "#2c4a8c", "#3f78c8", "#6fb0ee"], xs=(12, 32))
    # quem olha do outro lado tambem le dez
    f.carimbo(20, 32, ["#.###", "#.#.#", "#.#.#", "#.#.#", "#.###"], {"#": "#2f7a5c"}, espelho=virado)
    # faixa na testa, amarrada atras
    f.peca(f.poligono([(31, 20), (37, 18), (36, 22)]), ["#2f7a5c", "#4aa75f"], volume=0.4)
    f.ret(19, 19, 15, 4, CONTORNO), f.ret(20, 20, 13, 1, "#4aa75f"), f.ret(20, 21, 13, 1, "#ffe36b")
    for x in (21, 29):
        f.ret(x, 25, 2, 1, "#4aa75f"), f.ret(x, 26, 2, 1, "#ffe36b")
    if braco == "alegre":  # corneta de plastico, vermelha desde 2023
        t.peca(t.capsula(13.4, 25.6, 9.6, 20, 0.9, 1.1), "branco", volume=0.6)
        t.peca(t.poligono([(11.6, 20.2), (9, 22.2), (2.6, 18.4), (3.4, 16.4), (8.4, 12.2), (10.4, 12.2)]), ["#9c2340", "#d8394a", "#f46a5c"], volume=0.8)
        for x, y in ((3, 17), (4, 16), (5, 15), (6, 14), (7, 13), (8, 12)):  # a boca
            t.px(x, y, "#ffc0ae"), t.px(x + 1, y, "#ffa58a")
    return t, f


def praia(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    flor = {}
    for x, y in ((15, 33), (19, 36), (23, 32), (26, 37), (16, 39), (28, 33), (34, 33)):
        for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            flor[x + dx, y + dy] = "#ff9cc4"
        flor[x, y] = "#ffe36b"
    vestir(f, braco, 30, 41, ["#1d3f8c", "#2c5cb8", "#3f7fe0", "#7ab8ff"], padrao=lambda x, y, k, c: flor.get((x, y)))
    # galao de mate, pendurado nas costas
    f.peca(f.caixa(33, 31, 41.4, 43, 1.8), "metal", brilho="#ffffff", volume=0.8)
    f.ret(33, 34, 8, 6, "#ea8a2c"), f.ret(33, 34, 8, 1, "#ffb84a"), f.ret(33, 39, 8, 1, "#b9581f")
    f.carimbo(35, 35, ["..VV", "VVV.", "VV..", "V..."], {"V": "#1d4f44"})
    f.ret(36, 29, 3, 2, CONTORNO), f.px(37, 30, "#dfe5ee")
    riscar(f, braco, 20, 29, 32, 34, "#fff6b8")
    # chapeu de palha e oculos
    f.peca(f.elipse(26, 18, 11, 2.3), PALHA, volume=0.6)
    f.peca(np.maximum(f.elipse(26, 16.4, 6.4, 6.4), f.Y - 16.6), PALHA)
    f.ret(20, 15, 12, 2, "#3f7fe0"), f.ret(20, 15, 12, 1, "#7ab8ff")
    f.carimbo(20, 22, ["KKKKKKKKKKKK", ".KaKK.KaKKK", "..KK...KKK."], {"K": PRETO, "a": "#6fb0ee"})
    if braco == "alegre":  # um gole?
        f.peca(f.poligono([(8.6, 18.6), (15, 18.6), (14, 25.4), (9.8, 25.4)]), "branco", volume=0.6)
        f.ret(9, 20, 5, 1, "#b9581f"), f.ret(10, 22, 4, 2, "#ea8a2c"), f.lin(12, 18, 14, 14, "#d8394a")
    return t, f


def general(braco, _):
    f = Tela(W, H)
    farda = ["#23402f", "#3a6243", "#57855a", "#7da874"]
    vestir(f, braco, 29 if braco == "parado" else 30, 41, farda)
    # quepe
    f.peca(f.poligono([(17, 13.4), (20, 8.6), (32.4, 8.6), (36.4, 12.6), (34.4, 16.4), (18.6, 16.4)]), farda, volume=0.7)
    f.ret(18, 16, 17, 4, CONTORNO), f.ret(19, 16, 15, 2, "#9c2340"), f.ret(19, 16, 15, 1, "#d8394a"), f.ret(19, 18, 15, 1, "#ffe066")
    f.peca(np.maximum(f.elipse(24.6, 18.6, 8, 2.4), 18.8 - f.Y), "preto", volume=0.6, brilho="#a9b0c2")
    f.carimbo(23, 10, ["..Y..", "YYYYY", ".YYY.", ".Y.Y."], {"Y": "#ffe066"})
    # gola, botao e dragona
    f.ret(20, 29, 12, 1, "#23402f"), f.px(25, 29, "#ffe066"), f.px(27, 29, "#ffe066")
    for y in (32, 35):
        f.px(26, y, "#ffe066")
    for x in (17, 31):
        f.ret(x - 1, 28, 5, 3, CONTORNO), f.ret(x, 29, 3, 1, "#ffe066"), f.px(x, 30, "#c07f1e"), f.px(x + 2, 30, "#c07f1e"), f.px(x + 1, 30, "#ffe066")
    # as medalhas sao de tampinha: fita em cima, e a beirada serrilhada
    for x, c, fita in ((14, "#d8394a", "#6fb0ee"), (20, "#3f78c8", "#f46a5c")):
        f.ret(x + 1, 31, 3, 2, fita), f.ret(x + 2, 31, 1, 2, "#fff6b8")
        f.carimbo(x, 33, [".CcC.", "CMMMC", "cMYMc", "CMMMC", ".CcC."], {"C": "#f4fbff", "c": "#787c94", "M": c, "Y": "#ffe36b"})
    vestir(f, braco, 38, 39, ["#5f3a3a", "#8a5742"], xs=(12, 31)), f.ret(20, 38, 3, 1, "#ffe066")
    return None, f


def imperatriz(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    # manto, com a barra de arminho
    t.peca(t.poligono([(18, 26), (34, 26), (40, 43.4), (8.6, 43.4)]), "vermelho", volume=1.0)
    t.ret(8, 41, 33, 3, "#ffffff"), t.ret(8, 43, 33, 1, "#c3cadb"), t.ret(7, 41, 1, 3, CONTORNO), t.ret(41, 41, 1, 3, CONTORNO), t.ret(8, 44, 33, 1, CONTORNO)
    for x in range(10, 41, 4):
        t.px(x, 42, PRETO)
    # gola
    f.peca(f.curva((17.6, 30.4), (25, 34), (33.4, 30.6), 1.6), "branco", volume=0.6)
    for x, y in ((18, 30), (21, 31), (30, 31), (33, 30)):
        f.px(x, y, PRETO)
    f.ret(24, 31, 3, 3, CONTORNO), f.ret(24, 31, 3, 2, "#ffe066"), f.px(25, 32, "#ff2f57")
    # coroa, com o forro de veludo tapando o cabinho
    f.peca(f.poligono([(19.4, 17), (17.4, 8.6), (22.4, 12.4), (26.5, 6), (30.6, 12.4), (35.6, 8.6), (33.6, 17)]), "ouro", volume=0.7)
    f.ret(18, 17, 17, 3, CONTORNO), f.ret(19, 17, 15, 2, "#9c2340"), f.ret(19, 17, 15, 1, "#d8394a")
    for x, c in ((21, "#6fb0ee"), (26, "#ff2f57"), (31, "#6fb0ee")):
        f.ret(x, 13, 1, 2, c)
    for x, y in ((17, 8), (26, 5), (35, 8)):
        f.px(x, y, "#fffbd0")
    if braco == "alegre":  # cetro
        t.ret(11, 18, 3, 16, CONTORNO), t.ret(12, 18, 1, 15, "#f0b429"), t.px(12, 20, "#fffbd0"), t.px(12, 32, "#c07f1e")
        t.peca(t.elipse(12.5, 15, 3, 3.4), "roxo", brilho="#ffffff", corte_brilho=0.85)
        t.ret(11, 10, 3, 3, CONTORNO), t.ret(11, 11, 3, 1, "#ffe066"), t.px(12, 10, "#ffe066")
    return t, f


def astronauta(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    # mochila de oxigenio
    t.peca(t.caixa(30, 27, 39.4, 40.6, 2), "cinza"), t.ret(37, 30, 1, 7, "#dfe5ee"), t.ret(35, 25, 2, 3, CONTORNO)
    branco = ["#8f94ad", "#c3cadb", "#e9eef5", "#ffffff"]
    vestir(f, braco, 28, 45, branco)
    vestir(f, braco, 43, 45, ["#56688a", "#8ba0bd"])
    f.ret(17, 33, 9, 6, CONTORNO), f.ret(18, 34, 7, 4, "#4c4d66")  # painel
    for i, c in enumerate(("#ff2f57", "#ffe36b", "#7cc25a")):
        f.px(19 + i * 2, 35, c)
    f.ret(19, 37, 4, 1, "#6fb0ee")
    vestir(f, braco, 33, 34, ["#b9581f", "#ea8a2c"], xs=(31, W))
    # bolha de vidro: so o aro e os reflexos, pra ver o rosto
    fora, dentro = f.elipse(26.5, 19.4, 11.6, 11.4), f.elipse(26.5, 19.4, 10.6, 10.4)
    aro = f._baixar((menos(fora, dentro) < 0).astype(float)) >= 0.45
    f._anel(f._baixar((fora < 0).astype(float)) >= 0.5, CONTORNO)
    for x, y in f.pontos(aro):
        f.px(x, y, "#f1fcff" if x + y < 44 else "#8fc4ea")
    for x, y in ((18, 15), (18, 14), (19, 13), (19, 12), (20, 12), (17, 17), (34, 24), (35, 23)):
        f.px(x, y, "#ffffff")
    f.ret(17, 28, 18, 4, CONTORNO), f.ret(18, 29, 16, 2, "#ea8a2c"), f.ret(18, 29, 16, 1, "#ffb84a")
    if braco == "alegre":  # a bandeira de quem chegou primeiro
        f.ret(12, 12, 1, 18, "#dfe5ee"), f.ret(11, 12, 1, 14, CONTORNO), f.ret(13, 12, 1, 13, CONTORNO), f.ret(12, 11, 1, 1, CONTORNO)
        f.ret(3, 11, 9, 8, CONTORNO), f.ret(4, 12, 8, 6, "#8a3aa8"), f.ret(4, 12, 8, 1, "#b85ad8"), f.carimbo(6, 13, [".Y.", "YYY", ".Y."], {"Y": "#ffe36b"})
        f.ret(11, 26, 3, 2, "#e9eef5"), f.px(11, 27, "#c3cadb")
    return t, f


def mecha(braco, _):
    f = Tela(W, H)
    lum = BASE[braco].rgb.astype(float) @ LUZ
    metal = RAMPAS["metal"]
    for y in range(19, H):  # chapa no lugar da casca, da folha pra baixo
        for x in range(W):
            r, g, b = (int(v) for v in BASE[braco].rgb[y, x])
            if CORPO[braco][y, x] and not (y < 22 and g > b):
                f.px(x, y, metal[int(np.clip((lum[y, x] - (28 if y < 41 else 46)) / 20, 0, 4))])
    # capacete com visor, e o pescoco escuro separando a cabeca do corpo
    f.ret(20, 21, 13, 5, CONTORNO), f.ret(21, 22, 11, 3, "#7a0f2c"), f.ret(21, 23, 11, 1, "#ff2f57"), f.ret(23, 23, 2, 1, "#ffd4e6"), f.ret(27, 23, 2, 1, "#ffd4e6")
    for x in range(18, 34):
        no_corpo(f, braco, [(x, 28), (x, 29)], CONTORNO)
    for x in range(20, 33, 3):
        no_corpo(f, braco, [(x, 28), (x, 29)], "#8ba0bd")
    # o reator aceso, e a emenda da barriga
    f.peca(f.elipse(22, 34.6, 4.2), ["#1c6470", "#3fd0c0", "#b8f4ea"], brilho="#ffffff", corte_brilho=0.8)
    for x in range(12, 32):
        no_corpo(f, braco, [(x, 40)], "#2f3a52")
    f.peca(f.elipse(32.4, 31, 2.9, 2.4), "metal", volume=0.8)  # ombreira
    # o caule virou antena
    for x, y in ((28, 11), (27, 12), (28, 12), (26, 13), (27, 13), (26, 14), (27, 14), (25, 15), (26, 15), (27, 15)):
        f.px(x, y, "#8ba0bd" if CORPO[braco][y, min(x + 1, W - 1)] else "#56688a")
    f.ret(26, 6, 5, 5, CONTORNO), f.ret(27, 7, 3, 3, "#ff2f57"), f.px(27, 7, "#ffd4e6")
    return None, f


def sombria(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    # fogo colado nela: cada coluna da silhueta sobe um tanto, e as linguas nascem de colunas vizinhas
    s = BASE[braco].a
    linguas = [1, 2, 4, 7, 4, 2, 1, 2, 5, 3, 1, 1, 3, 6, 9, 6, 3, 1, 2, 4, 2, 1, 2, 5, 8, 5, 2, 1, 3, 5, 3, 1, 2, 4, 6, 3, 1]
    for k, (c, gordo) in enumerate((("#1a0526", 4), ("#52117a", 3), ("#8f27bf", 2), ("#d06af4", 1))):
        m = np.zeros((H, W), bool)
        for y, x in zip(*np.where(s)):
            for dx in range(-gordo, gordo + 1):
                xx = x + dx
                if not 0 < xx < W - 1:
                    continue
                sobe = max(0, linguas[xx % len(linguas)] - k * 2) if y < 40 else 0
                m[max(1, y - sobe - (gordo - abs(dx))):y + max(0, gordo - abs(dx)) // 2 + 1, xx] = True  # passa por baixo dos pes
        t.rgb[m] = cor(c)
        t.a |= m
    # a fogueira clara nos pes
    linguas = ((12.6, 9.8, 13.4, 36.6, 2.5), (8.2, 4.6, 9.4, 31.6, 2.9), (33.8, 36.8, 33, 37, 2.5), (38, 42.4, 37.4, 30.6, 2.9))
    for k, c in enumerate(("#8f27bf", "#d06af4", "#f7c8ff")):
        for x, xm, xp, yp, r in linguas:
            fogo = t.curva((x, 43.4), (xm, 39.6), (xp + (x - xp) * k * 0.3, yp + k * 3.4), r * (1 - k * 0.3), 0.3)
            t.peca(np.maximum(fogo, t.Y - 45.6), [c, c], contorno="#52117a", linha=k == 0, volume=0)
    for y in range(H):
        for x in range(W):
            if CORPO[braco][y, x]:
                r, g, b = (int(v) for v in BASE[braco].rgb[y, x])
                k = 0.5 if g <= b else 0.55
                f.px(x, y, (int(r * k + 6), int(g * k * (0.72 if g <= b else 1)), int(b * k + 20)))
    return t, f


def ninja(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    preto = ["#1a1526", "#262038", "#37304d", "#4d4568"]
    # katana atravessada nas costas
    t.lin(30, 20, 39, 8, CONTORNO, 5), t.lin(33, 16, 39, 8, "#56688a", 2), t.lin(33, 15, 38, 8, "#a9b0c2")
    t.lin(31, 14, 37, 18, CONTORNO, 4), t.lin(32, 15, 36, 17, "#f0b429", 2)
    vestir(f, braco, 28 if braco == "parado" else 29, 45, preto)
    vestir(f, braco, 26, 29, ["#d3c8b4", "#f0e9d8"], xs=(0, 16))  # atadura na mao
    vestir(f, braco, 35, 37, "vermelho", xs=(12, 32)), f.carimbo(15, 35, ["RR", "RR", "R.", "R."], {"R": "#d8394a"})
    # capuz: so os olhos de fora
    capuz = menos(f.elipse(26, 21, 8, 8.4), f.caixa(19.4, 21, 32.4, 26, 1))
    f.peca(capuz, preto, volume=0.8)
    f.ret(18, 18, 17, 4, CONTORNO), f.ret(19, 19, 15, 2, "#d8394a"), f.ret(19, 19, 15, 1, "#f46a5c")
    f.ret(22, 18, 7, 4, CONTORNO), f.ret(23, 19, 5, 2, "#c4d3e2"), f.px(23, 19, "#ffffff"), f.px(25, 20, "#56688a")
    f.peca(f.poligono([(34, 19), (42, 15.6), (40.6, 19.6)]), "vermelho", volume=0.5)
    f.peca(f.poligono([(34, 20.4), (41, 23), (37.6, 24.6)]), "vermelho", volume=0.5)
    f.ret(26, 11, 3, 3, "#74753c"), f.ret(25, 11, 1, 3, CONTORNO), f.ret(29, 10, 1, 3, CONTORNO), f.ret(26, 10, 3, 1, CONTORNO), f.px(27, 11, "#a39a4c")
    if braco == "alegre":
        f.carimbo(8, 19, ["....K....", "...KCK...", ".KKKCKKK.", "KCCCKCCCK", ".KKKCKKK.", "...KCK...", "....K...."], {"K": CONTORNO, "C": "#dfe5ee"})
    return t, f


def maga(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    noite = ["#1d2a55", "#2c4a8c", "#3f78c8", "#6fb0ee"]
    vestir(f, braco, 30, 41, noite, xs=(0, 34)), vestir(f, braco, 30, 35, noite, xs=(31, W))
    vestir(f, braco, 40, 41, ["#f0b429", "#ffe066"], xs=(12, 32))
    # chapeu de ponta caida
    f.peca(f.poligono([(18.6, 18), (23, 9), (26, 4.4), (34, 5), (37, 9.6), (32, 8.6), (33.8, 18)]), noite, volume=0.8)
    f.peca(f.elipse(26, 18, 11.4, 2.3), noite, volume=0.6)
    f.ret(20, 15, 13, 2, "#f0b429"), f.ret(20, 15, 13, 1, "#ffe066")
    f.carimbo(25, 9, [".Y.", "YYY", ".Y."], {"Y": "#ffe36b"}), f.px(22, 13, "#ffe36b"), f.px(30, 13, "#ffe36b")
    # barba
    f.peca(f.poligono([(19.6, 27.4), (22.4, 28.6), (28, 28.6), (31.4, 27.4), (30.4, 33), (26, 39), (21.6, 33.6)]), "branco", volume=0.7)
    f.px(24, 32, "#c3cadb"), f.px(27, 34, "#c3cadb"), f.px(25, 35, "#c3cadb")
    if braco == "alegre":  # colher de pau conjura melhor que cajado
        t.ret(11, 19, 3, 21, CONTORNO), t.ret(12, 19, 1, 20, "#b57a52")
        t.peca(np.maximum(t.elipse(12.5, 14.8, 4, 4), 15 - t.Y), "madeira", volume=0.7)
        t.peca(t.elipse(12.5, 12, 3.2), "rosa", brilho="#ffffff", corte_brilho=0.84)
        for x, y in ((6, 9), (17, 7)):
            t.carimbo(x, y, [".Y.", "YWY", ".Y."], {"W": "#ffffff", "Y": "#ffe36b"})
    return t, f


def hacker(braco, _):
    f = Tela(W, H)
    moletom = ["#161a28", "#232a3e", "#34405c", "#4c5c80"]
    vestir(f, braco, 28 if braco == "parado" else 29, 41, moletom)
    capuz = np.maximum(menos(uniao(f.elipse(26.4, 21, 8.8, 8.6), f.poligono([(20, 15), (27, 9.6), (33, 15)])), f.elipse(25.8, 24, 5.8, 4.8)), f.Y - 30)
    f.peca(capuz, moletom, volume=0.8)
    f.ret(26, 8, 4, 4, CONTORNO), f.ret(28, 7, 3, 3, CONTORNO), f.ret(27, 9, 2, 3, "#74753c"), f.ret(28, 8, 2, 2, "#a39a4c")
    # cordao, bolso e o oculos que reflete o terminal
    f.ret(22, 30, 1, 5, "#dfe5ee"), f.ret(28, 30, 1, 4, "#dfe5ee"), f.px(22, 35, "#7dff8a"), f.px(28, 34, "#7dff8a")
    for x in range(17, 27):
        no_corpo(f, braco, [(x, 37)], "#161a28")
    f.carimbo(20, 22, ["KKKKKKKKKKK", "KgGGK.KgGGK", "KGGGK.KGGGK", ".KKK...KKK."], {"K": "#0b2616", "G": "#2fd05a", "g": "#d4ffd8"})
    if braco == "alegre":  # notebook na palma da mao
        f.ret(3, 13, 13, 10, CONTORNO), f.ret(4, 14, 11, 8, "#07140c")
        for y, x, w in ((15, 5, 5), (17, 5, 8), (19, 5, 3)):
            f.ret(x, y, w, 1, "#7dff8a")
        f.ret(5, 21, 2, 1, "#7dff8a"), f.px(9, 19, "#2f9a50"), f.px(10, 19, "#2f9a50")
        f.ret(2, 23, 15, 3, CONTORNO), f.ret(3, 23, 13, 2, "#787c94"), f.ret(3, 23, 13, 1, "#c4d3e2")
    return None, f


def raposa(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    lar = ["#a84a12", "#d96a18", "#fb8b1e", "#ffb04a"]
    # rabo
    t.peca(t.curva((31, 39), (43, 43), (39.4, 29), 3.2, 3.4), lar)
    t.peca(np.maximum(t.curva((31, 39), (43, 43), (39.4, 29), 3.2, 3.4), t.Y - 30.4), "branco", linha=False)
    # pijama, de barriga branca e pata escura
    vestir(f, braco, 30, 41, lar), vestir(f, braco, 28, 30, lar, xs=(0, 19))
    vestir(f, braco, 26, 28, ["#231c35", "#3a2230"], xs=(0, 16)), vestir(f, braco, 41, 45, ["#231c35", "#3a2230", "#5f3a3a"]), vestir(f, braco, 36, 39, ["#231c35", "#3a2230"], xs=(32, W))
    vestir(f, braco, 31, 41, ["#c3cadb", "#e9eef5", "#ffffff"], onde=lambda x, y: ((x - 20.5) / 6.4) ** 2 + ((y - 36.2) / 4.8) ** 2 < 1)
    # capuz com a cara de quem dorme toda vez que voce joga
    f.peca(uniao(f.poligono([(17, 15), (17.6, 5.4), (24.4, 11)]), f.poligono([(35.6, 15), (35, 5.4), (28.4, 11)])), lar, volume=0.6)
    f.pol([(19, 12), (19, 8), (21, 10)], "#3a2230"), f.pol([(33, 12), (33, 8), (31, 10)], "#3a2230")
    f.peca(np.maximum(menos(f.elipse(26.2, 20.4, 9.6, 10), f.elipse(25.8, 24.8, 6, 5)), f.Y - 30.8), lar, volume=0.7)
    for x in (20, 29):
        f.carimbo(x, 14, ["K..K", ".KK."], {"K": PRETO})
    f.ret(25, 16, 3, 1, PRETO), f.px(26, 17, PRETO)
    for x, y in ((18, 18), (19, 19), (34, 18), (33, 19), (18, 19), (34, 19)):
        f.px(x, y, "#ffffff")
    return t, f


def noel(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    # saco de presente nas costas, com o caule de alguem saindo
    t.peca(t.capsula(38.6, 24, 41.4, 19.4, 1.5, 0.9), "verde")
    t.peca(t.elipse(36, 34, 6.6, 8), "madeira", volume=1.0)
    t.peca(t.elipse(37, 25.4, 3.6, 2.2), "madeira", volume=0.7)
    t.ret(34, 27, 7, 1, "#ffe36b"), t.ret(34, 28, 7, 1, "#c98a22")
    # casaco de la, cinto e barra
    vestir(f, braco, 30, 40, ["#9c2340", "#d8394a", "#f46a5c", "#ff8f80"])
    vestir(f, braco, 28, 30, "branco", xs=(18, 34))
    f.ret(24, 30, 2, 6, "#ffffff")
    vestir(f, braco, 36, 38, ["#1a1526", "#2e2740"], xs=(12, 31)), f.ret(22, 35, 5, 4, CONTORNO), f.ret(23, 36, 3, 2, "#ffe36b"), f.px(24, 36, "#231c35")
    vestir(f, braco, 39, 41, "branco", xs=(12, 32))
    vestir(f, braco, 34, 36, "branco", xs=(32, W)), vestir(f, braco, 28, 29, "branco", xs=(0, 16))
    # gorro caido pra tras, com o pompom
    f.peca(f.poligono([(19.4, 16), (22, 10), (27, 6.8), (33.4, 7.4), (37.6, 11.6), (38.2, 15.6), (35.4, 15.8), (33.2, 12.6), (33.4, 16)]), ["#9c2340", "#d8394a", "#f46a5c", "#ffa58a"], volume=0.8)
    f.peca(f.elipse(36.6, 17.4, 2.4), "branco", volume=0.7)
    f.peca(f.caixa(18, 15.6, 34.6, 19.4, 1.8), "branco", volume=0.6)
    # trinta e oito graus
    f.carimbo(16, 21, ["..K..", ".KAK.", "KAWAK", "KAAAK", ".KKK."], {"K": CONTORNO, "A": "#6fd0ff", "W": "#ffffff"})
    return t, f


def cinturao(braco, _):
    f = Tela(W, H)
    pesto = ["#2c5c30", "#3f8c45", "#5aa84e", "#8ccf62"]
    vestir(f, braco, 36, 41, pesto, xs=(12, 32)), vestir(f, braco, 40, 41, ["#f2bd36", "#ffe36b"], xs=(12, 32))
    vestir(f, braco, 41, 43, pesto)
    # faixa na testa
    f.ret(19, 19, 15, 4, CONTORNO), f.ret(20, 20, 13, 2, "#d8394a"), f.ret(20, 20, 13, 1, "#f46a5c")
    f.peca(f.poligono([(32, 20), (38, 18), (37, 22)]), ["#9c2340", "#d8394a"], volume=0.4)
    # o cinturao: a tampinha grande no meio, e uma de cada lado
    vestir(f, braco, 33, 37, ["#1a1428", "#231c35", "#37304d", "#4d4568"], xs=(12, 32))
    cores = {"C": "#dfe5ee", "R": "#d8394a", "D": "#9c2340", "Y": "#ffe36b", "K": CONTORNO}
    for x in (13, 28):
        f.carimbo(x, 33, ["CRC", "RYR", "RYR", "CRC"], cores)
    f.carimbo(17, 30, ["...KKKKK...", ".KKCRCRCKK.", ".KRRRRRRRK.", "KCRRRYRRRCK", "KRRYYYYYRRK", "KCRRYYYRRCK", "KRRRYRYRRDK", ".KRRRRRRDK.", ".KKCRCRCKK.", "...KKKKK..."], cores)
    # luvas
    luva = lambda x, y, r: f.peca(f.elipse(x, y, r, r * 0.95), ["#7a1530", "#c02a44", "#e8485a", "#ff8f80"], brilho="#ffffff", corte_brilho=0.86)
    if braco == "alegre":
        luva(11, 24, 4.4), f.ret(10, 28, 5, 2, "#ffffff"), f.ret(9, 28, 1, 2, CONTORNO), f.ret(15, 28, 1, 1, CONTORNO), f.lin(12, 23, 14, 25, "#7a1530")
        luva(35, 37, 4)
    else:
        luva(12.6, 34, 3.6), luva(34, 38, 3.6)
    return None, f


LA = ["#5a1f7a", "#8a3fb4", "#b06ad6", "#cf9bee"]
LA_CLARA = ["#b79bd6", "#dcc6f0", "#f3e6fc", "#ffffff"]


def listrar(t, mascara, faixa):
    """Listra sim, listra nao, na mesma luz da la de baixo."""
    troca = {cor(a): cor(b) for a, b in zip(LA, LA_CLARA)}
    for x, y in t.pontos(mascara):
        if faixa(x, y):
            c = tuple(int(v) for v in t.rgb[y + t.folga, x + t.folga])
            t.px(x, y, troca.get(c, c))


def franja(t, xs, y):
    for i, x in enumerate(xs):
        t.px(x, y, LA_CLARA[1]), t.px(x, y + 1, LA[1] if i % 2 else LA_CLARA[1])


def cachecol(braco, _):
    t, f = Tela(W, H), Tela(W, H)
    # uma ponta voa nas costas, a outra cai na frente
    listrar(t, t.peca(t.curva((31, 29), (37, 24), (41, 27.6), 1.6, 2.4), LA, volume=0.7), lambda x, y: x % 5 < 2)
    for y in range(26, 31, 2):
        t.px(43, y, LA_CLARA[1]), t.px(44, y + 1, LA_CLARA[1])
    listrar(f, f.peca(f.curva((22, 30), (19.6, 34), (20.6, 37.4), 1.8, 2.3), LA, volume=0.7), lambda x, y: y % 5 < 2)
    franja(f, range(19, 24, 2), 40)
    listrar(f, f.peca(f.curva((18.6, 28), (25.4, 32), (32.8, 28.4), 1.9), LA, volume=0.7), lambda x, y: x % 5 < 2)
    return t, f


def mudo(braco, _):
    """O filtro tira a cor. Aqui sai so o figurino: chapeu-coco, bigodinho, gravata e bengala."""
    f = Tela(W, H)
    f.peca(f.elipse(26, 17.6, 9.4, 1.9), "preto", volume=0.6)
    f.peca(np.maximum(f.elipse(26, 16.6, 6.8, 7.4), f.Y - 17), "preto", brilho="#a9b0c2", corte_brilho=0.9)
    f.ret(20, 15, 12, 1, "#787c94")
    vestir(f, braco, 29 if braco == "parado" else 30, 38, ["#1a1526", "#262038", "#37304d", "#4d4568"])
    f.pol([(20, 29), (31, 29), (26, 35)], "#ffffff")
    f.carimbo(22, 29, ["K..K..K", "KKKKKKK", "KKKKKKK", "K..K..K"], {"K": PRETO})
    if braco == "alegre":
        f.lin(12, 14, 12, 42, CONTORNO, 3), f.lin(12, 15, 12, 41, "#dfe5ee")
        f.carimbo(6, 12, [".KKKKKK.", "KBBBBBBK", "KBKKKKBK", "KBK..KBK", ".K...KBK"], {"K": CONTORNO, "B": "#dfe5ee"})
        f.ret(11, 26, 3, 2, "#e9eef5")
    return None, f


def disfarce(braco, _):
    """O Ze da Manga: a folha comprida de mangueira escapa atras do cabinho de berinjela, e a etiqueta do mercado ficou."""
    t, f = Tela(W, H), Tela(W, H)
    t.peca(t.poligono([(29, 18), (33, 12), (41.4, 9), (39.4, 14.6), (33, 18.6)]), "verde", volume=0.7)
    t.lin(33, 16, 38, 11, "#b9e06b")
    f.carimbo(15, 32, ["WWWWWWWWW", "WKWKKWKWW", "WKWKKWKWW", "WKWKKWKWW", "WWWWWWWWw"], {"W": "#ffffff", "w": "#c3cadb", "K": CONTORNO})
    return t, f


def faixa(braco, _):
    """Quem ja mandou em tudo: a faixa de verde e amarelo, com a medalha na ponta."""
    f = Tela(W, H)
    cores = (CONTORNO, "#2f7a5c", "#ffe36b", "#2f7a5c", CONTORNO)
    riscar(f, braco, 32, 27, 14, 35, lambda i, k: cores[k], 5)
    f.carimbo(12, 34, [".KKKK.", "KYYYYK", "KYAAYK", "KYAAYK", "KYYYYK", ".KKKK."], {"K": CONTORNO, "Y": "#ffe066", "A": "#3f78c8"})
    return None, f


def deposta(braco, _):
    """A mesma faixa, desbotada e rasgada no meio."""
    f = Tela(W, H)
    cores = (CONTORNO, "#7f9c86", "#e6d9a0", "#7f9c86", CONTORNO)
    riscar(f, braco, 32, 27, 22, 31, lambda i, k: cores[k], 5)
    f.carimbo(18, 31, ["KKKKK", "KGYGK", "KGYGK", "KGYGK", "KGYGK", "KGYKK", "KKGK.", ".KK.."], {"K": CONTORNO, "G": "#7f9c86", "Y": "#e6d9a0"})
    return None, f


FANTASIAS = {
    "disfarce": disfarce, "faixa": faixa, "deposta": deposta,
    "cangaceira": cangaceira, "junina": junina, "carnaval": carnaval, "torcedora": torcedora, "praia": praia,
    "general": general, "imperatriz": imperatriz, "astronauta": astronauta, "mecha": mecha, "sombria": sombria,
    "ninja": ninja, "maga": maga, "hacker": hacker, "raposa": raposa, "noel": noel, "cinturao": cinturao,
    "cachecol": cachecol, "mudo": mudo,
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
                    if CORPO[braco][y, x]:
                        o.px(x, y, "#d2f08e")
            if leg == "chuchu":  # vincos do chuchu
                for x, y in ((18, 33), (18, 34), (18, 35), (24, 34), (24, 35), (24, 36), (24, 37), (29, 32), (29, 33)):
                    o.px(x, y, "#7a9a45")
            q[f"corpo_{leg}_{braco}"] = o
    for n in ROSTOS:
        q[f"rosto_{n}"] = rosto(n)
    for n, f in FANTASIAS.items():
        for braco, virado in (("alegre", False), ("parado", False), ("alegre", True), ("parado", True)):
            for camada, t in zip(("tras", "frente"), f(braco, virado)):
                igual = camada_da_skin(q, n, camada, braco, virado)
                if t is not None and (igual is None or not np.array_equal(t.rgb * t.a[..., None], igual.rgb * igual.a[..., None]) or not np.array_equal(t.a, igual.a)):
                    q[f"skin_{n}_{camada}{'_parado' * (braco == 'parado')}{'_virado' * virado}"] = t
    return q


def camada_da_skin(q, skin, camada, braco="alegre", virado=False):
    """O quadro da camada nessa pose, ou o mais parecido que tiver (a mesma busca do heroi.ts)."""
    nome = f"skin_{skin}_{camada}"
    pose = nome + "_parado" * (braco == "parado")
    return next((q[n] for n in (pose + "_virado" * virado, pose, nome) if n in q), None)


def montar(q, skin=None, corpo="berinjela", braco="alegre", expr="feliz", banguela=False, virado=False):
    """Composicao igual a que o jogo faz, usada nas previas. Virado, ela olha pra direita."""
    t = Tela(W, H)
    tras, frente = (camada_da_skin(q, skin, c, braco, virado) if skin else None for c in ("tras", "frente"))
    if tras:
        t.colar(tras)
    t.colar(q[f"corpo_{corpo}_{braco}"])
    if skin in ("mecha", "sombria"):
        t.colar(frente)
    if skin != "mecha":
        t.colar(q[f"rosto_{expr}"])
    if banguela:
        t.px(OX + 19, OY + 15, PRETO)
    if frente and skin not in ("mecha", "sombria"):
        t.colar(frente)
    if not virado:
        return t
    o = Tela(W, H)
    o.colar(t, espelho=True)
    return o
