// Carrega a arte e desenha quadros do atlas. Nos ciclos seguintes, repinta o mundo:
// o que era roxo vira a cor do legume no poder, e a pele dos chefes vira a do legume deposto.
import tabela from '../arte/atlas.json'
import urlAtlas from '../arte/atlas.png'
import { legumeAnterior, legumeDoCiclo, type Legume } from '../dados/legumes'

/** x, y, largura, altura no atlas; recuo dentro do quadro original, negativo no que passa da borda dele; tamanho do quadro original. */
type Quadro = [number, number, number, number, number, number, number, number]
export const QUADROS = tabela as unknown as Record<string, Quadro>

const urlsCenarios = import.meta.glob<string>(['../arte/cenarios/*.png', '../arte/mapas/*.png'], { eager: true, query: '?url', import: 'default' })

export type Tela = HTMLCanvasElement
export type Pincel = CanvasRenderingContext2D

export function novaTela(w: number, h: number): [Tela, Pincel] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, w)
  c.height = Math.max(1, h)
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return [c, g]
}

const originais = new Map<string, HTMLImageElement>()
let atlasOriginal: HTMLImageElement
/** a folha baixada, de onde saem o palco e os ícones do painel: um pedido só, pra não chegar um sem o outro */
let atlasBaixado: string
export const larguraDoAtlas = (): number => atlasOriginal.width
export const alturaDoAtlas = (): number => atlasOriginal.height
/** folha em uso, já com as cores do ciclo */
let folha: CanvasImageSource
const cenarios = new Map<string, Tela>()
let cicloPintado = 0
/** silhuetas brancas e coisas do tipo, refeitas quando a folha muda */
const derivados = new Map<string, Tela>()

function carregarImagem(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = () => erro(new Error(`não carregou ${url}`))
    im.src = url
  })
}

export async function carregarArte(): Promise<void> {
  const nomes = Object.entries(urlsCenarios)
  const baixar = async (): Promise<HTMLImageElement> => {
    const r = await fetch(urlAtlas)
    if (!r.ok) throw new Error(`não carregou ${urlAtlas}`)
    atlasBaixado = URL.createObjectURL(await r.blob())
    return carregarImagem(atlasBaixado)
  }
  const [atlas, ...resto] = await Promise.all([baixar(), ...nomes.map(([, u]) => carregarImagem(u))])
  atlasOriginal = atlas
  nomes.forEach(([caminho], i) => originais.set(caminho.split('/').pop()!.replace('.png', ''), resto[i]))
  // textos do palco usam essas fontes; sem elas o canvas cairia na letra do sistema
  await Promise.all(['8px "Tiny5"', '20px "Jersey 10"', '24px "Jacquard 12"'].map((f) => document.fonts.load(f, 'AÇãé0')))
  pintarMundo(1)
}

// ------------------------------------------------------------------ cores
function rgbParaHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  const l = (mx + mn) / 2
  const d = mx - mn
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function hslParaRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
}

/** Roxo vira a cor do legume no poder. Contornos quase pretos ficam como estão. `viva`: a partir de quanta saturação já é roxo. */
function tingirRoxo(d: Uint8ClampedArray, i: number, g: Legume, viva = 0.14): void {
  const [h, s, l] = rgbParaHsl(d[i], d[i + 1], d[i + 2])
  if (h < 238 || h > 312 || s < viva || l < 0.13) return
  const claro = g.id === 'chuchu' || g.id === 'jilo' ? Math.min(0.9, l * 1.12) : l
  const [r, v, b] = hslParaRgb(g.tom, Math.min(1, s * g.saturacao), claro)
  d[i] = r
  d[i + 1] = v
  d[i + 2] = b
}

function tingirTela(c: Tela, g: Pincel, quem: Legume): void {
  const im = g.getImageData(0, 0, c.width, c.height)
  for (let i = 0; i < im.data.length; i += 4) tingirRoxo(im.data, i, quem)
  g.putImageData(im, 0, 0)
}

// tons de pele usados nos sprites de gente (pixelkit.py), e os que só um chefe tem (gente.py): o Rei do Agro, dois jurados e o pão do Tio Combo
const PELES = ['#a35a45', '#d48a63', '#f2b98a', '#ffdcb0', '#6e3b2a', '#9d5f3f', '#c98a5c', '#e8b483', '#452420', '#6b3d2e', '#925a40', '#b87a56',
  '#b0503c', '#e08a66', '#f7b48e', '#ffd9b8', '#9c2341', '#e1594b', '#ff8b6f', '#ffb89b', '#8a7a6a', '#c9b49a', '#ecdcc4', '#fff4e2', '#7a3419', '#b95820', '#ea8a2d', '#ffb84b', '#ffe08b']
