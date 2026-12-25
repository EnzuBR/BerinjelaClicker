// O que só existe depois do primeiro replantio: as quatro construções que não colhem nada, a fila de propósitos e o pacote de sementes da horta da volta.
import { describe, expect, it } from 'vitest'
import { CONQUISTAS } from '../src/dados/conquistas'
import { chegamCom, CONSTRUCOES, indiceDa, QTD_DE_SEMPRE, quantas, regiaoPraLiberar } from '../src/dados/construcoes'
import { GENES } from '../src/dados/genetica'
import { MELHORIAS } from '../src/dados/melhorias'
import { missaoAtual, MISSOES, PROPOSITOS, variasMissoes } from '../src/dados/missoes'
import { colheitaReferencia, REVANCHES, sementesDoReplantio } from '../src/jogo/campanha'
import * as eco from '../src/jogo/economia'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { AUSENCIA, Jogo, type EventoJogo } from '../src/jogo/motor'
import { sorteador } from '../src/jogo/numeros'
import { codificar, decodificar, higienizar } from '../src/jogo/salvar'

const DA_VOLTA = CONSTRUCOES.filter((c) => c.volta)
const [COMPOSTEIRA, ESPANTALHO, COLMEIA, MAOZINHA] = DA_VOLTA.map((c) => indiceDa(c.id))
const EFEITOS_DELAS = new Set<string>(['adubo', 'presentes', 'propolis', 'abelhas', 'luva', 'ima'])

/** Uma horta com estas quantidades. */
const plantar = (tem: Record<string, number>): number[] => CONSTRUCOES.map((c) => tem[c.id] ?? 0)
/** A segunda horta na metade do caminho, com um gene plantado pra missão extra não aparecer, e ninguém vindo visitar. */
function volta(resto: Partial<Estado> = {}, agora = (): number => new Date(2026, 5, 1, 12).getTime()): { j: Jogo; ev: EventoJogo[] } {
  const e = { ...novoEstado(), ciclo: 2, regioes: 9, genes: ['crioula'], cliquesCiclo: 1, proximaDourada: 9999, proximoCaso: 9999, ...resto }
  const j = new Jogo(e, { r: sorteador(9), agora })
  j.noTitulo = false
  const ev: EventoJogo[] = []
  j.ouvir((x) => ev.push(x))
  return { j, ev }
}
const passar = (j: Jogo, s: number): void => { for (let t = 0; t < s; t += 0.05) j.tick(0.05) }

