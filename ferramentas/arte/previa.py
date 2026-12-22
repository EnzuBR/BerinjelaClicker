"""Folhas de contato pra revisar a arte a olho. Uso: python previa.py <grupo> <saida.png> [escala]"""
import sys

from PIL import Image, ImageDraw


def folha(itens, saida, escala=6, colunas=6, fundo=(122, 168, 122), legenda=True):
    ims = [(n, t.imagem() if hasattr(t, "imagem") else t) for n, t in itens]
    cw = max(i.width for _, i in ims) * escala + 8
    ch = max(i.height for _, i in ims) * escala + (20 if legenda else 6)
    lin = (len(ims) + colunas - 1) // colunas
    f = Image.new("RGB", (colunas * cw, lin * ch), fundo)
    d = ImageDraw.Draw(f)
    for i, (n, im) in enumerate(ims):
        x, y = (i % colunas) * cw + 4, (i // colunas) * ch + 2
        g = im.resize((im.width * escala, im.height * escala), Image.NEAREST)
        f.paste(g, (x + (cw - 8 - g.width) // 2, y + (ch - 20 - g.height)), g)
        if legenda:
            d.text((x, y + ch - 17), n, fill=(0, 0, 0))
    f.save(saida)


if __name__ == "__main__":
    grupo, saida = sys.argv[1], sys.argv[2]
    escala = int(sys.argv[3]) if len(sys.argv) > 3 else 5
    if grupo == "rostos":
        import beri
        q = beri.quadros()
        itens = [(n, beri.montar(q, expr=n, braco="parado" if n in ("neutra", "pisca", "dormindo", "ferida", "vazia") else "alegre"))
                 for n in beri.ROSTOS]
        folha(itens, saida, escala, 5)
    elif grupo == "skins":
        import beri
        q = beri.quadros()
        itens = [("beri", beri.montar(q)), ("beringuela", beri.montar(q, banguela=True)),
                 ("zedamanga", beri.montar(q, corpo="zedamanga"))]
        itens += [(n, beri.montar(q, skin=n, expr="malvada" if n == "sombria" else "feliz")) for n in beri.FANTASIAS]
        itens += [(n, beri.montar(q, corpo=n)) for n in beri.LEGUMES]
        folha(itens, saida, escala, 7)
    else:
        import importlib
        mod, nome = grupo.split(":")
        m = importlib.import_module(mod)
        folha(list(getattr(m, nome)().items()), saida, escala, int(sys.argv[4]) if len(sys.argv) > 4 else 6)