const PASSOS = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 0, 1, 2, 3]
const RAMPA: Record<string, string[]> = {
  berinjela: ['#4b4796', '#6352ad', '#8a6bdb', '#a689f2'],
  abobrinha: ['#2c6b38', '#3f8c45', '#5aa84e', '#a9dc6e'],
  beterraba: ['#6e1540', '#941c50', '#d9466f', '#f0708a'],
  chuchu: ['#7a9a45', '#97b856', '#cde482', '#f4fcc8'],
  jilo: ['#a83e18', '#d0581c', '#f89a38', '#ffbc5a'],
}
const hex = (c: string): number => parseInt(c.slice(1), 16)
/** Cores fortes da interface pra cada legume: escuro, principal e claro. O roxo é o da v1. */
const MARCA: Record<string, [string, string, string]> = {
  berinjela: ['#632e62', '#92278f', '#e3a6f2'],
  abobrinha: ['#1f4f2a', '#2f7d3b', '#b5e88a'],
  beterraba: ['#5a1236', '#a3215a', '#ffa3bd'],
  chuchu: ['#4c6428', '#66863a', '#e2f7a4'],
  jilo: ['#7a2c10', '#c04d17', '#ffcf8a'],
}

/** As três cores fortes da interface num ciclo: escura, principal e clara. */
export const marcaDe = (ciclo: number): [string, string, string] => MARCA[legumeDoCiclo(ciclo).id]
/** E as de agora. */
export const marca = (): [string, string, string] => marcaDe(cicloPintado)

/** Do mais escuro pro mais claro, na cor de quem manda agora. */
export const rampaDoPoder = (): [number, number, number][] =>
  RAMPA[legumeDoCiclo(Math.max(1, cicloPintado)).id].map((c) => [hex(c) >> 16, (hex(c) >> 8) & 255, hex(c) & 255])

const GENTE = /^(inimigo|neide|osvaldo|jair|gaston|kleber|jurado|agro|deputado|combo|nonna|fouet|visita)_/
const DO_PODER = /^(c_|celeiro_|toldo_3|placa_|pe_|praga_|projetil_|i_berinjela|i_semente|p_petala|pino_conquistada|skin_cachecol|cadeira_cachecol|p_novelo)/
/** a casca que virou adubo e a farda que o espantalho herdou */
const DE_QUEM_CAIU = /^c_(composteira|espantalho)/

function repintarAtlas(poder: Legume, deposto: Legume): Tela {
  const [t, g] = novaTela(atlasOriginal.width, atlasOriginal.height)
  g.drawImage(atlasOriginal, 0, 0)
  const im = g.getImageData(0, 0, t.width, t.height)
  const d = im.data
  const troca = new Map(PELES.map((c, i) => [hex(c), hex(RAMPA[deposto.id][PASSOS[i]])]))
  for (const [nome, [x, y, w, h]] of Object.entries(QUADROS)) {
    const gente = GENTE.test(nome)
    if (!gente && !DO_PODER.test(nome)) continue
    // quem trabalha pra horta usa farda da cor dela. Terno preto puxa pro roxo, e tem que continuar preto
    const farda = nome.startsWith('visita_')
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) {
        const i = (py * t.width + px) * 4
        if (!d[i + 3]) continue
        if (gente) {
          const novo = troca.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])
          if (novo === undefined) {
            if (farda) tingirRoxo(d, i, poder, 0.34)
            continue
          }
          d[i] = novo >> 16
          d[i + 1] = (novo >> 8) & 255
          d[i + 2] = novo & 255
        } else tingirRoxo(d, i, DE_QUEM_CAIU.test(nome) ? deposto : poder)
      }
    }
  }
  g.putImageData(im, 0, 0)
  return t
}

const aoPintar = new Set<() => void>()
/** Avisa quem guarda desenho pronto que as cores mudaram. */
export const quandoPintar = (f: () => void): void => { aoPintar.add(f) }

let urlFolha: string | null = null

