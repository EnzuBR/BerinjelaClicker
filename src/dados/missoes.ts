// As missões, em fila, uma por vez, como na v1. As que se resolvem sozinhas pagam pouco; chefe paga bem.
import { producaoBase } from '../jogo/economia'
import type { Estado } from '../jogo/estado'
import { CONSTRUCOES } from './construcoes'
import { QTD_REGIOES } from './regioes'
import { SKIN } from './skins'

export interface Missao {
  texto: string
  /** em gemas */
  premio: number
  alvo: number
  quanto: (e: Estado) => number
  /** onde a pessoa resolve isso (a interface destaca a aba) */
  aba?: 'horta' | 'batalha' | 'skins'
  /** a construção ou a melhoria que ela pede: a banca põe em destaque e o cartão leva até lá */
  item?: string
}

const indice = (id: string): number => CONSTRUCOES.findIndex((c) => c.id === id)
const ter = (id: string, qtd: number, premio: number, texto: string): Missao => ({ texto, premio, alvo: qtd, quanto: (e) => e.construcoes[indice(id)], aba: 'horta', item: id })
const comprar = (id: string, premio: number, texto: string): Missao => ({ texto, premio, alvo: 1, quanto: (e) => (e.melhorias.includes(id) ? 1 : 0), aba: 'horta', item: id })
const derrotar = (regiao: number, texto: string): Missao => ({ texto, premio: 500, alvo: 1, quanto: (e) => (e.regioes > regiao || e.ciclo > 1 ? 1 : 0), aba: 'batalha' })
const cliques = (n: number, premio: number, texto: string): Missao => ({ texto, premio, alvo: n, quanto: (e) => e.contadores.cliques })
/** Quem já tinha lido a placa por conta própria lê de novo: a missão é a hora em que ela importa. */
export const LEU_NA_MISSAO = 'missao:placa'
const placa: Missao = { texto: 'Leia a placa do celeiro', premio: 300, alvo: 1, quanto: (e) => (e.vistos.includes(LEU_NA_MISSAO) ? 1 : 0) }

export const MISSOES: Missao[] = [
  cliques(10, 100, 'Clique {na} {n} 10 vezes'),
  ter('mudinha', 1, 100, 'Compre uma Mudinha'),
  comprar('click_1', 100, 'Compre a melhoria Click'),
  ter('mudinha', 5, 100, 'Tenha 5 Mudinhas'),
  ter('fazendeiro', 1, 100, 'Contrate um Fazendeiro'),
  { texto: 'Vença o Garfo', premio: 500, alvo: 1, quanto: (e) => (e.regioes > 0 || e.etapa > 0 ? 1 : 0), aba: 'batalha' },
  comprar('raposa', 500, 'Contrate a Raposa de guarda'),
  { texto: 'Gaste suas gemas numa skin nova', premio: 200, alvo: 1, quanto: (e) => e.skins.filter((s) => SKIN.get(s)?.preco).length, aba: 'skins' },
  derrotar(0, 'Derrote a Dona Neide'),
  ter('barraca', 1, 300, 'Monte uma Barraca de Feira'),
  comprar('pesticida_1', 300, 'Compre os Pesticidas'),
  { texto: 'Pegue {uma} {l} {dourada}', premio: 300, alvo: 1, quanto: (e) => e.contadores.douradas },
  ter('fazendeiro', 15, 300, 'Tenha 15 Fazendeiros'),
  derrotar(1, 'Derrote o Seu Osvaldo'),
  ter('kombi', 5, 300, 'Tenha 5 Kombis da Colheita'),
  cliques(1000, 300, 'Dê 1.000 cliques'),
  { texto: 'Produza 1.000 por segundo', premio: 300, alvo: 1000, quanto: (e) => producaoBase(e) },
  derrotar(2, 'Derrote o Garçom Jair'),
  placa,
  ter('boteco', 5, 300, 'Abra 5 Botecos {Roxos}'),
  comprar('super_2', 300, 'Compre o Super Click Turbo'),
  derrotar(3, 'Derrote o Chef Gaston'),
  ter('barraca', 30, 300, 'Tenha 30 Barracas de Feira'),
  ter('estufa', 5, 300, 'Construa 5 Estufas Gourmet'),
  derrotar(4, 'Derrote Kléber Fit'),
  ter('robo', 5, 400, 'Ligue 5 Plantas Robotizadas'),
  cliques(5000, 400, 'Dê 5.000 cliques'),
  derrotar(5, 'Derrote os Três Jurados'),
  ter('tv', 5, 400, 'Coloque 5 TVs {L} no ar'),
  { texto: 'Pegue 25 {ls} {douradas}', premio: 400, alvo: 25, quanto: (e) => e.contadores.douradas },
  derrotar(6, 'Derrote o Rei do Agro'),
  ter('predio', 5, 400, 'Erga 5 Latifúndios Verticais'),
  derrotar(7, 'Derrote o Deputado Alcatra'),
  ter('ministerio', 5, 500, 'Inaugure 5 Ministérios'),
  derrotar(8, 'Derrote o Tio Combo'),
  ter('satelite', 5, 500, 'Lance 5 Satélites'),
  derrotar(9, 'Derrote La Nonna'),
  ter('planeta', 5, 500, 'Tenha 5 Planetas {L}'),
  derrotar(10, 'Derrote Madame Fouet'),
  derrotar(11, 'Volte pra onde tudo começou'),
]

