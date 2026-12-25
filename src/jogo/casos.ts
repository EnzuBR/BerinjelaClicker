// O que acontece na horta entre uma briga e outra: praga, vendedor, fiscal, chefe atrás de revanche e quem só veio conversar.
// Aqui ficam as contas e os sorteios. O motor toca o relógio, a fazenda desenha, o cartão pergunta.
import { FISCAL, FISCALIZACOES, JUCA, NEGOCIOS, REVANCHE, type Fiscalizacao, type Negocio } from '../dados/acontecimentos'
import { chaveDaProsa, revolucao } from '../dados/historia'
import { atoDaRegiao, naCasaDela, QTD_REGIOES, REGIOES } from '../dados/regioes'
import { caidos } from './campanha'
import * as eco from './economia'
import { marcarVisto, viu, type Estado } from './estado'
import { escolher, type Sorteio } from './numeros'

/** Tudo aqui custa e rende em segundos de horta, pra valer a mesma coisa no copo e no planeta. O clique entra porque no começo é ele que sustenta. */
export const rende = (e: Estado, segundos: number, f = eco.forca(e)): number => Math.ceil((eco.producaoBase(e, f) + eco.danoClique(e, f) / 4) * segundos)

// ---------------------------------------------------------------- praga
export interface Bicho {
  id: number
  /** segundos depois do primeiro */
  atraso: number
  /** 0 a 1: por que altura ele passa */
  faixa: number
}
export interface Praga {
  ato: 1 | 2 | 3
  idade: number
  /** pra que lado eles vão */
  lado: 1 | -1
  fugiram: number
  bichos: Bicho[]
}
/** segundos de uma ponta à outra da tela */
const TRAVESSIA = 7.5
/** o que cada bicho larga quando se assusta, e o prêmio de quem não deixou passar nenhum */
export const BICHO = 10
export const LIMPOU = 30

/** De 0, entrando na tela, a 1, indo embora com a berinjela. Antes de 0 ele ainda está vindo. */
export const caminho = (p: Praga, b: Bicho): number => (p.idade - b.atraso) / TRAVESSIA
/** O que está mais perto de escapar. */
export const naFrente = (p: Praga | null): Bicho | undefined => p?.bichos.filter((b) => caminho(p, b) > 0).sort((a, b) => a.atraso - b.atraso)[0]

export function novaPraga(e: Estado, r: Sorteio): Praga {
  const bichos = Array.from({ length: 5 + Math.floor(r() * 3) }, (_, id) => ({ id, atraso: id * 0.8 + r() * 0.5, faixa: r() }))
  return { ato: atoDaRegiao(e.regioes), idade: 0, lado: r() < 0.5 ? 1 : -1, fugiram: 0, bichos }
}

// ---------------------------------------------------------------- gente
/** No que deu. `valor`: quanto entrou, ou saiu. `bom` null: nem uma coisa nem outra. `safra`: segundos de Safra de Ouro */
export interface Saldo {
  texto: string
  valor: number
  bom: boolean | null
  safra?: number
}

export type Caso = {
  ato: 1 | 2 | 3
  sprite: string
  /** o que diz de longe, até a pessoa ir ver */
  chamada: string
  idade: number
  /** segundos até ir embora, ou até o cartão fechar sozinho */
  resta: number
  total: number
  aberto: boolean
  /** tem um mouse em cima do cartão: espera a pessoa ler */
  parado: boolean
} & (
  | { tipo: 'prosa'; regiao: number }
  | { tipo: 'vendedor'; item: Negocio; preco: number; presta: boolean; suando: boolean; saldo: Saldo | null }
  | { tipo: 'fiscal'; item: Fiscalizacao; preco: number; saldo: Saldo | null }
  | { tipo: 'revanche'; regiao: number; preco: number; saldo: Saldo | null }
)
export type TipoCaso = Caso['tipo'] | 'praga'

/** quanto tempo ele espera na horta, com o cartão aberto e depois da resposta */
export const ESPERA_CASO = { chama: 40, cartao: 30, resposta: 6 }
/** o golpe que não deu tempo de ensaiar: em três de cada cinco dá pra ver na testa dele */
const SUA = 0.6
const VOLTA_VEZES = 4

/** Quem ainda não perdeu a revanche. Na primeira vez no jogo eles esperam o bairro cair pra começar, e na véspera da última cozinha ninguém tem clima. */
const queremRevanche = (e: Estado): number[] => (naCasaDela(e.regioes) || (e.ciclo === 1 && e.regioes < 4) ? [] : caidos(e).filter((r) => e.bravas[r] === null))

const ORDEM = ['praga', 'vendedor', 'fiscal', 'revanche'] as const
/** Cada um se apresenta uma vez, na ordem. Dali em diante é sorte, menos o que acabou de vir. */
export function proximoTipo(e: Estado, ultimo: TipoCaso | null, r: Sorteio): (typeof ORDEM)[number] {
  const podem = ORDEM.filter((t) => t !== 'revanche' || queremRevanche(e).length)
  return podem.find((t) => !viu(e, `caso:${t}`)) ?? escolher(podem.filter((t) => t !== ultimo), r)
}