describe('as quatro da segunda horta', () => {
  it('no primeiro ciclo ninguém sabe que elas existem', () => {
    const e = { ...novoEstado(), regioes: 12, berinjelas: 1e60 }
    for (const c of DA_VOLTA) {
      expect(eco.construcaoLiberada(e, indiceDa(c.id)), c.id).toBe(false)
      expect(eco.comprarConstrucao(e, indiceDa(c.id)), c.id).toBe(false)
    }
    for (let r = 0; r <= 12; r++) expect(chegamCom(r, 1).some((c) => c.volta)).toBe(false)
    // nem pela estante, nem pelo cartaz
    const entrega = (texto: string): boolean => DA_VOLTA.some((c) => texto.includes(c.nome) || texto.includes(c.plural))
    const contam = CONQUISTAS.filter((c) => entrega(c.descricao))
    expect(contam.length).toBeGreaterThanOrEqual(DA_VOLTA.length)
    for (const c of contam) expect(c.volta, c.nome).toBe(true)
    e.construcoes = CONSTRUCOES.map((c) => (c.volta ? 0 : 200))
    e.bravas = e.bravas.map(() => 30)
    expect(eco.melhoriasVisiveis(e).filter((m) => EFEITOS_DELAS.has(m.efeito.tipo))).toEqual([])
  })

  it('no segundo, cada uma chega com a sua região, junto da de sempre', () => {
    expect(DA_VOLTA.map((c) => regiaoPraLiberar(indiceDa(c.id)))).toEqual([0, 2, 5, 8])
    for (const c of DA_VOLTA) {
      const i = indiceDa(c.id)
      const r = regiaoPraLiberar(i)
      expect(eco.construcaoLiberada({ ...novoEstado(), ciclo: 2, regioes: r }, i), c.id).toBe(true)
      if (r) expect(eco.construcaoLiberada({ ...novoEstado(), ciclo: 2, regioes: r - 1 }, i), c.id).toBe(false)
      expect(chegamCom(r, 2).map((x) => x.id)).toContain(c.id)
    }
    // a conta das de sempre não muda, e o cartão da conquista mostra todas as que chegam
    for (let r = 1; r <= 12; r++) expect(chegamCom(r, 2).filter((c) => !c.volta)).toEqual(chegamCom(r, 1))
  })

  it('não colhem nada sozinhas, e a Composteira faz as outras colherem mais', () => {
    const e = { ...novoEstado(), ciclo: 2, construcoes: plantar({ composteira: 4, espantalho: 2, colmeia: 1, maozinha: 3 }) }
    expect(eco.producaoBase(e)).toBe(0)
    e.construcoes = plantar({ mudinha: 100 })
    const sem = eco.producaoBase(e)
    e.construcoes = plantar({ mudinha: 100, composteira: 4 })
    expect(eco.producaoBase(e)).toBeCloseTo(sem * 1.2)
    e.melhorias.push('minhoca', 'borra')
    expect(eco.producaoBase(e)).toBeCloseTo(sem * 1.8)
  })

  it('têm limite, e dez de uma vez não existe pra elas: vai uma, ou tudo que der', () => {
    const e = { ...novoEstado(), ciclo: 2, regioes: 12, berinjelas: 1e60 }
    for (const c of DA_VOLTA) {
      const i = indiceDa(c.id)
      const limite = c.volta!.maximo
      for (const qtd of [1, 10, 100]) expect(eco.lote(e, i, qtd), c.id).toBe(1)
      if (!limite) continue
      expect(eco.lote(e, i, Infinity), c.id).toBe(limite)
      expect(eco.comprarConstrucao(e, i, limite + 1)).toBe(false)
      expect(eco.comprarConstrucao(e, i, limite)).toBe(true)
      expect(eco.cabem(e, i)).toBe(0)
      for (const qtd of [1, 10, Infinity]) expect(eco.lote(e, i, qtd), c.id).toBe(0)
      expect(eco.comprarConstrucao(e, i, 1)).toBe(false)
    }
    expect(eco.lote(e, 0, 10)).toBe(10)
    // a Composteira não tem limite, tem preço
    expect(eco.cabem(e, COMPOSTEIRA)).toBe(Infinity)
    expect(eco.custoConstrucao(e, COMPOSTEIRA, 2)).toBeGreaterThan(2.7 * eco.custoConstrucao(e, COMPOSTEIRA, 1))
  })

  it('cada melhoria delas pede a dona, e a do ímã conta tampinha', () => {
    const e = { ...novoEstado(), ciclo: 2, regioes: 12, construcoes: plantar({ mudinha: 10, composteira: 30, espantalho: 5, colmeia: 3, maozinha: 2 }) }
    const visiveis = eco.melhoriasVisiveis(e)
    for (const m of MELHORIAS.filter((x) => EFEITOS_DELAS.has(x.efeito.tipo))) expect(visiveis, m.id).toContain(m)
    const sem = eco.producaoBase(e)
    e.melhorias.push('ima')
    expect(eco.producaoBase(e)).toBeCloseTo(sem)
    e.bravas = e.bravas.map((_, i) => (i < REVANCHES ? 30 : null))
    expect(eco.producaoBase(e)).toBeCloseTo(sem * (1 + 0.03 * REVANCHES))
  })
})

