// As ilustrações da abertura e do final. Cada uma é uma função que pinta um quadro no tempo.
import { LEGUMES, legumeDoCiclo, type Legume } from '../dados/legumes'
import type { Rosto } from '../dados/regioes'
import { desenhar, noChao, noMeio, novaTela, pratoDe, type Pincel, type Tela } from './atlas'
import { sombra } from './fazenda'
import { heroi, LADO, MEIO, PE } from './heroi'
import { montarFundo } from './janela'
import { globo, RAIO_GLOBO } from './mapa'
import { BAYER } from './visao'

export interface Folha {
  /** já com a origem no meio da base */
  g: Pincel
  hw: number
  topo: number
  w: number
  h: number
  /** segundos desde que esta ilustração entrou */
  t: number
  ciclo: number
  skin: string
  calmo: boolean
}
export type Ilustracao = (f: Folha) => void

const TINTA = '#231c35'

let fundoPronto: { chave: string; tela: Tela } | null = null
function fundo(f: Folha, nome: string): void {
  const chave = `${nome}|${f.w}|${f.h}|${f.ciclo}`
  if (fundoPronto?.chave !== chave) fundoPronto = { chave, tela: montarFundo(nome, f.w, f.h) }
  f.g.drawImage(fundoPronto.tela, -Math.floor(f.w / 2), f.topo)
}
function encher(f: Folha, cor: string): void {
  f.g.fillStyle = cor
  f.g.fillRect(-f.hw - 2, f.topo, f.w + 4, f.h)
}

/** Facho de luz pontilhado, abrindo pra baixo. */
function facho(g: Pincel, x: number, y0: number, y1: number, m0: number, m1: number, cor: string, forca: number): void {
  g.fillStyle = cor
  for (let y = Math.floor(y0); y < y1; y++) {
    const m = m0 + ((m1 - m0) * (y - y0)) / (y1 - y0)
    for (let px = Math.ceil(x - m); px < x + m; px++) {
      if (forca > BAYER[(((y % 4) + 4) % 4) * 4 + (((px % 4) + 4) % 4)]) g.fillRect(px, y, 1, 1)
    }
  }
}

/** Põe o prato na mesa, com a base em y. */
function servir(g: Pincel, nome: string, quem: Legume, x: number, y: number): void {
  const t = pratoDe(nome, quem)
  g.drawImage(t, Math.round(x - t.width / 2), Math.round(y - t.height))
}

/** Queda com um quique no fim, de 0 a 1. */
const quique = (k: number): number => {
  if (k >= 1) return 1
  if (k < 0.6) return (k / 0.6) ** 2
  const j = (k - 0.6) / 0.4
  return 1 - 0.18 * Math.sin(Math.PI * j)
}

// ------------------------------------------------------------------ abertura
const PRATOS = ['prato_lasanha', 'prato_grelhada', 'prato_pasta', 'prato_recheada']

export const pratos: Ilustracao = (f) => {
  const { g, t, topo } = f
  encher(f, '#160e24')
  // em fila, o facho das pontas vai até 123 do meio
  const largo = f.hw >= 123
  // em tela baixa os de cima parariam atrás do "Pular"
  const desce = Math.max(0, Math.min(28, topo - 32))
  const lugares = largo ? [[-96, 118], [-32, 118], [32, 118], [96, 118]] : [[-30, 74 + desce], [30, 74 + desce], [-30, 128 + desce], [30, 128 + desce]]
  const chegada = (i: number): number => (f.calmo ? 1 : Math.max(0, Math.min(1, (t - 0.35 - i * 0.45) / 0.5)))
  // toda luz antes de todo prato, senão o facho da fila de baixo risca os de cima
  lugares.forEach(([x, y], i) => { if (chegada(i)) facho(g, x, topo, y + 12, 7, 27, '#ffe9a8', 0.16) })
  lugares.forEach(([x, y], i) => {
    const k = chegada(i)
    if (!k) return
    g.fillStyle = '#3a2a4e'
    g.fillRect(x - 26, y + 12, 52, 3)
    g.fillRect(x - 22, y + 15, 44, 1)
    servir(g, PRATOS[i], legumeDoCiclo(f.ciclo), x, y + 14 - Math.round((1 - quique(k)) * 70))
    // vapor
    if (k >= 1 && !f.calmo) for (let j = 0; j < 3; j++) {
      const s = (t * 0.5 + j / 3 + i * 0.21) % 1
      g.fillStyle = `rgba(255,255,255,${0.32 * (1 - s)})`
      g.fillRect(Math.round(x - 8 + j * 8 + Math.sin(s * 7 + j) * 2), Math.round(y - 15 - s * 18), 1, 3)
    }
  })
}

