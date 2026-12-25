// Texto em pixel dentro do canvas: Tiny5 em 8px, sem suavização, com contorno.
import { novaTela, type Pincel, type Tela } from './atlas'

const guardados = new Map<string, Tela>()

/** A letra do título, pra palavra que vale a tela inteira. */
export const GRANDE = { familia: 'Jersey 10', corpo: 20, altura: 15 } as const

interface Estilo {
  cor?: string
  contorno?: string | null
  familia?: 'Tiny5' | 'Jersey 10'
  /** tamanho da letra: múltiplo de 8 na Tiny5, de 10 na Jersey */
  corpo?: number
  /** da primeira linha até embaixo do pé da letra */
  altura?: number
  /** letra em cima de uma tarja da cor do contorno: num mundo de poucas cores o contorno sozinho não separa o número do fundo */
  placa?: boolean
}

/** Com cinco pixels de altura o 4 da Tiny5 parece um A, o 8 some dentro do contorno, o 9 vira 3 e o x vira n. Estes são da casa. */
const ALGARISMOS: Record<string, string[]> = {
  4: ['#.#', '#.#', '###', '..#', '..#'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '##.'], x: ['...', '...', '#.#', '.#.', '#.#'],
}

/** O navegador suaviza e encavala letra pequena. A letra sai gigante e só o meio de cada pixel é lido. */
const LUPA = 4
let quadroNegro: Pincel | null = null
const aLousa = (): Pincel => (quadroNegro ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!)

/** Até que pixel do letreiro vai um pedaço da frase, na letra miúda. */
export function ateOnde(s: string): number {
  const lousa = aLousa()
  lousa.font = `${8 * LUPA}px "Tiny5"`
  return 1 + Math.ceil(lousa.measureText(s).width / LUPA)
}

function render(s: string, { cor = '#ffffff', contorno = '#231c35', corpo = 8, familia = 'Tiny5', altura = 9, placa = false }: Estilo): Tela {
  const lousa = aLousa()
  const fonte = `${corpo * LUPA}px "${familia}"`
  lousa.font = fonte
  const w = Math.ceil(lousa.measureText(s).width / LUPA) + 3
  const h = altura + 3
  lousa.canvas.width = w * LUPA
  lousa.canvas.height = h * LUPA
  lousa.font = fonte
  lousa.textBaseline = 'alphabetic'
  lousa.fillStyle = '#fff'
  lousa.fillText(s, LUPA, (altura - 1) * LUPA)
  const grande = lousa.getImageData(0, 0, w * LUPA, h * LUPA).data
  const [m, gm] = novaTela(w, h)
  gm.fillStyle = '#fff'
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (grande[((y + 0.5) * LUPA * w + x + 0.5) * LUPA * 4 + 3] > 127) gm.fillRect(x, y, 1, 1)
  if (familia === 'Tiny5' && corpo === 8) [...s].forEach((c, i) => {
    const x0 = 1 + Math.round(lousa.measureText(s.slice(0, i)).width / LUPA)
    ALGARISMOS[c]?.forEach((linha, y) => {
      gm.clearRect(x0, altura - 6 + y, 3, 1)
      for (let x = 0; x < 3; x++) if (linha[x] === '#') gm.fillRect(x0 + x, altura - 6 + y, 1, 1)
    })
  })
  gm.globalCompositeOperation = 'source-in'
  const pintar = (c: string): void => {
    gm.fillStyle = c
    gm.fillRect(0, 0, w, h)
  }
  const [t, g] = novaTela(w, h)
  if (contorno && placa) {
    g.fillStyle = contorno
    g.fillRect(1, 1, w - 2, h - 2)
    g.fillRect(0, 2, w, h - 4)
  } else if (contorno) {
    pintar(contorno)
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [0, 2]]) g.drawImage(m, dx, dy)
  }
  pintar(cor)
  g.drawImage(m, 0, 0)
  return t
}

export function letreiro(s: string, estilo: Estilo = {}): Tela {
  const chave = `${s}|${estilo.cor}|${estilo.contorno}|${estilo.familia}|${estilo.corpo}|${estilo.placa}`
  let t = guardados.get(chave)
  if (t) return t
  if (guardados.size > 260) guardados.clear() // números de dano são quase infinitos
  t = render(s, estilo)
  guardados.set(chave, t)
  return t
}

/** Escreve centralizado em x, com o topo em y. */
export function escrever(g: Pincel, s: string, x: number, y: number, estilo?: Estilo, alfa = 1): void {
  const t = letreiro(s, estilo)
  if (alfa < 1) g.globalAlpha = alfa
  g.drawImage(t, Math.round(x - t.width / 2), Math.round(y))
  if (alfa < 1) g.globalAlpha = 1
}
