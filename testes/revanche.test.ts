// Lutar de novo com quem já caiu: a regra, o prêmio, o relógio e quem vem pedir.
import { describe, expect, it } from 'vitest'
import { REVANCHE } from '../src/dados/acontecimentos'
import { REGIOES } from '../src/dados/regioes'
import { SKIN_DAS_TAMPINHAS } from '../src/dados/skins'
import { PREMIO_REVANCHE, replantar, REVANCHES } from '../src/jogo/campanha'
import { novoCaso, proximoTipo } from '../src/jogo/casos'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { cliqueLuta, LUGAR, novaLuta, passoLuta, type Ajuda } from '../src/jogo/luta'
import { Jogo, type EventoJogo } from '../src/jogo/motor'
import { sorteador } from '../src/jogo/numeros'
import { armas, COMUM, robozada, vidaBrava, type Armas } from '../src/jogo/palpite'
import { simularCampanha } from '../src/jogo/robo'
import { codificar, decodificar, higienizar } from '../src/jogo/salvar'

const ABERTA = 'caso:revanche'
const NENHUMA = novoEstado().bravas
/** Seis cozinhas tomadas, alguém já veio pedir revanche, e a missão da vez não se cumpre brigando. */
function jogo(resto: Partial<Estado> = {}): { j: Jogo; ev: EventoJogo[] } {
  const e = { ...novoEstado(), regioes: 6, missao: 40, berinjelas: 1000, proximaDourada: 9999, proximoCaso: 9999, vistos: [ABERTA], ...resto }
  const j = new Jogo(e, { r: sorteador(9), agora: () => new Date(2026, 5, 1, 12).getTime() })
  j.noTitulo = false
  const ev: EventoJogo[] = []
  j.ouvir((x) => ev.push(x))
  return { j, ev }
}
const passar = (j: Jogo, s: number): void => { for (let t = 0; t < s; t += 0.05) j.tick(0.05) }
/** Vai pra cima dele e já termina, com tantos segundos no relógio. */
function terminar(j: Jogo, regiao: number, segundos: number, fim: 'vitoria' | 'derrota' = 'vitoria'): void {
  j.revanche(regiao)
  expect(j.luta).toMatchObject({ regiao, jeito: 'bravo', chefe: true, fim: null })
  Object.assign(j.luta!, { fim, decorrido: segundos, hp: fim === 'vitoria' ? 0 : j.luta!.hpMax / 4 })
  passar(j, 0.05)
  expect(j.resultado).toMatchObject({ venceu: fim === 'vitoria', regiao })
}

