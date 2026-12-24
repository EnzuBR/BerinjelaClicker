"""Quem aparece na horta entre uma briga e outra: gente com proposta, gente com assunto e praga.

As pessoas usam o quadro dos inimigos (38x42, pe em y = 39), porque param do lado deles na fazenda.
"""
import numpy as np

from gente import braco, cabeca, olhos, pernas, suave
from inimigos import tela
from pixelkit import CONTORNO, PRETO, ROSTO, Tela, menos, uniao

CX = 19
ALHO = ["#9c917f", "#d3c8b4", "#f0e9d8", "#ffffff"]
CAQUI = ["#6b5530", "#a88a50", "#cdb273", "#e6d39c"]
NOITE = ["#141a38", "#1d2a55", "#2c4a8c"]
BRANQUINHO = ["#b7ab98", "#e2d9c6", "#f7f1e2", "#ffffff"]
CASCA = ["#8a4416", "#bd7224", "#e5a340", "#ffdc90"]
BEGE = ["#8d7758", "#bfa67c", "#dfcaa0", "#f6eacb"]


def sapato_de_sempre(t, abre=3):
    """O bicolor do fiscal: muda o governo, muda o terno, e ele fica."""
    for s in (-1, 1):
        x = CX + s * (abre + 2.2)
        t.peca(t.elipse(x, 38.6, 4.2, 2), ["#5f2a1c", "#96482a", "#c06a3c"], volume=0.8)
        ponta = int(round(x + s * 2))
        t.ret(ponta - (1 if s < 0 else 0), 37, 2, 2, "#fff6ea")


def prancheta(t, x, y):
    t.ret(x - 1, y - 1, 9, 11, CONTORNO), t.ret(x, y, 7, 9, "#b57a52"), t.ret(x + 1, y + 1, 5, 7, "#ffffff")
    t.ret(x + 2, y - 1, 3, 2, "#a9b0c2")
    for j in range(3):
        t.ret(x + 2, y + 3 + j * 2, 3, 1, "#a9b0c2")


# ------------------------------------------------------------------ gente com proposta
def fiscal(ato=0):
    """0 e da prefeitura, 1 e federal, 2 trabalha pra horta. O bigode e o sapato sao os mesmos."""
    t = tela()
    calca, corpo, manga = (("madeira", CAQUI, "azul"), ("preto", "preto", "preto"), ("roxo", "roxo", "roxo"))[ato]
    pernas(t, CX, 32, 3, calca, "preto", r=1.9, pe=40)
    sapato_de_sempre(t)
    t.peca(suave(t, [(CX, 27, 7, 7)]), corpo)
    if ato == 0:  # colete aberto por cima da camisa
        t.pol([(CX - 2, 20), (CX + 2, 20), (CX + 1, 33), (CX - 1, 33)], "#6fb0ee")
        t.ret(CX - 6, 27, 3, 3, "#a88a50"), t.ret(CX + 4, 27, 3, 3, "#a88a50")
        t.ret(CX - 5, 23, 2, 2, "#f0b429"), t.px(CX - 5, 23, "#fffbd0")
    elif ato == 1:
        t.pol([(CX - 3, 21), (CX + 3, 21), (CX, 28)], "#ffffff"), t.ret(CX, 22, 1, 6, "#d8394a")
    else:
        t.ret(CX, 21, 1, 12, "#3a3372")
        for y in (23, 26, 29):
            t.px(CX, y, "#f0b429")
        t.ret(CX - 6, 23, 4, 1, "#d8394a"), t.ret(CX - 6, 24, 1, 2, "#f0b429"), t.ret(CX - 4, 24, 1, 2, "#f0b429")
    braco(t, (CX - 6, 24), (CX - 11, 28), (CX - 9, 31), manga, "pele_media", r=1.9, rm=2)
    prancheta(t, CX - 15, 21)
    braco(t, (CX + 6, 24), (CX + 12, 25), (CX + 10, 19), manga, "pele_media", r=1.9, rm=2)
    t.lin(CX + 8, 20, CX + 12, 14, CONTORNO, 3), t.lin(CX + 8, 20, CX + 12, 14, "#ffe36b")  # lapis
    cabeca(t, CX, 14, 6.2, 6.6, "pele_media")
    if ato == 2:  # quepe
        t.peca(t.elipse(CX, 5.6, 8.6, 3.4), "roxo")
        t.ret(CX - 6, 8, 13, 2, "#3a3372"), t.ret(CX - 7, 10, 9, 1, PRETO)
        t.ret(CX - 1, 5, 2, 3, "#f0b429")
    else:  # o cabelo que sobrou, penteado pra render
        t.peca(uniao(t.elipse(CX - 6, 12, 1.8, 3.4), t.elipse(CX + 6, 12, 1.8, 3.4)), "preto", linha=False)
        for x in (-4, -1, 2):
            t.lin(CX + x, 8, CX + x + 3, 7, PRETO)
    if ato == 1:
        t.ret(CX - 5, 11, 11, 1, PRETO), t.ret(CX - 5, 12, 4, 1, PRETO), t.ret(CX + 1, 12, 4, 1, PRETO), t.ret(CX - 4, 13, 2, 1, PRETO), t.ret(CX + 2, 13, 2, 1, PRETO)
        t.px(CX - 4, 12, "#a9b0c2"), t.px(CX + 2, 12, "#a9b0c2")
        t.ret(CX + 7, 14, 1, 5, "#dfe5ee")
    else:
        olhos(t, CX - 3, CX + 2, 12)
    t.peca(uniao(t.elipse(CX - 2.4, 17, 3, 1.4, 14), t.elipse(CX + 2.8, 17, 3, 1.4, -14)), "preto", linha=False, volume=0.7)
    t.ret(CX - 1, 19, 3, 1, PRETO)
    return t


