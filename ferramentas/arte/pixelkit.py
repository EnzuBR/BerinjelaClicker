"""Caixa de ferramentas de pixel art do Berinjela Clicker.

Duas maneiras de desenhar, sempre na mesma grade dos sprites de 35x35 da v1:
  - peca(): forma matematica (SDF) -> volume -> luz -> faixas de paleta -> contorno.
    Boa pra personagem e coisa redonda.
  - ret/lin/pol/eli/carimbo: pixel direto, pra objeto reto e detalhe de rosto.
"""
from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw

SS = 4  # superamostragem das formas matematicas
CONTORNO = "#231c35"  # o mesmo contorno dos sprites da v1

RAMPAS = {
    "roxo": ["#3a3372", "#4b4796", "#6352ad", "#785cc3", "#8a6bdb", "#a689f2"],
    "membro": ["#2f2350", "#402f76", "#56408f", "#6d50b0", "#8a68d4"],
    "verde": ["#1d4f44", "#2f7a5c", "#4aa75f", "#7cc25a", "#b9e06b"],
    "caule": ["#4d3f22", "#74753c", "#a39a4c", "#c9c36a"],
    "pele": ["#a35a45", "#d48a63", "#f2b98a", "#ffdcb0"],
    "pele_media": ["#6e3b2a", "#9d5f3f", "#c98a5c", "#e8b483"],
    "pele_escura": ["#452420", "#6b3d2e", "#925a40", "#b87a56"],
    "vermelho": ["#5a1530", "#9c2340", "#d8394a", "#f46a5c", "#ffa58a"],
    "laranja": ["#7a3418", "#b9581f", "#ea8a2c", "#ffb84a", "#ffe08a"],
    "amarelo": ["#8a5a1a", "#c98a22", "#f2bd36", "#ffe36b", "#fff6b8"],
    "azul": ["#1d2a55", "#2c4a8c", "#3f78c8", "#6fb0ee", "#b8e0ff"],
    "cinza": ["#2b2a3d", "#4c4d66", "#787c94", "#a9b0c2", "#dfe5ee"],
    "branco": ["#8f94ad", "#c3cadb", "#e9eef5", "#ffffff"],
    "madeira": ["#3a2230", "#5f3a3a", "#8a5742", "#b57a52", "#dca772"],
    "rosa": ["#6b2450", "#a83a78", "#df66a0", "#ff9cc4", "#ffd4e6"],
    "preto": ["#0d0a14", "#1a1526", "#2e2740", "#474060"],
    "metal": ["#2f3a52", "#56688a", "#8ba0bd", "#c4d3e2", "#f4fbff"],
    "ouro": ["#7a4a14", "#c07f1e", "#f0b429", "#ffe066", "#fffbd0"],
}