/** A missão que apresenta as batalhas: até ela, ninguém sabe que existe guerra. */
export const MISSAO_GUERRA = MISSOES.findIndex((m) => m.aba === 'batalha')
export const MISSAO_SKIN = MISSOES.findIndex((m) => m.aba === 'skins')
export const MISSAO_PLACA = MISSOES.indexOf(placa)

export interface Porta {
  aberta: (e: Estado) => boolean
  /** o que responde pra quem tenta entrar antes da hora */
  quando: (e: Estado) => string
}
const naMissao = (i: number) => (e: Estado): string => `Abre na missão ${i + 1}. Você está na ${e.missao + 1}.`
const venceuChefe = (e: Estado): boolean => e.regioes > 0 || e.ciclo > 1
/** Cada parte do jogo abre quando a história chega nela: quem acabou de chegar tem uma coisa só pra olhar. */
export const PORTAS: Record<'batalha' | 'skins' | 'trofeus' | 'banco', Porta> = {
  batalha: { aberta: (e) => e.missao >= MISSAO_GUERRA || e.contadores.batalhas > 0 || venceuChefe(e), quando: naMissao(MISSAO_GUERRA) },
  skins: { aberta: (e) => e.missao >= MISSAO_SKIN || e.skins.length > 1 || venceuChefe(e), quando: naMissao(MISSAO_SKIN) },
  trofeus: { aberta: venceuChefe, quando: () => 'Abre quando você derrotar a Dona Neide, a primeira chefe.' },
  banco: { aberta: (e) => e.ciclo > 1, quando: (e) => (e.regioes < QTD_REGIOES ? 'Abre quando a história acabar' : 'Abre quando você replantar') },
}

/** Depois da fila, o serviço não acaba nunca. */
export const PREMIO_SEM_FIM = 500
export const MISSOES_SEM_FIM: { texto: string; alvo: number; contador: (e: Estado) => number }[] = [
  { texto: 'Dê mais 2.000 cliques', alvo: 2000, contador: (e) => e.contadores.cliques },
  { texto: 'Pegue mais 8 {ls} {douradas}', alvo: 8, contador: (e) => e.contadores.douradas },
  { texto: 'Vença mais 6 batalhas', alvo: 6, contador: (e) => e.contadores.vitorias },
  { texto: 'Acerte mais 100 cliques críticos', alvo: 100, contador: (e) => e.contadores.criticos },
]

export interface MissaoAtual {
  numero: number
  texto: string
  premio: number
  alvo: number
  feito: number
  aba?: Missao['aba']
  item?: string
}

export function missaoAtual(e: Estado): MissaoAtual {
  const i = e.missao
  if (i < MISSOES.length) {
    const m = MISSOES[i]
    return { numero: i + 1, texto: m.texto, premio: m.premio, alvo: m.alvo, feito: Math.min(m.alvo, Math.max(0, m.quanto(e))), aba: m.aba, item: m.item }
  }
  const m = MISSOES_SEM_FIM[(i - MISSOES.length) % MISSOES_SEM_FIM.length]
  return { numero: i + 1, texto: m.texto, premio: PREMIO_SEM_FIM, alvo: m.alvo, feito: Math.min(m.alvo, Math.max(0, m.contador(e) - e.missaoBase)) }
}

/** Prepara o contador de partida da missão que acabou de entrar. */
export function basePraMissao(e: Estado): number {
  if (e.missao < MISSOES.length) return 0
  return MISSOES_SEM_FIM[(e.missao - MISSOES.length) % MISSOES_SEM_FIM.length].contador(e)
}
