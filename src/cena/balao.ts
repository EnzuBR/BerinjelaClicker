// Balão de fala em pixel, com quebra de linha.
import { novaTela, type Pincel, type Tela } from './atlas'
import type { Caixa } from './placas'
import { ateOnde, letreiro } from './texto'

const prontos = new Map<string, Balao>()

function cortar(s: string, max: number): string[] {
  const linhas: string[] = []
  let atual = ''
  for (const p of s.split(' ')) {
    const tenta = atual ? `${atual} ${p}` : p
    if (atual && ateOnde(tenta) > max) {
      linhas.push(atual)
      atual = p
    } else atual = tenta
  }
  linhas.push(atual)
  return linhas
}
/** Aperta enquanto couber no mesmo número de linhas, pra não sobrar uma palavra sozinha embaixo. */
function quebrar(s: string, max: number): string[] {
  let linhas = cortar(s, max)
  for (let m = max - 4; linhas.length > 1 && m > 24; m -= 4) {
    const menos = cortar(s, m)
    if (menos.length > linhas.length) break
    linhas = menos
  }
  return linhas
}

interface Linha {
  texto: string
  tela: Tela
  x: number
  y: number
}
interface Balao {
  /** a caixa, sem nada escrito */
  tela: Tela
  x: number
  linhas: Linha[]
}

/** o quanto a plaquinha do nome sobe além da caixa */
const PLACA = 8
/** o canto da setinha */
const SETA = 8
/** quanto do balão fica pra trás de quem fala, quando ele abre todo pra frente */
const ATRAS = 14

function montar(s: string, max: number, x: number, hw: number, nome?: string, aviso = false, abre = false): Balao {
  const textos = quebrar(s, max)
  const [papel, tinta] = aviso ? ['#ffe14d', '#b8152f'] : ['#ffffff', '#231c35']
  const linhas = textos.map((l) => letreiro(l, { cor: tinta, contorno: null }))
  const placa = nome ? letreiro(nome, { cor: '#b8152f', contorno: null }) : null
  const texto = Math.max(...linhas.map((l) => l.width), placa ? placa.width : 0) + 7
  const w = texto + (nome === undefined ? 0 : SETA)
  const h = linhas.length * 9 + 6
  const sobe = placa ? PLACA : 0
  const bx = Math.max(-hw + 2, Math.min(hw - 2 - w, Math.round(x - (abre ? Math.min(ATRAS, w / 2) : w / 2))))
  const [t, g] = novaTela(w, sobe + h + 4)
  g.translate(0, sobe)
  g.fillStyle = '#231c35'
  g.fillRect(1, 0, w - 2, h)
  g.fillRect(0, 1, w, h - 2)
  g.fillStyle = papel
  g.fillRect(1, 1, w - 2, h - 2)
  // rabinho: fica embaixo de quem fala, mesmo com o balão empurrado pela beirada
  const m = Math.max(6, Math.min(w - 6, Math.round(x - bx)))
  g.fillStyle = '#231c35'
  g.fillRect(m - 3, h - 1, 6, 2)
  g.fillRect(m - 2, h + 1, 4, 1)
  g.fillRect(m - 1, h + 2, 2, 1)
  g.fillStyle = papel
  g.fillRect(m - 2, h - 2, 4, 2)
  g.fillRect(m - 1, h, 2, 1)
  if (placa) {
    g.fillStyle = '#231c35'
    g.fillRect(4, -PLACA, placa.width + 4, PLACA + 2)
    g.fillStyle = '#ffe14d'
    g.fillRect(5, 1 - PLACA, placa.width + 2, PLACA)
    g.drawImage(placa, 7, -PLACA - 1)
  }
  return { tela: t, x: bx, linhas: linhas.map((tela, i) => ({ tela, texto: textos[i], x: Math.floor((texto - tela.width) / 2) + 1, y: sobe + 2 + i * 9 })) }
}

/** Quem conversa fala aos poucos, com uma setinha no canto. Quem só passou pela horta diz tudo de uma vez. */
interface Conversa {
  /** quantas letras já saíram */
  letras?: number
  /** vazio: já dá pra ver quem é */
  nome?: string
  /** a setinha de que dá pra seguir, em 0 ou 1 pixel mais embaixo */
  seta?: number
  /** ninguém está falando: é o mesmo "!" amarelo das abas */
  aviso?: boolean
  /** cabendo, ele abre pra direita, e o que está do outro lado de quem fala continua à vista */
  abre?: boolean
}

/** Balão com o rabinho apontando pra (x, y), sem sair das bordas. Devolve o lugar que ele tomou. */
export function balao(g: Pincel, s: string, x: number, y: number, hw: number, topo: number, largura = 104, { letras = Infinity, nome, seta, aviso, abre }: Conversa = {}): Caixa {
  const max = Math.min(largura, hw * 1.55)
  const chave = `${s}|${max}|${x}|${hw}|${nome}|${aviso}|${abre}`
  let b = prontos.get(chave)
  if (!b) {
    if (prontos.size > 40) prontos.clear()
    b = montar(s, max, x, hw, nome, aviso, abre)
    prontos.set(chave, b)
  }
  const { tela, linhas } = b
  const by = Math.max(topo + 1, Math.round(y - tela.height))
  g.drawImage(tela, b.x, by)
  let falta = letras
  for (const l of linhas) {
    if (falta <= 0) break
    const w = falta >= l.texto.length ? l.tela.width : Math.min(l.tela.width, ateOnde(l.texto.slice(0, falta)))
    g.drawImage(l.tela, 0, 0, w, l.tela.height, b.x + l.x, by + l.y, w, l.tela.height)
    falta -= l.texto.length + 1
  }
  if (seta !== undefined) {
    g.fillStyle = '#231c35'
    for (let i = 0; i < 3; i++) g.fillRect(b.x + tela.width - 9 + i, by + tela.height - 9 + seta + i, 5 - i * 2, 1)
  }
  return { x0: b.x, x1: b.x + tela.width, y0: by, y1: by + tela.height }
}
