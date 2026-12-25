// A segunda revolução, a dos ciclos pares: o que tem que mudar em relação à primeira, e o que tem que ficar no mesmo lugar.
import { describe, expect, it } from 'vitest'
import * as historia from '../src/dados/historia'
import { falar } from '../src/dados/legumes'
import { patente } from '../src/dados/nomes'
import { NOTICIAS } from '../src/dados/noticias'
import { CANETA, LETREIRO_DA_SEGUNDA, PATENTES_DA_SEGUNDA } from '../src/dados/segunda'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { Jogo, type EventoJogo } from '../src/jogo/motor'
import { sorteador } from '../src/jogo/numeros'

const [UMA, OUTRA] = [historia.revolucao(1), historia.revolucao(2)]
/** Quem já ouviu tudo que o narrador tem a dizer fora das regiões. */
const OUVIU = historia.RECADOS.map(({ id }) => `recado:${id}`)

function jogo(resto: Partial<Estado>): { j: Jogo; ev: EventoJogo[] } {
  const j = new Jogo({ ...novoEstado(), vistos: [...OUVIU], ...resto }, { r: sorteador(9), agora: () => new Date(2026, 5, 1, 12).getTime() })
  j.noTitulo = false
  const ev: EventoJogo[] = []
  j.ouvir((x) => ev.push(x))
  return { j, ev }
}
const passar = (j: Jogo, s: number): void => { for (let t = 0; t < s; t += 0.05) j.tick(0.05) }

describe('qual das duas', () => {
  it('sai a segunda nos ciclos pares e a primeira nos ímpares', () => {
    expect([1, 2, 3, 4, 5, 6].map((c) => (historia.revolucao(c) === OUTRA ? 2 : 1))).toEqual([1, 2, 1, 2, 1, 2])
    expect(OUTRA).not.toBe(UMA)
  })
  it('nada se repete de uma pra outra, fora os dois bordões', () => {
    const frases = (h: historia.Revolucao): string[] => [...h.capas.flatMap((c) => Object.values(c)), ...h.gritos, ...h.prosas.flatMap((p) => p.falas.map((f) => f.texto)), ...h.conversas.flatMap((c) => [...c.antes, ...c.depois].map((f) => f.texto)), ...Object.values(h.recados), ...h.mandamentos.lista.map((m) => m.depois)] as string[]
    const primeira = new Set(frases(UMA))
    // o garçom e a Dona Neide na última visita dizem a mesma coisa, porque é a mesma coisa
    expect(frases(OUTRA).filter((t) => primeira.has(t)).sort()).toEqual(['Eu sei quem é.', 'Já vou.'])
  })
  it('a conversa da última cozinha não diz a frase que vem no globo logo depois', () => {
    for (const h of [UMA, OUTRA]) expect(h.fim[0].texto).not.toContain(h.conversas.at(-1)!.depois.at(-1)!.texto.replace(/\.$/, ''))
  })
  it('cada região tem o seu título no cartão, e o jogo inteiro tem 13 em cada história', () => {
    expect(PATENTES_DA_SEGUNDA).toHaveLength(13)
    const doCiclo = (c: number): string[] => Array.from({ length: 13 }, (_, r) => patente(r, c))
    expect(new Set([...doCiclo(1), ...doCiclo(2)]).size).toBe(26)
    expect(doCiclo(3)).toEqual(doCiclo(1))
  })
})

describe('a placa do celeiro', () => {
  it('muda na mesma região nas duas histórias', () => {
    expect(OUTRA.mandamentos.lista.map((m) => m.regioes)).toEqual(UMA.mandamentos.lista.map((m) => m.regioes))
  })
  it('quem leu a primeira ganha o aviso de que a do segundo ciclo é outra, e o de cada combinado que muda', () => {
    const { j } = jogo({ ciclo: 2, vistos: [...OUVIU, 'placa:0', 'placa:5'] })
    for (const regioes of [0, 5, 6, 8, 9, 10]) {
      j.e.regioes = regioes
      expect(historia.placaMudou(j.e), `${regioes}`).toBe(true)
      j.lerPlaca()
      j.avancarCena()
      expect(historia.placaMudou(j.e), `${regioes}`).toBe(false)
    }
    // na volta da primeira história ela já conhece as placas de lá
    expect(historia.placaMudou({ ...j.e, ciclo: 3, regioes: 12 })).toBe(false)
  })
  it('quem nunca leu placa nenhuma não é cobrado disso', () => {
    for (const ciclo of [1, 2]) for (const regioes of [0, 6, 12]) expect(historia.placaMudou({ ...novoEstado(), ciclo, regioes })).toBe(false)
  })
})

