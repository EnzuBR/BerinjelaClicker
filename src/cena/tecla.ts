// A tecla que faz aquilo, desenhada do lado do que é pra acertar. Só quem está no teclado vê.
import type { Pincel } from './atlas'
import { letreiro } from './texto'

/** Centralizada em (x, y). */
export function tecla(g: Pincel, qual: string, x: number, y: number): void {
  const letra = letreiro(qual, { cor: '#231c35', contorno: null })
  // o letreiro sai com um pixel de folga na esquerda e dois na direita
  const w = letra.width + 4
  const [px, py] = [Math.round(x - w / 2), Math.round(y - 6)]
  const faixa = (cor: string, dx: number, dy: number, fw: number, fh: number): void => { g.fillStyle = cor; g.fillRect(px + dx, py + dy, fw, fh) }
  faixa('#231c35', 1, 0, w - 2, 12)
  faixa('#231c35', 0, 1, w, 10)
  faixa('#ffffff', 1, 1, w - 2, 8)
  faixa('#b3abc6', 1, 9, w - 2, 2)
  g.drawImage(letra, px + 3, py - 1)
}
