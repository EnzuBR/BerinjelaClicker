// O jogo tem hora: a campanha dura uma tarde comprida, e sempre tem o que comprar.
import { describe, expect, it } from 'vitest'
import { GENES } from '../src/dados/genetica'
import { MISSAO_SKIN, MISSOES } from '../src/dados/missoes'
import { aplicarGenesDeInicio, replantar, sementesDoReplantio } from '../src/jogo/campanha'
import type { Estado } from '../src/jogo/estado'
import { guardaRoupa, simularCampanha } from '../src/jogo/robo'

const HORA = 3600

/** Replanta e já gasta as sementes no Banco Genético. */
function comGenes(e: Estado, genes: string[]): Estado {
  const n = replantar(e)
  n.genes.push(...genes)
  aplicarGenesDeInicio(n)
  return n
}

describe('ritmo da campanha', () => {
  const partidas = [7, 21, 99].map((semente) => simularCampanha({ semente }))

  it('a história dura entre quatro horas e meia e oito horas', () => {
    for (const p of partidas) {
      expect(p.estado.regioes).toBe(12)
      expect(p.estado.tempoCiclo).toBeGreaterThan(4.5 * HORA)
      expect(p.estado.tempoCiclo).toBeLessThan(8 * HORA)
    }
  })
  it('o primeiro chefe dá trabalho, mas cai antes de esfriar', () => {
    for (const p of partidas) {
      expect(p.regioes[0].tempo).toBeGreaterThan(7 * 60)
      expect(p.regioes[0].tempo).toBeLessThan(14 * 60)
    }
  })
  it('quem clica devagar e erra o alvo também chega ao fim, e quem é fera não passa voando', () => {
    const lento = simularCampanha({ semente: 7, naHorta: 3, perfil: { cps: 4, reacao: 0.6, mira: 0.35, pontaria: 0.45 } })
    expect(lento.regioes[0].tempo).toBeLessThan(18 * 60)
    expect(lento.estado.regioes).toBe(12)
    expect(lento.estado.tempoCiclo).toBeLessThan(11 * HORA)
    const fera = simularCampanha({ semente: 7, naHorta: 7, perfil: { cps: 9, reacao: 0.28, mira: 0.15, pontaria: 0.95 } })
    expect(fera.regioes[0].tempo).toBeGreaterThan(6 * 60)
    expect(fera.estado.tempoCiclo).toBeGreaterThan(3.5 * HORA)
  })
  it('a primeira skin vem logo, a segunda só lá pelo primeiro chefe, e a loja não acaba na primeira campanha', () => {
    for (const p of partidas) {
      const horas = guardaRoupa(p.gemas)
      expect(horas[0]).toBeLessThan(6 * 60)
      expect(horas[1]).toBeGreaterThan(9 * 60)
      expect(horas.filter((t) => t < HORA).length).toBeLessThanOrEqual(4)
      expect(horas.length).toBeGreaterThanOrEqual(7)
      expect(horas.length).toBeLessThanOrEqual(9)
    }
  })
  it('missão pede o que ainda não foi feito, e nenhuma emperra a fila', () => {
    for (const p of partidas) {
      expect(p.prontas.filter((i) => i > MISSAO_SKIN).length).toBeLessThanOrEqual(2)
      // a última é justamente ganhar o jogo
      expect(p.estado.missao).toBeGreaterThanOrEqual(MISSOES.length - 1)
    }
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
    expect(n).toBeLessThanOrEqual(16)
    const segundo = simularCampanha({ semente: 8, estado: comGenes(p.estado, ['crioula', 'noturna', 'raiz_forte']) })
    expect(segundo.estado.tempoCiclo).toBeLessThan(p.estado.tempoCiclo * 0.5)
  })
  it('quem já replantou muitas vezes não acha nem passeio nem parede', () => {
    const veterano = { ...partidas[0].estado, genes: GENES.map((g) => g.id) }
    for (const [ciclo, sementes] of [[6, 170], [8, 400], [11, 700]]) {
      const n = comGenes({ ...veterano, ciclo: ciclo - 1, sementesTotais: sementes }, [])
      const p = simularCampanha({ semente: ciclo, estado: n })
      expect(p.estado.regioes).toBe(12)
      expect(p.estado.tempoCiclo).toBeGreaterThan(HORA / 6)
      expect(p.estado.tempoCiclo).toBeLessThan(5 * HORA)
    }
  })
})