def juca():
    """Juca do Rolo: camisa florida, corrente e a mala que nunca abre inteira."""
    t = tela()
    # a mala
    t.ret(3, 27, 6, 3, CONTORNO), t.ret(4, 28, 4, 2, "#5f3a3a"), t.apagar(5, 29, 2, 1)
    t.peca(t.caixa(0.6, 29.4, 12.4, 39.4, 1.6), "laranja")
    t.ret(1, 33, 11, 1, "#7a3418"), t.ret(3, 32, 2, 3, "#ffe36b"), t.ret(8, 32, 2, 3, "#ffe36b")
    t.ret(5, 35, 3, 2, "#b8e0ff"), t.px(10, 36, "#d8394a")
    pernas(t, CX, 32, 3, BRANQUINHO, "madeira", r=2.1, pe=40)
    t.peca(suave(t, [(CX, 27, 7.4, 7)]), "vermelho")
    for i, (x, y) in enumerate(((14, 24), (22, 27), (16, 30), (24, 22), (20, 32))):
        t.carimbo(x - 1, y - 1, [".F.", "FYF", ".F."], {"F": "#ffe36b" if i % 2 else "#ffffff", "Y": "#ea8a2c"})
    t.pol([(CX - 2, 20), (CX + 2, 20), (CX, 25)], "#c98a5c")
    t.lin(CX - 3, 21, CX, 25, "#f0b429"), t.lin(CX + 3, 21, CX, 25, "#f0b429"), t.ret(CX, 25, 1, 2, "#ffe066")
    braco(t, (CX - 6, 24), (CX - 10, 25), (CX - 11, 27), "vermelho", "pele_media", r=2, rm=2)
    braco(t, (CX + 6, 24), (CX + 13, 25), (CX + 13, 18), "vermelho", "pele_media", r=2, rm=2.2)
    t.ret(CX + 12, 12, 1, 5, CONTORNO), t.ret(CX + 13, 12, 2, 5, "#c98a5c"), t.ret(CX + 15, 12, 1, 5, CONTORNO), t.ret(CX + 13, 11, 2, 1, CONTORNO)  # psiu
    cabeca(t, CX, 14, 6.4, 6.6, "pele_media")
    # topete com gel, costeleta e os oculos na testa
    t.peca(uniao(np.maximum(t.elipse(CX, 9, 7, 5), t.Y - 8.6), t.curva((CX - 5, 6), (CX + 1, 1), (CX + 7, 4), 3, 1.6)), "preto", brilho="#787c94", corte_brilho=0.9)
    t.ret(CX - 6, 9, 1, 5, PRETO), t.ret(CX + 6, 9, 1, 5, PRETO)
    for x in (CX - 5, CX + 1):
        t.ret(x, 7, 5, 3, "#f0b429"), t.ret(x + 1, 7, 3, 2, "#3f78c8"), t.px(x + 1, 7, "#b8e0ff")
    t.px(CX, 8, "#f0b429")
    olhos(t, CX - 3, CX + 2, 12)
    t.px(CX + 3, 11, PRETO), t.px(CX - 4, 11, PRETO)
    t.ret(CX - 3, 16, 3, 1, PRETO), t.ret(CX + 1, 16, 3, 1, PRETO)
    t.carimbo(CX - 3, 17, ["K.....K", "KWWYWWK", ".KKKKK."], {**ROSTO, "Y": "#f0b429"})
    return t