describe('o Espantalho', () => {
  it('arruma uma por minuto, só das que já chegaram, e nunca uma dele', () => {
    const { j, ev } = volta({ regioes: 2, construcoes: plantar({ mudinha: 3, espantalho: 1 }) })
    passar(j, 60.2)
    const presentes = (): Extract<EventoJogo, { tipo: 'presente' }>[] => ev.flatMap((x) => (x.tipo === 'presente' ? [x] : []))
    expect(presentes()).toMatchObject([{ primeiro: true }])
    j.e.construcoes[ESPANTALHO] = 10
    j.e.melhorias.push('cracha', 'cadeira')
    passar(j, 60)
    expect(presentes().length).toBeGreaterThanOrEqual(40)
    expect(presentes().slice(1).some((p) => p.primeiro)).toBe(false)
    for (const { qual } of presentes()) {
      expect(CONSTRUCOES[qual].volta).toBeUndefined()
      expect(regiaoPraLiberar(qual)).toBeLessThanOrEqual(2)
    }
    expect(j.e.deGraca.reduce((a, b) => a + b, 0)).toBe(presentes().length)
  })

  it('o que ele dá rende igual, e não encarece o que a pessoa compra', () => {
    const e = { ...novoEstado(), ciclo: 2, construcoes: plantar({ mudinha: 10, fazendeiro: 10 }) }
    const preco = [0, 1].map((i) => eco.custoConstrucao(e, i))
    const colhe = eco.producaoPorConstrucao(e)
    const r = sorteador(3)
    for (let n = 0; n < 40; n++) eco.darDeGraca(e, r)
    expect(e.construcoes.reduce((a, b) => a + b, 0)).toBe(60)
    for (const i of [0, 1]) {
      expect(eco.custoConstrucao(e, i)).toBe(preco[i])
      expect(eco.producaoPorConstrucao(e)[i]).toBeGreaterThan(colhe[i])
    }
    // e quem compra depois paga pelas que comprou, e só por elas
    e.berinjelas = 1e9
    eco.comprarConstrucao(e, 0)
    expect(eco.custoConstrucao(e, 0)).toBeGreaterThan(preco[0])
  })

  it('o primeiro presente de quem acabou de contratar sai em segundos', () => {
    const { j, ev } = volta({ berinjelas: 1e9 })
    expect(j.comprarConstrucao(ESPANTALHO, 1)).toBe(true)
    passar(j, 8)
    expect(ev.filter((x) => x.tipo === 'presente')).toHaveLength(1)
  })
})

describe('a Colmeia', () => {
  /** Deixa uma dourada aparecer e ir embora. */
  const perder = (j: Jogo): void => {
    j.e.proximaDourada = 0.01
    passar(j, 14)
    expect(j.dourada).toBeNull()
  }

  it('guarda a que ia embora até encher, e daí em diante perdeu, perdeu', () => {
    const { j, ev } = volta({ construcoes: plantar({ colmeia: 2 }) })
    for (let i = 0; i < 3; i++) perder(j)
    expect(j.e.mel).toBe(2)
    expect(j.e.contadores.douradasPerdidas).toBe(1)
    expect(ev.flatMap((x) => (x.tipo === 'douradaFoi' ? [x.guardou] : []))).toEqual([true, true, false])
  })

  it('abrir uma gasta uma e vale como pegar, sem mexer na próxima que vem', () => {
    const { j, ev } = volta({ construcoes: plantar({ mudinha: 10, colmeia: 2 }), mel: 2 })
    const { proximaDourada } = j.e
    j.usarMel()
    expect(j.e).toMatchObject({ mel: 1, proximaDourada, contadores: { mel: 1, douradas: 1 } })
    // o X do teclado também abre, quando não tem nada mais urgente
    j.clicarAlvo()
    expect(j.e.mel).toBe(0)
    j.usarMel()
    expect(j.e.contadores.mel).toBe(2)
    expect(ev.flatMap((x) => (x.tipo === 'douradaPegou' ? [x.mel] : []))).toEqual([true, true])
  })

  it('não abre no meio da briga, nem de uma conversa', () => {
    const { j } = volta({ construcoes: plantar({ mudinha: 10, colmeia: 1 }), mel: 1 })
    j.mostrar({ tipo: 'placa' })
    j.usarMel()
    expect(j.e.mel).toBe(1)
    j.avancarCena()
    j.revanche(0)
    expect(j.luta).not.toBeNull()
    j.usarMel()
    expect(j.e.mel).toBe(1)
  })

  it('com a própolis, só o que sai dela dura mais', () => {
    const dura = (mel: boolean, melhorias: string[]): number => {
      for (let s = 1; s < 60; s++) {
        const { j, ev } = volta({ construcoes: plantar({ mudinha: 10, colmeia: 1 }), mel: 1, melhorias })
        Object.assign(j, { r: sorteador(s) })
        if (mel) j.usarMel()
        else Object.assign(j, { dourada: { x: 0, y: 80, idade: 0, resta: 5 } }).pegarDourada()
        const pegou = ev.find((x) => x.tipo === 'douradaPegou')
        if (pegou?.efeito === 'safra') return pegou.segundos
      }
      return NaN
    }
    expect(dura(true, [])).toBe(30)
    expect(dura(true, ['propolis'])).toBe(45)
    expect(dura(false, ['propolis'])).toBe(30)
  })

  it('no turno da noite junta uma por hora com o jogo fechado, e a raposa conta quantas', () => {
    let agora = new Date(2026, 5, 1, 12).getTime()
    const fora = (horas: number, melhorias: string[]): { mel: number; cena: unknown } => {
      const { j } = volta({ construcoes: plantar({ mudinha: 50, colmeia: 5 }), mel: 1, melhorias: ['raposa', ...melhorias], salvoEm: agora }, () => agora)
      agora += horas * 3600_000
      j.voltar()
      return { mel: j.e.mel, cena: j.cena }
    }
    expect(AUSENCIA).toBeLessThan(3600)
    expect(fora(3.5, [])).toMatchObject({ mel: 1, cena: { tipo: 'ausencia', mel: 0 } })
    expect(fora(3.5, ['abelhas'])).toMatchObject({ mel: 4, cena: { tipo: 'ausencia', mel: 3 } })
    expect(fora(30, ['abelhas'])).toMatchObject({ mel: 5, cena: { mel: 4 } })
  })
})