/** No meio da região, a primeira vez que alguém tem o que contar sobre ela. */
export const temProsa = (e: Estado): boolean => e.etapa >= 2 && e.regioes < QTD_REGIOES && !viu(e, chaveDaProsa(e.regioes, e.ciclo))

/** Um que a pessoa ainda não viu. Acabaram, começa de novo. */
function inedito<T extends { id: string }>(e: Estado, lista: T[], r: Sorteio): T {
  const chave = (x: T): string => `caso:${x.id}`
  if (lista.every((x) => viu(e, chave(x)))) e.vistos = e.vistos.filter((k) => !lista.some((x) => chave(x) === k))
  const item = escolher(lista.filter((x) => !viu(e, chave(x))), r)
  marcarVisto(e, chave(item))
  return item
}

export function novoCaso(e: Estado, tipo: Caso['tipo'], r: Sorteio): Caso {
  const ato = atoDaRegiao(e.regioes)
  const comum = { ato, idade: 0, resta: ESPERA_CASO.chama, total: ESPERA_CASO.chama, aberto: false, parado: false }
  if (tipo === 'prosa') return { ...comum, tipo, regiao: e.regioes, sprite: `visita_${revolucao(e.ciclo).prosas[e.regioes].quem}`, chamada: '...' }
  if (tipo === 'revanche') {
    const querem = queremRevanche(e).map((regiao) => ({ id: `volta_${regiao}`, regiao }))
    // a Dona Neide puxa a fila: a louça dela é a mais antiga
    const { regiao } = inedito(e, querem[0].regiao === 0 && !viu(e, 'caso:volta_0') ? querem.slice(0, 1) : querem, r)
    return { ...comum, tipo, regiao, preco: 0, saldo: null, sprite: REGIOES[regiao].chefe.sprite, chamada: REGIOES[regiao].chefe.volta?.chamada ?? REVANCHE.chamada }
  }
  if (tipo === 'fiscal') {
    const item = inedito(e, FISCALIZACOES[ato].filter((x) => !x.raposa || eco.temRaposa(e)), r)
    return { ...comum, tipo, item, preco: 0, saldo: null, sprite: `visita_fiscal_${ato - 1}`, chamada: FISCAL.chamada }
  }
  const presta = r() < 0.5
  return { ...comum, tipo, item: inedito(e, NEGOCIOS[ato], r), preco: 0, presta, suando: !presta && r() < SUA, saldo: null, sprite: 'visita_juca', chamada: escolher(JUCA.chamadas, r) }
}

/** Metade do que a pessoa tem no bolso, entre um piso e um teto. */
const metade = (e: Estado, piso: number, teto: number): number => Math.max(rende(e, piso), Math.min(rende(e, teto), Math.floor(e.berinjelas / 2)))
/** Fechado na hora em que o cartão abre: enquanto a pessoa lê, ele não sobe. No terceiro ato é o fiscal que vem pagar. */
export const precoDe = (e: Estado, c: Caso): number => (c.tipo === 'vendedor' ? metade(e, 20, 120) : c.tipo === 'fiscal' && c.ato < 3 ? metade(e, 15, 45) : 0)

/** A pessoa respondeu. Dizer não nunca custa nada. */
export function resolver(e: Estado, c: Exclude<Caso, { tipo: 'prosa' }>, aceitou: boolean, r: Sorteio): Saldo {
  const conta = e.contadores
  const entra = (texto: string, valor: number): Saldo => {
    eco.colher(e, valor)
    return { texto, valor, bom: true }
  }
  if (c.tipo === 'vendedor') {
    if (!aceitou) return { texto: JUCA.recusado, valor: 0, bom: null }
    conta.negocios++
    if (c.presta) return { ...entra(c.item.certo, c.preco * (VOLTA_VEZES - 1)), valor: c.preco * VOLTA_VEZES }
    e.berinjelas -= c.preco
    conta.golpes++
    return { texto: c.item.errado, valor: -c.preco, bom: false }
  }
  // quem aceita vai direto pra briga, sem passar por aqui
  if (c.tipo === 'revanche') return { texto: REVANCHE.recusada, valor: 0, bom: null }
  const { paga, nega } = c.item
  if (aceitou) {
    if (c.ato === 3) return entra(paga[1], rende(e, 60))
    e.berinjelas -= c.preco
    conta.propinas++
    marcarVisto(e, 'ciclo:propina')
    return { texto: paga[1], valor: 0, bom: true, safra: 20 }
  }
  conta.recusas++
  return r() < 0.5 ? entra(nega[1], rende(e, c.ato === 3 ? 150 : 90)) : { texto: nega[2], valor: 0, bom: false }
}