# ------------------------------------------------------------------ gente com assunto
def alho():
    """O assessor. Entra em todo prato."""
    t = tela()
    pernas(t, CX, 33, 3, NOITE, "preto", r=1.9, pe=40)
    t.peca(suave(t, [(CX, 29, 7, 6.4)]), NOITE)
    t.pol([(CX - 3, 23), (CX + 3, 23), (CX, 30)], "#ffffff"), t.ret(CX, 25, 1, 6, "#8a6bdb"), t.ret(CX - 1, 24, 3, 1, "#6352ad")
    braco(t, (CX - 6, 26), (CX - 11, 29), (CX - 9, 32), NOITE, r=1.9, rm=2)
    t.peca(t.elipse(CX - 9, 32, 2), ALHO)
    prancheta(t, CX - 16, 24)
    braco(t, (CX + 6, 26), (CX + 11, 29), (CX + 9, 33), NOITE, r=1.9, rm=2)
    t.peca(t.elipse(CX + 9, 33, 2), ALHO)
    # a cabeca, com os gomos marcados e o talo penteado
    bulbo = suave(t, [(CX, 17.5, 10, 7.6), (CX, 11, 4.6, 5)], 6)
    t.peca(uniao(bulbo, t.curva((CX, 9), (CX, 3), (CX + 5, 2), 2.6, 1.3)), ALHO)
    for lado in (-1, 1):
        for j, dx in enumerate((3, 4, 5, 6, 6, 7, 7, 7, 7, 7, 6, 6)):
            t.px(CX + lado * dx, 10 + j, "#d3c8b4" if lado < 0 else "#c0b49e")
    t.ret(CX + 4, 1, 2, 2, "#8a7a4a")
    # oculos de quem leu a letra miuda
    for x in (CX - 6, CX + 1):
        t.ret(x, 14, 6, 5, "#6b1f34"), t.ret(x + 1, 15, 4, 3, "#ffffff")
    t.ret(CX, 15, 1, 1, "#6b1f34")
    olhos(t, CX - 3, CX + 3, 15)
    t.ret(CX - 5, 12, 4, 1, PRETO), t.ret(CX + 2, 12, 4, 1, PRETO)
    t.ret(CX - 2, 21, 5, 1, PRETO)
    return t


