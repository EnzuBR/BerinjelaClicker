"""Os doze chefoes. Mesma lingua visual da v1: contorno escuro, olho de 1x2 pixels, sorriso chapado."""
import numpy as np

from pixelkit import CONTORNO, PRETO, RAMPAS, ROSTO, Tela, menos, uniao

W, H = 58, 60  # base dos pes em y = 57
FOLGA = 12  # frigideira, halter e penteado passam do quadro, e saem inteiros

# Peles que so um chefe tem. Quem repinta o mundo nos ciclos seguintes (src/cena/atlas.ts) acha cada uma pela cor exata,
# entao o fogo do Berro e o queijo do Combo nao podem usar as mesmas.
BERRO = ["#9c2341", "#e1594b", "#ff8b6f", "#ffb89b"]
AGRO = ["#b0503c", "#e08a66", "#f7b48e", "#ffd9b8"]
JEJUM = ["#8a7a6a", "#c9b49a", "#ecdcc4", "#fff4e2"]
PAO = ["#7a3419", "#b95820", "#ea8a2d", "#ffb84b", "#ffe08b"]


def tela(w=W, h=H):
    return Tela(w, h, FOLGA)


def cabeca(t, cx, cy, rx=9, ry=8.5, pele="pele", orelhas=True):
    if orelhas:
        t.peca(t.elipse(cx - rx + 0.3, cy + 1, 2.2, 2.6), pele, pele=True)
        t.peca(t.elipse(cx + rx - 0.3, cy + 1, 2.2, 2.6), pele, pele=True)
    t.peca(t.elipse(cx, cy, rx, ry), pele, pele=True)


def braco(t, ombro, cotovelo, mao, manga, pele="pele", r=2.6, rm=2.8, nu=False):
    if nu:
        t.peca(uniao(t.curva(ombro, cotovelo, mao, r, r * 0.9), t.elipse(*mao, rm)), pele, pele=True)
        return
    t.peca(t.curva(ombro, cotovelo, mao, r, r * 0.9), manga)
    t.peca(t.elipse(*mao, rm), pele, pele=True)


def pernas(t, cx, y, abre, calca, sapato, r=2.8, pe=57):
    for s in (-1, 1):
        t.peca(t.capsula(cx + s * abre, y, cx + s * (abre + 0.8), pe - 3, r), calca)
        t.peca(t.elipse(cx + s * (abre + 2.2), pe - 1.4, 4.0, 1.9), sapato, volume=0.8)


def olhos(t, x1, x2, y, h=2):
    for x in (x1, x2):
        t.ret(x, y, 1, h, PRETO)


# Na pose "ferida" a briga acabou: braco caido, e a arma de cada um no chao. Ela aparece no fim da luta, na conversa depois dela,
# na foto do jornal e nos trofeus.
def suor(t, *pontos):
    for x, y in pontos:
        t.ret(x, y, 1, 2, "#6fb0ee"), t.px(x, y, "#b8e0ff")


def cabo(t, x, y, h, c="#b57a52"):
    """Cabo de pe, com tres pixels de madeira."""
    t.ret(x, y, 3, h, c), t.ret(x - 1, y, 1, h, CONTORNO), t.ret(x + 3, y, 1, h, CONTORNO)