describe('revanche', () => {
  it('só abre quando o primeiro vem pedir, e só com quem já caiu. Quem terminou uma vez não espera convite', () => {
    const luta = (resto: Partial<Estado>, regiao: number): boolean => {
      const { j } = jogo(resto)
      j.revanche(regiao)
      return j.luta !== null
    }
    expect(luta({ vistos: [] }, 0)).toBe(false)
    expect(luta({}, 5)).toBe(true)
    for (const quem of [6, 11, -1]) expect(luta({}, quem)).toBe(false)
    // de volta ao começo, só com quem caiu neste ciclo
    expect(luta({ vistos: [], ciclo: 2, regioes: 1 }, 0)).toBe(true)
    expect(luta({ vistos: [], ciclo: 2, regioes: 1 }, 1)).toBe(false)
    // a da última cozinha já disse o que tinha pra dizer
    expect(luta({ vistos: [], regioes: 12 }, 10)).toBe(true)
    expect(luta({ regioes: 12 }, 11)).toBe(false)
  })

  it('não troca de chefe no meio da briga, nem começa por cima de uma conversa', () => {
    const { j } = jogo()
    j.revanche(2)
    j.revanche(4)
    j.lutar()
    expect(j.luta?.regiao).toBe(2)
    j.fugir()
    j.mostrar({ tipo: 'placa' })
    j.revanche(4)
    expect(j.luta).toBeNull()
  })

  it('a campanha nem fica sabendo que ela aconteceu', () => {
    const { j, ev } = jogo({ etapa: 2, apanhou: 3, cerco: 1200, melhorias: ['click_1'] })
    // o cerco conta minuto de jogo, e lutando também se joga
    const campanha = ({ regioes, etapa, apanhou, cerco, berinjelas, colhidas, historia, recordes }: Estado): unknown => structuredClone({ regioes, etapa, apanhou, cerco: Math.round(cerco), berinjelas, colhidas, historia, recordes })
    const antes = campanha(j.e)
    terminar(j, 0, 30)
    terminar(j, 1, 40, 'derrota')
    expect(campanha(j.e)).toEqual(antes)
    expect(j.e.contadores).toMatchObject({ batalhas: 2, vitorias: 1, derrotas: 1 })
    expect(ev.some((x) => x.tipo === 'regiaoCaiu')).toBe(false)
    expect(j.cena).toBeUndefined()
  })

  it('a primeira vitória paga gema e tampinha. Dali em diante é contra o relógio', () => {
    const { j } = jogo()
    terminar(j, 1, 43.6)
    expect(j.resultado).toMatchObject({ berinjelas: 0, gemas: PREMIO_REVANCHE, revanche: { tempo: 44, antes: null, desafio: null } })
    terminar(j, 1, 50)
    expect(j.resultado).toMatchObject({ gemas: 0, revanche: { tempo: 50, antes: 44 } })
    expect(j.e.bravas[1]).toBe(44)
    terminar(j, 1, 38.9)
    expect(j.resultado).toMatchObject({ gemas: 0, revanche: { tempo: 39, antes: 44 } })
    expect(j.e.bravas[1]).toBe(39)
    expect(j.e.gemas).toBe(PREMIO_REVANCHE)
    // e quem perde não perde o recorde
    terminar(j, 1, 20, 'derrota')
    expect(j.resultado).toMatchObject({ gemas: 0, revanche: { antes: 39 } })
    expect(j.e.bravas[1]).toBe(39)
  })

  it('o tempo que veio no link de alguém também se vence aqui', () => {
    const { j } = jogo({ desafio: { regiao: 1, segundos: 41 } })
    terminar(j, 1, 45)
    expect(j.resultado?.revanche).toMatchObject({ tempo: 45, desafio: 41 })
    expect(j.e.desafio).toEqual({ regiao: 1, segundos: 41 })
    terminar(j, 1, 40)
    expect(j.resultado?.revanche).toMatchObject({ tempo: 40, antes: 45, desafio: 41 })
    expect(j.e.desafio).toBeNull()
    expect(j.e.tempos[1]).toBe(40)
  })

  it('onze tampinhas viram um cinturão, uma vez só', () => {
    const { j, ev } = jogo({ regioes: 12, bravas: NENHUMA.map((_, i) => (i < 10 ? 50 : null)) })
    const cinturao = (): number => ev.filter((x) => x.tipo === 'tampinhas').length
    terminar(j, 9, 40)
    expect(cinturao()).toBe(0)
    terminar(j, 10, 70)
    expect(cinturao()).toBe(1)
    expect(j.e.skins).toContain(SKIN_DAS_TAMPINHAS)
    terminar(j, 10, 60)
    expect(cinturao()).toBe(1)
    passar(j, 1)
    expect(j.e.conquistas).toEqual(expect.arrayContaining(['revanche', 'tampinhas']))
  })

  it('a tampinha é da pessoa: atravessa o replantio e o salvamento, que conserta o que vier torto', () => {
    const e = { ...novoEstado(), regioes: 12, bravas: NENHUMA.map((_, i) => (i === 3 ? 41 : null)) }
    const n = replantar(e)
    expect(n.bravas).toEqual(e.bravas)
    n.bravas[3] = 1
    expect(e.bravas[3]).toBe(41)
    expect(decodificar(codificar(e))?.bravas).toEqual(e.bravas)
    expect(higienizar({ ...e, bravas: [38, 'x', -5, null, 44] })?.bravas).toEqual([38, null, null, null, 44, ...Array(7).fill(null)])
    expect(higienizar({ ...e, bravas: undefined })?.bravas).toEqual(NENHUMA)
  })

  it('quem fecha o jogo no meio não deve nada a ninguém, e quem fecha com o chefe no chão venceu', () => {
    const { j } = jogo()
    j.revanche(0)
    const volta = jogo(decodificar(codificar(j.e))!)
    volta.j.retomar()
    expect(volta.ev.some((x) => x.tipo === 'largou')).toBe(false)
    expect(volta.j.luta).toBeNull()
    Object.assign(j.luta!, { fim: 'vitoria', hp: 0, decorrido: 30 })
    for (let i = 0; i < 2; i++) j.encerrarChefe()
    expect(j.e.bravas[0]).toBe(30)
    expect(j.e.gemas).toBe(PREMIO_REVANCHE)
    expect(j.e.regioes).toBe(6)
  })

  it('depois dela, ganhando, perdendo ou fugindo, o próximo inimigo não demora como depois de uma surra', () => {
    for (const como of ['vitoria', 'derrota', 'fuga'] as const) {
      const { j } = jogo({ missao: 20, construcoes: novoEstado().construcoes.map(() => 400) })
      if (como === 'fuga') {
        j.revanche(0)
        j.fugir()
      } else {
        terminar(j, 0, 30, como)
        j.fecharResultado()
      }
      passar(j, 10)
      expect(j.visita, como).toBeNull()
      passar(j, 10)
      expect(j.visita, como).not.toBeNull()
    }
  })
})

