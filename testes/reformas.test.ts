// O pintor da horta: o que ele vende, o que muda na tela e o que atravessa o salvamento e o replantio.
import { describe, expect, it } from 'vitest'
import atlas from '../src/arte/atlas.json'
import { CONQUISTAS } from '../src/dados/conquistas'
import { CONSTRUCOES } from '../src/dados/construcoes'
import { RECADOS } from '../src/dados/historia'
import { falar } from '../src/dados/legumes'
import { NOTICIAS } from '../src/dados/noticias'
import { comTinta, OBRAS, REFORMA, REFORMAS, reformaPraLevar, reformasAbertas, toldo, type Tinta } from '../src/dados/reformas'
import { SKINS } from '../src/dados/skins'
import { replantar } from '../src/jogo/campanha'
import { producao } from '../src/jogo/economia'
import { novoEstado, type Estado } from '../src/jogo/estado'
import { Jogo, type EventoJogo } from '../src/jogo/motor'
import { sorteador } from '../src/jogo/numeros'
import { codificar, decodificar, higienizar } from '../src/jogo/salvar'

const KOMBI = CONSTRUCOES.findIndex((c) => c.id === 'kombi')
const DE_FABRICA: Tinta = { kombi: null, banca: null, celeiro: null }
const construcoes = novoEstado().construcoes.with(KOMBI, 1)

function jogo(resto: Partial<Estado> = {}): { j: Jogo; ev: EventoJogo[] } {
  const j = new Jogo({ ...novoEstado(), construcoes: [...construcoes], ...resto }, { r: sorteador(9), agora: () => new Date(2026, 5, 1, 12).getTime() })
  j.noTitulo = false
  const ev: EventoJogo[] = []
  j.ouvir((x) => ev.push(x))
  return { j, ev }
}

describe('o que o pintor vende', () => {
  it('toda reforma tem desenho em qualquer ato, e o toldo da banca acompanha a barraca', () => {
    const quadros = new Set(Object.keys(atlas))
    const existe = (nome: string): void => expect(quadros.has(nome), nome).toBe(true)
    for (const ato of [1, 2, 3]) {
      existe(toldo(ato, DE_FABRICA))
      for (const { id, obra } of REFORMAS) {
        const tinta = { [obra]: id }
        for (const antes of ['c_kombi', 'c_barraca', `celeiro_${ato}`]) existe(comTinta(antes, tinta))
        existe(toldo(ato, tinta))
      }
    }
    // cada uma mexe na obra dela e em mais nada
    expect(comTinta('c_kombi', { kombi: 'ovo' })).toBe('c_kombi_ovo')
    expect(comTinta('c_barraca', { kombi: 'ovo' })).toBe('c_barraca')
    expect(comTinta('celeiro_2', { celeiro: 'vo' })).toBe('celeiro_2_vo')
    expect(comTinta('c_robo', { kombi: 'ovo', banca: 'chita', celeiro: 'vo' })).toBe('c_robo')
    expect([toldo(3, DE_FABRICA), toldo(3, { banca: 'chita' })]).toEqual(['toldo_3', 'toldo_chita'])
  })
  it('são quatro pra cada obra, da mais barata pra mais cara, e nome nenhum se repete na loja', () => {
    for (const { id } of OBRAS) {
      const precos = REFORMAS.filter((r) => r.obra === id).map((r) => r.preco)
      expect(precos).toHaveLength(4)
      expect(precos).toEqual([...precos].sort((a, b) => a - b))
    }
    const ids = [...OBRAS.map((o) => o.id), ...REFORMAS.map((r) => r.id)]
    expect(new Set(ids).size).toBe(ids.length)
    const nomes = [...OBRAS.flatMap((o) => [o.nome, o.original]), ...REFORMAS.map((r) => r.nome), ...SKINS.map((s) => s.nome)]
    expect(new Set(nomes).size).toBe(nomes.length)
  })
  it('nenhuma fala do legume que já caiu: elas ficam de um ciclo pro outro', () => {
    for (const r of REFORMAS) for (const t of [r.nome, r.frase, r.noticia]) expect(falar(t, 2), r.id).not.toMatch(/berinjela|\bberi\b|lasanha|\broxa\b/i)
  })
  it('o letreiro só comenta a que está em uso', () => {
    const noAr = (tinta: Partial<Tinta>): string[] => {
      const e = { ...novoEstado(), tinta: { ...DE_FABRICA, ...tinta } }
      return REFORMAS.filter((r) => NOTICIAS.find((n) => n.texto === r.noticia)!.quando!(e, new Date(2026, 5, 1))).map((r) => r.id)
    }
    expect(noAr({})).toEqual([])
    expect(noAr({ kombi: 'ovo', celeiro: 'loft' })).toEqual(['ovo', 'loft'])
  })
})

