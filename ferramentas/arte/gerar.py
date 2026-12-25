"""Gera toda a arte do jogo: atlas de sprites, cenarios, mapas e icones do site.

Uso: npm run arte   (precisa de Python 3.10+, Pillow e numpy)
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import beri
import cenarios
import coisas
import gente
import inimigos
import mapas
import visitas
from pixelkit import CONTORNO, cor

RAIZ = Path(__file__).parents[2]
SAIDA = RAIZ / "src" / "arte"
PUBLICO = RAIZ / "public"


#: o que encosta na borda de proposito: o toldo emenda no do lado, a mesa tapa o pe da cadeira e o fogo escuro da Forma Final acaba ali mesmo
ENCOSTA = re.compile(r"toldo_|cadeira|skin_sombria_tras")


def conferir_bordas(quadros):
    """Cor que nao e contorno encostada na beirada da folha: o resto do desenho ficou de fora. Falta folga (ver Tela)."""
    cortados = []
    for n, t in quadros.items():
        dentro = t.a & (t.rgb != np.array(cor(CONTORNO))).any(-1)
        if not ENCOSTA.match(n) and (dentro[[0, -1]].any() or dentro[:, [0, -1]].any()):
            cortados.append(n)
    if cortados:
        raise SystemExit("desenho cortado na borda do quadro: " + ", ".join(cortados))


def bordas(quadros, voltas=16, dentro=2, longe=17):
    """Onde pode nascer o ponto fraco de cada capanga: na beirada do corpo, um pouco pra dentro, mas nunca perto do meio.
    Em quem e magrinho ele encosta do lado de fora.

    Sai em pixels a partir do (24, 134) do palco, que e o (19, 17) do quadro. Cabo, antena e perna fina nao contam como corpo.
    """
    saida = {}
    for n, t in quadros.items():
        if not n.startswith("inimigo_"):
            continue
        m = t.a
        for junta in (np.logical_and, np.logical_or):  # come tres pixels de cada lado e devolve: o que era fino sumiu
            for _ in range(3):
                p = np.pad(m, 1)
                m = junta.reduce([p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
        ys, xs = np.where(m)
        cx, cy = xs.mean(), ys.mean()
        pontos = []
        for i in range(voltas):
            a = i / voltas * 2 * np.pi
            r = max((r for r in np.arange(0, 32, 0.5) if 0 <= round(cy + np.sin(a) * r) < m.shape[0] and 0 <= round(cx + np.cos(a) * r) < m.shape[1]
                     and m[round(cy + np.sin(a) * r), round(cx + np.cos(a) * r)]), default=0)
            r = max(r - dentro, longe)
            x, y = cx + np.cos(a) * r, min(cy + np.sin(a) * r, t.folga + 34)  # nem embaixo do chao
            if np.hypot(x - cx, y - cy) >= longe - 2:
                pontos.append([round(x) - t.folga - 19, round(y) - t.folga - 17])
        saida[n.removeprefix("inimigo_")] = pontos
    return saida


def aparar(im):
    """Corta a sobra transparente e guarda onde o recorte ficava."""
    caixa = im.getbbox()
    if caixa is None:
        return im.crop((0, 0, 1, 1)), 0, 0
    return im.crop(caixa), caixa[0], caixa[1]


def empacotar(quadros, largura=1024, folga=1):
    """Prateleiras: mais alto primeiro. Simples e suficiente pra ~200 sprites."""
    # o recuo e contado do canto do quadro: quem passou da borda de cima ou da esquerda tem recuo negativo
    itens = [(n, im, ox - t.folga, oy - t.folga, t.w, t.h) for n, t in quadros.items() for im, ox, oy in [aparar(t.imagem())]]
    itens.sort(key=lambda i: (-i[1].height, -i[1].width, i[0]))
    x = y = linha = 0
    pos, iguais = {}, {}
    for n, im, ox, oy, fw, fh in itens:
        chave = (im.size, im.tobytes())
        if chave in iguais:  # desenho repetido aponta pro mesmo lugar
            px, py = iguais[chave]
        else:
            if x + im.width + folga > largura:
                x, y, linha = 0, y + linha + folga, 0
            px, py = x, y
            iguais[chave] = (px, py)
            x += im.width + folga
            linha = max(linha, im.height)
        pos[n] = (im, [px, py, im.width, im.height, ox, oy, fw, fh])
    folha = Image.new("RGBA", (largura, y + linha), (0, 0, 0, 0))
    for im, (px, py, *_) in pos.values():
        folha.paste(im, (px, py))
    return folha, {n: v for n, (_, v) in sorted(pos.items())}


def rle(m):
    """Mascara de regioes em texto: digito da regiao + repeticao em base 36."""
    v = np.asarray(m).ravel()
    cortes = np.flatnonzero(np.diff(v)) + 1
    ini = np.concatenate([[0], cortes])
    tam = np.diff(np.concatenate([ini, [len(v)]]))
    return ",".join(f"{v[i]}{np.base_repr(n, 36).lower()}" for i, n in zip(ini, tam))


def economica(im, caminho, cores=128):
    """PNG indexado: cenario de poucas cores cai pra poucos KB."""
    rgb = im.convert("RGB")
    n = len(rgb.getcolors(1 << 20))
    p = rgb.quantize(min(cores, n), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    p.save(caminho, optimize=True)
    return n


def fonte(nome, tam):
    return ImageFont.truetype(str(RAIZ / f"node_modules/@fontsource/{nome}/files/{nome}-latin-400-normal.woff"), tam)


def texto(im, x, y, s, f, cor, contorno=None, grosso=1):
    m = Image.new("1", im.size, 0)
    d = ImageDraw.Draw(m)
    d.fontmode = "1"
    d.text((x, y), s, font=f, fill=1, anchor="mt")
    a = np.array(m)
    if contorno:
        b = np.zeros_like(a)
        for dy in range(-grosso, grosso + 2):
            for dx in range(-grosso, grosso + 1):
                b |= np.roll(np.roll(a, dy, 0), dx, 1)
        im.paste(contorno, (0, 0), Image.fromarray(b))
    im.paste(cor, (0, 0), m)


def icones_do_site(q):
    PUBLICO.mkdir(exist_ok=True)
    corpo = beri.montar(q).imagem().crop((10, 9, 38, 37))  # busto
    for lado, nome, escala in ((32, "favicon-32.png", 1), (180, "apple-touch-icon.png", 6), (192, "icone-192.png", 6), (512, "icone-512.png", 17)):
        im = Image.new("RGBA", (lado, lado), "#632e62" if lado > 32 else (0, 0, 0, 0))
        if lado > 32:  # raios de sol atras, bem discretos
            c = lado / 2
            ys, xs = np.mgrid[0:lado, 0:lado] // escala * escala
            raio = (np.floor(np.arctan2(ys - c, xs - c) / np.pi * 8) % 2 == 0)
            a = np.array(im)
            a[raio] = (146, 39, 143, 255)
            im = Image.fromarray(a)
        g = corpo.resize((corpo.width * escala, corpo.height * escala), Image.NEAREST)
        im.alpha_composite(g, ((lado - g.width) // 2, lado - g.height if lado > 32 else 2))
        im.save(PUBLICO / nome, optimize=True)


def cartao_social(q):
    """og.png: o que aparece quando alguem cola o link no grupo."""
    fundo = cenarios.fazenda_1()
    fundo.colar(coisas.celeiro(1), 226, 70)
    for i, (x, y) in enumerate(((48, 118), (72, 119), (96, 118), (196, 118), (220, 119), (60, 146), (208, 146), (234, 148))):
        fundo.colar(coisas.pe_berinjela(i % 3), x, y)
    ch = gente.chefoes()
    fundo.colar(ch["neide_normal"], 176, 98)
    fundo.colar(beri.montar(q, skin="imperatriz", virado=True), 88, 108)
    im = fundo.imagem().crop((40, 50, 280, 176)).convert("RGB")
    f = fonte("jersey-10", 40)
    texto(im, 120, 6, "BERINJELA", f, "#ffffff", "#231c35")
    texto(im, 120, 32, "CLICKER", f, "#ffe36b", "#231c35")
    im.resize((1200, 630), Image.NEAREST).quantize(96, dither=Image.Dither.NONE).save(PUBLICO / "og.png", optimize=True)


def main():
    (SAIDA / "cenarios").mkdir(parents=True, exist_ok=True)
    (SAIDA / "mapas").mkdir(parents=True, exist_ok=True)

    q = beri.quadros()
    placas = cenarios.placas()
    quadros = {**q, **gente.chefoes(), **inimigos.inimigos(), **visitas.visitas(), **coisas.coisas(), **placas}
    conferir_bordas(quadros)
    folha, tabela = empacotar(quadros)
    folha.save(SAIDA / "atlas.png", optimize=True)
    linhas = ",\n".join(f'  "{n}": {json.dumps(v, separators=(",", ":"))}' for n, v in tabela.items())
    (SAIDA / "atlas.json").write_text("{\n" + linhas + "\n}\n", encoding="utf-8", newline="\n")
    linhas = ",\n".join(f'  "{n}": {json.dumps(v, separators=(",", ":"))}' for n, v in bordas(quadros).items())
    (SAIDA / "bordas.json").write_text("{\n" + linhas + "\n}\n", encoding="utf-8", newline="\n")
    linhas = ",\n".join(f'  "{n}": {json.dumps(v, separators=(",", ":"))}' for n, v in cenarios.onde_ficam(placas).items())
    (SAIDA / "placas.json").write_text("{\n" + linhas + "\n}\n", encoding="utf-8", newline="\n")
    print(f"atlas: {len(tabela)} quadros, {folha.width}x{folha.height}, {(SAIDA / 'atlas.png').stat().st_size / 1024:.0f} KB")

    total = 0
    for n, t in cenarios.cenarios().items():
        t.rgb[~t.a] = (111, 181, 138)
        t.a[:] = True
        arq = SAIDA / "cenarios" / f"{n}.png"
        cores = economica(t.imagem(), arq)
        total += arq.stat().st_size
        print(f"  {n}: {cores} cores, {arq.stat().st_size / 1024:.1f} KB")
    print(f"cenarios: {total / 1024:.0f} KB")

    dados = {}
    for n, f in (("rua", mapas.rua), ("brasil", mapas.brasil)):
        t, reg = f()
        economica(t.imagem(), SAIDA / "mapas" / f"{n}.png")
        dados[n] = {"w": t.w, "h": t.h, "regioes": rle(reg)}
    dados["globo"] = {"w": mapas.GW, "h": mapas.GH, "regioes": rle(mapas.globo())}
    (SAIDA / "mapas" / "mapas.json").write_text(json.dumps(dados, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"mapas: {(SAIDA / 'mapas' / 'mapas.json').stat().st_size / 1024:.0f} KB de mascaras")

    icones_do_site(q)
    cartao_social(q)


if __name__ == "__main__":
    main()