def cor(h):
    if isinstance(h, tuple):
        return h
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def misturar(a, b, t):
    a, b = cor(a), cor(b)
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def suniao(a, b, k):
    """Uniao suave de duas formas."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def uniao(*ds):
    d = ds[0]
    for o in ds[1:]:
        d = np.minimum(d, o)
    return d


def menos(a, b):
    return np.maximum(a, -b)


class Tela:
    """Folha transparente de w x h pixels logicos.

    `folga` e papel que sobra em volta: as contas continuam na grade do quadro, e o que passa da borda sai inteiro
    em vez de cortado (a frigideira da Dona Neide, por exemplo). Quem mexe direto em rgb/a tem que somar a folga.
    """

    def __init__(self, w, h, folga=0):
        self.w, self.h, self.folga = w, h, folga
        W, H = w + 2 * folga, h + 2 * folga
        self.rgb = np.zeros((H, W, 3), np.uint8)
        self.a = np.zeros((H, W), bool)
        self.pele = np.zeros((H, W), bool)  # marca o que vira legume nos ciclos seguintes
        ys, xs = np.mgrid[0:H * SS, 0:W * SS]
        self.X = (xs + 0.5) / SS - folga
        self.Y = (ys + 0.5) / SS - folga

    # ---------- formas ----------
    def elipse(self, cx, cy, rx, ry=None, ang=0.0):
        ry = rx if ry is None else ry
        a = np.deg2rad(ang)
        dx, dy = self.X - cx, self.Y - cy
        px = np.cos(a) * dx + np.sin(a) * dy
        py = -np.sin(a) * dx + np.cos(a) * dy
        k0 = np.sqrt((px / rx) ** 2 + (py / ry) ** 2)
        k1 = np.sqrt((px / rx ** 2) ** 2 + (py / ry ** 2) ** 2) + 1e-9
        return k0 * (k0 - 1) / k1

    def capsula(self, ax, ay, bx, by, ra, rb=None):
        rb = ra if rb is None else rb
        l2 = max((bx - ax) ** 2 + (by - ay) ** 2, 1e-9)
        t = np.clip(((self.X - ax) * (bx - ax) + (self.Y - ay) * (by - ay)) / l2, 0, 1)
        return np.hypot(self.X - (ax + t * (bx - ax)), self.Y - (ay + t * (by - ay))) - (ra + (rb - ra) * t)

    def curva(self, p0, p1, p2, r0, r1=None, n=12):
        r1 = r0 if r1 is None else r1
        pts = [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
                (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in np.linspace(0, 1, n + 1)]
        return uniao(*[self.capsula(*pts[i], *pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n)
                       for i in range(n)])

    def caixa(self, x0, y0, x1, y1, r=0.0):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        qx = np.abs(self.X - cx) - (x1 - x0) / 2 + r
        qy = np.abs(self.Y - cy) - (y1 - y0) / 2 + r
        return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

    def poligono(self, pts):
        px, py = self.X, self.Y
        d = np.full(px.shape, 1e9)
        dentro = np.zeros(px.shape, bool)
        n = len(pts)
        for i in range(n):
            ax, ay = pts[i]
            bx, by = pts[(i + 1) % n]
            ex, ey = bx - ax, by - ay
            wx, wy = px - ax, py - ay
            t = np.clip((wx * ex + wy * ey) / max(ex * ex + ey * ey, 1e-9), 0, 1)
            d = np.minimum(d, np.hypot(wx - ex * t, wy - ey * t))
            dentro ^= ((ay > py) != (by > py)) & (px < (bx - ax) * (py - ay) / (by - ay + 1e-12) + ax)
        return np.where(dentro, -d, d)

    # ---------- pintura com volume ----------
    def _baixar(self, m):
        H, W = self.a.shape
        return m.reshape(H, SS, W, SS).mean((1, 3))

    def pontos(self, mascara):
        """Os pixels de uma mascara, na grade do quadro."""
        return [(int(x) - self.folga, int(y) - self.folga) for y, x in zip(*np.where(mascara))]

    def peca(self, sdf, rampa, cortes=None, contorno=CONTORNO, volume=1.0, brilho=None, corte_brilho=0.8,
             luz=(-0.55, -0.62, 0.56), pele=False, linha=True, giros=260):
        """Pinta uma forma com luz em faixas. Devolve a mascara pintada."""
        rampa = RAMPAS[rampa] if isinstance(rampa, str) else rampa
        n = len(rampa)
        if cortes is None:
            cortes = {2: [0.45], 3: [0.18, 0.74], 4: [0.02, 0.40, 0.86], 5: [-0.08, 0.26, 0.62, 0.91],
                      6: [-0.05, 0.22, 0.46, 0.80, 0.955]}[n]
        dentro = sdf < 0
        mascara = self._baixar(dentro.astype(float)) >= 0.5
        if not mascara.any():
            return mascara
        # volume: resolve laplaciano(u) = -1 dentro da forma; raiz(u) fica fofo e sem vinco
        ys, xs = np.where(dentro)
        y0, y1, x0, x1 = max(ys.min() - 1, 0), ys.max() + 2, max(xs.min() - 1, 0), xs.max() + 2
        din = dentro[y0:y1, x0:x1]
        u = np.where(din, np.clip(-sdf[y0:y1, x0:x1], 0, None) * 2.2, 0.0)
        s2 = (1.0 / SS) ** 2
        for _ in range(giros):
            p = np.pad(u, 1)
            u = np.where(din, 0.25 * (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + s2), 0)
        alt = np.zeros_like(sdf)
        alt[y0:y1, x0:x1] = np.sqrt(np.clip(u, 0, None)) * 1.9 * volume
        gy, gx = np.gradient(alt, 1.0 / SS)
        nn = np.stack([-gx, -gy, np.ones_like(alt)], -1)
        nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        l = np.array(luz) / np.linalg.norm(luz)
        dif = nn @ l
        meio = l + np.array([0, 0, 1.0])
        meio /= np.linalg.norm(meio)
        esp = np.clip(nn @ meio, 0, 1) ** 26
        peso = np.maximum(self._baixar(dentro.astype(float)), 1e-6)
        dl = self._baixar(dif * dentro) / peso
        idx = np.clip(np.digitize(dl, cortes), 0, n - 1)
        if linha:
            self._anel(mascara, contorno)
        cores = np.array([cor(c) for c in rampa], np.uint8)
        self.rgb[mascara] = cores[idx][mascara]
        if brilho:
            m = mascara & (self._baixar(esp * dentro) / peso > corte_brilho)
            self.rgb[m] = cor(brilho)
        self.a |= mascara
        self.pele[mascara] = pele
        return mascara

    def _anel(self, mascara, c):
        m = np.pad(mascara, 1)
        anel = (m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:]) & ~mascara
        self.rgb[anel] = cor(c)
        self.a |= anel
        self.pele[anel] = False

    # ---------- pixel direto ----------
    def px(self, x, y, c, pele=False):
        x, y = x + self.folga, y + self.folga
        if 0 <= x < self.a.shape[1] and 0 <= y < self.a.shape[0]:
            self.rgb[y, x] = cor(c)
            self.a[y, x] = True
            self.pele[y, x] = pele

    def apagar(self, x, y, w=1, h=1):
        x, y = x + self.folga, y + self.folga
        self.a[max(0, y):y + h, max(0, x):x + w] = False

    def ret(self, x, y, w, h, c):
        x, y = x + self.folga, y + self.folga
        x0, y0 = max(0, x), max(0, y)
        self.rgb[y0:y + h, x0:x + w] = cor(c)
        self.a[y0:y + h, x0:x + w] = True
        self.pele[y0:y + h, x0:x + w] = False

    def _pil(self, f, c):
        im = Image.new("L", self.a.shape[::-1], 0)
        f(ImageDraw.Draw(im))
        m = np.array(im) > 0
        self.rgb[m] = cor(c)
        self.a |= m
        self.pele[m] = False

    def lin(self, x0, y0, x1, y1, c, esp=1):
        f = self.folga
        self._pil(lambda d: d.line((x0 + f, y0 + f, x1 + f, y1 + f), fill=255, width=esp), c)

    def eli(self, x0, y0, x1, y1, c):
        f = self.folga
        self._pil(lambda d: d.ellipse((x0 + f, y0 + f, x1 + f, y1 + f), fill=255), c)

    def pol(self, pts, c):
        self._pil(lambda d: d.polygon([(x + self.folga, y + self.folga) for x, y in pts], fill=255), c)

    def carimbo(self, x, y, linhas, pal, espelho=False):
        for j, linha in enumerate(linhas):
            if espelho:
                linha = linha[::-1]
            for i, ch in enumerate(linha):
                if pal.get(ch):
                    self.px(x + i, y + j, pal[ch])

    def contornar(self, c=CONTORNO):
        """Contorno de 1px em volta de tudo que ja foi pintado."""
        self._anel(self.a.copy(), c)

    def colar(self, o, x=0, y=0, espelho=False):
        rgb, a, pele = (o.rgb[:, ::-1], o.a[:, ::-1], o.pele[:, ::-1]) if espelho else (o.rgb, o.a, o.pele)
        x, y = x + self.folga - o.folga, y + self.folga - o.folga
        for j in range(o.a.shape[0]):
            yy = y + j
            if not 0 <= yy < self.a.shape[0]:
                continue
            x0, x1 = max(0, -x), min(o.a.shape[1], self.a.shape[1] - x)
            if x1 <= x0:
                continue
            m = a[j, x0:x1]
            alvo = slice(x + x0, x + x1)
            self.rgb[yy, alvo][m] = rgb[j, x0:x1][m]
            self.a[yy, alvo] |= m
            self.pele[yy, alvo][m] = pele[j, x0:x1][m]

    def imagem(self):
        """A folha inteira, com a folga junto."""
        return Image.fromarray(np.dstack([self.rgb * self.a[..., None], (self.a * 255).astype(np.uint8)]), "RGBA")


def de_png(caminho):
    a = np.array(Image.open(caminho).convert("RGBA"))
    t = Tela(a.shape[1], a.shape[0])
    t.a = a[..., 3] > 127
    t.rgb = a[..., :3] * t.a[..., None]
    return t


# rosto no estilo da v1: olho de 1x2 pixels pretos, boca simples
PRETO = "#0a0712"
ROSTO = {"K": PRETO, "W": "#ffffff", "w": "#d5d9e8", "R": "#ff003c", "r": "#b3123c", "M": "#4a0d2a",
         "V": "#ff2f57", "A": "#6fb0ee", "Y": "#ffe36b", "P": "#ff9cc4"}
