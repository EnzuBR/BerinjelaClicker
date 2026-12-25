// As missões, em fila, uma por vez, como na v1. As que se resolvem sozinhas pagam pouco; chefe paga bem.
import { producaoBase, tampinhas } from '../jogo/economia'
import type { Contadores, Estado } from '../jogo/estado'
import { limitar } from '../jogo/numeros'
import { quantas } from './construcoes'
import { GENES } from './genetica'
import { QTD_REGIOES } from './regioes'
import { SKIN } from './skins'

export interface Missao {
  texto: string
  /** o que ela diz quando não sobrou região nenhuma pra tomar */
  noFim?: string
  /** em gemas */
  premio: number
  alvo: number
  quanto: (e: Estado) => number
  /** o que a pessoa fez antes de ela chegar não conta */
  daqui?: boolean
  /** onde a pessoa resolve isso (a interface destaca a aba) */
  aba?: 'horta' | 'batalha' | 'skins' | 'mais'
  /** a página dentro da aba */
  pagina?: 'banco' | 'diario'
  /** a construção ou a melhoria que ela pede: a banca põe em destaque e o cartão leva até lá */
  item?: string
}

const ter = (id: string, qtd: number, premio: number, texto: string): Missao => ({ texto, premio, alvo: qtd, quanto: (e) => quantas(e, id), aba: 'horta', item: id })
const comprar = (id: string, premio: number, texto: string): Missao => ({ texto, premio, alvo: 1, quanto: (e) => (e.melhorias.includes(id) ? 1 : 0), aba: 'horta', item: id })
const derrotar = (regiao: number, texto: string): Missao => ({ texto, premio: 500, alvo: 1, quanto: (e) => (e.regioes > regiao || e.ciclo > 1 ? 1 : 0), aba: 'batalha' })
/** Mais tantos, a partir de agora. Contando desde o começo do jogo, elas nasciam cumpridas e passavam voando. */
const mais = (conta: keyof Contadores, n: number, premio: number, texto: string, resto: Partial<Missao> = {}): Missao => ({ texto, premio, alvo: n, quanto: (e) => e.contadores[conta], daqui: true, ...resto })
/** Quem já tinha lido a placa por conta própria lê de novo: a missão é a hora em que ela importa. */
export const LEU_NA_MISSAO = 'missao:placa'
const placa: Missao = { texto: 'Leia a placa do celeiro', premio: 300, alvo: 1, quanto: (e) => (e.vistos.includes(LEU_NA_MISSAO) ? 1 : 0) }