# ------------------------------------------------------------------ ato 1
def dona_neide(pose="normal", velha=False):
    t = tela()
    cabelo = ["#8f94ad", "#b9c0d0", "#dde3ec", "#ffffff"] if not velha else ["#c3cadb", "#dde3ec", "#f1f4f9", "#ffffff"]
    vestido = "azul" if not velha else "cinza"
    cx = 27
    pernas(t, cx, 48, 5, "pele", "rosa", r=2.6)
    # corpo gordinho
    t.peca(suave(t, [(cx, 38, 13.5, 12), (cx, 44, 14.5, 9)]), vestido)
    # avental florido
    t.peca(t.poligono([(cx - 8, 31), (cx + 8, 31), (cx + 10.5, 51), (cx - 10.5, 51)]),
           ["#e7c9b0", "#fbe6cf", "#fff6ea"] if not velha else ["#cfc6d6", "#e6dfee", "#f6f1fb"], volume=0.7)
    for i, (x, y) in enumerate(((21, 35), (29, 34), (33, 40), (24, 42), (18, 46), (30, 47), (36, 47), (25, 49))):
        t.carimbo(x - 1, y - 1, [".F.", "FYF", ".F."], {"F": ("#d8394a", "#df66a0", "#8a6bdb")[i % 3], "Y": "#ffe36b"})
    if pose not in ("defesa", "finge"):
        braco(t, (cx - 12, 33), (cx - 18, 38), (cx - 15, 44), vestido)
    cy = 19
    perdeu = pose == "ferida"
    # coque e cabelo
    t.peca(t.elipse(cx + 5 * perdeu, 6.5 + perdeu, 5.2, 4.6), cabelo)
    t.peca(t.elipse(cx, cy - 2.5, 11.4, 10), cabelo)
    cabeca(t, cx, cy + 1.5, 8.8, 8)
    t.peca(np.maximum(t.elipse(cx, cy - 4, 10, 6.5), t.Y - (cy - 2.6)), cabelo, linha=False)
    # oculos redondos
    for x in (cx - 6, cx + 1):
        t.carimbo(x, cy - 1 + (perdeu and x > cx), [".KKK.", "KWWWK", "KWPWK", "KWPWK", ".KKK."],
                  {"K": "#7a2440" if not velha else "#6b6d88", "W": "#ffffff", "P": PRETO})
    t.px(cx, cy + 1, "#7a2440" if not velha else "#6b6d88")
    if perdeu:
        t.carimbo(cx - 2, cy + 6, [".KKK.", "K...K"], ROSTO)
    elif pose == "finge":  # lingua de fora
        t.carimbo(cx - 3, cy + 5, ["KKKKKKK", ".KWWWK.", "..KVK..", "..KVK..", "...K..."], ROSTO)
    elif velha:
        t.carimbo(cx - 2, cy + 6, ["K...K", ".KKK."], ROSTO)
    else:
        t.carimbo(cx - 3, cy + 5, ["KKKKKKK", "KWWWWWK", ".KRRRK.", "..KKK.."], ROSTO)
    for s in (-1, 1):
        t.ret(cx + (s * 6) - 1, cy + 5, 2, 1, "#f46a5c")
    if velha:
        # xale
        t.peca(menos(t.elipse(cx, 33, 14.5, 7), t.elipse(cx, 27, 10, 6)), "rosa", volume=0.7)
        if pose == "normal":  # maos no colo, sem panela
            braco(t, (cx + 12, 34), (cx + 14, 41), (cx + 5, 43), "rosa")
            braco(t, (cx - 12, 34), (cx - 14, 41), (cx - 5, 43), "rosa")
            return t
        vestido = "rosa"
    # frigideira
    if pose == "defesa":
        braco(t, (cx - 12, 33), (cx - 19, 34), (cx - 15, 30), vestido)
        t.peca(t.elipse(cx - 17, 25, 11, 12), "preto", brilho="#a9b0c2", corte_brilho=0.86)
        t.peca(t.elipse(cx - 17, 25, 8.2, 9.2), ["#2e2740", "#474060", "#5f587c"], volume=0.4)
        t.ret(cx - 18, 36, 3, 8, "#8a5742"), t.ret(cx - 19, 36, 1, 8, CONTORNO), t.ret(cx - 15, 36, 1, 8, CONTORNO)
        t.peca(t.elipse(cx - 16.5, 41, 2.8), "pele", pele=True)
        braco(t, (cx + 12, 33), (cx + 18, 38), (cx + 14, 43), vestido)
    elif pose == "finge":  # a mesma frigideira, de perfil: passou na frente e nao cobriu nada
        braco(t, (cx - 12, 33), (cx - 19, 36), (cx - 17, 38), vestido)
        t.ret(cx - 18, 34, 3, 9, "#8a5742"), t.ret(cx - 19, 34, 1, 9, CONTORNO), t.ret(cx - 15, 34, 1, 9, CONTORNO)
        fundo = Tela(W, H)
        fundo.ret(cx - 18, 14, 3, 20, "#474060"), fundo.ret(cx - 18, 14, 1, 20, "#5f587c"), fundo.ret(cx - 16, 14, 1, 20, "#1a1526")
        for y in (12, 34):
            fundo.ret(cx - 22, y, 5, 2, "#474060"), fundo.ret(cx - 22, y, 5, 1, "#a9b0c2" if y == 12 else "#5f587c")
        fundo.contornar()
        t.colar(fundo)
        t.peca(t.elipse(cx - 16.5, 41, 2.8), "pele", pele=True)
        braco(t, (cx + 12, 33), (cx + 18, 38), (cx + 14, 43), vestido)
    elif perdeu:
        braco(t, (cx + 12, 33), (cx + 19, 36), (cx + 18, 42), vestido)
        cabo(t, cx + 17, 44, 6, "#8a5742")
        t.peca(t.elipse(cx + 19, 53, 8.6, 4.4), "preto", brilho="#a9b0c2", corte_brilho=0.86)
        t.peca(t.elipse(cx + 19, 52.6, 6, 2.4), ["#2e2740", "#474060", "#5f587c"], volume=0.4)
    else:
        braco(t, (cx + 12, 33), (cx + 19, 33), (cx + 19, 26), vestido)
        t.ret(cx + 18, 16, 3, 9, "#8a5742"), t.ret(cx + 17, 16, 1, 9, CONTORNO), t.ret(cx + 21, 16, 1, 9, CONTORNO)
        t.peca(t.elipse(cx + 19.5, 9, 8.6, 7.4), "preto", brilho="#a9b0c2", corte_brilho=0.86)
        t.peca(t.elipse(cx + 19.5, 9, 6, 5), ["#2e2740", "#474060", "#5f587c"], volume=0.4)
        t.peca(t.elipse(cx + 19.5, 24.5, 2.6), "pele", pele=True)
    return t


def suave(t, elipses, k=5):
    from pixelkit import suniao
    d = None
    for e in elipses:
        s = t.elipse(*e)
        d = s if d is None else suniao(d, s, k)
    return d


def seu_osvaldo(pose="normal"):
    t = tela()
    cx = 28
    pernas(t, cx, 48, 5, "azul", "madeira")
    t.peca(suave(t, [(cx, 36, 12, 10), (cx, 42, 13, 9)]), "branco")
    t.peca(t.poligono([(cx - 9, 36), (cx + 9, 36), (cx + 11, 52), (cx - 11, 52)]), "azul", volume=0.7)
    t.ret(cx - 5, 41, 11, 5, "#2c4a8c"), t.ret(cx - 5, 41, 11, 1, "#1d2a55")
    perdeu = pose == "ferida"
    esq, dir = {"ataque": (((-19, 26), (-16, 17)), ((20, 33), (19, 24))), "ferida": (((-18, 38), (-15, 45)), ((18, 38), (15, 45)))}.get(
        pose, (((-20, 34), (-20, 25)), ((20, 33), (19, 24))))
    for s, (cotovelo, mao) in ((-1, esq), (1, dir)):
        braco(t, (cx + s * 11, 32), (cx + cotovelo[0], cotovelo[1]), (cx + mao[0], mao[1]), "branco", "pele_media")
    cy = 20
    cabeca(t, cx, cy, 9.2, 8.6, "pele_media")
    olhos(t, cx - 4, cx + 3, 18)
    # chapeu de palha, que na derrota escorrega pro lado
    palha = ["#a06a24", "#d9a23c", "#f4cd68", "#ffeaa0"]
    cai = 0.2 * perdeu
    t.peca(t.elipse(cx + perdeu, 14.5, 15, 3, 11 * perdeu), palha, volume=0.6)
    t.peca(np.maximum(t.elipse(cx + 2.4 * perdeu, 13, 9, 8), t.Y - 14 - (t.X - cx) * cai), palha)
    for i in range(17):
        t.ret(cx - 8 + 2 * perdeu + i, 12 + round((i - 6) * cai), 1, 2, "#2f7a5c")
    # bigodao
    t.peca(uniao(t.elipse(cx - 3, 23.6 + perdeu, 4.2, 1.9, -30 if perdeu else 14), t.elipse(cx + 3, 23.6 + perdeu, 4.2, 1.9, 30 if perdeu else -14)), "branco", volume=0.7)
    if perdeu:
        t.carimbo(cx - 1, 26, ["KKK"], ROSTO), suor(t, (cx - 7, 19))
    else:
        t.carimbo(cx - 3, 25, ["KKKKKKK", ".KRRRK.", "..KKK.."], ROSTO)
    return t