describe('quando ele chega', () => {
  it('com a primeira Kombi, e quem já terminou uma vez não espera por ela', () => {
    const recado = RECADOS.find((r) => r.id === 'reformas')!
    const abre = (resto: Partial<Estado>): boolean => {
      const e = { ...novoEstado(), ...resto }
      expect(recado.quando(e)).toBe(reformasAbertas(e))
      return reformasAbertas(e)
    }
    expect(abre({})).toBe(false)
    expect(abre({ construcoes })).toBe(true)
    expect(abre({ ciclo: 2 })).toBe(true)
  })
  it('no provador já está a mais barata que dá pra levar', () => {
    expect(reformaPraLevar({ gemas: 1999, reformas: [] })).toBeUndefined()
    expect(reformaPraLevar({ gemas: 3000, reformas: [] })?.id).toBe('ovo')
    expect(reformaPraLevar({ gemas: 3000, reformas: ['ovo'] })?.id).toBe('xadrez')
    expect(reformaPraLevar({ gemas: 1e6, reformas: REFORMAS.map((r) => r.id) })).toBeUndefined()
  })
})

describe('comprar e pintar', () => {
  it('paga em gema, já sai pintado, e a horta não rende nem um grão a mais', () => {
    const { j, ev } = jogo({ gemas: 5000 })
    const antes = producao(j.e)
    expect(j.comprarReforma('ovo')).toBe(true)
    expect(j.e).toMatchObject({ gemas: 3000, reformas: ['ovo'], tinta: { ...DE_FABRICA, kombi: 'ovo' } })
    expect(ev).toEqual([{ tipo: 'pintou', obra: 'kombi' }, { tipo: 'comprou', oque: 'reforma', id: 'ovo', qtd: 1 }])
    expect(producao(j.e)).toBe(antes)
  })
  it('não vende duas vezes, nem fiado, nem o que não existe', () => {
    const { j, ev } = jogo({ gemas: 2100 })
    j.comprarReforma('ovo')
    ev.length = 0
    expect(j.comprarReforma('ovo')).toBe(false)
    expect(j.comprarReforma('castelo')).toBe(false)
    expect(ev).toEqual([])
    expect(j.comprarReforma('xadrez')).toBe(false)
    expect(ev).toEqual([{ tipo: 'semSaldo' }])
    expect(j.e).toMatchObject({ gemas: 100, reformas: ['ovo'], tinta: { ...DE_FABRICA, kombi: 'ovo' } })
  })
  it('trocar entre o que é seu é de graça, e a de sempre continua lá', () => {
    const { j } = jogo({ reformas: ['ovo', 'hippie', 'vo'], gemas: 7 })
    j.pintar('kombi', 'hippie')
    j.pintar('celeiro', 'vo')
    expect(j.e.tinta).toEqual({ kombi: 'hippie', banca: null, celeiro: 'vo' })
    j.pintar('kombi', null)
    expect(j.e.tinta).toEqual({ kombi: null, banca: null, celeiro: 'vo' })
    expect(j.e.gemas).toBe(7)
    // nem o que ainda não foi comprado, nem pano de banca em cima de Kombi
    j.pintar('kombi', 'rebaixada')
    j.pintar('banca', 'vo')
    expect(j.e.tinta).toEqual({ kombi: null, banca: null, celeiro: 'vo' })
  })
  it('quem leva a última peça de uma loja fecha a loja, uma vez só', () => {
    const fechou = (ev: EventoJogo[]): string[] => ev.flatMap((x) => (x.tipo === 'zerouLoja' ? [x.loja] : []))
    const { j, ev } = jogo({ gemas: 1e6 })
    const todas = REFORMAS.map((r) => r.id)
    for (const id of todas.slice(1)) j.comprarReforma(id)
    j.tick(0.1)
    expect(fechou(ev)).toEqual([])
    j.comprarReforma(todas[0])
    j.tick(0.1)
    j.comprarReforma(todas[0])
    j.pintar('kombi', null)
    j.tick(0.1)
    expect(fechou(ev)).toEqual(['reformas'])

    // na das skins, só conta o que tem preço: a história ainda deve as dela
    const aVenda = SKINS.filter((s) => s.preco).map((s) => s.id)
    for (const id of aVenda.slice(1)) j.comprarSkin(id)
    j.tick(0.1)
    expect(fechou(ev)).toEqual(['reformas'])
    // no celular a loja tapa a horta: a festa espera a pessoa voltar
    j.olhando = false
    j.comprarSkin(aVenda[0])
    j.tick(0.1)
    expect(fechou(ev)).toEqual(['reformas'])
    j.olhando = true
    j.tick(0.1)
    j.usarSkin('beri')
    j.tick(0.1)
    expect(fechou(ev)).toEqual(['reformas', 'skins'])
    expect(j.e.skins.length).toBeLessThan(SKINS.length)
  })
  it('a primeira e a última valem troféu', () => {
    const tem = (id: string, reformas: string[]): boolean => CONQUISTAS.find((c) => c.id === id)!.quando!({ ...novoEstado(), reformas })
    expect([tem('reforma', []), tem('reforma', ['ovo'])]).toEqual([false, true])
    const todas = REFORMAS.map((r) => r.id)
    expect([tem('reformas', todas.slice(1)), tem('reformas', todas)]).toEqual([false, true])
  })
})