describe('quem vem pedir revanche', () => {
  const antes = ['caso:praga', 'caso:vendedor', 'caso:fiscal']
  const horta = (resto: Partial<Estado>): Estado => ({ ...novoEstado(), vistos: [...antes, ABERTA], ...resto })
  const vem = (resto: Partial<Estado>): boolean => {
    const r = sorteador(3)
    return Array.from({ length: 60 }, () => proximoTipo(horta(resto), null, r)).includes('revanche')
  }

  it('espera o bairro cair, some na véspera da última cozinha e desiste quando todo mundo já perdeu', () => {
    expect(vem({ regioes: 3 })).toBe(false)
    expect(vem({ regioes: 4 })).toBe(true)
    expect(vem({ regioes: 11 })).toBe(false)
    expect(vem({ regioes: 12 })).toBe(true)
    expect(vem({ ciclo: 2, regioes: 0 })).toBe(false)
    expect(vem({ ciclo: 2, regioes: 1 })).toBe(true)
    const pagas = (n: number): (number | null)[] => NENHUMA.map((_, i) => (i < n ? 40 : null))
    expect(vem({ regioes: 6, bravas: pagas(6) })).toBe(false)
    expect(vem({ regioes: 7, bravas: pagas(6) })).toBe(true)
    // quem ainda não conhece ninguém conhece os outros antes
    expect(proximoTipo(horta({ regioes: 6, vistos: antes }), null, sorteador(3))).toBe('revanche')
    expect(proximoTipo(horta({ regioes: 6, vistos: antes.slice(0, 2) }), null, sorteador(3))).toBe('fiscal')
  })

  it('a Dona Neide puxa a fila, e ninguém volta antes de todos terem vindo', () => {
    const e = horta({ regioes: 6 })
    const r = sorteador(5)
    const vieram = Array.from({ length: 12 }, () => {
      const c = novoCaso(e, 'revanche', r)
      if (c.tipo !== 'revanche') throw new Error(c.tipo)
      expect(c.sprite).toBe(REGIOES[c.regiao].chefe.sprite)
      return c.regiao
    })
    expect(vieram[0]).toBe(0)
    for (const volta of [vieram.slice(0, 6), vieram.slice(6)]) expect([...volta].sort()).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('aceitar já começa a briga. Recusar não custa nada, e ele diz onde está', () => {
    const { j } = jogo()
    const chegar = (): void => {
      j.caso = novoCaso(j.e, 'revanche', j.r)
      j.abrirCaso()
      expect(j.caso.aberto).toBe(true)
    }
    chegar()
    j.responder(false)
    expect(j.caso).toMatchObject({ tipo: 'revanche', saldo: { texto: REVANCHE.recusada, valor: 0, bom: null } })
    expect(j.e).toMatchObject({ berinjelas: 1000, gemas: 0 })
    passar(j, 10)
    expect(j.caso).toBeNull()
    chegar()
    j.responder(true)
    expect(j.caso).toBeNull()
    expect(j.luta).toMatchObject({ jeito: 'bravo', fim: null })
  })
})

describe('o tamanho dele', () => {
  const vezes = (f: (semente: number) => boolean): number => Array.from({ length: 12 }, (_, s) => f(s * 31 + 5)).filter(Boolean).length
  function martelar(regiao: number, hp: number, x: Armas, semente: number): boolean {
    const l = novaLuta(regiao, 3, hp, x.tempo, 'bravo')
    const a: Ajuda = { clique: x.clique, ataque: x.ataque, critico: x.critico, cascaGrossa: x.casca, r: sorteador(semente), emitir: () => {} }
    for (let proximo = 0; !l.fim; proximo -= 0.05) {
      passoLuta(l, 0.05, a)
      if (proximo > 0) continue
      proximo += 1 / COMUM.cps
      cliqueLuta(l, LUGAR.chefe, 130, a)
    }
    return l.fim === 'vitoria'
  }

  it('quem conhece o truque ganha sempre, de reflexo comum ou mais lento, e quem só martela não ganha', () => {
    const caiu: Estado[] = []
    simularCampanha({ semente: 7, aoCair: (e) => { caiu.push(structuredClone(e)) } })
    for (const e of [caiu[4], caiu[11]]) for (let regiao = 0; regiao < REVANCHES; regiao++) {
      const { nome } = REGIOES[regiao].chefe
      const x: Armas = { ...armas(e), jeito: 'bravo' }
      const hp = vidaBrava(e, regiao)
      expect(vezes((s) => robozada(regiao, 3, hp, x, sorteador(s)) !== null), nome).toBeGreaterThanOrEqual(10)
      expect(vezes((s) => robozada(regiao, 3, hp, x, sorteador(s), { ...COMUM, reacao: 0.7, mira: 0.4 }) !== null), nome).toBeGreaterThanOrEqual(8)
      expect(vezes((s) => martelar(regiao, hp, x, s)), nome).toBeLessThanOrEqual(2)
    }
  })

  it('cresce junto com a pessoa: ficar forte não deixa ninguém pra trás', () => {
    const horta = (quantas: number): Estado => ({ ...novoEstado(), regioes: 11, construcoes: novoEstado().construcoes.map(() => quantas) })
    const forca = (e: Estado): number => armas(e).clique * COMUM.cps + armas(e).ataque
    const [antes, depois] = [horta(20), horta(300)]
    expect(forca(depois) / forca(antes)).toBeGreaterThan(5)
    for (let regiao = 0; regiao < REVANCHES; regiao++) {
      const quanto = (e: Estado): number => vidaBrava(e, regiao) / forca(e)
      expect(quanto(depois) / quanto(antes), REGIOES[regiao].chefe.nome).toBeGreaterThan(0.5)
      expect(quanto(depois) / quanto(antes), REGIOES[regiao].chefe.nome).toBeLessThan(2)
    }
  })
})