def garcom_jair(pose="normal"):
    t = tela()
    cx = 27
    pernas(t, cx, 46, 4, "preto", "preto")
    t.peca(suave(t, [(cx, 35, 10, 10), (cx, 42, 10, 8)]), "branco")
    t.peca(t.poligono([(cx - 10, 29), (cx - 2, 36), (cx - 1, 49), (cx - 10, 48)]), "preto", volume=0.7)
    t.peca(t.poligono([(cx + 10, 29), (cx + 2, 36), (cx + 1, 49), (cx + 10, 48)]), "preto", volume=0.7)
    t.pol([(cx - 4, 28), (cx, 30), (cx - 4, 32)], "#d8394a"), t.pol([(cx + 4, 28), (cx, 30), (cx + 4, 32)], "#d8394a")
    t.px(cx, 30, "#5a1530")
    braco(t, (cx - 9, 32), (cx - 14, 38), (cx - 11, 43), "branco", "pele")
    t.peca(t.poligono([(cx - 14, 42), (cx - 8, 42), (cx - 8, 52), (cx - 14, 52)]), "branco", volume=0.4)  # pano
    cy = 19
    cabeca(t, cx, cy, 8.6, 9, "pele")
    olhos(t, cx - 4, cx + 3, 17)
    for s in (-1, 1):  # sobrancelha cansada
        t.ret(cx + (-5 if s < 0 else 3), 15, 3, 1, PRETO)
    t.peca(uniao(t.elipse(cx - 8, 17, 2.2, 4), t.elipse(cx + 8, 17, 2.2, 4)), "preto", linha=False)
    if pose == "ferida":
        t.carimbo(cx - 2, 23, [".KKK.", "K...K"], ROSTO)
        # um chope de chapeu, e a bandeja pendurada
        t.peca(uniao(t.elipse(cx, 10.6, 7.6, 2.6), t.capsula(cx - 6, 11, cx - 6, 14.4, 1.2), t.capsula(cx + 5.6, 11, cx + 5.6, 13, 1.2)), "branco", volume=0.6)
        t.ret(cx + 3, 2, 4, 6, CONTORNO), t.ret(cx + 4, 3, 2, 4, "#dfe5ee"), t.ret(cx + 4, 4, 1, 2, CONTORNO)
        t.ret(cx - 4, -1, 8, 10, CONTORNO), t.ret(cx - 3, 0, 6, 9, "#f2bd36"), t.ret(cx - 3, 0, 1, 9, "#ffe36b"), t.ret(cx + 2, 0, 1, 9, "#c98a22")
        t.ret(cx - 3, 0, 6, 1, "#dfe5ee"), t.ret(cx - 3, 7, 6, 2, "#ffffff")
        t.peca(t.elipse(cx + 16, 50, 7.4), ["#8ba0bd", "#c4d3e2", "#f4fbff"], volume=0.3)
        t.peca(t.elipse(cx + 16, 50, 4.8), ["#56688a", "#8ba0bd", "#c4d3e2"], volume=-0.5, linha=False)
        braco(t, (cx + 9, 32), (cx + 16, 35), (cx + 15, 42), "branco", "pele")
        return t
    t.ret(cx - 4, 22, 8, 1, PRETO), t.ret(cx - 5, 23, 2, 1, PRETO), t.ret(cx + 3, 23, 2, 1, PRETO)
    t.ret(cx - 1, 25, 4, 1, PRETO)
    # bandeja com chope
    braco(t, (cx + 9, 32), (cx + 18, 32), (cx + 18, 23), "branco", "pele")
    t.peca(t.elipse(cx + 18, 19.5, 10.5, 2), "metal", volume=0.6)
    for x in (cx + 12, cx + 20):
        t.ret(x - 1, 8, 7, 11, CONTORNO)
        t.ret(x, 10, 5, 8, "#f2bd36"), t.ret(x, 10, 1, 8, "#ffe36b"), t.ret(x + 4, 10, 1, 8, "#c98a22")
        t.ret(x, 8, 5, 3, "#ffffff"), t.px(x + 1, 7, "#ffffff"), t.px(x + 3, 7, "#ffffff")
    return t