describe('a Mãozinha', () => {
  it('clica uma vez por segundo cada uma, e não conta como clique da pessoa', () => {
    const { j, ev } = volta({ construcoes: plantar({ maozinha: 3 }) })
    const { cliques } = j.e.contadores
    passar(j, 10.02)
    const dela = ev.flatMap((x) => (x.tipo === 'maozinha' ? [x] : []))
    expect(dela).toHaveLength(10)
    const um = eco.valorClique(j.e)
    for (const x of dela) expect(x).toMatchObject({ valor: 3 * um, critico: false })
    expect(j.e.colhidas).toBeCloseTo(30 * um)
    expect(j.e.contadores.cliques).toBe(cliques)
  })

  it('só acerta crítico de luva, e na briga ela não entra', () => {
    const criticos = (melhorias: string[]): number => {
      const { j, ev } = volta({ construcoes: plantar({ maozinha: 5 }), melhorias })
      passar(j, 60)
      return ev.filter((x) => x.tipo === 'maozinha' && x.critico).length
    }
    expect(criticos(['golpe_baixo', 'golpe_mais_baixo'])).toBe(0)
    expect(criticos(['golpe_baixo', 'golpe_mais_baixo', 'luva'])).toBeGreaterThan(10)
    const { j, ev } = volta({ construcoes: plantar({ maozinha: 5 }) })
    j.revanche(0)
    passar(j, 5)
    expect(ev.some((x) => x.tipo === 'maozinha')).toBe(false)
  })
})

describe('propósitos', () => {
  it('passam na frente da fila no segundo ciclo, e só nele, e ela continua de onde estava', () => {
    const e = { ...novoEstado(), ciclo: 2, genes: ['crioula'], missao: 12 }
    expect(missaoAtual(e)).toMatchObject({ nome: 'Propósito 1', texto: PROPOSITOS[0].texto })
    for (const c of [1, 3, 4]) expect(missaoAtual({ ...e, ciclo: c })).toMatchObject({ nome: 'Missão 13', texto: MISSOES[12].texto })
    expect(missaoAtual({ ...e, proposito: PROPOSITOS.length })).toMatchObject({ nome: 'Missão 13' })
    // cumprindo várias de uma vez, a palavra continua a mesma
    expect(variasMissoes({ ...missaoAtual(e), quantas: 4 })).toBe('4 propósitos')
    expect(variasMissoes({ ...missaoAtual({ ...e, ciclo: 1 }), quantas: 4 })).toBe('4 missões')
  })

  it('o que já estava feito quando ele pediu sai junto, e o que conta daqui pra frente começa do zero', () => {
    const { j, ev } = volta({ regioes: 5, construcoes: plantar({ composteira: 12, espantalho: 4 }), vistos: ['ciclo:diario:0'] })
    passar(j, 1)
    // parou na Colmeia, o primeiro que falta
    expect(ev.filter((x) => x.tipo === 'missao')).toMatchObject([{ nome: 'Propósito 1', quantas: 9 }])
    expect(missaoAtual(j.e)).toMatchObject({ nome: 'Propósito 10', item: 'colmeia' })
    j.e.contadores.mel = 7
    j.e.construcoes[COLMEIA] = 1
    j.e.bravas[0] = 40
    passar(j, 5)
    expect(missaoAtual(j.e)).toMatchObject({ nome: 'Propósito 12', feito: 0, alvo: 3 })
    j.e.contadores.mel++
    expect(missaoAtual(j.e).feito).toBe(1)
  })

  it('quem replanta direto do convite, sem parar na horta, leva o que a última briga cumpriu', () => {
    const { j, ev } = volta({ regioes: 12, proposito: PROPOSITOS.length - 1, gemas: 0 })
    j.mostrar({ tipo: 'replantio' })
    j.replantar()
    expect(j.e).toMatchObject({ ciclo: 3, gemas: PROPOSITOS.at(-1)!.premio })
    expect(j.e.conquistas).toContain('propositos')
    expect(ev.filter((x) => x.tipo === 'missao')).toHaveLength(1)
  })
})