def cebola():
    """A consultora. Todo mundo chora na reuniao, e ela ja traz o lenco."""
    t = tela()
    pernas(t, CX, 33, 3, BEGE, "preto", r=1.9, pe=40)
    t.peca(suave(t, [(CX, 29, 7, 6.4)]), BEGE)
    t.pol([(CX - 3, 23), (CX + 3, 23), (CX + 1, 34), (CX - 1, 34)], "#2e2740")
    t.lin(CX - 3, 24, CX - 5, 29, "#8d7758"), t.lin(CX + 3, 24, CX + 5, 29, "#8d7758")  # lapela
    # cracha
    t.lin(CX - 2, 23, CX, 27, "#8a6bdb"), t.lin(CX + 2, 23, CX, 27, "#8a6bdb")
    t.ret(CX - 2, 27, 5, 6, CONTORNO), t.ret(CX - 1, 28, 3, 4, "#ffffff"), t.ret(CX - 1, 28, 3, 1, "#8a6bdb"), t.px(CX, 30, "#e5a340")
    # a caixa de lenco, com um ja puxado
    braco(t, (CX - 6, 26), (CX - 11, 29), (CX - 9, 33), BEGE, r=1.9, rm=2)
    t.pol([(CX - 14, 24), (CX - 11, 20), (CX - 9, 23), (CX - 7, 21), (CX - 8, 27), (CX - 13, 27)], CONTORNO)
    t.pol([(CX - 13, 24), (CX - 11, 22), (CX - 9, 24), (CX - 8, 23), (CX - 9, 27), (CX - 12, 27)], "#ffffff")
    t.ret(CX - 16, 26, 12, 8, CONTORNO), t.ret(CX - 15, 27, 10, 6, "#6fb0ee"), t.ret(CX - 15, 27, 10, 1, "#b8e0ff"), t.ret(CX - 15, 32, 10, 1, "#3f78c8")
    t.ret(CX - 12, 26, 4, 1, "#dfe5ee")
    t.peca(t.elipse(CX - 7, 34, 2), CASCA)
    # e o outro braco explicando
    braco(t, (CX + 6, 26), (CX + 12, 28), (CX + 13, 22), BEGE, r=1.9, rm=2)
    t.peca(t.elipse(CX + 13, 21.6, 2.1), CASCA)
    # a cabeca, com os riscos da casca e o broto preso num coque
    t.peca(uniao(t.capsula(CX, 6, CX - 3.4, 2.4, 1.3, 0.8), t.capsula(CX, 6, CX + 0.4, 1.4, 1.4, 0.8), t.capsula(CX, 6, CX + 4, 2.8, 1.3, 0.8)), "verde")
    t.peca(suave(t, [(CX, 15.2, 9.8, 7.6), (CX, 9.6, 3.8, 3.8)], 5), CASCA, cortes=[-0.14, 0.3, 0.86])
    for lado in (-1, 1):
        for y, dx in enumerate((2, 3, 5, 6, 7, 7, 8, 8, 8, 7, 7, 6), 9):
            t.px(CX + lado * dx, y, "#cf8c30" if lado < 0 else "#a4621e")
    t.ret(CX - 2, 6, 5, 1, "#8a4416"), t.ret(CX, 7, 1, 4, "#cf8c30")
    olhos(t, CX - 3, CX + 3, 14)
    t.ret(CX - 5, 11, 3, 1, PRETO), t.ret(CX + 3, 11, 3, 1, PRETO), t.px(CX - 2, 12, PRETO), t.px(CX + 2, 12, PRETO)  # sobrancelha de quem entende
    t.ret(CX - 6, 16, 2, 1, "#f46a5c"), t.ret(CX + 5, 16, 2, 1, "#f46a5c")
    t.carimbo(CX - 2, 17, ["K...K", ".KKK."], ROSTO)
    return t