def chef_gaston(pose="normal"):
    t = tela()
    cx = 27
    pernas(t, cx, 47, 4, "cinza", "preto")
    t.peca(suave(t, [(cx, 36, 9.5, 10), (cx, 44, 10, 8)]), "branco")
    for y in (35, 39, 43):
        t.px(cx - 3, y, "#4c4d66"), t.px(cx + 3, y, "#4c4d66")
    t.pol([(cx - 6, 27), (cx + 6, 27), (cx, 33)], "#d8394a"), t.px(cx, 32, "#9c2340")
    perdeu = pose == "ferida"
    braco(t, (cx - 9, 32), *(((cx - 15, 38), (cx - 12, 44)) if perdeu else ((cx - 17, 35), (cx - 14, 28))), "branco", "pele_escura")
    cy = 21
    cabeca(t, cx, cy, 8, 8.4, "pele_escura")
    olhos(t, cx - 4, cx + 3, 19)
    if perdeu:  # o chapeu murchou, o bigode desenrolou e o sifao ficou no chao
        t.peca(uniao(t.elipse(cx + 1, 8.4, 7, 4.2), t.elipse(cx + 8, 9.4, 5, 4), t.elipse(cx + 11, 13.4, 4, 4.4)), "branco")
        t.peca(t.caixa(cx - 7.5, 9.4, cx + 7.5, 15, 1), "branco", volume=0.6)
        t.carimbo(cx - 6, 22, ["..KKKK.KKKK..", ".K....K....K.", "K...........K", "K...........K"], ROSTO)
        t.carimbo(cx - 1, 26, ["KKK"], ROSTO), suor(t, (cx - 7, 18))
        t.peca(t.caixa(cx + 11, 45, cx + 19, 57.6, 2.5), "metal", brilho="#ffffff")
        t.peca(t.caixa(cx + 12.5, 41, cx + 17.5, 45, 1), "vermelho", volume=0.6)
        braco(t, (cx + 9, 32), (cx + 16, 34), (cx + 15, 40), "branco", "pele_escura")
        return t
    # chapeu alto
    t.peca(uniao(t.elipse(cx - 5, 5.5, 5, 4.4), t.elipse(cx + 5, 5.5, 5, 4.4), t.elipse(cx, 4.6, 5.5, 4)), "branco")
    t.peca(t.caixa(cx - 7.5, 6, cx + 7.5, 15, 1), "branco", volume=0.6)
    t.ret(cx - 5, 17, 3, 1, PRETO), t.ret(cx + 2, 16, 3, 1, PRETO)
    # bigode fino enrolado
    t.carimbo(cx - 7, 21, ["K.............K", "K..KKKK.KKKK..K", ".KK....K....KK."], ROSTO)
    t.ret(cx - 1, 25, 3, 1, PRETO)
    # sifao de espuma
    braco(t, (cx + 9, 32), (cx + 16, 36), (cx + 19, 30), "branco", "pele_escura")
    t.peca(t.caixa(cx + 15, 15, cx + 23, 29, 2.5), "metal", brilho="#ffffff")
    t.peca(t.caixa(cx + 16.5, 11, cx + 21.5, 15, 1), "vermelho", volume=0.6)
    t.ret(cx + 9, 12, 7, 2, "#787c94"), t.ret(cx + 9, 11, 7, 1, CONTORNO), t.ret(cx + 9, 14, 7, 1, CONTORNO), t.ret(cx + 8, 12, 1, 2, CONTORNO)
    return t


# ------------------------------------------------------------------ ato 2
def kleber_fit(pose="normal"):
    """pose 'alto': halter no alto, hora de bater. 'baixo': contraido. 'meio': parou no peito, e ninguem sabe se sobe."""
    t = tela()
    cx = 28
    pernas(t, cx, 48, 4, "preto", "vermelho", r=2.2)
    t.peca(suave(t, [(cx, 34, 15, 9), (cx, 43, 8, 8)], 6), "pele_media", pele=True)
    t.peca(t.poligono([(cx - 8, 26), (cx - 4, 26), (cx, 32), (cx + 4, 26), (cx + 8, 26), (cx + 9, 47), (cx - 9, 47)]), "laranja", volume=0.9)
    t.carimbo(cx - 5, 37, ["K.K.KKK", "KK..K..", "K.K.KK.", "K.K.K.."], {"K": "#7a3418"})
    cy = 18
    cabeca(t, cx, cy, 7.4, 7.6, "pele_media")
    if pose == "meio":  # segurando o ar
        for x in (cx - 6, cx + 4):
            t.ret(x, 19, 3, 2, "#ff5a4a")
    t.peca(np.maximum(t.elipse(cx, 14, 8, 6.4), t.Y - 13), "preto", linha=True)
    t.ret(cx - 7, 13, 15, 2, "#ff2f57"), t.px(cx - 6, 13, "#ffa58a")
    olhos(t, cx - 3, cx + 3, 17)
    t.ret(cx - 4, 16, 2, 1, PRETO), t.ret(cx + 3, 16, 2, 1, PRETO)
    if pose in ("baixo", "meio"):
        t.carimbo(cx - 3, 21 - (pose == "meio"), ["KKKKKKK", "KWKWKWK", "KKKKKKK"], ROSTO)
    elif pose == "ferida":
        t.carimbo(cx - 2, 20, [".KKK.", "KMMMK", "KVVVK", ".KVK."], ROSTO)
        suor(t, (cx - 6, 18), (cx + 6, 20))
    else:
        t.carimbo(cx - 3, 21, ["KKKKKKK", "KWWWWWK", ".KKKKK."], ROSTO)

    def halter(y):
        t.ret(5, y - 1, 47, 1, CONTORNO), t.ret(5, y, 47, 2, "#a9b0c2"), t.ret(5, y + 2, 47, 1, CONTORNO)
        for x in (1, 46):
            t.peca(t.caixa(x + 0.5, y - 6, x + 4.5, y + 8, 1.2), "cinza")
            t.peca(t.caixa(x + 5.5, y - 4, x + 8.5, y + 6, 1), "vermelho")

    if pose == "alto":
        halter(6)
        for s in (-1, 1):
            braco(t, (cx + s * 14, 31), (cx + s * 21, 24), (cx + s * 15, 9), None, "pele_media", r=4.0, rm=2.9, nu=True)
    elif pose == "meio":
        halter(25)
        for s in (-1, 1):
            braco(t, (cx + s * 14, 32), (cx + s * 24, 40), (cx + s * 16, 27), None, "pele_media", r=4.2, rm=2.9, nu=True)
    elif pose == "ferida":
        for s in (-1, 1):
            braco(t, (cx + s * 14, 30), (cx + s * 21, 37), (cx + s * 18, 44), None, "pele_media", r=4.2, rm=2.9, nu=True)
        halter(49)
    else:
        halter(33)
        for s in (-1, 1):
            braco(t, (cx + s * 14, 30), (cx + s * 24, 41), (cx + s * 15, 35), None, "pele_media", r=4.4, rm=2.9, nu=True)
    return t


