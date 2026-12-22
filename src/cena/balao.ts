// Balão de fala em pixel, com quebra de linha.
import { novaTela, type Pincel, type Tela } from './atlas'
import { letreiro } from './texto'

const prontos = new Map<string, Tela>()

function quebrar(s: string, max: number): string[] {
  const linhas: string[] = []
  let atual = ''
  for (const p of s.split(' ')) {
    const tenta = atual ? `${atual} ${p}` : p
    if (atual && letreiro(tenta, { contorno: null }).width > max) {
      linhas.push(atual)
      atual = p
    } else atual = tenta
  }
  linhas.push(atual)
  return linhas
}

function montar(s: string, max: number): Tela {
  const linhas = quebrar(s, max).map((l) => letreiro(l, { cor: '#231c35', contorno: null }))
  const w = Math.max(...linhas.map((l) => l.width)) + 7
  const h = linhas.length * 9 + 6
  const [t, g] = novaTela(w, h + 4)
  g.fillStyle = '#231c35'
  g.fillRect(1, 0, w - 2, h)
  g.fillRect(0, 1, w, h - 2)
  g.fillStyle = '#ffffff'
  g.fillRect(1, 1, w - 2, h - 2)
  // rabinho
  const m = Math.floor(w / 2)
  g.fillStyle = '#231c35'
  g.fillRect(m - 3, h - 1, 6, 2)
  g.fillRect(m - 2, h + 1, 4, 1)
  g.fillRect(m - 1, h + 2, 2, 1)
  g.fillStyle = '#ffffff'
  g.fillRect(m - 2, h - 2, 4, 2)
  g.fillRect(m - 1, h, 2, 1)
  linhas.forEach((l, i) => g.drawImage(l, Math.floor((w - l.width) / 2) + 1, 2 + i * 9))
  return t
}

/** Balão com o rabinho apontando pra (x, y), sem sair das bordas. */
export function balao(g: Pincel, s: string, x: number, y: number, hw: number, topo: number): void {
  const max = Math.min(104, hw * 1.55)
  const chave = `${s}|${max}`
  let t = prontos.get(chave)
  if (!t) {
    if (prontos.size > 40) prontos.clear()
    t = montar(s, max)
    prontos.set(chave, t)
  }
  const bx = Math.max(-hw + 2, Math.min(hw - 2 - t.width, Math.round(x - t.width / 2)))
  g.drawImage(t, bx, Math.max(topo + 1, Math.round(y - t.height)))
}