/** Troca as cores do mundo pro ciclo. Também atualiza a folha usada pelos sprites da interface. */
export function pintarMundo(ciclo: number): void {
  if (ciclo === cicloPintado) return
  cicloPintado = ciclo
  const poder = legumeDoCiclo(ciclo)
  const deposto = legumeAnterior(ciclo)
  derivados.clear()
  cenarios.clear()
  const raiz = document.documentElement.style
  if (urlFolha) URL.revokeObjectURL(urlFolha)
  urlFolha = null
  if (deposto) {
    const t = repintarAtlas(poder, deposto)
    folha = t
    t.toBlob((b) => {
      if (!b || cicloPintado !== ciclo) return
      urlFolha = URL.createObjectURL(b)
      raiz.setProperty('--atlas', `url("${urlFolha}")`)
    })
  } else {
    folha = atlasOriginal
    raiz.setProperty('--atlas', `url("${atlasBaixado}")`)
  }
  raiz.setProperty('--legume', poder.hex)
  const [escuro, forte, claro] = marca()
  raiz.setProperty('--marca-escura', escuro)
  raiz.setProperty('--marca', forte)
  raiz.setProperty('--marca-clara', claro)
  for (const f of aoPintar) f()
}

export function cenario(nome: string): Tela {
  let t = cenarios.get(nome)
  if (t) return t
  const im = originais.get(nome)!
  const [c, g] = novaTela(im.width, im.height)
  g.drawImage(im, 0, 0)
  const poder = legumeDoCiclo(cicloPintado)
  if (poder.id !== 'berinjela') tingirTela(c, g, poder)
  t = c
  cenarios.set(nome, t)
  return t
}

// ------------------------------------------------------------------ desenho
/** Desenha com o canto do quadro original em (x, y). */
export function desenhar(g: Pincel, nome: string, x: number, y: number, espelhar = false): void {
  const q = QUADROS[nome]
  if (!q) return
  const [sx, sy, w, h, ox, oy, fw] = q
  x = Math.round(x)
  y = Math.round(y)
  if (!espelhar) {
    g.drawImage(folha, sx, sy, w, h, x + ox, y + oy, w, h)
    return
  }
  g.save()
  g.translate(x + fw, y)
  g.scale(-1, 1)
  g.drawImage(folha, sx, sy, w, h, ox, oy, w, h)
  g.restore()
}

/** Centraliza em x e apoia a base do quadro em y. */
export function noChao(g: Pincel, nome: string, x: number, y: number, espelhar = false): void {
  const q = QUADROS[nome]
  if (q) desenhar(g, nome, x - q[6] / 2, y - q[7], espelhar)
}
export function noMeio(g: Pincel, nome: string, x: number, y: number, espelhar = false): void {
  const q = QUADROS[nome]
  if (q) desenhar(g, nome, x - q[6] / 2, y - q[7] / 2, espelhar)
}

/** Quadro solto, numa tela do tamanho original. Não serve pra quem passa da borda. */
export function quadroSolto(nome: string): Tela {
  let t = derivados.get(nome)
  if (t) return t
  const [, , , , , , fw, fh] = QUADROS[nome]
  const [c, g] = novaTela(fw, fh)
  desenhar(g, nome, 0, 0)
  t = c
  derivados.set(nome, t)
  return t
}

/** O prato feito com o legume pedido. Berinjela e abobrinha têm desenho próprio, os outros saem da tinta. */
export function pratoDe(nome: string, quem: Legume): Tela {
  const proprio = quem.id === 'berinjela' ? nome : `${nome}_${quem.id}`
  if (QUADROS[proprio]) return quadroSolto(proprio)
  const chave = `${nome}|${quem.id}`
  let t = derivados.get(chave)
  if (t) return t
  const origem = quadroSolto(nome)
  const [c, g] = novaTela(origem.width, origem.height)
  g.drawImage(origem, 0, 0)
  tingirTela(c, g, quem)
  t = c
  derivados.set(chave, t)
  return t
}

/** O mesmo quadro, no mesmo lugar, preenchido de uma cor só: clarão de golpe, contorno, luz apagada. */
export function chapado(g: Pincel, nome: string, cor: string, x: number, y: number): void {
  const [sx, sy, w, h, ox, oy] = QUADROS[nome]
  const chave = `${nome}|${cor}`
  let t = derivados.get(chave)
  if (!t) {
    const [c, p] = novaTela(w, h)
    p.drawImage(folha, sx, sy, w, h, 0, 0, w, h)
    p.globalCompositeOperation = 'source-in'
    p.fillStyle = cor
    p.fillRect(0, 0, w, h)
    t = c
    derivados.set(chave, t)
  }
  g.drawImage(t, Math.round(x) + ox, Math.round(y) + oy)
}