def nara():
    """A narradora virtual: um totem de atendimento, com o microfone que era dele em cima."""
    t = tela()
    for x in (CX - 7, CX + 7):
        t.peca(t.elipse(x, 38.2, 2.2), "preto", volume=0.8)
    t.ret(CX - 11, 33, 23, 5, CONTORNO), t.ret(CX - 10, 34, 21, 3, "#4c4d66"), t.ret(CX - 10, 34, 21, 1, "#787c94")
    t.peca(t.caixa(CX - 6.6, 20, CX + 6.6, 34, 1), "branco", volume=0.7)
    # teclado: tecle 1
    for j in range(3):
        for i in range(3):
            t.ret(CX - 5 + i * 3, 25 + j * 3, 2, 2, "#8a6bdb" if i + j == 0 else "#787c94")
    # a senha, que ninguem chamou
    t.ret(CX + 4, 25, 1, 6, "#4c4d66")
    t.ret(CX + 5, 26, 6, 10, CONTORNO), t.ret(CX + 5, 27, 5, 8, "#ffffff"), t.ret(CX + 6, 28, 3, 1, "#231c35")
    for y in (30, 32):
        t.ret(CX + 6, y, 3, 1, "#a9b0c2")
    # a tela
    t.peca(t.caixa(CX - 11.4, 8.6, CX + 11.4, 22.6, 2.6), "branco", volume=0.6)
    t.ret(CX - 9, 10, 19, 11, "#8a6bdb"), t.ret(CX - 8, 11, 17, 9, "#b8e0ff")
    t.lin(CX - 8, 16, CX - 3, 11, "#ffffff"), t.lin(CX - 8, 14, CX - 5, 11, "#ffffff")
    olhos(t, CX - 4, CX + 4, 12)
    t.ret(CX - 7, 15, 2, 1, "#ff9cc4"), t.ret(CX + 6, 15, 2, 1, "#ff9cc4")
    t.carimbo(CX - 3, 15, ["K.....K", ".K...K.", "..KKK.."], ROSTO)
    # o microfone, com a mesma grade
    t.ret(CX - 2, 7, 5, 2, CONTORNO), t.ret(CX - 1, 7, 3, 1, "#2f3a52")
    t.peca(t.elipse(CX + 0.5, 4, 4.2, 3.4), "metal", brilho="#ffffff", corte_brilho=0.9)
    for x, y in ((CX - 1, 3), (CX + 1, 5), (CX + 1, 3), (CX - 1, 5), (CX + 3, 3), (CX + 3, 5)):
        t.px(x, y, "#8ba0bd" if x < CX + 3 else "#56688a")
    return t


def neide():
    """A Dona Neide depois da briga: sem frigideira, com pano de prato."""
    t = tela()
    cabelo = ["#8f94ad", "#b9c0d0", "#dde3ec", "#ffffff"]
    pernas(t, CX, 33, 3.4, "pele", "rosa", r=1.9, pe=40)
    t.peca(suave(t, [(CX, 27, 8.6, 8), (CX, 31, 9.4, 5.6)]), "azul")
    t.peca(t.poligono([(CX - 5, 22), (CX + 5, 22), (CX + 6.6, 36), (CX - 6.6, 36)]), ["#e7c9b0", "#fbe6cf", "#fff6ea"], volume=0.7)
    for i, (x, y) in enumerate(((16, 25), (22, 27), (15, 31), (21, 33))):
        t.carimbo(x - 1, y - 1, [".F.", "FYF", ".F."], {"F": ("#d8394a", "#df66a0", "#d8394a")[i % 3], "Y": "#ffe36b"})
    braco(t, (CX - 8, 24), (CX - 13, 28), (CX - 9, 31), "azul", r=2, rm=2)
    braco(t, (CX + 8, 24), (CX + 13, 28), (CX + 9, 31), "azul", r=2, rm=2)
    # pano de prato no ombro
    t.peca(t.poligono([(CX + 4, 19), (CX + 9, 20), (CX + 10, 29), (CX + 5, 28)]), "branco", volume=0.5)
    t.ret(CX + 5, 25, 5, 1, "#d8394a"), t.ret(CX + 5, 27, 5, 1, "#d8394a")
    t.peca(t.elipse(CX, 4.4, 3.8, 3.4), cabelo)
    t.peca(t.elipse(CX, 11.4, 8.2, 7.4), cabelo)
    cabeca(t, CX, 14.4, 6.2, 5.8)
    t.peca(np.maximum(t.elipse(CX, 10.4, 7, 4.6), t.Y - 11), cabelo, linha=False)
    for x in (CX - 5, CX + 1):
        t.carimbo(x, 12, [".KKK.", "KWPWK", "KWPWK", ".KKK."], {"K": "#7a2440", "W": "#ffffff", "P": PRETO})
    t.px(CX, 13, "#7a2440")
    t.ret(CX - 5, 17, 2, 1, "#f46a5c"), t.ret(CX + 4, 17, 2, 1, "#f46a5c")
    t.carimbo(CX - 2, 17, ["K...K", ".KKK."], ROSTO)
    return t


