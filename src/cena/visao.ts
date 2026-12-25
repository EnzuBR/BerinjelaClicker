// O que cada quadro precisa saber pra se desenhar.
import type { Jogo } from '../jogo/motor'
import type { Pincel } from './atlas'
import type { Particulas } from './particulas'
import type { Caixa } from './placas'

export interface Visao {
  /** já transladado: x = 0 é o meio do palco, y vai de 0 a 180 (chão dos personagens em 156) */
  g: Pincel
  /** meia largura visível, em pixels lógicos */
  hw: number
  /** primeira linha visível (o palco é alinhado por baixo) */
  topo: number
  /** daqui pra baixo não tem placar nem missão (na tela estreita eles tomam a largura toda) nem barra de briga */
  livre: number
  /** até onde desce o cartão da missão, no canto direito */
  cartao: number
  /** o que tem letra no cenário da briga */
  placas: Caixa[]
  t: number
  dt: number
  jogo: Jogo
  part: Particulas
  /** quem pediu menos movimento */
  calmo: boolean
  /** a última coisa que a pessoa usou foi o teclado */
  tecla: boolean
  /** o dia no relógio da pessoa */
  hoje: Date
  /** a fazenda está no escuro, na noite da virada */
  escuro: boolean
}

/** Matriz de Bayer 4x4, em 0..1: serve pra todo pontilhado. */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16)
