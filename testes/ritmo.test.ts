// O jogo tem hora: a campanha dura uma tarde comprida, e sempre tem o que comprar.
import { describe, expect, it } from 'vitest'
import { replantar, sementesDoReplantio } from '../src/jogo/campanha'
import { simularCampanha } from '../src/jogo/robo'

const HORA = 3600

describe('ritmo da campanha', () => {
  const partidas = [7, 21, 99].map((semente) => simularCampanha({ semente }))

  it('a história dura entre quatro horas e meia e oito horas', () => {
    for (const p of partidas) {
      expect(p.estado.regioes).toBe(12)
      expect(p.estado.tempoCiclo).toBeGreaterThan(4.5 * HORA)
      expect(p.estado.tempoCiclo).toBeLessThan(8 * HORA)
    }
  })
  it('o primeiro chefe cai antes de esfriar', () => {
    for (const p of partidas) expect(p.regioes[0].tempo).toBeLessThan(10 * 60)
  })
  it('ninguém fica olhando pra tela sem ter o que comprar', () => {
    for (const p of partidas) {
      expect(p.maiorEspera1h).toBeLessThan(6 * 60)
      expect(p.maiorEsperaDepois).toBeLessThan(12 * 60)
    }
  })
  it('o primeiro replantio rende um pacote decente de sementes, e o segundo ciclo é bem mais curto', () => {
    const [p] = partidas
    const n = sementesDoReplantio(p.estado)
    expect(n).toBeGreaterThanOrEqual(9)
    expect(n).toBeLessThanOrEqual(20)
    const segundo = simularCampanha({ semente: 8, estado: replantar(p.estado) })
    expect(segundo.estado.tempoCiclo).toBeLessThan(p.estado.tempoCiclo * 0.75)
  })
})
