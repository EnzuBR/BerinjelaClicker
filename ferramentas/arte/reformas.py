"""O que da pra reformar na horta: a Kombi, o toldo da banca e o celeiro.

Sem argumento sai o desenho de sempre. O contorno, o tamanho e o lugar das coisas nao mudam de uma reforma
pra outra: a placa do celeiro continua onde o "!" aponta, e o pisca-pisca de Natal continua em cima do telhado.
"""
import numpy as np

from pixelkit import CONTORNO, PRETO, Tela, misturar


def berinjelinha(t, cx, cy, k=1.0, ang=18):
    t.peca(t.elipse(cx, cy, 2.6 * k, 4.2 * k, ang), "roxo")
    t.ret(int(cx + 0.4 * k), int(cy - 5 * k), max(1, int(2 * k)), max(1, int(1.4 * k)), "#4aa75f")


# ------------------------------------------------------------------ toldo: um ladrilho de 16x12, repetido em cima da banca
CLARO, SOMBRA = "#fff6dc", "#e2cfa4"
PANOS = ("xadrez", "chita", "circo", "gourmet")


def flor(t, x, y, petala, miolo, grande=False):
    """Flor de estampa. Da a volta no ladrilho, que senao a emenda aparece."""
    desenho = [".PPP.", "PPPPP", "PPMPP", "PPPPP", ".PPP."] if grande else [".P.", "PMP", ".P."]
    m = len(desenho) // 2
    for j, linha in enumerate(desenho):
        for i, c in enumerate(linha):
            if c != ".":
                t.px((x + i - m) % t.w, y + j - m, petala if c == "P" else miolo)


def toldo(qual):
    """`qual`: o ato, no que troca sozinho, ou um dos PANOS."""
    t = Tela(16, 12)
    if qual == 1:  # feira de domingo
        t.ret(0, 0, 8, 12, "#d8394a"), t.ret(8, 0, 8, 12, CLARO)
        for y, h in ((0, 1), (8, 4)):
            t.ret(0, y, 8, h, "#a92338"), t.ret(8, y, 8, h, SOMBRA)
    elif qual == 2:  # banca de orgao oficial
        t.ret(0, 0, 16, 1, "#231c35"), t.ret(0, 1, 16, 1, "#f0b429")
        for y, x in ((2, 1), (3, 1), (4, 1), (5, 1), (6, 1), (7, 1), (8, 2), (9, 4), (10, 6), (11, 7)):
            t.ret(x, y, 16 - 2 * x, 1, "#b8202f")
        t.ret(1, 2, 2, 6, "#851324"), t.ret(2, 8, 2, 1, "#851324")
        t.carimbo(5, 3, ["..YY..", "YYYYYY", ".YYYY.", "..YY.."], {"Y": "#f0b429"})
        return t
    elif qual == 3:  # uma cor so
        t.ret(0, 0, 16, 8, "#150c26")
        for x in (1, 9):
            t.ret(x, 8, 6, 2, "#150c26"), t.ret(x + 2, 10, 2, 2, "#150c26"), t.ret(x + 2, 0, 2, 8, "#372058")
        return t
    elif qual == "xadrez":
        for y in range(12):
            for x in range(16):
                n = (x % 4 in (1, 2)) + (y % 4 < 2)
                t.px(x, y, ((CLARO, "#f09a90", "#d8394a"), (SOMBRA, "#cf786c", "#a92338"))[y == 0 or y > 7][n])
    elif qual == "chita":
        t.ret(0, 0, 16, 12, "#cf2447"), t.ret(0, 0, 16, 1, "#9c1a38")
        for x, y in ((8, 3), (9, 2), (1, 7), (0, 8), (9, 8), (10, 9), (15, 2), (14, 3)):  # folhas
            t.px(x, y, "#2fa05a")
        flor(t, 4, 4, "#ff9cc4", "#ffe36b", True), flor(t, 12, 6, "#ffe36b", "#e8742c", True)
        flor(t, 0, 3, CLARO, "#e8742c"), flor(t, 7, 9, "#7fc4f4", CLARO), flor(t, 1, 10, "#7fc4f4", CLARO)
    elif qual == "circo":
        t.ret(0, 0, 8, 12, "#2f5fc0"), t.ret(8, 0, 8, 12, "#ffd23e")
        t.ret(0, 0, 8, 1, "#1d3f8c"), t.ret(8, 0, 8, 1, "#d99a1e")
        t.carimbo(1, 2, ["..WW..", "WWWWWW", ".WWWW.", ".W..W."], {"W": "#ffffff"})
        t.ret(0, 8, 16, 1, "#b8152f"), t.ret(0, 9, 8, 3, "#1d3f8c"), t.ret(8, 9, 8, 3, "#d99a1e")
        for x in range(1, 16, 4):  # lampada
            t.px(x, 8, "#fff6b8")
    elif qual == "gourmet":
        t.ret(0, 0, 16, 9, "#2a2630"), t.ret(0, 0, 16, 1, "#17131d")
        for x in (3, 11):
            t.ret(x, 1, 1, 7, "#d9ccb0")
        t.ret(0, 8, 16, 1, "#d9a93c"), t.ret(0, 9, 16, 1, "#17131d")
        return t
    for x in (0, 7, 8, 15):  # a beirada em onda
        t.apagar(x, 10, 1, 2)
    for x in (1, 6, 9, 14):
        t.apagar(x, 11)
    return t