def jurado(quem):
    """Bustos atras da bancada, 30 de largura cada: lado a lado, as tres viram uma so."""
    t = tela(32, 44)
    cx = 16
    if quem == "lagrima":
        t.peca(uniao(t.elipse(cx, 16, 11.5, 11.5), t.elipse(cx - 8, 25, 4.6, 9), t.elipse(cx + 8, 25, 4.6, 9)), "laranja")
        t.peca(t.caixa(cx - 2.5, 25, cx + 2.5, 33, 1), "pele", pele=True)
        t.peca(suave(t, [(cx, 40, 11, 8.4)]), "rosa")
        cabeca(t, cx, 19, 7.4, 8.2, orelhas=False)
        t.peca(np.maximum(menos(t.elipse(cx, 13.5, 9, 6.4), t.elipse(cx + 3, 18, 7, 4.6)), t.Y - 17), "laranja", linha=False)
        olhos(t, cx - 4, cx + 3, 18)
        for s in (-4, 3):  # chora por qualquer prato
            t.ret(cx + s, 20, 1, 6, "#6fb0ee"), t.px(cx + s, 26, "#b8e0ff")
        t.carimbo(cx - 2, 23, [".KKK.", "K...K"], ROSTO)
        for i in range(7):
            t.px(cx - 6 + i * 2, 33 + (1 if 1 < i < 5 else 0), "#ffe36b")
    elif quem == "berro":
        t.peca(suave(t, [(cx, 40, 12, 9)]), "preto")
        cabeca(t, cx, 20, 9, 8.8, BERRO)
        # cabeca quente, literalmente
        fogo = uniao(t.curva((9, 15), (3, 9), (8, 3), 4.2, 0.6), t.curva((16, 13), (12, 6), (17, -1), 5.4, 0.6),
                     t.curva((23, 15), (29, 10), (24, 2), 4.2, 0.6), np.maximum(t.elipse(cx, 15, 9.8, 6), t.Y - 15.5))
        t.peca(fogo, ["#9c2340", "#e0584a", "#ea8a2c"], volume=0.8)
        miolo = uniao(t.curva((11, 14), (8, 10), (10, 7), 2, 0.5), t.curva((16, 13), (14, 8), (17, 4), 3, 0.5),
                      t.curva((21, 14), (25, 11), (22, 7), 2, 0.5))
        t.peca(miolo, ["#ffb84a", "#ffe36b"], linha=False, volume=0.6)
        olhos(t, cx - 4, cx + 3, 18)
        t.lin(cx - 6, 15, cx - 3, 17, PRETO), t.lin(cx + 5, 15, cx + 2, 17, PRETO)
        t.carimbo(cx - 4, 22, ["KKKKKKKKK", "KWWWWWWWK", "KMMMMMMMK", "KMRRRRRMK", ".KKKKKKK."], ROSTO)
    else:  # jejum: nunca comeu nada
        t.peca(suave(t, [(cx, 41, 7.5, 9)]), "cinza")
        t.peca(t.caixa(cx - 4, 26, cx + 4, 33, 1), "cinza")
        cabeca(t, cx, 18, 6.2, 9.6, JEJUM)
        t.peca(np.maximum(t.elipse(cx, 11, 7, 6), t.Y - 11), "preto", linha=True)
        t.carimbo(cx - 6, 16, ["KKKKK.KKKKK", "K.K.KKK.K.K", "KKKKK.KKKKK"], {"K": PRETO, ".": None})
        t.px(cx - 4, 17, PRETO), t.px(cx + 3, 17, PRETO)
        t.ret(cx - 2, 23, 4, 1, PRETO)
    # a bancada, com a nota que cada um da pra tudo
    t.apagar(0, 36, 32, 20)
    t.ret(1, 35, 30, 9, CONTORNO), t.ret(2, 36, 28, 7, "#8a5742"), t.ret(2, 36, 28, 1, "#dca772"), t.ret(2, 37, 28, 1, "#b57a52"), t.ret(2, 42, 28, 1, "#5f3a3a")
    nota, placa = {"lagrima": (["#.###", "#.#.#", "#.#.#", "#.#.#", "#.###"], "#df66a0"), "berro": (["#.#.#", "#.#.#", "#.#.#", ".....", "#.#.#"], "#d8394a"),
                   "jejum": ([".###.", ".#.#.", ".#.#.", ".#.#.", ".###."], "#56688a")}[quem]
    t.ret(12, 36, 9, 7, placa), t.carimbo(14, 37, nota, {"#": "#ffffff"})
    return t