def narrador(novo=False):
    """O do documentario e um microfone de campo. O que veio no lugar dele e de estudio, e usa farda."""
    t = tela()
    if not novo:
        pernas(t, CX, 33, 3, CAQUI, "madeira", r=1.9, pe=40)
        t.peca(suave(t, [(CX, 28, 7, 6.6)]), CAQUI)
        t.pol([(CX - 2, 22), (CX + 2, 22), (CX, 26)], "#ffffff"), t.ret(CX, 26, 1, 8, "#6b5530")
        t.ret(CX - 6, 27, 4, 4, "#a88a50"), t.ret(CX + 3, 27, 4, 4, "#a88a50"), t.ret(CX - 6, 27, 4, 1, "#6b5530"), t.ret(CX + 3, 27, 4, 1, "#6b5530")
        braco(t, (CX - 6, 25), (CX - 11, 29), (CX - 8, 33), CAQUI, r=1.9, rm=2)
        t.peca(t.elipse(CX - 8, 33, 2), "metal")
        braco(t, (CX + 6, 25), (CX + 12, 26), (CX + 11, 20), CAQUI, r=1.9, rm=2)
        t.peca(t.elipse(CX + 11, 20, 2.1), "metal")
        t.peca(t.capsula(CX, 20, CX, 23, 3.6, 2.8), "preto")
        t.peca(t.elipse(CX, 11.6, 8.6, 8.8), "metal", brilho="#ffffff", corte_brilho=0.9)
        for y in range(4, 20):
            for x in range(CX - 8, CX + 9):
                if (x + y) % 4 == 0 and (x - CX) ** 2 / 60 + (y - 11.6) ** 2 / 62 < 1 and not (9 <= y <= 17 and abs(x - CX) < 5):
                    t.px(x, y, "#8ba0bd")
        t.ret(CX - 8, 18, 17, 2, "#2f3a52"), t.ret(CX - 7, 18, 15, 1, "#56688a")
        olhos(t, CX - 3, CX + 2, 10)
        t.carimbo(CX - 3, 13, ["K....K", ".KKKK."], ROSTO)
        return t
    pernas(t, CX, 33, 3, "preto", "preto", r=1.9, pe=40)
    t.peca(suave(t, [(CX, 28, 7, 6.6)]), "preto")
    t.ret(CX, 23, 1, 11, "#6352ad")
    for y in (25, 28, 31):
        t.px(CX, y, "#f0b429")
    t.ret(CX - 6, 26, 4, 1, "#8a6bdb"), t.ret(CX - 6, 27, 1, 2, "#f0b429"), t.ret(CX - 4, 27, 1, 2, "#f0b429")
    braco(t, (CX - 6, 25), (CX - 9, 31), (CX - 8, 35), "preto", r=1.9, rm=2)
    braco(t, (CX + 6, 25), (CX + 9, 31), (CX + 8, 35), "preto", r=1.9, rm=2)
    for s in (-1, 1):
        t.peca(t.elipse(CX + s * 8, 35, 2), "ouro")
    t.peca(t.caixa(CX - 7.4, 1.6, CX + 7.4, 21, 5), "ouro", brilho="#fffbd0", corte_brilho=0.9)
    for y in (4, 6, 8):
        t.ret(CX - 5, y, 11, 1, "#7a4a14")
    for y in (12, 14, 16):
        t.ret(CX - 7, y, 2, 1, "#7a4a14"), t.ret(CX + 6, y, 2, 1, "#7a4a14")
    t.ret(CX - 7, 18, 15, 1, "#7a4a14"), t.ret(CX - 7, 19, 15, 2, "#2e2740"), t.ret(CX + 4, 19, 2, 1, "#ff2f57")
    olhos(t, CX - 3, CX + 2, 12)
    t.ret(CX - 5, 10, 4, 1, PRETO), t.ret(CX + 2, 10, 4, 1, PRETO)
    t.ret(CX - 2, 16, 5, 1, PRETO)
    return t