describe('troféus', () => {
  it('os três efeitos dourados de uma vez valem um segredo, e dois iguais não enganam ninguém', () => {
    const { j } = volta()
    const bonus = (tipo: 'safra' | 'dedo' | 'xepa'): Estado['bonus'][number] => ({ tipo, resta: 30, total: 30 })
    j.e.bonus = [bonus('safra'), bonus('dedo')]
    passar(j, 1.2)
    expect(j.e.conquistas).not.toContain('tudo_junto')
    j.e.bonus.push(bonus('xepa'))
    passar(j, 1.2)
    expect(j.e.conquistas).toContain('tudo_junto')
  })
})

describe('sementes', () => {
  it('o pacote de quem colheu o esperado cresce duas por ciclo, e a colheita maior da volta já está na conta', () => {
    const pacote = (ciclo: number, vezes = 1): number => sementesDoReplantio({ ...novoEstado(), ciclo, regioes: 12, colhidas: colheitaReferencia({ ciclo }) * vezes })
    expect([1, 2, 3, 4, 5, 6].map((c) => pacote(c))).toEqual([12, 14, 16, 18, 20, 22])
    expect(colheitaReferencia({ ciclo: 2 })).toBeGreaterThan(100 * colheitaReferencia({ ciclo: 1 }))
    // colher dez vezes mais ajuda, e não paga o banco de uma vez
    expect(pacote(2, 10)).toBeGreaterThan(pacote(2) * 1.4)
    expect(pacote(2, 10)).toBeLessThan(pacote(2) * 2)
    expect(pacote(2, 1e-9)).toBe(6)
    // e o primeiro replantio sempre dá pra Transgênica
    expect(pacote(1, 1e-9)).toBe(GENES.find((g) => g.id === 'transgenica')!.custo)
  })
})

describe('guardar', () => {
  it('a segunda horta vai e volta inteira', () => {
    const e = { ...novoEstado(), ciclo: 2, regioes: 9, construcoes: plantar({ mudinha: 40, composteira: 12, espantalho: 3, colmeia: 4, maozinha: 2 }), deGraca: plantar({ mudinha: 9 }), mel: 3, proposito: 5, propositoBase: 2 }
    const { construcoes, deGraca, mel, proposito, propositoBase } = e
    expect(decodificar(codificar(e))).toMatchObject({ construcoes, deGraca, mel, proposito, propositoBase })
  })
  it('partida editada na mão respeita o limite de cada uma, e partida de antes abre sem nada delas', () => {
    const e = higienizar({ ...novoEstado(), ciclo: 2, construcoes: CONSTRUCOES.map(() => 99), deGraca: CONSTRUCOES.map(() => 200), mel: 80 })!
    expect([COMPOSTEIRA, ESPANTALHO, COLMEIA, MAOZINHA].map((i) => e.construcoes[i])).toEqual([99, 10, 5, 5])
    expect(e.deGraca).toEqual(e.construcoes)
    expect(e.mel).toBe(5)
    const { deGraca: _, mel: __, proposito: ___, propositoBase: ____, ...antes } = { ...novoEstado(), ciclo: 2, construcoes: Array.from({ length: QTD_DE_SEMPRE }, () => 7) }
    const velha = higienizar(antes)!
    expect(velha).toMatchObject({ mel: 0, proposito: 0, propositoBase: 0, deGraca: CONSTRUCOES.map(() => 0) })
    expect(DA_VOLTA.map((c) => quantas(velha, c.id))).toEqual([0, 0, 0, 0])
    expect(Number.isFinite(eco.producaoBase(velha))).toBe(true)
  })
})