def rei_do_agro(pose="normal"):
    t = tela()
    cx = 28
    pernas(t, cx, 47, 5, "azul", "madeira", r=3.2)
    xadrez = suave(t, [(cx, 35, 12.5, 10), (cx, 42, 13.5, 9)])
    m = t.peca(xadrez, "vermelho")
    for x, y in t.pontos(m):
        if (x % 5 == 0) != (y % 5 == 0):
            t.px(x, y, "#fff1d6")
        elif x % 5 == 0:
            t.px(x, y, "#5a1530")
    t.ret(cx - 12, 47, 25, 3, "#5f3a3a"), t.ret(cx - 5, 45, 11, 7, CONTORNO), t.ret(cx - 4, 46, 9, 5, "#f0b429"), t.ret(cx - 4, 46, 9, 1, "#fffbd0")
    t.carimbo(cx - 2, 47, ["K.K.K", ".KKK.", "..K.."], {"K": "#7a4a14"})  # fivela com um boi
    perdeu = pose == "ferida"
    for s in (-1, 1):
        braco(t, (cx + s * 12, 32), (cx + s * 20, 37), (cx + s * 12, 43), "vermelho", AGRO)
    cabeca(t, cx, 21, 8.8, 8.4, AGRO)
    for i in range(9):  # correntinha
        t.px(cx - 4 + i, 29 + (1 if 1 < i < 7 else 0) + (1 if i == 4 else 0), "#ffe066")
    if perdeu:  # tirou o chapeu: a testa nunca viu sol, e o cabelo sao tres fios
        for x, y in t.pontos(t._baixar((t.elipse(cx, 21, 8.8, 8.4) < 0).astype(float)) >= 0.5):
            if y < 17:
                t.px(x, y, AGRO[3], pele=True)
        for k in range(3):
            t.lin(cx - 5 + k * 3, 12, cx - 2 + k * 3, 15, "#5f3a3a")
    y = 28 * perdeu
    # chapelao
    t.peca(menos(t.elipse(cx, 16 + y, 20, 5.4), t.elipse(cx, 10.5 + y, 17, 4.2)), "madeira", volume=0.8)
    t.peca(t.caixa(cx - 8, 3 + y, cx + 8, 16 + y, 4), "madeira")
    t.ret(cx - 8, 13 + y, 17, 2, "#f0b429")
    t.carimbo(cx - 7, 19, ["KKKKKKKKKKKKKK", "KKWKKK..KKWKKK", ".KKKK....KKKK."], ROSTO)
    if perdeu:
        t.carimbo(cx - 2, 25, [".KKK.", "K...K"], ROSTO), suor(t, (cx + 7, 23))
        for s in (-1, 1):
            t.peca(t.elipse(cx + s * 13, 43, 2.8), AGRO, pele=True)
    else:
        t.carimbo(cx - 3, 24, ["KKKKKKK", "KWWYWWK", ".KKKKK."], {**ROSTO, "Y": "#ffe066"})
        t.ret(cx + 4, 24, 6, 1, "#7cc25a")  # capim na boca
    return t


def deputado(pose="normal"):
    t = tela()
    cx = 28
    perdeu = pose == "ferida"
    cy = 36 if perdeu else 19  # escondido atras do pulpito, com a bandeira branca de fora
    if not perdeu:
        t.peca(suave(t, [(cx, 40, 15, 13)]), "azul")
        t.pol([(cx - 5, 28), (cx + 5, 28), (cx, 40)], "#ffffff")
        t.pol([(cx - 1, 29), (cx + 1, 29), (cx + 2, 40), (cx, 43), (cx - 2, 40)], "#d8394a")
        # faixa verde e amarela
        for i in range(22):
            for k, c in enumerate(("#2f7a5c", "#f2bd36", "#f2bd36", "#2f7a5c")):
                y = 29 + i + k
                if y < 52:
                    t.px(cx - 12 + i, y, c)
    cabeca(t, cx, cy, 9.6, 9, pele="pele")
    t.peca(t.elipse(cx, cy + 7.5, 7.5, 3), "pele", pele=True, linha=False)  # papada
    t.peca(np.maximum(menos(t.elipse(cx, cy - 5, 10.6, 9), t.elipse(cx + 1, cy - 1, 8.4, 9.4)), t.Y - cy), "preto")
    t.ret(cx - 8, cy - 9, 14, 2, "#2e2740")
    olhos(t, cx - 4, cx + 4, cy - 1)
    if perdeu:
        t.lin(cx - 6, cy - 3, cx - 3, cy - 4, PRETO), t.lin(cx + 6, cy - 3, cx + 3, cy - 4, PRETO), suor(t, (cx + 7, cy - 2))
        braco(t, (cx + 17, 50), (cx + 18, 42), (cx + 18, 34), "azul")
        t.peca(t.poligono([(cx + 18, 8), (cx + 5, 10), (cx + 7, 14), (cx + 5, 19), (cx + 18, 20)]), "branco", volume=0.6)
        t.ret(cx + 17, 6, 3, 26, CONTORNO), t.ret(cx + 18, 7, 1, 25, "#dca772")
    else:
        t.ret(cx - 6, cy - 4, 4, 1, PRETO), t.ret(cx + 3, cy - 4, 4, 1, PRETO)
        t.carimbo(cx - 3, cy + 3, ["KKKKKKK", "KWWWWWK", ".KKKKK."], ROSTO)
    # pulpito com microfones
    t.peca(t.poligono([(6, 45), (50, 45), (47, 58), (9, 58)]), "madeira", volume=0.7)
    t.ret(5, 43, 46, 3, "#b57a52"), t.ret(5, 43, 46, 1, "#dca772"), t.ret(5, 46, 46, 1, CONTORNO), t.ret(5, 42, 46, 1, CONTORNO)
    t.carimbo(23, 49, ["..YYYY..", ".YGGGGY.", ".YGBBGY.", ".YGGGGY.", "..YYYY.."], {"Y": "#f2bd36", "G": "#4aa75f", "B": "#3f78c8"})
    for x in (8, 13) if perdeu else (14, 20, 36, 41):
        t.ret(x, 35, 1, 7, "#787c94"), t.peca(t.elipse(x + 0.5, 33.5, 2, 2.4), "cinza")
    if perdeu:
        t.peca(t.elipse(cx - 9, 43, 3, 2.4), "pele", pele=True)
    return t