export const cansada: Ilustracao = (f) => {
  const { g, t } = f
  // por dentro da geladeira
  encher(f, '#cfe4ee')
  g.fillStyle = '#e6f3f8'
  g.fillRect(-f.hw - 2, f.topo, f.w + 4, Math.max(0, 28 - f.topo))
  for (const y of [28, 82]) {
    g.fillStyle = '#ffffff'
    g.fillRect(-f.hw - 2, y, f.w + 4, 3)
    g.fillStyle = '#8fb6c8'
    g.fillRect(-f.hw - 2, y + 3, f.w + 4, 2)
  }
  facho(g, 0, 31, 82, 60, 76, '#ffffff', 0.35)
  noChao(g, 'inimigo_copo', -46, 83)
  noChao(g, 'inimigo_refri', 48, 83)
  noChao(g, 'c_mudinha', 0, 83)
  // a gaveta de legumes: os outros dormem, uma não
  g.fillStyle = '#a9cadb'
  g.fillRect(-f.hw - 2, 100, f.w + 4, 80)
  g.fillStyle = '#bcd8e5'
  g.fillRect(-f.hw - 2, 100, f.w + 4, 4)
  const eu = legumeDoCiclo(f.ciclo)
  const outros = LEGUMES.filter((l) => l.id !== eu.id)
  outros.forEach((l, i) => {
    const x = [-44, 44, -84, 84][i]
    desenhar(g, `corpo_${l.corpo}_parado`, x - MEIO, 158 - PE)
    desenhar(g, 'rosto_dormindo', x - MEIO, 158 - PE)
    if (!f.calmo) {
      const z = (t * 0.45 + i * 0.3) % 1
      noMeio(g, 'p_z', x + 12 + z * 6, 122 - z * 14)
    }
  })
  const virou = f.calmo || t > 1.5
  const rosto: Rosto = virou ? 'brava' : t > 0.9 ? 'neutra' : 'dormindo'
  const treme = virou && !f.calmo && t < 2.6 ? (Math.floor(t * 24) % 2 ? 1 : -1) : 0
  sombra(g, 0, 159, 24)
  g.drawImage(heroi({ skin: 'beri', ciclo: f.ciclo, rosto, parado: !virou }), -MEIO + treme, 158 - PE)
  if (virou && (f.calmo || Math.floor(t * 4) % 4 !== 3)) noMeio(g, 'i_alerta', 0, 106 - (f.calmo ? 0 : Math.floor(t * 4) % 2))
  // o vidro da gaveta
  g.fillStyle = 'rgba(255,255,255,.30)'
  g.fillRect(-f.hw - 2, 166, f.w + 4, 14)
  g.fillStyle = '#ffffff'
  g.fillRect(-f.hw - 2, 164, f.w + 4, 2)
  g.fillRect(-16, 169, 32, 3)
  g.fillStyle = 'rgba(255,255,255,.45)'
  for (const x of [-52, 28, 92]) for (let i = 0; i < 26; i++) g.fillRect(x + i, 160 - i * 2, 4, 2)
}

function estrelas(f: Folha, apagadas = 0): void {
  const { g, t } = f
  for (let i = 0; i < 90; i++) {
    const s = Math.sin(i * 91.7 + 3) * 43758.5453
    const fr = s - Math.floor(s)
    const s2 = Math.sin(i * 17.3 + 9) * 23421.631
    const fr2 = s2 - Math.floor(s2)
    if (fr2 < apagadas) continue
    g.fillStyle = !f.calmo && Math.floor(t * 1.4 + i) % 8 === 0 ? '#ffffff' : i % 3 ? '#5a4f98' : '#b9b0ea'
    g.fillRect(Math.round(fr * f.w - f.hw), Math.round(f.topo + ((fr * 7919) % 1) * f.h), 1, 1)
  }
}

export const planeta: Ilustracao = (f) => {
  const { g, t } = f
  encher(f, '#0d0b26')
  estrelas(f)
  const k = f.calmo ? 0.6 : Math.max(0, Math.min(1, (t - 1) / 3.2))
  // aos poucos ela mancha tudo: aqui o mapa inteiro serve de uma região só
  const im = globo(f.calmo ? -50 : -60 + t * 26, 0, undefined, 0)
  // em tela baixa o globo desce um pouco, senão corta a cabeça de quem está em cima dele
  const cy = Math.max(122, f.topo + 88)
  g.drawImage(im, -RAIO_GLOBO - 3, cy - RAIO_GLOBO - 3)
  if (k > 0) g.drawImage(manchado(f, k), -RAIO_GLOBO - 3, cy - RAIO_GLOBO - 3)
  const pulo = f.calmo ? 0 : Math.round(Math.abs(Math.sin(t * 5)) * 4)
  g.drawImage(heroi({ skin: 'beri', ciclo: f.ciclo, rosto: k > 0.25 ? 'malvada' : 'brava' }), -MEIO, cy - RAIO_GLOBO + 3 - PE - pulo)
}