describe('o diário', () => {
  it('por baixo da caneta está a página como a primeira escreveu', () => {
    expect(CANETA).toHaveLength(historia.DIARIO.length)
    const mexidas = CANETA.flatMap(({ texto }, i) => (texto ? [[texto, historia.DIARIO[i]]] : []))
    expect(mexidas.length).toBeGreaterThan(8)
    for (const [corrigida, antes] of mexidas) {
      expect(corrigida).toMatch(/~|_/)
      expect(corrigida.replace(/ _[^_]*_/g, '').replace(/~/g, '')).toBe(antes)
    }
  })
  it('cada risco abre e fecha, e o que sobra é o texto sem marca nenhuma', () => {
    for (const { texto = '', nota } of CANETA) for (const t of [texto, nota]) for (const p of historia.rabiscos(t)) expect(p.texto).not.toMatch(/[~_]/)
    expect(historia.rabiscos('Fiz ~um discurso~ _uma fala_ na mesa.')).toEqual([
      { jeito: '', texto: 'Fiz ' }, { jeito: '~', texto: 'um discurso' }, { jeito: '', texto: ' ' }, { jeito: '_', texto: 'uma fala' }, { jeito: '', texto: ' na mesa.' },
    ])
  })
  it('no primeiro ciclo está limpo, no segundo vem corrigido, e do terceiro em diante chega com as duas letras', () => {
    const paginas = (c: number): ReturnType<typeof historia.paginaDoDiario>[] => historia.DIARIO.map((_, i) => historia.paginaDoDiario(i, c))
    for (const [i, p] of paginas(1).entries()) expect(p).toEqual({ texto: falar(historia.DIARIO[i]), nota: '', pe: '', tinta: 1 })
    for (const [i, p] of paginas(2).entries()) {
      expect(p.tinta).toBe(2)
      expect(p.pe).toBe('')
      // a primeira página é dela, da primeira linha à última
      expect(p.nota === '').toBe(i === 0)
    }
    expect(new Set([2, 3, 5].map((c) => paginas(c)[0].tinta)).size).toBe(3)
    for (const c of [3, 4, 5, 6]) for (const [i, p] of paginas(c).entries()) {
      expect(p.texto).not.toMatch(/[{}]/)
      if (!i) continue
      // quem corrigiu foi a do segundo ciclo, e continua sendo ela
      expect(p).toMatchObject({ texto: paginas(2)[i].texto, nota: paginas(2)[i].nota, tinta: 2 })
      expect(p.pe).not.toBe('')
    }
  })
  it('a capa mostra de quem era, riscado', () => {
    expect([1, 2, 3, 4].map(historia.tituloDoDiario)).toEqual(['Diário da Beri', 'Diário ~da Beri~ da Brinha', 'Diário ~da Brinha~ da Beta', 'Diário ~da Beta~ do Chu'])
  })
  it('avisa de página nova enquanto tem o que ler', () => {
    const tem = (regioes: number) => (ciclo: number): number => historia.paginasNovas({ ...novoEstado(), ciclo, regioes })
    expect([1, 2, 3, 4].map(tem(4))).toEqual([4, 5, 0, 0])
    // no começo do segundo ela já é outra: é onde a segunda história começa
    expect([1, 2, 3, 4].map(tem(0))).toEqual([0, 1, 0, 0])
  })
  it('abre na primeira que ninguém leu, e na última quando não falta nenhuma', () => {
    const e = { ...novoEstado(), ciclo: 2, regioes: 1 }
    expect(historia.paginaDaVez(e)).toBe(0)
    historia.lerPagina(e, 0)
    expect([historia.paginaDaVez(e), historia.paginasNovas(e)]).toEqual([1, 1])
    historia.lerPagina(e, 1)
    expect([historia.paginaDaVez(e), historia.paginasNovas(e)]).toEqual([1, 0])
    e.regioes = 11
    expect([historia.paginaDaVez(e), historia.paginasNovas(e)]).toEqual([2, 11])
  })
  it('quem acha o caderno acha ele inteiro, e espiar o que falta corrigir não gasta a novidade', () => {
    const e = { ...novoEstado(), ciclo: 2, regioes: 1 }
    const todas = historia.DIARIO.length
    expect([historia.folhasDoDiario({ ...e, ciclo: 1 }), historia.folhasDoDiario(e)]).toEqual([2, todas])
    // a segunda corrigiu até aqui, e a próxima está como a primeira deixou
    const prontas = historia.paginasDoDiario(e)
    expect(historia.paginaDoDiario(prontas - 1, 2, prontas)).toEqual(historia.paginaDoDiario(prontas - 1, 2))
    expect(historia.paginaDoDiario(prontas, 2, prontas)).toMatchObject({ texto: falar(historia.DIARIO[prontas]), nota: '', tinta: 1 })
    for (let i = 0; i < todas; i++) historia.lerPagina(e, i)
    expect(historia.paginasNovas(e)).toBe(0)
    e.regioes = 2
    expect([historia.paginaDaVez(e), historia.paginasNovas(e)]).toEqual([2, 1])
    // do terceiro em diante está tudo corrigido desde o primeiro dia
    expect(historia.paginasDoDiario({ ...novoEstado(), ciclo: 3 })).toBe(todas)
  })
})

