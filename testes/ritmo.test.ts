// O jogo tem hora: a campanha dura um dia de folga inteiro, cobra mais a cada região, e sempre tem o que comprar.
import { describe, expect, it } from 'vitest'
import { quantas } from '../src/dados/construcoes'
import { GENES } from '../src/dados/genetica'
import { MISSAO_SKIN, MISSOES } from '../src/dados/missoes'
import { aplicarGenesDeInicio, replantar, sementesDoReplantio } from '../src/jogo/campanha'
import type { Estado } from '../src/jogo/estado'
import type { Perfil } from '../src/jogo/palpite'
import { guardaRoupa, replantarPlantando, simularCampanha, type Resultado } from '../src/jogo/robo'

const HORA = 3600
const LENTO: Perfil = { cps: 4, reacao: 0.6, mira: 0.35, pontaria: 0.45 }
const FERA: Perfil = { cps: 9, reacao: 0.28, mira: 0.15, pontaria: 0.95 }
const media = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length

/** Replanta e já gasta as sementes no Banco Genético. */
function comGenes(e: Estado, genes: string[]): Estado {
  const n = replantar(e)
  n.genes.push(...genes)
  aplicarGenesDeInicio(n)
  return n
}

describe('ritmo da campanha', () => {
  const partidas = [7, 21, 99].map((semente) => simularCampanha({ semente }))
  /** os ciclos seguintes de quem gasta as sementes em gene, do segundo ao quinto */
  const voltas = [2, 3, 4, 5].reduce<Resultado[]>((feitas, ciclo) => [...feitas, simularCampanha({ semente: 1000 * ciclo, estado: replantarPlantando((feitas.at(-1) ?? partidas[0]).estado) })], [])

  it('a história dura mais de oito horas e menos de dez', () => {
    for (const p of partidas) {
      expect(p.estado.regioes).toBe(12)
      expect(p.estado.tempoCiclo).toBeGreaterThan(8 * HORA)
      expect(p.estado.tempoCiclo).toBeLessThan(10 * HORA)
    }
  })
  it('o primeiro chefe dá trabalho, mas cai antes de esfriar', () => {
    for (const p of partidas) {
      expect(p.regioes[0].tempo).toBeGreaterThan(7 * 60)
      expect(p.regioes[0].tempo).toBeLessThan(15 * 60)
    }
  })
  it('apanhar de chefe novo cresce com a história: quase nunca no bairro, mais no Brasil, e no mundo umas duas vezes', () => {
    const porChefe = (de: number, ate: number): number => media(partidas.map((p) => media(p.derrotas.slice(de, ate))))
    const [bairro, brasil, mundo] = [porChefe(0, 4), porChefe(4, 8), porChefe(8, 11)]
    expect(bairro).toBeLessThan(1)
    expect(brasil).toBeGreaterThan(bairro)
    expect(brasil).toBeLessThan(2)
    expect(mundo).toBeGreaterThan(brasil)
    expect(mundo).toBeLessThan(3.2)
    for (const p of partidas) expect(Math.max(...p.derrotas)).toBeLessThanOrEqual(6)
  })
  it('quem clica devagar e erra o alvo também chega ao fim', () => {
    // o primeiro chefe depende muito da sorte de cada um: vale o do meio da turma
    const turma = Array.from({ length: 15 }, (_, i) => simularCampanha({ semente: i + 1, naHorta: 3, perfil: LENTO, ate: 1 }).regioes[0].tempo).sort((a, b) => a - b)
    expect(turma[7]).toBeLessThan(18 * 60)
    expect(turma[14]).toBeLessThan(21 * 60)
    const lento = simularCampanha({ semente: 7, naHorta: 3, perfil: LENTO })
    expect(lento.estado.regioes).toBe(12)
    expect(lento.estado.tempoCiclo).toBeLessThan(15 * HORA)
    // e nenhuma região vira parede
    lento.regioes.forEach((m, i) => expect(m.tempo - (i ? lento.regioes[i - 1].tempo : 0)).toBeLessThan(3.5 * HORA))
  })
  it('quem nunca reparou que o cartaz chega com 75 e com 100 demora mais, e não o dobro', () => {
    const distraido = simularCampanha({ semente: 7, repara: false }).estado
    expect(distraido.regioes).toBe(12)
    expect(distraido.tempoCiclo).toBeLessThan(partidas[0].estado.tempoCiclo * 1.6)
  })
  it('quem é fera não passa voando', () => {
    const fera = simularCampanha({ semente: 7, naHorta: 7, perfil: FERA })
    expect(fera.regioes[0].tempo).toBeGreaterThan(6 * 60)
    expect(fera.estado.tempoCiclo).toBeGreaterThan(4.5 * HORA)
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
      expect(p.maiorEspera1h).toBeLessThan(5 * 60)
      expect(p.maiorEsperaDepois).toBeLessThan(10 * 60)
    }
  })
  it('o primeiro replantio rende um pacote decente de sementes, e o segundo ciclo é mais curto com qualquer gene', () => {
    const [p] = partidas
    const n = sementesDoReplantio(p.estado)
    expect(n).toBeGreaterThanOrEqual(9)
    expect(n).toBeLessThanOrEqual(16)
    /** quanto o segundo ciclo dura perto do primeiro */
    const parte = (genes: string[]): number => simularCampanha({ semente: 8, estado: comGenes(p.estado, genes) }).estado.tempoCiclo / p.estado.tempoCiclo
    expect(parte(['crioula', 'noturna', 'raiz_forte'])).toBeLessThan(0.35)
    expect(parte(['pular_novela'])).toBeLessThan(0.65)
    expect(parte([])).toBeLessThan(0.7)
  })
  it('cada ciclo é mais curto que o de antes, nenhum passa voando, e o Banco Genético não fecha antes do sexto', () => {
    const horas = [partidas[0], ...voltas].map((p) => p.estado.tempoCiclo / HORA)
    for (let i = 1; i < horas.length; i++) expect(horas[i], `ciclo ${i + 1}`).toBeLessThan(horas[i - 1])
    expect(horas[1]).toBeGreaterThan(1.5)
    expect(horas[1]).toBeLessThan(3.2)
    expect(horas.at(-1)).toBeGreaterThan(0.7)
    for (const p of voltas) {
      expect(p.estado.regioes).toBe(12)
      expect(p.estado.genes.length).toBeLessThan(GENES.length)
      // o chefe que mudou de truque derruba uma vez ou outra, e não vira parede
      expect(Math.max(...p.derrotas)).toBeLessThanOrEqual(6)
    }
    // a segunda horta existe, e quem joga nela usa
    for (const id of ['composteira', 'espantalho', 'colmeia', 'maozinha']) expect(quantas(voltas[0].estado, id), id).toBeGreaterThanOrEqual(4)
    expect(quantas(partidas[0].estado, 'composteira')).toBe(0)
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