export const MISSOES: Missao[] = [
  mais('cliques', 10, 100, 'Clique {na} {n} 10 vezes'),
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
  mais('douradas', 1, 300, 'Pegue {uma} {l} {dourada}'),
  ter('fazendeiro', 30, 300, 'Tenha 30 Fazendeiros'),
  derrotar(1, 'Derrote o Seu Osvaldo'),
  ter('kombi', 5, 300, 'Tenha 5 Kombis da Colheita'),
  mais('cliques', 500, 300, 'Dê mais 500 cliques'),
  { texto: 'Produza 6.000 por segundo', premio: 300, alvo: 6000, quanto: (e) => producaoBase(e) },
  derrotar(2, 'Derrote o Garçom Jair'),
  placa,
  comprar('grito_de_guerra', 300, 'Compre o Grito de Guerra'),
  ter('boteco', 5, 300, 'Abra 5 Botecos {Roxos}'),
  derrotar(3, 'Derrote o Chef Gaston'),
  comprar('pesticida_2', 300, 'Compre os Pesticidas II'),
  ter('estufa', 5, 300, 'Construa 5 Estufas Gourmet'),
  derrotar(4, 'Derrote o Kléber Fit'),
  ter('robo', 5, 400, 'Ligue 5 Plantas Robotizadas'),
  mais('cliques', 1000, 400, 'Dê mais 1.000 cliques'),
  derrotar(5, 'Derrote os Três Jurados'),
  ter('tv', 5, 400, 'Coloque 5 TVs {L} no ar'),
  mais('douradas', 3, 400, 'Pegue mais 3 {ls} {douradas}'),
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

/** Tomar tantas regiões neste ciclo. */
const tomar = (regioes: number, premio: number, texto: string): Missao => ({ texto, premio, alvo: 1, quanto: (e) => (e.regioes >= regioes ? 1 : 0), aba: 'batalha' })

/** As da segunda horta, no tom de quem jurou que com ela ia ser diferente. Passam na frente da outra fila no segundo ciclo, e só nele. */
export const PROPOSITOS: Missao[] = [
  ter('composteira', 1, 300, 'Faça uma Composteira com a horta velha'),
  { texto: 'Leia o diário que estava no celeiro', premio: 300, alvo: 1, quanto: (e) => (e.vistos.some((k) => k.startsWith('ciclo:diario:')) ? 1 : 0), aba: 'mais', pagina: 'diario' },
  tomar(1, 500, 'Alinhe as expectativas com a Dona Neide'),
  ter('composteira', 10, 300, 'Tenha 10 Composteiras'),
  tomar(2, 500, 'Dê um retorno pro Seu Osvaldo'),
  ter('espantalho', 1, 300, 'Ponha um Espantalho na liderança'),
  tomar(4, 500, 'Integre o bairro inteiro à equipe'),
  ter('espantalho', 4, 400, 'Monte uma diretoria com 4 Espantalhos'),
  tomar(5, 500, 'Desligue o Kléber Fit com carinho'),
  ter('colmeia', 1, 400, 'Contrate uma Colmeia'),
  { texto: 'Dê uma segunda chance a quem já perdeu', premio: 400, alvo: 1, quanto: (e) => Math.min(1, tampinhas(e)), aba: 'batalha' },
  mais('mel', 3, 400, 'Resgate 3 {douradas} tocando na Colmeia'),
  tomar(8, 500, 'Escale a operação pro Brasil inteiro'),
  ter('maozinha', 1, 500, 'Terceirize o clique com uma Mãozinha'),
  tomar(10, 500, 'Compre a receita da Nonna'),
  tomar(11, 500, 'Faça o mundo aceitar os termos'),
  tomar(12, 500, 'Volte onde o sinal não pega'),
]
const temProposito = (e: Estado): boolean => e.ciclo === 2 && e.proposito < PROPOSITOS.length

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
export const MISSOES_SEM_FIM: Missao[] = [
  mais('cliques', 2000, 500, 'Dê mais 2.000 cliques', { noFim: 'Dê mais 2.000 cliques. Já é tudo seu' }),
  mais('douradas', 5, 500, 'Pegue mais 5 {ls} {douradas}', { noFim: 'Pegue mais 5 {douradas}. Já eram suas' }),
  mais('vitorias', 4, 500, 'Vença mais 4 batalhas', { noFim: 'Vença mais 4 batalhas. Peça revanche', aba: 'batalha' }),
  mais('criticos', 100, 500, 'Acerte mais 100 cliques críticos', { noFim: 'Acerte mais 100 cliques críticos. Em quem?' }),
]

/** Replantou e saiu do Banco sem plantar nada: esta passa na frente da fila, sem gastar número nela, até a pessoa achar o caminho. */
export const MISSAO_GENE: Missao = { texto: 'Gaste sementes no Banco Genético', premio: 500, alvo: 1, quanto: (e) => e.genes.length, aba: 'mais', pagina: 'banco' }
const GENE_MAIS_BARATO = Math.min(...GENES.map((g) => g.custo))

export interface MissaoAtual extends Missao {
  /** "Missão 12", "Propósito 3" ou "Extra" */
  nome: string
  /** a que está fora da fila não tem */
  numero: number | null
  feito: number
}

const daVez = (e: Estado): Missao =>
  (temProposito(e) ? PROPOSITOS[e.proposito] : MISSOES[e.missao] ?? MISSOES_SEM_FIM[(e.missao - MISSOES.length) % MISSOES_SEM_FIM.length])

export function missaoDaFila(e: Estado): MissaoAtual {
  const m = daVez(e)
  const [nome, numero, base] = temProposito(e) ? ['Propósito', e.proposito + 1, e.propositoBase] as const : ['Missão', e.missao + 1, e.missaoBase] as const
  return {
    ...m, numero, nome: `${nome} ${numero}`, texto: (e.regioes >= QTD_REGIOES && m.noFim) || m.texto,
    feito: limitar(m.quanto(e) - (m.daqui ? base : 0), 0, m.alvo),
  }
}

export const missaoAtual = (e: Estado): MissaoAtual =>
  (e.ciclo > 1 && !e.genes.length && e.sementes >= GENE_MAIS_BARATO ? { ...MISSAO_GENE, nome: 'Extra', numero: null, feito: 0 } : missaoDaFila(e))

/** Cumprida: a fila anda, e a próxima começa a contar daqui. */
export function andarFila(e: Estado): void {
  if (temProposito(e)) e.proposito++
  else e.missao++
  const m = daVez(e)
  const base = m.daqui ? m.quanto(e) : 0
  if (temProposito(e)) e.propositoBase = base
  else e.missaoBase = base
}
/** Quem cumpre várias de uma vez lê a palavra que estava no cartão: "4 missões", "4 propósitos". */
export const variasMissoes = ({ quantas, nome }: { quantas: number; nome: string }): string => `${quantas} ${nome.startsWith('Propósito') ? 'propósitos' : 'missões'}`
/** É a placa do celeiro que ela está pedindo pra ler? */
export const pedeAPlaca = (e: Estado): boolean => !temProposito(e) && e.missao === MISSAO_PLACA