/** Recorta o globo já tomado de cima pra baixo, com a borda pontilhada. */
let recorte: Tela | null = null
function manchado(f: Folha, k: number): Tela {
  recorte ??= novaTela(RAIO_GLOBO * 2 + 6, RAIO_GLOBO * 2 + 6)[0]
  const g = recorte.getContext('2d')!
  g.globalCompositeOperation = 'source-over'
  g.clearRect(0, 0, recorte.width, recorte.height)
  const lado = recorte.width
  const y0 = k * (lado + 12)
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x += 1) if (y + BAYER[(y % 4) * 4 + (x % 4)] * 12 + Math.sin(x * 0.21) * 4 < y0) g.fillRect(x, y, 1, 1)
  g.globalCompositeOperation = 'source-in'
  g.drawImage(globo(f.calmo ? -50 : -60 + f.t * 26, 4), 0, 0)
  return recorte
}

// ------------------------------------------------------------------ final
export const mundoTomado: Ilustracao = (f) => {
  const { g, t } = f
  encher(f, '#0d0b26')
  estrelas(f, Math.min(0.92, t / 6))
  const cy = Math.max(92, f.topo + 58)
  g.drawImage(globo(-50 + t * 16, 4, undefined, Math.min(1, t / 5) * 1.05), -RAIO_GLOBO - 3, cy - RAIO_GLOBO - 3)
}

const ALTURA_MESA = 111

/** `vazio`: ela foi jantar em outro lugar, e na cadeira ficou o que a Dona Neide tricotou. */
function jantar(f: Folha, rosto: Rosto, olhando: boolean, vazio = false): void {
  const { g, t } = f
  fundo(f, 'jantar')
  // a mesa cobre do meio pra baixo
  g.save()
  g.beginPath()
  g.rect(-f.hw - 2, f.topo, f.w + 4, ALTURA_MESA - f.topo)
  g.clip()
  noChao(g, vazio ? 'cadeira_cachecol' : 'cadeira', 0, 118)
  if (!vazio) {
    const mastiga = !f.calmo && rosto === 'contente' && Math.floor(t * 4) % 2 ? 1 : 0
    g.drawImage(heroi({ skin: 'imperatriz', ciclo: f.ciclo, rosto }), -MEIO, 122 - PE + mastiga, LADO, LADO - mastiga)
  }
  g.restore()
  const x = 0
  const y = 137
  sombra(g, x, y, 44)
  servir(g, 'prato_lasanha', legumeDoCiclo(f.ciclo + 1), x, y)
  if (olhando) olhos(g, x, y - 13, t, f.calmo)
}

/** Dois olhos abrindo no meio do prato. */
function olhos(g: Pincel, x: number, y: number, t: number, calmo: boolean): void {
  if (!calmo && t < 1.6) return
  const pisca = !calmo && Math.floor(t * 8) % 19 === 0
  for (const dx of [-7, 3]) {
    g.fillStyle = TINTA
    g.fillRect(x + dx - 1, y - 1, 6, pisca ? 3 : 6)
    if (pisca) continue
    g.fillStyle = '#ffffff'
    g.fillRect(x + dx, y, 4, 4)
    g.fillStyle = TINTA
    const olha = calmo ? 1 : Math.sin(t * 0.9) > 0.2 ? 1 : 0
    g.fillRect(x + dx + 1, y + (olha ? 0 : 1), 2, 2)
  }
}

export const jantarSentada: Ilustracao = (f) => jantar(f, 'neutra', false)
export const jantarComendo: Ilustracao = (f) => jantar(f, 'contente', false)
export const jantarOlhada: Ilustracao = (f) => jantar(f, 'contente', true)
export const jantarVazio: Ilustracao = (f) => jantar(f, 'neutra', true, true)

export const mesaPosta: Ilustracao = (f) => {
  const { g, t } = f
  fundo(f, 'ultima_cozinha')
  const y = 156
  const respira = (n: number): number => (!f.calmo && Math.sin(t * 2 + n) > 0 ? 1 : 0)
  sombra(g, -36, y + 1, 24)
  g.drawImage(heroi({ skin: f.skin, ciclo: f.ciclo, rosto: Math.floor(t / 2.4) % 2 ? 'contente' : 'feliz', parado: true, virado: true }), -36 - MEIO, y - PE + respira(0), LADO, LADO - respira(0))
  sombra(g, 36, y + 1, 40)
  noChao(g, 'neide_velha', 36, y + 3 - respira(2))
  // a mesa entre as duas
  g.fillStyle = TINTA
  g.fillRect(-20, 144, 40, 5)
  g.fillRect(-16, 148, 5, 18)
  g.fillRect(11, 148, 5, 18)
  g.fillStyle = '#c98a5c'
  g.fillRect(-19, 145, 38, 3)
  g.fillStyle = '#8a5742'
  g.fillRect(-15, 149, 3, 16)
  g.fillRect(12, 149, 3, 16)
  servir(g, 'prato_lasanha', legumeDoCiclo(f.ciclo + 1), 0, 147)
  if (!f.calmo) for (let j = 0; j < 3; j++) {
    const s = (t * 0.4 + j / 3) % 1
    g.fillStyle = `rgba(255,255,255,${0.34 * (1 - s)})`
    g.fillRect(Math.round(-8 + j * 8 + Math.sin(s * 7 + j) * 2), Math.round(118 - s * 20), 1, 3)
  }
}