def barraca(pano=None):
    t = Tela(36, 32, 1)
    for x in (3, 31):
        t.ret(x - 1, 11, 4, 20, CONTORNO), t.ret(x, 11, 2, 19, "#b57a52")
    t.ret(2, 20, 32, 11, CONTORNO), t.ret(3, 21, 30, 9, "#b57a52"), t.ret(3, 21, 30, 1, "#dca772"), t.ret(3, 25, 30, 1, "#8a5742")
    for i, x in enumerate((7, 12, 17, 22, 27)):
        berinjelinha(t, x, 17, 0.85, 14 if i % 2 else -14)
    t.ret(3, 20, 30, 1, "#dca772")
    if pano:  # o mesmo da banca, mais curto em cima
        o = Tela(36, 32)
        for x in range(2, 36, 16):
            o.colar(toldo(pano), x - 16, 2), o.colar(toldo(pano), x, 2)
        for y in range(2, 14):
            sobra = max(1, 4 - (y - 2) // 2)
            o.apagar(0, y, sobra), o.apagar(36 - sobra, y, sobra)
        o.contornar()
        t.colar(o)
    else:
        t.peca(t.poligono([(4, 2), (32, 2), (35.5, 11), (0.5, 11)]), "vermelho", volume=0.4)
        for i in range(6):  # toldo listrado
            if i % 2:
                t.pol([(4 + i * 5, 2), (8 + i * 5, 2), (5 + i * 6, 12), (i * 6, 12)], "#fff6ea")
        for i in range(6):
            t.peca(t.elipse(3.2 + i * 5.9, 12, 2.9, 2.6), "vermelho" if i % 2 == 0 else "branco", volume=0.5)
    t.ret(12, 23, 12, 6, "#ffe36b"), t.ret(13, 24, 3, 1, "#d8394a"), t.ret(17, 24, 6, 1, "#231c35"), t.ret(14, 26, 8, 2, "#d8394a")
    return t


# ------------------------------------------------------------------ kombi
CREME = ["#b89a68", "#e0cb9c", "#fff2d0", "#fffbea"]
GEMA = ["#a8761e", "#dba42c", "#ffcf4a", "#ffe89a"]
AGUA = ["#1c6470", "#26948f", "#3fbfae", "#86ecd2"]
#: a cor de cima e a de baixo. O que esta em roxo segue o legume do ciclo
LATARIAS = {None: ("branco", "roxo"), "ovo": ("branco", GEMA), "escolar": ("branco", "branco"), "hippie": (CREME, AGUA), "rebaixada": ("preto", "roxo")}


def kombi(tinta=None):
    s = 6 if tinta else 0  # a carga das outras e mais alta
    baixa = 3 if tinta == "rebaixada" else 0
    t = Tela(40, 28 + s, 1)
    s += baixa
    cima, baixo = LATARIAS[tinta]
    lata = t.caixa(1, 4 + s, 39, 23 + s - baixa, 5)
    t.peca(lata, cima, volume=0.8)
    t.peca(np.maximum(lata, 12 + s - t.Y), baixo, linha=False, volume=0.8)
    vidro, brilho = ("#33405c", "#6f86a8") if baixa else ("#9fd0e6", "#f1fcff")
    alto = 4 if tinta == "escolar" else 5
    for x0, x1 in ((4, 11), (13, 20), (22, 29), (31, 36)):
        t.ret(x0 - 1, 6 + s, x1 - x0 + 2, alto + 2, CONTORNO), t.ret(x0, 7 + s, x1 - x0, alto, vidro), t.ret(x0, 7 + s, x1 - x0, 1, brilho)
    if tinta != "escolar":
        t.ret(1, 13 + s, 38, 1, "#ffffff" if not baixa else "#c4d3e2")
    ENFEITE[tinta](t, s)
    for x in (10, 30):
        if baixa:  # aro maior que o pneu
            t.peca(t.elipse(x, 22 + s - baixa, 4.2), "preto"), t.peca(t.elipse(x, 22 + s - baixa, 2.8), "metal", linha=False)
            t.px(x, 22 + s - baixa, CONTORNO)
        else:
            t.peca(t.elipse(x, 23 + s, 4.4), "preto"), t.peca(t.elipse(x, 23 + s, 1.9), "metal")
    t.ret(35, 15 + s, 3, 3, "#ffe36b"), t.ret(2, 15 + s, 2, 3, "#ff2f57")
    return t


def de_fabrica(t, s):
    for x in (8, 14, 20, 26, 32):
        t.peca(t.elipse(x, 2.4 + s, 2.8, 2), "roxo", volume=0.8), t.px(x + 2, 1 + s, "#4aa75f")
    t.ret(5, 4 + s, 30, 1, "#8a5742"), t.ret(20, 15 + s, 1, 6, "#4b4796")


def do_ovo(t, s):
    # duas cartelas, uma mais cheia que a outra
    for x, andares in ((4, 1), (16, 2)):
        o = Tela(t.w, t.h)
        for a in range(andares):
            y = 3 + s - a * 3
            o.ret(x, y, 11, 1, "#a9a1b0")
            for i in range(4):
                o.ret(x + i * 3, y - 2, 2, 2, "#fff8ec" if (i + a) % 2 else "#eeb98a"), o.px(x + i * 3, y - 2, "#ffffff" if (i + a) % 2 else "#ffd9b4")
        o.contornar()
        t.colar(o)
    # corneta: a rua inteira ouve
    o = Tela(t.w, t.h)
    o.carimbo(29, s - 3, ["....MMW", "..MMMWW", "GGMMMWK", "..MMMWW", "....MMW"], {"M": "#a9b0c2", "W": "#eef4fb", "G": "#56688a", "K": "#56688a"})
    o.contornar(), t.colar(o)
    t.ret(5, 4 + s, 30, 1, "#56688a")
    t.carimbo(15, 15 + s, ["###.#.#.###", "#.#.#.#.#.#", "#.#.#.#.#.#", "#.#.#.#.#.#", "###..#..###"], {"#": "#c01f38"})


def escolar(t, s):
    t.ret(1, 12 + s, 38, 7, "#ffcf2e"), t.ret(1, 12 + s, 38, 1, "#ffe88a"), t.ret(1, 18 + s, 38, 1, "#d99a1e")
    t.carimbo(6, 13 + s, ["###.###.###.###.#...###.##.", "#...#...#...#.#.#...#.#.#.#", "##..###.#...#.#.#...###.##.", "#.....#.#...#.#.#...#.#.#.#", "###.###.###.###.###.#.#.#.#"], {"#": "#231c35"})
    for x in (5, 16, 24):  # a turma na janela
        t.ret(x, 8 + s, 4, 3, "#785cc3"), t.ret(x, 8 + s, 4, 1, "#4aa75f"), t.px(x + 2, 7 + s, "#74753c"), t.px(x, 9 + s, PRETO), t.px(x + 3, 9 + s, PRETO)
    for x in (6, 31):  # pisca-alerta do teto
        t.ret(x - 1, 2 + s, 5, 2, CONTORNO), t.ret(x, 2 + s, 3, 2, "#ff9a2e"), t.px(x, 2 + s, "#ffd9a0")


def paz_e_amor(t, s):
    # prancha no teto
    o = Tela(t.w, t.h)
    o.ret(9, s - 1, 24, 1, "#ffe88a"), o.ret(5, s, 31, 1, "#ff5a8a"), o.ret(3, s, 2, 1, "#ffb83a"), o.ret(36, s, 1, 1, "#ffb83a"), o.ret(7, s + 1, 27, 1, "#ffb83a"), o.ret(9, s + 2, 3, 1, "#d98a1e")
    o.contornar(), t.colar(o)
    t.ret(14, 3 + s, 2, 1, CONTORNO), t.ret(28, 3 + s, 2, 1, CONTORNO)
    for x0, x1 in ((4, 11), (13, 20), (22, 29)):  # cortina
        for x in (x0, x1 - 2):
            t.ret(x, 7 + s, 2, 5, "#ff9a4a"), t.ret(x, 7 + s, 2, 1, "#ffc98a")
    for x, y, p, m in ((7, 16, "#ff7ab0", "#ffe36b"), (12, 17, "#ffffff", "#ff9a4a"), (28, 17, "#ffe36b", "#ff7a3a"), (32, 16, "#ff7ab0", "#ffe36b"), (3, 21, "#ffe36b", "#ff7a3a")):
        flor(t, x, y + s, p, m)
    t.ret(17, 13 + s, 7, 1, "#1c6470")  # o friso branco para, senao gruda no circulo
    t.carimbo(16, 14 + s, ["..WWWWW..", ".WaaWaaW.", "WaaaWaaaW", "WaaaWaaaW", "WaaWWWaaW", "WaWaWaWaW", "WWaaWaaWW", ".WaaWaaW.", "..WWWWW.."], {"W": "#ffffff", "a": "#1c6470"})


def rebaixada(t, s):
    # labareda subindo do para-choque
    fogo = ["..........YY......YYYYYY", "...YYYY.YYOOYYYYYYOOOOOO", "YYYOOOOYYOOOOOOOOOORRRRR", "..YYYOOOOOYYOOORRRRRRRRR", ".....YYYOOOOYYYORRRRRRRR", "........YYYYY..YYYORRRRR"]
    t.carimbo(15, 14 + s, fogo, {"Y": "#ffe36b", "O": "#ff9a2e", "R": "#f0453a"})
    # atras nao vai ninguem: vai a caixa de som
    t.ret(4, 7 + s, 7, 5, "#1a1526"), t.carimbo(5, 7 + s, [".GGG.", "G...G", "G.W.G", "G...G", ".GGG."], {"G": "#a9b0c2", "W": "#eef4fb"})
    for x in range(4, 37):  # neon
        t.px(x, t.h - 1, "#8ff6ff" if x % 5 else "#ffffff")


ENFEITE = {None: de_fabrica, "ovo": do_ovo, "escolar": escolar, "hippie": paz_e_amor, "rebaixada": rebaixada}


# ------------------------------------------------------------------ celeiro
#: parede, telhado e a luz do telhado
CASCAS = {"vo": ("#f4c2bf", "#b9512f", "#e8895a"), "puxadinho": ("#d9743e", "#8b91a1", "#bcc3d0"), "barracao": ("#c8327e", "#e0a024", "#ffe58a"), "loft": ("#9a9ca8", "#2b2935", "#5d5a6b")}


def celeiro(ato=1, obra=None):
    t = Tela(46, 46, 3)
    par, tel = ("#b5394a", "#5b3a63") if ato < 3 else ("#6a2a7a", "#2a1a4a")
    luz = None
    if obra:
        par, tel, luz = CASCAS[obra]
        ATRAS[obra](t) if obra in ATRAS else None
    claro, escuro = misturar(par, "#ffffff", 0.18), misturar(par, "#000000", 0.25)
    t.pol([(4, 20), (10, 9), (23, 2), (36, 9), (42, 20), (42, 45), (4, 45)], CONTORNO)
    t.pol([(5, 20), (11, 10), (23, 4), (35, 10), (41, 20), (41, 44), (5, 44)], par)
    if obra:
        PAREDE[obra](t, claro, escuro)
    else:
        for x in range(8, 41, 4):
            t.ret(x, 20, 1, 24, escuro)
        t.ret(5, 20, 2, 24, claro)
    for a, b in (((2, 21), (9, 9)), ((9, 9), (23, 1)), ((23, 1), (37, 9)), ((37, 9), (44, 21))):
        t.lin(*a, *b, CONTORNO, 4), t.lin(*a, *b, tel, 2)
    if luz:  # telha sim, telha nao
        for (ax, ay), (bx, by), n in (((2, 21), (9, 9), 5), ((9, 9), (23, 1), 6), ((23, 1), (37, 9), 6), ((37, 9), (44, 21), 5)):
            for i in range(n):
                k = (i + 0.5) / n
                t.px(round(ax + (bx - ax) * k), round(ay + (by - ay) * k), luz)
        FRENTE[obra](t)
    else:
        t.ret(19, 9, 9, 8, CONTORNO), t.ret(20, 10, 7, 6, "#3a2230"), t.lin(20, 10, 26, 15, "#fff6ea"), t.lin(26, 10, 20, 15, "#fff6ea")
        t.ret(6, 27, 15, 18, CONTORNO), t.ret(7, 28, 13, 17, "#8a5742" if ato < 3 else "#3d1f55")
        t.lin(7, 28, 19, 44, "#fff6ea"), t.lin(19, 28, 7, 44, "#fff6ea"), t.ret(7, 28, 13, 1, "#fff6ea"), t.ret(7, 28, 1, 17, "#fff6ea"), t.ret(19, 28, 1, 17, "#fff6ea")
    # placa dos mandamentos
    t.ret(24, 24, 16, 17, CONTORNO), t.ret(25, 25, 14, 15, "#f4e2b8" if ato < 3 else "#cbb4e8")
    for i, w in enumerate((10, 11, 9, 11, 8)):
        t.ret(26, 27 + i * 3 - (1 if i else 0), w, 1, "#4a2618" if ato < 3 else "#2a1040")
    if ato == 2:
        t.ret(12, 21, 22, 3, "#d8394a"), t.ret(12, 21, 22, 1, "#f46a5c")
    return t


def na_parede(t, x, y, w, h):
    """Os pontos da parede dentro do retangulo: o que passa da empena fica de fora."""
    for j in range(y, y + h):
        for i in range(x, x + w):
            meia = 18 if j >= 20 else 12 + (j - 10) * 0.6 if j >= 10 else (j - 4) * 2
            if abs(i - 23) <= meia:
                yield i, j


def reboco_rosa(t, claro, escuro):
    t.ret(5, 20, 1, 24, claro)
    for i, j in na_parede(t, 5, 39, 37, 6):  # barrado
        t.px(i, j, "#a8cfd8" if j > 39 else "#ffffff")


def tijolo(t, claro, escuro):
    for i, j in na_parede(t, 5, 4, 37, 41):
        if j % 3 == 2 or (i + (j // 3 % 2) * 3) % 6 == 0:
            t.px(i, j, escuro)
        elif ((i + (j // 3 % 2) * 3) // 6 * 7 + j // 3 * 5) % 4 == 0:
            t.px(i, j, claro)
    # o reboco parou no meio
    for i, j in na_parede(t, 28, 8, 14, 15):
        if i - 28 + (j * 5 % 3) > (22 - j) * 0.7:
            t.px(i, j, "#c2bab0" if (i * 3 + j * 5) % 11 else "#a79f95")


def lantejoula(t, claro, escuro):
    for i, j in na_parede(t, 5, 4, 37, 41):
        if (i + j) % 6 == 0 or (i - j) % 6 == 0:
            t.px(i, j, escuro)
        if i % 6 == 2 and j % 6 == 2 or i % 6 == 5 and j % 6 == 5:
            t.px(i, j, "#ffe58a")


def cimento(t, claro, escuro):
    for i, j in na_parede(t, 5, 4, 37, 41):
        if j in (19, 32) or i in (14, 32) and j > 19:
            t.px(i, j, misturar(escuro, "#9a9ca8", 0.4))
        elif (i * 13 + j * 7) % 29 == 0:
            t.px(i, j, claro)


PAREDE = {"vo": reboco_rosa, "puxadinho": tijolo, "barracao": lantejoula, "loft": cimento}


def caixa_dagua(t):
    t.ret(35, 1, 10, 11, CONTORNO), t.ret(36, 2, 8, 10, "#2f7fd0"), t.ret(36, 2, 8, 2, "#7fc0f4"), t.ret(36, 5, 8, 1, "#2464a8"), t.ret(36, 4, 1, 8, "#5aa4e6")
    # antena espinha de peixe
    t.ret(6, 1, 1, 12, CONTORNO)
    for y, x0, w in ((1, 2, 9), (3, 3, 7), (5, 4, 5)):
        t.ret(x0, y, w, 1, CONTORNO)


def plumas(t):
    for lado in (-1, 1):
        for i, (dx, dy, c) in enumerate(((-3, -8, "#3fd0c0"), (2, -9, "#ffe36b"), (7, -7, "#ff7ab0"))):
            x = 23 + lado * 14
            t.peca(t.capsula(x, 11, x + lado * dx, 11 + dy, 1.2, 1.9), [misturar(c, "#231c35", 0.35), c, misturar(c, "#ffffff", 0.5)], volume=0.7)


ATRAS = {"puxadinho": caixa_dagua, "barracao": plumas}


def casa_de_vo(t):
    # janela de cortina e floreira
    t.ret(18, 8, 11, 9, CONTORNO), t.ret(19, 9, 9, 7, "#ffffff"), t.ret(20, 10, 7, 5, "#8fd0ea")
    t.ret(20, 10, 7, 1, "#fff6ea"), t.ret(20, 11, 2, 3, "#fff6ea"), t.ret(25, 11, 2, 3, "#fff6ea"), t.px(20, 14, "#fff6ea"), t.px(26, 14, "#fff6ea")
    t.ret(17, 16, 13, 3, CONTORNO), t.ret(18, 17, 11, 1, "#b5562f")
    for i, x in enumerate(range(18, 29, 2)):
        t.px(x, 16, "#ff4a5a" if i % 2 else "#ffe36b"), t.px(x + 1, 16, "#2f7a5c") if x < 28 else None
    # porta azul com visor
    t.ret(6, 27, 15, 18, CONTORNO), t.ret(7, 28, 13, 17, "#ffffff"), t.ret(8, 29, 11, 16, "#3f86b8"), t.ret(8, 29, 11, 1, "#79b8de")
    t.ret(10, 31, 7, 5, CONTORNO), t.ret(11, 32, 5, 3, "#fff6ea"), t.px(13, 34, "#8fd0ea")
    t.ret(10, 38, 7, 5, "#326f9a"), t.px(17, 37, "#ffe36b")
    # vaso do lado da placa
    t.ret(21, 41, 4, 4, CONTORNO), t.ret(22, 42, 2, 3, "#b5562f"), t.ret(21, 38, 4, 3, "#2f7a5c"), t.px(21, 38, "#ff4a5a"), t.px(23, 37, "#ff4a5a"), t.px(24, 39, "#ffe36b")


def puxadinho(t):
    t.ret(18, 9, 11, 8, CONTORNO), t.ret(19, 10, 9, 6, "#c4cad8"), t.ret(20, 11, 3, 4, "#6fb0d8"), t.ret(24, 11, 3, 4, "#6fb0d8"), t.px(20, 11, "#e8f8ff"), t.px(24, 11, "#e8f8ff")
    # porta de aco com basculante
    t.ret(6, 27, 15, 18, CONTORNO), t.ret(7, 28, 13, 17, "#7f8ba0"), t.ret(7, 28, 13, 1, "#b4bfd0")
    for i in range(3):
        t.ret(8 + i * 4, 30, 3, 5, "#b8e0ff"), t.px(8 + i * 4, 30, "#ffffff")
    for y in (37, 40, 43):
        t.ret(8, y, 11, 1, "#5d6980")
    t.px(18, 38, "#ffe36b")
    # saco de cimento que sobrou
    t.ret(21, 40, 6, 5, CONTORNO), t.ret(22, 41, 4, 4, "#e4d8c0"), t.ret(22, 42, 4, 1, "#c01f38")


def barracao(t):
    # estrela no lugar da janela
    t.ret(18, 8, 11, 10, CONTORNO), t.ret(19, 9, 9, 8, "#4a0d2a")
    t.carimbo(19, 9, ["....Y....", "....Y....", "YYYYWYYYY", ".YYYYYYY.", "..YYYYY..", ".YYY.YYY.", ".Y.....Y."], {"Y": "#ffd23e", "W": "#fffbd0"})
    # cortina de fita, com o carro la dentro
    t.ret(6, 27, 15, 18, CONTORNO), t.ret(7, 28, 13, 17, "#3a1030")
    t.eli(10, 34, 17, 41, "#ffd23e"), t.ret(12, 36, 1, 2, PRETO), t.ret(15, 36, 1, 2, PRETO), t.ret(12, 39, 4, 1, "#c01f38"), t.ret(9, 42, 9, 3, "#3fd0c0"), t.ret(9, 42, 9, 1, "#a8f4e4")
    for i, x in enumerate(range(7, 20)):
        t.ret(x, 28, 1, (6, 4, 5, 3)[i % 4], ("#ff5a8a", "#ffe36b", "#6fd0ff", "#7dff8a")[i % 4])


def loft(t):
    # janela de fabrica, acesa
    t.pol([(12, 18), (14, 12), (23, 7), (32, 12), (34, 18)], CONTORNO)
    for i, j in na_parede(t, 14, 9, 19, 9):
        if abs(i - 23) <= (j - 7) * 1.55 and (i - 23) % 5 and j not in (12, 18):
            t.px(i, j, "#ffe3a0" if (i + j) % 7 else "#ffffff")
    # porta de vidro com planta
    t.ret(6, 27, 15, 18, "#17131d")
    for x in (7, 14):
        t.ret(x, 28, 6, 17, "#ffd98a"), t.ret(x, 28, 6, 1, "#fff2c8")
    t.ret(7, 36, 13, 1, "#17131d")
    for x, y in ((8, 40), (9, 39), (10, 40), (9, 41), (9, 42), (8, 38), (10, 38), (9, 43), (8, 43), (10, 43)):
        t.px(x, y, "#2f7a5c")
    t.ret(8, 43, 4, 2, "#b5562f")
    # neon do lado de fora
    t.ret(21, 41, 4, 4, CONTORNO), t.ret(22, 42, 2, 3, "#5d5a6b"), t.px(22, 40, "#7cc25a"), t.px(23, 39, "#7cc25a"), t.px(21, 39, "#4aa75f"), t.px(24, 40, "#4aa75f")


FRENTE = {"vo": casa_de_vo, "puxadinho": puxadinho, "barracao": barracao, "loft": loft}