describe('o letreiro', () => {
  it('o regime de uma não sai no jornal da outra', () => {
    const daSegunda = new Set(Object.values(LETREIRO_DA_SEGUNDA).flat())
    const passam = (ciclo: number, regioes: number): string[] => NOTICIAS.filter((n) => n.quando?.({ ...novoEstado(), ciclo, regioes }, new Date(2026, 5, 1)) ?? true).map((n) => n.texto)
    for (const [regioes, dela] of [[0, LETREIRO_DA_SEGUNDA[1]], [5, LETREIRO_DA_SEGUNDA[2]], [10, LETREIRO_DA_SEGUNDA[3]]] as const) {
      for (const ciclo of [1, 3]) expect(passam(ciclo, regioes).filter((t) => daSegunda.has(t))).toEqual([])
      expect(passam(2, regioes).filter((t) => daSegunda.has(t))).toEqual(dela)
    }
    // o assessor e as medalhas são da primeira
    expect(passam(1, 5).length - passam(3, 5).length).toBeLessThanOrEqual(2)
    expect(passam(2, 5).filter((t) => passam(1, 5).includes(t)).length).toBeLessThan(passam(1, 5).length)
  })
})

describe('o narrador', () => {
  it('fala de cada região de novo em cada ciclo, e do terceiro em diante só no letreiro', () => {
    for (const [ciclo, quem] of [[1, 'Narrador'], [2, 'Nara'], [3, 'Narrador'], [4, 'Nara']] as const) {
      const { recados } = historia.revolucao(ciclo)
      for (const [r, texto] of Object.entries(recados)) {
        const { j, ev } = jogo({ ciclo, regioes: Number(r) })
        passar(j, 3)
        const ditos = ev.flatMap((x) => (x.tipo === 'recado' ? [x] : []))
        // a máquina só pega o microfone no terceiro ato
        expect(ditos, `${ciclo}/${r}`).toMatchObject([{ texto, letreiro: ciclo > 2, quem: Number(r) >= 8 ? quem : 'Narrador', novoNarrador: Number(r) >= 8 }])
      }
    }
  })
  it('replantar devolve a voz pra ele', () => {
    const { j, ev } = jogo({ regioes: 3 })
    passar(j, 2)
    j.e.regioes = 12
    j.replantar()
    while (j.cena) j.avancarCena()
    j.e.regioes = 3
    passar(j, 2)
    const ditos = ev.flatMap((x) => (x.tipo === 'recado' ? [x.texto] : []))
    expect(ditos).toContain(UMA.recados[3])
    expect(ditos).toContain(OUTRA.recados[3])
  })
})
