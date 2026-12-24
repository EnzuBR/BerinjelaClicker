// Mede uma tela em pixels inteiros do aparelho e monta o cenário no tamanho dela.
// Convenção de todas as cenas: x = 0 é o meio, y vai de 0 a 180 e o chão dos personagens é 156.
import { atoDaRegiao } from '../dados/regioes'
import { ehSegunda } from '../dados/segunda'
import type { Estado } from '../jogo/estado'
import { cenario, novaTela, type Pincel, type Tela } from './atlas'

export const ALTURA_CENA = 180

/** palco em cima e banca embaixo: a mesma condição do palco.css */
export const emPe = matchMedia('(max-width: 899px) and (orientation: portrait), (max-width: 799px) and (min-height: 521px)')

export interface Medida {
  w: number
  h: number
  /** quantos pixels de CSS tem um pixel do jogo */
  px: number
  mudou: boolean
}

/** Ajusta o canvas ao pai. `minW` e `minH` são o pedaço da cena que tem que caber na largura do pai e em `altura`. */
export function medirTela(tela: HTMLCanvasElement, minW: number, minH: number, altura?: number): Medida {
  const pai = tela.parentElement!
  const dpr = window.devicePixelRatio || 1
  const W = Math.max(1, Math.round(pai.clientWidth * dpr))
  const H = Math.max(1, Math.round(pai.clientHeight * dpr))
  const s = Math.max(1, Math.floor(Math.min(W / minW, (altura ? altura * dpr : H) / minH)))
  const w = Math.ceil(W / s)
  const h = Math.ceil(H / s)
  const mudou = w !== tela.width || h !== tela.height
  if (mudou) {
    tela.width = w
    tela.height = h
  }
  tela.style.width = `${(w * s) / dpr}px`
  tela.style.height = `${(h * s) / dpr}px`
  return { w, h, px: s / dpr, mudou }
}

/** Coloca a origem no meio da base, com a altura da cena alinhada por baixo. */
export function mirar(g: Pincel, w: number, h: number, dx = 0, dy = 0): void {
  g.setTransform(1, 0, 0, 1, Math.floor(w / 2) + dx, h - ALTURA_CENA + dy)
}

/** Cor que domina a primeira linha do cenário, ou nada se ela tem desenho. Serve pra continuar o céu sem esticar estrela. */
const topos = new WeakMap<Tela, string | null>()
function corDoTopo(c: Tela): string | null {
  const ja = topos.get(c)
  if (ja !== undefined) return ja
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, 1).data
  const conta = new Map<string, number>()
  for (let i = 0; i < d.length; i += 4) {
    const cor = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`
    conta.set(cor, (conta.get(cor) ?? 0) + 1)
  }
  const [cor, n] = [...conta].sort((a, b) => b[1] - a[1])[0]
  const lisa = n > c.width * 0.85 ? cor : null
  topos.set(c, lisa)
  return lisa
}

/** Altura do pedaço de chão que se repete quando a cena precisa de mais chão. */
const SULCO = 15

/** até onde vai o céu das fazendas de dia */
const HORIZONTE = 88
/** Apaga o sol de um cenário pronto: céu quase preto, com estrela onde não tem nuvem, e o chão só mais escuro. */
function anoitecer(t: Tela, g: Pincel, y: number): void {
  const ceu = Math.max(0, y + HORIZONTE)
  g.globalCompositeOperation = 'multiply'
  g.fillStyle = '#343a80'
  g.fillRect(0, 0, t.width, ceu)
  g.fillStyle = '#6468ac'
  g.fillRect(0, ceu, t.width, t.height - ceu)
  // o laranja do fim da tarde vira lama quando escurece: um pouco de azul por cima resolve
  g.globalCompositeOperation = 'screen'
  g.fillStyle = '#0a0e34'
  g.fillRect(0, 0, t.width, ceu)
  g.globalCompositeOperation = 'source-over'
  if (!ceu) return
  const d = g.getImageData(0, 0, t.width, ceu).data
  for (let i = 0; i < (t.width * ceu) / 130; i++) {
    const [a, b] = [Math.sin(i * 91.7 + 3) * 9173.31, Math.sin(i * 47.3 + 8) * 6151.7].map((v) => v - Math.floor(v))
    const [sx, sy] = [Math.floor(a * t.width), Math.floor(b * b * ceu)]
    if (d[(sy * t.width + sx) * 4] > 44) continue
    g.fillStyle = i % 3 ? '#8f94d8' : '#fff6d8'
    g.fillRect(sx, sy, 1, 1)
  }
}

/** O que tem coisa escrita perto da beirada, no desenho original: x, y, largura e altura. */
const ESCRITOS: Record<string, [number, number, number, number][]> = {
  feira: [[38, 108, 37, 16], [248, 108, 37, 16]],
  boteco: [[41, 23, 38, 22], [246, 18, 30, 40]],
  estudio: [[244, 26, 40, 12]],
  fazenda_3b: [[157, 52, 13, 13]],
}

/** O fundo da horta no ponto da história em que a pessoa está. Do Brasil em diante, a segunda revolução tem os dela. */
export function fundoDaHorta({ ciclo, regioes }: Estado): string {
  const ato = atoDaRegiao(regioes)
  return `fazenda_${ato}${ato > 1 && ehSegunda(ciclo) ? 'b' : ''}`
}

/**
 * O cenário continua em espelho nas telas largas e estica o céu nas telas altas.
 * `folga` sobe a cena e completa com chão embaixo.
 */
export function montarFundo(nome: string, w: number, h: number, folga = 0, escuro = false): Tela {
  const c = cenario(nome)
  const [t, g] = novaTela(w, h)
  const x = Math.floor(w / 2) - c.width / 2
  const y = h - ALTURA_CENA - folga
  // uma cópia no meio e quantas couberem pros lados, uma sim, uma não, em espelho
  const lados = Math.max(0, Math.ceil((x + 1) / c.width))
  for (let i = -lados; i <= lados; i++) {
    const esquerda = x + i * c.width
    if (i % 2 === 0) {
      g.drawImage(c, esquerda, y)
      continue
    }
    g.save()
    g.scale(-1, 1)
    g.drawImage(c, -esquerda - c.width, y)
    g.restore()
    // letra ao contrário entrega o truque: ela é pintada de novo, do lado certo
    for (const [ex, ey, ew, eh] of ESCRITOS[nome] ?? []) g.drawImage(c, ex, ey, ew, eh, esquerda + c.width - ex - ew, y + ey, ew, eh)
  }
  if (y > 0) {
    const cor = corDoTopo(c)
    if (cor) {
      g.fillStyle = cor
      g.fillRect(0, 0, w, y)
    } else g.drawImage(t, 0, y, w, 1, 0, 0, w, y)
  }
  for (let yy = h - folga; yy < h; yy += SULCO) g.drawImage(t, 0, h - folga - SULCO, w, SULCO, 0, yy, w, SULCO)
  if (escuro) anoitecer(t, g, y)
  return t
}