# ------------------------------------------------------------------ ato 3
def cartola(t, cx, y, torto=0.0):
    """A cartola listrada, com a aba em `y`. `torto` e quanto cada linha escorrega em relacao a de baixo."""
    for j in range(15):
        dx = cx + round((14 - j) * torto)
        t.ret(dx - 9, y - 15 + j, 19, 1, CONTORNO)
        for i in range(17):
            if j:
                t.px(dx - 8 + i, y - 15 + j, "#2c4a8c" if j > 10 else "#d8394a" if (i // 3) % 2 == 0 else "#ffffff")
    dx = cx + round(3 * torto)
    for x in (dx - 6, dx - 1, dx + 4):
        t.carimbo(x, y - 5, [".W.", "WWW", ".W."], ROSTO)
    t.peca(t.elipse(cx, y + 0.5, 14, 2.4, np.rad2deg(np.arctan(torto))), "azul", volume=0.5)


def so_pao():
    """O que sobra do Tio Combo: o pao de baixo, e um chapeu que ficou grande."""
    t = tela()
    cx = 28
    pernas(t, cx, 48, 6, "vermelho", "azul", r=2.6)
    t.peca(t.elipse(cx, 45, 16.5, 7.4), PAO)
    olhos(t, cx - 6, cx + 5, 42, 3)
    t.carimbo(cx - 3, 47, [".KKKKK.", "K.....K"], ROSTO)
    suor(t, (cx + 9, 42))
    for s in (-1, 1):
        t.peca(uniao(t.curva((cx + s * 16, 45), (cx + s * 23, 45), (cx + s * 22, 51), 1.9), t.elipse(cx + s * 22, 52.6, 3.4)), "branco")
    cartola(t, cx - 2, 37, -0.24)
    return t


def tio_combo(camada=0):
    """camada: 0 inteiro, 1 sem pao de cima, 2 sem alface e queijo."""
    t = tela()
    cx = 28
    pernas(t, cx, 46, 6, "vermelho", "azul", r=2.6)
    t.peca(t.elipse(cx, 46, 16, 5.5), PAO)  # pao de baixo
    t.peca(t.caixa(cx - 17, 37, cx + 17, 44, 3), ["#3a1a14", "#5a2a1c", "#7d3e28", "#a05a3a"])  # carne
    if camada <= 1:
        t.peca(t.poligono([(cx - 18, 35), (cx + 18, 35), (cx + 14, 39), (cx + 8, 37), (cx + 2, 41), (cx - 5, 37), (cx - 12, 40)]), "amarelo", volume=0.5)
        for i in range(12):
            t.peca(t.elipse(cx - 16.5 + i * 3, 34.5 + (i % 2), 2.5, 2), "verde", volume=0.6)
    if camada == 0:
        t.peca(np.maximum(t.elipse(cx, 33, 17.5, 15), t.Y - 33), PAO)
        for x, y in ((18, 24), (24, 21), (33, 21), (39, 25), (30, 25), (14, 29), (42, 30)):
            t.ret(x, y, 2, 1, "#fff6b8")
    fy = 28 if camada == 0 else (39 if camada >= 2 else 36)
    if camada == 0:
        cartola(t, cx, 16)
    olhos(t, cx - 6, cx + 5, fy - 2, 3)
    if camada >= 2:
        t.carimbo(cx - 4, fy + 2, ["KKKKKKKKK", "KWKWKWKWK", "KKKKKKKKK"], ROSTO)
    else:
        t.carimbo(cx - 5, fy + 1, ["KKKKKKKKKKK", "KWWWWWWWWWK", ".KRRRRRRRK.", "..KKKKKKK.."], ROSTO)
    for s in (-1, 1):
        t.peca(uniao(t.curva((cx + s * 17, 40), (cx + s * 25, 40), (cx + s * 23, 31), 1.9), t.elipse(cx + s * 23, 29, 3.4)), "branco")
    return t


def nonna(pose="normal"):
    t = tela()
    cx = 26
    t.peca(t.poligono([(cx - 9, 30), (cx + 9, 30), (cx + 14, 56), (cx - 14, 56)]), "preto")
    t.peca(t.elipse(cx - 6, 56.5, 3.6, 1.6), "madeira"), t.peca(t.elipse(cx + 6, 56.5, 3.6, 1.6), "madeira")
    t.peca(t.poligono([(cx - 6, 36), (cx + 6, 36), (cx + 9, 53), (cx - 9, 53)]), "branco", volume=0.5)
    t.peca(t.elipse(cx, 21, 11, 11.5), "vermelho")  # lenco
    cabeca(t, cx, 23, 8, 7.4, orelhas=False)
    t.peca(t.poligono([(cx - 5, 31), (cx + 5, 31), (cx, 37)]), "vermelho", volume=0.5)
    for x, y in ((18, 13), (25, 11), (32, 13), (16, 20), (35, 20)):
        t.px(x, y, "#ffe36b")
    olhos(t, cx - 4, cx + 3, 22)
    t.lin(cx - 7, 18, cx - 3, 20, "#dfe5ee"), t.lin(cx + 6, 18, cx + 2, 20, "#dfe5ee")
    t.lin(cx - 7, 19, cx - 3, 21, "#a9b0c2"), t.lin(cx + 6, 19, cx + 2, 21, "#a9b0c2")
    t.ret(cx - 1, 24, 2, 2, "#d48a63")
    if pose == "servindo":
        t.carimbo(cx - 3, 27, ["KKKKKKK", "KWWWWWK", ".KRRRK.", "..KKK.."], ROSTO)
    elif pose == "ferida":
        t.carimbo(cx - 2, 27, [".KKK.", "K...K"], ROSTO)
    else:
        t.ret(cx - 3, 28, 6, 1, PRETO)
    braco(t, (cx - 9, 34), (cx - 15, 40), (cx - 12, 45), "preto")
    if pose == "servindo":
        braco(t, (cx + 9, 34), (cx + 16, 38), (cx + 18, 31), "preto")
        t.peca(t.elipse(cx + 20, 28, 9.5, 2.2), "branco", volume=0.6)
        t.peca(np.maximum(t.elipse(cx + 20, 26.5, 7.4, 6), t.Y - 27), "amarelo")
        for x, y in ((41, 23), (46, 22), (49, 24), (44, 25)):
            t.ret(x, y, 2, 1, "#d8394a")
    elif pose == "ferida":  # a colher virou bengala
        cabo(t, cx + 17, 38, 14)
        t.peca(t.elipse(cx + 18.5, 53, 4, 4.4), "madeira")
        braco(t, (cx + 9, 34), (cx + 15, 34), (cx + 18, 39), "preto")
    else:
        braco(t, (cx + 9, 34), (cx + 18, 34), (cx + 17, 25), "preto")
        t.ret(cx + 16, 8, 3, 16, "#b57a52"), t.ret(cx + 15, 8, 1, 16, CONTORNO), t.ret(cx + 19, 8, 1, 16, CONTORNO)
        t.peca(t.elipse(cx + 17.5, 6, 4, 5), "madeira")
        t.peca(t.elipse(cx + 17, 24.5, 2.8), "pele", pele=True)
    return t


def madame_fouet(pose="normal"):
    t = tela()
    cx = 27
    t.peca(t.poligono([(cx - 8, 30), (cx + 8, 30), (cx + 11, 57), (cx - 11, 57)]), "azul")
    for i in range(20):  # faixa
        t.px(cx - 7 + int(i * 0.75), 31 + i, "#ffffff"), t.px(cx - 6 + int(i * 0.75), 31 + i, "#dfe5ee")
    braco(t, (cx - 8, 33), (cx - 14, 40), (cx - 10, 46), "azul", "pele_escura")
    # cabelo em forma de fouet, que na derrota entorta
    t.peca(t.caixa(cx - 3, 11, cx + 3, 17, 1), "madeira", volume=0.7)
    if pose == "ferida":
        arames = [t.curva((cx + dx * 0.36, 12.5), (cx + dx * 0.8, 5), (cx + dx * 1.5, y), 0.62) for dx, y in ((-9, 7), (-5, 0.5), (0, -1), (5, 1.5), (9, 9))]
    else:
        arames = [t.curva((cx, -0.5), (cx + dx * 2.1, 2.5), (cx + (1.6 if dx > 0 else -1.6 if dx < 0 else 0), 12.5), 0.62) for dx in (-9, -4.4, 0, 4.4, 9)]
    m = t._baixar((uniao(*arames) < 0).astype(float)) >= 0.3
    t._anel(m, CONTORNO)
    for x, y in t.pontos(m):
        t.px(x, y, "#f4fbff" if x < cx + 2 else "#a9bdd6")
    cabeca(t, cx, 21, 7.8, 8.4, "pele_escura")
    t.peca(np.maximum(t.elipse(cx, 17.5, 8.8, 5.4), t.Y - 17), "preto")
    olhos(t, cx - 4, cx + 3, 20)
    t.lin(cx - 6, 18, cx - 3, 17, PRETO), t.lin(cx + 5, 18, cx + 2, 17, PRETO)
    t.ret(cx - 4, 19, 2, 1, PRETO), t.ret(cx + 3, 19, 2, 1, PRETO)
    if pose == "ferida":
        t.carimbo(cx - 2, 25, [".KKK.", "K...K"], ROSTO)
    else:
        t.ret(cx - 2, 25, 5, 2, "#ff2f57"), t.px(cx - 2, 26, "#925a40"), t.px(cx + 2, 26, "#925a40")
    for s in (-8, 8):
        t.px(cx + s, 25, "#ffe066"), t.px(cx + s, 26, "#ffe066")
    # martelo
    if pose == "ferida":
        cabo(t, cx + 17, 40, 9)
        t.peca(t.caixa(cx + 11, 49, cx + 26, 57.4, 1.5), "madeira")
        t.ret(cx + 13, 50, 1, 6, "#f0b429"), t.ret(cx + 23, 50, 1, 6, "#f0b429")
        braco(t, (cx + 8, 33), (cx + 15, 34), (cx + 18, 39), "azul", "pele_escura")
        return t
    alto = pose == "martelo"
    my = 22 if alto else 34
    braco(t, (cx + 8, 33), (cx + 17, 34), (cx + 17, my), "azul", "pele_escura")
    t.ret(cx + 16, my - 10, 3, 9, "#b57a52"), t.ret(cx + 15, my - 10, 1, 9, CONTORNO), t.ret(cx + 19, my - 10, 1, 9, CONTORNO)
    t.peca(t.caixa(cx + 10, my - 17, cx + 25, my - 9, 1.5), "madeira")
    t.ret(cx + 12, my - 16, 1, 6, "#f0b429"), t.ret(cx + 22, my - 16, 1, 6, "#f0b429")
    t.peca(t.elipse(cx + 17, my - 0.5, 2.8), "pele_escura", pele=True)
    return t


def chefoes():
    q = {
        "neide_normal": dona_neide(), "neide_defesa": dona_neide("defesa"), "neide_finge": dona_neide("finge"), "neide_ferida": dona_neide("ferida"),
        "osvaldo_normal": seu_osvaldo(), "osvaldo_ataque": seu_osvaldo("ataque"), "osvaldo_ferida": seu_osvaldo("ferida"),
        "jair_normal": garcom_jair(), "jair_ferida": garcom_jair("ferida"),
        "gaston_normal": chef_gaston(), "gaston_ferida": chef_gaston("ferida"),
        "kleber_alto": kleber_fit("alto"), "kleber_meio": kleber_fit("meio"), "kleber_baixo": kleber_fit("baixo"), "kleber_ferida": kleber_fit("ferida"),
        "jurado_lagrima": jurado("lagrima"), "jurado_berro": jurado("berro"), "jurado_jejum": jurado("jejum"),
        "agro_normal": rei_do_agro(), "agro_ferida": rei_do_agro("ferida"),
        "deputado_normal": deputado(), "deputado_ferida": deputado("ferida"),
        "combo_0": tio_combo(0), "combo_1": tio_combo(1), "combo_2": tio_combo(2), "combo_ferida": so_pao(),
        "nonna_normal": nonna(), "nonna_servindo": nonna("servindo"), "nonna_ferida": nonna("ferida"),
        "fouet_normal": madame_fouet(), "fouet_martelo": madame_fouet("martelo"), "fouet_ferida": madame_fouet("ferida"),
        "neide_velha": dona_neide(velha=True), "neide_velha_panela": dona_neide("panela", True), "neide_velha_defesa": dona_neide("defesa", True),
    }
    return q