describe('o que fica', () => {
  const pintada = { reformas: ['ovo', 'chita', 'loft'], tinta: { kombi: 'ovo', banca: null, celeiro: 'loft' } }
  it('atravessa o salvamento e o replantio', () => {
    expect(decodificar(codificar({ ...novoEstado(), ...pintada }))).toMatchObject(pintada)
    const nova = replantar({ ...novoEstado(), ...pintada, regioes: 12 })
    expect(nova).toMatchObject({ ciclo: 2, ...pintada })
  })
  it('quem jogava antes de o pintor existir abre com tudo como sempre foi', () => {
    const { reformas: _, tinta: __, ...antigo } = novoEstado()
    expect(higienizar(antigo)).toMatchObject({ reformas: [], tinta: DE_FABRICA })
  })
  it('conserta save editado na mão', () => {
    const ler = (reformas: unknown, tinta: unknown): Pick<Estado, 'reformas' | 'tinta'> => {
      const e = higienizar({ ...novoEstado(), reformas, tinta })!
      return { reformas: e.reformas, tinta: e.tinta }
    }
    expect(ler(['ovo', 'ovo', 'castelo', 7], 'azul')).toEqual({ reformas: ['ovo'], tinta: DE_FABRICA })
    expect(ler('tudo', { kombi: 'ovo' })).toEqual({ reformas: [], tinta: DE_FABRICA })
    // tinta que não é dele, de outra obra ou que nem existe volta pra de sempre
    expect(ler(['ovo', 'vo'], { kombi: 'vo', banca: 'circo', celeiro: 'vo', portao: 'ovo' })).toEqual({ reformas: ['ovo', 'vo'], tinta: { ...DE_FABRICA, celeiro: 'vo' } })
    for (const id of ler(REFORMAS.map((r) => r.id), {}).reformas) expect(REFORMA.has(id)).toBe(true)
  })
})