# ------------------------------------------------------------------ praga
def fruto(t, x, y, ang):
    """A berinjela que eles estao levando."""
    t.peca(t.capsula(x - 3, y, x + 2.6, y - ang, 2.6, 1.9), "roxo")
    t.ret(int(x + 4), int(round(y - ang)) - 1, 2, 2, "#4aa75f"), t.px(int(x + 6), int(round(y - ang)) - 1, "#7cc25a")


def formiga(passo=0):
    """Anda pra direita, com o almoco nas costas."""
    t = Tela(24, 20)
    casca = ["#3a1210", "#7a2418", "#b8452a", "#e07a4a"]
    patas = ((6, 3), (10, 10), (13, 16)) if passo == 0 else ((6, 5), (10, 8), (13, 14))
    for x0, x1 in patas:
        t.lin(x0 + 1, 14, x1, 18, CONTORNO)
    t.peca(t.elipse(5.6, 13, 4.2, 3), casca)
    t.peca(t.elipse(11, 13.4, 2.6, 2.1), casca)
    t.peca(t.elipse(17, 12.4, 3.6, 3.3), casca)
    t.lin(18, 9, 20, 6, CONTORNO), t.lin(20, 10, 23, 8 - passo, CONTORNO)
    t.ret(18, 11, 1, 2, PRETO), t.px(16, 10, PRETO), t.px(17, 11, PRETO)
    fruto(t, 8, 7 + passo, 1)
    return t


def gafanhoto(salto=0):
    t = Tela(28, 24)
    casca = ["#2c5a24", "#4a8a2c", "#7cb83a", "#c2e85e"]
    y = 14 if salto == 0 else 11
    if salto == 0:
        t.lin(8, y, 3, 8, CONTORNO, 3), t.lin(8, y, 3, 8, "#7cb83a"), t.lin(3, 8, 5, 21, CONTORNO, 2)
        for x in (13, 17):
            t.lin(x, y + 2, x + 1, 21, CONTORNO)
    else:
        t.lin(8, y, 2, 17, CONTORNO, 3), t.lin(8, y, 2, 17, "#7cb83a"), t.lin(2, 17, 0, 22, CONTORNO, 2)
        for x in (13, 17):
            t.lin(x, y + 2, x + 4, y + 6, CONTORNO)
    t.peca(t.capsula(4, y + 1, 19, y - 1, 2.4, 3), casca)
    t.peca(t.elipse(21.4, y - 2.4, 3.6, 3.4), casca)
    t.ret(22, y - 4, 1, 2, PRETO), t.px(20, y - 6, PRETO), t.px(21, y - 5, PRETO)
    t.lin(22, y - 6, 25, y - 10, CONTORNO), t.lin(24, y - 5, 27, y - 7, CONTORNO)
    fruto(t, 11, y - 5, 1)
    return t


def boato(vira=0):
    """Papel solto ao vento. Ninguem assinou."""
    t = Tela(20, 20)
    folha = [(4, 3), (17, 1), (16, 16), (3, 18)] if vira == 0 else [(2, 5), (15, 3), (18, 15), (5, 17)]
    t.pol(folha, "#ffffff")
    x, y = (8, 5) if vira == 0 else (8, 6)
    t.carimbo(x, y, ["RRR.R", "..R.R", ".RR.R", ".....", ".R..R"], {"R": "#d8394a"})
    for j in range(2):
        t.ret(x - 2, y + 7 + j * 2, 8 - j * 2, 1, "#a9b0c2")
    t.contornar()
    return t


def visitas():
    q = {f"visita_fiscal_{i}": fiscal(i) for i in range(3)}
    q.update(visita_juca=juca(), visita_alho=alho(), visita_neide=neide(), visita_narrador=narrador(), visita_narrador_novo=narrador(True))
    q.update(visita_cebola=cebola(), visita_nara=nara())
    for i, praga in enumerate((formiga, gafanhoto, boato)):
        for k in range(2):
            q[f"praga_{i}_{k}"] = praga(k)
    return q
